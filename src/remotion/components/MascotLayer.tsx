import React from 'react';
import { Img, useCurrentFrame, useVideoConfig } from 'remotion';
import { floatY, popInScale } from '../animations/helpers';

// Base mascot width as a fraction of the shorter canvas dimension, clamped so
// it stays sensible on both a 1080x1920 portrait and a 1920x1080 landscape
// canvas. `scale` (from the scene's `mascotScale` field, default 1.0) is a
// manual multiplier on top of this automatic canvas-relative size.
const BASE_FRACTION = 0.26;
const MIN_PX = 130;
const MAX_PX = 420;

export const MascotLayer: React.FC<{
  src?: string;
  side?: 'center' | 'left' | 'right' | 'custom';
  vertical?: 'bottom' | 'middle';
  // Free-form position (0–100, % of canvas) used only when side === 'custom'
  // — see resolveMascotPosition() in lib/resolveAssets.ts. Anchored at the
  // mascot's own center so the full 0–100 range is reachable edge to edge.
  x?: number;
  y?: number;
  delayFrames?: number;
  scale?: number;
}> = ({ src, side = 'right', vertical = 'bottom', x = 50, y = 80, delayFrames = 4, scale = 1.0 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  if (!src) return null;

  const shorterSide = Math.min(width, height);
  const baseWidth = Math.min(MAX_PX, Math.max(MIN_PX, shorterSide * BASE_FRACTION));
  const widthPx = baseWidth * scale;

  const entrance = popInScale(frame, fps, delayFrames);
  const bob = floatY(frame, fps, 8, 1.7);
  const marginPx = shorterSide * 0.033;

  let horizontal: React.CSSProperties;
  let verticalStyle: React.CSSProperties;
  let centerShiftX: string;
  let centerShiftY: string;

  if (side === 'custom') {
    // Free placement anywhere on the canvas — always center-anchored so
    // dragging the range sliders from 0 to 100 sweeps edge to edge.
    horizontal = { left: `${x}%` };
    verticalStyle = { top: `${y}%` };
    centerShiftX = 'translateX(-50%) ';
    centerShiftY = 'translateY(-50%) ';
  } else {
    horizontal = side === 'left' ? { left: marginPx } : side === 'right' ? { right: marginPx } : { left: '50%' };
    verticalStyle = vertical === 'middle' ? { top: '50%' } : { bottom: 0 };
    centerShiftX = side === 'center' ? 'translateX(-50%) ' : '';
    centerShiftY = vertical === 'middle' ? 'translateY(-50%) ' : '';
  }

  return (
    <div
      style={{
        position: 'absolute',
        ...verticalStyle,
        ...horizontal,
        width: widthPx,
        transform: `${centerShiftX}${centerShiftY}scale(${entrance}) translateY(${bob}px)`,
        filter: 'drop-shadow(0 14px 18px rgba(33,31,54,0.22))',
      }}
    >
      <Img src={src} style={{ width: '100%', display: 'block' }} />
    </div>
  );
};
