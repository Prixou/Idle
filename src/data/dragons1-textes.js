/* Les dragons des ténèbres : leurs traits signature, ce qui leur arrive en voyage, et ce qu'ils demandent avant d'entrer.
   À charger après guilde.js, voyages.js et quetes.js. Mêmes formes que là-bas ; les fiches sont dans recrues-dragons1.js. */
(function (root) {
  'use strict';
  const D = root.DATA, fin = (t) => t.replace(/ ([!?:;»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0'), lisse = (o) => { for (const k in o) if (typeof o[k] === 'string') { if (k !== 'si') o[k] = fin(o[k]); } else if (o[k] && typeof o[k] === 'object' && k !== 'si' && k !== 'coups') lisse(o[k]); return o; };

  // ------------------------------------------------------------------ un trait par personne, jamais offert à quelqu'un d'autre
  Object.assign(D.guilde.traits, lisse({
    'mere-de-tous': { signe: 1, nom: 'Mère de tout le monde', texte: '+20 % de force, et +7 % par compagnon de route. Elle les compte le soir.', force: 0.2, nombre: 0.07 },
    'mange-le-jour': { signe: 1, nom: 'Mange le jour', texte: '+40 % de force s’il part entre 20 h et 6 h, et +50 % quand il part seul.', nuit: 0.4, seul: 0.5 },
    'ronge-la-racine': { signe: 1, nom: 'Ronge par-dessous', texte: '+45 % de force sur les filons, et +35 % dans les sièges.', mission: { filon: 0.45, siege: 0.35 } },
    'il-a-tout-compte': { signe: 1, nom: 'Il a tout compté', texte: '+15 % de force, et +40 % d’or rapporté.', force: 0.15, or: 0.4 },
    'mille-ans-de-fers': { signe: 1, nom: 'Mille ans de fers', texte: '+15 % de force, et +50 % à l’expédition qui suit un échec.', force: 0.15, revanche: 0.5 },
    'il-en-repousse-deux': { signe: 1, nom: 'Il en repousse deux', texte: '+40 % de force quand c’est mal parti. Se repose deux fois plus vite.', defi: 0.4, repos: 0.5 },
    'pas-au-courant': { signe: 1, nom: 'Pas au courant', texte: '+30 % de force s’il part entre 20 h et 6 h, et un échec rapporte deux fois plus.', nuit: 0.3, echec: 1 },
  }));

  // ------------------------------------------------------------------ en voyage : trois phrases chacun
  Object.assign(D.voyages.trait, lisse({
    'mere-de-tous': [
      '{a} a compté l’équipe trois fois avant de dormir. Il en manquait un. C’était le monstre. {Il} l’a compté.',
      'On a traversé la rivière à pied sec. {a} lui avait demandé de se pousser.',
      'Quelqu’un a toussé. {a} a remonté la marée jusqu’à son menton, comme une couverture.',
    ],
    'mange-le-jour': [
      'Le soir est tombé d’un coup, vers midi. {a} regardait ailleurs, les joues rondes.',
      'Un coq a chanté. {a} l’a regardé. Le coq a retiré ce qu’il avait dit.',
      '{a} brillait un peu, du dedans. On a lu la carte à la lumière du ventre.',
    ],
    'ronge-la-racine': [
      '{a} est passé sous le mur. Le mur a réfléchi un moment, puis il l’a suivi.',
      'Un écureuil est venu porter un message. {a} a écouté, très calme, puis a mordu un arbre.',
      'On a trouvé le chemin aux traces de dents. {a} était devant depuis deux heures.',
    ],
    'il-a-tout-compte': [
      '{a} a dormi sur le butin. Au matin, il ne manquait rien. {Il} avait même une pièce de trop, et ça l’inquiète.',
      'Un marchand a proposé de faire la monnaie. {a} a souri. Le marchand a laissé l’étal.',
      'Au péage, {a} a payé en soupirant. On a entendu le soupir jusqu’à la Forteresse.',
    ],
    'mille-ans-de-fers': [
      'La gueule de gauche voulait le pont, celle de droite le gué. {a} est passé entre les deux.',
      'On a cru à un orage. C’était {a} qui s’étirait. Un bout de chaîne est tombé dans la vallée.',
      'Une enclume sonnait au village. {a} a pressé le pas, sans dire pourquoi.',
    ],
    'il-en-repousse-deux': [
      'Le monstre a coupé une tête. Il a vu arriver la suite. Il a posé son arme et demandé pardon.',
      '{a} a fait le guet, le feu, la soupe et la conversation. En même temps. Une tête dormait.',
      'On a voté pour le chemin. {a} a eu sept voix. Personne n’a rien pu faire.',
    ],
    'pas-au-courant': [
      '{a} a eu froid toute la nuit. On lui a prêté une écharpe. Elle a traversé.',
      'Un prêtre a croisé l’équipe et s’est mis à réciter. {a} a trouvé ça joli, et triste, pour quelqu’un.',
      '{a} s’est plaint d’un point au côté. On a tous regardé l’épée. On a tous parlé d’autre chose.',
    ],
  }));

  // ------------------------------------------------------------------ les quêtes de légende : mêmes champs que dans quetes.js
  const q = (id, n, si, dit, piece, coups, regle, faille, fin) => { D.quetes.legendes[id] = lisse({ n, si: [].concat(si), dit, piece, coups, regle, faille, fin }); };
  q('tiamat', 'Les deux moitiés', ['gardien 2 8', 'longs 8 4', 'expeZone 2 8'], ['Le ciel, c’est ma moitié du haut. En bas, il me reste les Galeries. Va voir si elles vont bien.', 'Un trident. La dernière fois, c’est l’autre qui tenait la lance et le filet.', 'Respire un bon coup. C’est à moi, tout ça, mais je te prête.'], ['arme', 'Moitié de vague'], ['Marée montante : n..n..n', 'Onze petits monstres : n.n.n.n', 'Le ciel retombe : s...l'], 'temps', 'lame', ['Dors. Ça monte, ça descend. Tu verras, on s’y fait.', 'Tu as gagné, et je suis encore en un seul morceau. C’est nouveau.']);
  q('apophis', 'La douzième heure', ['gardiens 10 | heure 21 5', 'dormir 48', 'forgeFam lame 40'], ['Toutes les nuits, la barque passe. Toutes les nuits, je la rate de peu. Viens tenir la lampe.', 'On m’a laissé quatre lames dans le dos. J’en voudrais une par le manche.', 'Regarde bien le soleil. Après, je ferme la bouche.'], ['arme', 'La Douzième Heure'], ['Il avale : f....l', 'Nuit complète : s..s..s', 'Les anneaux : n.n.n.n'], 'nuit', 'lance', ['Il fait noir. Excuse-moi. J’avais faim.', 'Bon. Je le recrache. On recommence demain, lui et moi.']);
  q('nidhogg', 'Par la racine', ['forgeFam masse 25', 'expeZone 1 5'], ['L’arbre tient le monde. Moi, je tiens l’arbre, entre mes dents. Va voir si ça tremble, au Bois.', 'Une masse. Pour ce qui ne se mâche pas.', 'Ne marche pas sur la racine. Elle est déjà assez abîmée.'], ['arme', 'Dent de lait'], ['Il ronge : n.n.n.n', 'Sève noire : s..n', 'L’arbre penche : l'], 'englue', 'lame');
  q('fafnir', 'La part du nain', ['vendus 60', 'gardien 4 3'], ['J’étais un nain, avec un seul sac d’or. Vends, gagne, garde. Tu verras comme on grandit.', 'Une épée. La dernière est arrivée par-dessous, sans se présenter.', 'Regarde-moi dans les yeux. Pas le tas. Les yeux.'], ['arme', 'Pièce maîtresse'], ['Il recompte : n..n..n', 'Souffle d’or : f....l', 'Tout son poids : l'], 'ecailles', 'lance');
  q('azhi-dahaka', 'La montagne se vide', ['frappes 500', 'gardiens 8'], ['Mille ans à écouter des enclumes. Chaque coup serrait mes chaînes. Frappe. Je veux voir de près.', 'Une lame courbe. La tête de droite la veut droite. On ne l’écoute pas.', 'La gauche d’abord. Ensuite la droite. Ensuite, moi.'], ['arme', 'Maillon faible'], ['La gauche mord : n..n', 'La droite ment : f..n', 'Le roi : l'], 'enchaine', 'masse');
  q('hydre-de-lerne', 'Deux de plus', ['gardien 2 4', 'forgeFam jumelles 25'], ['La première dit bonjour, la deuxième a faim. Bats le gardien d’à côté, ça les occupera.', 'Deux crochets, un par tête. Les autres feront comme si elles comprenaient.', 'Vise le cou, si tu veux. Tu ne serais pas le premier.'], ['arme', 'Une de perdue'], ['Une tête : n', 'Trois têtes : n.n.n', 'Celle qui dormait : s..l'], 'releve', 'masse');
  q('mortebraise', 'Le faire-part', ['tues 9000 | heure 21 5', 'expeType sauvetage 3'], ['Les gens partent en courant, ces temps-ci. Depuis mille ans. Sauves-en trois, et demande-leur.', 'Une faux. Pour les foins. Pourquoi, tu pensais à quoi ?', 'Vise le cœur. Je ne sais plus où je l’ai mis.'], ['arme', 'La Faux des foins'], ['Froid aux os : s...n', 'Battement d’aile : n..n', 'Dernier souffle : f....l'], 'dernier', 'masse');
})(typeof window !== 'undefined' ? window : globalThis);
