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

// NOTE: bundling on every request is intentionally simple for this scaffold.
// For production, cache the bundle (e.g. build it once at server start, or
// use Remotion Lambda / a render queue) instead of re-bundling per request.
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      script: VideoScript;
      customAssets?: Partial<AssetLibrary> | null;
      voiceover?: Record<string, string>;
    };
    const { script } = body;
    if (!script || !Array.isArray(script.scenes) || script.scenes.length === 0) {
      return NextResponse.json({ error: 'A script with at least one scene is required' }, { status: 400 });
    }
    // If the caller didn't include the uploaded-asset manifest (e.g. the CLI script,
    // or an older client), fall back to whatever is currently on disk so uploads
    // still show up in renders without every caller having to know about them.
    const customAssets = body.customAssets ?? readManifest();

    // Same idea for narration: if the client didn't already generate/attach a
    // voiceover map, try to synthesize it now (cache-aware — free on repeat
    // renders of the same lines). Silently skipped if no API key is configured.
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
    const outputLocation = path.join(outDir, `sprout-${Date.now()}.mp4`);

    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: 'h264',
      outputLocation,
      inputProps,
    });

    const fileBuffer = fs.readFileSync(outputLocation);
    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Disposition': 'attachment; filename="sprout-video.mp4"',
      },
    });
  } catch (err) {
    console.error('Render failed:', err);
    return NextResponse.json({ error: 'Render failed', detail: String(err) }, { status: 500 });
  }
}
