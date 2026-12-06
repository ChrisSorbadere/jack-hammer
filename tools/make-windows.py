#!/usr/bin/env python3
"""make-windows.py — fenêtres et vitrines pour les façades (décalques), dessinées par programme.
  python3 tools/make-windows.py   → assets/decor/win_*.jpg (remplacées le 06/12 par les fenêtres de Chris, cut-green.py) et vitrine.jpg
Le bois des fenêtres condamnées vient de assets/textures/brown_planks_03.jpg (Poly Haven, CC0)."""
import random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 384, 480
rng = np.random.default_rng(7)

def noise(img, amount=6):
    a = np.asarray(img).astype(np.int16)
    a += rng.integers(-amount, amount + 1, a.shape[:2])[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))

def vgrad(w, h, top, bottom):
    t = np.linspace(0, 1, h)[:, None, None]
    a = (np.array(top) * (1 - t) + np.array(bottom) * t) * np.ones((h, w, 1))
    return Image.fromarray(a.astype(np.uint8))

def reflection(img, strength=38):
    """reflet du ciel : bande claire en diagonale, floue"""
    m = Image.new('L', img.size, 0); d = ImageDraw.Draw(m)
    w, h = img.size
    d.polygon([(w * 0.15, 0), (w * 0.42, 0), (w * 0.05, h), (-w * 0.22, h)], fill=strength)
    d.polygon([(w * 0.55, 0), (w * 0.62, 0), (w * 0.35, h), (w * 0.28, h)], fill=strength // 2)
    m = m.filter(ImageFilter.GaussianBlur(14))
    return Image.composite(Image.new('RGB', img.size, (190, 200, 220)), img, m)

def frame(glass, sill=True):
    """cadre peint, croisillon (montant + traverse), appui en béton"""
    img = Image.new('RGB', (W, H), (52, 54, 58))
    fx, fy, sh = 22, 22, 34 if sill else 0
    gw, gh = W - 2 * fx, H - 2 * fy - sh
    img.paste(glass.resize((gw, gh)), (fx, fy))
    d = ImageDraw.Draw(img)
    d.rectangle([W // 2 - 7, fy, W // 2 + 7, fy + gh], fill=(58, 60, 64))
    d.rectangle([fx, fy + int(gh * 0.34) - 6, W - fx, fy + int(gh * 0.34) + 6], fill=(58, 60, 64))
    for x0, y0, x1, y1 in [(0, 0, W - 1, H - 1), (fx - 3, fy - 3, W - fx + 2, fy + gh + 2)]:
        d.rectangle([x0, y0, x1, y1], outline=(30, 31, 34), width=3)
    if sill:
        d.rectangle([0, H - sh, W, H], fill=(150, 146, 138)); d.rectangle([0, H - sh, W, H - sh + 5], fill=(185, 180, 170))
        d.rectangle([0, H - 6, W, H], fill=(95, 92, 86))
    return noise(img, 5)

def curtains(img, color):
    a = np.asarray(img).astype(np.float32); h, w, _ = a.shape
    for side in (0, 1):
        cw = int(w * 0.27)
        x = np.arange(cw)
        fold = 0.72 + 0.28 * np.cos(x / cw * np.pi * 5) ** 2
        shade = np.array(color)[None, :] * fold[:, None]
        sl = slice(0, cw) if side == 0 else slice(w - cw, w)
        a[:, sl] = shade[None, ::(1 if side == 0 else -1)]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))

def save(img, name, q=82):
    img.save(f'assets/decor/{name}.jpg', quality=q); print(name, img.size)

# 1. fenêtre sombre (pièce éteinte) : verre bleu nuit, reflet du ciel
g = vgrad(W, H, (38, 48, 70), (14, 17, 26)); g = reflection(g, 46)
save(frame(g), 'win_dark')
# 2. appartement éclairé : intérieur ambré, plafonnier, rideaux
g = vgrad(W, H, (255, 196, 120), (150, 92, 48))
lamp = Image.new('L', (W, H), 0); ImageDraw.Draw(lamp).ellipse([W * 0.3, -H * 0.15, W * 0.7, H * 0.25], fill=150)
g = Image.composite(Image.new('RGB', (W, H), (255, 236, 190)), g, lamp.filter(ImageFilter.GaussianBlur(40)))
g = curtains(g, (150, 58, 46)); g = reflection(g, 22)
save(frame(g), 'win_lit')
# 3. bureau éclairé : lumière froide, stores horizontaux
g = vgrad(W, H, (196, 206, 212), (116, 130, 140)); d = ImageDraw.Draw(g)
for y in range(0, H, 16):
    d.rectangle([0, y, W, y + 9], fill=(176, 184, 188)); d.line([0, y + 9, W, y + 9], fill=(104, 112, 118), width=2)
g = reflection(g, 20)
save(frame(g), 'win_blinds')
# 4. fenêtre condamnée : verre sombre et planches clouées (bois réel)
g = vgrad(W, H, (30, 34, 44), (10, 11, 16))
img = frame(g)
wood = Image.open('assets/textures/brown_planks_03.jpg').convert('RGB')
wood = Image.fromarray(np.clip(np.asarray(wood).astype(np.float32) * np.array([1.12, 0.92, 0.7]), 0, 255).astype(np.uint8))
for k, (y, ang) in enumerate([(0.2, -4), (0.47, 3), (0.72, -2)]):
    plank = wood.crop((0, 120 * k, 1024, 120 * k + 70)).resize((W + 40, 62)).rotate(ang, expand=True, fillcolor=(0, 0, 0))
    mask = Image.new('L', (W + 40, 62), 255).rotate(ang, expand=True)
    img.paste(plank, (-20, int(H * y)), mask)
    dd = ImageDraw.Draw(img)
    for x in (34, W - 40):
        dd.ellipse([x - 4, int(H * y) + 26, x + 4, int(H * y) + 34], fill=(70, 66, 60))
save(noise(img, 4), 'win_boarded')
# 5. vitrine de commerce (large) : intérieur éclairé, rayons flous, reflet, soubassement
VW, VH = 640, 400
g = vgrad(VW, VH, (250, 236, 200), (170, 140, 100)); d = ImageDraw.Draw(g)
random.seed(3)
for row in range(3):
    y = 90 + row * 95
    d.rectangle([0, y + 60, VW, y + 66], fill=(110, 90, 70))
    x = 10
    while x < VW - 20:
        w = random.randint(16, 40); h = random.randint(30, 58)
        d.rectangle([x, y + 60 - h, x + w, y + 60], fill=tuple(int(c * 0.55 + 120 * 0.45) for c in (random.randint(40, 210) for _ in range(3)))); x += w + random.randint(2, 8)
g = g.filter(ImageFilter.GaussianBlur(3.2)); g = reflection(g, 40)
v = Image.new('RGB', (VW, VH), (40, 42, 46)); v.paste(g.resize((VW - 24, VH - 70)), (12, 12))
dv = ImageDraw.Draw(v); dv.rectangle([0, VH - 58, VW, VH], fill=(58, 60, 64)); dv.rectangle([0, VH - 58, VW, VH - 52], fill=(90, 92, 96))
save(noise(v, 4), 'vitrine')
