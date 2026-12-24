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
    cout: { minerai: [1, 2], composants: [0, 8, 14, 24, 36, 50], composantsPlus: 14, noyau: 0.5, petite: 0.5 }, // minerai × (1 + 2t) ; noyaux 1 + t/2 ; une petite pièce demande moitié moins de composants
    chances: [0.88, 0.48, 0.18, 0.01, 0.0006], // pour un tirage : chance de sortir Rare ou mieux, Épique ou mieux, Unique, Légendaire, Mythique
    chanceBrute: 0.62,                    // avant la classe : Rare, ou rien
    sort: { ardent: 2, flamme: 0.25, maitre: 1.25, exception: 2 }, // tirages : × 2 avec un lingot ardent, + 25 % avec la Flamme d'Orvane, × 1,25 avec la Main du maître ; deux pour finir la pièce d'un apprenti
    talentConseille: [4, 20, 40, 70, 100, 130], talentConseilleParMetal: 35,
    talentBornes: [0.6, 1.35],
    maitrise: [10, 50, 250, 1000, 5000, 25000, 125000], // pièces forgées pour chaque étoile de plan
    maitriseMain: 10,                     // une pièce faite à la main en vaut dix
    maitriseStat: 0.04, maitrisePrix: 1.35,
    xp: 3.6,                              // expérience de forge : (métal + 1) × 3,6
    xpNiveau: 12,                         // niveau = 1 + racine(xp / 12)
    talentNiveau: 2, talentClasse: 30,

    // ---------------------------------------------------------------- lingots ardents
    ardents: { max: 3, secondes: 2700 },  // un toutes les 45 min, ici ou ailleurs

    // ---------------------------------------------------------------- guigne et coup du sort
    guigne: { max: 100, avant: 3, normal: 3, forge: 1, renfort: 4, perte: 8, brise: 16, defaite: 12 }, // avant : à la forge, avant l'Éveil, elle monte trois fois plus vite
    coupsMax: 3,

    // ---------------------------------------------------------------- renfort (+1 à +15)
    renfort: {
      max: 15,
      sur: 6,                             // jusqu'à +6, on réussit toujours ; et une pièce n'en redescend jamais
      brise: 10,                          // de +7 à +10, un échec coûte un niveau ; à partir de +10, il brise le renfort : retour à +6
      chance: [1, 1, 1, 1, 1, 1, 0.8, 0.7, 0.6, 0.5, 0.42, 0.35, 0.28, 0.22, 0.16],
      acharnement: 0.05,                  // par échec d'affilée sur le même objet
      or: [12, 6, 1.8],                   // 12 × 6^métal × (niveau visé)^1,8
      minerai: [2, 1],                    // (2 + niveau actuel) × (métal + 1)
      composants: [4, 2],                 // à partir de +7 : 4, puis 2 de plus par niveau
      noyaux: 1,                          // à partir de +11
      cire: [6, 0.5],                     // la cire de garde, en éclats : 6 × (métal + 1), et moitié plus par niveau au-dessus de +7. Avec elle, un échec ne prend rien
      paliers: [6, 10, 12, 15],           // où s'arrête « Jusqu'à »
      lueurs: [7, 10, 12, 15],            // où l'arme change de lumière
      resonance: { 6: 0.05, 8: 0.09, 10: 0.15, 12: 0.23, 15: 0.35 }, // les dix pièces portées à ce niveau, ou plus : tant d'attaque, de défense et de vie en plus
      transmission: 2,                    // niveaux perdus en passant à un meilleur métal
    },

    // ---------------------------------------------------------------- vente, fonte
    prix: [2, 3.2],                       // 2 × minerai du plan × 3,2^métal
    prixMain: 1.5,                        // une pièce faite à la main se vend mieux
    cote: [0, 0, 15, 45, 300, 1800],      // et une belle pièce vaut au moins tant de secondes de l'atelier, par qualité (dernier métal ; moins au-dessous)
    renom: [100, 0.5],                    // +1 % sur toutes les ventes tous les 100 de Renom, jusqu'à +50 %
    fonteMinerai: 0.4,
    regraver: 6,                          // éclats × (métal + 1) pour regraver une rune

    // ---------------------------------------------------------------- atelier des apprentis
    etablis: { cout: [80, 5, 1.35], vitesse: 0.12, duree: [2, 1.35] },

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
        [324, 2600, 32, 240],
        [1950, 11500, 180, 1060],
        [8600, 72000, 800, 6700],
        [54000, 700000, 5000, 67000],
      ],
      puits: [7, 6.2, 0.7],               // au-delà : × par palier (PV, dégâts) ; début d'un palier par rapport à la fin du précédent
      vagues: 3, etapes: 10,
    },
    boss: {
      pv: 16, atk: 0.5,                // par rapport à une vague de l'étape 9
      periode: 1.6, charge: [6.5, 3.2],   // une charge toutes les 6,5 s, valant 3,2 coups
      garde: 100, gardePlus: 0.2, rupture: 5, ruptureMult: 1.5,
      coups: [0, 0.5, 1], nbCoups: 5,
      parade: { parfait: 110, bien: 250 }, // ms
      felure: { parfait: 72, bien: 168 },  // ms, les cinq fêlures d'une rupture
      gardeParade: [0, 15, 30],
      paradeAuto: [0.10, 0.06],           // 10 % + 6 % par cran de qualité de l'armure
      cicatrice: [0.25, 0.30],
      rage: [80, 0.10, 5],                // après 80 s, +10 % d'attaque toutes les 5 s
      faille: [1.25, 1.5],                // dégâts, garde
      prime: [70, 3.2, 1800],             // or du premier triomphe (au moins 30 min de revenus)
    },
    etincelle: { atk: 0.12, boss: 0.04, ferveur: 2 }, // toucher un monstre : part de l'attaque (moins contre un boss, entre deux charges), ferveur gagnée
    ferveur: { seconde: 2.5, bien: 8, parfait: 20, auto: 0.7, max: 100 },
    duel: { atk: 0.115, def: 0.05, pv: 1.9, garde: 60, seuil: 0.7, recompense: 1 },

    // ---------------------------------------------------------------- butin
    butin: { composant: 0.55, recette: 0.10, pitie: 12, or: [1.6, 3.2, 1.06], noyaux: 1, composantsBoss: 5 },

    // ---------------------------------------------------------------- commandes, clients
    commandes: { max: 3, secondes: 900, debut: 150, prix: 4, minimum: 1200, debuts: [4, 10], vogue: 3600, vogueMult: 1.5 },
    confiance: [1, 3, 6, 10, 15, 22],     // livraisons pour chaque cran
    equipe: 2, partCompagnon: 0.35,       // part de l'attaque d'un compagnon en combat
    renomLivraison: [2, 3, 5, 9, 16, 30],

    // ---------------------------------------------------------------- la forge automatique
    auto: {
      duree: [3, 1.12], main: 0.7,        // secondes par morceau de minerai, et par métal ; ses chances au départ, à côté des tiennes
      xp: 0.35, guigne: 0.35,             // ce qu'une de ses pièces t'apprend, à côté d'une des tiennes
      amel: { vitesse: { cout: [120, 1.5], pas: 0.2, max: 60 }, economie: { cout: [180, 2.2], pas: 0.03, max: 15 }, finesse: { cout: [250, 2.1], pas: 0.05, max: 20 } },
      liste: 4, belles: 12, caisse: 24, vus: 8, marge: 4, retard: 2, reserves: [0, 3, 10], // plans à la suite ; Légendaires qui t'attendent ; pièces de côté avant fusion ; places laissées libres dans le sac ; de lui-même, il ne redescend pas de plus de deux métaux ; ce qu'il peut laisser au maître, en pièces
      fusion: 3, espoir: 0.06, seuil: 0.03, // il ne fond pas l'Unique ; en dessous de 6 chances sur cent, il ne s'entête pas ; ce que doit rapporter une pièce à Ilan
      absence: 40,                        // pièces au plus, par tranche de deux minutes
    },

    // ---------------------------------------------------------------- expéditions
    expeditions: { durees: [3600, 14400, 28800], composants: 60, noyaux: 0.35, places: 1 },

    // ---------------------------------------------------------------- avant-postes
    avantPoste: { pieces: [150, 3], bonus: 0.10, dot: [60, 2] }, // dot : ce que chaque zone tenue envoie au début d'une vie

    // ---------------------------------------------------------------- lignée (renaissance)
    lignee: {
      oeuvreParPoint: 0.006, palier: [220, 1.5], braiseBoss: 3,
      or: 300,
    },

    // ---------------------------------------------------------------- absence
    absence: { max: 28800, or: 0.5, composants: 0.09, minimum: 60 }, // part du rendement de la chasse gardée sans le joueur

    dette: { etabli: 100, comptoir: 150, atelier: 250 },
  };
})(typeof window !== 'undefined' ? window : globalThis);
