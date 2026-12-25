import { SynthesizeParams, TTSProvider } from '../types';

// Model/voice names per OpenAI's TTS API as of this project's knowledge cutoff.
// Override via env if OpenAI has since renamed/added models or voices —
// nothing else in the app needs to change.
const MODEL = process.env.OPENAI_TTS_MODEL || 'tts-1';

const VOICES = [
  { id: 'alloy', label: 'Alloy (neutral)' },
  { id: 'echo', label: 'Echo (warm)' },
  { id: 'fable', label: 'Fable (expressive)' },
  { id: 'nova', label: 'Nova (bright)' },
  { id: 'onyx', label: 'Onyx (deep)' },
  { id: 'shimmer', label: 'Shimmer (soft)' },
];

export const openaiProvider: TTSProvider = {
  id: 'openai',
  label: 'OpenAI (cloud, needs billing)',
  voices: VOICES,
  defaultVoice: process.env.OPENAI_TTS_VOICE || 'nova',
  outputExt: 'mp3',
  requiresApiKey: true,

  async synthesize({ text, voice, speed }: SynthesizeParams): Promise<Buffer> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      throw new Error(
        'OPENAI_API_KEY is not set. Add it to .env.local to enable narration generation (see README).'
      );
    }
    if (!text.trim()) {
      throw new Error('Cannot synthesize empty text.');
    }

    const res = await fetch('https://api.openai.com/v1/audio/speech', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        input: text,
        voice,
        response_format: 'mp3',
        speed: speed ?? 1.0,
      }),
    });

    if (!res.ok) {
      let detail = '';
      try {
        detail = await res.text();
      } catch {
        // ignore
      }
      throw new Error(`OpenAI TTS request failed (${res.status}): ${detail || res.statusText}`);
    }

    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  },
};
