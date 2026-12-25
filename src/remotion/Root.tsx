import React from 'react';
import { Composition } from 'remotion';
import { MainComposition } from './MainComposition';
import { buildDefaultScenes } from '../lib/sceneBuilders';
import { totalDurationInFrames } from '../lib/duration';
import { VideoScript, mainCompositionSchema } from '../types/scene';
import { DEFAULT_FPS, DEFAULT_WIDTH, DEFAULT_HEIGHT } from '../lib/duration';

const defaultScript: VideoScript = {
  template: 'Fruits',
  scenes: buildDefaultScenes('Fruits', 5),
  fps: DEFAULT_FPS,
  width: DEFAULT_WIDTH,
  height: DEFAULT_HEIGHT,
};

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SproutVideo"
        component={MainComposition}
        schema={mainCompositionSchema}
        durationInFrames={totalDurationInFrames(defaultScript)}
        fps={DEFAULT_FPS}
        width={DEFAULT_WIDTH}
        height={DEFAULT_HEIGHT}
        defaultProps={{ script: defaultScript }}
        calculateMetadata={async ({ props }) => {
          const fps = props.script.fps ?? DEFAULT_FPS;
          return {
            durationInFrames: totalDurationInFrames(props.script),
            fps,
            width: props.script.width ?? DEFAULT_WIDTH,
            height: props.script.height ?? DEFAULT_HEIGHT,
          };
        }}
      />
    </>
  );
};
