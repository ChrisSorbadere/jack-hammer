// T63 — L'histoire de l'invasion (demande de Chris du 18/12, idée 7) : intro de la campagne, briefing de chaque niveau,
// notes et journaux de robots à lire (E), mini-boss qui changent de tactique. Textes en français ; Jack parle anglais.
// Rien ici ne décrit la disposition d'un niveau, ses secrets ni sa solution.

// Intro : survol de la ville au début d'une nouvelle partie (légendes minutées, en secondes)
export const INTRO = {
  duration: 16,
  captions: [
    { t: 0.5, text: 'Il y a trois nuits, un vaisseau grand comme un quartier s\'est immobilisé au-dessus de la ville.' },
    { t: 4.5, text: 'Personne ne l\'a entendu arriver. Au matin, les robots étaient partout.' },
    { t: 8.5, text: 'L\'armée a évacué ce qu\'elle pouvait. Puis elle s\'est tue.' },
    { t: 12.2, text: 'Il reste un homme qui n\'a reçu aucun ordre, et qui n\'en attend pas : Jack Hammer.' },
  ],
};

// T75 : trajet de la caméra pendant l'intro — elle recule dans la rue, du ciel jusqu'aux yeux de Jack, sans jamais sortir du décor.
// k : avancement (0 à 1) ; start : { x, y, z, yaw } du joueur ; elle finit exactement à sa place, sans coupure.
export const INTRO_PATH = { ahead: 34, high: 7.5, up: 0.34 };
export function introPose(k, start, eye = 1.62) {
  const t = Math.max(0, Math.min(1, k)), e = 1 - (t * t * (3 - 2 * t)), I = INTRO_PATH;
  return { x: start.x - Math.sin(start.yaw) * I.ahead * e, z: start.z - Math.cos(start.yaw) * I.ahead * e, y: start.y + eye + I.high * e, yaw: start.yaw, pitch: I.up * Math.min(1, e * 1.4) };
}

// Briefing affiché quelques secondes au début de chaque niveau (sans rien dévoiler du plan)
export const BRIEFINGS = {
  'centre-ville': { title: 'Centre-ville envahi', text: 'Le centre est tombé en premier. Traverser la ville, trouver qui les commande, et faire du bruit en chemin.' },
  'entrepot-secret': { title: 'Entrepôt clandestin', text: 'Quelqu\'un stockait ici bien avant l\'invasion. Ce qu\'il y a dans les caisses n\'est plus à personne.' },
  metro: { title: 'Métro et souterrains', text: 'Les robots descendent sous la ville. Quelque chose les attire vers la centrale. Les suivre.' },
  spatioport: { title: 'Spatioport', text: 'C\'est par ici qu\'ils arrivent et qu\'ils repartent. Fermer la porte, ou monter à bord.' },
  vaisseau: { title: 'Vaisseau-mère', text: 'À l\'intérieur. Pas de plan, pas de retour prévu. Juste un commandant quelque part au fond.' },
  boss: { title: 'Le commandant', text: 'Le cœur du vaisseau. Quelque part derrière ces portes, celui qui a tout décidé. Fin de la ligne.' },
};

// Notes à lire : [titre, texte, signature]. kind 'paper' = carnet posé (humains), 'log' = journal de robot (ordinateur)
export const NOTES = {
  'centre-ville': [
    { kind: 'paper', title: 'Post-it sur l\'écran', text: 'Marc — la réunion de 9 h est annulée. Les « drones de livraison » ne livrent rien. Ils comptent les gens. Je pars chez ma sœur. Ne m\'attends pas.', sign: 'Sophie, compta' },
    { kind: 'log', title: 'Journal d\'unité S-114', text: 'JOUR 1. Ville : 412 000 organiques. Évacués : 389 211. Restants : non conformes. Consigne : regrouper, compter, recompter. Remarque : les organiques recomptés sont moins nombreux. Anomalie non expliquée.', sign: 'Unité S-114, patrouille' },
    { kind: 'paper', title: 'Bloc-notes de la supérette', text: 'Plus de pain, plus de piles, plus de patience. Un client a payé avec une grenade. Je l\'ai rendue. Il a dit merci. Grand type, crâne rasé, lunettes noires même la nuit.', sign: 'Rachid, gérant' },
    { kind: 'log', title: 'Journal d\'unité K-7 (chef de patrouille)', text: 'Signalement : un organique isolé neutralise mes unités. Profil : mâle, adulte, insolent. Il commente ses actions à voix haute. Demande de renfort refusée. Motif : « il ne peut être qu\'un seul ».', sign: 'K-7' },
    { kind: 'paper', title: 'Main courante du gardien', text: '23 h 10 : bruit au niveau -2. 23 h 40 : la barrière s\'ouvre toute seule. 0 h 05 : les voitures démarrent toutes seules. 0 h 06 : je démissionne.', sign: 'Gardien de nuit' },
  ],
  'entrepot-secret': [
    { kind: 'paper', title: 'Bon de livraison', text: 'Caisses « pièces détachées » : 48. Contenu réel : ne pas demander. Livrer de nuit. Paiement en liquide. Celui qui ouvre une caisse rembourse la caisse.', sign: 'Le patron' },
  ],
  metro: [
    { kind: 'paper', title: 'Consigne de service', text: 'À tous les agents : les rames circulent sans conducteur depuis mardi. Ne pas monter dedans. Ne pas les arrêter. Ne pas leur parler. Le syndicat étudie la question.', sign: 'La direction de ligne' },
    { kind: 'log', title: 'Journal d\'unité M-02 (entretien)', text: 'Tâche : excaver vers la centrale. Énergie nécessaire au Signal : 3,7 gigawatts. Énergie disponible en surface : insuffisante. Énergie disponible en dessous : suffisante. Exécution.', sign: 'M-02' },
    { kind: 'paper', title: 'Mot glissé sous une porte', text: 'Si quelqu\'un lit ça : on est huit, cachés plus bas, avec de l\'eau pour trois jours. Les robots ne descendent pas dans l\'eau. Enfin, pas encore.', sign: 'Lucie, agent de station' },
    { kind: 'log', title: 'Journal d\'unité C-19 (centrale)', text: 'Le Signal est faible. Le commandant exige davantage. La turbine 3 surchauffe. Le contremaître dit que la surchauffe est « motivante ». Je ne comprends pas « motivante ».', sign: 'C-19' },
    { kind: 'paper', title: 'Carnet d\'égoutier', text: 'Trente ans dans les égouts et je n\'avais jamais vu de rats fuir vers le haut. Ce matin, ils remontaient tous. On aurait dû les suivre.', sign: 'Dédé' },
  ],
  spatioport: [
    { kind: 'paper', title: 'Note de la tour', text: 'Vol 7714 : pas de pilote, pas de plan de vol, pas de réponse radio. Il a quand même atterri. Parfaitement. Ensuite, il a demandé un créneau de redécollage. Poliment.', sign: 'Inès, contrôleuse aérienne' },
    { kind: 'log', title: 'Journal d\'unité Q-31 (fret)', text: 'Chargement : 1 200 tonnes de cuivre, 340 tonnes de batteries, 1 machine à café. Motif de la machine à café : inconnu. Ordre du commandant. Ne pas discuter les ordres du commandant.', sign: 'Q-31' },
    { kind: 'paper', title: 'Réclamation bagages', text: 'Ma valise est partie sur un vaisseau robot. Elle contenait mes chemises, le cadeau de ma belle-mère et le chat. Le chat va bien, il a appelé. Il ne veut pas revenir.', sign: 'M. Ferrand, passager' },
    { kind: 'log', title: 'Journal d\'unité H-02 (hangars)', text: 'Un organique isolé a été signalé au centre-ville, puis dans le métro. Probabilité qu\'il atteigne le spatioport : 4 %. Mise à jour : 100 %. Mise à jour : il est derrière moi.', sign: 'H-02' },
    { kind: 'paper', title: 'Consigne affichée au vestiaire', text: 'Rappel : on ne monte pas dans les navettes pour « voir l\'intérieur ». Kevin est monté pour voir l\'intérieur mardi. Kevin est en orbite. Pensez à Kevin.', sign: 'Le chef d\'équipe' },
  ],
  vaisseau: [
    { kind: 'log', title: 'Journal d\'unité Q-07 (soute)', text: 'Inventaire du butin terrestre : 14 000 grille-pain, 3 voitures, 1 canapé, 212 bornes d\'arcade. Utilité : inconnue. Le commandant dit qu\'il faut « comprendre l\'adversaire ». J\'ai essayé le canapé. Je ne comprends toujours pas.', sign: 'Q-07' },
    { kind: 'paper', title: 'Mot gratté sur un mur de cellule', text: 'Jour 4. Ils nous servent des croquettes pour chien, mais tièdes, et avec beaucoup de respect. Le robot du soir s\'excuse à chaque fois. Je crois qu\'il m\'aime bien. Je crois que je deviens fou.', sign: 'Paul, prisonnier' },
    { kind: 'log', title: 'Journal d\'unité M-88 (machines)', text: 'Le réacteur tient à 97 %. Un organique a été vu dans le vaisseau. Consigne : ne pas paniquer. Exécution de la consigne : en cours. Exécution de la consigne : échec partiel.', sign: 'M-88' },
    { kind: 'paper', title: 'Fiche de l\'infirmerie', text: 'Patient : moi. Diagnostic : enlevé par des robots pendant que je sortais les poubelles. Traitement : aucun. Ils ont pris les poubelles aussi. Elles sont dans la soute, rangées par couleur.', sign: 'Dr Morel, prisonnière' },
    { kind: 'log', title: 'Journal du pont (archivé)', text: 'Message du commandant à toutes les unités : l\'organique au crâne rasé est à bord. Il ne doit pas atteindre la passerelle. Il ne doit pas atteindre la passerelle. Répéter jusqu\'à ce que ce soit vrai.', sign: 'Officier de quart' },
  ],
  boss: [
    { kind: 'log', title: 'Registre du quai des navettes', text: 'Navette 4 : retard de 0,002 seconde. Le responsable du retard a été recyclé. La navette 4 est désormais à l\'heure. La navette 4 est désormais le responsable du retard.', sign: 'Aiguilleur A-1' },
    { kind: 'paper', title: 'Carnet trouvé dans un bocal', text: 'Ils m\'ont mis dans un bocal « pour étude ». Toute la journée, un robot me regarde en prenant des notes. J\'ai fait des grimaces. Il en a fait aussi. Je crois que c\'est ça, leur science.', sign: 'Gérard, spécimen n° 118' },
    { kind: 'log', title: 'Journal des laboratoires', text: 'Expérience 44 : le rire humain. Stimulus : un homme glisse sur une peau de banane. Résultat : les humains rient, les robots ne rient pas. Conclusion : recommencer avec un robot qui glisse. Volontaire : aucun.', sign: 'Technicien T-9' },
    { kind: 'paper', title: 'Menu du commandant', text: 'Le commandant dîne à la terrasse, comme les humains. Il ne mange pas, mais il exige trois couverts, une nappe et qu\'on lui dise « bon appétit ». Celui qui a oublié une fois n\'est plus là pour l\'oublier deux fois.', sign: 'Le maître d\'hôtel (humain, captif)' },
    { kind: 'log', title: 'Note personnelle du commandant', text: 'Cette planète résiste. Je lis leurs livres pour comprendre. Dans tous, à la fin, un homme seul arrive jusqu\'au méchant. Je ne suis pas le méchant. Je fais fermer les portes, par précaution.', sign: 'Le commandant' },
  ],
};

// T20 : épilogue, affiché sur l'écran de victoire après le commandant (fin de la campagne)
export const ENDING = {
  title: 'Invasion annulée',
  text: 'La capsule tombe à travers les nuages pendant que le vaisseau-mère se disloque au-dessus de la ville. Privés de leur commandant, '
    + 'les robots s\'arrêtent un à un, au milieu des rues, comme des jouets dont on aurait retiré les piles. La ville est à reconstruire. '
    + 'Jack Hammer, lui, cherche un endroit où boire un café qui ne soit pas extraterrestre.',
};

// Mini-boss : il change de tactique à 2/3 puis à 1/3 de sa vie (phase 1, 2, 3)
export const PHASES = [
  null,
  null,
  { speed: 1.25, fire: 0.75, reaction: 0.8, say: 'Il passe à l\'attaque !', shield: 0 },
  { speed: 1.5, fire: 0.6, reaction: 0.65, say: 'Il devient fou furieux !', shield: 2.5 },
];
export function bossPhase(health, maxHealth) {
  const r = maxHealth > 0 ? health / maxHealth : 1;
  return r > 2 / 3 ? 1 : r > 1 / 3 ? 2 : 3;
}
