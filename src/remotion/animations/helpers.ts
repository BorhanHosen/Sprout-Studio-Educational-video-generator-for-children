import { interpolate, spring, Easing } from 'remotion';

/** Gentle up/down float, good for idle emoji/mascot motion. */
export function floatY(frame: number, fps: number, amplitude = 10, periodSec = 2): number {
  const t = (frame / fps / periodSec) * Math.PI * 2;
  return Math.sin(t) * amplitude;
}

/** Springy pop-in scale, from 0 to 1. */
export function popInScale(frame: number, fps: number, delayFrames = 0): number {
  return spring({
    frame: frame - delayFrames,
    fps,
    config: { damping: 12, stiffness: 140, mass: 0.6 },
  });
}

/** Bounce scale oscillation, e.g. for chanting emphasis. */
export function bounceScale(frame: number, fps: number, periodSec = 0.6, magnitude = 0.08): number {
  const t = (frame / fps / periodSec) * Math.PI * 2;
  return 1 + Math.abs(Math.sin(t)) * magnitude;
}

export function fadeIn(frame: number, durationFrames = 15, delayFrames = 0): number {
  return interpolate(frame - delayFrames, [0, durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.out(Easing.cubic),
  });
}

export function fadeOut(frame: number, totalFrames: number, durationFrames = 15): number {
  return interpolate(frame, [totalFrames - durationFrames, totalFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
    easing: Easing.in(Easing.cubic),
  });
}

export function slideInX(frame: number, fps: number, fromX: number, delayFrames = 0): number {
  const p = spring({ frame: frame - delayFrames, fps, config: { damping: 14, stiffness: 120 } });
  return interpolate(p, [0, 1], [fromX, 0]);
}
