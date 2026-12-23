/* recrues-tetes.js : les têtes d'animaux posées sur un corps humain, avec les queues et les ailes qui vont avec.
   Repère d'une tête : origine au menton, crâne centré en (.8, −8.6) de rayon 6, regard vers +x. A : le poil, B : le ventre et le museau, C : les habits, D : le détail, G : ce qui brille. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, spline, xf, chain, hash2 } = RIG, { teteDe, queueDe, ailesDe } = RC, { sin, cos, PI, max, min, abs } = Math, TAU = PI * 2;
  /* ---------- le petit outillage ---------- */
  const rond = (P, m, x, y, rx, ry, o = {}) => P.begin().ball(x, y, rx, ry == null ? rx : ry, o.rot || 0).commit(m, o);
  const masse = (P, m, pts, o = {}) => P.begin(o.k || 0).poly(spline(pts, true, 4), { bevel: o.bv == null ? 3 : o.bv, curve: o.cv || 0 }).commit(m, o);
  const touffe = (P, m, L, o = {}) => { P.begin(o.k == null ? .8 : o.k); for (const l of L) P.lock(...l); return P.commit(m, o); }; // des mèches fondues en une seule masse
  const meches = (P, m, L, o) => { for (const l of L) P.begin().lock(...l).commit(m, o); }; // des mèches une à une
  const tresse = (P, m, C, r, o = {}) => { P.begin(o.k == null ? 1 : o.k); for (let i = 0; i < C.length - 1; i++) P.limb(C[i][0], C[i][1], r(i / (C.length - 1)), C[i + 1][0], C[i + 1][1], r((i + 1) / (C.length - 1))); return P.commit(m, o); }; // une chaîne souple et son épaisseur
  const truffe = (P, x, y, rx = 1.6, ry = 1.2, m = 'nose') => { rond(P, m, x, y, rx, ry, { edge: 0, bias: -.1 }); P.dot(x - .2, y - ry * .6, m, .95); };
  /* une oreille pointue : base, pointe, largeur, dedans */
  const oreille = (P, x, y, X, Y, w, m, dedans, bias = 0) => { P.begin().poly(spline([[x - w, y + 1], [X - w * .3, Y + 1], [X + w * .2, Y], [x + w, y]], false, 4), { bevel: 1.8 }).commit(m, { bias }); if (dedans) P.begin().poly([[x - w * .3, y], [X, Y + 2.6], [x + w * .5, y - .6]], { bevel: 0 }).commit(dedans, { edge: 0, bias: -.1 }); };
  const ronde = (P, x, y, r, m, dedans, bias = 0) => { rond(P, m, x, y, r, r, { bias }); if (dedans) rond(P, dedans, x + .3, y + .5, r * .58, r * .58, { edge: 0, bias: -.12 + bias }); };

  /* ---------- les yeux ---------- [proche, lointain], puis les mêmes au grand format, deux fois plus fins */
  const OEIL = {
    malin: [['kkkk', 'iiki', '.ii.'], ['kk', 'ki', 'i.']], amande: [['.kkk', 'kiki', 'iiki', '.ii.'], ['kk', 'ki', 'ki', 'i.']], perle: [['.kk.', 'kskk', 'kkkk', '.kk.'], ['kk', 'sk', 'kk', 'kk']], doux: [['kkkk', 'kskk', 'kkdk', '.kk.'], ['kk', 'sk', 'kd', 'k.']], bille: [['.kk', 'skk', 'kkk'], ['sk', 'kk']], fard: [['.kkk.', 'kksk.', '.kkkk'], ['kk', 'k.']], phare: [['.iiii.', 'iiiiii', 'iiskii', 'iikkii', 'iiiiii', '.iiii.'], ['iii', 'iii', 'iki', 'iki', 'iii', 'iii']],
    rond: [['.ww.', 'wwik', 'wwkk', '.ww.'], ['ww', 'ik', 'kk', 'ww']], las: [['pppp', 'kkkk', 'wwik', '.ww.'], ['pp', 'kk', 'ik', 'w.']], disque: [['.iii.', 'iikki', 'iikki', 'iiiii', '.iii.'], ['.ii', 'iki', 'iki', 'iii', '.ii']], point: [['sk', 'kk'], ['s', 'k']],
  };
  /* au grand format, chaque pixel d'un motif en devient quatre, les angles arrondis d'après leurs voisins */
  const FIN = new Map(), fin = (r) => { let d = FIN.get(r); if (d) return d; d = []; const c = (x, y) => (r[y] && r[y][x]) || '.'; r.forEach((l, y) => { let h = '', b = ''; for (let x = 0; x < l.length; x++) { const p = c(x, y), n = c(x, y - 1), e = c(x + 1, y), s = c(x, y + 1), o = c(x - 1, y); h += (o === n && o !== s && n !== e ? n : p) + (n === e && n !== o && e !== s ? e : p); b += (s === o && s !== e && o !== n ? o : p) + (e === s && e !== n && s !== o ? s : p); } d.push(h, b); }); FIN.set(r, d); return d; };
  const motif = (P, r, x, y, cle) => P.stamp(P.fin ? RIG.agrandir(r, RIG.facteur(P)) : RC.gros(P) ? fin(r) : r, x, y, cle);
  const PAUP = { blink: [['kkkk'], ['kk']], closed: [['k..k', '.kk.'], ['k.', '.k']], happy: [['.kk.', 'k..k'], ['kk', 'k.']], hurt: [['kk..', '..kk', 'kk..'], ['.k', 'k.', '.k']] };
  function yeux(P, style, x, y, p, o = {}) {
    if (P.fin && RIG.aOeil(style)) { const e = o.e == null ? 5 : o.e, c = { etat: p.oeil, c: o.c || (style === 'perle' || style === 'bille' || style === 'point' || style === 'doux' || style === 'fard' ? null : ['gold', .75]), p: o.p, s: o.s, k: o.k }; RIG.oeil(P, style, x, y, c); if (e) RIG.oeil(P, style, x + e, y, Object.assign({ loin: true }, c)); return; }
    RIG.oeilNoir(P, style, x, y, { etat: p.oeil, e: o.e, k: o.k, c: o.c || (style === 'perle' || style === 'bille' || style === 'point' || style === 'doux' || style === 'fard' ? ['leather'] : ['gold', .75]) }); return;
    const e = o.e == null ? 5 : o.e, cle = { k: o.k || ['ink', .1], s: ['eyewhite', .95], w: ['eyewhite', .9], i: o.c || ['gold', .75], d: o.d || ['leather', .3], p: o.p || ['A', .34] }, f = PAUP[p.oeil], S = f || OEIL[style], cen = (r) => [r[0].length / 2, r.length / 2], met = (r, cx, dy = 0) => { const [w, h] = cen(r); motif(P, r, cx - w, y - h + dy, cle); };
    met(S[0], x, f ? .6 : 0); if (e) met(S[1], x + e, f ? .6 : 0); const h = OEIL[style][0].length / 2, s = { k: o.s || cle.k }, b = o.b || 0;
    if (p.oeil === 'angry') { motif(P, ['kk..', '.kkk'], x - 2, y - h - 1.4 + b, s); if (e) motif(P, ['..k', 'kk.'], x + e - 1.4, y - h - 1.4 + b, s); }
    else if (p.oeil === 'sad' || p.oeil === 'hurt') { motif(P, ['..kk', 'kk..'], x - 2, y - h - 2.4 + b, s); if (e) motif(P, ['k.', '.k'], x + e - 1, y - h - 2.4 + b, s); }
    else if (p.oeil === 'wide') { motif(P, ['.kk.'], x - 2, y - h - 2.4 + b, s); if (e) motif(P, ['kk'], x + e - 1, y - h - 2.4 + b, s); }
  }
  // ------------------------------------------------------------------ renard
  teteDe('renard', {
    casque: [-.4, -9.4, 6.4, -.04], oeil: [3, -7.4],
    nuque(P, p) { touffe(P, 'A', [[-3, -7, -7.6 - p.v * 3, 2, 5.4, 1.2], [-2, -4, -5 - p.v * 3, 4.6, 5, 1]], { bias: -.14 }); },
    f(P, p, g, o) {
      const c = g.casque >= 0, w = p.v * 1.4; oreille(P, 2.8, -13, 4.2 - w, -20.6, 2.2, 'A', 'D', -.12);
      P.begin(1.2).ball(-.6, -9, 6.6, 6).ball(1, -5.4, 5, 4).commit('A');
      touffe(P, 'B', [[-2.4, -6.4, -5 - w, 3.2, 4.4, .8], [-1.4, -4, -2.6 - w, 3.6, 4, .6]], { bias: -.06, edge: 1 }); // joues en bataille
      P.begin(1).poly(spline([[1.4, -8.8], [5, -7.4], [10.6, -5.2], [11, -3.8], [7, -2.6], [2, -1.8], [-1.2, -3.6]], true, 4), { bevel: 3, curve: .5 }).commit('A', { edge: 1 }); // museau
      masse(P, 'B', [[-1.6, -4], [3, -4.8], [10.4, -4], [7, -2.2], [2, -1.2]], { bv: 1.6, edge: 0 }); truffe(P, 10.8, -5.4, 1.5, 1.2);
      oreille(P, -4, -13, -5.4 - w, -21, 2.8, 'A', 'D'); P.dot(-5.4 - w, -20.4, 'D', .3); P.dot(-5 - w, -19.4, 'D', .4);
      yeux(P, 'malin', 2, -7.8, p, { e: 4.6, c: ['gold', .8] }); RC.bouche(P, 'sourire', 6.2, -2.8, p.bouche);
    },
  });
  // ------------------------------------------------------------------ loup : toison (déguisé en mouton), balafre
  teteDe('loup', {
    casque: [-.6, -10.4, 6.8, -.04], oeil: [3, -8.6],
    nuque(P, p, g, o) { const w = p.v * 3; if (o.toison) { for (const [x, y, r] of [[-5, -4, 4], [-3, .4, 4], [-7, .4, 3]]) rond(P, 'B', x - w * .4, y, r, r, { bias: -.16 }); return; } P.begin(1.2).ball(-3, -4.6, 6, 6.4); for (const l of [[-6, -9, -6 - w, -.6, 5, 1], [-7, -6, -6 - w, 2, 5.4, 1], [-6.4, -3, -5 - w, 4, 5.6, .8], [-4, -.4, -3 - w, 5, 5.6, .6]]) P.lock(...l); P.commit('A', { bias: -.1 }); },
    f(P, p, g, o) {
      const w = p.v * 1.4; oreille(P, 3, -14, 4.6 - w, -20.6, 2.4, 'A', 'D', -.12);
      P.begin(1.4).ball(-.8, -9.6, 7.2, 6.4).ball(1, -5.6, 5.6, 4.6).commit('A'); P.begin().poly(spline([[-8, -10], [-3, -17], [4, -16.6], [7, -11.4], [3.4, -12], [1.4, -10.4], [-2, -11.8]], true, 4), { bevel: 0 }).shade(-.13);
      touffe(P, 'B', [[-2.4, -7, -6 - w, 3.6, 4.6, .8], [-1, -4.4, -3.4 - w, 4.6, 4.4, .6]], { edge: 1, bias: -.06 });
      P.begin(1).poly(spline([[1.2, -10.2], [5.4, -8.6], [10.8, -7], [12.4, -5.4], [11.8, -3.2], [7, -2], [2, -1.6], [-1, -4]], true, 4), { bevel: 3, curve: .5 }).commit('A', { edge: 1 });
      masse(P, 'B', [[-1.4, -4.6], [3, -4.8], [11.4, -4], [9, -1.6], [3, -.2], [-.8, -1.6]], { bv: 1.8, edge: 0 }); truffe(P, 11.8, -6.6, 1.8, 1.4);
      oreille(P, -4.4, -14, -6.6 - w, -21.4, 3, 'A', 'D');
      yeux(P, 'malin', 2.2, -9, p, { e: 4.8, c: ['eyeA', .5] }); P.dot(9, -2.8, 'fang', .95); P.dot(9, -1.8, 'fang', .6); RC.bouche(P, p.bouche ? 'crocs' : 'trait', 6.4, -2.8, p.bouche);
      if (o.toison) { for (const [x, y, r] of [[5, -14.4, 2.6], [-7, -5.6, 3], [1.4, -16, 3.2], [-7.4, -10.4, 3.2], [-3, -16, 3.4], [-5.6, -13.6, 3]]) { rond(P, 'B', x, y, r, r * .94, { shadow: [0, 1, .18] }); P.path([[x - r * .5, y], [x, y - r * .5], [x + r * .4, y]], 'B', .5); } P.begin().lock(-6.6, -8, -5.4, 4.6, 3.8, 1).commit('D', { bias: .04 }); }
      if (o.balafre) { P.path([[.6, -13], [2.4, -9.6], [3.6, -5]], 'scar', .6); P.dot(1.6, -11.4, 'scar', .3); }
    },
  });
  // ------------------------------------------------------------------ ours
  teteDe('ours', {
    casque: [-.8, -10.6, 7.4, -.04], oeil: [3.4, -9],
    nuque(P, p) { rond(P, 'A', -2.4, -3, 6.4, 5.4, { bias: -.18 }); },
    f(P, p, g, o) {
      ronde(P, 5, -15.6, 2.8, 'A', 'D', -.12); P.begin(1.6).ball(-.8, -10.2, 7.7, 6.6).ball(-.2, -5, 6.6, 4.6).commit('A'); ronde(P, -6, -15.4, 3.5, 'A', 'D'); touffe(P, 'A', [[-4, -5.6, -4.4 - p.v, 3.6, 4.4, .8], [-2.6, -3.4, -3 - p.v, 4.4, 4.4, .6]], { edge: 1, bias: -.06 });
      P.begin(1).ball(7, -5, 4.7, 3.7).ball(3.2, -3.4, 4.4, 3).commit('B', { edge: 1 }); truffe(P, 10, -7.4, 2.3, 1.8); P.line(9.8, -5.6, 9.4, -4.4, 'ink', .2); P.path([[1, -12.8], [2.6, -13.4], [4, -13]], 'A', .85);
      yeux(P, 'bille', 2.8, -9.8, p, { e: 5.2 }); RC.bouche(P, 'sourire', 7.6, -3.2, p.bouche);
    },
  });
  // ------------------------------------------------------------------ hibou : aigrettes, disques ; effraie : un cœur blanc pour visage
  teteDe('hibou', {
    casque: [-.2, -11, 7.2, 0], oeil: [3, -9],
    f(P, p, g, o) {
      const w = p.v; if (o.effraie) {
        P.begin(1).ball(.8, -9, 8, 7.8).commit('A', { tex: (x, y) => (hash2(x | 0, y | 0) > .82 ? -.22 : 0) }); const F = [[2.6, -11.6], [-.6, -15.4], [-4.8, -13], [-4.8, -7.4], [-1.6, -3], [2.6, -.6], [6.6, -3], [9.2, -7.4], [9.2, -12.8], [5.8, -15.2]];
        masse(P, 'D', F, { bv: 0, edge: 1 }); masse(P, 'B', F.map(([x, y]) => [2.4 + (x - 2.4) * .84, -7.8 + (y + 7.8) * .86]), { bv: 2.4, cv: .3, edge: 0 }); P.line(2.6, -10, 2.6, -8, 'B', .5); P.begin().poly([[1.8, -8.4], [4.2, -8.4], [3.4, -4], [2.6, -4]], { bevel: 1 }).commit('D', { edge: 1, bias: .16 });
        return yeux(P, 'perle', -.8, -9, p, { e: 6.8, b: .6 });
      }
      P.begin(1).ball(.8, -9, 8.2, 7.6).commit('A', { tex: (x, y) => (((x | 0) + (y | 0) * 2) % 5 === 0 ? -.14 : 0) }); masse(P, 'B', [[-3.4, -4.6], [3, -5.4], [8, -4.6], [3.4, -.6]], { bv: 1.6, edge: 0, bias: .05 });
      rond(P, 'D', 6.8, -9.2, 3.4, 5, { edge: 1, bias: -.1 }); rond(P, 'D', -.8, -9.2, 5.2, 5.2, { edge: 1 });
      yeux(P, 'phare', -.8, -9, p, { e: 7.2, c: ['G', .62], b: 3 }); touffe(P, 'A', [[4.4, -12.6, 5 - w, -7.4, 3.2, -.8], [2.8, -12, -9.6 - w, -8.6, 4.2, 1.4]], { bias: -.1, k: 0 }); P.begin().poly([[1.4, -9.4], [5, -9.4], [3.6, -3.4]], { bevel: 1.4 }).commit('gold', { shadow: [0, 1, .2], bias: -.1 });
    },
  });
  // ------------------------------------------------------------------ chat : tigre, masque ; oreille cassée
  teteDe('chat', {
    casque: [-.4, -9.6, 6.9, -.04], oeil: [3.4, -7.8],
    f(P, p, g, o) {
      const w = p.v * 1.2, m = o.motif === 'masque' ? 'D' : 'B'; oreille(P, 4.6, -12.4, 6.6 - w, -19, 2.6, 'A', 'D', -.12); P.begin(1.4).ball(.2, -9.2, 7, 5.5).ball(.2, -5.4, 6.2, 3.8).commit('A'); touffe(P, 'A', [[-3, -6, -5.6 - w, 1.8, 3.8, .6], [-2.4, -4, -4 - w, 3.6, 3.8, .6]], { edge: 1, bias: -.06 });
      if (o.motif === 'masque') rond(P, 'D', 4.4, -7, 5, 4.4, { edge: 0, bias: -.1 }); if (o.motif === 'tigre') for (const l of [[[-1.6, -14.4], [-1, -11.6]], [[1.4, -14.8], [1.4, -12]], [[4.2, -14.2], [3.8, -12]], [[-6.8, -9], [-4, -8.4]], [[-6.4, -6.4], [-3.6, -6.2]]]) P.path(l, 'D', .3);
      P.begin(1).ball(5.6, -4.4, 3.5, 2.6).ball(2.4, -4, 3, 2.4).commit(m, { edge: 0, bias: .04 }); P.dot(7, -6.4, 'scar', .85); P.dot(8, -6.4, 'scar', .6); P.dot(7.4, -5.4, 'ink', .3);
      if (o.oreille === 'cassee') { P.begin().poly([[-7.6, -11], [-7.4, -18.4], [-6, -16], [-4.6, -17.2], [-1.2, -12]], { bevel: 1.8 }).commit('A'); P.begin().poly([[-5.4, -12], [-6, -15], [-4.4, -15.4], [-2.8, -12.6]], { bevel: 0 }).commit('D', { edge: 0, bias: -.1 }); } else oreille(P, -4.4, -12, -6.4 - w, -19.4, 3.2, 'A', 'D');
      const v = RC.gros(P) ? .75 : m === 'B' && (g.pal || '').split('|')[0] === (g.pal || '').split('|')[1] ? .3 : .5; P.line(2.6, -4.6, -4, -5.4, 'eyewhite', v); P.line(2.6, -3.6, -3.4, -2.6, 'eyewhite', v);
      yeux(P, 'amande', 1.8, -9, p, { e: 5, c: ['G', .6] }); RC.bouche(P, 'sourire', 6.4, -3.6, p.bouche);
    },
  });
  // ------------------------------------------------------------------ lapin : oreilles droites, pliée, tombantes
  teteDe('lapin', {
    casque: [-.4, -9.4, 6.2, -.04], oeil: [3, -8.2],
    f(P, p, g, o) {
      const s = o.oreilles || 'droites', w = p.v * .5, tb = s === 'tombantes', E = (x, y, a, l, cb, b) => { const C = chain(x, y, a - w, l, 6, cb - w, .1, p.ph * TAU, 2); tresse(P, 'A', C, (u) => (tb ? 1.3 : 1.6) + (tb ? 1.5 : 1.7) * sin(u * 2.7), { bias: b }); if (!tb || !b) { P.path(C.slice(1, 6), 'D', .62 + b); P.path(C.slice(1, 6).map(([X, Y]) => [X + .9, Y]), 'D', .5 + b); } };
      if (!tb) E(2, -13.6, -1.36, 15, -.1, -.12); P.begin(1.4).ball(-.4, -9.2, 6.9, 6.2).ball(2, -5.2, 5.4, 3.9).commit('A'); if (o.vieux) { touffe(P, 'B', [[-1.4, -6, -4 - w, 4, 4, .8], [.6, -3.6, -1.6 - w, 5, 4, .4], [3, -3, .4 - w, 5, 3.6, 0]], { edge: 1 }); P.path([[-1, -13], [1, -13.6], [3, -13]], 'A', .3); }
      P.begin(1).ball(5.8, -4.6, 3.7, 2.9).ball(2.8, -3.8, 3.2, 2.4).commit('B', { edge: 0 }); P.dot(8.2, -6.8, 'scar', .85); P.dot(9.2, -6.8, 'scar', .7); P.dot(8.6, -5.8, 'scar', .4); P.begin().poly([[6.6, -2.8], [8.8, -2.8], [8.6, -.2], [6.8, -.2]], { bevel: 0 }).commit('fang', { edge: 1, bias: .3 });
      if (tb) { E(-1, -14.4, -2.2, 17, -2.6, -.12); E(-2.6, -13, -2.7, 18, -2, 0); } else E(-2.8, -13.6, s === 'pliee' ? -1.7 : -1.8, 16, s === 'pliee' ? -2.6 : -.2, 0);
      yeux(P, o.vieux ? 'las' : 'perle', 2, -9, p, { e: 4.8, c: ['leather', .5] }); RC.bouche(P, 'trait', 6.4, -3.4, p.bouche);
    },
  });
  // ------------------------------------------------------------------ cerf : ramure, lustre (douze bougies) ; élan : palmes et locataires
  const bougie = (P, x, y, p, i) => { P.begin().limb(x, y, 1.1, x, y - 3, 1).commit('cire', { edge: 1 }); const f = sin(p.ph * TAU * 2 + i * 2) * .6; P.begin().lock(x, y - 3.4, -f - p.v * 2, -3.8, 2.6).commit('hot', { edge: 0, glow: .55 }); P.dot(x, y - 4.4, 'hot', .98); };
  const oiseau = (P, x, y, m, i, p) => RC.poser(P, ['.aa.', 'aakj', 'baa.', '.b..'], x - 2, y - 3.4 + (sin(p.ph * TAU + i * 2.1) > .72 ? -1 : 0), { a: [m, .72], b: [m, .4], k: ['ink', .1], j: ['gold', .8] });
  const bois = (P, L, b) => { P.begin(.7); for (const l of L) for (let i = 1; i < l.length; i++) P.limb(l[i - 1][0], l[i - 1][1], 1.7 - i * .24, l[i][0], l[i][1], 1.4 - i * .24); P.commit('D', { bias: b }); };
  teteDe('cerf', {
    casque: [-.8, -10.4, 6, -.06], oeil: [3, -8.6],
    nuque(P, p, g, o) { if (o.bois === 'palmes') P.begin().lock(1, -2, -1.6 - p.v * 3, 9, 6, .6).commit('A', { bias: -.12 }); },
    f(P, p, g, o) {
      const elan = o.bois === 'palmes', w = p.v * 1.4;
      if (elan) masse(P, 'D', [[2, -14], [6, -18], [10.4, -17.4], [15.6, -21.6], [15, -26], [12.2, -23.4], [11, -28], [8.6, -24.4], [6, -27.6], [5, -20.6]], { bv: 2, bias: -.14 }); else bois(P, [[[2.4, -14], [5.4, -19], [5, -27.6]], [[5.4, -19.6], [9.6, -21], [10.6, -24.6]], [[5.4, -23], [9, -26], [9.4, -29]]], -.14);
      P.begin().lock(3.4, -12.4, 6 - w, -3.6, 3.8, .6).commit('A', { bias: -.12 });
      P.begin(1.6).ball(-.8, -10, 6, 5.6).limb(0, -8, 5, elan ? 9.4 : 8.6, elan ? -5.4 : -4.6, elan ? 4.3 : 2.9); if (elan) P.ball(10.4, -4, 3.6, 3.6); P.commit('A');
      if (elan) { P.begin().ball(11, -1.8, 2.6, 1.3).commit('B', { edge: 0, bias: -.1 }); P.dot(12.4, -5.4, 'ink', .1); P.dot(12.4, -4.6, 'ink', .1); P.dot(11.6, -5.4, 'ink', .3); }
      else { masse(P, 'B', [[-2, -4.4], [4, -4.4], [9.4, -4], [8, -1.8], [2, -1.6]], { bv: 1.6, edge: 0 }); truffe(P, 10.6, -5.8, 1.9, 1.6); P.begin().ball(2, -8.8, 3.4, 2.8).commit('B', { edge: 0, only: true, relief: false }); }
      P.begin().lock(-4.2, -11.4, -8.4 - w, -1.4, 5, -1.4).commit('A'); P.begin().lock(-5, -11.4, -6 - w, -1, 2.6, -1).commit('B', { edge: 0 });
      if (elan) {
        masse(P, 'D', [[-1.6, -14], [-6, -17.4], [-12, -16.6], [-17.4, -21], [-17, -26], [-13.6, -23.2], [-12.6, -28.4], [-9.6, -24.4], [-7.4, -29], [-5, -23.6], [-1.6, -25.4], [-2.4, -19]], { bv: 2.2 }); P.path([[-3, -17], [-7, -20.4], [-14, -20]], 'D', .3);
        oiseau(P, -12.4, -28, 'C', 0, p); oiseau(P, -7.2, -28.6, 'scarf', 1, p); oiseau(P, -1.4, -25, 'gold', 2, p); oiseau(P, 11, -27.8, 'hAzur', 3, p); if (g.casque < 0) { P.begin(.6).limb(-1.8, -15.4, 1.7, 4, -15.8, 1.7).commit('hToile', { bias: -.1 }); oiseau(P, 1.4, -17.4, 'hVert', 4, p); }
      } else {
        bois(P, [[[-2, -14], [-5.4, -19], [-5, -28]], [[-5.6, -19.4], [-10.4, -21], [-11.6, -25]], [[-5.4, -23.4], [-9, -26.4], [-9.6, -30]], [[-2.6, -15], [.4, -18.4], [.8, -21.4]]], 0);
        if (o.bois === 'lustre') { for (const l of [[[-11.4, -23], [-7, -18], [-1, -19.6]], [[-1, -19.6], [4, -17.6], [10, -22.6]]]) P.path(spline(l, false, 4), 'gold', .8); for (const [x, y] of [[-6.6, -17.4], [4, -17.2]]) { P.begin().ball(x, y + 1, 1.1, 1.6).commit('j5', { edge: 1 }); P.dot(x, y, 'eyewhite', .99); } [[-11.6, -25], [-9.6, -30], [-5, -28.4], [.8, -21.6], [5, -28], [9.4, -29.4], [10.6, -25]].forEach(([x, y], i) => bougie(P, x, y, p, i)); }
      }
      yeux(P, 'doux', 2.2, -9.4, p, { e: 4.6 }); RC.bouche(P, 'trait', elan ? 8 : 6.6, elan ? -1.6 : -3, p.bouche);
    },
  });
  // ------------------------------------------------------------------ sanglier ; cochon : une tirelire de porcelaine
  teteDe('sanglier', {
    casque: [-1.2, -10.4, 6.9, -.06], oeil: [4, -8.4],
    nuque(P, p) { touffe(P, 'A', [[-4, -9, -8 - p.v * 3, 0, 6, 1.4], [-3, -6, -7 - p.v * 3, 4, 6.4, 1.2], [-1, -3, -3 - p.v * 2, 6, 6, 1]], { bias: -.2 }); },
    f(P, p, g, o) {
      const w = p.v * 1.6; oreille(P, 3, -14, 5 - w, -19.4, 2.2, 'A', 'D', -.14); meches(P, 'A', [[4, -13.6, .4 - w, -5, 3.4, -.6], [1, -14.6, -2 - w, -5.6, 3.8, -.8], [-2.4, -14.6, -4 - w, -5, 4, -1], [-5.4, -12.6, -5.4 - w, -3.4, 4, -1], [-7, -9.6, -5 - w, -1, 4, -.8]], { bias: -.14 });
      P.begin(1.8).ball(-2, -9.2, 7, 6.4).limb(0, -7.4, 5.6, 9.4, -4.6, 3.5).ball(-1.4, -4.8, 5.6, 4).commit('A', { tex: (x, y) => ((x * 2 + y) % 5 < 1 ? .1 : 0) }); touffe(P, 'B', [[-2, -5.4, -5 - w, 3.4, 4, .8], [0, -3.6, -3 - w, 4, 4, .6]], { edge: 1, bias: -.08 });
      P.begin().ball(12, -4.8, 1.9, 3.1, .12).commit('D', { edge: 1, bias: .08 }); P.dot(12, -6, 'ink', .2); P.dot(12.2, -4, 'ink', .2); P.begin().lock(8.4, -2, 2.4, -5, 2.6, .8).commit('fang', { edge: 1 }); P.begin().lock(4.6, -1.4, 1, -6.4, 3.2, 1.2).commit('fang');
      oreille(P, -4.4, -13.4, -8.4 - w, -18.8, 2.8, 'A', 'D'); yeux(P, 'point', 3, -9.4, p, { e: 4.2 }); if (p.oeil === 'open') P.path([[1.6, -11.4], [4, -11]], 'A', .2); RC.bouche(P, 'trait', 8, -1.8, p.bouche);
    },
  });
  teteDe('cochon', {
    casque: [-.4, -9.8, 7, -.03], oeil: [3.4, -9],
    f(P, p, g, o) {
      if (o.tirelire && g.casque < 0) { const y = -16.6 - (p.oeil === 'happy' ? 2.4 : 0); rond(P, 'gold', -.8, y, 3.9, 3.9); rond(P, 'gold', -.8, y, 2.5, 2.5, { edge: 1, bias: -.12 }); P.path([[-3.6, y - 1.4], [-2, y - 3.2]], 'gold', .98); }
      P.begin().lock(4.4, -14.6, 4.4, -1.6, 4.6, 1.6).commit('Al', { bias: -.14 }); P.begin(1.4).ball(-.4, -9, 7.8, 7).ball(1, -5, 6.4, 4.4).commit('Al'); if (o.tirelire) { P.line(-5.4, -14.6, 3.4, -15, 'ink', .1); P.line(-5, -13.8, 3, -14.2, 'Al', .3); }
      P.begin().limb(5.4, -6.4, 3.6, 8.6, -6.2, 3.4).commit('Al', { edge: 1 }); rond(P, 'Al', 9.6, -6.2, 1.9, 3.1, { edge: 1, bias: .14 }); P.dot(9.4, -7.4, 'ink', .3); P.dot(9.6, -5.4, 'ink', .3);
      P.begin().lock(-3.4, -14.2, -7 - p.v, 3.6, 5.6, -2).commit('Al', { shadow: [0, 1, .18] }); 
      if (o.tirelire) { for (const [x, y] of [[-2, -4], [-3, -3], [-1, -3], [-2, -2]]) P.dot(x, y, 'D', .8); P.dot(-2, -3, 'gold', .9); P.path([[-7.4, -11.6], [-5.4, -10.8], [-6, -9.2], [-4, -8]], 'ink', .3); }
      yeux(P, 'perle', 2.4, -9.4, p, { e: 4.6 }); RC.bouche(P, 'sourire', 6, -2.6, p.bouche);
    },
  });
  // ------------------------------------------------------------------ bélier (front : plaque de siège), chèvre (papier : elle mâche), mouton
  const PUPILLE = { bouc: [['.iii', 'iiii', 'kkkk', '.ii.'], ['ii', 'ii', 'kk', 'i.']] }; Object.assign(OEIL, PUPILLE);
  teteDe('belier', {
    casque: [.4, -10.4, 5.8, -.02], oeil: [3.6, -8],
    nuque(P, p) { for (const [x, y, r] of [[-5, -3, 4.4], [-1.4, .4, 4], [-6, 1.4, 3]]) rond(P, 'B', x - p.v, y, r, r, { bias: -.16 }); },
    f(P, p, g, o) {
      const corne = (cx, cy, k, b) => { const C = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = -1.1 - u * 5.6, r = (7.6 - 4.8 * u) * k; C.push([cx + cos(a) * r, cy + sin(a) * r]); } tresse(P, 'D', C, (u) => (3 - 2 * u) * k, { bias: b, k: .4 }); for (let i = 1; i < 13; i++) { const [x, y] = C[i], a = -1.1 - i / 14 * 5.6, r = (2.6 - 1.7 * i / 14) * k; P.line(x + cos(a) * r, y + sin(a) * r, x - cos(a) * r, y - sin(a) * r, null, -.16); } };
      corne(7.4, -11, .62, -.16); P.begin(1.6).ball(-.2, -9.4, 5.6, 5.4).limb(1.4, -8.4, 4.6, 8.6, -4.2, 3.1).commit('A'); masse(P, 'B', [[5, -3.4], [11, -5.4], [11.4, -3], [7.4, -1.2], [2, -1.8]], { bv: 1.4, edge: 0, bias: -.04 }); P.dot(10.6, -5.6, 'ink', .2); P.dot(11, -4.8, 'ink', .4);
      for (const [x, y, r] of [[5, -13.4, 2.4], [2, -15, 3], [-1.8, -15.2, 3.2]]) { rond(P, 'B', x, y, r, r * .9, { shadow: [0, 1, .16] }); P.path([[x - r * .5, y], [x, y - r * .4], [x + r * .4, y]], 'B', .5); }
      if (o.front) { masse(P, 'iron', [[1, -13.8], [5.6, -13.4], [7.6, -9.6], [6, -8.4], [4.4, -10.4], [1, -11]], { bv: 1.2, shadow: [0, 1, .2] }); P.dot(2.4, -12.4, 'iron', .95); P.dot(5.4, -11.6, 'iron', .95); }
      corne(-3.6, -8.4, 1, 0); yeux(P, 'bouc', 3, -8.6, p, { e: 4, c: ['gold', .8] }); RC.bouche(P, 'trait', 7.4, -2.4, p.bouche);
    },
  });
  teteDe('chevre', {
    casque: [-.8, -10, 5.8, -.06], oeil: [3, -8.6],
    f(P, p, g, o) {
      const w = p.v * 1.2, corne = (x, y, b, l) => { const C = chain(x, y, -1.5, l, 7, -1.5, 0, 0, 0); tresse(P, 'D', C, (u) => 1.9 - 1.3 * u, { bias: b, k: .3 }); for (let i = 1; i < 6; i++) P.line(C[i][0] - 1.6, C[i][1], C[i][0] + 1, C[i][1] + .6, null, -.16); };
      corne(2.4, -14, -.14, 15); P.begin().lock(2.6, -12.4, 5.4, 2.4 + w, 3.6, -.8).commit('A', { bias: -.14 }); P.begin(1.4).ball(-.8, -9.8, 5.4, 5.4).limb(0, -8, 4.6, 8.6, -4.2, 2.6).commit('A');
      masse(P, 'B', [[2, -4.6], [9.4, -6], [11, -4], [8.4, -1.6], [3, -1.4]], { bv: 1.4, edge: 0 }); P.dot(10.4, -5.4, 'ink', .2); P.dot(10.6, -4.6, 'ink', .4); P.begin().lock(5.4, -1.8, -2.4 - w * 2, 9, 4.6, .8).commit('B', { shadow: [1, 0, .1] }); P.path([[5, 0], [4 - w, 4]], 'B', .4);
      corne(-1.4, -14.2, 0, 17); P.begin().lock(-4, -12, -6.4 - w, 6, 4.6, 1).commit('A'); P.begin().lock(-4.6, -11.4, -4.4 - w, 4.6, 2, .8).commit('D', { edge: 0, bias: .1 });
      if (o.papier) RC.dans(P, xf(9, -3.4, .22 + (p.bouche ? .22 : 0) + sin(p.ph * TAU) * .05), () => { P.begin().poly([[0, -1], [2, -4.4], [9, -4.4], [9, 4.4], [6.4, 3.4], [4.4, 4.6], [2.4, 3.4], [1.6, 1]], { bevel: 0, flat: [.1, -.3] }).commit('shirt'); for (const [y, l] of [[-2.4, 8], [-.4, 7], [1.6, 8]]) P.line(3, y, l, y, 'ink', .5); P.dot(7.4, 2.4, 'scarf', .6); });
      yeux(P, 'bouc', 2.4, -9.2, p, { e: 4, c: ['gold', .85] }); RC.bouche(P, 'trait', 7.6, -2.6, p.bouche);
    },
  });
  teteDe('mouton', {
    casque: [-.6, -11.6, 7, -.03], oeil: [4.4, -7.8],
    nuque(P, p) { for (const [x, y, r] of [[-5, -3, 4.6], [0, 0, 4.6], [-6, 2, 3.4]]) rond(P, 'B', x - p.v, y, r, r, { bias: -.16 }); },
    f(P, p, g, o) {
      const B = (L, b) => L.forEach(([x, y, r]) => { rond(P, 'B', x, y, r, r * .94, { bias: b, shadow: [0, 1, .16] }); P.path([[x - r * .5, y], [x - r * .1, y - r * .5], [x + r * .4, y - r * .2]], 'B', .52 + b); });
      P.begin().lock(5, -11, 6, 2.6 + p.v, 3.6, -.8).commit('A', { bias: -.14 }); B([[-7, -7, 3.6], [-7.6, -11.4, 3.6], [-4, -5, 3.4]], -.08);
      P.begin(1.4).ball(2.6, -9.4, 4.8, 4.6).ball(5, -5.2, 4, 3.8).commit('A'); P.dot(8.6, -6, 'ink', .2); P.dot(7.4, -6.2, 'ink', .2); P.dot(8, -5, 'ink', .3);
      B([[6.4, -14.6, 2.6], [-5.4, -14.8, 3.6], [-2, -11.6, 3], [2.8, -16.4, 3.4], [-1.2, -17, 3.8]], 0); P.begin().lock(-2.4, -10, -7.4 - p.v, 4.4, 4.6, .8).commit('A'); P.begin().lock(-3.4, -9.6, -5 - p.v, 3.2, 2, .6).commit('D', { edge: 0 });
      yeux(P, 'las', 3, -8.6, p, { e: 4.2, c: ['iris', .5] }); RC.bouche(P, 'sourire', 6.4, -3, p.bouche);
    },
  });
  // ------------------------------------------------------------------ taureau ; frange : on ne voit pas ses yeux, elle non plus
  teteDe('taureau', {
    casque: [-.4, -10.4, 6.8, -.03], oeil: [4, -8.4],
    nuque(P, p) { rond(P, 'A', -2.6, -3, 6.4, 5.6, { bias: -.2 }); },
    f(P, p, g, o) {
      const w = p.v * 1.4, F = o.frange, corne = (L, b) => { tresse(P, 'D', spline(L, false, 4), (u) => 2.5 - 1.7 * u, { bias: b, k: .4 }); const [x, y] = L[L.length - 1]; P.dot(x, y, 'ink', .3); P.dot(x, y + 1, 'ink', .5); };
      corne(F ? [[4, -14], [9.4, -15], [12.4, -19], [11, -24]] : [[4, -14], [9, -15.4], [10.4, -20]], -.12); P.begin().lock(4, -11.6, 6.4, 1.6 + w, 4, -.8).commit('A', { bias: -.14 });
      P.begin(1.6).ball(-.8, -9.6, 7.2, 6.4).ball(2, -5.6, 6, 4.8).commit('A'); P.begin(1.2).ball(7.2, -4.4, 4.9, 3.9).ball(3.4, -3, 4, 2.8).commit('B', { edge: 1 }); for (const x of [7.6, 10.8]) { P.dot(x, -5.4, 'ink', .1); P.dot(x + .8, -5, 'ink', .3); }
      if (!F) RC.poser(P, ['o..o', 'o..o', '.oo.'], 7.6, -3.4, { o: ['gold', .85] });
      P.begin().lock(-5, -11.6, -7.4 - w, 3, 4.8, -.8).commit('A'); P.begin().lock(-5.8, -11.2, -5 - w, 2, 2.2, -.6).commit('B', { edge: 0, bias: -.1 }); corne(F ? [[-4.6, -14], [-11, -14.6], [-14.6, -19], [-13.4, -24.6]] : [[-4.6, -14], [-10.4, -15], [-12, -20.6]], 0);
      if (F) { meches(P, 'A', [[5.4, -15, 2.4 - w, 9, 3.6, -.6], [-4, -14.4, -2.4 - w, 9.4, 4.4, .8]], { edge: 1, bias: -.06 }); meches(P, 'A', [[3, -16, 1.4 - w, 11, 4, -.4], [-1.6, -16, -1 - w, 11.4, 4.4, .4], [.8, -16.6, .4 - w, 12.6, 3.8, 0]], { edge: 1, bias: .05, shadow: [1, 1, .16] }); P.path([[-3, -14.4], [.6, -16.2], [4, -14.8]], 'A', .92); }
      else { meches(P, 'A', [[3.4, -14.8, 1.6, 4.4, 3, -.6], [-1.6, -14.8, -1.6, 4.6, 3.4, .6], [1, -15.4, 0, 5.4, 3.2, 0]], { edge: 1, bias: -.12 }); yeux(P, 'las', 2.6, -8.8, p, { e: 5, c: ['leather', .5] }); }
      RC.bouche(P, 'trait', 6.4, -1.8, p.bouche);
    },
  });
  // ------------------------------------------------------------------ grenouille ; crapaud : verrues, paupières, un goitre qui parle
  teteDe('grenouille', {
    casque: [-1.8, -9.4, 5.6, -.2], oeil: [2.4, -11.4],
    f(P, p, g, o) {
      const c = o.crapaud, gonfle = (p.bouche === 'talk' || p.bouche === 'yell' ? 2.4 : 0) + .5 + .5 * sin(p.ph * TAU), m = 'Al', y0 = c ? .6 : 0;
      P.begin(1).ball(2, -1.6 + gonfle * .3, 5.4 + gonfle * .6, 3 + gonfle).commit('B', { bias: -.04 }); rond(P, m, 7, -11.8 + y0, 3, 3.1, { bias: -.1 });
      P.begin(1.6).ball(.8, -7, c ? 9.4 : 8.6, 5).ball(6, -6.2, 4.4, 3.2).commit(m); P.begin().ball(1.4, -3.8, c ? 8.6 : 7.8, 3).commit('B', { edge: 0 }); rond(P, m, -1, -11.6 + y0, 3.7, 3.7, { shadow: [0, 1, .14] });
      P.path([[-7, -6], [-5, -4.8], [1, -4.2], [7, -4.8], [10, -6.4]], 'ink', .2); if (p.bouche === 'happy' || p.bouche === 'grin') P.path([[-7, -6.6], [-6, -7.4]], 'ink', .2); if (p.bouche === 'yell' || p.bouche === 'talk') { masse(P, 'maw', [[-3, -4.6], [3, -4.8], [8.4, -5.2], [6, -2.4], [0, -2.2]], { bv: 1, bias: .1, edge: 1 }); }
      P.dot(9, -8.6, 'ink', .3); P.dot(7, -8.8, 'ink', .3); if (c) for (const [x, y, r] of [[-6, -8.6, 1.4], [-3.6, -7.4, 1], [-6.8, -5.6, 1], [3, -9, 1.1], [-3.4, -14, 1]]) rond(P, m, x, y, r, r, { edge: 1, bias: .1 }); else { P.path([[-6, -9.4], [-4, -10]], m, .95); P.dot(-2.4, -13.6, m, .98); }
      yeux(P, c ? 'las' : 'disque', -.4, -11.4 + y0, p, { e: 7, c: [c ? 'gold' : 'G', .7], b: c ? .4 : 1 });
    },
  });
  // ------------------------------------------------------------------ lézard : collerette qui s'ouvre quand il s'emporte ; salamandre : des braises sous la peau
  const furieux = (p) => p.oeil === 'angry' || p.oeil === 'hurt' || p.oeil === 'wide' || p.bouche === 'yell' || (p.oeil === 'blink' && p.lean > .085); // sa garde, sans clignoter
  teteDe('lezard', {
    casque: [-2, -9.4, 5.6, -.1], oeil: [2.4, -9.4],
    nuque(P, p, g, o) {
      if (!o.collerette) return rond(P, 'A', -2.4, -4, 4.4, 5, { bias: -.16 }); const R = furieux(p) ? 14 : 7.4, L = [], n = 9; for (let i = 0; i <= n; i++) { const a = 1.9 + i / n * 3.9; L.push([-1 + cos(a) * R * (furieux(p) ? 1 : .8), -6 + sin(a) * R * 1.06]); if (i < n) { const b = a + 1.95 / n; L.push([-1 + cos(b) * R * .86, -6 + sin(b) * R * .9]); } }
      P.begin().poly([[1, -4], ...L, [1, -8]], { bevel: 1.6 }).commit('D', { bias: -.02 }); for (let i = 0; i <= n; i++) P.line(-1, -6, L[i * 2][0] * .94, -6 + (L[i * 2][1] + 6) * .94, 'D', i & 1 ? .22 : .8); P.path(L.map(([x, y]) => [x * .86, -6 + (y + 6) * .86]), 'G', .5);
    },
    f(P, p, g, o) {
      const sal = o.salamandre, m = sal ? 'Al' : 'A', y = p.bouche === 'yell' ? 1.8 : p.bouche === 'talk' ? 1 : 0;
      if (y) masse(P, 'maw', [[1, -4.6], [10, -4], [9, -2 + y], [2, -1.4 + y]], { bv: .8 }); masse(P, 'B', [[-4, -5], [3, -4.8], [sal ? 9.4 : 11, -4.2], [sal ? 8.4 : 9.6, -2.6 + y], [2, -1 + y], [-4, -2]], { bv: 2, bias: -.06 });
      P.begin(1.8).ball(-1.6, -8, 6, sal ? 5 : 4.8); if (sal) P.limb(1, -6.8, 4.4, 6.8, -5.8, 3.4); else P.limb(1, -7, 4.4, 10, -5, 1.9); P.commit(m, { tex: sal ? null : (x, y) => (((x | 0) + (y | 0) * 2) % 4 === 0 ? -.1 : 0) }); P.path([[-3, -4.2], [3, -3.8], [sal ? 9.6 : 11, -4.4]], 'ink', .3); P.dot(sal ? 9 : 10.6, -6.2, 'ink', .2);
      if (sal) for (const [x, y, r] of [[-4.6, -10.4, 1.5], [-1.4, -11.4, 1.2], [-5.4, -6.6, 1.3], [-2, -6.4, 1], [5.6, -8.4, 1.1]]) rond(P, 'G', x, y, r, r, { edge: 0, glow: .5 + .3 * sin(p.ph * TAU + x) }); else for (const [x, y, h] of [[-6.6, -9, 3], [-4.6, -12, 3.6], [-1.4, -13, 3.4]]) P.begin().lock(x, y + 1, -1.6 - p.v, -h, 2.6, -.6).commit('D', { edge: 1 });
      rond(P, m, 6, -10, 2, 2.2, { bias: -.1, edge: 1 }); rond(P, m, 1, -10.4, 3, 2.9, { edge: 1, bias: .05 }); yeux(P, sal ? 'perle' : 'amande', 1.6, -10.2, p, { e: 4.6, c: ['gold', .85], b: .4 });
    },
  });
  // ------------------------------------------------------------------ crocodile ; dentiste : un oiseau à demeure
  teteDe('crocodile', {
    casque: [-3, -9.8, 6, -.06], oeil: [2.4, -10.4],
    nuque(P, p) { rond(P, 'A', -3, -4, 5, 5.4, { bias: -.16 }); for (const y of [-7, -3.4, .4]) P.begin().lock(-7, y, -3 - p.v, -1.6, 3, -.6).commit('D', { edge: 1 }); },
    f(P, p, g, o) {
      const a = p.bouche === 'yell' ? .3 : p.bouche === 'talk' || p.bouche === 'grin' ? .13 : .02, D = (L, s, y) => { for (const x of L) P.begin().poly([[x - 1, y], [x + 1.1, y], [x + .1, y + s * 2.4]], { bevel: 0 }).commit('fang', { edge: 1, bias: .2 }); };
      RC.dans(P, xf(-2, -4.6, a), () => { if (a > .1) masse(P, 'maw', [[1, -1], [17, -1.4], [16, 1], [2, 1.4]], { bv: 1 }); masse(P, 'B', [[-4, .4], [4, .6], [17.4, 0], [16.6, 2.4], [6, 3.8], [-3, 4]], { bv: 2 }); D([5.6, 9.6, 13.6], -1, .8); });
      P.begin(1.8).ball(-2.6, -8.6, 5.8, 4.8).commit('A'); masse(P, 'A', [[-3, -9.6], [3, -10.4], [6.4, -8.2], [12, -7.8], [15.6, -8.6], [18, -7], [17.4, -4.8], [8, -4.2], [-3, -4.2]], { bv: 2.8, edge: 1, tex: (x, y) => (((x | 0) * 2 + (y | 0)) % 5 === 0 ? -.12 : 0) }); D([3.4, 7.6, 11.6, 15.4], 1, -4.8);
      rond(P, 'A', 15.8, -8, 1.7, 1.4, { edge: 1, bias: .06 }); P.dot(16.4, -8, 'ink', .1); for (const [x, y] of [[-7, -10.6], [-4.4, -13]]) P.begin().lock(x, y + 1, -1.6, -2.6, 3, -.4).commit('D', { edge: 1 });
      rond(P, 'A', 5.8, -11, 2.3, 2.4, { bias: -.12, edge: 1 }); rond(P, 'A', 1, -11.2, 3.3, 3.1, { edge: 1, bias: .06 }); yeux(P, 'las', 1.4, -11, p, { e: 4.4, c: ['gold', .8], b: .4 });
      if (o.dentiste) { const q = sin(p.ph * TAU * 2) > .4 ? 1 : 0; RC.poser(P, ['..rrr.', '.rrrkjj', 'rrrrr..', 'rwwwr..', '.www...', '.l.l...'], 9.4, -14.2 + q, { r: ['C', .72], w: ['eyewhite', .9], k: ['ink', .1], j: ['gold', .85], l: ['gold', .6] }); }
    },
  });
  // ------------------------------------------------------------------ corbeau ; pie : un anneau dans le bec
  teteDe('corbeau', {
    casque: [-1, -9.8, 6.4, -.05], oeil: [2.6, -9.2],
    nuque(P, p) { touffe(P, 'A', [[-2, -6, -6 - p.v * 3, 5, 6, 1], [0, -3, -3 - p.v * 2, 7, 6, .6]], { bias: -.14 }); },
    f(P, p, g, o) {
      const y = p.bouche === 'yell' ? 2.6 : p.bouche === 'talk' ? 1.4 : 0, w = p.v; meches(P, 'Al', [[-4, -12, -6 - w, -3, 4, -.8], [-5, -9, -6.4 - w, -.4, 4, -.6]], { bias: -.08 });
      if (y) masse(P, 'maw', [[4, -6], [11, -5], [9, -4 + y], [4, -4]], { bv: .6 }); masse(P, 'D', [[2.6, -5.6], [8, -5], [13, -4.8 + y * .8], [9, -2.8 + y], [3, -3]], { bv: 1.2, bias: -.1 });
      P.begin(1).ball(-.6, -9, 6.6, 6).ball(-.6, -4.4, 4.6, 4.2).commit('Al'); masse(P, 'D', [[3, -11.4], [8, -11.2], [13.4, -8], [16, -4.6], [15.4, -3.4], [12, -5.4], [6, -5], [2.8, -6]], { bv: 2.2, cv: .3 }); P.path([[4.4, -10.2], [8, -10], [12, -7.8]], 'D', .95); P.dot(6.6, -8.4, 'ink', .1);
      meches(P, 'Al', [[2.4, -4, 2 - w, 5.6, 3.4, .4], [-.6, -4, 0 - w, 6, 3.6, .4]], { edge: 1, bias: .04 }); P.path([[-4.4, -12.4], [-1, -14]], 'Al', .95);
      if (o.butin) { RC.poser(P, ['.kk.', '.kk.', 'oooo', 'o..o', 'o..o', '.oo.'], 11.4, -5 + y, { o: ['gold', .85], k: ['j3', .85] }); P.dot(12.6, -5 + y, 'eyewhite', .99); }
      yeux(P, 'rond', 1.6, -9.4, p, { e: 0, c: ['gold', .8], s: ['D', .7] });
    },
  });
  // ------------------------------------------------------------------ coq ; poule ; dindon : caroncules et un appendice qui pend sur le bec
  teteDe('coq', {
    casque: [-1, -9.6, 5.9, -.05], oeil: [2.4, -9],
    nuque(P, p, g, o) { if (!o.dindon) touffe(P, 'A', [[-3, -8, -6.4 - p.v * 3, 6, 5, 1], [-1.6, -5, -4 - p.v * 3, 8, 5.6, .8], [0, -3, -1 - p.v * 2, 8, 6, .4]], { bias: -.14 }); else rond(P, 'D', -1.4, -2, 3.6, 5, { bias: -.14 }); },
    f(P, p, g, o) {
      const y = p.bouche === 'yell' ? 2.6 : p.bouche === 'talk' ? 1.2 : 0, w = p.v * 1.4, t = sin(p.ph * TAU) * .4, c = g.casque >= 0;
      if (!o.dindon && !c) { P.begin(.7); for (const [x, y, r] of o.poule ? [[-1.4, -14.6, 1.8], [1.4, -15.2, 1.9], [3.8, -14.2, 1.5]] : [[-5.4, -14, 2.4], [-2.8, -17, 2.9], [.8, -18, 3], [3.8, -16.6, 2.4], [5.4, -14, 1.7]]) P.ball(x - w * (-y - 13) * .16, y, r, r * 1.1); P.commit('D'); }
      if (y) masse(P, 'maw', [[4.4, -7], [9.6, -6], [8, -4.4 + y], [4.4, -5]], { bv: .6 }); masse(P, 'gold', [[4, -6.6], [9.4, -5.4 + y * .7], [7, -4 + y], [3.6, -4.4]], { bv: 1, bias: -.1 });
      P.begin(.8); for (const [x, y, l] of o.dindon ? [[4.6, -3, 5], [2, -2, 6]] : [[5.4, -3.4, o.poule ? 2.6 : 5], [3, -3, o.poule ? 2.4 : 4.4]]) P.limb(x, y, 1.3, x - w + t, y + l, 1.9); P.commit('D', { bias: .02 });
      P.begin(1.2).ball(-.2, -9, o.dindon ? 5 : 5.8, 5.6).ball(-.6, -4.4, o.dindon ? 3.8 : 5, 4.4).commit('A', { tex: o.dindon ? (x, y) => (hash2(x | 0, y | 0) > .7 ? -.16 : 0) : null }); if (!o.dindon) meches(P, 'A', [[-3.4, -5, -2 - w, 7, 3.6, .4], [-.4, -4, -.8 - w, 7.4, 3.8, .2]], { edge: 1, bias: .04 });
      masse(P, 'gold', [[4, -10.4], [8, -9.4], [11, -6.4], [10.4, -5.4], [7, -6.2], [4, -6]], { bv: 1.8, cv: .3 }); P.dot(6.6, -8.2, 'gold', .2); if (!o.dindon) { P.begin().ball(3, -8.8, 3.2, 3).commit('D', { edge: 0, bias: .06 }); rond(P, 'B', -1.8, -5.4, 1.6, 2, { edge: 1 }); }
      if (o.dindon) { for (const [x, y] of [[-4, -3.4], [-1.6, -1.8], [.8, -2.8], [-3, -.6], [2.4, -5]]) rond(P, 'D', x, y, 1.6, 1.5, { edge: 1, bias: .06 }); const C = chain(3.6, -11.4, -.1, 11, 6, 2 - p.v, .2, p.ph * TAU, 2); tresse(P, 'D', C, (u) => 1 + .7 * u, { shadow: [0, 1, .2] }); }
      yeux(P, o.dindon ? 'las' : 'rond', 2, -9.2, p, { e: 0, c: ['citrouille' in RIG.BY ? 'gold' : 'gold', .6] });
    },
  });
  // ------------------------------------------------------------------ souris ; rat : plus long, des dents
  teteDe('souris', {
    casque: [-.8, -9, 5.8, -.04], oeil: [3, -7.8],
    f(P, p, g, o) {
      const w = p.v * 1.2, R = o.rat ? 3.4 : 5.4; ronde(P, 4 - w, o.rat ? -14.4 : -15.8, R * .84, 'A', 'D', -.14); P.begin(1.6).ball(-.6, -8.4, 5.9, 5.4).limb(0, -6.8, 4.6, o.rat ? 9.6 : 8.4, -4.4, o.rat ? 2 : 1.5).commit('A');
      masse(P, 'B', [[-2, -3.8], [4, -4], [9, -3.8], [6, -2], [1, -1.8]], { bv: 1.4, edge: 0 }); rond(P, 'D', o.rat ? 11.2 : 9.8, -5, 1.4, 1.2, { edge: 1, bias: .1 }); if (o.rat) P.begin().poly([[7, -2.6], [8.8, -2.6], [8.6, -.2], [7.2, -.2]], { bevel: 0 }).commit('fang', { edge: 1, bias: .2 });
      ronde(P, -5.4 - w, o.rat ? -13.2 : -14.4, R, 'A', 'D'); P.line(6, -4, 1.4, -5.4, 'eyewhite', .6); P.line(6, -3.4, 1.4, -3, 'eyewhite', .6);
      yeux(P, 'perle', 2.2, -8.4, p, { e: 4.2 }); RC.bouche(P, 'trait', 6.6, -2.8, p.bouche);
    },
  });
  // ------------------------------------------------------------------ blaireau ; raton laveur
  teteDe('blaireau', {
    casque: [-1, -10, 6.7, -.05], oeil: [3.4, -8.2],
    nuque(P, p) { touffe(P, 'A', [[-3, -7, -7 - p.v * 3, 3, 6, 1.2], [-2, -4, -5 - p.v * 3, 6, 6, 1]], { bias: -.14 }); },
    f(P, p, g, o) {
      const w = p.v; ronde(P, 3.6, -14, 2, 'D', 'B', -.1); P.begin(1.6).ball(-1.2, -9.2, 6.6, 5.7).ball(0, -5, 5.4, 4).limb(1, -7, 4.8, 10, -4.6, 2).commit('B');
      masse(P, 'D', [[10, -6.6], [6.4, -9], [5.6, -12], [2.6, -14.6], [5.4, -14], [8, -10.4]], { bv: 1, edge: 0, bias: -.04 }); masse(P, 'D', [[9.6, -5.2], [4.6, -6.2], [-1, -6.6], [-6.6, -7.4], [-7.6, -10.6], [-4, -12.2], [1.4, -10.6], [6, -8]], { bv: 1.6, edge: 0 });
      touffe(P, 'B', [[-2.4, -5.4, -4.4 - w, 3.4, 4, .8], [-.6, -3.6, -2.4 - w, 4, 4, .6]], { edge: 1, bias: -.06 }); truffe(P, 10.8, -5.6, 1.7, 1.4); ronde(P, -5.6, -12.8, 2.5, 'D', 'B');
      yeux(P, 'las', 2, -8, p, { e: 4.6, c: ['gold', .7], p: ['D', .4], k: ['ink', .1], s: ['B', .9] }); RC.bouche(P, 'trait', 6.4, -2.6, p.bouche);
    },
  });
  teteDe('raton', {
    casque: [-.8, -10, 6.7, -.05], oeil: [3.2, -8.4],
    f(P, p, g, o) {
      const w = p.v * 1.2; ronde(P, 4.4, -14.4, 2.6, 'B', 'A', -.12); P.begin(1.4).ball(-.6, -9.2, 6.9, 6).ball(0, -5.2, 5.8, 4).commit('A'); touffe(P, 'B', [[-1.4, -6.4, -6 - w, 3, 4.2, .8], [-.6, -4, -3.4 - w, 4, 4, .6]], { edge: 1, bias: -.04 });
      P.path([[-3.4, -11], [0, -12.4], [3.4, -11.4]], 'B', .9); P.path([[4.8, -11.6], [7.4, -11.4]], 'B', .8); masse(P, 'D', [[7.8, -10.4], [4, -9.6], [0, -11], [-4, -9.4], [-7, -5.4], [-3, -5.6], [1.4, -5.4], [5, -6.8], [8, -7]], { bv: 1.6, edge: 0 });
      P.begin(1).limb(3.4, -5.2, 3.2, 8.4, -4.4, 1.9).commit('B', { edge: 1 }); P.line(4.4, -8.4, 7.4, -6, 'A', .3); truffe(P, 9.8, -5.4, 1.6, 1.2); ronde(P, -5, -14, 3.1, 'B', 'A');
      yeux(P, 'rond', 1.6, -8.2, p, { e: 4.6, c: ['leather', .5], s: ['ink', .1], b: .2 }); RC.bouche(P, 'sourire', 6, -2.8, p.bouche);
    },
  });
  // ------------------------------------------------------------------ hérisson ; papiers : quittances piquées, classées
  const PIQUANTS = [[4.4, -13.4, 3.4, -5.6], [1.4, -14.4, .6, -7], [-1.8, -14.2, -2.6, -7.4], [-4.6, -12.4, -5.6, -6.4], [-6.4, -9.4, -7.4, -4], [-6.8, -6, -8, -.8], [-6, -2.8, -7, 2.4], [-4, -.4, -4.8, 4.6]];
  teteDe('herisson', {
    casque: [.2, -9.6, 5.8, .04], oeil: [3.8, -7.6],
    nuque(P, p) { meches(P, 'D', PIQUANTS.slice(3).map(([x, y, X, Y], i) => [x + 1.6, y + 1.4, X * 1.1 - p.v, Y * 1.1 + 2, 3.2, .2]), { bias: -.12 }); },
    f(P, p, g, o) {
      const w = p.v, dresse = furieux(p) ? 1.24 : 1; meches(P, 'D', PIQUANTS.map(([x, y, X, Y]) => [x * .9, y * .94, (X - w) * dresse, Y * dresse, 3, .2]), { edge: 1 }); P.begin(1.4).ball(-.6, -8.4, 6.6, 6.2).commit('A');
      meches(P, 'A', PIQUANTS.map(([x, y, X, Y], i) => [x * .74 + .4, y * .84 - .8, (X * .82 - Y * .16 - w) * dresse, (Y * .82 + X * .16) * dresse, 2.8, .2]), { edge: 1, bias: .02 }); for (const [x, y, X, Y] of PIQUANTS) P.dot(x * .9 + (X - w) * dresse * .86, y * .94 + Y * dresse * .86, 'B', .9);
      P.begin(1.4).ball(3, -7.4, 4.8, 5).limb(3, -6, 3.8, 9.4, -5, 1.5).commit('B', { edge: 1 }); rond(P, 'B', -1.6, -9.6, 2.2, 2.4, { edge: 1, bias: -.1 }); truffe(P, 10.4, -5.6, 1.6, 1.3); P.dot(1.6, -4.6, 'scar', .7); P.dot(2.6, -4.6, 'scar', .8);
      if (o.papiers) for (const [x, y, a, r] of [[-9.4, -15, -.5, 1], [-12.4, -5.4, -1.1, 0], [-1.6, -20.6, .1, 0]]) RC.dans(P, xf(x, y, a - w * .2 + sin(p.ph * TAU + x) * .08), () => { P.begin().poly([[-3, -3.6], [3, -3.6], [3, 3.6], [-3, 3.6]], { bevel: 0, flat: [.2, -.3] }).commit('shirt', { shadow: [1, 1, .2] }); for (const q of [-2, 0]) P.line(-1.6, q, 1.6, q, 'ink', .5); if (r) P.dot(1, 2, 'scarf', .6); P.dot(0, -3, 'gold', .9); });
      yeux(P, 'perle', 3.4, -8.2, p, { e: 3.8 }); RC.bouche(P, 'sourire', 6.6, -3.4, p.bouche);
    },
  });
  // ------------------------------------------------------------------ écureuil : les joues pleines ; castor : il goûte (planche)
  teteDe('ecureuil', {
    casque: [-.8, -9.6, 6, -.05], oeil: [3, -8.6],
    f(P, p, g, o) {
      const w = p.v * 1.4, O = (x, X, r, b, d) => { oreille(P, x, -12.6, X - w * .6, -17.6, r, 'A', d, b); touffe(P, 'D', [[X - w * .6 - .2, -15.6, -1.6 - w, -5.6, 3, -.6], [X - w * .6 + .4, -15.8, .2 - w, -4.6, 2.4, -.4]], { edge: 0, bias: b }); };
      O(3.4, 4.8, 2.2, -.12, 0); P.begin(1.4).ball(-.8, -9.2, 6.2, 5.8).ball(1.4, -5.4, 5.6, 4).commit('A'); P.begin(1).ball(5.4, -4.2, 4.4, 3.8).ball(.4, -3.6, 5.6, 3.7).commit('B', { edge: 1 }); rond(P, 'B', 2.2, -9.2, 3.3, 2.9, { edge: 0, bias: .04 });
      P.dot(8.6, -7.4, 'ink', .1); P.dot(9.4, -7.4, 'ink', .4); P.dot(9, -6.6, 'ink', .3); P.begin().poly([[7, -3.4], [9.2, -3.4], [9, -1], [7.2, -1]], { bevel: 0 }).commit('fang', { edge: 1, bias: .3 }); P.path([[-1.6, -5.8], [-3.4, -3.8], [-2, -1.6]], 'B', .4); P.path([[.8, -5.4], [2.4, -6]], 'B', .95);
      O(-3.6, -5, 2.8, 0, 'B'); yeux(P, 'perle', 2.2, -9.4, p, { e: 4.4 }); RC.bouche(P, 'trait', 6.8, -4, p.bouche);
    },
  });
  teteDe('castor', {
    casque: [-1, -10, 6.9, -.05], oeil: [3.4, -8.8],
    f(P, p, g, o) {
      ronde(P, 3.8, -14, 1.9, 'A', 'D', -.12); P.begin(1.4).ball(-1, -9.2, 7.1, 6.2).ball(-.6, -5, 6.4, 4.4).commit('A', { tex: (x, y) => ((x * 3 + y * 2) % 7 < 1 ? -.1 : 0) }); ronde(P, -5.8, -13.2, 2.4, 'A', 'D');
      if (o.planche) { const m = p.bouche ? .12 : 0; RC.dans(P, xf(7, -1.4, .16 + m), () => { P.begin().poly([[-3, -1.4], [11, -1.8], [11.4, 1.8], [-2.4, 1.6]], { bevel: 1 }).commit('wood', { bias: .12 }); P.line(4, .2, 10, 0, 'wood', .3); P.begin().poly([[.4, -2.4], [1.4, .4], [3, -1], [4.4, .2], [5, -2.4]], { bevel: 0 }).commit('wood', { edge: 0, bias: .4 }); rond(P, 'iron', 8.6, -.6, .9, .9, { edge: 0 }); }); }
      P.begin(1.2).ball(6.4, -5.2, 4.6, 3.7).ball(2.6, -3.6, 4, 3).commit('B', { edge: 1 }); P.begin().poly([[6.6, -3], [10.4, -3], [10, 1.4], [7, 1.4]], { bevel: .6 }).commit('gold', { edge: 2, bias: .16 }); P.line(8.6, -2.4, 8.6, 1, 'gold', .3); truffe(P, 9.4, -7.8, 2.3, 1.6);
      P.dot(4, -4.4, 'B', .3); P.dot(5.4, -3.8, 'B', .3); yeux(P, 'point', 2.4, -9.8, p, { e: 4.8 });
    },
  });
  // ------------------------------------------------------------------ taupe : une étoile au bout du nez
  teteDe('taupe', {
    casque: [-1, -10, 6.7, -.05], oeil: [3.6, -8.4],
    f(P, p, g, o) {
      P.begin(1.8).ball(-1, -8.8, 6.9, 6.8).ball(0, -4.6, 6, 4.4).limb(1, -6.6, 5, 9, -5.2, 2.2).commit('A', { tex: (x, y) => (hash2(x | 0, y >> 1) - .5) * .08 }); P.path([[-5, -12.4], [-2, -14.6], [1.4, -14.8]], 'A', .9);
      for (let i = 0; i < 9; i++) { const a = -2.2 + i * .56 + sin(p.ph * TAU * 2 + i) * .08, l = 3.6 + (i & 1) * .8; P.begin().limb(10.6, -5.4, 1.1, 10.6 + cos(a) * l, -5.4 + sin(a) * l * 1.1, .7).commit('D', { edge: 1, bias: i > 6 ? -.1 : .06 }); } rond(P, 'D', 10.6, -5.4, 1.6, 1.8, { edge: 1, bias: .14 }); P.dot(10.4, -6, 'eyewhite', .95);
      yeux(P, 'point', 3.4, -9.6, p, { e: 3.8 }); RC.bouche(P, 'sourire', 5.6, -2, p.bouche);
    },
  });
  // ------------------------------------------------------------------ singe
  teteDe('singe', {
    casque: [-1.2, -10.4, 6.4, -.06], oeil: [3.8, -8.8],
    f(P, p, g, o) {
      const w = p.v * 1.4; P.begin(1.4).ball(-1, -9.6, 6.6, 6).ball(-1, -5.6, 5.4, 4).commit('A'); touffe(P, 'A', [[1.4, -14.4, 3.4 - w, -4.8, 4, 1.6], [-.8, -14.6, 1.8 - w, -5.8, 4, 1.4], [-3, -14, -1.4 - w, -5, 4, .8]], { bias: .04 }); touffe(P, 'A', [[-3.4, -6.4, -4 - w, 4, 4.4, .8], [-1.6, -4, -2.4 - w, 4.6, 4, .6]], { edge: 1, bias: -.1 });
      P.begin(1.2).ball(1.6, -9.8, 3.4, 3.3).ball(5.9, -9.6, 2.7, 3).ball(5.6, -4.8, 5.1, 3.8).commit('B', { edge: 1 }); P.path([[-1.6, -12.6], [1.6, -12.8], [4, -11.4], [6, -12.6], [8.4, -12.2]], 'A', .24); P.dot(7.6, -6.8, 'ink', .2); P.dot(9, -6.8, 'ink', .3);
      rond(P, 'A', -5.4, -8.2, 3.2, 3.6, { bias: .06 }); rond(P, 'B', -5.2, -8, 2, 2.3, { edge: 0, bias: -.1 }); P.dot(-4.8, -7.8, 'B', .2); yeux(P, 'rond', 2, -9.2, p, { e: 4, c: ['leather', .5], b: .4 }); RC.bouche(P, 'sourire', 6.2, -3.4, p.bouche);
    },
  });
  // ------------------------------------------------------------------ chauve-souris
  teteDe('chauvesouris', {
    casque: [-.4, -9, 5.9, -.02], oeil: [3, -7.8],
    nuque(P, p) { touffe(P, 'B', [[-4, -4, -5 - p.v * 2, 2.4, 5, .8], [-3, -2, -4 - p.v * 2, 5.4, 5, .6], [0, -1, -1 - p.v, 6.4, 6, 0], [3, -2, 2.4 - p.v, 5, 5, -.4]], {}); },
    f(P, p, g, o) {
      const w = p.v * 2, t = sin(p.ph * TAU) * .4, feuille = (x, y, X, Y, r, b) => { masse(P, 'A', [[x - r * .8, y + 1], [x - r * 1.5 + (X - x) * .5, y + (Y - y) * .5], [X, Y], [x + r * .9 + (X - x) * .6, y + (Y - y) * .5], [x + r, y]], { bv: 1.6, bias: b }); masse(P, 'D', [[x - r * .4, y], [x - r * .8 + (X - x) * .5, y + (Y - y) * .5], [X, Y + 2.6], [x + r * .4 + (X - x) * .6, y + (Y - y) * .5], [x + r * .5, y - .6]], { bv: 0, edge: 0, bias: b - .1 }); for (const u of [.3, .5, .7]) P.line(x + (X - x) * u - r * .8, y + (Y - y) * u + 1, x + (X - x) * u + r * .6, y + (Y - y) * u - .4, 'A', .4 + b); };
      feuille(4.4, -12, 9.4 - w, -26 + t, 3.4, -.12); P.begin(1.4).ball(0, -8.4, 6.4, 5.7).ball(0, -4.8, 5.4, 3.8).commit('A'); touffe(P, 'B', [[-2, -5, -4.6 - p.v, 3.4, 4, .6], [0, -3.4, -1.6 - p.v, 4, 4, .4], [3, -3, 1 - p.v, 3.4, 4, 0]], { edge: 1 });
      P.begin(1).ball(5.4, -5.2, 3.8, 2.9).commit('B', { edge: 1, bias: -.06 }); P.begin().poly([[5.6, -6.4], [7, -10.4], [8.8, -6.4], [7.2, -5.2]], { bevel: 1 }).commit('D', { edge: 1 }); P.dot(6.4, -6, 'ink', .2); P.dot(8, -6, 'ink', .2);
      feuille(-4, -12, -9.4 - w, -26.4 - t, 4, 0); yeux(P, 'perle', 1.6, -8.4, p, { e: 5.8 }); RC.bouche(P, 'trait', 6, -3.4, p.bouche); P.dot(4.6, -2.4, 'fang', .95); P.dot(7.4, -2.4, 'fang', .95);
    },
  });
  // ------------------------------------------------------------------ lion : crinière au vent, bigoudis
  teteDe('lion', {
    casque: [0, -10.4, 6.8, -.03], oeil: [4.2, -8.8],
    nuque(P, p, g, o) { const w = p.v * 3; if (o.criniere !== 'bigoudis') meches(P, 'D', [[-4, -14, -8 - w, -4, 7, -1.4], [-5, -10, -10 - w, 0, 7.4, -1], [-5, -6, -9.4 - w, 4.4, 7.4, .8], [-3.4, -2.6, -6.4 - w, 7.6, 7, 1], [0, -1, -1.4 - w, 9, 7, .4], [3, -2, 2.4 - w * .6, 7.4, 5.6, -.4]], { bias: -.14 }); else rond(P, 'D', -3.4, -6, 6.4, 8, { bias: -.16 }); },
    f(P, p, g, o) {
      const w = p.v * 1.6, big = o.criniere === 'bigoudis'; if (!big) meches(P, 'D', [[6, -14, 3.6 - w, -5, 5, -.8], [2.4, -15, .6 - w, -7, 6, -.8], [-1.6, -15, -4 - w, -6.6, 6.4, -1]], { bias: -.04 });
      P.begin(1.4).ball(1, -9, 6.6, 6.2).ball(1.6, -5.2, 5.6, 4).commit('A'); P.begin(1).ball(7, -4.8, 4.2, 3.2).ball(3.6, -3.4, 3.8, 2.8).commit('B', { edge: 1 }); masse(P, 'scar', [[7.4, -8.6], [11, -8.4], [10.8, -6.6], [9.4, -5.8]], { bv: 1, edge: 0, bias: -.14 }); P.dot(10, -8, 'scar', .9); for (const x of [5, 6.6]) P.dot(x, -4.6, 'ink', .3); P.begin().lock(5, -1.8, .6 - w, 4.4, 4.4, .2).commit('D', { edge: 1 });
      if (big) { P.begin(1).ball(-4, -9.6, 4.4, 6).ball(.6, -14.4, 6, 2.4).commit('D', { edge: 1, bias: -.14 }); for (const [x, y, a] of [[-6.4, -3.6, 0], [-7, -7.8, -.1], [-6.6, -12, -.3], [5.6, -14.6, 1.7], [-3.6, -15.6, .9], [1.2, -17, 1.57]]) RC.dans(P, xf(x, y, a - p.v * .1), () => { P.begin().poly([[-4.4, -1.9], [4.4, -1.9], [4.4, 1.9], [-4.4, 1.9]], { bevel: 1.8, curve: .4 }).commit('C', { edge: 1, shadow: [0, 1, .2], bias: .12 }); P.begin().limb(-.9, 0, 2.3, .9, 0, 2.3).commit('D', { edge: 1, bias: .06 }); P.line(-1.4, 0, 1.4, 0, 'D', .3); }); }
      else { ronde(P, -2.8, -14.4, 2.8, 'A', 'D'); meches(P, 'D', [[-3, -13, -6.4 - w, -1, 5, -.8], [-3.6, -10, -7 - w, 2.6, 5.4, .4], [-3, -7, -5.4 - w, 5, 5.4, .8], [-1.4, -4, -3 - w, 6, 5, .8]], { edge: 1, bias: .06, shadow: [1, 0, .14] }); }
      yeux(P, 'las', 3, -9.4, p, { e: 4.8, c: ['gold', .75] }); RC.bouche(P, 'sourire', 7, -2.8, p.bouche);
    },
  });
  // ------------------------------------------------------------------ hyène : elle rit, même quand ce n'est pas le moment
  teteDe('hyene', {
    casque: [-1, -10, 6.5, -.05], oeil: [3, -8.8],
    nuque(P, p) { meches(P, 'D', [[-4, -10, -6.6 - p.v * 3, 1, 5, -1], [-3.4, -7, -7 - p.v * 3, 4.4, 5, -.6], [-2.6, -4, -5.4 - p.v * 3, 7, 5, -.4]], { bias: -.08 }); },
    f(P, p, g, o) {
      const w = p.v * 1.6; rond(P, 'A', 3.8, -15.4, 2.7, 3.4, { bias: -.14 }); rond(P, 'D', 4.2, -15, 1.4, 2, { edge: 0, bias: -.1 }); meches(P, 'D', [[2.6, -13.8, .6 - w, -5.4, 3.4, -.8], [0, -14.4, -2 - w, -6, 4, -1], [-3, -13.6, -4.4 - w, -4.4, 4, -1]], { bias: -.04 });
      P.begin(1.4).ball(-1, -9.2, 6.4, 5.7).ball(0, -5.4, 5.6, 4.2).commit('A'); for (const [x, y, r] of [[-5, -7, 1.3], [-3.4, -4.4, 1.2], [-1.4, -6.6, 1], [-5.4, -10.4, 1]]) rond(P, 'D', x, y, r, r, { edge: 0, bias: -.04 });
      P.begin(1).limb(2.6, -6.8, 4, 9.4, -4.6, 3).commit('D', { edge: 1, bias: .04 }); truffe(P, 11.4, -6.4, 1.8, 1.4); rond(P, 'A', -4.8, -15, 3.2, 4); rond(P, 'D', -4.6, -14.4, 1.8, 2.6, { edge: 0, bias: -.06 });
      const b = p.bouche; RC.poser(P, b === 'yell' || b === 'grin' ? ['w.w.w.w', 'mmmmmmm', 'tttttt.', '.w.w.w.'] : b === 'sad' ? ['.kkkkk.', 'k.....k'] : ['wkwkwkw', 'kwkwkw.'], 3, b === 'yell' || b === 'grin' ? -4.4 : -3.6, { w: ['fang', .95], k: ['ink', .1], m: ['maw', .4], t: ['maw', .9] }); yeux(P, 'malin', 2, -9.2, p, { e: 4.6, c: ['gold', .8] });
    },
  });

  teteDe('tortue', {
    casque: [-1.4, -10.4, 5.7, -.1], oeil: [3, -8.8],
    nuque(P, p) { P.begin(1).limb(-3, -5, 4, -3.4, 3, 4.6).commit('A', { bias: -.14 }); for (const y of [-3, -.6, 1.8]) P.path([[-7, y], [-4, y + 1], [0, y + .6]], 'A', .24); },
    f(P, p, g, o) {
      const y = p.bouche === 'yell' ? 2 : p.bouche === 'talk' ? 1 : 0; P.begin(1).limb(-1.4, -5, 3.8, -1.6, 1, 4).commit('A', { bias: -.1 }); for (const q of [-2, 0]) P.path([[-5, q], [-2, q + 1], [2, q]], 'A', .26);
      if (y) masse(P, 'maw', [[2, -4.6], [9, -4.6], [7.4, -3 + y], [2, -2.6 + y]], { bv: .6 }); masse(P, 'B', [[-2, -4.6], [3, -4.2], [8.4, -4.4 + y * .6], [7, -2.4 + y], [2, -1.6 + y], [-2, -2.4]], { bv: 1.6, bias: -.08 });
      P.begin(1.6).ball(-1.2, -9.2, 6, 5.4).ball(3.4, -7.4, 4.8, 4).commit('A'); masse(P, 'B', [[6, -10], [9, -8.6], [10.4, -5.6], [9.8, -2.8], [8.6, -4.6], [4.6, -4.6], [4.8, -8]], { bv: 1.8, edge: 1 }); P.dot(8.4, -7.6, 'ink', .2);
      for (const [x, Y, r] of [[-4.4, -12, 1.4], [-1.4, -13.4, 1.5], [-5.6, -9, 1.2], [-2.6, -10.4, 1.1]]) rond(P, 'D', x, Y, r, r * .8, { edge: 0, bias: .04 }); P.path([[-3.6, -7], [-1.6, -5.6], [1, -5.4]], 'A', .26); P.path([[-1.6, -4.8], [3, -4.2]], 'ink', .3);
      yeux(P, 'las', 2.2, -9, p, { e: 4.6, c: ['leather', .5], p: ['A', .7] }); P.path([[.4, -6.8], [2.4, -6.2], [4, -6.6]], 'A', .3);
    },
  });
  teteDe('marteau', {
    casque: [1, -14, 5.8, 0], oeil: [1.6, -11],
    nuque(P, p) { P.begin().lock(-3, -3, -6 - p.v * 2, -5, 7, -1.6).commit('A', { bias: -.12 }); },
    f(P, p, g, o) {
      const b = p.bouche; P.begin(2).limb(0, -1, 5, 1.4, -8, 5.4).commit('A'); masse(P, 'B', [[-3, -5.4], [2, -7], [7, -5], [6.4, .4], [0, 1.6], [-3, -.6]], { bv: 2, edge: 0 }); for (const x of [-4.4, -2.8]) P.path([[x, -4.6], [x - .8, -2.4], [x, -.4]], 'A', .16);
      P.begin(2.4).limb(-9, -12.4, 3, 1, -12, 3.6).limb(1, -12, 3.6, 11, -12.4, 3).ball(-9.6, -12.4, 3.4, 3.8).ball(11.6, -12.4, 3.2, 3.6).commit('A'); P.begin(1).limb(-7, -10, 1.2, 9, -10, 1.2).commit('B', { edge: 0, bias: -.04 }); P.path([[-7, -14.6], [0, -15], [7, -14.6]], 'A', .92); P.dot(-1, -10.4, 'ink', .2); P.dot(3.4, -10.4, 'ink', .2);
      RC.poser(P, b === 'yell' || b === 'grin' ? ['.kkkkkkk.', 'kfmfmfmfk', 'kmmmmmmmk', '.kfmfmfk.'] : b === 'sad' ? ['..kkkkk..', '.kfkfkfk.', 'k.......k'] : b === 'talk' ? ['kkkkkkkkk', '.fmfmfmf.', '..kkkkk..'] : ['k.......k', '.kfkfkfk.', '..kkkkk..'], -2.6, -6.4);
      yeux(P, 'rond', -9.4, -12.6, p, { e: 20.6, c: ['gold', .7], b: .4 });
    },
  });
  teteDe('poisson', {
    casque: [-1, -13, 6, -.05], oeil: [3.4, -9],
    f(P, p, g, o) {
      const f = sin(p.ph * TAU * 2), v = p.v; if (o.sorte === 'baudroie') {
        const a = p.bouche === 'yell' ? .34 : p.bouche ? .16 : 0, C = chain(1, -14.4, -1.9 + v * .1, 17, 8, 3, .14, p.ph * TAU, 3), [lx, ly] = C[8]; tresse(P, 'A', C, (u) => 1.3 - .6 * u, { bias: .06 }); P.begin().lock(-6, -9, -6 - v * 2, -4 + f, 6, -.6).commit('D', { bias: -.08 });
        P.begin(1).ball(-.4, -8.6, 8, 7).commit('A', { tex: (x, y) => (hash2(x | 0, y | 0) > .84 ? .12 : 0) }); masse(P, 'maw', [[-2, -6.4], [4, -8.4], [10, -8], [11, -3], [4, -1], [-2, -3]], { bv: 1.6, bias: -.2 });
        RC.dans(P, xf(-3, -3.4, a), () => { masse(P, 'A', [[-3, -2], [4, 1.4], [12, .4], [15.6, -4.4], [15, 1], [10, 4.4], [2, 5], [-4, 2]], { bv: 2.6 }); for (const [x, h] of [[4, 4], [7, 6.4], [10, 5], [13, 6.4]]) P.begin().lock(x, 1.4 - (x > 10 ? 1.6 : 0), .4, -h, 1.8, .3).commit('fang', { edge: 1 }); }); for (const [x, h] of [[5, 3.6], [8.4, 5]]) P.begin().lock(x, -8.6, .2, h, 1.6, 0).commit('fang', { edge: 1 });
        rond(P, 'G', lx, ly + 1.6, 2.7, 3, { edge: 1, glow: 1 }); P.dot(lx - .6, ly + .6, 'eyewhite', .99); return yeux(P, 'rond', 1.6, -11.4, p, { e: 5.6, c: ['G', .7], b: .4 });
      }
      const k = furieux(p) ? 1 : 0, R = k ? 9.8 + .4 * f : 7.2, cy = -.6 - R; for (let i = 0; i < 16; i++) { const a = -2.9 + i / 16 * TAU, l = k ? 4.4 : 1.8; if (sin(a) < .75) P.begin().poly([[1 + cos(a - .13) * R * .9, cy + sin(a - .13) * R * .86], [1 + cos(a) * (R + l), cy + sin(a) * (R + l) * .94], [1 + cos(a + .13) * R * .9, cy + sin(a + .13) * R * .86]], { bevel: 0 }).commit('D', { edge: 1 }); }
      P.begin().ball(1, cy, R, R * .94).commit('Al', { tex: (x, y) => (y < cy - R * .1 && hash2((x / 2) | 0, (y / 2) | 0) > .72 ? -.2 : 0) }); masse(P, 'B', [[1 - R * .8, cy + R * .3], [1, cy + R * .16], [1 + R * .82, cy + R * .2], [1 + R * .4, cy + R * .84], [1 - R * .4, cy + R * .84]], { bv: 2.4, edge: 0 });
      if (k) for (const [x, y] of [[-4, 4], [0, 6], [4, 5], [-6, 0], [-3, 7.4]]) P.dot(1 + x, cy + y, 'D', .7); P.begin().lock(1 - R * .5, cy + 1.4, -5 - f, 3 - f, 5, .6).commit('D', { bias: .1 }); P.line(1 - R * .5 - 1, cy + 2, 1 - R * .5 - 4, cy + 3.4 - f, 'D', .3);
      yeux(P, 'rond', 3.4, cy - 1.4, p, { e: 5, c: ['ink', .1], b: .4 }); RC.poser(P, p.bouche === 'yell' ? ['.kk.', 'kmmk', 'kmmk', '.kk.'] : ['kk.', 'akk', 'kk.'], 1 + R * .66, cy + 1.6);
    },
  });
  teteDe('canard', {
    casque: [-1, -9.8, 6, -.05], oeil: [2.6, -9],
    f(P, p, g, o) {
      const y = p.bouche === 'yell' ? 2.8 : p.bouche === 'talk' ? 1.5 : p.bouche === 'grin' ? .8 : 0, w = p.v, orn = o.ornithorynque; if (!orn) P.begin().lock(-2, -14, -3.6 - w * 2, -2.6, 3, -1.6).lock(-1, -14.4, -1.4 - w * 2, -4.4, 3, -1.6).commit('A');
      if (y) masse(P, 'maw', [[3, -6], [11, -5.4], [10.4, -3.6 + y], [3, -3]], { bv: .6 }); masse(P, 'D', [[3, -5], [9, -4.6 + y * .4], [12.6, -4.4 + y], [12, -2.8 + y], [7, -2 + y], [3, -3]], { bv: 1.2, bias: -.14 });
      P.begin(1).ball(-.8, -9.4, 6, 5.4).ball(-.8, -4.8, 4.8, 4).commit(orn ? 'A' : 'Al', { tex: orn ? (x, y) => ((x * 3 + y * 2) % 7 < 1 ? -.12 : 0) : null }); if (!orn) { P.begin(.6).limb(-5, -1.6, 1.5, 3.4, -1.4, 1.5).commit('B', { edge: 1 }); P.path([[-4, -12], [-1.4, -13.6]], 'Al', .95); }
      masse(P, 'D', [[2.6, -9], [5.6, -8.4], [9.6, -7.2], [14, -6.6], [15, -5], [13, -3.8], [8, -4], [3, -4.4]], { bv: 2.2, cv: .3 }); if (orn) masse(P, 'D', [[2, -10.6], [5, -10.4], [5.2, -7], [3, -4.6], [1.4, -7]], { bv: 1.2, edge: 1, bias: .06 }); P.dot(8, -7, 'ink', .2); P.dot(9.6, -6.8, 'ink', .2); P.path([[6, -5], [10, -4.8], [13.6, -5]], 'D', .24);
      yeux(P, orn ? 'perle' : 'rond', orn ? .4 : 1.4, -10, p, { e: 0, c: ['leather', .5], b: .4 });
    },
  });
  teteDe('morse', {
    casque: [-.8, -11, 7, -.05], oeil: [3.4, -9],
    nuque(P, p) { rond(P, 'A', -2.6, -2.4, 6.8, 5.6, { bias: -.18 }); },
    f(P, p, g, o) {
      const w = p.v; P.begin(1.8).ball(-.8, -9.6, 7.2, 6.6).ball(-.4, -4.4, 7.4, 4.8).commit('A'); for (const q of [[[-7, -4.6], [-4, -3.4], [-1, -3.8]], [[-6.4, -2.2], [-3, -1.2], [0, -1.8]]]) P.path(q, 'A', .26); P.path([[-3, -14.2], [0, -14.8], [3, -14]], 'A', .24);
      for (const [x, b] of [[9, -.1], [4.6, 0]]) P.begin().lock(x, -3.4, -.8 - w, 11, 3, .8).commit('fang', { edge: 2, bias: b }); P.begin(.8).ball(9.4, -5.2, 3.2, 3).commit('B', { bias: -.06 }); P.begin().ball(4.8, -4.8, 4.5, 3.6).commit('B'); rond(P, 'nose', 8, -8, 2.2, 1.5, { edge: 1 }); P.dot(7.6, -8.6, 'nose', .95);
      for (const [x, y] of [[3, -5.6], [5, -5], [3.6, -3.8], [6, -3.4], [9.6, -5], [10.6, -4]]) P.dot(x, y, 'ink', .3); for (const [x, y, X, Y] of [[2.6, -3.6, -1.6, -1.6], [3.4, -2.6, .6, 1], [10.8, -3.4, 13.4, -1]]) P.line(x, y, X - w, Y, 'eyewhite', .5);
      yeux(P, 'las', 2, -10.4, p, { e: 5, c: ['leather', .5], p: ['A', .6] }); if (p.bouche === 'yell' || p.bouche === 'talk') masse(P, 'maw', [[4.6, -1.8], [8.4, -1.8], [7.6, .8], [5.4, .8]], { bv: .6 });
    },
  });
  teteDe('cameleon', {
    casque: [-3, -10, 5.6, -.2], oeil: [2.6, -9.4],
    f(P, p, g, o) {
      const y = p.bouche === 'yell' ? 2 : p.bouche === 'talk' ? 1.2 : 0, L = []; if (y) masse(P, 'maw', [[1, -4.6], [10, -4.6], [8.4, -3 + y], [1, -2 + y]], { bv: .6 }); L.push(masse(P, 'A', [[-5, -4.8], [3, -4.4], [10.4, -4.8 + y * .5], [8, -2.4 + y], [2, -.8 + y], [-4, -1.8]], { bv: 2, bias: -.08 }));
      L.push(masse(P, 'A', [[-5.4, -4], [-8, -9], [-9.6, -16.4], [-5.4, -17.6], [.6, -14.4], [6, -10.8], [10.4, -8.4], [11.6, -6], [10, -4.6], [4, -4.2]], { bv: 3.4, cv: .4 })); if (o.carreaux) { P.begin(); for (let i = -4; i < 6; i++) for (let j = -7; j < 2; j++) if ((i + j) & 1) { const x = i * 2.6, y = j * 2.6; P.poly([[x, y], [x + 2.6, y], [x + 2.6, y + 2.6], [x, y + 2.6]], { bevel: 0 }); } P.commit('D', { only: L, edge: 0 }); }
      for (const [x, Y] of [[-9, -13], [-9.6, -16], [-6.6, -17.6], [-3, -16.4], [.4, -14.4]]) P.begin().lock(x, Y + .8, -1.6 - p.v, -2, 2.2, -.4).commit('A', { edge: 1, bias: .1 }); P.path([[-4.4, -5.6], [-2, -4.4], [4, -4.2], [11, -5]], 'ink', .26); P.dot(-5, -6.4, 'ink', .3); P.dot(10, -6.6, 'ink', .2);
      rond(P, 'B', 6.4, -10, 2.4, 2.4, { edge: 1, bias: -.1 }); rond(P, 'B', 1, -9.8, 4.1, 4, { edge: 1 }); P.path([[-1.8, -10], [1, -12.8], [3.8, -10], [1, -7], [-1.8, -10]], 'B', .34); const a = p.ph * TAU, q = p.oeil; if (PAUP[q]) return yeux(P, 'point', 1.2, -9.8, p, { e: 5.2, b: 2 });
      RC.poser(P, ['kk', 'kk'], .2 + cos(a) * 1.2, -10.8 + sin(a) * 1.1); P.dot(.2 + cos(a) * 1.2, -10.8 + sin(a) * 1.1, 'eyewhite', .95); P.dot(6.6 - cos(a) * .8, -10.2 + sin(a * 2) * .8, 'ink', .1); if (q === 'angry') { P.path([[-1.4, -14], [1.4, -13], [4, -11.8]], 'ink', .2); }
    },
  });
  teteDe('elephant', {
    casque: [0, -12, 6.8, -.03], oeil: [4.2, -9.6],
    nuque(P, p) { rond(P, 'A', -2.6, -3, 6.4, 5.8, { bias: -.18 }); },
    f(P, p, g, o) {
      const w = p.v * 2, t = sin(p.ph * TAU), E = (d, b) => { masse(P, 'A', [[d, -13.4], [d - 5, -17], [d - 11 - w, -15.4], [d - 13 - w, -9], [d - 11 - w + t, -2.4], [d - 6 - w * .6, 1 + t * .6], [d - 1.4, -4]], { bv: 2.4, bias: b, shadow: [1, 0, .14] }); masse(P, 'D', [[d - 1, -12], [d - 5, -14.6], [d - 9.4 - w, -13], [d - 10.6 - w, -8.6], [d - 9 - w + t, -4], [d - 5.4 - w * .6, -1.6 + t * .6], [d - 2, -5]], { bv: 1, edge: 0, bias: b - .04 }); };
      P.begin().lock(6, -13, 7 - w, 2, 6, -1).commit('A', { bias: -.16 }); P.begin(1.8).ball(.4, -11, 7, 6.4).ball(2.6, -5.6, 5.8, 4.6).commit('A'); for (const [x, b] of [[8.4, -.1]]) P.begin().lock(x, -4, 4, 3.6, 2.8, -1.4).commit('fang', { bias: b });
      const C = chain(7.6, -8, 1.34 + p.v * .2, 24, 11, -.8 + p.v * .3, .16, p.ph * TAU, 2.4), r = (u) => 4 - 2.2 * u; tresse(P, 'A', C, r, { bias: .03 }); for (let i = 1; i < 10; i++) { const [x, y] = C[i], q = r(i / 11); P.line(x - q * .7, y, x + q * .6, y - .4, null, -.12); }
      const [nx, ny] = C[6]; for (const [x, y, X] of [[-1.6, 2, -3.4], [1.6, 2, 2.6]]) P.begin().lock(nx + x * .5, ny + 1, X - w * .5, 6.4, 3, -X * .2).commit('D', { bias: -.06 }); for (const q of [-1, 1]) { rond(P, 'D', nx + q * 4.4, ny - .8 + t * .3, 3.3, 2.5, { rot: q * .3, shadow: [0, 1, .2] }); rond(P, 'D', nx + q * 4.8, ny - .6 + t * .3, 1.4, .9, { edge: 0, bias: -.24 }); } rond(P, 'D', nx, ny, 1.9, 2.3, { bias: .14 });
      P.begin().lock(4, -3.6, 3.4, 4.6, 3.2, -1.6).commit('fang'); E(-.6, 0); yeux(P, 'las', 3.4, -9.8, p, { e: 4.8, c: ['leather', .5], p: ['A', .7] }); P.path([[1.4, -7.4], [3.4, -6.8]], 'A', .26); P.path([[-2, -16.6], [0, -17.6], [2.4, -17.2]], 'A', .92); if (p.bouche) P.line(3, -2.6, 6, -2, 'ink', .2);
    },
  });
  teteDe('rhinoceros', {
    casque: [-2.4, -11, 6, -.12], oeil: [2.4, -8.8],
    nuque(P, p) { rond(P, 'A', -3, -3, 6.6, 6, { bias: -.18 }); },
    f(P, p, g, o) {
      const w = p.v * 1.6, L = [[9.6, -7], [10.4, -13], [13.4, -20.6]], b = p.bouche === 'yell' ? 1.6 : 0; P.begin().lock(3, -13, 2.6 - w, -4.6, 3.6, .4).commit('A', { bias: -.12 });
      masse(P, 'B', [[0, -4], [8, -4], [12, -4 + b], [9.6, -1 + b], [3, -.6 + b], [-2, -1.6]], { bv: 2, bias: -.08 }); P.begin(1.8).ball(-2, -9.4, 6.8, 6).limb(0, -7.6, 5.6, 9.4, -5.6, 3.7).commit('A'); P.path([[2.4, -3.4], [8, -3.2], [12.6, -4]], 'ink', .24); P.dot(11.2, -6.4, 'ink', .1); P.dot(12, -6, 'ink', .2);
      P.path([[-8, -7.4], [-4, -4.4], [-1, -4.6]], 'A', .22); P.path([[-7.4, -4], [-4, -2]], 'A', .22); P.path([[.6, -6.4], [3, -5.6]], 'A', .26); P.begin().lock(-3.6, -13, -2.6 - w, -5.6, 4.2, .6).commit('A'); P.begin().lock(-3.6, -13.4, -1.8 - w, -3.6, 1.8, .4).commit('B', { edge: 0 });
      const C = spline(L, false, 6), T = (u) => 2.9 - 2.4 * u; tresse(P, 'Dl', C, T, { k: .4 }); for (let i = 1; i < C.length - 1; i += 2) { const [x, y] = C[i], q = T(i / (C.length - 1)); P.line(x - q, y + .8, x + q, y - 1, 'eyewhite', .85); } P.begin().lock(6.2, -9.6, .8, -4, 3, -.2).commit('Dl', { edge: 1 });
      if (g.casque < 0) meches(P, 'D', [[-1, -14.6, 5.6 - w, 1.4, 4.4, 1.6], [-3.4, -14.8, -3 - w * 2, 4.6, 5, -1.6], [-6.6, -12.4, -4 - w * 2, 4.4, 5, -1.4], [-8, -8, -3 - w * 2, 5, 4.6, -1.2]], { edge: 1, bias: .06 }); yeux(P, 'doux', 1.6, -9.4, p, { e: 4.6, d: ['C', .5] }); if (p.oeil !== 'angry') { P.dot(-.8, -10.6, 'ink', .1); P.dot(-1.6, -11.4, 'ink', .1); }
    },
  });
  teteDe('girafe', {
    casque: [-.2, -26.8, 5.4, -.04], oeil: [4.2, -23.6],
    f(P, p, g, o) {
      const w = p.v * 1.2; if (!o.col) { const n = P.begin(1).limb(-1.4, 1, 4.2, .6, -19, 3.4).commit('A'); for (const [x, y, r] of [[-3, -2, 2], [.6, -5, 1.8], [-2.4, -8.6, 1.9], [1.4, -11.6, 1.7], [-1.8, -14.6, 1.6]]) rond(P, 'D', x, y, r, r * 1.2, { only: [n] }); }
      else { P.begin(1).limb(-1.4, 2, 5.4, .4, -13, 4.6).commit('C', { edge: 2 }); for (let y = 0; y > -13; y -= 2.6) P.path([[-6.4, y - .6], [-1, y + 1], [4.6, y - .6]], 'C', .28); for (const [x, X, Y] of [[3, 13, -20.4], [1, -10, -18]]) { P.begin().limb(x, -13, .7, X, Y, .6).commit('wood', { edge: 1, bias: .14 }); rond(P, 'gold', X, Y, 1.3, 1.3, { edge: 1 }); } P.begin(1).limb(-4, -14.4, 2.4, 4.4, -14.8, 2.4).commit('C', { bias: .08 }); for (let x = -4; x < 6; x += 2) P.line(x, -16, x - .4, -13, 'C', .3); const C = chain(4.6, -13, 1.5, 9, 5, .4, .3, p.ph * TAU, 2); P.path(C, 'C', .8); }
      P.begin().limb(2.8, -27.6, 1.3, 3.6 - w, -32.4, 1.1).commit('A', { bias: -.12 }); rond(P, 'D', 3.6 - w, -32.8, 1.6, 1.5, { edge: 1 }); P.begin().lock(3, -26, 5.4 - w, -2.4, 3.4, .6).commit('A', { bias: -.12 });
      const T = P.begin(1.6).ball(0, -23.4, 5.4, 5).limb(1, -22, 4.4, 9, -18.4, 3.2).commit('A'); for (const [x, y, r] of [[-3.4, -22, 1.6], [-1, -26.4, 1.4], [6, -21.8, 1.3]]) rond(P, 'D', x, y, r, r, { only: [T] }); P.begin(.8).ball(10.2, -18, 3.3, 2.9).ball(6, -17, 3, 2).commit('B', { edge: 1 }); P.dot(11, -19.4, 'ink', .2); P.dot(12.4, -19, 'ink', .3);
      P.begin().limb(-1.8, -27.6, 1.5, -2.6 - w, -33, 1.2).commit('A'); rond(P, 'D', -2.6 - w, -33.4, 1.9, 1.7, { edge: 1 }); P.begin().lock(-4, -25, -7 - w, -1.8, 4.4, -1).commit('A'); P.begin().lock(-4.8, -25, -4.6 - w, -1.2, 2.2, -.6).commit('B', { edge: 0 });
      yeux(P, 'doux', 2, -23.6, p, { e: 4.4, p: ['A', .7] }); if (p.oeil === 'open') { P.dot(-.6, -25.4, 'ink', .1); P.dot(-1.2, -26, 'ink', .1); } RC.bouche(P, 'trait', 8.4, -16.4, p.bouche);
    },
  });
  teteDe('cheval', {
    casque: [-1.4, -11, 5.9, -.08], oeil: [3, -9.4],
    nuque(P, p) { const w = p.v * 3; meches(P, 'D', [[-5, -9, -5.4 - w, 3, 5, -.6], [-5, -5.6, -5.6 - w, 4.4, 5, -.4], [-4, -2, -5 - w, 6, 5, .2], [-3, 1, -4 - w, 6.4, 4.6, .4]], { bias: -.1 }); },
    f(P, p, g, o) {
      const w = p.v * 1.4, z = o.zebre, b = p.bouche === 'yell' ? 1.8 : p.bouche === 'talk' ? 1 : 0; oreille(P, 2.4, -14.4, 3 - w, -20, 1.8, 'A', 'D', -.12); if (b) masse(P, 'B', [[4, -3.6], [10, -2.4 + b], [8.4, .4 + b], [4, -.6]], { bv: 1, bias: -.16 });
      const T = P.begin(1.6).ball(-1.2, -10.4, 5.8, 5.6).ball(-1.4, -6.6, 4.8, 5).limb(0, -9, 5, 8, -4, 3.2).commit('A'); if (o.liste) P.begin().poly(spline([[3, -14], [5.4, -13], [8.8, -8.4], [11, -5], [8, -6.4], [5, -10]], true, 3), { bevel: 0 }).commit('B', { only: [T] });
      if (z) for (const l of [[[4.6, -15.6], [4.4, -12.2]], [[1, -16.4], [1, -12.8]], [[-2.4, -16], [-2.6, -11.6], [-1.2, -7.6]], [[-5.6, -14], [-5.6, -9.4], [-3, -5]], [[-7.6, -8], [-6, -4.6], [-3, -2.2]], [[4.4, -6.4], [3, -3.4], [.4, -1.8]], [[8.4, -9], [6.8, -6.8], [5.6, -3.4]]]) { P.begin(); for (let i = 1; i < l.length; i++) P.limb(...l[i - 1], .8, ...l[i], .7); P.commit('D', { only: [T], edge: 0, bias: -.4 }); }
      P.begin(.8).ball(9, -3.8, 3.4, 3).commit(z ? 'D' : 'B', { edge: 1, bias: z ? .1 : 0 }); P.dot(10.4, -5, 'ink', .1); P.dot(11, -4.6, 'ink', .1); P.path([[6.4, -2.4], [9, -2], [11.4, -2.6]], 'ink', .2);
      meches(P, 'D', z ? [[-6.4, -11.4, -3 - w, -4, 3.6, .4], [-2.2, -15, -1 - w, -5.6, 3.6, .4], [1.6, -15.4, .6 - w, -4.6, 3, .4]] : [[-2, -15.4, 6.4 - w, 5, 3.8, -1.8], [-3.4, -15, -5 - w, 6.4, 4.6, -1.2], [-5, -12, -4 - w, 7.4, 4.8, -.6]], { edge: 1, bias: .04 }); oreille(P, -3, -14.4, -4 - w, -21, 2.2, 'A', 'D');
      yeux(P, z ? 'perle' : 'doux', 2, -9.8, p, { e: 4.6 }); if (!z && p.oeil === 'open') { P.dot(-.4, -11.4, 'ink', .1); P.dot(-1, -12, 'ink', .1); }
    },
  });
  teteDe('autruche', {
    casque: [.4, -22.4, 4.7, -.02], oeil: [4.2, -20],
    f(P, p, g, o) {
      const w = p.v * 2, y = p.bouche === 'yell' ? 2 : p.bouche === 'talk' ? 1.1 : 0, C = spline([[-1, 3], [-2.6, -4], [-.4, -10], [.4, -17]], false, 5); tresse(P, 'A', C, (u) => 3.2 - 1.1 * u); touffe(P, 'B', [[-4, 2, -2.4, -5, 4.6, .6], [-1, 2, -.4, -6, 4.6, 0], [2, 2, 2, -4.6, 4.4, -.6]], { bias: -.06 });
      if (y) masse(P, 'maw', [[3, -18.4], [9.4, -17.8], [8, -16.4 + y], [3, -16]], { bv: .5 }); masse(P, 'D', [[2, -18], [8, -17.4 + y * .6], [10, -16.6 + y], [7, -15.2 + y], [2, -15.6]], { bv: 1, bias: -.12 });
      if (g.casque < 0) for (const [X, Y] of [[-4, -4], [-1.6, -5.6], [1.4, -5]]) P.path(spline([[.4, -23], [.4 + X * .3 - w * .3, -23 + Y * .6], [.4 + X - w, -23 + Y]], false, 3), 'B', .4);
      P.begin(1).ball(.4, -20, 4.8, 4.2).commit('A'); masse(P, 'D', [[3, -21.4], [7, -20.8], [12, -18.4], [11.4, -17], [6, -17.6], [3, -17.8]], { bv: 1.6 }); P.dot(8, -19.4, 'ink', .3); if (o.sable && g.casque < 0) { masse(P, 'B', [[-4.4, -22.4], [-2, -25], [1, -25.6], [4, -23], [3, -21.8], [0, -22.6], [-3, -21.4]], { bv: 1.4, bias: .06 }); for (const [x, q] of [[-5.4, 0], [5.4, .5]]) P.dot(x, -22 + ((p.ph + q) % 1) * 12, 'B', .8); }
      yeux(P, 'rond', .8, -20.4, p, { e: 4.6, c: ['leather', .4], b: .4 }); if (!PAUP[p.oeil] && p.oeil !== 'angry') for (const [x, q] of [[-2, -22.4], [-2.6, -21.4], [-.6, -23]]) P.dot(x, q, 'ink', .1);
    },
  });
  teteDe('paon', {
    casque: [-.8, -9.6, 5.6, -.04], oeil: [2.6, -8.6],
    f(P, p, g, o) {
      const w = p.v * 2, y = p.bouche === 'yell' ? 2 : p.bouche === 'talk' ? 1 : 0; if (g.casque < 0) for (let i = 0; i < 5; i++) { const a = -2.3 + i * .32 + (furieux(p) ? 0 : -.16), x = -1 + cos(a) * 10 - w * .5, q = -11.6 + sin(a) * 10; P.line(-1 + i * .3, -13.4, x, q, 'A', .3); rond(P, 'Dl', x, q, 1.7, 1.7, { edge: 1 }); P.dot(x, q, 'G', .8); }
      if (y) masse(P, 'maw', [[3, -7], [8, -6.4], [7, -5 + y], [3, -4.6]], { bv: .5 }); masse(P, 'gold', [[3, -6], [7.4, -5.6 + y], [6, -4.2 + y], [3, -4.4]], { bv: 1, bias: -.14 }); P.begin(1).ball(-.6, -9.2, 5.2, 4.8).ball(-.8, -4, 4.4, 4.6).commit('Al'); masse(P, 'gold', [[3, -9.6], [7, -8.6], [9.6, -6.2], [8.6, -5.4], [5.6, -6], [3, -6]], { bv: 1.6 });
      motif(P, ['..wwww', '.w....', '......', '......', '.w....', '..www.'], -1.6, -12, { w: ['eyewhite', .92] }); yeux(P, 'fard', 1, -9, p, { e: 0, b: 1 }); P.path([[-4.4, -4], [-2, -1.4], [1, -.8]], 'Al', .95);
    },
  });
  teteDe('pelican', {
    casque: [-2.4, -12.8, 5.3, -.1], oeil: [2, -12],
    nuque(P, p) { touffe(P, 'A', [[-2, -4, -5 - p.v * 2, 5, 6, .8], [0, -2, -1.6 - p.v * 2, 6, 6, .4]], { bias: -.14 }); },
    f(P, p, g, o) {
      const w = p.v * 1.6, t = sin(p.ph * TAU) * .6, y = p.bouche === 'yell' ? 2 : p.bouche === 'talk' ? 1 : 0; touffe(P, 'A', [[-5, -13, -4.6 - w, -2.4, 3.4, -.6], [-5.6, -11, -5.4 - w, .4, 3.4, -.4]], {}); P.begin(1).ball(-2, -11.6, 5, 4.6).limb(-2.4, -10, 4, -1.6, -2, 4).commit('A');
      const S = masse(P, 'D', [[0, -8], [8, -6 + y], [18, -4.6 + y], [17, -.4 + t + y], [12.4, 4.6 + t + y], [7, 5.4 + t + y], [2.4, 2 + t], [-.6, -3.6]], { bv: 3, cv: .3, bias: .08 }); if (o.fourbi) { rond(P, 'G', 7, .6 + t + y, 3.4, 3.2, { only: [S] }); P.line(12, -3 + y, 14.6, 1.4 + t + y, 'D', .3); P.line(10.6, -2.6 + y, 13, 2.6 + t + y, 'D', .3); P.line(2.4, -3, 3.4, .6 + t, 'D', .3); }
      if (o.fourbi) { P.begin().limb(9, -5 + y, 1.1, 6.4, -14, 1).commit('wood', { edge: 1 }); P.begin().limb(12.4, -5 + y, 1.1, 11.4, -12.6, 1).commit('wood', { edge: 1, bias: -.1 }); P.begin().limb(5.4, -14.4, 1, 12.6, -13, 1).commit('wood', { edge: 1, bias: .1 }); const b = sin(p.ph * TAU * 2) > 0 ? 1 : 0; RC.poser(P, b ? ['s.s.', 's.ss', 'ssss', '.ss.', '.cc.', '.cc.'] : ['.s.s', 'ss.s', 'ssss', '.ss.', '.cc.', '.cc.'], 15 - b, -12.4 + y, { s: ['skin', .75], c: ['C', .6] }); }
      masse(P, 'D', [[1, -13.6], [5, -11.4], [12, -8.6 - y * .3], [19.6, -6.4], [20.4, -4.4], [19, -3.8], [12, -5.4], [1, -7.6]], { bv: 2, cv: .3, shadow: [0, 1, .16] }); P.path([[4, -10], [12, -7.6], [19, -5.4]], 'D', .92); P.dot(19.8, -4.4, 'scar', .5); rond(P, 'D', -1.4, -12.2, 2.6, 2.4, { edge: 0, bias: .1 }); yeux(P, 'bille', -1.2, -12.2, p, { e: 0 });
    },
  });
  teteDe('manchot', {
    casque: [-.8, -10, 6.5, -.04], oeil: [3, -8.6],
    f(P, p, g, o) {
      const w = p.v * 2, y = p.bouche === 'yell' ? 2.2 : p.bouche === 'talk' ? 1.2 : 0, h = p.oeil === 'angry' ? 1.6 : 0; P.begin().lock(4, -11.6, 3.4 - w, -4 - h, 2.2, -1).commit('gold', { bias: -.1 }); if (y) masse(P, 'maw', [[4, -7], [11, -6], [10, -4.6 + y], [4, -4.4]], { bv: .5 }); masse(P, 'D', [[4, -6], [10.6, -5.4 + y], [9, -3.8 + y], [3.4, -4]], { bv: 1, bias: -.16 });
      P.begin(1).ball(-.6, -9.4, 6.6, 6.1).ball(-.6, -4.8, 5.6, 4.6).commit('Al'); masse(P, 'B', [[1.4, -4.6], [4.4, -4.2], [4.6, -1], [0, .4], [-5, -.6], [-5, -2.8], [-1.6, -3]], { bv: 1.6, edge: 0 }); P.path([[-4.4, -12.4], [-2, -14.2], [1, -14.6]], 'Al', .95);
      masse(P, 'D', [[3, -10], [7.4, -9], [12, -6.8], [12.8, -5.4], [9, -5.6], [3.6, -5.6]], { bv: 1.8, cv: .3 }); P.dot(8, -7.6, 'ink', .3); yeux(P, 'rond', 1, -8.6, p, { e: 0, c: ['scarf', .5], b: 9 });
      P.begin(.4).lock(2.6, -11.6, -11.4 - w, -4 - h * 1.6, 2.6, -2.2).lock(2, -11.2, -12.4 - w, -.4 - h, 2.4, -1.6).lock(1, -11, -10.6 - w, 3, 2.2, -1).commit('gold', { shadow: [0, 1, .2] });
    },
  });
  teteDe('rapace', {
    casque: [-.4, -10, 6, -.06], oeil: [3.4, -8.6],
    nuque(P, p, g, o) { if (o.sorte !== 'vautour') touffe(P, 'A', [[-3, -8, -6 - p.v * 3, 4, 5, .8], [-2, -5, -5 - p.v * 3, 7, 6, .8], [0, -3, -2 - p.v * 2, 8, 6, .4]], { bias: -.14 }); },
    f(P, p, g, o) {
      const w = p.v * 1.4, V = o.sorte === 'vautour', y = p.bouche === 'yell' ? 2.4 : p.bouche === 'talk' ? 1.2 : 0; if (y) masse(P, 'maw', [[4, -6.6], [10, -6], [9, -4.4 + y], [4, -4]], { bv: .5 }); masse(P, 'D', [[3.4, -5.8], [9, -5 + y], [8, -3.4 + y], [3, -3.8]], { bv: 1, bias: -.16 });
      if (V) { P.begin(1).limb(-3, 0, 3.4, -.6, -6, 3.4).commit('A', { bias: -.08 }); P.path([[-4, -3], [-1.6, -2], [1.6, -3]], 'A', .3); P.begin(1).ball(-.6, -2, 7.4, 3.4); for (const l of [[-6, -2.6, -4 - w, -3, 4.6, .8], [-6.6, -1, -4.6 - w, 1.4, 5, .6], [-4.6, 0, -3 - w, 4, 5, .6], [-1.6, .4, -1, 4.6, 5, 0], [2, .2, 1.6, 4.4, 5, -.4], [5, -1.4, 3.6, 2, 4.4, -.6], [4.6, -2.6, 3.4, -2, 4, -.6]]) P.lock(...l); P.commit('B'); P.path([[-6.4, -2.4], [-3, -.6], [1, -.4], [5, -2]], 'B', .4); }
      P.begin(1.2).ball(-.2, V ? -9.8 : -9.2, V ? 5.2 : 6, V ? 4.8 : 5.6); if (!V) P.ball(-.8, -4.8, 5, 4.4); P.commit('A'); if (V) { for (const [x, X, Y] of [[-2, -4, -4], [0, -.6, -5], [1.6, 2, -4]]) P.path([[x, -13.6], [x + (X - x) * .6 - w * .4, -13.6 + Y * .8], [X - w, -13.6 + Y]], 'B', .5); P.path([[-4, -8.6], [-2.4, -6.4], [0, -5.6]], 'A', .28); P.path([[-3.6, -11], [-1.6, -12.4]], 'A', .9); }
      else meches(P, 'A', [[-3.6, -12.6, -5.4 - w, -1.6, 4, -.8], [-4.4, -9.4, -5.4 - w, 1.4, 4.4, -.6], [-3.6, -6, -4.4 - w, 4.4, 4.4, .4], [-1, -3.6, -1.8 - w, 5.4, 4.4, .4]], { edge: 1, bias: .02 });
      masse(P, 'D', [[2.6, -11.4], [7, -11.4], [11, -9], [12.8, -5], [12, -2.4], [10.4, -4.8], [7, -5.4], [3, -5.6]], { bv: 2.2, cv: .3 }); P.path([[5, -10.4], [8.4, -10], [11, -7.4]], 'D', .95); P.dot(6.4, -8.6, 'ink', .2);
      yeux(P, V ? 'las' : 'amande', 1.4, -9, p, { e: 0, c: ['gold', .75], p: ['A', .4] }); if (!V && p.oeil !== 'happy') masse(P, 'A', [[-2.6, -12], [2, -12.4], [5.4, -10], [1.6, -10.8]], { bv: 1, bias: .06 });
    },
  });
  teteDe('heron', {
    casque: [1.6, -21.6, 4.7, .02], oeil: [4.8, -19.6],
    f(P, p, g, o) {
      const w = p.v * 3, y = p.bouche === 'yell' ? 2.6 : p.bouche === 'talk' ? 1.4 : 0, t = sin(p.ph * TAU) * .8, C = spline([[-1, 3], [-5, -3], [-4.4, -9], [.4, -12.4], [1.4, -18]], false, 5); meches(P, 'D', [[-1, -21, -13 - w, -1.6 + t, 2.6, -1.6], [-1, -20, -11 - w, 3 + t, 2.4, -1]], { bias: -.04 });
      tresse(P, 'A', C, (u) => 3.4 - 1.2 * u); for (const [x, q] of [[-3.4, -6], [-1.6, -9.6], [-3, -1.6]]) P.dot(x, q, 'D', .4); touffe(P, 'B', [[-1, -1, -1.4, 8, 3.4, .4], [1, -1, .6, 9, 3.2, 0], [2.6, -1.4, 2, 7, 3, -.4]], { edge: 1, k: 0 });
      P.begin().poly([[4, -18.4], [20, -16 + y * 1.6], [4, -15.6 + y * .3]], { bevel: 1.2 }).commit('gold', { bias: -.14 }); P.begin(1).ball(1.4, -19.2, 4.6, 3.8).commit('A'); P.begin().poly([[3, -21.6], [8, -20], [22, -17.4 - y * .2], [8, -17.4], [3, -17.4]], { bevel: 1.6 }).commit('gold'); P.line(7, -19, 11, -18.4, 'ink', .3); masse(P, 'D', [[-3, -21.4], [1, -23.2], [4.4, -21.8], [2, -21], [-1, -20]], { bv: 1, edge: 0 });
      yeux(P, 'point', 2.6, -19.6, p, { e: 0, b: .6 }); if (!PAUP[p.oeil]) P.dot(3.6, -20.4, 'gold', .9);
    },
  });
  teteDe('perroquet', { // la huppe suit l'humeur
    casque: [-.8, -9.8, 6.2, -.05], oeil: [3, -8.6],
    nuque(P, p) { touffe(P, 'A', [[-3, -7, -5 - p.v * 3, 5, 5, .8], [-1, -4, -3 - p.v * 2, 7, 6, .4]], { bias: -.14 }); },
    f(P, p, g, o) {
      const w = p.v * 2, h = furieux(p) || p.oeil === 'happy' ? 1 : 0, y = p.bouche === 'yell' ? 2.4 : p.bouche === 'talk' ? 1.4 : 0; if (g.casque < 0) for (let i = 0; i < 5; i++) { const a = -2.75 + i * (h ? .34 : .16) + (h ? .1 : -.2); P.begin().lock(-3 + i * 1.3, -13, cos(a) * 10 - w, sin(a) * 9, 3.2, h ? .8 : 1.8).commit('D', { edge: 1, bias: .02 * i }); }
      P.begin(1).ball(-.6, -9.2, 6.2, 5.8).ball(-.8, -4.6, 5.2, 4.4).commit('A'); masse(P, 'B', [[1, -12], [5, -12], [6.6, -8], [4.4, -4.4], [.4, -4.4], [-1.8, -8]], { bv: 1.4, edge: 0 }); for (const q of [-6.8, -5.4]) P.path([[-.6, q], [2, q + .6], [4, q]], 'A', .4);
      if (y) masse(P, 'maw', [[5, -7], [8.4, -6], [7.6, -4 + y], [5, -4]], { bv: .5 }); masse(P, 'nose', [[4, -5.4], [7.6, -4.8 + y], [6.4, -2.4 + y], [3.8, -3.4]], { bv: 1, bias: .1 }); masse(P, 'nose', [[4, -11.4], [8.4, -11], [11.6, -7.6], [11.4, -3], [10, -2.4], [9, -5], [4.4, -5.6]], { bv: 2.6, cv: .4, bias: .16 }); P.path([[6, -10], [8.6, -9.4], [10.4, -7]], 'nose', .95);
      yeux(P, 'rond', 1.4, -9.4, p, { e: 0, c: ['gold', .7], s: ['A', .2] });
    },
  });
  teteDe('pigeon', { // aviateur : le bonnet de cuir et les lunettes relevées
    casque: [-.8, -10, 5.8, -.05], oeil: [2.8, -9],
    f(P, p, g, o) {
      const h = sin(p.ph * TAU * 2) * .8, y = p.bouche === 'yell' ? 2 : p.bouche === 'talk' ? 1 : 0; P.begin(1).ball(-1.2, -3, 5.8, 4.8).commit('Dl', { tex: (x, y) => (((x | 0) + (y | 0)) % 3 === 0 ? .14 : 0) });
      RC.dans(P, xf(h, 0), () => {
        if (y) masse(P, 'maw', [[3, -8], [7.6, -7.4], [7, -6 + y], [3, -5.6]], { bv: .5 }); masse(P, 'nose', [[3, -6.8], [7, -6.2 + y], [3, -5.2]], { bv: .8, bias: .06 }); P.begin(1).ball(-.6, -9.6, 5.3, 4.9).ball(-1, -6, 4.2, 3.4).commit('A'); masse(P, 'nose', [[3.4, -9.6], [6, -9], [9, -7], [8.6, -6.2], [3.4, -6.4]], { bv: 1.4, bias: .14 }); rond(P, 'B', 5, -9.2, 1.6, 1.2, { edge: 1 });
        yeux(P, 'rond', 1.6, -9.6, p, { e: 0, c: ['j2', .7], k: ['ink', .1], s: ['A', .16] });
        if (o.aviateur && g.casque < 0) { masse(P, 'leather', [[-6.4, -8], [-6, -13], [-1.6, -15.4], [3, -14], [4, -11.6], [-1, -12], [-1.6, -7], [-3, -3.6], [-5.4, -4]], { bv: 2, bias: .04 }); P.path([[-5.6, -10.4], [-2, -12.8], [3.4, -12.6]], 'leather', .2); for (const [x, b] of [[3.8, -.1], [-.4, 0]]) { rond(P, 'gold', x, -14, 2.6, 2.3, { edge: 1, bias: b }); rond(P, 'j3', x + .2, -14, 1.5, 1.3, { edge: 0, bias: b + .1 }); P.dot(x - .4, -14.8, 'eyewhite', .95); } P.dot(-3.6, -5, 'gold', .8); }
      });
    },
  });
  teteDe('axolotl', { // il a cet âge-là depuis trente et un ans
    casque: [-.2, -11, 6.6, -.02], oeil: [3, -8],
    f(P, p, g, o) {
      const B = (x, y, a, l, b, i) => { const C = chain(x, y, a + p.v * .3, l, 6, a > 1 || a < -1.6 ? .7 : -.7, .3, p.ph * TAU + i, 3); for (let k = 1; k < 6; k++) for (const q of [-1, 1]) { const [X, Y] = C[k], d = Math.atan2(C[k + 1][1] - Y, C[k + 1][0] - X) + q; P.line(X, Y, X + cos(d) * 2.8, Y + sin(d) * 2.8, 'D', .72 + b); } tresse(P, 'D', C, (u) => 1.6 - .8 * u, { edge: 1, bias: b }); };
      B(7, -10, -.95, 9, -.1, 1); B(8, -7.6, -.4, 9, -.1, 2); B(7.6, -5, .15, 7.6, -.1, 3); P.begin(1.4).ball(.6, -8, 8.4, 6.2).ball(.6, -5.4, 7.6, 4.4).commit('Al'); masse(P, 'B', [[-5.4, -4], [0, -3], [7, -4], [4.6, -1.4], [-2.4, -1.2]], { bv: 1.4, edge: 0 }); B(-6, -11, -2.3, 11, 0, 4); B(-7, -8, -2.9, 12, 0, 5); B(-6.6, -5, 2.75, 10.6, 0, 6);
      if (p.bouche === 'yell' || p.bouche === 'talk') masse(P, 'maw', [[-1.4, -5.6], [4, -5], [8, -5.8], [5.4, -2.6], [1, -2.4]], { bv: .8 }); else P.path([[-4.4, -6.4], [-3, -5], [1, -4.2], [6, -4.6], [8, -6]], 'ink', .24); for (const x of [-3.4, -2.4, 7.4]) P.dot(x, -7, 'D', .7); P.path([[-3, -12.4], [0, -13.4], [3, -13.4]], 'Al', .95); yeux(P, 'bille', -.8, -9.2, p, { e: 6.8, b: .4 });
    },
  });
  teteDe('dragon', { // de vieille famille, et sans le sou
    casque: [-1.8, -10.6, 6, -.1], oeil: [2.6, -9.6],
    nuque(P, p) { rond(P, 'A', -3, -3, 5.4, 6, { bias: -.16 }); for (const y of [-7, -3, 1]) P.begin().lock(-7, y, -4 - p.v, -2.6, 4, -.8).commit('D', { bias: -.06 }); },
    f(P, p, g, o) {
      const w = p.v * 1.4, a = p.bouche === 'yell' ? .28 : p.bouche ? .12 : 0, corne = (x, y, k, b) => { const C = chain(x, y, -2.1, 15 * k, 7, .9, 0, 0, 0); tresse(P, 'D', C, (u) => (2.6 - 2 * u) * k, { bias: b, k: .4 }); for (let i = 1; i < 6; i++) P.line(C[i][0] - 1, C[i][1] - 1.4, C[i][0] + .6, C[i][1] + 1.4, null, -.14); };
      corne(2, -14, .85, -.14); if (a) masse(P, 'maw', [[1, -4.6], [11, -4.6], [10, -1], [2, -1]], { bv: 1 }); RC.dans(P, xf(0, -4, a), () => masse(P, 'B', [[-4, 0], [4, .6], [11, 0], [10, 2.4], [3, 3.6], [-3, 3]], { bv: 2, bias: -.06 }));
      P.begin(1.8).ball(-1.6, -9.4, 6.4, 5.6).limb(0, -7.8, 5, 9.6, -6.2, 3.1).commit('A', { tex: (x, y) => (((x | 0) + (y | 0) * 2) % 4 === 0 ? -.1 : 0) }); rond(P, 'A', 11, -8.4, 2, 1.8, { edge: 1, bias: .06 }); P.dot(11.6, -8.4, 'ink', .1); P.path([[1, -4.2], [6, -3.8], [12.4, -4.8]], 'ink', .24); for (const x of [6, 9.6]) P.begin().poly([[x - 1, -4.4], [x + 1, -4.4], [x + .2, -2]], { bevel: 0 }).commit('fang', { edge: 1, bias: .2 });
      touffe(P, 'B', [[2.4, -2, -2.4 - w, 7, 3.4, .8], [5, -1.6, -1.4 - w, 6, 3, .6]], { edge: 1 }); for (const [x, y, l] of [[-6, -8, 5], [-5.4, -5.4, 4.6]]) P.begin().lock(x + 2, y, -l - 2 - w, -1.4, 4, -.6).commit('A', { edge: 1, bias: .06 }); for (let i = 0; i < 3; i++) { const u = (p.ph + i / 3) % 1; if (u < .8) rond(P, 'eyewhite', 13.4 + u * 4 - w * u * 2, -9.4 - u * 9, .7 + u * 1.7, .6 + u * 1.5, { edge: 0, bias: -.2 - u * .3 }); }
      corne(-3, -13.6, 1, 0); yeux(P, 'malin', 1.8, -9.8, p, { e: 4.8, c: ['G', .7] }); P.path([[-.6, -12.6], [2, -12.6], [4, -11.4]], 'A', .85);
    },
  });
  teteDe('chien', { // race : caniche (toiletté), basset (enrhumé), dogue (nourrice en charlotte)
    casque: [-.6, -10, 6.4, -.04], oeil: [3.2, -8.4],
    nuque(P, p, g, o) { if (o.race === 'dogue') rond(P, 'A', -2.4, -2.6, 6.6, 5.4, { bias: -.18 }); },
    f(P, p, g, o) {
      const w = p.v * 1.6, t = sin(p.ph * TAU) * .6, b = p.bouche === 'yell' ? 2 : p.bouche === 'talk' ? 1 : 0;
      if (o.race === 'caniche') {
        const boucle = (x, y, r, q = 0) => { rond(P, 'D', x, y, r, r * .95, { bias: q, shadow: [0, 1, .16] }); for (const [X, Y] of [[-.4, -.4], [.4, -.2], [-.1, .4]]) P.path([[x + X * r - 1.2, y + Y * r + .4], [x + X * r, y + Y * r - .8], [x + X * r + 1.2, y + Y * r + .4]], 'D', .34 + q); }; boucle(5.4, -9.6 + t * .3, 3, -.12);
        P.begin(1.2).ball(-.6, -8.8, 5.2, 5.2).limb(1, -7, 3.4, 10, -5, 1.9).commit('A'); if (b) masse(P, 'maw', [[4, -4], [10, -4], [8, -3 + b], [4, -2.4]], { bv: .5 }); truffe(P, 11.4, -6, 1.6, 1.3); rond(P, 'D', 8.4, -3.8, 2.6, 1.6, { edge: 1 }); if (g.casque < 0) { boucle(3, -14.6, 3.2, -.05); boucle(-.6, -17 - t * .2, 4.8); } boucle(-5.4 - w, -5.6 + t, 4); boucle(-5 - w * .6, -9.6 + t * .6, 3.2, .03); return yeux(P, 'malin', 2.2, -9, p, { e: 3.8, c: ['G', .6] });
      }
      if (o.race === 'basset') {
        P.begin().lock(4, -12.4, 3.4 - w, 11, 5, -1).commit('D', { bias: -.16 }); P.begin(1.6).ball(-.6, -10, 6, 5.6).limb(0, -8, 5, 9, -5, 3.7).commit('A'); P.begin(1).ball(9, -3.8, 3.6, 3).ball(5.4, -2.6 + t * .2, 4, 3.6).ball(2, -2.4, 3, 2.6).commit('B', { edge: 1 }); P.path([[3.4, -4.4], [6, -1], [9.6, -1.6]], 'B', .3); for (const [x, y] of [[4, -3.4], [5.4, -2.6], [7, -3.6]]) P.dot(x, y, 'ink', .4);
        rond(P, 'scarf', 11.8, -7, 2.3, 1.9, { edge: 1, bias: .06 }); P.dot(11, -8, 'scarf', .98); const u = p.ph % 1; P.dot(12.4, -5 + u * u * 7, 'j3', .85); P.path([[-1.6, -13.8], [1, -13.2], [3.4, -13.8]], 'A', .26); masse(P, 'D', [[-2.4, -13.4], [-6, -12.6], [-9 - w, -5], [-9.4 - w * 2 + t, 3], [-6 - w * 2 + t, 5.4], [-3 - w + t * .6, 1], [-2.4, -6]], { bv: 2.4, shadow: [1, 0, .16] });
        yeux(P, 'las', 2.6, -9.4, p, { e: 4.4, c: ['leather', .5], p: ['A', .7] }); P.path([[1.4, -7.4], [2.8, -6.8], [4.4, -7.4]], 'scar', .6); return RC.bouche(P, 'trait', 8.4, -1.2, p.bouche === 'grin' ? 'grin' : '');
      }
      P.begin().lock(5, -13.4, 3 - w, 3.8, 4, .8).commit('A', { bias: -.14 }); P.begin(1.4).ball(-.4, -9.6, 7.4, 6).ball(0, -5, 7, 4.6).commit('A'); P.path([[0, -13], [2.4, -12], [5, -13]], 'A', .24); P.path([[.6, -11.4], [2.6, -10.8], [4.6, -11.4]], 'A', .26);
      masse(P, 'maw', [[1, -3.4], [10, -3.4], [8.6, -1 + b], [2, -.8 + b]], { bv: .6 }); masse(P, 'B', [[-.6, -2.6 + b], [5, -1.4 + b], [11, -2.8 + b], [9.6, .6 + b], [4, 1.6 + b], [0, .4 + b]], { bv: 1.8 }); for (const x of [2.8, 8.4]) P.begin().poly([[x - .9, -2 + b], [x + .9, -2 + b], [x, -4.8 + b]], { bevel: 0 }).commit('fang', { edge: 1, bias: .2 }); P.begin(.6).ball(8.4, -5, 3.4, 2.9).ball(2.6, -4.6, 4, 3.4).commit('B'); truffe(P, 6.4, -7.4, 2.4, 1.6); P.line(6, -5.8, 5.6, -3.6, 'ink', .3); for (const [x, y] of [[1.4, -4.6], [2.8, -3.8], [9, -4.4]]) P.dot(x, y, 'ink', .4);
      yeux(P, 'perle', 2, -9.6, p, { e: 6.4 }); if (o.charlotte && g.casque < 0) { P.begin(1).ball(-1.4, -15.6, 7, 4.4).commit('shirt'); P.begin(.8); for (let i = 0; i < 7; i++) P.ball(-7.6 + i * 2.2, -11.8 - sin(i / 6 * PI) * 1.4 + (i & 1) * .5, 1.7); P.commit('shirt', { bias: .06, shadow: [0, 1, .18] }); P.path([[-7, -13.4], [-1, -14.8], [5.4, -13.8]], 'C', .6); } else P.begin().lock(-4, -13.6, -3.6 - w, 5, 5, 1.2).commit('A', { bias: .04 });
    },
  });
  teteDe('loutre', { // le caillou préféré voyage en haut
    casque: [-1, -10, 6.6, -.04], oeil: [3.4, -8.4],
    f(P, p, g, o) {
      const w = p.v, t = sin(p.ph * TAU) * .5; ronde(P, 4.4, -12.6, 1.7, 'A', 0, -.12); P.begin(1.4).ball(-.8, -8.8, 7.2, 5.4).ball(0, -5.4, 6.8, 4.2).commit('A'); ronde(P, -6, -12, 2.1, 'A', 'B'); touffe(P, 'B', [[-4, -5, -3 - w, 3.4, 4, .6], [-2, -3.6, -2 - w, 4.6, 4.4, .4], [1, -3, -.6, 4.4, 4.4, 0]], { edge: 1, bias: -.04 });
      P.begin(1).ball(7, -5, 4, 3).ball(3, -4.4, 4.2, 3).commit('B', { edge: 1 }); rond(P, 'nose', 8.4, -7.2, 2.3, 1.7, { edge: 1 }); P.dot(7.8, -8, 'nose', .95); for (const [x, y, X, Y] of [[3, -5, -2.4, -6], [3, -4, -2, -3]]) P.line(x, y, X - w, Y, 'ink', .45);
      if (o.caillou && g.casque < 0) RC.dans(P, xf(-1 + t * .4, -14.4, t * .08), () => { rond(P, 'Dl', 0, -1.8, 4.6, 3.2); P.path([[-2.4, -3], [0, -4]], 'Dl', .98); P.path([[-3, 0], [0, .8], [3, 0]], 'Dl', .3); P.path([[2, -3], [3, -1.6]], 'Dl', .4); }); yeux(P, 'bille', 2.4, -8.8, p, { e: 5 }); RC.bouche(P, 'sourire', 7, -3.6, p.bouche);
    },
  });
  teteDe('lama', { // le cou haut, la paupière basse
    casque: [-.6, -20.4, 5.3, -.04], oeil: [4, -17.6],
    f(P, p, g, o) {
      const w = p.v * 1.4, m = sin(p.ph * TAU * 2) * .7, O = (x, y, b) => { const C = spline([[x, y], [x - 2.6 - w, y - 5], [x - .4 - w * 1.4, y - 10.6]], false, 5); tresse(P, 'A', C, (u) => .9 + 1.7 * sin(u * 2.8), { bias: b }); P.path(C.slice(3, 8), 'B', .5 + b); if (o.pompons) { P.line(x - .4 - w * 1.4, y - 10.6, x + .6 - w, y - 7.4, 'D', .5); rond(P, 'D', x + .8 - w, y - 6.4, 1.6, 1.6, { edge: 1, bias: b }); } }; O(3.4, -20.6, -.12);
      P.begin(1.4).limb(-1.4, 2, 5.2, -.2, -12, 4.6); for (const l of [[-5, -10, -3 - w, 2.6, 4, .6], [-5.4, -5, -3.4 - w, 2.6, 4.4, .6], [-5.4, 0, -3.4 - w, 2.6, 4.6, .6], [3.4, -8, 2, 2.6, 3.6, -.6], [3.6, -3, 2.4, 2.6, 3.6, -.6]]) P.lock(...l); P.commit('A', { bias: -.05 }); for (const [x, y] of [[-3, -7], [.6, -4], [-2, -1], [1, -9]]) P.path([[x - 1.4, y], [x, y + 1.2], [x + 1.4, y]], 'A', .34);
      if (o.pompons) { P.begin().limb(-5, -11, 1.4, 4.4, -11.6, 1.4).commit('D', { edge: 1 }); for (const x of [-3.4, 0, 3.4]) { P.line(x, -10.4, x, -8.4, 'gold', .7); rond(P, x ? 'C' : 'D', x, -7.4 + m * .2, 1.5, 1.6, { edge: 1 }); } }
      P.begin(1.4).ball(-.2, -17.2, 5.2, 4.8).limb(1, -16, 4.2, 8, -13.6, 2.6).commit('A'); P.begin(.8).ball(8.4, -14.4, 2.8, 2.2).ball(7.4 + m * .6, -12.2, 2.4, 1.6).commit('B', { edge: 1 }); P.dot(9.6, -15.4, 'ink', .1); P.path([[5.4, -13], [8, -12.8 + m * .3], [10.4, -13.4]], 'ink', .24); P.line(10.4, -14.6, 10.4, -13.4, 'ink', .4);
      O(-2.4, -20.4, 0); touffe(P, 'A', [[-1.6, -21.6, 3.4 - w, 4, 4, -1.4], [1, -21.6, 3.6 - w, 3.4, 3.8, -1], [-3.4, -20.6, -3 - w, 3.6, 4, -.8]], { edge: 1, bias: .06 }); yeux(P, 'las', 2.6, -16.8, p, { e: 4.2, c: ['leather', .4], p: ['A', .7] }); if (p.oeil === 'open') { P.dot(0, -17.4, 'ink', .1); P.dot(-.8, -18, 'ink', .1); }
    },
  });
  teteDe('tapir', { // il aspire les mauvais rêves par le nez
    casque: [-1.4, -10.6, 6.4, -.08], oeil: [3, -9],
    nuque(P, p) { rond(P, 'B', -3, -2.4, 6, 5.4, { bias: -.14 }); },
    f(P, p, g, o) {
      const w = p.v, t = sin(p.ph * TAU * 2) * .8, C = spline([[2, -7.4], [8, -7.4], [12.4, -5 + t * .4], [13 + t * .3, -1 + t]], false, 6), O = (x, y, r, b) => { rond(P, 'A', x, y, r * .86, r, { bias: b }); P.path([[x - r * .6, y - r * .5], [x, y - r], [x + r * .6, y - r * .4]], 'B', .9 + b); };
      if (o.reve) { const N = chain(13.6, -.6 + t, -.5, 26, 10, -1.9, .5, -p.ph * TAU * 2, 4); tresse(P, 'G', N, (u) => .6 + 3.2 * u * u, { edge: 1, glow: .7 }); const [x, y] = N[10]; rond(P, 'G', x, y, 4.2, 3.8, { edge: 1, glow: .7 }); motif(P, ['kk..kk', '.kk.kk', '......', '.kkkk.', 'k.kk.k'], x - 3, y - 2.4, { k: ['ink', .1] }); }
      O(4, -14.8, 2.6, -.12); P.begin(1.6).ball(-1.2, -9.6, 6.4, 5.8).ball(.4, -5.4, 5.4, 4).commit('A'); tresse(P, 'A', C, (u) => 4.4 - 2.4 * u, { bias: .04 }); for (const k of [6, 9, 12]) { const q = C[min(k, C.length - 2)]; P.line(q[0] - 1.6, q[1] - 2, q[0] - .6, q[1] + 2, null, -.14); } P.dot(12.4 + t * .3, .4 + t, 'ink', .1); P.dot(13.4 + t * .3, .4 + t, 'ink', .1); O(-5, -14.4, 3.2, 0);
      yeux(P, 'las', 1.8, -9.4, p, { e: 4.6, c: ['G', .6], p: ['A', .7] }); RC.bouche(P, 'sourire', 5.4, -2.4, p.bouche);
    },
  });
  teteDe('mite', { // de la fourrure, deux plumes sur le front, des yeux à facettes
    casque: [-.4, -9.8, 6.2, -.02], oeil: [3, -8],
    nuque(P, p) { for (const [x, y, r] of [[-5, -2, 4.4], [0, 0, 4.4], [-5.6, 2, 3.4]]) rond(P, 'B', x - p.v, y, r, r, { bias: -.14 }); },
    f(P, p, g, o) {
      const w = p.v * 2, t = sin(p.ph * TAU), A = (x, y, X, b) => { const C = spline([[x, y], [x + X * .4 - w * .4, y - 7 - t * .4], [x + X - w, y - 11 + t]], false, 5); for (let i = 2; i < C.length; i++) { const l = 3.4 * sin(i / C.length * 2.8) + .6; for (const q of [-1, 1]) P.line(C[i][0], C[i][1], C[i][0] + q * l, C[i][1] - 1.6 + abs(q * l) * .2, 'D', .7 + b); } P.path(C, 'D', .4 + b); }; A(3, -13, 8, -.12);
      P.begin(1.4).ball(0, -8.8, 6.6, 6).ball(0, -4.6, 5.6, 3.8).commit('A'); touffe(P, 'B', [[-3, -5, -3.6 - w * .4, 4, 4.4, .6], [-1, -3.4, -1.6 - w * .4, 5, 4.4, .3], [2, -3, .6 - w * .4, 5, 4.2, 0], [4.4, -3.6, 2 - w * .2, 4, 3.8, -.4]], { edge: 1 }); touffe(P, 'B', [[-1.6, -13, -2.4 - w * .4, -3, 3.6, -.6], [.6, -13.4, 0 - w * .4, -3.6, 3.6, 0], [2.8, -13, 1.6 - w * .4, -3, 3.2, .4]], { edge: 1 });
      const F = PAUP[p.oeil]; if (F) yeux(P, 'phare', 1, -8.8, p, { e: 6 }); else { rond(P, 'nose', 7.2, -8.8, 2.2, 3.2, { edge: 1 }); rond(P, 'nose', .8, -8.8, 3.6, 3.6, { edge: 1 }); for (const [x, y] of [[-.6, -10.4], [.4, -11.2], [-1.2, -9]]) P.dot(x, y, 'eyewhite', .9); P.dot(2, -7, 'G', .6); P.dot(7, -10.4, 'eyewhite', .8); if (p.oeil === 'angry') { P.path([[-2.6, -13], [1, -12.4], [3.6, -10.8]], 'ink', .2); P.path([[5.6, -11], [8.6, -12.4]], 'ink', .2); } } RC.bouche(P, 'sourire', 4.6, -4.4, p.bouche); A(-2.4, -13.4, -4.6, 0);
    },
  });

  // ================================================================== queues : du bassin vers l'arrière ; l'arrivée du vent (v) les couche
  const vague = (p, k = 1) => sin(p.ph * TAU) * .16 * k + p.v * .5, corde = (P, m, C, r, o) => tresse(P, m, C, (u) => { const i = u * (r.length - 1), a = i | 0; return r[a] + ((r[a + 1] == null ? r[a] : r[a + 1]) - r[a]) * (i - a); }, o);
  queueDe('touffue', (P, p) => { const C = chain(0, 0, PI * .8 + vague(p), 24, 6, -.9, .3, p.ph * TAU, 3); corde(P, 'A', C, [2, 3.4, 5, 6, 5.4, 3.4, 1], { k: 1.6 }); P.begin(1.2).limb(C[5][0], C[5][1], 4.6, C[6][0], C[6][1], 1.4).commit('B', { edge: 1 }); }); // renard, loup : la pointe claire
  queueDe('panache', (P, p) => { // écureuil : plus grande que lui
    const v = p.v * .3, t = sin(p.ph * TAU) * .08, C = spline([[0, 2], [-10, 3], [-17 - v * 8, -6], [-14 - v * 12, -20], [-18 - v * 16, -31 + v * 4], [-26 - v * 18, -30 + v * 6]].map(([x, y], i) => [x + t * i * 4, y]), false, 4); corde(P, 'A', C, [2, 5, 7, 7.4, 6.6, 5, 2.4], { k: 2 }); P.path(C.slice(4, 19).map(([x, y]) => [x + 2, y + 1]), 'B', .6); for (const i of [6, 10, 14]) P.begin().lock(C[i][0] - 4, C[i][1], -5 - v * 4, -2, 4, .8).commit('D', { edge: 1, bias: .04 });
  });
  queueDe('fine', (P, p) => { const C = chain(0, 0, PI * .76 + vague(p, .8), 36, 10, .9, .7, p.ph * TAU, 5); corde(P, 'D', C, [1.7, 1.5, 1.2, .9, .6], { edge: 1 }); }); // souris, rat
  queueDe('toupet', (P, p, g, o) => { // haute et fière (lion, hyène), pendante chez les autres
    const h = o.tete === 'lion' || o.tete === 'hyene', t = sin(p.ph * TAU), v = p.v, C = spline((h ? [[0, 0], [-8, 4.6], [-15, 2.6], [-17.4, -5], [-13, -11.6], [-15.4, -18]] : [[0, 0], [-6.4, .4], [-10.6, 5.4], [-10.8, 12], [-14.4, 17]]).map(([x, y], i) => [x - v * i * (h ? 1.6 : 4) + t * i * .5, y - abs(v) * i * (h ? -1.4 : 2.8)]), false, 3), n = C.length - 1, [x, y] = C[n], [a, b] = C[n - 1], l = Math.hypot(x - a, y - b) || 1, dx = (x - a) / l, dy = (y - b) / l;
    corde(P, 'A', C, [2, 1.5, 1.2, 1.2]); touffe(P, 'D', [[a, b, dx * 5 - dy * 3.4, dy * 5 + dx * 3.4, 5, .8], [a, b, dx * 9, dy * 9, 5.4, 0], [a, b, dx * 5 + dy * 3.4, dy * 5 - dx * 3.4, 5, -.8]]);
  });
  queueDe('raton', (P, p) => { const C = chain(0, 0, PI * .82 + vague(p), 27, 9, -.8, .3, p.ph * TAU, 3), r = [2.4, 4, 5, 5.6, 5.4, 4.6, 2.4]; const id = corde(P, 'A', C, r, { k: 1.6 }); for (const i of [2, 4, 6, 8]) P.begin().ball(C[i][0], C[i][1], i === 8 ? 2.4 : 1.5, 8, Math.atan2(C[i + 1][1] - C[i][1], C[i + 1][0] - C[i][0])).commit('D', { only: [id] }); });
  queueDe('castor', (P, p) => { RC.dans(P, xf(0, 1, PI * .84 + sin(p.ph * TAU) * .1 + p.v * .3), () => { P.begin(1).limb(0, 0, 2.6, 8, 0, 3).commit('A'); masse(P, 'D', [[7, -3], [12, -5.6], [21, -5], [25, 0], [21, 5], [12, 5.6], [7, 3]], { bv: 1.6 }); for (let i = 0; i < 7; i++) { P.line(8 + i * 2.6, -4.4, 11 + i * 2.6, 4.4, 'D', .24); P.line(8 + i * 2.6, 4.4, 11 + i * 2.6, -4.4, 'D', .24); } }); });
  queueDe('pompon', (P, p) => { const t = sin(p.ph * TAU * 2) * .6; P.begin(1).ball(-7.6, -1 + t, 4.4, 4.2); for (const a of [2.2, 2.9, 3.6, 4.3]) P.lock(-7.6 + cos(a) * 3, -1 + t + sin(a) * 3, cos(a) * 3 - p.v, sin(a) * 3, 3.4, .4); P.commit('B'); }); // lapin, mouton, ours
  queueDe('houppe', (P, p) => { const v = vague(p, 2), x = -12 + v * 4, y = -11 + abs(v) * 3; P.begin().limb(-2, 0, 1.7, x, y, 1.3).commit('A'); rond(P, 'D', x - 1.6, y - 3, 4.6, 4.4); for (const [a, b] of [[-2, -2], [2, -1], [0, 2]]) P.path([[x - 3 + a, y - 2.6 + b], [x - 1.6 + a, y - 4 + b], [x - .2 + a, y - 2.6 + b]], 'D', .34); }); // caniche
  queueDe('plumes', (P, p) => { const t = sin(p.ph * TAU) * .8, w = p.v * 4; [[-13, -17, 6, 1.9, 'D'], [-20, -13, 6.4, 1.8, 'A'], [-24, -5, 6.4, 1.7, 'D'], [-24, 4, 6, 1.5, 'A'], [-9, -13, 5, 1.6, 'A'], [-19, 10, 5.4, 1.2, 'D']].forEach(([x, y, l, c, m], i) => { P.begin().lock(-2, 0, x - w, y + t * (i & 1 ? 1 : -1) + abs(w) * .6, l, c * 4).commit(m, { bias: i & 1 ? .04 : -.06 }); }); }); // coq
  queueDe('dindon', (P, p) => { const n = 9, k = furieux(p) || p.oeil === 'happy' ? 1 : .6; for (let i = 0; i < n; i++) { const a = -PI * .62 + (i - (n - 1) / 2) * .27 * k - .3 * (1 - k), L = 27, X = cos(a) * L - p.v * 3, Y = sin(a) * L; P.begin().lock(0, 0, X, Y, 8, 0).commit('A', { bias: i & 1 ? .02 : -.1 }); P.begin().ball(X * .86, Y * .86, 3.2, 2.8).commit('B', { edge: 1, bias: -.06 }); } });
  const OCELLE = ['.ggg.', 'gabbg', 'gaabg', 'haaah', '.hhh.'];
  queueDe('paon', (P, p) => { // elle s'ouvre toute seule, au pire moment
    const o = furieux(p) || p.oeil === 'happy' ? 1 : 0, n = o ? 13 : 5, t = sin(p.ph * TAU); for (let r = o ? 1 : 0; r >= 0; r--) for (let i = 0; i < n - r; i++) { const a = o ? -PI * .54 + (i - (n - 1 - r) / 2) * .26 + t * .012 * i : PI * .84 - i * .075 + vague(p, .5), L = o ? (r ? 41 : 32) - abs(i - (n - 1) / 2) * .5 : 36 - i * 2.4, X = cos(a) * L - p.v * (o ? 3 : 1), Y = sin(a) * L; P.begin().lock(0, 0, X, Y, 5.4, o ? 0 : -3).commit('D', { bias: i & 1 ? -.12 : -.04, edge: 1 }); const x = X * .92, y = Y * .92; rond(P, 'Dl', x, y, 3.7, 3.7, { edge: 1, bias: .08 }); motif(P, OCELLE, x - 2.5, y - 2.5, { g: ['gold', .82], h: ['gold', .52], a: ['A', .5], b: ['A', .92] }); }
  });
  queueDe('courte', (P, p) => { for (const [a, l, b] of [[2.75, 15, -.12], [2.5, 17, -.04], [2.25, 15, .04]]) P.begin().lock(0, 0, cos(a + vague(p, .4)) * l, sin(a + vague(p, .4)) * l, 6.4, 0).commit('A', { bias: b }); }); // oiseaux
  queueDe('ecailles', (P, p, g, o) => { // lézard, crocodile, dragon : lourde, une crête sur le dessus, la pointe en l'air
    const C = chain(0, 1, PI * .74 + vague(p, .6), o.tete === 'crocodile' ? 34 : 38, 10, 1.3 + sin(p.ph * TAU) * .2, .25, p.ph * TAU, 4), k = o.tete === 'crocodile' ? 1.25 : 1; for (let i = 1; i < 9; i += o.tete === 'crocodile' ? 1 : 2) { const [x, y] = C[i], [X, Y] = C[i + 1], d = Math.atan2(Y - y, X - x) + PI / 2, h = 5.4 * k * (1 - i / 13); P.begin().poly([[x - 1.6, y], [x + cos(d) * h, y + sin(d) * h], [X, Y]], { bevel: 1 }).commit('D', { edge: 1 }); } corde(P, o.salamandre ? 'Al' : 'A', C, [4.4 * k, 4 * k, 3.4 * k, 2.6 * k, 1.8, .7]); if (o.salamandre) for (const i of [2, 4, 6]) rond(P, 'G', C[i][0], C[i][1], 1.5, 1.4, { edge: 0, glow: .5 });
  });
  queueDe('enroulee', (P, p, g, o) => { const C = [[0, 0], [-6, 3]], r0 = 7.4 + sin(p.ph * TAU) * .5; for (let i = 0; i <= 16; i++) { const a = .9 + i * .52, r = r0 * (1 - i / 19); C.push([-13 - p.v * 2 + cos(a) * r, 1 + sin(a) * r]); } const id = corde(P, 'A', C, [3.2, 3, 2.6, 2, 1.3, .8]); if (o.carreaux) C.forEach(([x, y], i) => { if (i & 1) P.begin().ball(x, y, 1.6, 1.6).commit('D', { only: [id], edge: 0 }); }); }); // caméléon
  queueDe('tirebouchon', (P, p) => { const C = []; for (let i = 0; i <= 14; i++) { const a = i * .85 + p.ph * TAU * .15, u = i / 14; C.push([-5 - u * 8 - p.v, -2 + sin(a) * 2.8 * (1 - u * .4)]); } corde(P, 'Al', C, [1.6, 1.4, 1]); }); // cochon
  queueDe('crins', (P, p) => { const w = p.v * 9, t = sin(p.ph * TAU) * 1.6; for (const [b, L] of [[-.12, [[-1, 0, -14, 22, 7, 6], [-1, 0, -8, 24, 7, 4]]], [.03, [[-1, -2, -18, 15, 7.6, 7], [-1, -2, -16, 20, 7.6, 7], [-1, -1, -12, 24, 7, 5]]]]) { P.begin(1); for (const [x, y, X, Y, l, c] of L) P.lock(x, y, X - w + t, Y - abs(w) * .7, l, c); P.commit('D', { bias: b }); } P.path([[-6, 1], [-12 - w * .5, 7], [-14 - w + t, 14]], 'D', .8); }); // cheval
  queueDe('singe', (P, p) => { const v = p.v * .4, t = sin(p.ph * TAU) * .1, C = spline([[0, 0], [-9, 5], [-17 - v * 6, 0], [-17 - v * 8, -11], [-23 - v * 9, -18 + t * 10], [-29 - v * 8, -13 + t * 10], [-25 - v * 7, -10 + t * 8]], false, 4); corde(P, 'A', C, [2, 1.8, 1.6, 1.4, 1.1]); });
  queueDe('nageoire', (P, p) => { const v = vague(p, 1.4), x = -13, y = 3 + v * 5; P.begin(1).limb(0, 0, 3.6, x, y, 2).commit('A'); masse(P, 'A', [[x + 2, y - 1], [x - 4, y - 5], [x - 12, y - 12 - v * 6], [x - 9, y - 3], [x - 8, y + 1], [x - 10, y + 8 - v * 4], [x - 4, y + 4]], { bv: 1.8, bias: .02 }); for (const [X, Y] of [[-9, -9], [-8, -4], [-7.4, 5]]) P.line(x - 1, y, x + X, y + Y, 'A', .3); });

  // ================================================================== ailes, et tout ce qui pousse au même endroit
  /* rémiges : une aile repliée le long du dos */
  const repliee = (P, m, p, L, b = 0) => L.forEach(([x, y, X, Y, l], i) => P.begin().lock(x, y, X - p.v * 5, Y - abs(p.v) * 3 + sin(p.ph * TAU - i * .5) * .5, l, 1.6).commit(m, { bias: b + i * .035 - .08 }));
  ailesDe('corbeau', (P, p) => { repliee(P, 'A', p, [[1, 0, -19, 25, 7], [0, 0, -21, 18, 7], [-1, -1, -20, 11, 6.6], [-2, -1, -15, 5, 6]]); rond(P, 'A', -4, 1, 5, 4.4, { bias: .04, rot: .5 }); });
  ailesDe('petites', (P, p) => { const f = sin(p.ph * TAU * 2) * .3 + p.v * .4; RC.dans(P, xf(-3, 3, -.1 + f), () => { for (const [X, Y, l, b] of [[-13, 7, 5, -.1], [-15, 2, 5, -.02], [-13, -4, 5, .06]]) P.begin().lock(0, 0, X, Y, l, -1).commit('A', { bias: b }); rond(P, 'A', -4, 0, 4, 3.4, { bias: .06 }); }); }); // volailles : elles y croient
  /* voilure : trois doigts, une toile entre eux ; rapiece : la toile a connu de meilleurs jours */
  const voilure = (P, p, m, d, k, rapiece) => { const f = sin(p.ph * TAU) * .05 + p.v * .22; RC.dans(P, xf(-1, 0, -f, k), () => {
    const T = [[-10, -15], [-29, -14], [-31, 3], [-22, 14], [-8, 17]]; P.begin().poly([[0, 2], T[0], [-20, -12.6], T[1], [-27, -5], T[2], [-23.4, 6], T[3], [-15, 12], T[4], [-4, 11]], { bevel: 1, flat: [-.2, -.2] }).commit(d, { bias: -.06 });
    if (rapiece) { P.begin().poly([[-22, -6], [-15, -7.4], [-14, 0], [-20.6, 1]], { bevel: 0 }).commit('C', { edge: 1, bias: .06 }); for (const [x, y] of [[-22.4, -4], [-21, .8], [-17.6, 1], [-14, -1], [-14.4, -5], [-18.4, -7.4]]) P.dot(x, y, 'eyewhite', .8); P.begin().poly([[-13, 5], [-8.4, 4], [-7.6, 9], [-12, 10]], { bevel: 0 }).commit('gold', { edge: 1, bias: -.2 }); for (const [x, y] of [[-13, 7], [-10, 10.4], [-7.4, 6.4], [-10.6, 4]]) P.dot(x, y, 'eyewhite', .7); P.line(-27, -5, -23, -2.6, 'ink', .3); }
    P.begin(.4); for (const q of [T[1], T[2], T[3], T[4]]) P.limb(T[0][0], T[0][1], 1.3, q[0], q[1], .6); P.commit(m); P.begin(.6).limb(0, 1, 2.6, T[0][0], T[0][1], 1.7).commit(m, { bias: .04 }); P.begin().lock(T[0][0], T[0][1] + .6, .6, -5, 2.4, -.8).commit('fang', { edge: 1 });
  }); };
  ailesDe('chauvesouris', (P, p) => voilure(P, p, 'A', 'D', .92, 0));
  ailesDe('dragon', (P, p) => voilure(P, p, 'A', 'B', 1.06, 1));
  ailesDe('papillon', (P, p) => { const f = .8 + .2 * sin(p.ph * TAU) - abs(p.v) * .2; RC.dans(P, [f, 0, 0, 1, -3, 1], () => { for (const [y, L, c] of [[4, [[0, 0], [-9, 1], [-19, 7], [-20, 17], [-12, 21], [-4, 12]], [-13, 12]], [-2, [[0, 2], [-5, -9], [-17, -17], [-27, -15], [-26, -4], [-14, 5]], [-17, -7]]]) { const q = L.map(([a, b]) => [a, b + y]); masse(P, 'A', q, { bv: 2 }); masse(P, 'B', q.map(([a, b]) => [c[0] + (a - c[0]) * .74, c[1] + y + (b - c[1] - y) * .72]), { bv: 0, edge: 0, bias: -.04 }); rond(P, 'D', c[0], c[1] + y, 3.6, 3.6, { edge: 1 }); rond(P, 'nose', c[0], c[1] + y, 1.9, 1.9, { edge: 0 }); P.dot(c[0] - .6, c[1] + y - .6, 'eyewhite', .95); } }); });
  ailesDe('carapace', (P, p) => { P.begin(1).ball(-4, 5, 12, 13.6, .1).commit('B', { bias: -.1 }); P.begin().ball(-5.4, 4.4, 11.4, 13, .1).commit('D'); for (const [x, y, r] of [[-8, 4.4, 4.4], [-7, -3.8, 3.4], [-7, 12.4, 3.4], [-13.4, -.4, 2.8], [-13.4, 8.6, 2.8]]) P.begin().poly(Array.from({ length: 6 }, (_, i) => [x + cos(i * PI / 3 + .3) * r, y + sin(i * PI / 3 + .3) * r]), { bevel: 1.4 }).commit('D', { edge: 1, bias: .1 }); });
  ailesDe('aileron', (P, p) => { masse(P, 'A', [[-3, -2], [-11 - p.v * 2, -7], [-17 - p.v * 3, -7.6], [-13, 0], [-11, 8], [-4, 10]], { bv: 2.4 }); P.path([[-14, -5], [-11, 0], [-9.6, 6]], 'A', .3); });
  ailesDe('piquants', (P, p, g, o) => { const k = furieux(p) ? 1.3 : 1; for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const y = -3 + i * 4.4 + r * 2, a = PI * 1.12 - i * .1 - r * .06 + p.v * .1, x = -3 - sin((i + .5) / 6 * PI) * 4 + r * 3; P.begin().lock(x, y, cos(a) * 11 * k, sin(a) * 11 * k, 3.6, .2).commit(r ? 'A' : 'D', { edge: 1, bias: r * .06 }); } if (o.papiers) for (const [x, y, a] of [[-14, 3, -1.4], [-13.4, 13, -1.7]]) RC.dans(P, xf(x, y, a + sin(p.ph * TAU + y) * .1), () => { P.begin().poly([[-3, -3.6], [3, -3.6], [3, 3.6], [-3, 3.6]], { bevel: 0, flat: [.2, -.3] }).commit('shirt'); for (const q of [-2, 0, 2]) P.line(-1.6, q, 1.6, q, 'ink', .5); }); });
});
