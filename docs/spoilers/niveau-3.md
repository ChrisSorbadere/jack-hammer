# ⚠️ SPOILERS — Niveau 3 : « Spatioport »

**Chris : n'ouvre pas ce fichier si tu veux découvrir le niveau en jouant.** Il sert uniquement au débogage.

Fichier : `js/levels/niveau-3.js` (id `spatioport`). Tester : `?test&god&level=spatioport`. Tests : `tests/niveau3.test.js` (accessibilité pas à pas),
`tests/t18-niveau3.spec.js` (parcours complet dans le navigateur, mesure des images/s).
Grille 80 × 60 cases de 2 m (160 × 120 m). i = colonne (x = 2i + 1 au centre), j = ligne (z = 2j + 1). Nord = haut (j petit).
Tout est couvert (hangars de 10 m, pas de tir sous verrière de 16 m) : le jetpack ne permet aucun survol.

## Zones
| Zone | Cases | Thème | Ambiance |
|---|---|---|---|
| `hangars` | sud-ouest : hangar A i 3-18 j 43-56, hangar B i 22-38 j 43-55, couloir de service j 40-41, pièces au nord (j 33-38) | tôle bleue, béton de hangar | hangar, écho « hall » |
| `controle` | nord-ouest : hall des départs i 13-44 j 13-29 (9 m), restaurant, cuisine, toilettes, boutique, pied de la tour, vigie (sol 12 m) | crépi beige, terrazzo, marbre | controle, « hall » |
| `entrepots` | sud-est : couloir des bagages i 40-42 j 30-35, entrepôt i 41-62 j 36-50 (mezzanine 3,2 m), douanes, chambre froide, salle de pause | tôle ondulée, dalles de béton | parking, écho « parking » |
| `quais` | nord-est : passerelle télescopique, salle d'embarquement, dépôt de carburant (sol toxique), pas de tir i 49-77 j 4-14, sas de la navette | tôles rivetées | vaisseau, « hall » |

## Lieux de vie
- Hangars : bar des pilotes (comptoir, tabourets, table, frigo, flipper, enceinte « boîte à musique », néon, miroir de bar), vestiaire des mécanos
  (casiers, lavabos, douche, banc, **miroir**), atelier (établi, générateur, casiers).
- Terminal : hall (comptoirs d'enregistrement avec écrans, bancs, 2 distributeurs, borne d'arcade, pince à peluches, fontaine), restaurant
  (comptoir, 4 tables rondes), cuisine (machine à café utilisable), toilettes (**miroir**, WC, lavabos), boutique hors taxes, vigie (3 pupitres, radar).
- Entrepôts : bureau des douanes (2 bureaux, casiers, scanner), salle de pause (frigo, distributeur, table, machine à café), chambre froide.
- Quais : salle d'embarquement (rangées de sièges, distributeur, comptoir, télé), dépôt de carburant (cuves).

## Solution (chemin obligatoire)
1. **Départ** dans le hangar A (case 6,53), regard vers le nord. Le portail du terminal (i 36-38, j 30-31, au bout du couloir de service, côté est)
   est fermé. Deux interrupteurs l'ouvrent, dans n'importe quel ordre :
   - `grue` : au bout sud de la **passerelle de la grue** (4 m de haut, côté est du hangar B), à laquelle on monte par la **nacelle**
     (ascenseur libre, case 37-38,44 : E dessus). Effet : **surcharge**, panne de courant de 6 s dans les hangars + 3 robots surgissent.
   - `atelier` : dans l'**atelier** (nord-ouest, porte i 6, j 39), dont la porte est **temporisée (8 s)** : son interrupteur est sur le mur ouest
     du hangar A (x 6, z 101). Courir ensuite par l'ouverture nord-ouest du hangar et le couloir. Un interrupteur dans l'atelier rouvre la porte.
     **Marteau-piqueur** dans l'atelier.
2. **Terminal** : en entrant dans le hall, embuscade (3 robots près des comptoirs) ; escouade avec chef (mech), tireurs, bouclier, réparateur.
   La **porte jaune** (ouest du hall, i 11, j 13) mène au pied de la tour. Un îlot central (panneaux des départs) coupe le hall. Le restaurant, la cuisine, les toilettes et la boutique sont libres.
3. **Couloir des bagages** (sud-est du hall, i 40-42) → **entrepôt**. En y entrant : **éboulement** du couloir (cases 40-42,31) derrière Jack,
   et embuscade dans les rayonnages. Deux rangées de rayonnages grillagés (j 40 et j 44) découpent l'entrepôt en allées. Escouade du fret avec chef (mech).
   - **Mezzanine** (sud-ouest de l'entrepôt, 3,2 m) par le **monte-charge** (case 47,50) : **plan du secteur**, mines laser, gilet.
   - Lance-roquettes au sud-est de l'entrepôt.
   - Interrupteur `rideau` (mur ouest, z 87) → le **rideau du fret** (i 39-40, j 40-41) rouvre le chemin vers le couloir des hangars (retour).
4. **Bureau des douanes** (porte est de l'entrepôt) : **bottes étanches**, **vision nocturne** ; interrupteur `douane` (mur est) → la **chambre froide** s'ouvre.
5. **Chambre froide** (porte i 63, j 48) : en entrant, **panne de 9 s** dans les entrepôts + 3 robots ; un écraseur l'attend.
   **Carte jaune** au fond (case 73,54) ; la prendre → 2 kamikazes.
6. Retour par le rideau du fret → hangars → terminal. **Porte jaune** → pied de la tour → **ascenseur** (case 6-7, 9-10, E dessus) → **vigie** (12 m) :
   escouade avec chef ; interrupteur `tour` (mur nord) → la **porte d'embarquement** (est du hall, i 46, j 20-22) s'ouvre.
7. **Passerelle télescopique** → **salle d'embarquement** : escouade avec chef (mech), réparateur ; 1 s après l'entrée, deux araignées arrivent
   par la passerelle (dans le dos).
8. **Dépôt de carburant** (porte est de la salle, i 67) : sol **toxique** (bottes obligatoires, données aux douanes) ; un robot lourd.
   **Carte rouge** au fond (case 76,28) ; la prendre → 3 kamikazes.
9. **Porte rouge** (nord de la salle, i 61-62, j 15) → **pas de tir = arène** : les portes se verrouillent ; 3 vagues : tireurs, marcheurs,
   araignées ; boucliers, réparateur, drone, kamikazes ; **mini-boss `bossMech` « Mech de combat »** (900 PV) + 2 mechs.
   **Tourelle** sur le poste de tir surélevé (coin nord-est, **échelle** x 151, z 14).
   Arène nettoyée → le **sas de la navette** (i 62-64, j 3) s'ouvre → **sortie** (i 61-65, j 1-2).

## Secrets (7)
1. **Faux mur** dans le mur est du bar des pilotes (case 20,35) → réserve du contrebandier (leurre holographique, gilet, roquettes).
2. **Tôle fissurée** (roquette ou marteau-piqueur) au sud du hangar B (case 30,56) → épave murée (stimulant, trousse, cellules du réducteur).
3. **Conduit bas** dans le mur est de la réserve de la boutique (cases 7-8,18) → cachette du bagagiste (lance-roquettes, trousse).
4. **Mur coulissant** (E) dans le mur est des toilettes du terminal (case 36,8) → local technique (gilet, roquettes, trousse).
5. **Interrupteur caché** sur le mur ouest de la vigie (x 10,25, z 11) → **armurerie** de la tour (**rayon réducteur**, cellules, gilet).
6. **Cible cachée à abattre** tout en haut du mur nord de l'entrepôt (x 117, y 6,6 m) → allume un **téléporteur** dans le bureau des douanes
   (case 69,41) → **salle des saisies** (pièce fermée i 74-77 j 36-42 : trousse, roquettes, gilet, grenades) ; retour par le même plot.
7. **Mur coulissant** (E) au sud de la salle d'embarquement (case 59,27) → salon VIP (canapé, boîte à musique, trousse, gilet, roquettes, charges).

## Objectif facultatif (bonus `group` `eclaireurs`)
« Abattre les cinq drones éclaireurs du spatioport » : 5 drones armés `cyberDrone` visibles dans toutes les difficultés :
hangar A (5,48), hall (22,22), entrepôt (50,40), salle d'embarquement (65,18), dépôt de carburant (72,25).

## Robots
Robots Quaternius (T56) mêlés aux anciens. Escouades avec chef : `hall`, `vigie`, `fret`, `embarquement` (+ vagues 2 et 3 de l'arène).
Groupes cachés : `surcharge`, `comptoirs`, `rayonnages`, `froid`, `givre`, `renforts`, `carburant`, `tir1-3`.

## Performance (rendu logiciel, 19/12)
- Pire vue 54 à 63 % de la rue d'essai (hall vu depuis la porte d'embarquement, salle d'embarquement) ; niveaux 1 et 2 : 64-66 % le même jour.
- Leviers déjà utilisés : moins de robots animés Quaternius dans les grandes salles (le rendu des robots à squelette coûte cher),
  rayonnages en murs pleins (masquent l'entrepôt), îlot central du hall, brouillard plus proche (52 m).

## Réglages
- `par` : 20 min (à ajuster selon les parties de Chris).
- Pannes : hangars 6 s (grue), entrepôts 9 s (chambre froide). Porte de l'atelier : 8 s.
- Avec le jetpack des niveaux précédents, on peut monter à la passerelle de la grue, à la mezzanine ou au poste de tir sans nacelle,
  monte-charge ni échelle : toléré (aucune énigme n'en dépend vraiment).
