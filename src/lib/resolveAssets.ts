import {
  AnswerElementKey,
  AnswerScene,
  ElementOverride,
  ItemElementKey,
  ItemScene,
  IntroScene,
  OutroScene,
  QuizElementKey,
  QuizScene,
  ReviewElementKey,
  ReviewScene,
  Scene,
  SubscribeScene,
  VideoScript,
} from '../types/scene';
import { AssetEntry, AssetLibrary, BackgroundEntry, BUILTIN_LIBRARY, EMOJI_TO_OBJECT_KEY, TEMPLATE_NAME_TO_DESIGN, bestBackground, bestMatch, findAsset, resolveBackgroundKey } from './assets';
import { IntroBeat, OutroBeat, SubscribeBeat } from './tts/scriptText';

/** Text used to auto-match a mascot pose / object for a given scene. */
function sceneKeywordSource(scene: Scene): string {
  switch (scene.type) {
    case 'intro':
      return `intro hello wave ${scene.greeting} ${scene.hostIntro} ${scene.channelWelcome ?? ''} ${scene.topic}`;
    case 'item':
      return `${scene.name} ${scene.extra}`;
    case 'quiz':
      return `quiz thinking magnifier look find ${scene.question}`;
    case 'answer':
      return `celebrating correct win reward ${scene.correctText} ${scene.praise}`;
    case 'review':
      return `review recap ${scene.items.map((i) => i.name).join(' ')} ${scene.closing}`;
    case 'subscribe':
      return `subscribe bell button point excited ${scene.reminder} ${scene.tapPrompt}`;
    case 'outro':
      return `outro bye wave ${scene.thanks} ${scene.farewell}`;
  }
}

export function resolveMascotPose(scene: Scene, library: AssetLibrary = BUILTIN_LIBRARY): AssetEntry | undefined {
  const override = scene.mascotPose;
  if (override === 'none') return undefined;
  if (override && override !== 'auto') return findAsset(library.mascot, override) ?? undefined;

  // Auto: keyword match against the scene's own text, falling back to a sensible per-type default.
  const keywordHit = bestMatch(library.mascot, sceneKeywordSource(scene));
  if (keywordHit) return keywordHit;

  const fallbackByType: Record<Scene['type'], string> = {
    intro: 'wave',
    item: 'point-right',
    quiz: 'thinking-pose',
    answer: 'celebrating',
    review: 'point-right',
    subscribe: 'point-right',
    outro: 'wave',
  };
  return findAsset(library.mascot, fallbackByType[scene.type]);
}

const INTRO_BEAT_KEYWORDS: Record<IntroBeat['key'], string> = {
  greeting: 'hello hi wave greeting intro',
  channelWelcome: 'welcome channel logo point excited celebrate',
  topic: 'learn book read topic explore look find',
  callToAction: 'ready go jump excited energy',
};

const INTRO_BEAT_FALLBACK: Record<IntroBeat['key'], string> = {
  greeting: 'wave',
  channelWelcome: 'point-right',
  topic: 'holding-book',
  callToAction: 'jump',
};

/** Per-beat mascot pose for the intro scene's four spoken beats (see
 * introBeats() in lib/tts/scriptText.ts). An explicit `mascotPose` override
 * on the scene (anything other than 'auto') pins the mascot to one pose for
 * the whole intro, matching the old single-pose behavior; 'none' hides it
 * throughout. Left at 'auto' (the default), each beat picks its own pose. */
export function resolveIntroBeatMascotPose(
  scene: IntroScene,
  beat: IntroBeat,
  library: AssetLibrary = BUILTIN_LIBRARY
): AssetEntry | undefined {
  // A per-beat override (scene.beatMascotPoses[beat.key]) wins over
  // everything else, so a single beat can be pinned to a specific pose
  // without pinning the whole scene. 'auto'/unset falls through to the
  // scene-wide override, then to per-beat auto-matching, same as before.
  const beatOverride = scene.beatMascotPoses?.[beat.key];
  if (beatOverride === 'none') return undefined;
  if (beatOverride && beatOverride !== 'auto') return findAsset(library.mascot, beatOverride) ?? undefined;

  const override = scene.mascotPose;
  if (override === 'none') return undefined;
  if (override && override !== 'auto') return findAsset(library.mascot, override) ?? undefined;

  const keywordHit = bestMatch(library.mascot, `${INTRO_BEAT_KEYWORDS[beat.key]} ${beat.text}`);
  if (keywordHit) return keywordHit;
  return findAsset(library.mascot, INTRO_BEAT_FALLBACK[beat.key]);
}

export function resolveObjectAsset(scene: Scene, library: AssetLibrary = BUILTIN_LIBRARY): AssetEntry | undefined {
  if (scene.type !== 'item') return undefined;
  const override = scene.objectAsset;
  if (override === 'none') return undefined;
  if (override && override !== 'auto') return findAsset(library.objects, override) ?? undefined;
  return bestMatch(library.objects, `${scene.name} ${scene.extra}`);
}

/** The uploaded channel logo for the intro scene's channelWelcome beat (see
 * IntroScene.tsx). No auto-matching here — a logo is either explicitly
 * chosen/uploaded or there isn't one, in which case IntroScene falls back
 * to a 📺 emoji badge. */
export function resolveChannelLogo(scene: IntroScene, library: AssetLibrary = BUILTIN_LIBRARY): AssetEntry | undefined {
  const key = scene.channelLogo;
  if (!key || key === 'none') return undefined;
  return findAsset(library.channelLogos, key);
}

const OUTRO_BEAT_KEYWORDS: Record<OutroBeat['key'], string> = {
  thanks: 'thank celebrate happy wave',
  farewell: 'bye wave goodbye',
  encouragement: 'excited cheer thumbs point energy',
  tagline: 'celebrating jump star win',
};

const OUTRO_BEAT_FALLBACK: Record<OutroBeat['key'], string> = {
  thanks: 'celebrating',
  farewell: 'wave',
  encouragement: 'point-right',
  tagline: 'jump',
};

/** Per-beat mascot pose for the outro scene's four spoken beats (see
 * outroBeats() in lib/tts/scriptText.ts) — mirrors resolveIntroBeatMascotPose
 * so intro and outro read as matching bookends. An explicit `mascotPose`
 * override on the scene (anything other than 'auto') pins one pose for the
 * whole outro; 'none' hides the mascot throughout. */
export function resolveOutroBeatMascotPose(
  scene: OutroScene,
  beat: OutroBeat,
  library: AssetLibrary = BUILTIN_LIBRARY
): AssetEntry | undefined {
  const beatOverride = scene.beatMascotPoses?.[beat.key];
  if (beatOverride === 'none') return undefined;
  if (beatOverride && beatOverride !== 'auto') return findAsset(library.mascot, beatOverride) ?? undefined;

  const override = scene.mascotPose;
  if (override === 'none') return undefined;
  if (override && override !== 'auto') return findAsset(library.mascot, override) ?? undefined;

  const keywordHit = bestMatch(library.mascot, `${OUTRO_BEAT_KEYWORDS[beat.key]} ${beat.text}`);
  if (keywordHit) return keywordHit;
  return findAsset(library.mascot, OUTRO_BEAT_FALLBACK[beat.key]);
}

const SUBSCRIBE_BEAT_KEYWORDS: Record<SubscribeBeat['key'], string> = {
  reminder: 'subscribe bell point excited channel',
  tapPrompt: 'tap point button click subscribe',
  joinLine: 'join excited cheer dance fun',
  seeYouSoon: 'bye wave goodbye soon',
};

const SUBSCRIBE_BEAT_FALLBACK: Record<SubscribeBeat['key'], string> = {
  reminder: 'point-right',
  tapPrompt: 'point-right',
  joinLine: 'jump',
  seeYouSoon: 'wave',
};

/** Per-beat mascot pose for the subscribe scene's four spoken beats (see
 * subscribeBeats() in lib/tts/scriptText.ts) — mirrors
 * resolveIntroBeatMascotPose/resolveOutroBeatMascotPose. An explicit
 * `mascotPose` override on the scene (anything other than 'auto') pins one
 * pose for the whole scene; 'none' hides the mascot throughout. */
export function resolveSubscribeBeatMascotPose(
  scene: SubscribeScene,
  beat: SubscribeBeat,
  library: AssetLibrary = BUILTIN_LIBRARY
): AssetEntry | undefined {
  const beatOverride = scene.beatMascotPoses?.[beat.key];
  if (beatOverride === 'none') return undefined;
  if (beatOverride && beatOverride !== 'auto') return findAsset(library.mascot, beatOverride) ?? undefined;

  const override = scene.mascotPose;
  if (override === 'none') return undefined;
  if (override && override !== 'auto') return findAsset(library.mascot, override) ?? undefined;

  const keywordHit = bestMatch(library.mascot, `${SUBSCRIBE_BEAT_KEYWORDS[beat.key]} ${beat.text}`);
  if (keywordHit) return keywordHit;
  return findAsset(library.mascot, SUBSCRIBE_BEAT_FALLBACK[beat.key]);
}

/** Per-scene override wins if explicitly set; otherwise falls back to the
 * video-level `background`; otherwise auto-matches — preferring the active
 * template's own placeholder design (see TEMPLATE_NAME_TO_DESIGN/
 * TEMPLATE_DESIGN_NAMES in lib/assets.ts) if one exists, then falling back
 * to whatever best fits the canvas size out of the whole library.
 * A stored value can be a design-group id (e.g. "clouds", "colors" — picks
 * the best-sized image within that family for the current canvas) or a
 * literal exact asset key (singleton custom uploads, or old-format scripts). */
export function resolveBackground(
  scene: Scene,
  width: number,
  height: number,
  library: AssetLibrary = BUILTIN_LIBRARY,
  videoBackground?: string,
  templateName?: string
): BackgroundEntry | undefined {
  const sceneOverride = scene.background;
  if (sceneOverride === 'none') return undefined;
  if (sceneOverride && sceneOverride !== 'auto') return resolveBackgroundKey(library.backgrounds, sceneOverride, width, height);

  if (videoBackground === 'none') return undefined;
  if (videoBackground && videoBackground !== 'auto') return resolveBackgroundKey(library.backgrounds, videoBackground, width, height);

  if (templateName) {
    const design = TEMPLATE_NAME_TO_DESIGN[templateName.toLowerCase()] ?? templateName.toLowerCase();
    const inTemplateDesign = library.backgrounds.filter((b) => b.design === design);
    if (inTemplateDesign.length > 0) return bestBackground(inTemplateDesign, width, height);
  }

  return bestBackground(library.backgrounds, width, height);
}

/** One track for the whole video — undefined/'none' means silent, 'auto' picks
 * the first available track, anything else looks up that key explicitly. */
export function resolveMusic(script: Pick<VideoScript, 'music'>, library: AssetLibrary = BUILTIN_LIBRARY): AssetEntry | undefined {
  const override = script.music;
  if (!override || override === 'none') return undefined;
  if (override === 'auto') return library.music[0];
  return findAsset(library.music, override);
}

/** One narration/voiceover recording for the whole video — undefined/'none'
 * means no whole-video track (per-line TTS/uploads may still play). */
export function resolveVoiceTrack(script: Pick<VideoScript, 'voiceTrack'>, library: AssetLibrary = BUILTIN_LIBRARY): AssetEntry | undefined {
  const override = script.voiceTrack;
  if (!override || override === 'none') return undefined;
  if (override === 'auto') return library.voiceTracks[0];
  return findAsset(library.voiceTracks, override);
}

/** Manual per-scene multiplier on top of the automatic canvas-relative mascot size. */
export function resolveMascotScale(scene: Scene): number {
  return scene.mascotScale && scene.mascotScale > 0 ? scene.mascotScale : 2.0;
}

/** Horizontal mascot position. 'auto' (the default) falls back to whatever
 * position is natural for that scene type (e.g. 'left' for item/quiz/answer,
 * 'center' for intro/outro) — pass that as `defaultSide`. Any explicit
 * 'left' | 'center' | 'right' on the scene overrides it, and 'custom' means
 * the scene has its own free-form mascotX/mascotY position instead (see
 * resolveMascotPosition below) — MascotLayer ignores its `side` prop in
 * that case and uses the x/y coordinates directly. */
export function resolveMascotSide(scene: Scene, defaultSide: 'left' | 'center' | 'right'): 'left' | 'center' | 'right' | 'custom' {
  const side = scene.mascotSide;
  if (side === 'left' || side === 'center' || side === 'right' || side === 'custom') return side;
  return defaultSide;
}

/** Free-form mascot position for `mascotSide: 'custom'`, as a percentage of
 * the canvas from the top-left corner, anchored at the mascot's own center.
 * Defaults to roughly bottom-center — a reasonable starting point the first
 * time a scene is switched into custom positioning. */
export function resolveMascotPosition(scene: Scene): { x: number; y: number } {
  const x = typeof scene.mascotX === 'number' ? scene.mascotX : 50;
  const y = typeof scene.mascotY === 'number' ? scene.mascotY : 80;
  return { x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) };
}

/** Free-form position for a scene's main content — the object/card/caption,
 * whatever that scene's primary non-mascot visual is — as a percentage of
 * the canvas from the top-left corner, anchored at the content block's own
 * center (same convention as resolveMascotPosition above). Pass the scene
 * type's own natural default (where it renders when nothing is overridden)
 * as defaultX/defaultY. Shared across every scene type so a position can be
 * copied from one scene and pasted onto another and land in the same spot,
 * regardless of scene type. */
export function resolveContentPosition(scene: Scene, defaultX = 50, defaultY = 50): { x: number; y: number } {
  const x = typeof scene.contentX === 'number' ? scene.contentX : defaultX;
  const y = typeof scene.contentY === 'number' ? scene.contentY : defaultY;
  return { x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) };
}

/** Free-form position for the small accent graphic above the mascot in the
 * intro/outro/subscribe scenes — the channel-logo badge, the topic emoji
 * cluster, or the animated subscribe button, depending on scene type and
 * beat. Same center-anchor convention as resolveContentPosition. When not
 * overridden, it defaults to sitting near the top of the canvas and
 * following the mascot's horizontal side — pass the scene's resolved mascot
 * side in so that default keeps matching the mascot without the user having
 * to re-aim it every time they change mascotSide. */
export function resolveAccentPosition(scene: Scene, mascotSide: 'left' | 'center' | 'right' | 'custom'): { x: number; y: number } {
  const defaultX = mascotSide === 'left' ? 21 : mascotSide === 'right' ? 79 : 50;
  const defaultY = 14;
  const x = typeof scene.accentX === 'number' ? scene.accentX : defaultX;
  const y = typeof scene.accentY === 'number' ? scene.accentY : defaultY;
  return { x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) };
}

/** Manual size multiplier for a scene's main content (the object, card, or
 * caption bubble positioned by resolveContentPosition), on top of whatever
 * size it renders at by default. Mirrors resolveMascotScale. */
export function resolveContentScale(scene: Scene): number {
  return typeof scene.contentScale === 'number' ? scene.contentScale : 1.0;
}

/** Manual size multiplier for the intro/outro/subscribe scene's top accent
 * graphic (positioned by resolveAccentPosition), on top of its default
 * size. Mirrors resolveMascotScale. */
export function resolveAccentScale(scene: Scene): number {
  return typeof scene.accentScale === 'number' ? scene.accentScale : 1.0;
}

/** Default position/scale for each independently movable piece of an item
 * scene, in canvas percent (anchored at that piece's own center) and a
 * 1.0-based size multiplier. Roughly reconstructs the original stacked
 * layout (object, then label, extra, prompt, praise cascading downward)
 * so nothing shifts until the user actually overrides an element. */
const ITEM_ELEMENT_DEFAULTS: Record<ItemElementKey, { x: number; y: number; scale: number }> = {
  object: { x: 60, y: 30, scale: 1.0 },
  label: { x: 60, y: 45, scale: 1.0 },
  extra: { x: 60, y: 50.5, scale: 1.0 },
  prompt: { x: 60, y: 55, scale: 1.0 },
  praise: { x: 60, y: 59, scale: 1.0 },
};

/** Shared engine behind resolveItemElement/resolveQuizElement/
 * resolveAnswerElement/resolveReviewElement: position + size for one
 * independently movable piece of a scene's content. Each element is fully
 * independent of the others in the same scene — resizing one doesn't resize
 * its neighbors, and moving one doesn't drag the others with it — so the
 * "gap" between any two elements is just the difference between where the
 * user puts them. Falls back to that element's own default when unset. */
function resolveElement<K extends string>(
  overrides: Partial<Record<K, ElementOverride>> | undefined,
  key: K,
  defaults: Record<K, { x: number; y: number; scale: number }>
): { x: number; y: number; scale: number } {
  const fallback = defaults[key];
  const override = overrides?.[key];
  const x = typeof override?.x === 'number' ? override.x : fallback.x;
  const y = typeof override?.y === 'number' ? override.y : fallback.y;
  const scale = typeof override?.scale === 'number' ? override.scale : fallback.scale;
  return { x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)), scale };
}

/** Position + size for one independently movable piece of an item scene
 * (the object image, the name label, the extra line, the prompt, or the
 * praise). */
export function resolveItemElement(scene: ItemScene, key: ItemElementKey): { x: number; y: number; scale: number } {
  return resolveElement(scene.elements, key, ITEM_ELEMENT_DEFAULTS);
}

/** Default position/scale for each independently movable piece of a quiz
 * scene. The four option cards move/scale together as one "options" group
 * rather than individually, since they're a uniform grid. */
const QUIZ_ELEMENT_DEFAULTS: Record<QuizElementKey, { x: number; y: number; scale: number }> = {
  intro: { x: 50, y: 35, scale: 1.0 },
  question: { x: 50, y: 42, scale: 1.0 },
  options: { x: 50, y: 58, scale: 1.0 },
  prompt: { x: 50, y: 72, scale: 1.0 },
};

/** Position + size for one independently movable piece of a quiz scene
 * (the intro line, the question, the options grid, or the prompt). */
export function resolveQuizElement(scene: QuizScene, key: QuizElementKey): { x: number; y: number; scale: number } {
  return resolveElement(scene.elements, key, QUIZ_ELEMENT_DEFAULTS);
}

/** Default position/scale for each independently movable piece of an answer
 * scene. The badge/icon/answer-text inside the answer card move/scale
 * together as one "card" group, since they're one bordered visual unit. */
const ANSWER_ELEMENT_DEFAULTS: Record<AnswerElementKey, { x: number; y: number; scale: number }> = {
  leadIn: { x: 50, y: 42, scale: 1.0 },
  card: { x: 50, y: 50, scale: 1.0 },
  praise: { x: 50, y: 58, scale: 1.0 },
};

/** Position + size for one independently movable piece of an answer scene
 * (the lead-in line, the answer card, or the praise line). */
export function resolveAnswerElement(scene: AnswerScene, key: AnswerElementKey): { x: number; y: number; scale: number } {
  return resolveElement(scene.elements, key, ANSWER_ELEMENT_DEFAULTS);
}

/** Default position/scale for each independently movable piece of a review
 * scene. 'item' covers both the cycling icon+name and the closing message,
 * since they share the same slot and are never shown at once. The bottom
 * "collected items" strip is intentionally not part of this — it stays
 * anchored, see ReviewScene.tsx. */
const REVIEW_ELEMENT_DEFAULTS: Record<ReviewElementKey, { x: number; y: number; scale: number }> = {
  intro: { x: 50, y: 43, scale: 1.0 },
  item: { x: 50, y: 54, scale: 1.0 },
  name: { x: 50, y: 54, scale: 1.0 },
};

/** Position + size for one independently movable piece of a review scene
 * (the intro line, or the item/closing slot). */
export function resolveReviewElement(scene: ReviewScene, key: ReviewElementKey): { x: number; y: number; scale: number } {
  return resolveElement(scene.elements, key, REVIEW_ELEMENT_DEFAULTS);
}

/** One watermark for the whole video — undefined/'none' means no watermark,
 * anything else looks up that key explicitly (no 'auto' — an unset watermark
 * should stay off by default, unlike backgrounds/mascot). */
export function resolveWatermark(
  script: Pick<VideoScript, 'watermark'>,
  library: AssetLibrary = BUILTIN_LIBRARY
): AssetEntry | undefined {
  const override = script.watermark;
  if (!override || override === 'none') return undefined;
  if (override === 'auto') return library.watermarks[0];
  return findAsset(library.watermarks, override);
}

/** Splits a string into user-perceived characters (grapheme clusters)
 * rather than UTF-16 code units or raw code points — important for emoji
 * like "1️⃣" or "❤️" that are actually 2-3 code points but must stay
 * together as one glyph. Falls back to Array.from (code-point splitting,
 * usually fine for simple single-codepoint emoji) if Intl.Segmenter isn't
 * available in the current runtime. */
export function splitEmojiString(str: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(str), (s) => s.segment);
  }
  return Array.from(str);
}

/** Looks up the PNG that stands in for one exact emoji glyph (see
 * EMOJI_TO_OBJECT_KEY in lib/assets.ts) — undefined if there's no mapping
 * for it, in which case the caller should just fall back to the glyph
 * itself. Used by resolveIcon() below for the video-level "Icon style"
 * setting, wherever a raw emoji glyph is shown (quiz options, review
 * recap, intro/outro/subscribe emoji strips). */
export function resolveEmojiObject(emoji: string, library: AssetLibrary = BUILTIN_LIBRARY): AssetEntry | undefined {
  const key = EMOJI_TO_OBJECT_KEY[emoji];
  return key ? findAsset(library.objects, key) : undefined;
}

export type IconStyle = 'auto' | 'emoji' | 'image';

/** Resolves one emoji glyph to either a PNG or nothing (meaning: render the
 * glyph itself), according to the video-level `iconStyle` setting:
 *  - 'emoji' — always render the glyph; never substitute an image.
 *  - 'image' — always try to substitute an image; only the glyph if there's
 *    truly no matching object for it.
 *  - 'auto' (default) — preserves each scene type's original behavior:
 *    undefined here (glyph) for every spot except item scenes, which do
 *    their own richer keyword-based matching via resolveObjectAsset and
 *    don't call this function at all.
 * See "Icon style" in the canvas toolbar / CanvasToolbar.tsx for the UI. */
export function resolveIcon(emoji: string, iconStyle: IconStyle | undefined, library: AssetLibrary = BUILTIN_LIBRARY): AssetEntry | undefined {
  if (iconStyle === 'image') return resolveEmojiObject(emoji, library);
  return undefined;
}

