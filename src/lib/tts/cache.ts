import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const VOICE_DIR = path.join(process.cwd(), 'public', 'voice');

export function cacheKey(providerId: string, voice: string, speed: number, text: string): string {
  const hash = crypto.createHash('sha256').update(`${providerId}|${voice}|${speed}|${text}`).digest('hex');
  return hash.slice(0, 24);
}

export function cachedFile(key: string, ext: string): { publicPath: string; diskPath: string; exists: boolean } {
  const filename = `${key}.${ext}`;
  const diskPath = path.join(VOICE_DIR, filename);
  return { publicPath: `/voice/${filename}`, diskPath, exists: fs.existsSync(diskPath) };
}

export function writeCache(key: string, ext: string, bytes: Buffer): string {
  fs.mkdirSync(VOICE_DIR, { recursive: true });
  const { diskPath, publicPath } = cachedFile(key, ext);
  fs.writeFileSync(diskPath, bytes);
  return publicPath;
}
