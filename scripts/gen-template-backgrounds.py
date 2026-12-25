"""
Generates placeholder background images under public/backgrounds/: a
diagonal-stripe pattern (a distinct pastel palette per design) with a
"PLACEHOLDER · <design> design · WxH · replace me" label — the same visual
convention the app's original colors-*.png placeholders used. Covers the two
generic designs (clouds, colors) and one per template (see
TEMPLATE_DESIGN_NAMES in src/lib/assets.ts), all four canvas sizes each.

Run from the project root:  python3 scripts/gen-template-backgrounds.py [design ...]
(with no arguments, regenerates every known design)

To add a new template's placeholder: add its palette to PALETTES below, then
add its design key to TEMPLATE_DESIGN_NAMES (and a label to
TEMPLATE_DESIGN_LABELS) in src/lib/assets.ts.
"""
from PIL import Image, ImageDraw, ImageFont
import os

OUT_DIR = os.path.join(os.path.dirname(__file__), '..', 'public', 'backgrounds')
SIZES = [(1080, 1920), (1080, 1080), (1080, 1350), (1920, 1080)]
FONT_BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

# One distinct pastel stripe palette per design, so they're visually
# distinguishable while keeping the exact same placeholder layout/style
# established by the original colors-*.png placeholders (diagonal stripes +
# dark label box + "PLACEHOLDER" + "<design> design · WxH · replace me").
PALETTES = {
    'clouds':      ['#AEE3F7', '#D6E9FF', '#FFF3C4', '#FFD6E0', '#D9F2D9'],
    'colors':      ['#F6C6CE', '#F6D9B0', '#CDEAC9', '#BFE3F5', '#D9CCF0'],
    'fruits':      ['#FBD3D3', '#FBE3B8', '#FDEFC0', '#F3C9CE', '#F7DCC4'],
    'shapes':      ['#C8E6F9', '#FCE3B0', '#D8D3F5', '#C9EEDD', '#FBD3D3'],
    'numbers':     ['#FCE3B0', '#FDEFC0', '#FBE9D9', '#F6D9B0', '#FFF3C4'],
    'animals':     ['#F3C9CE', '#E4DDEB', '#DAD6E0', '#F3E0C7', '#EAD9CE'],
    'alphabet':    ['#D9CCF0', '#E4DDF9', '#EDE9FB', '#D2C7EE', '#DED2F5'],
    'color-names': ['#F6C6CE', '#FCE3B0', '#D8F0D3', '#C8E6F9', '#DACCF2'],
    'vehicles':    ['#D4D7E4', '#C8E6F9', '#DCE0EC', '#BFE3F5', '#E3E6F0'],
    'words':       ['#C9EEDD', '#FCE3B0', '#D3F0E8', '#F6E3B8', '#CFEBD9'],
    'more':        ['#DAD6E0', '#EDE9FB', '#E4DDEB', '#D2C7EE', '#E9E4F2'],
}

def hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def make_stripes(w, h, palette_hex, stripe_w=90):
    colors = [hex_to_rgb(c) for c in palette_hex]
    im = Image.new('RGB', (w, h), colors[0])
    d = ImageDraw.Draw(im)
    diag = w + h
    n = diag // stripe_w + 3
    for i in range(n):
        x0 = i * stripe_w - h
        color = colors[i % len(colors)]
        # diagonal stripe as a parallelogram
        d.polygon([(x0, 0), (x0 + stripe_w, 0), (x0 + stripe_w + h, h), (x0 + h, h)], fill=color)
    return im

def add_placeholder_label(im, design, w, h):
    im = im.convert('RGBA')
    d = ImageDraw.Draw(im)
    title = 'PLACEHOLDER'
    subtitle = f'{design} design \u00b7 {w}x{h} \u00b7 replace me'

    title_size = max(28, int(min(w, h) * 0.052))
    sub_size = max(14, int(title_size * 0.42))
    title_font = ImageFont.truetype(FONT_BOLD, title_size)
    sub_font = ImageFont.truetype(FONT_BOLD, sub_size)

    tb = d.textbbox((0, 0), title, font=title_font)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    sb = d.textbbox((0, 0), subtitle, font=sub_font)
    sw, sh = sb[2] - sb[0], sb[3] - sb[1]

    pad_x, pad_y, gap = 40, 28, 14
    box_w = max(tw, sw) + pad_x * 2
    box_h = th + sh + gap + pad_y * 2
    box_x = (w - box_w) / 2
    box_y = (h - box_h) / 2

    d.rounded_rectangle([box_x, box_y, box_x + box_w, box_y + box_h], radius=22, fill=(26, 24, 44, 235))

    tx = (w - tw) / 2 - tb[0]
    ty = box_y + pad_y - tb[1]
    d.text((tx, ty), title, font=title_font, fill=(255, 255, 255, 255))

    sx = (w - sw) / 2 - sb[0]
    sy = ty + th + gap
    d.text((sx, sy), subtitle, font=sub_font, fill=(255, 255, 255, 170))

    return im.convert('RGB')

import sys
designs = sys.argv[1:] if len(sys.argv) > 1 else list(PALETTES.keys())
os.makedirs(OUT_DIR, exist_ok=True)
for design in designs:
    palette = PALETTES[design]
    for w, h in SIZES:
        base = make_stripes(w, h, palette)
        final = add_placeholder_label(base, design, w, h)
        final.save(os.path.join(OUT_DIR, f'{design}-{w}x{h}.png'), quality=90)
    print('done', design)
