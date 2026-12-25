import React from 'react';
import { Audio, Sequence, staticFile, useVideoConfig } from 'remotion';
import { Scene } from '../../types/scene';
import { narrationLinesForScene, voiceoverMapKey } from '../../lib/tts/scriptText';

export const NarrationLayer: React.FC<{
  scene: Scene;
  sceneIndex: number;
  voiceover?: Record<string, string>;
  volume?: number;
}> = ({ scene, sceneIndex, voiceover, volume = 1.0 }) => {
  const { fps } = useVideoConfig();
  if (!voiceover) return null;

  const lines = narrationLinesForScene(scene);

  return (
    <>
      {lines.map((line) => {
        const src = voiceover[voiceoverMapKey(sceneIndex, line.key)];
        if (!src) return null;
        const from = Math.round(line.atSeconds * fps);
        return (
          <Sequence key={line.key} from={from} showInTimeline={false}>
            <Audio src={staticFile(src)} volume={volume} />
          </Sequence>
        );
      })}
    </>
  );
};
