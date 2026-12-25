import React from 'react';
import { staticFile, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { SubscribeScene as SubscribeSceneData } from '../../types/scene';
import { SceneContainer } from '../components/SceneContainer';
import { MascotLayer } from '../components/MascotLayer';
import { NarrationLayer } from '../components/NarrationLayer';
import { bounceScale, fadeIn } from '../animations/helpers';
import { resolveAccentPosition, resolveAccentScale, resolveBackground, resolveContentPosition, resolveContentScale, resolveSubscribeBeatMascotPose, resolveMascotPose, resolveMascotPosition, resolveMascotScale, resolveMascotSide } from '../../lib/resolveAssets';
import { AssetLibrary } from '../../lib/assets';
import { subscribeBeats, SubscribeBeat } from '../../lib/tts/scriptText';

// Mirrors IntroScene.tsx/OutroScene.tsx: 4 timed beats (reminder, tapPrompt,
// joinLine, seeYouSoon), mascot centered with a pose change per beat, and
// one caption at a time along the bottom. An animated subscribe-button
// graphic (with a ringing bell) appears above the mascot during the first
// two beats — the "please subscribe" ask and the "tap it" nudge — then
// fades out for the last two, friendlier beats.
export const SubscribeScene: React.FC<{
  scene: SubscribeSceneData;
  width: number;
  height: number;
  library: AssetLibrary;
  sceneIndex: number;
  voiceover?: Record<string, string>;
  videoBackground?: string;
  voiceVolume?: number;
  templateName?: string;
}> = ({ scene, width, height, library, sceneIndex, voiceover, videoBackground, voiceVolume, templateName }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const bg = resolveBackground(scene, width, height, library, videoBackground, templateName);

  const beats = subscribeBeats(scene).map((b) => ({
    ...b,
    startFrame: Math.round(b.atSeconds * fps),
    durationFrames: Math.max(1, Math.round(b.durationSeconds * fps)),
  }));

  let active: (SubscribeBeat & { startFrame: number; durationFrames: number }) | undefined;
  for (const b of beats) {
    if (frame >= b.startFrame) active = b;
  }

  const mascot = active ? resolveSubscribeBeatMascotPose(scene, active, library) : resolveMascotPose(scene, library);
  const localFrame = active ? frame - active.startFrame : frame;
  const durationFrames = active ? active.durationFrames : 30;
  const fadeOutStart = Math.max(durationFrames - 10, 10);

  const captionOpacity = active
    ? interpolate(localFrame, [0, 8, fadeOutStart, durationFrames], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : fadeIn(frame, 18, 10);

  const showButton = !active || active.key === 'reminder' || active.key === 'tapPrompt';
  const buttonOpacity = active
    ? interpolate(localFrame, [0, 10, fadeOutStart, durationFrames], [0, 1, 1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 1;
  // Idle gentle pulse throughout, plus a bigger emphasis bounce during the
  // "tap the button" beat specifically, so the nudge reads as an actual nudge.
  const pulse = bounceScale(frame, fps, 1.1, active?.key === 'tapPrompt' ? 0.09 : 0.035);
  const bellSwing = active?.key === 'tapPrompt' ? Math.sin((frame / fps) * Math.PI * 2.4) * 12 : Math.sin((frame / fps) * Math.PI * 0.8) * 3;

  const fallbackText = [scene.reminder, scene.tapPrompt, scene.joinLine, scene.seeYouSoon].filter(Boolean).join(' ');
  const channelName = (scene.channelName && scene.channelName.trim()) || 'Cute Baby TV';
  const mascotSide = resolveMascotSide(scene, 'center');
  const captionPos = resolveContentPosition(scene, 50, 91);
  const captionScale = resolveContentScale(scene);
  const accentPos = resolveAccentPosition(scene, mascotSide);
  const accentScale = resolveAccentScale(scene);

  return (
    <SceneContainer backgroundSrc={bg ? staticFile(bg.file) : undefined}>
      <NarrationLayer scene={scene} sceneIndex={sceneIndex} voiceover={voiceover} volume={voiceVolume} />

      {/* Animated subscribe button, above the (vertically-centered) mascot,
          during the reminder + tapPrompt beats. Position moves with
          accentX/accentY, defaulting to near the top, following the
          mascot's side. */}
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
        {showButton && (
          <div
            style={{
              opacity: buttonOpacity,
              transform: `scale(${pulse})`,
              display: 'flex',
              alignItems: 'center',
              gap: 14,
              background: '#FF3B30',
              padding: '16px 36px',
              borderRadius: 100,
              boxShadow: '0 12px 28px rgba(255,59,48,0.4)',
            }}
          >
            <span style={{ fontSize: 40, display: 'inline-block', transform: `rotate(${bellSwing}deg)` }}>🔔</span>
            <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
              <span style={{ fontSize: 30, fontWeight: 800, color: '#fff', letterSpacing: 1, textTransform: 'uppercase' }}>Subscribe</span>
              <span style={{ fontSize: 16, fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>to {channelName}</span>
            </div>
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
