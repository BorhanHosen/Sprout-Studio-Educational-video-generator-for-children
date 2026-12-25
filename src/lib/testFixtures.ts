import { AnswerScene, IntroScene, ItemScene, OutroScene, QuizScene, ReviewScene, SubscribeScene } from '../types/scene';

// Minimal-but-valid fixtures for every scene type, used across the test
// suite. Kept in one place so a required field added to a scene type only
// needs updating here once, instead of in every test file that builds one.

export function makeIntroScene(overrides: Partial<IntroScene> = {}): IntroScene {
  return {
    type: 'intro',
    greeting: 'Hello, friends!',
    hostIntro: "I'm Baby Boo!",
    channelWelcome: 'Welcome to Cute Baby TV!',
    topic: "Today we're going to learn Fruits Names!",
    emojis: '🍎🍊🍌',
    callToAction: "Are you ready? Let's go!",
    duration: 12,
    ...overrides,
  };
}

export function makeItemScene(overrides: Partial<ItemScene> = {}): ItemScene {
  return {
    type: 'item',
    name: 'Orange',
    article: 'an',
    repeat: 2,
    emoji: '🍊',
    color: '#F2A93B',
    extra: 'Full of vitamin C',
    prompt: 'Can you say Orange?',
    praise: 'Wonderful!',
    duration: 6,
    ...overrides,
  };
}

export function makeQuizScene(overrides: Partial<QuizScene> = {}): QuizScene {
  return {
    type: 'quiz',
    intro: "Let's play a game!",
    question: 'Which fruit is the Apple?',
    options: [
      { label: 'A', text: 'Apple', emoji: '🍎' },
      { label: 'B', text: 'Banana', emoji: '🍌' },
    ],
    correct: 'A',
    prompt: 'Think carefully!',
    duration: 8,
    ...overrides,
  };
}

export function makeAnswerScene(overrides: Partial<AnswerScene> = {}): AnswerScene {
  return {
    type: 'answer',
    leadIn: 'The correct answer is...',
    correctLabel: 'A',
    correctText: 'Apple',
    correctEmoji: '🍎',
    praise: 'Great job! You are super smart!',
    duration: 6,
    ...overrides,
  };
}

export function makeReviewScene(overrides: Partial<ReviewScene> = {}): ReviewScene {
  return {
    type: 'review',
    intro: 'Today we learned:',
    items: [
      { name: 'Apple', emoji: '🍎' },
      { name: 'Orange', emoji: '🍊' },
    ],
    closing: 'Awesome learning!',
    duration: 8,
    ...overrides,
  };
}

export function makeSubscribeScene(overrides: Partial<SubscribeScene> = {}): SubscribeScene {
  return {
    type: 'subscribe',
    reminder: "Don't forget to subscribe to Cute Baby TV!",
    tapPrompt: 'Tap the subscribe button!',
    joinLine: 'Join Baby Boo for more fun learning videos!',
    seeYouSoon: 'See you again soon!',
    duration: 10,
    ...overrides,
  };
}

export function makeOutroScene(overrides: Partial<OutroScene> = {}): OutroScene {
  return {
    type: 'outro',
    thanks: 'Thank you for learning with Baby Boo!',
    farewell: 'See you next time! Bye-bye, friends!',
    encouragement: 'Keep learning! Keep smiling!',
    tagline: '🌈 Learn • Play • Grow 🌈',
    emojis: '👋',
    duration: 10,
    ...overrides,
  };
}
