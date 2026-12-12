#!/usr/bin/env python3
"""cut-posters.py — découpe une planche d'affiches (fond blanc, grille cols × rows) en affiches séparées, fond rendu
transparent depuis les bords (bords déchirés conservés), WebP 384 px de haut dans assets/decor/.
  python3 tools/cut-posters.py planche.png cols rows nom1 nom2 …   (noms dans l'ordre de lecture ; « - » = ignorer)
Option --dark : fond noir (enseignes) au lieu de blanc. Option --rect : on garde le rectangle qui entoure l'élément, opaque
(enseignes rectangulaires dont le lettrage sombre touche le fond). Taille finale : 384 px de haut au plus, 1024 px de large au plus."""
import sys
from collections import deque
import numpy as np
from PIL import Image, ImageFilter

dark = '--dark' in sys.argv
rect = '--rect' in sys.argv
args = [x for x in sys.argv[1:] if x not in ('--dark', '--rect')]
src, cols, rows, names = args[0], int(args[1]), int(args[2]), args[3:]
im = Image.open(src).convert('RGB'); a = np.asarray(im).astype(np.int16); H, W, _ = a.shape
for k, name in enumerate(names):
    if name == '-': continue
    r, c = divmod(k, cols)
    x0, x1, y0, y1 = W * c // cols, W * (c + 1) // cols, H * r // rows, H * (r + 1) // rows
    cell = a[y0:y1, x0:x1]; h, w, _ = cell.shape
    white = (cell.max(axis=2) < 38) if dark else (cell.min(axis=2) > 222) & (cell.max(axis=2) - cell.min(axis=2) < 22)
    bg = np.zeros((h, w), bool); q = deque()
    for x in range(w): q += [(0, x), (h - 1, x)]
    for y in range(h): q += [(y, 0), (y, w - 1)]
    while q:                                   # fond blanc relié au bord de la case
        y, x = q.popleft()
        if bg[y, x] or not white[y, x]: continue
        bg[y, x] = True
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not bg[ny, nx]: q.append((ny, nx))
    if rect:                                   # rectangle plein autour de ce qui n'est pas le fond (le fond touche souvent un bord du lettrage)
        ys, xs = np.where(~bg); bg[:] = True; bg[ys.min():ys.max() + 1, xs.min():xs.max() + 1] = False
    alpha = Image.fromarray(np.where(bg, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))
    out = Image.fromarray(cell.astype(np.uint8)).convert('RGBA'); out.putalpha(alpha)
    out = out.crop(Image.fromarray(np.where(bg, 0, 255).astype(np.uint8)).getbbox())
    ow, oh = out.size
    k = min(384 / oh, 1024 / ow)
    out = out.resize((round(ow * k), round(oh * k)), Image.LANCZOS)
    out.save(f'assets/decor/{name}.webp', quality=82, method=6)
    print(name, out.size, round(ow / oh, 3))
