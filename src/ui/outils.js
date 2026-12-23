/* Interface, outils : nombres, textes, petits morceaux de page, et la retouche du document sans le reconstruire. */
(function (root) {
  'use strict';
  const UI = (root.UI = root.UI || {}), J = root.Jeu, D = root.DATA, T = D.textes, KIT = root.KIT, NB = '\u00a0';

  // ================================================================== nombres
  const SUF = ['', 'k', 'M', 'Md', 'B', 'T'];
  /* 1 240 ; 12,4 k ; 3,21 M ; … puis aa, ab. Une seule écriture pour tout le jeu. */
  UI.n = (x) => {
    x = +x || 0; const neg = x < 0 ? '−' : ''; x = Math.abs(x); if (x < 9999.5) return neg + String(Math.floor(x + 1e-6)).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
    let i = 0; while (x >= 999.5) { x /= 1000; i++; } const d = x < 9.995 ? 2 : x < 99.95 ? 1 : 0, u = i < SUF.length ? SUF[i] : String.fromCharCode(97 + Math.floor((i - SUF.length) / 26), 97 + (i - SUF.length) % 26);
    return neg + x.toFixed(d).replace('.', ',') + NB + u;
  };
  UI.dec = (x, d = 1) => (+x).toFixed(d).replace(/\.0+$/, '').replace('.', ',');                 // 1,4
  UI.pct = (x, d = 0) => UI.dec(x * 100, d) + NB + '%';                                           // 0,42 → 42 %
  UI.duree = (s) => { s = Math.max(0, Math.ceil(s)); if (s < 60) return s + NB + 's'; const m = Math.floor(s / 60), h = Math.floor(m / 60), j = Math.floor(h / 24); return j ? `${j}${NB}j${h % 24 ? ` ${h % 24}${NB}h` : ''}` : h ? `${h}${NB}h${m % 60 ? ` ${m % 60}${NB}min` : ''}` : `${m}${NB}min`; };

  // ================================================================== textes
  UI.esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  UI.fr = (s) => String(s == null ? '' : s).replace(/'/g, '’').replace(/ ([:;!?%»])/g, NB + '$1').replace(/« /g, '«' + NB); // typographie : apostrophes et espaces insécables
  UI.rempli = (s, v) => String(s).replace(/\{(\w+)\}/g, (m, k) => (v && v[k] != null ? v[k] : m));
  /* un texte du jeu, prêt à poser dans la page : UI.texte('raisons.or', { manque: '120' }) */
  UI.texte = (chemin, v) => { let o = T; for (const k of chemin.split('.')) o = o && o[k]; return typeof o === 'string' ? UI.esc(UI.fr(UI.rempli(o, v))) : ''; };
  UI.txt = (s, v) => UI.esc(UI.fr(UI.rempli(s, v)));                                               // n'importe quelle phrase, mise en forme et protégée
  UI.maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  UI.un = (g, p) => (p ? 'des' : g === 'f' ? 'une' : 'un');

  // noms propres au jeu
  UI.nomPlan = (p) => UI.txt(J.nomPlan(p.slot, p.famille, p.t).complet);
  UI.nomObjet = (o) => UI.txt(J.nomObjet(o));
  UI.nomGens = (id) => { const c = D.clients[id], r = D.rivaux && (D.rivaux[id] || (D.rivaux.find && D.rivaux.find((x) => x.id === id))); return UI.txt(J.noms.court(id) || (c ? c.court : r ? r.nom : { ilan: 'Ilan', gaspard: 'Gaspard', suie: 'Suie', orvane: 'Orvane', systeme: 'SYSTÈME', recit: '' }[id] || (D.recrue && D.recrue[id] ? D.recrue[id].nom : UI.maj(id)))); };
  UI.nomMatiere = (type, i) => { if (type === 'minerai') return J.metal(i).nom; const z = J.zone(i); return z[type === 'noyau' || type === 'noyaux' ? 'noyau' : 'composant'].nom; };
  UI.duMatiere = (type, i) => { if (type === 'minerai') { const m = J.metal(i), n = m.nom.charAt(0).toLowerCase() + m.nom.slice(1); return (/^[aeiouéh]/.test(n) ? 'de l’' : m.id === 'selenite' ? 'de la ' : 'du ') + n; } const x = J.zone(i)[type === 'noyau' || type === 'noyaux' ? 'noyau' : 'composant'].pluriel; return 'des ' + x.charAt(0).toLowerCase() + x.slice(1); }; // « du fer », « des yeux nocturnes »
  UI.icoMatiere = (type, i) => (type === 'minerai' ? 'minerai-' : type === 'noyau' || type === 'noyaux' ? 'noyau-' : 'composant-') + (type === 'minerai' ? Math.min(i, 9) : Math.min(i, 6));
  UI.genreQ = (o) => { const n = J.nomPlan(o.slot, o.famille, o.t); return D.qualites[o.q][n.g === 'f' ? 'f' : 'nom'] + (n.p ? 's' : ''); }; // « Épiques » pour des dagues
  /* la phrase du fil rouge */
  const court = (id) => (D.clients[id] ? D.clients[id].court : D.recrue && D.recrue[id] ? D.recrue[id].court || D.recrue[id].nom : id);
  UI.phraseGuide = (g) => {
    const s = UI.s, v = Object.assign({}, g); if (g.or != null) v.or = UI.n(g.or); if (g.qui) v.client = court(g.qui); if (g.client) v.client = D.clients[g.client].court;
    if (g.objet) { const o = s.objets.find((x) => x.id === g.objet); v.objet = o ? J.nomObjet(o) : '…'; } if (g.arme) v.arme = D.emblemes[g.arme].nom; if (g.plan) { const n = J.nomPlan(g.plan.slot, g.plan.famille, g.plan.t); v.un = UI.un(n.g, n.p); v.nom = n.complet.charAt(0).toLowerCase() + n.complet.slice(1); }
    if (g.t != null) v.metal = J.metal(g.t).de; if (g.k && D.batiments[g.k]) v.quoi = D.batiments[g.k].nom; if (g.manque) { v.quoi = UI.duMatiere(g.manque.type, g.manque.i); v.geste = g.manque.type === 'minerai' ? 'Pioche' : 'Rapporte'; v.a = UI.n(g.manque.a); v.b = UI.n(g.manque.besoin); } if (g.pret != null) v.pret = Math.round(Math.min(1, g.pret) * 100);
    return UI.texte('guide.' + g.id, v);
  };
  /* pourquoi c'est refusé, à partir de la réponse du moteur { ok: false, raison, manque } */
  UI.raison = (r) => { const v = { manque: r && r.manque != null ? UI.n(Math.ceil(r.manque)) : '', besoin: r && r.besoin != null ? UI.n(r.besoin) : '' }, E = D.guilde && D.guilde.expeditions, l = E && E.raisons && E.raisons[r && r.raison]; return UI.texte('raisons.' + (r && r.raison), v) || (l ? UI.txt(l, v) : 'Pas maintenant.'); };

  // ================================================================== morceaux de page
  // Le dessin du jeu fournit les icônes et les visages. Tant qu'il n'est pas là : une case vide de la bonne taille.
  const vide = (px, cls) => `<i class="ico ico--vide ${cls || ''}" style="width:${px}px;height:${px}px"></i>`;
  UI.ico = (id, px = 32, cls = '') => (root.Icones ? root.Icones.img(id, px, cls) : vide(px, cls));
  UI.icoObjet = (o, px = 48) => (o.emb ? UI.ico('embleme-' + o.emb, px) : root.Icones ? root.Icones.objet(o, px) : vide(px));
  UI.icoPlan = (p, px = 48) => UI.ico(`${p.slot === 'arme' ? p.famille : p.slot}-${p.t}`, px);
  UI.visage = (id, hum = 'neutre', px = 64, cls = '') => `<span class="k-portrait ${px < 60 ? 'k-portrait--s' : ''} ${cls}">${root.Portraits ? root.Portraits.img(id, hum, px) : vide(px)}</span>`;

  const donnees = (d) => (d ? Object.keys(d).map((k) => (d[k] == null ? '' : ` data-${k}="${UI.esc(d[k])}"`)).join('') : '');
  /* Un bouton. o : { act, d: {…}, ico, sous, cls, off, pourquoi, aria, tenir: 'action répétée', maintien: ms } */
  UI.btn = (texte, o = {}) => `<button class="k-btn ${o.cls || ''}"${o.act ? ` data-act="${o.act}"` : ''}${o.tenir ? ` data-tenir="${o.tenir}"` : ''}${o.maintien ? ` data-maintien="${o.maintien}"` : ''}${donnees(o.d)}${o.off ? ' disabled' : ''}${o.aria ? ` aria-label="${UI.esc(o.aria)}"` : ''}>${o.maintien ? '<i class="k-btn__charge"></i>' : ''}${o.ico ? UI.ico(o.ico, o.icoT || 24) : ''}<span>${texte}${o.sous ? `<small>${o.sous}</small>` : ''}</span></button>`;
  UI.jauge = (v, cls = '', texte = '') => `<span class="k-jauge ${cls}"><span class="k-jauge__plein"><i style="--v:${(Math.max(0, Math.min(1, v || 0))).toFixed(3)}"></i></span>${texte ? `<b>${texte}</b>` : ''}</span>`;
  /* un prix : l'icône, le nombre, et sa couleur selon ce que l'on possède. UI.prix({ or: 1200, eclats: 30 }) */
  UI.prix = (c, cls = '') => Object.keys(c).filter((k) => c[k] > 0).map((k) => `<span class="k-prix ${UI.s[k] != null && UI.s[k] < c[k] ? 't-rouge' : cls}">${UI.ico(k, 16)}${UI.n(c[k])}</span>`).join(' ');
  UI.ecart = (v, unite = '') => `<span class="k-ecart k-ecart--${v > 0 ? 'plus' : v < 0 ? 'moins' : 'egal'}">${v ? UI.ico(v > 0 ? 'hausse' : 'baisse', 16) : ''}${v > 0 ? '+' : v < 0 ? '−' : '='}${v ? UI.n(Math.abs(v)) + unite : ''}</span>`;
  UI.rang = (n, max, ico = 'etoile', px = 16) => `<span class="k-rang" role="img" aria-label="${n} sur ${max}">${Array.from({ length: max }, (_, i) => UI.ico(i < n ? ico : ico + '-vide', px)).join('')}</span>`;
  UI.qualite = (q, cls = '') => `<span class="r-${q} ${cls}">${UI.txt(D.qualites[q].nom)}</span>`;
  UI.banniere = (q, texte) => `<span class="k-banniere" data-r="${q}">${texte || UI.txt(D.qualites[q].nom)}</span>`;
  /* la case d'une pièce, la même partout : toucher ouvre sa fiche. o : { act, choisi, mieux, porte, px } */
  UI.caseObjet = (x, o = {}) => (!x ? `<span class="k-case k-case--vide">${o.ico ? UI.ico(o.ico, o.px || 48) : ''}</span>`
    : `<button class="k-case" data-r="${x.q}" data-act="${o.act || 'fiche'}" data-id="${x.id}" data-k="o${x.id}" data-bulle="objet:${x.id}"${o.droit ? ` data-droit="${o.droit}"` : ''}${x.emb ? ' data-emb' : ''}${o.choisi == null ? '' : ` aria-pressed="${!!o.choisi}"`} aria-label="${UI.nomObjet(x)}, ${UI.txt(UI.genreQ(x))}${x.plus ? ', plus ' + x.plus : ''}">${UI.icoObjet(x, o.px || 48)}${x.plus ? `<span class="k-case__n">+${x.plus}</span>` : ''}${x.neuf ? '<span class="k-case__neuf"></span>' : ''}${o.porte ? '<span class="k-case__porte">porté</span>' : ''}${o.mieux ? `<span class="j-mieux">${UI.ico('hausse', 16)}</span>` : ''}${x.verrou ? `<span class="j-verrou">${UI.ico('verrou', 16)}</span>` : ''}${o.signe ? `<span class="j-signe">${UI.ico(o.signe, 16)}</span>` : ''}</button>`);
  /* un ingrédient : possédé / demandé. act ou tenir : ce qui se passe quand on y touche */
  UI.besoin = (type, i, a, b, o = {}) => { const ok = a >= b, tag = o.act || o.tenir ? 'button' : 'span'; return `<li class="k-besoin k-besoin--${ok ? 'ok' : 'ko'}"><${tag} class="j-besoin"${o.act ? ` data-act="${o.act}"` : ''}${o.tenir ? ` data-tenir="${o.tenir}"` : ''}${donnees(Object.assign({ type, i }, o.d))}>${UI.ico(UI.icoMatiere(type, i), 32)}<span class="k-besoin__q">${UI.n(a)}/${UI.n(b)}${UI.ico(ok ? 'coche' : 'croix', 16)}</span><small>${ok ? UI.txt(UI.nomMatiere(type, i)) : o.manque || `Manque${NB}${UI.n(b - a)}`}</small></${tag}></li>`; };
  // ------------------------------------------------------------------ une pièce, racontée partout de la même façon
  const STATS = [['atk', 'atk', 'Attaque'], ['def', 'def', 'Défense'], ['pv', 'pv', 'Vie']];
  /* la pièce en grand sur le fond de sa qualité, avec des rayons à partir d'Unique */
  UI.vitrine = (o, px = 96) => `<span class="k-vitrine k-case" data-r="${o.q}">${o.q >= 3 ? '<span class="k-rayons"></span>' : ''}${UI.icoObjet(o, px)}${o.plus ? `<span class="k-case__n">+${o.plus}</span>` : ''}</span>`;
  /* ses statistiques : la sienne, face à celle de la pièce portée ; puis ce que le héros y gagne ou y perd. compare = false : la seule valeur de la pièce */
  UI.statsObjet = (o, compare = true) => {
    const s = UI.s, e = D.emplacements[o.slot], porte = s.porte[o.slot] === o.id, an = J.objet(s, s.porte[o.slot]), a = compare && !porte ? J.apercu(s, o) : null, vaut = a ? Object.assign({}, o, { plus: J.renfortTransmis(an, o) }) : o, // portée, elle hérite du renfort de l'ancienne
      ligne = (ico, nom, v, d) => `<li class="k-stat">${UI.ico(ico, 24)}<span>${nom}</span><b>${v}</b>${d == null ? '' : UI.ecart(d)}</li>`;
    return `<ul class="k-stats">${STATS.filter(([k]) => k === e.stat || (a && Math.round(a[k][0]) !== Math.round(a[k][1]))).map(([k, ico, nom]) => (k === e.stat ? ligne(ico, nom, UI.n(J.stat(s, vaut)), a ? Math.round(J.stat(s, vaut) - (an ? J.stat(s, an) : 0)) : null) : ligne(ico, nom, UI.n(a[k][1]), Math.round(a[k][1] - a[k][0])))).join('')}${a ? ligne('puissance', 'Puissance', UI.n(a.puissance[1]), Math.round(a.puissance[1] - a.puissance[0])) : ''}</ul>`;
  };
  UI.texteRune = (r) => { const d = D.runes[r.id], v = J.runeValeur(r); return UI.txt(d.un && v === 1 ? d.un : d.texte, { n: UI.dec(v) }); };
  /* ses runes (et leur rang), puis son don */
  UI.pouvoirsObjet = (o) => `${(o.runes || []).length ? `<ul class="k-props">${o.runes.map((r) => `<li class="q-${r.rang + 1}">${UI.ico('rune-' + r.id, 32)}<span><b>${UI.txt(D.runes[r.id].nom)}${NB}${'I'.repeat(r.rang)}</b><small>${UI.texteRune(r)}</small></span></li>`).join('')}</ul>` : ''}${o.don ? `<div class="k-pouvoir"><h3>${UI.ico('don-' + o.don, 32)}${UI.txt(D.dons[o.don].nom)}</h3><p>${UI.txt(D.dons[o.don].texte)}</p></div>` : ''}`;
  UI.sousObjet = (o) => { const n = J.nomPlan(o.slot, o.famille, o.t); return UI.txt(o.nom ? n.complet : `${o.slot === 'arme' ? D.familles[o.famille].nom : D.emplacements[o.slot].nom} · ${J.metal(o.t).nom}`); };
  UI.vide = (ico, texte) => `<div class="k-vide">${UI.ico(ico, 48)}<p>${texte}</p></div>`;
  /* une chance, sans mentir sur les petites : 0,18 → 18 %, 0,014 → 1,4 %, 0,0006 → 0,06 % */
  UI.part = (x) => (x <= 0 ? '—' : UI.pct(x, x >= 0.0995 ? 0 : x >= 0.00095 ? 1 : 2));
  /* les six qualités et la chance de sortir chacune ; o : { act: les gemmes se touchent, vu: celle qu'on regarde, cls } */
  UI.chances = (l, o = {}) => `<ol class="k-tirage ${o.cls || ''}" data-k="tirage" aria-label="Chances de chaque qualité">${l.map((x, q) => { const nom = UI.txt(root.DATA.qualites[q].nom); return `<li class="q-${q}${x > 0 ? '' : ' is-nulle'}${o.vu === q ? ' is-vue' : ''}" title="${nom}"><i></i><b class="r-${q}">${UI.part(x)}</b><small>${nom}</small>${o.act ? `<button data-act="${o.act}" data-q="${q}" aria-pressed="${o.vu === q}" aria-label="${nom}, ${x > 0 ? UI.part(x) : 'impossible'}"></button>` : ''}</li>`; }).join('')}</ol>`;
  UI.bascule = (texte, oui, o = {}) => `<button class="k-bascule ${o.cls || ''}" role="switch" aria-checked="${!!oui}" data-act="${o.act}"${donnees(o.d)}${o.off ? ' disabled' : ''}><span>${texte}</span>${o.etats ? `<small>${oui ? o.etats[0] : o.etats[1]}</small>` : ''}<i class="k-bascule__rail"></i></button>`;
  /* un conseil, montré une seule fois : il disparaît quand on le touche */
  UI.aide = (id, v) => { if (!UI.reglages || UI.reglages.vus['aide-' + id]) return ''; return `<button class="j-aide k-papier" data-act="vu" data-id="aide-${id}" data-k="aide-${id}">${UI.ico('info', 24)}<span>${UI.texte('aide.' + id, v)}</span>${UI.ico('fermer', 16)}</button>`; };

  // ================================================================== retouche du document
  // Compare ce qui est affiché à ce qui devrait l'être et ne change que la différence : un bouton sous le doigt reste le même bouton.
  // data-k : identité d'un élément dans sa liste. data-fige : contenu tenu par du code, on n'y touche pas.
  const gab = root.document && root.document.createElement('template'), cle = (n) => (n.nodeType === 1 ? n.getAttribute('data-k') : null);
  function attributs(a, b) {
    const tenu = a.hasAttribute('data-maintien'); let l = a.attributes;
    for (let i = l.length - 1; i >= 0; i--) { const n = l[i].name; if (!b.hasAttribute(n) && !(tenu && n === 'style') && n !== 'inert') a.removeAttribute(n); }
    l = b.attributes; for (let i = 0; i < l.length; i++) { const { name, value } = l[i]; if (a.getAttribute(name) !== value && !(tenu && name === 'class' && a.classList.contains('is-bas'))) a.setAttribute(name, value); }
  }
  function enfants(a, b) {
    let x = a.firstChild, y = b.firstChild;
    while (y) {
      const suite = y.nextSibling, k = cle(y);
      if (k && x && cle(x) !== k) { let z = x.nextSibling; while (z && cle(z) !== k) z = z.nextSibling; if (z) { a.insertBefore(z, x); x = z; } } // déplacé dans la liste
      if (x && x.nodeType === y.nodeType && x.nodeName === y.nodeName && cle(x) === k) {
        if (x.nodeType === 1) { if (!x.isEqualNode(y)) { attributs(x, y); if (!x.hasAttribute('data-fige')) enfants(x, y); } } else if (x.data !== y.data) x.data = y.data;
        x = x.nextSibling;
      } else a.insertBefore(y, x || null);
      y = suite;
    }
    while (x) { const n = x.nextSibling; a.removeChild(x); x = n; }
  }
  /* pose du HTML dans un élément, sans rien reconstruire pour rien */
  /* à la souris, les consignes parlent de clic et de barre d'espace, pas de doigt */
  const SOURIS = root.matchMedia ? root.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  const MOTS = [[/Touche (?=un |une |quelqu)/g, 'Clique sur '], [/touche au bon moment/g, 'clique (ou Espace) au bon moment'], [/Touche quand/g, 'Clique (ou Espace) quand'], [/arde le doigt deux/g, 'arde le clic deux'], [/arde le doigt/g, 'arde le clic'], [/Toucher l’enclume/g, 'Frapper l’enclume']];
  const parler = (h) => { if (SOURIS.matches && /ouche |arde le doigt|Toucher l’/.test(h)) for (const [a, b] of MOTS) h = h.replace(a, b); return h; };
  UI.poser = (el, html) => { if (el._h === html) return false; el._h = html; gab.innerHTML = parler(html); enfants(el, gab.content); return true; };
  UI.cree = (html) => { gab.innerHTML = parler(html.trim()); return gab.content.firstElementChild.cloneNode(true); };
  UI.calme = () => (root.RIG && root.RIG.reduced ? root.RIG.reduced() : false);
  UI.KIT = KIT;
})(typeof window !== 'undefined' ? window : globalThis);
