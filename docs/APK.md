# Jack Hammer pour Android (T85)

- Paquet : `io.github.chrissorbadere.jackhammer`, Capacitor 8, projet dans `apk/`. Rien ne se compile sur le PC de Chris : GitHub Actions s'en charge.
- Empreinte SHA-256 de la clé : `B7:5D:B8:AA:06:C7:1D:9E:D5:F3:6C:C5:32:9E:AA:D3:45:F6:F3:73:E5:6A:23:A0:09:0E:04:B4:80:94:AF:EE` (alias `jackhammer`).
  La clé et son mot de passe sont dans les secrets GitHub `ANDROID_KEYSTORE_BASE64` et `ANDROID_KEYSTORE_PASSWORD`, et en copie chez Chris. Jamais dans le dépôt. Ne jamais en changer.

## Compilation (`.github/workflows/apk.yml`)
`apk/prepare.mjs` copie le jeu dans `apk/www` (sans sw.js, tests, docs, outils), puis Capacitor et Gradle. Lancée quand `apk/android`, les modules ou la
configuration changent, ou à la main (Actions › Construire l'APK). L'APK arrive dans Releases (`v<version>-b<numéro>`).

## Mises à jour sans réinstaller (`.github/workflows/maj-apk.yml`)
1. `version.json` change → un zip (code, et fichiers d'assets/ qui diffèrent de `apk/base-assets.json`) est publié en pré-version `maj-v<version>` ; environ 1 Mo sans nouvelle image.
2. Le jeu (js/maj.js) lit `version.json` sur raw.githubusercontent.com au lancement et au retour (une fois par heure au plus), ou par le bouton des Options.
3. Il télécharge le zip (module LiveUpdate). Rien touché : appliqué aussitôt ; sinon bandeau, ou au lancement suivant.
4. `MainActivity.java` lit dans l'APK les fichiers d'assets/ absents du paquet. Une version qui ne démarre pas en 30 s est retirée toute seule.

## Quand faut-il un nouvel APK ?
Seulement pour un nouveau module natif, une permission ou l'icône. Alors : augmenter `natif` (version.json) au numéro de build attendu, lancer
`node apk/prepare.mjs --base`, et prévenir Chris d'exporter ses parties avant (désinstaller efface tout).

## Essais ici
Pas de SDK Android dans l'espace de travail : `tests/t85-apk.spec.js` simule Android et ouvre le dossier de l'APK (`cd apk && npm ci` d'abord).
