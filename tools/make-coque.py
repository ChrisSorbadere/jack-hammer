#!/usr/bin/env python3
"""T78 : textures du vaisseau dessinées par programme (coque_*.jpg, 512 px, motif de 2 m qui se répète). Usage : make-coque.py [dossier]"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1] if len(sys.argv) > 1 else 'assets/textures'
S, K = 512, 2; N = S * K
rng = np.random.default_rng(7)

def usure(base, force=9):
    """grain fin et grandes taches douces, raccordés d'un bord à l'autre"""
    f = np.fft.fft2(rng.normal(size=(S, S))); fy, fx = np.meshgrid(np.fft.fftfreq(S), np.fft.fftfreq(S), indexing='ij'); r = np.hypot(fx, fy) + 1 / S
    t = np.real(np.fft.ifft2(f / r ** 1.3)); t = (t - t.mean()) / t.std()
    raye = np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(S, S))) * np.exp(-(fx * 60) ** 2 - (fy * 2) ** 2))); raye /= raye.std()
    a = np.asarray(base.resize((S, S), Image.LANCZOS)).astype(float) + (t * force + raye * force * 0.35)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))

def panneau(d, x0, y0, x1, y1, c, joint=(66, 72, 82), g=2.5, boulons=True):
    g = int(g * K); r = 7 * K
    d.rounded_rectangle((x0 * K, y0 * K, x1 * K, y1 * K), r, fill=joint)
    d.rounded_rectangle((x0 * K + g, y0 * K + g, x1 * K - g, y1 * K - g), r - 3, fill=tuple(min(255, v + 34) for v in c))     # arête éclairée
    d.rounded_rectangle((x0 * K + g, y0 * K + g + 4, x1 * K - g, y1 * K - g), r - 3, fill=tuple(int(v * .72) for v in c))       # ombre basse
    d.rounded_rectangle((x0 * K + g + 1, y0 * K + g + 4, x1 * K - g - 1, y1 * K - g - 5), r - 4, fill=c)
    if boulons:
        for x in (x0 + 17, x1 - 17):
            for y in (y0 + 17, y1 - 17):
                d.ellipse(((x - 4) * K, (y - 4) * K, (x + 4) * K, (y + 4) * K), fill=tuple(int(v * .6) for v in c)); d.ellipse(((x - 3) * K, (y - 4) * K, (x + 3) * K, (y + 2) * K), fill=tuple(min(255, v + 25) for v in c))

def neuf(c=(38, 42, 50)): i = Image.new('RGB', (N, N), c); return i, ImageDraw.Draw(i)
def fentes(d, x0, y0, x1, n, pas=13, c=(30, 34, 42)):
    for k in range(n): d.rounded_rectangle((x0 * K, (y0 + k * pas) * K, x1 * K, (y0 + k * pas + 6) * K), 3 * K, fill=c)

def mur(c, c2):
    i, d = neuf(); panneau(d, 0, 0, 320, 330, c); panneau(d, 320, 0, 512, 200, c2); panneau(d, 320, 200, 512, 330, c); panneau(d, 0, 330, 180, 512, c2); panneau(d, 180, 330, 512, 512, c)
    fentes(d, 352, 232, 480, 5); d.rounded_rectangle((36 * K, 150 * K, 284 * K, 158 * K), 4 * K, fill=tuple(int(v * .62) for v in c)); d.rectangle((210 * K, 470 * K, 300 * K, 476 * K), fill=(214, 160, 50))
    return usure(i)
mur((158, 166, 176), (140, 149, 161)).save(f'{OUT}/coque_mur.jpg', quality=84)
mur((92, 122, 158), (78, 106, 142)).save(f'{OUT}/coque_mur_bleu.jpg', quality=84)
i, d = neuf((34, 37, 43))
for x in range(4):
    for y in range(4):
        panneau(d, x * 128, y * 128, x * 128 + 128, y * 128 + 128, (104, 110, 118) if (x + y) % 2 else (96, 102, 110), g=3, boulons=False)
        for a in range(4):
            for b in range(4):
                cx, cy = x * 128 + 28 + a * 24, y * 128 + 28 + b * 24; s = 1 if (a + b) % 2 else -1
                d.line(((cx - 7) * K, (cy - 7 * s) * K, (cx + 7) * K, (cy + 7 * s) * K), fill=(134, 140, 148), width=3 * K)
usure(i, 7).save(f'{OUT}/coque_sol.jpg', quality=82)
i, d = neuf(); C = (150, 157, 166)
panneau(d, 0, 0, 256, 512, C); panneau(d, 256, 0, 512, 256, C); panneau(d, 256, 256, 512, 512, (138, 146, 156)); fentes(d, 300, 300, 468, 13)
usure(i, 7).save(f'{OUT}/coque_plafond.jpg', quality=82)
# porte coulissante à deux vantaux : motif entier sur la porte
i, d = neuf((30, 33, 40))
for x0, x1 in ((0, 256), (256, 512)): panneau(d, x0, 0, x1, 512, (128, 142, 158), joint=(38, 42, 50), g=5)
for k in range(-2, 12): d.polygon([(p * K, q * K) for p, q in ((k * 56, 300), (k * 56 + 28, 300), (k * 56 + 52, 340), (k * 56 + 24, 340))], fill=(222, 166, 44))
d.rectangle((0, 292 * K, N, 299 * K), fill=(34, 37, 44)); d.rectangle((0, 341 * K, N, 348 * K), fill=(34, 37, 44))
for x0 in (70, 326): d.rounded_rectangle((x0 * K, 96 * K, (x0 + 116) * K, 200 * K), 16 * K, fill=(24, 28, 36)); d.rounded_rectangle(((x0 + 10) * K, 106 * K, (x0 + 106) * K, 190 * K), 12 * K, fill=(70, 150, 176))
d.rectangle((252 * K, 0, 260 * K, N), fill=(16, 18, 22))
usure(i, 7).save(f'{OUT}/coque_porte.jpg', quality=84)
