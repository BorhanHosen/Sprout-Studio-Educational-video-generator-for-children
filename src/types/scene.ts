import { z } from 'zod';

// Discriminated-union scene model — a narrative arc (intro, teach each item,
// quiz, separate answer reveal, rapid review, outro). This is the JSON
// contract the Studio UI edits and the Remotion composition renders — keep
// both in sync with this file.

// Asset override fields shared by every scene type. Each is either 'auto'
// (best-effort keyword match against the scene's own text), 'none' (skip
// rendering that layer), or an explicit asset key from src/lib/assets.ts.
export interface AssetOverrides {
  mascotPose?: string; // key from MASCOT_POSES, or 'auto' | 'none'
  mascotScale?: number; // multiplier on top of the auto canvas-relative size (default 1.0)
  mascotSide?: 'auto' | 'left' | 'center' | 'right' | 'custom'; // horizontal position; 'auto' uses the scene type's usual default; 'custom' uses mascotX/mascotY instead
  mascotX?: number; // 0–100, % from the left edge of the canvas — only used when mascotSide is 'custom'; anchor is the mascot's own center
  mascotY?: number; // 0–100, % from the top edge of the canvas — only used when mascotSide is 'custom'; anchor is the mascot's own center
  contentX?: number; // 0–100, % from the left edge of the canvas — horizontal position of this scene's main content (the object/card/caption, excluding the mascot and background); anchor is the content block's own center. Defaults vary by scene type.
  contentY?: number; // 0–100, % from the top edge of the canvas — vertical position of this scene's main content, same anchor convention as contentX
  contentScale?: number; // multiplier on top of the content block's usual size (default 1.0) — e.g. the object in an item scene, the card in an answer scene, the caption bubble in intro/outro/subscribe
  accentX?: number; // 0–100, % from the left edge of the canvas — horizontal position of the intro/outro/subscribe scene's top accent graphic (channel logo, topic emoji, or subscribe button). Not used by other scene types.
  accentY?: number; // 0–100, % from the top edge of the canvas — vertical position of the accent graphic, same anchor convention as accentX
  accentScale?: number; // multiplier on top of the accent graphic's usual size (default 1.0)
  background?: string; // key from BACKGROUNDS, or 'auto' | 'none'
}

export interface IntroScene extends AssetOverrides {
  type: 'intro';
  // The intro plays as four spoken beats, each with its own mascot pose and
  // its own caption at the bottom of the canvas (see IntroScene.tsx):
  //   1. greeting + hostIntro spoken together, mascot appears center-stage
  //   2. channelWelcome, mascot changes pose + a channel logo badge appears
  //   3. topic, mascot changes pose again + `emojis` appears above the mascot
  //   4. callToAction, mascot changes pose again for an excited send-off
  greeting: string; // e.g. "Hello, friends!"
  hostIntro: string; // e.g. "I'm Baby Boo!"
  channelWelcome?: string; // e.g. "Welcome to Cute Baby TV!" — omit/empty to skip this beat
  channelName?: string; // short badge label for the channel-welcome beat, e.g. "Cute Baby TV" (defaults to "Cute Baby TV")
  channelLogo?: string; // key from the uploaded channelLogos library, or 'none'/omitted for no logo (falls back to a 📺 emoji badge)
  topic: string; // e.g. "Today we're going to learn Fruits Names!"
  emojis: string; // shown above the mascot while `topic` is spoken
  callToAction: string; // e.g. "Are you ready? Let's go!"
  duration: number; // seconds, split across the four beats by how many words each has (see beatDurations to override individual beats)
  beatDurations?: Partial<Record<'greeting' | 'channelWelcome' | 'topic' | 'callToAction', number>>; // seconds — pins one beat's on-screen time (e.g. to match an uploaded voice line); remaining scene time is still split by word count across the other, un-pinned beats
  beatMascotPoses?: Partial<Record<'greeting' | 'channelWelcome' | 'topic' | 'callToAction', string>>; // key from MASCOT_POSES, or 'auto' | 'none' — pins one beat's mascot pose independent of the others; 'auto'/unset falls back to the scene's own mascotPose (or per-beat auto-matching if that's also 'auto')
}

/** A single, independently movable/resizable piece within a scene's content
 * (e.g. the object image, the name label, or the praise line in an item
 * scene). x/y are 0–100 canvas percentages anchored at the element's own
 * center; scale is a multiplier on top of that element's usual size. Any
 * field left unset falls back to that element's own default. */
export interface ElementOverride {
  x?: number;
  y?: number;
  scale?: number;
}

export type ItemElementKey = 'object' | 'label' | 'extra' | 'prompt' | 'praise';

export interface ItemScene extends AssetOverrides {
  type: 'item';
  name: string;
  article: '' | 'a' | 'an';
  plural?: boolean; // true renders the lead line as "Look! These are {name}." instead of "This is {article} {name}." (e.g. "Grapes")
  repeat: number; // how many times the word is chanted
  emoji: string;
  color: string; // hex
  extra: string; // fun fact / sound / sentence, depending on template
  prompt: string; // e.g. "Can you say Apple?"
  praise: string; // e.g. "Great job!"
  duration: number; // seconds
  objectAsset?: string; // key from OBJECTS, or 'auto' | 'none'
  // Per-element position + size overrides, keyed by ItemElementKey. Lets the
  // object be resized/moved independently of the label/extra/prompt/praise
  // text instead of them all sharing one contentX/contentY/contentScale —
  // see resolveItemElement() in lib/resolveAssets.ts for the defaults each
  // element falls back to when not present here.
  elements?: Partial<Record<ItemElementKey, ElementOverride>>;
}

export interface QuizOption {
  label: string; // 'A' | 'B' | 'C' | 'D'
  text: string;
  emoji: string;
}

export type QuizElementKey = 'intro' | 'question' | 'options' | 'prompt';

/** Just the question — no reveal/highlight here. The answer is a separate
 * AnswerScene later, so nothing spoils the quiz while it's being asked. */
export interface QuizScene extends AssetOverrides {
  type: 'quiz';
  intro: string; // e.g. "Let's play a game!"
  question: string; // e.g. "Which fruit is the Apple?"
  options: QuizOption[];
  correct: string; // matches a QuizOption.label — used to default AnswerScene's content
  prompt: string; // e.g. "Think carefully!"
  duration: number; // seconds
  // Per-element position + size overrides, keyed by QuizElementKey — same
  // system as ItemScene's `elements` (see resolveQuizElement() in
  // lib/resolveAssets.ts). The four option cards move/scale together as one
  // "options" group rather than individually, since they're a uniform grid.
  elements?: Partial<Record<QuizElementKey, ElementOverride>>;
}

export type AnswerElementKey = 'leadIn' | 'card' | 'praise';

/** Dedicated reveal scene: highlighted answer + praise, shown after a QuizScene. */
export interface AnswerScene extends AssetOverrides {
  type: 'answer';
  leadIn: string; // e.g. "The correct answer is..."
  correctLabel: string; // 'A' | 'B' | 'C' | 'D'
  correctText: string; // e.g. "Apple"
  correctEmoji: string;
  praise: string; // e.g. "Great job! You are super smart!"
  duration: number;
  // Per-element position + size overrides, keyed by AnswerElementKey — same
  // system as ItemScene's `elements`. The badge/icon/text inside the answer
  // card move/scale together as one "card" group, since they're one bordered
  // unit visually.
  elements?: Partial<Record<AnswerElementKey, ElementOverride>>;
}

export interface ReviewItem {
  name: string;
  emoji: string;
}

export type ReviewElementKey = 'intro' | 'item' | 'name';

/** Rapid recap: flashes through every taught item in quick succession. */
export interface ReviewScene extends AssetOverrides {
  type: 'review';
  intro: string; // e.g. "Today we learned:"
  items: ReviewItem[];
  closing: string; // e.g. "Awesome learning!"
  duration: number;
  // Per-element position + size overrides, keyed by ReviewElementKey — same
  // system as ItemScene's `elements`. 'item' covers both the cycling
  // icon+name (per taught item) and the closing message, since they occupy
  // the same slot and are never shown at the same time. The bottom
  // "collected items" strip stays fixed and isn't part of this — see
  // ReviewScene.tsx.
  elements?: Partial<Record<ReviewElementKey, ElementOverride>>;
}


export interface OutroScene extends AssetOverrides {
  type: 'outro';
  thanks: string; // e.g. "Thank you for learning with Baby Boo!"
  farewell: string; // e.g. "See you next time! Bye-bye, friends!"
  encouragement: string; // e.g. "Keep learning! Keep smiling!"
  tagline: string; // e.g. "🌈 Learn • Play • Grow 🌈"
  emojis: string;
  duration: number; // seconds
  beatDurations?: Partial<Record<'thanks' | 'farewell' | 'encouragement' | 'tagline', number>>; // seconds — pins one beat's on-screen time; remaining scene time still splits by word count across the other beats
  beatMascotPoses?: Partial<Record<'thanks' | 'farewell' | 'encouragement' | 'tagline', string>>; // key from MASCOT_POSES, or 'auto' | 'none' — pins one beat's mascot pose independent of the others
}

/** Subscribe/CTA reminder — shown between the review and outro. Mirrors the
 * intro/outro's 4-beat structure (see subscribeBeats() in
 * lib/tts/scriptText.ts and SubscribeScene.tsx): mascot centered, its own
 * pose per beat, an animated subscribe-button graphic during the first two
 * beats, and one caption at a time at the bottom. */
export interface SubscribeScene extends AssetOverrides {
  type: 'subscribe';
  reminder: string; // e.g. "Don't forget to subscribe to Cute Baby TV!"
  tapPrompt: string; // e.g. "Tap the subscribe button!"
  joinLine: string; // e.g. "Join Baby Boo for more fun learning videos!"
  seeYouSoon: string; // e.g. "See you again soon!"
  channelName?: string; // label shown on the subscribe button (defaults to "Cute Baby TV")
  duration: number; // seconds, split across the four beats by how many words each has (see beatDurations to override individual beats)
  beatDurations?: Partial<Record<'reminder' | 'tapPrompt' | 'joinLine' | 'seeYouSoon', number>>; // seconds — pins one beat's on-screen time; remaining scene time still splits by word count across the other beats
  beatMascotPoses?: Partial<Record<'reminder' | 'tapPrompt' | 'joinLine' | 'seeYouSoon', string>>; // key from MASCOT_POSES, or 'auto' | 'none' — pins one beat's mascot pose independent of the others
}

export type Scene = IntroScene | ItemScene | QuizScene | AnswerScene | ReviewScene | SubscribeScene | OutroScene;

export interface VideoScript {
  template: string; // key into TEMPLATES registry
  scenes: Scene[];
  fps?: number;
  width?: number;
  height?: number;
  // ONE music track for the whole video (not per-scene) — key from the music
  // asset library ("auto" | "none" | explicit key), or omit for "none".
  // Loops continuously across the entire video, independent of scene boundaries.
  music?: string;
  musicVolume?: number; // 0–1, default 0.35 — mix level of the background music channel
  // ONE background image for the whole video (not per-scene) — "auto" (best
  // size/orientation match), "none" (plain gradient), or an explicit key. A
  // scene's own `background` field (in AssetOverrides), if set to anything
  // other than "auto", still overrides this for that one scene.
  background?: string;
  // ONE narration/voiceover track for the whole video (not per scene-line) —
  // an uploaded recording that plays once from the start, independent of
  // scene boundaries and of the per-line TTS/upload narration system.
  voiceTrack?: string;
  voiceVolume?: number; // 0–1, default 1.0 — mix level of the voice channel (TTS lines, per-line uploads, and this whole-video track)
  // ONE watermark image for the whole video — key from the watermarks asset
  // library ("none" | explicit key), or omit for "none". Stays on screen for
  // the entire video, independent of scene boundaries.
  watermark?: string;
  watermarkPosition?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center';
  watermarkOpacity?: number; // 0–1, default 0.85
  watermarkScale?: number; // multiplier on the automatic canvas-relative size, default 1.0
  // Whole-video icon style, wherever a template item's emoji is shown:
  // 'auto' (default) — item scenes keyword-match a PNG if one exists (as
  //   before), everywhere else (quiz options, review recap, intro/outro/
  //   subscribe emoji strips) shows the plain glyph, matching pre-existing
  //   behavior exactly.
  // 'image' — every one of those spots substitutes a matching PNG (see
  //   EMOJI_TO_OBJECT_KEY in lib/assets.ts), falling back to the glyph only
  //   if there's truly no match for it.
  // 'emoji' — always the plain glyph everywhere, including item scenes
  //   (overrides their usual PNG preference, for a fully emoji-only look).
  iconStyle?: 'auto' | 'emoji' | 'image';
}

// ---- Zod mirror of the above, used by Remotion's <Composition schema=...> for
// typed props + runtime validation at render/preview time. Keep in sync by hand;
// this is intentionally small enough that drift is easy to spot in review. ----

const assetOverrideSchema = z.string().optional(); // 'auto' | 'none' | explicit asset key
const beatDurationsSchema = z.record(z.string(), z.number()).optional(); // beat key -> seconds override
const beatMascotPosesSchema = z.record(z.string(), z.string()).optional(); // beat key -> mascot pose key, or 'auto' | 'none'

// Mirrors the AssetOverrides TS interface above field-for-field. A plain
// shape object (not wrapped in z.object()) so every scene schema below can
// spread it in alongside its own fields with `...assetOverridesSchema` —
// the same way each scene's TS interface does `extends AssetOverrides`.
// Previously every one of these fields was retyped by hand into all 7 scene
// schemas below; that drifted easily (a field added to the TS interface but
// missed in one schema fails silently until someone hits it at runtime).
// Add new shared fields *here* once and every scene picks them up.
const assetOverridesSchema = {
  mascotPose: assetOverrideSchema,
  mascotScale: z.number().optional(),
  mascotSide: z.enum(['auto', 'left', 'center', 'right', 'custom']).optional(),
  mascotX: z.number().optional(),
  mascotY: z.number().optional(),
  contentX: z.number().optional(),
  contentY: z.number().optional(),
  contentScale: z.number().optional(),
  accentX: z.number().optional(),
  accentY: z.number().optional(),
  accentScale: z.number().optional(),
  background: assetOverrideSchema,
};

const introSceneSchema = z.object({
  type: z.literal('intro'),
  greeting: z.string(),
  hostIntro: z.string(),
  channelWelcome: z.string().optional(),
  channelName: z.string().optional(),
  channelLogo: z.string().optional(),
  topic: z.string(),
  emojis: z.string(),
  callToAction: z.string(),
  duration: z.number(),
  beatDurations: beatDurationsSchema,
  beatMascotPoses: beatMascotPosesSchema,
  ...assetOverridesSchema,
});

const elementOverrideSchema = z.object({
  x: z.number().optional(),
  y: z.number().optional(),
  scale: z.number().optional(),
});

const itemSceneSchema = z.object({
  type: z.literal('item'),
  name: z.string(),
  article: z.enum(['', 'a', 'an']),
  plural: z.boolean().optional(),
  repeat: z.number(),
  emoji: z.string(),
  color: z.string(),
  extra: z.string(),
  prompt: z.string(),
  praise: z.string(),
  duration: z.number(),
  objectAsset: assetOverrideSchema,
  elements: z.record(z.string(), elementOverrideSchema).optional(),
  ...assetOverridesSchema,
});

const quizOptionSchema = z.object({
  label: z.string(),
  text: z.string(),
  emoji: z.string(),
});

const quizSceneSchema = z.object({
  type: z.literal('quiz'),
  intro: z.string(),
  question: z.string(),
  options: z.array(quizOptionSchema),
  correct: z.string(),
  prompt: z.string(),
  duration: z.number(),
  elements: z.record(z.string(), elementOverrideSchema).optional(),
  ...assetOverridesSchema,
});

const answerSceneSchema = z.object({
  type: z.literal('answer'),
  leadIn: z.string(),
  correctLabel: z.string(),
  correctText: z.string(),
  correctEmoji: z.string(),
  praise: z.string(),
  duration: z.number(),
  elements: z.record(z.string(), elementOverrideSchema).optional(),
  ...assetOverridesSchema,
});

const reviewItemSchema = z.object({ name: z.string(), emoji: z.string() });

const reviewSceneSchema = z.object({
  type: z.literal('review'),
  intro: z.string(),
  items: z.array(reviewItemSchema),
  closing: z.string(),
  duration: z.number(),
  elements: z.record(z.string(), elementOverrideSchema).optional(),
  ...assetOverridesSchema,
});

const outroSceneSchema = z.object({
  type: z.literal('outro'),
  thanks: z.string(),
  farewell: z.string(),
  encouragement: z.string(),
  tagline: z.string(),
  emojis: z.string(),
  duration: z.number(),
  beatDurations: beatDurationsSchema,
  beatMascotPoses: beatMascotPosesSchema,
  ...assetOverridesSchema,
});

const subscribeSceneSchema = z.object({
  type: z.literal('subscribe'),
  reminder: z.string(),
  tapPrompt: z.string(),
  joinLine: z.string(),
  seeYouSoon: z.string(),
  channelName: z.string().optional(),
  duration: z.number(),
  beatDurations: beatDurationsSchema,
  beatMascotPoses: beatMascotPosesSchema,
  ...assetOverridesSchema,
});

export const sceneSchema = z.discriminatedUnion('type', [
  introSceneSchema,
  itemSceneSchema,
  quizSceneSchema,
  answerSceneSchema,
  reviewSceneSchema,
  subscribeSceneSchema,
  outroSceneSchema,
]);

export const videoScriptSchema = z.object({
  template: z.string(),
  scenes: z.array(sceneSchema),
  fps: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
  music: assetOverrideSchema,
  musicVolume: z.number().optional(),
  background: assetOverrideSchema,
  voiceTrack: assetOverrideSchema,
  voiceVolume: z.number().optional(),
  watermark: assetOverrideSchema,
  watermarkPosition: z.enum(['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center']).optional(),
  watermarkOpacity: z.number().optional(),
  watermarkScale: z.number().optional(),
  iconStyle: z.enum(['auto', 'emoji', 'image']).optional(),
});

const assetEntrySchema = z.object({ key: z.string(), file: z.string(), label: z.string(), tags: z.array(z.string()) });

export const mainCompositionSchema = z.object({
  script: videoScriptSchema,
  customAssets: z
    .object({
      mascot: z.array(assetEntrySchema),
      objects: z.array(assetEntrySchema),
      backgrounds: z.array(
        z.object({
          key: z.string(),
          file: z.string(),
          label: z.string(),
          orientation: z.enum(['portrait', 'landscape', 'square']),
          width: z.number(),
          height: z.number(),
          design: z.string().optional(),
        })
      ),
      music: z.array(assetEntrySchema),
      watermarks: z.array(assetEntrySchema),
      voiceTracks: z.array(assetEntrySchema),
      channelLogos: z.array(assetEntrySchema).optional(),
    })
    .optional(),
  // "sceneIndex:lineKey" -> "/voice/<hash>.mp3", produced by prepareVoiceover().
  voiceover: z.record(z.string(), z.string()).optional(),
});
