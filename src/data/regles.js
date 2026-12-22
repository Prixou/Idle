/* Règles chiffrées du jeu. Tout ce qui se règle est ici ; le moteur (src/engine) ne contient que les formules. */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {});

  DATA.regles = {
    // ---------------------------------------------------------------- objets
    qualite: [1, 1.4, 2, 3, 4.5, 7],      // multiplicateur de stats par qualité
    eclatsQ: [1, 2, 3, 5, 8, 13],         // valeur en éclats d'un objet fondu, par qualité
    plusStat: 0.12,                       // +12 % de stat par niveau de renfort
    croissanceMetal: 2.85,                // au-delà des six métaux de l'histoire
    sac: 40,                              // places dans le sac

    // ---------------------------------------------------------------- forge
    cout: { minerai: [1, 2], piece: [4, 4], noyau: 0.5 }, // minerai × (1 + 2t) ; composants 4 + 4t ; noyaux 1 + t/2
    fenetres: { parfait: 60, bien: 140 }, // en millisecondes, de part et d'autre du bon moment
    note: [0, 0.6, 1],                    // valeur d'une frappe ratée, bonne, parfaite
    flammes: 3,                           // coups supplémentaires tentables
    cran: [0.95, 0.60, 0.42, 0.25, 0.12], // chance de gagner un cran, depuis Normal, Rare, Épique…
    cranBrut: 0.6,                        // avant la classe : une flamme, plafond Rare, rien à perdre
    precision: [0.75, 0.35],              // chance × (0,75 + 0,35 × précision)
    anneau: [-0.20, 0, 0.08],             // effet de la frappe supplémentaire elle-même
    ardent: { flammes: 1, chance: 0.10 }, // lingot ardent
    talentConseille: [4, 20, 40, 70, 100, 130], talentConseilleParMetal: 35,
    talentBornes: [0.6, 1.35],
    serie: { precision: 0.6, max: 2 },    // forge en série : plafonnée à Épique
    maitrise: [10, 50, 250, 1000, 5000, 25000, 125000], // pièces forgées pour chaque étoile de plan
    maitriseMain: 10,                     // une pièce faite à la main en vaut dix
    maitriseStat: 0.04, maitrisePrix: 1.35,
    xp: [2, 4],                           // expérience de forge : (métal + 1) × (2 + 4 × précision)
    xpNiveau: 12,                         // niveau = 1 + racine(xp / 12)
    talentNiveau: 2, talentClasse: 30,

    // ---------------------------------------------------------------- lingots ardents
    ardents: { max: 3, secondes: 2700 },  // un toutes les 45 min, ici ou ailleurs

    // ---------------------------------------------------------------- guigne et coup du sort
    guigne: { max: 100, rate: 1, normal: 6, forge: 3, renfort: 6, perte: 10, defaite: 12, affront: 10, bonneForge: 4 },
    coupsMax: 3,

    // ---------------------------------------------------------------- renfort (+1 à +10)
    renfort: {
      max: 10,
      chance: [1, 0.95, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2],
      coup: [0, 0.05, 0.10],              // le « coup décisif » du joueur
      acharnement: 0.08,                  // par échec d'affilée sur le même objet
      seuilPerte: 3,                      // à partir de +3 un échec coûte un niveau…
      palier: 5,                          // … mais jamais sous +5 une fois atteint
      or: [12, 5, 1.6],                   // 12 × 5^métal × (niveau visé)^1,6
      minerai: [2, 1],                    // 2 + niveau actuel
      protection: 8,                      // éclats × (métal + 1) pour ne rien perdre
      transmission: 2,                    // niveaux perdus en passant à un meilleur métal
    },

    // ---------------------------------------------------------------- vente, fonte
    prix: [2, 3.2],                       // 2 × minerai du plan × 3,2^métal
    prixMain: 1.5,                        // une pièce faite à la main se vend mieux
    fonteMinerai: 0.4,
    regraver: 6,                          // éclats × (métal + 1) pour regraver une rune

    // ---------------------------------------------------------------- atelier des apprentis
    etablis: { max: 4, cout: [80, 5, 1.35], vitesse: 0.12, duree: [2, 1.35] },

    // ---------------------------------------------------------------- mine
    mineurs: { debit: 0.25, cout: [40, 5, 1.28], reserve: 14400 }, // réserve : 4 h de production par métal
    pioche: { gain: 2, filon: 8 },        // à la main

    // ---------------------------------------------------------------- héros
    heros: { atk: 6, pv: 110, pvParDef: 3, crit: 0.05, critMult: 1.6, classe: 1.15 },
    soin: { vague: 0.18, etape: 0.35 },   // part des PV rendue entre deux vagues, entre deux étapes

    // ---------------------------------------------------------------- monstres
    ennemis: {
      // par zone : PV d'une vague à l'étape 1 et à l'étape 9, puis dégâts bruts par seconde aux mêmes étapes
      table: [
        [40, 112, 5, 14],
        [97, 360, 12, 36],
        [324, 1750, 32, 160],
        [1560, 8800, 139, 820],
        [7900, 29500, 715, 2750],
        [26500, 100000, 2400, 9600],
      ],
      puits: [4.3, 3.9],                  // au-delà : × par palier (PV, dégâts)
      vagues: 3, etapes: 10,
    },
    boss: {
      pv: 11.5, atk: 0.42,                // par rapport à une vague de l'étape 9
      periode: 1.6, charge: [6.5, 3.2],   // une charge toutes les 6,5 s, valant 3,2 coups
      garde: 100, gardePlus: 0.2, rupture: 5, ruptureMult: 1.5,
      coups: [0, 0.6, 1.2], nbCoups: 5,
      parade: { parfait: 110, bien: 250 }, // ms
      gardeParade: [0, 15, 30],
      paradeAuto: [0.10, 0.06],           // 10 % + 6 % par cran de qualité de l'armure
      cicatrice: [0.25, 0.30],
      rage: [80, 0.10, 5],                // après 80 s, +10 % d'attaque toutes les 5 s
      faille: [1.25, 1.5],                // dégâts, garde
      prime: [70, 3.2, 1800],             // or du premier triomphe (au moins 30 min de revenus)
    },
    ferveur: { seconde: 2.5, bien: 8, parfait: 20, auto: 0.7, max: 100 },
    duel: { atk: 0.115, def: 0.05, pv: 1.9, garde: 60, seuil: 0.7, recompense: 1 },

    // ---------------------------------------------------------------- butin
    butin: { composant: 0.55, recette: 0.10, pitie: 12, or: [1.6, 3.2, 1.06], noyaux: 1, composantsBoss: 5 },

    // ---------------------------------------------------------------- commandes, clients
    commandes: { max: 3, secondes: 900, debut: 150, prix: 4, minimum: 1200, vogue: 3600, vogueMult: 1.5 },
    confiance: [1, 3, 6, 10, 15, 22],     // livraisons pour chaque cran
    equipe: 2, partCompagnon: 0.35,       // part de l'attaque d'un compagnon en combat
    renomLivraison: [2, 3, 5, 9, 16, 30],

    // ---------------------------------------------------------------- expéditions
    expeditions: { durees: [3600, 14400, 28800], composants: 60, noyaux: 0.35, places: 1 },

    // ---------------------------------------------------------------- avant-postes
    avantPoste: { pieces: [150, 3], bonus: 0.10 },

    // ---------------------------------------------------------------- lignée (renaissance)
    lignee: {
      oeuvreParPoint: 0.006, palier: [220, 1.5], braiseBoss: 3, braiseStat: 0.01, braiseProd: 0.02,
      or: 300,
    },

    // ---------------------------------------------------------------- absence
    absence: { max: 28800, combat: 0.5, minimum: 60 },

    dette: { etabli: 100, comptoir: 150, atelier: 250 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
