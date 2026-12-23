/* Le monde : zones, monstres, boss, clients, rivaux, bâtiments, événements, lignée. */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {});

  /* Monstres. pv, atk, def : par rapport au monstre type de la zone ; periode : secondes entre deux coups. */
  DATA.monstres = {
    gelee: { nom: 'Gelée de suie', g: 'f', pv: 1, atk: 0.8, def: 0.05, periode: 1.5 },
    rat: { nom: 'Rat charbonnier', g: 'm', pv: 0.75, atk: 1.15, def: 0.05, periode: 0.9 },
    loup: { nom: 'Loup cendré', g: 'm', pv: 0.95, atk: 1.1, def: 0.1, periode: 1.1 },
    souche: { nom: 'Souche-qui-marche', g: 'f', pv: 1.4, atk: 0.8, def: 0.3, periode: 1.9 },
    chauve: { nom: 'Chauve-souris des puits', g: 'f', pv: 0.75, atk: 1.2, def: 0.05, periode: 0.8 },
    noye: { nom: 'Mineur noyé', g: 'm', pv: 1.3, atk: 0.9, def: 0.2, periode: 1.7 },
    sentinelle: { nom: 'Sentinelle de pierre', g: 'f', pv: 1.3, atk: 0.9, def: 0.7, periode: 1.8 },
    follet: { nom: 'Feu follet runique', g: 'm', pv: 0.7, atk: 1.35, def: 0, periode: 1.2 },
    chevalier: { nom: 'Chevalier déchu', g: 'm', pv: 1.15, atk: 1.05, def: 0.6, periode: 1.3 },
    molosse: { nom: 'Molosse de fer', g: 'm', pv: 0.9, atk: 1.25, def: 0.35, periode: 0.9 },
    drake: { nom: 'Drake de braise', g: 'm', pv: 1.15, atk: 1.15, def: 0.3, periode: 1.4 },
    larve: { nom: "Larve d'étoile", g: 'f', pv: 1, atk: 1, def: 0.1, periode: 1.2 },
  };

  /* Boss. faille : famille d'arme qui le blesse ; coups : enchaînements qu'il faut parer.
     avertit : temps entre l'annonce et le premier impact ; temps : instants des impacts après l'annonce (en plus de « avertit »).
     genre : normal, sombre (l'anneau s'éteint à mi-course), feinte (ne pas parer), lourd. */
  DATA.boss = {
    'grande-gelee': { nom: 'La Grande Gelée', g: 'f', titre: 'Celle qui a mangé la carrière', pv: 0.95, atk: 0.85, def: 0.05, faille: null,
      signature: "Un coup non paré englue ton arme : −15 % d'attaque jusqu'à la rupture.", englue: 0.15,
      coups: [{ nom: 'Engloutir', avertit: 1.3, temps: [0], mult: 1 }] },
    balafre: { nom: 'Vieux Balafré', g: 'm', titre: 'Le loup que trois chasses ont raté', pv: 1, atk: 1, def: 0.12, faille: 'masse',
      signature: 'Ses morsures vont par deux.',
      coups: [{ nom: 'Double morsure', avertit: 1.1, temps: [0, 0.55], mult: 0.62 }, { nom: 'Bond', avertit: 1.2, temps: [0], mult: 1.1 }] },
    'mere-ombres': { nom: 'La Mère des Ombres', g: 'f', titre: 'Elle éteint les lampes une par une', pv: 1, atk: 1.05, def: 0.08, faille: 'jumelles',
      signature: "L'anneau s'éteint à mi-course : pare de mémoire.",
      coups: [{ nom: 'Cri noir', avertit: 1.2, temps: [0], mult: 1, genre: 'sombre' }, { nom: 'Nuée', avertit: 1.1, temps: [0, 0.6, 1.2], mult: 0.45, genre: 'sombre' }] },
    colosse: { nom: 'Le Colosse fendu', g: 'm', titre: 'Gardien de Vaur, fendu mais debout', pv: 1.05, atk: 1.05, def: 0.8, faille: 'masse',
      signature: 'Presque invulnérable, sauf quand sa garde se brise.', carapace: [0.5, 2],
      coups: [{ nom: 'Poing de Vaur', avertit: 1.7, temps: [0], mult: 1.5, genre: 'lourd' }, { nom: 'Écroulement', avertit: 1.5, temps: [0, 0.8], mult: 0.8, genre: 'lourd' }] },
    capitaine: { nom: 'Le Capitaine sans nom', g: 'm', titre: "On a gravé son armure. On a effacé son nom.", pv: 1.05, atk: 1.1, def: 0.5, faille: 'lance',
      signature: 'Il feinte. Ne pare que les éclats dorés.',
      coups: [{ nom: 'Feinte et fente', avertit: 1.0, temps: [0, 0.6], mult: 1.1, genres: ['feinte', 'normal'] }, { nom: 'Estoc', avertit: 0.95, temps: [0], mult: 1 }, { nom: 'Trois temps', avertit: 1.0, temps: [0, 0.5, 1.0], mult: 0.7, genres: ['normal', 'feinte', 'normal'] }] },
    sidrael: { nom: 'Sidraël, Ver-Étoile', g: 'm', titre: "Ce qu'Orvane n'a pas pu finir", pv: 1.15, atk: 1.15, def: 0.3, faille: 'change',
      signature: "Sa faille change à chaque rupture. Seule l'Œuvre d'Orvane l'atteint vraiment.", oeuvre: [5, 2],
      coups: [{ nom: 'Pluie de braises', avertit: 1.2, temps: [0, 0.45, 0.9], mult: 0.5 }, { nom: 'Souffle stellaire', avertit: 1.6, temps: [0], mult: 1.5, genre: 'lourd' }, { nom: 'Éclipse', avertit: 1.2, temps: [0, 0.7], mult: 0.8, genre: 'sombre' }, { nom: 'Leurre', avertit: 1.0, temps: [0, 0.55], mult: 1, genres: ['feinte', 'normal'] }] },
  };

  DATA.zones = [
    { id: 'carriere', nom: 'Carrière abandonnée', de: 'de la Carrière', mobs: ['gelee', 'rat'], boss: 'grande-gelee',
      composant: { nom: 'Gelée', pluriel: 'Gelées', g: 'f' }, noyau: { nom: 'Noyau gluant', pluriel: 'Noyaux gluants', g: 'm' },
      texte: 'Le cuivre est au fond. Les gelées aussi.' },
    { id: 'bois', nom: 'Bois des Crocs', de: 'du Bois des Crocs', mobs: ['loup', 'souche'], boss: 'balafre',
      composant: { nom: 'Croc', pluriel: 'Crocs', g: 'm' }, noyau: { nom: "Cœur d'alpha", pluriel: "Cœurs d'alpha", g: 'm' },
      texte: 'On y entre par le sentier. On en sort en courant.' },
    { id: 'galeries', nom: 'Galeries noyées', de: 'des Galeries', mobs: ['chauve', 'noye'], boss: 'mere-ombres',
      composant: { nom: 'Membrane', pluriel: 'Membranes', g: 'f' }, noyau: { nom: 'Œil nocturne', pluriel: 'Yeux nocturnes', g: 'm' },
      texte: "L'eau est montée en une nuit. Personne n'est remonté." },
    { id: 'ruines', nom: 'Ruines de Vaur', de: 'de Vaur', mobs: ['sentinelle', 'follet'], boss: 'colosse',
      composant: { nom: 'Éclat runique', pluriel: 'Éclats runiques', g: 'm' }, noyau: { nom: 'Cœur de pierre', pluriel: 'Cœurs de pierre', g: 'm' },
      texte: 'La cité des premiers forgerons. Ses gardiens attendent toujours la relève.' },
    { id: 'forteresse', nom: 'Forteresse noire', de: 'de la Forteresse', mobs: ['chevalier', 'molosse'], boss: 'capitaine',
      composant: { nom: 'Plaque', pluriel: 'Plaques', g: 'f' }, noyau: { nom: 'Serment brisé', pluriel: 'Serments brisés', g: 'm' },
      texte: "Ils ont juré de tenir jusqu'à la relève. Elle a mille ans de retard." },
    { id: 'nid', nom: 'Nid du Ver-Étoile', de: 'du Nid', mobs: ['drake', 'larve'], boss: 'sidrael',
      composant: { nom: 'Écaille', pluriel: 'Écailles', g: 'f' }, noyau: { nom: "Braise d'étoile", pluriel: "Braises d'étoile", g: 'f' },
      texte: "Une étoile est tombée là. Quelque chose l'a couvée." },
  ];
  // Au-delà : le Puits. Chaque palier reprend une zone, plus profonde, et cache un métal inconnu.
  DATA.puits = { id: 'puits', nom: 'Le Puits', de: 'du Puits', texte: "Sous le nid, il y a un trou. Sous le trou, il y a la suite.",
    composant: { nom: 'Larme de nuit', pluriel: 'Larmes de nuit', g: 'f' }, noyau: { nom: 'Cœur du Puits', pluriel: 'Cœurs du Puits', g: 'm' } };

  // Vagues d'une étape : nombre d'ennemis par vague ; 'E' = élite, seul et coriace.
  DATA.vagues = [[1, 1, 2], [1, 2, 1], [2, 1, 2], [1, 2, 2], [2, 2, 'E'], [2, 1, 3], [2, 3, 2], [3, 2, 3], [2, 3, 'E']];
  DATA.elite = { pv: 1.7, atk: 1.25 };

  /* Allure des personnages : ce que le dessin sait assembler (voir docs/CONTRATS.md). */
  const A = (corps, peau, coiffure, teinte, tenue, couleur, plus) => Object.assign({ corps, peau, coiffure, teinte, tenue, couleur }, plus);
  DATA.allures = {
    ilan: A('normal', 1, 'epi', 'chatain', 'forgeron', 'rouge', { accessoire: 'echarpe' }),
    gaspard: A('mince', 0, 'plaque', 'noir', 'noble', 'noir', { accessoire: 'chapeau', barbe: 'moustache' }),
    suie: A('mince', 2, 'boucles', 'noir', 'forgeron', 'bleu', { accessoire: 'lunettes', age: 'jeune' }),
    maera: A('normal', 1, 'court', 'argent', 'garde', 'bleu', { accessoire: 'cape' }),
    aubin: A('fort', 1, 'rase', 'chatain', 'bure', 'or', { barbe: 'courte' }),
    ysolde: A('mince', 0, 'chignon', 'roux', 'noble', 'violet', { accessoire: 'collier' }),
    dorn: A('nain', 1, 'rase', 'roux', 'cuir', 'rouge', { barbe: 'longue' }),
    nim: A('mince', 2, 'capuche', 'vert', 'cuir', 'vert', { accessoire: 'bandeau' }),
    oswin: A('mince', 0, 'long', 'blanc', 'robe', 'bleu', { barbe: 'longue', accessoire: 'livre', age: 'vieux' }),
    orvane: A('fort', 3, 'long', 'blanc', 'forgeron', 'or', { barbe: 'longue', spectre: true }),
  };

  /* Clients. Ils commandent, gardent ce qu'on leur livre, puis se battent avec.
     role : ce qu'ils font en combat ; cadence : secondes entre deux actions de rôle. */
  DATA.clients = {
    maera: { nom: 'Capitaine Maëra', court: 'Maëra', famille: 'lame', role: 'bouclier', cadence: 11, roleTexte: 'Absorbe une partie des coups pendant 3 s.',
      faveur: { id: 'atk', v: 0.03, texte: "+3 % d'attaque" } },
    dorn: { nom: 'Dorn le Sourd', court: 'Dorn', famille: 'masse', role: 'seisme', cadence: 12, roleTexte: 'Sonne les ennemis et entame la garde.',
      faveur: { id: 'main', v: 0.04, texte: '+4 % de belles pièces à la forge' } },
    nim: { nom: 'Nim', court: 'Nim', famille: 'jumelles', role: 'embuscade', cadence: 9, roleTexte: 'Surgit derrière le plus faible.',
      faveur: { id: 'composants', v: 0.05, texte: '+5 % de composants' } },
    aubin: { nom: 'Frère Aubin', court: 'Aubin', famille: 'masse', role: 'soin', cadence: 10, roleTexte: 'Rend de la vie à toute l’équipe.',
      faveur: { id: 'pv', v: 0.03, texte: '+3 % de vie' } },
    ysolde: { nom: 'Comtesse Ysolde', court: 'Ysolde', famille: 'lance', role: 'mecenat', cadence: 8, roleTexte: 'Transperce, et chaque coup rapporte.',
      faveur: { id: 'or', v: 0.05, texte: "+5 % d'or" } },
    oswin: { nom: 'Le Vieil Archiviste', court: 'Oswin', famille: 'lance', role: 'rune', cadence: 13, roleTexte: 'Une rune frappe tous les ennemis.',
      faveur: { id: 'xp', v: 0.06, texte: "+6 % d'expérience de forge" } },
  };
  DATA.ordreClients = ['maera', 'dorn', 'nim', 'aubin', 'ysolde', 'oswin'];
  // Le client arrive au Comptoir quand la condition est remplie : nombre total de livraisons
  DATA.arriveeClients = { maera: 0, dorn: 1, nim: 2, aubin: 4, ysolde: 8, oswin: 13 };

  /* Rivaux, du plus faible au plus fort. score : puissance à dépasser. */
  const R = (id, nom, score, famille, metal, allure, plus) => Object.assign({ id, nom, score, famille, metal, allure }, plus);
  DATA.rivaux = [
    R('navet', 'Navet', 110, 'masse', 0, A('fort', 0, 'court', 'blond', 'haillons', 'vert'), { g: 'm' }),
    R('pioche', 'Pioche', 210, 'masse', 0, A('normal', 2, 'queue', 'chatain', 'cuir', 'or'), { g: 'f' }),
    R('ombre', 'xX_Ombre_Xx', 380, 'jumelles', 1, A('mince', 0, 'capuche', 'noir', 'cape', 'noir'), { g: 'm' }),
    R('grosbill', 'Grosbill', 900, 'masse', 1, A('fort', 1, 'crete', 'roux', 'garde', 'rouge'), { g: 'm' }),
    R('selene', 'Sélène', 2200, 'lance', 2, A('mince', 0, 'long', 'bleu', 'robe', 'bleu'), { g: 'f' }),
    R('tankpapy', 'TankPapy', 4600, 'lame', 2, A('fort', 1, 'rase', 'blanc', 'garde', 'vert', { barbe: 'longue', age: 'vieux' }), { g: 'm' }),
    R('mimosa', 'Mimosa', 11000, 'jumelles', 3, A('mince', 1, 'boucles', 'rose', 'cuir', 'rose'), { g: 'f' }),
    R('braskor', 'Braskor', 25000, 'masse', 3, A('fort', 3, 'tresse', 'noir', 'cuir', 'rouge', { barbe: 'courte' }), { g: 'm' }),
    R('corbeau', 'Sœur Corbeau', 60000, 'lance', 4, A('mince', 0, 'voile', 'noir', 'robe', 'noir'), { g: 'f' }),
    R('kaiser', 'Kaiser77', 140000, 'lame', 4, A('normal', 1, 'court', 'blond', 'noble', 'or', { accessoire: 'cape' }), { g: 'm' }),
    R('lune', 'Lune-de-Fer', 380000, 'jumelles', 5, A('normal', 3, 'queue', 'argent', 'garde', 'violet'), { g: 'f' }),
    R('azrel', 'Azrel', 1000000, 'lame', 5, A('normal', 0, 'long', 'blanc', 'cape', 'rouge'), { g: 'm' }),
  ];
  // Au-delà de Azrel : la Ligue impériale, des noms tirés au sort et une force qui monte sans fin.
  DATA.ligue = { croissance: 1.55, taille: 8,
    debuts: ['Sire', 'Dame', 'Maître', 'Baron', 'Capitaine', 'Docteur', 'Frère', 'Vieille'],
    noms: ['Ortie', 'Cobalt', 'Tonnerre', 'Vipère', 'Granit', 'Orage', 'Épine', 'Corail', 'Rasoir', 'Mistral', 'Charbon', 'Lynx', 'Safran', 'Givre', 'Cendre', 'Obus', 'Belladone', 'Gueule-d’Ange', 'Sans-Souci', 'Tournesol'] };

  DATA.batiments = {
    fourneau: { nom: 'Haut fourneau', texte: '+4 de talent de forge', max: 20, cout: [900, 2.15] },
    galerie: { nom: 'Galerie de mine', texte: '+15 % de minerai', max: 20, cout: [600, 2.05] },
    comptoir: { nom: 'Comptoir', texte: "+10 % sur tout ce qui se vend", max: 20, cout: [700, 2.05] },
    garnison: { nom: 'Garnison', texte: '+6 % de force pour toute l’équipe', max: 20, cout: [1200, 2.15] },
    foyer: { nom: 'Foyer', texte: 'Un lingot ardent de plus, et ils chauffent plus vite', max: 5, cout: [1500, 4] },
    auberge: { nom: 'Auberge', texte: 'Une expédition de plus, et de meilleur butin', max: 5, cout: [2500, 4] },
  };
  DATA.ordreBatiments = ['fourneau', 'comptoir', 'galerie', 'garnison', 'foyer', 'auberge'];

  /* La Forge d'Orvane : ce que les braises d'une renaissance achètent. */
  DATA.arbre = {
    poigne: { nom: 'Poigne', texte: '+10 % de force, pour toujours', cout: 4, max: 99 },
    oeil: { nom: 'Œil de braise', texte: '+6 de talent de forge', cout: 4, max: 99 },
    cadence: { nom: 'Cadence', texte: 'Les apprentis forgent 25 % plus vite', cout: 4, max: 99 },
    veine: { nom: 'Veine sûre', texte: '+25 % de minerai', cout: 4, max: 99 },
    negoce: { nom: 'Négoce', texte: '+15 % sur les ventes', cout: 4, max: 99 },
    veille: { nom: 'Longue veille', texte: "L'atelier tourne 2 h de plus sans toi", cout: 6, max: 8 },
    flamme: { nom: 'Flamme d’Orvane', texte: '+25 % de belles pièces à la forge', cout: 30, max: 1 },
    etabli: { nom: 'Grand atelier', texte: 'Un établi de plus', cout: 24, max: 2 },
    heritage: { nom: 'Héritage', texte: 'Chaque vie commence avec une arme Rare, dans le métal de ta zone de départ', cout: 12, max: 1 },
  };
  DATA.ordreArbre = ['poigne', 'oeil', 'cadence', 'negoce', 'veine', 'veille', 'heritage', 'etabli', 'flamme'];
})(typeof window !== 'undefined' ? window : globalThis);
