# Jack Hammer — consignes pour Claude

Jeu de tir 3D dans le navigateur, inspiré de Duke Nukem 3D, pour Chris (usage personnel). Three.js, sans outil de build.
Publié sur GitHub Pages : https://chrissorbadere.github.io/jack-hammer/

## À lire avant de travailler
1. CAHIER-DES-CHARGES.md (périmètre, décisions) — 2. PLAN.md (tâches, cases cochées, « Écarts ») — 3. PIEGES.md (erreurs déjà commises).

## Règles
- Tout en français (interface, commentaires, commits, messages à Chris). Répliques du héros en anglais.
- Test d'abord : logique pure testée avec `npm test` (node --test), parcours avec les specs Playwright (`node --test --test-concurrency=1 tests/*.spec.js` : en parallèle, les tests chronométrés échouent au hasard ;
  Chromium = /usr/bin/google-chrome via tests/browser.js ; URL `?test` sans verrouillage souris, `?test&god` joueur invulnérable ;
  rendre les robots passifs AVANT « Nouvelle partie » quand le test ne porte pas sur eux).
- Zéro régression : tous les tests passent avant chaque commit. Messages de commit « Txx — … ».
- À chaque version : incrémenter VERSION (js/main.js) ET CACHE_VERSION (sw.js) ; ajouter tout nouveau .js à la liste ASSETS de sw.js.
- Modèles : glTF converti en .json (tools/glb2json.mjs, tools/prep-gltf.mjs) ; textures ≤ 1024 px ; matériaux Lambert (assets.js).
- Performance : le PC de Chris (Linux Mint, Intel intégré) tient 60 i/s en qualité Basse ; ne pas alourdir sans mesurer.
- Niveaux : js/levels/*.js (grille texte + légende ; vérifier les lettres en double). Voir js/levels/test-street.js comme modèle.
  Chaque niveau a un `id` stable (sauvegardes), au moins une case de sortie (`exit: true`), ses zones (`zones`, `zone:` dans la légende),
  ses déclencheurs (`triggers`), caisses (`barrels`), robots cachés (`enemy: { hidden, group }`) et réservés (`enemy: { skill }`).
  Un niveau terminé est ajouté à LEVELS et à CAMPAIGN (js/levels/index.js) ; quand le niveau 1 existe, retirer 'rue-essai' de CAMPAIGN
  (elle reste dans LEVELS pour les tests). Tester un niveau : `?test&god&level=<id>`.
- Ambiances sonores disponibles pour `zones.<zone>.ambience` : voir AMBIENCES dans js/sfx.js (out, in, chantier, metro).
  Nouvelle ambiance à partir d'un WAV de Chris : `python3 tools/make-loop.py source.wav assets/sfx/amb_<nom>.mp3`, puis l'ajouter à AMBIENCES
  et incrémenter ASSET_CACHE dans sw.js si un fichier existant est remplacé.

## Niveaux de la campagne (décision de Chris, 30/11/2026)
- Construits par une tâche planifiée hebdomadaire (samedi matin), UN niveau par semaine, terminé dans la séance, sauf contre-ordre de Chris ; SANS soumettre le plan à Chris : il veut découvrir pièges, passages et secrets en jouant.
- Ne jamais décrire dans un message à Chris la disposition, les secrets, les pièges ou la solution d'un niveau.
- La solution complète est notée dans docs/spoilers/niveau-N.md (pour le débogage futur), avec un avertissement en tête.
