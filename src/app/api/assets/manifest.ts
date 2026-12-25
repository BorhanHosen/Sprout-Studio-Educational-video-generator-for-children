import fs from 'fs';
import path from 'path';
import { AssetLibrary } from '../../../lib/assets';

const MANIFEST_PATH = path.join(process.cwd(), 'public', 'custom-assets.json');

const EMPTY: AssetLibrary = { mascot: [], objects: [], backgrounds: [], music: [], watermarks: [], voiceTracks: [], channelLogos: [] };

export function readManifest(): AssetLibrary {
  try {
    const raw = fs.readFileSync(MANIFEST_PATH, 'utf-8');
    const parsed = JSON.parse(raw);
    return {
      mascot: Array.isArray(parsed.mascot) ? parsed.mascot : [],
      objects: Array.isArray(parsed.objects) ? parsed.objects : [],
      backgrounds: Array.isArray(parsed.backgrounds) ? parsed.backgrounds : [],
      music: Array.isArray(parsed.music) ? parsed.music : [],
      watermarks: Array.isArray(parsed.watermarks) ? parsed.watermarks : [],
      voiceTracks: Array.isArray(parsed.voiceTracks) ? parsed.voiceTracks : [],
      channelLogos: Array.isArray(parsed.channelLogos) ? parsed.channelLogos : [],
    };
  } catch {
    return { ...EMPTY };
  }
}

export function writeManifest(library: AssetLibrary): void {
  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(library, null, 2), 'utf-8');
}

export function categoryDir(category: 'mascot' | 'objects' | 'backgrounds' | 'music' | 'watermarks' | 'voiceTracks' | 'channelLogos'): string {
  return path.join(process.cwd(), 'public', category);
}

/** Turns a display label (or original filename) into a safe, unique-ish file key. */
export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '') // strip extension
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || 'asset';
}
