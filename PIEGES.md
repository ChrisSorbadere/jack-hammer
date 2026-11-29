# PIEGES — Jack Hammer

## À retenir
- [2026-11-29] Le code (HTML/JS) doit toujours venir du réseau, sinon Chris voit l'ancienne version — Faire plutôt : service worker « réseau d'abord » pour le code, « cache d'abord » seulement pour assets/ et lib/ ; incrémenter CACHE_VERSION à chaque version.
- [2026-11-29] La page d'aperçu Claude ne sert pas les .glb ni les .bin — Faire plutôt : convertir les modèles en glTF .json (tools/glb2json.mjs, tools/prep-gltf.mjs).
- [2026-11-29] Le PC de Chris (Intel intégré) est limité par le nombre de pixels — Faire plutôt : garder la résolution adaptative, matériaux Lambert, pas d'ombres hors qualité Haute.

## Pièges rencontrés
- 2026-11-29 : v0.3.1 invisible chez Chris malgré le déploiement réussi : l'ancien service worker servait le JS depuis son cache. Corrigé en v0.3.2 (réseau d'abord + rechargement auto à la mise à jour).
