import { describe, expect, it } from 'vitest';
import {
  resolveAccentPosition,
  resolveAccentScale,
  resolveAnswerElement,
  resolveContentPosition,
  resolveContentScale,
  resolveItemElement,
  resolveMascotPosition,
  resolveMascotScale,
  resolveMascotSide,
  resolveQuizElement,
  resolveReviewElement,
} from './resolveAssets';
import { makeAnswerScene, makeItemScene, makeQuizScene, makeReviewScene } from './testFixtures';

describe('resolveMascotSide', () => {
  it('falls back to the given default when unset or "auto"', () => {
    expect(resolveMascotSide(makeQuizScene(), 'left')).toBe('left');
    expect(resolveMascotSide(makeQuizScene({ mascotSide: 'auto' }), 'right')).toBe('right');
  });

  it('honors an explicit left/center/right/custom override over the default', () => {
    expect(resolveMascotSide(makeQuizScene({ mascotSide: 'right' }), 'left')).toBe('right');
    expect(resolveMascotSide(makeQuizScene({ mascotSide: 'custom' }), 'left')).toBe('custom');
  });
});

describe('resolveMascotScale', () => {
  it('defaults to 1.0', () => {
    expect(resolveMascotScale(makeQuizScene())).toBe(1.0);
  });

  it('honors an explicit mascotScale', () => {
    expect(resolveMascotScale(makeQuizScene({ mascotScale: 1.4 }))).toBe(1.4);
  });
});

describe('resolveMascotPosition', () => {
  it('defaults to bottom-center-ish (50, 80) when unset', () => {
    expect(resolveMascotPosition(makeQuizScene())).toEqual({ x: 50, y: 80 });
  });

  it('honors explicit mascotX/mascotY', () => {
    expect(resolveMascotPosition(makeQuizScene({ mascotX: 30, mascotY: 60 }))).toEqual({ x: 30, y: 60 });
  });

  it('clamps out-of-range values to 0–100', () => {
    expect(resolveMascotPosition(makeQuizScene({ mascotX: -10, mascotY: 140 }))).toEqual({ x: 0, y: 100 });
  });
});

describe('resolveContentPosition', () => {
  it('falls back to the caller-supplied default when unset', () => {
    expect(resolveContentPosition(makeItemScene(), 60, 32)).toEqual({ x: 60, y: 32 });
  });

  it('honors explicit contentX/contentY over the default', () => {
    const scene = makeItemScene({ contentX: 25, contentY: 70 });
    expect(resolveContentPosition(scene, 60, 32)).toEqual({ x: 25, y: 70 });
  });

  it('carries the same meaning across different scene types (position is scene-type-agnostic)', () => {
    // This is the property the copy/paste-position feature relies on: the
    // same contentX/contentY values should resolve to the same canvas
    // coordinates regardless of which scene type they're read from.
    const itemPos = resolveContentPosition(makeItemScene({ contentX: 33, contentY: 44 }), 60, 32);
    const quizPos = resolveContentPosition(makeQuizScene({ contentX: 33, contentY: 44 }), 50, 50);
    expect(itemPos).toEqual(quizPos);
  });
});

describe('resolveAccentPosition', () => {
  it('defaults horizontally to follow the resolved mascot side', () => {
    expect(resolveAccentPosition(makeQuizScene(), 'left').x).toBe(21);
    expect(resolveAccentPosition(makeQuizScene(), 'right').x).toBe(79);
    expect(resolveAccentPosition(makeQuizScene(), 'center').x).toBe(50);
    expect(resolveAccentPosition(makeQuizScene(), 'custom').x).toBe(50);
  });

  it('an explicit accentX overrides the mascot-side-based default', () => {
    const scene = makeQuizScene({ accentX: 10 });
    expect(resolveAccentPosition(scene, 'right').x).toBe(10);
  });
});

describe('resolveContentScale / resolveAccentScale', () => {
  it('both default to 1.0', () => {
    expect(resolveContentScale(makeItemScene())).toBe(1.0);
    expect(resolveAccentScale(makeItemScene())).toBe(1.0);
  });

  it('honor explicit overrides', () => {
    expect(resolveContentScale(makeItemScene({ contentScale: 0.5 }))).toBe(0.5);
    expect(resolveAccentScale(makeItemScene({ accentScale: 1.8 }))).toBe(1.8);
  });
});

describe('resolveItemElement', () => {
  it('returns each element\u2019s own default when nothing is overridden', () => {
    const scene = makeItemScene();
    const object = resolveItemElement(scene, 'object');
    const label = resolveItemElement(scene, 'label');
    // Object should default higher up the canvas (smaller y) than the label
    // stacked underneath it — this is the layout the whole per-element
    // feature is meant to reconstruct by default.
    expect(object.y).toBeLessThan(label.y);
  });

  it('resizing the object does not affect the label (the bug this feature fixed)', () => {
    const scene = makeItemScene({ elements: { object: { scale: 1.8 } } });
    expect(resolveItemElement(scene, 'object').scale).toBe(1.8);
    expect(resolveItemElement(scene, 'label').scale).toBe(1.0);
  });

  it('moving one element does not move the others (independent gaps)', () => {
    const scene = makeItemScene({ elements: { praise: { y: 90 } } });
    const defaultPraiseY = resolveItemElement(makeItemScene(), 'praise').y;
    expect(resolveItemElement(scene, 'praise').y).toBe(90);
    expect(resolveItemElement(scene, 'praise').y).not.toBe(defaultPraiseY);
    // prompt should be untouched
    expect(resolveItemElement(scene, 'prompt')).toEqual(resolveItemElement(makeItemScene(), 'prompt'));
  });

  it('a partial override (e.g. only x) still falls back to defaults for y and scale', () => {
    const scene = makeItemScene({ elements: { label: { x: 15 } } });
    const label = resolveItemElement(scene, 'label');
    const defaultLabel = resolveItemElement(makeItemScene(), 'label');
    expect(label.x).toBe(15);
    expect(label.y).toBe(defaultLabel.y);
    expect(label.scale).toBe(defaultLabel.scale);
  });
});

describe('resolveQuizElement / resolveAnswerElement / resolveReviewElement', () => {
  it('resolveQuizElement: each element has its own independent override, options grid moves as one group', () => {
    const scene = makeQuizScene({ elements: { options: { y: 60, scale: 1.3 } } });
    expect(resolveQuizElement(scene, 'options')).toEqual({ x: 50, y: 60, scale: 1.3 });
    // Untouched elements keep their defaults.
    expect(resolveQuizElement(scene, 'intro')).toEqual(resolveQuizElement(makeQuizScene(), 'intro'));
  });

  it('resolveAnswerElement: resizing the card does not resize leadIn/praise', () => {
    const scene = makeAnswerScene({ elements: { card: { scale: 1.5 } } });
    expect(resolveAnswerElement(scene, 'card').scale).toBe(1.5);
    expect(resolveAnswerElement(scene, 'leadIn').scale).toBe(1.0);
    expect(resolveAnswerElement(scene, 'praise').scale).toBe(1.0);
  });

  it('resolveReviewElement: intro and the item/closing slot are independent', () => {
    const scene = makeReviewScene({ elements: { item: { y: 70 } } });
    expect(resolveReviewElement(scene, 'item').y).toBe(70);
    expect(resolveReviewElement(scene, 'intro')).toEqual(resolveReviewElement(makeReviewScene(), 'intro'));
  });

  it('all three default to x: 50 (horizontally centered) when nothing is overridden', () => {
    expect(resolveQuizElement(makeQuizScene(), 'question').x).toBe(50);
    expect(resolveAnswerElement(makeAnswerScene(), 'card').x).toBe(50);
    expect(resolveReviewElement(makeReviewScene(), 'intro').x).toBe(50);
  });
});

