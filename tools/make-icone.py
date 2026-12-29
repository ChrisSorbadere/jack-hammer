#!/usr/bin/env python3
"""Icônes du jeu (site et APK) à partir du portrait choisi par Chris (tools/icone/jack.jpg, 29/12/2026).
Icône carrée : l'image avec son cadre de métal, coins transparents. Icônes rondes d'Android : portrait seul, sans cadre,
les couleurs du bord prolongées en flou (Android ne montre que les deux tiers du centre). Usage : python3 tools/make-icone.py"""
import os
import cv2, numpy as np
from PIL import Image, ImageDraw
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
src = cv2.imread(os.path.join(R, 'tools/icone/jack.jpg'))
rgb = lambda a: Image.fromarray(cv2.cvtColor(a, cv2.COLOR_BGR2RGB))
# 1. avec le cadre : tout ce qui est noir et relié au bord devient transparent
m = np.zeros((src.shape[0] + 2, src.shape[1] + 2), np.uint8)
for p in [(0, 0), (525, 0), (0, 505), (525, 505)]:
    cv2.floodFill(src.copy(), m, p, 0, (14,) * 3, (14,) * 3, 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8))
al = cv2.GaussianBlur(cv2.erode(255 - m[1:-1, 1:-1], np.ones((3, 3), np.uint8)), (3, 3), 0)
cadre = rgb(src); cadre.putalpha(Image.fromarray(al)); cadre = cadre.crop(cadre.getchannel('A').point(lambda v: 255 * (v > 128)).getbbox())
c = max(cadre.size); t = Image.new('RGBA', (c, c)); t.paste(cadre, ((c - cadre.width) // 2, (c - cadre.height) // 2)); cadre = t
# 2. sans le cadre : cercle visible de diamètre D centré sur (X, Y), le reste prolongé en flou
X, Y, D, x0, x1, y0, y1 = 268, 232, 408, 50, 460, 46, 462
T = round(D * 1.5); g, h = X - T // 2, Y - T // 2
plein = cv2.copyMakeBorder(src[y0:y1, x0:x1], y0 - h, h + T - y1, x0 - g, g + T - x1, cv2.BORDER_REFLECT)
# au-dessus de la tête, le miroir montrerait un second crâne : on y met le fond rouge voisin
haut = plein[y0 - h - 30:y0 - h + 6]; haut[:, 172 - g:276 - g] = cv2.resize(src[56:92, 112:172], (104, 36)); haut[:, 276 - g:380 - g] = cv2.resize(src[56:92, 378:432], (104, 36))
# le haut du crâne dépasse sur le cadre : on le reprend tel quel
crane = np.zeros(src.shape[:2], np.uint8); cv2.ellipse(crane, (276, 110), (88, 86), 0, 180, 360, 255, -1); crane[60:] = 0
k = cv2.GaussianBlur(crane, (5, 5), 0)[..., None] / 255.
yy, xx = slice(max(0, h), y0 + 14), slice(180, 372)
zone = plein[yy.start - h:yy.stop - h, xx.start - g:xx.stop - g]; zone[:] = src[yy, xx] * k[yy, xx] + zone * (1 - k[yy, xx])
# hors du cercle : couleurs du bord du cercle, étirées vers l'extérieur et très floues
v, u = np.mgrid[0:T, 0:T].astype(np.float32); u -= T / 2; v -= T / 2; r = np.hypot(u, v) + 1e-6; q = np.minimum(1, (D / 2 - 14) / r)
flou = cv2.GaussianBlur(cv2.remap(plein, u * q + T / 2, v * q + T / 2, cv2.INTER_LINEAR), (0, 0), 22)
k = np.clip((D / 2 + 10 - r) / 10, 0, 1)[..., None]
plein = rgb((plein * k + flou * (1 - k)).astype(np.uint8))
def rond(im):
    n = im.width * 4; a = Image.new('L', (n, n)); ImageDraw.Draw(a).ellipse((0, 0, n - 1, n - 1), fill=255); im = im.convert('RGBA'); im.putalpha(a.resize(im.size, Image.LANCZOS)); return im
def taille(im, n): return im.resize((n, n), Image.LANCZOS)
b = (T - D) // 2; visible = plein.crop((b, b, T - b, T - b)); mask = plein.crop((T // 2 - D * 5 // 8, T // 2 - D * 5 // 8, T // 2 + D * 5 // 8, T // 2 + D * 5 // 8))
I = os.path.join(R, 'icons')
for n in (192, 512): taille(cadre, n).save(f'{I}/icon-{n}.png'); taille(mask, n).save(f'{I}/maskable-{n}.png')
taille(visible, 180).save(f'{I}/apple-touch-icon.png'); taille(cadre, 32).save(f'{I}/favicon-32.png')
taille(cadre, 256).save(os.path.join(R, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])
for d, (n, f) in {'mdpi': (48, 108), 'hdpi': (72, 162), 'xhdpi': (96, 216), 'xxhdpi': (144, 324), 'xxxhdpi': (192, 432)}.items():
    o = os.path.join(R, 'apk/android/app/src/main/res/mipmap-' + d)
    taille(cadre, n).save(f'{o}/ic_launcher.png'); rond(taille(visible, n)).save(f'{o}/ic_launcher_round.png'); taille(plein, f).save(f'{o}/ic_launcher_foreground.png')
