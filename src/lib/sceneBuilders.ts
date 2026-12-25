import {
  AnswerScene,
  IntroScene,
  ItemScene,
  OutroScene,
  QuizScene,
  ReviewScene,
  Scene,
  SubscribeScene,
} from '../types/scene';
import { templateOf } from '../types/template';

// The default host persona used across every generated template — matches
// the Baby Boo mascot asset library (wave.png, holding-apple.png, etc.).
// Edit here to rebrand, or override any generated line per-video afterward.
export const HOST_NAME = 'Baby Boo';

const PRAISE_WORDS = ['Great job!', 'Awesome!', 'Wonderful!', 'Fantastic!', 'Amazing!', 'Super!', 'Wow!'];

// The default 4-beat intro: greeting+hostIntro spoken together, then a
// channel-welcome beat (mascot indicates the channel logo), then the topic
// beat (fruit/shape/etc. emoji appears above the mascot), then the CTA. See
// IntroScene.tsx + introBeats() in lib/tts/scriptText.ts for how these are
// timed and rendered.
export const CHANNEL_NAME = 'Cute Baby TV';

export function makeIntro(tplName: string): IntroScene {
  const t = templateOf(tplName);
  return {
    type: 'intro',
    greeting: 'Hello, friends!',
    hostIntro: `I'm ${HOST_NAME}!`,
    channelWelcome: `Welcome to ${CHANNEL_NAME}!`,
    channelName: CHANNEL_NAME,
    topic: `Today we're going to learn ${tplName} Names!`,
    emojis: t.items.slice(0, 5).map((i) => i.emoji).join(''),
    callToAction: 'Are you ready? Let\u2019s go!',
    duration: 12,
  };
}

export function makeItem(tplName: string, idx: number): ItemScene {
  const t = templateOf(tplName);
  const src = t.items[idx % t.items.length] ?? { name: 'Untitled', emoji: '✨', article: '' as const, color: '#A5A2BC', extra: '' };
  return {
    type: 'item',
    name: src.name,
    article: src.article,
    plural: src.plural,
    repeat: 3,
    emoji: src.emoji,
    color: src.color,
    extra: src.extra || '',
    prompt: `Can you say ${src.name}?`,
    praise: PRAISE_WORDS[idx % PRAISE_WORDS.length] ?? 'Great job!',
    duration: 8,
  };
}

export function makeQuiz(tplName: string, itemScenes: ItemScene[]): QuizScene {
  const opts = itemScenes.slice(0, 4).map((s, i) => ({
    label: String.fromCharCode(65 + i),
    text: s.name,
    emoji: s.emoji,
  }));
  while (opts.length < 2) {
    opts.push({ label: String.fromCharCode(65 + opts.length), text: '—', emoji: '✨' });
  }
  const t = templateOf(tplName);
  return {
    type: 'quiz',
    intro: 'Let\u2019s play a game!',
    question: `Which ${t.itemLabel.toLowerCase()} is the ${opts[0]?.text ?? '—'}?`,
    options: opts,
    correct: 'A',
    prompt: 'Think carefully!',
    duration: 8,
  };
}

/** Dedicated reveal scene, built from a QuizScene's own `correct` option so
 * the two always agree unless you deliberately edit one afterward. */
export function makeAnswer(quiz: QuizScene): AnswerScene {
  const correctOpt = quiz.options.find((o) => o.label === quiz.correct) ?? quiz.options[0];
  return {
    type: 'answer',
    leadIn: 'The correct answer is...',
    correctLabel: correctOpt?.label ?? 'A',
    correctText: correctOpt?.text ?? '',
    correctEmoji: correctOpt?.emoji ?? '⭐',
    praise: 'Great job! You are super smart! ⭐',
    duration: 6,
  };
}

export function makeReview(itemScenes: ItemScene[]): ReviewScene {
  return {
    type: 'review',
    intro: 'Today we learned:',
    items: itemScenes.map((s) => ({ name: s.name, emoji: s.emoji })),
    closing: 'Awesome learning!',
    duration: Math.max(4, itemScenes.length * 1.5),
  };
}

export function makeOutro(): OutroScene {
  return {
    type: 'outro',
    thanks: `Thank you for learning with ${HOST_NAME}!`,
    farewell: 'See you next time! Bye-bye, friends!',
    encouragement: 'Keep learning! Keep smiling!',
    tagline: 'Learn, Play, Grow!',
    emojis: '👋',
    duration: 8,
  };
}

// Subscribe/CTA reminder, shown between the review and outro — mirrors the
// intro's 4-beat structure. See SubscribeScene.tsx + subscribeBeats() in
// lib/tts/scriptText.ts.
export function makeSubscribe(): SubscribeScene {
  return {
    type: 'subscribe',
    reminder: `Don't forget to subscribe to ${CHANNEL_NAME}!`,
    tapPrompt: 'Tap the subscribe button!',
    joinLine: `Join ${HOST_NAME} for more fun learning videos!`,
    seeYouSoon: 'See you again soon!',
    channelName: CHANNEL_NAME,
    duration: 10,
  };
}

/**
 * The default narrative arc for every template: intro, then each item in
 * turn, a quiz about the first item, a separate answer reveal, a rapid
 * review of everything taught, a subscribe reminder, and an outro.
 */
export function buildDefaultScenes(tplName: string, itemCount: number): Scene[] {
  const items: ItemScene[] = [];
  const scenes: Scene[] = [makeIntro(tplName)];

  for (let i = 0; i < itemCount; i++) {
    const item = makeItem(tplName, i);
    items.push(item);
    scenes.push(item);
  }

  const quiz = makeQuiz(tplName, items);
  scenes.push(quiz, makeAnswer(quiz), makeReview(items));
  scenes.push(makeSubscribe());
  scenes.push(makeOutro());
  return scenes;
}

export function itemVoiceLine(scene: ItemScene): string {
  const lead = scene.plural
    ? `Look! These are ${scene.name}.`
    : `Look! This is ${scene.article ? scene.article + ' ' : ''}${scene.name}.`;
  const chant = Array(Math.max(1, scene.repeat)).fill(scene.name + '!').join(' ');
  return `${lead} ${chant} ${scene.prompt} ${scene.name}! ${scene.praise}`;
}
