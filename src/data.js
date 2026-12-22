/* Données du jeu : matériaux, objets, zones, histoire. */
(function (root) {
  'use strict';

  const TIERS = [
    { ore: 'Cuivre', color: '#c8743a', light: '#f0a868' },
    { ore: 'Fer', color: '#8b93a6', light: '#c9d0de' },
    { ore: 'Argent', color: '#b9c6d8', light: '#ffffff' },
    { ore: 'Mithril', color: '#3fae9c', light: '#9ff0dc' },
    { ore: 'Obsidienne', color: '#5a3d8a', light: '#a77be0' },
    { ore: 'Astralite', color: '#d8a520', light: '#ffe98a' },
  ];

  // base : attaque (arme, anneau), défense (armure) ou PV (casque) au niveau 1
  const SLOTS = {
    arme: { label: 'Arme', stat: 'atk', ore: 6, base: [8, 24, 70, 200, 560, 1500],
      names: ['Dague', 'Épée', 'Sabre', 'Lame', 'Faux', 'Espadon'] },
    armure: { label: 'Armure', stat: 'def', ore: 8, base: [3, 10, 30, 88, 250, 680],
      names: ['Tunique', 'Cotte', 'Plastron', 'Cuirasse', 'Harnois', 'Égide'] },
    casque: { label: 'Casque', stat: 'hp', ore: 5, base: [30, 90, 260, 750, 2100, 6000],
      names: ['Calotte', 'Heaume', 'Salade', 'Bassinet', 'Masque', 'Couronne'] },
    anneau: { label: 'Anneau', stat: 'atk', ore: 3, base: [3, 9, 27, 75, 210, 560],
      names: ['Anneau', 'Bague', 'Chevalière', 'Sceau', 'Jonc', 'Orbe'] },
  };
  const SLOT_KEYS = Object.keys(SLOTS);
  const SUFFIX = ['de cuivre', 'de fer', "d'argent", 'de mithril', "d'obsidienne", "d'astralite"];

  const QUALITIES = [
    { name: 'Normal', mult: 1, color: '#b8b8c8' },
    { name: 'Rare', mult: 1.4, color: '#4aa3ff' },
    { name: 'Épique', mult: 2, color: '#b56cff' },
    { name: 'Unique', mult: 3, color: '#ff8a3c' },
    { name: 'Légendaire', mult: 4.5, color: '#ffd23c' },
    { name: 'Mythique', mult: 7, color: '#ff4d6d' },
  ];

  const ZONES = [
    { name: 'Carrière abandonnée', monster: 'Gelée de suie', boss: 'La Grande Gelée', sprite: 'slime',
      color: '#5fae6a', part: 'Gelée', core: 'Noyau gluant' },
    { name: 'Bois des Crocs', monster: 'Loup cendré', boss: 'Vieux Balafré', sprite: 'wolf',
      color: '#8a8f9c', part: 'Croc', core: "Cœur d'alpha" },
    { name: 'Galeries noyées', monster: 'Chauve-souris des puits', boss: 'La Mère des Ombres', sprite: 'bat',
      color: '#7c5ab8', part: 'Membrane', core: 'Œil nocturne' },
    { name: 'Ruines de Vaur', monster: 'Sentinelle de pierre', boss: 'Le Colosse fendu', sprite: 'golem',
      color: '#a08466', part: 'Éclat runique', core: 'Cœur de pierre' },
    { name: 'Forteresse noire', monster: 'Chevalier déchu', boss: 'Le Capitaine sans nom', sprite: 'knight',
      color: '#4f5b7a', part: 'Plaque maudite', core: 'Serment brisé' },
    { name: 'Nid du Ver-Étoile', monster: 'Drake de braise', boss: 'Sidraël, Ver-Étoile', sprite: 'dragon',
      color: '#d0503a', part: 'Écaille', core: "Braise d'étoile" },
  ];
  const STAGES = 10;
  const KILLS_PER_STAGE = 8;

  const BUILDINGS = {
    fourneau: { name: 'Haut fourneau', desc: '+4 de talent de forge par niveau', max: 10, cost: 800 },
    galerie: { name: 'Galerie de mine', desc: '+20 % de minerai des mineurs', max: 10, cost: 500 },
    comptoir: { name: 'Comptoir', desc: '+10 % sur les ventes et commandes', max: 10, cost: 600 },
    garnison: { name: 'Garnison', desc: '+8 % aux stats du héros', max: 10, cost: 1200 },
  };

  const CLIENTS = [
    { name: 'Capitaine Maëra', line: 'Mes recrues se battent avec des broches à rôtir. Aide-moi.' },
    { name: 'Frère Aubin', line: "L'ordre paie bien, et il ne pose pas de questions." },
    { name: 'La Comtesse Ysolde', line: 'Je veux que ma cour en soit verte de jalousie.' },
    { name: 'Dorn le Sourd', line: 'DU SOLIDE. PAS DE FIORITURES.' },
    { name: 'Nim, chasseuse de primes', line: "Si ça casse au mauvais moment, je reviens. S'il me reste des jambes." },
    { name: 'Le Vieil Archiviste', line: 'Les anciens textes parlent de votre marteau…' },
  ];

  const RIVALS = [
    ['Azrel', 400000], ['Lune-de-Fer', 150000], ['Kaiser77', 60000], ['Sœur Corbeau', 28000],
    ['Braskor', 14000], ['Mimosa', 7000], ['TankPapy', 3500], ['Sélène', 1800],
    ['Grosbill', 900], ['xX_Ombre_Xx', 450], ['Pioche', 220], ['Navet', 90],
  ];

  const DEBT = 500;

  // goal(state) est évalué par le moteur ; reward en or
  const CHAPTERS = [
    { title: 'Le marteau emprunté', goal: 'Forge une arme et équipe-la.', reward: 30,
      intro: [['Huissier Gaspard', 'Ilan Courtecendre. 500 pièces d\'or. Tu les as ?'],
        ['Ilan', "J'ai… un marteau emprunté et une dague à moitié fondue."],
        ['Huissier Gaspard', 'Alors forge. Et forge vite.']],
      check: (s) => !!s.equip.arme },
    { title: 'La gelée de la carrière', goal: 'Bats le boss de la Carrière abandonnée.', reward: 80,
      intro: [['Ilan', 'Le cuivre est au fond de la carrière. Les gelées aussi.'],
        ['Ilan', "Si mon arme est bonne, je n'aurai même pas besoin de savoir me battre."]],
      check: (s) => s.bosses[0] > 0 },
    { title: 'La dette', goal: `Rembourse les ${DEBT} pièces d'or (onglet Monde).`, reward: 0,
      intro: [['Huissier Gaspard', 'Je repasse. Avec des amis.'],
        ['Ilan', 'Il me faut de l\'or : vendre, combattre, encaisser des commandes.']],
      check: (s) => s.debtPaid },
    { title: "L'enclume oubliée", goal: 'Bats le boss du Bois des Crocs.', reward: 200,
      intro: [['Ilan', 'Sur la quittance, mon père avait griffonné : « sous la tanière du Balafré ».'],
        ['Ilan', 'Trois générations de malchance. Il y a peut-être autre chose, là-dessous.']],
      check: (s) => s.bosses[1] > 0 },
    { title: "L'Héritier d'Orvane", goal: 'Forge un objet Épique ou mieux.', reward: 500,
      intro: [['Voix de l\'enclume', 'Mille ans que personne n\'a frappé assez mal pour me réveiller.'],
        ['Système', 'CLASSE LÉGENDAIRE OBTENUE : Héritier d\'Orvane.'],
        ['Système', 'Talent de forge grandement accru. Les objets Épiques et au-delà sont désormais possibles.']],
      check: (s) => s.bestQuality >= 2 },
    { title: 'Le nom qui circule', goal: 'Honore 3 commandes de clients.', reward: 1000,
      intro: [['Capitaine Maëra', 'On parle d\'un forgeron qui sort de l\'or de trois cailloux. C\'est toi ?']],
      check: (s) => s.ordersDone >= 3 },
    { title: 'Les ruines de Vaur', goal: 'Bats le Colosse fendu.', reward: 5000,
      intro: [['Kaiser77', 'Toi, au classement ? Tu es un artisan. Reste à ta place.'],
        ['Ilan', 'Ma place, je vais la forger.']],
      check: (s) => s.bosses[3] > 0 },
    { title: 'Le Ver-Étoile', goal: 'Terrasse Sidraël, Ver-Étoile.', reward: 100000,
      intro: [['Voix de l\'enclume', 'Orvane a échoué contre lui. Son arme n\'était pas finie.'],
        ['Ilan', 'La mienne le sera.']],
      check: (s) => s.bosses[5] > 0 },
  ];
  const ENDING = [['Système', 'Sidraël est tombé. Le monde entier connaît le nom d\'Ilan Courtecendre.'],
    ['Huissier Gaspard', 'Dites… vous prenez les commandes à crédit ?'],
    ['Ilan', 'Non.']];

  root.DATA = { TIERS, SLOTS, SLOT_KEYS, SUFFIX, QUALITIES, ZONES, STAGES, KILLS_PER_STAGE,
    BUILDINGS, CLIENTS, RIVALS, DEBT, CHAPTERS, ENDING };
})(typeof window !== 'undefined' ? window : globalThis);
