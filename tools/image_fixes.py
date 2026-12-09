"""Edits applied to COPIES of gallery photos while building the app's images (the gallery originals are never touched).
 - FRAGMENTS: neighbour-figure fragments cut off at the edge of a crop are painted out with the white backdrop (only parts that are
   separate from the main figure and touch the image edge).
 - BADGES: the "15+" age-rating roundel printed in the bottom-left corner of some official photos is painted out where it sits on plain white.
Both are listed in docs/photo-licensing.md."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

RECTS = {'delaque/spektor': [(0.78, 0.70, 1.0, 1.0)]}
# Reviewer round 2 should-fix 7: a strip of the neighbouring figure at the top-right of delaque/g1 (x >= 0.86, y <= 0.42).
# the second box is a separate neighbour fragment lower down the right edge (x 194-214, y 195-245 of 215x385)
BOXES = {'delaque/g1': [(0.86, 0.0, 1.0, 0.42), (0.89, 0.49, 1.0, 0.65)]}  # fractions x0,y0,x1,y1: a neighbour's weapon that is joined to the main figure by anti-aliasing
FRAGMENTS = {'delaque/g2', 'delaque/g4', 'delaque/g5', 'delaque/g6', 'delaque/g7', 'delaque/spektor', 'delaque/wyrm1'}
# orlock/fw-ash is left as published: its roundel covers part of a component, so painting it out would show a cut-off part
BADGES = {'orlock/fw-vespa', 'orlock/fw-heads', 'delaque/mlw-group'}

def _paint(a, mask):
    m = ndi.binary_dilation(mask, iterations=3)
    a[m] = 255

def remove_fragments(im):
    a = np.array(im.convert('RGB')); h, w, _ = a.shape
    ink = (a.min(axis=2) < 225)
    lab, n = ndi.label(ndi.binary_dilation(ink, iterations=4))
    if n < 2: return im, 0
    sizes = ndi.sum(ink, lab, range(1, n + 1)); main = int(np.argmax(sizes)) + 1
    removed = 0
    for i in range(1, n + 1):
        if i == main: continue
        comp = lab == i
        ys, xs = np.where(comp)
        touches = xs.min() <= 1 or xs.max() >= w - 2 or ys.min() <= 1
        if touches and sizes[i - 1] < 0.35 * sizes[main - 1]:
            _paint(a, comp & ink | comp); removed += 1
    return Image.fromarray(a), removed

def remove_badge(im):
    a = np.array(im.convert('RGB')); h, w, _ = a.shape
    reg = np.zeros((h, w), bool); reg[int(h * .8):, :int(w * .2)] = True
    dark = (a.max(axis=2) < 60) & reg
    lab, n = ndi.label(dark)
    best = None
    for i in range(1, n + 1):
        ys, xs = np.where(lab == i); bw, bh = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
        if 0.04 * w < bw < 0.16 * w and 0.8 < bw / bh < 1.25 and len(xs) > 0.55 * bw * bh * 0.7:
            if best is None or len(xs) > best[0]: best = (len(xs), xs.min(), xs.max(), ys.min(), ys.max())
    if not best: return im, 0
    _, x0, x1, y0, y1 = best; pad = 4
    sub = a[max(0, y0 - pad):y1 + pad + 1, max(0, x0 - pad):x1 + pad + 1]
    cx, cy, r = (x0 + x1) / 2, (y0 + y1) / 2, max(x1 - x0, y1 - y0) / 2 + pad
    yy, xx = np.ogrid[:h, :w]; circ = (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r
    # only paint when the roundel sits on plain white (no part of a model inside the painted circle apart from the badge itself)
    comp = ndi.binary_dilation(lab == [i for i in range(1, n + 1) if (lab == i).sum() == best[0]][0], iterations=5)
    stray = (a.min(axis=2) < 225) & circ & ~comp
    if stray.sum() > 0.01 * circ.sum(): return im, -1
    a[circ] = 255
    return Image.fromarray(a), 1

def fix(iid, im):
    """Returns (image, note) – note is a short log string or ''."""
    if iid in FRAGMENTS:
        im2, n = remove_fragments(im)
        for x0, y0, x1, y1 in RECTS.get(iid, []):
            w, h = im2.size; ImageDraw.Draw(im2).rectangle([int(x0 * w), int(y0 * h), w, h], fill=(255, 255, 255)); n += 1
        return im2, f'fragments painted out: {n}'
    if iid in BOXES:
        im2 = im.convert('RGB'); w, h = im2.size
        for x0, y0, x1, y1 in BOXES[iid]:
            ImageDraw.Draw(im2).rectangle([int(x0 * w), int(y0 * h), min(w, int(x1 * w) + 1), min(h, int(y1 * h) + 1)], fill=(255, 255, 255))
        return im2, 'neighbour strip painted out'
    if iid in BADGES:
        im2, n = remove_badge(im); return im2, ('15+ roundel painted out' if n == 1 else 'BADGE NOT REMOVED')
    return im, ''
