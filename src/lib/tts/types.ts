export interface SynthesizeParams {
  text: string;
  voice: string;
  speed?: number; // 0.5–2.0, provider-dependent
}

export interface TTSProvider {
  id: string;
  label: string;
  voices: { id: string; label: string }[];
  defaultVoice: string;
  outputExt: 'mp3' | 'wav';
  requiresApiKey: boolean;
  /** Returns raw audio bytes (format matches `outputExt`). Throws with a
   * human-readable message on failure. Server-side only. */
  synthesize(params: SynthesizeParams): Promise<Buffer>;
}
