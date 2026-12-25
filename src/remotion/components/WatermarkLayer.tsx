import React from 'react';
import { Img, useVideoConfig } from 'remotion';

const BASE_FRACTION = 0.18; // watermark width as a fraction of the shorter canvas dimension
const MIN_PX = 90;
const MAX_PX = 300;

export const WatermarkLayer: React.FC<{
  src?: string;
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  opacity?: number;
  scale?: number;
}> = ({ src, position = 'bottom-right', opacity = 0.85, scale = 1.0 }) => {
  const { width, height } = useVideoConfig();
  if (!src) return null;

  const shorterSide = Math.min(width, height);
  const widthPx = Math.min(MAX_PX, Math.max(MIN_PX, shorterSide * BASE_FRACTION)) * (scale > 0 ? scale : 1.0);
  const marginPx = shorterSide * 0.035;

  const placement: React.CSSProperties = (() => {
    switch (position) {
      case 'top-left':
        return { top: marginPx, left: marginPx };
      case 'top-right':
        return { top: marginPx, right: marginPx };
      case 'bottom-left':
        return { bottom: marginPx, left: marginPx };
      case 'center':
        return { top: '50%', left: '50%', transform: 'translate(-50%, -50%)' };
      case 'bottom-right':
      default:
        return { bottom: marginPx, right: marginPx };
    }
  })();

  return (
    <div style={{ position: 'absolute', width: widthPx, opacity, ...placement, pointerEvents: 'none' }}>
      <Img src={src} style={{ width: '100%', display: 'block' }} />
    </div>
  );
};
