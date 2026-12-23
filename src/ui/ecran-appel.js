/* Interface, l'Appel : la section de la guilde où l'on jette une obole au feu, et tout ce qui se passe ensuite. ecran-guilde.js l'affiche par UI.appel, comme il le fait des expéditions.
   Les chances, les garanties et les gains viennent de DATA.appel et de J.appel : rien n'est recopié ici. Contrat : docs/GUILDE-ECRANS.md.
   Le tirage : J.appel.tirer() a déjà tout décidé et tout rangé ; le mode « appel » montre le rituel en grand, puis les cartes. On peut tout passer d'un toucher, sans rien perdre. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, G = J.guilde, A = J.appel, P = D.appel, DG = D.guilde, NB = '\u00a0';
  const rec = (id) => D.recrue[id], heure = () => root.performance.now(), pl = (n, mot, plur) => `${UI.n(n)}${NB}${n > 1 ? plur || mot + 's' : mot}`, haute = () => { const f = UI.etat.feuilles[UI.etat.feuilles.length - 1]; return f ? f.params : {}; };
  const etat = () => UI.etat.appel || (UI.etat.appel = { genre: 'dieux', fige: null, recus: 0, minuterie: 0 });
  const rarete = (id) => { const r = DG.raretes[rec(id).r]; return UI.txt(rec(id).f ? r.f : r.nom); }, pct = (x) => `${String(Math.round(x * 10) / 10).replace('.', ',')}${NB}%`, attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
  const FORCE = Math.round(P.grave.force * 100);

  // ================================================================== la section
  /* le héros d'une bannière : une coche s'il est déjà de la guilde, ses regravures s'il en a */
  const tete = (s, id, px, k) => { const m = s.guilde.membres[id]; return UI.recrue(id, px, { act: 'voir-heros', k: k + id, marque: m ? `<i class="gu-ok">${UI.ico('coche', 16)}</i>${m.copies ? `<b class="ap-grave">+${m.copies}</b>` : ''}` : J.quetes.ouverte(s, id) ? `<i class="gu-etat">${UI.ico('parchemin', 16)}</i>` : '' }); };
  function banniere(s) {
    const l = A.bannieres(s), b = l.find((x) => x.genre === etat().genre) || l[0], c = A.compteurs(s);
    return `<div class="ap-choix" role="tablist" data-k="choix">${l.map((x) => `<button class="ap-onglet" role="tab" data-act="banniere" data-genre="${x.genre}" data-k="${x.genre}" aria-pressed="${x === b}"><small>${UI.txt(P.genres[x.genre])}</small><b>${UI.txt(x.nom)}</b></button>`).join('')}</div>
      <section class="k-papier ap-banniere" data-k="b${b.id}"><h2>${UI.txt(b.nom)}</h2><p>${UI.txt(b.texte)}</p><div class="ap-heros">${b.divins.concat(b.legendaires, b.uniques).map((id) => tete(s, id, 56, 'h')).join('')}</div>
        <p class="ap-note">${UI.ico('sablier', 16)}<span>Encore ${UI.duree(b.reste)}. Puis viendra «${NB}${UI.txt(b.suivante)}${NB}».</span></p></section>${b.genre === 'ombres' && !J.ombres.ouvert(s) ? `<p class="gu-note" data-k="nuit">${UI.ico('ombres', 24)}<span>Avec un seul d’entre eux dans la guilde, les monstres vaincus laissent une ombre. Relève-la : elle se bat pour toi.</span></p>` : ''}
      <section class="k-plaque k-plaque--clous ap-garanties" data-k="garanties"><div>${UI.ico('gemme-3', 32)}<b>${c.unique}</b><small>appel${c.unique > 1 ? 's' : ''} au plus avant un <em data-r="3">Unique</em></small></div><div>${UI.ico('gemme-4', 32)}<b>${c.legendaire}</b><small>appel${c.legendaire > 1 ? 's' : ''} au plus avant un <em data-r="4">Légendaire</em>${c.vedette && b.legendaires.length ? ', à l’honneur' : ''}</small></div><div>${UI.ico('gemme-6', 32)}<b>${c.divin}</b><small>appel${c.divin > 1 ? 's' : ''} au plus avant un <em data-r="6">Divin</em>${c.vedetteD && b.divins.length ? ', à l’honneur' : ''}</small></div></section>`;
  }
  function bourse(s) {
    const l = A.lauriers(s), prix = P.lauriers.prix, reste = A.resteEchange(s), cout = A.prixObole(s);
    return `<section class="k-plaque k-plaque--rivets ap-bourse" data-k="bourse">
      <div class="ap-ligne">${UI.ico('obole', 48)}<div><b>${pl(A.oboles(s), 'obole')}</b><small>${reste ? `${UI.n(cout)} éclats contre une obole, ${reste > 1 ? `encore ${reste} fois` : 'une dernière fois'} aujourd’hui` : 'Plus d’échange aujourd’hui. Demain, oui.'}</small></div>${UI.btn('Échanger', { act: 'echanger', off: !reste || s.eclats < cout, sous: reste && s.eclats < cout ? `tu as ${UI.n(s.eclats)} éclats` : '' })}</div>
      <div class="ap-ligne">${UI.ico('laurier', 48)}<div><b>${pl(l, 'laurier')}</b>${UI.jauge(l / prix, 'k-jauge--s')}<small>Un par appel. À ${prix}, la quête du héros de ton choix. À ${P.lauriers.prixDivin}, celle d’un dieu.</small></div>${UI.btn('Choisir', { act: 'choisir-heros', cls: l >= prix ? 'k-btn--chaud' : '' })}</div></section>
      <button class="gu-lien gu-lien--l" data-act="regles" data-k="regles">Les chances, et comment gagner des oboles</button>`;
  }
  const rendre = (s) => { const e = etat(); if (e.fige != null) return e.fige; return (e.html = `${UI.aide('appel')}${banniere(s)}${bourse(s)}`); }; // pendant un tirage, le panneau ne dit rien : ce serait gâcher la surprise
  const quai = (s) => { const o = A.oboles(s), n = P.lot, fini = etat().fige != null; return `<div class="ap-quai">${UI.btn('Un appel', { act: 'appeler', d: { n: 1 }, cls: o >= 1 && o < n ? 'k-btn--chaud k-btn--large' : 'k-btn--large', off: fini || o < 1, sous: o < 1 ? 'plus d’oboles' : '1 obole' })}${UI.btn('Dix appels', { act: 'appeler', d: { n }, cls: o >= n ? 'k-btn--chaud k-btn--large' : 'k-btn--large', off: fini || o < n, sous: o < n ? `encore ${pl(n - o, 'obole')}` : `${n} oboles` })}</div>`; };
  const voir = (id) => (G.est(UI.s, id) ? UI.ouvrir('membre', { id }) : J.quetes.ouverte(UI.s, id) ? UI.actions.quete({ id }) : UI.ouvrir('enigme', { id, etat: 'vu' })), scene = (s) => { const b = A.banniere(s, etat().genre); return { nom: 'appel', params: { genre: b.genre, heros: b.heros } }; };

  // ================================================================== le tirage : le rituel, puis les cartes
  const D_COPIE = (x) => (x.neuf && x.quete ? ['quete', 'Sa quête s’ouvre'] : x.neuf ? ['neuf', 'Nouveau'] : x.lauriers ? ['laurier', `+${pl(x.lauriers, 'laurier')}`] : ['grave', x.quete ? 'Regravé d’avance : duel plus court' : `Regravé : +${FORCE}${NB}% de force`]);
  UI.mode('appel', {
    musique: 'forge', scene: (s, p) => p.scene, rendre: () => '',
    entrer(s, p) { p.t = heure(); },
    pointe(ev, s, p) { const c = UI.vue && UI.vue.courante; if (heure() - p.t > 260 && c && c.passer) c.passer(); },
  });
  const plein = (r) => Math.max(...r.tirages.map((x) => x.r));
  /* montre un tirage déjà fait. suite : ce que propose le bouton « Encore ». */
  async function montrer(r, o = {}) {
    const e = etat(), l = r.tirages; e.fige = e.html || rendre(UI.s); UI.fermerTout(); let suite = null;
    try {
      const anime = !UI.calme() && !!UI.vue && !!(root.SCENES || root.RIG.SCENES).appel; UI.entrer('appel', { scene: scene(UI.s) });
      if (anime) await rituel(l, r);
      suite = l.length > 1 ? await cartes(l, r, o) : await seul(l[0], o);
    } catch (x) { console.error(x); } finally { e.fige = null; if (UI.etat.mode && UI.etat.mode.nom === 'appel') UI.sortir(); }
    if (suite === 'encore' && o.encore) o.encore(); else if (suite === 'quete') UI.actions.quete({ id: l[0].id });
  }
  /* la scène se joue toute seule ; si elle n'est pas prête, ou si la page dort, on n'attend pas plus que de raison */
  const rituel = (l, r) => new Promise((ok) => {
    let fini = false; const t0 = heure(), fin = () => { if (!fini) { fini = true; clearInterval(id); ok(); } }, id = setInterval(() => { const c = UI.vue && UI.vue.courante; if (heure() - t0 > 7000 || !UI.etat.mode) { if (c && c.rite) c.passer(); return fin(); } if (!c || c.nom !== 'appel') { if (heure() - t0 > 1600) fin(); return; } if (!c.rite && !c.lance && (c.pret || heure() - t0 > 1200)) { c.lance = true; c.rituel({ n: l.length, rarete: plein(r), son: (n, q) => UI.son(n, q) }, () => { c.lance = false; UI.vibre(plein(r) >= 3 ? [30, 40, 60] : 30); fin(); }); } }, 40);
  });
  const pied = (s, l, o) => { const n = l.length, qu = n === 1 && l[0].quete, ob = A.oboles(s), assez = o.encore && ob >= n; return `<footer>${o.encore ? `<button class="k-btn${assez && !qu ? ' k-btn--chaud' : ''}" data-r="encore"${assez ? '' : ' disabled'}><span>${n > 1 ? 'Dix de plus' : 'Encore un'}<small>${assez ? `tu as ${pl(ob, 'obole')}` : ob ? `il reste ${pl(ob, 'obole')}` : 'plus d’oboles'}</small></span></button>` : ''}<button class="k-btn${assez || qu ? '' : ' k-btn--chaud'}" data-r="fin"><span>Terminer</span></button>${qu ? '<button class="k-btn k-btn--chaud" data-r="quete"><span>Sa quête</span></button>' : ''}</footer>`; };

  /* en grand : quelqu'un sort du feu */
  const son = (r) => (r === 5 ? 'divin' : 'q' + Math.min(5, r + 1));
  function grand(x, bas, sur = '') {
    const s = UI.s, r = rec(x.id), [cle, mot] = D_COPIE(x), m = UI.cree(`<div class="k-modale ap-grand ${sur}" data-r="${UI.ton(x.r)}"><div class="ap-foyer"><span class="k-rayons"></span><i class="ap-feu"></i><div class="ap-lui"></div></div><i class="gu-eclat"></i>
      <div class="gu-nouveau"><span class="k-banniere gu-rar" data-r="${UI.ton(x.r)}">${rarete(x.id)}</span><h2 class="gu-grave"><span>${UI.txt(r.nom)}</span></h2><small>${UI.txt(r.titre)}</small>${UI.mythe(x.id)}<q>${UI.txt(x.quete ? J.quetes.def(x.id).dit[0] : x.neuf ? r.dit : r.merci)}</q>${x.quete ? `<p class="ap-quete">${UI.quetes.titre(x.id)}</p>` : ''}<p class="ap-sort" data-sort="${cle}">${cle === 'laurier' ? UI.ico('laurier', 16) : cle === 'grave' ? UI.ico('force', 16) : UI.ico(cle === 'quete' ? 'parchemin' : 'etoile', 16)}${mot}${x.vedette ? '<span>À l’honneur</span>' : ''}</p>${bas}</div></div>`);
    UI.app.append(m); const v = root.Recrues && root.Recrues.vivant(m.querySelector('.ap-lui'), x.id, { s, y: 8, fond: true }), k = UI.calme() ? 0.1 : 1, id = setTimeout(() => m.classList.add('a-dit'), 420 * k); requestAnimationFrame(() => m.classList.add('a-revele')); UI.son(son(x.r)); if (x.r >= 3) { UI.vibre(60); UI.son('etoile', { delay: 0.5 }); } if (v) setTimeout(() => v.play('joie'), 260 * k);
    return { m, ferme: () => new Promise((ok) => { clearTimeout(id); if (v) v.stop(); m.classList.add('sort'); setTimeout(() => { m.remove(); ok(); }, 170); }) };
  }
  const reponse = (m, garde) => new Promise((ok) => { const t = heure(); m.addEventListener('click', (e) => { const b = e.target.closest('button[data-r]'); if (b && !b.disabled) { UI.son('clic'); ok(b.dataset.r); } else if (garde && heure() - t > 500 && !e.target.closest('button')) ok(garde); }); m._ok = ok; });
  /* Entrée ou espace : le bouton chaud ; Échap : terminer */
  const clavier = (m) => { const f = (e) => { if (!m.isConnected) { root.removeEventListener('keydown', f, true); return; } if (e.repeat || !['Enter', ' ', 'Escape'].includes(e.key)) return; const b = e.key === 'Escape' ? m.querySelector('button[data-r=fin], button[data-r=suite]') : e.target.closest && e.target.closest('button') && m.contains(e.target) ? null : m.querySelector('.k-btn--chaud:not(:disabled)'); if (b) { e.preventDefault(); e.stopPropagation(); b.click(); } }; root.addEventListener('keydown', f, true); };
  async function seul(x, o) { const g = grand(x, pied(UI.s, [x], o)); clavier(g.m); const q = await reponse(g.m); await g.ferme(); return q; }

  /* dix cartes face cachée, dont le bord trahit déjà la couleur. Elles se retournent une à une ; un Divin, un Légendaire, ou un Unique nouveau, sort du rang. */
  async function cartes(l, r, o) {
    const s = UI.s, carte = (x, i) => { const [cle, mot] = D_COPIE(x), q = rec(x.id); return `<button class="ap-carte" data-i="${i}" data-r="${UI.ton(x.r)}" style="--i:${i}" aria-label="Une carte"><span class="ap-dos">${UI.ico('appel', 48)}</span><span class="ap-face">${x.vedette ? `<i class="ap-etoile">${UI.ico('etoile', 16)}</i>` : ''}<span class="ap-portrait">${root.Recrues ? root.Recrues.img(x.id, 96, { s }) : ''}</span><b>${UI.txt(q.nom)}</b><small data-r="${UI.ton(x.r)}">${rarete(x.id)}</small><em data-sort="${cle}">${cle === 'grave' ? `Regravé, +${FORCE}${NB}%` : mot}</em></span></button>`; };
    const m = UI.cree(`<div class="k-modale ap-tirage"><div class="ap-grille">${l.map(carte).join('')}</div><div class="ap-pied"><button class="k-btn" data-r="tout"><span>Tout montrer</span></button></div></div>`); UI.app.append(m); const el = [...m.querySelectorAll('.ap-carte')], vues = new Set(); let vite = UI.calme(), presse = null, fini = false; clavier(m);
    const tourner = (i) => { if (vues.has(i)) return false; vues.add(i); el[i].classList.add('is-vue'); const x = l[i], q = rec(x.id); el[i].setAttribute('aria-label', `${q.nom}, ${DG.raretes[x.r].nom}`); return true; };
    const enGrand = (x) => x.r >= 4 || (x.r === 3 && x.neuf);
    m.addEventListener('click', (e) => { const c = e.target.closest('.ap-carte'), b = e.target.closest('button[data-r]'); if (fini) { if (c) { const id = l[+c.dataset.i].id; if (G.est(UI.s, id)) UI.ouvrir('membre', { id }); else if (J.quetes.ouverte(UI.s, id)) UI.actions.quete({ id }); } return; } if (b && b.dataset.r === 'tout') { UI.son('clic'); vite = true; } if (c || vite || !b) { if (presse) presse(); } });
    const pause = (ms) => (vite ? null : new Promise((ok) => { const id = setTimeout(ok, ms); presse = () => { clearTimeout(id); ok(); }; }));
    await pause(420);
    for (let i = 0; i < l.length; i++) {
      const x = l[i]; if (!vite && el[i].scrollIntoView) el[i].scrollIntoView({ block: 'nearest' }); if (!vite && x.r >= 3) { el[i].classList.add('is-tremble'); UI.son('soufflet', { vol: 0.5 }); await pause(620); } tourner(i); if (!vite || x.r >= 3) UI.son(x.r ? son(x.r) : 'onglet', { vol: x.r >= 3 ? 0.8 : 0.35 + x.r * 0.1 });
      if (enGrand(x) && !UI.calme()) { await attendre(vite ? 120 : 380); const g = grand(x, '<footer><button class="k-btn k-btn--chaud" data-r="suite"><span>Continuer</span></button></footer>', 'sur-cartes'); clavier(g.m); await reponse(g.m, 'suite'); await g.ferme(); }
      await pause(x.r >= 3 ? 200 : 240);
    }
    const plus = l.reduce((n, x) => n + x.lauriers, 0) + l.length * P.lauriers.appel, neufs = l.filter((x) => x.neuf && !x.quete).length, qu = l.filter((x) => x.neuf && x.quete).length; fini = true; m.classList.add('is-fini'); UI.son('etoile', { vol: 0.4 });
    m.querySelector('.ap-pied').innerHTML = `<p>${neufs || qu ? `${neufs ? `<b>${neufs > 1 ? `${neufs} nouveaux noms` : 'Un nouveau nom'}</b> sur l’enclume noire.` : ''}${qu ? ` <b>${qu > 1 ? `${qu} quêtes s’ouvrent` : 'Une quête s’ouvre'}</b>.` : ''}` : 'Que des visages connus. Ils sont plus forts, et un peu vexés.'} ${UI.ico('laurier', 16)}+${UI.n(plus)}</p>${pied(s, l, o)}`;
    const q = await reponse(m.querySelector('.ap-pied')); m.classList.add('sort'); await attendre(170); m.remove(); return q;
  }
  function appeler(n, el) { const s = UI.s, e = etat(); if (e.fige != null || UI.etat.mode) return; e.html = null; rendre(s); const r = A.tirer(s, e.genre, n); if (!UI.tente(r, el)) return; UI.sauver(); montrer(r, { encore: () => appeler(n, null) }); }

  // ================================================================== les feuilles
  /* cent lauriers : n'importe quel héros, d'ici ou d'ailleurs ; deux cent cinquante : un dieu ou un Titan */
  UI.feuille('appel-heros', {
    titre: 'Un héros au choix', cls: 'gu-feuille',
    rendre(s, p) {
      const l = A.heros(), M = new Map(); for (const id of l) { const d = rec(id).r === 5, m = d ? `Les Divins, ${P.lauriers.prixDivin} lauriers` : `${/^[a-zà-ÿ]/.test(rec(id).mythe) ? 'Mythologie ' : ''}${rec(id).mythe}, ${P.lauriers.prix} lauriers`; if (!M.has(m)) M.set(m, []); M.get(m).push(id); } const a = A.lauriers(s), prix = p.id ? A.prix(p.id) : P.lauriers.prix, x = p.id && rec(p.id), m = x && s.guilde.membres[p.id], qt = x && J.quetes.fiche(s, p.id), tr = x ? UI.traits(null, p.id)[0] : null;
      return `${UI.enTete('Un héros au choix')}<p class="gu-note">${UI.ico('laurier', 24)}<span>${a >= prix ? `Tes ${UI.n(a)} lauriers suffisent. Choisis bien, ou choisis vite.` : `Il te faut ${prix} lauriers. Tu en as ${UI.n(a)}.`}</span></p>
        ${x ? `<section class="k-papier ap-fiche" data-k="fiche"><span>${root.Recrues ? root.Recrues.img(p.id, 96) : ''}</span><div><h3>${UI.txt(x.nom)}</h3><small>${rarete(p.id)}. ${UI.txt(x.titre)}</small>${tr ? `<p><b>${UI.txt(tr[1].nom)}.</b> ${UI.txt(tr[1].texte)}</p>` : ''}${UI.bienfait(p.id, m ? m.et : 0)}${m ? `<small>Déjà là${m.copies ? `, regravé ${m.copies} fois` : ''}. ${(m.copies || 0) >= P.grave.max ? 'Son nom ne peut pas être plus profond.' : `Son nom serait regravé : +${FORCE}${NB}% de force.`}</small>` : qt ? `<small>Sa quête est déjà ouverte. ${qt.g >= P.grave.max ? 'Son nom ne peut pas être plus profond.' : 'Son nom serait regravé d’avance, et son duel plus court.'}</small>` : J.quetes.demande(p.id) ? '<small>Sa quête s’ouvrira tout de suite.</small>' : ''}</div></section>` : ''}
        <div class="gu-mythes ap-mythes">${[...M].map(([k, ids]) => `<div data-k="${UI.esc(k)}"><small>${UI.txt(k[0].toUpperCase() + k.slice(1))}</small><div>${ids.map((id) => UI.recrue(id, 56, { act: 'viser', choisi: p.id === id, k: 'c' + id, marque: G.est(s, id) ? `<i class="gu-ok">${UI.ico('coche', 16)}</i>` : '' })).join('')}</div></div>`).join('')}</div>`;
    },
    pied(s, p) { const a = A.lauriers(s), prix = p.id ? A.prix(p.id) : P.lauriers.prix, deja = !!p.id && A.plein(s, p.id); return UI.btn(p.id ? J.quetes.demande(p.id) && !G.est(s, p.id) && !J.quetes.ouverte(s, p.id) ? 'Ouvrir sa quête' : `Appeler ${UI.petitNom(p.id)}` : 'Choisis quelqu’un', { act: 'prendre', cls: 'k-btn--chaud k-btn--large', off: !p.id || a < prix || deja, sous: a < prix ? `encore ${pl(prix - a, 'laurier')}` : `${prix} lauriers` }); },
    actions: { viser(d) { const p = haute(); p.id = p.id === d.id ? null : d.id; if (p.id) { const f = UI.etat.feuilles[UI.etat.feuilles.length - 1]; if (f.corps) f.corps.scrollTop = 0; } }, prendre(d, el) { const s = UI.s, id = haute().id; etat().html = null; rendre(s); const r = A.choisir(s, id); if (!UI.tente(r, el)) return; UI.sauver(); montrer(r); } },
  });
  UI.feuille('appel-regles', {
    titre: 'Les chances', cls: 'gu-feuille',
    rendre(s) {
      const re = A.reelles(), q = P.garantie, g = P.gains, l = (ico, n, t) => `<li>${UI.ico(ico, 24)}<b>+${n}</b><span>${t}</span></li>`;
      return `${UI.enTete('Les chances')}<div class="ap-regles"><table><thead><tr><th></th><th>À chaque appel</th><th>Avec les garanties</th></tr></thead><tbody>${P.chances.map((c, r) => `<tr><th data-r="${UI.ton(r)}">${UI.ico('gemme-' + UI.ton(r), 24)}${UI.txt(DG.raretes[r].nom)}</th><td>${pct(c)}</td><td>${pct(re[r] * 100)}</td></tr>`).reverse().join('')}</tbody></table>
        <ul class="ap-liste"><li>Un Légendaire ou un Divin ne suit pas n’importe qui : l’Appel ouvre sa quête. Une épreuve, une pièce à forger pour lui, un duel, et il entre.</li><li>Au plus tard au ${q.unique}e appel, un Unique ou mieux. Au ${q.legendaire}e, un Légendaire ou mieux (au ${q.premiere}e pour ton tout premier). Au ${q.divin}e, un Divin (au ${q.premierDivin}e pour ton tout premier).</li><li>Un Divin, un Légendaire ou un Unique sur deux est à l’honneur sur la bannière. Si ce n’est pas le cas, le suivant le sera, c’est sûr.</li><li>À rareté égale, quelqu’un que tu n’as pas encore vient ${P.nouveau} fois plus souvent.</li><li>Un double regrave le nom : +${FORCE}${NB}% de force, ${P.grave.max} fois au plus. Ensuite, il apporte des lauriers. Si sa quête est en cours, le nom est regravé d’avance et le duel plus court.</li><li>Les compteurs ne se remettent pas à zéro quand la bannière change.</li><li>Un Divin apporte un bienfait à toute la forge, tant qu’il est dans la guilde.</li></ul>
        <h3 class="gu-titre"><span>Gagner des oboles</span></h3><ul class="ap-gains">${l('sablier', g.jour, 'chaque jour, sans rien faire')}${l('expedition', g.expedition, `toutes les ${g.expeditions} expéditions réussies`)}${l('mission-titan', g.titan, 'pour un Fléau abattu')}${l('mission-siege', g.siege, 'pour un siège gagné')}${l('crane', g.boss, 'pour un boss jamais vaincu')}${l('duel', g.duel, 'pour un rival jamais battu')}${l('etoile', `${g.legende[0]}${NB}à${NB}${g.legende[1]}`, 'pour une quête de légende gagnée')}${l('nav-guilde', g.niveau, 'par niveau de guilde')}${l('sceau', g.titre, 'par titre obtenu')}${l('registre', `${g.groupe[0]}${NB}à${NB}${g.groupe[1]}`, 'pour un groupe du Registre, à moitié puis complet')}${l('eclats', 1, `contre des éclats, ${P.echange.parJour} fois par jour`)}</ul>
        <p class="gu-note">${UI.ico('coche', 16)}<span>Les oboles se gagnent en jouant. Rien, ici, ne s’achète avec de l’argent.</span></p></div>`;
    },
  });

  // ================================================================== ce que la guilde affiche
  /* plusieurs oboles d'un coup, un seul avis */
  let gains = [], minut = 0; const annoncer = () => { minut = 0; const l = gains; gains = []; if (!l.length) return; const n = l.reduce((x, e) => x + e.n, 0), de = [...new Set(l.map((e) => e.de))]; UI.avis(`<b>+${pl(n, 'obole')}</b>, ${UI.txt(P.raisons[de[0]] || '')}${de.length > 1 ? ', et ce n’est pas tout' : ''}.`, 'obole'); };
  UI.ecouter((e) => { if (e.type === 'appel:oboles' && !['echange', 'bienvenue', 'legende'].includes(e.de)) { gains.push(e); clearTimeout(minut); minut = setTimeout(annoncer, 900); } });
  UI.appel = {
    ouvert: (s) => A.ouvert(s), rendre, quai, scene, pastille: (s) => (etat().fige != null ? 0 : A.oboles(s)), montrer,
    toucher(id) { if (!id) return; if (id === 'enclume') { UI.son('frappe', { pitch: 0.6, vol: 0.5 }); return; } UI.son('clic'); if (id.startsWith('heros:')) voir(id.slice(6)); }, // sur les côtés, le héros s'avance ; au milieu, sa fiche s'ouvre
    /* qui est dans la lumière */
    sur() { const c = UI.vue && UI.vue.courante, v = c && c.nom === 'appel' && !c.rite && c.vedette && rec(c.vedette.id); return v ? `<p class="ap-legende" data-k="l${v.id}"><b>${UI.txt(v.nom)}</b><small>${UI.txt(v.titre)}</small></p>` : ''; },
    entrer(s, o) { if (o && o.genre) etat().genre = o.genre; },
    actions: {
      banniere(d) { etat().genre = d.genre; }, appeler(d, el) { appeler(+d.n, el); }, regles() { UI.ouvrir('appel-regles'); }, 'choisir-heros'() { UI.ouvrir('appel-heros', {}); },
      echanger(d, el) { const r = A.echanger(UI.s); if (UI.tente(r, el, 'piece')) KIT.etincelles(el); },
      'voir-heros'(d) { const c = UI.vue && UI.vue.courante; if (c && c.voir) c.voir(d.id); voir(d.id); },
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
