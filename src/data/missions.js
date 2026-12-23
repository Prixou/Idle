/* Les missions de la guilde : leurs chiffres et leurs mots. Contrat : docs/GUILDE.md, sections 6 et 7.
   Le moteur (src/engine/missions.js) ne contient que les formules. Ce qui touche aux membres (traits, rôles, repos, niveaux de guilde, Titans) est dans src/data/guilde.js. */
(function (root) {
  'use strict';
  const G = root.DATA.guilde;
  const propre = (t) => t.replace(/[ \u00a0]([!?:;»%])/g, '\u00a0$1').replace(/«[ \u00a0]/g, '«\u00a0'); // les phrases s'écrivent avec des espaces ordinaires : les insécables sont mises ici

  // ================================================================== les chiffres
  const E = (G.expeditions = {
    tableau: { n: 5, delai: 14400, prix: [3, 2, 1.6] }, // missions proposées, en plus de celle du jour ; secondes entre deux tableaux gratuits ; éclats pour en changer tout de suite : (3 + 2 × dernière zone) × 1,6^(fois déjà payées depuis le dernier tableau gratuit)
    durees: [1800, 3600, 7200, 14400, 28800, 43200], courte: 3600, longue: 28800, // au moins une courte et une longue au tableau
    sorties: [300, 900],                             // les deux premières sorties de la guilde : cinq minutes, puis un quart d'heure, pour voir vite un rapport (gains d'une demi-heure)
    zones: [5, 3, 2],                                // poids de la dernière zone ouverte, de l'avant-dernière, de toutes les autres ensemble
    places: [6, 3, 1],                               // poids : une mission prend l'équipe entière, une place de moins, deux de moins
    roles: [[2, 3], [1, 3, 1], [0, 2, 2], [0, 1, 3, 1]], rolesConnus: 0.75, // rôles réclamés, par difficulté : poids de 0, 1, 2, 3 rôles ; et chance de prendre un rôle que la guilde possède
    difficultes: ['Facile', 'Honnête', 'Rude', 'Déraisonnable'],

    besoin: { place: 14, diff: [0.7, 1, 1.5, 2.3] },             // force demandée : places × 14 × (arme du coin ÷ arme de cuivre) × difficulté
    espoir: { facile: 0.75, moins: 0.35, reve: 0.2, neuf: 6, bonus: 1.15, lance: 0.55 }, // la mission facile laisse 75 % de chances à la meilleure équipe du moment ; aucune ne passe sous 35 %, sauf l'ambitieuse (20 %) ; un membre pas encore équipé est compté comme s'il l'était un peu ; bonus ordinaires d'une équipe bien choisie ; « tout le monde dehors » ne lance rien sous 55 %
    chances: { base: 0.9, pente: 0.9, min: 0.05, max: 0.98 },    // 0,9 × (force ÷ besoin)^0,9
    grande: { base: 0.08, pente: 0.25, min: 0.03, max: 0.5, tout: 0.8 }, // 0,08 + 0,25 × (force ÷ besoin − 1), puis les traits ; jamais plus de 80 %
    bonus: { coin: 0.2, role: 0.08, roles: 0.1, tetu: 0.6 },     // chez soi ; par rôle demandé présent ; et s'ils y sont tous ; en dessous de 60 % de chances, les têtus s'énervent
    issues: { echec: 0.3, reussite: 1, grande: 1.5 }, echecMax: 0.9, xpIssue: { echec: 0.5, reussite: 1, grande: 1.25 }, // part des gains (un échec bien préparé en sauve jusqu'à 90 %) ; un échec apprend quand même quelque chose
    conseil: { vise: 1.1, force: 0.15, tete: 0.02, seul: 0.01, gain: 0.12 }, // l'équipe conseillée vise force ÷ besoin = 1,1 (98 % de chances) et garde les plus forts pour plus dur
    seulement: 0.5,                                  // un voyage ne dure jamais moins que la moitié de ce qui est écrit

    usure: 0.93,                                     // chaque heure rapporte un peu moins que la précédente : « heures utiles » = heures × 0,93^heures
    gainDiff: [0.8, 1, 1.35, 1.8], gainPlaces: [0.85, 0.85, 1, 1.15, 1.3, 1.45], auberge: 0.05, jour: 2, // gains selon la difficulté, les places, l'Auberge ; mission du jour
    tetes: 300,                                      // le revenu de l'atelier compte pour au moins tant de monstres par heure : sans atelier, une escorte paie quand même
    xp: [30, 0.9], recul: [0.15, 0.4],               // expérience d'un membre : 30 × heures^0,9 ; −15 % par zone de retard sur la dernière, 40 % au moins
    banniere: 0.1,                                   // composants et noyaux d'une zone où flotte la bannière
    sauveTrop: 15,                                   // éclats (× rareté + 1) si celui que l'on ramène est entré par une autre porte entre-temps
    trouvaille: [[0, 1], [0, 3, 1], [0, 1, 3, 1], [0, 0, 3, 2]], // qualité d'une pièce trouvée, par difficulté : poids de Normal, Rare, Épique, Unique
    lus: 10,                                         // rapports déjà lus gardés sous la main (les relire, repartir)

    /* Par genre. poids : fréquence ; d : durées possibles (rangs dans « durees ») ; diff : poids des quatre difficultés ; places : au plus.
       Gains, le plus important d'abord. Par heure utile : composants, noyaux, or (part du revenu de l'atelier), eclats (× zone + 1), minerai (× 1 + 2 métaux) et mine (part de ce que la mine donne pour ce métal).
       En une fois : ardents, objet (chances de trouver un casque ou un anneau : départ, puis par heure utile), porte (secondes de moins avant le prochain candidat, par heure).
       xp : multiplicateur ; rencontre : en plus de l'ordinaire ; plus : ce qu'ajoute une grande réussite ; seule : une au tableau ; encore : 0 si elle ne se rejoue pas. */
    types: {
      recolte: { poids: 24, d: [0, 1, 2, 3, 4, 5], diff: [4, 4, 2, 1], composants: 60, noyaux: 0.05, plus: { noyaux: 1 } },
      filon: { poids: 16, d: [1, 2, 3, 4, 5], diff: [3, 4, 2, 1], minerai: 45, mine: 0.25, composants: 8, noyaux: 0.05, plus: { eclats: 5 } },
      escorte: { poids: 16, d: [1, 2, 3, 4], diff: [3, 4, 2, 1], or: 0.16, composants: 8, noyaux: 0.05, plus: { eclats: 5 } },
      noyaux: { poids: 16, d: [2, 3, 4, 5], diff: [2, 4, 3, 2], noyaux: 1, composants: 15, plus: { noyaux: 1 } },
      fouille: { poids: 14, d: [1, 2, 3, 4], diff: [3, 4, 2, 1], eclats: 3.5, objet: [0.12, 0.08], composants: 8, noyaux: 0.05, plus: { objet: 1 } },
      sauvetage: { poids: 9, d: [1, 2, 3, 4], diff: [1, 4, 3, 1], eclats: 1, composants: 10, noyaux: 0.05, plus: { noyaux: 1, eclats: 5 }, seule: 1, encore: 0 },
      contrebande: { poids: 4, d: [3, 4, 5], diff: [0, 0, 3, 2], ardents: 1, eclats: 2.5, or: 0.05, composants: 5, plus: { eclats: 10 }, seule: 1 },
      reconnaissance: { poids: 11, d: [0, 1], diff: [4, 3, 1, 0], places: 2, porte: 1500, composants: 10, noyaux: 0.05, xp: 1.6, rencontre: 0.1, plus: { rencontre: 1 } },
      siege: { poids: 0, d: [1], diff: [0, 0, 0, 1], noyaux: 0.5, composants: 25, eclats: 6, plus: { eclats: 15 }, encore: 0 },
      titan: { poids: 0, d: [1], diff: [0, 0, 0, 1], xp: 1.4, encore: 0 },
    },
    jours: ['sauvetage', 'filon', 'escorte', 'noyaux', 'fouille', 'recolte', 'contrebande'], remplace: 'fouille', // la mission du jour, du dimanche au samedi ; sans la classe, ou s'il n'y a personne à sauver : une fouille
    jourDurees: [1, 2, 3], jourDiff: [2, 4, 1, 0],   // jamais interminable, jamais hors de portée
    sauves: [[6, 4, 1, 0, 0], [3, 5, 2, 1, 0], [1, 4, 4, 2, 0], [0, 2, 5, 4, 1]], // qui l'on sauve, par difficulté : poids des cinq raretés

    // ---------------------------------------------------------------- les sièges, zones 0 à 5 (niveaux de guilde : G.sieges ; expérience : G.xp.siege)
    siege: { // rôles réclamés : toujours les mêmes, pour pouvoir s'y préparer
      places: [3, 3, 4, 4, 5, 5], durees: [3600, 7200, 14400, 21600, 28800, 36000], entame: [0.1, 0.4], // un échec baisse le besoin de 10 %, jusqu'à 40 %
      roles: [['bouclier', 'seisme'], ['embuscade', 'soin'], ['soin', 'rune'], ['seisme', 'rune', 'bouclier'], ['bouclier', 'embuscade', 'mecenat'], ['bouclier', 'soin', 'rune']],
    },

    // ---------------------------------------------------------------- le Titan de la semaine (allures : G.titans ; expérience : G.xp.titan)
    titan: {
      duree: 3600, places: 5, repos: 72000, vie: 14, coup: [0.9, 1.2], faible: 0.5, // un assaut ; chacun une fois par 20 h ; vie : 14 × la force des cinq meilleurs ; dégâts : force × 0,9 à 1,2 ; +50 % pour qui touche sa faiblesse
      paliers: [{ part: 0.25, eclats: 6 }, { part: 0.5, eclats: 8, ardents: 1 }, { part: 0.75, eclats: 10, noyaux: 3 }, { part: 1, eclats: 20, noyaux: 3, ardents: 2, trophee: 1 }], // éclats × (dernière zone + 1)
    },

    journal: { longueur: [2, 4, 3], espece: 5, trait: 5, role: 2, duo: 4, seul: 4, lieu: 4, type: 4, portrait: 4, niveau: 4, vecu: 6 }, // poids d'un journal de 3, 4 ou 5 lignes ; de chaque sorte de portrait ; de ce que l'on ajoute quand il reste de la place
  });

  // ================================================================== les mots
  /* Les petites lignes de l'écran de préparation : d'où vient chaque bonus. {qui} : le membre ; {trait} : son trait ou son rôle ; {v} : la valeur, avec son signe. */
  E.mots = {
    chez: 'Chez lui : {qui}, {v}', chezElle: 'Chez elle : {qui}, {v}', force: '{trait} : {qui}, {v}', equipe: '{trait} : {qui}, {v} pour tous',
    role: 'Avec {trait} : {v}', roles: 'Tous les rôles sont là : {v}', faible: 'Il touche où ça fait mal : {qui}, {v}', faibleElle: 'Elle touche où ça fait mal : {qui}, {v}', entame: 'Siège déjà entamé : {v} à fournir',
    duree: '{trait} : {v} de durée', composants: '{trait} : {v} de composants', or: '{trait} : {v} d’or', noyaux: '{trait} : {v} de noyaux', grande: '{trait} : {v} de grande réussite', rencontre: '{trait} : {v} de rencontre', repos: '{trait} : {v} de repos', echec: '{trait} : un échec rapporte plus', xp: '{trait} : {v} d’expérience', xpEquipe: '{trait} : {v} d’expérience pour les autres',
    craint: 'Il craint {role}.', craintElle: 'Elle craint {role}.', craintCoin: 'Il craint les gens {coin}.', craintCoinElle: 'Elle craint les gens {coin}.',
    fermeBoss: 'Il faut d’abord battre son gardien.', fermeNiveau: 'La guilde doit atteindre le niveau {n}.', route: 'Une équipe y est.', rapport: 'Une équipe en revient : lis son rapport.', // les sièges que l'on ne peut pas lancer
  };
  E.lieux = ['la Carrière', 'le Bois des Crocs', 'les Galeries noyées', 'les Ruines de Vaur', 'la Forteresse noire', 'le Nid du Ver-Étoile', 'le Puits']; // {lieu}, dans les journaux
  /* Quand c'est non : à verser dans DATA.textes.raisons (les autres raisons rendues par J.missions y sont déjà). */
  E.raisons = {
    mission: 'Ce contrat n’est plus au tableau. Un autre a pris sa place.', equipe: 'Il faut au moins quelqu’un. Même Navet.', trop: 'Trop de monde : ce contrat ne nourrit pas toute la salle.', repos: 'Encore en train de souffler. Laisse-leur leurs chaussons.',
    niveau: 'La guilde est encore trop jeune : niveau {besoin}.', assaut: 'Déjà monté à l’assaut. Une nuit de sommeil, et on en reparle.', unique: 'Ce contrat-là ne se présentait qu’une fois.', rapport: 'Une équipe est rentrée : lis d’abord son rapport.', personne: 'Tout le monde est en route, ou au lit.',
  };

  /* Les contrats : pour chaque genre et chaque coin (0 Carrière … 5 Nid, 6 le Puits), [titre, une ligne]. Titre : 38 signes au plus ; ligne : 80. Trois contrats dans les coins des premiers jours, deux ailleurs. */
  E.titres = {
    recolte: [
      [['Récupérer la brouette de Dorn', 'Elle est au fond, pleine de gelée. Rapporter aussi la gelée.'], ['Gelée en pot, série limitée', 'Berthe au Four en veut douze pots. Elle refuse de dire pourquoi.'], ['Ramoner une gelée', 'De haut en bas, au hérisson. Garder la suie, relâcher la gelée.']],
      [['Le dentiste passe en forêt', 'Les loups ont mal aux crocs. On les soulage. On garde les crocs.'], ['Ramasser ce que l’automne laisse', 'Les feuilles, les champignons, les crocs. Surtout les crocs.'], ['Raser la souche barbue', 'Elle a demandé un rafraîchissement. La mousse se vend au poids.']],
      [['Le linge des chauves-souris', 'Leurs membranes sèchent au plafond. On passe avant le repassage.'], ['Pêcher au plafond', 'Ici, ça mord par le haut. Prévoir un filet et un chapeau.'], ['Récolter de l’ombre au seau', 'Elle est épaisse, ici. Bien remuer, sinon elle fait des grumeaux.']],
      [['Balayer la grand-place de Vaur', 'Mille ans de poussière. Elle brille un peu, et elle proteste.'], ['Un puzzle de neuf cents pièces', 'Une statue est tombée. On ramasse tout. On ne la remonte pas.']],
      [['Le grand ménage des armures', 'Elles sont vides, mais elles bougent. Commencer par les genoux.'], ['Ferraille au pied des remparts', 'Ce qui tombe d’en haut est à nous. Regarder en l’air, souvent.']],
      [['La mue de printemps', 'Il change de peau. On ramasse les écailles. On ne commente pas.'], ['Des tuiles pour le notaire', 'Il veut un toit en écailles. Les trois précédents ont brûlé.']],
      [['Mettre la nuit en bouteille', 'Elle suinte des murs. Prévoir des bouchons. Beaucoup de bouchons.'], ['Vider les seaux du palier', 'Quelqu’un a mis des seaux sous les fuites. On ne sait pas qui.']],
    ],
    filon: [
      [['La veine que personne n’a finie', 'Le dernier carrier est parti déjeuner. Il y a quarante ans.'], ['Suivre le rat qui brille', 'Il a du métal plein les moustaches. Il l’a bien trouvé quelque part.'], ['La pioche plantée au plafond', 'Personne n’avoue l’avoir lancée. Autour, la roche brille beaucoup.']],
      [['L’arbre aux racines de métal', 'Il ne pousse pas droit. Vu ce qu’il mange, on le comprend.'], ['Creuser sous le terrier', 'Le loup est sorti. C’est écrit sur la porte, à coups de griffes.'], ['Le rocher qui fait semblant', 'Un rocher déguisé en ours, un ours derrière. Taper sur le bon.']],
      [['Piocher en apnée', 'Le filon est sous l’eau. L’eau est froide. Sinon, tout va bien.'], ['Le wagonnet numéro sept', 'Parti plein le jour de la crue. À l’oreille, il roule encore.'], ['Un filon qui ronfle', 'Quelque chose dort derrière. Piocher en rythme, et s’arrêter s’il s’arrête.']],
      [['La réserve des premiers forgerons', 'Ils gardaient du métal pour plus tard. C’est plus tard.'], ['Sous la marche qui manque', 'Orvane jure qu’elle était là. Dessous, il y a de quoi la refaire.']],
      [['Démonter la prison, côté nord', 'De très bons barreaux. Les prisonniers étaient juste très minces.'], ['La mine sous le donjon', 'Creusée pour tenir un long siège. Personne n’est venu l’assiéger.']],
      [['Miner une étoile tiède', 'Un côté brûle, l’autre gèle. Creuser au milieu, et vite.'], ['Le cratère d’à côté', 'Une deuxième étoile est tombée. Plus petite. Elle est vexée.']],
      [['Creuser plus bas que le fond', 'Le filon est dessous. Oui, on a relu la phrase. Dessous.'], ['Le mur qui sonne creux', 'On a frappé. Ça a répondu. On y retourne avec des pioches.']],
    ],
    escorte: [
      [['Raccompagner la chèvre Duchesse', 'Gontran paie d’avance. C’est elle qui choisit le chemin.'], ['Promener un inspecteur des mines', 'Il note tout. Il faudra le porter au-dessus des flaques.'], ['Livrer douze fromages à pied', 'Les rats ont proposé leur aide. Refuser poliment, toutes les dix minutes.']],
      [['Livrer une tarte à la cabane', 'Elle sort du four. Toute la forêt est déjà au courant.'], ['Le colporteur qui siffle', 'On lui a dit que ça attirait les loups. Il siffle plus fort.'], ['La harpiste et sa harpe', 'La harpe pèse plus que la harpiste. Les loups réclament un rappel.']],
      [['Faire traverser un piano', 'Commandé avant la crue. Il flotte. En la mineur.'], ['Le géomètre qui craint le noir', 'Il compte ses pas à voix haute. Ne surtout pas l’interrompre.'], ['Le plongeur qui a peur de l’eau', 'Il plonge très bien, une fois poussé. Prévoir quelqu’un pour pousser.']],
      [['Douze savants, un parapluie', 'Ils visitent Vaur. En rapporter douze. Le parapluie est en prime.'], ['La tournée de la marchande', 'Des poires, rue Haute. La rue n’existe plus. La tournée, si.']],
      [['Conduire un ambassadeur, de loin', 'Il veut parler aux armures. Les armures ont un autre programme.'], ['La solde du régiment', 'Mille ans de paye en retard. On la transporte. On n’en parle pas.']],
      [['L’astronome qui regarde en l’air', 'Le trou est en bas. Il l’a déjà trouvé deux fois.'], ['Livrer de la glace au nid', 'Cent pains de glace au départ. Le client signera pour un verre d’eau.']],
      [['Descendre un notaire au palier', 'Il vient pour un héritage. Le défunt l’attend pour la signature.'], ['Celui qui cherche son chapeau', 'Il redescend pour la quatrième fois. Il en a perdu trois autres.']],
    ],
    noyaux: [
      [['La gelée qui a avalé l’horloge', 'On l’entend venir. Elle sonne tous les quarts d’heure.'], ['Dénoyauter la carrière', 'Comme des cerises. Sauf que ces cerises-là se défendent.'], ['Une gelée, trois noyaux', 'Elle a eu les yeux plus gros que le ventre. Elle a aussi trois ventres.']],
      [['Six loups, six chefs', 'Ils se disent tous chef de meute. On va vérifier, un par un.'], ['Trois meutes, un seul pont', 'Elles se disputent le passage. On arrive au milieu, avec des gants.'], ['Le loup qui brille la nuit', 'Il a avalé quelque chose. Il en est fier. Il faudra négocier.']],
      [['Soutenir un long regard', 'Elles ont de très beaux yeux. C’est d’ailleurs pour ça qu’on vient.'], ['Éteindre la lampe, attendre', 'Les yeux s’allument tout seuls. Après, il faut être rapide.'], ['Cache-cache avec les yeux', 'Ils comptent jusqu’à cent sans cligner. Se placer derrière.']],
      [['Soigner un cœur de pierre', 'Le patient pèse trois tonnes et refuse de s’allonger.'], ['Les follets jouent aux quilles', 'Les quilles sont des sentinelles. Ramasser après la partie.']],
      [['Rompre quelques serments', 'Ils ont juré de ne pas bouger. On va les aider à changer d’avis.'], ['Le molosse et sa gamelle', 'Elle est vide depuis mille ans. Il la garde très bien.']],
      [['Souffler sur les braises', 'Elles sont vivantes. Elles soufflent aussi.'], ['Le drake qui tousse des étoiles', 'Il est enrhumé. C’est le moment. On emporte un mouchoir.']],
      [['Entendre battre le Puits', 'Un coup toutes les deux heures. Entre les deux, se faire petit.'], ['Ce qui éteint les torches', 'Personne ne l’a jamais vu. Forcément.']],
    ],
    fouille: [
      [['Les poches du contremaître', 'Sa veste est restée au clou. Elle penche d’un côté.'], ['Vider l’estomac de la carrière', 'La Grande Gelée avalait tout. Elle digérait très mal.'], ['Le vestiaire des carriers', 'Quarante casiers, une seule clé. Elle ouvre la boîte à goûter.']],
      [['La carte aux quatre cents croix', 'Une seule est la bonne. Vend_Tout les facture à l’unité.'], ['La cabane du trappeur méfiant', 'Il a piégé ses propres tiroirs. Les ouvrir avec un long bâton.'], ['Le nid de la pie d’acier', 'Elle vole tout ce qui brille. Monter sans boucles de ceinture.']],
      [['Le bureau des objets mouillés', 'Un parapluie, deux bottes gauches, un coffre. Commencer par le coffre.'], ['Vider la galerie neuf au seau', 'On a deux seaux. Le premier fuit. Le second aussi, mais moins.']],
      [['Mille ans de courrier en retard', 'La boîte aux lettres de Vaur est pleine. Certains plis sont lourds.'], ['Rendre deux sous à une statue', 'Orvane les lui doit. Elle tend la main. Regarder ce qu’il y a dedans.']],
      [['Les oubliettes, étage du milieu', 'On y jetait ce dont on avait honte. Il y a de très belles choses.'], ['L’inventaire de l’armurerie', 'Cocher ce qui manque. Emporter ce qui dépasse.']],
      [['Sous l’oreiller du Ver-Étoile', 'Il dort dessus depuis mille ans. Soulever. Très. Doucement.'], ['La cabane aux télescopes', 'Les astronomes sont partis en courant. Leurs chaussures sont restées.']],
      [['Ce que les gens font tomber', 'Des clés, des alliances, une enclume. Rien n’est étiqueté.'], ['Le caillou d’Ilan', 'Il l’a lâché il y a longtemps. Il voudrait savoir où il en est.']],
    ],
    sauvetage: [
      [['Quelqu’un tape sous les gravats', 'Trois coups, une pause, trois coups. C’est plutôt entraînant.'], ['Un pied dépasse de la gelée', 'Il remue. C’est bon signe. Tirer doucement.'], ['La grue a gardé quelqu’un', 'Quelqu’un réparait le crochet. Il est réparé. Il ne lâche plus rien.']],
      [['Dans l’arbre depuis mardi', 'Quelqu’un s’y est réfugié. Les loups ont apporté des chaises.'], ['La carte sans la sortie', 'Vend_Tout en a encore vendu une. On nous écrit de l’intérieur.'], ['Perdu entre deux souches', 'Chacune indique un chemin différent. Quelqu’un les suit tous.']],
      [['Une lampe, tout au fond', 'Elle s’allume, elle s’éteint. Ça veut dire « au secours » ou « bonsoir ».'], ['Il reste cinq doigts', 'L’eau monte d’un doigt par jour. Quelqu’un est sur l’armoire.']],
      [['La statue qui éternue', 'Les statues ne s’enrhument pas. Quelqu’un est coincé derrière.'], ['La voix au fond de la citerne', 'Elle donne des conseils aux passants. Ils sont plutôt bons.']],
      [['Cellule douze, étage oublié', 'Le gardien a perdu la clé. Ensuite, on a perdu le gardien.'], ['Un invité qui ne peut pas partir', 'La porte ne s’ouvre que pour la relève. Aujourd’hui, c’est nous.']],
      [['Quelqu’un couve le mauvais œuf', 'On voulait juste s’asseoir. On n’ose plus se lever.'], ['Un signal dans la cendre', 'Quelqu’un a écrit « ici », avec une flèche. La flèche bouge.']],
      [['Une chute qui dure depuis jeudi', 'On entend passer quelqu’un tous les deux étages. Prévoir un filet.'], ['L’écho qui répond autre chose', 'On crie « bonjour ». Il répond « enfin ». Allons voir.']],
    ],
    contrebande: [
      [['Trois tonneaux sans étiquette', 'Ne pas secouer. Ne pas ouvrir. Ne pas demander.'], ['La carrière ouvre la nuit', 'Un monsieur très poli y échange du feu contre du silence.'], ['Le rat qui ne dit pas son nom', 'Il vend des étincelles au détail. Il veut du fromage, et de la discrétion.']],
      [['Passer la braise sous le manteau', 'Ça brûle un peu. Courir aide. Les loups aident à courir.'], ['Du bois qui brûle deux fois', 'Interdit partout. Il pousse ici. On y va sans lanterne.'], ['Rendez-vous à la souche', 'La troisième à gauche. Le mot de passe est un hurlement. S’entraîner.']],
      [['Une barque, pas de rames', 'On y vend du feu, sous l’eau. Ne pas poser la question.'], ['Le péage du fond', 'Le passeur accepte l’or, les bottes et les compliments.']],
      [['Voler leur feu aux follets', 'Ils ne le surveillent pas. Ils sont le feu. C’est plus compliqué.'], ['La forge qu’on a murée', 'Mille ans après, le mur est encore tiède. On apporte une masse.']],
      [['Se faire passer pour la relève', 'Ils l’attendent depuis mille ans. Marcher au pas. Ne pas sourire.'], ['Le cellier du Capitaine', 'Du feu en bouteille. Vingt gardes, une clé, un seul bouchon.']],
      [['Emprunter une étoile pour la nuit', 'On la rend au matin. En tout cas, c’est ce qu’on a dit.'], ['Du feu de première couvée', 'Interdit dans six royaumes. Le septième a brûlé.']],
      [['Le marché de l’étage en dessous', 'On y vend ce qui n’existe plus. Bien recompter la monnaie.'], ['Le feu qui brûle vers le bas', 'Personne n’en veut, là-haut. Sauf un forgeron que l’on connaît.']],
    ],
    reconnaissance: [
      [['Vérifier que la carrière est vide', 'Elle ne l’est pas. On voudrait un chiffre.'], ['Faire le tour du trou', 'Trois équipes sont tombées dedans. Il est signalé, maintenant.'], ['Compter les marches deux fois', 'Cent douze à la montée, cent dix à la descente. Trouver les deux autres.']],
      [['Compter les loups, puis courir', 'Respecter l’ordre.'], ['Retrouver le sentier', 'Il était là hier. Les souches ont encore déménagé.'], ['Vérifier qui hurle', 'C’est peut-être le vent. Le vent a laissé des empreintes.']],
      [['Mesurer l’eau, garder ses bottes', 'Une règle, une corde. Rapporter au moins la règle.'], ['Écouter au bord du treuil', 'Si c’est du bruit, noter. Si ce sont des mots, remonter.']],
      [['Dessiner un plan de Vaur', 'Les rues changent de place la nuit. Dessiner vite.'], ['Saluer les sentinelles', 'Si l’une d’elles répond, ne pas engager la conversation.']],
      [['Regarder par-dessus le rempart', 'Une seconde suffit. À la deuxième, ils regardent aussi.'], ['Compter les fenêtres allumées', 'Personne n’habite là. Hier, il y en avait sept.']],
      [['Prendre la température du nid', 'À la main. Le dernier thermomètre a fondu.'], ['Vérifier qu’il dort', 'S’il ouvre un œil, c’est qu’il rêve. Reculer quand même.']],
      [['Jeter un œil en bas', 'Bien l’attacher avant.'], ['Descendre d’un étage, remonter', 'Les deux. On insiste sur la deuxième partie.']],
    ],
    // la première fois, puis après un échec
    siege: [
      [['Reprendre la carrière', 'Planter la bannière tout en haut, là où la gelée ne monte pas.'], ['Reprendre la carrière, suite', 'La première fois, on avait oublié la bannière.']],
      [['Une clairière à nous', 'La bannière au milieu. Les loups viendront la sentir, c’est normal.'], ['La clairière, deuxième visite', 'Les loups nous ont gardé nos places.']],
      [['Rallumer toutes les lampes', 'Toutes. Ensuite, quelqu’un reste pour les garder.'], ['Rallumer les lampes, encore', 'On connaît le chemin. Et on a acheté de l’huile.']],
      [['Rouvrir les portes de Vaur', 'Fermées depuis mille ans. La clé est à l’intérieur.'], ['Vaur, par la porte de derrière', 'Il y en avait une. Personne n’avait pensé à demander.']],
      [['Relever la garde', 'Dire « repos » à chacun, un par un. Ils sont quatre cents.'], ['Relever la garde, plus poliment', 'On a répété le salut. C’était de l’autre main.']],
      [['Planter un drapeau au cratère', 'Il prend feu. On en emporte neuf.'], ['Le dixième drapeau', 'Celui-ci est en pierre.']],
    ],
    // un assaut, par Titan (G.titans)
    titan: {
      gelee: [['Entrer dans la Gelée-Mère', 'Viser le noyau. Retenir sa respiration.']], loup: [['Brosser le Loup à rebours', 'Approcher par-derrière. Il a mille hivers, il entend mal.']], nuit: [['Éclairer la Grande Nuit', 'Chacun sa lampe. Personne ne lâche la sienne.']],
      pierre: [['Chercher la fente du Colosse', 'Il n’y en a pas. On va en faire une.']], serment: [['Demander son nom au Général', 'Poliment d’abord. Ensuite, avec les lances.']], ver: [['Se lever avant le Ver du Matin', 'Il se lève tôt. On part la veille.']],
    },
  };
  for (const k in E.titres) for (const l of Object.values(E.titres[k])) for (const t of l) { t[0] = propre(t[0]); t[1] = propre(t[1]); }
  for (const l of [E.mots, E.raisons]) for (const k in l) l[k] = propre(l[k]);
})(typeof window !== 'undefined' ? window : globalThis);
