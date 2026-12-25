import { NextRequest, NextResponse } from 'next/server';
import { VideoScript } from '../../../../types/scene';
import { prepareVoiceover } from '../../../../lib/tts/prepare';
import { TTS_PROVIDERS } from '../../../../lib/tts/providers';

export const runtime = 'nodejs';
export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { script: VideoScript; provider?: string; voice?: string; speed?: number };
    if (!body.script || !Array.isArray(body.script.scenes)) {
      return NextResponse.json({ error: 'A script with scenes is required' }, { status: 400 });
    }

    const result = await prepareVoiceover(body.script.scenes, {
      providerId: body.provider,
      voice: body.voice,
      speed: body.speed,
    });

    // If every line failed (e.g. no API key at all), surface it as an error the
    // UI can show prominently rather than a silent "0 lines generated".
    if (result.errors.length > 0 && Object.keys(result.voiceover).length === 0) {
      return NextResponse.json(
        { error: result.errors[0]?.message ?? 'Narration generation failed', errors: result.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (err) {
    console.error('Voiceover generation failed:', err);
    return NextResponse.json({ error: 'Voiceover generation failed', detail: String(err) }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    providers: Object.values(TTS_PROVIDERS).map((p) => ({
      id: p.id,
      label: p.label,
      defaultVoice: p.defaultVoice,
      voices: p.voices,
      requiresApiKey: p.requiresApiKey,
    })),
    hasApiKey: Boolean(process.env.OPENAI_API_KEY),
  });
}
