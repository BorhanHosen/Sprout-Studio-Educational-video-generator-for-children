import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export const runtime = 'nodejs';

const VOICE_DIR = path.join(process.cwd(), 'public', 'voice');

function extensionFor(mimeType: string, filename: string): string | null {
  if (mimeType.includes('mpeg') || filename.toLowerCase().endsWith('.mp3')) return 'mp3';
  if (mimeType.includes('wav') || filename.toLowerCase().endsWith('.wav')) return 'wav';
  if (mimeType.includes('ogg') || filename.toLowerCase().endsWith('.ogg')) return 'ogg';
  if (mimeType.includes('m4a') || mimeType.includes('mp4') || filename.toLowerCase().endsWith('.m4a')) return 'm4a';
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const file = form.get('file');
    const sceneIndex = form.get('sceneIndex');
    const lineKey = form.get('lineKey');

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'file is required' }, { status: 400 });
    }
    if (typeof sceneIndex !== 'string' || typeof lineKey !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(lineKey)) {
      return NextResponse.json({ error: 'sceneIndex and lineKey are required' }, { status: 400 });
    }
    const ext = extensionFor(file.type, file.name);
    if (!ext) {
      return NextResponse.json({ error: 'only MP3/WAV/OGG/M4A uploads are supported' }, { status: 400 });
    }
    if (file.size > 20 * 1024 * 1024) {
      return NextResponse.json({ error: 'file too large (max 20MB)' }, { status: 400 });
    }

    fs.mkdirSync(VOICE_DIR, { recursive: true });
    // Content-hashed suffix so re-uploading a replacement for the same line
    // doesn't collide with (or get shadowed by browser-cached) the old file.
    const hash = crypto.randomBytes(6).toString('hex');
    const filename = `custom-${sceneIndex}-${lineKey}-${hash}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(VOICE_DIR, filename), bytes);

    return NextResponse.json({ ok: true, url: `/voice/${filename}` });
  } catch (err) {
    console.error('Voice upload failed:', err);
    return NextResponse.json({ error: 'Voice upload failed', detail: String(err) }, { status: 500 });
  }
}
