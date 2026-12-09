#!/usr/bin/env python3
"""Draw the app icon (original geometric mark: hex nut + hive spire; no Games Workshop art or logos)."""
from PIL import Image, ImageDraw
import math, pathlib
OUT = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'icons'; OUT.mkdir(parents=True, exist_ok=True)
BG, BRASS, RED = (11, 12, 13), (227, 178, 90), (240, 106, 87)
def draw(size, pad, mono=False):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0) if mono else BG + (255,))
    d = ImageDraw.Draw(im)
    col = (255, 255, 255, 255) if mono else BRASS + (255,)
    cx = cy = S / 2; R = S / 2 - pad * 4
    pts = [(cx + R * math.cos(math.radians(a)), cy + R * math.sin(math.radians(a))) for a in range(-90, 270, 60)]
    d.polygon(pts, outline=col, width=int(S * 0.045))
    w = S * 0.05
    d.rectangle([cx - w / 2, cy - R * 0.62, cx + w / 2, cy + R * 0.62], fill=col)
    for y, half in ((-0.36, 0.30), (0.0, 0.42), (0.36, 0.26)):
        d.rectangle([cx - R * half, cy + R * y - w / 2, cx + R * half, cy + R * y + w / 2], fill=col)
    if not mono:
        r = S * 0.035; d.ellipse([cx - r, cy - R * 0.62 - r * 2.6, cx + r, cy - R * 0.62 - r * 0.6], fill=RED + (255,))
    return im.resize((size, size), Image.LANCZOS)
draw(512, 40).save(OUT / 'icon-512.png')
draw(192, 15).save(OUT / 'icon-192.png')
draw(180, 18).convert('RGB').save(OUT / 'apple-touch-icon-180.png')
draw(512, 100).save(OUT / 'icon-maskable-512.png')
draw(512, 60, mono=True).save(OUT / 'icon-monochrome-512.png')
print('icons written')
