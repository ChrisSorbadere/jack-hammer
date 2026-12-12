# Passation — Jack Hammer (état au 12/12/2026, v0.66.0)

Document pour reprendre le travail dans une **nouvelle conversation**, sans relire tout l'historique.
À lire après CLAUDE.md (règles) ; le détail est dans PLAN.md (tâches et « Écarts »), PIEGES.md (erreurs à ne pas refaire)
et CAHIER-DES-CHARGES.md (périmètre). **Ne pas ouvrir docs/spoilers/ devant Chris** (solutions des niveaux).

## 1. Le projet
- FPS 3D dans le navigateur inspiré de Duke Nukem 3D, pour Chris (usage personnel). Three.js, sans outil de build, PWA.
- Dépôt GitHub `ChrisSorbadere/jack-hammer`, publié sur https://chrissorbadere.github.io/jack-hammer/ (push sur main = déploiement).
- Héros : Jack Hammer, mercenaire (crâne rasé, barbe, lunettes noires, gilet kaki). Ennemis : invasion de robots.
- Campagne prévue : 4 niveaux + boss (T16 → T20). **Niveau 1 « Centre-ville envahi » fait** (rue, parking, bureaux, toits), plus un niveau secret (« Entrepôt clandestin », par une sortie secrète du niveau 1).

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
| Armes 7-8-9 (T38) | weapons.js (shrinker, cryo, drill), enemies.js shrinkMe/freeze | miroir renvoie le rayon (projectiles.js) ; code « jhstuff » |
| Ustensiles (T37) | js/items.js (Inventory), main.js useItem | N, H, X, [ ] Entrée ; player.items ; G.decoy ; hazard: 'toxic' |
| Mouvement (T36) | js/player.js (slide, prone, ladderAt) | C en courant = glissade ; conduits dès 0,65 m ; def.ladders |
| Nouveaux robots (T35) | js/enemies.js (kamikaze, shield, medic, boss1) | variantes teintées des 3 modèles ; barre du mini-boss #boss |
| Charges et mines (T34) | js/grenades.js (CHARGE), js/mines.js | touches 5 et 6 ; détonateur = weapons.detonator ; pas de mur fissuré |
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
| Sons de Chris | js/sfx.js | amb_toits, feux d'artifice (victoire), boîte à musique (`use: { sound: 'musicbox' }`) |

## 4. Outils de préparation des images et des sons (tools/)
- `cut-green.py planche cols rows nom[:g,h,d,b] …` : planche d'éléments sur **fond vert** → WebP transparent, liseré retiré, rognage optionnel ;
  ne garde que le plus gros élément de chaque case (un voisin qui déborde ne laisse plus de lamelle). Gemini produit aussi de bonnes planches.
- `cut-posters.py [--dark] [--rect] planche cols rows noms…` : planche d'affiches sur fond blanc (ou noir avec --dark) → WebP transparent ;
  --rect : enseigne rectangulaire gardée opaque (lettrage sombre qui touche le fond).
- `cut-green.py --outer …` : ne retire que le vert relié au bord (un néon vert dans l'image reste).
- Images de Chris du 12/12 (2e série de façades, enseignes photo, affiches, fenêtres) : voir T50 dans PLAN.md ; le niveau 1 en utilise une partie.
- Intérieurs de commerces et de bars (Gemini, 12/12) : images `mag_*` (T51) ; `cut-green.py --all` garde tous les morceaux d'une case.
- Voix de Jack : Chris a fait un essai ElevenLabs Voice Design (12/12) ; mesuré : très grave (≈ 84 Hz), débit posé, prise propre.
  S'il la garde, toutes les répliques (docs/repliques.md) seront générées avec cette voix enregistrée « Jack Hammer ».
- `make-jack.py face profil dos fiche` : détourage des vues de Jack pour le reflet.
- `make-loop.py source.wav sortie.mp3 --start s --length 60 [--lowpass Hz]` : boucle d'ambiance sans couture.
- `glb2json.mjs`, `prep-gltf.mjs` : modèles .glb → glTF .json (la page ne sert pas les .glb).

## 5. Ce qu'on attend de Chris
- **Ambiances** (case ouverte dans PLAN.md, rappel à chaque réponse) : bureaux, parking, tunnels, égouts, centrale, hangars,
  salle de contrôle, vaisseau, arène (les toits sont faits). Sources conseillées : Sonniss GDC, Freesound (CC0), BBC (usage perso).
- **Répliques MP3** (ElevenLabs, textes dans docs/repliques.md) et **musiques** MP3 (T15, moteur prêt).
- **Voitures, piste 2** : vrais modèles 3D (image ChatGPT de 3/4 sur fond blanc → Hunyuan3D-2mv ou TRELLIS sur huggingface.co/spaces
  → .glb) ; à alléger (gltfpack) et brancher. Proposer d'essayer d'abord une seule voiture.
- **Jack en 3D animé** (facultatif) : même chaîne + Mixamo (squelette et animations) ; remplacerait les 4 vues photo du reflet.
- Chris produit volontiers des images avec ChatGPT (crédits limités par jour) : demander des **planches en grille, vues de face,
  sur fond vert pur #00FF00**. Il a écarté les balcons. Affiches non utilisées au niveau 1 : réutilisables plus tard.

## 6. La suite
- **Tâche planifiée « Jack Hammer — niveau de la semaine »** (samedi 08:54, Europe/Madrid) : prochaine séance le **12/12 → niveau 2,
  T17 « Métro et souterrains »** (station, tunnels, égouts, centrale). Elle suit son propre prompt (lecture de CLAUDE.md, PLAN, etc.).
  Penser à y réutiliser : décalques (affiches, enseignes, devantures), décoration intérieure (inner, dont hublot, guichet, verrière, radiateur
  encore inutilisés), lamp(), sièges bien orientés, cachettes, meubles à portes.
- Pistes ouvertes : voitures piste 2, modèle 3D de Jack, ambiances, musiques et répliques.
- **Idées tirées des grands FPS** (Duke Nukem 3D, Halo, Ion Fury, Prodeus, Dusk, Shadow Warrior) : 13 lots proposés dans
  **docs/IDEES.md**. Lots 1 à 12 faits les 10 et 11/12 (v0.46.0-0.56.0, T30-T41) ; niveau secret « Entrepôt clandestin » (docs/spoilers/secret-1.md). Humour de Jack : déjanté, vantard. Reste le lot 13
  (musique dynamique, dès les MP3).
- **Idées, 2ᵉ série (11/12, rien de validé)** : comparaison avec Doom Eternal, Ultrakill, Doom, Selaco, Cultic, Turbo Overkill →
  12 lots (14 à 25) dans **docs/IDEES-2.md**. **Lots 14 à 20 faits (T42-T48, v0.57.0-0.63.0)** : exécutions, jauge de style et rang S-D, robots qui
  s'entretuent, combat lisible, robots qui parlent, décor cassable, améliorations d'armes (automatiques selon le rang), ambiance (lot 21, T49, v0.64.0). Restent :
  repères, notes à lire, mode survie, fluidité (résolution auto, KTX2). Tous légers pour l'iMac.
  Le niveau 2 (samedi) doit utiliser les nouveautés : échelles, conduits bas, sol toxique + bottes, charges/mines, nouveaux robots + 1 mini-boss,
  par/bonus, bouches d'incendie… (voir CLAUDE.md). Code de triche « jhstuff » pour tester tout l'arsenal. Demander à Chris son temps au niveau 1 pour ajuster `par`.
- **Sons à demander à Chris** (synthétisés pour l'instant) : chasse d'eau, eau qui coule / jet, verre brisé, canette, bips d'arcade, néon qui grésille.
- **Performance (discussion du 06-07/12, rien de codé)** : la mémoire de la carte (512 Mo) est la vraie limite.
  1. D'abord demander à Chris ce qu'affiche `chrome://gpu` (WebGL doit être « Hardware accelerated ») et
     `glxinfo -B | grep -E "Device|OpenGL version"` (paquet mesa-utils) ; lui conseiller le plein écran (F11) et les mises à jour Mint.
  2. Puis, côté jeu : textures compressées KTX2/Basis (≈ ÷4 à ÷6 en mémoire ; décodeur three.js ≈ 0,5 Mo ; outil de conversion
     à trouver et tester dans l'environnement — vérifier la doc three.js via Context7), résolution automatique sous 60 i/s,
     budget par niveau vérifié par les tests (mémoire des textures, appels de dessin, lumières).
  3. Découper un niveau en secteurs chargés à la demande : écarté pour l'instant (gain faible, modèles partagés entre zones).
  - Mesure du 06/12 : 36 images de décoration = 0,9 Mo à télécharger, ≈ 52 Mo en mémoire graphique ; appels de dessin
    inchangés grâce au masquage (335 au départ du niveau 1).
- **Matériel (07/12)** : Chris envisage un mini-PC (Radeon 780M) + écran 24". Configurations comparées : Minisforum UM870 Slim
  32/1 To ≈ 749 € (Amazon.es) ; GMKtec K8 Plus ≈ 919 € complet ou 389,99 € sans mémoire ni disque ; Beelink SER8 ≈ 969 € ;
  écrans Viewsonic VA2432-MHD-3 ≈ 93 € ou Lenovo L24-4C 144 Hz ≈ 120 € (PcComponentes). Rien d'acheté. Si l'achat se fait,
  l'iMac reste la machine « petite config » pour tester, et l'aider à installer Linux Mint sur le mini-PC.

## 7. Façon de travailler avec Chris
- Il préfère **prendre le temps et bien faire** ; aime le **réalisme photo** ; joue et signale des défauts précis (très utile).
- **Jamais de spoiler** sur un niveau (disposition, secrets, pièges, solution) ; on peut dire « c'est accessible, vérifié par un test ».
- Réponses courtes : ce qui a changé, le numéro de version, ce qu'il peut tester ; puis le rappel des ambiances.
- Pour une demande lourde ou ambiguë : 1 à 4 questions à choix (il y répond bien), puis on avance.

## 8. Message de démarrage pour la nouvelle conversation (à coller)
> Je reprends le projet Jack Hammer (dépôt ChrisSorbadere/jack-hammer). Ajoute le dépôt à la session, clone-le, lis CLAUDE.md puis
> docs/PASSATION.md, docs/IDEES-2.md, PLAN.md et PIEGES.md, lance `npm ci` et `npm test`, puis dis-moi en quelques lignes où on en est et ce qui
> attend de ma part. Ensuite : [ta demande].
