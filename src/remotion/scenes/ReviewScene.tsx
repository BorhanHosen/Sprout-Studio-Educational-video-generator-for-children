import React from 'react';
import { staticFile, Img, useCurrentFrame, useVideoConfig, interpolate } from 'remotion';
import { ReviewScene as ReviewSceneData } from '../../types/scene';
import { SceneContainer } from '../components/SceneContainer';
import { MascotLayer } from '../components/MascotLayer';
import { NarrationLayer } from '../components/NarrationLayer';
import { fadeIn, popInScale } from '../animations/helpers';
import { resolveBackground, resolveIcon, resolveMascotPose, resolveMascotPosition, resolveMascotScale, resolveMascotSide, resolveReviewElement } from '../../lib/resolveAssets';
import { AssetLibrary } from '../../lib/assets';

export const ReviewScene: React.FC<{
  scene: ReviewSceneData;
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
  const introOpacity = fadeIn(frame, 14, 0);

  const bg = resolveBackground(scene, width, height, library, videoBackground, templateName);
  const mascot = resolveMascotPose(scene, library);

  const items = scene.items.length > 0 ? scene.items : [{ name: '', emoji: '✨' }];
  const introFrames = Math.round(fps * 0.6);
  const closingFrames = Math.round(fps * 0.9);
  const totalFrames = Math.round(scene.duration * fps);
  const slotFrames = Math.max(1, Math.floor((totalFrames - introFrames - closingFrames) / items.length));

  const activeIndex = Math.min(items.length - 1, Math.max(0, Math.floor((frame - introFrames) / slotFrames)));
  const slotLocalFrame = frame - introFrames - activeIndex * slotFrames;
  const showClosing = frame > totalFrames - closingFrames;

  const activeItem = items[activeIndex];
  const activeScale = popInScale(Math.max(0, slotLocalFrame), fps, 0);
  const activeOpacity = interpolate(slotLocalFrame, [0, 6, slotFrames - 8, slotFrames], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const introEl = resolveReviewElement(scene, 'intro');
  const itemEl = resolveReviewElement(scene, 'item');
  const nameEl = resolveReviewElement(scene, 'name');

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
          fontSize: 34,
          fontWeight: 600,
          color: '#5B5678',
        }}
      >
        {scene.intro}
      </div>

      {!showClosing && activeItem && (
        <div
          style={{
            position: 'absolute',
            left: `${itemEl.x}%`,
            top: `${itemEl.y}%`,
            transform: `translate(-50%, -50%) scale(${itemEl.scale * activeScale})`,
            opacity: activeOpacity,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          {(() => {
            const icon = resolveIcon(activeItem.emoji, iconStyle, library);
            return icon ? (
              <Img src={staticFile(icon.file)} style={{ width: 800, height: 800, objectFit: 'contain', filter: 'drop-shadow(0 12px 20px rgba(33,31,54,0.2))' }} />
            ) : (
              <div style={{ fontSize: 150, filter: 'drop-shadow(0 12px 20px rgba(33,31,54,0.2))' }}>{activeItem.emoji}</div>
            );
          })()}
          
        </div>
      )}
      {!showClosing && activeItem && (
        <div
          style={{
            position: 'absolute',
            left: `${nameEl.x}%`,
            top: `${nameEl.y}%`,
            transform: `translate(-50%, -50%) scale(${nameEl.scale * activeScale})`,
            opacity: activeOpacity,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          
          <div
            style={{
              fontSize: 48,
              fontWeight: 700,
              color: '#2A2645',
              background: '#fff',
              padding: '8px 34px',
              borderRadius: 100,
              boxShadow: '0 8px 20px rgba(33,31,54,0.12)',
            }}
          >
            {activeItem.name}
          </div>
        </div>
      )}

      {showClosing && (
        <div
          style={{
            position: 'absolute',
            left: `${itemEl.x}%`,
            top: `${itemEl.y}%`,
            transform: `translate(-50%, -50%) scale(${itemEl.scale})`,
            opacity: fadeIn(frame - (totalFrames - closingFrames), 14, 0),
            fontSize: 40,
            fontWeight: 700,
            color: '#17A398',
          }}
        >
          {scene.closing}
        </div>
      )}

      {/* Collected strip: every item revealed so far, small, along the bottom.
          Stays anchored to the bottom edge regardless of the intro/item
          element positions above, so it reads as a steady progress indicator. */}
      <div style={{ position: 'absolute', bottom: 46, display: 'flex', gap: 14 }}>
        {items.map((item, i) => {
          const revealed = i <= activeIndex;
          const icon = resolveIcon(item.emoji, iconStyle, library);
          return (
            <div
              key={i}
              style={{
                width: 100,
                height: 100,
                borderRadius: 14,
                background: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 30,
                opacity: revealed ? 1 : 0.25,
                boxShadow: revealed ? '0 4px 10px rgba(33,31,54,0.14)' : 'none',
                transition: 'opacity .2s',
              }}
            >
              {icon ? <Img src={staticFile(icon.file)} style={{ width: 100, height: 100, objectFit: 'contain' }} /> : item.emoji}
            </div>
          );
        })}
      </div>

      <MascotLayer
        src={mascot ? staticFile(mascot.file) : undefined}
        side={resolveMascotSide(scene, 'right')}
        x={resolveMascotPosition(scene).x}
        y={resolveMascotPosition(scene).y}
        scale={resolveMascotScale(scene)}
      />
    </SceneContainer>
  );
};
