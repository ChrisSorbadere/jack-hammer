# Jack Hammer — Plan
Cahier des charges : v1.0 (29/11/2026) — répliques en anglais, niveaux et ennemis proposés validés.
Date : 29 novembre 2026

Principe : chaque tâche donne un résultat jouable et testable. Logique pure (collisions, niveaux, dégâts, sauvegarde) dans des modules testés avec `node --test` ; parcours testés avec Playwright.

## Phase 1 — Moteur

### T1 — Squelette
But : page qui s'ouvre, écran titre, version affichée, manifest, service worker, Three.js embarqué.
Fichiers : index.html, style.css, manifest.json, sw.js, lib/three*.js
Critères : 8.1
Test : tests/t01-squelette.spec.js — page sans erreur console, titre « Jack Hammer », version visible
- [x] fait

### T2 — Salle test et déplacement
But : salle 3D, ZQSD/WASD + souris (verrouillage du pointeur), collisions avec les murs, saut, gravité.
Fichiers : js/main.js, js/player.js, js/input.js, js/physics.js, js/level.js
Critères : 8.2, 8.3
Test : tests/physics.test.js (collisions) + tests/t02-deplacement.spec.js (avancer, buter contre un mur)
- [x] fait

### T3 — Constructeur de niveaux (plan texte + hauteurs)
But : décrire un niveau en texte (murs, sols/plafonds à hauteurs variables, escaliers, départ, sortie).
Test : tests/level.test.js + tests/t03-niveau.spec.js (escalier extérieur → toit, porte → hall, escalier → mezzanine)
- [x] fait (rue d'essai : js/levels/test-street.js)

### T4 — Portes, clés de couleur, interrupteurs, ascenseurs (touche E)
Critères : 8.9
Test : tests/world.test.js + tests/t04-portes.spec.js
- [x] fait

### T5 — Sonde graphisme : charger un modèle Kenney (GLB) et une texture
But : prouver l'intégration des packs avant de bâtir dessus. Dépend des .zip fournis par Chris.
Test : tests/t05-assets.spec.js (arme en main, alien, décor urbain) + réglage de qualité mémorisé
- [x] fait (faite avant T3 : les packs sont arrivés)

### T4b — Écran « Commandes » (demande de Chris, 30/11)
But : réassigner les touches (2 par action, clavier ou souris), sensibilité et inversion de la souris, valeurs par défaut.
Test : tests/bindings.test.js + tests/t-commandes.spec.js
Règle : chaque nouvelle action (tirer, coup de pied, armes, jetpack…) s'ajoute dans js/bindings.js.
- [x] fait

## Phase 2 — Combat

### T6 — Fusil à pompe + coup de pied (arme visible, tir, impacts)
Critères : 8.4, 8.5
Test : tests/combat.test.js + tests/t06-armes.spec.js
- [x] fait (robots de la vitrine = cibles qui encaissent et meurent ; bruitages synthétisés ajoutés dès maintenant)

### T7 — Premier ennemi : soldat (alerte, poursuite, tir, mort)
Critères : 8.4
Test : tests/ai.test.js + tests/t07-ia.spec.js
- [x] fait (vue + champ de vision, réveil au bruit du tir ou quand il est touché, chemin sur la grille, projectiles esquivables ; santé du joueur affichée, la mort arrive en T8)

### T8 — HUD, santé, armure, dégâts du joueur, mort
Critères : 8.12
Test : tests/stats.test.js + tests/t08-mort.spec.js
- [x] fait (barre d'état, armure qui absorbe 60 %, chute de la caméra, écran de mort, « Recommencer le niveau » recharge tout ; « Charger » arrive en T13)

### T9 — Ramassables + mitrailleuse + lance-roquettes (dégâts de zone)
Critères : 8.6, 8.7
Test : tests/pickups.test.js + tests/t09-objets.spec.js
- [x] fait (trousse, grande trousse, gilet, cartouches, chargeur, roquettes ; armes 1-2-3 et molette ; explosion avec dégâts décroissants, mur protecteur, dégâts sur soi à 50 %)

### T10 — Ennemis : rampant, drone volant, brute blindée
Test : tests/enemies.test.js + tests/t10-ennemis.spec.js
- [x] fait (drone : vole, tourne autour du joueur, tirs rapides ; mini-araignées : foncent et mordent, s'écartent entre elles ; brute : salve de 3, charge avec recul du joueur, étourdie contre un mur)

## Phase 3 — Mécaniques

### T11 — Jetpack (carburant, plafonds)
Critères : 8.8
Test : tests/jetpack.test.js + tests/t11-jetpack.spec.js
- [x] fait (J allume/éteint, Espace monte, C descend, vol stationnaire ; 100 % ≈ 14 s ; plafonds et altitude max 6,5 m ; bidons de carburant)

### T11b — Retours de Chris (30/11) : rendu et sons
- [x] Robots morts : les petits volent en éclats ; les gros sont recalés sur la marche la plus haute (plus rien sous le sol)
- [x] Sons réels CC0 (Free Firearm Sound Library, Kenney Sci-Fi / Impact / Interface) ; pas, portes, volume selon la distance
- [x] Armes réalistes (Quaternius Ultimate Gun Pack : fusil à pompe, AK) ; carte-clé, trousses, munitions du Sci-Fi Essentials Kit
- [x] Fusil à pompe Ithaca M37 texturé (CGTrader) ; lance-roquettes RPG (DissonantVoid) ; tirs des robots : Free Sci-Fi Blasters
- [x] Carcasses du soldat et de la brute : restent des obstacles
- [x] Ambiances de qualité : rawAmbience « Free City Ambiences » / Sonniss GDC à recevoir (reçues le 30/11 : rue, chantier, métro ; le 05/12 : toits ; le 12/12 : bureaux, parking, hangar, salle de contrôle, vaisseau, arène, tunnel, égouts, centrale)
- [x] Textures réalistes (Poly Haven) : 12 textures 1k dans assets/textures, réalistes par défaut, bouton « Textures » sur l'écran titre

### T12 — Secrets, destruction et accroupissement
But : murs coulissants et faux murs (compteur de secrets), conduits, murs fissurés à la roquette, s'accroupir.
Critères : 8.10
Test : tests/secrets.test.js + tests/t12-secrets.spec.js
Légende : door { secret: true } (mur coulissant, E), breakable { floor, ceil } (mur fissuré, texture « crack:… »), secret: true (zone comptée),
conduit = plafond à ~1,2 m au-dessus du sol (passage accroupi, touche « Descendre »).
- [x] fait (faux murs traversables non faits : remplacés par les murs coulissants)

### T13 — Sauvegarde / chargement libres + options
Critères : 8.11, 8.12
- [x] fait

### T14 — Difficulté (Facile / Normal / Brutal)
Critères : 8.17
- [x] fait

### T15 — Audio : bruitages générés, musique MP3, répliques MP3 + sous-titres
Critères : 8.16
- [x] fait (moteur prêt ; répliques : les 74 MP3 de Chris branchés le 12/12 (v0.67.0) ; musiques branchées le 18/12 (v0.75.0, T59))

### T12b — Énigmes et surprises (déclencheurs)
But : zones déclencheuses (entrer, ramasser, tuer tous les robots d'une salle), interrupteurs combinés, portes temporisées,
ascenseurs à appeler, robots cachés qui surgissent, embuscades, éboulements, caisses explosives.
Test : tests/triggers.test.js + parcours d'essai dans la rue
- [x] fait

### T12c — Performance des grands niveaux (secteurs)
But : découper un niveau en secteurs (géométrie, lumières, robots), ne dessiner et n'animer que ce qui est proche ou visible ;
robots lointains « endormis ». Objectif : 60 i/s en Basse sur le PC de Chris avec un niveau de 4 zones.
Test : niveau factice de 4 zones, mesure des images/s
- [x] fait

### T12d — Thèmes de zone
But : chaque zone déclare ses textures, son éclairage (couleur, brouillard), son ambiance sonore ; transition douce entre zones.
Textures réalistes (Poly Haven) à essayer ici.
- [x] fait

### Demandes de Chris du 05/12 (après le niveau 1)
### T23 — Butin et cachettes
But : les robots détruits lâchent parfois un objet utile (la brute toujours) ; poubelles, cartons et bennes se fouillent avec E
(récompense aléatoire, un objet utile selon l'équipement) ; conservés par la sauvegarde.
Test : tests/loot.test.js + tests/t23-butin.spec.js
- [x] fait (v0.33.0)

### T24 — Reflet de Jack dans les miroirs
But : un corps pour Jack (choix de Chris : « mercenaire » — crâne rasé, gilet tactique kaki, lunettes de soleil ; rien du héros de Duke Nukem),
visible seulement dans les miroirs (calque à part pour la caméra du joueur), qui suit la position, l'orientation et l'arme en main.
Modèle CC0 (Quaternius ou Kenney blocky/mini-characters), teint et équipé. Mesurer le coût du reflet.
Test : tests/jack.test.js + tests/t24-reflet.spec.js
- [x] fait (v0.38.0 — en attendant un modèle 3D animé (payant partout : Chris cherche une autre voie), reflet « à l'ancienne » : 4 vues photoréalistes de Chris (ChatGPT) détourées par tools/make-jack.py (assets/jack/front, q34, side, back), choisies selon l'angle sous lequel le reflet voit Jack (js/jack.js), retournées pour le côté gauche ; calque 1 vu seulement par les caméras des miroirs. Limites : pose fixe, mains vides. Reflets en 512 px dès la qualité Moyenne. Portraits de la barre : assets/hud/face-1…5.jpg)

### T25 — Barre d'état pleine largeur (années 90)
But : barre en bas de l'écran : santé, armure, munitions de chaque arme (arme en main en surbrillance), visage de Jack qui s'abîme
avec la santé, cartes-clés et jetpack, robots détruits et secrets trouvés du niveau.
Test : tests/hud.test.js + tests/t25-barre.spec.js
- [x] fait (v0.34.0 ; visage provisoire dessiné en SVG (js/hud.js) en attendant les 5 portraits de Chris : assets/hud/face-1.png … face-5.png à lister dans assets/hud/index.json ; l'arme tenue est remontée au-dessus de la barre)

### T26 — Monter sur les objets
But : caisses, voitures, bureaux, bennes… deviennent des sols (hauteur = haut de la boîte de collision) ; on y monte en sautant (ou
directement s'ils sont bas). Physique (groundAt), robots et chemins à adapter ; tests de non-régression des niveaux.
Test : tests/physics.test.js + tests/t26-monter.spec.js
- [x] fait (v0.35.0 ; dessus des meubles et caisses = sol ; on monte à pied jusqu'à 0,55 m, en sautant jusqu'à ~1,39 m ; les robots ne montent pas. Niveau 1 vérifié : aucun objet ne permet d'atteindre un endroit interdit (château d'eau, corniche, toits))

### T27 — Ouvrir placards et frigos
But : meubles à portes (frigos, placards, armoires de cuisine, meuble télé) qui s'ouvrent avec E (porte animée, ou modèle « ouvert »
du kit Kenney Furniture : cabinetTelevisionDoors, kitchenCabinetDrawer…), parfois avec quelque chose dedans (butin T23).
Test : tests/usables.test.js + tests/t27-portes-meubles.spec.js
- [x] fait (v0.36.0 ; tout modèle dont une pièce s'appelle « door… » devient un meuble à portes : pivot sur la charnière ; 1re ouverture : frigo → de quoi se soigner (70 %), placard → butin ; ajoutés au kit : kitchenFridge, kitchenFridgeSmall, bathroomCabinet, cabinetTelevisionDoors, kitchenCabinetUpper. Un objet utilisable posé dessus (télé) passe avant le meuble : ne pas poser d'écran sur un meuble à portes)

### T28 — Objets plus réalistes
But : choix de Chris : garder les modèles Kenney et plaquer des matières réalistes Poly Haven (bois, métal, tissu, plastique) par
matériau (couleur du modèle → texture), sans alourdir ; capture avant/après et mesure des images/s.
Test : tests/textures.test.js (furnitureMaterial, boxUV)
- [x] fait (v0.37.0 ; meubles du kit Furniture selon le nom de leur matière : bois → chêne / bois sombre (oak_veneer_01, wood_table_001), métal → grain discret, tissu → grain de laine (caban) et teintes de vrai mobilier au lieu des roses Kenney ; coordonnées projetées sur la face dominante (js/textures.js boxUV) ; seulement en mode « textures réalistes ». Mesure : aucun coût visible. Voitures, bornes d'arcade et rayons de supérette gardent leur palette Kenney)

### T29 — Retours de Chris du 06/12 (lumières, butin, sièges, décor de ville)
- [x] Lampadaires : la lumière et son ampoule sont dans la tête du lampadaire (assistant lamp() du niveau 1, têtes mesurées sur les modèles) ; ailleurs, plus de boule qui flotte : plafonnier collé au plafond à l'intérieur, rien dehors (bulbKind, js/sectors.js)
- [x] Butin des cachettes : tombe aux pieds de Jack (lootSpot), plus jamais coincé dans un meuble ou contre un mur
- [x] Sièges tournés vers la pièce (canapés, fauteuils, bancs, WC) — modèles Kenney : dossier vers -Z, sauf le banc urbain (+Z) et les WC (réservoir vers -X)
- [x] Cartes-clés : faisceau lumineux vertical de leur couleur (repérables de loin, même en hauteur)
- [x] Décalques (js/decals.js, def.decals) : fenêtres (sombre, éclairée à rideaux, stores, condamnée), vitrines éclairées (tools/make-windows.py, retiré depuis) ; regroupés par texture et secteur
- [x] Affiches : 15 affiches de Chris (ChatGPT), découpées par tools/cut-posters.py (fond transparent, WebP), posées dans la rue et à l'intérieur du niveau 1 (poster())
- [x] Fenêtres de Chris (ChatGPT, fond vert, tools/cut-green.py : vert et liseré retirés, brique d'origine rognée) : un style par immeuble (brique : fenêtres anciennes, parfois condamnées, brisées, à rideau ; bureaux : baies éclairées ou éteintes, variante éteinte calculée) ; tirage fixe sans motif répété
- [x] Devantures de commerces (6), vitrines de l'épicerie et du café, 2e série de fenêtres, porte d'immeuble, rideau, climatiseurs, grilles (images de Chris, cut-green.py) ; test : aucun décalque n'en chevauche un autre
- Balcons : écartés par Chris (06/12)
- [x] Voitures plus réalistes (piste 1) : palette Kenney classée case par case (carPart : vitres, caoutchouc, métal, carrosserie), carrosserie vernie et chromes avec reflets d'un ciel du soir dessiné (pas de reflet calculé), vitres sombres réfléchissantes, pneus mats ; mode « textures réalistes » seulement
- [ ] Voitures (piste 2) : vrais modèles 3D par Chris (image ChatGPT → Hunyuan3D / TRELLIS → .glb), à alléger (gltfpack) et brancher
- [x] Enseignes (supérette au néon, café, métro rétroéclairé) et graffitis de Chris : tools/cut-posters.py --dark pour les fonds noirs ; une enseigne peut être posée au-dessus d'une porte (sur le linteau)
- [x] Décoration intérieure (v0.45.0) : 48 éléments de Chris (4 planches Gemini, fond vert) dans assets/decor — tableaux (tab_*), tapisseries (tap_*), posters (pos_*), horloges, baromètres, diplômes, miroirs encadrés, fenêtres intérieures, hublot, guichet, aération, armoire électrique, extincteur, EXIT éclairé, radiateur, écran (int_*) ; 61 posés dans les pièces du niveau 1 (deco(), inner: true), chacun masqué derrière les murs (un maillage par décalque, Culler) ; cut-green.py ne garde que le plus gros élément de chaque case
Test : tests/decals.test.js, tests/sectors.test.js, tests/niveau1.test.js (décalques sur mur plein ; décoration jamais derrière un meuble, sur un interrupteur ou un miroir, ni dans le plafond), tests/t16b-carte-jaune.spec.js (carte jaune obtenue en jouant)

### T30 — Sensation de tir (lot 1 de docs/IDEES.md, demandé par Chris le 10/12)
- [x] Recul : la vue sursaute à chaque tir puis redescend seule (la visée ne bouge pas) ; tremblement propre à chaque arme (PUNCH, SHAKE dans weapons.js)
- [x] Étincelles de métal sur les robots (plus fournies dans la tête, petits éclats), poussière sur les murs
- [x] Impacts persistants jusqu'à la fin du niveau (240, instances : 1 appel de dessin) ; flaque d'huile sous chaque robot détruit, brûlure au sol sous les explosions ; rien sur ce qui bouge (portes, ascenseurs, murs fissurés, faux murs : steadySurface)
- [x] Tir dans la tête : dégâts ×2 sur le soldat et la brute (partie haute, TYPES.head) ; marque de touche sur le viseur (rouge dans la tête) et son propre
Test : tests/combat2.test.js + tests/t30-combat.spec.js

### T31 — Triangle de combat (lot 2 de docs/IDEES.md)
- [x] Pistolet (touche 4) : toujours en poche, munitions infinies ; dessiné en volumes simples (pas de modèle) ; arme vide → la meilleure arme chargée prend le relais (jamais les roquettes d'office)
- [x] Coup de crosse (V) avec l'arme en main, plus fort que le coup de pied
- [x] Grenades (G ou clic milieu) : 2 au départ, 8 au plus ; rebondissent, explosent au bout de 2,2 s ou au contact d'un robot ; ne cassent pas les murs fissurés (réservés aux roquettes) ; à ramasser (par 2) dans le butin des soldats, des brutes et des cachettes ; sauvegardées et conservées d'un niveau à l'autre
Test : tests/combat2.test.js (grenades : js/grenades.js) + tests/save.test.js + tests/t30-combat.spec.js

### T32 — Décor vivant (lot 3 de docs/IDEES.md ; humour « déjanté, vantard », choix de Chris du 10/12)
- [x] Usages par défaut selon le modèle (usables.js defaultUse) : toilettes, lavabos, éviers, distributeur soignent ; bornes d'arcade, flipper, machine à pinces, écrans, télé, lave-linge, miroir de salle de bains : objets « pour le plaisir » (son, écran, réplique) ; opt.use du niveau l'emporte
- [x] Bouches d'incendie et fontaines à eau (def.fixtures, js/breakables.js, dessinées en volumes simples) : la bouche s'ouvre d'un coup de pied, d'un tir ou d'une explosion → jet d'eau où l'on boit ; la fontaine soigne
- [x] Ce qui casse : plafonniers et têtes de lampadaires (éteints pour de bon), vitres, vitrines, devantures, hublots (fêlure en étoile), enseignes au néon (étincelles), miroirs (plus de reflet) ; sauvegardé (save.broken)
- [x] 21 répliques anglaises (toilettes, eau, soda, arcade, télé, lave-linge, miroir, vitre, lumières, bouche d'incendie) ajoutées à docs/repliques.md ; sons synthétisés en attendant de vrais enregistrements
- [x] Niveau 1 : 3 bouches d'incendie dans la rue, 1 fontaine dans le hall des bureaux
- [x] Rayons contre les cylindres : le dessus et le dessous comptent (lampes au plafond, tir plongeant sur une mini-araignée)
Test : tests/decor-vivant.test.js, tests/save.test.js, tests/t32-decor.spec.js (salle d'essai chargée par le test)

### T33 — Bilan à médailles et objectif facultatif (lot 4 de docs/IDEES.md)
- [x] Temps de référence par niveau (def.par, affiché au bilan : « 12:34 (réf. 15:00) ») ; niveau 1 : 15 min, à ajuster selon les parties de Chris
- [x] 4 médailles (js/medals.js) : Exterminateur (tous les robots), Fouineur (tous les secrets), Express (sous le temps de référence), Zèle (objectif facultatif) ; une médaille sans objet n'est pas proposée
- [x] Médailles et meilleur temps gardés d'une partie à l'autre (localStorage jh-medals), « Nouveau » sur celles gagnées pour la première fois
- [x] Objectif facultatif (def.bonus : { kind: 'hydrants' | 'barrels' | 'lights' | 'trigger' | 'group', text }) : annoncé au début du niveau, rappelé dans le menu pause, « accompli » dès qu'il l'est ; niveau 1 : les bouches d'incendie de la rue
Test : tests/medals.test.js + tests/t33-medailles.spec.js

### T34 — Armes à idées (1) : charges télécommandées et mines laser (lot 5 de docs/IDEES.md)
- [x] Charges télécommandées (touche 5) : lancées doucement, elles roulent et attendent ; le détonateur prend la main (tirer = tout faire sauter, l'une après l'autre) ; 5 de nouveau pour en poser d'autres ; 10 au plus
- [x] Mines laser (touche 6) : posées sur un mur tout proche, armées après 1,5 s ; un robot ou Jack qui coupe le rayon rouge la fait sauter ; une explosion voisine aussi ; 6 au plus
- [x] Ni l'une ni l'autre ne cassent les murs fissurés (réservés aux roquettes) ; charges et mines posées sont sauvegardées
- [x] Niveau 1 : une boîte de chaque à trouver ; ensuite des munitions dans le butin des brutes et des cachettes (seulement une fois l'arme trouvée)
- [x] Barre d'état : les 6 armes sur deux colonnes ; grenades et charges rebondissent sur tous les objets solides (robots compris)
Test : tests/explosives.test.js, tests/save.test.js, tests/t34-explosifs.spec.js

### T35 — Nouveaux robots et mini-boss (lot 6 de docs/IDEES.md)
- [x] Kamikaze (petit, jaune) : fonce sur Jack, sa mèche bipe et clignote tout près, puis il explose ; détruit avant, il explose aussi (réaction en chaîne possible) ; compte comme robot détruit
- [x] Soldat à bouclier : bouclier d'énergie bleu devant lui, qui arrête les tirs de face sous la tête (de dos, de côté, dans la tête : touché ; explosions : normal)
- [x] Réparateur (drone vert) : soigne l'allié le plus abîmé (rayon vert), se tient loin de Jack, ne tire jamais : cible prioritaire
- [x] Mini-boss « Chef de patrouille » (boss1 : brute de 3,8 m, salve de 5, charge plus rapide) : barre de vie en haut de l'écran quand il est en alerte, grosse explosion et butin assuré
- [x] Variantes des modèles existants (teinte, taille, éléments ajoutés) : aucun nouveau modèle à télécharger
- [x] Niveau 1 : 3 kamikazes, 2 boucliers, 2 réparateurs ; le mini-boss remplace la brute de la dernière embuscade (voir docs/spoilers/niveau-1.md)
Test : tests/enemies.test.js + tests/t35-robots.spec.js

### T36 — Mouvement : glissade, ramper, échelles (lot 7 de docs/IDEES.md)
- [x] Glissade : en courant vers l'avant, un appui sur S'accroupir (C) lance Jack au ras du sol (11 m/s qui décroissent en 0,7 s), vue légèrement penchée, son ; s'arrête contre un mur
- [x] Ramper : accroupi sous un plafond de moins d'1 m (ou face à une ouverture basse), Jack se met à plat ventre (0,62 m, yeux à 0,45 m, lent) : conduits de 0,65 à 1 m de haut
- [x] Échelles (def.ladders : [{ x, z, rot, top }] sur la face d'un mur) : face à elle, Avancer monte, Reculer descend, Sauter décroche ; en haut, on passe sur la plateforme ; dessinées en acier
- [x] tests/reach.js : conduits bas et échelles comptés ; test : chaque échelle mène à une plateforme, sous un plafond d'au moins top + 1,8 m
Test : tests/movement.test.js + tests/t36-mouvement.spec.js

### T37 — Ustensiles et inventaire (lot 8 de docs/IDEES.md)
- [x] Inventaire à l'écran (au-dessus de la barre, à droite) : objets possédés, charge ou nombre, objet choisi ; [ et ] pour choisir, Entrée pour utiliser (js/items.js)
- [x] Vision nocturne (N) : image verte et lumière d'ambiance forte ; la charge s'use allumée
- [x] Bottes étanches : sol toxique (légende `hazard: 'toxic'`, texture toxic_sludge.jpg) = 10 dégâts/s sans elles ; elles s'enfilent seules et ne s'usent que là
- [x] Leurre holographique (H) : un Jack en hologramme à 1,5 m devant, 10 s ; les robots le visent, leurs coups au corps à corps ne blessent pas Jack
- [x] Stimulant (X) : 12 s plus rapide (×1,45) et coups (pied, crosse) deux fois plus forts ; bords de l'écran orangés
- [x] Niveau 1 : vision nocturne au parking, leurre dans les bureaux, stimulant dans la rue ; leurre et stimulant parfois dans les cachettes ; bottes à partir du niveau 2 (égouts)
Test : tests/items.test.js + tests/t37-ustensiles.spec.js

### T38 — Armes à idées (2) : rayon réducteur, canon cryogénique, marteau-piqueur (lot 9 de docs/IDEES.md)
- [x] Rayon réducteur (7) : boule verte ; le robot touché rétrécit 10 s (30 %), fuit sans attaquer, un rien l'achève, on l'écrase en marchant dessus ; les chefs y résistent ; renvoyé par un miroir, il revient… et réduit Jack 8 s (petit, lent, ne peut pas tirer)
- [x] Canon cryogénique (8) : jet de froid à 12 m ; le froid s'accumule, le robot gèle 8 s (3 s pour un chef) et vole en éclats au moindre coup
- [x] Marteau-piqueur (9) : au corps à corps, coups rapides ; contre un mur fissuré, il finit par le percer (2,5 s de forage)
- [x] Code de triche à la Duke : taper « jhstuff » en jeu donne tout l'arsenal, les ustensiles, le jetpack et l'armure
- [x] Niveau 1 : le rayon réducteur dans les toilettes (le miroir est tout près) ; canon cryogénique et marteau-piqueur réservés aux niveaux 3-4 (ou au code)
- [x] Barre d'état : 9 armes sur trois colonnes, noms abrégés ; 8 répliques (docs/repliques.md)
Test : tests/weapons2.test.js + tests/t38-armes.spec.js

### T39 — Carte automatique (lot 10 de docs/IDEES.md)
- [x] La carte se dessine au fil de l'exploration (js/automap.js : éventail de rayons au ras du sol toutes les 0,2 s ; murs, faux murs et portes fermées arrêtent la vue)
- [x] Tab (ou M) l'affiche par-dessus la vue, la partie continue : sols selon la hauteur (dehors bleuté, dedans brun), sols toxiques, portes à leur couleur de clé, sortie entourée de vert une fois vue, cartes-clés vues, flèche de Jack, % exploré
- [x] Plan du secteur (objet `map`) : révèle tout le niveau, en pâle ; les faux murs restent des murs (les secrets restent secrets)
- [x] Sauvegardée avec la partie ; niveau 1 : un plan dans la salle de sécurité
Test : tests/automap.test.js + tests/t39-carte.spec.js

### T40 — Groupes intelligents (lot 11 de docs/IDEES.md)
- [x] Escouades (`enemy: { squad, leader }`) : un membre en alerte réveille les autres ; le chef porte un losange rouge au-dessus de la tête ; s'il tombe, les autres paniquent 5 s (ils fuient sans tirer)
- [x] Mise à couvert : un soldat sérieusement touché file derrière l'objet solide le plus proche (≥ 0,9 m, à l'opposé de Jack), s'y tient ~2,5 s puis ressort (enemies.js findCover)
- [x] Apparitions par téléportation : tout robot caché qui surgit (déclencheur ou arène) arrive dans une colonne d'étincelles, en grandissant d'un coup
- [x] Arènes à vagues (`arenas: [{ id, area: [i0, j0, i1, j1], doors, waves: [groupes], pause }]`, js/arenas.js) : portes verrouillées à l'entrée, vagues successives, « Arène nettoyée ! » et portes rouvertes ; sauvegardées
- [x] Niveau 1 : l'open space devient une escouade avec un chef ; arènes : à partir du niveau secret et du niveau 2
Test : tests/squads.test.js + tests/t40-groupes.spec.js

### T41 — Moments forts (lot 12 de docs/IDEES.md)
- [x] Tourelle pilotable (`fixtures: [{ kind: 'turret', x, z, rot }]`, js/turret.js) : E pour s'y installer, E ou Sauter pour descendre ; mitrailleuse lourde, munitions infinies, mais elle chauffe (barre en %), surchauffe 2,5 s ; visée limitée à ±70°
- [x] Eau et plongée (légende `water: profondeur`, js/water.js) : on flotte, Descendre plonge, Sauter remonte et fait sortir de l'eau ; 15 s d'air (barre « Air »), puis noyade ; surface translucide, image et brouillard bleu-vert sous l'eau
- [x] Rame de métro en marche (`trains: [{ id, zone, speed, on }]`, parois `tunnel_rush.jpg` / `tunnel_rush_b.jpg`) : les parois du tunnel défilent, la rame tremble et gronde ; déclencheur `{ train: id, on: false }` pour l'arrêter (pour le niveau 2)
- [x] Sorties secrètes (`exit: 'id-du-niveau-secret'`) et niveaux secrets (`secret: true, after`) : au bilan « sortie secrète trouvée ! », puis la campagne reprend après le niveau d'origine (returnAfter, sauvegardé)
- [x] Niveau secret 1 « Entrepôt clandestin » (js/levels/secret-1.js) : bassin avec passage sous l'eau, arène à 3 vagues, tourelle sur une mezzanine (échelle), mini-boss ; sortie secrète cachée dans un secret du niveau 1 (docs/spoilers/secret-1.md)
- [x] tests/reach.js : `swim: true` (sortir de l'eau par la surface)
Test : tests/moments.test.js + tests/t41-moments.spec.js

### T42 — Combat qui se nourrit de lui-même (lot 14 de docs/IDEES-2.md)
- [x] Robot sous 20 % de vie (soldat, bouclier, brute, mini-araignée ; pas les chefs ni les drones) : il chancelle 3,5 s, luit (halo orangé) et n'attaque plus ; une seule fois par robot (js/feeding.js)
- [x] Coup de pied ou de crosse sur un robot sonné = exécution : il vole en éclats et rend de la santé (10 / 20 / 35 selon le gabarit) ; 4 répliques
- [x] Tué au marteau-piqueur : 2 munitions utiles jaillissent ; gelé puis brisé : 3 éclats d'armure (+10, nouvel objet `shard`)
- [x] Astuce affichée la première fois qu'un robot est sonné dans le niveau
Test : tests/feeding.test.js + tests/t42-execution.spec.js

### T43 — Jauge de style et rang (lot 15 de docs/IDEES-2.md)
- [x] Points de style par robot (js/style.js) : tête, exécution, en plein vol, caisse, écrasé, brise-glace, marteau-piqueur, piège (mine, charge), tir ami, chef ; enchaînements (doublé, triplé, carnage) et variété des armes ; la même arme trois fois de suite rapporte moins
- [x] Jauge à l'écran (à droite) : lettre D à S (Dégourdi, Costaud, Brutal, Atomique, Sensationnel), barre, mots qui défilent avec les points ; elle retombe avec le temps et quand Jack encaisse
- [x] Bilan : rang S à D (robots 35 %, secrets 15 %, temps / par 20 %, style par robot 30 %), meilleur rang gardé par niveau (localStorage jh-ranks) ; points de style sauvegardés avec la partie
Test : tests/style.test.js + tests/t43-style.spec.js

### T44 — Robots qui s'entretuent (lot 16 de docs/IDEES-2.md)
- [x] Les tirs des robots touchent les autres robots sur leur route (et les caisses explosives) ; la charge d'une brute renverse le robot sur son chemin ; dégâts entre robots ×1,5
- [x] Le robot touché se retourne contre le tireur 6 s s'il est d'un autre modèle (soldat contre brute, drone contre soldat…) ; il vise, mord ou charge son rival, puis revient à Jack ; le bouclier arrête aussi les tirs amis ; les réparateurs ne se battent pas
- [x] Robot détruit par un autre : « Tir ami ! » à la jauge de style ; 3 répliques
Test : tests/infight.test.js + tests/t44-entretuent.spec.js

### T45 — Combat lisible et charnu (lot 17 de docs/IDEES-2.md)
- [x] Annonce avant chaque tir : l'œil du robot s'allume en rouge et un bip monte (0,4 s soldat et bouclier, 0,3 s drone, 0,55 s brute) ; un coup encaissé interrompt l'annonce
- [x] Réaction à la douleur : sursaut (le robot cesse d'agir 0,3 s ; les brutes seulement sous un gros coup ; temps de récupération contre la mitrailleuse) et recul dans le sens du coup (tir, coup de pied, explosion)
- [x] Arrêt sur image de 40 ms sur les gros coups (fusil, explosifs, coup de pied, tête), 70 ms pour une exécution, une brute ou un chef
- [x] Touché aux pattes sous 50 % de vie : il perd une patte (éclats, débris), penche, boite et avance à 40 % ; une brute estropiée ne charge plus ; jamais les chefs ni les drones
Test : tests/lisible.test.js + tests/t45-lisible.spec.js

### T46 — Robots qui parlent (lot 18 de docs/IDEES-2.md)
- [x] Cris de combat sous-titrés en bleu au-dessus des répliques de Jack (js/chatter.js) : repérage, grenade ou charge lancée, chef abattu (repli), Jack à sec, plusieurs robots sur lui (« Il est seul ! »), mise à couvert, cible perdue, tir ami, systèmes critiques (robot sonné), réparation
- [x] Un seul robot parle à la fois (2,2 s de silence entre deux phrases, délai propre à chaque sorte, jamais deux fois la même phrase) ; les mini-araignées et les kamikazes se taisent ; rien au-delà de 26 m
- [x] Voix : synthèse vocale du navigateur en français, très grave et rapide (robotique), précédée d'un déclic radio ; sans voix française, un babil électronique
Test : tests/chatter.test.js + tests/t46-paroles.spec.js

### T47 — Décor cassable partout (lot 19 de docs/IDEES-2.md)
- [x] Écrans (ordinateur, portable, télé, enceinte), plantes, chaises et tabourets, cartons, étals de fruits, livres, lampes sur pied : cibles cassables détectées d'après le modèle (js/breakables.js propBreak), aucun réglage dans les niveaux
- [x] Coups, tirs, explosions : éclats à la couleur de la matière ; cassé : écran grillé (noirci), chaise / plante / lampe renversée, carton éventré (son butin tombe s'il n'était pas fouillé), fruits écrasés, livres envolés
- [x] Tout reste cassé jusqu'à la fin du niveau, sauvegarde comprise (G.broken.props, indice = rang dans def.props) ; les boîtes de collision ne bougent pas (un marchepied reste un marchepied)
Test : tests/decor-partout.test.js + tests/t47-decor.spec.js

### T48 — Améliorations d'armes (lot 20 de docs/IDEES-2.md)
- [x] Décision de Chris : automatiques. En fin de niveau, le rang débloque 3 (S), 2 (A), 1 (B ou C) ou 0 (D) améliorations, dans un ordre fixe (js/upgrades.js), affichées au bilan ; elles suivent Jack d'un niveau à l'autre et dans les sauvegardes
- [x] Ordre : double canon du fusil, pistolet plus rapide et plus fort, rafale perforante, réserve du fusil 75 et pompe plus vive, roquette téléguidée, mitrailleuse 350 balles, 30 roquettes, canon cryogénique plus puissant, 2 grenades de plus
- [x] Tir secondaire (nouvelle touche R, configurable) : double canon (2 cartouches, 16 plombs), rafale perforante (3 balles qui traversent jusqu'à 3 robots), roquette téléguidée (plus lente, elle suit le point visé) ; « +R » à côté du nom de l'arme quand il existe
Test : tests/upgrades.test.js + tests/t48-ameliorations.spec.js

### T49 — Ambiance et frissons (lot 21 de docs/IDEES-2.md)
- [x] Lampe torche toujours en poche (nouvelle touche L) : une seule lumière (projecteur), toujours dans la scène, allumée ou non (pas de recompilation des matériaux)
- [x] Lampes qui grésillent : 14 % des lampes intérieures (toujours les mêmes ; `flicker: true/false` sur une lampe, `def.flicker` pour la part), rafales de ratés, bourdonnement de près
- [x] Pannes de courant déclenchées : action `{ power: false, zone, time }` (zone omise : tout le niveau), `{ power: true, zone }` ; lampes et plafonniers éteints, lumière de secours rouge très sombre, conseil de la lampe torche, sauvegardé (js/mood.js)
- [x] Salles calmes et inquiétantes : zone `eerie: true` (et toute zone sans courant) — grincements, gouttes, coups lointains, pas, gémissements de métal, seulement quand aucun robot en alerte n'est proche
- [x] Écho : zone `reverb: 'tunnel' | 'parking' | 'hall'` (tunnel par défaut pour l'ambiance métro) ; réverbération calculée, fondu entre les lieux ; seuls les bruitages résonnent (pas la voix de Jack) ; parking du niveau 1 : écho et sons inquiétants
Test : tests/mood.test.js + tests/t49-ambiance.spec.js

### T50 — Nouvelles images de décor de Chris (12/12)
- [x] 41 images découpées dans assets/decor : devantures 2e série (shop_*2), vitrines (vitrine_epicerie2, vitrine_cafe2), graffitis (graf_robots2, graf_jack2),
  enseignes photo (ens_metro2, ens_cafe2, ens_superette2), affiches (aff_burger2/3, aff_curfew2/3, aff_steel2/3, aff_volt2/3, aff_chat2, aff_defense2),
  fenêtres abîmées (w_broken2, w_boarded2, w_shutter2, w_cracked, w_burnt, w_curtain), baies de bureaux (w3_*), fenêtres en brique (w4_*)
- [x] Niveau 1 : fenêtres plus variées (nouvelles images mêlées aux anciennes), trois devantures, deux vitrines, les trois enseignes, deux graffitis et sept affiches remplacés ; le plan ne change pas
- [x] Outils : `cut-green.py --outer` (ne retire que le vert relié au bord : croix de pharmacie verte conservée), `cut-posters.py --rect` (enseigne rectangulaire opaque) ;
  vitres w3_ et w4_ cassables, w_burnt jamais (déjà brisée)

### T51 — Intérieurs des commerces et des bars (12/12, planches Gemini de Chris)
- [x] 43 images `mag_*` (+ `miroir_bar`) dans assets/decor : laverie, électronique, boulangerie, supérette, café, pharmacie, bar, versions saccagées ;
  proportions ajoutées à INNER (niveau-1.js) pour deco() ; frigos, vitrines, armoire vitrée, mur de télés et miroir se fêlent ; néon « COCKTAILS » et croix de pharmacie = néons
- [x] Niveau 1 : supérette (rayonnages, frigo à boissons, panneau de promotions), café (tasses, ardoise du jour, horloge de bistrot), cuisine (passe-plat) ; le plan ne change pas
- [x] `cut-green.py --all` : garde tous les morceaux d'une case (deux étagères séparées)

## Phase 4 — Contenu
Niveaux construits par la tâche planifiée du samedi matin (un niveau par semaine), sans montrer le plan à Chris.
Pour chaque niveau : 1) plan et solution dans docs/spoilers/niveau-N.md, 2) construction zone par zone, 3) tests, 4) Chris joue et signale les problèmes, 5) ajustements.
Un niveau trop gros pour une séance : continuer la semaine suivante ; tant qu'il n'est pas fini, il n'est pas proposé dans le jeu.

### T16 — Niveau 1 : centre-ville envahi (rue, bureaux, parking souterrain, toits)
- [x] fait (05/12, v0.31.0 : js/levels/niveau-1.js, id `centre-ville` ; solution dans docs/spoilers/niveau-1.md)
### T17 — Niveau 2 : métro et souterrains (station, tunnels, égouts, centrale)
- [x] fait (12/12, v0.72.0 : js/levels/niveau-2.js, id `metro` ; solution dans docs/spoilers/niveau-2.md)
### T18 — Niveau 3 : spatioport (hangars, tour de contrôle, entrepôts, quais)
- [x] fait (19/12, v0.81.0 : js/levels/niveau-3.js, id `spatioport` ; solution dans docs/spoilers/niveau-3.md)
### T19 — Niveau 4 : vaisseau-mère (soute, couloirs, salle des machines, arène)
- [x] fait (26/12, v0.84.0 : js/levels/niveau-4.js, id `vaisseau` ; solution dans docs/spoilers/niveau-4.md)
### T20 — Boss : commandant de l'invasion (arène)
Critères : 8.13, 8.14
- [x] fait (02/01, v0.103.0 : js/levels/boss.js, id `boss`, `final: true` ; solution dans docs/spoilers/niveau-5.md)

## Phase 5 — Finitions

### T21 — Bilans de niveau, écrans de victoire et de mort, menus complets
Critères : 8.13, 8.18
- [x] fait (écran de victoire du boss : titre « Invasion annulée » et épilogue, T20)

### T22 — Hors ligne, icônes, performance, déploiement GitHub Pages
Critères : 8.1, 8.15
- [x] fait

### T55 — Mini-carte à l'écran (12/12, demande de Chris, à partir de l'idée 22 de docs/IDEES-2.md)
But : un disque en haut à droite, centré sur Jack et qui tourne avec lui, montrant ce que la carte automatique (T39) a déjà révélé.
Critères : tourne avec le regard (devant en haut) ; mêmes couleurs que la grande carte (portes de couleur, clés vues, sortie, sol toxique) ;
cachée quand la grande carte est ouverte et hors du jeu ; option « Mini-carte à l'écran » (Options), activée par défaut, mémorisée (jh-minimap) ;
coût négligeable (calque hors écran refait seulement quand la carte change, une copie tournée par image).
- [x] fait (v0.70.0) — js/minimap.js, tests/minimap.test.js, tests/t55-minicarte.spec.js

### T56 — Nouveaux robots animés Quaternius (12/12, choisis par Chris sur une planche : n° 1 à 10)
But : dix robots de plus pour les niveaux suivants (4 mechs, 6 robots « cyber »), et un mini-boss « Mech de combat ».
Critères : chargés depuis le dépôt GitHub trebeljahr/quaternius-showcase (CC0) ; préparés (tools/prep-robot.mjs : animations utiles seulement,
texture 1024 px) ; chaque type a ses animations dans le modèle (test) ; dans le jeu ils se réveillent, attaquent, meurent (spec) ;
aide `robot()` (js/robots.js) pour les niveaux.
- [x] fait (v0.71.0)

### T57 — Mines au sol et grenades en main (12/12, demande de Chris)
But : poser une mine par terre ; prendre les grenades en main comme les autres armes.
Critères : mine au sol (sans rayon) qui saute quand un robot passe à moins de 1,5 m, pas pour Jack ni pour un drone en hauteur ;
au mur, la mine laser ne change pas ; arme 0 « Grenades » (munitions = compteur de grenades, hors de la molette), clic bref = lancer court,
clic maintenu 1 s = lancer long ; la touche G reste ; plus de grenades → on reprend une arme ; case Grenades surlignée quand elles sont en main.
- [x] fait (v0.73.0) — tests/t57.test.js, tests/t57-mine-sol-grenades.spec.js

### T58 — Combat dans le noir et mini-carte agrandie (18/12, demande de Chris)
But : le combat dans le noir était très difficile (robots invisibles) ; la mini-carte trop petite.
Critères : yeux toujours allumés sur chaque robot vivant (ambre au repos, rouge en chasse ; éteints s'il est mort, gelé, rétréci,
passif ou pendant l'œil d'annonce T45), visibles dans le noir, masqués avec le robot derrière les murs ;
mini-carte deux fois plus grande, zoom à 3 crans (16, 32, 64 m) sur les touches + et − (pavé numérique aussi, configurables),
cran mémorisé (jh-minizoom), seules les cases déjà vues restent affichées ; calque borné à 16 px par case (mémoire de l'iMac).
- [x] fait (v0.74.0) — tests/t58-yeux.test.js, tests/minimap.test.js

### T59 — Lot audio de Chris du 18/12 : musiques, ambiances de ville, bruitages
But : brancher les 41 fichiers reçus (9 musiques, 10 ambiances, 22 bruitages).
Critères : volumes égalisés (musiques −16 LUFS, versions calmes −22, ambiances −20, rue_combat −18, bruitages −16 en mono) ;
musique en Web Audio (boucle sans blanc), couches calme / combat calées avec fondu (combat = robot en chasse à moins de 35 m, 5 s de maintien) ;
niveaux 1 et secret : ville ; niveau 2 : metro ; ambiances chargées à la demande et libérées après 8 s de silence (mémoire) ;
out, in, chantier, toits remplacées (ASSET_CACHE 3) ; 6 nouvelles ambiances de ville ; les 22 sons synthétisés remplacés par des fichiers.
- [x] fait (v0.75.0) — tests/t59-audio.test.js

### T60 — Intérieurs plus riches, sans encombrer (18/12, demande de Chris)
But : intérieurs moins nus : textures de pièce, plinthes, mobilier, petits objets, images au sol et au plafond.
Critères : 13 textures Poly Haven (7 murs, 6 sols) ; `innerWall` par pièce (murs fissurés inchangés) ; plinthes de 10 cm au pied des murs
intérieurs ; 56 meubles Kenney de plus ; js/furnish.js : meubles contre les murs des pièces `furnish` (jamais dans un passage ni devant une porte,
loin des objets, clés, interrupteurs, miroirs, et jamais devant un décalque), tapis, ventilateur, objets sur les surfaces (tirage fixe,
ajouté en fin de props) ; `flats` au sol et au plafond (actif dès que les planches 7 et 8 sont découpées : FLAT_READY) ;
niveaux 1 et 2 : 11 pièces chacun marquées ; accessibilité et règles des décalques toujours vérifiées.
- [x] fait (v0.76.0) — tests/t60-interieurs.test.js

### T61 — Planches de décor de Chris (18/12) : murs, sol, plafond
But : brancher les 48 éléments des 8 planches (équipements, étagères, usure, cuisine, bureaux, panneaux, sol, plafond).
Critères : découpe cut-green.py (+ vert résiduel retiré) ; wallDecor (furnish.js) : éléments muraux par genre de pièce, mêmes règles
que les tests des décalques (mur plein, pas de chevauchement, jamais derrière un meuble, ni sur un interrupteur ou un miroir) ;
hotte au-dessus des cuisinières ; images au sol et au plafond (≈ 1 case sur 8, une seule tache par pièce et par sorte).
- [x] fait (v0.77.0) — tests/t60-interieurs.test.js

### T62 — Barre d'état enrichie et habillée (18/12, demande de Chris)
But : plus d'informations et un vrai décor pour la barre du bas.
Critères : voyant de menace (calme / alerte / danger, nombre de robots en chasse à moins de 40 m, chef signalé) ; case Équipement
(ustensiles et charge, objet choisi entouré, lettre de style en direct avec sa jauge ; l'inventaire flottant disparaît) ; armes : jauge
de réserve sous chaque ligne, étoile si améliorée, arme vide en rouge ; habillage métal riveté (tôle, rayures, vis aux coins, bande
de danger, étiquettes au pochoir) ; tient sur une ligne de 1280 à 1920 px de large.
- [x] fait (v0.78.0) — tests/hud.test.js

### T63 — Histoire et pluie (18/12, idées 7 et 9 retenues par Chris)
But : donner une histoire à l'invasion et de l'ambiance à la ville.
Critères : intro de la campagne (survol de la ville, 4 légendes, passable) ; briefing au début de chaque niveau ; 5 notes ou journaux
de robots par niveau (E pour lire, panneau papier ou terminal, compteur « Notes » dans la barre) ; mini-boss à 3 phases avec message ;
pluie à ciel ouvert (zones `weather: 'rain'`, un appel de dessin), éclairs et tonnerre, bruit de pluie, flaques ; niveau 1 : rue et toits.
Écart : les flaques sont des images (pas de vrai reflet des néons : trop coûteux pour l'iMac).
- [x] fait (v0.79.0) — tests/t63-histoire.test.js

### T64 — Corrections du décor après le retour de Chris (18/12)
Retours : eau derrière les affiches ; affiches superposées ou qui gênent une porte ; panneaux « Toilettes » dans le café ; café sans
décor de café ; « mini-chaises » ; cuisine du café sans rien d'une cuisine et passe-plat devant la porte ; arbres plats dans la rue.
Corrections : particules dessinées après les décalques ; comparaison des murs à un tour près (π = −π) et test sur tous les décalques
de tous les niveaux ; aucun décalque ni meuble à côté d'une porte, test « jamais sur une porte » (sauf au-dessus du linteau) ;
pa_toilettes retiré des listes ; bancs Kenney retirés, hauteurs recalées ; café : comptoir jointif de trois éléments, machine à café,
miroir de bar et étagère derrière, table ronde ; cuisine : plan de travail, micro-ondes, ustensiles au mur, passe-plat déplacé
(`furnishProps: false` : la pièce garde ses meubles d'origine) ; arbres et buissons en volume (kit nature Kenney, écorce et feuillage texturés).
- [x] fait (v0.80.0) — tests/t60-interieurs.test.js

### T65 — Nouveau marteau-piqueur (25/12, essai validé par Chris)
But : remplacer le marteau-piqueur (arme 9) par un modèle détaillé construit par code, tenu à deux mains.
Critères : js/marteau.js (poignée en T, culasse, cylindre peint et usé, tirants, silencieux, nez, burin, tuyau, mains gantées) ; burin vers
l'avant, pointe près du viseur ; le burin frappe et la machine s'avance tant qu'on fore ; objet à ramasser visible ; 23 maillages, 31 000 triangles.
- [x] fait (v0.82.0) — tests/t65-marteau.test.js, tests/t65-marteau.spec.js

### T66 — Les six armes de Chris (26/12, séance de nuit, d'après ses planches)
But : remplacer pistolet, rayon réducteur, canon cryogénique, mitrailleuse, lance-roquettes et fusil à pompe par des modèles construits par code.
Critères : js/armes.js (formes en pixels de la vue de profil des planches), outils communs avec le marteau dans js/atelier.js ; mains gantées ;
pièces mobiles : glissière, pompe, canons rotatifs, lueurs verte et bleue plus vives au tir ; munitions, cadence et dégâts inchangés ;
objets à ramasser : mitrailleuse, lance-roquettes, réducteur, cryo, et `shrinkcells` / `cryotank` qui étaient invisibles ;
9 000 à 25 000 triangles et 25 maillages au plus par arme en main, une seule dessinée à la fois.
- [x] fait (v0.83.0) — tests/t66-armes.test.js, tests/t66-armes.spec.js

### T67 — 44 répliques de Jack de plus (26/12)
But : brancher les répliques du doc du 18/12 (début des niveaux 3 et 4, mini-boss, grenades, mines, tourelle, objets, carte, rangs, attente…).
Critères : js/voice.js (LINES, RULES avec `gap`, startEvent, endEvent, killEvents, Nudge) ; sons à −16 LUFS, mono 96 kb/s ; un fichier par réplique.
- [x] fait (v0.85.0) — tests/voice.test.js, tests/t67-repliques.spec.js
- [x] pour T20 : `startVoice: 'bossStart'` dans le niveau du boss, et `final: true` sur son type de robot (répliques finalSeen et finalDown)

### T68 à T70 — Corrections de l'audit externe du 27/12
- [x] T68 (v0.86.0) : « Recommencer » reprend le niveau en cours avec l'équipement de l'entrée (G.carry, sauvegardé ; carryOf pour les anciennes sauvegardes) — tests/t68-recommencer.spec.js
- [x] T69 (v0.87.0) : emplacement `auto` (début de niveau, changements de zone au calme), « Continuer », confirmation avant de quitter, notes lues sauvegardées, stockage plein signalé, mise à jour du jeu appliquée seulement à l'écran titre — tests/t69-proteger.spec.js
- [x] T70 (v0.88.0) : mémoire graphique libérée entre deux niveaux (js/liberer.js) : 464 / 406 / 453 / 460 Mo de textures au lieu de 464 / 559 / 662 / 683 — tests/liberer.test.js, tests/t70-memoire.spec.js
- [x] T71 (v0.89.0) : arc rouge du côté du tireur (js/repere.js ; hurt(dégâts, origine)) — tests/repere.test.js, tests/t71-coups.spec.js
- [x] T72 (v0.90.0) : objectif principal dans la pause, touches au premier usage (js/aides.js, World.ahead ; jamais devant un passage secret), réglages au-dessus des commandes — tests/aides.test.js, tests/t72-clarte.spec.js
- [x] T73 (v0.91.0) : plafonds et intérieurs éclaircis (brighten dans js/zones.js), réglage « Luminosité des intérieurs » (jh-lumi) ; à juger par Chris sur son écran — tests/zones.test.js, tests/t73-lumiere.spec.js
- [x] T74 (v0.92.0) : une texture par fichier d'image (shareTextures dans js/assets.js, noms équivalents dans tex()), décor haut ou trop fin en demi-taille (halfDecor) : 342 / 326 / 351 / 360 Mo au lieu de 464 / 406 / 453 / 460 — tests/textures-demi.test.js, tests/t70-memoire.spec.js
- [x] T75 (v0.93.0) : intro dans la rue (introPose), vaisseau dans le ciel du niveau 1 (js/vaisseau-ciel.js, `skyShip`), « Chargement… » sur le bouton — tests/t75-intro.spec.js
- [x] T76 (v0.95.0) : barre d'état (armes possédées en grand, équipement seulement s'il y en a, compteurs dans la pause), compteur d'images optionnel, file de messages, « Niveau terminé ! / À suivre » tant que T20 n'existe pas — tests/t76-barre.spec.js
- [x] T77 (v0.95.0) : portes essayées et restées fermées notées sur la carte (World.triedDoors, sauvegardées) — tests/world.test.js, tests/t77-carte-portes.spec.js
- [x] T78 (v0.96.0) : règle du décor changée (CLAUDE.md) ; une forme de lampe par niveau ; niveau 4 habillé en vaisseau (js/habillage.js, coque_*), disposition inchangée — tests/habillage.test.js
- [x] T79 (v0.97.0) : affiches et graffitis propres au métro (mt_*) et au spatioport (sp_*), consignes de travail (si_*), aucune reprise dans un niveau ni entre les deux ; enseigne « SUPÉRETTE » — tools/make-affiches.py, tests/affiches.test.js
- [x] T80 (v0.98.0) : frigos (grand, petit) et comptoirs (élément, bout arrondi) construits par code (js/meubles.js), mêmes boîtes que les anciens ; intérieur du frigo dessiné seulement ouvert ; qualité Basse = anciens modèles ; comptoir en métal à bord du vaisseau — tests/t80-meubles.spec.js
- [x] T81 (v0.99.0) : chaises, fauteuils de bureau et bureaux construits par code (js/sieges.js ; outils communs : js/atelier-meubles.js), en métal clair à bord du vaisseau ; 2 ou 3 dessins par meuble — tests/t80-meubles.spec.js
- [x] T82 (v0.99.0) : petite auto à hayon à sa vraie taille (js/auto.js) à la place des berlines et des sportives, 6 couleurs, version légère au-delà de 14 m et en Basse ; un test vérifie que chaque auto a sa place
- [x] T83 (v0.100.0) : jeu sur téléphone (cahier, section 10) — js/tactile.js (logique : joystick, visée, aide, roue, menu), js/tactile-ui.js (doigts, plein écran, réglages), input.press / release / axis ; tests/tactile.test.js, tests/t83-tactile.spec.js
- [x] T84 (v0.100.1) : premier essai de Chris (60 i/s à 150 %, « presque parfait ») — vue verticale plus ample et réglable, glisser depuis tous les boutons de droite, aide « Pouce droit », tailles proportionnelles à la hauteur (son écran : environ 600 × 270 points)
- [x] T85 (v0.101.0) : APK Android jouable sans connexion (dossier apk/, Capacitor 8, compilé par GitHub Actions), mises à jour légères sans réinstaller (js/maj.js), parties à exporter et importer (js/partage.js) ; docs/APK.md ; tests/partage.test.js, tests/t85-apk.spec.js
- [x] T86 (v0.101.1) : l'APK n'est plus déclaré comme un jeu (realme le retirait de la liste des applis), bouton « Quitter le jeu » sur l'écran titre de l'APK
- [x] T87 (v0.101.2) : au premier niveau, la deuxième mort puis « Recommencer » rendait un Jack mort (niveau rechargé encore noté « jamais joué ») ; une sauvegarde à 0 de santé reprend au début du niveau
- [x] T88 (v0.101.3) : icône choisie par Chris (portrait, tools/icone/jack.jpg, tools/make-icone.py), site et APK ; nouvel APK nécessaire pour l'icône du téléphone
- [x] T89 (v0.101.4) : écrans « Charger » et « Sauvegarder » lisibles sur téléphone (cases sans chevauchement, parties récentes d'abord, « Retour » toujours visible)
- [x] T90 (v0.102.0) : écran noir du niveau 1 sur téléphone (drone enfoncé dans un mur → hauteur invalide → aide à la visée → regard de Jack NaN) ; collisions : un corps entré d'un cheveu dans un mur ne le traverse plus ; une erreur ne fige plus le jeu ; 3D coupée → pause et reprise ; journal des incidents (js/incidents.js, Options)
- [ ] APK : essai de Chris (hors connexion, bouton retour, import de ses parties), puis première mise à jour reçue sans réinstaller ; déclaration du paquet dans l'Android Developer Console
- [ ] Téléphone, à ajuster après l'essai de Chris sur son realme (tailles, sensibilité, aide à la visée, fluidité) ; plus tard : gyroscope
- [ ] v0.100.x : alléger la recherche de chemin des robots (moitié du calcul en combat au niveau 3 : 11 à 15 ms par image, mesuré le 27/12), regagner une partie de l'affichage du niveau 1 (+ 33 % depuis la v0.73.0), garder le banc d'essai dans tools/
- [ ] Meubles, lots suivants (un par version, accord de Chris avant chaque mise en ligne) : 3 caisses et cartons, 4 écrans et distributeurs, 5 canapés, bibliothèques, bancs, plantes, 6 sanitaires et cuisine ; taxi, police, van et 4×4 gardent l'ancien modèle
- [ ] Décor, dernier lot (à valider par Chris, un niveau par version, après T20) : pièces trop grandes des niveaux 1 à 4 (à cloisonner)

## Écarts
- 29/11 : T5 faite avant T3-T4 (packs Kenney reçus).
- 29/11 : Chris mesure 31-37 i/s en pleine action sur PC (Linux Mint, Intel intégré). Ajout d'un réglage Qualité (Basse/Moyenne/Haute) ; ombres dynamiques réservées à « Haute » (la lumière ponctuelle à ombre coûtait 6 rendus par image). Objectif : 60 i/s en Moyenne. Mesure de performance à refaire à chaque phase.
- 29/11 : les packs ne contiennent qu'un modèle d'alien (space-kit/alien.glb), sans animation. Ennemis à construire par variantes (taille, couleur, équipement) et animation procédurale ; un pack de personnages supplémentaire pourra être proposé à T7.
- 29/11 : modèles convertis de .glb en glTF .json (tools/glb2json.mjs) : la page d'aperçu Claude ne sert pas les .glb.
- 29/11 : 27 i/s mini chez Chris. Mesure : le coût vient surtout du nombre de pixels (résolution -25 % ≈ -48 % de temps), puis des lumières et du rendu PBR. Ajout d'une résolution adaptative (js/perf.js) et passage des matériaux en Lambert.
- 29/11 : ennemis = invasion de robots (Sci-Fi Essentials Kit, Quaternius). Les monstres de l'Ultimate Monsters Pack, trop « dessin animé », sont écartés. Vitrine animée dans la rue d'essai ; textures ramenées à 1024 px, normal/ORM retirées (tools/prep-gltf.mjs).
- 30/11 : main.js réorganisé : tout ce qui dépend du niveau est recréé par loadLevel() (nécessaire pour recommencer, puis pour les niveaux 1 à 4 et la sauvegarde).
- 30/11 : tests navigateur : « ?test&god » (joueur invulnérable) et robots rendus passifs avant « Nouvelle partie » quand le test ne porte pas sur eux.
- 30/11 : cahier v1.4 — niveaux = grands environnements de 3-4 zones à thème, énigmes, secrets, surprises ; ajout de T12b (déclencheurs), T12c (secteurs/performance), T12d (thèmes de zone). Chaque niveau passe par un plan vu de dessus validé par Chris.
- 30/11 : niveaux confiés à une tâche planifiée hebdomadaire (samedi matin), sans soumission du plan (Chris veut la surprise). CLAUDE.md ajouté pour les séances automatiques.
- 30/11 : T12b — déclencheurs dans js/triggers.js (enter, switches, killed, pickup, key, after ; délai) ; actions open/close/lock/lift/collapse (World.act) et spawn/wake/say/sound/shake (main.js). Portes temporisées (door.timed), ascenseurs à appeler (switch.value), robots cachés (enemy.hidden + group), caisses explosives (def.barrels, js/barrels.js, réaction en chaîne). Démo : annexe à l'est de la rue d'essai.
- 30/11 : T12c — js/sectors.js : géométrie fusionnée par secteur de 16 × 16 cases et par texture (matériaux partagés, culling par champ de vision), réserve fixe de 6 lumières ponctuelles placées près du joueur (toutes les 0,15 s), robots au repos à plus de 50 m endormis. Niveau factice 4 zones (96 × 48 cases, 72 lumières, 24 robots) : 51 % des triangles dessinés depuis le départ, 7,7 i/s en rendu logiciel (mesure relative). À compléter par la distance de vue/brouillard en T12d. Hook de test : window.__jh.loadLevel(def).
- 30/11 : T12d — js/zones.js : def.zones { floorTex, ceilTex, wallTex, stepTex, fog, hemi, moon, ambience } et zone: 'nom' dans la légende ; transition douce (≈ 1,5 s) ; distance de vue = fin du brouillard + 15 m (gain de performance). Bug corrigé : depuis T4, tous les sols étaient en béton et tous les plafonds en tôle (levelmesh lisait baseFloorTex au lieu de floorTex) ; stepTex n'était pas recopié. Poly Haven bloqué par le proxy (403) : à autoriser dans les réglages de Chris (dl.polyhaven.org) ou textures à envoyer.
- 30/11 : T13 — js/save.js (snapshot/restore + 5 emplacements et sauvegarde rapide, localStorage jh-save-*), pause : Sauvegarder / Charger ; titre : Charger (2 clics) ; mort : « Recharger la dernière sauvegarde ». F5 / F9 (réassignables). Les robots morts disparaissent au chargement (pas de carcasse). Niveaux listés dans js/levels/index.js (id stable dans chaque niveau, utilisé par les sauvegardes). Options : volumes effets / musique / répliques dans l'écran « Options et commandes » (musique et répliques utilisées à T15).
- 30/11 : T14 — js/difficulty.js : Facile / Normal / Brutal (dégâts subis ×0,5 / ×1 / ×1,6 ; vie des robots ×0,75 / ×1 / ×1,3 ; réflexes et cadence de tir) ; robots réservés : enemy: { skill: 'normal' | 'brutal' }. Écran de choix après « Nouvelle partie » ; en test automatique, Normal directement sauf avec ?choose. Difficulté enregistrée dans les sauvegardes.
- 30/11 : T21 — sortie : case de légende exit: true (dalle verte) ou action de déclencheur { exit: true } ; bilan (temps, robots détruits, secrets) puis niveau suivant (santé, armure, armes et jetpack conservés, sauvegarde rapide automatique) ; dernier niveau de CAMPAIGN → écran de victoire. Crédits sur l'écran titre. js/levels/index.js : LEVELS (tous) et CAMPAIGN (ordre) ; les tests (?test) jouent la rue d'essai, ?level=id pour un autre niveau.
- 30/11 : T15 (partie moteur) — js/voice.js : 31 répliques anglaises par événement (début, robot détruit, gros robot, caisse, secret, arme, santé basse, jetpack, embuscade, fin, mort), pause de 6 s entre répliques, pas de répétition ; sous-titres ; voix jouées si listées dans assets/voice/index.json. js/music.js : assets/music/<nom>.mp3 listés dans assets/music/index.json (title, victory, def.music par niveau), plus douce en pause. Manifestes = pas de requête 404.
- 30/11 : T22 — icônes (Twemoji 🔨 sur #1b1f2e, manifest any + maskable, favicon) ; cache des fichiers lourds conservé entre les versions (jh-assets-1) au lieu de tout retélécharger (15 Mo) à chaque mise à jour.
- 30/11 : textures réalistes Poly Haven (CC0) — Chris a autorisé dl.polyhaven.org (l'API api.polyhaven.com reste bloquée : URL directe https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/<nom>/<nom>_diff_1k.jpg). js/textures.js associe chaque nom Kenney à son équivalent ; motif mural carré (repeat.y 1,6). Un niveau peut nommer directement « <nom>.jpg » (à télécharger dans assets/textures, JPEG qualité 78).
- 30/11 : bug du camion traversable (signalé par Chris) — charger une sauvegarde où des robots cachés étaient morts retirait le dernier obstacle de la liste ; removeBox() sécurisé partout + test t13b.
- 30/11 : premières ambiances Sonniss de Chris → amb_out (rue, filtrée), amb_chantier, amb_metro (boucles de 60 s, tools/make-loop.py) ; coup de pied sur robot = impact métallique. Écartées : chiens, enfants, croisière, paintball, sons de dessin animé (hors sujet). Attention : ces WAV contiennent une image de pochette → ffmpeg -map 0:a -map_metadata -1.
- 01/12 : netteté — filtrage anisotrope maximal des textures, portes / porte rouge / plateaux d'ascenseur en textures réalistes (WORLD_REAL dans textures.js), trottoir en pavés, réglage « Résolution » (auto, 50, 60, 75, 100 %) dans « Options et commandes » (localStorage jh-res).
- 01/12 : lissage des contours (MSAA) coupé par défaut en Basse et Moyenne (Chrome signale « MSAA is slow » sur la puce Intel UHD 600 de Chris), gardé en Haute ; option « Lissage des contours » (auto / oui / non, localStorage jh-aa) ; changer de réglage recharge la page depuis le titre, sinon au prochain lancement.
- 01/12 : objets du décor solides pour la vue et les tirs (signalé par Chris : le robot tirait à travers le camion) — boîtes avec hauteur (minY/maxY, blocksRay) ; raycastLevel, lineOfSight, hitscan et projectiles s'y arrêtent ; on voit et on tire par-dessus un objet bas. Le test T10 plaçait le joueur DANS le camion : corrigé.
- 01/12 : T12f — téléporteurs (def.teleports : { id, x, z, to: [x, z, yaw], oneWay, active } ; action { teleport: id, on }), faux murs traversables (légende fake: true : dessinés pleins, arrêtent la vue), interrupteurs cachés (hidden) et à abattre (shootable : un tir ou une explosion les allume, E donne un indice). Démo : placard derrière un faux mur de la cour, cible en haut du mur nord, téléporteur vers le toit ; retour arène → rue après l'embuscade.
- 01/12 : T12g — miroirs (def.mirrors : { x, z, y, w, h, rot }, js/mirrors.js, Reflector de Three.js 0.187 copié dans lib/addons/objects) : reflet 256 px (512 en Haute), sans lissage, calculé à moins de 10 m seulement, vitre sombre au-delà. Jack n'a pas de corps : il n'apparaît pas dans le miroir.
- 01/12 : T12h — meubles Kenney CC0 (assets/furniture : 35 meubles ; assets/arcade : bornes, distributeur ; assets/market : rayonnages, caisse…), récupérés sur le miroir GitHub shorepine/kenney (kenney.nl inaccessible) ; objets utilisables avec E (props opt.use : { heal, max, say, empty } ou { screen, glow }, js/usables.js). Démo : bureau, canapé, distributeur, bornes d'arcade, flipper, étagères dans le hall ; toilettes et lavabo dans la salle forte. Autres kits Kenney disponibles sur ce miroir (factory, space-station, city-commercial, food…).
- 05/12 : T16 — niveau 1 « Centre-ville envahi » (72 × 56 cases, 4 zones : rue, parking, bureaux, toits ; 6 secrets ; lieux de vie meublés dans chaque zone). Remplace la rue d'essai dans CAMPAIGN (elle reste pour les tests). Ajouts : orientation de départ (3e valeur de def.start), kit Kenney Car (assets/cars), 6 textures Poly Haven (marble_01, dirty_carpet, beige_wall_001, concrete_floor_worn_001, large_floor_tiles_02, laminate_floor_02), outil de test tests/reach.js (cases atteignables, pour tous les niveaux).
- 05/12 : masquage par les murs (js/sectors.js : seesPoint, Culler) — mesure : au départ du niveau 1, 592 appels de dessin et 377 000 triangles (meubles et robots derrière les murs, le robot soldat pèse 7 500 triangles) ; après : 215 appels et 52 000 triangles. Chaque objet (décor, robot, caisse, objet à ramasser) est caché quand l'œil n'en voit aucun point sur la grille ; tout proche (< 6 m), toujours dessiné. Rendu logiciel : rue d'essai 21-24 → 26 i/s ; niveau 1 : 16 à 26 i/s selon l'endroit (pire : le parking, 62 % de la rue d'essai). À confirmer sur le PC de Chris en qualité Basse.
- 05/12 : T23 — js/loot.js (tables de butin par type de robot et pour les cachettes, objets utiles seulement) ; cartons et bennes s'ouvrent (modèle « ouvert ») ; sauvegarde : drops et stashes. Sons de Chris (v0.32.0) : amb_toits, feux d'artifice de victoire, boîte à musique (use: { sound }).
- 05/12 : mesure de Chris sur son iMac : niveau 1 fluide, jamais sous 60 i/s (v0.33.0). Reste à vérifier sur le PC Linux Mint (Intel intégré) en qualité Basse.
- 06/12 : décision de Chris — on oublie le PC Linux, l'iMac est la machine de référence. T24 à T28 dans l'ordre, sans se presser. T24 : Chris fait générer Jack (fiche multi-angles ChatGPT → modèle 3D riggé Meshy/Tripo, .glb) ; portraits de la barre d'état (5 états) aussi par ChatGPT ; en attendant, visage provisoire dessiné.
- 06/12 : décoration intérieure (v0.45.0) — planches Gemini de Chris découpées ; décalques « inner » masqués un par un derrière les murs : sans cela, +45 appels de dessin au départ du niveau 1 (379 au lieu de 334) ; avec : 335. Non utilisés au niveau 1, réservés aux niveaux suivants : pos_film, pos_voyage, pos_arcade, pos_anatomie, pos_concert, int_hublot, int_guichet, int_verriere, int_radiateur, int_ecran, miroir, miroir_arche.
- 10/12 : lots 1 et 2 des idées (docs/IDEES.md) lancés par Chris → T30 et T31 (v0.46.0). Le pistolet est la touche 4 pour ne pas changer 1-2-3 ; un vrai modèle 3D pourra remplacer le pistolet dessiné.
- 10/12 : lot 3 (décor vivant) → T32 (v0.47.0). Chris a choisi un Jack « déjanté, vantard ». Particules rondes au lieu de petits carrés.
- 10/12 : lot 4 (bilan à médailles) → T33 (v0.48.0). Chaque niveau de la campagne doit avoir par et bonus (test).
- 10/12 : lot 5 (charges télécommandées, mines laser) → T34 (v0.49.0). Comme chez Duke, la mine saute là où elle est posée : un robot qui coupe le rayon loin d'elle est peu touché.
- 10/12 : lot 6 (nouveaux robots, mini-boss) → T35 (v0.50.0). Un mini-boss par niveau à partir de maintenant (type boss1 ou suivant).
- 10/12 : Chris confie les lots 7 à 10 d'affilée. Lot 7 → T36 (v0.51.0). Le moteur n'ayant pas de pièce au-dessus d'une autre, une échelle monte le long d'un mur vers une plateforme (toit, quai, passerelle) ; devant elle, plafond haut.
- 10/12 : lot 8 (ustensiles) → T37 (v0.52.0). Texture de sol toxique dessinée par script (vase verte sombre), en attendant mieux.
- 10/12 : lot 9 → T38 (v0.53.0). Rayon réducteur et canon cryogénique : pistolets Kenney (blaster kit) recolorés, en attendant de vrais modèles. Le marteau-piqueur perce les murs fissurés : ne pas le donner avant que ce soit sans danger pour la progression d'un niveau.
- 10/12 : lot 10 (carte automatique) → T39 (v0.54.0). Les 10 lots de docs/IDEES.md sont faits (T30 à T39, v0.46.0 à v0.54.0).
- 11/12 : Chris confie les lots 11 et 12 d'affilée. Lot 11 → T40 (v0.55.0).
- 11/12 : lot 12 → T41 (v0.56.0). Lots 1 à 12 faits ; reste le lot 13 (musique dynamique, dès les MP3 de Chris).
- 11/12 : Chris confie les lots 14 à 16 (docs/IDEES-2.md) d'affilée. Lot 14 → T42 (v0.57.0). Le halo d'un robot sonné est un sprite additif : la teinte seule ne se voyait pas sur les modèles à texture d'émission.
- 11/12 : lot 15 → T43 (v0.58.0). Mots du style en français (interface) ; une simple destruction affiche « Robot détruit ».
- 11/12 : lot 16 → T44 (v0.59.0). Comme dans Doom, deux robots du même modèle ne se querellent pas (ils encaissent quand même). Lots 14 à 16 faits.
- 11/12 : Chris confie les lots 17 à 20 ; améliorations d'armes (lot 20) automatiques. Lot 17 → T45 (v0.60.0). La patte arrachée n'est pas un vrai démembrement (les modèles n'ont pas de pattes séparables) : le robot penche et boite, et des débris volent.
- 11/12 : lot 18 → T46 (v0.61.0). Les cris des robots sont en français (interface) ; la voix dépend des voix installées (sous Linux Mint : speech-dispatcher / espeak, déjà très robotique).
- 11/12 : T7 et T12h échouaient parfois dans la suite complète ; cause trouvée le 12/12 (voir PIEGES : robot rendu passif pendant son annonce de tir), corrigée en T49.
- 11/12 : lot 19 → T47 (v0.62.0). Pas de bouteilles : aucun modèle de bouteille dans les kits ; les fruits et les livres les remplacent.
- 11/12 : lot 20 → T48 (v0.63.0). Pas d'établi ni de ferraille (décision de Chris : automatique selon le rang). Lots 17 à 20 faits.
- 12/12 : lot 21 → T49 (v0.64.0). Pas de panne de courant ajoutée au niveau 1 (pour ne pas changer un niveau déjà joué) : la mécanique est prête pour le niveau 2.
- 12/12 : T50 (v0.65.0). Les baies de bureaux w3_ ne sont pas « éclairées » (lit) : elles sortaient blanches.
- 12/12 : T51 (v0.66.0). Le niveau 1 n'a d'intérieurs que la supérette et le café : les autres images (bar, pharmacie, boulangerie, laverie, électronique, saccagées) attendent les niveaux suivants.
- 12/12 : T52 (v0.67.0). Les 74 répliques de Jack enregistrées par Chris (ElevenLabs) : silences de début et de fin retirés, volume égalisé (≈ −16 LUFS, de −27 à −13 à l'arrivée), MP3 mono 96 kb/s ; test : un fichier par réplique de voice.js. Dix-huit durent un peu plus de 3 s : sans gêne, le sous-titre suit la durée réelle.
- 12/12 : T53 (v0.68.0). Ambiances générées par Chris avec Muse (Meta) : 6 sur 9 gardées. Ramenées à −20 LUFS comme les autres ; stéréo resserrée pour contrôle, vaisseau et arène (canaux en opposition de phase, −3 à −4 dB en mono). Tunnel, égouts, centrale refusés : même motif toutes les 6 s (mesuré par autocorrélation des bandes). En attendant, le niveau 2 peut utiliser `metro` pour ses tunnels.
- 12/12 : T54 (v0.69.0). Tunnel, égouts, centrale refaits par Chris (Muse, v2) : plus de motif répété (ressemblance 0,04), mais fond très plat (écart de volume 0,1 LU) ; les égouts n'ont presque plus de gouttes. Gardés ; stéréo resserrée (canaux décorrélés). Toutes les ambiances prévues sont là.
- 12/12 : T55 (v0.70.0). Chris préfère une mini-carte aux autres repères de l'idée 22 (noms des lieux, lumières qui guident, indice de Jack : non retenus pour l'instant).
- 12/12 : T56 (v0.71.0). Les robots « cyber » ont une armature mise à l'échelle (os ×100) : loadModel mesurait leur boîte avec des matrices pas à jour (robot minuscule). Corrigé dans assets.js (matrices mises à jour avant la mesure) ; aucun effet sur les anciens modèles (mesuré). Pas encore placés dans un niveau : le niveau 2 est en construction par la tâche du samedi.
- 12/12 : T17 — niveau 2 « Métro et souterrains » (v0.72.0, séance automatique du samedi) : 76 × 56 cases, 4 zones (station, tunnels, égouts, centrale) + la rame ; 7 secrets ; mini-boss `boss2` (« Contremaître de la centrale », js/enemies.js) ; 6 textures Poly Haven ajoutées (square_tiles, floor_tiles_08, gravel_floor_02, dirty_concrete, mossy_brick, green_metal_rust). Le niveau 1 n'est plus le dernier de la campagne : sa spec finit désormais sur le bilan puis le chargement du niveau 2. Mesure relative (rendu logiciel) : pire vue 59 à 61 % de la rue d'essai (niveau 1 : 62-63 %). Pas de sortie secrète au niveau 2 (moments forts : rame, eau, tourelle). À vérifier par Chris en jouant : durée réelle (par = 18 min), difficulté de l'arène finale, lisibilité dans le noir.
- 19/12 : T18 — niveau 3 « Spatioport » (v0.81.0, séance automatique du samedi) : 80 × 60 cases, 4 zones (hangars, terminal et tour de contrôle, entrepôts de fret, quais d'embarquement) ; 7 secrets ; robots Quaternius mêlés aux anciens, mini-boss `bossMech` (« Mech de combat ») ; objectif facultatif de type `group` (5 drones éclaireurs) ; 5 notes de l'histoire (NOTES.spatioport) ; 4 textures Poly Haven ajoutées (blue_metal_plate, metal_plate_02, concrete_tiles, hangar_concrete_floor). Le niveau 2 n'est plus le dernier de la campagne : sa spec finit sur le bilan puis le chargement du niveau 3. Mesure relative (rendu logiciel) : pire vue 54 à 63 % de la rue d'essai selon les essais (niveaux 1 et 2 : 64-66 % le même jour) ; les robots animés Quaternius coûtent cher en rendu logiciel (squelette) : pas plus de 3 ou 4 à la fois dans une grande salle. Pas de sortie secrète (moment fort : tourelle sur le pas de tir). À vérifier par Chris en jouant : fluidité sur l'iMac (hall et salle d'embarquement), durée réelle (par = 20 min), difficulté de l'arène finale.
- 25/12 : T65 (v0.82.0). L'ancien marteau pointait vers Jack (rotation de signe inverse) et l'objet à ramasser `drill` n'avait aucun modèle (invisible). Seule arme en matériaux « Standard » (les métaux ont besoin de reflets) : image de reflets calculée une fois au chargement. Toujours sans modèle à ramasser : `shrinker`, `cryo`, `shrinkcells`, `cryotank` (signalé à Chris).
- 26/12 : T66 (v0.83.0). Fusil à pompe à tube : chargeur détachable de la planche ignoré. Textes des planches refaits (« ATTENTION / SOUFFLE ARRIÈRE », « 088 »). Position des armes : enMain(id, lacet, tangage) et VMS dans main.js ; le bout du canon est mesuré sur le modèle. assets/guns et assets/blaster ne sont plus chargés (gardés dans le dépôt).
- 26/12 : T19 — niveau 4 « Vaisseau-mère » (v0.84.0, séance automatique du samedi) : 80 × 60 cases, 4 zones (soute, couloirs de l'équipage, salle des machines, pont de commandement avec l'arène) ; 7 secrets ; mini-boss `boss4` (« Garde du commandant », js/enemies.js, sur un mech) ; objectif facultatif de type `trigger` ; 5 notes de l'histoire (NOTES.vaisseau) ; moment fort : l'eau (passage à la nage) ; 3 textures Poly Haven ajoutées (metal_plate_03, rust_coarse_01, rusty_metal_sheet). Le niveau 3 n'est plus le dernier de la campagne : sa spec finit sur le bilan puis le chargement du niveau 4. Le niveau 4 est le dernier en attendant T20 (sortie → écran de victoire). Mesure relative (rendu logiciel) : pire vue 66 % de la rue d'essai. Pas de sortie secrète. À vérifier par Chris en jouant : durée réelle (par = 22 min), lisibilité de la soute (sombre exprès, vision nocturne disponible), passage à la nage, difficulté de l'arène.
- 26/12 : T67 (v0.85.0). Les 44 répliques de Chris (Muse d'après lui, voix annoncée identique aux 74) : hauteur médiane mesurée 96 Hz contre 91 Hz. start-6, final-1 et final-2 attendent le boss (T20). « Sifflement » de start-5 et murmure de mine-1 approximatifs d'après le LISEZ-MOI du lot ; à juger par Chris.
- 02/01 : T20 — combat final « Le commandant » (v0.103.0, séance automatique du samedi) : 64 × 48 cases, 4 zones (quai des navettes, laboratoires, quartiers du commandant, salle du trône) ; 6 secrets ; chef final `commandant` (js/enemies.js, `final: true`, mech de 5 m) ; objectif facultatif de type `group` ; 5 notes (NOTES.boss) ; épilogue sur l'écran de victoire (ENDING, js/story.js). La campagne est complète : le niveau 4 finit sur le bilan puis charge le combat final. Moteur : déclencheur `phase` (phase du chef), robot protégé `guard: [interrupteurs]` (halo bleu, barre grisée, message), `butin` (zone où les images de la Terre restent, js/habillage.js), lampe `hexa`, `clearSay` d'une arène (et plus de « Vague 1 / 1 »). 7 textures dessinées par tools/make-citadelle.py (coque_quai, coque_labo, coque_ivoire, coque_noir, coque_sol_noir, coque_plafond_noir, coque_porte_noir). Mesure relative (rendu logiciel) : pire vue 67 % de la rue d'essai. À vérifier par Chris en jouant : difficulté du commandant (2 400 PV avant difficulté, bouclier tant que les générateurs tiennent), lisibilité de la salle du trône (sombre), course de la porte temporisée (12 s), durée réelle (par = 16 min).
