/* Les contrats d'armement : trois lots de pièces par jour, pour des gens qui ne sont pas difficiles sur la beauté, mais qui en veulent beaucoup. Règles : src/engine/contrats.js.
   Trois tailles : petit (des pièces simples), moyen, grand (de belles pièces). qui : le client ; dit : ce qu'il raconte ; veut : [emplacement, « tout », « petite » (une des six petites pièces) ou « arme:famille »]. */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {});
  const c = (id, taille, qui, dit, veut) => ({ id, taille, qui, dit, veut });
  DATA.contrats = [
    c('garde-porte', 0, 'La garde de la Porte sud', 'Douze gardes, quatre casques. On se les prête. Il y a des poux.', 'casque'),
    c('recrues', 0, 'Le sergent recruteur', 'Des gamins de seize ans et des râteaux. Donne-leur autre chose que des râteaux.', 'arme'),
    c('mineurs', 0, 'Les mineurs du puits trois', 'Le plafond tousse. On voudrait être habillés quand il éternuera.', 'tout'),
    c('troupe', 0, 'Une troupe de théâtre', 'C’est pour une bataille au troisième acte. Que ça brille de loin.', 'tout'),
    c('caravane', 0, 'La caravane du sel', 'Les brigands comptent les lames avant d’attaquer. On veut qu’ils comptent longtemps.', 'arme'),
    c('orphelinat', 0, 'Les sœurs du Pont', 'Trente enfants, l’hiver, pas de chaussures. Le métal fera l’affaire.', 'petite'),
    c('veilleurs', 0, 'Les veilleurs de nuit', 'On voit mal, on entend mal, on court mal. Alors on veut du solide.', 'armure'),
    c('mariage', 0, 'Un père pressé', 'Il me faut des anneaux. Plusieurs. Ma fille hésite encore.', 'anneau'),
    c('milice', 1, 'La milice de Vaur', 'Les ruines ont recommencé à marcher. Nous, on aimerait arrêter de reculer.', 'tout'),
    c('archers', 1, 'Les anciens archers', 'Plus de flèches. On va devoir s’approcher. Ça ne plaît à personne.', 'arme'),
    c('phare', 1, 'La gardienne du phare', 'Quelque chose monte l’escalier, chaque nuit, une marche de plus.', 'armure'),
    c('pelerins', 1, 'Des pèlerins', 'La route est sainte. Ceux qui l’habitent, beaucoup moins.', 'petite'),
    c('chasseurs', 1, 'La battue du bois', 'Il y a une meute. Il y avait sept chasseurs. Il en reste quatre, et ils sont vexés.', 'arme'),
    c('escorte', 1, 'L’escorte du percepteur', 'Tout le monde veut lui jeter des pierres. Nous aussi, mais on est payés.', 'casque'),
    c('duellistes', 1, 'L’école de duel', 'Nos élèves cassent une lame par semaine. Certains, sur le professeur.', 'arme'),
    c('fossoyeurs', 1, 'Les fossoyeurs', 'D’habitude, les clients ne ressortent pas. D’habitude.', 'tout'),
    c('capitaine', 2, 'Une capitaine sans navire', 'Je reprends mon bateau samedi. Il me faut du beau : on se connaît, lui et moi.', 'tout'),
    c('ordre', 2, 'Le dernier ordre de chevalerie', 'Nous sommes trois. Nous avions dit que nous serions trois cents. Il faut faire illusion.', 'armure'),
    c('ambassade', 2, 'L’ambassade du Nord', 'Un cadeau pour un roi qui collectionne. Le précédent cadeau n’est pas revenu.', 'arme'),
    c('ossuaire', 2, 'Les gardiens de l’ossuaire', 'La porte tient encore. Nous voulons être prêts le jour où elle s’ouvrira poliment.', 'tout'),
    c('voyante', 2, 'Une voyante', 'J’ai vu qui viendrait les chercher. Fais-les belles. Vraiment.', 'anneau'),
    c('dragonniers', 2, 'Les derniers dragonniers', 'Nos bêtes sont vieilles, nos armures aussi. On vole quand même jeudi.', 'petite'),
    c('nuit-noire', 2, 'Quelqu’un, sous une capuche', 'Pas de nom. Pas de question. Et qu’elles ne fassent pas de bruit.', 'arme'),
    c('forteresse', 2, 'Les survivants de la Forteresse', 'On y retourne. On a oublié quelqu’un.', 'tout'),
  ];
  DATA.regles.contrats = {
    nb: 3, n: [4, 3, 2], q: [0, 1, 2], metal: 1,                    // pièces demandées et qualité au moins, par taille ; un métal de retard sur le tien, au plus
    gains: [{ eclats: 6, gemmes: 1 }, { eclats: 14, gemmes: 1, composants: 12 }, { eclats: 30, gemmes: 2, noyaux: 1, obole: 1 }], // éclats × (1 + métal)
    prime: { gemme: 2, obole: 1, ardent: 1 },                       // les trois du jour remplis : une gemme déjà taillée, une obole, un lingot ardent
  };
})(typeof window !== 'undefined' ? window : globalThis);
