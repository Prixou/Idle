/* Ce qu'on forge : métaux, plans, familles d'armes, runes, dons, noms d'œuvres. */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {});

  // g : genre (m, f), p : pluriel. « de » : complément de nom.
  DATA.metaux = [
    { id: 'cuivre', nom: 'Cuivre', de: 'de cuivre' },
    { id: 'fer', nom: 'Fer', de: 'de fer' },
    { id: 'argent', nom: 'Argent', de: "d'argent" },
    { id: 'mithril', nom: 'Mithril', de: 'de mithril' },
    { id: 'obsidienne', nom: 'Obsidienne', de: "d'obsidienne" },
    { id: 'astralite', nom: 'Astralite', de: "d'astralite" },
    // les métaux du Puits
    { id: 'selenite', nom: 'Sélénite', de: 'de sélénite' },
    { id: 'vermeil', nom: 'Vermeil', de: 'de vermeil' },
    { id: 'givrenoir', nom: 'Givre-noir', de: 'de givre-noir' },
    { id: 'aurore', nom: 'Aurore', de: "d'aurore" },
  ];

  DATA.emplacements = {
    arme: { nom: 'Arme', stat: 'atk', minerai: 6, base: [8, 24, 70, 200, 560, 1500] },
    armure: { nom: 'Armure', stat: 'def', minerai: 8, base: [3, 10, 30, 88, 250, 680] },
    casque: { nom: 'Casque', stat: 'pv', minerai: 5, base: [30, 90, 260, 750, 2100, 6000] },
    anneau: { nom: 'Anneau', stat: 'atk', minerai: 3, base: [3, 9, 27, 75, 210, 560] },
  };
  DATA.ordre = ['arme', 'armure', 'casque', 'anneau'];

  /* Familles d'armes. periode : secondes entre deux coups ; mult : dégâts d'un coup ; garde : usure de la garde d'un boss.
     zone : part des dégâts infligée aux autres ennemis. */
  DATA.familles = {
    lame: { nom: 'Épée', pluriel: 'Épées', periode: 1.0, mult: 1.0, garde: 2, zone: 0.25,
      resume: "Équilibrée. Une parade parfaite riposte à 200 %.", technique: { nom: 'Taille ardente', texte: 'Un arc de feu balaie tous les ennemis.', coups: 1, mult: 1, zone: 1, garde: 18 } },
    masse: { nom: 'Marteau', pluriel: 'Marteaux', periode: 2.0, mult: 2.0, garde: 8, zone: 0.4,
      resume: "Lent et brutal. Brise la garde des boss.", technique: { nom: 'Coup de tonnerre', texte: "Le sol se fend : l'ennemi est sonné deux secondes.", coups: 1, mult: 0.9, zone: 0.8, garde: 40, sonne: 2 } },
    jumelles: { nom: 'Dagues', pluriel: 'Dagues', periode: 0.5, mult: 0.45, garde: 0.8, zone: 0, saigne: 0.02,
      resume: "Très rapides. Chaque coup fait saigner.", technique: { nom: 'Danse des lames', texte: 'Huit entailles en un battement de cœur.', coups: 8, mult: 1.1, zone: 0, garde: 12 } },
    lance: { nom: 'Lance', pluriel: 'Lances', periode: 1.4, mult: 1.4, garde: 2.8, zone: 0.5, ouverture: 3,
      resume: "Longue portée. Le premier coup compte triple.", technique: { nom: 'Percée', texte: "Traverse tout, sans se soucier de l'armure.", coups: 1, mult: 1, zone: 1, garde: 14, perce: true } },
  };
  DATA.ordreFamilles = ['lame', 'masse', 'jumelles', 'lance'];
  DATA.techniqueMult = [0, 0, 4, 5.5, 7.5, 10]; // × attaque, selon la qualité de l'arme (à partir d'Épique)

  // Un nom par plan et par métal : [nom, genre, pluriel?]
  DATA.noms = {
    lame: [['Dague', 'f'], ['Épée', 'f'], ['Sabre', 'm'], ['Lame', 'f'], ['Faux', 'f'], ['Espadon', 'm']],
    masse: [['Maillet', 'm'], ['Marteau', 'm'], ['Masse', 'f'], ['Bec-de-corbin', 'm'], ['Fléau', 'm'], ['Pilon', 'm']],
    jumelles: [['Couteaux', 'm', 1], ['Dagues', 'f', 1], ['Stylets', 'm', 1], ['Serpes', 'f', 1], ['Griffes', 'f', 1], ['Ailes', 'f', 1]],
    lance: [['Épieu', 'm'], ['Lance', 'f'], ['Pertuisane', 'f'], ['Trident', 'm'], ['Hallebarde', 'f'], ['Dard', 'm']],
    armure: [['Tunique', 'f'], ['Cotte', 'f'], ['Plastron', 'm'], ['Cuirasse', 'f'], ['Harnois', 'm'], ['Égide', 'f']],
    casque: [['Calotte', 'f'], ['Heaume', 'm'], ['Salade', 'f'], ['Bassinet', 'm'], ['Masque', 'm'], ['Couronne', 'f']],
    anneau: [['Anneau', 'm'], ['Bague', 'f'], ['Chevalière', 'f'], ['Sceau', 'm'], ['Jonc', 'm'], ['Orbe', 'm']],
  };

  /* Où tombent les coups de marteau sur chaque pièce (0 à 1) : le dernier décide de la qualité. */
  DATA.chants = { lame: [0.15, 0.42, 0.68, 0.95], masse: [0.8, 0.8, 0.8], jumelles: [0.2, 0.45, 0.7, 0.95], lance: [0.05, 0.35, 0.7, 1], armure: [0.2, 0.8, 0.35, 0.65], casque: [0.5, 0.25, 0.75, 0.5], anneau: [0.5, 0.15, 0.85] };

  DATA.qualites = [
    { id: 'normal', nom: 'Normal', f: 'Normale' },
    { id: 'rare', nom: 'Rare', f: 'Rare' },
    { id: 'epique', nom: 'Épique', f: 'Épique' },
    { id: 'unique', nom: 'Unique', f: 'Unique' },
    { id: 'legendaire', nom: 'Légendaire', f: 'Légendaire' },
    { id: 'mythique', nom: 'Mythique', f: 'Mythique' },
  ];

  /* Runes : petits effets, trois rangs. {n} est remplacé par la valeur (en %, sauf indication). */
  DATA.runes = {
    saignee: { nom: 'Saignée', sur: ['arme', 'anneau'], v: [15, 25, 40], texte: 'Tes coups font saigner : +{n} % de dégâts.' },
    brasier: { nom: 'Brasier', sur: ['arme', 'anneau'], v: [12, 18, 26], texte: "{n} % de chances d'enflammer l'ennemi." },
    vampire: { nom: 'Soif', sur: ['arme', 'anneau'], v: [2, 3.5, 5], texte: 'Rend en vie {n} % des dégâts infligés.' },
    foudre: { nom: 'Foudre', sur: ['arme'], v: [8, 6, 5], texte: 'Un éclair frappe tous les {n} coups.', brut: true },
    cruel: { nom: 'Cruauté', sur: ['arme', 'anneau'], v: [25, 40, 60], texte: 'Coups critiques : +{n} % de dégâts.' },
    precis: { nom: 'Précision', sur: ['arme', 'casque', 'anneau'], v: [6, 10, 15], texte: '+{n} % de coups critiques.' },
    geant: { nom: 'Tueur de géants', sur: ['arme', 'anneau'], v: [10, 18, 28], texte: '+{n} % de dégâts aux boss et aux rivaux.' },
    leger: { nom: 'Légèreté', sur: ['arme', 'armure'], v: [6, 10, 15], texte: '+{n} % de vitesse.' },
    brise: { nom: 'Brise-garde', sur: ['arme'], v: [20, 35, 50], texte: 'Use la garde {n} % plus vite.' },
    rempart: { nom: 'Rempart', sur: ['armure', 'casque', 'arme'], v: [1, 2, 3], texte: 'Annule les {n} premiers coups reçus.', un: 'Annule le premier coup reçu.', brut: true },
    epines: { nom: 'Épines', sur: ['armure', 'casque'], v: [20, 35, 50], texte: 'Renvoie {n} % des dégâts reçus.' },
    souffle: { nom: 'Second souffle', sur: ['armure', 'casque'], v: [15, 25, 35], texte: 'Presque à terre, reprend {n} % de vie.' },
    colosse: { nom: 'Colosse', sur: ['armure', 'casque', 'anneau'], v: [8, 14, 22], texte: '+{n} % de vie.' },
    trempe: { nom: 'Double trempe', sur: ['armure', 'casque'], v: [8, 14, 22], texte: '+{n} % de défense.' },
    reflexe: { nom: 'Réflexe', sur: ['armure', 'casque'], v: [8, 14, 20], texte: '+{n} % de chances de parer seul.' },
    fureur: { nom: 'Fureur', sur: ['arme', 'armure', 'anneau'], v: [30, 50, 80], texte: 'Blessé, frappe {n} % plus fort.' },
    torpeur: { nom: 'Torpeur', sur: ['arme', 'armure', 'anneau'], v: [8, 14, 20], texte: 'Ralentit les ennemis de {n} %.' },
    dor: { nom: "Main d'or", sur: ['anneau'], v: [8, 14, 22], texte: "+{n} % d'or." },
    glane: { nom: 'Glaneur', sur: ['anneau', 'casque'], v: [10, 18, 28], texte: '+{n} % de composants.' },
    ferveur: { nom: 'Ferveur', sur: ['anneau', 'casque'], v: [15, 25, 40], texte: 'La technique revient {n} % plus vite.' },
  };

  // Un catalyseur garantit la rune de la zone d'où il vient (index = zone du composant)
  DATA.catalyseurs = ['torpeur', 'saignee', 'vampire', 'rempart', 'fureur', 'brasier'];
  DATA.catalyseurCout = 10;

  /* Dons : le pouvoir unique d'un objet Légendaire ou Mythique. L'enclume en propose trois. */
  DATA.dons = {
    aube: { nom: "Lame d'aube", sur: ['arme'], texte: 'Un coup sur cinq lâche une vague de lumière : 240 % de dégâts à tous.' },
    orage: { nom: 'Orage captif', sur: ['arme', 'anneau'], texte: "Chaque critique appelle la foudre : 160 % de dégâts, et la garde s'effrite." },
    faim: { nom: 'Faim', sur: ['arme'], texte: "Chaque victime : +2 % d'attaque, jusqu'à +40 %." },
    echo: { nom: 'Écho', sur: ['arme', 'casque'], texte: 'La technique frappe une deuxième fois, à moitié force.' },
    bourreau: { nom: 'Bourreau', sur: ['arme', 'anneau'], texte: 'Sous 20 % de vie, les ennemis subissent le double.' },
    phenix: { nom: 'Phénix', sur: ['armure'], texte: 'Une fois par combat, se relève avec 40 % de vie.' },
    miroir: { nom: 'Miroir', sur: ['armure', 'casque'], texte: 'Une parade parfaite renvoie 300 % de ton attaque.' },
    montagne: { nom: 'Montagne', sur: ['armure', 'casque'], texte: '+25 % de vie, et tu pares seul deux fois plus souvent.' },
    etendard: { nom: 'Étendard', sur: ['armure', 'casque'], texte: 'Tes compagnons frappent 60 % plus fort.' },
    midas: { nom: 'Midas', sur: ['anneau'], texte: '+25 % d\'or sur tout ce que tu vends.' },
    veilleuse: { nom: 'Veilleuse', sur: ['casque', 'anneau'], texte: 'En ton absence, tout rapporte 30 % de plus.' },
    maitre: { nom: 'Main du maître', sur: ['anneau', 'arme'], texte: 'À la forge, les belles qualités sortent un quart plus souvent.' },
  };

  // Combien de runes, et de quel rang, selon la qualité : [nombre, chances de rang I, II, III]
  DATA.runesParQualite = [[0], [0], [1, 0.75, 0.25, 0], [2, 0.4, 0.5, 0.1], [2, 0, 0.6, 0.4], [3, 0, 0.2, 0.8]];

  // Noms d'œuvres : un début et une fin, ou un nom tout fait.
  DATA.nomsOeuvres = {
    arme: ['Rancune', 'Dent-de-Midi', 'Aube-Fendue', 'Sans-Merci', 'Créance', 'La Dernière Dette', 'Mord-Étoile', 'Brise-Silence', 'Tranche-Nuit', 'Vieille Colère', 'Porte-Malheur', 'Feu-de-Guigne', 'Tiercé', 'Longue-Peine', 'Belle-de-Forge', 'Croc-de-Braise', "L'Obstinée", 'Sept-Coups', 'Fracas', 'Clair-de-Lame', 'Quittance', 'Petite-Mort', 'Vent-Debout', 'Grondeuse'],
    armure: ['Mur-de-Nuit', 'Second-Cœur', 'Passe-Muraille', 'La Têtue', 'Contre-Tout', 'Dos-au-Feu', 'Peau-de-Forge', 'Refuge', 'Sans-Bleu', 'Grand-Calme', 'Coque-Noire', 'Rempart-Vivant', 'Garde-Fou', 'Dure-à-Cuire'],
    casque: ['Front-Têtu', 'Mauvaise-Tête', 'Haut-Songe', 'Sang-Froid', 'Œil-de-Veille', 'Sans-Vertige', 'Tête-Haute', 'Cloche-Muette', 'Plein-Phare', 'Pensée-Noire', 'Couvre-Feu', 'Diadème-du-Pauvre'],
    anneau: ['Bonne-Étoile', 'Serment-Tenu', 'Petite-Lune', 'Chance-Volée', 'Boucle-d\'Orvane', 'Tour-de-Main', 'Promesse', 'Rond-de-Feu', 'Œil-du-Sort', 'Dernier-Sou', 'Cercle-Parfait', 'Sans-Retour'],
  };
})(typeof window !== 'undefined' ? window : globalThis);
