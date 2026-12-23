/* L'Appel : ses chances, ses garanties, ce qui donne des oboles, et les bannières de la semaine. Contrat : docs/GUILDE.md, section 12.
   Une obole, un appel. Les oboles se gagnent en jouant, et seulement en jouant : rien ici ne s'achète avec de l'argent. */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {});
  const A = (DATA.appel = {
    chances: [39.2, 32, 18, 7, 3, 0.8],              // sur 100, par rareté, à chaque appel
    garantie: { unique: 10, legendaire: 50, premiere: 20, divin: 150, premierDivin: 60 }, // au plus tard au dixième appel, un Unique ou mieux ; au cinquantième, un Légendaire ou mieux (au vingtième pour le tout premier) ; au cent cinquantième, un Divin (au soixantième pour le tout premier)
    vedette: 0.5,                                    // un Divin, un Légendaire ou un Unique sur deux est à l'honneur ; après un autre, le suivant l'est à coup sûr
    nouveau: 3,                                      // à rareté égale, quelqu'un que l'on n'a pas encore vient trois fois plus souvent
    lot: 10,                                         // le grand appel
    membres: 3,                                      // il s'ouvre avec le troisième nom de la guilde
    bienvenue: [10, 2, 30],                          // oboles offertes à l'ouverture : tant, plus tant par niveau de guilde déjà gagné, au plus tant
    grave: { force: 0.06, max: 5, lauriers: [1, 2, 3, 5, 10, 25] }, // un double regrave le nom : +6 % de force, cinq fois au plus ; ensuite, des lauriers
    lauriers: { appel: 1, prix: 60, prixDivin: 150 }, // un par appel ; soixante : la quête du héros de son choix, ou un Unique ; cent cinquante : celle d'un dieu
    echange: { eclats: 60, zone: 40, parJour: 3 },   // éclats pour une obole (et tant de plus par zone ouverte), et combien par jour
    gains: { jour: 3, expedition: 1, expeditions: 8, titan: 3, siege: 3, boss: 2, niveau: 1, titre: 1, duel: 1, groupe: [2, 8], legende: [5, 12] }, // legende : une quête de légende gagnée, d'un Légendaire, d'un Divin ; expedition : une obole toutes les huit réussies ; boss, duel : seulement au-delà de ce que l'on avait déjà fait dans une autre vie ; groupe : à moitié, puis complet
    raisons: { contrat: 'un contrat rempli', bienvenue: 'pour allumer le premier feu', jour: 'le cadeau du jour', expedition: 'des équipes bien rentrées', titan: 'un Fléau est tombé', siege: 'un siège gagné', boss: 'un boss vaincu', niveau: 'la guilde grandit', titre: 'un nouveau titre', duel: 'un rival battu', groupe: 'un groupe du Registre', legende: 'une légende conquise', echange: 'contre des éclats' },
  });
  /* trois bannières à la fois, changées le lundi ; toutes reviennent. heros : ceux qui sont à l'honneur, les Divins, les Légendaires, puis les Uniques */
  A.bannieres = {
    dieux: [
      { id: 'sommet', nom: 'Le Sommet', texte: 'La famille la plus puissante du monde. Ne t’assieds pas entre eux.', heros: ['zeus', 'hera', 'athena', 'hermes', 'apollon', 'artemis'] },
      { id: 'titans', nom: 'Les Titans', texte: 'Ils étaient là avant tout le monde. Ils le rappellent souvent.', heros: ['cronos', 'atlas', 'hyperion', 'rhea', 'themis', 'gaia', 'promethee'] },
      { id: 'profondeurs', nom: 'Les Profondeurs', texte: 'Sous la mer, sous la terre, sous la nuit. Prends une lampe.', heros: ['poseidon', 'hades', 'persephone', 'nyx', 'ocean'] },
      { id: 'asgard', nom: 'Ceux du Nord', texte: 'Un œil, un marteau, deux chats, et un suspect.', heros: ['odin', 'thor', 'loki', 'freyja'] },
      { id: 'banquet', nom: 'Le banquet des dieux', texte: 'On te garde une chaise. Compte tes doigts avant, et après.', heros: ['dionysos', 'demeter', 'hestia', 'hephaistos', 'aphrodite', 'ares', 'pan'] },
      { id: 'soleils', nom: 'Du Nil au grand soleil', texte: 'Un bélier, un chacal, une chatte, un faucon, un serpent. Ils se tiennent très droit.', heros: ['ra', 'anubis', 'bastet', 'horus', 'quetzalcoatl'] },
    ],
    grece: [
      { id: 'troie', nom: 'Devant Troie', texte: 'Dix ans de siège. Ils n’ont toujours pas défait leurs valises.', heros: ['achille', 'hector-de-troie', 'penthesilee', 'ulysse', 'ajax', 'cassandre', 'enee'] },
      { id: 'argo', nom: 'Le navire Argo', texte: 'Cinquante rameurs, un seul oreiller. Ils cherchent une toison, et une auberge.', heros: ['jason', 'medee', 'heracles', 'atalante', 'orphee', 'castor', 'polypheme', 'midas'] },
      { id: 'labyrinthe', nom: 'Le Labyrinthe', texte: 'Suis le fil. Si tu trouves le fil.', heros: ['thesee', 'asterion', 'dedale', 'talos', 'ariane', 'icare'] },
      { id: 'enfers', nom: 'Les Enfers', texte: 'On y descend facilement. Eux, ils sont remontés.', heros: ['cerbere', 'orphee', 'psyche', 'charon', 'sisyphe'] },
      { id: 'monstres', nom: 'Monstres et merveilles', texte: 'Ils ne mordent pas. Presque aucun ne mord.', heros: ['meduse', 'persee', 'bellerophon', 'argos', 'polypheme', 'galatee', 'daphne'] },
      { id: 'thebes', nom: 'Les murs de Thèbes', texte: 'Sept portes, une énigme, et beaucoup de repas de famille compliqués.', heros: ['sphinge', 'arachne', 'pandore', 'oedipe', 'cadmos', 'midas'] },
      { id: 'ithaque', nom: 'Le retour à Ithaque', texte: 'Vingt ans pour rentrer. Le chien, lui, a remué la queue tout de suite.', heros: ['ulysse', 'circe', 'chiron', 'penelope', 'polypheme'] },
    ],
    monde: [
      { id: 'nord', nom: 'Le Grand Nord', texte: 'Il fait nuit six mois. On a le temps de forger, et d’en faire des chansons.', heros: ['sigurd', 'brynhild', 'volund', 'vainamoinen', 'vassilissa'] },
      { id: 'palais', nom: 'Palais et déserts', texte: 'Des rois, un ami, un lion ou deux. Le sable s’est mis partout.', heros: ['gilgamesh', 'enkidou', 'roustam', 'soundiata', 'karna'] },
      { id: 'orient', nom: 'Du côté du Levant', texte: 'Un nuage, un char, une pêche. Ils sont venus par trois routes.', heros: ['mulan', 'wukong', 'momotaro', 'gildong', 'karna'] },
      { id: 'iles', nom: 'Îles et grandes histoires', texte: 'L’un a pêché une île. L’autre a gagné toutes les histoires, en trichant.', heros: ['maui', 'hunahpu', 'anansi', 'arthur', 'cuchulainn'] },
    ],
    dragons: [
      { id: 'ecailles-noires', nom: 'Écailles noires', texte: 'Ils gardaient des trésors, des gouffres, la fin du monde. Il leur faut un toit plus haut.', heros: ['tiamat', 'apophis', 'nidhogg', 'fafnir', 'azhi-dahaka', 'hydre-de-lerne', 'mortebraise', 'grande-barde'] },
      { id: 'ecailles-claires', nom: 'Écailles claires', texte: 'La mer, la lune, le verre, un cerisier. Ils brillent, et ils prennent de la place.', heros: ['ryujin', 'yinglong', 'vouivre', 'dragon-rouge', 'nacrelune', 'maitre-vitrail', 'vieux-printemps', 'dernier-lampion'] },
      { id: 'couvee', nom: 'La grande couvée', texte: 'Une armure vide, un volcan qui dort, un rouleau d’encre. Ne réveille que les gentils.', heros: ['mortebraise', 'nacrelune', 'grande-barde', 'pouzzolane', 'soeur-vigile', 'dernier-lampion', 'mille-ratures', 'qilin'] },
    ],
    ombres: [
      { id: 'garde-noire', nom: 'La garde noire', texte: 'Ils sont tombés, puis ils se sont relevés. Ils n’en parlent pas.', heros: ['ombre-corvin', 'ombre-grenat', 'ombre-minuit', 'ombre-scarane', 'ombre-airain', 'ombre-obseque'] },
      { id: 'grands-fauves', nom: 'Les grands fauves', texte: 'Un dragon, une avalanche, une montagne. Prévois de la place.', heros: ['ombre-ignarok', 'ombre-haldor', 'ombre-urgal', 'ombre-menhir', 'ombre-malvar'] },
      { id: 'sans-un-bruit', nom: 'Sans un bruit', texte: 'Le froid, le poison, la nuit. Tu ne les entendras pas entrer.', heros: ['ombre-corvin', 'ombre-belladone', 'ombre-verglas', 'ombre-obseque', 'ombre-minuit'] },
    ],
  };
  A.genres = { dieux: 'Dieux et Titans', dragons: 'Dragons', ombres: 'Compagnie des Ombres', grece: 'Héros grecs', monde: 'Autour du monde' };
  const lisse = (o) => { for (const k in o) if (typeof o[k] === 'string') o[k] = o[k].replace(/ ([!?:;»%])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); else if (o[k] && typeof o[k] === 'object') lisse(o[k]); }; lisse(A);
})(typeof window !== 'undefined' ? window : globalThis);
