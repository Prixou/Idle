/* Interface, ce qu'une pièce porte en elle : UI.detailObjet (niveau, attributs, chatons, ensemble, signature : pour la fiche et le bilan de forge),
   et deux feuilles : « sertir » { id, i } (poser une gemme) et « retoucher » { id } (changer un attribut, donner un ensemble). Règles : src/engine/equipement.js. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, Gm = J.gemmes, Rt = J.retouche, NB = '\u00a0', RANGS = [1, 2, 3, 4, 5];
  const derniere = () => UI.etat.feuilles[UI.etat.feuilles.length - 1].params, nomAttr = (id) => UI.txt(D.attributs[id].nom), perdue = (t) => UI.enTete(t) + UI.vide('sac', 'Cette pièce n’est plus là. L’enclume, si.');
  const eclat = (sel, n = 16) => setTimeout(() => { const l = UI.app.querySelectorAll('.j-feuille:not(.sort) ' + sel), el = l[l.length - 1]; if (el) KIT.etincelles(el, { n }); }, 60);

  /* tout ce qui rend cette pièce différente de sa voisine */
  UI.detailObjet = (o, { sertir = false, ensemble = true } = {}) => { const e = UI.attributsObjet(o), c = Gm.ouvertes(UI.s) ? UI.chatons(o, sertir ? 'sertir' : '') : '', x = o.emb ? UI.signature(o) : '', p = ensemble && o.ens ? UI.ensembleTexte(o.ens, J.objet(UI.s, o.id) && UI.s.porte[o.slot] === o.id ? null : o) : ''; return e || c || x || p ? `<section class="fe-detail" data-k="detail"><p class="fe-detail__n">${UI.niveauObjet(o)}</p>${e}${c}${x}${p}</section>` : ''; };
  UI.actions.sertir = (d) => UI.ouvrir('sertir', { id: +d.id, i: +d.i || 0 }); UI.actions.retoucher = (d) => UI.ouvrir('retoucher', { id: +d.id });

  // ================================================================== sertir : un chaton choisi, toutes les gemmes dessous ; toucher une gemme la pose
  UI.feuille('sertir', {
    titre: 'Sertir', cls: 'fe-sertir',
    rendre(s, p) {
      const o = J.objet(s, p.id); if (!o) return perdue('Sertir'); const n = Gm.chatons(o), l = o.gemmes || [], aime = new Set((o.attr || []).map((a) => a.id)); p.i = Math.min(p.i || 0, n - 1);
      return `${UI.enTete('Sertir')}<div class="fe-parure"><span class="k-case" data-r="${o.q}">${UI.icoObjet(o, 48)}</span><div><b class="r-${o.q}">${UI.nomObjet(o)}</b><p class="k-petit">${n > 1 ? `${n} chatons` : 'Un chaton'} : la gemme donne un attribut à celui qui porte la pièce.</p></div></div>
        <div class="fe-chatons">${Array.from({ length: n }, (_, i) => { const g = l[i]; return `<button class="fe-chaton" data-k="c${i}" data-act="chaton" data-i="${i}" aria-pressed="${i === p.i}">${g ? UI.icoGemme(g.id, g.r, 48) : UI.ico('chaton', 48)}<span>${g ? `<b>+${Gm.valeur(g.r)}</b> ${nomAttr(D.gemmes[g.id].attr)}` : 'Vide'}</span></button>`; }).join('')}</div>
        <div class="fe-gemmes">${D.ordreGemmes.map((id) => `<div class="fe-gemmes__l" data-k="${id}"><span class="${aime.has(D.gemmes[id].attr) ? 'is-aime' : ''}">${UI.ico('attr-' + D.gemmes[id].attr, 24)}${nomAttr(D.gemmes[id].attr)}</span>${RANGS.map((r) => { const k = Gm.nb(s, id, r); return `<button class="k-case${k ? '' : ' k-case--vide'}" data-k="g${r}" data-act="poser" data-g="${id}" data-rang="${r}" data-bulle="gemme:${id}-${r}" ${k ? '' : 'disabled'} aria-label="${UI.txt(Gm.nom(id, r))}, ${k}">${UI.icoGemme(id, r, 32)}<span class="k-case__n">${k || ''}</span></button>`; }).join('')}</div>`).join('')}</div>${Gm.total(s) ? '' : `<p class="k-petit">Les gardiens en laissent, les contrats aussi.</p>`}`;
    },
    pied(s, p) {
      const o = J.objet(s, p.id); if (!o) return ''; const l = o.gemmes || [], libre = Gm.chatons(o) > l.length, taille = D.ordreGemmes.some((id) => RANGS.slice(0, 4).some((r) => Gm.nb(s, id, r) >= 3));
      return `<div class="k-ligne">${UI.btn('Au mieux', { act: 'au-mieux', off: !libre || !Gm.total(s), cls: 'k-btn--chaud k-suite', d: { muet: '' } })}${taille ? UI.btn('Tailler<small>3 pour 1</small>', { act: 'tailler-tout', ico: 'fusion', d: { muet: '' } }) : ''}${l[p.i] ? UI.btn('Retirer', { act: 'oter' }) : ''}</div>`;
    },
    actions: {
      chaton(d) { derniere().i = +d.i; },
      poser(d, el) { const p = derniere(), s = UI.s, o = J.objet(s, p.id), r = Gm.sertir(s, p.id, p.i, d.g, +d.rang); if (!UI.tente(r, el, 'equiper')) return; UI.vibre(12); eclat(`.fe-chaton[data-i="${p.i}"]`); const v = Array.from({ length: Gm.chatons(o) }, (_, i) => i).find((i) => !(o.gemmes || [])[i]); if (v != null) p.i = v; },
      'au-mieux'(d, el) { if (UI.tente(Gm.auMieux(UI.s, derniere().id), el, 'equiper')) eclat('.fe-chatons', 22); }, oter(d, el) { const p = derniere(); UI.tente(Gm.retirer(UI.s, p.id, p.i), el); },
      'tailler-tout'(d, el) { const r = Gm.fusionner(UI.s); if (UI.tente(r, el, 'reussite')) UI.avis(r.n > 1 ? `${r.n} gemmes taillées.` : 'Une gemme taillée.', 'fusion'); },
    },
  });

  // ================================================================== retoucher : un attribut contre un autre, ou un ensemble de plus
  UI.feuille('retoucher', {
    titre: 'Retoucher', cls: 'fe-retoucher', entrer(s, p) { p.i = 0; p.vers = null; p.ens = null; },
    rendre(s, p) {
      const o = J.objet(s, p.id); if (!o) return perdue('Retoucher'); const a = o.attr || [], pris = new Set(a.map((x) => x.id)), connus = J.ensembles.connus(s);
      return `${UI.enTete('Retoucher')}<div class="fe-parure"><span class="k-case" data-r="${o.q}">${UI.icoObjet(o, 48)}</span><div><b class="r-${o.q}">${UI.nomObjet(o)}</b><p class="k-petit">Un attribut change de nom, jamais de valeur. Chaque retouche coûte un peu plus que la dernière.</p></div></div>
        ${a.length ? `<h3 class="cr-titre2">Remplacer</h3><div class="fe-attrs">${a.map((x, i) => `<button class="fe-attr" data-k="a${i}" data-act="quel" data-i="${i}" aria-pressed="${!p.ens && i === p.i}">${UI.ico('attr-' + x.id, 32)}<b>+${UI.n(J.attrValeur(o, x))}</b><span>${nomAttr(x.id)}</span></button>`).join('')}</div>
        <h3 class="cr-titre2">Par</h3><div class="fe-attrs">${D.ordreAttributs.filter((id) => !pris.has(id)).map((id) => `<button class="fe-attr" data-k="${id}" data-act="vers" data-attr="${id}" data-bulle="attr:${id}" aria-pressed="${p.vers === id}">${UI.ico('attr-' + id, 32)}<span>${nomAttr(id)}</span></button>`).join('')}</div>` : ''}
        ${connus.length ? `<h3 class="cr-titre2">Ou lui donner un ensemble</h3><div class="fe-ens">${connus.map((id) => { const c = Rt.coutEnsemble(o, id), ok = J.lire(s.composants, c.zone) >= c.composants; return `<button class="k-rangee" data-k="${id}" data-act="ens" data-id="${id}" aria-pressed="${p.ens === id}" ${o.ens === id ? 'disabled' : ''}>${UI.ico('ensemble-' + id, 32)}<span><b>${UI.txt(D.ensembles[id].nom)}</b><small>${o.ens === id ? 'le sien' : UI.txt(D.ensembles[id].resume)}</small></span><em class="k-prix ${ok ? '' : 't-rouge'}">${o.ens === id ? '' : UI.ico(UI.icoMatiere('composant', c.zone), 24) + c.composants}</em></button>`; }).join('')}</div>` : ''}`;
    },
    pied(s, p) {
      const o = J.objet(s, p.id); if (!o) return ''; const e = p.ens && Rt.coutEnsemble(o, p.ens), c = e ? e.eclats : Rt.coutAttribut(o), ok = e ? J.lire(s.composants, e.zone) >= e.composants : !!p.vers;
      return UI.btn(`${e ? `Graver ${UI.txt(D.ensembles[p.ens].nom)}` : p.vers ? `${nomAttr(o.attr[p.i].id)} devient ${nomAttr(p.vers)}` : 'Choisis par quoi le remplacer'}${ok ? `<small class="${s.eclats < c ? 't-rouge' : ''}">${UI.ico('eclats', 16)}${UI.n(c)}</small>` : ''}`, { act: 'retouche', off: !ok || s.eclats < c, cls: 'k-btn--chaud k-btn--large', d: { muet: '' } });
    },
    actions: {
      quel(d) { const p = derniere(); p.i = +d.i; p.ens = null; }, vers(d) { const p = derniere(); p.vers = d.attr; p.ens = null; }, ens(d) { const p = derniere(); p.ens = p.ens === d.id ? null : d.id; p.vers = null; },
      retouche(d, el) { const p = derniere(), s = UI.s, r = p.ens ? Rt.ensemble(s, p.id, p.ens) : Rt.attribut(s, p.id, p.i, p.vers); if (!UI.tente(r, el, 'reussite')) return; UI.vibre(20); eclat(p.ens ? '.fe-ens' : `.fe-attr[data-i="${p.i}"]`, 20); p.vers = null; p.ens = null; },
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
