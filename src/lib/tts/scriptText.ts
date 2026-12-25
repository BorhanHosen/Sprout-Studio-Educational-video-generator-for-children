import { IntroScene, OutroScene, Scene, SubscribeScene } from '../../types/scene';
import { itemVoiceLine } from '../sceneBuilders';

export interface NarrationLine {
  key: string; // unique within the scene: 'main' | 'question' | ...
  text: string;
  atSeconds: number; // when this line should start, relative to the scene's own start
}

/** Splits a scene's text fields into timed beats. By default each beat gets
 * a share of `totalSeconds` proportional to its own word count — so a
 * longer line isn't rushed and a short one doesn't linger. Pass
 * `durationOverrides` (from the scene's `beatDurations` field) to pin one or
 * more beats to an exact number of seconds instead — useful when a beat's
 * uploaded voice line runs long or short and the word-count estimate is off.
 * Whatever scene time is left after the pinned beats is still split by word
 * count across the remaining, un-pinned beats. Empty fields are dropped
 * entirely (the remaining beats then split the full duration between them).
 * Shared by introBeats/outroBeats/subscribeBeats so intro, outro, and the
 * subscribe reminder all time and render the same way. */
function splitBeatsByWeight<K extends string>(
  raw: Array<{ key: K; text: string }>,
  totalSeconds: number,
  durationOverrides?: Partial<Record<K, number>>
): Array<{ key: K; text: string; atSeconds: number; durationSeconds: number }> {
  const beats = raw.map((b) => ({ key: b.key, text: (b.text ?? '').trim() })).filter((b) => b.text.length > 0);
  if (beats.length === 0) return [];

  const safeTotalSeconds = Math.max(totalSeconds, 1);

  // A beat is "pinned" when it has a positive explicit override; everything
  // else still splits by word-count weight, but only across the seconds
  // left over after the pinned beats' time is set aside.
  const pinned = beats.map((b) => {
    const v = durationOverrides?.[b.key];
    return typeof v === 'number' && v > 0 ? v : undefined;
  });
  const pinnedSum = pinned.reduce((sum: number, v) => sum + (v ?? 0), 0);
  const remainingSeconds = Math.max(safeTotalSeconds - pinnedSum, 0);

  const weights = beats.map((b, i) => (pinned[i] !== undefined ? 0 : Math.max(b.text.split(/\s+/).filter(Boolean).length, 1)));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const unpinnedCount = pinned.filter((v) => v === undefined).length;

  let cursor = 0;
  return beats.map((b, i) => {
    const durationSeconds =
      pinned[i] !== undefined
        ? (pinned[i] as number)
        : totalWeight > 0
        ? ((weights[i] ?? 0) / totalWeight) * remainingSeconds
        : unpinnedCount > 0
        ? remainingSeconds / unpinnedCount
        : 0;
    const atSeconds = cursor;
    cursor += durationSeconds;
    return { ...b, atSeconds, durationSeconds };
  });
}

export interface IntroBeat {
  key: 'greeting' | 'channelWelcome' | 'topic' | 'callToAction';
  text: string;
  atSeconds: number; // when this beat starts, relative to the scene's own start
  durationSeconds: number; // how long this beat "owns" the scene, for visual timing
}

/**
 * The intro plays as up to four spoken beats (greeting+hostIntro merged into
 * one, then channelWelcome, topic, callToAction — see IntroScene.tsx). Each
 * beat's on-screen time is proportional to its word count, so a longer line
 * doesn't get rushed and a short one doesn't linger. Used by both the TTS
 * line generator below and the scene's own visual phase timing, so captions,
 * mascot pose changes, and narration audio all stay in sync.
 */
export function introBeats(scene: IntroScene): IntroBeat[] {
  return splitBeatsByWeight<IntroBeat['key']>(
    [
      { key: 'greeting', text: `${scene.greeting ?? ''} ${scene.hostIntro ?? ''}`.trim() },
      { key: 'channelWelcome', text: scene.channelWelcome ?? '' },
      { key: 'topic', text: scene.topic ?? '' },
      { key: 'callToAction', text: scene.callToAction ?? '' },
    ],
    scene.duration,
    scene.beatDurations
  );
}

export interface OutroBeat {
  key: 'thanks' | 'farewell' | 'encouragement' | 'tagline';
  text: string;
  atSeconds: number;
  durationSeconds: number;
}

/**
 * The outro plays as up to four spoken beats — thanks, farewell,
 * encouragement, tagline — mirroring introBeats() so the outro reads as a
 * matching bookend to the intro (see OutroScene.tsx). Each beat's on-screen
 * time is proportional to its word count.
 */
export function outroBeats(scene: OutroScene): OutroBeat[] {
  return splitBeatsByWeight<OutroBeat['key']>(
    [
      { key: 'thanks', text: scene.thanks ?? '' },
      { key: 'farewell', text: scene.farewell ?? '' },
      { key: 'encouragement', text: scene.encouragement ?? '' },
      { key: 'tagline', text: scene.tagline ?? '' },
    ],
    scene.duration,
    scene.beatDurations
  );
}

export interface SubscribeBeat {
  key: 'reminder' | 'tapPrompt' | 'joinLine' | 'seeYouSoon';
  text: string;
  atSeconds: number;
  durationSeconds: number;
}

/**
 * The subscribe reminder (between review and outro) plays as up to four
 * spoken beats — reminder, tapPrompt, joinLine, seeYouSoon — mirroring
 * introBeats()/outroBeats() (see SubscribeScene.tsx). The animated subscribe
 * button graphic is shown during the first two beats (reminder + tapPrompt).
 */
export function subscribeBeats(scene: SubscribeScene): SubscribeBeat[] {
  return splitBeatsByWeight<SubscribeBeat['key']>(
    [
      { key: 'reminder', text: scene.reminder ?? '' },
      { key: 'tapPrompt', text: scene.tapPrompt ?? '' },
      { key: 'joinLine', text: scene.joinLine ?? '' },
      { key: 'seeYouSoon', text: scene.seeYouSoon ?? '' },
    ],
    scene.duration,
    scene.beatDurations
  );
}

/** What should be spoken for a given scene, and when (relative to the scene start). */
export function narrationLinesForScene(scene: Scene): NarrationLine[] {
  switch (scene.type) {
    case 'intro':
      return introBeats(scene).map((b) => ({ key: b.key, text: b.text, atSeconds: b.atSeconds }));
    case 'item':
      return [{ key: 'main', text: itemVoiceLine(scene), atSeconds: 0 }];
    case 'quiz': {
      const optionCall = scene.options
        .map((o, i) => (i === scene.options.length - 1 && scene.options.length > 1 ? `Or ${o.label}?` : `${o.label}?`))
        .join(' ');
      return [{ key: 'main', text: `${scene.intro} ${scene.question} Is it... ${optionCall} ${scene.prompt}`.trim(), atSeconds: 0 }];
    }
    case 'answer':
      return [{ key: 'main', text: `${scene.leadIn} ${scene.correctLabel}! ${scene.praise}`.trim(), atSeconds: 0 }];
    case 'review': {
      const rundown = scene.items.map((i) => `${i.name}!`).join(' ');
      return [{ key: 'main', text: `${scene.intro} ${rundown} ${scene.closing}`.trim(), atSeconds: 0 }];
    }
    case 'subscribe':
      return subscribeBeats(scene).map((b) => ({ key: b.key, text: b.text, atSeconds: b.atSeconds }));
    case 'outro':
      return outroBeats(scene).map((b) => ({ key: b.key, text: b.text, atSeconds: b.atSeconds }));
  }
}

/** Every narration line across a whole script, tagged with which scene it belongs to. */
export function narrationLinesForScript(scenes: Scene[]): Array<NarrationLine & { sceneIndex: number }> {
  return scenes.flatMap((scene, sceneIndex) => narrationLinesForScene(scene).map((line) => ({ ...line, sceneIndex })));
}

export function voiceoverMapKey(sceneIndex: number, lineKey: string): string {
  return `${sceneIndex}:${lineKey}`;
}
