#!/usr/bin/env python3
"""make-jack.py — détoure les vues de Jack (fond gris uni) pour son reflet dans les miroirs.
  python3 tools/make-jack.py face.png profil.png dos.png fiche.png
fiche.png : la fiche 4 vues (on y prend la vue de trois-quarts, 2e figure). Sorties : assets/jack/{front,q34,side,back}.png (512 px de haut)."""
import sys
from collections import deque
from PIL import Image, ImageFilter
import numpy as np

def cutout(im, tol=26):
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    h, w, _ = a.shape
    mask = np.zeros((h, w), bool)
    q = deque()
    for x in range(w): q.append((0, x)); q.append((h - 1, x))
    for y in range(h): q.append((y, 0)); q.append((y, w - 1))
    while q:                                   # remplissage depuis les bords : le fond touche le bord, pas Jack
        y, x = q.popleft()
        if mask[y, x]: continue
        mask[y, x] = True
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and not mask[ny, nx] and np.abs(a[ny, nx] - a[y, x]).sum() < tol and a[ny, nx].mean() > 150:
                q.append((ny, nx))
    # fond coincé entre un bras et le corps : tout pixel proche de la couleur du fond, clair et peu saturé
    bg = np.median(a[mask], axis=0)
    near = (np.abs(a - bg).sum(axis=2) < tol) & (a.max(axis=2) - a.min(axis=2) < 14) & (a.mean(axis=2) > 150)
    mask |= near
    alpha = Image.fromarray(np.where(mask, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    # ne garder que le bloc de colonnes le plus large (un bout de la figure voisine peut dépasser sur la fiche)
    cols = (np.asarray(alpha) > 40).any(axis=0)
    runs, start = [], None
    for x, c in enumerate(list(cols) + [False]):
        if c and start is None: start = x
        if not c and start is not None: runs.append((start, x)); start = None
    x0, x1 = max(runs, key=lambda r: r[1] - r[0])
    al = np.asarray(alpha).copy(); al[:, :x0] = 0; al[:, x1:] = 0
    alpha = Image.fromarray(al)
    out = im.convert('RGBA'); out.putalpha(alpha)
    return out.crop(alpha.point(lambda v: 255 if v > 40 else 0).getbbox())

def save(im, name):
    im = cutout(im)
    w, h = im.size
    im.resize((round(512 * w / h), 512), Image.LANCZOS).save(f'assets/jack/{name}.png', optimize=True)
    print(name, im.size)

face, profil, dos, fiche = sys.argv[1:5]
save(Image.open(face), 'front')
save(Image.open(profil), 'side')
save(Image.open(dos), 'back')
f = Image.open(fiche); W, H = f.size
save(f.crop((int(W * 0.275), 0, int(W * 0.5), H)), 'q34')
