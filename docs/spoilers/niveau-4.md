# ⚠️ SPOILERS — Niveau 4 : « Vaisseau-mère »

**Chris : n'ouvre pas ce fichier si tu veux découvrir le niveau en jouant.** Il sert uniquement au débogage.

Fichier : `js/levels/niveau-4.js` (id `vaisseau`). Tester : `?test&god&level=vaisseau`. Tests : `tests/niveau4.test.js` (accessibilité pas à pas),
`tests/t19-niveau4.spec.js` (parcours complet dans le navigateur, mesure des images/s).
Grille 80 × 60 cases de 2 m (160 × 120 m). i = colonne (x = 2i + 1 au centre), j = ligne (z = 2j + 1). Nord = haut (j petit).
Tout est fermé (un vaisseau) : chaque case a un plafond, le jetpack ne permet aucun survol.

## Zones
| Zone | Cases | Thème | Ambiance |
|---|---|---|---|
| `soute` | sud-ouest : soute i 3-26 j 38-56 (conteneurs empilés jusqu'au plafond), passerelle et poste du quartier-maître (sol 3,6 m), salle de tri i 29-37 j 41-55, sas i 20-22 j 31-35 | rouille, conteneurs | hangar, écho « hall », inquiétante (sombre) |
| `couloirs` | nord-ouest : coursive sud j 28-30, coursive centrale i 18-20, coursive nord j 4-6 ; cantine, cuisine, toilettes, poste de garde, bloc des cellules, infirmerie, salle de loisirs, dortoir | tôles rivetées | vaisseau |
| `machines` | sud-est : couloir d'accès i 42-44 j 28-38, salle du réacteur i 45-70 j 36-49 (cœur au centre), bassin de refroidissement (eau), chambre noyée, salle des pompes, fuite de plasma (sol toxique), salle de contrôle, salle de pause | tôle rouillée | centrale, écho « hall » |
| `pont` | nord-est : coursive du pont i 46-49 j 4-28, salle des cartes, salon du commandant, salle des trophées et sa galerie (4,4 m), arène i 64-77 j 3-27, sas de sortie | tôle bleue | arene, écho « hall » |

## Lieux de vie
- Soute : poste du quartier-maître (bureau, écrans, machine à café), salle de tri remplie du butin des humains (canapé, borne d'arcade, distributeur, flipper).
- Couloirs : cantine (tables, comptoir, distributeur, fontaine), cuisine (frigo), toilettes (**miroir**, WC, lavabos), dortoir (lits superposés), infirmerie (lits, lavabo), salle de loisirs (arcade, flipper, canapé, télé), poste de garde (bureaux).
- Machines : salle de contrôle (pupitres), salle de pause (la machine à café volée au spatioport, frigo, table).
- Pont : salon du commandant (canapé, bibliothèque, boîte à musique), salle des cartes (pupitres, globe-radar), salle des trophées (voiture, bornes d'arcade, caddie… le butin exposé).

## Solution (chemin obligatoire)
1. **Départ** dans la soute (case 4,55), regard vers le nord, au pied d'une pile de conteneurs. Le **sas** (i 20-22, j 35) est fermé.
   - Salle de tri (à l'est, par l'ouverture i 27-28 j 47-49) : en entrant, 2 robots surgissent. Interrupteur `tri` (mur est) → la **porte du poste** (en haut de la passerelle) se déverrouille.
   - **Échelle** (x 21, z 76, au nord de la soute) → passerelle (3,6 m) → poste du quartier-maître. Interrupteur `quartier-maitre` (mur nord) :
     le **sas** s'ouvre, **panne de 8 s** dans la soute, 3 robots sortent d'entre les conteneurs.
2. **Sas** : en entrant, la porte se referme et se verrouille derrière Jack (« décontamination ») ; 3 s plus tard la porte intérieure s'ouvre
   et deux robots attendent dans la coursive sud.
3. **Couloirs** : tout est libre sauf le **bloc des cellules** (porte verrouillée i 12, j 5) et les deux portes du bout (bleue vers les machines,
   i 41 j 28-30 ; ouest du pont, i 41 j 4-6, qui ne s'ouvre que depuis le pont).
   - **Poste de garde** (porte i 17, j 9) : escouade des geôliers avec chef (mech). Les trois détruits → **les cellules s'ouvrent**.
   - **Carte bleue** dans la première cellule (case 4,2) ; la prendre → 3 évadés… robots surgissent dans le bloc.
   - **Bottes étanches** dans l'infirmerie (case 29,20), lance-roquettes dans la salle de loisirs.
4. **Porte bleue** → couloir d'accès → **salle du réacteur**. En y entrant : **éboulement** du couloir d'accès (cases 42-44,32) derrière Jack.
   Escouade des machines avec chef (mech), écraseur, réparateur. La **porte du pont** (i 46-47, j 29, au bout du couloir nord-ouest de la salle) est fermée :
   il faut couper les **trois stabilisateurs** :
   - `stab-1` : salle de contrôle (porte i 52, j 35), mur nord. **Plan du secteur** et mines dans la salle.
   - `stab-2` : au fond de la **fuite de plasma** (porte i 71, j 42), mur est : sol **toxique** (bottes obligatoires). En l'abaissant, 2 kamikazes surgissent.
   - `stab-3` : dans la **salle des pompes**, qu'on n'atteint qu'**à la nage** : plonger dans le **bassin de refroidissement** (sud de la salle),
     passer le **tunnel noyé** (i 59-60, j 53), remonter dans la chambre noyée (i 61-64) puis dans la salle des pompes. L'interrupteur ouvre aussi
     la porte des pompes (i 68, j 50) pour ressortir à pied.
   - Les trois coupés → **surchauffe** : panne de 8 s dans les machines, 3 robots, la porte du pont s'ouvre.
5. **Pont** : escouade du pont avec chef (mech) dans la coursive. Interrupteur `raccourci` (passage ouest, x 87, z 8) → la porte ouest
   rouvre le chemin vers les couloirs (retour facultatif).
   - **Salle des cartes** (porte i 50, j 16) : interrupteur `navigation` (mur nord) → le **téléporteur** de la salle des trophées s'allume.
   - **Salle des trophées** (ouverte sur la coursive, i 50 j 6-8) : le plot (case 56,9) mène à la **galerie** (4,4 m, aller-retour).
     **Carte rouge** au bout de la galerie (case 61,2) ; la prendre → 3 robots surgissent en bas.
6. **Porte rouge** (i 63, j 7-8) → **arène** : les portes se verrouillent ; 3 vagues (tireurs et marcheurs ; boucliers, réparateur, drone, kamikazes ;
   **mini-boss `boss4` « Garde du commandant »** (1 000 PV, mech de 3,5 m) + 2 mechs). Un téléporteur aller-retour relie le coin sud-ouest
   au coin nord-est de l'arène ; une plate-forme (2,4 m, **échelle** x 151, z 46) au sud-est.
   Arène nettoyée → le **sas de sortie** (i 70-72, j 2) s'ouvre → **sortie** (i 69-73, j 1).

## Secrets (7)
1. **Faux mur** de conteneur dans la soute (case 23,54) → planque du docker (leurre, gilet, roquettes).
2. **Mur coulissant** (E) dans le mur ouest de la cuisine (case 3,15) → garde-manger (trousse, gilet, grenades).
3. **Conduit bas** dans le mur est du dortoir (cases 31-32,11) → capsule cachée (rayon réducteur, cellules, trousse).
4. **Mur fissuré** (roquette ou marteau-piqueur) dans le mur est de la salle de pause des machines (case 63,32) → réserve des mécaniciens.
5. **Alcôve noyée** à l'ouest du bassin de refroidissement (cases 44-45,53), sous l'eau → trousse, gilet.
6. **Cible cachée à abattre** tout en haut du mur nord de la salle du réacteur (x 133, y 9,5 m) → allume un **téléporteur** dans la salle de contrôle
   (case 50,34) → **capsule de sauvetage** (pièce fermée i 73-77 j 51-56) ; retour par le même plot.
7. **Interrupteur caché** sur le mur est du salon du commandant (x 117,75, z 55) → **armurerie** du commandant (canon cryogénique, réservoir, gilet).

## Objectif facultatif (bonus `trigger` `stase`)
« Ouvrir les trois capsules de stase des prisonniers » : interrupteurs `stase-1` (salle de tri, mur sud), `stase-2` (dernière cellule du bloc, mur nord),
`stase-3` (salle de contrôle des machines, mur ouest).

## Robots
Robots Quaternius mêlés aux anciens. Escouades avec chef : `geole` (groupe `geoliers`, condition d'ouverture des cellules), `machines`, `pont`, `a2` (arène).
Groupes cachés : `tri`, `conteneurs`, `accueil`, `evades`, `fuite`, `surchauffe`, `trophees`, `a1-a3`.

## Réglages
- `par` : 22 min. Pannes : soute 8 s, machines 8 s. Sas : 3 s.
- Avec le jetpack, on peut monter à la passerelle de la soute, à la galerie des trophées ou sur la plate-forme de l'arène sans échelle ni
  téléporteur : toléré (le poste reste verrouillé tant que l'interrupteur de tri n'est pas abaissé).
