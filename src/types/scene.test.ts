import { describe, expect, it } from 'vitest';
import { sceneSchema, videoScriptSchema } from './scene';
import {
  makeAnswerScene,
  makeIntroScene,
  makeItemScene,
  makeOutroScene,
  makeQuizScene,
  makeReviewScene,
  makeSubscribeScene,
} from '../lib/testFixtures';

// These tests exist mainly to guard the refactor in this file: every scene
// schema now spreads a shared `assetOverridesSchema` shape instead of
// retyping mascotX/contentScale/accentY/etc. by hand in all 7 places. If a
// future edit updates the AssetOverrides TS interface but the shared zod
// shape drifts out of sync, these are the tests that should catch it.
describe('scene schemas', () => {
  const fixtures = {
    intro: makeIntroScene(),
    item: makeItemScene(),
    quiz: makeQuizScene(),
    answer: makeAnswerScene(),
    review: makeReviewScene(),
    subscribe: makeSubscribeScene(),
    outro: makeOutroScene(),
  };

  it.each(Object.entries(fixtures))('accepts a minimal valid %s scene', (_type, scene) => {
    expect(sceneSchema.safeParse(scene).success).toBe(true);
  });

  it.each(Object.entries(fixtures))('rejects a %s scene missing a required field', (_type, scene) => {
    // Every scene fixture has `duration` as a required field — strip it and
    // confirm the schema actually enforces its own contract rather than
    // silently accepting anything.
    const { duration: _duration, ...withoutDuration } = scene as { duration?: number };
    expect(sceneSchema.safeParse(withoutDuration).success).toBe(false);
  });

  it.each(Object.entries(fixtures))('accepts the shared position/size override fields on a %s scene', (_type, scene) => {
    const withOverrides = {
      ...scene,
      mascotPose: 'wave',
      mascotScale: 1.2,
      mascotSide: 'custom',
      mascotX: 40,
      mascotY: 70,
      contentX: 55,
      contentY: 35,
      contentScale: 0.9,
      accentX: 20,
      accentY: 12,
      accentScale: 1.1,
      background: 'none',
    };
    const result = sceneSchema.safeParse(withOverrides);
    expect(result.success).toBe(true);
    if (result.success) {
      // Spot-check a couple of fields actually survived parsing, not just
      // that parsing didn't throw.
      expect(result.data.mascotX).toBe(40);
      expect(result.data.contentScale).toBe(0.9);
    }
  });

  it('rejects an invalid mascotSide value', () => {
    const result = sceneSchema.safeParse({ ...makeItemScene(), mascotSide: 'diagonal' });
    expect(result.success).toBe(false);
  });

  it('accepts item-scene-only fields (objectAsset, elements) on an item scene', () => {
    const result = sceneSchema.safeParse({
      ...makeItemScene(),
      objectAsset: 'orange',
      elements: { object: { x: 60, y: 30, scale: 1.2 }, label: { y: 44 } },
    });
    expect(result.success).toBe(true);
  });

  it('accepts beatDurations/beatMascotPoses on beat-based scenes (intro/outro/subscribe)', () => {
    const introResult = sceneSchema.safeParse({
      ...makeIntroScene(),
      beatDurations: { greeting: 2.5 },
      beatMascotPoses: { topic: 'holding-book' },
    });
    expect(introResult.success).toBe(true);
  });

  it('rejects an unrecognized scene type', () => {
    const result = sceneSchema.safeParse({ type: 'credits', duration: 5 });
    expect(result.success).toBe(false);
  });

  it('videoScriptSchema accepts a full script and rejects an empty-scenes-array-missing template', () => {
    const validScript = { template: 'default', scenes: [makeIntroScene(), makeItemScene()] };
    expect(videoScriptSchema.safeParse(validScript).success).toBe(true);

    const missingTemplate = { scenes: [makeIntroScene()] };
    expect(videoScriptSchema.safeParse(missingTemplate).success).toBe(false);
  });
});
