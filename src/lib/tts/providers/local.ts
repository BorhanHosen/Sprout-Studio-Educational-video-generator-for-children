import os from 'os';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFile } from 'child_process';
import { SynthesizeParams, TTSProvider } from '../types';

function tempWavPath(): string {
  return path.join(os.tmpdir(), `sprout-tts-${crypto.randomBytes(8).toString('hex')}.wav`);
}

/** Windows (SAPI via PowerShell, built into every Windows install) and
 * macOS (the `say` command, built-in) both go through the `say` npm package. */
async function synthesizeWithSay({ text, voice, speed }: SynthesizeParams): Promise<Buffer> {
  // Lazy-required: this module isn't needed (and its native child-process
  // calls aren't relevant) on Linux, which uses espeak-ng directly below.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const say = require('say');
  const file = tempWavPath();
  await new Promise<void>((resolve, reject) => {
    say.export(text, voice === 'default' ? undefined : voice, speed ?? 1.0, file, (err: Error | null) => {
      if (err) reject(err);
      else resolve();
    });
  });
  try {
    return fs.readFileSync(file);
  } finally {
    fs.unlink(file, () => {});
  }
}

/** Linux: shell out to espeak-ng directly (no npm package needed for this path).
 * `say` doesn't support file export on Linux at all. */
async function synthesizeWithEspeak({ text, speed }: SynthesizeParams): Promise<Buffer> {
  const file = tempWavPath();
  const wpm = Math.round(165 * (speed ?? 1.0)); // espeak-ng default is ~175wpm
  await new Promise<void>((resolve, reject) => {
    execFile('espeak-ng', ['-w', file, '-s', String(wpm), '--', text], (err) => {
      if (err) {
        reject(
          new Error(
            'espeak-ng is not installed. Install it for free offline narration on Linux (e.g. `apt install espeak-ng`), or switch to the OpenAI provider.'
          )
        );
      } else {
        resolve();
      }
    });
  });
  try {
    return fs.readFileSync(file);
  } finally {
    fs.unlink(file, () => {});
  }
}

export const localProvider: TTSProvider = {
  id: 'local',
  label: 'Free (offline, system voice)',
  voices: [{ id: 'default', label: 'System default' }],
  defaultVoice: 'default',
  outputExt: 'wav',
  requiresApiKey: false,

  async synthesize(params: SynthesizeParams): Promise<Buffer> {
    if (!params.text.trim()) {
      throw new Error('Cannot synthesize empty text.');
    }
    const platform = os.platform();
    if (platform === 'win32' || platform === 'darwin') {
      return synthesizeWithSay(params);
    }
    return synthesizeWithEspeak(params);
  },
};
