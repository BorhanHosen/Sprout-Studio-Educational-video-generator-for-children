import { NextRequest, NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { VideoScript } from '../../../types/scene';
import { AssetLibrary } from '../../../lib/assets';
import { readManifest } from '../assets/manifest';
import { prepareVoiceover } from '../../../lib/tts/prepare';

export const runtime = 'nodejs';
export const maxDuration = 300;

// Renders just the audio track of the video — all narration (TTS-generated,
// per-line uploads, and the whole-video voice track), background music, and
// nothing else — as a standalone MP3 or WAV. Shares the exact same
// composition/inputProps setup as /api/render so the audio mix always
// matches what the video itself would produce.
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      script: VideoScript;
      customAssets?: Partial<AssetLibrary> | null;
      voiceover?: Record<string, string>;
      format?: 'mp3' | 'wav';
    };
    const { script } = body;
    if (!script || !Array.isArray(script.scenes) || script.scenes.length === 0) {
      return NextResponse.json({ error: 'A script with at least one scene is required' }, { status: 400 });
    }
    const format: 'mp3' | 'wav' = body.format === 'wav' ? 'wav' : 'mp3';

    const customAssets = body.customAssets ?? readManifest();

    let voiceover = body.voiceover;
    if (!voiceover) {
      const result = await prepareVoiceover(script.scenes);
      voiceover = result.voiceover;
    }

    const entry = path.join(process.cwd(), 'src', 'remotion', 'index.ts');
    const bundleLocation = await bundle({ entryPoint: entry });

    const inputProps = { script, customAssets, voiceover };

    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: 'SproutVideo',
      inputProps,
    });

    const outDir = path.join(os.tmpdir(), 'sprout-studio-renders');
    fs.mkdirSync(outDir, { recursive: true });
    const outputLocation = path.join(outDir, `sprout-audio-${Date.now()}.${format}`);

    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: format, // 'mp3' | 'wav' — Remotion renders audio-only output for these
      outputLocation,
      inputProps,
    });

    const fileBuffer = fs.readFileSync(outputLocation);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': format === 'wav' ? 'audio/wav' : 'audio/mpeg',
        'Content-Disposition': `attachment; filename="sprout-audio.${format}"`,
      },
    });
  } catch (err) {
    console.error('Audio render failed:', err);
    return NextResponse.json({ error: 'Audio render failed', detail: String(err) }, { status: 500 });
  }
}
