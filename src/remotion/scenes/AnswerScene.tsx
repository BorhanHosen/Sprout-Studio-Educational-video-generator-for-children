import React from 'react';
import { staticFile, Img, useCurrentFrame, useVideoConfig, interpolate, random } from 'remotion';
import { AnswerScene as AnswerSceneData } from '../../types/scene';
import { SceneContainer } from '../components/SceneContainer';
import { MascotLayer } from '../components/MascotLayer';
import { NarrationLayer } from '../components/NarrationLayer';
import { popInScale, fadeIn } from '../animations/helpers';
import { resolveAnswerElement, resolveBackground, resolveIcon, resolveMascotPose, resolveMascotPosition, resolveMascotScale, resolveMascotSide } from '../../lib/resolveAssets';
import { AssetLibrary } from '../../lib/assets';

const CONFETTI_COLORS = ['#F0616B', '#F2A93B', '#17A398', '#3AA0E8', '#6C5CE7', '#5FB85A'];
const CONFETTI_COUNT = 26;

const Confetti: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  return (
    <>
      {Array.from({ length: CONFETTI_COUNT }).map((_, i) => {
        const seed = `confetti-${i}`;
        const startX = random(seed + 'x') * width;
        const delay = random(seed + 'd') * fps * 0.6;
        const fallSpeed = 90 + random(seed + 's') * 60;
        const t = Math.max(0, frame - delay);
        const y = -60 + t * (fallSpeed / fps) * (fps / 30);
        const drift = Math.sin(t / 8 + i) * 30;
        const rotation = t * (3 + random(seed + 'r') * 5);
        const opacity = interpolate(t, [0, 10, fps * 2.2, fps * 2.6], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
        const size = 10 + random(seed + 'sz') * 10;
        const color = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
        if (y > height + 40) return null;
        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: startX + drift,
              top: y,
              width: size,
              height: size * 0.5,
              background: color,
              opacity,
              transform: `rotate(${rotation}deg)`,
              borderRadius: 2,
            }}
          />
        );
      })}
    </>
  );
};

export const AnswerScene: React.FC<{
  scene: AnswerSceneData;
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
  const scale = popInScale(frame, fps, 6);
  const leadInOpacity = fadeIn(frame, 14, 0);
  const praiseOpacity = fadeIn(frame, 16, 40);

  const bg = resolveBackground(scene, width, height, library, videoBackground, templateName);
  const mascot = resolveMascotPose(scene, library);
  const correctIcon = resolveIcon(scene.correctEmoji, iconStyle, library);
  const leadInEl = resolveAnswerElement(scene, 'leadIn');
  const cardEl = resolveAnswerElement(scene, 'card');
  const praiseEl = resolveAnswerElement(scene, 'praise');

  return (
    <SceneContainer backgroundSrc={bg ? staticFile(bg.file) : undefined}>
      <NarrationLayer scene={scene} sceneIndex={sceneIndex} voiceover={voiceover} volume={voiceVolume} />
      <Confetti />

      <div
        style={{
          position: 'absolute',
          left: `${leadInEl.x}%`,
          top: `${leadInEl.y}%`,
          transform: `translate(-50%, -50%) scale(${leadInEl.scale})`,
          opacity: leadInOpacity,
          fontSize: 34,
          fontWeight: 600,
          color: '#5B5678',
        }}
      >
        {scene.leadIn}
      </div>

      <div
        style={{
          position: 'absolute',
          left: `${cardEl.x}%`,
          top: `${cardEl.y}%`,
          transform: `translate(-50%, -50%) scale(${cardEl.scale * scale})`,
          display: 'flex',
          alignItems: 'center',
          gap: 22,
          background: '#fff',
          borderRadius: 32,
          padding: '28px 50px',
          boxShadow: '0 0 0 8px rgba(23,163,152,0.15), 0 14px 30px rgba(33,31,54,0.18)',
          border: '4px solid #17A398',
        }}
      >
        <span
          style={{
            width: 66,
            height: 66,
            borderRadius: 18,
            background: '#17A398',
            color: '#fff',
            fontSize: 34,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          {scene.correctLabel}
        </span>
        <span style={{ fontSize: 90, display: 'flex', alignItems: 'center' }}>
          {correctIcon ? <Img src={staticFile(correctIcon.file)} style={{ width: 90, height: 90, objectFit: 'contain' }} /> : scene.correctEmoji}
        </span>
        <span style={{ fontSize: 52, fontWeight: 700, color: '#2A2645' }}>{scene.correctText}</span>
      </div>

      <div
        style={{
          position: 'absolute',
          left: `${praiseEl.x}%`,
          top: `${praiseEl.y}%`,
          transform: `translate(-50%, -50%) scale(${praiseEl.scale})`,
          opacity: praiseOpacity,
          fontSize: 34,
          fontWeight: 700,
          color: '#F2A93B',
          textAlign: 'center',
          maxWidth: 800,
        }}
      >
        {scene.praise}
      </div>

      <MascotLayer
        src={mascot ? staticFile(mascot.file) : undefined}
        side={resolveMascotSide(scene, 'left')}
        x={resolveMascotPosition(scene).x}
        y={resolveMascotPosition(scene).y}
        scale={resolveMascotScale(scene)}
      />
    </SceneContainer>
  );
};
