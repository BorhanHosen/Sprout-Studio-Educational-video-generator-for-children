# VideoScript JSON reference

`data/learn-fruits.json` — the literal reference script ("Cute Baby – Learn Fruit Names with
Baby Boo") — and `data/complete-example.json` (same content, with every asset-override field
explicitly demonstrated in every valid form) are both loadable in-app via the **Script JSON**
panel's **📋 Load full example** button. Paste either one and edit any value — every field is
live.

For generating several complete videos from one file, see **Batch mode** at the bottom and
`data/multi-video-example.json` (**🎬 Load multi-video example** button).

## The narrative arc

Every default-generated video follows the same 7-scene-type story arc (this is what
`buildDefaultScenes()` in `src/lib/sceneBuilders.ts` produces for *any* template — Fruits,
Shapes, Animals, whatever — not just the specific Fruits content below):

**intro → item → ... → quiz → answer → review → subscribe → outro**

- `intro` — host greets the viewer, introduces itself, welcomes them to the channel, states the
  topic, calls the viewer to action.
- `item` — teaches one item: "Look! This is a/an {X}. {X}! {X}! {X}! Can you say {X}? {X}!
  {praise}"
- `quiz` — asks which option is correct. **No reveal here** — deliberately, so nothing spoils
  the game while it's being played.
- `answer` — a separate scene: highlights the correct option, confetti, praise. Defaults come
  from the preceding `quiz` scene's `correct` field, editable independently afterward.
- `review` — rapid recap flashing through every taught item in sequence.
- `subscribe` — subscribe/CTA reminder with an animated subscribe button, shown right before the
  outro.
- `outro` — thanks, farewell, encouragement, tagline.

The default host persona is **Baby Boo** (`HOST_NAME` in `sceneBuilders.ts`) — generated
thanks lines reference it by name; edit per-video in the Studio or change the constant to
rebrand globally.

## Top level

| Field | Type | Required | Notes |
|---|---|---|---|
| `template` | string | yes | One of the keys in `src/types/template.ts` (`Fruits`, `Shapes`, `Numbers`, `Animals`, `Alphabet`, `Colors`, `Vehicles`, `Words`, `More`). Only affects the template filmstrip / default item content — scenes render the same way regardless. |
| `scenes` | array | yes | See below. Order = playback order. |
| `fps` | number | no (default `30`) | 24 / 30 / 60 are shown in the Settings row; any positive integer works. |
| `width` | number | no (default `1080`) | Pixels. |
| `height` | number | no (default `1920`) | Pixels. `width`/`height` together decide which background size/orientation is auto-matched. |
| `background` | string | no (default `"auto"`) | **One background image for the whole video** (not per-scene) — `"auto"` (best size match — see "Backgrounds" below), `"none"` (plain gradient), or an explicit key from the backgrounds asset library. A scene's own `background` field, if explicitly set to anything other than `"auto"`, overrides this for that one scene. |
| `music` | string | no (default `"none"`) | **One track for the whole video** (not per-scene) — `"none"` (silent), `"auto"` (first available track), or an explicit key from the music asset library (built-in: `playful-bounce`, `soft-lullaby`, `curious-plink`, plus anything you've uploaded). Loops continuously for the full video length. |
| `musicVolume` | number | no (default `0.35`) | `0`–`1`. |
| `voiceTrack` | string | no (default `"none"`) | **One narration recording for the whole video** — a single uploaded audio file that plays once from the start, separate from the per-line TTS/upload narration system. `"none"` or an explicit key from the voice-tracks asset library. |
| `voiceVolume` | number | no (default `1.0`, up to `1.5`) | Mix level of the whole voice channel — TTS lines, per-line uploaded clips, and `voiceTrack` together. |
| `watermark` | string | no (default `"none"`) | **One logo for the whole video** (no `"auto"` — unset means no watermark). An explicit key from the watermarks asset library. |
| `watermarkPosition` | string | no (default `"bottom-right"`) | `"top-left"` \| `"top-right"` \| `"bottom-left"` \| `"bottom-right"` \| `"center"`. |
| `watermarkOpacity` | number | no (default `0.85`) | `0`–`1`. |
| `watermarkScale` | number | no (default `1.0`) | Manual multiplier on top of the automatic canvas-relative size (same pattern as `mascotScale`). |
| `iconStyle` | string | no (default `"auto"`) | **Whole-video setting** for how template-item emoji render everywhere (item scenes, quiz options, review recap, intro/outro emoji strips) — `"auto"` (item scenes prefer a matching PNG as before, everywhere else shows the plain glyph), `"image"` (PNG everywhere one matches, glyph only as a last resort), or `"emoji"` (always the plain glyph, everywhere). See "Icon style" below. |

## Backgrounds: one design per template + 2 generic, four sizes each — all placeholders

The built-in background library ships **11 design families** — two generic (`clouds`,
`colors`) plus one per built-in template (`fruits`, `shapes`, `numbers`, `animals`,
`alphabet`, `color-names`, `vehicles`, `words`, `more`) — each supplied at all four standard
canvas sizes, so the exact right image is used per aspect ratio instead of one image stretched
across every ratio. **Every one of these 44 files is a deliberate placeholder** (a striped
pattern + "PLACEHOLDER · design · size · replace me" label) — see `scripts/gen-template-
backgrounds.py` to regenerate them or swap in real art at the same filenames.

**Set `background` (or a scene's own `background` override) to the design id** — e.g.
`"fruits"` or `"clouds"` — not an individual size key. The right-sized image within that design
is resolved automatically from whichever `width`/`height` the video actually uses, and keeps
re-resolving if you change the aspect ratio later. This is what the Background dropdown and the
Assets panel's Backgrounds tab both do when you pick a design.

**`"auto"` (the default, no design chosen) prefers the active template's own design first** —
e.g. with `template: "Fruits"` and `background: "auto"`, the `fruits` design is used
automatically — falling back to an exact width/height match across the *whole* library, then
the closest aspect ratio within the same orientation, only if that template has no dedicated
design.

| Design id | Template | Note |
|---|---|---|
| `clouds` | — (generic) | |
| `colors` | — (generic) | Not the same as the *Colors* template's `color-names` design below — see the naming note in the README. |
| `fruits` | Fruits | |
| `shapes` | Shapes | |
| `numbers` | Numbers | |
| `animals` | Animals | |
| `alphabet` | Alphabet | |
| `color-names` | Colors | Named `color-names`, not `colors` — that id was already taken by the generic design above. |
| `vehicles` | Vehicles | |
| `words` | Words | |
| `more` | More | |

The individual size keys (`fruits-1080x1920`, `clouds-1920x1080`, etc.) still exist and can be
set directly if you specifically want to pin one exact file regardless of aspect ratio — but
for normal use, prefer the design id so it stays correct as the canvas size changes.

## Icon style — swap template-item emoji for PNGs, video-wide

`iconStyle` (top-level, see table above) controls every spot that shows a template item's
emoji: item scenes, quiz options, the review recap, and the intro/outro emoji strips.

| Value | Item scenes | Quiz / review / intro / outro |
|---|---|---|
| `"auto"` (default) | PNG if `resolveObjectAsset()` keyword-matches the item's name/extra text against an object's tags; else the glyph | Always the plain glyph (unchanged from before `iconStyle` existed) |
| `"image"` | Same keyword match as `auto`; if that finds nothing, falls back to an exact emoji→object lookup | PNG via the exact emoji→object lookup; glyph only if there's truly no match |
| `"emoji"` | Always the plain glyph (overrides the usual PNG preference) | Always the plain glyph |

The exact emoji→object lookup is `EMOJI_TO_OBJECT_KEY` in `src/lib/assets.ts` — it covers every
item across all 9 built-in templates. The 41 object PNGs it points to
(`public/objects/*.png`) are rendered from the literal emoji glyph via Pillow + Noto Color
Emoji (see `scripts/gen-emoji-objects.py`), not abstract placeholder art.

## Every scene has `type` plus these optional asset-override fields

| Field | Type | Values | Behavior |
|---|---|---|---|
| `mascotPose` | string | `"auto"` (default) \| `"none"` \| any mascot key | `auto` keyword-matches the scene's own text against each pose's `tags` in `src/lib/assets.ts`, falling back to a sensible per-scene-type default. `none` hides the mascot. |
| `mascotScale` | number | default `1.0` | Manual size multiplier (try `0.4`–`2.0`) on top of the automatic size, which already scales with the canvas's aspect ratio/resolution. |
| `mascotSide` | string | `"auto"` (default) \| `"left"` \| `"center"` \| `"right"` | Horizontal position. `auto` uses the scene type's usual default (`left` for item/quiz/answer, `right` for review, `center` for intro/subscribe/outro). Any explicit value overrides it for that one scene. |
| `background` | string | `"auto"` (default) \| `"none"` \| any background key | `auto` defers to the video-level `background` field; if that's also unset/`"auto"`, matches the video's size. Set an explicit key to override just this one scene. |

`item` scenes get one more:

| Field | Type | Values | Behavior |
|---|---|---|---|
| `objectAsset` | string | `"auto"` (default) \| `"none"` \| any object key | `auto` keyword-matches the item's `name`/`extra` against each object's `tags`. `none` renders the `emoji` field instead of a PNG. |

Omitting any of these fields is identical to setting it to `"auto"` (or `1.0` for `mascotScale`).

## `intro`

```json
{
  "type": "intro",
  "greeting": "Hello, friends!",
  "hostIntro": "I'm Baby Boo!",
  "channelWelcome": "Welcome to Cute Baby TV!",
  "channelName": "Cute Baby TV",
  "channelLogo": "my-logo",
  "topic": "Today we're going to learn Fruits Names!",
  "emojis": "🍎🍌🍊🍇🍓",
  "callToAction": "Are you ready? Let's go!",
  "duration": 12,
  "mascotPose": "auto"
}
```

Plays as 4 timed beats, each with its own mascot pose and its own caption at the bottom of the
canvas (captions replace each other — only one is ever on screen at a time, in sync with the
narration):

| Beat | Spoken text | Visual |
|---|---|---|
| 1. Greeting | `greeting` + `hostIntro` (spoken together) | Mascot appears center-stage |
| 2. Channel welcome | `channelWelcome` | Mascot pose changes; a badge showing `channelLogo` (if uploaded) or a 📺 emoji, plus `channelName`, appears above the mascot |
| 3. Topic | `topic` | Mascot pose changes again; `emojis` appears above the mascot |
| 4. Call to action | `callToAction` | Mascot pose changes again for an excited send-off |

Each beat's share of `duration` is proportional to its word count, so a longer line isn't rushed
and a short one doesn't linger. Leave `channelWelcome` empty to skip beat 2 entirely (the other
three beats then split the duration between them). `channelName` defaults to `"Cute Baby TV"` if
omitted. `channelLogo` is a key from the uploaded `channelLogos` asset library (upload it right
from the "Channel welcome" beat fields in the Studio) — omit it or set `"none"` to fall back to a
📺 emoji badge instead. With `mascotPose` left at `"auto"` (recommended), each beat picks its own
best-matching pose; set it to an explicit pose key to pin one pose for the whole intro instead,
or `"none"` to hide the mascot throughout.

## `item`

```json
{
  "type": "item",
  "name": "Apple",
  "article": "an",
  "plural": false,
  "repeat": 3,
  "emoji": "🍎",
  "color": "#F0616B",
  "extra": "",
  "prompt": "Can you say Apple?",
  "praise": "Great job!",
  "duration": 10,
  "objectAsset": "apple"
}
```
`article` is `""` | `"a"` | `"an"`. Set `plural: true` for naturally-plural names (e.g.
"Grapes") — the lead line renders as *"Look! These are {name}."* instead of *"Look! This is
{article} {name}."*, and `article` is ignored. `repeat` is how many times the chant repeats.
`extra` is an optional fun-fact/sound/sentence shown under the name — its meaning depends on
`template` (see each template's `extraLabel` in `src/types/template.ts`); leave it `""` to omit
that line entirely (as the reference Baby Boo script does). The spoken line is built as: *"Look!
This is {article} {name}. {name}! ×repeat. {prompt} {name}! {praise}"*.

## `quiz`

```json
{
  "type": "quiz",
  "intro": "Let's play a game!",
  "question": "Which fruit is the Apple?",
  "options": [
    { "label": "A", "text": "Apple", "emoji": "🍎" },
    { "label": "B", "text": "Banana", "emoji": "🍌" },
    { "label": "C", "text": "Orange", "emoji": "🍊" },
    { "label": "D", "text": "Grapes", "emoji": "🍇" }
  ],
  "correct": "A",
  "prompt": "Think carefully!",
  "duration": 14,
  "mascotPose": "looking-through-magnifier"
}
```
`options` supports 2–4 entries. `correct` must match one option's `label` exactly — it doesn't
reveal anything on screen itself, it's just tracked so a following `answer` scene can default
from it. **No reveal/highlight happens in this scene on purpose.**

## `answer`

```json
{
  "type": "answer",
  "leadIn": "The correct answer is...",
  "correctLabel": "A",
  "correctText": "Apple",
  "correctEmoji": "🍎",
  "praise": "Great job! You are super smart! ⭐",
  "duration": 6,
  "mascotPose": "celebrating"
}
```
Dedicated reveal scene — highlighted answer badge + confetti. Independent of the preceding
`quiz` scene once created (editing one doesn't retroactively change the other), but the Studio
UI seeds sensible defaults from the quiz's `correct` option when generating.

## `review`

```json
{
  "type": "review",
  "intro": "Today we learned:",
  "items": [
    { "name": "Apple", "emoji": "🍎" },
    { "name": "Banana", "emoji": "🍌" },
    { "name": "Orange", "emoji": "🍊" },
    { "name": "Grapes", "emoji": "🍇" },
    { "name": "Strawberry", "emoji": "🍓" }
  ],
  "closing": "Awesome learning!",
  "duration": 8
}
```
`items` can be any length — the scene divides its `duration` evenly across them, flashing
through each one in sequence with a small "collected" strip accumulating at the bottom.

## `subscribe`

```json
{
  "type": "subscribe",
  "reminder": "Don't forget to subscribe to Cute Baby TV!",
  "tapPrompt": "Tap the subscribe button!",
  "joinLine": "Join Baby Boo for more fun learning videos!",
  "seeYouSoon": "See you again soon!",
  "channelName": "Cute Baby TV",
  "duration": 10,
  "mascotPose": "auto"
}
```

Shown between `review` and `outro`. Mirrors `intro`/`outro` — plays as up to 4 timed beats
(`reminder`, `tapPrompt`, `joinLine`, `seeYouSoon`), mascot centered with its own pose per beat,
and one caption at a time at the bottom of the canvas. An animated subscribe button (with a
ringing bell, labeled `channelName`) appears above the mascot during the first two beats
(`reminder` + `tapPrompt` — the ask and the nudge to tap it), with extra emphasis motion during
`tapPrompt` specifically, then fades out for the friendlier closing two beats. `channelName`
defaults to `"Cute Baby TV"` if omitted. Each beat's share of `duration` is proportional to its
word count. With `mascotPose` left at `"auto"` (recommended), each beat picks its own
best-matching pose; set it to an explicit pose key to pin one pose for the whole scene instead,
or `"none"` to hide the mascot throughout.

## `outro`

```json
{
  "type": "outro",
  "thanks": "Thank you for learning with Baby Boo!",
  "farewell": "See you next time! Bye-bye, friends!",
  "encouragement": "Keep learning! Keep smiling!",
  "tagline": "Learn, Play, Grow!",
  "emojis": "👋",
  "duration": 8,
  "mascotPose": "auto"
}
```

Mirrors `intro` — plays as up to 4 timed beats (`thanks`, `farewell`, `encouragement`, `tagline`),
mascot centered with its own pose per beat, and one caption at a time at the bottom of the
canvas, so intro and outro read as matching bookends. `emojis` (default `"👋"`) appears above
the mascot during the first (`thanks`) beat only. Each beat's share of `duration` is proportional
to its word count. With `mascotPose` left at `"auto"` (recommended), each beat picks its own
best-matching pose; set it to an explicit pose key to pin one pose for the whole outro instead,
or `"none"` to hide the mascot throughout.

## Batch mode — generating multiple full videos at once

Three ways to queue more than one video in the Studio's **Script JSON** panel:

**1. Full videos, wrapped** (recommended — see `data/multi-video-example.json`):
```json
{
  "videos": [
    { "template": "Fruits", "scenes": [ /* ...full scene array... */ ], "music": "playful-bounce" },
    { "template": "Shapes", "scenes": [ /* ...full scene array... */ ], "music": "curious-plink" }
  ]
}
```
Each entry is a complete `VideoScript` — every field documented above is available per video.

**2. Full videos, bare array** — same as above without the `{ "videos": [...] }` wrapper.

**3. Shorthand records** (quick one-off variations on a template):
```json
[
  { "template": "Fruits", "item": "Apple", "duration": 5 },
  { "template": "Fruits", "item": "Banana", "duration": 5 }
]
```
Each record builds a small 3-item default script (via `buildDefaultScenes`) with `item`
swapped into the first item scene — see `recordToScript()` in
`src/components/Main/BatchPanel.tsx` to extend the shorthand format further.

The batch queue (right sidebar) shows every video before you render anything — click **👁** on
a row to load that exact video into the main preview player first. Once a row finishes
rendering you get a **⬇ Download** button for that video (or **⬇ Download all** once several
are done). You can also drop a `.json` file straight onto the **📁 Upload JSON file** button
instead of pasting.
