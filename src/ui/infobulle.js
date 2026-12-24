/* Interface, infobulle : passer la souris sur une pièce, un attribut, un pouvoir ou une gemme la raconte à côté, comme dans un grand jeu de rôle.
   Un élément qui en veut une porte data-bulle="genre:nom" ; chaque genre sait se raconter dans UI.bulles. Au doigt, rien : toucher ouvre la fiche. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, doc = root.document, NB = '\u00a0';

  // ================================================================== ce qu'une pièce a de particulier : partagé avec la fiche
  /* l'attribut, avec son signe et sa couleur */
  UI.attribut = (id, v, cls = '') => `<li class="k-attr ${cls}">${UI.ico('attr-' + id, 24)}<b>+${UI.n(v)}</b><span>${UI.txt(D.attributs[id].nom)}</span></li>`;
  UI.texteAttribut = (id, n) => UI.txt(D.attributs[id].texte, Object.fromEntries(Object.entries(D.attributs[id].effet).map(([k, v]) => [k, UI.dec(v * n, 1)])));
  UI.attributsObjet = (o) => (o.attr && o.attr.length ? `<ul class="k-attrs">${o.attr.map((a) => UI.attribut(a.id, J.attrValeur(o, a), a.r >= 1.15 ? 'is-haut' : '')).join('')}</ul>` : '');
  UI.icoGemme = (id, r, px = 24) => UI.ico(`gemme-${id}-${r - 1}`, px);
  /* les chatons : la gemme et ce qu'elle donne, ou un creux. act : chaque chaton devient un bouton */
  UI.chatons = (o, act) => {
    const n = J.gemmes.chatons(o); if (!n) return ''; const l = o.gemmes || [];
    return `<ul class="k-chatons">${Array.from({ length: n }, (_, i) => { const g = l[i], t = act ? 'button' : 'span', c = g ? `${UI.icoGemme(g.id, g.r, 32)}<b>+${J.gemmes.valeur(g.r)}</b><small>${UI.txt(D.attributs[D.gemmes[g.id].attr].nom)}</small>` : `${UI.ico('chaton', 32)}<small>Chaton vide</small>`; return `<li data-k="c${i}"><${t} class="k-chaton${g ? '' : ' is-vide'}"${act ? ` data-act="${act}" data-id="${o.id}" data-i="${i}"` : ''}>${c}</${t}></li>`; }).join('')}</ul>`;
  };
  const porteesDe = (s) => D.corps.map((k) => J.objet(s, s.porte[k])).filter(Boolean);
  /* un ensemble : ses paliers, allumés selon ce que le héros porte. avec : une pièce qu'on imagine portée */
  UI.ensembleTexte = (id, avec, o = {}) => {
    const s = UI.s, e = D.ensembles[id], l = porteesDe(s).filter((x) => !avec || x.slot !== avec.slot).concat(avec || []), n = l.filter((x) => x.ens === id).length;
    return `<div class="k-ensemble" data-k="ens-${id}"><h4>${UI.ico('ensemble-' + id, 24)}<span>${UI.txt(e.nom)}</span><b>${n}/6</b></h4>${o.pieces ? `<ul class="k-ensemble__p">${D.corps.filter((k) => J.forge.ouvert(s, k)).map((k) => `<li class="${l.some((x) => x.slot === k && x.ens === id) ? 'is-la' : ''}">${UI.txt(D.emplacements[k].nom)}</li>`).join('')}</ul>` : ''}<ul>${e.bonus.map((b) => `<li class="${n >= b.n ? 'is-actif' : ''}"><b>${b.n}</b><span>${UI.txt(b.texte)}</span></li>`).join('')}</ul></div>`;
  };
  /* la frappe signature d'une arme emblématique */
  UI.signature = (o) => { const e = D.emblemes[o.emb], n = J.creuset.tous(o); return `<div class="k-signature"><h4>${UI.ico('ferveur', 24)}<span>${UI.txt(e.sig.nom)}</span><b>tous les ${n} coups</b></h4><p>${UI.txt(e.dit)}</p><p class="k-signature__p">${UI.txt(e.texte)}</p></div>`; };
  UI.niveauObjet = (o) => `<span class="k-ilvl">Niveau d’objet <b>${J.niveauObjet(o)}</b></span>`;
  UI.genreObjet = (o) => `${o.slot === 'arme' ? UI.txt(D.familles[o.famille].nom) : UI.txt(D.emplacements[o.slot].nom)} · ${UI.txt(J.metal(o.t).nom)}`;

  // ================================================================== à quoi sert-elle ?
  const PHRASE = {
    portee: () => ['porter', 'Portée par Ilan.'], embleme: () => ['arsenal', 'Unique au monde. Elle se nourrit au Creuset.'], porter: (u) => ['hausse', `Mieux que la tienne : +${UI.dec(u.gain * 100, u.gain < 0.1 ? 1 : 0)}${NB}% de puissance.`],
    commande: (u) => ['commande', `${UI.nomGens(u.client)} l’a commandée.`], contrat: (u) => ['contrat', `Contrat : ${UI.txt(J.contrats.def(u.contrat.id).qui)}.`],
    recette: (u) => ['arsenal', `Peut servir à forger ${UI.txt(D.emblemes[u.id].nom)}.`], fusion: (u) => ['fusion', `Fusion : ${u.a} sur ${u.n} pièces pareilles.`], nourrir: (u) => ['essence', `Nourrit une arme emblématique : ${UI.n(u.essence)} d’essence.`],
  };
  UI.usages = (o, n = 3) => { const l = J.creuset.usages(UI.s, o).slice(0, n); return l.length ? `<ul class="k-usages">${l.map((u) => { const [ico, t] = PHRASE[u.type](u); return `<li data-k="${u.type}">${UI.ico(ico, 16)}<span>${t}</span></li>`; }).join('')}</ul>` : ''; };

  // ================================================================== les bulles
  const B = (UI.bulles = {
    objet(id) {
      const s = UI.s, o = J.objet(s, +id); if (!o) return ''; const e = D.emplacements[o.slot], porte = s.porte[o.slot] === o.id, an = J.objet(s, s.porte[o.slot]), v = J.stat(s, porte ? o : Object.assign({}, o, { plus: J.renfortTransmis(an, o) })), ec = porte ? 0 : Math.round(v - (an ? J.stat(s, an) : 0)), a = porte ? null : J.apercu(s, o).puissance;
      return `<header class="r-${o.q}">${UI.icoObjet(o, 48)}<div><h3>${UI.nomObjet(o)}${o.plus ? ` <b class="t-or">+${o.plus}</b>` : ''}</h3>${UI.niveauObjet(o)}</div></header><p class="ib-genre"><span>${UI.genreObjet(o)}</span><b class="r-${o.q}">${UI.txt(UI.genreQ(o))}</b></p>
        <p class="ib-stat"><b>${UI.n(v)}</b> ${{ atk: 'd’attaque', def: 'de défense', pv: 'de vie' }[e.stat]}${ec ? UI.ecart(ec) : ''}</p>${UI.attributsObjet(o)}${UI.chatons(o)}
        ${(o.runes || []).map((r) => `<p class="ib-vert">${UI.txt(D.runes[r.id].nom)} ${'I'.repeat(r.rang)} : ${UI.texteRune(r)}</p>`).join('')}${o.don ? `<p class="ib-vert"><b>${UI.txt(D.dons[o.don].nom)}</b> : ${UI.txt(D.dons[o.don].texte)}</p>` : ''}${o.emb ? UI.signature(o) : ''}${o.ens ? UI.ensembleTexte(o.ens, porte ? null : o) : ''}
        ${a ? `<p class="ib-puissance">Puissance ${UI.ecart(Math.round(a[1] - a[0]))}</p>` : ''}${UI.usages(o)}<footer>${porte ? 'Clic : ouvrir' : `Clic : ouvrir · Clic droit : ${o.verrou ? 'libérer' : 'porter'}`}</footer>`;
    },
    creux(slot) { const e = D.emplacements[slot], s = UI.s, ouvert = J.forge.ouvert(s, slot); return `<header><div><h3>${UI.txt(e.nom)}</h3></div></header><p>${ouvert ? 'Rien de porté. Clic : en forger.' : `Tu sauras en forger après ${e.des} gardien${e.des > 1 ? 's' : ''} battu${e.des > 1 ? 's' : ''}.`}</p>`; },
    attr(id) { const st = J.stats(UI.s), n = Math.round(st.attr[id] || 0); return `<header>${UI.ico('attr-' + id, 32)}<div><h3>${UI.txt(D.attributs[id].nom)}</h3><span class="k-ilvl">${n} points</span></div></header><p>${UI.texteAttribut(id, n)}</p><p class="ib-vert">Gemme : ${UI.txt(D.gemmes[D.attributs[id].gemme].nom)}.</p>`; },
    gemme(x) { const [id, r] = x.split('-'), s = UI.s; return `<header>${UI.icoGemme(id, +r, 48)}<div><h3>${UI.txt(J.gemmes.nom(id, +r))}</h3><span class="k-ilvl">${UI.n(J.gemmes.nb(s, id, +r))} en réserve</span></div></header><p>+${J.gemmes.valeur(+r)} en ${UI.txt(D.attributs[D.gemmes[id].attr].nom).toLowerCase()}, sertie dans une pièce Épique ou mieux.</p>${+r < 5 ? '<p class="ib-vert">Trois pareilles en font une du rang au-dessus.</p>' : ''}`; },
    texte(id) { return `<p>${UI.texte('bulles.' + id) || ''}</p>`; },
  });

  // ------------------------------------------------------------------ montrer, placer, cacher
  let boite = null, ancre = null, attente = 0, cle = '';
  const cacher = () => { root.clearTimeout(attente); ancre = null; cle = ''; if (boite) boite.hidden = true; };
  function placer() {
    const a = ancre.getBoundingClientRect(), W = root.innerWidth, H = root.innerHeight, l = boite.offsetWidth, h = boite.offsetHeight, droite = a.right + 12 + l < W - 8, x = droite ? a.right + 12 : a.left - 12 - l > 8 ? a.left - 12 - l : Math.max(8, W - l - 8);
    boite.style.left = Math.round(x) + 'px'; boite.style.top = Math.round(Math.max(8, Math.min(H - h - 8, a.top - 12))) + 'px';
  }
  function montrer(el) {
    const k = el.dataset.bulle, i = k.indexOf(':'), f = B[k.slice(0, i)], html = f ? f(k.slice(i + 1)) : ''; if (!html) { cacher(); return; }
    if (!boite || !boite.isConnected) { boite = UI.cree('<div class="k-bulle" role="tooltip" hidden></div>'); UI.app.append(boite); } ancre = el; cle = k; UI.poser(boite, html); boite.hidden = false; placer();
  }
  UI.bulle = { cacher, revoir() { if (!ancre || !cle) return; /* elle va paraître : un rendu ne l'en empêche pas */ if (!ancre.isConnected || ancre.dataset.bulle !== cle || !ancre.matches(':hover')) { cacher(); return; } montrer(ancre); } }; // après un rendu : la pièce a pu partir
  doc.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse' || !UI.app || !e.target.closest) return; const el = e.target.closest('[data-bulle]'); if (el === ancre && el) return; cacher(); if (el) { ancre = el; attente = root.setTimeout(() => { if (ancre === el && el.isConnected) montrer(el); }, 90); } });
  doc.addEventListener('pointerdown', cacher, true); root.addEventListener('blur', cacher); doc.addEventListener('scroll', cacher, true); doc.addEventListener('keydown', cacher, true);
  /* clic droit sur une pièce : l'action rapide */
  doc.addEventListener('contextmenu', (e) => { const el = e.target.closest && e.target.closest('[data-droit]'); if (!el || !UI.app || !UI.app.contains(el) || UI.app.querySelector('.k-modale:not(.sort)')) return; e.preventDefault(); cacher(); UI.agir(el.dataset.droit, Object.assign({}, el.dataset), el, e); });
})(typeof window !== 'undefined' ? window : globalThis);
