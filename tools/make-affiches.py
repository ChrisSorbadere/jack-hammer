#!/usr/bin/env python3
# T79 — Affiches, panneaux et graffitis propres au métro (mt_*), au spatioport (sp_*) et communs aux lieux de travail (si_*).
# Dessins originaux (cairo). Usage : python3 tools/make-affiches.py   (pip install cairocffi pillow numpy ; polices Anton, Montserrat, Archivo Black)
# Écrit aussi l'accent de l'enseigne « SUPÉRETTE » (une seule fois, à partir de l'image d'origine : --enseigne source.webp).
import math, sys, random, zlib
import cairocffi as C, numpy as np
from PIL import Image, ImageFilter
W, H = 328, 512
OUT = 'assets/decor/'
pi = math.pi
def hexa(c, a=1): c = c.lstrip('#'); return tuple(int(c[i:i+2], 16) / 255 for i in (0, 2, 4)) + (a,)

class P:
    def __init__(s, w=W, h=H):
        s.w, s.h = w, h; s.s = C.ImageSurface(C.FORMAT_ARGB32, w, h); s.c = C.Context(s.s); s.c.set_line_cap(1); s.c.set_line_join(1)
    def col(s, c, a=1): s.c.set_source_rgba(*(hexa(c, a) if isinstance(c, str) else c))
    def fond(s, *cs):
        g = C.LinearGradient(0, 0, 0, s.h)
        for i, c in enumerate(cs): g.add_color_stop_rgba(i / max(1, len(cs) - 1), *hexa(c))
        s.c.set_source(g); s.c.paint()
    def rect(s, x, y, w, h, c, r=0, lw=0, a=1):
        k = s.c; k.new_path()
        if r:
            for cx, cy, t in ((x+w-r, y+r, -pi/2), (x+w-r, y+h-r, 0), (x+r, y+h-r, pi/2), (x+r, y+r, pi)): k.arc(cx, cy, r, t, t + pi/2)
            k.close_path()
        else: k.rectangle(x, y, w, h)
        s.fin(c, lw, a)
    def fin(s, c, lw=0, a=1):
        s.col(c, a)
        if lw: s.c.set_line_width(lw); s.c.stroke()
        else: s.c.fill()
    def rond(s, x, y, r, c, lw=0, a=1): s.c.new_path(); s.c.arc(x, y, r, 0, 2*pi); s.fin(c, lw, a)
    def boule(s, x, y, r, clair, sombre, dx=-.4, dy=-.4):
        g = C.RadialGradient(x+dx*r, y+dy*r, r*.1, x+dx*r*.4, y+dy*r*.4, r*1.35)
        g.add_color_stop_rgba(0, *hexa(clair)); g.add_color_stop_rgba(1, *hexa(sombre)); s.c.new_path(); s.c.arc(x, y, r, 0, 2*pi); s.c.set_source(g); s.c.fill()
    def poly(s, pts, c, lw=0, a=1, ferme=True):
        s.c.new_path(); [s.c.line_to(*p) for p in pts]
        if ferme: s.c.close_path()
        s.fin(c, lw, a)
    def ligne(s, pts, c, lw, a=1): s.poly(pts, c, lw, a, False)
    def txt(s, t, y, taille, c, police='Anton', x=None, maxw=None, gras=False, al='c', a=1):
        k = s.c; k.select_font_face(police, C.FONT_SLANT_NORMAL, C.FONT_WEIGHT_BOLD if gras else C.FONT_WEIGHT_NORMAL)
        maxw = maxw or s.w - 44; k.set_font_size(taille); e = k.text_extents(t)
        if e[2] > maxw: k.set_font_size(taille * maxw / e[2]); e = k.text_extents(t)
        x = s.w / 2 if x is None else x
        k.move_to(x - e[0] - (e[2] / 2 if al == 'c' else 0 if al == 'g' else e[2]), y); s.col(c, a); k.show_text(t)
    def m(s, t, y, taille, c, **o): s.txt(t, y, taille, c, 'Montserrat', gras=True, **o)
    def etoiles(s, n, y1, seed=1, c='#ffffff'):
        r = random.Random(seed)
        for _ in range(n): s.rond(r.uniform(8, s.w-8), r.uniform(8, y1), r.choice((.7, .9, 1.4)), c, a=r.uniform(.4, 1))
    def interdit(s, x, y, r, lw): s.rond(x, y, r, '#d3222a', lw); q = r * .707; s.ligne([(x-q, y-q), (x+q, y+q)], '#d3222a', lw)
    def image(s):
        a = np.ndarray((s.h, s.w, 4), np.uint8, s.s.get_data()).astype(np.uint16); al = np.maximum(a[..., 3:], 1)
        rgb = np.minimum(a[..., 2::-1] * 255 // al, 255); return Image.fromarray(np.dstack([rgb, a[..., 3:]]).astype(np.uint8), 'RGBA')

def bruit(w, h, pas, rng): return np.asarray(Image.fromarray(rng.integers(0, 255, (h // pas + 2, w // pas + 2), np.uint8)).resize((w, h), Image.BICUBIC), np.float32) / 255
def user(im, nom, metal=False):   # papier usé (bords rongés, plis, taches) ou tôle (éclats, coulures)
    rng = np.random.default_rng(zlib.crc32(nom.encode())); w, h = im.size; a = np.asarray(im, np.float32).copy()
    n = bruit(w, h, 60, rng) * .5 + bruit(w, h, 14, rng) * .3 + bruit(w, h, 3, rng) * .2
    a[..., :3] *= (.84 + .26 * n)[..., None]
    y, x = np.mgrid[0:h, 0:w]; bord = np.minimum(np.minimum(x, w-1-x), np.minimum(y, h-1-y))
    if metal:
        ro = np.clip((bruit(w, h, 22, rng) * .6 + bruit(w, h, 5, rng) * .4 - .66 - bord / 240) * 9, 0, .85)[..., None]
        a[..., :3] = a[..., :3] * (1 - ro) + np.array([92, 52, 30]) * ro
    else:
        a[..., :3] = a[..., :3] * .93 + np.array([235, 220, 185]) * .05
        for px in (rng.uniform(.3, .7) * h,): d = np.abs(y - px - 2 * np.sin(x / 40)); a[..., :3] += (np.exp(-d**2 / 2) * 26 - np.exp(-(d - 3)**2 / 6) * 16)[..., None]
        ec = np.clip((n - .3) * 5, 0, 1); a[..., :3] = np.where((bord < 5)[..., None], a[..., :3] * .5 + np.array([225, 212, 185]) * .5, a[..., :3])
        a[..., 3] *= np.clip(bord - (1.0 - ec) * 7 * bruit(w, h, 8, rng) + .6, 0, 1)
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')

A = {}
def affiche(nom, metal=False):
    def d(f): A[nom] = (f, metal); return f
    return d

# ---------- Métro ----------
@affiche('mt_lignes', True)
def _(p):
    p.fond('#f4f2ea', '#e9e6da'); p.rect(0, 0, W, 64, '#12306b'); p.txt('PLAN DU RÉSEAU', 47, 36, '#ffffff')
    L = [('#e23b2e', [(30, 120), (100, 120), (170, 190), (170, 320), (230, 380), (300, 380)]), ('#1f7fd1', [(30, 250), (120, 250), (210, 160), (300, 160)]),
         ('#2fa24b', [(60, 430), (60, 330), (120, 270), (250, 270), (300, 320)]), ('#f0a81c', [(110, 96), (110, 200), (230, 320), (230, 430)])]
    for c, pts in L:
        p.ligne(pts, c, 9)
        for i in range(len(pts)-1):
            for t in (.25, .75): p.rond(pts[i][0]+(pts[i+1][0]-pts[i][0])*t, pts[i][1]+(pts[i+1][1]-pts[i][1])*t, 3.4, '#ffffff')
    for q in ((110, 130), (170, 200), (170, 270), (110, 250), (230, 320), (230, 380)): p.rond(*q, 9, '#ffffff'); p.rond(*q, 9, '#1a1a1a', 3)
    for i, (c, _) in enumerate(L): p.rond(44+i*30, 474, 12, c); p.txt(str(i+1), 482, 20, '#ffffff', x=44+i*30)
    p.m('Trafic perturbé', 470, 15, '#12306b', x=232); p.m('depuis l’invasion', 488, 15, '#d3222a', x=232, maxw=150)
@affiche('mt_marche', True)
def _(p):
    p.fond('#ffd21f', '#f4bd0c'); p.rect(14, 14, W-28, H-28, '#141414', 14, 6)
    p.rect(20, 300, 128, 60, '#141414'); p.rect(196, 270, 112, 90, '#141414'); p.rect(196, 110, 10, 160, '#141414')
    p.rond(140, 118, 20, '#141414'); p.ligne([(136, 150), (128, 215)], '#141414', 28); p.ligne([(130, 220), (106, 290)], '#141414', 16)
    p.ligne([(130, 220), (164, 246), (176, 296)], '#141414', 16); p.ligne([(140, 160), (178, 190)], '#141414', 11); p.ligne([(130, 160), (100, 200)], '#141414', 11)
    p.poly([(172, 312), (160, 340), (184, 340)], '#d3222a'); p.txt('ATTENTION', 418, 52, '#141414'); p.txt('À LA MARCHE', 474, 50, '#141414')
@affiche('mt_rats')
def _(p):
    p.fond('#2f4a3c', '#17261f'); p.rond(164, 236, 122, '#e9d9a6')
    k = p.c; k.new_path(); k.move_to(70, 296); k.curve_to(60, 200, 160, 170, 205, 215); k.curve_to(240, 205, 268, 250, 274, 268); k.curve_to(262, 286, 236, 290, 222, 292); k.line_to(218, 306); k.line_to(90, 306); k.close_path(); p.fin('#1c1c1c')
    k.new_path(); k.move_to(76, 294); k.curve_to(20, 300, 30, 220, 62, 190); p.fin('#1c1c1c', 7)
    p.rond(208, 208, 17, '#1c1c1c'); p.rond(208, 208, 9, '#c98b86'); p.rond(240, 246, 5, '#ff4a2e'); p.rond(274, 268, 5, '#c98b86')
    p.poly([(196, 168), (190, 136), (205, 150), (216, 128), (227, 150), (242, 136), (236, 168)], '#f3b61f')
    p.txt('NE NOURRISSEZ PAS', 62, 40, '#f4ead0'); p.txt('LES RATS', 108, 50, '#f3b61f'); p.m('Ils ont déjà élu un roi.', 424, 20, '#f4ead0'); p.m('SERVICE D’HYGIÈNE DU MÉTRO', 474, 12, '#a9bfae')
@affiche('mt_ticket')
def _(p):
    p.fond('#e5482d', '#b92b1b'); k = p.c; k.save(); k.translate(164, 236); k.rotate(-.24)
    p.rect(-120, -58, 240, 116, '#000000', 10, a=.25); p.rect(-124, -64, 240, 116, '#f7efd8', 10); p.rect(-124, -30, 240, 20, '#5b3b25')
    p.txt('1 VOYAGE', 34, 40, '#1d2a4d', x=-30, maxw=150); p.rond(82, 20, 19, '#1d2a4d', 5); p.txt('M', 31, 28, '#1d2a4d', x=82); k.restore()
    p.txt('VALIDEZ !', 92, 76, '#ffffff'); p.txt('MÊME EN CAS D’INVASION', 408, 40, '#ffe7a8'); p.m('Amende : 60 crédits', 446, 19, '#ffffff'); p.m('Robots : plein tarif', 474, 19, '#ffffff')
@affiche('mt_tension', True)
def _(p):
    p.fond('#ffd21f', '#f0b90a'); p.poly([(164, 40), (306, 290), (22, 290)], '#141414', 14); p.poly([(180, 92), (128, 196), (162, 196), (144, 272), (208, 168), (172, 168), (196, 92)], '#141414')
    p.rect(0, 326, W, 106, '#141414'); p.txt('HAUTE TENSION', 398, 60, '#ffd21f'); p.m('DANGER DE MORT', 480, 28, '#b3141b')
@affiche('mt_musee')
def _(p):
    p.fond('#efe6d2', '#e2d5b8'); p.rond(130, 180, 96, '#c8502a'); p.rect(150, 110, 130, 190, '#22495a', a=.92); p.poly([(40, 330), (170, 120), (250, 330)], '#e0a32e', a=.9)
    p.rond(222, 170, 36, '#efe6d2'); p.rond(222, 170, 14, '#141414'); [p.ligne([(40, 346+i*9), (288, 346+i*9)], '#141414', 2.5) for i in range(3)]
    p.txt('L’ART DE LA ROUILLE', 58, 44, '#141414'); p.m('MUSÉE DE LA VILLE', 402, 23, '#141414'); p.m('Exposition prolongée', 440, 17, '#7a3a20'); p.m('faute de déménageurs', 462, 17, '#7a3a20')
@affiche('mt_objets')
def _(p):
    p.fond('#2a6fa8', '#174a78'); p.rect(24, 120, W-48, 230, '#f2ead6', 12)
    k = p.c; k.new_path(); k.arc(104, 214, 52, pi, 2*pi); k.close_path(); p.fin('#d3422e'); p.ligne([(104, 162), (104, 288)], '#2b2b2b', 6); k.new_path(); k.arc_negative(116, 288, 12, pi, 0); p.fin('#2b2b2b', 6)
    p.ligne([(206, 310), (206, 246), (254, 206), (244, 168)], '#77838c', 20); [p.rond(*q, 14, '#4a545c') for q in ((206, 246), (254, 206))]; p.ligne([(244, 168), (228, 146)], '#4a545c', 9); p.ligne([(244, 168), (262, 146)], '#4a545c', 9); p.rect(184, 304, 44, 16, '#4a545c', 4)
    p.txt('OBJETS TROUVÉS', 84, 54, '#ffffff'); p.m('Un parapluie, un bras.', 398, 21, '#ffffff'); p.m('Le bras bouge encore.', 426, 21, '#ffd36b'); p.m('Guichet ouvert de 9 h à 9 h 15', 474, 14, '#cfe2f1')
@affiche('mt_eau', True)
def _(p):
    p.fond('#f3f6f7', '#dfe6e8'); p.rect(0, 0, W, 14, '#1666a8'); k = p.c; k.new_path(); k.move_to(164, 92); k.curve_to(176, 140, 226, 176, 226, 226); k.arc(164, 226, 62, 0, pi); k.curve_to(102, 176, 152, 140, 164, 92); p.fin('#1f84cf')
    k.new_path(); k.arc(164, 226, 42, .5*pi, pi); p.fin('#bfe2f8', 8); p.interdit(164, 200, 128, 20); p.txt('EAU NON POTABLE', 408, 56, '#12222e'); p.m('Ni pour vous, ni pour eux', 452, 19, '#12222e')
@affiche('mt_jazz')
def _(p):
    p.fond('#1a1030', '#3b1440'); p.rond(164, 262, 128, '#0b0b0f'); [p.rond(164, 262, r, '#3a3a46', 1.3) for r in range(56, 124, 9)]
    for a0 in (-.9, 2.24): k = p.c; k.new_path(); k.move_to(164, 262); k.arc(164, 262, 124, a0, a0+.35); k.close_path(); p.fin('#ffffff', a=.14)
    p.rond(164, 262, 44, '#f0a81c'); p.rond(164, 262, 6, '#0b0b0f'); p.m('FACE B', 244, 12, '#1a1030'); p.ligne([(296, 130), (284, 250), (232, 290)], '#d9d9e2', 6); p.rond(296, 130, 12, '#d9d9e2')
    p.txt('MINUIT', 74, 66, '#f0a81c'); p.txt('SOUS TERRE', 118, 40, '#ffffff'); p.m('Jazz, tous les jeudis', 436, 22, '#ffffff'); p.m('Entrée libre pour les vivants', 468, 17, '#f0a81c')
@affiche('mt_voie', True)
def _(p):
    p.fond('#f7f7f3', '#e8e8e2'); p.rect(74, 82, 180, 210, '#2d3a48', 30); p.rect(92, 106, 144, 84, '#a9d2e6', 12); [p.rond(x, 246, 15, '#ffe27a') for x in (108, 220)]; p.rect(136, 236, 56, 20, '#d3222a', 5)
    p.rect(60, 300, 208, 8, '#555b60'); p.interdit(164, 196, 136, 18); p.txt('NE DESCENDEZ PAS', 398, 52, '#141414'); p.txt('SUR LA VOIE', 450, 48, '#d3222a'); p.m('Le métro, lui, ne s’excuse pas', 482, 14, '#444444')

# ---------- Spatioport ----------
def voyage(p, titre, l1, l2, c, bas): p.txt(titre, 88, 84, c); p.m(l1, 454, 20, bas); p.m(l2, 480, 16, bas)
@affiche('sp_lune')
def _(p):
    p.fond('#0b1230', '#26356b'); p.etoiles(80, 330, 2); p.boule(214, 170, 44, '#8fd0ff', '#123a7a'); p.boule(164, 640, 340, '#f3efe2', '#a49c88', 0, -.9)
    for x, y, r in ((80, 372, 24), (190, 344, 15), (260, 396, 30), (140, 420, 12)): p.c.save(); p.c.translate(x, y); p.c.scale(1, .36); p.rond(0, 0, r, '#8f8875'); p.rond(2, 5, r*.82, '#b9b19c'); p.c.restore()
    p.rect(92, 296, 6, 60, '#d9dce2'); p.poly([(98, 296), (142, 306), (98, 322)], '#e2482d'); voyage(p, 'LA LUNE', 'Un week-end léger', 'Six fois plus léger', '#ffffff', '#26304f')
@affiche('sp_mars')
def _(p):
    p.fond('#f0a35a', '#d9622f', '#8b2d1a'); p.rond(236, 152, 30, '#ffe9c0'); p.poly([(0, 300), (60, 210), (110, 262), (170, 190), (240, 280), (290, 236), (328, 290), (328, 420), (0, 420)], '#a83f22'); p.poly([(0, 350), (90, 300), (200, 348), (328, 306), (328, 512), (0, 512)], '#6f2314')
    for x, r in ((96, 34), (158, 24)): k = p.c; k.new_path(); k.arc(x, 352, r, pi, 2*pi); k.close_path(); p.fin('#ffd9a0', a=.95); k.new_path(); k.arc(x, 352, r, pi, 2*pi); p.fin('#5a1c10', 3); p.ligne([(x, 352-r), (x, 352)], '#5a1c10', 2)
    voyage(p, 'MARS', 'Du sable, sans la mer', 'Départs quotidiens, retours à l’étude', '#5a1c10', '#ffe3bd')
@affiche('sp_saturne')
def _(p):
    p.fond('#180f35', '#4a2466'); p.etoiles(110, 420, 5); k = p.c
    def ann(a, b):
        for r, c, l in ((150, '#e9c88a', 13), (131, '#b98a55', 9), (117, '#f4dfb0', 6)): k.save(); k.translate(164, 262); k.rotate(-.32); k.scale(1, .28); k.new_path(); k.arc(0, 0, r, a, b); k.restore(); p.fin(c, l*.62)
    ann(pi, 2*pi); p.boule(164, 262, 82, '#ffe3a6', '#a45f2e'); ann(0, pi); voyage(p, 'SATURNE', 'Chambres avec vue sur anneaux', 'Lunes de miel : au choix', '#ffd98c', '#ffffff')
@affiche('sp_europe')
def _(p):
    p.fond('#04243f', '#0d5a7a'); p.etoiles(50, 200, 8); p.boule(236, 176, 52, '#f1c79a', '#8a4a2a'); [p.ligne([(236-q, 176+d), (236+q, 176+d)], '#7a3f25', 4, .5) for d, q in ((-16, 48), (6, 50), (24, 44))]
    p.poly([(0, 280), (70, 262), (150, 284), (230, 258), (328, 282), (328, 330), (0, 330)], '#e8f6fb'); p.rect(0, 324, W, 188, '#0e7fa3'); [p.ligne([(x, 328), (x+18, 360), (x+6, 392)], '#bfeaf5', 3, .8) for x in (40, 130, 250)]
    p.ligne([(120, 402), (176, 392)], '#ffb04a', 14); p.rond(192, 388, 10, '#ffe0c2'); p.ligne([(172, 394), (204, 412)], '#ffe0c2', 6); p.ligne([(120, 402), (92, 412)], '#ffe0c2', 7); voyage(p, 'EUROPE', 'Baignade sous 20 km de glace', 'Lune de Jupiter. Prévoir un pull.', '#e8f6fb', '#ffffff')
@affiche('sp_departs', True)
def _(p):
    p.fond('#17191d', '#0d0e11'); p.rect(0, 0, W, 66, '#f3b61f'); p.txt('DÉPARTS', 50, 46, '#17191d')
    for i, (h, d, e, c) in enumerate((('08:15', 'LUNE', 'ANNULÉ', '#ff5a45'), ('09:40', 'MARS', 'ANNULÉ', '#ff5a45'), ('11:05', 'TITAN', 'RETARDÉ', '#ffc53a'), ('12:30', 'CÉRÈS', 'ANNULÉ', '#ff5a45'), ('14:00', 'ORBITE', 'DÉTRUIT', '#ff5a45'), ('16:20', 'LUNE', 'RETARDÉ', '#ffc53a'), ('18:45', 'EUROPE', 'BON COURAGE', '#7fe08a'))):
        y = 84 + i * 56; p.rect(12, y, W-24, 44, '#24272d', 4); p.ligne([(12, y+22), (W-12, y+22)], '#0d0e11', 1.5); p.txt(h, y+32, 24, '#ffffff', x=22, al='g'); p.txt(d, y+32, 24, '#f3b61f', x=92, al='g', maxw=90); p.txt(e, y+32, 22, c, x=W-22, al='d', maxw=112)
    p.m('Merci de votre patience', 494, 14, '#8b919b')
@affiche('sp_bagages', True)
def _(p):
    p.fond('#f5f7f8', '#e1e6ea'); p.rect(0, 0, W, 72, '#0d4f8b'); p.txt('BAGAGES', 54, 50, '#ffffff'); p.rect(94, 128, 140, 180, '#e2762d', 16); [p.rect(x, 128, 10, 180, '#a94f17') for x in (120, 198)]; p.rect(136, 98, 56, 34, '#444b52', 8, 9); p.rect(140, 196, 48, 32, '#ffffff', 4); p.m('23 kg', 217, 14, '#141414')
    for x, f in ((66, 0), (164, 1), (262, 2)):
        if f == 0: p.rond(x, 376, 15, '#2b2b2b'); p.ligne([(x+8, 362), (x+18, 350)], '#2b2b2b', 4)
        if f == 1: p.rect(x-18, 364, 36, 26, '#2b2b2b', 5); [p.rond(x+q, 376, 3.5, '#ff4a2e') for q in (-8, 8)]; p.ligne([(x, 364), (x, 352)], '#2b2b2b', 3)
        if f == 2: p.ligne([(x-14, 386), (x+14, 362)], '#2b2b2b', 9); p.ligne([(x-6, 384), (x-2, 392)], '#2b2b2b', 7)
        p.interdit(x, 374, 34, 7)
    p.m('Ni bombe, ni robot, ni fusil', 446, 19, '#141414'); p.m('Surtout pas dans cet ordre', 474, 16, '#0d4f8b')
@affiche('sp_casque', True)
def _(p):
    p.fond('#1868b0', '#0f4d88'); p.boule(164, 196, 116, '#ffffff', '#b9c6d2'); p.rect(80, 146, 168, 110, '#101a2a', 48); p.c.save(); p.c.new_path(); p.c.arc(140, 200, 52, 3.4, 4.5); p.fin('#7fc4ff', 9); p.c.restore(); p.rect(84, 300, 160, 24, '#d5dee6', 10); p.rect(40, 176, 22, 50, '#e2482d', 8); p.rect(266, 176, 22, 50, '#e2482d', 8)
    p.txt('CASQUE', 404, 70, '#ffffff'); p.txt('OBLIGATOIRE', 458, 48, '#ffd21f'); p.m('Le vide ne prévient pas', 488, 15, '#ffffff')
@affiche('sp_decollage', True)
def _(p):
    p.fond('#ff8a1f', '#f06a0c'); k = p.c; k.save(); k.rectangle(0, 0, W, 34); k.rectangle(0, H-34, W, 34); k.clip(); [p.poly([(x, 0), (x+24, 0), (x-H+24, H), (x-H, H)], '#141414') for x in range(0, W+H+50, 48)]; k.restore()
    k.new_path(); k.move_to(164, 66); k.curve_to(216, 130, 206, 220, 200, 262); k.line_to(128, 262); k.curve_to(122, 220, 112, 130, 164, 66); p.fin('#ffffff'); p.rond(164, 160, 19, '#1868b0'); p.rond(164, 160, 19, '#141414', 5)
    p.poly([(126, 200), (92, 278), (128, 262)], '#d3222a'); p.poly([(202, 200), (236, 278), (200, 262)], '#d3222a'); p.poly([(136, 268), (164, 350), (192, 268)], '#ffe27a'); p.poly([(148, 268), (164, 316), (180, 268)], '#ffffff')
    p.txt('ZONE DE TIR', 408, 58, '#141414'); p.m('Restez derrière la ligne.', 438, 18, '#141414'); p.m('Loin derrière.', 462, 18, '#141414')
@affiche('sp_equipage')
def _(p):
    p.fond('#f3e6c8', '#e2c48c'); [p.poly([(164, 236), (164+500*math.cos(a), 236+500*math.sin(a)), (164+500*math.cos(a+.13), 236+500*math.sin(a+.13))], '#d8572e', a=.85) for a in np.arange(0, 2*pi, .262)]
    p.rond(164, 236, 92, '#14304f'); p.rond(164, 236, 92, '#f3e6c8', 6)
    for s in (-1, 1): [p.poly([(164+s*20, 222+i*13), (164+s*(118-i*18), 200+i*15), (164+s*(108-i*18), 212+i*15), (164+s*20, 232+i*13)], '#f3b61f') for i in range(4)]
    p.boule(164, 236, 30, '#8fd0ff', '#1b5a9a'); p.rect(0, 26, W, 72, '#14304f'); p.txt('ON RECRUTE', 84, 60, '#f3e6c8'); p.rect(0, 392, W, 120, '#14304f'); p.m('PILOTES, MÉCANICIENS', 428, 21, '#ffffff'); p.m('Expérience exigée,', 456, 17, '#f3b61f'); p.m('survie appréciée', 478, 17, '#f3b61f')
@affiche('sp_douane')
def _(p):
    p.fond('#26483f', '#142c26'); k = p.c; k.save(); k.translate(164, 236); k.rotate(-.12); p.rect(-92, -120, 184, 236, '#7a1f2b', 12); p.rect(-92, -120, 184, 236, '#d9b35a', 12, 3); p.rond(0, -22, 48, '#d9b35a', 4); [p.ligne([(-48, -22+d), (48, -22+d)], '#d9b35a', 2, .8) if d == 0 else p.ligne([(-40, -22+d), (40, -22+d)], '#d9b35a', 2, .8) for d in (-24, 0, 24)]
    k.save(); k.translate(0, -22); k.scale(.45, 1); p.rond(0, 0, 48, '#d9b35a', 3); k.restore(); p.txt('PASSEPORT', 74, 32, '#d9b35a', x=0); k.restore()
    k.save(); k.translate(212, 316); k.rotate(-.3); p.rect(-74, -26, 148, 52, '#ff5a45', 6, 5); p.txt('REFUSÉ', 15, 38, '#ff5a45', x=0); k.restore()
    p.txt('RIEN À DÉCLARER ?', 76, 48, '#ffffff'); p.m('Bruits de ventilateur dans la valise', 432, 17, '#ffffff'); p.m('ne sont pas une réponse.', 456, 17, '#ffd36b')
@affiche('sp_hotel')
def _(p):
    p.fond('#07283a', '#0f6a78', '#f3b27a'); p.etoiles(50, 200, 11); k = p.c; k.save(); k.translate(164, 232); k.rotate(-.25)
    k.save(); k.scale(1, .42); p.rond(0, 0, 122, '#eef3f5', 26); [p.rond(122*math.cos(a), 122*math.sin(a), 5, '#ffb04a') for a in np.arange(0, 6.28, .3)]; k.restore()
    p.ligne([(-118, 0), (118, 0)], '#c5d0d6', 7); p.ligne([(0, -50), (0, 50)], '#c5d0d6', 7); p.boule(0, 0, 32, '#ffffff', '#8b9aa3'); p.rect(-8, -92, 16, 64, '#e2482d', 6); k.restore()
    p.c.new_path(); p.c.arc(164, 830, 440, 0, 2*pi); p.fin('#123c52'); p.txt('HÔTEL ORBITE', 76, 58, '#ffffff'); p.m('Petit déjeuner en apesanteur', 452, 18, '#ffffff'); p.m('Rattrapez-le vous-même', 478, 16, '#ffd36b')

# ---------- Lieux de travail ----------
def consigne(p, c, titre, lignes, pic):
    p.fond('#fbfbf8', '#ecece6'); p.rect(0, 0, W, 76, c); p.txt(titre, 56, 46, '#ffffff'); pic(p)
    for i, l in enumerate(lignes): y = 344 + i*38; p.rond(38, y-6, 13, c); p.txt(str(i+1), y+1, 18, '#ffffff', x=38); p.m(l, y, 17, '#1b1b1b', x=62, al='g', maxw=248)
@affiche('si_incendie', True)
def _(p):
    def pic(p):
        k = p.c; p.rect(74, 96, 180, 200, '#c8161d', 10)
        for s, c in ((1, '#ffffff'), (.5, '#c8161d')): k.save(); k.translate(164, 280); k.scale(s, s); k.new_path(); k.move_to(0, 0); k.curve_to(-80, -6, -64, -80, -26, -108); k.curve_to(-20, -80, -8, -84, -6, -164); k.curve_to(50, -130, 84, -20, 0, 0); k.restore(); p.fin(c)
    consigne(p, '#c8161d', 'EN CAS D’INCENDIE', ['Gardez votre calme', 'Donnez l’alerte', 'N’accusez pas le robot', 'Accusez le robot'], pic)
@affiche('si_secours', True)
def _(p):
    consigne(p, '#0f8a4a', 'PREMIERS SECOURS', ['Protégez la victime', 'Appelez les secours', 'Rappelez les secours', 'Débrouillez-vous'], lambda p: (p.rect(74, 96, 180, 200, '#0f8a4a', 10), p.rect(142, 120, 44, 152, '#ffffff'), p.rect(88, 174, 152, 44, '#ffffff')))
@affiche('si_machine', True)
def _(p):
    p.fond('#ffd21f', '#f0b90a'); k = p.c
    def roue(x, y, r, n, c):
        p.poly([(x+(r if (i % 4) < 2 else r*.78)*math.cos(i*pi/(2*n)), y+(r if (i % 4) < 2 else r*.78)*math.sin(i*pi/(2*n))) for i in range(4*n)], c); p.rond(x, y, r*.34, '#ffd21f')
    roue(126, 160, 92, 10, '#141414'); roue(238, 262, 62, 8, '#141414'); p.rect(0, 346, W, 84, '#d3222a'); p.txt('NE PAS TOUCHER', 406, 54, '#ffffff'); p.m('Machine en marche', 462, 22, '#141414'); p.m('même quand elle dort', 486, 16, '#141414')
@affiche('si_gants', True)
def _(p):
    p.fond('#1868b0', '#115592'); p.rond(164, 184, 132, '#ffffff', 8); k = p.c
    p.rect(118, 172, 92, 84, '#ffffff', 16); [p.ligne([(x, 180), (x, y)], '#ffffff', 19) for x, y in ((128, 116), (152, 98), (176, 100), (200, 116))]; p.ligne([(122, 226), (88, 178)], '#ffffff', 21); p.rect(122, 264, 84, 24, '#ffffff', 5)
    p.txt('GANTS OBLIGATOIRES', 392, 60, '#ffffff'); p.m('Comptez vos doigts', 436, 22, '#ffd21f'); p.m('en fin de service', 464, 22, '#ffd21f')

# ---------- Graffitis ----------
GRAF = { 'mt_graf1': (['SCRAP METAL'], ('#ffe13a', '#ff5a1f'), '#2bd4ff', 1024, 340), 'mt_graf2': (['RUST IN', 'PEACE'], ('#9dff4a', '#0fae7a'), '#ff3aa0', 590, 512),
  'mt_graf3': (['HUMANS ONLY'], ('#6fe3ff', '#2a62ff'), '#ff8a1f', 1024, 340), 'mt_graf4': (['UNPLUG', 'THEM ALL'], ('#ff8ad0', '#d4208a'), '#ffe13a', 590, 512),
  'sp_graf1': (['EARTH FIRST'], ('#7dff8a', '#12a0c8'), '#ff5a3a', 1024, 340), 'sp_graf2': (['BEEP', 'THIS !'], ('#ffd84a', '#ff3a5a'), '#4ad8ff', 590, 512),
  'sp_graf3': (['BOLTS OFF'], ('#ff9a3a', '#e01f4a'), '#7dff4a', 1024, 340), 'sp_graf4': (['GO BACK', 'TO MARS'], ('#c58aff', '#4a2aff'), '#ffb01f', 590, 512),
  'sp_graf5': (['NO TIN CANS'], ('#ffe13a', '#1fae5a'), '#ff4ab0', 1024, 340), 'sp_graf6': (['STAY', 'HUMAN'], ('#ffffff', '#ff8a1f'), '#8a4aff', 590, 512) }
def graffiti(nom):
    mots, (c1, c2), halo, w, h = GRAF[nom]; r = random.Random(nom); p = P(w, h); k = p.c
    k.select_font_face('Archivo Black'); lh = h * (.62 if len(mots) == 1 else .37); lettres = []
    for li, mot in enumerate(mots):
        k.set_font_size(100); adv = [k.text_extents(ch)[4] * .9 if ch != ' ' else 26 for ch in mot]; ech = (w - 110) / sum(adv); ty = min(lh / 74 * 100, ech * 100 * 1.75); x = 55; yb = h * (.5 if len(mots) == 1 else .31 + li * .4) + ty * .36
        for i, (ch, a) in enumerate(zip(mot, adv)):
            if ch != ' ': k.save(); k.translate(x, yb + r.uniform(-9, 9) + 8*math.sin(i*1.1)); k.rotate(r.uniform(-.09, .09)); k.scale(ech, ty / 100); k.new_path(); k.move_to(0, 0); k.text_path(ch); k.restore(); lettres.append(k.copy_path())
            x += a * ech
    def tous(c, lw, dx=0, dy=0, a=1):
        for l in lettres: k.save(); k.translate(dx, dy); k.new_path(); k.append_path(l); k.restore(); p.fin(c, lw, a)
    flou = P(w, h); flou.c.set_line_join(1)
    for l in lettres: flou.c.append_path(l); flou.fin(halo, 52)
    im = flou.image().filter(ImageFilter.GaussianBlur(9))
    for _ in range(70):   # éclaboussures et coulures
        a, x, y = r.random(), r.uniform(20, w-20), r.uniform(16, h-16); p.rond(x, y, r.uniform(1, 5) if a < .85 else r.uniform(6, 10), r.choice((halo, c1, c2)), a=.85)
    for _ in range(9): x, y = r.uniform(70, w-70), h * .74; L = r.uniform(.05, .22) * h; p.ligne([(x, y), (x, y+L)], r.choice((halo, c2)), r.uniform(3, 6)); p.rond(x, y+L, 4, halo)
    tous('#101018', 30, 7, 8); tous('#101018', 24); tous('#ffffff', 11)
    g = C.LinearGradient(0, h*.12, 0, h*.88); g.add_color_stop_rgba(0, *hexa(c1)); g.add_color_stop_rgba(1, *hexa(c2))
    for l in lettres: k.new_path(); k.append_path(l); k.set_source(g); k.fill_preserve(); k.save(); k.clip(); k.append_path(l); k.translate(-4, -5); p.fin('#ffffff', 3.5, .55); k.restore()
    im.alpha_composite(p.image()); a = np.asarray(im, np.float32).copy(); rng = np.random.default_rng(zlib.crc32(nom.encode()))
    a[..., 3] *= np.clip(.55 + bruit(w, h, 6, rng) * .5 + bruit(w, h, 40, rng) * .35, 0, 1); return Image.fromarray(a.astype(np.uint8), 'RGBA')

def enseigne(src):   # accent aigu de SUPÉRETTE : la ligne de lettres est un peu tassée vers le bas pour lui faire de la place
    im = Image.open(src).convert('RGBA'); a = np.asarray(im, np.float32); y = np.arange(a.shape[0], dtype=np.float32)
    s = np.interp(y, [0, 14, 44, 142, 275], [0, 14, 24, 142, 275]); i = np.floor(s).astype(int); f = (s - i)[:, None, None]; b = a[i] * (1-f) + a[np.minimum(i+1, a.shape[0]-1)] * f
    def trait(lw, flou, c):
        p = P(*im.size); p.ligne([(409, 35), (436, 22)], c, lw); return np.asarray(p.image().filter(ImageFilter.GaussianBlur(flou)), np.float32)
    for lw, fl, c, q in ((20, 8, '#ff7a10', .75), (9, 1.6, '#ffa02a', 1), (4.5, .8, '#fff2b8', 1)): t = trait(lw, fl, c); al = t[..., 3:] / 255 * q; b[..., :3] = b[..., :3] * (1-al) + t[..., :3] * al
    Image.fromarray(np.clip(b, 0, 255).astype(np.uint8), 'RGBA').save(OUT + 'ens_superette3.webp', quality=88)

if __name__ == '__main__':
    if '--enseigne' in sys.argv: enseigne(sys.argv[-1]); sys.exit()
    for nom, (f, metal) in A.items(): p = P(); f(p); user(p.image(), nom, metal).save(OUT + nom + '.webp', quality=84)
    for nom in GRAF: graffiti(nom).save(OUT + nom + '.webp', quality=84)
