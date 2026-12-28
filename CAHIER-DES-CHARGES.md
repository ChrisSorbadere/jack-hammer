# Jack Hammer — Cahier des charges
Version : 1.6 — 28 décembre 2026 (ajout du jeu sur téléphone, section 10)

## 1. But
Recréer le plaisir d'un FPS des années 90 dans l'esprit de Duke Nukem 3D, sans copie (ni personnage, ni nom, ni visuels d'origine). Les versions existantes ont mal vieilli : l'objectif est un jeu fluide, lisible et amusant à rejouer.
Usage strictement personnel, non commercial.

## 2. Utilisateurs et appareils
- Joueur : Chris seul.
- Appareil : PC, clavier + souris, dans un navigateur récent (Chrome/Edge/Firefox).
- Téléphone (Android, Chrome ; realme GT Neo2 de Chris) : depuis la v0.100.0, voir section 10.

## 3. Usages principaux (parcours)
1. Ouvrir le jeu → écran titre.
2. Nouvelle partie (choix de la difficulté) ou charger une sauvegarde.
3. Jouer un niveau : explorer, combattre, trouver clés et secrets, atteindre la sortie.
4. Sauvegarder à tout moment (menu pause).
5. Enchaîner les 4 niveaux jusqu'au boss, puis écran de fin.

Action la plus fréquente : jouer. Le chargement d'une sauvegarde doit se faire en 2 clics depuis l'écran titre.

## 4. Écrans
- Écran titre : Nouvelle partie / Charger / Options / Crédits.
- Choix de difficulté : Facile / Normal / Brutal.
- Jeu : vue à la première personne + HUD (santé, armure, munitions, arme, clés, carburant du jetpack, réplique en sous-titre).
- Pause : Reprendre / Sauvegarder / Charger / Options / Quitter.
- Options : sensibilité souris, inversion axe Y, volumes (musique, effets, voix), qualité graphique.
- Commandes : chaque action peut recevoir 2 touches (clavier ou bouton de souris), réassignables, mémorisées, avec retour aux valeurs par défaut.
- Fin de niveau : temps, ennemis tués, secrets trouvés.
- Fin de partie : écran de victoire / mort (recharger la dernière sauvegarde).

## 5. Données (contenu, stockage, confidentialité)
- Sauvegardes : stockées sur le PC (localStorage ou IndexedDB), plusieurs emplacements.
- Options : stockées localement.
- Aucune donnée personnelle, aucun compte, aucune clé d'API dans le dépôt.
- Contenus fournis par Chris :
  - musiques en MP3 ;
  - répliques du héros en MP3, générées par Chris sur ElevenLabs à partir des textes écrits par Claude ;
  - packs graphiques Kenney et Quaternius (licence CC0), en .zip.

## 6. Contraintes techniques
- Rendu : vraie 3D WebGL avec Three.js, style low-poly lisse.
- Ennemis : modèles low-poly (Kenney) ou sprites, selon les packs disponibles.
- Commandes : ZQSD/WASD + souris (verrouillage du pointeur), espace = saut / jetpack, touches 1-4 = armes, E = utiliser, F = coup de pied.
- Hébergement : GitHub Pages, en PWA (jouable hors ligne après le premier chargement).
- Performance visée : 60 images/s sur un PC ordinaire.
- Langue de l'interface : français.

## 7. Périmètre

### V1
- 4 niveaux, avec une progression de la ville vers l'espace (validé). Chaque niveau est un grand
  environnement de 3 à 4 zones à thème, avec de nombreuses pièces à explorer (décision du 30/11) :
  1. Centre-ville envahi : rue, immeuble de bureaux, parking souterrain, toits
  2. Métro et souterrains : station, tunnels, égouts, centrale électrique
  3. Spatioport : hangars, tour de contrôle, entrepôts, quais d'embarquement
  4. Vaisseau-mère en orbite : soute, couloirs, salle des machines, arène du boss
  (thèmes des zones : propositions, validées niveau par niveau)
- Conception des niveaux :
  - niveaux construits par une tâche planifiée, un par semaine (samedi matin), SANS présenter le plan à Chris :
    il découvre pièges, passages et secrets en jouant ; la solution est notée dans docs/spoilers/ (décision du 30/11) ;
  - progression non linéaire dans chaque zone, avec énigmes pour passer à la suivante ;
  - chaque zone a ses textures, ses objets, son éclairage et son ambiance sonore.
- Mécaniques d'exploration et d'énigme :
  - passages secrets : murs coulissants, faux murs, conduits d'aération (compteur de secrets) ;
  - murs fissurés à détruire à la roquette ;
  - interrupteurs combinés (ordre ou ensemble), portes temporisées, ascenseurs à appeler ;
  - clés visibles mais difficiles d'accès (jetpack, détour, interrupteur) ;
  - surprises : robots cachés qui surgissent, embuscades, éboulements, caisses explosives ;
  - s'accroupir (passages bas, conduits).
- Limite assumée : pas de pièce exactement au-dessus d'une autre dans un même niveau (sol décrit case par case,
  comme le moteur de Duke Nukem 3D) ; les « étages » passent par ascenseurs et escaliers vers d'autres parties de la carte.
- Armes : coup de pied, fusil à pompe (au départ), mitrailleuse, lance-roquettes.
- 4 types d'ennemis + 1 boss — une invasion de robots (choix du 29/11, modèles Quaternius Sci-Fi Essentials Kit) :
  - soldat : robot araignée tireur (tir à distance)
  - rampant : mini-araignée rouge (corps à corps, rapide, en groupe)
  - drone volant : drone-œil
  - brute blindée : grand marcheur (lent, résistant)
  - boss : marcheur géant, commandant de l'invasion
- Jetpack avec carburant limité (les plafonds empêchent de survoler les niveaux).
- Objets interactifs : portes, interrupteurs, ascenseurs, écrans, distributeurs, toilettes…
- Clés de couleur et portes verrouillées.
- Secrets cachés (murs coulissants, passages).
- Objets ramassables : soins, armure, munitions, carburant.
- 3 niveaux de difficulté.
- Sauvegarde et chargement libres.
- Répliques du héros (MP3 + sous-titres) et musique (MP3).
- Bruitages : enregistrements libres de droits (CC0 ou équivalent), repli sur des sons générés.

### Plus tard
- Armes et ennemis supplémentaires.
- Niveaux supplémentaires.

### Hors périmètre
- Multijoueur.
- Éditeur de niveaux pour l'utilisateur.
- Commercialisation.

## 8. Critères de réussite (checklist de tests)
- [ ] J'ouvre l'URL sur PC → l'écran titre s'affiche en moins de 5 s.
- [ ] Je lance une partie en Normal → j'apparais au niveau 1 avec le fusil à pompe.
- [ ] Je bouge la souris et j'utilise ZQSD → le déplacement est fluide (environ 60 images/s).
- [ ] Je tire sur un ennemi → il réagit, perd de la vie et meurt.
- [ ] J'appuie sur F près d'un ennemi → le coup de pied le touche.
- [ ] Je ramasse la mitrailleuse → je peux changer d'arme avec 1-4.
- [ ] Je tire une roquette près de moi → je subis des dégâts de zone.
- [ ] J'active le jetpack → je monte jusqu'à épuisement du carburant, sans passer à travers les plafonds.
- [ ] J'arrive devant une porte rouge sans la clé → message « clé rouge requise ».
- [ ] Je trouve un secret → message et compteur de secrets.
- [ ] Je sauvegarde, je quitte, je recharge → je reprends au même endroit, avec la même santé, les mêmes armes et munitions.
- [ ] Je meurs → proposition de recharger la dernière sauvegarde.
- [ ] Je finis un niveau → bilan, puis niveau suivant.
- [ ] Je bats le boss → écran de victoire.
- [ ] Le jeu fonctionne hors ligne après un premier chargement.
- [ ] Une réplique se déclenche (ennemi tué, secret, etc.) → son + sous-titre, sans répétition trop fréquente.
- [ ] Je compare Facile et Brutal → les dégâts et le nombre d'ennemis diffèrent nettement.
- [ ] Je fais Échap → pause, le jeu est figé.

## 9. Questions ouvertes
- Répliques en anglais (décidé le 29/11/2026).
- Répliques : Claude écrit une première liste, Chris ajoute les siennes.
- Choix des packs Kenney : à faire à l'étape graphisme.
- Apparence du héros (mains/armes visibles, portrait dans le HUD ?).

## 10. Jeu sur téléphone (validé par Chris le 28/12/2026)
**Principe** : une seule version adaptative. La couche tactile déclenche les actions existantes ; mêmes niveaux, aucun fork.
- **Boutons** : tirer (garder le doigt et glisser = viser), sauter, s'accroupir (un appui baisse, un autre relève ; glissade en courant), ouvrir/utiliser,
  grenade, coup de pied, arme (appui = suivante, appui long = roue), pause, menu ＋ (objets, lampe, jetpack, crosse, tir secondaire, sauvegarde rapide).
  Toucher la mini-carte ouvre la grande carte.
- **Joystick** sous le pouce gauche, où qu'il se pose ; poussé à fond, Jack court. **Visée** à droite, aide légère réglable (aucune, légère, forte) et sensibilité.
- **Détection** : les commandes apparaissent au doigt, disparaissent au clavier ou à la souris. Sur l'iMac, rien ne change.
- **Écran** : plein écran paysage demandé par le bouton qui lance le jeu ; message en portrait ; encoche évitée ; zoom et défilement bloqués ; barre d'état compacte.
- **Interruption** (appel, autre appli) : pause et sauvegarde automatique. **Vibration** au tir et quand Jack est touché, désactivable.
- **Image** : modèles de la qualité Basse, plus de points que sur ordinateur, ajustée pour viser 60 i/s.
- **Hors V1** : gyroscope, boutons déplaçables, iPhone, manette.
- **Échec si** : les commandes changent sur l'iMac, un niveau devient infinissable au doigt, les boutons cachent l'action.

Critères :
- [x] Trois doigts à la fois : je cours, je vise et je tire (tests/t83-tactile.spec.js).
- [x] Chaque bouton fait son action ; aucun ne se touche ni ne sort de l'écran, de 760 × 310 à 915 × 412.
- [x] En portrait ou à l'arrière-plan : le jeu est en pause.
- [ ] Sur le realme : confort des pouces, fluidité, chauffe et batterie (à juger par Chris).

## 11. Version Android (demande de Chris du 28/12/2026)
- Un APK qui contient tout le jeu : il se joue sans connexion, dès le premier lancement.
- Installé une seule fois : les versions suivantes arrivent dans le jeu quand le téléphone est en ligne ; elles s'appliquent au lancement si rien n'a été touché,
  sinon un bandeau « Redémarrer » s'affiche sur l'écran titre et en pause, jamais pendant l'action.
- Les parties du site et celles de l'APK sont séparées : export et import dans Options et commandes.
- [ ] Mode avion → l'APK s'ouvre et le jeu se lance.
- [ ] Bouton retour d'Android en jeu → pause ; sur l'écran titre → quitter.
- [ ] Parties exportées depuis le site → importées dans l'APK, on reprend au même endroit.
- [ ] Nouvelle version publiée → reçue sans réinstaller, parties gardées.
