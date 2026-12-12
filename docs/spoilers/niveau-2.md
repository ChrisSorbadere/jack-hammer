# ⚠️ SPOILERS — Niveau 2 : « Métro et souterrains »

**Chris : n'ouvre pas ce fichier si tu veux découvrir le niveau en jouant.** Il sert uniquement au débogage.

Fichier : `js/levels/niveau-2.js` (id `metro`). Tester : `?test&god&level=metro`. Tests : `tests/niveau2.test.js` (accessibilité pas à pas),
`tests/t17-niveau2.spec.js` (parcours complet dans le navigateur, mesure des images/s).
Grille 76 × 56 cases de 2 m (152 × 112 m). i = colonne (x = 2i + 1 au centre), j = ligne (z = 2j + 1). Nord = haut (j petit).
Tout est sous terre : chaque case a un plafond (le jetpack ne permet aucun survol).

## Zones
| Zone | Cases | Thème | Ambiance |
|---|---|---|---|
| `station` | sud-ouest et sud : salle des billets i 2-21 j 45-53 (sol 0), commerces, quais i 32-57 j 34-43 (sol -3,2, voies -4,4) | faïence beige, damier, piliers de marbre | metro, écho « hall » |
| `rame` | i 36-50, j 30-31 (sol -3,2) | voiture de métro : les parois défilent pendant le trajet | metro |
| `tunnels` | est : station fantôme i 52-63 j 24-31, tunnel nord-sud i 65-66 j 2-53, dépôt, aiguillage | béton sale, ballast, dans le noir au début | tunnel, salle inquiétante |
| `egouts` | centre-nord : vestiaire, pompage, collecteur (banquettes j 15-16 et 19-20, eau j 17-18), bassin toxique i 28-37 j 3-10 | brique moussue, eau, vase toxique | egouts, inquiétante |
| `centrale` | nord-ouest : couloirs, cantine, refroidissement, contrôle, salle des turbines i 2-15 j 2-20 (sol -6, 10 m de haut) | tôle verte rouillée | centrale, écho « hall » |

## Lieux de vie
- Station : café-bar « Le Terminus » (comptoir, tabourets, tables, frigo utilisable, enceinte « boîte à musique », néon, miroir de bar, fléchettes),
  toilettes (WC, lavabos, **miroir**), guichet (2 postes, écrans), relais presse-supérette (rayonnages, caisse, congélateurs, chariot),
  réserve, poste de manœuvre ; distributeurs (salle des billets, quai sud), fontaine sur le quai sud, pince à peluches.
- Tunnels : salle de repos des agents (canapé, télé, table, frigo, évier, distributeur), poste d'aiguillage (pupitres, écrans), dépôt (machines, camion plateau).
- Égouts : vestiaire des égoutiers (casiers, banc, lavabo, lave-linge, table), station de pompage (machines).
- Centrale : cantine (tables, distributeur, frigo, cuisinière, évier, fontaine), salle de contrôle (3 pupitres), refroidissement, salle des turbines.

## Solution (chemin obligatoire)
1. **Départ** dans la salle des billets (case 3,49), regard vers l'est. La grille des quais (i 32, j 52-53), au bout du couloir de correspondance
   (sortie est de la salle, en bas), est fermée. Le guichet (porte au nord-est de la salle) est fermé « de l'intérieur ».
2. **Relais presse** (porte est de la salle) : 3 mini-araignées surgissent. Au fond du relais, la **réserve** (porte nord) : dans son mur ouest,
   un **conduit bas** (case 22,41) mène en rampant au **guichet**. Interrupteur `guichet` (mur ouest) → la grille des quais se lève.
   Un interrupteur près de la porte du guichet la rouvre pour ressortir. **Charges télécommandées** au guichet.
3. **Quais** (escalier depuis le palier après la grille) : en arrivant, **panne de courant de 7 s** et embuscade (araignées sur les voies).
   Escouade avec chef + bouclier + réparateur, caisses pour se couvrir. Le **passage planchéié** (i 32) traverse les voies à l'ouest.
4. **Poste de manœuvre** (porte au bout ouest du quai nord) : interrupteur `manoeuvre` → les portes de la rame s'ouvrent (porte i 43 du quai nord).
5. **La rame** (moment fort) : en entrant, les portes se ferment et se verrouillent, le tunnel défile sur les parois, 2 kamikazes + 1 araignée
   apparaissent au bout de 4 s ; au bout de 16 s, arrêt (« Terminus ») : la porte du bout est (i 51) s'ouvre sur la **station fantôme**
   (et celle du quai se rouvre, au cas où Jack serait resté dehors). Le départ coupe le courant de toute la zone `tunnels` (noir complet,
   **vision nocturne** sur le quai fantôme, lampe torche L).
6. **Station fantôme** : embuscade (2 drones, 2 araignées). Des marches au bout est du quai descendent aux voies, qui rejoignent le
   **tunnel principal** nord-sud (i 65-66).
7. **Poste d'aiguillage** (porte est du tunnel, tout au nord) : interrupteur `aiguillage` → courant rétabli dans les tunnels et la **cage**
   du dépôt s'ouvre. **Mines laser** sur un pupitre.
8. **Dépôt d'entretien** (grande ouverture est du tunnel, j 34-36) : **lance-roquettes**. La **carte bleue** est au bout de la **passerelle**
   (3,2 m de haut, côté est) ; on y monte par l'**échelle dans la cage** (case 72,35). Prendre la carte → embuscade (2 araignées, 1 kamikaze).
   Escouade du dépôt avec chef et réparateur. **Salle de repos** au sud du dépôt : **plan du secteur**.
   (Avec le jetpack du niveau 1, on peut voler jusqu'à la passerelle sans passer par l'aiguillage : toléré.)
9. **Galerie technique** (ouest du tunnel, j 11-12) → **porte bleue** (i 56) → marches → **vestiaire** : **bottes étanches**.
10. **Station de pompage** : **échelle** au nord du vestiaire (x 97, z 16) ; interrupteur `pompe` (mur nord).
11. **Collecteur** (porte sud du vestiaire) : la banquette nord mène vers l'ouest à la **grille du collecteur** (i 35, fermée ; grilles fixes dans
    l'eau et sur la banquette sud). Traverser le canal **à la nage** jusqu'à la banquette sud : interrupteur `vanne` (mur sud, x 93).
    `pompe` + `vanne` → la grille se lève.
12. **Chambre de trop-plein** (bassin profond de 3 m au sud de la banquette sud, i 37-41 j 21-25) : **carte rouge au fond** (plonger).
    La prendre → 3 araignées surgissent sur les banquettes.
13. Grille levée → banquette nord ouest → passage vers le nord → **bassin de décantation toxique** (bottes obligatoires) → **porte rouge** (i 27, j 4-5).
14. **Centrale** : couloir. Deux interrupteurs, dans n'importe quel ordre : `refroidissement` (salle de refroidissement, mur est) et
    `turbines` (salle de contrôle, mur nord ; entrer dans la salle de contrôle provoque une **panne de 10 s** ; escouade avec chef).
    → la porte de la **salle des turbines** (i 16, j 12-13) s'ouvre.
15. **Salle des turbines = arène** : les portes se verrouillent, 3 vagues : soldats et araignées ; boucliers, réparateur, kamikazes ;
    **mini-boss `boss2` « Contremaître de la centrale »** (800 PV) + 2 soldats sur la mezzanine. **Tourelle** sur la mezzanine (échelle x 25).
    Arène nettoyée → la porte sud (i 8, j 21) s'ouvre → **monte-charge vers la surface = sortie** (i 6-10, j 22-24).

Raccourci (non secret) : depuis le tunnel de service (j 37-38, ouest du tunnel principal), l'interrupteur `raccourci` ouvre la porte de service
vers les voies des quais (i 58).

## Secrets (7)
1. **Faux mur** derrière le café (case 4,38, mur nord) → planque : gilet, **canon cryogénique** + bonbonne.
2. **Cible cachée à abattre** tout en haut du mur sud de la salle des billets (x 33, y 4 m, discrète) → allume un **téléporteur** dans le coin
   sud-est des toilettes (case 14,43) → **consigne oubliée** (pièce fermée i 23-28 j 36-38 : roquettes, grande trousse, stimulant) ; retour par le même plot.
3. **Mur coulissant** (E) côté ouest du tunnel principal (case 64,47) → **abri antiaérien** (boîte à musique, trousses, roquettes, gilet).
4. **Mur fissuré** (roquette ou piqueur) côté est du tunnel (case 67,18) → **station oubliée** (leurre holographique, cellules du réducteur, trousse).
5. **Conduit bas** dans le mur ouest du vestiaire (case 45,10) → **cache des égoutiers** (gilet, roquettes, trousse).
6. **Passage noyé** à l'ouest de la chambre de trop-plein (cases 35-36,24, sous la surface) → **grotte** (trousse, gilet, roquettes).
7. **Interrupteur caché** au bout sud du couloir de la centrale (x 35, z 61,75) → porte du **local des transformateurs** (gilet, trousse, roquettes, mines).

## Objectif facultatif (bonus `trigger` `sirenes`)
« Faire taire les trois sirènes d'alarme des robots » : trois interrupteurs à abattre **visibles** (voyant rouge) :
`sirene-quais` (mur sud du quai sud, x 101, 4,6 m), `sirene-depot` (mur ouest du dépôt, z 63, 5 m), `sirene-turbines` (mur ouest de la salle des turbines, z 31, 7 m).

## Robots (81 en Normal)
Escouades avec chef : quais, dépôt, égouts, salle de contrôle (+ vague 2 et 3 de l'arène). Groupes cachés : `relais`, `quais`, `rame`, `fantome`,
`atelier`, `nid`, `turbines1-3`. Nouveaux robots : kamikazes, boucliers, réparateurs ; mini-boss `boss2` (js/enemies.js, TYPES.boss2).

## Réglages
- `par` : 18 min (à ajuster selon les parties de Chris).
- Pannes : quais 7 s (à l'arrivée), tunnels (du départ de la rame jusqu'à l'aiguillage), salle de contrôle 10 s.
- Eau au ras des banquettes (sortie de l'eau sans saut) ; chambre de trop-plein profonde de 3 m (air : 15 s).
- Mesure (rendu logiciel, 12/12) : pire vue 59 à 61 % de la rue d'essai (quais dans le noir) ; niveau 1 : 62-63 %.
