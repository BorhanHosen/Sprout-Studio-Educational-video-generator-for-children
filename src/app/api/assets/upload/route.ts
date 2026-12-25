import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { AssetEntry, BackgroundEntry } from '../../../../lib/assets';
import { categoryDir, readManifest, slugify, writeManifest } from '../manifest';

export const runtime = 'nodejs';

const CATEGORIES = ['mascot', 'objects', 'backgrounds', 'music', 'watermarks', 'voiceTracks', 'channelLogos'] as const;
type Category = (typeof CATEGORIES)[number];

const IMAGE_CATEGORIES = new Set<Category>(['mascot', 'objects', 'backgrounds', 'watermarks', 'channelLogos']);

const AUDIO_CATEGORIES = new Set<Category>(['music', 'voiceTracks']);

function extensionFor(category: Category, mimeType: string, filename: string): string | null {
  if (AUDIO_CATEGORIES.has(category)) {
    if (mimeType.includes('mpeg') || filename.toLowerCase().endsWith('.mp3')) return 'mp3';
    if (mimeType.includes('wav') || filename.toLowerCase().endsWith('.wav')) return 'wav';
    if (mimeType.includes('ogg') || filename.toLowerCase().endsWith('.ogg')) return 'ogg';
    if (mimeType.includes('m4a') || mimeType.includes('mp4') || filename.toLowerCase().endsWith('.m4a')) return 'm4a';
    return null;
  }
  return mimeType.includes('png') ? 'png' : null;
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const category = form.get('category');
    const file = form.get('file');
    const labelInput = form.get('label');
    const tagsInput = form.get('tags');
    const orientationInput = form.get('orientation');
    const widthInput = form.get('width');
    const heightInput = form.get('height');

    if (typeof category !== 'string' || !CATEGORIES.includes(category as Category)) {
      return NextResponse.json({ error: `category must be one of ${CATEGORIES.join(', ')}` }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'file is required' }, { status: 400 });
    }

    const cat = category as Category;
    const ext = extensionFor(cat, file.type, file.name);
    if (!ext) {
      return NextResponse.json(
        { error: IMAGE_CATEGORIES.has(cat) ? 'only PNG uploads are supported' : 'only MP3/WAV/OGG/M4A uploads are supported' },
        { status: 400 }
      );
    }
    const maxSize = IMAGE_CATEGORIES.has(cat) ? 8 * 1024 * 1024 : 20 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({ error: `file too large (max ${Math.round(maxSize / 1024 / 1024)}MB)` }, { status: 400 });
    }

    const label = typeof labelInput === 'string' && labelInput.trim() ? labelInput.trim() : slugify(file.name);
    const tags = typeof tagsInput === 'string' ? tagsInput.split(',').map((t) => t.trim()).filter(Boolean) : [];

    const manifest = readManifest();
    const existingKeys = new Set(
      [...manifest.mascot, ...manifest.objects, ...manifest.backgrounds, ...manifest.music, ...manifest.watermarks, ...manifest.voiceTracks, ...manifest.channelLogos].map((a) => a.key)
    );

    let key = slugify(label || file.name);
    let attempt = 1;
    while (existingKeys.has(key)) {
      key = `${slugify(label || file.name)}-${attempt++}`;
    }

    const dir = categoryDir(cat);
    fs.mkdirSync(dir, { recursive: true });
    const filename = `${key}.${ext}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(path.join(dir, filename), bytes);

    const publicPath = `/${cat}/${filename}`;

    if (cat === 'backgrounds') {
      const orientation =
        orientationInput === 'portrait' || orientationInput === 'landscape' || orientationInput === 'square'
          ? orientationInput
          : 'portrait';
      const fallbackSize =
        orientation === 'landscape' ? { w: 1920, h: 1080 } : orientation === 'square' ? { w: 1080, h: 1080 } : { w: 1080, h: 1920 };
      const width = typeof widthInput === 'string' && Number(widthInput) > 0 ? Number(widthInput) : fallbackSize.w;
      const height = typeof heightInput === 'string' && Number(heightInput) > 0 ? Number(heightInput) : fallbackSize.h;
      const entry: BackgroundEntry = { key, file: publicPath, label, orientation, width, height };
      manifest.backgrounds.push(entry);
    } else {
      const entry: AssetEntry = { key, file: publicPath, label, tags: tags.length ? tags : [label.toLowerCase()] };
      manifest[cat].push(entry);
    }

    writeManifest(manifest);

    return NextResponse.json({ ok: true, category: cat, entry: { key, file: publicPath, label }, manifest });
  } catch (err) {
    console.error('Asset upload failed:', err);
    return NextResponse.json({ error: 'Upload failed', detail: String(err) }, { status: 500 });
  }
}
