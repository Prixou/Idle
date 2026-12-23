/* Les recrues : trop de pattes, trop d'yeux. Insectes, araignées, serpents, yeux et fantômes (dessins : src/gfx/recrues-etranges.js). */
(function (root) {
  'use strict';
  const D = root.DATA;
  D.espece('insecte', { nom: 'Insectes', places: ['arme', 'armure', 'casque', 'anneau'] });
  D.espece('araignee', { nom: 'Araignées', places: ['arme', 'arme', 'armure', 'casque'] });
  D.espece('serpent', { nom: 'Serpents', places: ['arme', 'armure', 'casque', 'anneau'] });
  D.espece('oeil', { nom: 'Yeux et méduses', places: ['arme', 'armure', 'anneau'] });
  D.espece('fantome', { nom: 'Fantômes', places: ['arme', 'casque', 'anneau'] });
  D.recruter('etranges', 'Trop de pattes, trop d’yeux', [
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
