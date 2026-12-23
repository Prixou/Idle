/* Les noms de guilde que propose le dé, à la fondation : 60 de plus, à la suite de ceux de guilde.js (à charger juste après lui).
   24 signes au plus, comme la saisie (J.guilde.nomPropre) ; aucun ne contient un mot qui ouvre une voie spéciale (condition « nomme » : « licorne ») : ce nom-là se trouve, il ne se tire pas au dé. */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {}), G = DATA.guilde || (DATA.guilde = {});
  G.noms = (G.noms || []).concat([
    // ---------------------------------------------------------------- pour rire
    'Les Presque Prêts', 'Vingt Mains, un Gant', 'Les Casques Trop Grands', 'La Louche et le Marteau', 'Les Amis de la Chèvre', 'La Fanfare Enrouée', 'Les Mauvais Perdants', 'Le Syndicat des Épées', 'Les Volontaires d’Office', 'La Brouette Cassée', 'Deux Chaises et Demie', 'La Meute sans Chien',
    'Le Cortège des Retards', 'Les Rois du Détour', 'Les Dormeurs du Pont', 'Le Bataillon du Goûter', 'Les Vaillants, Parfois', 'La Table à Rallonge', 'Les Bras Cassés et Fils', 'Le Clou du Spectacle', 'L’Ordre de la Marmite', 'Les Genoux Cagneux', 'Les Enrhumés', 'Les Couverts en Trop',
    // ---------------------------------------------------------------- pour de vrai
    'La Nuit des Enclumes', 'Le Dernier Feu Allumé', 'Les Veilleurs de Braise', 'Les Lampes du Retour', 'Cendre et Lumière', 'Les Noms Gravés', 'L’Heure Bleue du Fer', 'La Maison Rallumée', 'Ceux Qui Reviennent', 'Les Feux d’en Bas', 'Le Fer et la Neige', 'La Lanterne d’Avance',
    'Les Mille Premiers Pas', 'L’Aube à Coups de Masse', 'La Dernière Lieue', 'Le Métal Se Souvient', 'Les Bien Trempés', 'Les Gens du Dessous', 'Les Poings Serrés', 'Les Suivants',
    // ---------------------------------------------------------------- on ne sait pas
    'Le Treizième Lundi', 'La Moitié d’un Dragon', 'Le Ministère du Bruit', 'Personne, au Complet', 'La Porte Qui Respire', 'L’Escalier du Milieu', 'Les Cousins de la Lune', 'Le Silence Bien Ferré', 'Les Onze Secondes', 'Le Parapluie de Fer', 'La Nappe et l’Épée', 'Les Oncles de l’Orage',
    'Le Loup sous l’Évier', 'Les Gardiens de Rien', 'La Clé sous l’Enclume', 'La Cloche Fêlée',
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
