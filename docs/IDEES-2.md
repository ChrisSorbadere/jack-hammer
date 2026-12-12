# Idées, 2ᵉ série — ce qui rend les meilleurs FPS « captivants » et qui manque encore à Jack Hammer (11/12/2026)

Recherche faite sur : Doom Eternal (boucle de ressources), Ultrakill (jauge de style, rang de fin de niveau), Doom (robots qui se
battent entre eux, réactions à la douleur), Selaco (IA qui se parle, destruction permanente), Cultic (ambiance, moments calmes,
cartes immenses et secrètes), Turbo Overkill (améliorations, niveaux secrets, mode sans fin), articles sur le « game feel »
(arrêt sur image, réactions aux coups) et sur le guidage du joueur (repères, lumière, fil d'Ariane).
Les lots 1 à 12 de docs/IDEES.md sont faits ; le 13 (musique) attend les MP3.
**Lots 14 à 21 faits les 11 et 12/12 (T42 à T49, v0.57.0 à v0.64.0).** Lot 20 : améliorations automatiques selon le rang (décision de Chris). Les lots 22 à 25 ne sont pas encore validés. Du lot 22, seule une mini-carte a été retenue (T55, v0.70.0).

Contrainte : l'iMac de Chris (Radeon 512 Mo). Tout ce qui suit est de la logique de jeu, du son ou des effets légers ;
rien n'ajoute de lumière dynamique en nombre, d'ombre ou de post-traitement lourd (sauf la lampe torche : une seule lumière).

## Ce que les meilleurs font et que nous n'avons pas encore
| Idée | Vu dans | Chez nous aujourd'hui |
|---|---|---|
| Se servir sur l'ennemi (vie, munitions, armure) plutôt que chercher des boîtes | Doom Eternal | butin au hasard |
| Jauge de style (combos, variété) et rang de fin de niveau (S, A, B…) | Ultrakill | médailles seulement |
| Robots qui se blessent entre eux et se battent | Doom | leurs tirs se traversent |
| Annonce avant l'attaque (lueur, son) : on meurt « juste » | conseils de conception | tir sans prévenir |
| Réactions à la douleur, arrêt sur image, robots qui perdent un membre et rampent | Doom, Selaco, « game feel » | clignotement seulement |
| Robots qui communiquent à voix haute (« grenade ! », « il est seul ! ») | Selaco | silence |
| Décor qui se casse partout (écrans, bouteilles, plantes, chaises) | Selaco, Duke | vitres, lampes, miroirs |
| Améliorations d'armes gagnées en jouant, tirs secondaires | Painkiller, Turbo Overkill, Cultic | aucune |
| Moments calmes et inquiétants, lumières qui grésillent, panne de courant | Cultic | ambiance constante |
| Repères visibles de loin, chemin éclairé, indices si l'on tourne en rond | guides de conception de niveaux | carte automatique |
| Mode survie / sans fin pour rejouer | Cultic, Turbo Overkill | non |

## Lots proposés (ordre conseillé)
| Lot | Contenu | Effort | Coût sur l'iMac |
|---|---|---|---|
| 14. Combat qui se nourrit de lui-même | Robot à 20 % de vie : il chancelle et luit → coup de pied ou crosse = **exécution** (santé qui jaillit) ; tué au marteau-piqueur → munitions ; tué gelé → armure | Faible | nul |
| 15. Jauge de style et rang | Combos (enchaînements, tête, variété d'armes, en l'air, caisse, écrasé, gelé…), mots qui s'affichent (« Brutal ! », « Ferraille ! »), rang S à D au bilan, record par niveau | Moyen | nul |
| 16. Robots qui s'entretuent | Tirs et charges qui touchent un autre robot → il se retourne contre lui quelques secondes | Moyen | nul |
| 17. Combat lisible et charnu | Annonce avant chaque tir (œil qui s'allume + son), réaction à la douleur (sursaut, recul), arrêt sur image de 40 ms sur les gros coups, robot qui perd une patte et rampe | Moyen | nul |
| 18. Robots qui parlent | Voix robotisée et sous-titres : « Cible repérée », « Grenade ! », « Chef abattu, repli ! », « Il recharge ! » | Faible | nul |
| 19. Décor cassable partout | Écrans, bouteilles, plantes, chaises, cartons : un tir = éclats et objet abîmé ; tout reste jusqu'à la fin du niveau | Moyen | faible (pas de nouveaux modèles) |
| 20. Améliorations d'armes | Ferraille ramassée sur les robots ; établi dans chaque niveau : chargeur plus grand, tir secondaire (fusil : double canon ; mitrailleuse : rafale perforante ; roquettes : téléguidées…) | Élevé | nul |
| 21. Ambiance et frissons | Lampe torche (une seule lumière), lumières qui grésillent, pannes de courant déclenchées, salles calmes et inquiétantes, écho dans les tunnels et le parking (réverbération Web Audio) | Moyen | faible |
| 22. Se repérer sans se perdre | Repères visibles de loin (antenne qui clignote, enseigne géante), lumières qui guident vers la suite, indice discret de Jack après quelques minutes sans progrès (jamais la solution) | Faible | nul |
| 23. Notes et histoire dans le décor | Journaux de robots et notes à lire (E), courts, qui racontent l'invasion ; posters et écrans qui changent au fil de la campagne | Faible | nul |
| 24. Mode survie | L'entrepôt du niveau secret en arène sans fin : vagues de plus en plus dures, score, record | Moyen | nul |
| 25. Fluidité sur l'iMac | Résolution qui s'adapte seule sous 60 i/s, réglages graphiques (champ de vision, qualité), textures compressées (KTX2) | Moyen | gain |

Notes : le lot 13 (musique dynamique) reste à faire dès réception des MP3. Les lots 14 à 18 sont ceux qui changent le plus la
sensation de jeu pour un effort raisonnable.

## Questions à Chris
1. Par quel lot commencer (ou tous dans l'ordre) ?
2. Améliorations d'armes (lot 20) : par un établi dans les niveaux, ou automatiquement en fin de niveau selon le rang ?
