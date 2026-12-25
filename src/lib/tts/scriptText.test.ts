import { describe, expect, it } from 'vitest';
import { introBeats, outroBeats, subscribeBeats } from './scriptText';
import { makeIntroScene, makeOutroScene, makeSubscribeScene } from '../testFixtures';

// splitBeatsByWeight isn't exported directly — it's exercised here through
// introBeats/outroBeats/subscribeBeats, which is also the actual public
// contract the app depends on (captions, mascot pose changes, and
// narration audio all key off these).
describe('introBeats (word-count + pinned-duration splitting)', () => {
  it('drops empty beats entirely', () => {
    const beats = introBeats(makeIntroScene({ channelWelcome: '' }));
    expect(beats.map((b) => b.key)).not.toContain('channelWelcome');
  });

  it('splits total duration proportionally to word count when nothing is pinned', () => {
    const scene = makeIntroScene({
      greeting: 'Hi', // 1 word (hostIntro default adds more, so override that too)
      hostIntro: '',
      channelWelcome: 'one two three four', // 4 words
      topic: 'one two', // 2 words
      callToAction: 'one', // 1 word
      duration: 14,
      beatDurations: undefined,
    });
    const beats = introBeats(scene);
    const totalWeight = 1 + 4 + 2 + 1; // greeting=1, channelWelcome=4, topic=2, callToAction=1
    const greeting = beats.find((b) => b.key === 'greeting')!;
    const channelWelcome = beats.find((b) => b.key === 'channelWelcome')!;
    expect(greeting.durationSeconds).toBeCloseTo((1 / totalWeight) * 14, 5);
    expect(channelWelcome.durationSeconds).toBeCloseTo((4 / totalWeight) * 14, 5);
  });

  it('beats are laid out back-to-back in order (atSeconds accumulates durationSeconds)', () => {
    const beats = introBeats(makeIntroScene({ duration: 20 }));
    let cursor = 0;
    for (const beat of beats) {
      expect(beat.atSeconds).toBeCloseTo(cursor, 5);
      cursor += beat.durationSeconds;
    }
    // Total should add up to (approximately) the scene's own duration.
    expect(cursor).toBeCloseTo(20, 5);
  });

  it('a pinned beat gets exactly its own duration regardless of word count', () => {
    const scene = makeIntroScene({
      duration: 20,
      beatDurations: { topic: 5 },
    });
    const beats = introBeats(scene);
    const topic = beats.find((b) => b.key === 'topic')!;
    expect(topic.durationSeconds).toBe(5);
  });

  it('remaining (un-pinned) beats still split the leftover time by word count', () => {
    const scene = makeIntroScene({
      greeting: 'one', // 1 word
      hostIntro: '',
      channelWelcome: 'one two', // 2 words
      topic: 'pinned regardless of word count here', // pinned, weight irrelevant
      callToAction: 'one', // 1 word
      duration: 20,
      beatDurations: { topic: 8 }, // 12s left for greeting(1) + channelWelcome(2) + callToAction(1) = weight 4
    });
    const beats = introBeats(scene);
    const greeting = beats.find((b) => b.key === 'greeting')!;
    const channelWelcome = beats.find((b) => b.key === 'channelWelcome')!;
    const callToAction = beats.find((b) => b.key === 'callToAction')!;
    expect(greeting.durationSeconds).toBeCloseTo((1 / 4) * 12, 5);
    expect(channelWelcome.durationSeconds).toBeCloseTo((2 / 4) * 12, 5);
    expect(callToAction.durationSeconds).toBeCloseTo((1 / 4) * 12, 5);
  });

  it('a zero or negative pinned duration is treated as not pinned', () => {
    const scene = makeIntroScene({ duration: 10, beatDurations: { topic: 0 } });
    const beats = introBeats(scene);
    const topic = beats.find((b) => b.key === 'topic')!;
    // Should fall back to word-count-based share, i.e. > 0, not literally 0.
    expect(topic.durationSeconds).toBeGreaterThan(0);
  });

  it('if every beat is pinned above the scene duration, nothing goes negative', () => {
    const scene = makeIntroScene({
      duration: 5,
      beatDurations: { greeting: 10, channelWelcome: 10, topic: 10, callToAction: 10 },
    });
    const beats = introBeats(scene);
    for (const beat of beats) {
      expect(beat.durationSeconds).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('outroBeats / subscribeBeats (same splitting logic, different beat keys)', () => {
  it('outroBeats respects pinned durations the same way introBeats does', () => {
    const scene = makeOutroScene({ duration: 16, beatDurations: { thanks: 4 } });
    const beats = outroBeats(scene);
    expect(beats.find((b) => b.key === 'thanks')!.durationSeconds).toBe(4);
  });

  it('subscribeBeats respects pinned durations the same way introBeats does', () => {
    const scene = makeSubscribeScene({ duration: 16, beatDurations: { tapPrompt: 3 } });
    const beats = subscribeBeats(scene);
    expect(beats.find((b) => b.key === 'tapPrompt')!.durationSeconds).toBe(3);
  });

  it('subscribeBeats drops seeYouSoon when its text is empty', () => {
    const beats = subscribeBeats(makeSubscribeScene({ seeYouSoon: '' }));
    expect(beats.map((b) => b.key)).not.toContain('seeYouSoon');
  });
});
