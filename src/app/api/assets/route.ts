import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { readManifest, writeManifest, categoryDir } from './manifest';

export const runtime = 'nodejs';

export async function GET() {
  const library = readManifest();
  return NextResponse.json(library);
}

const CATEGORIES = ['mascot', 'objects', 'backgrounds', 'music', 'watermarks', 'voiceTracks', 'channelLogos'] as const;

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category');
  const key = searchParams.get('key');
  if (!category || !key || !CATEGORIES.includes(category as (typeof CATEGORIES)[number])) {
    return NextResponse.json({ error: 'category and key query params are required' }, { status: 400 });
  }
  const cat = category as (typeof CATEGORIES)[number];
  const manifest = readManifest();

  let removedFile: string | null = null;
  if (cat === 'mascot') {
    const found = manifest.mascot.find((a) => a.key === key);
    removedFile = found?.file ?? null;
    manifest.mascot = manifest.mascot.filter((a) => a.key !== key);
  } else if (cat === 'objects') {
    const found = manifest.objects.find((a) => a.key === key);
    removedFile = found?.file ?? null;
    manifest.objects = manifest.objects.filter((a) => a.key !== key);
  } else if (cat === 'music') {
    const found = manifest.music.find((a) => a.key === key);
    removedFile = found?.file ?? null;
    manifest.music = manifest.music.filter((a) => a.key !== key);
  } else if (cat === 'watermarks') {
    const found = manifest.watermarks.find((a) => a.key === key);
    removedFile = found?.file ?? null;
    manifest.watermarks = manifest.watermarks.filter((a) => a.key !== key);
  } else if (cat === 'voiceTracks') {
    const found = manifest.voiceTracks.find((a) => a.key === key);
    removedFile = found?.file ?? null;
    manifest.voiceTracks = manifest.voiceTracks.filter((a) => a.key !== key);
  } else if (cat === 'channelLogos') {
    const found = manifest.channelLogos.find((a) => a.key === key);
    removedFile = found?.file ?? null;
    manifest.channelLogos = manifest.channelLogos.filter((a) => a.key !== key);
  } else {
    const found = manifest.backgrounds.find((a) => a.key === key);
    removedFile = found?.file ?? null;
    manifest.backgrounds = manifest.backgrounds.filter((a) => a.key !== key);
  }

  if (removedFile === null) {
    return NextResponse.json({ error: 'asset not found (built-in assets cannot be deleted here)' }, { status: 404 });
  }

  writeManifest(manifest);
  try {
    fs.unlinkSync(path.join(categoryDir(cat), path.basename(removedFile)));
  } catch {
    // file may already be gone; manifest is the source of truth
  }
  return NextResponse.json({ ok: true, manifest });
}
