import { TTSProvider } from '../types';
import { localProvider } from './local';
import { openaiProvider } from './openai';

// Order matters: this is also the order shown in the Studio's voice picker.
// 'local' first since it works with zero setup.
export const TTS_PROVIDERS: Record<string, TTSProvider> = {
  local: localProvider,
  openai: openaiProvider,
};

export const DEFAULT_PROVIDER_ID = 'local';

export function getProvider(id?: string): TTSProvider {
  return TTS_PROVIDERS[id ?? DEFAULT_PROVIDER_ID] ?? TTS_PROVIDERS[DEFAULT_PROVIDER_ID] ?? localProvider;
}
