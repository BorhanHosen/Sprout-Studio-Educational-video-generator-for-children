// Central asset registry. Built-in files live in /public/mascot, /public/objects,
// /public/backgrounds and are listed below. User-uploaded assets are stored the
// same way (a PNG under /public/<category>) plus one entry appended to
// /public/custom-assets.json by the /api/assets/upload route — see
// src/lib/assetLibrary.ts for how the two are merged at runtime.
//
// To add a *built-in* asset by hand instead of uploading: drop the PNG in the
// matching folder (transparent background for mascot/objects) and add one
// entry below with a few search `tags`.

export interface AssetEntry {
  key: string; // filename without extension, unique within its category
  file: string; // public/ path, e.g. "/mascot/wave.png"
  label: string; // display label
  tags: string[]; // words used for auto-matching against scene content
}

export interface BackgroundEntry {
  key: string;
  file: string;
  label: string;
  orientation: 'portrait' | 'landscape' | 'square';
  width: number; // the canvas size this image was designed for
  height: number;
  design?: string; // design-family grouping, e.g. "clouds", "colors" — shown in the picker
}

export interface AssetLibrary {
  mascot: AssetEntry[];
  objects: AssetEntry[];
  backgrounds: BackgroundEntry[];
  music: AssetEntry[];
  watermarks: AssetEntry[];
  voiceTracks: AssetEntry[];
  channelLogos: AssetEntry[];
}

export const BUILTIN_MASCOT_POSES: AssetEntry[] = [
  { key: 'wave', file: '/mascot/wave.png', label: 'Wave', tags: ['hello', 'hi', 'greeting', 'intro', 'bye', 'goodbye', 'outro'] },
  { key: 'hello', file: '/mascot/hello.png', label: 'Hello', tags: ['hello', 'hi', 'greeting', 'intro'] },
  { key: 'celebrating', file: '/mascot/celebrating.png', label: 'Celebrating', tags: ['yay', 'celebrate', 'party', 'correct', 'win', 'reward', 'outro'] },
  { key: 'clap', file: '/mascot/clap.png', label: 'Clap', tags: ['clap', 'applause', 'well done', 'correct', 'reward'] },
  { key: 'dance', file: '/mascot/dance.png', label: 'Dance', tags: ['dance', 'fun', 'music', 'intro'] },
  { key: 'jump', file: '/mascot/jump.png', label: 'Jump', tags: ['jump', 'excited', 'energy', 'intro'] },
  { key: 'thumbs-up', file: '/mascot/thumbs-up.png', label: 'Thumbs up', tags: ['good job', 'correct', 'nice', 'well done', 'reward', 'quiz'] },
  { key: 'thinking-pose', file: '/mascot/thinking-pose.png', label: 'Thinking', tags: ['think', 'hmm', 'quiz', 'question', 'wonder'] },
  { key: 'looking-through-magnifier', file: '/mascot/looking-through-magnifier.png', label: 'Looking (magnifier)', tags: ['look', 'find', 'search', 'quiz', 'explore', 'shape', 'color'] },
  { key: 'point-left', file: '/mascot/point-left.png', label: 'Point left', tags: ['point', 'left', 'quiz', 'option'] },
  { key: 'point-right', file: '/mascot/point-right.png', label: 'Point right', tags: ['point', 'right', 'quiz', 'option'] },
  { key: 'point-top-left', file: '/mascot/point-top-left.png', label: 'Point Top Left', tags: ['point', 'top', 'left', 'item', 'option'] },
  { key: 'point-top-right', file: '/mascot/point-top-right.png', label: 'Point Top Right', tags: ['point', 'top', 'right', 'item', 'option'] },
  { key: 'sit', file: '/mascot/sit.png', label: 'Sit', tags: ['sit', 'calm', 'story', 'listen'] },
  { key: 'sleeping', file: '/mascot/sleeping.png', label: 'Sleeping', tags: ['sleep', 'night', 'bye', 'goodbye', 'outro', 'lullaby'] },
  { key: 'reading-book', file: '/mascot/reading-book.png', label: 'Reading a book', tags: ['book', 'read', 'word', 'alphabet', 'letter', 'story'] },
  { key: 'holding-book', file: '/mascot/holding-book.png', label: 'Holding a book', tags: ['book', 'word', 'alphabet', 'letter'] },
  { key: 'holding-star', file: '/mascot/holding-star.png', label: 'Holding a star', tags: ['star', 'shape', 'reward', 'quiz'] },
  { key: 'holding-ball', file: '/mascot/holding-ball.png', label: 'Holding a ball', tags: ['ball', 'circle', 'shape', 'toy', 'vehicle'] },
  { key: 'holding-toy-car', file: '/mascot/holding-toy-car.png', label: 'Holding a toy car', tags: ['car', 'vehicle', 'truck', 'bus', 'toy'] },
  { key: 'holding-apple', file: '/mascot/holding-apple.png', label: 'Holding an apple', tags: ['apple', 'fruit'] },
  { key: 'holding-banana', file: '/mascot/holding-banana.png', label: 'Holding a banana', tags: ['banana', 'fruit'] },
  { key: 'showing-color-card', file: '/mascot/showing-color-card.png', label: 'Showing color card', tags: ['color', 'red', 'blue', 'yellow', 'green', 'purple'] },
  { key: 'showing-number-card', file: '/mascot/showing-number-card.png', label: 'Showing number card', tags: ['number', 'one', 'two', 'three', 'four', 'five', 'count'] },
];

export const BUILTIN_OBJECTS: AssetEntry[] = [
  { key: 'apple', file: '/objects/apple.png', label: 'Apple', tags: ['apple', 'fruit', 'red'] },
  { key: 'banana', file: '/objects/banana.png', label: 'Banana', tags: ['banana', 'fruit', 'yellow'] },
  { key: 'orange', file: '/objects/orange.png', label: 'Orange', tags: ['orange', 'fruit'] },
  { key: 'grapes', file: '/objects/grapes.png', label: 'Grapes', tags: ['grapes', 'fruit', 'purple'] },
  { key: 'strawberry', file: '/objects/strawberry.png', label: 'Strawberry', tags: ['strawberry', 'fruit', 'red'] },
  { key: 'star', file: '/objects/star.png', label: 'Star', tags: ['star', 'shape', 'yellow'] },
  { key: 'circle', file: '/objects/circle.png', label: 'Circle', tags: ['circle', 'shape', 'round'] },
  { key: 'square', file: '/objects/square.png', label: 'Square', tags: ['square', 'shape'] },
  { key: 'triangle', file: '/objects/triangle.png', label: 'Triangle', tags: ['triangle', 'shape'] },
  { key: 'rectangle', file: '/objects/rectangle.png', label: 'Rectangle', tags: ['rectangle', 'shape'] },
  { key: 'heart', file: '/objects/heart.png', label: 'Heart', tags: ['heart', 'shape', 'love', 'red'] },
  { key: 'number-one', file: '/objects/number-one.png', label: 'One', tags: ['one', 'number', '1', 'count'] },
  { key: 'number-two', file: '/objects/number-two.png', label: 'Two', tags: ['two', 'number', '2', 'count'] },
  { key: 'number-three', file: '/objects/number-three.png', label: 'Three', tags: ['three', 'number', '3', 'count'] },
  { key: 'number-four', file: '/objects/number-four.png', label: 'Four', tags: ['four', 'number', '4', 'count'] },
  { key: 'number-five', file: '/objects/number-five.png', label: 'Five', tags: ['five', 'number', '5', 'count'] },
  { key: 'bear', file: '/objects/bear.png', label: 'Bear', tags: ['bear', 'animal'] },
  { key: 'lion', file: '/objects/lion.png', label: 'Lion', tags: ['lion', 'animal'] },
  { key: 'elephant', file: '/objects/elephant.png', label: 'Elephant', tags: ['elephant', 'animal', 'big'] },
  { key: 'rabbit', file: '/objects/rabbit.png', label: 'Rabbit', tags: ['rabbit', 'animal', 'bunny'] },
  { key: 'dog', file: '/objects/dog.png', label: 'Dog', tags: ['dog', 'animal', 'puppy'] },
  { key: 'letter-a', file: '/objects/letter-a.png', label: 'Letter A', tags: ['letter', 'a', 'alphabet'] },
  { key: 'letter-b', file: '/objects/letter-b.png', label: 'Letter B', tags: ['letter', 'b', 'alphabet'] },
  { key: 'letter-c', file: '/objects/letter-c.png', label: 'Letter C', tags: ['letter', 'c', 'alphabet'] },
  { key: 'letter-d', file: '/objects/letter-d.png', label: 'Letter D', tags: ['letter', 'd', 'alphabet'] },
  { key: 'letter-e', file: '/objects/letter-e.png', label: 'Letter E', tags: ['letter', 'e', 'alphabet'] },
  { key: 'color-red', file: '/objects/color-red.png', label: 'Red', tags: ['red', 'color'] },
  { key: 'color-blue', file: '/objects/color-blue.png', label: 'Blue', tags: ['blue', 'color'] },
  { key: 'color-yellow', file: '/objects/color-yellow.png', label: 'Yellow', tags: ['yellow', 'color'] },
  { key: 'color-green', file: '/objects/color-green.png', label: 'Green', tags: ['green', 'color'] },
  { key: 'color-purple', file: '/objects/color-purple.png', label: 'Purple', tags: ['purple', 'color'] },
  { key: 'car', file: '/objects/car.png', label: 'Car', tags: ['car', 'vehicle', 'red'] },
  { key: 'bus', file: '/objects/bus.png', label: 'Bus', tags: ['bus', 'vehicle'] },
  { key: 'truck', file: '/objects/truck.png', label: 'Truck', tags: ['truck', 'vehicle'] },
  { key: 'bike', file: '/objects/bike.png', label: 'Bike', tags: ['bike', 'bicycle', 'vehicle'] },
  { key: 'plane', file: '/objects/plane.png', label: 'Plane', tags: ['plane', 'airplane', 'vehicle'] },
  { key: 'cat', file: '/objects/cat.png', label: 'Cat', tags: ['cat', 'animal', 'word'] },
  { key: 'monkey', file: '/objects/monkey.png', label: 'Monkey', tags: ['monkey', 'animal', 'word'] },
  { key: 'sun', file: '/objects/sun.png', label: 'Sun', tags: ['sun', 'word', 'bright'] },
  { key: 'run', file: '/objects/run.png', label: 'Running', tags: ['run', 'running', 'word'] },
  { key: 'happy', file: '/objects/happy.png', label: 'Happy', tags: ['happy', 'word', 'smile'] },
  { key: 'sparkles', file: '/objects/sparkles.png', label: 'Sparkles', tags: ['sparkles', 'more', 'untitled'] },
  { key: 'red-ball', file: '/objects/red-ball.png', label: 'Ball', tags: ['ball', 'circle', 'shape', 'toy', 'red'] },
];

// Maps a template item's exact emoji glyph to its matching object image —
// used by resolveIconAsset() (lib/resolveAssets.ts) to back the video-level
// "Icon style: Emoji / Image" setting for spots that only ever showed a raw
// emoji glyph before (quiz options, review recap, intro/outro emoji strips).
// Item scenes already resolve a PNG via keyword-matching name/extra against
// the tags above (see resolveObjectAsset) — this is the emoji-keyed
// counterpart for everywhere else. Keys are exact grapheme clusters (see
// splitEmojiString in lib/resolveAssets.ts), not raw code points, so
// multi-codepoint emoji like "1️⃣" or "❤️" match correctly as one unit.
export const EMOJI_TO_OBJECT_KEY: Record<string, string> = {
  '🍎': 'apple', '🍌': 'banana', '🍊': 'orange', '🍇': 'grapes', '🍓': 'strawberry',
  '⚪': 'circle', '🟧': 'square', '🔺': 'triangle', '⭐': 'star', '❤️': 'heart', "▭": "rectangle",
  '1️⃣': 'number-one', '2️⃣': 'number-two', '3️⃣': 'number-three', '4️⃣': 'number-four', '5️⃣': 'number-five',
  '🐻': 'bear', '🦁': 'lion', '🐘': 'elephant', '🐰': 'rabbit', '🐶': 'dog',
  '🅰️': 'letter-a', '🅱️': 'letter-b', '🇨': 'letter-c', '🇩': 'letter-d', '🇪': 'letter-e',
  '🔴': 'color-red', '🔵': 'color-blue', '🟡': 'color-yellow', '🟢': 'color-green', '🟣': 'color-purple',
  '🚗': 'car', '🚌': 'bus', '🚚': 'truck', '🚲': 'bike', '✈️': 'plane', '🚂': 'train',
  '🐱': 'cat', '🐵': 'monkey', '☀️': 'sun', '🏃': 'run', '😊': 'happy', 
  '✨': 'sparkles',
};

const TEMPLATE_BACKGROUND_SIZES: Array<{ width: number; height: number; orientation: 'portrait' | 'landscape' | 'square'; label: string }> = [
  { width: 1080, height: 1920, orientation: 'portrait', label: 'Reels/Shorts (9:16)' },
  { width: 1080, height: 1080, orientation: 'square', label: 'Square (1:1)' },
  { width: 1080, height: 1350, orientation: 'portrait', label: 'Instagram (4:5)' },
  { width: 1920, height: 1080, orientation: 'landscape', label: 'YouTube (16:9)' },
];

// One placeholder design per template (see src/types/template.ts), at all
// four canvas sizes — a soft gradient + scattered icon texture + the
// template's name, so switching templates always has a fitting background
// even before you've picked/uploaded real art. Regenerate via
// scripts/gen-template-backgrounds.py if TEMPLATE_NAMES changes, or just
// replace these files directly with real designs — the `design` key is what
// auto-selection matches on. NOTE: the Colors *template*'s design key is
// 'color-names', not 'colors' — 'colors' is already taken by the generic
// "Colorful path" background design above; don't rename this without also
// renaming the files, or the two will silently collide again.
const TEMPLATE_DESIGN_NAMES = ['fruits', 'shapes', 'numbers', 'animals', 'alphabet', 'color-names', 'vehicles', 'words', 'more'];
export const TEMPLATE_NAME_TO_DESIGN: Record<string, string> = { colors: 'color-names' };
const TEMPLATE_DESIGN_LABELS: Record<string, string> = {
  fruits: 'Fruits (placeholder)',
  shapes: 'Shapes (placeholder)',
  numbers: 'Numbers (placeholder)',
  animals: 'Animals (placeholder)',
  alphabet: 'Alphabet (placeholder)',
  'color-names': 'Colors (placeholder)',
  vehicles: 'Vehicles (placeholder)',
  words: 'Words (placeholder)',
  more: 'More (placeholder)',
};
const TEMPLATE_BACKGROUND_ENTRIES: BackgroundEntry[] = TEMPLATE_DESIGN_NAMES.flatMap((design) =>
  TEMPLATE_BACKGROUND_SIZES.map((size) => ({
    key: `${design}-${size.width}x${size.height}`,
    file: `/backgrounds/${design}-${size.width}x${size.height}.png`,
    label: `${TEMPLATE_DESIGN_LABELS[design]} — ${size.label}`,
    orientation: size.orientation,
    width: size.width,
    height: size.height,
    design,
  }))
);

// Two generic design families ("clouds" and "colors"), each at all four
// standard canvas sizes, plus one placeholder design per template (see
// TEMPLATE_BACKGROUND_ENTRIES above) — also four sizes each. All of these
// are deliberately simple placeholder images (striped background + a
// "PLACEHOLDER · <design> · WxH · replace me" label), not final art — swap
// any of them out later; nothing else needs to change as long as the
// replacement keeps the same key/design/size. Auto-selection (background
// 'auto' + an active template) is handled by resolveBackground() in
// lib/resolveAssets.ts.
export const BUILTIN_BACKGROUNDS: BackgroundEntry[] = [
  { key: 'clouds-1080x1920', file: '/backgrounds/clouds-1080x1920.png', label: 'Clouds & rainbow (placeholder) — Reels/Shorts (9:16)', orientation: 'portrait', width: 1080, height: 1920, design: 'clouds' },
  { key: 'clouds-1080x1080', file: '/backgrounds/clouds-1080x1080.png', label: 'Clouds & rainbow (placeholder) — Square (1:1)', orientation: 'square', width: 1080, height: 1080, design: 'clouds' },
  { key: 'clouds-1080x1350', file: '/backgrounds/clouds-1080x1350.png', label: 'Clouds & rainbow (placeholder) — Instagram (4:5)', orientation: 'portrait', width: 1080, height: 1350, design: 'clouds' },
  { key: 'clouds-1920x1080', file: '/backgrounds/clouds-1920x1080.png', label: 'Clouds & rainbow (placeholder) — YouTube (16:9)', orientation: 'landscape', width: 1920, height: 1080, design: 'clouds' },
  { key: 'colors-1080x1920', file: '/backgrounds/colors-1080x1920.png', label: 'Colorful path (placeholder) — Reels/Shorts (9:16)', orientation: 'portrait', width: 1080, height: 1920, design: 'colors' },
  { key: 'colors-1080x1080', file: '/backgrounds/colors-1080x1080.png', label: 'Colorful path (placeholder) — Square (1:1)', orientation: 'square', width: 1080, height: 1080, design: 'colors' },
  { key: 'colors-1080x1350', file: '/backgrounds/colors-1080x1350.png', label: 'Colorful path (placeholder) — Instagram (4:5)', orientation: 'portrait', width: 1080, height: 1350, design: 'colors' },
  { key: 'colors-1920x1080', file: '/backgrounds/colors-1920x1080.png', label: 'Colorful path (placeholder) — YouTube (16:9)', orientation: 'landscape', width: 1920, height: 1080, design: 'colors' },
  ...TEMPLATE_BACKGROUND_ENTRIES,
];

export const BUILTIN_MUSIC: AssetEntry[] = [
  { key: 'playful-bounce', file: '/music/playful-bounce.mp3', label: 'Playful bounce', tags: ['playful', 'bounce', 'upbeat', 'bright', 'energetic'] },
  { key: 'soft-lullaby', file: '/music/soft-lullaby.mp3', label: 'Soft lullaby', tags: ['soft', 'lullaby', 'calm', 'slow', 'gentle'] },
  { key: 'curious-plink', file: '/music/curious-plink.mp3', label: 'Curious plink', tags: ['curious', 'plink', 'whimsical', 'sparse', 'quiz'] },
];

export const BUILTIN_WATERMARKS: AssetEntry[] = [
  { key: 'sprout-logo', file: '/watermarks/sprout-logo.png', label: 'Sprout Studio logo', tags: ['logo', 'brand', 'default'] },
];

// No built-in voice tracks — this is purely user-uploaded narration specific
// to one video (unlike music/watermark, which ship curated defaults).
export const BUILTIN_VOICE_TRACKS: AssetEntry[] = [];

// No built-in channel logos either — every channel's logo is unique to it,
// so this starts empty and is filled entirely by upload (see the "Channel
// welcome" beat fields in the intro scene editor).
export const BUILTIN_CHANNEL_LOGOS: AssetEntry[] = [];

export const BUILTIN_LIBRARY: AssetLibrary = {
  mascot: BUILTIN_MASCOT_POSES,
  objects: BUILTIN_OBJECTS,
  backgrounds: BUILTIN_BACKGROUNDS,
  music: BUILTIN_MUSIC,
  watermarks: BUILTIN_WATERMARKS,
  voiceTracks: BUILTIN_VOICE_TRACKS,
  channelLogos: BUILTIN_CHANNEL_LOGOS,
};

/** Merge uploaded assets on top of the built-ins. A custom entry with the same
 * key as a built-in replaces it (lets an upload override a default). */
export function mergeLibrary(custom?: Partial<AssetLibrary> | null): AssetLibrary {
  const dedupe = <T extends { key: string }>(builtin: T[], extra: T[] = []): T[] => {
    const byKey = new Map(builtin.map((a) => [a.key, a]));
    for (const a of extra) byKey.set(a.key, a);
    return Array.from(byKey.values());
  };
  return {
    mascot: dedupe(BUILTIN_MASCOT_POSES, custom?.mascot),
    objects: dedupe(BUILTIN_OBJECTS, custom?.objects),
    backgrounds: dedupe(BUILTIN_BACKGROUNDS, custom?.backgrounds),
    music: dedupe(BUILTIN_MUSIC, custom?.music),
    watermarks: dedupe(BUILTIN_WATERMARKS, custom?.watermarks),
    voiceTracks: dedupe(BUILTIN_VOICE_TRACKS, custom?.voiceTracks),
    channelLogos: dedupe(BUILTIN_CHANNEL_LOGOS, custom?.channelLogos),
  };
}

export function findAsset(list: AssetEntry[], key: string): AssetEntry | undefined {
  return list.find((a) => a.key === key);
}

export function findBackground(list: BackgroundEntry[], key: string): BackgroundEntry | undefined {
  return list.find((b) => b.key === key);
}

/** Best-effort keyword match: scores each entry by how many query words hit its tags/label/key. */
export function bestMatch<T extends { key: string; label: string; tags?: string[] }>(list: T[], query: string): T | undefined {
  const words = query
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return undefined;

  let best: T | undefined;
  let bestScore = 0;
  for (const entry of list) {
    const tags = entry.tags ?? [];
    const haystack = [entry.key, entry.label, ...tags].join(' ').toLowerCase();
    let score = 0;
    for (const w of words) {
      if (haystack.includes(w)) score += 1;
      if (tags.includes(w)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = entry;
    }
  }
  return bestScore > 0 ? best : undefined;
}

/** Prefers an exact width/height match (so 1080x1350 gets its own image
 * rather than reusing the 1080x1920 one), then falls back to the closest
 * aspect ratio within the same orientation, then any entry at all. */
export function bestBackground(list: BackgroundEntry[], targetWidth: number, targetHeight: number): BackgroundEntry | undefined {
  if (list.length === 0) return undefined;

  const exact = list.find((b) => b.width === targetWidth && b.height === targetHeight);
  if (exact) return exact;

  const targetOrientation = targetWidth === targetHeight ? 'square' : targetWidth > targetHeight ? 'landscape' : 'portrait';
  const sameOrientation = list.filter((b) => b.orientation === targetOrientation);
  const pool = sameOrientation.length > 0 ? sameOrientation : list;

  const targetRatio = targetWidth / targetHeight;
  let best = pool[0];
  let bestDiff = Infinity;
  for (const b of pool) {
    const diff = Math.abs(b.width / b.height - targetRatio);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = b;
    }
  }
  return best;
}

export interface BackgroundDesignGroup {
  id: string; // what gets stored in `background` — a design name (e.g. "clouds"), or an entry's own key for a singleton (undesigned) upload
  label: string;
  sampleFile: string; // thumbnail to show in pickers
  sizeCount: number;
}

/** Groups the background library by `design` so a picker can offer "Clouds &
 * rainbow" / "Colorful path" as ONE choice each, instead of 4 separate
 * per-size entries. Entries without a `design` tag (typically one-off custom
 * uploads with only one size) become their own singleton group keyed by
 * their own asset key, preserving simple exact-match behavior for those. */
export function backgroundDesignGroups(list: BackgroundEntry[]): BackgroundDesignGroup[] {
  const groups = new Map<string, BackgroundDesignGroup>();
  for (const b of list) {
    const id = b.design ?? b.key;
    const existing = groups.get(id);
    if (existing) {
      existing.sizeCount += 1;
    } else {
      groups.set(id, { id, label: b.design ? designLabel(b.design) : b.label, sampleFile: b.file, sizeCount: 1 });
    }
  }
  return Array.from(groups.values());
}

function designLabel(design: string): string {
  const labels: Record<string, string> = { clouds: 'Clouds & rainbow', colors: 'Colorful path', ...TEMPLATE_DESIGN_LABELS };
  return labels[design] ?? design.replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Resolves a stored `background` value (a design-group id like "clouds", OR
 * a literal exact asset key for singleton/legacy entries) to the
 * best-sized image for the current canvas — this is what makes picking
 * "Colorful path" keep resizing correctly as the aspect ratio changes,
 * instead of pinning to one fixed file. */
export function resolveBackgroundKey(
  list: BackgroundEntry[],
  key: string,
  targetWidth: number,
  targetHeight: number
): BackgroundEntry | undefined {
  const inDesign = list.filter((b) => b.design === key);
  if (inDesign.length > 0) return bestBackground(inDesign, targetWidth, targetHeight);
  return findBackground(list, key);
}
