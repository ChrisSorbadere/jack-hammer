# ⚠️ SPOILERS — Niveau secret 1 : « Entrepôt clandestin »

**Chris : n'ouvre pas ce fichier si tu veux découvrir le niveau en jouant.** Il sert uniquement au débogage.

Fichier : `js/levels/secret-1.js` (id `entrepot-secret`, `secret: true`, `after: 'centre-ville'`). Tester : `?test&god&level=entrepot-secret`.
Grille 28 × 22 cases de 2 m. i = colonne (x = 2i + 1), j = ligne (z = 2j + 1).

## Comment on y arrive
Niveau 1 : la réserve de la cabane du toit sud-ouest (secret n° 6, mur fissuré à la roquette) contient une trappe (case 50,34, légende `¤`,
`exit: 'entrepot-secret'`). Après l'entrepôt, la campagne reprend après le niveau 1 (returnAfter).

## Solution
1. Quai d'arrivée (i 1-4, j 1-5). Porte est → salle du bassin ; porte sud → bureau des contrebandiers (distributeur, borne d'arcade, fontaine, plan du secteur).
2. Salle du bassin (i 6-15, j 1-7), bassin de 2,4 m (i 8-13, j 3-6). Porte est (`entree-entrepot`, case 16,4) → entrepôt.
3. Entrepôt = arène (i 17-26, j 5-17) : les deux portes se verrouillent, 3 vagues (v1 : 2 soldats + 2 mini-araignées ; v2 : escouade de 2 boucliers avec chef, réparateur, 2 kamikazes ; v3 : mini-boss boss1 bleuté 600 PV + 2 soldats).
   Mezzanine (i 22-26, j 2-4, 3,2 m) par l'échelle (x 47, z 10) : **tourelle** (x 49, z 8,9) tournée vers l'arène.
4. Arène nettoyée → porte de sortie (`sortie-entrepot`, case 21,18) → sortie (i 20-22, j 19-20).

## Secrets (3)
1. **Faux mur** au fond du bureau (case 2,13) → réserve (gilet, canon cryogénique, roquettes).
2. **Passage sous l'eau** : au fond du bassin, côté sud (i 11, j 7-9, plafond sous la surface) → petite cuve (11,10) → grotte (medkit, stimulant, mines). Retour par le même chemin (15 s d'air).
3. La cuve et la grotte sont deux lettres (q, g) : elles comptent comme deux secrets (3 au total avec la réserve).

Objectif facultatif : faire sauter les 4 caisses explosives de l'entrepôt. Temps de référence : 6 min.
Vérifications : tests/moments.test.js (accessibilité à la nage, sortie secrète du niveau 1).
