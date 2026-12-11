# ⚠️ SPOILERS — Niveau 1 : « Centre-ville envahi »

**Chris : n'ouvre pas ce fichier si tu veux découvrir le niveau en jouant.** Il sert uniquement au débogage.

Fichier : `js/levels/niveau-1.js` (id `centre-ville`). Tester : `?test&god&level=centre-ville`.
Grille 72 × 56 cases de 2 m (144 × 112 m). i = colonne (x = 2i + 1 au centre), j = ligne (z = 2j + 1). Nord = haut (j petit).

## Zones
| Zone | Cases | Thème | Ambiance |
|---|---|---|---|
| `rue` | avenue j 40-48 sur toute la largeur, commerces au sud (j 49-54) | crépuscule, asphalte, briques | out |
| `parking` | ouest, i 1-19, j 1-38, sol à -3,2 m | béton, néons, brouillard serré | metro |
| `bureaux` | centre, i 21-47 ; rez-de-chaussée j 12-38, étage de direction j 1-9 (sol 6,6 m) | marbre, moquette, murs beiges | in |
| `toits` | est, i 48-70, j 1-38, toits à 9,8 / 11 m, château d'eau à 14,6 m | ciel ouvert, chantier | toits (ville lointaine, avions) |

## Lieux de vie
- Rue : supérette (rayonnages, congélateurs, caisse, chariot, étal de fruits) + réserve ; café-restaurant (tables, chaises, bar, distributeur) + cuisine.
- Parking : loge du gardien (bureau, écran, télévision, frigo, fauteuil).
- Étage de direction : l'enceinte du salon joue un air de boîte à musique (E).
- Bureaux : hall d'accueil (canapés, plantes), open space (bureaux et écrans), toilettes (WC, lavabo, miroir), cafétéria (frigo, cuisine, distributeur), salon de l'étage (canapé, télé), bureau du directeur, salle de réunion, archives.
- Toits : bar-terrasse (bar, tabourets, tables, canapé, télé).

## Solution (chemin obligatoire)
1. **Départ** à l'ouest de l'avenue (case 3,44), regard vers l'est. La grille du parking (i 8-10, j 39) est fermée ; l'entrée des bureaux (i 33-34, j 39) aussi (« s'ouvre ailleurs »).
2. **Deux interrupteurs dans les commerces du sud**, dans n'importe quel ordre :
   - réserve de la supérette (porte au fond à droite du magasin) : interrupteur `grille` ;
   - cuisine du café (porte au fond à droite de la salle) : disjoncteur `courant-rue`.
   Les deux allumés → la grille du parking se lève. Piège : entrer dans la supérette fait surgir 3 mini-araignées.
3. **Parking** : descendre la rampe. Dans la loge du gardien (nord-est, porte côté ouest), l'interrupteur sur le mur nord ouvre la **porte temporisée** des archives (6 s) à l'angle nord-ouest du parking (i 3-4, j 5) : courir. À l'intérieur, un interrupteur près de la porte la rouvre.
4. **Carte bleue** au fond des archives. La prendre → embuscade dans le parking (3 mini-araignées + 1 soldat).
5. **Porte bleue** sur le mur est du parking (i 20, j 20-21) → escalier de service → couloir de service des bureaux. Arriver dans le hall provoque un **éboulement** derrière soi (haut de l'escalier). On ressort par l'entrée principale : l'interrupteur à droite des portes, côté hall, l'ouvre (raccourci vers la rue).
6. **Ascenseur** (hall des ascenseurs, nord de l'open space) : sa porte est verrouillée tant que les deux interrupteurs ne sont pas allumés :
   - bureau de la sécurité (porte depuis le couloir de service) : interrupteur `securite`, mur ouest ;
   - salle des serveurs : son verrou saute quand tous les robots de l'open space sont détruits (groupe `openspace`) ; interrupteur `serveurs` sur le mur nord. (Raccourci : le conduit de la cafétéria y mène aussi.)
7. **Étage de direction** (ascenseur : E dessus). Bureau du directeur (nord-est) : **carte rouge** sur le bureau. La prendre → embuscade dans le couloir (2 soldats + 1 drone). Le lance-roquettes est dans les archives de l'étage (salle du milieu) ; une brute garde la salle de réunion (nord-ouest).
8. **Porte rouge** au bout est du couloir → escalier extérieur → **toits**. Le **jetpack** est sur le bar-terrasse (toit nord).
9. **Carte jaune** au sommet du château d'eau (plate-forme à 14,6 m, toit du milieu) : impossible sans jetpack. La prendre → le **monte-charge** du chantier monte jusqu'au toit sud (i 66-67, j 38/39) + 2 drones surgissent.
10. Monter sur le monte-charge : il redescend dans la rue. Embuscade finale devant la station de métro (1 brute + 2 mini-araignées).
11. **Porte jaune** de la station de métro (sud-est de l'avenue, i 60-61, j 49) → escalier → **sortie** (dalle verte en bas).

## Secrets (6)
1. **Mur coulissant** (rue) : au fond de la cour derrière le café (ruelle au sud de l'avenue, puis à l'est), le mur du bout s'ouvre avec E → réserve (gilet, grande trousse).
2. **Cible + téléporteur** (rue) : petite cible ronde tout en haut de la façade du café, côté rue (au-dessus de l'entrée). La toucher allume un téléporteur dans la cuisine du café → corniche de l'enseigne au-dessus de l'avenue (roquettes, gilet). On redescend en sautant dans la rue.
3. **Interrupteur caché** (parking) : petit interrupteur dans la loge, mur est → ouvre la grille du placard du gardien, dans le mur sud de la loge (cartouches, balles, grande trousse).
4. **Faux mur** (bureaux) : dans les toilettes, le mur sud (au milieu) se traverse → local secret (gilet, balles, grande trousse).
5. **Conduit** (bureaux) : grille basse dans le mur nord de la cafétéria (angle est) → conduit à faire accroupi, avec une alcôve secrète (carburant, roquettes, trousse) → débouche dans la salle des serveurs.
6. **Mur fissuré** (toits) : la cabane du toit sud-ouest a un mur fissuré côté est → roquette → réserve (roquettes, grande trousse, gilet, carburant).

## Pièges et surprises
- Supérette : mini-araignées qui surgissent entre les rayons.
- Parking : porte temporisée ; embuscade à la carte bleue ; caisses explosives près des voitures.
- Bureaux : éboulement de l'escalier de service ; open space à vider ; embuscade à la carte rouge.
- Toits : drones ; caisses explosives ; embuscade à la carte jaune.
- Rue : embuscade finale devant la station de métro.

## Vérifications automatiques
- `tests/niveau1.test.js` : accessibilité pas à pas (parcours en largeur, tests/reach.js), aucun raccourci en sautant, secrets atteignables seulement par leur mécanisme.
- `tests/t16-niveau1.spec.js` : la solution jouée dans le navigateur (téléportations entre les étapes), puis mesure des images/s.

## Robots réservés (difficulté)
- `skill: 'normal'` : brute du parking, une mini-araignée de la rue, un soldat des toits.
- `skill: 'brutal'` : un soldat de la rue, un drone du parking, un soldat de l'open space (hors groupe), une brute sur le toit sud.
- Les groupes utilisés par des déclencheurs « killed » (`openspace`) n'ont aucun robot réservé.

## Ajouts du 10/12 (T35, v0.50.0)
- Le groupe « final » (déclencheur carte jaune + entrée dans la rue est) contient désormais le mini-boss « Chef de patrouille » (type boss1, 650 PV) à la place de la brute finale : barre de vie en haut de l'écran, butin assuré (trousse + roquettes).
- Nouveaux robots : rue-kamikaze (rue, case 26,45), rue-reparateur (drone vert, 46,44), parking-bouclier (15,24), parking-kamikaze (9,26, normal+), open-bouclier (open space 39,22, normal+), toit-reparateur (58,12), toit-kamikaze (60,28, normal+).
- T34 : charges télécommandées au parking (case 17,29), mines laser dans le hall des bureaux (40,36). T32 : bouches d'incendie (27 ; 83,4), (107 ; 83,4), (77 ; 94,6), fontaine dans le hall (56,3 ; 72). Objectif facultatif : ouvrir les 3 bouches.
- T37-T38 (v0.52-0.53) : vision nocturne au parking (10,25), leurre dans le hall (32,33), stimulant sur le trottoir sud (36,47), rayon réducteur dans les toilettes (49 ; 51 en mètres), près du miroir.
- T40 (v0.55) : escouade « open » (open-soldat1 = chef, 90 PV ; soldat2, soldat3, soldat4).
