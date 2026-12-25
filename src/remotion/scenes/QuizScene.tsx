import React from 'react';
import { staticFile, Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { QuizScene as QuizSceneData } from '../../types/scene';
import { SceneContainer } from '../components/SceneContainer';
import { MascotLayer } from '../components/MascotLayer';
import { fadeIn, popInScale } from '../animations/helpers';
import { resolveBackground, resolveIcon, resolveMascotPose, resolveMascotPosition, resolveMascotScale, resolveMascotSide, resolveQuizElement } from '../../lib/resolveAssets';
import { AssetLibrary } from '../../lib/assets';
import { NarrationLayer } from '../components/NarrationLayer';

// No reveal/highlight here on purpose — the answer is a separate AnswerScene
// shown later, so nothing spoils the quiz while it's being asked.
export const QuizScene: React.FC<{
  scene: QuizSceneData;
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
  const introOpacity = fadeIn(frame, 12, 0);
  const qOpacity = fadeIn(frame, 15, 10);
  const promptOpacity = fadeIn(frame, 14, 100);

  const bg = resolveBackground(scene, width, height, library, videoBackground, templateName);
  const mascot = resolveMascotPose(scene, library);
  const introEl = resolveQuizElement(scene, 'intro');
  const questionEl = resolveQuizElement(scene, 'question');
  const optionsEl = resolveQuizElement(scene, 'options');
  const promptEl = resolveQuizElement(scene, 'prompt');

  return (
    <SceneContainer backgroundSrc={bg ? staticFile(bg.file) : undefined}>
      <NarrationLayer scene={scene} sceneIndex={sceneIndex} voiceover={voiceover} volume={voiceVolume} />

      <div
        style={{
          position: 'absolute',
          left: `${introEl.x}%`,
          top: `${introEl.y}%`,
          transform: `translate(-50%, -50%) scale(${introEl.scale})`,
          opacity: introOpacity,
          fontSize: 30,
          fontWeight: 600,
          color: '#6C5CE7',
        }}
      >
        {scene.intro}
      </div>

      <div
        style={{
          position: 'absolute',
          left: `${questionEl.x}%`,
          top: `${questionEl.y}%`,
          transform: `translate(-50%, -50%) scale(${questionEl.scale})`,
          opacity: qOpacity,
          fontSize: 42,
          fontWeight: 600,
          textAlign: 'center',
          maxWidth: 780,
          color: '#2A2645',
        }}
      >
        {scene.question}
      </div>

      <div
        style={{
          position: 'absolute',
          left: `${optionsEl.x}%`,
          top: `${optionsEl.y}%`,
          transform: `translate(-50%, -50%) scale(${optionsEl.scale})`,
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 26,
          width: 820,
        }}
      >
        {scene.options.map((opt, i) => {
          const scale = popInScale(frame, fps, 6 + i * 4);
          const icon = resolveIcon(opt.emoji, iconStyle, library);
          return (
            <div
              key={opt.label}
              style={{
                transform: `scale(${scale})`,
                background: '#fff',
                borderRadius: 22,
                padding: '0px 0px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 0,
                boxShadow: '0 8px 20px rgba(33,31,54,0.10)',
              }}
            >
              {icon ? <Img src={staticFile(icon.file)} style={{ width: 200, height: 200, objectFit: 'contain' }} /> : <div style={{ fontSize: 68 }}>{opt.emoji}</div>}
              <div style={{ fontSize: 50, fontWeight: 700, color: '#6B6884' }}>
                {opt.label} · {opt.text}
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          position: 'absolute',
          left: `${promptEl.x}%`,
          top: `${promptEl.y}%`,
          transform: `translate(-50%, -50%) scale(${promptEl.scale})`,
          opacity: promptOpacity,
          fontSize: 30,
          fontWeight: 700,
          color: '#F2A93B',
        }}
      >
        {scene.prompt}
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
