/* Interface, écran Mine : la paroi se pioche du doigt, les mineurs creusent le reste du temps, un filon doré passe parfois. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, NB = '\u00a0', doc = root.document;
  const temps = () => root.performance.now(), nb = (s) => s.chasse.zoneMax + 1;                    // un métal par zone atteinte
  const etat = () => UI.etat.mine || (UI.etat.mine = { metal: null, filon: false, presence: 0, attente: 18 + Math.random() * 20, vu: 0, pris: 0, prise: null });
  const choix = (s) => { const m = etat().metal; return m == null ? nb(s) - 1 : Math.min(m, nb(s) - 1); };
  const depose = (s) => { const e = etat(); UI.partage.mine = Object.assign(UI.partage.mine || {}, { metal: choix(s), filon: e.filon }); };

  // ================================================================== la matière de chaque métal, pour remplir sa jauge
  const TEINTES = [['#7a2f14', '#c4602a', '#f09a54', '#ffd9a0'], ['#3c4256', '#717a92', '#aab4c8', '#eef4ff'], ['#5c6884', '#a2b2cc', '#dde8f6', '#ffffff'], ['#125c54', '#26a08a', '#70e0bc', '#dcfff0'], ['#2a1648', '#5a34a0', '#9a68e8', '#e4ccff'], ['#7a4a10', '#d8962a', '#ffd25c', '#fff8d0'], ['#44607c', '#86aecb', '#cfe9f8', '#ffffff'], ['#7c1c1c', '#cc4630', '#ff8e5a', '#ffe0b8'], ['#0e2440', '#24568c', '#58a4d8', '#d4f4ff'], ['#6c1c5c', '#c84a94', '#ff94b8', '#ffe8c8']];
  (function matieres() {
    const c = doc.createElement('canvas'); c.width = 32; c.height = 8; const x = c.getContext('2d'), h = J.rng(41), bruit = Array.from({ length: 256 }, h), l = [];
    TEINTES.forEach((t, i) => { for (let a = 0; a < 32; a++) for (let b = 0; b < 8; b++) { const f = (a + b * 2) % 16, n = bruit[(b >> 1) * 16 + (a >> 1)]; x.fillStyle = b === 0 ? t[2] : b > 6 ? t[0] : f === 3 && n > 0.35 ? t[3] : f > 1 && f < 6 ? t[2] : n > 0.86 ? t[0] : t[1]; x.fillRect(a, b, 1, 1); } l.push(`[data-m="${i}"]{--t:url(${c.toDataURL()});--b:${t[3]}}`); });
    const st = doc.createElement('style'); st.textContent = l.join(''); doc.head.append(st);
  })();
  const matiere = (t) => (t < 10 ? t : 6 + ((t - 6) % 4));

  // ================================================================== le panneau
  const parMin = (x) => { const v = x * 60; return UI.n(v < 10 ? Math.round(v) : v); };
  /* ce que les apprentis prennent dans cette réserve, par seconde */
  const pris = (s, t) => { let n = 0; if (s.etablis.length) for (const x of J.atelier.repartir(s)) if (x.p.t === t) n += x.besoin * x.f; return n; };
  function faits(s, t) { const a = J.lire(s.minerai, t), r = J.reserve(s, t), d = J.mine.debit(s, t), n = J.lire(s.mineurs, t), c = J.mine.cout(s, t); return { a, r, d, n, c, plein: n > 0 && a >= r * 0.999, v: a / r, manque: Math.max(0, c - s.or) }; }
  const equipe = (n) => (n ? `${UI.n(n)}${NB}mineur${n > 1 ? 's' : ''}` : 'Aucun mineur');
  function mot(s, t, f) {
    if (!f.n) return 'Personne ne creuse ici. À part toi.'; if (f.plein) return '<b class="mi-alerte">Réserve pleine</b> : les mineurs soufflent.';
    const p = pris(s, t), net = f.d - p; return net <= f.d * 0.05 ? `Les apprentis prennent tout : ${parMin(p)}/min.` : `Pleine dans ${UI.duree((f.r - f.a) / net)}${p > 0.005 ? ', apprentis servis' : ''}.`;
  }
  /* le métal que l'on pioche : grande carte, en tête */
  function grande(s, t) {
    const f = faits(s, t), gain = J.mine.mult(s) * D.regles.mineurs.debit;
    return `<section class="k-plaque k-plaque--rivets mi-grande" data-m="${matiere(t)}" data-k="grande">
      <div class="mi-tete"><span class="mi-socle">${UI.ico('minerai-' + matiere(t), 48)}</span><div class="k-suite"><h2>${UI.txt(J.metal(t).nom)}</h2><p>${equipe(f.n)}${f.n ? ` <b class="t-vert">+${parMin(f.d)}/min</b>` : ''}</p></div><p class="mi-stock"><b data-fige>${UI.n(f.a)}</b><small>sur ${UI.n(f.r)}</small></p></div>
      ${UI.jauge(f.v, 'mi-jauge' + (f.plein ? ' is-pleine' : ''))}
      <div class="mi-pied"><p>${mot(s, t, f)}${f.manque ? `<small class="t-rouge">Il manque ${UI.n(Math.ceil(f.manque))}${NB}or.</small>` : `<small>Un de plus : +${parMin(gain)}/min</small>`}</p><button class="k-btn k-btn--chaud mi-embauche" data-tenir="embaucher" data-act="rien" data-muet data-t="${t}"${f.manque ? ' disabled' : ''} aria-label="Embaucher un mineur, ${UI.n(f.c)} or"><span>Embaucher<small>${UI.ico('or', 16)} ${UI.n(f.c)}</small></span></button></div></section>`;
  }
  /* les autres métaux : une ligne chacun, à toucher pour y aller piocher */
  function ligne(s, t) {
    const f = faits(s, t), nom = UI.txt(J.metal(t).nom);
    return `<li class="mi-ligne${f.plein ? ' is-pleine' : ''}" data-m="${matiere(t)}" data-k="m${t}"><button class="mi-aller" data-act="choisir" data-t="${t}" aria-label="Piocher : ${nom}">${UI.ico('minerai-' + matiere(t), 32)}<span class="mi-nom"><b>${nom}</b><small>${f.plein ? '<b class="mi-alerte">Pleine</b>' : f.n ? `×${UI.n(f.n)} · +${parMin(f.d)}/min` : 'Aucun mineur'}</small></span>${UI.jauge(f.v, 'mi-jauge', UI.n(f.a))}</button>
      <button class="k-btn k-btn--petit mi-plus" data-tenir="embaucher" data-act="rien" data-muet data-t="${t}"${f.manque ? ' disabled' : ''} aria-label="Embaucher un mineur, ${nom}, ${UI.n(f.c)} or${f.manque ? ', il manque ' + UI.n(Math.ceil(f.manque)) : ''}"><span>Embaucher<small class="${f.manque ? 't-rouge' : ''}">${UI.ico('or', 16)} ${UI.n(f.c)}</small></span></button></li>`;
  }
  /* ce que ce tas peut devenir : le chemin le plus court vers l'enclume */
  function usages(s, t) {
    const fam = J.stats(s).famille, l = D.ordre.filter((k) => J.forge.connu(s, k, k === 'arme' ? fam : undefined, t)); if (!l.length) return '';
    return `<section class="k-plaque k-plaque--tole mi-usages" data-k="usages"><h3>Assez pour</h3><div>${l.map((k) => { const p = { slot: k, famille: k === 'arme' ? fam : undefined, t }, n = Math.floor(J.lire(s.minerai, t) / J.forge.cout(k, t).minerai); return `<button data-act="forger" data-slot="${k}" data-famille="${p.famille || ''}" data-t="${t}" data-k="${k}" class="${n ? '' : 'is-rien'}" aria-label="${UI.nomPlan(p)} : ${UI.n(n)}">${UI.icoPlan(p, 32)}<b>×${UI.n(n)}</b></button>`; }).join('')}</div></section>`;
  }

  // ================================================================== le filon doré : de 40 à 90 secondes de présence, puis il attend
  function guetter(s) {
    const e = etat(), t = temps(); if (e.vu && !e.filon) e.presence += Math.min(600, t - e.vu) / 1000; e.vu = t;
    if (!e.filon && e.presence > e.attente) { e.filon = true; UI.son('clochette', { vol: 0.5 }); } depose(s);
  }
  function prendre(s) {
    const e = etat(); if (!e.filon) return; const r = J.mine.piocher(s, choix(s), true); if (!r.ok) return; e.filon = false; e.presence = 0; e.attente = 40 + Math.random() * 50; e.pris++; e.prise = { t: temps(), n: r.n }; UI.vibre([10, 30, 20]); depose(s);
    const el = UI.app.querySelector('.mi-stock'); if (el) KIT.etincelles(el, { n: 22 });
  }
  let coup = 0;
  function piocher(s) { const t = temps(); if (t - coup < 115) return; coup = t; etat().touche = true; J.mine.piocher(s, choix(s)); } // huit coups par seconde au plus
  function choisir(s, t) { const e = etat(); if (choix(s) === t) return; e.metal = t; depose(s); roule.vu = null; const p = UI.app.querySelector('.k-panneau'); if (p) p.scrollTop = 0; }

  /* le grand nombre roule vers sa valeur : un filon se voit entrer dans la réserve */
  const roule = { vu: null, t: 0, on: false };
  function rouler() { const s = UI.s, el = UI.app && UI.etat.lieu === 'mine' && UI.app.querySelector('.mi-stock b'); if (!el || UI.etat.mode) { roule.on = false; roule.vu = null; return; } const v = J.lire(s.minerai, choix(s)); roule.vu = roule.vu == null || UI.calme() || Math.abs(v - roule.vu) < 1 ? v : roule.vu + (v - roule.vu) * 0.2; const x = UI.n(roule.vu); if (el.textContent !== x) el.textContent = x; root.requestAnimationFrame(rouler); }

  UI.ecran('mine', {
    musique: 'mine', part: 0.38, continu: true,
    scene: () => ({ nom: 'mine', params: {} }),
    rendre(s) {
      guetter(s); if (!roule.on) { roule.on = true; root.requestAnimationFrame(rouler); } const c = choix(s), l = []; for (let t = nb(s) - 1; t >= 0; t--) if (t !== c) l.push(ligne(s, t));
      return `${s.mineurs.reduce((a, n) => a + n, 0) < 4 && s.or >= J.mine.cout(s, c) ? UI.aide('mineurs') : ''}${grande(s, c)}${l.length ? `<ul class="k-plaque k-plaque--clous mi-liste">${l.join('')}</ul>` : ''}${usages(s, c)}`;
    },
    sur(s) {
      const e = etat(), p = e.prise && temps() - e.prise.t < 1800 ? e.prise : null;
      return p ? `<p class="mi-prise" data-k="prise${e.pris}">${e.pris === 1 ? 'Premier filon doré' : `${e.pris}e filon doré`} : <b>+${UI.n(p.n)}</b> ${UI.txt(J.metal(choix(s)).nom).toLowerCase()}</p>` : e.filon ? `<button class="mi-filon" data-act="or" data-muet data-k="filon">${UI.ico('or', 24)}<span>Filon doré</span></button>` : !e.touche && s.mineurs[0] < 4 && nb(s) < 2 ? '<p class="mi-geste" data-k="geste">Garde le doigt sur la paroi</p>' : '';
    },
    toucher(id, ev, s) { if (id === 'or') { prendre(s); return; } if (id && id.startsWith('filon:')) choisir(s, +id.slice(6)); piocher(s); },
    evenement(e) { if (e.type === 'mineur') UI.son('piece', { pitch: 0.9 + Math.random() * 0.3, vol: 0.6 }); },
    entrer(s, o) { const g = o && o.guide, e = etat(); e.vu = 0; roule.vu = null; const t = o && o.t != null ? o.t : g && (g.manque && g.manque.type === 'minerai' ? g.manque.i : g.t); if (t != null && t < nb(s)) e.metal = t; depose(s); },
    sortir() { etat().vu = 0; },
    actions: {
      rien() {}, or: () => prendre(UI.s), choisir: (d) => choisir(UI.s, +d.t),
      embaucher(d, el) { const r = J.mine.embaucher(UI.s, +d.t); if (el ? UI.tente(r, el) : r.ok) { if (el) KIT.etincelles(el, { n: 8 }); UI.vibre(8); } }, // tenu : jusqu'à ce que l'or manque, sans gronder
      forger: (d) => UI.aller('forge', 'enclume', { plan: { slot: d.slot, famille: d.famille || undefined, t: +d.t } }),
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
