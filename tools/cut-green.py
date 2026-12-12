#!/usr/bin/env python3
"""cut-green.py — découpe une planche d'éléments sur fond vert pur (cols × rows), retire le vert et son liseré,
rogne en option les bords (fractions gauche, haut, droite, bas : la brique autour d'une fenêtre), WebP 512 px de haut au plus.
  python3 tools/cut-green.py [--outer] planche.png cols rows nom[:g,h,d,b] …   (« - » = ignorer)
--outer : seul le vert relié au bord de la case est retiré (un néon vert DANS l'image, comme une croix de pharmacie, reste).
--all : on garde tous les morceaux de la case (deux étagères séparées), pas seulement le plus gros."""
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

outer = '--outer' in sys.argv
keep_all = '--all' in sys.argv
argv = [a for a in sys.argv[1:] if a not in ('--outer', '--all')]
src, cols, rows, specs = argv[0], int(argv[1]), int(argv[2]), argv[3:]
im = np.asarray(Image.open(src).convert('RGB')).astype(np.int16); H, W, _ = im.shape
for k, spec in enumerate(specs):
    if spec == '-': continue
    name, _, trim = spec.partition(':')
    r, c = divmod(k, cols)
    cell = im[H * r // rows:H * (r + 1) // rows, W * c // cols:W * (c + 1) // cols].copy()
    R, G, B = cell[..., 0], cell[..., 1], cell[..., 2]
    green = (G > 140) & (G > R + 60) & (G > B + 60)
    if outer:                                  # vert relié au bord seulement
        lab, _ = ndimage.label(green)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        green = np.isin(lab, list(edge))
    # seul le plus gros élément de la case est gardé (un voisin qui déborde de sa case laisse sinon une lamelle au bord)
    lab, n = ndimage.label(~green)
    if n > 1 and not keep_all:
        sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
        green = lab != 1 + int(np.argmax(sizes))
    ys, xs = np.where(~green)
    cell = cell[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; green = green[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    h, w = green.shape
    if trim:
        l, t, rr, b = (float(v) for v in trim.split(','))
        y0, y1, x0, x1 = int(h * t), h - int(h * b), int(w * l), w - int(w * rr)
        cell, green = cell[y0:y1, x0:x1], green[y0:y1, x0:x1]
    # liseré : le vert déborde sur les pixels du bord → on le ramène au niveau du rouge et du bleu
    spill = cell[..., 1] > np.maximum(cell[..., 0], cell[..., 2])
    cell[..., 1] = np.where(spill, np.maximum(cell[..., 0], cell[..., 2]), cell[..., 1])
    alpha = Image.fromarray(np.where(green, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    out = Image.fromarray(cell.clip(0, 255).astype(np.uint8)).convert('RGBA'); out.putalpha(alpha)
    ow, oh = out.size; kk = min(512 / oh, 1024 / ow)
    out = out.resize((round(ow * kk), round(oh * kk)), Image.LANCZOS)
    out.save(f'assets/decor/{name}.webp', quality=84, method=6)
    print(name, out.size, round(out.size[0] / out.size[1], 3))
