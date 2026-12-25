import path from 'path';
import fs from 'fs';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import { VideoScript } from '../src/types/scene';
import { AssetLibrary } from '../src/lib/assets';
import { prepareVoiceover } from '../src/lib/tts/prepare';

function readCustomAssets(): AssetLibrary {
  try {
    const raw = fs.readFileSync(path.join(process.cwd(), 'public', 'custom-assets.json'), 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { mascot: [], objects: [], backgrounds: [], music: [], watermarks: [], voiceTracks: [], channelLogos: [] };
  }
}

async function main() {
  const dataArgIdx = process.argv.indexOf('--data');
  const dataPath = (dataArgIdx !== -1 ? process.argv[dataArgIdx + 1] : undefined) ?? 'data/learn-fruits.json';
  const outArgIdx = process.argv.indexOf('--out');
  const outPath = (outArgIdx !== -1 ? process.argv[outArgIdx + 1] : undefined) ?? null;
  const noVoice = process.argv.includes('--no-voice');

  const absDataPath = path.resolve(process.cwd(), dataPath);
  const script: VideoScript = JSON.parse(fs.readFileSync(absDataPath, 'utf-8'));
  const customAssets = readCustomAssets();

  let voiceover: Record<string, string> = {};
  if (!noVoice) {
    console.log('Preparing narration (cached lines are free, new lines call the TTS API)…');
    const result = await prepareVoiceover(script.scenes);
    voiceover = result.voiceover;
    if (result.errors.length) {
      console.warn(`  ${result.errors.length} line(s) skipped: ${result.errors[0]?.message}`);
    }
    console.log(`  ${result.generated} generated, ${result.cached} from cache`);
  }

  console.log(`Bundling Remotion project…`);
  const bundleLocation = await bundle({ entryPoint: path.join(process.cwd(), 'src', 'remotion', 'index.ts') });

  const inputProps = { script, customAssets, voiceover };

  console.log(`Selecting composition…`);
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: 'SproutVideo',
    inputProps,
  });

  const outputLocation =
    outPath ?? path.join(process.cwd(), 'out', `${path.basename(dataPath, '.json')}.mp4`);
  fs.mkdirSync(path.dirname(outputLocation), { recursive: true });

  console.log(`Rendering → ${outputLocation}`);
  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    outputLocation,
    inputProps,
  });

  console.log(`✅ Done: ${outputLocation}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
