/* Interface, le renfort : une seule fenêtre. À gauche ses pièces, au milieu celle que l'on renforce dans son cercle, dessous ce que ça coûte, la chance et le risque, écrits.
   Un bouton, un essai ; « Jusqu'à » enchaîne tout seul jusqu'au prochain palier et s'arrête quand on veut. Règles : J.renfort (src/engine/forge.js) ; le cercle : src/gfx/autel.js. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, Rf = D.regles.renfort, Rn = J.renfort, NB = '\u00a0';
  const STAT = { atk: 'Attaque', def: 'Défense', pv: 'Vie' }, PLUS = D.regles.plusStat, haute = () => { const l = UI.etat.feuilles, f = l[l.length - 1]; return f && f.nom === 'renforcer' ? f.params : null; };
  let E = { etape: '', serie: null, dit: null, minuterie: 0 };                                     // etape : 'charge' pendant que la lumière monte ; serie : { cible, n, or, avant } ; dit : ce que le dernier essai a donné
  const lien = () => { const l = UI.app ? UI.app.querySelectorAll('.j-feuille:not(.sort) .rf-autel') : []; return l.length && root.Autel ? root.Autel.sur(l[l.length - 1]) : null; };
  const oublier = () => { root.clearTimeout(E.minuterie); E = { etape: '', serie: null, dit: null, minuterie: 0 }; };

  /* ce que l'on a coché. Sans rien dire, la cire se met toute seule là où un échec briserait tout ; en série, elle ne s'enlève jamais en route */
  function choix(s, o, p) { const perte = Rn.perte(o), haut = o.plus >= Rf.brise ? 1 : 0, dit = (p.cire || [])[haut]; return { perte, haut, forcer: !!p.sort && s.coups > 0 && !E.serie, protege: perte > 0 && (dit == null ? !!haut && (!!E.serie || s.eclats >= Rn.cout(s, o).eclats) : dit) }; }
  const devis = new Map(), prixSerie = (s, o, cible, protege) => { const k = [o.slot, o.t, o.plus, o.echecs || 0, cible, protege].join(); let r = devis.get(k); if (!r) { if (devis.size > 60) devis.clear(); devis.set(k, (r = Rn.devis(s, o, cible, protege))); } return r; };

  // ================================================================== un essai : la lumière monte, puis le moteur tire au sort
  function essayer(p) {
    const s = UI.s, o = J.objet(s, p.id); if (!o || E.etape) return; const c = choix(s, o, p), m = Rn.manque(s, o, c); if (m) { finir(o); return; }
    const S = E.serie, court = UI.calme() ? 0.06 : S ? 0.26 : 0.62; E.etape = 'charge'; if (!S) E.dit = null; const a = lien(); if (a) a.monter(court); UI.son('soufflet', { vol: S ? 0.25 : 0.5, pitch: 1.1 + o.plus * 0.03 }); E.minuterie = root.setTimeout(() => tomber(p, c), court * 1000); UI.rendre();
  }
  function tomber(p, c) {
    E.etape = ''; if (haute() !== p) return; const s = UI.s, S = E.serie, o = J.objet(s, p.id), or = s.or, r = o ? Rn.faire(s, p.id, c) : null; if (!r || !r.ok) { if (r) UI.tente(r); finir(o); return; }
    p.sort = false; const a = lien(); if (a) a.dire(r); E.dit = { r, t: Date.now() }; if (S) { S.n++; S.or += or - s.or; if (r.plus < S.cible && !r.brise && !S.stop) { E.minuterie = root.setTimeout(() => essayer(p), UI.calme() ? 60 : 260); UI.rendre(); return; } finir(o); return; } UI.rendre();
  }
  function finir(o) { const S = E.serie; E.serie = null; E.etape = ''; if (S && S.n && o) E.dit = { serie: S, plus: o.plus, r: E.dit && E.dit.r, t: Date.now() }; UI.rendre(); }

  const PALIER = { 6: '+6 : elle n’en redescendra plus jamais.', 10: '+10. Les voisins plissent les yeux.', 12: '+12. Elle éclaire la pièce toute seule.', 15: '+15. Plus rien à lui apprendre.' };
  function mot(d) {
    const r = d.r; if (d.serie) { const S = d.serie; return [d.plus > S.avant ? 'oui' : 'non', `${S.n > 1 ? `${S.n} essais` : 'Un essai'} : +${S.avant} → <b>+${d.plus}</b>${r && r.brise ? ', le renfort a cédé' : ''}`]; }
    if (r.reussi) return ['oui', PALIER[r.plus] || `Ça a pris : <b>+${r.plus}</b>`]; if (r.brise) return ['casse', `Brisé : +${r.avant} redevient <b>+${r.plus}</b>`]; if (r.protege) return ['cire', 'Raté. La cire a fondu à sa place.'];
    return ['non', r.plus < r.avant ? `Raté : +${r.avant} redevient <b>+${r.plus}</b>` : 'Raté. Rien de perdu, sauf les matériaux.'];
  }

  // ================================================================== les morceaux de la fenêtre
  const rayon = (s, p) => {
    const porte = J.portes(s), pris = new Set(porte.map((o) => o.id)), sac = UI.large() ? s.objets.filter((o) => !pris.has(o.id)).sort((a, b) => !!b.emb - !!a.emb || b.t - a.t || b.q - a.q || b.plus - a.plus) : [], cas = (o) => UI.caseObjet(o, { act: 'choisir', choisi: o.id === p.id }), r = J.stats(s).reso, x = r.suite;
    return `<aside class="rf-cote" data-k="cote"><h3>Sur toi</h3><div class="rf-cases rf-portees">${porte.map(cas).join('')}</div>${sac.length ? `<h3>Dans le sac</h3><div class="rf-cases rf-sac">${sac.map(cas).join('')}</div>` : ''}
      <section class="rf-reso${r.niveau ? ' is-active' : ''}" data-k="reso" data-bulle="texte:resonance"><h3>${UI.ico('coupdusort', 16)}Résonance${r.niveau ? ` <b class="t-vert">+${Math.round(r.bonus * 100)}${NB}%</b>` : ''}</h3>${x ? `<p><b>${x.n}/${r.sur}</b> pièces à +${x.niveau}</p>${UI.jauge(x.n / r.sur)}<small>À dix : +${Math.round(x.bonus * 100)}${NB}% d’attaque, de défense et de vie</small>` : '<p>Tout à +15. Le jeu te regarde avec respect.</p>'}</section>${UI.aide('renfort') || UI.aide('risque')}</aside>`;
  };
  /* une case de matériau : possédé sur demandé. genre : ce que la bulle raconte */
  const materiau = (ico, nom, a, b, bulle, des) => (b ? `<li class="rf-mat ${a >= b ? 'is-ok' : 'is-ko'}" data-k="${nom}" data-bulle="${bulle}">${UI.ico(ico, 32)}<b>${UI.n(a)}<i>/${UI.n(b)}</i></b><small>${nom}</small></li>` : `<li class="rf-mat is-vide" data-k="${nom}" data-bulle="${bulle}">${UI.ico(ico, 32)}<b>·</b><small>dès +${des}</small></li>`);
  function materiaux(s, o, c) {
    const x = Rn.cout(s, o), cire = c.perte > 0, sort = s.coups > 0;
    return `<ul class="rf-mats">${materiau(UI.icoMatiere('minerai', o.t), 'Minerai', Math.floor(J.lire(s.minerai, o.t)), x.minerai, 'matiere:minerai-' + o.t, 1)}${materiau(UI.icoMatiere('composant', x.z), 'Butin', Math.floor(J.lire(s.composants, x.z)), x.composants, 'matiere:composant-' + x.z, Rf.sur + 1)}${materiau(UI.icoMatiere('noyau', x.z), 'Noyau', Math.floor(J.lire(s.noyaux, x.z)), x.noyaux, 'matiere:noyau-' + x.z, Rf.brise + 1)}
      <li class="rf-mat rf-mat--choix${cire ? (s.eclats >= x.eclats ? ' is-ok' : ' is-ko') : ' is-vide'}" data-k="cire"><button data-act="cire" data-bulle="texte:cire" aria-pressed="${c.protege && !c.forcer}" ${cire && !E.serie ? '' : 'disabled'} aria-label="Cire de garde, ${UI.n(x.eclats)} éclats">${UI.ico('protege', 32)}<b>${cire ? `${UI.ico('eclats', 16)}${UI.n(x.eclats)}` : '·'}</b><small>${cire ? 'Cire' : `dès +${Rf.sur + 2}`}</small></button></li>
      <li class="rf-mat rf-mat--choix${sort ? ' is-ok' : ' is-vide'}" data-k="sort"><button data-act="sort" data-bulle="texte:coupdusort" aria-pressed="${c.forcer}" ${sort && !E.serie ? '' : 'disabled'} aria-label="Coup du sort, ${s.coups} en réserve">${UI.ico('coupdusort', 32)}<b>×${s.coups}</b><small>Sort</small></button></li></ul>`;
  }
  function chance(s, o, c, m) {
    const p = c.forcer ? 1 : Rn.chance(s, o), pc = Math.round(p * 100), plus = c.forcer ? 0 : Math.round(Math.min(p, (o.echecs || 0) * Rf.acharnement) * 100), [ico, cls, t] = c.forcer ? ['coupdusort', 't-or', 'Coup du sort : ça réussit. Point.'] : p >= 1 ? ['coche', 't-vert', o.plus < Rf.sur ? `Jusqu’à +${Rf.sur}, on ne rate jamais.` : 'Celui-là, personne ne le rate.'] : c.protege ? ['protege', 't-vert', `Protégée : au pire, elle reste à +${o.plus}.`] : !c.perte ? ['info', '', 'Un échec ne coûte que les matériaux.'] : c.haut ? ['baisse', 't-rouge', `Un échec brise le renfort : retour à +${Rf.sur}.`] : ['baisse', 't-rouge', `Un échec la ramène à +${o.plus - 1}.`];
    return `<div class="rf-chance" data-k="chance"><p class="rf-pc"><b>${pc}${NB}%</b><span>de réussite${plus && pc > plus ? `<small>dont ${plus}${NB}% d’acharnement</small>` : ''}</span></p><div><span class="k-chances__barre" role="img" aria-label="${pc} % de réussite"><i class="fe-sur" style="--p:${pc}"></i>${pc < 100 ? `<i class="fe-rate" style="--p:${100 - pc}"></i>` : ''}</span>${m ? `<p class="rf-risque t-or">${UI.ico('info', 16)}<span>${UI.raison(m)}</span></p>` : `<p class="rf-risque ${cls}">${UI.ico(ico, 16)}<span>${t}</span></p>`}</div></div>`;
  }

  UI.feuille('renforcer', {
    titre: 'Renforcer', cls: 'fe-renfort',
    entrer(s, p) { oublier(); if (!J.objet(s, p.id)) { const l = J.portes(s).sort((a, b) => a.plus - b.plus); p.id = (J.objet(s, s.porte.arme) || l[0] || s.objets[0] || {}).id; } p.cire = [null, null]; }, sortir: oublier,
    rendre(s, p) {
      const o = J.objet(s, p.id); if (!o) return UI.enTete('Renforcer') + UI.vide('sac', 'Aucune pièce à renforcer. L’enclume est juste là.'); const max = o.plus >= Rf.max, c = choix(s, o, p), k = D.emplacements[o.slot].stat, v = J.stat(s, o), suite = v * (1 + PLUS * (o.plus + 1)) / (1 + PLUS * o.plus), [va, vb] = UI.n(v) === UI.n(suite) ? [UI.dec(v), UI.dec(suite)] : [UI.n(v), UI.n(suite)], d = E.dit && Date.now() - E.dit.t < 9000 ? mot(E.dit) : null, l = Rn.lueur(o), S = E.serie;
      root.requestAnimationFrame(() => { if (haute() === p) { const a = lien(), x = J.objet(UI.s, p.id); if (a && x) a.montrer(x); } });
      return `${UI.enTete('Renforcer')}<div class="rf-atelier">${rayon(s, p)}<div class="rf-main" data-k="main"><section class="rf-scene" data-k="scene"><div class="rf-autel" data-fige data-k="autel" aria-hidden="true"></div><h2 class="rf-nom r-${o.q}">${UI.nomObjet(o)}</h2>
        <div class="rf-cote-n rf-avant l-${l}"><b data-k="n${E.dit ? E.dit.t : 0}"${E.dit && !E.dit.serie && E.dit.r.avant !== o.plus ? ` class="is-${o.plus > E.dit.r.avant ? 'monte' : 'baisse'}"` : ''}>+${o.plus}</b><span>${STAT[k]}</span><em>${max ? UI.n(v) : va}</em></div>${max ? `<div class="rf-cote-n rf-apres l-4"><b class="rf-fin">${UI.ico('oeuvre', 48)}</b><span>Au sommet</span></div>` : `<div class="rf-cote-n rf-apres l-${Rn.lueur({ plus: o.plus + 1 })}"><b>+${o.plus + 1}</b><span>${STAT[k]}</span><em>${vb}</em></div>`}
        ${d ? `<p class="rf-dit is-${d[0]}" role="status" data-k="d${E.dit.t}">${d[1]}</p>` : S ? `<p class="rf-dit is-serie" data-k="serie">Jusqu’à +${S.cible}…</p>` : ''}</section>${max ? `<p class="fe-note">${UI.ico('oeuvre', 24)}<span>+15. Plus rien à lui apprendre. Regarde-la briller, c’est tout.</span></p>` : materiaux(s, o, c) + chance(s, o, c, S ? null : Rn.manque(s, o, c))}</div></div>`;
    },
    pied(s, p) {
      const o = J.objet(s, p.id); if (!o || o.plus >= Rf.max) return ''; const S = E.serie; if (S) return `<div class="rf-actions">${UI.btn(S.stop ? 'On s’arrête…' : `Arrêter<small>${S.n} essai${S.n > 1 ? 's' : ''} · ${UI.ico('or', 16)}${UI.n(S.or)}</small>`, { act: 'arreter', cls: 'k-btn--large' })}</div>`;
      const c = choix(s, o, p), m = Rn.manque(s, o, c), x = Rn.cout(s, o), cible = Rn.cible(o), prix = m ? null : prixSerie(s, o, cible, c.protege || o.plus < Rf.brise && cible > Rf.brise), l = [];
      if (m && m.raison === 'minerai' && J.acces(s).mine) l.push(UI.btn('À la mine', { act: 'aller', d: { lieu: 'mine' }, ico: 'nav-mine' })); else if (m && (m.raison === 'composants' || m.raison === 'noyaux')) l.push(UI.btn('À l’aventure', { act: 'aller', d: { lieu: 'aventure' }, ico: 'nav-aventure' }));
      else if (cible > o.plus + 1 || Rn.chance(s, o) < 1) l.push(UI.btn(`Jusqu’à +${cible}${prix ? `<small class="${prix.or > s.or ? 't-rouge' : ''}">${prix.n > cible - o.plus ? '≈ ' : ''}${UI.ico('or', 16)}${UI.n(prix.or)}</small>` : ''}`, { act: 'serie', ico: 'serie', off: !!m, d: { cible, muet: '' } }));
      return `<div class="rf-actions">${l.join('')}${UI.btn(`Renforcer<small class="${s.or < x.or ? 't-rouge' : ''}">${UI.ico('or', 16)}${UI.n(x.or)}</small>`, { act: 'essayer', cls: 'k-btn--chaud k-btn--forge rf-grand', off: !!m, d: { muet: '' } })}</div>`;
    },
    actions: {
      choisir(d) { const p = haute(); if (!p || E.serie || +d.id === p.id) return; oublier(); p.id = +d.id; p.cire = [null, null]; p.sort = false; },
      cire() { const p = haute(), s = UI.s, o = p && J.objet(s, p.id); if (!o) return; const c = choix(s, o, p); p.cire[c.haut] = !c.protege; if (p.cire[c.haut]) p.sort = false; },
      sort() { const p = haute(); if (p) p.sort = !p.sort; },
      essayer() { const p = haute(); if (p && !E.etape) essayer(p); },
      serie(d) { const p = haute(), o = p && J.objet(UI.s, p.id); if (!o || E.etape) return; p.sort = false; E.dit = null; E.serie = { cible: +d.cible, n: 0, or: 0, avant: o.plus }; essayer(p); },
      arreter() { const p = haute(); if (!E.serie || !p) return; if (E.etape) E.serie.stop = true; else { root.clearTimeout(E.minuterie); finir(J.objet(UI.s, p.id)); } }, // entre deux essais, tout de suite ; pendant un essai, après lui
    },
  });

  /* au survol : ce qu'est un matériau, et où il se trouve */
  UI.bulles.matiere = (cle) => {
    const [type, i] = cle.split('-'), n = +i, s = UI.s, z = J.zone(n), ou = type === 'minerai' ? 'Se creuse à la mine. Les mineurs en ramènent même quand tu dors.' : type === 'noyau' ? `Au cœur du gardien. Zone : ${UI.txt(z.nom)}.` : `Sur les monstres. Zone : ${UI.txt(z.nom)}.`;
    return `<header>${UI.ico(UI.icoMatiere(type, n), 32)}<div><h3>${UI.txt(UI.nomMatiere(type, n))}</h3><span class="k-ilvl">${UI.n(Math.floor(J.lire(type === 'minerai' ? s.minerai : type === 'noyau' ? s.noyaux : s.composants, n)))} en réserve</span></div></header><p>${ou}</p>`;
  };
})(typeof window !== 'undefined' ? window : globalThis);
