# Passation — Jack Hammer (état au 26/12/2026, v0.96.0)

Document pour reprendre le travail dans une **nouvelle conversation**, sans relire tout l'historique.
À lire après CLAUDE.md (règles) ; le détail est dans PLAN.md (tâches et « Écarts »), PIEGES.md (erreurs à ne pas refaire)
et CAHIER-DES-CHARGES.md (périmètre). **Ne pas ouvrir docs/spoilers/ devant Chris** (solutions des niveaux).

## 0. À vérifier en premier
- **02/01 — combat final (T20) livré** par la tâche du samedi (v0.103.0, id `boss`, `final: true`) : **la campagne est complète** (4 niveaux + le commandant, écran de victoire avec épilogue).
  La tâche planifiée du samedi n'a plus de niveau à construire : demander à Chris s'il faut la mettre en pause ou lui donner une autre mission.
- T65 (marteau-piqueur, v0.82.0) et T66 (les six armes, v0.83.0) sont **en ligne** (publiés le 26/12 à 4 h 52, déploiement réussi).
- **26/12 — niveau 4 (T19) livré** par la tâche du samedi (v0.84.0, id `vaisseau`, dernier niveau de la campagne en attendant T20).
- **26/12 — T67 (v0.85.0)** : 44 répliques de plus branchées. Pour T20 : `startVoice: 'bossStart'` et `final: true` (voir PLAN.md).
- **Meubles construits par code** (js/meubles.js, T80 à T82) : frigos, comptoirs, chaises, fauteuils, bureaux et autos dans le jeu en qualité Moyenne et Haute (accord de Chris du 27/12, sans attendre ses mesures) ;
  la qualité Basse garde les anciens modèles. Ajouter un meuble : une fonction et une ligne dans MEUBLES, aux dimensions exactes de l'ancien. Lots suivants : voir PLAN.md.
- **28/12 — téléphone (T83, v0.100.0)** : couche tactile unique (js/tactile.js, js/tactile-ui.js), tout le style sous `body.tactile`. Essai sans téléphone :
  `start({ mobile: true })` de tests/browser.js (800 × 360, écran tactile) et `Input.dispatchTouchEvent` pour plusieurs doigts. Retour de Chris attendu sur son realme GT Neo2.
- **28/12 — APK (T85, v0.101.0)** : tout est dans docs/APK.md (clé, compilation, mises à jour, ce qui obligerait à réinstaller).
- **27/12 — audit externe reçu** : T68 à T79 faits (voir PLAN.md) ; reste la taille des pièces (niveaux 1 à 4). Le fichier de détails contient des spoilers.

### Les armes (T65, T66)
- Méthode validée par Chris sur le marteau-piqueur : modèle construit par code d'après une image, matériaux Standard avec reflets
  (les autres modèles du jeu restent en Lambert), pièces fusionnées par matériau, mains gantées, pièces mobiles animées.
- Armes décrites dans js/armes.js en pixels de la vue de profil des planches (planches absentes du dépôt) ; matériaux, mains, fusion : js/atelier.js.
  Réglages à l'écran : enMain() et VMS dans js/main.js (position `rest`, lacet, tangage, `teinte` = luminosité).
- Essai du marteau hors du jeu (vue éclatée, coupe, mur à démolir) : https://claude.ai/artifact/3rv4iTsF84M9tFzH2vzujJ (privé).
- 9 000 à 25 000 triangles et 25 maillages au plus par arme en main ; une seule dessinée à la fois. Mesure en rendu logiciel (niveau 1) :
  environ 14 i/s contre 16 à 17 avant, soit à peu près 15 % plus lent. **Fluidité sur l'iMac jamais mesurée : à demander à Chris en premier.**
  Si ça rame : alléger d'abord les armes les plus lourdes, puis passer les matériaux en Lambert.
- Le lance-roquettes n'a pas de pièce mobile. Les anciens modèles (assets/guns, assets/blaster) ne sont plus chargés mais restent dans le dépôt.
- Avis attendu de Chris : taille, position et luminosité de chaque arme, mains gantées.
- Défaut vu sur les captures (1280 × 720), pas corrigé : noms d'armes coupés dans la barre d'état (« LANCE-ROQUETT… », « RAYON RÉDUCTE… », « CANON CRYOGÉ… »).

### Pistes évoquées le 25/12, non décidées
- **Jack en 3D** : Chris a une image de face (bras écartés). Il peut tenter la démo Trellis 2 de Microsoft
  (huggingface.co/spaces/microsoft/TRELLIS.2, une image → .glb, sans squelette) et envoyer le .glb ; remplacerait les 4 vues du reflet.
- **Mur qui tombe morceau par morceau** sous le marteau-piqueur, comme dans l'essai : chantier à part.

## 1. Le projet
- FPS 3D dans le navigateur inspiré de Duke Nukem 3D, pour Chris (usage personnel). Three.js, sans outil de build, PWA.
- Dépôt GitHub `ChrisSorbadere/jack-hammer`, publié sur https://chrissorbadere.github.io/jack-hammer/ (push sur main = déploiement).
- Héros : Jack Hammer, mercenaire (crâne rasé, barbe, lunettes noires, gilet kaki). Ennemis : invasion de robots.
- Campagne prévue : 4 niveaux + boss (T16 → T20).
  - **Niveau 1 « Centre-ville envahi »** (`centre-ville`) : rue, parking, bureaux, toits ; + niveau secret « Entrepôt clandestin ».
  - **Niveau 2 « Métro et souterrains »** (`metro`, v0.72.0, livré le 12/12 par la tâche du samedi) : station, rame, tunnels, égouts, centrale.
  - **Niveau 3 « Spatioport »** (`spatioport`, v0.81.0, livré le 19/12 par la tâche du samedi) : hangars, terminal et tour de contrôle, entrepôts, quais.
  - **Niveau 4 « Vaisseau-mère »** (`vaisseau`, v0.84.0, livré le 26/12 par la tâche du samedi) : soute, couloirs, machines, pont et arène.
  - **Combat final « Le commandant »** (`boss`, v0.103.0, livré le 02/01 par la tâche du samedi) : quai des navettes, laboratoires, quartiers du commandant, salle du trône ; épilogue.

## 2. Comment travailler (rappel des points qui coûtent cher)
- Tout en français ; répliques du héros en anglais. Test d'abord, zéro régression, commits « Txx — … ».
- À chaque version : VERSION (js/main.js) + CACHE_VERSION (sw.js) ; tout nouveau .js dans ASSETS de sw.js.
- `npm test` (logique pure, ~7 s, 346 tests). Specs navigateur : `node --test --test-concurrency=1 tests/*.spec.js`
  (68 specs, **environ 17 minutes** : la lancer en arrière-plan avec un fichier journal et un délai d'au moins 30 min, puis attendre ;
  ne jamais en lancer deux à la fois).
- Le test de fluidité du niveau 1 (t16, « images/s comparables ») est une mesure relative en rendu logiciel qui varie beaucoup
  (51 à 78 % selon les essais, seuil 50 %) : en cas d'échec isolé, le relancer seul avant de conclure à une régression.
- Même consigne pour T45 (œil rouge avant le tir) : il échoue parfois dans la suite complète et passe seul (3 fois sur 3 le 26/12).
- **Publication** : le mode automatique bloque le `git push` sur main sans accord explicite de Chris → committer, résumer, puis lui
  demander « Je pousse … ? » en fin de message ; après le push : `gh api "repos/ChrisSorbadere/jack-hammer/actions/runs?per_page=1"` → « success ».
- Captures pour juger un rendu : petits scripts Playwright jetables (`?test&god&level=centre-ville`, robots passifs avec
  `e.type = null` avant « Nouvelle partie », placer `window.__jh.player`), à ne pas committer.
- Machine de référence : **l'iMac de Chris** — iMac 21,5" mi-2011 sous Linux Mint, SSD, 8 Go, carte **Radeon 6750M/6770M à 512 Mo**,
  écran 1920 × 1080. Chris a vu des baisses à 50 i/s. Voir §6 « Performance ».
- Réseau de l'espace de travail : seuls npm, GitHub et `dl.polyhaven.org` passent (pas d'itch.io, opengameart, quaternius.com, meshy…).
  **GitHub est la bonne source** : le dépôt `trebeljahr/quaternius-showcase` contient ≈ 1 500 modèles Quaternius en .glb (CC0, licences
  dans LICENSES.md) — packs utiles restants : Cyberpunk Game Kit (décor), Modular Sci-Fi, Sci-Fi Modular Gun, Ultimate Space Kit,
  Ultimate House Interior, personnages modulaires ; clone `--filter=blob:none --no-checkout` puis `git checkout HEAD -- <fichiers>`.

## 3. Ce qui existe (au-delà du moteur de base : armes, robots, sauvegardes, difficulté, déclencheurs, secrets…)
| Fonction | Où | Notes |
|---|---|---|
| Masquage des objets derrière les murs | js/sectors.js (seesPoint, Culler) | 592 → 215 appels de dessin au niveau 1 |
| Monter sur les objets | js/physics.js groundAt(…, y) | dessus des meubles et caisses = sol ; saut max ≈ 1,39 m |
| Butin des robots, cachettes à fouiller | js/loot.js | poubelles, cartons, bennes ; l'objet tombe aux pieds de Jack |
| Frigos et placards qui s'ouvrent | main.js (doorNodes) | tout modèle avec des pièces « door… » |
| Barre d'état années 90 | js/hud.js, index.html #bar | portraits de Chris : assets/hud/face-1…5.jpg ; T62 : menace, équipement + style, jauges d'armes, métal riveté |
| Reflet de Jack dans les miroirs | js/jack.js, js/mirrors.js | 4 vues photo (assets/jack), calque 1 vu seulement par les miroirs |
| Meubles réalistes | js/textures.js furnitureMaterial, boxUV | bois Poly Haven, grain métal/tissu, teintes réalistes |
| Voitures réalistes (piste 1) | js/textures.js carPart, js/assets.js | vitres/chromes/carrosserie avec reflets d'un ciel dessiné |
| Décalques (fenêtres, affiches, enseignes…) | js/decals.js, def.decals | regroupés par texture et secteur ; testés : sur mur plein, sans chevauchement |
| Lampadaires | niveau-1.js lamp() | lumière dans la tête ; sinon plafonnier ou rien (bulbKind) |
| Faisceau au-dessus des cartes-clés | js/worldmesh.js | pour repérer une carte posée en hauteur |
| Décoration intérieure | assets/decor (tab_, tap_, pos_, int_…), def.decals inner: true | 48 images Gemini ; masquées une à une derrière les murs |
| Sensation de tir (T30) | main.js shoot(), js/fx.js | recul de la vue, impacts et taches en instances (fx.counts()), tir dans la tête (TYPES.head, isHeadshot) |
| Pistolet, crosse, grenades (T31) | js/weapons.js, js/grenades.js | touches 4, V, G ; modèle : js/armes.js (T66) ; grenades : pas de mur fissuré |
| Moments forts (T41) | js/turret.js, js/water.js, main.js (trainFrame, mountTurret), levels/index.js followUp | tourelle, eau, rames, sorties et niveaux secrets |
| Groupes et arènes (T40) | enemies.js (squad, leader, panic, findCover), js/arenas.js | def.arenas ; warpIn() ; __jh.kill(nom) dans les tests |
| Carte automatique (T39) | js/automap.js, main.js drawMap | Tab ou M ; objet `map` (plan du secteur) ; sauvegardée |
| Robots Quaternius (T56) | js/robots.js, assets/robots, tools/prep-robot.mjs | 10 robots animés (CC0) + mini-boss bossMech ; aide robot() pour les niveaux |
| Mini-carte (T55) | js/minimap.js, main.js miniFrame | disque en haut à droite, tourne avec Jack ; option jh-minimap |
| Armes 7-8-9 (T38) | weapons.js (shrinker, cryo, drill), enemies.js shrinkMe/freeze | miroir renvoie le rayon (projectiles.js) ; code « jhstuff » |
| Ustensiles (T37) | js/items.js (Inventory), main.js useItem | N, H, X, [ ] Entrée ; player.items ; G.decoy ; hazard: 'toxic' |
| Mouvement (T36) | js/player.js (slide, prone, ladderAt) | C en courant = glissade ; conduits dès 0,65 m ; def.ladders |
| Nouveaux robots (T35) | js/enemies.js (kamikaze, shield, medic, boss1) | variantes teintées des 3 modèles ; barre du mini-boss #boss |
| Charges et mines (T34) | js/grenades.js (CHARGE), js/mines.js | touches 5 et 6 ; détonateur = weapons.detonator ; pas de mur fissuré ; mine au sol (T57) |
| Grenades en main (T57) | weapons.js (grenade, throwPower), main.js fireAction/grenHold | touche 0 ; clic maintenu = plus loin ; G reste |
| Médailles (T33) | js/medals.js | def.par, def.bonus ; records dans localStorage jh-medals |
| Décor vivant (T32) | js/breakables.js, usables.js defaultUse | def.fixtures (hydrant, fountain) ; lumières, vitres, néons, miroirs qui cassent (G.broken, sauvegardé) |
| Exécutions (T42) | js/feeding.js, enemies.js (stagger, halo), main.js execute() | robot à 20 % sonné → pied/crosse = santé ; piqueur → munitions ; brisé → éclats `shard` |
| Jauge de style, rang (T43) | js/style.js, main.js refreshStyle/showRank, #style | rang S-D au bilan, record jh-ranks ; style sauvegardé |
| Robots qui s'entretuent (T44) | projectiles.js (from), enemies.js provoke/rival/INFIGHT, main.js infightHit | même modèle : pas de querelle |
| Combat lisible (T45) | enemies.js (aimReady, flinchFrom, knock, cripple, WINDUP), main.js hitStop, crippled() | œil rouge + bip avant chaque tir ; arrêt sur image 40/70 ms |
| Robots qui parlent (T46) | js/chatter.js, main.js robotTalk, #robotsub | voix speechSynthesis française (sinon babil) ; `chatter.rng` réglable dans les tests |
| Décor cassable (T47) | breakables.js propBreak/propTarget, main.js breakProp | écrans, plantes, chaises, cartons, fruits, livres, lampes : rien à déclarer dans les niveaux ; G.broken.props |
| Améliorations d'armes (T48) | js/upgrades.js, weapons.js specOf/tryAlt, main.js altFire/showUpgrades | selon le rang en fin de niveau ; tir secondaire touche R ; carry.upgrades |
| Ambiance (T49) | js/mood.js, sfx.js reverb(), main.js lampsFrame/torchFrame/powerChanged | lampe torche L ; `power` dans les déclencheurs ; zones `eerie`, `reverb` |
| Décor de Chris (T50, T51) | assets/decor, niveau-1.js (WIN_ASPECT, SHOP, POSTER_ASPECT, INNER) | façades 2e série ; intérieurs `mag_*` |
| Sons de Chris | js/sfx.js | amb_toits, feux d'artifice (victoire), boîte à musique (`use: { sound: 'musicbox' }`) |
| Répliques de Jack (T52, T67) | assets/voice (118 MP3 + index.json), js/voice.js | générées par Chris (44 dernières : Muse), volume égalisé ; test : un fichier par réplique |
| Ambiances (T53, T54) | assets/sfx/amb_*.mp3, AMBIENCES (sfx.js) | 14 ambiances : out, in, chantier, metro, toits, bureaux, parking, hangar, controle, vaisseau, arene, tunnel, egouts, centrale |
| Yeux des robots, mini-carte ×2 et zoom (T58) | enemies.js glowOf/GLOW, minimap.js zoomStep/layerScale | yeux toujours allumés (ambre/rouge) pour le combat dans le noir ; zoom + et − (16/32/64 m), jh-minizoom |
| Musiques, ambiances de ville, bruitages (T59) | js/music.js (layersFor, combatState), sfx.js (BANK, ambiances à la demande) | lot de Chris du 18/12 ; couches calme/combat ; def.music |
| Intérieurs enrichis (T60) | js/furnish.js, levelmesh.js (wallKey, PLINTH), decals.js (buildFlats) | innerWall, furnish, plinthes, flats ; planches 1 à 8 de Chris attendues |
| Histoire et pluie (T63) | js/story.js, js/weather.js | intro, briefings, notes (NOTES[id]), mini-boss à phases ; pluie/éclairs/flaques (`weather: 'rain'`) |
| Niveau 2 « Métro et souterrains » (T17) | js/levels/niveau-2.js (id `metro`), tests/niveau2.test.js, t17-niveau2.spec.js | 4 zones + la rame, 7 secrets, mini-boss `boss2` ; solution dans docs/spoilers |
| Niveau 4 « Vaisseau-mère » (T19) | js/levels/niveau-4.js (id `vaisseau`), tests/niveau4.test.js, t19-niveau4.spec.js | 4 zones, 7 secrets, mini-boss `boss4`, passage à la nage ; solution dans docs/spoilers |
| Combat final (T20) | js/levels/boss.js (id `boss`), tests/boss.test.js, t20-boss.spec.js, t20-moteur.test.js | chef `commandant` protégé par 3 générateurs (`guard`), renforts aux phases (`phase`), épilogue (ENDING) ; solution dans docs/spoilers/niveau-5.md |
| Niveau 3 « Spatioport » (T18) | js/levels/niveau-3.js (id `spatioport`), tests/niveau3.test.js, t18-niveau3.spec.js | 4 zones, 7 secrets, robots Quaternius, mini-boss `bossMech` ; solution dans docs/spoilers |
| Armes construites par code (T66) | js/armes.js, js/atelier.js, enMain dans js/main.js, tests/t66-armes.* | glissière, pompe, canons rotatifs, lueurs ; objets au sol copiés d'un moule (pickupmesh.js armeSol) |
| Marteau-piqueur (T65) | js/marteau.js, buildDrill dans js/main.js, tests/t65-marteau.* | modèle construit par code, tenu à deux mains |

## 4. Outils de préparation des images et des sons (tools/)
- `cut-green.py [--outer] [--all] planche cols rows nom[:g,h,d,b] …` : planche d'éléments sur **fond vert** → WebP transparent (assets/decor),
  liseré retiré, rognage optionnel ; garde le plus gros élément de chaque case. `--outer` : ne retire que le vert relié au bord
  (croix de pharmacie verte conservée) ; `--all` : garde tous les morceaux d'une case (deux étagères séparées).
- `cut-posters.py [--dark] [--rect] planche cols rows noms…` : affiches sur fond blanc (ou noir avec --dark) → WebP transparent ;
  `--rect` : enseigne rectangulaire gardée opaque (lettrage sombre qui touche le fond).
- `make-jack.py face profil dos fiche` : détourage des vues de Jack pour le reflet.
- `prep-robot.mjs entree.glb sortie.json Idle,Walk,…` (T56) : robot animé .glb → .json (animations triées et renommées, texture 1024 px en JPEG) ;
  outils hors dépôt : `npm i --no-save @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions`, lancer le script depuis ce dossier.
- Ambiances reçues en MP3 (T53-T54) : pas de make-loop.py, les boucles de Chris raccordent déjà ; volume ramené à −20 LUFS et stéréo
  resserrée si les canaux s'opposent (mesure : corrélation gauche/droite négative). Répliques : −16 LUFS, mono 96 kb/s.
- `make-loop.py source.wav sortie.mp3 --start s --length 60 [--lowpass Hz]` : boucle d'ambiance sans couture.
- `glb2json.mjs`, `prep-gltf.mjs` : modèles .glb → glTF .json (la page ne sert pas les .glb).
- Images reçues de Chris le 12/12, déjà découpées (voir T50 et T51 dans PLAN.md) :
  - façades : devantures `shop_*2`, vitrines `vitrine_*2`, graffitis `graf_*2`, enseignes photo `ens_metro2`, `ens_cafe2`, `ens_superette2`,
    affiches `aff_*2` / `aff_*3`, fenêtres abîmées (`w_cracked`, `w_burnt`, `w_curtain`, `w_*2`), baies de bureaux `w3_*`, fenêtres en brique `w4_*` ;
  - intérieurs de commerces et de bars `mag_*` + `miroir_bar` (laverie, électronique, boulangerie, supérette, café, pharmacie, bar,
    versions saccagées `mag_*_pille`, `mag_mur_impacts`) ; proportions dans INNER (niveau-1.js) pour deco().
  - Le niveau 1 en utilise une partie (façades, supérette, café, cuisine) ; **le reste est pour les niveaux suivants**.

## 5. Ce qu'on attend de Chris
- **Retours du 18/12** : niveaux 1 et 2 bien, tout est fluide sur l'iMac ; combat dans le noir trop difficile → T58 (yeux visibles) ;
  mini-carte trop petite → T58 (×2, zoom). À vérifier avec lui : yeux assez visibles ? touches + et − pratiques sur son clavier ?
- **Écoute** : répliques de Jack (une prise ratée → renvoyer le MP3 sous le même nom) et ambiances (égouts un peu pauvres en gouttes :
  une couche de gouttes Freesound pourrait s'ajouter s'il le demande).
- **Musiques** : reçues le 18/12 (T59, synthèses générées par programme, d'après le LISEZ-MOI du zip) ; à faire juger à l'oreille par Chris.
- **Planches de décor du 18/12** : reçues et branchées (T61) ; pl_sprinkler écarté (vue de profil).
- **Performance** : ce qu'affiche `chrome://gpu` sur l'iMac et la fluidité des niveaux 1 et 2 depuis les images de décor du 12/12.
- **Voitures, piste 2** : vrais modèles 3D. Conseil donné le 12/12 : essayer **Meshy** gratuitement sur son site (100 crédits/mois,
  ≈ 3 modèles ; licence CC BY 4.0 en gratuit) avec UNE voiture (image ChatGPT de 3/4 sur fond blanc), télécharger le .glb et l'envoyer ;
  le connecteur Meshy exige l'abonnement Pro (20 $/mois) et ses fichiers ne passeraient pas le réseau de l'espace de travail.
  Higgsfield (payant, images/vidéos) et Unreal (autre moteur) : inutiles pour nous.
- **Jack en 3D animé** (facultatif) : Meshy ou personnages modulaires Quaternius + bibliothèque d'animations Quaternius (CC0) ;
  remplacerait les 4 vues photo du reflet.
- Images : Chris les produit avec ChatGPT ou **Gemini** (crédits limités). Prompts de **planches 3 × 2, vues parfaitement de face,
  fond vert pur #00FF00, aucun objet vert vif, pas de personnes, textes en français**. Il a écarté les balcons.
- Audio généré : Chris utilise **Muse (Meta)** ; il passe par des clips d'environ 10 s en mono 24 kHz et boucle → vérifier à l'analyse
  la répétition (autocorrélation des bandes), la stéréo (corrélation) et le volume avant d'intégrer ; lui dire honnêtement qu'on ne peut pas écouter.

## 6. La suite
- **Tâche planifiée « Jack Hammer — niveau de la semaine »** (samedi 08:54, Europe/Madrid) : T20 « Boss » livré le 02/01 : plus aucun niveau prévu, la tâche n'a plus rien à construire (à mettre en pause ou à réorienter avec Chris). Elle suit son propre prompt. **Avant de travailler un samedi, vérifier dans `git log` ce qu'elle a livré**
  et ne pas toucher à un niveau en cours ; si on publie pendant qu'elle travaille, elle devra intégrer nos commits (elle l'a fait le 12/12).
  Le niveau 4 utilisera la musique `vaisseau`, l'ambiance `vaisseau`/`arene`, les robots Quaternius et un mini-boss à lui.
  Leçon du niveau 3 (rendu logiciel) : les robots animés à squelette coûtent cher ; pas plus de 3 ou 4 visibles à la fois dans une grande
  salle, et découper les très grandes salles (murs pleins, îlots) pour limiter ce qui est vu d'un coup.
- **Séance du 25 au 26/12 (v0.81.0 → v0.83.0)** : T65 marteau-piqueur, T66 six armes d'après les planches de Chris, objets à ramasser
  invisibles corrigés (`drill`, `shrinker`, `cryo`, `shrinkcells`, `cryotank`), test T12c réparé (il mesurait l'arme et non le niveau, voir PIEGES).
- **Séance du 12/12 (après la passation du matin, v0.66.0 → v0.73.0)** :
  - T52 : 74 répliques de Jack branchées ; T53-T54 : 9 ambiances (Muse) ; T55 : mini-carte (disque en haut à droite, option
    « Mini-carte à l'écran », jh-minimap) — Chris l'a préférée aux autres repères de l'idée 22 ;
  - T56 : 10 robots Quaternius choisis par Chris sur planche (4 mechs, 6 cyber) + mini-boss « Mech de combat » ; bug corrigé : mesure
    d'un modèle animé à armature mise à l'échelle (PIEGES) ;
  - T17 (tâche du samedi) : niveau 2 ;
  - T57 : mines posées au sol (proximité 1,5 m, Jack ne les déclenche pas) et grenades en main sur la touche 0 (clic maintenu = plus loin, G reste).
- **Restent dans docs/IDEES-2.md** (rien de validé) : 22 (autres repères : noms des lieux, lumières qui guident, indice de Jack — non retenus),
  23 notes et histoire dans le décor, 24 mode survie, 25 fluidité sur l'iMac (résolution auto, réglages graphiques, KTX2). Lot 13 de IDEES.md.
- **Performance (discussion du 06-07/12, rien de codé)** : la mémoire de la carte (512 Mo) est la vraie limite.
  1. D'abord demander à Chris ce qu'affiche `chrome://gpu` (WebGL doit être « Hardware accelerated ») et
     `glxinfo -B | grep -E "Device|OpenGL version"` (paquet mesa-utils) ; lui conseiller le plein écran (F11) et les mises à jour Mint.
  2. Puis, côté jeu (lot 25) : textures compressées KTX2/Basis (≈ ÷4 à ÷6 en mémoire ; vérifier la doc three.js via Context7),
     résolution automatique sous 60 i/s, budget par niveau vérifié par les tests (mémoire des textures, appels de dessin, lumières).
  3. Découper un niveau en secteurs chargés à la demande : écarté pour l'instant.
- **Matériel (07/12)** : Chris envisage un mini-PC (Radeon 780M) + écran 24" ; rien d'acheté à notre connaissance. Si l'achat se fait,
  l'iMac reste la machine « petite config » pour tester.

## 7. Façon de travailler avec Chris
- Il préfère **prendre le temps et bien faire** ; aime le **réalisme photo** ; joue et signale des défauts précis (très utile).
- **Jamais de spoiler** sur un niveau (disposition, secrets, pièges, solution) ; on peut dire « c'est accessible, vérifié par un test ».
- Question ou problème signalé → analyser, proposer, puis lui demander avant de coder ; demande explicite → produire directement.
- Pour un choix : 1 à 4 questions à choix aux options courtes (il y répond bien) ; pour des visuels, une planche d'images numérotées.
- Réponses courtes : ce qui a changé, le numéro de version, ce qu'il peut tester ; travail silencieux pendant le code et les tests.
- Ne pas promettre d'« écouter » un son : on mesure (volume, répétition, stéréo) et on le dit.

## 8. Message de démarrage pour la nouvelle conversation (à coller)
> Je reprends le projet Jack Hammer (dépôt ChrisSorbadere/jack-hammer). Ajoute le dépôt à la session, clone-le, lis CLAUDE.md puis
> docs/PASSATION.md (commence par le §0), PLAN.md et PIEGES.md, lance `npm ci` et `npm test`. Regarde dans `git log` ce que la tâche
> du niveau 4 (26/12, 8 h 54) a livré, puis dis-moi en quelques lignes où on en est, sans rien dévoiler
> des niveaux, et ce qui attend de ma part. Ensuite : [ta demande].
