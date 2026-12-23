/* Les Dragons des merveilles, leurs textes : le trait que chacun est seul à porter, trois phrases de voyage par trait, et ce que demandent les Légendaires et les Divins avant d'entrer.
   À charger après guilde.js, voyages.js et quetes.js. Fiches : src/data/recrues-dragons2.js. */
(function (root) {
  'use strict';
  const D = root.DATA, T = D.guilde.traits, V = D.voyages, L = D.quetes.legendes;
  const lisse = (o) => { for (const k in o) if (typeof o[k] === 'string') { if (k !== 'si') o[k] = o[k].replace(/ ([!?;»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); } else if (o[k] && typeof o[k] === 'object' && k !== 'si' && k !== 'coups') lisse(o[k]); return o; };

  // ------------------------------------------------------------------ les traits
  Object.assign(T, lisse({
    'flux-et-reflux': { signe: 1, nom: 'Flux et reflux', texte: '+25 % de force, et +15 % de composants. Se repose deux fois plus vite.', force: 0.25, butin: 0.15, repos: 0.5 },
    'fait-pleuvoir': { signe: 1, nom: 'Fait pleuvoir', texte: '+14 % de force pour toute l’équipe, et +50 % à la récolte.', equipe: 0.14, mission: { recolte: 0.5 } },
    'ne-regarde-pas-la-pierre': { signe: 1, nom: 'Ne regarde pas la pierre', texte: '+35 % d’or rapporté, et +30 % de chances de trouver un noyau.', or: 0.35, noyau: 0.3 },
    'la-tour-tombe': { signe: 1, nom: 'La tour tombe', texte: '+12 % de force, et +50 % dans les sièges.', force: 0.12, mission: { siege: 0.5 } },
    'un-croissant-par-nuit': { signe: 1, nom: 'Un croissant par nuit', texte: '+35 % de force au départ entre 20 h et 6 h. Toute l’équipe se repose 20 % plus vite.', nuit: 0.35, reposEquipe: 0.2 },
    'toutes-les-couleurs': { signe: 1, nom: 'Toutes les couleurs', texte: '+9 % de force par pièce Épique ou mieux, et +6 points de chances de grande réussite.', belles: 0.09, grande: 0.06 },
    'mille-printemps': { signe: 1, nom: 'Mille printemps', texte: '+40 % de force pour un voyage de huit heures ou plus, et +12 % de composants.', long: 0.4, butin: 0.12 },
  }));

  // ------------------------------------------------------------------ les voyages : {a} ne suit jamais « de », « que » ni « à »
  Object.assign(V.trait, lisse({
    'flux-et-reflux': [
      'Une rivière coupait la route. {a} a levé une main. La rivière s’est excusée.',
      '{a} a fait monter la mer pour passer le mur. On a cherché une demi-heure où la ranger.',
      'Au bivouac, {a} a posé ses deux joyaux. La soupe a débordé, puis s’est vidée, puis a débordé.',
    ],
    'fait-pleuvoir': [
      '{a} a battu des ailes une fois. Il a plu sur nous, sur le monstre, et sur le pique-nique.',
      'Le champ était sec. {a} est passé au-dessus. On a fini le chemin en barque.',
      'Le monstre crachait du feu. {a} a regardé un nuage. Le nuage a compris.',
    ],
    'ne-regarde-pas-la-pierre': [
      '{a} éclairait la route avec sa pierre. Trois voleurs ont suivi. On a leurs bottes.',
      '{a} s’est baignée. On a monté la garde, de dos, une heure. Rien vu. Vraiment rien.',
      'Quelqu’un a demandé si la pierre était vraie. {a} a posé la même question sur ses dents.',
    ],
    'la-tour-tombe': [
      '{a} s’est couché au pied du mur pour une sieste. À son réveil, il n’y avait plus de mur.',
      'Devant l’auberge, un drapeau. Dessus, {a}. « Le nez n’est pas ressemblant », a-t-il dit.',
      '{a} a levé une patte. Le monstre a attendu qu’elle retombe. Il n’aurait pas dû.',
    ],
    'un-croissant-par-nuit': [
      'Nuit sans lune. {a} a desserré un anneau, juste un peu. On y a vu jusqu’au col.',
      'Les loups ont hurlé vers {a} toute la nuit. Elle a trouvé ça très bien chanté.',
      '{a} a dormi en rond. Au matin, la marée était montée dans la gourde.',
    ],
    'toutes-les-couleurs': [
      'Le soleil a traversé {a}. Le monstre est devenu bleu, puis rouge, puis très hésitant.',
      '{a} a perdu un carreau dans la bataille. On a tout arrêté pour chercher le vert.',
      'Au village, on a pris {a} pour une église. Il a béni deux vaches, par politesse.',
    ],
    'mille-printemps': [
      '{a} marche lentement. Derrière, l’herbe pousse. Devant, le monstre a le temps d’avoir peur.',
      'On a dormi sous {a}. Au réveil, on avait des pétales partout, et un nid.',
      'Une branche cassée en route. {a} l’a plantée sans rien dire. Au retour, elle avait des fleurs.',
    ],
  }));
  if (V.espece) V.espece['g:dragons-fees'] = lisse([
    'Un enfant a demandé si {a} crachait du feu. « Pas à table », a répondu quelqu’un.',
    '{a} prend de la place au bivouac. Mais personne n’a froid, et personne n’approche.',
    'Au péage du pont, on a compté {a} pour quatre chevaux. Il y a eu débat, puis silence.',
  ]);

  // ------------------------------------------------------------------ les quêtes de légende
  const q = (id, n, si, dit, piece, coups, regle, faille, fin) => { L[id] = lisse({ n, si: [].concat(si), dit, piece, coups, regle, faille, fin }); };
  // les Divins : trois épreuves
  q('ryujin', 'L’hameçon perdu', ['expeZone 2 8', 'longs 12 3', 'parades 60'], ['Un pêcheur a perdu son hameçon chez moi. On fouille les poissons un par un. Viens aider.', 'Un anneau, à la taille d’une griffe. Pour les perles, je fournis.', 'Je lève la main gauche, la mer monte. Devine, pour la droite.'], ['anneau', 'Joyau du reflux'], ['Le flux : n..n..n', 'Le reflux : l.....l', 'Grande marée : s...l'], 'change', '', ['La mer s’est retirée. Toi avec.', 'Viens dîner au palais. Trois jours. Enfin, trois cents ans.']);
  q('yinglong', 'Faire venir la pluie', ['expeType recolte 10', 'pioche 5000', 'gardiens 15'], ['La terre a soif. Creuse-lui un lit, je m’occupe du fleuve.', 'Une armure qui ne craint pas l’eau. Elle ne verra que ça.', 'J’ai battu un géant à tête de bronze, sous l’orage. J’avais apporté l’orage.'], ['armure', 'Plastron d’averse'], ['Averse : n.n.n.n', 'Coup de queue : l...l', 'Le fleuve passe : n..n..n'], 'englue', 'jumelles', ['Tu es trempé. C’est pour ton bien.', 'Parfait. Il fera beau demain. J’ai fini ma journée.']);
  // les Légendaires
  q('vouivre', 'L’heure du bain', ['tues 8000 | heure 21 5', 'forgeSlot anneau 20'], ['La nuit, je pose ma pierre et je me baigne. Monte la garde. De dos.', 'Un anneau. Pas pour remplacer la pierre. Pour lui tenir compagnie.', 'On a voulu me la voler vingt fois. Compte les bottes, sur la berge.'], ['anneau', 'Goutte de berge'], ['La pierre luit : s..n', 'Coup de queue : l', 'Elle se déroule : n.n.n'], 'vole', 'lame');
  q('dragon-rouge', 'La tour qui tombe', ['pioche 2200', 'gardiens 8 | arme lame'], ['Un roi bâtissait sur mon toit. La tour tombait chaque nuit. Creuse, tu verras pourquoi.', 'Une épée. Grande. Qu’on la voie bien, sur le drapeau.', 'Le blanc a perdu. Le suivant aussi. Je ne me vante pas : c’est brodé.'], ['arme', 'Croc de colline'], ['Patte levée : n....n', 'Souffle rouge : l....l', 'La tour tombe : l'], 'colere', 'jumelles');
  q('nacrelune', 'Rendre la lune', ['dormir 24', 'frappes 250 | heure 20 4'], ['Dors. Elle se lève mieux quand personne ne la surveille.', 'Deux croissants. Avec un seul, on me demande toujours où est l’autre.', 'Tu viens la reprendre ? Elle est bien, ici. Demande-lui.'], ['arme', 'Les Deux Quartiers'], ['Premier quartier : n..n', 'Pleine lune : l', 'Nouvelle lune : s....s'], 'nuit', 'lance');
  q('maitre-vitrail', 'Il manque un bleu', ['fondus 50', 'forgeQ 2 20 | heure 5 12'], ['Il me manque un bleu. Fonds, refonds, et travaille le matin : le soir ment.', 'Une armure claire. Avec un chevalier gravé, en bas à gauche. Petit.', 'Attention, c’est fragile. Je parle de toi.'], ['armure', 'Rosace de poche'], ['Le rouge : n', 'Le bleu : n..n', 'Tout le soleil : l....l'], 'garde', 'masse');
  q('vieux-printemps', 'Trois jours de patience', ['expeType recolte 5', 'jours 3'], ['Sème, puis attends trois jours. J’attends depuis trois cents ans. C’est très agréable.', 'Une masse, en racine. Ne coupe rien. Demande-lui, elle viendra.', 'Je ne frappe pas. Je tombe, très lentement, sur quelqu’un.'], ['arme', 'Racine de mars'], ['Pluie de pétales : n.n.n.n', 'Vieille branche : l', 'La sève monte : n....n'], 'releve', 'lame');
})(typeof window !== 'undefined' ? window : globalThis);
