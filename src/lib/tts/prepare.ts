import { Scene } from '../../types/scene';
import { narrationLinesForScript } from './scriptText';
import { getProvider } from './providers';
import { cacheKey, cachedFile, writeCache } from './cache';

export interface PrepareVoiceoverOptions {
  providerId?: string;
  voice?: string;
  speed?: number;
}

export interface PrepareVoiceoverResult {
  voiceover: Record<string, string>; // "sceneIndex:lineKey" -> "/voice/<hash>.mp3"
  generated: number; // how many lines actually hit the TTS API (vs. cache hits)
  cached: number;
  errors: { key: string; message: string }[];
}

/**
 * Synthesizes (or reuses cached) narration for every line across a script.
 * Never throws for individual line failures — e.g. a missing API key results
 * in an empty `voiceover` map and one entry per line in `errors`, so a render
 * can still proceed silently (no narration) instead of failing outright.
 */
export async function prepareVoiceover(scenes: Scene[], opts: PrepareVoiceoverOptions = {}): Promise<PrepareVoiceoverResult> {
  const provider = getProvider(opts.providerId);
  const voice = opts.voice || provider.defaultVoice;
  const speed = opts.speed ?? 1.0;

  const lines = narrationLinesForScript(scenes);
  const voiceover: Record<string, string> = {};
  const errors: { key: string; message: string }[] = [];
  let generated = 0;
  let cached = 0;

  for (const line of lines) {
    const mapKey = `${line.sceneIndex}:${line.key}`;
    if (!line.text.trim()) continue;

    const key = cacheKey(provider.id, voice, speed, line.text);
    const existing = cachedFile(key, provider.outputExt);
    if (existing.exists) {
      voiceover[mapKey] = existing.publicPath;
      cached += 1;
      continue;
    }

    try {
      const bytes = await provider.synthesize({ text: line.text, voice, speed });
      const publicPath = writeCache(key, provider.outputExt, bytes);
      voiceover[mapKey] = publicPath;
      generated += 1;
    } catch (err) {
      errors.push({ key: mapKey, message: err instanceof Error ? err.message : String(err) });
    }
  }

  return { voiceover, generated, cached, errors };
}
