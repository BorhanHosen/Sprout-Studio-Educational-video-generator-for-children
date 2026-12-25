import { Scene, VideoScript } from '../types/scene';

export const DEFAULT_FPS = 30;
export const DEFAULT_WIDTH = 1080;
export const DEFAULT_HEIGHT = 1920;

/** Seconds each scene occupies. */
export function sceneDurationSeconds(scene: Scene): number {
  return scene.duration;
}

export function sceneDurationFrames(scene: Scene, fps: number): number {
  return Math.max(1, Math.round(sceneDurationSeconds(scene) * fps));
}

export function totalDurationInFrames(script: VideoScript): number {
  const fps = script.fps ?? DEFAULT_FPS;
  return script.scenes.reduce((sum, s) => sum + sceneDurationFrames(s, fps), 0);
}

/** Cumulative start frame for each scene, in order. */
export function sceneStartFrames(script: VideoScript): number[] {
  const fps = script.fps ?? DEFAULT_FPS;
  let running = 0;
  return script.scenes.map((s) => {
    const start = running;
    running += sceneDurationFrames(s, fps);
    return start;
  });
}
