import React from 'react';
import { Img, staticFile, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { IntroScene as IntroSceneData } from '../../types/scene';
import { SceneContainer } from '../components/SceneContainer';
import { MascotLayer } from '../components/MascotLayer';
import { NarrationLayer } from '../components/NarrationLayer';
import { floatY, fadeIn } from '../animations/helpers';
import {
  resolveAccentPosition,
  resolveAccentScale,
  resolveBackground,
  resolveChannelLogo,
  resolveContentPosition,
  resolveContentScale,
  resolveIcon,
  resolveIntroBeatMascotPose,
  resolveMascotPose,
  resolveMascotPosition,
  resolveMascotScale,
  resolveMascotSide,
  splitEmojiString,
} from '../../lib/resolveAssets';
import { AssetLibrary } from '../../lib/assets';
import { introBeats, IntroBeat } from '../../lib/tts/scriptText';

export const IntroScene: React.FC<{
  scene: IntroSceneData;
  width: number;
  height: number;
  library: AssetLibrary;
  sceneIndex: number;
  voiceover?: Record<string, string>;
  videoBackground?: string;
  voiceVolume?: number;
  templateName?: string;
  iconStyle?: 'auto' | 'emoji' | 'image';
}> = ({ scene, width, height, library, sceneIndex, voiceover, videoBackground, voiceVolume, templateName, iconStyle }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const bg = resolveBackground(scene, width, height, library, videoBackground, templateName);

  // Split the intro into its four spoken beats (see introBeats()), each
  // owning a slice of the scene's duration proportional to its word count.
  const beats = introBeats(scene).map((b) => ({
    ...b,
    startFrame: Math.round(b.atSeconds * fps),
    durationFrames: Math.max(1, Math.round(b.durationSeconds * fps)),
  }));

  let active: (IntroBeat & { startFrame: number; durationFrames: number }) | undefined;
  for (const b of beats) {
    if (frame >= b.startFrame) active = b;
  }

  const mascot = active ? resolveIntroBeatMascotPose(scene, active, library) : resolveMascotPose(scene, library);
  const localFrame = active ? frame - active.startFrame : frame;
  const durationFrames = active ? active.durationFrames : 30;
  const fadeOutStart = Math.max(durationFrames - 10, 10);

  // Captions cross-fade in as their beat starts and fade out just before
  // the next one takes over, so only one line is ever on screen at once.
  const captionOpacity = active
    ? interpolate(localFrame, [0, 8, fadeOutStart, durationFrames], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : fadeIn(frame, 18, 10);

  const accentOpacity = active
    ? interpolate(localFrame, [0, 10, fadeOutStart, durationFrames], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;
  const accentBob = floatY(frame, fps, 10, 1.8);

  const fallbackText = [scene.greeting, scene.hostIntro, scene.channelWelcome, scene.topic, scene.callToAction]
    .filter(Boolean)
    .join(' ');
  const channelName = (scene.channelName && scene.channelName.trim()) || 'Cute Baby TV';
  const channelLogo = resolveChannelLogo(scene, library);
  const mascotSide = resolveMascotSide(scene, 'center');
  const captionPos = resolveContentPosition(scene, 50, 91);
  const captionScale = resolveContentScale(scene);
  const accentPos = resolveAccentPosition(scene, mascotSide);
  const accentScale = resolveAccentScale(scene);

  return (
    <SceneContainer backgroundSrc={bg ? staticFile(bg.file) : undefined}>
      <NarrationLayer scene={scene} sceneIndex={sceneIndex} voiceover={voiceover} volume={voiceVolume} />

      {/* Accent area near the top, above the (now vertically-centered)
          mascot: channel logo badge during the channelWelcome beat, fruit
          emoji during the topic beat. Position moves with accentX/accentY,
          defaulting to near the top, following the mascot's side. */}
      <div
        style={{
          position: 'absolute',
          left: `${accentPos.x}%`,
          top: `${accentPos.y}%`,
          transform: `translate(-50%, -50%) scale(${accentScale})`,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        {active?.key === 'channelWelcome' && (
          <div
            style={{
              opacity: accentOpacity,
              transform: `translateY(${accentBob}px)`,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              background: '#fff',
              padding: channelLogo ? '10px 28px 10px 10px' : '14px 28px',
              borderRadius: 100,
              boxShadow: '0 10px 26px rgba(33,31,54,0.16)',
            }}
          >
            {channelLogo ? (
              <Img src={staticFile(channelLogo.file)} style={{ height: 56, width: 56, borderRadius: '50%', objectFit: 'cover', display: 'block' }} />
            ) : (
              <span style={{ fontSize: 40 }}>📺</span>
            )}
            <span style={{ fontSize: 34, fontWeight: 800, color: '#6C5CE7' }}>{channelName}</span>
          </div>
        )}
        {active?.key === 'topic' && scene.emojis && (
          <div
            style={{
              opacity: accentOpacity,
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              transform: `translateY(${accentBob}px)`,
              filter: 'drop-shadow(0 12px 20px rgba(33,31,54,0.2))',
            }}
          >
            {splitEmojiString(scene.emojis).map((glyph, i) => {
              const icon = resolveIcon(glyph, iconStyle, library);
              return icon ? (
                <Img key={i} src={staticFile(icon.file)} style={{ width: 100, height: 100, objectFit: 'contain' }} />
              ) : (
                <span key={i} style={{ fontSize: 100 }}>
                  {glyph}
                </span>
              );
            })}
          </div>
        )}
      </div>

      <MascotLayer
        src={mascot ? staticFile(mascot.file) : undefined}
        side={mascotSide}
        vertical="middle"
        x={resolveMascotPosition(scene).x}
        y={resolveMascotPosition(scene).y}
        scale={resolveMascotScale(scene)}
        delayFrames={active ? active.startFrame : 0}
      />

      {/* Every spoken line, one at a time — position moves with contentX/contentY,
          defaulting to the original bottom-center caption placement. */}
      <div
        style={{
          position: 'absolute',
          left: `${captionPos.x}%`,
          top: `${captionPos.y}%`,
          transform: `translate(-50%, -50%) scale(${captionScale})`,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            opacity: captionOpacity,
            textAlign: 'center',
            maxWidth: 840,
            fontWeight: 700,
            fontSize: 42,
            lineHeight: 1.4,
            color: '#2A2645',
            background: '#fff',
            padding: '20px 40px',
            borderRadius: 32,
            boxShadow: '0 8px 24px rgba(33,31,54,0.10)',
          }}
        >
          {active?.text || fallbackText}
        </div>
      </div>
    </SceneContainer>
  );
};
