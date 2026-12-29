# PIEGES — Jack Hammer

## À retenir
- [2026-11-30] Retirer un obstacle avec splice(indexOf(b), 1) supprime le DERNIER obstacle si b est absent (Chris traversait le camion après un chargement) — Faire plutôt : removeBox(lvl, box) de level.js, toujours.
- [2026-11-30] Les fichiers de assets/ restent en cache d'une version à l'autre (jh-assets-N) — Faire plutôt : si un fichier est remplacé sous le même nom, incrémenter ASSET_CACHE dans sw.js ; les listes index.json passent par le réseau.
- [2026-11-30] Lettres de légende écrasées par une boucle (escalier 'qrtuvwxy' a écrasé 'h', 'd', 'v') — Faire plutôt : vérifier les doublons (garde-fou dans test-street.js) avant d'ajouter une lettre.
- [2026-11-29] Le code (HTML/JS) doit toujours venir du réseau, sinon Chris voit l'ancienne version — Faire plutôt : service worker « réseau d'abord » pour le code, « cache d'abord » seulement pour assets/ et lib/ ; incrémenter CACHE_VERSION à chaque version.
- [2026-11-29] La page d'aperçu Claude ne sert pas les .glb ni les .bin — Faire plutôt : convertir les modèles en glTF .json (tools/glb2json.mjs, tools/prep-gltf.mjs).
- [2026-11-29] Le PC de Chris (Intel intégré) est limité par le nombre de pixels — Faire plutôt : garder la résolution adaptative, matériaux Lambert, pas d'ombres hors qualité Haute.

- [2026-12-05] Three.js dessine tout ce qui est dans le champ de vision, même derrière un mur (niveau 1 : 592 appels de dessin au départ) — Faire plutôt : tout objet du niveau passe par le masquage (Culler de sectors.js, support « holder » dans loadLevel) ; mesurer appels et triangles avec renderer.info (autoReset coupé) à chaque niveau.
- [2026-12-05] Les éclats rouges d'un robot détruit dépendent de son nom (« rampant… ») — Faire plutôt : nommer les mini-araignées « rampant-… » (helper crawler du niveau 1).

- [2026-12-06] Chaque lumière dessinait une boule à sa position : dehors, des ampoules flottaient loin des lampadaires (signalé par Chris) — Faire plutôt : lumières de lampadaire via lamp() (tête mesurée sur le modèle), bulb: true seulement là ; les modèles Kenney n'ont pas tous la même face avant (banc urbain, WC) : vérifier le dossier avant d'orienter un siège.

- [2026-12-10] Specs sur une salle d'essai chargée par window.__jh.loadLevel : des tirs qui « ne touchent rien » venaient d'un départ DANS un mur (case de bordure) ou d'un robot passif qui marchait quand même (réveillé par le bruit) — Faire plutôt : vérifier les cases (x = 2i+1) avant d'écrire le test, et rendre les robots immobiles avec `type = { ...type, sight: 0, speed: 0 }`.
- [2026-12-10] `#bar .cell { flex: 1 }` l'emporte sur `#st-arms { … }` (spécificité) : la case des armes restait étroite — Faire plutôt : `#bar #st-arms`.
- [2026-12-10] Ne jamais modifier les fichiers du jeu pendant que la suite Playwright tourne (elle les relit à chaque page) : écrire les nouveaux modules à part, intégrer après.

## Pièges rencontrés
- [2026-11-30] Renommage trop large en T4 (floorTex → baseFloorTex) : tous les sols rendus en béton pendant 8 versions sans qu'aucun test le voie — Faire plutôt : un test vérifie les textures réellement présentes dans la scène (t12d).
- [2026-11-30] Une porte qu'un déclencheur referme pendant que le joueur est dans l'encadrement restait ouverte (sécurité anti-écrasement) — Faire plutôt : drapeau `closing`, fermeture dès que le joueur est passé. Specs Playwright parfois lentes en parallèle (T3, T9) : relancer seules avant de conclure.
- 2026-11-30 : la case du local s'est retrouvée « à ciel ouvert, sol à 2 m » : la lettre 'v' était aussi une marche d'escalier. Renommée 'c', garde-fou ajouté.
- 2026-11-29 : v0.3.1 invisible chez Chris malgré le déploiement réussi : l'ancien service worker servait le JS depuis son cache. Corrigé en v0.3.2 (réseau d'abord + rechargement auto à la mise à jour).

## Robot rendu passif (`e.type = null`) pendant son annonce de tir (12/12)
- T45 : `update()` lisait `this.type.windup` alors que les tests mettent `e.type = null` ; l'exception arrêtait toute l'image
  (plus rien ne bouge, sous-titres figés) → T7, T10 et T12h échouaient au hasard dans la suite. Toute lecture de `this.type`
  dans `update()` doit supporter `type === null`.

## Modèle animé minuscule (12/12)
- T56 : une armature mise à l'échelle (os ×100, robots « cyber » de Quaternius) faisait mesurer à loadModel une boîte 100 fois trop
  grande (matrices des os pas encore calculées après le clonage) → robot de quelques centimètres, invisible. Toujours mettre à jour
  les matrices (`updateMatrixWorld(true)` + `computeBoundingBox()` des maillages animés) avant de mesurer un modèle animé.

## Test T45 (œil avant le tir) instable dans la suite complète (18/12)
- Dans la suite complète (machine chargée), le tir part parfois entre l'attente « aimT < 0,15 » et la lecture de l'œil (proj: 1, a: null) :
  échec 2 fois sur 4, toujours réussi relancé seul. Relancer seul avant de conclure ; à fiabiliser (lire l'œil dans la même évaluation que l'attente).

## Orientation des décalques : π et −π sont le même mur (18/12)
- Comparer deux orientations avec `Math.cos(a - b) > 0.999` (samePlane, furnish.js), jamais `a === b` : Math.atan2(-0, -1) donne −π
  alors que les niveaux écrivent Math.PI ; le test de chevauchement passait à côté et des affiches se superposaient.
- Avant de livrer un décor automatique : captures de TOUTES les pièces touchées (script jetable par pièce, deux vues), pas seulement de quelques-unes.

## `renderer.info` ne compte que le dernier rendu (26/12)
- T66 : le test T12c lisait `renderer.info.render.triangles` en fin d'image, donc les triangles de l'ARME en main (dernier rendu), jamais ceux
  du niveau. Il a échoué quand l'arme a changé. Pour mesurer le niveau : compter dans `onBeforeRender` de ses maillages.

## Décalque sur un bloc plein au milieu d'une salle (26/12)
- T19 : sur la face d'un conteneur ou d'un pilier, la rotation est celle du mur de la pièce qui la regarde : face sud du bloc = « mur nord »
  de la pièce (rot 0), face est = « mur ouest » (π/2). Quatre affiches mal tournées ou posées entre deux cases ; le test « mur plein derrière,
  espace devant » les a toutes trouvées : le lancer avant toute capture.

## Audit externe (27/12)
- « Recommencer le niveau » rechargeait `LEVEL_DEF` (le niveau de la page) : les tests n'essayaient ce bouton que sur la rue d'essai — Faire plutôt : tester la mort et la reprise après un vrai passage de niveau (T68).
- `restore({ ...G, … })` travaille sur une copie : ce qu'il écrit directement sur `g` (returnAfter) était perdu — Faire plutôt : réécrire ces champs sur `G` dans loadSave.
- Retirer un groupe de la scène ne libère rien sur la carte graphique — Faire plutôt : release() de js/liberer.js (T70), et charger une seule fois les textures communes (vues de Jack).

## Commandes tactiles (28/12)
- Un appui très bref peut commencer et finir entre deux pas de simulation : `input.release` ne retire l'action qu'après un pas (`flush`).
- Après un toucher, Chrome envoie aussi un faux clic de souris (donc un tir) : `preventDefault` sur `touchstart` dans la couche tactile.
- La sélection « tactile ou souris » suit le dernier appareil utilisé (pointerType), jamais seulement `matchMedia` : un PC peut avoir les deux.
- Un téléphone à affichage agrandi n'a qu'environ 600 × 270 points : jamais de minimum en px dans la couche tactile, tout en dvh ou `var(--u)` (T84).
- APK : un paquet de mise à jour ne contient pas tout assets/ (78 Mo) mais seulement ce qui diffère de apk/base-assets.json ; le reste est lu dans l'APK par MainActivity.java. Régénérer ces empreintes ferait disparaître des images chez Chris (T85).
- APK : modules natifs par `Capacitor.registerPlugin`, jamais `Capacitor.Plugins.X` ; ni service worker ni `requestFullscreen` dans l'APK (T85).
- APK : pas de `android:appCategory="game"` : le realme de Chris range alors l'appli dans « Jeux » et elle disparaît de la liste des applis (T86).
- `G.fresh` (niveau prêt et jamais joué) doit être faux dès qu'on joue : remis à faux dans play(). Tester « Recommencer » plusieurs fois de suite, pas une seule (T87).
- `groundAt` vaut −Infinity quand les quatre coins sont dans un mur, et −Infinity + … donne NaN : toujours tester `Number.isFinite` avant d'en faire une hauteur. Un NaN dans le regard ou la position de Jack = écran noir définitif, HUD intact (T90).
- Déplacer un corps sans passer par moveCircle (bousculade, recul) peut l'enfoncer dans un mur (T90).
- La boucle `frame` attrape les erreurs et les renvoie par `reportError` : les specs les voient toujours dans `errors` (T90).
