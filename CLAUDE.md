# Jack Hammer — consignes pour Claude

Jeu de tir 3D dans le navigateur, inspiré de Duke Nukem 3D, pour Chris (usage personnel). Three.js, sans outil de build.
Publié sur GitHub Pages : https://chrissorbadere.github.io/jack-hammer/

## À lire avant de travailler
1. CAHIER-DES-CHARGES.md (périmètre, décisions) — 2. PLAN.md (tâches, cases cochées, « Écarts ») — 3. PIEGES.md (erreurs déjà commises).
4. docs/PASSATION.md : état du projet, outils, ce qu'on attend de Chris, façon de travailler avec lui (à mettre à jour en fin de grosse séance).

## Règles
- Tout en français (interface, commentaires, commits, messages à Chris). Répliques du héros en anglais.
- Test d'abord : logique pure testée avec `npm test` (node --test), parcours avec les specs Playwright (`node --test --test-concurrency=1 tests/*.spec.js` : en parallèle, les tests chronométrés échouent au hasard ;
  Chromium = /usr/bin/google-chrome via tests/browser.js ; URL `?test` sans verrouillage souris, `?test&god` joueur invulnérable ;
  rendre les robots passifs AVANT « Nouvelle partie » quand le test ne porte pas sur eux).
- Zéro régression : tous les tests passent avant chaque commit. Messages de commit « Txx — … ».
  Exception (accord de Chris, 29/12/2026) : si seul l'affichage d'un menu change (style.css, index.html, écrans de menu), `npm test` + les specs des menus
  suffisent (t13, t83, t85, t89 et celle de l'écran touché) ; série complète pour tout ce qui touche au jeu lui-même.
- À chaque version : incrémenter VERSION (js/main.js), CACHE_VERSION (sw.js) ET "version" dans version.json (sinon l'APK de Chris ne voit pas la mise à jour ; testé par partage.test.js) ; ajouter tout nouveau .js à la liste ASSETS de sw.js.
- Modèles : glTF converti en .json (tools/glb2json.mjs, tools/prep-gltf.mjs) ; textures ≤ 1024 px ; matériaux Lambert (assets.js).
- Performance : machine de référence = l'iMac de Chris (décision du 06/12/2026 : on oublie le PC Linux) ; le niveau 1 y tient 60 i/s constants.
  Ne pas alourdir sans mesurer (mesure relative en rendu logiciel dans les specs).
- Niveaux : js/levels/*.js (grille texte + légende ; vérifier les lettres en double). Voir js/levels/test-street.js comme modèle (niveau complet récent : js/levels/niveau-4.js, tests/niveau4.test.js, tests/t19-niveau4.spec.js).
  Chaque niveau a un `id` stable (sauvegardes), au moins une case de sortie (`exit: true`), ses zones (`zones`, `zone:` dans la légende),
  ses déclencheurs (`triggers`), caisses (`barrels`), robots cachés (`enemy: { hidden, group }`) et réservés (`enemy: { skill }`),
  un temps de référence `par` (secondes) et un objectif facultatif `bonus: { kind, text }` (js/medals.js ; le texte ne doit rien dévoiler du plan).
  Un niveau terminé est ajouté à LEVELS et à CAMPAIGN (js/levels/index.js) ; 'rue-essai' n'est plus dans CAMPAIGN depuis le niveau 1
  (elle reste dans LEVELS pour les tests). Tester un niveau : `?test&god&level=<id>`. Accessibilité pas à pas : tests/reach.js
  (modèle : tests/niveau1.test.js) ; parcours navigateur : tests/t16-niveau1.spec.js. Orientation de départ : `start: [i, j, yaw]`.
  Monter sur les objets (T26) : le dessus de chaque meuble ou caisse est un sol (saut max ≈ 1,39 m au-dessus de là où on se tient) :
  vérifier qu'aucun objet ne sert de marchepied vers une zone interdite.
  Performance : mesurer appels de dessin et triangles (renderer.info) ; les objets derrière les murs sont masqués (Culler, js/sectors.js).
  Robots animés Quaternius : chers en rendu (squelette) → 3 ou 4 visibles à la fois au plus dans une grande salle ; découper les très grandes salles.
- TÉLÉPHONE (T83) : le jeu se joue aussi au doigt. Une nouvelle action (js/bindings.js) doit avoir son bouton, ou une entrée dans menu() (js/tactile.js), et un nom dans BOUTONS
  si une aide la cite. Ne jamais écrire une touche en dur dans un message : keyName(action). Un niveau ne doit rien exiger d'impossible au doigt.
- APK (T85, docs/APK.md) : le jeu entier est dans l'APK, installé UNE fois ; ensuite chaque version poussée arrive toute seule (paquet léger, maj-apk.yml).
  Ne jamais régénérer apk/base-assets.json ni augmenter "natif" (version.json) sans raison : c'est l'APK installé chez Chris qui sert de référence.
  Fichiers du jeu toujours sous assets/, js/, lib/ ou icons/ (un autre dossier : l'ajouter à apk/prepare.mjs) ; aucun chargement depuis Internet.
- DÉCOR : règle changée le 27/12/2026 (accord de Chris, après l'audit externe) ; elle passe AVANT ce qui suit et avant le prompt de la tâche du samedi :
  - le lieu commande le décor. Un lieu de vie (bureaux, toilettes, cuisine, bar…) seulement s'il se justifie là où l'on est : un ou deux par niveau
    suffisent, plus un par zone. Pas d'affiches de la ville, de papier peint, de parquet ni de ventilateurs hors de la Terre ;
  - pièces à l'échelle : toilettes 12 à 30 m², cuisine ou bureau 15 à 50 m², salle commune 100 m² au plus ; les grandes surfaces pour les halls et les arènes,
    avec des repères (piliers, machines, niveaux de sol), jamais quatre meubles au bord d'une salle vide ;
  - chaque niveau a sa forme de lampe (`lamp` : dalle, tube, disque, bande — LAMPES dans js/habillage.js, en ajouter une), ses portes (`doorLook: { tex, color }`)
    et une famille de murs qui n'est pas celle des autres ; `habillage: '<nom>'` remplace d'un coup textures et images d'un lieu (HABILLAGES, js/habillage.js) ;
  - affiches et graffitis : jamais deux fois la même image dans un niveau, ni celles d'un autre niveau (tests/affiches.test.js) ; en dessiner de
    nouvelles avec tools/make-affiches.py (métro mt_*, spatioport sp_*, consignes de travail si_*) ; leur texte ne dévoile rien du plan ;
  - à bord du vaisseau (niveau 4 et boss T20) : habillage 'vaisseau' et textures coque_* (panneaux clairs, tools/make-coque.py) ;
  - T20 (boss, fait : js/levels/boss.js) : `startVoice: 'bossStart'`, `final: true` dans le niveau et sur le type du boss (répliques, écran de victoire et épilogue ENDING de js/story.js) ;
    `butin: ['zone']` garde les images de la Terre dans ces zones malgré l'habillage.
- Contenu attendu dans chaque niveau (demande de Chris, 01/12/2026) : au moins 5 ou 6 secrets VARIÉS (murs coulissants, faux murs
  `fake: true`, murs fissurés, conduits, placards, interrupteurs cachés `hidden` ou à abattre `shootable`, téléporteurs `teleports`),
  des lieux de vie (voir DÉCOR ci-dessus ; bureaux, toilettes avec miroir `mirrors`, restaurant, librairie, cinéma, école, salle d'arcade,
  supérette…) meublé avec assets/furniture, assets/arcade, assets/market, et des objets utilisables (`opt.use` : distributeur, lavabo,
  écrans). Exemples de chaque mécanique : js/levels/test-street.js. D'autres kits Kenney CC0 (factory, space-station, city-commercial,
  food, modular-space…) se récupèrent sur le miroir GitHub shorepine/kenney (git sparse-checkout de 3d/<kit>, puis tools/glb2json.mjs ;
  les kits « mini-* » ont une texture Textures/colormap.png à copier à côté).
- Ambiances sonores disponibles pour `zones.<zone>.ambience` : voir AMBIENCES dans js/sfx.js (out, in, chantier, metro, toits ; depuis le 12/12 : bureaux, parking, hangar, controle, vaisseau, arene, tunnel, egouts, centrale ;
  depuis le 18/12, ambiances de ville : rue_combat, ruelle, place, commerce, bar, nuit — out, in, chantier, toits refaites). Chargées à la demande.
  Musique (T59) : `music: '<nom>'` dans le niveau (assets/music, index.json) ; ville, metro, spatioport (niveau 3), vaisseau (niveau 4), boss ;
  si `<nom>_calme` existe, fondu automatique calme (exploration) / pleine (robot en chasse à moins de 35 m).
  Intérieurs (T60, 18/12) : dans la légende d'une pièce, `innerWall: '<texture>.jpg'` (murs vus depuis la pièce : painted_plaster_wall,
  plastered_wall_02, worn_plaster_wall, grey_plaster, wooden_panels, marble_tiles (cuisine, sanitaires), painted_brick) et `furnish: '<genre>'`
  (office, kitchen, bathroom, living, bar, cafe, shop, storage, lobby ; `furnishProps: false` = garder seulement les meubles du niveau) : js/furnish.js pose quelques meubles contre les murs, un tapis, un ventilateur,
  et de petits objets sur les bureaux, tables et comptoirs (tirage fixe, ajouté à la fin de props) ; sols : herringbone_parquet, wood_floor,
  checkered_pavement_tiles, terrazzo_tiles, rubber_tiles, worn_tile_floor. Plinthes automatiques (`plinth: false` pour en retirer).
  Arbres et buissons en volume : assets/nature (tree_oak, tree_default, tree_detailed, plant_bushDetailed, plant_bushLarge) — plus de « tree-small » en plans croisés.
  56 meubles Kenney de plus dans assets/furniture (lits, baignoire, douche, micro-ondes, machine à café, lampes, ventilateur…).
  Images à plat : `flats: [{ x, z, w, h, rot, tex, on: 'floor' | 'ceil' }]` (so_* au sol, pl_* au plafond) ; les pièces `furnish` en reçoivent
  automatiquement, ainsi que de petits éléments muraux (T61 : eq_*, et_*, us_*, cu_*, bu_*, pa_*, WALL_KITS dans furnish.js) et une hotte au-dessus des cuisinières.
  Histoire (T63) : js/story.js — BRIEFINGS[id] (titre + 2 lignes sans rien dévoiler, affiché au début du niveau), NOTES[id] (4 ou 5 notes
  par niveau : { kind: 'paper' | 'log', title, text, sign } ; posées automatiquement sur des bureaux ou tables libres, E pour lire ;
  ton : témoins humains drôles ou inquiets, journaux de robots froids ; jamais d'indice sur la disposition ou les secrets) ;
  intro de la campagne (INTRO) ; mini-boss à 3 phases automatiques (2/3 et 1/3 de vie : plus rapide, bouclier bref).
  Météo (T63) : `weather: 'rain'` dans une zone → pluie à ciel ouvert, éclairs, tonnerre, flaques (js/weather.js).
  Meubles à portes (T27) : tout modèle avec des pièces « door… » (frigos, placards) s'ouvre avec E ; poubelles, cartons, bennes se fouillent (T23).
  Décor : `decals` (fenêtres, vitrines, affiches : images dans assets/decor, plaquées sur un mur plein, voir tests/niveau1.test.js) ;
  images de façade (rapports largeur/hauteur : WIN_ASPECT, SHOP, POSTER_ASPECT dans niveau-1.js) : 2e série du 12/12 (shop_*2, vitrine_*2, graf_*2,
  ens_metro2 / ens_cafe2 / ens_superette3, aff_*2 et aff_*3, fenêtres w_cracked, w_burnt, w_curtain, w_*2, bureaux w3_*, brique w4_*) — à utiliser dans les niveaux suivants ;
  intérieurs de commerces et de bars (12/12) : `mag_*` et `miroir_bar` avec deco() (laverie, électronique, boulangerie, supérette, café, pharmacie,
  bar, versions saccagées mag_*_pille) — un commerce ou un bar d'un niveau en reçoit ; rayonnages posés au sol (y = h/2), le reste au mur ;
  décoration intérieure : `inner: true` (tableaux tab_*, tapisseries tap_*, posters pos_*, int_* : hublot, guichet, aération, extincteur, EXIT…,
  helper deco() et table INNER des proportions dans niveau-1.js) : chaque pièce de chaque niveau en reçoit, test « jamais derrière un meuble » ;
  lampadaires avec lamp() (lumière dans la tête) ; sièges Kenney : dossier vers -Z (banc urbain : +Z ; WC : réservoir vers -X).
  Décor vivant (T32) : toilettes, lavabos, distributeurs, bornes d'arcade, écrans… ont un usage par défaut (usables.js defaultUse) ;
  `fixtures: [{ kind: 'hydrant' | 'fountain', x, z, rot }]` (bouches d'incendie au bord des trottoirs, fontaines dos au mur, testé) ;
  plafonniers, lampadaires, vitres, vitrines, néons (ens_*) et miroirs se cassent tout seuls : rien à déclarer.
  Armes à idées (T34) : objets à ramasser `charges` (charges télécommandées) et `mines` (mines laser), au moins une fois par niveau
  à partir du niveau 2 ; garder des murs plats près des passages étroits (les mines se posent sur un mur : rayon laser ;
  ou au sol depuis T57 : mine de proximité, 1,5 m, que Jack ne déclenche pas). Grenades : touche G (lancer rapide) ou arme 0 en main (clic maintenu = plus loin).
  Robots (T35) : en plus de soldier, crawler, drone, brute : `kamikaze`, `shield`, `medic` (drone qui soigne), et UN mini-boss par niveau
  (`boss1` = chef de patrouille, `boss2` = contremaître de la centrale (niveau 2), `bossMech` (niveau 3), `boss4` = garde du commandant (niveau 4) ; un niveau peut créer le sien dans TYPES avec `boss: 'Nom affiché'`) ; helpers kamikaze/shield/medic dans niveau-1.js.
  Robots animés Quaternius (T56, choisis par Chris le 12/12) : `robot(id, nom, x, z, rot, more)` de js/robots.js — mechs `mechGeorge`, `mechLeela`, `mechMike`,
  `mechStan` (soldats lourds qui tirent) ; `cyberWalker` (corps à corps), `cyberGunner` (tireur), `cyberMedic` (réparateur volant), `cyberDrone` (drone armé),
  `cyberCrusher` (écraseur), `cyberHeavy` (lourd armé) ; mini-boss `{ type: 'bossMech' }` sur un mech (« Mech de combat »). À utiliser à partir du niveau 3, en mélange avec les anciens.
  Mouvement (T36) : conduits de 0,65 à 1 m de haut (on y rampe) ; `ladders: [{ x, z, rot, top }]` sur la face d'un mur, vers une plateforme
  à `top` m, avec un plafond d'au moins top + 1,8 m devant (testé) ; la glissade passe sous les obstacles d'1 m.
  Ustensiles (T37) : objets `nightvision`, `boots`, `holo`, `stim` ; sol toxique : légende `hazard: 'toxic', floorTex: 'toxic_sludge.jpg'`
  (égouts, centrale) — toujours des bottes AVANT la première zone toxique obligatoire ; zones sombres = vision nocturne utile.
  Armes 7-8-9 (T38) : objets `shrinker` (+ `shrinkcells`), `cryo` (+ `cryotank`), `drill` ; le marteau-piqueur perce les murs fissurés,
  donc ne le placer qu'où cela ne casse pas la progression ; un miroir près du rayon réducteur = gag garanti.
  Carte (T39) : automatique ; un objet `map` (plan du secteur) par niveau, plutôt en milieu de parcours.
  Combat final (T20) : déclencheur `when: { phase: 2 | 3 }` (un chef en vie à cette phase) ; robot protégé `enemy: { guard: ['id', …] }` (aucun dégât tant qu'un de ces
  interrupteurs n'est pas allumé : générateurs `shootable`) ; arène à une vague : `clearSay` (message de fin), pas de « Vague 1 / 1 ».
  Groupes (T40) : `enemy: { squad, leader }` (au moins une escouade avec chef par niveau) ; des objets hauts (caisses, comptoirs) près des
  soldats pour qu'ils se mettent à couvert ; une arène à vagues par niveau : `arenas: [{ id, area: [i0, j0, i1, j1], doors, waves, pause }]`.
  Moments forts (T41) : un par niveau — tourelle `fixtures: [{ kind: 'turret', x, z, rot }]` ; eau `water: profondeur` dans la légende (sortie
  d'eau par la surface : bord au plus 0,55 m au-dessus ; reach.js `swim: true`) ; rame de métro `trains: [{ id, zone, speed }]` avec des
  murs `tunnel_rush.jpg` (un côté) et `tunnel_rush_b.jpg` (l'autre), arrêtée par `{ train: id, on: false }` ; sortie secrète `exit: 'id'`
  vers un niveau `secret: true, after: 'id du niveau d'origine'` (dans LEVELS, pas dans CAMPAIGN), cachée DANS un secret.
  Combat (T42-T48) : robots sonnés et exécutions, jauge de style et rang S-D, robots qui s'entretuent et qui parlent, décor cassable
  automatique (écrans, plantes, chaises, cartons…), améliorations d'armes selon le rang (tir secondaire, touche R) : rien à déclarer dans un niveau.
  Ambiance (T49) : pannes de courant `{ power: false, zone, time }` / `{ power: true, zone }` dans les déclencheurs (Jack a une lampe torche, touche L) ;
  zones `eerie: true` (salles calmes et inquiétantes) et `reverb: 'tunnel' | 'parking' | 'hall'` ; lampes qui grésillent : automatique (`flicker` sur une lampe).
  Objet sonore utilisable : `use: { sound: 'musicbox', say }` (boîte à musique : remontage puis un air au hasard).
  Nouvelle ambiance à partir d'un WAV de Chris : `python3 tools/make-loop.py source.wav assets/sfx/amb_<nom>.mp3`, puis l'ajouter à AMBIENCES
  et incrémenter ASSET_CACHE dans sw.js si un fichier existant est remplacé.

## Niveaux de la campagne (décision de Chris, 30/11/2026)
- Construits par une tâche planifiée hebdomadaire (samedi matin), UN niveau par semaine, terminé dans la séance, sauf contre-ordre de Chris ; SANS soumettre le plan à Chris : il veut découvrir pièges, passages et secrets en jouant.
- Ne jamais décrire dans un message à Chris la disposition, les secrets, les pièges ou la solution d'un niveau.
- La solution complète est notée dans docs/spoilers/niveau-N.md (pour le débogage futur), avec un avertissement en tête.
