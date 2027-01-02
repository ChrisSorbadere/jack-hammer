#!/usr/bin/env python3
"""T20 : textures du cœur du vaisseau (niveau du boss), même famille que make-coque.py (panneaux, 512 px, motif de 2 m) mais leurs propres couleurs :
coque_quai (quai des navettes), coque_labo (laboratoires), coque_ivoire (quartiers du commandant), coque_noir (noyau), coque_sol_noir,
coque_plafond_noir, coque_porte_noir. Usage : make-citadelle.py [dossier]"""
import sys, numpy as np
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 else 'assets/textures'
S, K = 512, 2; N = S * K
rng = np.random.default_rng(20)

def usure(base, force=9):
    f = np.fft.fft2(rng.normal(size=(S, S))); fy, fx = np.meshgrid(np.fft.fftfreq(S), np.fft.fftfreq(S), indexing='ij'); r = np.hypot(fx, fy) + 1 / S
    t = np.real(np.fft.ifft2(f / r ** 1.3)); t = (t - t.mean()) / t.std()
    raye = np.real(np.fft.ifft2(np.fft.fft2(rng.normal(size=(S, S))) * np.exp(-(fx * 60) ** 2 - (fy * 2) ** 2))); raye /= raye.std()
    a = np.asarray(base.resize((S, S), Image.LANCZOS)).astype(float) + (t * force + raye * force * 0.35)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype('uint8'))

def panneau(d, x0, y0, x1, y1, c, joint=(66, 72, 82), g=2.5, boulons=True):
    g = int(g * K); r = 7 * K
    d.rounded_rectangle((x0 * K, y0 * K, x1 * K, y1 * K), r, fill=joint)
    d.rounded_rectangle((x0 * K + g, y0 * K + g, x1 * K - g, y1 * K - g), r - 3, fill=tuple(min(255, v + 34) for v in c))
    d.rounded_rectangle((x0 * K + g, y0 * K + g + 4, x1 * K - g, y1 * K - g), r - 3, fill=tuple(int(v * .72) for v in c))
    d.rounded_rectangle((x0 * K + g + 1, y0 * K + g + 4, x1 * K - g - 1, y1 * K - g - 5), r - 4, fill=c)
    if boulons:
        for x in (x0 + 17, x1 - 17):
            for y in (y0 + 17, y1 - 17):
                d.ellipse(((x - 4) * K, (y - 4) * K, (x + 4) * K, (y + 4) * K), fill=tuple(int(v * .6) for v in c)); d.ellipse(((x - 3) * K, (y - 4) * K, (x + 3) * K, (y + 2) * K), fill=tuple(min(255, v + 25) for v in c))

def neuf(c=(38, 42, 50)): i = Image.new('RGB', (N, N), c); return i, ImageDraw.Draw(i)
def fentes(d, x0, y0, x1, n, pas=13, c=(30, 34, 42)):
    for k in range(n): d.rounded_rectangle((x0 * K, (y0 + k * pas) * K, x1 * K, (y0 + k * pas + 6) * K), 3 * K, fill=c)

# quai : grands panneaux gris-vert, bande de danger jaune et noire au bas du mur
i, d = neuf((34, 40, 38)); C, C2 = (122, 138, 128), (108, 124, 116)
panneau(d, 0, 0, 256, 380, C); panneau(d, 256, 0, 512, 190, C2); panneau(d, 256, 190, 512, 380, C); fentes(d, 290, 220, 478, 6, c=(32, 38, 36))
d.rectangle((0, 392 * K, N, 470 * K), fill=(30, 30, 28))
for k in range(-2, 12): d.polygon([(p * K, q * K) for p, q in ((k * 56, 396), (k * 56 + 28, 396), (k * 56 + 64, 466), (k * 56 + 36, 466))], fill=(226, 176, 40))
panneau(d, 0, 476, 512, 512, (96, 104, 100), g=2, boulons=False)
usure(i).save(f'{OUT}/coque_quai.jpg', quality=84)

# labos : carreaux blancs cliniques, filet vert à hauteur des yeux
i, d = neuf((150, 158, 160)); C = (214, 222, 224)
for x in range(4):
    for y in range(4): panneau(d, x * 128, y * 128, x * 128 + 128, y * 128 + 128, C if (x + y) % 2 else (204, 212, 216), joint=(150, 158, 160), g=1.5, boulons=False)
d.rectangle((0, 250 * K, N, 262 * K), fill=(40, 170, 120)); d.rectangle((0, 264 * K, N, 268 * K), fill=(30, 110, 84))
usure(i, 6).save(f'{OUT}/coque_labo.jpg', quality=84)

# quartiers : panneaux ivoire à filets dorés (le commandant imite un palais)
i, d = neuf((120, 104, 70)); C, C2 = (206, 196, 172), (196, 184, 158)
panneau(d, 0, 0, 512, 200, C, joint=(150, 122, 60), boulons=False); panneau(d, 0, 200, 256, 512, C2, joint=(150, 122, 60), boulons=False); panneau(d, 256, 200, 512, 512, C2, joint=(150, 122, 60), boulons=False)
for x0, y0, x1, y1 in ((30, 30, 482, 170), (34, 236, 222, 476), (290, 236, 478, 476)): d.rounded_rectangle((x0 * K, y0 * K, x1 * K, y1 * K), 10 * K, outline=(186, 150, 70), width=3 * K)
usure(i, 7).save(f'{OUT}/coque_ivoire.jpg', quality=84)

# noyau : graphite, fentes lumineuses rouges
i, d = neuf((20, 20, 24)); C, C2 = (62, 62, 70), (52, 52, 60)
panneau(d, 0, 0, 170, 512, C, joint=(20, 20, 24)); panneau(d, 170, 0, 342, 300, C2, joint=(20, 20, 24)); panneau(d, 170, 300, 342, 512, C, joint=(20, 20, 24)); panneau(d, 342, 0, 512, 512, C2, joint=(20, 20, 24))
for x in (80, 426): d.rounded_rectangle(((x - 5) * K, 60 * K, (x + 5) * K, 452 * K), 4 * K, fill=(150, 20, 16)); d.rounded_rectangle(((x - 2) * K, 70 * K, (x + 2) * K, 442 * K), 2 * K, fill=(255, 70, 50))
fentes(d, 196, 330, 316, 10, c=(24, 24, 28))
usure(i, 6).save(f'{OUT}/coque_noir.jpg', quality=84)

# sol du noyau : dalles sombres antidérapantes
i, d = neuf((16, 16, 20))
for x in range(4):
    for y in range(4):
        panneau(d, x * 128, y * 128, x * 128 + 128, y * 128 + 128, (58, 58, 64) if (x + y) % 2 else (50, 50, 56), joint=(18, 18, 22), g=3, boulons=False)
        for a in range(4):
            for b in range(4):
                cx, cy = x * 128 + 28 + a * 24, y * 128 + 28 + b * 24; s = 1 if (a + b) % 2 else -1
                d.line(((cx - 7) * K, (cy - 7 * s) * K, (cx + 7) * K, (cy + 7 * s) * K), fill=(78, 78, 86), width=3 * K)
usure(i, 6).save(f'{OUT}/coque_sol_noir.jpg', quality=82)

# plafond du noyau
i, d = neuf((18, 18, 22)); C = (54, 54, 62)
panneau(d, 0, 0, 256, 512, C, joint=(18, 18, 22)); panneau(d, 256, 0, 512, 256, C, joint=(18, 18, 22)); panneau(d, 256, 256, 512, 512, (46, 46, 54), joint=(18, 18, 22)); fentes(d, 300, 300, 468, 13, c=(20, 20, 24))
usure(i, 6).save(f'{OUT}/coque_plafond_noir.jpg', quality=82)

# portes : deux vantaux graphite, chevrons rouges
i, d = neuf((20, 20, 24))
for x0, x1 in ((0, 256), (256, 512)): panneau(d, x0, 0, x1, 512, (78, 76, 84), joint=(22, 22, 26), g=5)
for k in range(-2, 12): d.polygon([(p * K, q * K) for p, q in ((k * 56, 300), (k * 56 + 28, 300), (k * 56 + 52, 340), (k * 56 + 24, 340))], fill=(196, 40, 30))
d.rectangle((0, 292 * K, N, 299 * K), fill=(22, 22, 26)); d.rectangle((0, 341 * K, N, 348 * K), fill=(22, 22, 26))
for x0 in (70, 326): d.rounded_rectangle((x0 * K, 96 * K, (x0 + 116) * K, 200 * K), 16 * K, fill=(16, 16, 20)); d.rounded_rectangle(((x0 + 10) * K, 106 * K, (x0 + 106) * K, 190 * K), 12 * K, fill=(170, 60, 50))
d.rectangle((252 * K, 0, 260 * K, N), fill=(12, 12, 14))
usure(i, 6).save(f'{OUT}/coque_porte_noir.jpg', quality=84)
