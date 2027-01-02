# ⚠️ SPOILERS — Boss : « Le commandant » (T20)

**Chris : n'ouvre pas ce fichier si tu veux découvrir le niveau en jouant.** Il sert uniquement au débogage.

Fichier : `js/levels/boss.js` (id `boss`, `final: true`, dernier niveau de la campagne). Tester : `?test&god&level=boss`.
Tests : `tests/boss.test.js` (accessibilité pas à pas), `tests/t20-boss.spec.js` (parcours complet dans le navigateur, combat, écran de victoire, mesure des images/s).
Grille 64 × 48 cases de 2 m (128 × 96 m). i = colonne (x = 2i + 1 au centre), j = ligne (z = 2j + 1). Nord = haut (j petit).
Tout est fermé (cœur du vaisseau-mère) : chaque case a un plafond. Habillage `vaisseau` ; murs `coque_quai`, `coque_labo`, `coque_ivoire`, `coque_noir`
(tools/make-citadelle.py) ; lampes hexagonales (`hexa`) ; portes `coque_porte_noir`.

## Zones
| Zone | Cases | Thème | Ambiance |
|---|---|---|---|
| `arrivee` | sud-ouest : quai des navettes i 4-24 j 41-44 (rame à quai sur la voie j 45, sol -1 m), hall i 3-24 j 31-40 (4 piliers), salle d'attente, toilettes, poste de contrôle, couloirs i 25-30 j 35-36 et i 26-27 j 26-34 | panneaux gris-vert, bandes jaunes | hangar |
| `labos` | sud-est : antichambre i 32-35 j 33-38 (tourelle), couloir i 36-59 j 35-36, salle des cuves i 38-47 j 27-33, salle de repos, serre i 37-45 j 38-45, coffre des spécimens i 48-53 j 38-44 (sol toxique), vestiaire | blanc clinique | controle |
| `quartiers` | nord-ouest : salle des gardes i 19-27 j 17-24 (4 piliers), couloirs j 19-20 et j 10-11, passage i 20-21, salle à manger, bibliothèque, chambre et salle de bain du commandant, cabinet de travail | ivoire et or, butin terrien aux murs | bureaux (inquiétant) |
| `noyau` | nord-est : vestibule i 29-33 j 9-12, salle du trône i 34-60 j 3-22 (4 piliers, estrade du trône au nord, deux balcons à 3,2 m), capsule de sauvetage i 45-49 j 24 | graphite et fentes rouges | arene, écho « hall » |

## Lieux de vie
- Arrivée : salle d'attente des navettes (banquettes, distributeur, plantes), toilettes (**miroir**, WC, lavabos), poste de contrôle (pupitres, machine à café).
- Labos : salle de repos des techniciens (frigo, micro-ondes, machine à café, table), vestiaire (**miroir**, douche, lavabo).
- Quartiers : salle à manger (table dressée, buffet), bibliothèque (rayonnages de livres pillés, fauteuils, boîte à musique), chambre (lit double, penderie), salle de bain (baignoire), cabinet de travail (bureau).
- Noyau : rien (salle du trône).

## Solution (chemin obligatoire)
1. **Départ** sur le quai (case 12,43), regard vers le nord. La porte des labos (i 31, j 35-36) et le poste de contrôle (i 21, j 30) sont verrouillés.
   - **Bottes étanches** dans la salle d'attente (case 4,27). Lance-roquettes dans le poste.
   - Escouade du quai (groupe `quai`, chef mech) dans le hall : les trois détruits → **le poste de contrôle se déverrouille**.
   - Interrupteur `aiguillage` (poste, mur nord) → la **porte des labos s'ouvre 12 s** (porte temporisée, verrouillée ; l'interrupteur la rouvre à chaque appui).
     Il faut courir : poste → hall → couloir est. De l'autre côté, l'interrupteur `retour` (antichambre, mur ouest) la rouvre.
2. **Labos** : tourelle dans l'antichambre, tournée vers le couloir.
   - Salle des cuves (porte i 42, j 34) : en entrant, 4 clones sortent des cuves (groupe `clones`). Interrupteur `purge-1` (mur nord).
   - Serre (porte i 41, j 37) : interrupteur `purge-2` (mur sud).
   - Les deux purges → le **coffre des spécimens** (porte i 50, j 37) s'ouvre, 2 robots dedans. Sol **toxique** (bottes).
     **Carte jaune** au fond (case 52,43) ; la prendre → 3 robots surgissent dans la serre.
   - **Plan du secteur** dans la salle de repos.
3. Retour au hall par la porte des labos (interrupteur `retour`), puis le couloir nord (i 26-27) → **porte jaune** (i 26-27, j 25).
4. **Quartiers** : en entrant dans la salle des gardes, le couloir s'**effondre** derrière Jack (cases 26-27, 26) : plus de retour.
   Escouade des gardes (chef mech). **Carte rouge** dans le cabinet de travail (case 16,6) ; la prendre → **panne de 8 s** dans les quartiers et 3 robots dans les couloirs.
5. **Porte rouge** (i 28, j 10-11) → vestibule → **salle du trône** : les portes se verrouillent (arène `trone`) ; le **Commandant de l'invasion**
   (type `commandant`, mech de 5 m, 2 400 PV avant difficulté) surgit devant l'estrade avec deux mechs d'escorte.
   - Il est protégé par un **bouclier** tant que les **trois générateurs** (interrupteurs à abattre, visibles, en hauteur) ne sont pas détruits :
     `gen-1` au-dessus du trône (mur nord, x 95, y 6 m), `gen-2` mur ouest (z 27, y 5 m), `gen-3` mur est (z 25, y 5 m). Piliers au milieu : il faut tourner autour.
   - Phase 2 (2/3 de sa vie) : renforts (`renfort1`). Phase 3 (1/3) : renforts (`renfort2`) et **panne de 6 s** dans le noyau.
   - Deux balcons (3,2 m) par des **échelles** : au sud-ouest (échelle x 73, z 36) et au nord-est (échelle x 117, z 14).
6. Commandant détruit → arène terminée, la porte de la **capsule de sauvetage** (i 46-48, j 23) s'ouvre → **sortie** (i 45-49, j 24) → écran de victoire et épilogue.

## Secrets (6)
1. **Faux mur** à l'ouest du quai (case 3,42) → planque (i 1-2, j 41-43) : gilet, grenades, trousse.
2. **Mur coulissant** (E) sur le mur est de la salle d'attente (case 10,28) → placard (i 11, j 27-29) : roquettes, stimulant.
3. **Conduit bas** dans le mur est de la salle de repos (cases 54-55, 32) → réserve des labos (i 56-58, j 30-33) : marteau-piqueur, leurre, trousse.
4. **Mur fissuré** (roquette ou marteau-piqueur) dans le mur est du cabinet de travail (case 17,7) → cave du commandant (i 18-20, j 4-7) : gilet, mines, trousse.
5. **Interrupteur caché** sur le mur ouest de la bibliothèque (x 26,25, z 35) → armurerie (i 10-11, j 14-16) : canon cryogénique, réservoir, charges.
6. **Cible cachée à abattre** tout en haut du mur est de la serre (x 91,75, z 79, y 6 m) → allume un **téléporteur** dans la salle à manger (case 4,17)
   → **nid** (pièce fermée i 30-32 j 18-22, à côté de la salle du trône) : roquettes, gilet, trousse ; retour par le même plot.

## Objectif facultatif (bonus `group` `sentinelles`)
« Abattre les quatre drones-sentinelles » : un drone par zone (hall, serre, couloir haut des quartiers, vestibule du noyau).

## Robots
Escouades avec chef : `quai` (groupe `quai`, condition du poste), `cuves`, `gardes`, `escorte` (arène).
Groupes cachés : `clones`, `coffre`, `serre`, `cabinet`, `commandant` (vague de l'arène), `escorte`, `renfort1`, `renfort2`.

## Réglages
- `par` : 16 min. Porte des labos : 12 s. Pannes : quartiers 8 s, noyau 6 s.
- Moteur ajouté pour ce niveau : condition `phase: n` des déclencheurs (un chef en vie à la phase n ou plus), robot protégé `guard: [interrupteurs]`
  (aucun dégât tant que l'un d'eux est éteint, halo bleu, barre du chef grisée), lampe `hexa`, `butin` (zone où les images de la Terre restent).
- Avec le jetpack, on peut monter sur les balcons sans échelle : toléré.
