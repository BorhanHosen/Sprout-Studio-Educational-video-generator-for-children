'use client';

import React, { useMemo } from 'react';
import { Player } from '@remotion/player';
import { MainComposition } from '../../remotion/MainComposition';
import { VideoScript } from '../../types/scene';
import { AssetLibrary } from '../../lib/assets';
import { totalDurationInFrames } from '../../lib/duration';

const BEZEL_MAX_H = 560;
const BEZEL_MAX_W = 380;

export function PreviewStage({
  script,
  compLabel,
  customAssets,
  voiceover,
}: {
  script: VideoScript;
  compLabel: string;
  customAssets?: AssetLibrary | null;
  voiceover?: Record<string, string>;
}) {
  const fps = script.fps ?? 30;
  const width = script.width ?? 1080;
  const height = script.height ?? 1920;
  const durationInFrames = useMemo(() => Math.max(1, totalDurationInFrames(script)), [script]);

  const ratio = width / height;
  let bezelW: number;
  let bezelH: number;
  if (ratio >= 1) {
    bezelW = Math.min(BEZEL_MAX_W, BEZEL_MAX_H * ratio);
    bezelH = bezelW / ratio;
  } else {
    bezelH = Math.min(BEZEL_MAX_H, BEZEL_MAX_W / ratio);
    bezelW = bezelH * ratio;
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-7 py-9 gap-5">
      <div className="flex items-center gap-2 text-[12px] mono" style={{ color: 'var(--ink-faint)' }}>
        <span
          className="w-[7px] h-[7px] rounded-full"
          style={{ background: 'var(--teal)', boxShadow: '0 0 0 3px var(--teal-wash)' }}
        />
        <span>{compLabel}</span>
      </div>

      <div
        className="rounded-[22px] p-3.5 flex flex-col gap-2.5 transition-all duration-200"
        style={{ background: 'var(--ink)', boxShadow: '0 20px 48px rgba(33,31,54,0.16)', width: bezelW, height: bezelH + 8 }}
      >
        <div className="relative rounded-xl overflow-hidden flex-1" style={{ background: '#000' }}>
          <Player
            component={MainComposition}
            inputProps={{ script, customAssets: customAssets ?? undefined, voiceover }}
            durationInFrames={durationInFrames}
            fps={fps}
            compositionWidth={width}
            compositionHeight={height}
            style={{ width: '100%', height: '100%' }}
            controls
            loop
            clickToPlay
            // Remotion pre-mounts a shared pool of <audio> tags (silent,
            // for autoplay-safety) sized to the busiest moment on the
            // timeline. Default pool is 5; a scene can have up to 4
            // narration beats (intro/outro/subscribe) plus background
            // music plus the whole-video voice track playing at once, and
            // neighboring scenes get pre-mounted too — so 5 isn't enough
            // and throws "Tried to simultaneously mount N <Html5Audio />
            // tags". See https://remotion.dev/docs/player/autoplay#using-the-numberofsharedaudiotags-prop
            numberOfSharedAudioTags={20}
          />
        </div>
      </div>
    </div>
  );
}
