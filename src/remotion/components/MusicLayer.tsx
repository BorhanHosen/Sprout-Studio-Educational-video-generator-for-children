import React, { useEffect, useState } from 'react';
import { Audio, Loop, cancelRender, continueRender, delayRender, staticFile, useVideoConfig } from 'remotion';
import { getAudioDurationInSeconds } from '@remotion/media-utils';

/**
 * Plays ONE looping music track across the given duration (the whole video,
 * per the video-level `music` field on VideoScript — not per-scene). The
 * track's length is probed at render/preview time via @remotion/media-utils
 * instead of a hand-maintained duration table, so uploaded tracks of any
 * length loop correctly with no extra configuration.
 */
export const MusicLayer: React.FC<{ src?: string; playDurationInFrames: number; volume?: number }> = ({
  src,
  playDurationInFrames,
  volume = 0.35,
}) => {
  const { fps } = useVideoConfig();
  const [handle] = useState(() => delayRender('Measuring background music duration'));
  const [loopFrames, setLoopFrames] = useState<number | null>(null);

  useEffect(() => {
    if (!src) {
      continueRender(handle);
      return;
    }
    let cancelled = false;
    getAudioDurationInSeconds(staticFile(src))
      .then((seconds) => {
        if (cancelled) return;
        setLoopFrames(Math.max(1, Math.round((seconds ?? 8) * fps)));
        continueRender(handle);
      })
      .catch((err) => {
        if (cancelled) return;
        cancelRender(err);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  if (!src || loopFrames === null) return null;

  return (
    <Loop durationInFrames={loopFrames} times={Math.max(1, Math.ceil(playDurationInFrames / loopFrames))}>
      <Audio src={staticFile(src)} volume={volume} />
    </Loop>
  );
};
