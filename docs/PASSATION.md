# Passation — Jack Hammer (état au 12/12/2026 matin, v0.66.0)

Document pour reprendre le travail dans une **nouvelle conversation**, sans relire tout l'historique.
À lire après CLAUDE.md (règles) ; le détail est dans PLAN.md (tâches et « Écarts »), PIEGES.md (erreurs à ne pas refaire)
et CAHIER-DES-CHARGES.md (périmètre). **Ne pas ouvrir docs/spoilers/ devant Chris** (solutions des niveaux).

## 1. Le projet
- FPS 3D dans le navigateur inspiré de Duke Nukem 3D, pour Chris (usage personnel). Three.js, sans outil de build, PWA.
- Dépôt GitHub `ChrisSorbadere/jack-hammer`, publié sur https://chrissorbadere.github.io/jack-hammer/ (push sur main = déploiement).
- Héros : Jack Hammer, mercenaire (crâne rasé, barbe, lunettes noires, gilet kaki). Ennemis : invasion de robots.
- Campagne prévue : 4 niveaux + boss (T16 → T20). **Niveau 1 « Centre-ville envahi » fait** (rue, parking, bureaux, toits), plus un niveau secret (« Entrepôt clandestin », par une sortie secrète du niveau 1). **Niveau 2 « Métro et souterrains » fait le 12/12** (v0.72.0, tâche du samedi : station, tunnels, égouts, centrale ; id `metro`). Prochain : T18 spatioport.

## 2. Comment travailler (rappel des points qui coûtent cher)
- Tout en français ; répliques du héros en anglais. Test d'abord, zéro régression, commits « Txx — … ».
- À chaque version : VERSION (js/main.js) + CACHE_VERSION (sw.js) ; tout nouveau .js dans ASSETS de sw.js.
- `npm test` (logique pure, ~2 s, 243 tests). Specs navigateur : `node --test --test-concurrency=1 tests/*.spec.js`
  (56 specs, **plus de 13 minutes** : la lancer en arrière-plan avec un fichier journal, et ne jamais en lancer deux à la fois).
- Après le push : `gh api "repos/ChrisSorbadere/jack-hammer/actions/runs?per_page=1"` → vérifier « success ».
- Captures pour juger un rendu : petits scripts Playwright jetables (`?test&god&level=centre-ville`, robots passifs avec
  `e.type = null` avant « Nouvelle partie », placer `window.__jh.player`), à ne pas committer.
- Machine de référence : **l'iMac de Chris** — iMac 21,5" mi-2011 (iMac12,1) sous Linux Mint, SSD, 8 Go, carte **Radeon 6750M/6770M
  à 512 Mo seulement** (non remplaçable raisonnablement), écran 1920 × 1080. Chris a vu des baisses à 50 i/s et a dû baisser la
  résolution. Le PC Linux est abandonné (décision du 06/12). Voir §6 « Performance » et « Matériel ».
- Réseau : seuls npm, GitHub et `dl.polyhaven.org` (URL directes de textures) passent. Pas d'ambientCG, pas de démos hf.space.

## 3. Ce qui existe (au-delà du moteur de base : armes, robots, sauvegardes, difficulté, déclencheurs, secrets…)
| Fonction | Où | Notes |
|---|---|---|
| Masquage des objets derrière les murs | js/sectors.js (seesPoint, Culler) | 592 → 215 appels de dessin au niveau 1 |
| Monter sur les objets | js/physics.js groundAt(…, y) | dessus des meubles et caisses = sol ; saut max ≈ 1,39 m |
| Butin des robots, cachettes à fouiller | js/loot.js | poubelles, cartons, bennes ; l'objet tombe aux pieds de Jack |
| Frigos et placards qui s'ouvrent | main.js (doorNodes) | tout modèle avec des pièces « door… » |
| Barre d'état années 90 | js/hud.js, index.html #bar | portraits de Chris : assets/hud/face-1…5.jpg |
| Reflet de Jack dans les miroirs | js/jack.js, js/mirrors.js | 4 vues photo (assets/jack), calque 1 vu seulement par les miroirs |
| Meubles réalistes | js/textures.js furnitureMaterial, boxUV | bois Poly Haven, grain métal/tissu, teintes réalistes |
| Voitures réalistes (piste 1) | js/textures.js carPart, js/assets.js | vitres/chromes/carrosserie avec reflets d'un ciel dessiné |
| Décalques (fenêtres, affiches, enseignes…) | js/decals.js, def.decals | regroupés par texture et secteur ; testés : sur mur plein, sans chevauchement |
| Lampadaires | niveau-1.js lamp() | lumière dans la tête ; sinon plafonnier ou rien (bulbKind) |
| Faisceau au-dessus des cartes-clés | js/worldmesh.js | pour repérer une carte posée en hauteur |
| Décoration intérieure | assets/decor (tab_, tap_, pos_, int_…), def.decals inner: true | 48 images Gemini ; masquées une à une derrière les murs |
| Sensation de tir (T30) | main.js shoot(), js/fx.js | recul de la vue, impacts et taches en instances (fx.counts()), tir dans la tête (TYPES.head, isHeadshot) |
| Pistolet, crosse, grenades (T31) | js/weapons.js, js/grenades.js | touches 4, V, G ; pistolet dessiné (buildPistol) ; grenades : pas de mur fissuré |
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

## 4. Outils de préparation des images et des sons (tools/)
- `cut-green.py [--outer] [--all] planche cols rows nom[:g,h,d,b] …` : planche d'éléments sur **fond vert** → WebP transparent (assets/decor),
  liseré retiré, rognage optionnel ; garde le plus gros élément de chaque case. `--outer` : ne retire que le vert relié au bord
  (croix de pharmacie verte conservée) ; `--all` : garde tous les morceaux d'une case (deux étagères séparées).
- `cut-posters.py [--dark] [--rect] planche cols rows noms…` : affiches sur fond blanc (ou noir avec --dark) → WebP transparent ;
  `--rect` : enseigne rectangulaire gardée opaque (lettrage sombre qui touche le fond).
- `make-jack.py face profil dos fiche` : détourage des vues de Jack pour le reflet.
- `make-loop.py source.wav sortie.mp3 --start s --length 60 [--lowpass Hz]` : boucle d'ambiance sans couture.
- `glb2json.mjs`, `prep-gltf.mjs` : modèles .glb → glTF .json (la page ne sert pas les .glb).
- Images reçues de Chris le 12/12, déjà découpées (voir T50 et T51 dans PLAN.md) :
  - façades : devantures `shop_*2`, vitrines `vitrine_*2`, graffitis `graf_*2`, enseignes photo `ens_metro2`, `ens_cafe2`, `ens_superette2`,
    affiches `aff_*2` / `aff_*3`, fenêtres abîmées (`w_cracked`, `w_burnt`, `w_curtain`, `w_*2`), baies de bureaux `w3_*`, fenêtres en brique `w4_*` ;
  - intérieurs de commerces et de bars `mag_*` + `miroir_bar` (laverie, électronique, boulangerie, supérette, café, pharmacie, bar,
    versions saccagées `mag_*_pille`, `mag_mur_impacts`) ; proportions dans INNER (niveau-1.js) pour deco().
  - Le niveau 1 en utilise une partie (façades, supérette, café, cuisine) ; **le reste est pour les niveaux suivants**.

## 5. Ce qu'on attend de Chris
- **Voix de Jack** : essai ElevenLabs Voice Design envoyé le 12/12 (description et texte d'essai donnés dans la conversation).
  Mesuré : très grave (≈ 84 Hz, jusqu'à 67 Hz), peu de variation de hauteur (flegme), débit posé avec des pauses avant les chutes,
  prise propre, −20 LUFS. **À confirmer par Chris à l'écoute** : rire « [chuckles] » joué (et non lu), accent américain, ironie.
  S'il la garde : voix enregistrée « Jack Hammer », réglages figés, puis toutes les répliques de docs/repliques.md générées avec elle.
- **Ambiances** : toutes reçues le 12/12 (T53, T54). Égouts un peu pauvres en gouttes : une couche de gouttes (Freesound) pourrait s'ajouter si Chris le demande. Sources conseillées : Sonniss GDC, Freesound (CC0), BBC (usage perso).
- **Répliques MP3** : les 74 reçues et branchées le 12/12 (T52, v0.67.0). Toute nouvelle réplique ajoutée à voice.js doit être générée avec la même voix.
- **Musiques** MP3 (T15, moteur prêt).
- **Sons** (synthétisés pour l'instant) : chasse d'eau, eau qui coule / jet, verre brisé, canette, bips d'arcade, néon qui grésille.
- **Son temps au niveau 1** pour ajuster `par` ; ce qu'affiche `chrome://gpu` sur l'iMac (performance).
- **Voitures, piste 2** : vrais modèles 3D (image ChatGPT de 3/4 sur fond blanc → Hunyuan3D-2mv ou TRELLIS sur huggingface.co/spaces
  → .glb) ; à alléger (gltfpack) et brancher. Proposer d'essayer d'abord une seule voiture.
- **Jack en 3D animé** (facultatif) : même chaîne + Mixamo (squelette et animations) ; remplacerait les 4 vues photo du reflet.
- Images : Chris les produit avec ChatGPT ou **Gemini** (crédits limités par jour). Lui donner des prompts de **planches 3 × 2, vues
  parfaitement de face, fond vert pur #00FF00, aucun objet vert vif, pas de personnes, textes en français** (modèles de prompts
  dans la conversation du 12/12 : bar, café, supérette, pharmacie, boulangerie, laverie-électronique, versions saccagées). Il a écarté les balcons.

## 6. La suite
- **Tâche planifiée « Jack Hammer — niveau de la semaine »** (samedi 08:54, Europe/Madrid) : séance du **12/12 → niveau 2,
  T17 « Métro et souterrains »** (station, tunnels, égouts, centrale). Elle suit son propre prompt (lecture de CLAUDE.md, PLAN, etc.).
  **Avant de travailler, vérifier dans `git log` si elle a déjà livré le niveau 2** (et ne pas toucher à un niveau en cours).
  Le niveau 2 doit utiliser : échelles, conduits bas, sol toxique + bottes, charges/mines, nouveaux robots + 1 mini-boss, par/bonus,
  pannes de courant et lampe torche, zones `eerie` et `reverb: 'tunnel'`, enseigne `ens_metro2`, intérieurs `mag_*` (voir CLAUDE.md).
- **Séance des 11 et 12/12 (v0.57.0 → v0.66.0)** :
  - lots 14 à 21 de docs/IDEES-2.md faits (T42-T49) : exécutions, jauge de style et rang S-D, robots qui s'entretuent, combat lisible
    (œil rouge avant le tir, sursaut, arrêt sur image, robot estropié), robots qui parlent, décor cassable, améliorations d'armes
    (**décision de Chris : automatiques selon le rang**, S 3 / A 2 / B-C 1 / D 0 ; tir secondaire touche R), ambiance (lampe torche L,
    grésillements, pannes, salles inquiétantes, écho) ;
  - T50 et T51 : images de décor de Chris (façades, puis intérieurs de commerces et de bars) ;
  - bug corrigé (voir PIEGES) : robot rendu passif pendant son annonce de tir → image figée ; T7, T10, T12h ne sont plus aléatoires.
- **Restent dans docs/IDEES-2.md** (rien de validé) : 22 repères pour ne pas se perdre, 23 notes et histoire dans le décor, 24 mode survie,
  25 fluidité sur l'iMac (résolution auto, réglages graphiques, KTX2). Et le lot 13 de docs/IDEES.md (musique dynamique, dès les MP3).
- Pistes ouvertes : voitures piste 2, modèle 3D de Jack, ambiances, musiques et répliques.
- **Performance (discussion du 06-07/12, rien de codé)** : la mémoire de la carte (512 Mo) est la vraie limite.
  1. D'abord demander à Chris ce qu'affiche `chrome://gpu` (WebGL doit être « Hardware accelerated ») et
     `glxinfo -B | grep -E "Device|OpenGL version"` (paquet mesa-utils) ; lui conseiller le plein écran (F11) et les mises à jour Mint.
  2. Puis, côté jeu (lot 25) : textures compressées KTX2/Basis (≈ ÷4 à ÷6 en mémoire ; décodeur three.js ≈ 0,5 Mo ; outil de conversion
     à trouver et tester — vérifier la doc three.js via Context7), résolution automatique sous 60 i/s,
     budget par niveau vérifié par les tests (mémoire des textures, appels de dessin, lumières). Les images de décor ajoutées
     le 12/12 (≈ 85 de plus) pèsent en mémoire graphique : à mesurer au niveau 1 sur l'iMac.
  3. Découper un niveau en secteurs chargés à la demande : écarté pour l'instant (gain faible, modèles partagés entre zones).
- **Matériel (07/12)** : Chris envisage un mini-PC (Radeon 780M) + écran 24" ; rien d'acheté. Si l'achat se fait, l'iMac reste
  la machine « petite config » pour tester, et l'aider à installer Linux Mint sur le mini-PC.

## 7. Façon de travailler avec Chris
- Il préfère **prendre le temps et bien faire** ; aime le **réalisme photo** ; joue et signale des défauts précis (très utile).
- **Jamais de spoiler** sur un niveau (disposition, secrets, pièges, solution) ; on peut dire « c'est accessible, vérifié par un test ».
- Réponses courtes : ce qui a changé, le numéro de version, ce qu'il peut tester ; puis le rappel des ambiances.
- Pour une demande lourde ou ambiguë : 1 à 4 questions à choix (il y répond bien), puis on avance.

## 8. Message de démarrage pour la nouvelle conversation (à coller)
> Je reprends le projet Jack Hammer (dépôt ChrisSorbadere/jack-hammer). Ajoute le dépôt à la session, clone-le, lis CLAUDE.md puis
> docs/PASSATION.md, docs/IDEES-2.md, PLAN.md et PIEGES.md, lance `npm ci` et `npm test`, regarde dans `git log` ce que la tâche du samedi
> a livré, puis dis-moi en quelques lignes où on en est et ce qui attend de ma part. Ensuite : [ta demande].
