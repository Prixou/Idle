/* Les recrues : les Légendes, seconde série. Quatorze personnages uniques, chacun derrière une énigme. Dessin : src/gfx/recrues-legendes2.js. */
(function (root) {
  'use strict';
  const D = root.DATA;
  D.espece('reflet', { nom: 'Reflets', places: ['arme', 'armure', 'casque', 'anneau'] });
  D.espece('gros-pixel', { nom: 'Pixels', places: ['arme', 'casque', 'anneau'] });
  D.espece('bulle-bd', { nom: 'Bulles', places: ['arme', 'casque', 'anneau'] });
  D.espece('comtoise', { nom: 'Comtoises', places: ['arme', 'casque', 'anneau'] });
  D.espece('vague', { nom: 'Vagues', places: ['arme', 'anneau'] });
  D.espece('lune-assise', { nom: 'Lunes', places: ['arme', 'casque', 'anneau'] });
  D.recruter('legendes', 'Légendes', [
    { id: 'nali', nom: 'Nali', titre: 'L’autre Ilan, vu de face', e: 'reflet', p: 'neige|hAzur|minuit|turquoise|lune', r: 4, role: 'embuscade', fam: 'lame', z: 3, t: ['coquet', 'brasdroit', 'mysterieux'], dit: 'Je suis toi, en mieux coiffé. Et pourtant, c’est toi qu’on appelle en premier.', merci: 'Pour moi d’abord ? Avant toi ? Répète. Je veux le revoir.', v: { enigme: 'Il copie tes gestes depuis toujours. Fais trente pièces sans une faute : il voudra signer.', si: [['sansFaute', 30]] } },
    { id: 'un-sur-un', nom: 'Un-sur-Un', titre: 'Plein d’une seule couleur', e: 'gros-pixel', p: 'rose|rouge|citrouille|ciel|feuRose', r: 4, role: 'bouclier', fam: 'lame', z: 6, t: ['sansfacon', 'tetu', 'solitaire'], dit: 'Vous avez du relief. Moi, j’ai de la définition. La mienne tient en un mot.', merci: 'C’est plus fin que moi. Je vous pardonne.', v: { enigme: 'x', si: [['forge', 4000]] } },
    { id: 'phylactere', nom: 'Philomène Actère', titre: 'Cherche quelqu’un qui parle', e: 'bulle-bd', p: 'neige|rouge|citron|ciel|lune', f: 1, r: 4, role: 'soin', fam: 'jumelles', z: 1, t: ['bavard', 'gregaire', 'voyageur'], dit: '…', merci: '♥', v: { enigme: 'x', si: [['jours', 4]] } },
    { id: 'minuit-moins-cinq', nom: 'Minuit Moins Cinq', titre: 'Comtoise de garde', e: 'comtoise', p: 'chataigne|brique|rouge|citron|feuOr', f: 1, r: 4, role: 'rune', fam: 'masse', z: 4, t: ['noctambule', 'fidele', 'prudent'], dit: 'Il est minuit moins cinq. Non ? Attendez. Ça va venir.', merci: 'x', v: { enigme: 'x', si: [['heure', 23, 0], ['jours', 14]] } },
    { id: 'derniere-vague', nom: 'Marée', titre: 'La Dernière Vague', e: 'vague', p: 'ocean|roi|neige|corail|feuGlace', f: 1, r: 4, role: 'seisme', fam: 'lance', z: 2, t: ['tetu', 'dormeur', 'glaneur'], dit: 'x', merci: 'x', v: { enigme: 'x', si: [['expeZone', 2, 25]] } },
    { id: 'lune-en-visite', nom: 'Dame Quartier', titre: 'La Lune, en visite', e: 'lune-assise', p: 'neige|lavande|miel|violette|lune', f: 1, r: 4, role: 'soin', fam: 'lance', z: 5, t: ['noctambule', 'mysterieux', 'pedagogue'], dit: 'x', merci: 'x', v: { enigme: 'x', si: [['lune']] } },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
