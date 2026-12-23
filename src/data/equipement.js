/* L'équipement du héros : les six petites pièces, les attributs, les ensembles, les gemmes, les façons de forger.
   Les quatre grandes pièces (arme, armure, casque, anneau) sont dans objets.js : la guilde, les clients et les quêtes ne connaissent qu'elles (DATA.ordre).
   Le héros, lui, porte dix pièces (DATA.corps). */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {});

  /* avec : la grande pièce dont le plan apprend aussi celle-ci ; des : le nombre de gardiens à battre avant de savoir la faire ;
     part : ce qu'un renfort coûte, par rapport à une grande pièce. */
  Object.assign(DATA.emplacements, {
    gants: { nom: 'Gants', stat: 'atk', minerai: 3, avec: 'casque', des: 1, part: 0.4, base: [1, 3, 8, 23, 65, 175] },
    bottes: { nom: 'Bottes', stat: 'pv', minerai: 3, avec: 'casque', des: 1, part: 0.4, base: [9, 26, 75, 215, 600, 1700] },
    jambieres: { nom: 'Jambières', stat: 'def', minerai: 4, avec: 'armure', des: 2, part: 0.4, base: [1, 3, 9, 26, 75, 200] },
    ceinture: { nom: 'Ceinture', stat: 'pv', minerai: 3, avec: 'armure', des: 2, part: 0.4, base: [7, 21, 60, 175, 490, 1400] },
    collier: { nom: 'Collier', stat: 'atk', minerai: 2, avec: 'anneau', des: 3, part: 0.4, base: [1, 3, 9, 26, 72, 195] },
    talisman: { nom: 'Talisman', stat: 'def', minerai: 2, avec: 'anneau', des: 3, part: 0.4, base: [1, 2, 6, 18, 52, 140] },
  });
  DATA.corps = ['casque', 'armure', 'gants', 'jambieres', 'bottes', 'arme', 'collier', 'anneau', 'ceinture', 'talisman']; // la colonne de gauche, puis celle de droite
  DATA.petites = DATA.corps.filter((k) => !DATA.ordre.includes(k));
  DATA.pluriels = { arme: 'Armes', armure: 'Armures', casque: 'Casques', anneau: 'Anneaux', gants: 'Gants', bottes: 'Bottes', jambieres: 'Jambières', ceinture: 'Ceintures', collier: 'Colliers', talisman: 'Talismans' };

  Object.assign(DATA.noms, {
    gants: [['Mitaines', 'f', 1], ['Gants', 'm', 1], ['Gantelets', 'm', 1], ['Poings', 'm', 1], ['Serres', 'f', 1], ['Mains', 'f', 1]],
    bottes: [['Sabots', 'm', 1], ['Bottes', 'f', 1], ['Solerets', 'm', 1], ['Grèves', 'f', 1], ['Éperons', 'm', 1], ['Foulées', 'f', 1]],
    jambieres: [['Braies', 'f', 1], ['Chausses', 'f', 1], ['Jambières', 'f', 1], ['Cuissards', 'm', 1], ['Tassettes', 'f', 1], ['Jupons', 'm', 1]],
    ceinture: [['Ceinture', 'f'], ['Ceinturon', 'm'], ['Baudrier', 'm'], ['Boucle', 'f'], ['Sangle', 'f'], ['Écharpe', 'f']],
    collier: [['Collier', 'm'], ['Torque', 'm'], ['Médaillon', 'm'], ['Pendentif', 'm'], ['Carcan', 'm'], ['Rivière', 'f']],
    talisman: [['Fétiche', 'm'], ['Amulette', 'f'], ['Insigne', 'm'], ['Relique', 'f'], ['Totem', 'm'], ['Astrolabe', 'm']],
  });
  Object.assign(DATA.chants, { gants: [0.3, 0.7, 0.5], bottes: [0.2, 0.55, 0.85], jambieres: [0.75, 0.4, 0.2], ceinture: [0.15, 0.5, 0.85], collier: [0.35, 0.65, 0.5], talisman: [0.5, 0.2, 0.8] });
  Object.assign(DATA.nomsOeuvres, {
    gants: ['Bonne-Poigne', 'Dix-Doigts', 'Serre-Fort', 'Lâche-Rien', 'Main-Froide', 'Double-Paume', 'Touche-Braise', 'Coup-Double', 'Poing-Final', 'Haute-Main'],
    bottes: ['Pas-de-Loup', 'Long-Chemin', 'Premier-Pas', 'Sept-Lieues', 'Pied-Ferme', 'Trace-Noire', 'Bon-Pied', 'Marche-Nuit', 'Va-Loin', 'Dernier-Pas'],
    jambieres: ['Tiens-Debout', 'Genou-Fier', 'Ne-Plie-Pas', 'Droit-Devant', 'Sans-Recul', 'Longue-Marche', 'Os-de-Fer', 'Contre-Vent', 'Bonne-Assise', 'Tête-de-Pont'],
    ceinture: ['Tour-de-Force', 'Cran-d’Arrêt', 'Serre-Taille', 'Ventre-à-Terre', 'Boucle-Bouclée', 'Souffle-Court', 'Tient-Bon', 'Plein-Ventre', 'Nœud-Gordien', 'Dernier-Cran'],
    collier: ['Cœur-Battant', 'Souffle-Chaud', 'Gorge-Claire', 'Larme-d’Or', 'Mot-Doux', 'Chaîne-Rompue', 'Voix-Basse', 'Cœur-de-Braise', 'Secret-Gardé', 'Bel-Aveu'],
    talisman: ['Bon-Vent', 'Porte-Chance', 'Œil-Ouvert', 'Longue-Vue', 'Main-de-Veille', 'Sans-Boussole', 'Clé-de-Nuit', 'Bonne-Garde', 'Vieux-Serment', 'Étoile-du-Nord'],
  });
  // les petites pièces portent aussi des runes et des dons, mais moins de runes
  const SUR = {
    gants: [['saignee', 'cruel', 'precis', 'brise', 'fureur'], ['faim', 'bourreau', 'orage']], bottes: [['leger', 'colosse', 'reflexe', 'glane', 'torpeur'], ['etendard', 'montagne', 'veilleuse']],
    jambieres: [['rempart', 'trempe', 'epines', 'reflexe', 'fureur'], ['phenix', 'montagne', 'miroir']], ceinture: [['colosse', 'trempe', 'souffle', 'dor', 'rempart'], ['montagne', 'phenix', 'midas']],
    collier: [['ferveur', 'vampire', 'brasier', 'geant', 'cruel'], ['echo', 'etendard', 'orage', 'maitre']], talisman: [['ferveur', 'glane', 'dor', 'torpeur', 'vampire'], ['veilleuse', 'midas', 'maitre', 'echo']],
  };
  for (const k in SUR) { for (const r of SUR[k][0]) DATA.runes[r].sur.push(k); for (const d of SUR[k][1]) DATA.dons[d].sur.push(k); }
  DATA.runesPetites = [[0], [0], [0], [1, 0.5, 0.4, 0.1], [1, 0, 0.6, 0.4], [2, 0, 0.2, 0.8]];

  /* Attributs : cinq nombres, un effet simple chacun. effet : ce que vaut un point, en %. */
  DATA.attributs = {
    force: { nom: 'Force', gemme: 'grenat', effet: { atk: 0.4 }, texte: '+{atk} % d’attaque.' },
    agilite: { nom: 'Agilité', gemme: 'emeraude', effet: { crit: 0.12, vitesse: 0.2 }, texte: '+{crit} % de critique, +{vitesse} % de vitesse.' },
    endurance: { nom: 'Endurance', gemme: 'ambre', effet: { corps: 0.4 }, texte: '+{corps} % de vie et de défense.' },
    esprit: { nom: 'Esprit', gemme: 'saphir', effet: { technique: 0.8, ferveur: 0.3 }, texte: 'Technique : +{technique} % de dégâts, revient {ferveur} % plus vite.' },
    chance: { nom: 'Chance', gemme: 'amethyste', effet: { or: 0.4, butin: 0.4 }, texte: '+{or} % d’or et de composants.' },
  };
  DATA.ordreAttributs = ['force', 'agilite', 'endurance', 'esprit', 'chance'];

  /* Gemmes : une par attribut, cinq rangs. Trois du même rang en font une du rang au-dessus. */
  DATA.gemmes = {
    grenat: { nom: 'Grenat', g: 'm', attr: 'force' }, emeraude: { nom: 'Émeraude', g: 'f', attr: 'agilite' }, ambre: { nom: 'Ambre', g: 'm', attr: 'endurance' },
    saphir: { nom: 'Saphir', g: 'm', attr: 'esprit' }, amethyste: { nom: 'Améthyste', g: 'f', attr: 'chance' },
  };
  DATA.ordreGemmes = ['grenat', 'emeraude', 'ambre', 'saphir', 'amethyste'];

  /* Façons de forger : ce qu'on y gagne, ce qu'on y perd. */
  DATA.facons = {
    classique: { nom: 'Classique', texte: 'Rien de spécial, rien de risqué.' },
    soignee: { nom: 'Soignée', minerai: 2, soin: true, texte: 'Le double de minerai, mais des attributs au plus haut.' },
    audacieuse: { nom: 'Audacieuse', tirages: 1.5, lignes: -1, texte: 'Une fois et demie plus de belles pièces, mais un attribut de moins.' },
  };
  DATA.ordreFacons = ['classique', 'soignee', 'audacieuse'];

  /* Ensembles : chaque gardien battu en apprend un. Une pièce d'un ensemble porte à coup sûr ses deux attributs ; porter 2, 4 puis 6 pièces du même ensemble donne ses pouvoirs, quel que soit le métal. */
  DATA.ensembles = {
    carrier: { nom: 'Vœu du Carrier', zone: 0, attr: ['endurance', 'force'], resume: 'Tenir, encaisser, rendre les coups.',
      bonus: [{ n: 2, run: { colosse: 10 }, texte: '+10 % de vie.' }, { n: 4, run: { rempart: 1 }, texte: 'Annule le premier coup reçu, à chaque vague.' }, { n: 6, run: { trempe: 15, epines: 40 }, texte: '+15 % de défense, et renvoie 40 % des dégâts.' }] },
    meute: { nom: 'Meute grise', zone: 1, attr: ['agilite', 'force'], resume: 'Frapper vite, faire saigner.',
      bonus: [{ n: 2, run: { precis: 5 }, texte: '+5 % de coups critiques.' }, { n: 4, run: { saignee: 20 }, texte: 'Tes coups font saigner : +20 % de dégâts.' }, { n: 6, run: { leger: 12, cruel: 35 }, texte: '+12 % de vitesse, critiques +35 % de dégâts.' }] },
    lampe: { nom: 'Lampe des Noyés', zone: 2, attr: ['chance', 'esprit'], resume: 'Rentrer riche.',
      bonus: [{ n: 2, run: { dor: 12 }, texte: '+12 % d’or.' }, { n: 4, run: { glane: 25 }, texte: '+25 % de composants.' }, { n: 6, run: { vampire: 3, gemmes: 1 }, texte: 'Rend en vie 3 % des dégâts, et chaque gardien laisse une gemme de plus.' }] },
    vaur: { nom: 'Garde de Vaur', zone: 3, attr: ['endurance', 'esprit'], resume: 'Parer, durer, ne pas tomber.',
      bonus: [{ n: 2, run: { trempe: 12 }, texte: '+12 % de défense.' }, { n: 4, run: { reflexe: 15 }, texte: '+15 % de chances de parer seul.' }, { n: 6, run: { colosse: 15, souffle: 35 }, texte: '+15 % de vie. Presque à terre, reprend 35 % de vie.' }] },
    serment: { nom: 'Serment rompu', zone: 4, attr: ['force', 'endurance'], resume: 'Abattre les gardiens.',
      bonus: [{ n: 2, run: { geant: 12 }, texte: '+12 % de dégâts aux boss et aux rivaux.' }, { n: 4, run: { brise: 35 }, texte: 'Use la garde 35 % plus vite.' }, { n: 6, don: 'bourreau', texte: 'Sous 20 % de vie, les ennemis subissent le double.' }] },
    etoile: { nom: 'Veillée d’Étoile', zone: 5, attr: ['esprit', 'agilite'], resume: 'Vivre de sa technique.',
      bonus: [{ n: 2, run: { ferveur: 20 }, texte: 'La technique revient 20 % plus vite.' }, { n: 4, run: { esprit: 40 }, texte: 'La technique frappe 40 % plus fort.' }, { n: 6, don: 'echo', texte: 'La technique frappe une deuxième fois, à moitié force.' }] },
    nuit: { nom: 'Dernière Nuit', zone: 6, attr: ['force', 'agilite'], resume: 'Tout pour l’attaque.',
      bonus: [{ n: 2, run: { cruel: 25 }, texte: 'Critiques : +25 % de dégâts.' }, { n: 4, run: { fureur: 50 }, texte: 'Blessé, frappe 50 % plus fort.' }, { n: 6, don: 'aube', texte: 'Un coup sur cinq lâche une vague de lumière : 240 % de dégâts à tous.' }] },
  };
  DATA.ordreEnsembles = ['carrier', 'meute', 'lampe', 'vaur', 'serment', 'etoile', 'nuit'];

  Object.assign(DATA.regles, {
    niveauObjet: { metal: 10, qualite: [0, 2, 4, 6, 9, 13], plus: 1 },   // niveau d'une pièce : 10 par métal, un peu pour la qualité, 1 par renfort
    attributs: { base: [5, 4],                                           // 5, plus 1 tous les 4 niveaux de forge
      lignes: [0, 1, 2, 3, 3, 4], valeur: [0, 3, 4, 5, 7, 10], metal: 0.12, hasard: [0.8, 1.2] }, // combien d'attributs, et de quelle taille, selon la qualité ; + 12 % par métal
    ensemble: { composants: [4, 2] },                                    // composants de sa zone : 4 + 2 par métal
    gemmes: { valeur: [3, 6, 10, 16, 25], chatons: [0, 0, 1, 1, 2, 3], fusion: 3, boss: [1, 2], elite: 0.1, filon: 0.06, reprise: 2 }, // boss : à chaque victoire, à la première ; reprise : par gardien déjà battu dans une vieille partie
    retouche: { attribut: 5, ensemble: 8 },                              // éclats × (métal + 1) ; changer un attribut coûte plus cher à chaque fois
  });
  DATA.regles.sac = 48;
})(typeof window !== 'undefined' ? window : globalThis);
