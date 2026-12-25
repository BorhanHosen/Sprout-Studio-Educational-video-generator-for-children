import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { z } from 'zod';
import { mainCompositionSchema } from '../types/scene';
import { sceneDurationFrames, totalDurationInFrames } from '../lib/duration';
import { mergeLibrary } from '../lib/assets';
import { resolveMusic, resolveVoiceTrack, resolveWatermark } from '../lib/resolveAssets';
import { IntroScene } from './scenes/IntroScene';
import { ItemScene } from './scenes/ItemScene';
import { QuizScene } from './scenes/QuizScene';
import { AnswerScene } from './scenes/AnswerScene';
import { ReviewScene } from './scenes/ReviewScene';
import { SubscribeScene } from './scenes/SubscribeScene';
import { OutroScene } from './scenes/OutroScene';
import { MusicLayer } from './components/MusicLayer';
import { VoiceTrackLayer } from './components/VoiceTrackLayer';
import { WatermarkLayer } from './components/WatermarkLayer';

export type MainCompositionProps = z.infer<typeof mainCompositionSchema>;

const DEFAULT_MUSIC_VOLUME = 0.35;
const DEFAULT_VOICE_VOLUME = 1.0;

// One template, many videos: this component never branches on template name —
// only on scene `type`. New categories (Shapes, Numbers, ...) require zero new code,
// just a new VideoScript JSON (see src/lib/sceneBuilders.ts + types/template.ts).
export const MainComposition: React.FC<MainCompositionProps> = ({ script, customAssets, voiceover }) => {
  const fps = script.fps ?? 30;
  const width = script.width ?? 1080;
  const height = script.height ?? 1920;
  const library = mergeLibrary(customAssets);
  const music = resolveMusic(script, library);
  const voiceTrack = resolveVoiceTrack(script, library);
  const watermark = resolveWatermark(script, library);
  const musicVolume = script.musicVolume ?? DEFAULT_MUSIC_VOLUME;
  const voiceVolume = script.voiceVolume ?? DEFAULT_VOICE_VOLUME;
  let startFrame = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#EDE9FB' }}>
      {/* Two independent audio channels for the whole video, mixed together:
          music (looping background bed) and voice (narration — TTS lines,
          per-line uploads, and/or this one whole-video recording). Both are
          independent of scene boundaries. */}
      <MusicLayer src={music?.file} playDurationInFrames={totalDurationInFrames(script)} volume={musicVolume} />
      <VoiceTrackLayer src={voiceTrack?.file} volume={voiceVolume} />
      {script.scenes.map((scene, i) => {
        const durationInFrames = sceneDurationFrames(scene, fps);
        const from = startFrame;
        startFrame += durationInFrames;

        return (
          <Sequence key={i} from={from} durationInFrames={durationInFrames} name={`Scene_${i + 1}_${scene.type}`}>
            {scene.type === 'intro' && (
              <IntroScene scene={scene} width={width} height={height} library={library} sceneIndex={i} voiceover={voiceover} videoBackground={script.background} voiceVolume={voiceVolume} templateName={script.template} iconStyle={script.iconStyle} />
            )}
            {scene.type === 'item' && (
              <ItemScene scene={scene} width={width} height={height} library={library} sceneIndex={i} voiceover={voiceover} videoBackground={script.background} voiceVolume={voiceVolume} templateName={script.template} iconStyle={script.iconStyle} />
            )}
            {scene.type === 'quiz' && (
              <QuizScene scene={scene} width={width} height={height} library={library} sceneIndex={i} voiceover={voiceover} videoBackground={script.background} voiceVolume={voiceVolume} templateName={script.template} iconStyle={script.iconStyle} />
            )}
            {scene.type === 'answer' && (
              <AnswerScene scene={scene} width={width} height={height} library={library} sceneIndex={i} voiceover={voiceover} videoBackground={script.background} voiceVolume={voiceVolume} templateName={script.template} iconStyle={script.iconStyle} />
            )}
            {scene.type === 'review' && (
              <ReviewScene scene={scene} width={width} height={height} library={library} sceneIndex={i} voiceover={voiceover} videoBackground={script.background} voiceVolume={voiceVolume} templateName={script.template} iconStyle={script.iconStyle} />
            )}
            {scene.type === 'subscribe' && (
              <SubscribeScene scene={scene} width={width} height={height} library={library} sceneIndex={i} voiceover={voiceover} videoBackground={script.background} voiceVolume={voiceVolume} templateName={script.template} />
            )}
            {scene.type === 'outro' && (
              <OutroScene scene={scene} width={width} height={height} library={library} sceneIndex={i} voiceover={voiceover} videoBackground={script.background} voiceVolume={voiceVolume} templateName={script.template} iconStyle={script.iconStyle} />
            )}
          </Sequence>
        );
      })}
      {/* Rendered last so it paints on top of every scene, for the whole video. */}
      <WatermarkLayer
        src={watermark?.file}
        position={script.watermarkPosition}
        opacity={script.watermarkOpacity}
        scale={script.watermarkScale}
      />
    </AbsoluteFill>
  );
};
