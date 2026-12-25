# Sprout Studio

A JSON-driven kids' educational video builder: Next.js (App Router) front-end + Remotion
render engine. One Remotion composition renders every template (Fruits, Shapes, Numbers,
Animals, Alphabet, Colors, Vehicles, Words, ...) — only the JSON script changes.

This is a working rebuild of the uploaded `sprout-studio-ui.html` mockup, with the mocked
preview replaced by a **real** `@remotion/player` and the mocked "Render" button replaced by
a **real** server-side render pipeline (`@remotion/renderer`).

## Quick start

```bash
npm install
npm run dev        # Studio UI at http://localhost:3000
npm run remotion:studio   # optional: Remotion Studio for editing scenes/animations directly
```

Server-side rendering (`Export MP4`, batch render, and `npm run render`) needs Chrome/Chromium
available for headless rendering. Remotion downloads a compatible browser automatically on
first render; on some Linux setups you may need to install system deps — see
https://www.remotion.dev/docs/miscellaneous/linux-dependencies if `npm run render` errors.

```bash
npm run render -- --data data/learn-fruits.json --out out/learn-fruits.mp4
```

## Architecture

```
src/
  types/scene.ts          Scene union: IntroScene | ItemScene | QuizScene | OutroScene
  types/template.ts        Template registry (Fruits, Shapes, Numbers, Animals, ...)
  lib/sceneBuilders.ts      makeIntro/makeItem/makeQuiz/makeOutro/buildDefaultScenes
  lib/duration.ts           frame-duration math shared by the player and the renderer
  lib/store.ts              zustand store — all Studio UI state lives here

  remotion/
    Root.tsx                registers the "SproutVideo" composition, dynamic duration/size
    MainComposition.tsx      sequences scenes; the ONE template every video uses
    scenes/                  IntroScene.tsx, ItemScene.tsx, QuizScene.tsx, OutroScene.tsx
    components/               shared building blocks (SceneContainer, ...)
    animations/                interpolate/spring helpers (popInScale, floatY, fadeIn, ...)
    index.ts                  registerRoot entry point (used by the bundler/renderer/CLI)

  app/
    page.tsx                 the Studio UI (left sidebar + live preview + right sidebar)
    api/render/route.ts       POST { script } -> streams back a rendered .mp4
    globals.css               design tokens ported 1:1 from the uploaded mockup

  components/
    TopBar.tsx, Sidebar/*, Main/*   presentational pieces composed by app/page.tsx

data/learn-fruits.json      example VideoScript, used by `npm run render`
scripts/render.ts            CLI wrapper around the same bundle/render call the API uses
```

**Layout:** three columns. **Left sidebar** — template picker, Script JSON panel, scene
timeline, scene details, and per-scene assets (Mascot/Objects, plus an optional per-scene
Background override). **Center** — just the live preview player. **Right sidebar** — canvas
settings (aspect ratio/size/preset), video-level Background/Music, Narration (TTS + whole-video
voice track), the batch render queue (when a batch is loaded), and Export MP4.

## The JSON contract

A `VideoScript` is `{ template, scenes, fps?, width?, height?, background?, music?,
musicVolume?, voiceTrack?, voiceVolume?, watermark?, ... }` — `background`, `music`,
`voiceTrack`, and `watermark` are each **one setting for the whole video** (not per-scene).
`scenes` is an array of:

- `intro` — greeting, host intro, channel welcome (with an optional uploaded channel logo),
  topic, call to action, emoji strip, duration (plays as 4 timed beats, each with its own
  mascot pose and caption — see `data/FIELDS.md`)
- `item` — teaches one word/name: article (or `plural: true` for names like "Grapes"), repeat
  count (chant), emoji, accent color, an optional fact/sound/sentence (label depends on
  template), a prompt question, praise, duration
- `quiz` — game intro, question, up to 4 options (label/text/emoji), which one is correct,
  a thinking prompt, duration — **no reveal here on purpose**
- `answer` — a separate reveal scene: lead-in line, the correct label/text/emoji, praise,
  confetti animation
- `review` — rapid recap: intro line, a list of {name, emoji} items flashed through in
  sequence, closing line
- `subscribe` — subscribe/CTA reminder with an animated subscribe button, shown between review
  and outro (plays as 4 timed beats, like intro/outro — see `data/FIELDS.md`)
- `outro` — thanks, farewell, encouragement, tagline, emoji strip, duration

Every default-generated video follows this exact arc (intro → item × N → quiz → answer →
review → subscribe → outro) regardless of template — see `data/FIELDS.md` for the full field
reference and `data/learn-fruits.json` for a complete real example ("Cute Baby – Learn Fruit
Names with Baby Boo").

Paste a single script object into the sidebar's **Script JSON** panel to load a full video,
or an array of full scripts / a `{ "videos": [...] }` wrapper / shorthand
`{ template, item, duration }` records to queue a batch render of multiple videos — see
`data/FIELDS.md`'s "Batch mode" section for all three forms.

## Adding a new template/category

No new code needed — this is enforced by design (`MainComposition` only branches on scene
`type`, never on template name). Add an entry to `TEMPLATES` in `src/types/template.ts` with
its `items` (name/emoji/article/color/extra) and it shows up in the filmstrip and default
scene builders immediately.

## Text-to-speech narration

Two independent tiers, so the app is useful with zero setup and gets better if you add a paid
provider.

### 1. Instant browser preview — no setup

Every scene's text (intro beats, item voice line, quiz, answer, review, outro) has a **▶ Preview** button next to it in **Scene details**. It speaks the text
immediately using the browser's built-in Web Speech API — no API key, no generation step,
works offline. It's for quickly checking wording/pacing while editing; it is **not** saved
into the video (the exact voice depends on the visitor's OS/browser).

### 2. Real narration baked into the video — free by default

The **Narration** panel (above the Export button) generates actual audio and bakes it into
both the live preview and real exports. Two providers ship out of the box:

- **Free (offline, system voice)** — the default. No API key, no billing, no internet
  required. Uses your OS's built-in speech engine: Windows Speech API (SAPI, built into every
  Windows install) or macOS's `say` command via the `say` npm package; on Linux it shells out
  to `espeak-ng` directly (install it with e.g. `apt install espeak-ng` — the only tier that
  needs anything installed, and only on Linux). Voice quality is the robotic OS-default voice,
  not neural, but it's completely free and works immediately.
- **OpenAI (cloud, needs billing)** — higher-quality neural voices (alloy/echo/fable/nova/
  onyx/shimmer), but requires `OPENAI_API_KEY` in `.env.local` **and** an OpenAI account with
  available quota. A `429 insufficient_quota` error means the key is valid but out of
  credit/billing — check https://platform.openai.com/account/billing, or just use the free
  provider instead (switch it in the Narration panel's Provider dropdown).

Either way:
1. Pick a provider/voice/speed in the Narration panel, click **🎙️ Generate voiceover**. Each
   line is synthesized once and cached to
   `public/voice/` by a content hash of `provider + voice + speed + text`, so editing one
   line's text only re-synthesizes that line, and identical lines are never redone.
2. Generated lines show up immediately in the live preview. **Export MP4** and batch render
   automatically include them (and will auto-generate + cache any missing lines server-side
   if you export without clicking Generate first — silently skipped if generation fails for
   every line, not a hard failure).

Architecture, if you want to add another provider (ElevenLabs, Azure, Google, etc.) or change
what gets narrated:
- `src/lib/tts/types.ts` — the `TTSProvider` interface (implement `synthesize()`)
- `src/lib/tts/providers/local.ts` / `openai.ts` — the two current implementations; add a
  sibling file and register it in `src/lib/tts/providers/index.ts`
- `src/lib/tts/scriptText.ts` — `narrationLinesForScene()` decides what text (and when,
  relative to the scene start) gets spoken per scene type
- `src/lib/tts/prepare.ts` — the cache-aware generation loop shared by the API route, the
  render API's fallback, and `npm run render` (add `--no-voice` to skip it)
- `src/remotion/components/NarrationLayer.tsx` — renders the resulting `<Audio>` tags at the
  right relative offsets inside each scene

### 3. Upload your own recorded voice — bypasses TTS entirely

Prefer recording yourself (or a voice actor) over any TTS engine? Next to every **▶ Preview**
button is an **⬆ Upload voice** button. Pick an MP3/WAV/OGG/M4A (up to 20MB) and it's saved to
`public/voice/` and immediately used for that exact line — in the live preview and in real
exports — taking priority over anything TTS-generated for that same line. It shows
**🎙️ Replace voice** once one's attached, with a **✕** to remove it and fall back to
TTS/silence. This uses the same `sceneIndex:lineKey` narration slots as the two tiers above
(`POST /api/tts/upload`), so all three ways of filling a line — instant preview, TTS
generation, manual upload — are just different ways of populating the same map.

### Scene duration auto-adjusts to fit the narration

Each scene renders inside a Remotion `<Sequence durationInFrames={...}>` sized to its own
`duration` field — anything inside, audio included, gets hard-clipped the instant that runs
out. So that a slower-than-expected recording (TTS or uploaded) never gets cut off mid-sentence,
`uploadLine()`/`generate()` in `src/lib/voiceoverStore.ts` measure each audio file's real length
in the browser and call `adjustSceneDurationForVoice()` in `src/lib/store.ts`, which resizes
that scene's `duration` to fit — growing *or* shrinking it, not just growing. For scenes with
several beats (intro/outro/subscribe), it sums every beat's own audio length, estimating from
word count (~2.3 words/sec) for any beat that doesn't have custom/generated audio yet, so
uploading just one beat's voice still produces a sensible total. Removing an uploaded line
(✕) re-runs the same calculation. You can always override the result by hand afterward — the
**Duration** control's number field isn't capped at the slider's max, for exactly this case.

The **whole-video voice track** (below) works the same way but scales differently, since it's
one continuous recording meant to span the entire video rather than any single scene: picking
or uploading one calls `scaleScenesToDuration()` in `src/lib/store.ts`, which scales *every*
scene's `duration` proportionally so the video's total length matches the track (each scene
keeps its relative pacing — a scene that was twice as long as another still is afterward). Each
scene has a 2-second floor so none gets crushed to nothing if the track is much shorter than the
current total; any rounding slack from that floor is redistributed across the other scenes.

> **Player audio-tag limit:** Remotion's `<Player>` pre-mounts a shared pool of silent `<audio>`
> tags (for browser autoplay-safety) sized to the busiest moment on the timeline — default pool
> is 5. A scene can have up to 4 narration beats (intro/outro/subscribe) plus background music
> plus the whole-video track playing at once, plus neighboring scenes get pre-mounted too, which
> exceeds that default and throws `Tried to simultaneously mount N <Html5Audio /> tags`.
> `src/components/Main/PreviewStage.tsx` sets `numberOfSharedAudioTags={20}` on the `<Player>` to
> cover this — raise it further if you add many more simultaneous audio sources.

## Background image — one design per template + 2 generic, four sizes each, all placeholders

A **video-level** setting (`background` on `VideoScript`, not per-scene by default) — pick it
from the **Background** dropdown in the canvas toolbar, or the **Backgrounds** tab in the
Assets panel (clicking any tile there — any size — sets the whole video's background, the same
way the Music tab sets the whole video's track).

**Picking a design keeps it responsive to aspect ratio changes.** The dropdown and the Assets
panel both group backgrounds by **design** ("Fruits (placeholder)", "Clouds & rainbow", etc),
not by exact file. Choosing a design stores e.g. `background: "fruits"` — a design-family
choice, not a pinned file — so `src/lib/resolveAssets.ts` re-resolves the best-sized image
inside that family every time the canvas size changes (via `resolveBackgroundKey()` in
`src/lib/assets.ts`). Pick any design, then freely switch aspect ratio in the canvas toolbar —
the right-sized image for that design loads automatically.

**`"auto"` (the default) now prefers the active template's own design.** With a template
selected and background left at `"auto"`, `resolveBackground()` looks for a background whose
`design` matches the template name first (e.g. the "Fruits" template → the `fruits` design) —
falling back to the best size/aspect match across the whole library only if that template has no
dedicated design. See `TEMPLATE_NAME_TO_DESIGN`/`TEMPLATE_DESIGN_NAMES` in `src/lib/assets.ts`.
`"none"` always falls back to the plain gradient, same as before.

**Every background in the library is a deliberate placeholder — not final art.** All of them —
the two generic designs (`clouds`, `colors`) and one per template (`fruits`, `shapes`,
`numbers`, `animals`, `alphabet`, `color-names` — note: not `colors`, see below —, `vehicles`,
`words`, `more`) — are a diagonal-stripe pattern with a **"PLACEHOLDER · `<design>` design ·
WxH · replace me"** label, generated by `scripts/gen-template-backgrounds.py`, at all four
standard canvas sizes (1080×1920, 1080×1080, 1080×1350, 1920×1080) — 44 files total. Swap any
of them out for real artwork later at `public/backgrounds/<design>-<size>.png` using those exact
filenames; nothing else needs to change.

> **Naming gotcha:** the *Colors* template's design key is `color-names`, not `colors` —
> `colors` was already taken by the generic "Colorful path" design (predates the per-template
> placeholders). Renaming either one to collide with the other silently breaks background
> selection for whichever one loses, since `BackgroundEntry.key`/`design` values must stay
> unique across the whole library. If you add new templates, double-check the new design key
> doesn't already exist before wiring it up.

A specific scene can still deviate from the video-level choice: each scene's own optional
`background` field, if set to an explicit design (not `"auto"`), overrides the video-level
background for just that one scene — useful for a single "surprise" scene, while everything
else stays consistent by default.

## Icon style — swap every emoji for a matching PNG, or force plain emoji everywhere

A **video-level** `iconStyle` setting (**Icon style** control, canvas toolbar): `Auto` (default)
/ `Emoji` / `Image`. Applies everywhere a template item's emoji shows up — item scenes, quiz
options, the review recap, and the intro/outro emoji strips:

- **Auto** — unchanged from earlier behavior: item scenes keyword-match a PNG object if one
  exists (via `resolveObjectAsset()`, matching the item's name/extra text against each object's
  tags), everywhere else shows the plain glyph.
- **Image** — every one of those spots substitutes a PNG, via an exact emoji→object lookup
  (`EMOJI_TO_OBJECT_KEY` in `src/lib/assets.ts`, covering every item across all 9 built-in
  templates — see `scripts/gen-emoji-objects.py`), falling back to the glyph only where there's
  truly no match (e.g. a custom emoji typed into hand-edited JSON that isn't in the map).
- **Emoji** — always the plain glyph, everywhere, including item scenes (overrides their usual
  PNG preference).

Multi-glyph strings (the `emojis` field on intro/outro scenes, e.g. `"🍎🍌🍊🍇🍓"`) are split
with `splitEmojiString()` in `src/lib/resolveAssets.ts` — grapheme-cluster-aware via
`Intl.Segmenter`, not naive code-point splitting, so multi-codepoint emoji like `"1️⃣"` or
`"❤️"` stay intact as one glyph instead of shattering into 2-3 broken fragments.

The 35 generated object PNGs (`public/objects/`) are rendered from the *actual* emoji glyphs via
Pillow + Noto Color Emoji (`embedded_color=True`), not hand-drawn art or abstract placeholders —
see `scripts/gen-emoji-objects.py` to regenerate or extend the set.

## Background music — one track per video, uploadable

Music is a **video-level** setting (`music` on the top-level `VideoScript`, not on individual
scenes) — pick it from the **Music** dropdown in the canvas toolbar, or the **Music** tab in
the Assets panel. It plays once, looping continuously for the whole video regardless of scene
boundaries, via `src/remotion/components/MusicLayer.tsx`, which uses `@remotion/media-utils`
to measure the actual track length at render time — so this works correctly for uploaded
tracks of any length, not just the built-ins. A **🔊 volume slider** next to the Music dropdown
controls `musicVolume` (default 35%) — see "Mixing music and voice" below.

`public/music/` ships three original, procedurally-generated loops as sensible defaults:

| Key | File | Feel |
|---|---|---|
| `playful-bounce` | `playful-bounce.mp3` (~7.3s loop) | Bright C-major xylophone-style arpeggio with a bouncy low pulse, ~132bpm |
| `soft-lullaby` | `soft-lullaby.mp3` (~12.4s loop) | Slow F-major waltz, warm sustained pad + gentle arpeggio, ~58bpm |
| `curious-plink` | `curious-plink.mp3` (~10s loop) | Sparse, whimsical plinks on a wide-interval scale with a rising "question mark" tail, ~96bpm |

**Upload your own:** Assets panel → **Music** tab → **⬆ Upload** (MP3/WAV/OGG, up to 20MB).
It's saved to `public/music/`, added to `public/custom-assets.json`, and immediately
selectable — in the live preview and in real exports. Click any track's ▶ to preview it before
picking it. Setting `music` to `"none"` (the default for a brand-new video) plays nothing.

## Mixing music and voice

Two independent volume controls, since music and narration usually need different levels so
one doesn't drown out the other:

- **Music volume** (`musicVolume`, 0–100%, default 35%) — slider next to the Music dropdown in
  the canvas toolbar. Covers just the background-music channel.
- **Voice volume** (`voiceVolume`, 0–150%, default 100%) — slider in the Narration panel.
  Covers the *entire* voice channel together: TTS-generated lines, per-line uploaded voice
  clips, and the whole-video `voiceTrack` (see below) — whichever of those are present all
  scale together with this one control.

Both are baked into the actual audio mix at render time (`src/remotion/MainComposition.tsx`
passes them to `MusicLayer` and to every scene's `NarrationLayer`/the video-level
`VoiceTrackLayer`), so what you hear in the live preview matches the exported file.

## Whole-video voice track — upload your own narration recording

Separate from the per-line TTS/upload system (see "Text-to-speech narration" above), you can
attach **one recording for the entire video** — useful if you (or a voice actor) recorded a
full narration track rather than line-by-line. In the **Narration** panel: **⬆ Upload
recording** (MP3/WAV/OGG/M4A, up to 20MB). It plays once from the start (no looping — unlike
music, a spoken track shouldn't repeat), naturally clipped to the video's total length. Saved
to `public/voiceTracks/`, tracked in `public/custom-assets.json` under `voiceTracks` the same
way music/watermark uploads are. Set `voiceTrack` to `"none"` (default) to remove it.

## Mascot position — left, center, or right

Every scene has a **Mascot position** control in **Scene details → Visuals**: `Auto`, `Left`,
`Center`, or `Right` (`mascotSide` in the JSON). `Auto` uses the scene type's natural default —
`left` for item/quiz/answer, `right` for review, `center` for intro/subscribe/outro — but any
scene can be overridden individually. Implemented in `src/remotion/components/MascotLayer.tsx`
(`side`/`vertical` props) and resolved per-scene by `resolveMascotSide()` in
`src/lib/resolveAssets.ts`.

## Channel logo — uploaded, shown during the intro's "channel welcome" beat

The intro scene's **Beat 2 · Channel welcome** fields (Scene details) include a logo uploader —
drop in a PNG and it replaces the default 📺 emoji in the channel-welcome badge, right next to
the channel name, timed to when the mascot says "Welcome to Cute Baby TV!" (or whatever
`channelWelcome` says). Backed by a new `channelLogos` asset category (mirrors `watermarks` —
see "The dynamic asset system" below); the chosen logo's key is stored in the scene's
`channelLogo` field. Leave it unset (or `"none"`) to keep the emoji fallback.

## Subscribe reminder scene

A `subscribe` scene sits between `review` and `outro` in every default-generated video: an
animated red subscribe button (with a ringing bell) pops up while the mascot asks viewers to
subscribe and tap the button, then fades out for a friendlier "join us for more" send-off. Plays
as 4 timed beats exactly like `intro`/`outro` — see `data/FIELDS.md` for the field reference and
`src/remotion/scenes/SubscribeScene.tsx` for the implementation.

## Saving your work

The **Save project** button (top bar) writes your current script, project name, and per-line
voiceover map to the browser's `localStorage` — no account or backend needed. Reopen the app
later (same browser) and it's restored automatically, picking up exactly where you left off.
Nothing is saved automatically as you type — click **Save project** whenever you want to
checkpoint your work.

**Reset project** clears the saved data and restores the built-in default starter video (asks
for confirmation first, since it can't be undone). See `src/lib/projectPersistence.ts` and
`resetToDefault()` in `src/lib/store.ts`.

## Collapsible sidebars

Both sidebars (left: template/JSON/scenes/scene-details/assets, right: canvas/narration/export)
have a thin toggle tab on their outer edge (◀/▶) to hide/show them — more room for the preview
on a smaller window. State is a plain `localStorage` UI preference
(`sprout-studio:leftSidebarOpen` / `...rightSidebarOpen`), kept separate from Save/Export
project on purpose since it's a layout choice, not project data.

## Export audio only (MP3/WAV)

Next to **Export MP4** (Export panel, bottom of the right sidebar) are **MP3**/**WAV** buttons
that render just the mixed audio track — every narration line (TTS, per-line uploads, whole-
video voice track) plus background music, no video — as a standalone file. Backed by
`POST /api/render-audio` (`src/app/api/render-audio/route.ts`), which reuses the exact same
bundle/composition/`inputProps` setup as the video export in `/api/render`, just with
`codec: 'mp3'` or `'wav'` passed to Remotion's `renderMedia()` instead of `'h264'` — Remotion
renders audio-only output for those two codecs, so the mix is guaranteed to match what the
video itself would produce.

## Watermark — one logo per video, uploadable

Also a **video-level** setting (`watermark` on `VideoScript`, not per-scene) — pick it from
the **Watermark** tab in the Assets panel. Unlike the mascot/objects/backgrounds, a watermark
has no auto-matching (it's branding, not content) — it's either `"none"` (default) or an
explicit key you choose. Once set, it stays on screen for the **entire video**, rendered on
top of every scene, via `src/remotion/components/WatermarkLayer.tsx`.

- **Position**: top-left / top-right / bottom-left / bottom-right / center (default
  bottom-right) — `watermarkPosition`.
- **Opacity**: 20%–100% (default 85%) — `watermarkOpacity`.
- **Size**: like the mascot, the base size auto-scales with the canvas's shorter dimension
  (so it doesn't look huge on a 1:1 canvas or tiny on 16:9), with `watermarkScale` as a manual
  multiplier (0.4×–2×, default 1×) on top of that.

All three controls appear in the Assets panel once a watermark is selected. **Upload your
own:** Assets panel → **Watermark** tab → **⬆ Upload** (PNG, transparent background
recommended, up to 8MB) — same upload pipeline as mascot/objects/backgrounds. One placeholder
logo (`sprout-logo`) ships as a built-in example.

## Every field, in one JSON file

`data/complete-example.json` fills in every field on every scene type, including all valid
forms of each asset-override field (`"auto"`, `"none"`, and an explicit key). Load it from the
Studio's **Script JSON** panel with the **📋 Load full example** button, or paste its contents
in directly. `data/FIELDS.md` documents what each field does and its valid values.

For generating several complete videos from one file, see **Batch mode** in `data/FIELDS.md`
and `data/multi-video-example.json` (**🎬 Load multi-video example** button) — the same panel
also accepts a `.json` file directly via **📁 Upload JSON file** if you'd rather not paste.

## Uploading your own poses, objects, backgrounds, music, watermarks, and voice tracks

The **Assets** panel's **⬆ Upload** button (or the dashed tile in the grid) lets you add
PNGs/audio without touching code or restarting the app:

1. Pick the **Mascot**, **Objects**, **Backgrounds**, **Music**, or **Watermark** tab. (The
   whole-video voice track uses the same underlying upload endpoint but lives in the
   **Narration** panel instead of an Assets tab — see "Whole-video voice track" above.)
2. Click **Upload** — PNG for Mascot/Objects/Backgrounds/Watermark (transparent background
   recommended), MP3/WAV/OGG for Music.
3. It's saved to `public/<category>/<slug>.<ext>`, added to `public/custom-assets.json`, and
   immediately available in the live preview, in the Visuals dropdowns / Music / Background /
   Watermark pickers, in auto-matching (mascot/objects/backgrounds only), and in real exports
   (server-side render reads the same manifest).
4. Hover an uploaded tile to remove it (✕). Built-in assets can't be removed this way — delete
   their entry from `src/lib/assets.ts` instead.

Per-line narration audio (the voice-upload feature, see "Text-to-speech narration" above) uses
a different endpoint, `POST /api/tts/upload`, since it's tied to a specific scene line rather
than being a reusable library asset.

This is backed by two API routes if you want to script asset uploads instead of using the UI:
`POST /api/assets/upload` (multipart form: `category` — `mascot`/`objects`/`backgrounds`/
`music`/`watermarks`/`voiceTracks` — `file`, optional `label`/`tags`/`orientation`) and
`DELETE /api/assets?category=...&key=...`.

## The dynamic asset system

Every scene can show a real PNG mascot pose, a real PNG object image, and a real PNG
background — on top of (or instead of) emoji-only rendering.

```
public/
  mascot/       one PNG per pose — wave.png, celebrating.png, holding-apple.png, ...
  objects/      one PNG per teachable item — apple.png, bear.png, letter-a.png, ... (41 total)
  backgrounds/  one design per template + 2 generic, × four sizes — all placeholders (44 total)
  music/        one audio file per background-music track — playful-bounce.mp3, ...
  watermarks/   one PNG per logo/watermark — sprout-logo.png
  voiceTracks/  one audio file per whole-video narration recording (user-uploaded only)
  channelLogos/ one PNG per channel logo, shown in the intro's channel-welcome beat (user-uploaded only)

src/lib/assets.ts        the registry: filename + label + search tags for each asset,
                          plus EMOJI_TO_OBJECT_KEY (emoji glyph -> object key, for "Icon style")
src/lib/resolveAssets.ts  picks the actual asset for a scene/video (override, auto keyword
                          match, or — for icons — the video-level iconStyle setting)
```

**Two ways to assign, for the video-level assets (Background, Music, Watermark):**
1. Click a tile in the sidebar's **Assets** panel (Backgrounds / Music / Watermark tabs) — it
   applies to the **whole video** immediately, same behavior for all three.
2. Or use the dedicated pickers: **Background**/**Music**/**Icon style** controls in the canvas
   toolbar, **Watermark** controls in the Assets panel's Watermark tab, whole-video voice track
   upload in the Narration panel.

**Per-scene control** (Mascot, Object, and an optional per-scene Background override):
1. Select a scene, then click a tile in the sidebar's **Assets** panel's Mascot/Objects tabs
   (Objects only applies to item scenes).
2. Or use the **Visuals** dropdowns/slider at the bottom of the **Scene details** panel
   (Mascot pose, Mascot size, Object image, Background), each with **Auto** (best-effort
   keyword match against the scene's own text, or — for Background — the active template's own
   placeholder design, or the video-level choice), **None** (falls back to emoji/gradient), or
   an explicit asset.

**Mascot sizing is dynamic by default:** the base size scales automatically with the canvas's
shorter dimension (clamped to sensible min/max), so it looks proportionate whether you're
rendering 9:16, 1:1, or 16:9 — no more tiny mascot on a landscape canvas. `mascotScale`
(default `1.0`, editable per scene via the **Mascot size** slider) is a manual multiplier on
top of that automatic size, for fine-tuning. See `src/remotion/components/MascotLayer.tsx`.

In the JSON contract, per-scene asset fields are `mascotPose`, `mascotScale`, `background`
(all scene types) and `objectAsset` (item scenes only). The video-level fields —
`background`, `music`/`musicVolume`, `voiceTrack`/`voiceVolume`, `watermark` and its
position/opacity/scale, and `iconStyle` — live on the top-level script object, not on scenes;
see the sections above and `data/FIELDS.md` for the full list.

**Adding more assets — no code changes required:** drop a new file into `public/mascot`,
`public/objects`, `public/backgrounds`, `public/music`, `public/watermarks`, or
`public/voiceTracks`, then add one entry to the matching array in `src/lib/assets.ts`
(filename, display label, a few search `tags`). It immediately shows up in the Assets panel,
the relevant picker, and (for mascot/objects/backgrounds) in auto-matching.

> **What's placeholder art vs. what's real, right now:**
> - **Objects** (`public/objects/`, 41 files): the emoji glyph itself, rendered to a
>   full-color transparent PNG via Pillow + Noto Color Emoji — see "Icon style" above and
>   `scripts/gen-emoji-objects.py`. Not abstract placeholders; recognizable, just simple.
> - **Mascot poses** (`public/mascot/`): simple generated shapes labeled with the pose name —
>   genuinely placeholder, pending a real illustrated mascot.
> - **Backgrounds** (`public/backgrounds/`, 44 files): every single one — including the
>   two generic designs — is a deliberate striped **PLACEHOLDER** image (see "Background
>   image" above and `scripts/gen-template-backgrounds.py`). None of them are final art
>   right now; replace any of them with the same filename and nothing else changes.
>
> Replace any of these with your own art using the **same filenames** (see the lists in
> `src/lib/assets.ts`) and no other code changes are needed.

## Import style: relative paths, not `@/` aliases

This project intentionally does **not** use the `@/*` → `src/*` TypeScript path alias that
`create-next-app` sets up by default — every import is a plain relative path (`../../lib/foo`).
This isn't just style: `@remotion/bundler` builds the Remotion side of this app (for both
`/api/render` and `npm run render`) with its own standalone webpack config that has no
knowledge of Next.js's path-alias resolution, so `@/`-style imports **fail to bundle** the
moment any Remotion-side file imports something under `src/lib` or `src/types` with an alias
— which is most of them. Relative imports work identically in both Next's build and
Remotion's standalone bundler, so that's what every file in `src/` uses, including the
Next.js-only files (for consistency, and so the whole codebase reads one way). If you add new
files, keep using relative imports rather than reintroducing an alias.

## Troubleshooting: "Export failed" / server-side render errors

`Export MP4`, batch render, and `npm run render` all call `@remotion/renderer`, which drives
a real headless Chrome/Chromium instance. The alert you see in the UI is intentionally generic
— **the actual cause is always in the terminal** running `npm run dev` (or your server logs in
production), not in the browser. Common causes, in order of likelihood:

1. **Chrome hasn't been downloaded yet.** Remotion downloads its own bundled Chrome Headless
   Shell on first render. Run it once directly so you see the download and any errors:
   ```bash
   npx remotion browser ensure
   ```
2. **Missing Linux system libraries** for headless Chrome (common on fresh Docker/WSL/cloud
   VMs — libnss3, libatk, libgbm, fonts, etc.). Install them per
   https://www.remotion.dev/docs/miscellaneous/linux-dependencies, or on Debian/Ubuntu:
   ```bash
   npx remotion browser ensure
   sudo apt-get install -y libnss3 libatk-bridge2.0-0 libgbm1 libasound2 libxshmfence1
   ```
3. **Sandbox restrictions** in containers without `--cap-add=SYS_ADMIN` — Remotion's bundled
   Chrome usually handles this automatically, but if you see a sandbox error, confirm you're
   on a recent `@remotion/renderer` version (this project pins `^4.0.190`).
4. **Render timeout** — the API route sets `maxDuration = 300`; very long videos on slow
   hardware may need this raised.

Once you've identified the real error from the server log, most fixes are one of the two
commands above.


- The render API re-bundles the Remotion project on every request for simplicity. For
  production, cache the bundle (build once, reuse `bundleLocation`) or move rendering to
  Remotion Lambda / a queue worker.
- `public/voice/*.mp3` accumulates one file per unique narration line — safe to delete
  anytime (regenerates on next use); not auto-pruned in this scaffold.
