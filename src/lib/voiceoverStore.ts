import { create } from 'zustand';
import { VideoScript } from '../types/scene';
import { measureAudioDuration } from './audioDuration';
import { useStudioStore } from './store';

export interface TTSVoiceOption {
  id: string;
  label: string;
}
export interface TTSProviderInfo {
  id: string;
  label: string;
  defaultVoice: string;
  voices: TTSVoiceOption[];
  requiresApiKey: boolean;
}

interface VoiceoverState {
  providers: TTSProviderInfo[];
  hasApiKey: boolean;
  providerId: string;
  voice: string;
  speed: number;
  voiceover: Record<string, string>;
  lineDurations: Record<string, number>; // "sceneIndex:lineKey" -> measured seconds, for auto-sizing scene duration
  generating: boolean;
  error: string | null;
  lastSummary: string | null;

  fetchProviders: () => Promise<void>;
  setProvider: (providerId: string) => void;
  setVoice: (voice: string) => void;
  setSpeed: (speed: number) => void;
  generate: (script: VideoScript) => Promise<void>;
  uploadLine: (sceneIndex: number, lineKey: string, file: File) => Promise<boolean>;
  clearLine: (sceneIndex: number, lineKey: string) => void;
  clear: () => void;
  hydrate: (voiceover: Record<string, string>) => void;
}

/** Measures each newly-added voiceover URL's real duration (best-effort —
 * failures are just skipped, not fatal) and hands the updated map off to the
 * studio store to auto-size the affected scene(s). Shared by generate() and
 * uploadLine() since both ultimately just add entries to the same map. */
async function measureAndAdjust(get: () => VoiceoverState, set: (partial: Partial<VoiceoverState>) => void, newEntries: Record<string, string>) {
  const measured = await Promise.all(
    Object.entries(newEntries).map(async ([mapKey, url]) => {
      try {
        const seconds = await measureAudioDuration(url);
        return [mapKey, seconds] as const;
      } catch {
        return null;
      }
    })
  );

  const nextLineDurations = { ...get().lineDurations };
  const affectedSceneIndexes = new Set<number>();
  for (const entry of measured) {
    if (!entry) continue;
    const [mapKey, seconds] = entry;
    nextLineDurations[mapKey] = seconds;
    const sceneIndex = Number(mapKey.split(':')[0]);
    if (Number.isFinite(sceneIndex)) affectedSceneIndexes.add(sceneIndex);
  }
  set({ lineDurations: nextLineDurations });

  const adjust = useStudioStore.getState().adjustSceneDurationForVoice;
  for (const sceneIndex of affectedSceneIndexes) {
    adjust(sceneIndex, nextLineDurations);
  }
}

export const useVoiceover = create<VoiceoverState>((set, get) => ({
  providers: [],
  hasApiKey: false,
  providerId: 'local',
  voice: 'default',
  speed: 1.0,
  voiceover: {},
  lineDurations: {},
  generating: false,
  error: null,
  lastSummary: null,

  fetchProviders: async () => {
    try {
      const res = await fetch('/api/tts/prepare');
      if (!res.ok) return;
      const data = (await res.json()) as { providers: TTSProviderInfo[]; hasApiKey: boolean };
      const first = data.providers[0];
      set({
        providers: data.providers,
        hasApiKey: data.hasApiKey,
        voice: first ? first.defaultVoice : get().voice,
        providerId: first ? first.id : get().providerId,
      });
    } catch {
      // Non-fatal — the UI just won't show a voice list until this succeeds.
    }
  },

  setProvider: (providerId) => {
    const provider = get().providers.find((p) => p.id === providerId);
    set({ providerId, voice: provider ? provider.defaultVoice : get().voice });
  },
  setVoice: (voice) => set({ voice }),
  setSpeed: (speed) => set({ speed }),

  generate: async (script) => {
    set({ generating: true, error: null });
    try {
      const res = await fetch('/api/tts/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ script, provider: get().providerId, voice: get().voice, speed: get().speed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Voiceover generation failed');
      set({
        voiceover: { ...get().voiceover, ...data.voiceover },
        generating: false,
        lastSummary: `${data.generated} generated, ${data.cached} from cache${data.errors?.length ? `, ${data.errors.length} failed` : ''}`,
        error: data.errors?.length && Object.keys(data.voiceover).length === 0 ? data.errors[0]?.message : null,
      });
      // Best-effort — auto-sizes every affected scene's duration around its
      // actual narration length. Runs after the state update above so the
      // UI already shows the new audio while this catches up in the background.
      if (data.voiceover && Object.keys(data.voiceover).length > 0) {
        measureAndAdjust(get, set, data.voiceover);
      }
    } catch (e) {
      set({ generating: false, error: e instanceof Error ? e.message : 'Voiceover generation failed' });
    }
  },

  uploadLine: async (sceneIndex, lineKey, file) => {
    set({ error: null });
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('sceneIndex', String(sceneIndex));
      form.append('lineKey', lineKey);
      const res = await fetch('/api/tts/upload', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error ?? 'Voice upload failed');
      const mapKey = `${sceneIndex}:${lineKey}`;
      set({ voiceover: { ...get().voiceover, [mapKey]: data.url } });
      // Auto-sizes this scene's duration around the uploaded file's actual
      // length, so a slower recording than the text estimate isn't truncated.
      await measureAndAdjust(get, set, { [mapKey]: data.url });
      return true;
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Voice upload failed' });
      return false;
    }
  },

  clearLine: (sceneIndex, lineKey) => {
    const mapKey = `${sceneIndex}:${lineKey}`;
    const nextVoiceover = { ...get().voiceover };
    delete nextVoiceover[mapKey];
    const nextLineDurations = { ...get().lineDurations };
    delete nextLineDurations[mapKey];
    set({ voiceover: nextVoiceover, lineDurations: nextLineDurations });
    // Re-size using whatever durations remain for this scene (falls back to
    // word-count estimates for the line that was just removed).
    useStudioStore.getState().adjustSceneDurationForVoice(sceneIndex, nextLineDurations);
  },

  clear: () => set({ voiceover: {}, lineDurations: {}, lastSummary: null, error: null }),

  // Restores a previously-saved voiceover map (e.g. from a loaded project)
  // without hitting the network — the URLs were already generated/uploaded.
  hydrate: (voiceover) => set({ voiceover, lastSummary: null, error: null }),
}));
