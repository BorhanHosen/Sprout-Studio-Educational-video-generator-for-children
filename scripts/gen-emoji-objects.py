"""
Generates the built-in "emoji as PNG" object icons under public/objects/,
by rendering each glyph through Noto Color Emoji via Pillow's
embedded_color text drawing (Pillow >= 9.2 required). Requires the
NotoColorEmoji.ttf font to be installed and discoverable (on Debian/Ubuntu:
`apt install fonts-noto-color-emoji`).

Run from the project root:  python3 scripts/gen-emoji-objects.py

After adding a new (key, emoji) pair here, also add a matching entry to
BUILTIN_OBJECTS (and EMOJI_TO_OBJECT_KEY, if it should back the global
"Icon style: Image" setting) in src/lib/assets.ts.
"""
from PIL import Image, ImageDraw, ImageFont
import os

FONT_PATH = '/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf'
OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'public', 'objects')
CANVAS = 512
# NotoColorEmoji is a fixed-strike bitmap font; it only renders well at its
# native size (109px) — request that size and then scale the canvas around it.
FONT_SIZE = 109

items = [
    # (key, emoji)
    ('orange', '🍊'), ('grapes', '🍇'),
    ('circle', '⚪'), ('square-shape', '🟧'), ('triangle', '🔺'), ('heart', '❤️'),
    ('number-one', '1️⃣'), ('number-two', '2️⃣'), ('number-three', '3️⃣'), ('number-four', '4️⃣'), ('number-five', '5️⃣'),
    ('bear', '🐻'), ('lion', '🦁'), ('elephant', '🐘'), ('rabbit', '🐰'), ('dog', '🐶'),
    ('letter-a', '🅰️'), ('letter-b', '🅱️'), ('letter-c', '🇨'), ('letter-d', '🇩'), ('letter-e', '🇪'),
    ('color-red', '🔴'), ('color-blue', '🔵'), ('color-yellow', '🟡'), ('color-green', '🟢'), ('color-purple', '🟣'),
    ('bus', '🚌'), ('truck', '🚚'), ('bike', '🚲'), ('plane', '✈️'),
    ('cat', '🐱'), ('sun', '☀️'), ('run', '🏃'), ('happy', '😊'),
    ('sparkles', '✨'),
]

font = ImageFont.truetype(FONT_PATH, FONT_SIZE)

os.makedirs(OUT_DIR, exist_ok=True)

for key, emoji in items:
    im = Image.new('RGBA', (CANVAS, CANVAS), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    bbox = d.textbbox((0, 0), emoji, font=font, embedded_color=True)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    # Scale factor to fill ~78% of canvas (leaves padding for drop-shadow room)
    target = CANVAS * 0.78
    scale = target / max(w, h)
    tmp = Image.new('RGBA', (w + 20, h + 20), (0, 0, 0, 0))
    dtmp = ImageDraw.Draw(tmp)
    dtmp.text((10 - bbox[0], 10 - bbox[1]), emoji, font=font, embedded_color=True)
    new_size = (max(1, int(tmp.width * scale)), max(1, int(tmp.height * scale)))
    tmp = tmp.resize(new_size, Image.LANCZOS)
    x = (CANVAS - tmp.width) // 2
    y = (CANVAS - tmp.height) // 2
    im.alpha_composite(tmp, (x, y))
    im.save(os.path.join(OUT_DIR, f'{key}.png'))
    print('generated', key)
