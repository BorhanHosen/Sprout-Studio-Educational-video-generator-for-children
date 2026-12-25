import { create } from 'zustand';
import { ItemScene, Scene, VideoScript } from '../types/scene';
import { buildDefaultScenes, makeItem } from './sceneBuilders';
import { DEFAULT_FPS, DEFAULT_HEIGHT, DEFAULT_WIDTH } from './duration';
import { introBeats, outroBeats, subscribeBeats } from './tts/scriptText';

export type AspectPreset = '1080x1920' | '1080x1080' | '1080x1350' | '1920x1080' | 'custom';

interface StudioState {
  activeTemplate: string;
  scenes: Scene[];
  selectedSceneIndex: number;
  width: number;
  height: number;
  fps: number;
  preset: AspectPreset;
  music: string; // 'none' | 'auto' | explicit key from the music asset library
  musicVolume: number; // 0-1
  background: string; // 'auto' | 'none' | explicit key from the backgrounds asset library — whole video
  voiceTrack: string; // 'none' | explicit key from the voiceTracks asset library
  voiceVolume: number; // 0-1
  watermark: string; // 'none' | explicit key from the watermarks asset library
  watermarkPosition: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  watermarkOpacity: number;
  watermarkScale: number;
  iconStyle: 'auto' | 'emoji' | 'image'; // whole-video setting — see comment on VideoScript.iconStyle in types/scene.ts

  itemCount: () => number;
  selectScene: (i: number) => void;
  selectTemplate: (name: string) => void;
  setSize: (w: number, h: number, preset?: AspectPreset) => void;
  setFps: (fps: number) => void;
  setMusic: (key: string) => void;
  setMusicVolume: (v: number) => void;
  setBackground: (key: string) => void;
  setVoiceTrack: (key: string) => void;
  setVoiceVolume: (v: number) => void;
  setWatermark: (key: string) => void;
  setWatermarkPosition: (pos: StudioState['watermarkPosition']) => void;
  setWatermarkOpacity: (opacity: number) => void;
  setWatermarkScale: (scale: number) => void;
  setIconStyle: (style: StudioState['iconStyle']) => void;
  updateScene: (i: number, patch: Record<string, unknown>) => void;
  addItem: () => void;
  removeItem: (i: number) => void;
  setItemCount: (n: number) => void;
  loadScript: (script: VideoScript) => void;
  toScript: () => VideoScript;
  resetToDefault: () => void;
  adjustSceneDurationForVoice: (sceneIndex: number, lineDurations: Record<string, number>) => void;
  scaleScenesToDuration: (targetSeconds: number) => void;
}

// Speaking-rate estimate used only as a fallback for beats/lines that don't
// have a measured audio file yet (e.g. one beat of a 4-beat intro was
// uploaded but the others weren't) — see adjustSceneDurationForVoice below.
const ESTIMATED_WORDS_PER_SECOND = 2.3;
const MIN_ESTIMATED_SECONDS = 1.3;
// Small breathing room after the last line finishes, so the scene doesn't
// cut to the next one the exact instant narration ends.
const VOICE_DURATION_PAD_SECONDS = 0.6;
const MIN_SCENE_DURATION_SECONDS = 3;

function estimateSecondsFromText(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(words / ESTIMATED_WORDS_PER_SECOND, MIN_ESTIMATED_SECONDS);
}

const DEFAULT_TEMPLATE = 'Fruits';
const DEFAULT_ITEM_COUNT = 5;
export const DEFAULT_PROJECT_NAME = 'Learn Fruits — Ep. 1';

function defaultState() {
  return {
    activeTemplate: DEFAULT_TEMPLATE,
    scenes: buildDefaultScenes(DEFAULT_TEMPLATE, DEFAULT_ITEM_COUNT),
    selectedSceneIndex: 0,
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT,
    fps: DEFAULT_FPS,
    preset: '1080x1920' as AspectPreset,
    music: 'playful-bounce',
    musicVolume: 0.35,
    background: 'auto',
    voiceTrack: 'none',
    voiceVolume: 1.0,
    watermark: 'none',
    watermarkPosition: 'bottom-right' as StudioState['watermarkPosition'],
    watermarkOpacity: 0.85,
    watermarkScale: 1.0,
    iconStyle: 'auto' as StudioState['iconStyle'],
  };
}

export const useStudioStore = create<StudioState>((set, get) => ({
  ...defaultState(),

  itemCount: () => get().scenes.filter((s) => s.type === 'item').length,

  selectScene: (i) => set({ selectedSceneIndex: i }),

  selectTemplate: (name) => {
    const count = Math.max(3, get().itemCount() || 5);
    set({
      activeTemplate: name,
      scenes: buildDefaultScenes(name, count),
      selectedSceneIndex: 0,
    });
  },

  setSize: (w, h, preset) => set({ width: w, height: h, preset: preset ?? 'custom' }),
  setFps: (fps) => set({ fps }),
  setMusic: (key) => set({ music: key }),
  setMusicVolume: (v) => set({ musicVolume: v }),
  setBackground: (key) => set({ background: key }),
  setVoiceTrack: (key) => set({ voiceTrack: key }),
  setVoiceVolume: (v) => set({ voiceVolume: v }),
  setWatermark: (key) => set({ watermark: key }),
  setWatermarkPosition: (pos) => set({ watermarkPosition: pos }),
  setWatermarkOpacity: (opacity) => set({ watermarkOpacity: opacity }),
  setWatermarkScale: (scale) => set({ watermarkScale: scale }),
  setIconStyle: (style) => set({ iconStyle: style }),

  updateScene: (i, patch) =>
    set((state) => {
      const scenes = state.scenes.slice();
      const current = scenes[i];
      if (!current) return {};
      scenes[i] = { ...current, ...patch } as Scene;
      return { scenes };
    }),

  addItem: () =>
    set((state) => {
      const idx = state.itemCount();
      const newItem = makeItem(state.activeTemplate, idx);
      const quizIdx = state.scenes.findIndex((s) => s.type === 'quiz');
      const insertAt = quizIdx === -1 ? state.scenes.length : quizIdx;
      const scenes = [...state.scenes.slice(0, insertAt), newItem, ...state.scenes.slice(insertAt)];
      return { scenes, selectedSceneIndex: insertAt };
    }),

  removeItem: (i) =>
    set((state) => {
      if (state.itemCount() <= 1) return {};
      const scenes = state.scenes.filter((_, idx) => idx !== i);
      const selectedSceneIndex = Math.max(0, Math.min(state.selectedSceneIndex, scenes.length - 1));
      return { scenes, selectedSceneIndex };
    }),

  setItemCount: (n) =>
    set((state) => {
      let scenes = state.scenes.slice();
      let current = scenes.filter((s) => s.type === 'item').length;
      while (current < n && current < 10) {
        const newItem = makeItem(state.activeTemplate, current);
        const quizIdx = scenes.findIndex((s) => s.type === 'quiz');
        const insertAt = quizIdx === -1 ? scenes.length : quizIdx;
        scenes = [...scenes.slice(0, insertAt), newItem, ...scenes.slice(insertAt)];
        current++;
      }
      while (current > n && current > 1) {
        for (let i = scenes.length - 1; i >= 0; i--) {
          if (scenes[i]?.type === 'item') {
            scenes.splice(i, 1);
            break;
          }
        }
        current--;
      }
      const selectedSceneIndex = Math.min(state.selectedSceneIndex, scenes.length - 1);
      return { scenes, selectedSceneIndex };
    }),

  loadScript: (script) =>
    set({
      activeTemplate: script.template,
      scenes: script.scenes,
      selectedSceneIndex: 0,
      width: script.width ?? get().width,
      height: script.height ?? get().height,
      fps: script.fps ?? get().fps,
      music: script.music ?? get().music,
      musicVolume: script.musicVolume ?? get().musicVolume,
      background: script.background ?? get().background,
      voiceTrack: script.voiceTrack ?? get().voiceTrack,
      voiceVolume: script.voiceVolume ?? get().voiceVolume,
      watermark: script.watermark ?? get().watermark,
      watermarkPosition: script.watermarkPosition ?? get().watermarkPosition,
      watermarkOpacity: script.watermarkOpacity ?? get().watermarkOpacity,
      watermarkScale: script.watermarkScale ?? get().watermarkScale,
      iconStyle: script.iconStyle ?? get().iconStyle,
    }),

  toScript: () => {
    const {
      activeTemplate, scenes, width, height, fps,
      music, musicVolume, background, voiceTrack, voiceVolume,
      watermark, watermarkPosition, watermarkOpacity, watermarkScale, iconStyle,
    } = get();
    return {
      template: activeTemplate, scenes, width, height, fps,
      music, musicVolume, background, voiceTrack, voiceVolume,
      watermark, watermarkPosition, watermarkOpacity, watermarkScale, iconStyle,
    };
  },

  resetToDefault: () => set(defaultState()),

  /**
   * Auto-sizes a scene's `duration` around the actual narration audio for
   * it, so a slower-than-expected voice recording never gets cut off by the
   * scene's Sequence boundary (see MainComposition.tsx) — the bug this
   * exists to fix. Called after any voice upload/generate/removal with the
   * current sceneIndex:lineKey -> measured-seconds map (see voiceoverStore's
   * lineDurations). Multi-beat scenes (intro/outro/subscribe) sum all of
   * their beats, using the measured duration where known and a word-count
   * estimate for any beat that doesn't have custom audio yet — so uploading
   * just one beat's voice still produces a sensible total. Single-line
   * scenes need an actual measurement to act (no point re-estimating from
   * their own already-fixed text), so with none yet, this is a no-op.
   */
  adjustSceneDurationForVoice: (sceneIndex, lineDurations) => {
    const scenes = get().scenes;
    const scene = scenes[sceneIndex];
    if (!scene) return;

    let totalSeconds: number;

    if (scene.type === 'intro' || scene.type === 'outro' || scene.type === 'subscribe') {
      const beats = scene.type === 'intro' ? introBeats(scene) : scene.type === 'outro' ? outroBeats(scene) : subscribeBeats(scene);
      if (beats.length === 0) return;
      const beatDurations = scene.beatDurations as Record<string, number> | undefined;
      totalSeconds = beats.reduce((sum, b) => {
        // A manually-pinned beat duration (see beatDurations on the scene)
        // always wins — it's an explicit choice, so don't let a fresh voice
        // measurement or word-count estimate override it here.
        const pinned = beatDurations?.[b.key];
        if (typeof pinned === 'number' && pinned > 0) return sum + pinned;
        const measured = lineDurations[`${sceneIndex}:${b.key}`];
        return sum + (measured ?? estimateSecondsFromText(b.text));
      }, 0);
    } else {
      const measured = lineDurations[`${sceneIndex}:main`];
      if (measured == null) return;
      totalSeconds = measured;
    }

    const nextDuration = Math.max(MIN_SCENE_DURATION_SECONDS, Math.round((totalSeconds + VOICE_DURATION_PAD_SECONDS) * 10) / 10);
    if (nextDuration === scene.duration) return;

    const nextScenes = scenes.slice();
    nextScenes[sceneIndex] = { ...scene, duration: nextDuration } as Scene;
    set({ scenes: nextScenes });
  },

  /**
   * Scales every scene's `duration` proportionally so the whole video's
   * total length matches `targetSeconds` — used when a whole-video voice
   * track is uploaded (see NarrationPanel.tsx), since that's one continuous
   * recording meant to span the entire video, not any single scene. Keeps
   * each scene's relative pacing (a scene that was twice as long as another
   * still is afterward), with a small floor per scene so none gets crushed
   * to nothing; any rounding slack from that floor is redistributed across
   * the other scenes so the total still lands on target.
   */
  scaleScenesToDuration: (targetSeconds) => {
    const scenes = get().scenes;
    if (scenes.length === 0 || !Number.isFinite(targetSeconds) || targetSeconds <= 0) return;

    const MIN_SCENE_DURATION = 2;
    const currentTotal = scenes.reduce((sum, s) => sum + s.duration, 0);
    if (currentTotal <= 0) return;

    const scale = targetSeconds / currentTotal;
    let nextScenes = scenes.map((s) => ({ ...s, duration: Math.max(MIN_SCENE_DURATION, Math.round(s.duration * scale * 10) / 10) } as Scene));

    // If floor-clamping made the total overshoot the target (common when
    // scaling way down), redistribute the difference across the scenes that
    // weren't clamped, proportional to their own new size.
    const newTotal = nextScenes.reduce((sum, s) => sum + s.duration, 0);
    const diff = targetSeconds - newTotal;
    if (Math.abs(diff) > 0.05) {
      const adjustableTotal = nextScenes.reduce((sum, s) => (s.duration > MIN_SCENE_DURATION + 0.05 ? sum + s.duration : sum), 0);
      if (adjustableTotal > 0) {
        nextScenes = nextScenes.map((s) => {
          if (s.duration <= MIN_SCENE_DURATION + 0.05) return s;
          const share = s.duration / adjustableTotal;
          const adjusted = Math.max(MIN_SCENE_DURATION, Math.round((s.duration + diff * share) * 10) / 10);
          return { ...s, duration: adjusted } as Scene;
        });
      }
    }

    set({ scenes: nextScenes });
  },
}));

export function itemSceneAt(scenes: Scene[], i: number): ItemScene | null {
  const s = scenes[i];
  return s && s.type === 'item' ? s : null;
}
