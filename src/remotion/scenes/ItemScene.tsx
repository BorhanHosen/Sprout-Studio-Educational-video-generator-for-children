import React from 'react';
import { staticFile, Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { ItemScene as ItemSceneData } from '../../types/scene';
import { SceneContainer } from '../components/SceneContainer';
import { MascotLayer } from '../components/MascotLayer';
import { popInScale, floatY, bounceScale, fadeIn } from '../animations/helpers';
import { resolveBackground, resolveEmojiObject, resolveItemElement, resolveMascotPose, resolveMascotPosition, resolveMascotScale, resolveMascotSide, resolveObjectAsset } from '../../lib/resolveAssets';
import { AssetLibrary } from '../../lib/assets';
import { NarrationLayer } from '../components/NarrationLayer';

export const ItemScene: React.FC<{
  scene: ItemSceneData;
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

  const entrance = popInScale(frame, fps, 0);
  const bob = floatY(frame, fps, 12, 1.8);
  // Once the entrance pop settles, add a subtle chanting bounce.
  const bounce = frame > 18 ? bounceScale(frame - 18, fps, 0.55, 0.05) : 1;
  const labelOpacity = fadeIn(frame, 16, 8);
  const extraOpacity = fadeIn(frame, 16, 24);
  const promptOpacity = fadeIn(frame, 16, 90);
  const praiseOpacity = fadeIn(frame, 16, 150);

  const bg = resolveBackground(scene, width, height, library, videoBackground, templateName);
  const mascot = resolveMascotPose(scene, library);
  // 'emoji' forces the plain glyph even when a PNG would normally match.
  // 'auto'/'image' both try the usual name/extra keyword match first;
  // 'image' additionally falls back to an exact emoji-glyph match if that
  // keyword match comes up empty, since 'image' means "try hardest for a PNG".
  const object =
    iconStyle === 'emoji' ? undefined : resolveObjectAsset(scene, library) ?? (iconStyle === 'image' ? resolveEmojiObject(scene.emoji, library) : undefined);

  // Every piece — object, label, extra line, prompt, praise — is its own
  // independently positioned and sized element (see resolveItemElement in
  // lib/resolveAssets.ts), instead of one shared block. That way resizing
  // the object doesn't resize the text, and the "gap" between any two
  // pieces is simply the distance between where they're each placed.
  const objectEl = resolveItemElement(scene, 'object');
  const labelEl = resolveItemElement(scene, 'label');
  const extraEl = resolveItemElement(scene, 'extra');
  const promptEl = resolveItemElement(scene, 'prompt');
  const praiseEl = resolveItemElement(scene, 'praise');

  return (
    <SceneContainer backgroundSrc={bg ? staticFile(bg.file) : undefined}>
      <NarrationLayer scene={scene} sceneIndex={sceneIndex} voiceover={voiceover} volume={voiceVolume} />

      <div style={{ position: 'absolute', left: `${objectEl.x}%`, top: `${objectEl.y}%`, transform: 'translate(-50%, -50%)' }}>
        {object ? (
          <div
            style={{
              width: 330,
              transform: `scale(${objectEl.scale * entrance * bounce}) translateY(${bob}px)`,
              filter: 'drop-shadow(0 18px 28px rgba(33,31,54,0.22))',
            }}
          >
            <Img src={staticFile(object.file)} style={{ width: '100%', display: 'block' }} />
          </div>
        ) : (
          <div
            style={{
              fontSize: 220,
              transform: `scale(${objectEl.scale * entrance * bounce}) translateY(${bob}px)`,
              filter: 'drop-shadow(0 18px 28px rgba(33,31,54,0.22))',
            }}
          >
            {scene.emoji}
          </div>
        )}
      </div>

      <div
        style={{
          position: 'absolute',
          left: `${labelEl.x}%`,
          top: `${labelEl.y}%`,
          transform: `translate(-50%, -50%) scale(${labelEl.scale})`,
          opacity: labelOpacity,
        }}
      >
        <div
          style={{
            fontFamily: 'Fredoka, sans-serif',
            fontWeight: 700,
            fontSize: 64,
            letterSpacing: 1,
            color: scene.color,
            background: '#fff',
            padding: '10px 44px',
            borderRadius: 100,
            boxShadow: '0 8px 24px rgba(33,31,54,0.12)',
            whiteSpace: 'nowrap',
          }}
        >
          {scene.article ? `${scene.article} ` : ''}
          {scene.name}
        </div>
      </div>

      {scene.extra ? (
        <div
          style={{
            position: 'absolute',
            left: `${extraEl.x}%`,
            top: `${extraEl.y}%`,
            transform: `translate(-50%, -50%) scale(${extraEl.scale})`,
            opacity: extraOpacity,
          }}
        >
          <div style={{ fontSize: 30, fontWeight: 500, color: '#5B5678', textAlign: 'center', maxWidth: 700 }}>{scene.extra}</div>
        </div>
      ) : null}

      <div
        style={{
          position: 'absolute',
          left: `${promptEl.x}%`,
          top: `${promptEl.y}%`,
          transform: `translate(-50%, -50%) scale(${promptEl.scale})`,
          opacity: promptOpacity,
        }}
      >
        <div style={{ fontSize: 30, fontWeight: 600, color: '#3AA0E8', textAlign: 'center' }}>{scene.prompt}</div>
      </div>

      <div
        style={{
          position: 'absolute',
          left: `${praiseEl.x}%`,
          top: `${praiseEl.y}%`,
          transform: `translate(-50%, -50%) scale(${praiseEl.scale})`,
          opacity: praiseOpacity,
        }}
      >
        <div style={{ fontSize: 32, fontWeight: 700, color: '#17A398', textAlign: 'center' }}>{scene.praise}</div>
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
