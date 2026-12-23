/* Les journaux de voyage : des bouts de phrases que J.missions.journal assemble selon l'équipe, le lieu et l'issue.
   Mots remplacés : {a} et {b} : deux membres ; {il} {Il} {lui} {e} : pronom et accord de {a} ({il2} {Il2} {lui2} {e2} pour {b}) ; {lieu} : la zone ; {arme} : l'arme de {a}, avec son article ; {n} : un nombre. */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {});
  DATA.voyages = {
    lieu: { 0: [], 1: [], 2: [], 3: [], 4: [], 5: [], 6: [] }, // l'arrivée, par zone (6 : le Puits)
    type: { recolte: [], filon: [], escorte: [], noyaux: [], fouille: [], sauvetage: [], contrebande: [], reconnaissance: [], siege: [], titan: [] }, // ce qui s'est passé
    role: { bouclier: [], seisme: [], embuscade: [], soin: [], mecenat: [], rune: [] }, // {a} tient ce rôle
    trait: {}, // clé d'un trait → phrases ; {a} a ce trait
    espece: {}, // clé d'une espèce, ou « g:groupe » → phrases ; {a} en est
    duo: [], seul: [], // {a} et {b} ; {a} parti tout seul
    echec: [], reussite: [], grande: [], // la chute
    rencontre: [], trouvaille: [], niveau: [], vecu: [], // en plus, quand il y a lieu ; niveau et vecu : {a}
  };
})(typeof window !== 'undefined' ? window : globalThis);
