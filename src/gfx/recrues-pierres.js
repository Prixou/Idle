/* recrues-pierres.js : Pierres et éléments. Quatre espèces : golem, flamme, nuage, astre.
   Golem  : des blocs que rien ne relie ; chacun suit les autres avec un peu de retard, et l'on voit son cœur.
            o.forme : mousse, brique, glace, volcan (o.jours), geode, neige (o.lunettes), statue (o.or), galets, chateau, service, dolmen.
   Flamme : un feu vivant dans un récipient qui marche ; son humeur fait sa forme.
            o.foyer : lanterne, brasero, chaudron, bougeoir, allumette, four, phare, bombe.
   Nuage  : o.ciel : orage, neige, fumee, couchant, brouillard, pluie, tornade.
   Astre  : o.astre : etoile, croissant, soleil, comete, eclipse, planete, constellation.
   Un golem est une table de dessins (F) ; flammes, nuages et astres (V, N, Z) partagent le même déroulé (« derouler »). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, ap, mul, spline, hash2, chain, ik, clamp, lerp } = RIG, { sin, cos, abs, max, min, sqrt, atan2, hypot, PI } = Math, TAU = PI * 2;

  /* ---------- outils du groupe ---------- */
  const bloc = (P, m, pts, b = 0, o = {}) => P.begin().poly(pts, { bevel: o.bv || 1.8, curve: o.cv == null ? .3 : o.cv }).commit(m, { shadow: o.sh || [0, 1, .2], bias: b, edge: o.edge, tex: o.tex });
  const lisse = (P, m, pts, b = 0, o = {}) => bloc(P, m, spline(pts, true, o.n || 3), b, Object.assign({ bv: 3.4, cv: .6 }, o));
  const face = (P, id, m, pts, flat, b = 0) => P.begin().poly(pts, { flat }).commit(m, { only: [id], relief: true, bias: b }); // une facette : la lumière la prend d'un seul ton
  const sur = (P, id, m, pts, b = 0, o = {}) => P.begin().poly(o.net ? pts : spline(pts, true, 3), { bevel: 1.4 }).commit(m, Object.assign({ only: [id], bias: b }, o)); // une autre matière sur une pièce déjà posée
  const fente = (P, pts, f = .24) => { P.path(pts.map((q) => [q[0] + 1, q[1] + .4]), null, f * .4); P.path(pts, null, -f); };
  const rect = (x0, y0, x1, y1, c = 1.4) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
  const grain = (a = .1, n = 2) => (x, y) => (hash2(x / n | 0, y / n | 0) - .5) * a;
  const boule = (P, m, x, y, rx, ry = rx, b = 0, o) => P.begin().ball(x, y, rx, ry).commit(m, Object.assign({ bias: b }, o));
  const teinteDe = (g, i, c = 3) => { const t = RC.teinte(((g.pal || '').split('|')[i]) || 'braise').ramp[c]; return '#' + t.map((v) => (v | 0).toString(16).padStart(2, '0')).join(''); }; // la couleur d'une teinte de la fiche, pour éclairer la scène
  /* des bouffées qui montent d'un point et se défont ; f : fumée, vapeur, neige… */
  function bouffees(P, K, m, x, y, o = {}) { const n = o.n || 3; for (let i = n - 1; i >= 0; i--) { const u = ((K.ph * (o.f || 1) + i / n) % 1 + 1) % 1, r = (o.r || 1.6) * (.5 + 1.5 * u) * (u > .8 ? (1 - u) * 5 : 1); if (r > .7) boule(P, m, x - u * u * (o.dx || 5) - K.v * u * 12 + sin(u * 7 + i) * .8, y - u * (o.h || 14), r * 1.1, r, o.b || 0); } }

  /* regards à nous, ajoutés à ceux du socle */
  Object.assign(RC.OEIL, { piMarbre: [['vwwv', 'wwww', '.vv.'], ['vw', 'ww', '.v']], piZen: [['kkkk', '.kk.'], ['kk', '.k']], piPoint: [['wk', 'kk'], ['k', 'k']], piFente: [['.kk.', 'kggk', 'khgk', 'kggk', '.kk.'], ['.k.', 'kgk', 'khk', 'kgk', '.k.']], piCils: [['k..k', '.kkk', '.wik', '.vkk'], ['.k', 'kk', 'ik', 'kk']] });

  /* ================= GOLEM ================= */
  const F = {}; // H : hauteur du centre du torse ; tete : [x, y, rayon] ; ep, ep2 : épaules ; pl : la plaque d'armure ; le reste : des dessins, chacun dans son repère
  /* un poing de pierre, dans son repère */
  const poing = (P, m, b) => { bloc(P, m, [[-4.6, -3.4], [-2, -5], [3, -4.8], [5, -2], [4.8, 2.6], [2, 4.8], [-3, 4.4], [-5, 1]], b, { bv: 2 }); for (const y of [-1.6, 1.2]) P.line(1, y, 4.6, y + .3, null, -.2); };
  /* bras en trois blocs que rien ne relie : épaule, coude, avant-bras et poing. S, H : épaule et main ; loin : c'est le bras du fond */
  function brasRoc(P, K, S, H, loin, o = {}) {
    const m = o.m || 'A', b = loin ? -.17 : .02, k = ik(S[0], S[1], H[0], H[1], loin ? 8 : 12, loin ? 10 : 17, loin ? -1 : 1), A = atan2(k.ey - k.y, k.ex - k.x), fer = K.fer && !loin, r = o.gros || 1;
    if (!fer) { P.use(xf(S[0] + (loin ? 1 : 0), S[1] + K.w(2, .4), K.p.lean, loin ? .84 : 1)); (o.epaule || epaule)(P, m, b); }
    P.use(xf(k.ex, k.ey, A, r)); const d = K.w(3, .5); if (!o.sansCoude) boule(P, m, loin ? -8 : -12.6, (loin ? 0 : .6) + d, loin ? 1.8 : 2.4, loin ? 1.8 : 2.2, b - .1); if (!loin || !o.court) bloc(P, m, loin ? [[-7, -2.8], [-2, -3.6], [-2, 3.4], [-7, 2.6]] : [[-10.4, -3.2 + d], [-7.6, -4.4 + d], [-2.6, -4.6], [-2.4, 4.4], [-7.6, 4 + d], [-10.4, 2.8 + d]], b, { bv: 2 });
    if (fer) { P.begin().poly([[-10.8, -4.2], [-3.4, -5.4], [-3, 5.2], [-10.8, 4.2]], { bevel: 2.2, curve: .5 }).commit(K.fer); P.line(-9, -3.6, -9, 3.4, K.fer, .14); P.line(-4.8, -4.6, -4.6, 4.2, K.fer, .9); }
    P.use(xf(H[0], H[1], clamp(K.p[loin ? 'wb' : 'wa'] * .3, -.6, .4), r)); (o.poing || poing)(P, m, b + .03); P.use(null);
  }
  const epaule = (P, m, b) => { const id = bloc(P, m, [[-5.4, 1], [-4.4, -4], [.6, -5.4], [4.8, -3], [5, 2], [1.4, 4.8], [-3.4, 4.4]], b, { bv: 2.2 }); face(P, id, m, [[-5.4, 1], [-4.4, -4], [.6, -5.4], [4.8, -3], [.6, -2.4]], [-.1, -.8], b + .02); };
  /* deux jambes courtes : cuisse et pied ; quand il saute, tout s'écarte puis se remet en place */
  function jambesRoc(P, K, o = {}) {
    const m = o.m || 'A', [x0, x1] = o.x || [-6, 6], vol = min(0, K.p.y) * .62; for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 6, 4), X = (i ? x1 : x0) + dx + K.p.x * .5, Y = dy + vol, b = i ? -.16 : 0, h = K.T(i ? x1 - 1 : x0 + .6, o.y || 9); P.use(xf((X + h[0]) / 2, (Y - 6 + h[1]) / 2, clamp((h[0] - X) * .06, -.5, .5))); bloc(P, m, rect(-3.8, -4.2, 3.8, 4.2), b - .08);
      P.use(xf(X, Y, -vol * .02)); if (o.pied) o.pied(P, K, i, b); else { const id = bloc(P, m, [[-5.6, -4.6], [-3, -7], [3.4, -7], [6.6, -3.2], [7, 0], [-6, 0]], b, { bv: 2 }); face(P, id, m, [[-5.6, -4.6], [-3, -7], [3.4, -7], [6.6, -3.2], [2, -4]], [0, -.8], b); } }
    P.use(null);
  }

  // ------------------------------------------------------------------ la butte : on l'a prise trois cents ans pour une colline
  F.mousse = {
    H: 24, tete: [5.4, -9.6, 6.8], ep: [-10.4, -4.4], ep2: [11, -1],
    epaule(P, m, b) { epaule(P, m, b); const id = P.order; sur(P, id, 'C', [[-6, 0], [-3.4, -1.6], [-1, -.4], [2, -2], [6, -1], [5, -6], [-1, -7], [-6, -4]], b, { tex: grain(.24, 1) }); },
    pied(P, K, i, b) { const id = bloc(P, 'A', [[-5.6, -4.6], [-3, -7], [3.4, -7], [6.6, -3.2], [7, 0], [-6, 0]], b, { bv: 2 }); face(P, id, 'A', [[-5.6, -4.6], [-3, -7], [3.4, -7], [6.6, -3.2], [2, -4]], [0, -.8], b); if (!i) { sur(P, id, 'C', [[-7, -3], [-4, -4], [-1, -5], [1, -8], [-6, -8]], b, { tex: grain(.24, 1) }); for (const [x, h] of [[-5, 2], [-3.4, 3], [5.6, 2]]) P.line(x, 0, x - K.v, -h, 'C', .6); } },
    dos(P, K) { const s = K.v * 3.4 + K.w(4, .8); P.begin(.6).limb(-8, -9, 1.5, -10 - s * .4, -17, 1.1).limb(-10 - s * .4, -17, 1, -11.4 - s, -21, .7).limb(-9.4 - s * .3, -15, .8, -6 - s * .7, -19.6, .6).commit('wood', { bias: .06 }); P.begin(1).ball(-12.4 - s, -23, 4.4, 3.8).ball(-7 - s, -22, 3.8, 3.2).ball(-10 - s, -26, 3.6, 3).commit('C', { tex: grain(.3, 1), bias: .08 }); },
    corps(P, K) {
      const id = bloc(P, 'A', [[-14, 3], [-13.6, -5], [-9, -11.6], [-1, -13.6], [8, -11.6], [13, -5], [14, 2], [11, 8.6], [5, 11], [-6, 11], [-12, 8.4]], 0, { bv: 2.6, tex: grain(.09) });
      face(P, id, 'A', [[13, -5], [14, 2], [11, 8.6], [5, 11], [6.6, 2], [6, -7]], [.7, .12], .02); face(P, id, 'A', [[-14, 3], [-12, 8.4], [-6, 11], [5, 11], [5.4, 7], [-7, 6]], [-.3, .62]); fente(P, [[9, -3], [6, 1], [8, 5]]);
      K.niche(P, id, -1.6, 2.6, 4.8, 6); K.lanterne(P, -1.6, -3);
      const o = K.w(1, .5), M = sur(P, id, 'C', [[-15, -1], [-12.4, 1.4 + o], [-10.6, -4], [-7.6, -2.6], [-5.6, -6.4], [-2, -5], [1, -7.4], [4, -5.8], [8, -7], [13.6, -3.4], [14, -8], [6, -14], [-3, -15], [-12, -11]], .04, { tex: grain(.26, 1) });
      for (const [x, y] of [[-10, -8], [-4, -10.6], [-12, -3], [1, -11]]) { P.dot(x, y - 1, 'D', .9); P.dot(x - 1, y, 'D', .8); P.dot(x + 1, y, 'D', .8); P.dot(x, y + 1, 'D', .6); P.dot(x, y, 'gold', .9); }
    },
    crane(P, K) {
      const id = bloc(P, 'A', [[-7, 1.4], [-6, -5], [-1, -7.4], [5, -6.2], [7.6, -1], [6.8, 4], [2, 6.4], [-4, 5.8]], .05, { bv: 2.4 }); face(P, id, 'A', [[-7, 1.4], [-4, 5.8], [2, 6.4], [6.8, 4], [3, 3], [-4, 2.4]], [-.1, .56], .06);
      for (const [x, l, w] of [[-3.4, 5, 3], [0, 6.6, 3.4], [3.4, 5, 3]]) P.begin().lock(x, 3.4, -K.v * 2 + K.w(3, .5), l, w).commit('C', { edge: 1, tex: grain(.2, 1) }); // la barbe
      K.regard(P, .6, -1, { yeux: 'lourd', e: 6, p: ['C', .5] }); boule(P, 'A', 4.6, 2.2, 2.4, 2, .12); K.levres(P, 'trait', 4, 4.8);
      sur(P, id, 'C', [[-8, -1], [-6, -2.4], [-4, -4.4], [0, -3.4], [3, -5], [8, -3.6], [6, -8], [-2, -9], [-8, -5]], .06, { tex: grain(.24, 1) });
    },
  };

  // ------------------------------------------------------------------ le mur porteur : une maison qui a démissionné
  const briques = (P, x0, y0, x1, y1, q = 0) => { for (let y = y0, i = q; y < y1 - 1; y += 3.6, i++) { if (y > y0) P.line(x0 + .8, y, x1 - .8, y, null, -.17); for (let x = x0 + (i & 1 ? 3 : 6); x < x1 - 1; x += 6) P.line(x, y + 1.2, x, y + 2.8, null, -.17); if (i % 3 === 1) P.line(x0 + 4 + (i * 5) % 9, y + 1.6, x0 + 7 + (i * 5) % 9, y + 1.6, null, .13); } };
  const FEN = { open: ['.ccc.|chkhc|cgkgc|ckkkc|cgkgc|ccccc', '.cc.|chkc|cgkc|ckkc|cgkc|cccc'], blink: ['.ccc.|cdkdc|cdkdc|cdkdc|cdkdc|ccccc', '.cc.|cdkc|cdkc|cdkc|cdkc|cccc'], happy: ['.ccc.|ckhkc|chkhc|chkhc|ckkkc|ccccc', '.cc.|chkc|ckhc|ckhc|ckkc|cccc'], angry: ['cc...|cccc.|ckccc|cghcc|cgggc|ccccc', '..cc|.ccc|cckc|chgc|cggc|cccc'], hurt: ['.ccc.|chkhc|ckhkc|chkhc|ckkkc|ccccc', '.cc.|chkc|ckhc|chkc|ckkc|cccc'], sad: ['..ccc|.cckc|cckgc|ckggc|cgggc|ccccc', 'cc..|ccc.|ckcc|cgkc|cggc|cccc'], wide: ['ccccc|chhhc|chkhc|chhhc|cghgc|ccccc', 'cccc|chhc|ckhc|chhc|cggc|cccc'] };
  F.brique = {
    H: 23, tete: [4, -17, 7], haut: [0, -3.4], ep: [-12, -5], ep2: [12, -2],
    poing(P, m, b) { bloc(P, m, rect(-5, -4.6, 5.2, 4.8, .6), b, { bv: 1.4, cv: .2 }); P.line(-4.6, 0, 5, 0, null, -.2); for (const [x, y] of [[0, -4], [-2.6, 1], [2.6, 1]]) P.line(x, y, x, y + 3, null, -.2); },
    epaule(P, m, b) { bloc(P, m, rect(-4.4, 0, 5.4, 5, .5), b - .04, { bv: 1.4, cv: .2 }); bloc(P, m, rect(-6, -5.4, 4.6, .2, .5), b + .03, { bv: 1.4, cv: .2 }); P.line(-1, -5, -1, -1, null, -.18); },
    pied(P, K, i, b) { bloc(P, 'A', rect(-5.4, -6.8, 6, -2.6, .5), b, { bv: 1.4, cv: .2 }); P.line(0, -6, 0, -3, null, -.2); bloc(P, 'B', rect(-6.4, -3, 7.4, 0, .5), b, { bv: 1.2, cv: .2 }); },
    dos(P, K) { bouffees(P, K, 'D', -8.6, -30, { r: 1.9, h: 17, dx: 7, n: 4, f: K.fx > .5 ? 2 : 1 }); const id = bloc(P, 'A', rect(-12, -28, -5, -8, 1), -.06); briques(P, -12, -28, -5, -8); P.begin().poly(rect(-13, -30, -4, -27, 1), { bevel: 1 }).commit('B', { bias: -.04 }); P.line(-11, -30, -6, -30, 'ink', .1); },
    corps(P, K) {
      const id = bloc(P, 'A', [[-12.6, -9.6], [-11.4, -11], [11.6, -11], [12.8, -9.6], [12.8, 6], [10.4, 10.8], [-11.4, 10.8], [-12.6, 9.4]], 0, { bv: 2, cv: .2 }); face(P, id, 'A', [[8, -11], [12.8, -11], [12.8, 10.8], [8, 10.8]], [.66, 0]); face(P, id, 'A', [[-12.6, -11], [12.8, -11], [12.8, -9], [-12.6, -9]], [0, -.8]); briques(P, -12.6, -11, 12.8, 10.8);
      for (const y of [-10.4, -3.2, 4]) P.begin().poly(rect(-13, y, -8.6 + (y === -3.2 ? 2 : 0), y + 3.2, .6), { bevel: 1 }).commit('B', { edge: 1 }); // chaînes d'angle
      // le foyer : porte de fonte, grille, braises
      const [x, y] = [-1, 1]; P.begin().poly([[x - 6, y + 7], [x - 6, y - 2], [x - 4, y - 5.4], [x, y - 6.6], [x + 4, y - 5.4], [x + 6, y - 2], [x + 6, y + 7]], { bevel: 1.4 }).commit('iron', { bias: -.02 }); P.begin().poly([[x - 4.2, y + 5.4], [x - 4.2, y - 1.6], [x - 2.6, y - 4], [x, y - 4.8], [x + 2.6, y - 4], [x + 4.2, y - 1.6], [x + 4.2, y + 5.4]], { bevel: 0 }).commit('ink', { edge: 0, bias: -.3 });
      P.begin(1).ball(x, y + 5, 4.4, 2.4 + K.fx * 2).lock(x - 2, y + 4, .6 - K.v * 2, -6 * K.feu, 3).lock(x + 1.6, y + 4, -.4 - K.v * 2, -7.6 * K.feu + K.w(2), 3.2).commit('G', { edge: 0, glow: K.feu * .8 }); boule(P, 'G', x + .4, y + 4.6, 2.4, 1.6, 0, { edge: 0, glow: .97 }); for (const q of [-2.2, .6, 3]) P.line(x + q, y - 4, x + q, y + 5, 'iron', .34); P.dot(x + 5, y + 1, 'gold', .9);
    },
    crane(P, K) {
      const id = bloc(P, 'A', rect(-7.6, -6, 7.6, 6.6, 1), .04, { bv: 1.6, cv: .2 }); face(P, id, 'A', [[4.8, -6], [7.6, -6], [7.6, 6.6], [4.8, 6.6]], [.66, 0], .03); briques(P, -7.6, -6, 7.6, 6.6, 1);
      const q = FEN[K.dort ? 'blink' : K.p.oeil] || FEN.open, cle = { c: ['B', .74], k: ['ink', .1], d: ['C', .5], g: ['G', .62], h: ['G', .92] }; K.oeil = [0, -.4]; RC.poser(P, q[0].split('|'), -3, -3.4, cle); RC.poser(P, q[1].split('|'), 3, -3.4, cle); K.levres(P, 'trait', 2.4, 4.6);
      if (K.g.casque < 0) { P.begin().poly([[4.4, -14.4], [10.6, -4], [4, -4]], { bevel: 1.4 }).commit('A', { bias: .1 }); const t = bloc(P, 'C', [[-6, -15], [5, -15], [8.4, -4.2], [-10.6, -4.2]], 0, { bv: 1.6 }); for (const [y, d] of [[-12.4, 0], [-9.6, 1.6], [-6.8, 0]]) { P.line(-7 - (y + 15) * .4, y + 1.8, 5.6 + (y + 15) * .3, y + 1.8, null, -.17); for (let u = -7 + d; u < 6; u += 3.2) P.line(u, y - .4, u, y + 1, null, -.17); } face(P, t, 'C', [[-6, -15], [5, -15], [5.4, -13.6], [-6.4, -13.6]], [0, -.86], .08); P.line(4.8, -15, 11, -4, 'B', .8); } // un pignon, un vrai toit
    },
  };

  // ------------------------------------------------------------------ la glace : il y a quelqu'un dedans
  F.glace = {
    H: 24, tete: [4, -14, 6.6], haut: [.4, -1.6], ep: [-12, -7], ep2: [11.4, -1], m: 'Al', sansCoude: 1,
    poing(P, m, b) { const q = bloc(P, m, [[-4.6, -3], [-1.4, -6.4], [2, -4.4], [6.6, -5], [5, -.4], [6.4, 3.4], [1, 5.2], [-4.2, 4]], b - .06, { bv: 2 }); face(P, q, m, [[-4.6, -3], [-1.4, -6.4], [2, -4.4], [6.6, -5], [1, -1]], [.1, -.8], b); face(P, q, m, [[5, -.4], [6.4, 3.4], [1, 5.2], [1, -1]], [.6, .3], b - .04); },
    epaule(P, m, b) { for (const [x, y] of [[-7.4, -8], [-1, -9.6]]) P.begin().poly([[-3, 2], [x, y], [2.4, -2]], { bevel: 1.4 }).commit(m, { bias: b - .1 }); epaule(P, m, b - .02); },
    pied(P, K, i, b) { const q = bloc(P, 'Al', [[-6, 0], [-4.6, -6.6], [2, -7.4], [7.4, -2.4], [8, 0]], b - .08, { bv: 1.8 }); face(P, q, 'Al', [[-4.6, -6.6], [2, -7.4], [7.4, -2.4], [0, -3.4]], [.2, -.8], b); },
    dos(P, K) { for (const [x, y, X, Y, l] of [[-9, -6, -17, -16, 3.4], [-5, -9, -9.6, -22, 3.6], [-11, 0, -18.6, -5, 3]]) { const s = K.w(4, .4); P.begin().poly([[x - l, y + 2], [X - s, Y], [x + l, y]], { bevel: 1.6 }).commit('Al', { bias: -.16 }); P.line(X + 1, Y + 3, x, y - 1, 'Al', .92); } },
    corps(P, K) {
      const id = bloc(P, 'Al', [[-13.6, -2], [-10.6, -10.4], [-2, -12.8], [8, -12], [13.6, -6], [12.6, 4], [7, 11], [-5, 11.4], [-11.6, 6]], -.1, { bv: 2 });
      face(P, id, 'Al', [[-13.6, -2], [-10.6, -10.4], [-2, -12.8], [-5, -7], [-9, 0]], [-.42, -.42], -.12); face(P, id, 'Al', [[-2, -12.8], [8, -12], [13.6, -6], [8, -6.4], [-5, -7]], [.16, -.72], -.04); face(P, id, 'Al', [[13.6, -6], [12.6, 4], [7, 11], [7, 5], [8, -6.4]], [.7, .1], -.14); face(P, id, 'Al', [[-11.6, 6], [-5, 11.4], [7, 11], [7, 5], [-6, 6]], [-.1, .62], -.02);
      sur(P, id, 'C', [[-7.6, 1], [-5, -7.4], [2, -8.6], [9, -6.6], [9.4, 3], [4, 6.6], [-4, 6.4]], -.12, { net: 1 }); P.path([[-7.6, 1], [-5, -7.4], [2, -8.6], [9, -6.6]], 'Al', .9); // la vitre : on voit au travers
      const q = sin(K.a * 2) > 0, u = K.w(2, .9), v = K.w(3, .7); RC.poser(P, q ? ['oo...dd.....', '.oo.dooooo..', '.oOOOOOOOOo.', '..OOdOOdwkOo', '.oOOdOOdOOO.', 'oo..obbbbo..', 'o....dd.....'] : ['o....dd.....', 'oo..dooooo..', '.oOOOOOOOOo.', '..OOdOOdwkOo', '.oOOdOOdOOO.', '.oo.obbbbo..', 'oo...dd.....'], -5 + u, -6.4 + v, { o: ['D', .6], O: ['D', .78], d: ['D', .36], b: ['B', .85], w: K.dort ? ['D', .78] : ['eyewhite', .95], k: ['ink', .1] }); // le locataire tourne en rond depuis l'hiver
      for (const [x, y] of [[8, 2], [7, -2]]) P.dot(x, y - (K.ph * 6 + x) % 5, 'eyewhite', .9); P.line(-5.4, 4, -4, 1.6, 'Al', .8); P.line(6.4, -4, 8, -6, 'Al', .8);
    },
    crane(P, K) {
      const s = K.w(3, .4) + K.v; for (const [x, X, Y, l] of [[-5, -10 - s, -12, 2.6], [3.6, 5.4 - s, -13, 2.4], [-1, -3.4 - s, -17, 3]]) if (K.g.casque < 0) { P.begin().poly([[x - l, -3], [X, Y], [x + l, -4]], { bevel: 1.6 }).commit('Al', { bias: -.1 }); P.line(X + 1, Y + 4, x + 1, -5, 'Al', .96); }
      for (const [x, l] of [[-2, 3.4], [.8, 5], [3.6, 3.4]]) P.begin().poly([[x - 1.8, 4], [x + 1.8, 4], [x + .2, 5 + l]], { bevel: 1 }).commit('Al', { bias: -.08 });
      const id = bloc(P, 'Al', [[-6.6, 2], [-7, -4], [-3, -7.6], [4, -7.4], [8, -2.4], [7.2, 4], [2, 7], [-3.4, 6.4]], -.22, { bv: 1.8 }); face(P, id, 'Al', [[-7, -4], [-3, -7.6], [4, -7.4], [8, -2.4], [2, -3.4]], [.1, -.8], -.02); face(P, id, 'Al', [[-6.6, 2], [-7, -4], [-1, -3.4], [-1.6, 5], [-3.4, 6.4]], [-.6, .1], 0);
      K.regard(P, 1.6, .2, { yeux: 'rond', e: 5, c: ['C', .5] }); K.levres(P, 'dents', 4, 4.4); P.line(-5, -2, -3.4, -5, 'Al', .97);
    },
  };

  // ------------------------------------------------------------------ le volcan : très calme. Il compte les jours
  const CHIFFRES = ['###|#.#|#.#|#.#|###', '.#.|##.|.#.|.#.|###', '##.|..#|.#.|#..|###', '###|..#|.##|..#|###', '#.#|#.#|###|..#|..#', '###|#..|##.|..#|##.', '.##|#..|###|#.#|###', '###|..#|.#.|.#.|.#.', '###|#.#|###|#.#|###', '###|#.#|###|..#|##.'];
  const lave = (P, K, pts, t = 0) => P.path(pts, 'G', clamp(K.feu * .9 + t, .1, .97));
  F.volcan = {
    H: 23, tete: [4, -13, 7], haut: [.4, -1], ep: [-11, -5], ep2: [11, -2],
    poing(P, m, b) { poing(P, m, b); P.path([[-3, -3], [-1, 0], [-3, 3]], 'G', .7 + b); P.dot(0, 0, 'G', .5 + b); }, epaule(P, m, b) { epaule(P, m, b); P.path([[-3, 3], [-1, 0], [2, 1], [3, -2]], 'G', .66 + b); },
    corps(P, K) {
      const id = bloc(P, 'A', [[-13.6, 2], [-12.6, -7], [-6, -12], [6, -12], [12.6, -6], [13.6, 3], [8, 11], [-7, 11]], 0, { bv: 2.4, tex: grain(.08) }); face(P, id, 'A', [[-12.6, -7], [-6, -12], [6, -12], [12.6, -6], [4, -7.6], [-5, -7.6]], [0, -.84]); face(P, id, 'A', [[12.6, -6], [13.6, 3], [8, 11], [6, 5], [7, -6]], [.72, .1]);
      for (const l of [[[-13, -2], [-9, -4], [-8, -8], [-5, -11]], [[-9, -4], [-7, 1], [-10, 6]], [[13, 0], [9, 2], [8, 7], [4, 11]], [[9, 2], [7, -3], [9, -8]], [[-7, 1], [-3, 9], [-4, 11]]]) lave(P, K, l, l[0][0] < 0 ? -.1 : 0);
      if (K.fer) return; this.ardoise(P, K);
    },
    plaque(P, K) { if (K.fer) { RC.plaque(P, K.g, [[-9.4, 5], [0, 3.4], [9.6, 5], [8, 10.8], [-7, 11.4]], { bv: 2.2 }); this.ardoise(P, K); } },
    ardoise(P, K) { P.line(-7, -10, -6, -5, 'leather', .5); P.line(8, -10, 6.4, -5, 'leather', .5); RC.dans(P, xf(0, -5, K.w(2, .05) - K.v * .16), () => { bloc(P, 'wood', rect(-8.4, 0, 8.4, 9.4, .6), .1, { bv: 1 }); P.begin().poly(rect(-7, 1.4, 7, 8, 0), { bevel: 0 }).commit('chardark', { edge: 0 }); [...String(K.o.jours || 412)].forEach((c, i) => RC.poser(P, CHIFFRES[c].split('|'), -5.6 + i * 4, 2, { '#': ['eyewhite', .8] })); }); },
    crane(P, K) {
      const f = K.fx, act = K.p.oeil === 'angry' || f > .4; if (K.g.casque < 0) bouffees(P, K, 'D', .6, -10, { r: 1.8 + f, h: 15 + 5 * f, dx: 5, n: act ? 4 : 3, f: act ? 2 : 1 });
      const id = bloc(P, 'A', [[-10.4, 5], [-7.4, -1.6], [-4.8, -8], [-2, -9.6], [3.4, -9.8], [6, -8], [8.4, -1.4], [11, 5.4], [6, 8], [-6, 7.6]], .03, { bv: 2.4, tex: grain(.09) }); face(P, id, 'A', [[6, -8], [8.4, -1.4], [11, 5.4], [6, 8], [5, 0], [3.4, -8]], [.68, .06]); face(P, id, 'A', [[-10.4, 5], [-6, 7.6], [6, 8], [11, 5.4], [5, 4.4], [-5, 4.4]], [0, .5], .04);
      boule(P, 'G', .6, -9, 4.6, 1.8, 0, { edge: 0, glow: .95 }); P.begin(.8).lock(-2.4, -9.4, -2.2, 8 + K.w(1, .8), 3).lock(1, -9, .2, 5 + K.w(2, .8), 2.6).lock(4, -9.4, 3, 9 + K.w(3, .8), 2.8).commit('G', { edge: 0, glow: K.feu + .06 }); if (K.g.casque < 0) for (let i = 0; i < (act ? 5 : 2); i++) { const u = (K.ph * 2 + i * .37) % 1, x = .6 + (i - 2) * 4 * u, y = -10 - (12 + 6 * f) * sin(u * PI * .8); P.dot(x, y, 'G', .95 - u * .5); P.dot(x, y + 1, 'G', .6 - u * .3); }
      K.regard(P, 1.4, 1.6, { yeux: 'piFente', e: 6 }); K.levres(P, 'trait', 4.6, 6.4);
    },
  };

  // ------------------------------------------------------------------ la géode : grise dehors
  /* un cristal à deux facettes, de la base (x, y) à la pointe (X, Y) */
  function cristal(P, m, x, y, X, Y, l, b = 0) { const d = hypot(X - x, Y - y) || 1, u = -(Y - y) / d * l, v = (X - x) / d * l, q = .74, a = [lerp(x, X, q), lerp(y, Y, q)], s = u + v * .2 < 0 ? -1 : 1; P.begin().poly([[x - u * s, y - v * s], [a[0] - u * s, a[1] - v * s], [X, Y], [x, y]], { flat: [-.5, -.1] }).commit(m, { bias: b }); P.begin().poly([[x, y], [X, Y], [a[0] + u * s, a[1] + v * s], [x + u * s, y + v * s]], { flat: [.42, -.5] }).commit(m, { edge: 0, bias: b }); }
  F.geode = {
    H: 23, tete: [5.4, -11.4, 6.8], ep: [-11.6, -5], ep2: [11, -1],
    poing(P, m, b) { P.begin().ball(0, 0, 5, 4.7).commit(m, { bias: b, tex: grain(.12) }); for (const [y, l] of [[-3, 6.6], [0, 7.6], [3, 6.4]]) cristal(P, 'Bl', 3.4, y, l, y - 1, 1.5, b); }, epaule(P, m, b) { P.begin().ball(0, 0, 5.4, 5).commit(m, { bias: b, tex: grain(.12) }); P.dot(-2, 1, null, -.2); P.dot(1, -2, null, -.16); },
    pied(P, K, i, b) { P.begin(1).ball(0, -3.4, 5.6, 3.6).ball(3, -2.2, 4, 2.2).commit('A', { bias: b, tex: grain(.12) }); },
    dos(P, K) { const s = K.w(4, .4); for (const [x, y, X, Y, l, b] of [[-9, -2, -20 - s, -11, 2.8, -.12], [-3, -8, -4 - s, -25, 3, -.1], [-9, -5, -16 - s, -19, 3, -.02], [-6, -7, -10.4 - s, -28, 3.6, .04]]) cristal(P, 'Bl', x, y, X, Y, l, b); },
    corps(P, K) {
      const id = lisse(P, 'A', [[-14, 1], [-12, -8], [-4, -12.6], [6, -12], [13, -6], [14, 3], [8, 11], [-6, 11.4]], 0, { tex: grain(.16) }); for (const [x, y] of [[-11, -5], [11, 5], [-10, 7], [10, -6]]) { P.dot(x, y, null, -.2); P.dot(x + 1, y, null, -.14); P.dot(x, y + 1, null, .12); }
      const x = 1, y = .4, tour = (r) => [-3, -1.9, -.9, 0, .9, 1.9].map((u, i) => [x + cos(u) * r * (1 + (i & 1) * .08), y + sin(u) * r * .92]); P.begin().poly(tour(8.6), { bevel: 0 }).commit('A', { only: [id], bias: .2 }); P.begin().poly(tour(7.4), { bevel: 0 }).commit('B', { only: [id], bias: -.44 }); // la cassure, puis le creux
      boule(P, 'G', x, y, 3.4, 3.2, 0, { edge: 0, glow: K.feu * .72 }); for (let i = 0; i < 9; i++) { const u = i / 9 * TAU + .2, r = i & 1 ? 2.8 : 4.6 - K.fx * 1.4; cristal(P, 'Bl', x + cos(u) * 7.6, y + sin(u) * 7, x + cos(u + .12) * r, y + sin(u + .12) * r, 1.8, sin(u) > 0 ? .08 : -.12); } P.dot(x, y, 'G', .98); P.dot(x + 1, y, 'G', .9); P.dot(x, y + 1, 'G', .9);
    },
    crane(P, K) {
      if (K.g.casque < 0) for (const [x, X, Y, l, b] of [[-4, -7, -13, 2.4, -.08], [4.4, 7, -13, 2.4, .02], [-1, -2, -17, 2.8, 0], [2, 2.6, -14.6, 2.6, .06]]) cristal(P, 'Bl', x, -4, X - K.v, Y, l, b);
      const id = lisse(P, 'A', [[-7.4, 1], [-7, -4.6], [-3, -6], [3, -6.4], [7.4, -4.4], [7.8, 1.6], [4, 6.4], [-3, 6.6]], .05, { tex: grain(.14) }); P.path([[-7, -5], [-3, -6], [3, -6.4], [7, -5]], 'A', .92); K.regard(P, 1.4, -.2, { yeux: 'grand', e: 5, c: ['B', .6] }); K.levres(P, 'sourire', 4, 4); P.dot(-1.6, 2.4, 'D', .7); P.dot(-.6, 2.4, 'D', .7); P.dot(7, 2.4, 'D', .6);
    },
  };

  // ------------------------------------------------------------------ le bonhomme de neige : il est venu pour l'été
  /* un bras de bois et sa moufle */
  function brasBranche(P, K, S, H, loin) {
    const b = loin ? -.16 : 0, k = ik(S[0], S[1], H[0], H[1], loin ? 8 : 13, loin ? 8 : 16, loin ? -1 : 1), t = K.w(3, .6); P.begin(.5).limb(S[0], S[1], 1.5, k.x, k.y, 1.3).limb(k.x, k.y, 1.3, k.ex, k.ey, 1.1).limb(k.x, k.y, .9, k.x + (loin ? 4 : -4), k.y + 1 + t, .5).commit('wood', { bias: b + .12, shadow: [1, 1, .14] });
    P.use(xf(H[0], H[1], clamp(K.p[loin ? 'wb' : 'wa'] * .3, -.6, .4))); P.begin(.8).ball(0, 0, 3.8, 3.4).ball(1.6, -2.8, 1.5, 1.7).commit('C', { bias: b }); P.begin().poly(rect(-5, -2.6, -2.6, 2.6, .6), { bevel: 1 }).commit('B', { bias: b }); P.use(null);
  }
  F.neige = {
    H: 26, tete: [1.6, -13.4, 7.6], ep: [-7, -4], ep2: [7, -4], main: [23.4, -1], bras: brasBranche,
    jambes(P, K) { // la grosse boule : elle saute, s'écrase, et sème un peu de neige
      const saut = min(0, K.p.y) - abs(sin(K.p.m * TAU)) * 3 * K.p.ma * (K.p.y > -3 ? 1 : 0), s = K.e, H = 11 * s; for (const [x, r] of [[-12, 2.4], [11, 3], [-6, 2]]) if (saut > -2) boule(P, 'A', x, -r * .4, r * 1.6, r, -.14);
      const id = boule(P, 'A', K.p.x * .4, -H + saut, 13 / sqrt(s), H, 0, { tex: grain(.05) }); for (const [x, y] of [[-6, -6], [5, -13], [-2, -3], [8, -7]]) { P.dot(x, y + saut, null, -.12); P.dot(x + 1, y + saut, null, -.12); }
    },
    corps(P, K) {
      boule(P, 'A', 0, 0, 10, 9.4, 0, { shadow: [0, 2, .2] }); const [x, y] = [1, -1.6], t = clamp(4 + K.fx * 5 + K.p.ma * 2 - (K.dort ? 2 : 0), 1, 8); // le thermomètre, planté là pour savoir
      P.begin().limb(x, y - 6.4, 1.8, x, y + 4, 1.8).commit('eyewhite', { bias: .3 }); boule(P, 'scarf', x, y + 4.4, 2.2, 2.2, .12, { edge: 1 }); P.line(x - .4, y + 3, x - .4, y + 3 - t, 'scarf', .6); for (const u of [-5, -3, -1, 1]) P.dot(x + 1, y + u, 'ink', .4);
    },
    plaque(P, K) {
      RC.plaque(P, K.g, [[-10, -4.6], [-5.6, -8.4], [-2.6, -8.6], [-2.6, 4], [3.8, 4], [3.8, -8.6], [6.6, -8], [10.2, -4.4], [10, 5], [-9.8, 5]], { bv: 2 }); // ouverte sur le thermomètre
      const u = K.w(2, .5), y = 8.4 + u, tr = (m, d) => { const L = []; for (let i = 0; i <= 10; i++) { const q = i / 10 * PI; L.push([-cos(q) * 13.6, y + sin(q) * 3.6]); } for (let i = 0; i < 10; i++) { P.begin().limb(L[i][0], L[i][1], 3.2, L[i + 1][0], L[i + 1][1], 3.2).commit((i >> 1) & 1 ? 'B' : 'C', { edge: i ? 0 : 2, shadow: [0, 1, .2] }); } }; tr(); // la bouée
      RC.dans(P, xf(14.6, y, K.w(3, .06) - K.v * .1), () => { P.begin(1.4).limb(-1, 1, 3, 1.2, -2, 2.6).ball(2, -5.6, 3.8, 3.4).commit('D'); P.begin().poly([[5, -6.6], [9.4, -5], [9, -3.4], [5, -3.4]], { bevel: 1 }).commit('D', { bias: -.24 }); K.dort ? P.line(2, -6.4, 3.6, -6.4, 'ink', .1) : RC.poser(P, ['wk', 'kk'], 2, -7.4); });
    },
    crane(P, K) {
      boule(P, 'A', 0, 0, 7.8, 7.4, .03); K.oeil = [2, -1.6]; if (K.o.lunettes) { const y = K.p.oeil === 'wide' || K.p.oeil === 'hurt' ? -4.4 : -.6; P.line(-7, y - 2, 1, y - 1, 'ink', .1); RC.poser(P, ['kkkkkkkkk', 'kbwkkkbwk', 'kkkk.kkkk', '.kk...kk.'], -.6, y - 2, { k: ['ink', .1], b: ['cloth', .4], w: ['cloth', .95] }); if (y < -2) K.regard(P, 2.2, .2, { yeux: 'point', e: 5 }); else if (K.p.oeil === 'angry') RC.poser(P, ['kk.....k', '..kk.kk.'], -.4, y - 4.6); } else K.regard(P, 2, -1.6, { yeux: 'perle', e: 5 });
      P.begin().poly([[4.4, .4], [12.6, 2.4 + K.w(2, .4)], [4.4, 4]], { bevel: 1.2 }).commit('D', { shadow: [0, 1, .16] }); P.dot(7, 1.8, 'D', .4); P.dot(9, 2.2, 'D', .4); // la carotte
      const b = K.p.bouche; K.bec = [4, 4.6]; if (b === 'yell') K.levres(P, 'sourire', 3, 4.8); else for (const [x, y] of b === 'sad' || K.p.oeil === 'hurt' ? [[-1, 5.4], [1, 4.4], [3, 4.4], [5, 5.4]] : [[-1.6, 3.6], [0, 4.8], [2, 5.4], [4, 5.2], [5.6, 4]]) P.dot(x, y, 'ink', .2);
    },
  };

  // ------------------------------------------------------------------ la statue : elle se déplace avec son socle, il est à son nom
  function brasMarbre(P, K, S, H, loin) { const k = RC.bras(P, 'A', S, H, 3, { sens: 1, l: 10, main: 3.4, bias: -.02 }); if (K.fer) { P.use(xf(H[0], H[1], atan2(H[1] - k.y, H[0] - k.x))); P.begin().poly([[-10, -4], [-3, -3.6], [-3, 3.6], [-10, 4.2]], { bevel: 2, curve: .5 }).commit(K.fer); P.line(-4.4, -3, -4.4, 3, K.fer, .9); P.use(null); } }
  F.statue = {
    H: 28, tete: [1.4, -13, 6.6], ep: [-9, -4], sb: [8, -3.4], ep2: [8, -4], main: [9.4, 13], bras: brasMarbre, manchot: 1, froid: 1,
    jambes(P, K) { // le socle : il sautille d'un coin sur l'autre
      const u = sin(K.p.m * TAU), saut = min(0, K.p.y) * .8 - abs(u) * 2.6 * K.p.ma; P.use(xf(K.p.x * .4, saut, u * .09 * K.p.ma)); K.S = xf(K.p.x * .4, saut, u * .09 * K.p.ma);
      const id = bloc(P, 'B', rect(-12, -9, 12, 0, 1), 0, { bv: 1.6, cv: .1 }); P.line(-11, -2.6, 11, -2.6, null, -.2); P.line(-11, -1.6, 11, -1.6, null, .12); bloc(P, 'B', rect(-10.4, -11, 10.4, -8, .8), .06, { bv: 1 }); P.begin().poly(rect(-6, -7.4, 6, -3.4, .4), { bevel: .8 }).commit('gold', { bias: -.1 }); for (const [x, l] of [[-4.4, 2], [-1.4, 3], [2.6, 1.6]]) P.line(x, -5.4, x + l, -5.4, 'gold', .1); P.line(4.6, -6.4, 4.6, -4.4, 'gold', .1);
    },
    corps(P, K) {
      // une gaine qui s'évase, puis le torse et son drapé
      P.begin(.6).poly([[-7, 17.6], [-9.4, 2], [-8.4, -6], [-4, -8.6], [6, -8.6], [9.6, -5.4], [9.4, 2], [7, 17.6]], { bevel: 3.4, curve: .6 }).commit('A'); const id = P.order;
      sur(P, id, 'A', [[-9.6, 6], [10, 1], [9, 18], [-8, 18]], -.05, { net: 1 }); for (const [x, X, t] of [[-6, -5, -.22], [-3, -2.6, .12], [-1, -.6, -.2], [2, 1.8, .12], [4, 3.4, -.24], [7, 5.6, -.14]]) P.line(x, 5 - x * .24, X, 17, null, t);
      const d = lisse(P, 'A', [[-9.4, -7], [-4, -7.4], [3, -1], [10, 3], [10, 7], [2, 6], [-6, 2], [-9.8, -2]], .1, { bv: 2.4 }); for (const q of [[[-8, -5], [-1, .6], [8, 5]], [[-9, -3], [-2, 3], [6, 6]]]) P.path(q, null, -.18); if (K.o.or) P.path([[-4, -7.4], [3, -1], [10, 3]], 'gold', .7);
      fente(P, [[-4, 9], [-1, 11], [-2, 14]]);
      if (!K.fer) { P.begin().limb(-8.4, -4.4, 4, -10.6, 1.4, 3.6).commit('A', { bias: .04, shadow: [1, 1, .2] }); P.begin().ball(-11, 2.6, 3.4, 2, .3).commit('A', { bias: .2, edge: 1 }); P.begin().ball(-11, 2.8, 2, 1, .3).commit('A', { bias: -.2, edge: 0 }); } // le bras perdu
    },
    plaque(P, K) { RC.plaque(P, K.g, [[-9, -6.4], [-3, -8.8], [5.4, -8.8], [9.6, -5.6], [9, 3], [4, 7.4], [-4, 7.4], [-9.4, 2]], { bv: 3, filet: [[-6, -3], [0, 2], [6.6, -4]] }); },
    crane(P, K) {
      const c = K.g.casque < 0; P.begin().limb(-1, 4, 3.6, -1.6, 9, 4.2).commit('A', { bias: -.14 }); P.begin(1).ball(0, -.6, 6.8, 6.6).ball(2.6, 2.6, 4.6, 4).commit('A', { bias: .04 });
      P.begin(1.2).ball(-3.4, 3.4, 3, 3.6).ball(-.6, 6.4, 3, 3).ball(2.6, 8, 3.2, 3).ball(5.6, 6.6, 2.6, 2.4).commit('A', { bias: -.06, edge: 1 }); for (const [x, y] of [[-4, 4], [-1.4, 6], [1, 8.6], [3.6, 7], [5.6, 7.4], [-1, 9], [3, 10]]) { P.dot(x, y, null, -.24); P.dot(x + 1, y, null, -.24); P.dot(x + 1, y - 1, null, .1); } // la barbe, en boucles taillées
      if (c) { P.begin(1).ball(-5.4, -1, 3, 4).ball(-4, -5.4, 3.6, 3).ball(1, -6.6, 4.6, 2.4).commit('A', { bias: -.08, edge: 1 }); for (const [x, y] of [[-6, 0], [-5.6, -3], [-3.4, -6], [-.6, -7], [2.6, -7]]) { P.dot(x, y, null, -.24); P.dot(x + 1, y, null, -.2); } }
      P.begin().poly([[5, -2], [8, 1.4], [7.4, 2.6], [4.8, 2.8]], { bevel: 1 }).commit('A', { bias: .08, edge: 1 }); K.regard(P, 2, -.6, { yeux: 'piMarbre', e: 5, s: ['A', .2] }); K.levres(P, 'trait', 4.6, 4.6);
      if (c) for (const [x, y, u] of [[-6, -1.6, -2.4], [-5, -4.6, -1.9], [-2.4, -6.6, -1.3], [1, -7.4, -.9]]) { P.begin().lock(x, y, cos(u) * 5.4, sin(u) * 5.4, 2.8, .8).commit('C', { edge: 1, bias: -.06 }); P.begin().lock(x + .6, y + .6, cos(u + .8) * 4.6, sin(u + .8) * 4.6, 2.4, -.6).commit('C', { edge: 1, bias: .1 }); }
      // le pigeon : il était là avant le bras
      const vol = K.p.oeil === 'happy' || K.fx > .5, y = (c ? -9.4 : -16.4) - (vol ? 3 + 2 * sin(K.a * 2) : 0), q = K.ph * 4 % 2 | 0; RC.poser(P, vol ? [q ? 'ww....gk.' : '.......gk', q ? '.www..ggo' : '......ggo', '..wwaacg.', q ? '.dabbbbg.' : 'dwwwbbbg.', q ? 'dd.bbbb..' : 'dw.bbbb..'] : [q ? '......gk.' : '.....gk..', q ? '.....gggo' : '....gggo.', '..waaccg.', 'dwaaabbb.', 'dd.bbbb..', '....p.p..'], -5, y - 5, { g: ['ash', .62], c: ['j3', .55], k: ['ink', .1], o: ['gold', .75], a: ['ash', .5], b: ['ashlight', .6], d: ['ash', .3], p: ['scar', .7], w: ['ash', .82] });
    },
  };

  // ------------------------------------------------------------------ les galets : ne pas souffler
  const galet = (P, m, x, y, rx, ry, a, b, veine) => { P.begin().ball(x, y, rx, ry, a).commit(m, { bias: b, shadow: [0, 1, .2], tex: grain(.07, 1) }); if (veine) { const n = [P.order]; P.begin().poly([[x - rx, y + 1 + a * -rx], [x + rx, y - 1.4 + a * rx], [x + rx, y + .2 + a * rx], [x - rx, y + 2.4 + a * -rx]], { bevel: 0 }).commit('B', { only: n, bias: b + .14 }); } };
  const mainGalet = (P, K, S, H, loin) => { const u = K.w(loin ? 5 : 3, .6); if (K.fer && !loin) { P.use(xf(H[0] - 6, H[1] + 1 + u, .1)); P.begin().poly(spline([[-4, -3], [2, -4.4], [4, 0], [2, 4.4], [-4, 3]], true, 3), { bevel: 2, curve: .5 }).commit(K.fer); P.use(null); } else if (!loin) galet(P, 'D', H[0] - 6.6, H[1] + 1 + u, 2.6, 2.2, .2, -.08); galet(P, loin ? 'A' : 'C', H[0], H[1], 4.4, 3.8, .2, loin ? -.16 : .02); };
  F.galets = {
    H: 17, tete: [1.6, -15.6, 7.4], haut: [0, -2.6], ep: [-9, -4], ep2: [10, -2], main: [24.4, 9], bras: mainGalet, froid: 1,
    jambes(P, K) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 5, 3); galet(P, i ? 'B' : 'D', (i ? 6.4 : -6) + dx + K.p.x * .5, -3 + dy + min(0, K.p.y) * .4, 5.4, 3.2, 0, i ? -.14 : 0); } },
    corps(P, K) { // chaque pierre glisse un peu plus que celle du dessous, et rien ne tombe
      const q = (i, r) => K.w(i, .5 + i * .3) - K.v * i * r; galet(P, 'A', q(0, 0), 6.4, 13, 5.6, K.w(1, .02), 0, 1); galet(P, 'C', 1 + q(1, .5), -2.6, 10.6, 4.6, K.w(2, .04) - K.v * .06, .02); const y = -9.8, x = -1 + q(2, .7); if (K.g.armure < 0) galet(P, 'D', x, y, 9, 3.6, K.w(3, .05) - K.v * .09, 0);
    },
    plaque(P, K) { const x = -1 + K.w(2, 1.1) - K.v * 1.4, y = -9.8; P.use(mul(xf(K.p.x - K.p.v * .6, K.p.y - 17 * K.e, K.p.lean), xf(x, y, K.w(3, .05)))); RC.plaque(P, K.g, [[-10.4, -2.6], [-4, -4.4], [4, -4.4], [10.4, -2.6], [10.6, 1.6], [4, 4], [-4, 4], [-10.6, 1.6]], { bv: 2.6, filet: [[-7, 0], [0, 1.4], [7, 0]] }); RC.plaque(P, K.g, [[-12, 14], [0, 16], [13, 13.4], [12.4, 18], [0, 20.4], [-11.6, 18.6]], { bv: 2.2 }); },
    crane(P, K) {
      galet(P, 'A', 0, 0, 8.8, 6.2, K.w(4, .04), .05); K.regard(P, 1.4, -.8, { yeux: 'piZen', e: 5.2 }); K.levres(P, 'trait', 4, 2.8); P.dot(-2, 1.6, 'G', .5); P.dot(7.4, 1.6, 'G', .5);
      if (K.g.casque < 0) { const q = K.w(5, 1.4) - K.v * 3; galet(P, 'C', -.6 + q * .6, -8.6, 5, 2.4, K.w(5, .08), 0); galet(P, 'B', .6 + q, -12.8, 3, 1.8, K.w(5, .12), .04); galet(P, 'D', -.4 + q * 1.4, -16, 1.7, 1.3, 0, .06); }
    },
  };

  // ------------------------------------------------------------------ le château de sable : le concierge est un crabe
  const creneaux = (P, x0, x1, y, h, b, n = 3) => { const l = (x1 - x0) / (n * 2 - 1); for (let i = 0; i < n; i++) bloc(P, 'A', rect(x0 + i * 2 * l, y - h, x0 + (i * 2 + 1) * l, y + 1, .5), b, { bv: 1, sh: [0, 0, 0], tex: grain(.2, 1) }); };
  const tour = (P, K, x, y, l, h, b) => { bloc(P, 'A', [[x - l, y - h], [x + l, y - h], [x + l * 1.2, y], [x - l * 1.2, y]], b, { bv: 2, cv: .6, tex: grain(.2, 1) }); creneaux(P, x - l - .8, x + l + .8, y - h, 3, b + .04); P.line(x - l, y - h + 1.6, x + l, y - h + 1.6, null, -.14); };
  F.chateau = {
    H: 19, tete: [2, -15, 7], ep: [-11, -8], ep2: [11.6, -5], main: [25.4, 15.6], froid: 1, court: 1, sansCoude: 1,
    poing: (P, m, b) => { bloc(P, m, [[-3.6, -4.6], [3.6, -4.6], [5, 3.6], [4, 4.8], [-4, 4.8], [-5, 3.6]], b, { bv: 1.6, cv: .5, tex: grain(.2, 1) }); for (const x of [-1.6, 1.2]) P.line(x, -4, x * 1.3, 4, null, -.13); }, // un pâté, moulé au seau
    epaule: (P, m, b) => { tour(P, 0, 0, 5, 4.6, 9, b); },
    jambes(P, K) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 6, 3.6), X = (i ? 6.4 : -6) + dx + K.p.x * .5; P.begin(1).ball(X, -2.6 + dy + min(0, K.p.y) * .5, 6.6, 3.8).ball(X + 3, -1.4 + dy + min(0, K.p.y) * .5, 4, 2).commit('A', { bias: i ? -.2 : -.08, tex: grain(.2, 1) }); } },
    dos(P, K) { tour(P, K, -7, -8, 4, 14, -.14); },
    corps(P, K) {
      const id = bloc(P, 'A', [[-12, -9], [12, -9], [14.6, 9], [12, 11], [-12.6, 11], [-14.6, 9]], 0, { bv: 2.6, cv: .5, tex: grain(.2, 1) }); creneaux(P, -13, 13, -9, 3.4, .05, 5); sur(P, id, 'A', [[-15, 6.4], [-6, 5], [4, 6.6], [15, 5], [15, 12], [-15, 12]], -.17); // la marée est déjà passée par là
      P.begin().poly([[-8, 11], [-8, 0], [-5.4, -4.4], [-1, -6], [3.4, -4.4], [6, 0], [6, 11]], { bevel: 1.2 }).commit('A', { bias: .12, edge: 1 }); P.begin().poly([[-6.4, 11], [-6.4, .6], [-4.4, -3], [-1, -4.2], [2.4, -3], [4.4, .6], [4.4, 11]], { bevel: 0 }).commit('ink', { edge: 0, bias: -.3 });
      const u = K.dort ? 1 : -max(0, K.w(2, 1.2)), pince = K.p.oeil === 'angry' || K.p.oeil === 'happy'; RC.poser(P, K.dort ? ['.........', '.........', '.rr...rr.', 'rrRRRRRrr', 'rrrRRRrrr', '..rrrrr..', '.d.d.d.d.'] : pince ? ['r.w...w.r', 'rrk...krr', '.rr...rr.', '.rRRRRRr.', '..RRRRR..', '..rrrrr..', '.d.d.d.d.'] : ['..w...w..', '..k...k..', 'r.r...r.r', 'rrRRRRRrr', '.rRRRRRr.', '..rrrrr..', '.d.d.d.d.'], -5.6, 2 + u, { r: ['D', .6], R: ['D', .82], d: ['D', .4], w: ['eyewhite', .95], k: ['eyewhite', .3] }); // le concierge
      RC.poser(P, ['.ww.', 'wvwv', '.wv.'], 8, 0, { w: ['B', .9], v: ['B', .5] }); RC.poser(P, ['.v.', 'vwv', '.v.'], -11, 2, { w: ['C', .9], v: ['C', .6] });
    },
    crane(P, K) {
      const id = bloc(P, 'A', [[-7, -6], [7.4, -6], [8.4, 7], [-8, 7]], .04, { bv: 2.2, cv: .6, tex: grain(.2, 1) }); if (K.g.casque < 0) { creneaux(P, -8.4, 8.8, -6, 3.6, .08); // le drapeau : un cure-dent et une promesse
        P.line(-1, -8, -1, -20, 'wood', .8); const v = K.v * .8, o = (x) => sin(K.a * 2 - x * .5) * (.4 + x * .1); P.begin().poly([[-1, -20], [-5 - v, -19 + o(4)], [-11 - v, -17 + o(9)], [-5 - v, -15 + o(4)], [-1, -13.6]], { bevel: 1 }).commit('C'); P.dot(-4, -17, 'eyewhite', .9); }
      K.regard(P, 1.6, 0, { yeux: 'piFente', e: 5.4 }); K.levres(P, 'trait', 4, 4.8);
    },
  };

  // ------------------------------------------------------------------ le service à thé : cassé quatorze fois, recollé quinze
  const or = (P, ...L) => { for (const l of L) { P.path(l.map((q) => [q[0], q[1] + 1]), null, -.14); P.path(l, 'gold', .84); } };
  function brasTasse(P, K, S, H, loin) {
    const b = loin ? -.15 : 0; RC.bras(P, 'A', S, H, 2.2, { sens: loin ? -1 : 1, l: loin ? 7 : 12, main: 0, bias: b }); const k = ik(S[0], S[1], H[0], H[1], 12, 12, loin ? -1 : 1), a = atan2(H[1] - k.y, H[0] - k.x); P.use(xf(H[0], H[1], a));
    const m = K.fer && !loin ? K.fer : 'Al'; P.begin().poly([[-9, -1.8], [-4, -4.4], [-3, -4.4], [-3, 4.4], [-4, 4.4], [-9, 1.8]], { bevel: 2, curve: .6 }).commit(m, { bias: b }); if (m === 'Al') P.line(-4.4, -3.6, -4.4, 3.6, 'B', .5); P.begin().ball(0, 0, 3.6, 3.4).commit('Al', { bias: b + .03 }); P.use(null);
  }
  F.service = {
    H: 21, tete: [2.6, -16, 7.4], ep: [-10.4, -5], ep2: [10.4, -4], main: [24.6, 14], bras: brasTasse,
    jambes(P, K) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 6, 4), X = (i ? 5.4 : -5) + dx + K.p.x * .5, Y = dy + min(0, K.p.y) * .5, b = i ? -.16 : 0; P.use(xf(X, Y)); P.begin().poly(spline([[-2, -9], [2, -9], [1.6, -5], [5.6, -1], [5.6, 0], [-5, 0], [-5, -1], [-1.6, -5]], true, 3), { bevel: 2, curve: .4 }).commit('Al', { bias: b }); P.line(-4, -1.4, 4.6, -1.4, 'B', .5 + b); } P.use(null); }, // deux coquetiers
    corps(P, K) {
      const id = lisse(P, 'Al', [[-9, -9.4], [0, -10], [9, -9.4], [13, -3], [12, 4], [6, 10.6], [-6, 10.6], [-12, 4], [-13, -3]], 0, { bv: 4 }); P.path([[-12.4, -5], [-6, -4], [0, -3.8], [6, -4], [12.4, -5]], 'B', .5); P.path([[-12.8, -4], [-6, -3], [0, -2.8], [6, -3], [12.8, -4]], 'B', .75);
      for (const [x, y] of [[-1, 2.4], [8.6, 1.6]]) { for (const [u, v] of [[0, -2], [2, 0], [0, 2], [-2, 0]]) { P.dot(x + u, y + v, 'B', .5); P.dot(x + u * .5, y + v * .5, 'B', .66); } P.dot(x, y, 'gold', .9); } P.path([[-6, 5], [-4, 6.4], [-1, 6], [2, 7], [5, 5.6], [8, 5.4]], 'B', .6);
      or(P, [[-10, -7], [-6, -2], [-7, 3], [-2, 7], [-3, 10]], [[-6, -2], [-1, -1], [2, -6], [1, -9.6]], [[-1, -1], [4, 3], [3, 8]], [[13, 0], [9, -1], [4, 3]]);
    },
    plaque(P, K) { RC.plaque(P, K.g, [[-11, 5], [0, 7], [11.4, 4.6], [9, 9], [5.6, 11.4], [-5.6, 11.4], [-9, 9]], { bv: 2.2 }); },
    crane(P, K) { // une théière : le bec pour nez, l'anse pour chignon, le couvercle saute quand elle bout
      const bout = K.p.oeil === 'angry' || K.fx > .3, c = K.g.casque < 0, x = K.w(2, .4); P.path(spline([[-7, -4], [-12, -5.6], [-14, -1], [-11.4, 3.4], [-7, 3.4]], false, 4), 'A', .5); P.path(spline([[-7, -3], [-11.4, -4.4], [-13, -1], [-10.8, 2.4], [-7, 2.4]], false, 4), 'A', .8); P.path(spline([[-7, -5], [-12.6, -6.6], [-15, -1], [-12, 4.4], [-7, 4.4]], false, 4), 'gold', .7);
      P.begin(.8).poly(spline([[4, 4], [9, 3], [12, -2], [14, -5.6], [16.4, -5.4], [15.6, -2], [12.4, 4], [6, 7.4]], true, 3), { bevel: 2, curve: .4 }).commit('Al', { bias: .02 }); P.line(14, -5.6, 16, -5.6, 'gold', .9); if (bout || K.ph > .5) bouffees(P, K, 'A', 16.4, -8, { r: bout ? 1.8 : 1.1, h: 13, dx: -2, n: bout ? 4 : 2, f: bout ? 2 : 1 });
      P.begin(1).ball(0, 1.4, 9.6, 7).ball(0, -2, 7.4, 5).commit('Al', { bias: .02 }); P.path([[9.6, 4], [12.4, 5]], 'B', .55); P.path([[11, 1.6], [13.6, 2.6]], 'B', .55); if (c) { const u = bout ? -2.6 - abs(sin(K.a * 4)) * 2.4 : 0; RC.dans(P, xf(x * .4, u, bout ? sin(K.a * 4) * .12 : 0), () => { P.begin().poly(spline([[-6.6, -5], [-4, -8], [0, -9], [4, -8], [6.6, -5], [0, -4]], true, 3), { bevel: 2, curve: .6 }).commit('Al', { bias: .04 }); P.path([[-6, -5], [0, -4.4], [6, -5]], 'B', .5); boule(P, 'gold', 0, -10.4, 1.9, 1.8, 0); }); }
      K.regard(P, 1.6, -.6, { yeux: 'piCils', e: 5, c: ['B', .5] }); for (const [u, v] of [[-2, 2.2], [-1, 2.2], [7.4, 2], [8, 2]]) P.dot(u, v, 'D', .66); K.levres(P, 'sourire', 4, 3.8); or(P, [[-8, 1], [-5, -1], [-5.4, 3], [-3, 6]], [[-5, -1], [-3, -5]]);
    },
  };

  // ------------------------------------------------------------------ le dolmen : une porte qui a perdu son mur
  F.dolmen = {
    H: 30, tete: [0, 0, 8], haut: [3.6, -3.4], ep: [-14, 2], ep2: [17, 4], main: [38, 14], froid: 1,
    bras(P, K, S, H, loin) { const u = K.w(loin ? 5 : 3, .6); if (K.fer && !loin) { P.use(xf(H[0] - 8, H[1] + u + .6, .1)); P.begin().poly(rect(-3, -4, 3.6, 4.2, 1), { bevel: 2, curve: .5 }).commit(K.fer); } else { P.use(xf(H[0] - (loin ? 6 : 8), H[1] + u + 1, .3 + u * .1)); bloc(P, 'A', [[-2.6, -1.6], [0, -2.6], [2.6, -1], [2, 2], [-2, 2]], loin ? -.2 : -.04, { bv: 1.2 }); } P.use(xf(H[0], H[1], clamp(K.p[loin ? 'wb' : 'wa'] * .3, -.6, .4), loin ? .86 : 1)); poing(P, 'A', loin ? -.16 : .03); P.use(null); },
    jambes(P, K) {
      for (const i of [1, 0]) {
        const [dx, dy] = RC.pas(K.p, i, 2, 6, 4), X = (i ? 13 : -13) + dx * .8 + K.p.x * .5, Y = dy + min(0, K.p.y) * .5, h = K.T(i ? 11.6 : -11.6, 4), L = hypot(h[0] - X, h[1] - Y), b = i ? -.14 : 0;
        if (!i) this.mouton(P, K); P.use(xf(X, Y, atan2(h[0] - X, Y - h[1]))); const id = bloc(P, 'A', [[-5.4, 0], [-5.8, -L * .4], [-4.6, -L * .8], [-3.4, -L - 1], [3, -L - 1], [4.6, -L * .7], [5.4, -L * .3], [5, 0]], b, { bv: 2.6, cv: .4, tex: grain(.1) }); face(P, id, 'A', [[3, -L - 1], [4.6, -L * .7], [5.4, -L * .3], [5, 0], [2.4, 0], [2, -L]], [.72, .05], b); fente(P, [[-2, -L * .5], [0, -L * .4], [-1, -L * .24]]); sur(P, id, 'C', [[-6, -L * .5], [-3, -L * .44], [-3.6, -L * .2], [-6, -L * .1]], b, { tex: grain(.24, 1) });
        if (K.fer) { P.begin().poly([[-6.4, -L * .62], [5.6, -L * .62], [6.4, -L * .2], [-6.6, -L * .2]], { bevel: 2, curve: .5 }).commit(K.fer, { bias: b, shadow: [0, 1, .2] }); P.path([[-4.6, -L * .5], [0, -L * .3], [4.4, -L * .5]], RC.rang(K.g) >= 3 ? RIG.GLOWS[K.g.armure] : K.fer, RC.rang(K.g) >= 3 ? .5 + b : .16); }
      } P.use(null);
    },
    /* le mouton : il s'abrite. Il n'a jamais demandé */
    mouton(P, K) {
      const m = K.p.ma, u = abs(sin(K.a + K.p.m * TAU)) * m * 2.6, b = K.w(2, .6), y = -u + min(0, K.p.y) * .4, d = K.dort; P.use(xf(-1 + K.p.x * .5, y)); if (!d) for (const [q, w] of [[-4.6, 0], [-1.6, 1], [1.6, 0]]) { const l = m ? (sin(K.p.m * TAU + w * PI) > 0 ? 1 : 0) : 0; P.line(q, -3, q, -1 - l, 'char', w ? .2 : .5); P.line(q + 1, -3, q + 1, -1 - l, 'char', w ? .1 : .4); }
      P.begin(1.2); for (const [x, Y, r] of d ? [[-4, -3.4, 3.2], [0, -4.4, 3.6], [3, -3, 3]] : [[-4, -6, 3.2], [-1, -8, 3.4], [2.6, -6.6, 3.2], [-1, -5, 3.6]]) P.ball(x, Y, r, r); P.commit('B', { tex: grain(.16, 1), bias: .04 }); for (const [x, Y] of [[-4, -6], [-1, -8], [1.6, -6]]) if (!d) { P.dot(x, Y + 1, null, -.2); P.dot(x + 1, Y + 1, null, -.2); }
      RC.poser(P, d ? ['.kk.', 'kkkk', 'kbbk', '.kk.'] : ['k.kk.', '.kkkk', '.kwkk', '..kkk', K.p.bouche === 'yell' ? '..mmk' : '...kk'], d ? 3.6 : 3, (d ? -4.6 : -11.4) + b, { k: ['char', .5], b: ['ink', .1], w: ['eyewhite', .95], m: ['maw', .8] }); P.use(null);
    },
    corps() {},
    crane(P, K) { // la table : c'est elle qui regarde
      const id = bloc(P, 'A', [[-19, 2], [-18, -4], [-11, -8], [2, -9.4], [14, -7.6], [20, -2], [19, 4], [10, 7.4], [-12, 7]], .02, { bv: 3, cv: .4, tex: grain(.1) }); face(P, id, 'A', [[-18, -4], [-11, -8], [2, -9.4], [14, -7.6], [20, -2], [12, -4.6], [-10, -4.8]], [0, -.84], .04); face(P, id, 'A', [[-19, 2], [-12, 7], [10, 7.4], [19, 4], [10, 4], [-10, 3.6]], [0, .6]); fente(P, [[-13, -4], [-10, 0], [-12, 4]]);
      if (K.fer) { for (const x of [-14.6, 13]) { P.begin().poly([[x - 2.4, -9], [x + 2.4, -9.4], [x + 2.6, 7.6], [x - 2.2, 7.4]], { bevel: 1.6, curve: .4 }).commit(K.fer, { only: [id], relief: true }); P.dot(x, -5, K.fer, .95); P.dot(x, 4, K.fer, .95); } }
      K.regard(P, 3.4, .4, { yeux: 'rond', e: 6.4, c: ['D', .6] }); K.levres(P, 'large', 6.4, 5);
      sur(P, id, 'C', [[-20, -1], [-16, -3], [-13, -2.4], [-8, -4.4], [-2, -3], [1.4, -2.6], [5, -3.6], [8, -2.4], [12, -4], [17, -3], [21, -4], [14, -10], [0, -11], [-14, -10]], .06, { tex: grain(.26, 1) }); for (const [x, l] of [[-17, 4], [-9, 3], [15.6, 3.4]]) P.begin().lock(x, -3, -K.v * 2, l + K.w(1, .5), 2.6).commit('C', { edge: 1, bias: -.06 });
      for (const [x, y, h] of [[-12, -8, 5], [-9, -9, 7], [9, -8.6, 5]]) { const u = K.w(4, .5) - K.v * 2; P.line(x, y, x + u, y - h, 'C', .5); P.dot(x + u, y - h - 1, 'D', .8); P.dot(x + u + 1, y - h, 'D', .7); P.dot(x + u - 1, y - h, 'D', .9); }
    },
  };

  RC.espece('golem', {
    pen: [184, 154, 78, 126], allure: 'pas', fight: { front: 15, hit: [2, 24], reach: 26, shadow: [42, 7, 0], chips: ['#cac2b8', '#544a58'] },
    dessin(P, p, g, o) {
      const f = F[o.forme] || F.mousse, e = 1 + (p.s - 1) * 1.5, a = p.ph * TAU, w = (i, q = .7) => q * sin(a - i * 1.1), C = xf(p.x - p.v * .6, p.y - f.H * e, p.lean), T = (x, y) => ap(C, x, y), fer = RC.metal(g);
      const K = { p, g, o, T, w, a, e, fer, v: p.v, ph: p.ph, fx: p.fx, dort: p.dort, feu: clamp(.62 + .1 * sin(a * 2) + p.fx * .2 - (p.dort ? .22 : 0), 0, .84),
        niche(P, id, x, y, rx, ry) { P.begin().ball(x, y, rx + 1.3, ry + 1.3).commit('A', { only: [id], bias: -.2 }); P.begin().ball(x, y, rx, ry).commit('ink', { only: [id], bias: -.3 }); },
        lanterne(P, x, y) { RC.dans(P, xf(x, y, w(2, .1) - p.v * .3), () => { P.line(0, -1, 0, 1, 'iron', .6); P.begin().poly([[-3, 3], [-1, 1], [1, 1], [3, 3]], { bevel: 1 }).commit('iron', { bias: .1 }); P.begin().poly([[-2.4, 3], [2.4, 3], [2.6, 8.6], [-2.6, 8.6]], { bevel: 0 }).commit('G', { glow: K.feu }); P.begin().ball(0, 6.4, 1.4, 1.8).commit('G', { edge: 0, glow: .98 }); P.begin().poly([[-3.2, 8.4], [3.2, 8.4], [2.8, 10], [-2.8, 10]], { bevel: 1 }).commit('iron'); }); },
        regard(P, x, y, q = {}) { K.oeil = [x, y]; RC.yeux(P, o.yeux || q.yeux || 'lueur', x, y, p.oeil, q); }, levres(P, s, x, y) { K.bec = [x, y]; RC.bouche(P, o.bouche || s, x, y, p.bouche); } };
      P.use(C); RC.acc(P, g, p, 'dos', f.ep[0] + 2, f.ep[1], 0, 1.1); P.use(C); if (f.dos) f.dos(P, K);
      const S2 = T(f.ep2[0], f.ep2[1]), h2 = [S2[0] + 5 + p.h2x, S2[1] + 11 + p.h2y + w(4, .6)], S = T(f.ep[0], f.ep[1]), SB = f.sb ? T(...f.sb) : S, h = [SB[0] + (f.main ? f.main[0] : 24.6) + p.hx, S[1] + (f.main ? f.main[1] : 17) + p.hy + w(3, .5)], bras = f.bras || brasRoc; h[1] = min(h[1], -4.4);
      if (!f.manchot) { P.use(null); bras(P, K, S2, h2, true, f); RC.acc(P, g, p, 'main', h2[0], h2[1], 0, 1); }
      P.use(null); (f.jambes || jambesRoc).call(f, P, K, f); P.use(C); f.corps(P, K); P.use(C); if (f.plaque) f.plaque(P, K); else RC.plaque(P, g, [[-10.6, 4.6], [0, 3.4], [10.6, 4.6], [9, 10.6], [5, 12], [-6, 12], [-9.6, 10]], { bv: 2.4, filet: [[-7, 7], [0, 9], [7, 7]] }); RC.acc(P, g, p, 'cou', f.tete[0] * .6, f.tete[1] + f.tete[2] + 1, 0, 1.1);
      const t = T(f.tete[0], f.tete[1]), A = xf(t[0] + p.tx - p.v * 1.2, t[1] + p.ty + w(1.6, .6), p.lean * .5 + p.tilt * 1.2 - p.v * .05); P.use(A); f.crane(P, K); P.use(A); RC.acc(P, g, p, 'visage', K.oeil[0] + 1.6, K.oeil[1], 0, 1); RC.coiffe(P, g, p, ...(g.casque < 0 ? [0, 0] : f.haut || [0, -2.4]), f.tete[2], 0); P.use(null);
      RC.arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }); bras(P, K, SB, h, false, f);
      if (fer) { P.use(xf(S[0], S[1], p.lean)); P.begin().poly(spline([[-7, 1], [-5, -4.6], [1.6, -5.6], [6, -1.6], [5.4, 3], [0, 4.6], [-5, 4]], true, 3), { bevel: 3, curve: .6 }).commit(fer, { shadow: [1, 1, .2] }); RC.ornement(P, g, -1, -2.4, -.4, 1); P.use(null); }
      const r = { hand: h, head: ap(A, 0, -f.tete[2]), eye: ap(A, ...K.oeil), mouth: ap(A, ...K.bec), chest: T(0, 0) }; if (!f.froid) r.light = [...T(0, 1), teinteDe(g, 4), 30, .45 * K.feu]; return r;
    },
  });

  /* ================= FLAMME =================
     Un feu vivant dans un récipient qui marche. Choix : foyer (lanterne, brasero, chaudron, bougeoir, allumette, four, phare, bombe). Son humeur fait sa forme. */
  const HUMEURS = { open: [1, 1, 1], blink: [1, 1, 1], angry: [1.32, .96, 1.8], happy: [1.08, 1.1, 1.4], closed: [.56, .92, .5], hurt: [.62, 1.14, 2], sad: [.7, .96, .7], wide: [1.28, .86, 1.6] }; // hauteur, largeur, agitation
  const LANGUES = [[-.08, -.3, .1, 1, 1.34, 3, 0], [-.55, 0, -.4, .66, .96, 2, 2], [.56, 0, .34, .74, .92, 3, 4], [-.84, .3, -.42, .34, .64, 4, 1], [.86, .3, .42, .3, .6, 4, 3]];
  /* le corps d'une flamme : (x, y) milieu du ventre, R demi-largeur, H hauteur ; quatre couches emboîtées, langues franches */
  function feu(P, K, x, y, R, H, o = {}) {
    const etat = o.etat || K.p.oeil, [h, l, n] = etat === 'closed' && K.fx > .1 ? [1 + K.fx * .5, 1, 2] : HUMEURS[etat] || HUMEURS.open, m = o.m || 'G', vent = -K.v * R * 1.2 - (etat === 'hurt' ? R : 0), haut = H * h * (K.p.s || 1) * (o.court || 1), L = R * l;
    for (const [k, t] of o.petit ? [[1, .26], [.72, .46], [.46, .7]] : [[1, .26], [.8, .43], [.58, .6], [.36, .78]]) {
      const bas = R * (1 - k) * .55; P.begin(1).ball(x, y + bas, L * k, R * .9 * k);
      for (const [u, v, dx, dy, w, f, d] of LANGUES) { const s = sin(K.a * f + d + (o.d || 0)), g = haut * dy * (1 + .1 * n * s) * k ** 1.1; P.lock(x + u * L * k, y + v * R * k + bas, (dx * R + vent * dy) * k + s * n * .5, -g, w * L * k, s * 1.4 * n * k - vent * .16); }
      P.commit(m, { edge: 0, glow: t + (o.t || 0) });
    }
    return [x + vent * .8, y - haut];
  }
  /* des étincelles qui s'arrachent */
  const etincelles = (P, K, x, y, n, h = 16, l = 8) => { for (let i = 0; i < n; i++) { const u = (K.ph * (1 + (i & 1)) + i * .37) % 1, X = x + ((i * 5) % 7 - 3) / 3 * l * (.4 + u) - K.v * u * 14, Y = y - u * h; if (u < .82) { P.dot(X, Y, 'G', .9 - u * .5); if (u < .4) P.dot(X, Y - 1, 'G', .6); } } };
  /* un bras de feu : il se tord un peu et tient l'arme à pleine flamme */
  function brasFeu(P, K, S, H, loin, l = 10) {
    const k = ik(S[0], S[1], H[0], H[1], loin ? 6 : l, loin ? 6 : l, loin ? (K.gauche ? 1 : -1) : 1), b = loin ? (K.gauche ? -.08 : -.2) : 0, w = K.w(3, .8); for (const [r, t] of [[1, .26], [.58, .5]]) P.begin(1).limb(S[0], S[1], 2.5 * r, k.x + w * .4, k.y + w, 2.4 * r).limb(k.x + w * .4, k.y + w, 2.4 * r, H[0], H[1], 2.3 * r).commit('G', { edge: r === 1 ? 2 : 0, glow: t + b });
    P.begin(.8).ball(H[0], H[1], 3.4, 3.2).lock(H[0] - 1.4, H[1] - 1, -2 - K.v * 2 + w * .5, -5 - w, 3.4).commit('G', { glow: .4 + b }); P.begin().ball(H[0] + .2, H[1] + .3, 2.1, 1.9).commit('G', { edge: 0, glow: .76 + b }); P.dot(H[0], H[1], 'G', .95 + b);
  }
  const jambesDe = (P, K, m, x, y, r, o = {}) => { for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 5, 3.6); RC.jambe(P, m, K.T(i ? x : -x, y), [K.p.x * .5 + (i ? x + .6 : -x) + dx, dy + min(0, K.p.y) * .8], o.l || 4, o.l || 4, r, Object.assign({ pied: [7, 3.2], bias: i ? -.15 : 0 }, o)); } };
  const fil = (P, pts, m, t) => { P.path(pts.map((q) => [q[0], q[1] + 1]), m, t - .3); P.path(pts, m, t); };
  const V = {}; // ep, ep2 : d'où partent les bras ; main : la place de l'arme ; tete : [x, y, rayon] pour le casque

  V.lanterne = {
    ep: [7.4, -8.4], ep2: [8, -13], main: [11.4, -1], main2: [8, -2], l: 7, gauche: [-8, -9, -8, -4], tete: [0, -28.4, 7.8],
    pieds(P, K) { jambesDe(P, K, 'Cm', 4.4, -7, 1.7); },
    corps(P, K) {
      P.begin().poly(rect(-8.6, -28, 8.6, -7, 1), { bevel: 0 }).commit('ink', { bias: -.3 }); feu(P, K, 0, -13.4, 6.6, 11.6); K.regard(P, 1, -14, { e: 5 }); K.levres(P, 'sourire', 3.2, -10.2);
      P.line(-6, -11, -4.4, -17, 'eyewhite', .9); P.line(-6, -16, -5, -20, 'eyewhite', .6); P.line(6.4, -18, 6.4, -23, 'eyewhite', .5);
      for (const x of [-8.8, 8.8]) P.begin().poly(rect(x - 1.3, -28, x + 1.3, -7, .2), { bevel: 1 }).commit('Cm', { bias: x < 0 ? .06 : -.04 }); P.begin().poly([[-10, -8.6], [10, -8.6], [11.4, -6.4], [8, -4.4], [-8, -4.4], [-11.4, -6.4]], { bevel: 1.6 }).commit('Cm'); P.line(-9, -7.6, 9, -7.6, 'Cm', .9); P.dot(0, -6, 'gold', .9); if (!K.nu) P.begin().poly([[-10.4, -27], [-7, -30.6], [7, -30.6], [10.4, -27]], { bevel: 1.6, curve: .5 }).commit('Cm', { shadow: [0, 1, .2] }); // sous un casque, un simple couvercle
    },
    chapeau(P, K) {
      const t = P.begin().poly([[-11.6, -27], [-9, -30], [-5, -31.4], [-3.8, -35], [3.8, -35], [5, -31.4], [9, -30], [11.6, -27], [10, -25.6], [-10, -25.6]], { bevel: 2, curve: .5 }).commit('Cm', { shadow: [0, 1, .2] }); for (const x of [-1.6, .6, 2.6]) P.line(x, -33.6, x, -32.4, 'G', .8); P.line(-9, -27, 9.4, -27, 'Cm', .16);
      RC.dans(P, xf(0, -35, K.w(1, .12) - K.v * .4), () => { const c = []; for (let i = 0; i <= 12; i++) { const u = i / 12 * TAU; c.push([sin(u) * 4.4, -4 - cos(u) * 4]); } fil(P, c, 'C', .86); boule(P, 'Cm', 0, 0, 1.6, 1.2); }); return t;
    },
  };

  // ------------------------------------------------------------------ le brasero : marrons chauds
  V.brasero = {
    ep: [8, -21.6], ep2: [9, -24], main: [11.4, 5.4], main2: [9, 0], l: 8, gauche: [-9, -22, -8, -4], tete: [0, -34, 7],
    pieds(P, K) { for (const i of [2, 1, 0]) { const [dx, dy] = RC.pas(K.p, i, 3, 5, 3), h = K.T([-7, 8, 1][i], -14), x = [-11, 12, 1.6][i] + dx + K.p.x * .5, y = dy + min(0, K.p.y) * .8, b = [0, -.12, -.24][i]; P.begin(.6).limb(h[0], h[1], 1.5, x * .5 + h[0] * .5 + (i ? 1 : -1), h[1] * .5 + y * .5, 1.3).limb(x * .5 + h[0] * .5 + (i ? 1 : -1), h[1] * .5 + y * .5, 1.3, x, y - 1.4, 1.2).commit('Cm', { bias: b }); P.begin().ball(x, y - 1.2, 2.2, 1.4).commit('Cm', { bias: b }); } },
    corps(P, K) {
      const c = K.g.casque < 0, s = feu(P, K, 0, -26, 8.4, 17, { court: c ? .8 : .7 }); K.haut = s; K.regard(P, 1.4, -27.4, { e: 5.4 }); K.levres(P, 'sourire', 4, -22.8);
      for (const [x, r] of [[-7, 2.4], [-3, 2], [6.4, 2.6], [2.6, 1.8]]) { boule(P, 'coal', x, -21, r, r * .8, .06); P.dot(x, -21, 'G', .3 + .4 * abs(sin(K.a + x))); P.dot(x + 1, -21.4, 'G', .6); }
      const id = P.begin().poly([[-12, -21], [12, -21], [9.6, -14], [4, -11.4], [-4, -11.4], [-9.6, -14]], { bevel: 2.4, curve: .7 }).commit('Cm'); for (const [x, y] of [[-6.6, -16.4], [-2, -15], [3, -15], [7.4, -16.6]]) P.begin().ball(x, y, 1.5, 1.8).commit('G', { only: [id], glow: clamp(.4 + .3 * sin(K.a * 2 + x) + K.fx * .3, .1, .9) }); P.begin().limb(-12, -21, 1.6, 12.4, -21, 1.6).commit('Cm', { bias: .08 });
    },
    chapeau(P, K) { // la poêle percée, en guise de couvre-chef
      const [x, y] = [K.haut[0] * .5, K.haut[1] + 4]; RC.dans(P, xf(x, y, K.w(2, .06) - K.v * .1), () => { P.begin().limb(-10, 0, 1.2, -21, 2.4, 1.1).commit('wood', { bias: .1 }); for (let i = 0; i < 5; i++) { const s = abs(sin(K.a * (K.fx > .3 ? 3 : 2) + i * 1.3)), q = -7 + i * 3.5; boule(P, 'D', q, -2.6 - s * (2 + K.fx * 7), 2.4, 2, 0); P.dot(q, -1.8 - s * (2 + K.fx * 7), 'B', .8); P.dot(q + 1, -1.8 - s * (2 + K.fx * 7), 'B', .7); } P.begin().poly([[-11.4, -2], [11.4, -2], [9.6, 1.6], [-9.6, 1.6]], { bevel: 1.4 }).commit('iron', { bias: .04 }); P.line(-11, -2, 11, -2, 'iron', .8); });
    },
  };

  // ------------------------------------------------------------------ le chaudron : le feu est dedans, la soupe est inquiète
  V.chaudron = {
    ep: [8, -20.4], ep2: [9, -22], main: [11.6, 6], main2: [8, 2], l: 8, gauche: [-9, -21, -8, -3], tete: [0, -33, 6.8],
    pieds(P, K) { for (const i of [2, 1, 0]) { const [dx, dy] = RC.pas(K.p, i, 3, 5, 3), x = [-7, 8, 1][i] + dx + K.p.x * .5, y = dy + min(0, K.p.y) * .8, h = K.T([-6.6, 7, 1][i], -6); P.begin(.6).limb(h[0], h[1], 2.6, x, y - 1.6, 1.8).commit('Cl', { bias: [-.02, -.12, -.2][i] }); } },
    corps(P, K) {
      feu(P, K, 0, -24.6, 7, 14, { court: K.g.casque < 0 ? .86 : .8 }); K.regard(P, 1.2, -25.8, { e: 5 }); K.levres(P, 'sourire', 3.4, -21.8);
      for (const s of [-1, 1]) { const u = K.w(2, .1) * s - K.v * .2; RC.dans(P, xf(s * 12.6, -15, u), () => { const c = []; for (let i = 0; i <= 8; i++) { const q = i / 8 * TAU; c.push([s + sin(q) * 3, 3 - cos(q) * 3.4]); } fil(P, c, 'iron', .7); }); }
      const id = P.begin(1).ball(0, -12, 13, 9.4).commit('Cl', { tex: grain(.05) }); P.begin(1).limb(-10.6, -19.6, 2, 10.8, -19.6, 2).commit('Cl', { bias: .06 }); P.line(-9.6, -20.8, 10, -20.8, 'G', .5); for (const x of [-9, -4.6, 0, 4.6, 9]) P.dot(x, -17.4, 'Cl', .95);
      for (const [x, d, r] of [[-8, 0, 1.6], [7.4, .4, 1.8], [-3, .7, 1.2]]) { const u = (K.ph * 2 + d) % 1; if (u < .7) boule(P, 'G', x, -21 - u * 5, r * (.6 + u), r * (.6 + u), 0, { glow: .5 }); } // elle mijote
      sur(P, id, 'Dl', [[3.6, -15.4], [9.4, -14.8], [9, -9.6], [3.4, -9.8]], .06, { net: 1 }); P.line(3.6, -15, 9, -14.6, 'D', .9); for (const [x, y] of [[4, -14], [8.4, -14], [4, -11], [8.2, -11]]) P.dot(x, y, 'iron', .9); // rapiécé
    },
    chapeau(P, K) { const b = K.p.oeil === 'angry' || K.fx > .3, u = b ? 3 + 2 * sin(K.a * 4) : abs(K.w(2, 1)), y = -33 - u - (HUMEURS[K.p.oeil] || [1])[0] * 2; RC.dans(P, xf(-K.v * 3 + .6, y, .1 + (b ? .16 * sin(K.a * 3) : K.w(2, .05)) - K.v * .1), () => { P.begin().poly(spline([[-10, 0], [-8, -3.4], [0, -5.4], [8, -3.4], [10, 0], [0, 1.6]], true, 4), { bevel: 2.4, curve: .6 }).commit('Cl', { bias: .04, shadow: [0, 1, .2] }); P.path([[-9, .4], [0, 1.4], [9, .4]], 'Cl', .9); boule(P, 'gold', 0, -6.6, 1.9, 1.7); }); },
    autre(P, K, h) { P.use(xf(h[0], h[1], .5 + K.p.wb * .3)); P.begin().limb(0, 6, 1, 0, -12, 1).commit('wood', { bias: .14 }); P.begin().ball(1, -14, 3.6, 2.8).commit('iron', { bias: .08 }); P.begin().ball(1.4, -14.8, 2.4, 1.3).commit('G', { edge: 0, glow: .6 }); P.use(null); }, // la louche
  };

  // ------------------------------------------------------------------ le bougeoir : trois avis
  const TROIS = { open: ['sad', 'angry', 'happy'], blink: ['blink', 'angry', 'happy'], angry: ['wide', 'angry', 'angry'], happy: ['open', 'happy', 'happy'], hurt: ['hurt', 'hurt', 'wide'], closed: ['closed', 'closed', 'closed'] };
  V.bougeoir = {
    ep: [2.4, -11], ep2: [3, -14], main: [13, 0], gauche: [-2.4, -11, -10, 1], tete: [0, -39, 5], saute: 1,
    bras(P, K, S, H, loin) { RC.bras(P, 'Cm', S, H, 1.5, { sens: loin && K.gauche ? -1 : 1, l: loin ? 6 : 8, main: 2.6, bias: loin ? -.1 : 0 }); },
    pieds() {},
    corps(P, K) {
      const M = TROIS[K.p.oeil] || TROIS.open, s = K.w(2, .6) - K.v * 1.4, B = [[-12.4, -21, 7, 'ruFlamme', 3.8, 7], [12.8, -20, 8.4, 'G', 4, 9]];
      const cierge = (x, y, l, m, R, H, i) => { const X = x + s * (i === 1 ? .4 : 1), Y = y - l; P.begin().poly(rect(x - 2.6, Y, x + 2.6, y + 1, .4), { bevel: 1.6, curve: .6 }).commit('B', { bias: i ? 0 : -.06 }); P.begin(.6).limb(x - 1.8, Y + .6, .9, x - 1.8, Y + 3.4 + i, .9).limb(x + 1.2, Y + .4, .9, x + 1.2, Y + 2 + i * 1.4, .8).commit('B', { bias: .1, edge: 1 }); P.line(x, Y - 1, X, Y - 2, 'ink', .2);
        if (i !== 1 || K.g.casque < 0) feu(P, K, X, Y - 4.6, R, H, { m, etat: M[i], petit: 1, d: i * 2 }); else feu(P, K, X, Y - 4.6, R, H * .4, { m, etat: M[i], petit: 1 }); const E = [X + .4, Y - 5]; if (i === 1) { K.oeil = E; K.bec = [X + 1, Y - 2.4]; } RC.yeux(P, 'piPoint', E[0], E[1], M[i], { e: 3 }); const b = K.p.bouche; RC.bouche(P, 'trait', X + 1.4, Y - 2.2, K.dort ? '' : b === 'yell' ? 'yell' : ['sad', b, 'grin'][i]); };
      for (const [x, y] of B) { const d = x < 0 ? -1 : 1; P.begin(.8).limb(0, -14, 1.7, d * 7, -12.4, 1.5).limb(d * 7, -12.4, 1.5, x, -16.4, 1.4).limb(x, -16.4, 1.3, x, y, 1.4).commit('Cm', { bias: d > 0 ? -.08 : 0 }); }
      P.begin(1).limb(0, -23, 1.9, 0, -5, 1.9).ball(0, -14, 3, 2.6).ball(0, -8, 2.6, 1.6).commit('Cm'); P.begin().poly(spline([[-2, -7], [2, -7], [4, -4], [9.6, -2], [9.6, 0], [-9.6, 0], [-9.6, -2], [-4, -4]], true, 3), { bevel: 2, curve: .5 }).commit('Cm', { bias: .02 });
      B.forEach(([x, y, l, m, R, H], i) => { P.begin().poly([[x - 4.4, y - .6], [x + 4.4, y - .6], [x + 2.6, y + 1.6], [x - 2.6, y + 1.6]], { bevel: 1 }).commit('Cm', { bias: .06 }); cierge(x, y - 1, l, m, R, H, i * 2); }); P.begin().poly([[-5, -24], [5, -24], [3, -21.6], [-3, -21.6]], { bevel: 1 }).commit('Cm', { bias: .06 }); cierge(0, -24, 9, 'hot', 4.6, 11, 1);
    },
  };

  // ------------------------------------------------------------------ l'allumette : tous ses membres sont des allumettes
  V.allumette = {
    ep: [7.4, -13], ep2: [8.4, -18], main: [11, 3], gauche: [-8.6, -15, -8, 5], tete: [0, -38, 6],
    bras(P, K, S, H, loin) { const b = loin ? -.15 : 0; RC.bras(P, 'B', S, H, 1.3, { sens: loin ? -1 : 1, l: loin ? 7 : 9, main: 0, bias: b }); boule(P, 'Al', H[0], H[1], 2.9, 2.7, b); if (K.p.oeil === 'angry' && !loin) feu(P, K, H[0] - 1, H[1] - 2.6, 2.4, 6, { petit: 1, etat: 'open' }); },
    pieds(P, K) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 5, 4), x = (i ? 4 : -4) + dx + K.p.x * .5, y = dy + min(0, K.p.y) * .8, h = K.T(i ? 3.6 : -3.6, -8), b = i ? -.15 : 0; P.begin().limb(h[0], h[1], 1.4, x, y - 2, 1.4).commit('B', { bias: b }); boule(P, 'Al', x + .8, y - 2, 3.4, 2.2, b); } },
    corps(P, K) {
      P.begin().poly(rect(-8, -24, 8, -18, .4), { bevel: 1 }).commit('B', { bias: -.14 }); for (const [x, l] of [[-5.4, 3], [5.6, 2.4]]) { P.line(x, -22, x, -24 - l, 'B', .7); P.begin().ball(x, -25 - l, 1.6, 1.8).commit('Al', { edge: 1 }); } // ses frères attendent leur tour
      const s = K.w(2, .6) - K.v * 1.6, X = s, Y = -34; P.begin().limb(0, -20, 1.7, X * .6, Y + 3, 1.6).commit('B', { bias: .04 }); P.begin().limb(X * .5, Y + 4, 1.7, X, Y + 1, 1.8).commit('coal', { edge: 0, bias: .1 }); const c = K.g.casque < 0; feu(P, K, X, Y - 2.6, 6.2, c ? 14 : 9); K.regard(P, X + 1, Y - 3.4, { e: 4.6 }); K.levres(P, 'sourire', X + 3, Y + .4);
      const id = bloc(P, 'C', rect(-9.4, -21, 9.4, -6, .6), 0, { bv: 1.4, cv: .1 }); P.begin().poly([[6.4, -21], [9.4, -21], [9.4, -6], [6.4, -6]], { bevel: 0 }).commit('D', { only: [id], bias: -.1, tex: grain(.3, 1) }); P.begin().poly(rect(-7.6, -19.4, 5, -7.6, .2), { bevel: 0 }).commit('B', { only: [id], bias: .1 }); P.begin().poly(rect(-6.6, -18.4, 4, -8.6, .2), { bevel: 0 }).commit('A', { only: [id], bias: -.02 });
      RC.poser(P, ['...g...', '.g.g.g.', '..ggg..', 'gggkggg', '..ggg..', '.g.g.g.', '...g...'], -4.8, -17, { g: ['gold', .8], k: ['gold', .97] }); // la marque : « Au Petit Jour »
    },
  };

  // ------------------------------------------------------------------ le four : la bouche pleine
  V.four = {
    ep: [13.6, -13], ep2: [14, -17], main: [10.4, 1.6], tete: [1, -26, 8.4],
    bras(P, K, S, H, loin) { const b = loin ? -.15 : 0; RC.bras(P, 'C', S, H, 2.4, { sens: loin ? -1 : 1, l: loin ? 7 : 7.4, main: 0, bias: b }); P.begin(.8).ball(H[0], H[1], 4, 3.6).ball(H[0] + 1, H[1] - 3.4, 1.5, 1.8).commit('D', { bias: b }); P.line(H[0] - 3, H[1] - 1, H[0] - 3, H[1] + 2, 'D', .3); },
    pieds(P, K) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 6, 3.6); P.use(xf((i ? 7.4 : -7) + dx + K.p.x * .5, dy + min(0, K.p.y) * .7)); bloc(P, 'B', [[-4, -7], [4, -7], [5.4, -2], [5.4, 0], [-5.4, 0], [-5.4, -2]], i ? -.18 : -.04, { bv: 1.6 }); } P.use(null); },
    corps(P, K) {
      const c = K.g.casque < 0, b = K.p.bouche, fort = K.fx > .3 || b === 'yell'; bouffees(P, K, 'C', -9, -36, { r: 1.7 + K.fx, h: 13, dx: 6, n: fort ? 4 : 3, f: fort ? 2 : 1 }); { const q = bloc(P, 'A', rect(-12, -35, -6, -20, .6), -.08); briques(P, -12, -35, -6, -22, 1); P.begin().poly(rect(-13, -36.4, -5, -33.6, .6), { bevel: 1 }).commit('B'); }
      const id = P.begin().poly(spline([[-16, -4], [-16.4, -12], [-13, -22], [-5, -28.6], [4, -29], [12, -23], [16, -13], [16, -4], [0, -3]], true, 4), { bevel: 7, curve: .7 }).commit('A'); for (let i = 0; i < 6; i++) { const y = -25.6 + i * 3.8, l = sqrt(max(0, 1 - ((y + 4) / 25) ** 2)) * 16.4; const L = []; for (let j = 0; j <= 8; j++) { const u = j / 4 - 1; L.push([u * l, y + (1 - u * u) * 1.6]); } P.path(L, null, -.15); for (let x = -l + (i & 1 ? 3 : 6); x < l - 1; x += 6) P.line(x, y + 2.4, x, y + 4.4, null, -.15); }
      // la gueule : une arche de pierre, et tout le feu derrière
      const o = K.dort ? .3 : b === 'yell' ? 1 : b === 'talk' || b === 'grin' ? .8 : K.p.oeil === 'angry' ? .85 : .6, H = 4 + 8.4 * o, X = 2, arc = (r, h) => { const L = [[X - r, -4.4]]; for (let i = 0; i <= 8; i++) { const u = PI - i / 8 * PI; L.push([X + cos(u) * r, -7 - sin(u) * h]); } L.push([X + r, -4.4]); return L; };
      P.begin().poly(arc(10.6, H + 2), { bevel: 1.6 }).commit('B', { bias: .02, shadow: [0, 1, .2] }); for (let i = 1; i < 8; i++) { const u = PI - i / 8 * PI; P.line(X + cos(u) * 8, -7 - sin(u) * (H - .6), X + cos(u) * 10.4, -7 - sin(u) * (H + 1.8), null, -.2); } P.begin().poly(arc(7.8, H - .8), { bevel: 0 }).commit('ink', { edge: 1, bias: -.3 }); const dans = P.order;
      P.begin(1).ball(X, -4.6, 7.4, 3 + 2 * o); for (const [x, l, d] of [[-4.6, .7, 0], [-1, 1, 2], [3, .8, 4], [5.6, .5, 1]]) P.lock(X + x, -5, -K.v * 3 + sin(K.a * 3 + d) * .8, -H * l * (.8 + .12 * sin(K.a * 2 + d)) - (fort ? 2 : 0), 4.2); P.commit('G', { only: [dans], glow: .3 }); P.begin(1).ball(X, -4, 6, 2.4 + 1.4 * o); for (const [x, l, d] of [[-3, .5, 1], [1.6, .64, 3]]) P.lock(X + x, -4.6, -K.v * 2 + sin(K.a * 3 + d) * .6, -H * l, 3.6); P.commit('G', { only: [dans], glow: .56 }); P.begin().ball(X, -3.8, 4, 2).commit('G', { only: [dans], glow: .82 });
      P.begin().poly([[X - 11, -5.4], [X + 11, -5.4], [X + 11.6, -2.4], [X - 11.6, -2.4]], { bevel: 1.2 }).commit('B', { bias: .08 }); if (!K.dort && b !== 'yell') { P.begin(.6).limb(X - 3, -6.2, 1.9, X + 4, -6.2, 1.9).commit('D', { bias: .06 }); for (const x of [-2, 1, 4]) P.line(X + x - 1, -7.6, X + x, -5.8, 'D', .95); } // un pain qui dore
      K.bec = [X, -8]; K.regard(P, 1.6, -20.6 - (o > .9 ? 1 : 0), { yeux: 'rond', e: 6.4, c: ['ink', .1], s: K.p.oeil === 'open' ? ['ink', .2] : null });
    },
    autre(P, K, h) { P.use(xf(h[0], h[1], .32 + K.p.wb * .16)); P.begin().limb(0, 7, 1.1, 0, -13, 1.1).commit('wood', { bias: .14 }); P.begin().poly(spline([[-4.4, -12], [4.4, -12], [4.8, -20], [3, -23], [-3, -23], [-4.8, -20]], true, 3), { bevel: 1.2 }).commit('wood', { bias: .2 }); P.begin(.8).ball(0, -18.6, 3.8, 3).commit('D', { bias: .08 }); P.line(-2, -20, -1, -17.6, 'D', .95); P.line(1, -20.4, 2, -18, 'D', .95); P.use(null); }, // la pelle
  };

  // ------------------------------------------------------------------ le phare : il éclaire à douze lieues, il ne voit pas ses pieds
  V.phare = {
    ep: [6, -29.4], ep2: [6.4, -30], main: [12, 10], main2: [11, 3], l: 9, gauche: [-6, -29, -9, 6], tete: [0, -45, 6.6],
    pieds(P, K) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 5, 3.4), x = (i ? 6 : -6) + dx + K.p.x * .5, y = dy + min(0, K.p.y) * .7; P.use(xf(x, y)); bloc(P, 'D', [[-6, -2], [-4, -6], [1, -7], [5, -5], [6.6, -1], [6, 0], [-6, 0]], i ? -.16 : 0, { bv: 2, tex: grain(.16) }); for (const [u, v] of [[-2, -3], [2, -4]]) P.dot(u, v, 'eyewhite', i ? .3 : .7); } P.use(null); },
    corps(P, K) {
      const pts = [[-9, -5], [-6, -33], [6, -33], [9.4, -5]], id = P.begin().poly(pts, { bevel: 3, curve: .7 }).commit('B'); for (const [y0, y1] of [[-33, -27], [-21, -15], [-9, -4]]) P.begin().poly([[-12, y0], [12, y0 + 1], [12, y1 + 1], [-12, y1]], { bevel: 0 }).commit('A', { only: [id] });
      P.begin().poly([[-3, -4], [-3, -9.4], [-1.4, -11.4], [.6, -11.4], [2.2, -9.4], [2.2, -4]], { bevel: 1 }).commit('C', { bias: -.1 }); P.dot(1, -7, 'gold', .9); RC.poser(P, ['.k.', 'khk', 'kgk'], 1, -20); RC.poser(P, ['.k.', 'khk', 'kgk'], -3, -28.4); P.begin(1).ball(-7, -5, 3, 2).ball(7, -5, 3.4, 2.2).commit('D', { bias: -.06 }); P.begin().lock(-8, -6, -1 - K.v, 5, 2.4).lock(-5, -6, .6, 4, 2).commit('C', { edge: 1, bias: -.1 });
      // la chambre : le vrai locataire
      P.begin().poly(rect(-6.6, -45, 6.6, -34, .4), { bevel: 0 }).commit('ink', { bias: -.2 }); feu(P, K, 0, -38, 5.2, 7.4); K.regard(P, .8, -38.6, { yeux: 'piPoint', e: 4 }); K.levres(P, 'trait', 2.4, -35.6); for (const x of [-6.6, 6.6]) P.line(x, -45, x, -34, 'C', .7); P.line(-5, -37, -4, -42, 'eyewhite', .9);
      P.begin().poly([[-9.6, -34.6], [9.6, -34.6], [8, -32], [-8, -32]], { bevel: 1.2 }).commit('C'); for (const x of [-9, -5, 5, 9]) P.line(x, -37, x, -35, 'C', .8); P.line(-9, -37.4, -5, -37.4, 'C', .9); P.line(5, -37.4, 9, -37.4, 'C', .9); if (!K.nu) P.begin().poly([[-7.6, -44], [-5, -47], [5, -47], [7.6, -44]], { bevel: 1.4, curve: .5 }).commit('C', { shadow: [0, 1, .2] });
    },
    chapeau(P, K) { P.begin().poly(spline([[-8, -44], [-6, -48], [0, -50.6], [6, -48], [8, -44], [0, -43.4]], true, 4), { bevel: 2.4, curve: .6 }).commit('C', { shadow: [0, 1, .2] }); P.line(0, -51, 0, -53, 'C', .8); boule(P, 'gold', 0, -53.6, 1.4, 1.4); },
  };

  // ------------------------------------------------------------------ la bombe : surtout, ne pas la faire rire
  V.bombe = {
    ep: [9.6, -11], ep2: [10.4, -15], main: [9.6, 1], gauche: [-11, -13, -6, 5], tete: [10, -36, 5.4],
    bras(P, K, S, H, loin) { RC.bras(P, 'C', S, H, 1.7, { sens: loin ? -1 : 1, l: loin ? 7 : 9, main: 3.2, mm: 'B', bias: loin ? -.14 : 0 }); },
    pieds(P, K) { jambesDe(P, K, 'C', 4.4, -5, 1.8, { l: 3, mp: 'B', pied: [8.4, 4] }); },
    corps(P, K) {
      const s = 1 + (K.p.s - 1) * .5, tr = K.p.oeil === 'angry' || K.p.oeil === 'hurt' ? sin(K.a * 8) * .7 : 0; P.begin().ball(tr, -14.4 * s, 12 / sqrt(s), 11.6 * s).commit('Al'); P.begin().ball(-4, -20, 2.6, 1.8, -.5).commit('eyewhite', { edge: 0, bias: .2 }); P.dot(-7.4, -16, 'eyewhite', .7);
      P.use(mul(K.C, xf(5 + tr, -24.4 * s, .42))); P.begin().poly(rect(-3.6, -3, 3.6, 1.6, .6), { bevel: 1.2, curve: .5 }).commit('iron', { bias: .06 }); P.use(K.C);
      const q = K.w(2, .8) - K.v * 3, C = spline([[6.4 + tr, -27.4], [8.4 + q * .2, -31.4], [6.6 + q * .5, -34.6], [10 + q, -37]], false, 5); for (let i = 1; i < C.length; i++) P.begin().limb(C[i - 1][0], C[i - 1][1], 1.2, C[i][0], C[i][1], 1.2).commit('D', { edge: i > 1 ? 0 : 2, bias: i & 1 ? .1 : -.1 });
      const [X, Y] = [10.4 + q, -41]; K.dx = X - 10; K.dy = Y + 32; const c = K.g.casque < 0; feu(P, K, X, Y, 6, c ? 12 : 8); K.regard(P, X + 1, Y - .8, { e: 4.6 }); K.levres(P, 'sourire', X + 3, Y + 2.8); etincelles(P, K, X, Y - 4, 4, 14, 9);
      P.begin().poly([[-1, -12], [-7, -15.4], [-7, -8.4]], { bevel: 1.6 }).commit('B', { shadow: [0, 1, .2] }); P.begin().poly([[1, -12], [7, -15.4], [7, -8.4]], { bevel: 1.6 }).commit('B'); boule(P, 'B', 0, -12, 1.9, 1.9, .06); // un nœud papillon : on peut exploser et rester poli
    },
  };

  /* le déroulé commun des flammes, des nuages et des astres : la main du fond, les pieds, le corps, la coiffe, l'arme, la main de devant */
  const derouler = (FORMES, cle, base, mains) => (P, p, g, o) => {
    const f = FORMES[o[cle]] || FORMES[base], a = p.ph * TAU, w = (i, q = .7) => q * sin(a - i * 1.1), u = sin(p.m * TAU), C = f.saute ? xf(p.x, p.y - abs(u) * 3.4 * p.ma, p.lean + u * .08 * p.ma) : xf(p.x, p.y, p.lean), T = (x, y) => ap(C, x, y), t = f.tete;
    const K = { p, g, o, a, w, C, T, f, v: p.v, ph: p.ph, fx: p.fx, dort: p.dort, nu: g.casque < 0, fer: RC.metal(g), dx: 0, dy: 0, oeil: [t[0] + 1, t[1]], bec: [t[0] + 3, t[1] + 4], regard(P, x, y, q = {}) { K.oeil = [x, y]; RC.yeux(P, o.yeux || q.yeux || 'grand', x, y, p.oeil, q); }, levres(P, s, x, y) { K.bec = [x, y]; RC.bouche(P, o.bouche || s, x, y, p.bouche); } };
    K.gauche = !!f.gauche && !(g.arme >= 0 && g.famille === 'jumelles' && !f.miroir);
    const val = (v, d) => (typeof v === 'function' ? v(K) : v || d), deux = g.arme >= 0 && g.famille === 'jumelles', G = val(f.gauche), L = G && (!deux || f.miroir), S2 = T(...(L ? G.slice(0, 2) : f.ep2)), m2 = L ? G.slice(2) : val(f.main2, [6, 6]), h2 = [S2[0] + m2[0] + p.h2x * (L ? -.7 : 1), S2[1] + m2[1] + p.h2y + w(4, .6)], wb = L ? PI - p.wb : p.wb, S = T(...f.ep), m = val(f.main), h = [S[0] + m[0] + p.hx, min(-3, S[1] + m[1] + p.hy + w(3, .5))], bras = f.bras || mains; K.h = h; K.h2 = h2;
    P.use(C); RC.acc(P, g, p, 'dos', -6, f.ep[1], 0, 1); if (f.dos) f.dos(P, K); P.use(null); if (f.autre && !deux) f.autre(P, K, h2); P.use(null); bras(P, K, S2, h2, true); if (!f.autre) RC.acc(P, g, p, 'main', h2[0], h2[1], 0, 1); P.use(null); if (f.pieds) f.pieds(P, K); P.use(C); f.corps(P, K);
    P.use(C); if (f.plaque && K.fer) f.plaque(P, K); P.use(C); RC.acc(P, g, p, 'cou', 0, f.ep[1] + 2, 0, 1); RC.acc(P, g, p, 'visage', K.oeil[0] + 1.6, K.oeil[1], 0, .9); if (K.nu && f.chapeau) f.chapeau(P, K); RC.coiffe(P, g, p, t[0] + K.dx, t[1] + K.dy, t[2], t[3] || 0); P.use(null);
    RC.arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], wb] }); bras(P, K, S, h, false, f.l); P.use(null); if (f.devant) { P.use(C); f.devant(P, K); P.use(null); }
    return { hand: h, head: T(t[0], t[1] - 6), eye: T(...K.oeil), mouth: T(...K.bec), chest: T(0, f.ep[1]), light: f.lueur === 0 ? undefined : [...T(...K.oeil), teinteDe(g, 4), 46, (f.lueur || 1) * (p.dort ? .34 : .6 + .2 * p.fx)] };
  };
  RC.espece('flamme', { pen: [176, 156, 72, 128], allure: 'pas', fight: { front: 13, hit: [2, 22], reach: 26, shadow: [30, 6, 0], chips: ['#ffb43c', '#e04410'] }, dessin: derouler(V, 'foyer', 'lanterne', brasFeu) });

  /* ================= NUAGE =================
     De la vapeur qui s'est fait une situation. Choix : ciel (orage, neige, fumee, couchant, brouillard, pluie, tornade). */
  const N = {};
  /* une masse de vapeur : L, des boules fondues [x, y, r] ; D, des bouffées posées dessus, prises dans la lumière */
  function nue(P, K, m, L, D = [], b = 0) {
    P.begin(1.6); L.forEach(([x, y, r, ry], i) => { const q = 1 + .035 * sin(K.a + i * 1.7); P.ball(x - K.v * .12 * (i % 3), y + K.w(i, .4), r * q, (ry || r * .94) * q); }); const id = P.commit(m, { bias: b });
    D.forEach(([x, y, r, t = .06], i) => { const X = x + K.w(i + 2, .5), Y = y + K.w(i, .4); P.begin().ball(X, Y, r, r * .9).commit(m, { only: [id], edge: 0, bias: b + t }); P.path([[X - r * .8, Y + r * .5], [X - r * .3, Y + r * .84], [X + r * .4, Y + r * .82]], null, -.13); }); return id;
  }
  /* une main de vapeur, et les bouffées qui la rattachent au corps */
  function mainNue(P, K, S, H, loin) {
    const b = loin ? -.17 : .03, m = K.f.gant || 'A', d = hypot(H[0] - S[0], H[1] - S[1]); if (d > 9) for (const [u, r] of [[.36, 1.7], [.66, 2.3]]) boule(P, 'A', S[0] + (H[0] - S[0]) * u, S[1] + (H[1] - S[1]) * u + 3 * u * (1 - u) * 2 + K.w(u * 6, .6), r, r * .92, b - .03);
    P.begin(1).ball(H[0] - .8, H[1] + .8, 3.9, 3.2).ball(H[0] + 1.6, H[1] - 1.4, 2.5, 2.4).ball(H[0] - 2.4, H[1] - 1.2, 2.3).commit(m, { bias: b }); if (m !== 'A') P.begin().poly(rect(H[0] - 5.6, H[1] - 2.4, H[0] - 3.4, H[1] + 3, .6), { bevel: 1 }).commit(K.f.revers || 'B', { bias: b });
  }

  // ------------------------------------------------------------------ l'orage : il a peur du tonnerre
  N.orage = {
    ep: [11, -23], ep2: [12, -27], main: [8.4, 5], main2: [8, 3], gauche: [-11, -22, -7, 5], tete: [1.4, -33, 8.6], lueur: .8,
    pieds(P, K) { // deux éclairs lui servent de jambes ; ça pique, il ne s'habitue pas
      for (const i of [1, 0]) {
        const [dx, dy] = RC.pas(K.p, i, 2, 7, 5), h = K.T(i ? 7 : -5, -19), x = (i ? 9 : -5) + dx + K.p.x * .5, y = dy + min(0, K.p.y + 4) * .7, L = y - h[1], q = ((K.ph * 8 | 0) + i * 2) % 3 - 1, X = (u, d) => [h[0] + (x - h[0]) * u + d, h[1] + L * u], b = i ? -.24 : 0;
        P.begin().poly([X(0, -3), X(0, 3), X(.36, 1 + q * .6), X(.36, 4.4 + q), X(1, -.4), X(.6, -.4 - q * .6), X(.6, -3.6 - q)], { bevel: 0 }).commit('G', { glow: .62 + b }); P.path([X(.04, 0), X(.36, 0), X(.44, 1.6 + q * .5), X(.62, -.6), X(.9, 0)], 'G', .94 + b); if (dy > -.6) for (const [u, v] of [[-3 - (q & 1), -1], [3, -1.6 - (q & 1)], [1, -3]]) P.dot(x + u, y + v, 'G', .8 + b);
      }
    },
    corps(P, K) {
      const e = K.fx > .15 ? .16 * abs(sin(K.a * 3)) * K.fx : 0; nue(P, K, 'A', [[-9, -25, 7.6], [0, -28, 10.6], [10.4, -26, 7.8], [-4.4, -33.6, 7.6], [5.6, -34, 7.6], [2, -22.6, 8.4]], [[-8.6, -30, 4.6], [5, -38, 4], [-2.6, -37, 4.4, .1], [11.6, -29, 4]], e);
      K.regard(P, 2.2, -28.4, { yeux: 'rond', e: 6.4 }); if (K.p.oeil === 'open') { RC.poser(P, ['..kk', 'kk..'], .2, -33.4); RC.poser(P, ['kk.', '..k'], 7.4, -33.4); } K.levres(P, K.p.bouche ? 'sourire' : 'trait', 5.4, -23.6);
      if (K.fx > .3) for (const [x, y, s] of [[-14, -30, -1], [16, -34, 1], [2, -44, 1]]) { const q = K.ph * 12 + x & 1 ? 2 : -1; P.path([[x, y], [x + s * 3, y - 2 + q], [x + s * 4, y + 1], [x + s * 8, y - 2 - q]], 'G', .9); }
    },
    chapeau(P, K) { // un cache-oreilles : il ne veut rien savoir
      const L = []; for (let i = 0; i <= 10; i++) { const u = -PI * .98 + i / 10 * PI * .96; L.push([1 + cos(u) * 10.4, -31 + sin(u) * 12.4 + K.w(2, .3)]); } for (let i = 0; i < 10; i++) P.begin().limb(L[i][0], L[i][1], 1.3, L[i + 1][0], L[i + 1][1], 1.3).commit('B', { edge: 2 });
      P.begin().ball(-9.6, -29.4, 4, 5).commit('C', { tex: grain(.22, 1) }); P.begin().ball(11.8, -29.6, 2.6, 4.4).commit('C', { bias: -.1, tex: grain(.22, 1) });
    },
  };

  // ------------------------------------------------------------------ la neige : chaque flocon est tricoté main
  const FLOCONS = [['.w.', 'www', '.w.'], ['w.w', '.w.', 'w.w'], ['..w..', 'w.w.w', '.www.', 'w.w.w', '..w..'], ['w']];
  N.neige = {
    ep: [9, -20], ep2: [11, -25], main: [6.6, 6], main2: [9, -2], tete: [1, -33, 8.4], gant: 'C', revers: 'B', lueur: 0,
    corps(P, K) {
      for (let i = 0; i < 7; i++) { const u = (K.ph + i * .29) % 1, x = [-11, -5, 1, 7, 12, -8, 4][i] + sin(K.a + i * 2) * 1.4 - K.v * u * 9; RC.poser(P, FLOCONS[i % 4], x - 1, -17 + u * 17, { w: ['eyewhite', .95 - u * .3] }); }
      nue(P, K, 'A', [[-9.6, -25, 7.8], [0, -27, 10.8], [10, -25.4, 8], [-4, -33, 7.8], [5.6, -33.4, 7.6], [0, -22, 9]], [[-9, -29, 4.6], [6, -37.4, 4], [-3, -36.6, 4.4, .08], [11.4, -28, 4]]);
      K.regard(P, 2.4, -29, { yeux: 'point', e: 6 }); P.path([[-.4, -29.6], [-.4, -26.6], [1, -25.6], [4, -25.6], [5.2, -26.6], [5.2, -28], [7, -28], [7, -26.6], [8, -25.6], [10, -25.6], [11, -26.6]], 'D', .72); P.line(-.4, -29, -7, -30.6, 'D', .6); K.levres(P, 'sourire', 5.4, -22.8); P.dot(-1, -24.4, 'C', .75); P.dot(0, -24.4, 'C', .75); // des demi-lunes sur le nez
      const e = (x0, y0, x1, y1, i, b = 0) => P.begin().limb(x0, y0, 2.6, x1, y1, 2.6).commit(i & 1 ? 'C' : 'B', { bias: b, tex: grain(.2, 1), shadow: [0, 1, .16] }); let x = -9, y = -17.4; for (let i = 0; i < 4; i++) { const X = -11 - i * 2.4 - K.v * i * 2, V = -15 + i * 3 - max(-.3, K.v) * i * 2.4 + K.w(i, .8), Y = V - max(0, K.T(X, V)[1] + 8); e(x, y, X, Y, i, -.08); x = X; y = Y; } for (const q of [-1.6, 0, 1.6]) P.line(x + q, y + 2, x + q - .6, y + 4.6, 'B', .7);
      for (let i = 0; i < 7; i++) { const u = (q) => { const a = q / 7 * PI; return [-cos(a) * 12.6, -18.4 + sin(a) * 3]; }; e(...u(i), ...u(i + 1), i); }
    },
    chapeau(P, K) { const y = K.w(2, .4); P.line(-10, -48 + y, 1, -40 + y, 'D', .8); boule(P, 'D', -10.4, -48.4 + y, 1.4, 1.4); P.begin(1).ball(-4.4, -42.6 + y, 4.8, 4.2).ball(-2, -40, 4, 2.4).commit('A', { bias: .04 }); P.path([[-8, -41.6 + y], [-5, -44 + y], [-1.6, -42.6 + y]], null, -.16); P.line(-.6, -49 + y, -8, -39 + y, 'D', .9); boule(P, 'D', -.2, -49.6 + y, 1.4, 1.4); }, // le chignon tient avec deux aiguilles
    autre(P, K, h) { const q = K.w(4, .8), [x, y] = [h[0] - 1, h[1] - 2]; RC.poser(P, ['...w...', '.w.w.w.', '..www..', 'wwwwwww', '..www..', '.w.w.w.', '...w...'], x - 4 + q * .3, y + 3, { w: ['eyewhite', .85] }); P.line(x - 6, y - 5 + q, x + 5, y + 3, 'D', .8); P.line(x + 6, y - 6 - q, x - 4, y + 3, 'D', .95); P.path([[x - 3, y + 3], [x - 8, y + 5], [x - 12, y]], 'eyewhite', .8); },
  };

  // ------------------------------------------------------------------ la fumée : un monsieur
  N.fumee = {
    ep: [8, -27], ep2: [9, -30], main: [9, 7], main2: [9, 9], tete: [.6, -43.4, 7.2], gant: 'eyewhite', revers: 'eyewhite', lueur: 0,
    pieds(P, K) {
      const u = sin(K.p.m * TAU), y = min(0, K.p.y + 3) * .5 - abs(u) * 4 * K.p.ma, x = K.p.x * .4; K.pot = [x, y]; P.use(xf(x, y, u * .1 * K.p.ma)); boule(P, 'ink', 0, -14, 6, 2, -.2);
      for (let i = 0; i < 4; i++) { const v = i / 3, q = K.T(-1, -27), X = (q[0] - x) * v + K.w(i * 1.6, 1.6), Y = -13 + (q[1] - y + 13) * v; boule(P, 'A', X, Y, 4 + v * 5, 3.6 + v * 3, i & 1 ? -.08 : -.02); }
      const id = P.begin().poly([[-6, -13], [6, -13], [7.6, -1], [7.4, 0], [-7.4, 0], [-7.6, -1]], { bevel: 2.6, curve: .7 }).commit('D'); P.begin().poly(rect(-7.6, -15.4, 7.6, -12, .6), { bevel: 1.4, curve: .6 }).commit('D', { bias: .06 }); P.begin().poly(rect(-8.4, -3, 8.4, 0, .6), { bevel: 1.2, curve: .5 }).commit('D', { bias: .02 }); fente(P, [[3, -11], [4.4, -8], [3, -6]]); sur(P, id, 'ink', [[-7, -13], [-3, -11.4], [1, -12.4], [6, -11], [7, -13]], .2, { net: 1 }); P.use(null);
    },
    corps(P, K) {
      nue(P, K, 'A', [[0, -27, 8.6], [-3.6, -30, 6.4], [5, -30, 6]], [[-5, -26, 3.6], [3, -23.6, 3.6]], -.08); nue(P, K, 'A', [[2, -40, 9.2], [-7, -40, 5], [-4, -35, 4.6]], [[-7.6, -41, 3.6]], .06);
      P.begin().poly([[2, -30], [-2.6, -32.4], [-2.6, -27.6]], { bevel: 1.2 }).commit('C'); P.begin().poly([[2, -30], [6.8, -32.4], [6.8, -27.6]], { bevel: 1.2 }).commit('C'); boule(P, 'C', 2, -29.9, 1.4, 1.4, .1);
      const y = -41.4; boule(P, 'eyewhite', 7.4, y, 3.2, 3.2, -.1, { edge: 1 }); K.regard(P, 1.6, y, { yeux: 'grand', e: 5.8 }); for (const [u, v] of [[-3, -1], [-3, 0], [-3, 1], [3, -1], [3, 0], [3, 1], [-1, -3], [0, -3], [1, -3], [-1, 3], [0, 3], [1, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) P.dot(7.4 + u, y + v, 'gold', v < 0 ? .85 : .6); P.path([[10, y + 3], [11, y + 7], [7, y + 11]], 'gold', .6); // le monocle
      const q = K.p.bouche ? 1 : 0; if (q) K.levres(P, 'trait', 4.6, -34); else K.bec = [4.6, -35]; P.begin(.6).lock(4.2, -36.8 - q, -9, .6 + K.w(1, .5), 4, -3).commit('eyewhite', { bias: .06 }); P.begin(.6).lock(4.4, -36.8 - q, 7.6, .4 + K.w(2, .5), 3.6, 2.8).commit('eyewhite'); // la moustache, en fumée elle aussi, mais entretenue
    },
    chapeau(P, K) { const s = K.p.bouche === 'yell' ? -3 : 0; RC.dans(P, xf(0, -46.4 + s, .1 + K.w(2, .04)), () => { const id = P.begin().poly([[-6, 0], [-6.8, -12], [6.8, -12], [6, 0]], { bevel: 2.4, curve: .7 }).commit('Bl'); sur(P, id, 'C', rect(-9, -4.4, 9, -1.6, .2), 0, { net: 1 }); P.begin().poly(spline([[-10.6, -.6], [0, -1.4], [10.6, -.6], [9, 1.4], [0, 2], [-9, 1.4]], true, 3), { bevel: 1.4 }).commit('Bl', { bias: .05 }); }); },
    autre(P, K, h) { P.begin().limb(h[0], h[1] - 2, 1, h[0] + 1.6, -1, 1).commit('Bl', { bias: .1 }); boule(P, 'gold', h[0], h[1] - 4.4, 2.1, 2, .04); }, // la canne
  };

  // ------------------------------------------------------------------ le couchant : vingt minutes, pas une de plus
  N.couchant = {
    ep: [13, -17], ep2: [13, -21], main: [6.6, 2], main2: [8, -2], gauche: [-14, -18, -5, 1], tete: [2, -34.8, 9], gant: 'B', revers: 'A',
    corps(P, K) {
      const h = { closed: 6, hurt: 4.4, sad: 3, happy: -2.4, angry: -2.4, wide: -2 }[K.p.oeil] || 0, y = -31 + h; K.dy = h; // le soleil monte et descend avec son humeur
      for (let i = 0; i < 9; i++) { const u = PI + (i + .5) / 9 * PI, r = 13.4 + (i & 1) * 1.6 + K.w(i, .7), l = i & 1 ? 3 : 5; P.line(1.6 + cos(u) * r, y + sin(u) * r, 1.6 + cos(u) * (r + l), y + sin(u) * (r + l), 'G', .5); }
      boule(P, 'G', 1.6, y, 11, 11, 0, { glow: .44 }); boule(P, 'G', 2, y - .6, 9.6, 9.6, 0, { edge: 0, glow: .62 }); boule(P, 'G', 2.8, y - 2, 7, 6.4, 0, { edge: 0, glow: .78 }); K.regard(P, 3, y - 1.4, { yeux: 'lourd', e: 6, p: ['G', .38] }); K.levres(P, 'sourire', 6, y + 3.4); P.dot(-1, y + 2, 'B', .7); P.dot(0, y + 2, 'B', .7);
      const banc = (m, y, b, L, i) => { const x = K.w(i, 1.5) - K.v * i; P.begin(1.4); for (const [u, v, r, q] of L) P.ball(x + u, y + v, r, q || r * .6); P.commit(m, { bias: b }); return x; };
      banc('A', -24, 0, [[-8, 0, 6, 2.6], [-14, 1.6, 5, 1.8], [9, .6, 6.6, 2.6], [15, 1.8, 4.4, 1.6], [0, 2, 9, 2.6]], 3); banc('B', -19.6, 0, [[-12, 0, 7, 2.8], [-3, -1.4, 6.4, 3], [6, 0, 8, 2.8], [15, .6, 5.4, 1.8]], 2); banc('C', -14.6, 0, [[-6, 0, 9, 3], [4, -1, 7.4, 3], [12, .6, 6.6, 2.4], [-13, 1.4, 5, 1.6]], 1); banc('D', -10, 0, [[-1, 0, 8, 2.2], [7, .4, 6, 1.8]], 0);
      for (const [x, Y, l] of [[-1, -23.4, 6], [1, -19.8, 4], [0, -15.4, 5], [2, -10.4, 3]]) { const q = K.w(Y, 1.4); P.line(x + q, Y, x + q + l, Y, 'G', .7); } // son reflet
      for (const [u, r, d] of [[0, 17, 0], [.09, 21, 1]]) { const t = K.a + 2.4 + u * TAU, x = cos(t) * r - 1, Y = -37 + sin(t) * 3 - d * 3; RC.poser(P, sin(K.a * 4 + d * 2) > 0 ? ['k...k', '.k.k.', '..k..'] : ['.....', 'kk.kk', '..k..'], x - 2, Y, { k: ['D', .8] }); }
    },
  };

  // ------------------------------------------------------------------ le brouillard : des gens s'y sont perdus ; l'un d'eux a ouvert une auberge
  const timide = (K) => K.g.arme < 0 && !K.p.ma && K.p.oeil !== 'happy' && !K.p.bouche;
  N.brouillard = {
    ep: [11, -19], ep2: [13, -23], main: (K) => (timide(K) ? [-12 + K.w(1, .4), 1] : [8, 2]), main2: (K) => (timide(K) ? [-1, 4] : [7, 0]), tete: [3.4, -34.4, 8.4], lueur: .3,
    corps(P, K) {
      const nappe = (y, L, b, i) => { const d = K.w(i * 1.3, 2.2) - K.v * i * 1.6; for (const [x0, x1, r = 1.7] of L) P.begin().limb(x0 + d, y, r * .7, (x0 + x1) / 2 + d, y, r).limb((x0 + x1) / 2 + d, y, r, x1 + d, y, r * .6).commit('A', { bias: b }); };
      nappe(-22, [[-20, -7, 1.6]], -.06, 4); nue(P, K, 'A', [[4, -28, 10.4], [-5, -26, 6.6], [12.4, -26, 6], [-1, -35, 6], [7.6, -35.6, 5.6]], [[-5.6, -29, 4], [6, -38, 3.4], [-1, -37, 3.6, .08]]);
      { const x = -14, y = -11; bouffees(P, K, 'A', x + 3.4, y - 14, { r: .9, h: 9, dx: 3, b: .06 }); P.begin().poly(rect(x + 2, y - 14, x + 4.8, y - 8, .2), { bevel: .8 }).commit('C', { bias: -.1 }); P.begin().poly(rect(x - 5, y - 6, x + 6, y + 9, .2), { bevel: 1 }).commit('B'); P.begin().poly([[x - 7, y - 4.6], [x - 3.4, y - 11], [x + 4, y - 11], [x + 7.6, y - 4.6]], { bevel: 1.4 }).commit('C');
        for (const u of [-3, 2]) RC.poser(P, ['gg', 'hg', 'gg'], x + u, y - 2.6, { g: ['G', .7], h: ['G', .95] }); P.line(x - 5, y - 2, x - 9, y - 2, 'wood', .7); P.begin().poly(rect(x - 11.4, y - 1, x - 5.8, y + 4.4, .4), { bevel: .8 }).commit('D', { shadow: [0, 0, 0] }); RC.poser(P, ['ww.', 'wwo', 'ww.'], x - 10, y, { w: ['gold', .95], o: ['gold', .6] }); } // « Au Bout du Chemin », quatre chambres
      nappe(-13.4, [[-7, 17, 1.9]], .02, 3); nappe(-9, [[-23, 2, 1.9], [7, 20, 1.5]], -.02, 2); nappe(-4.6, [[-16, 13, 2]], .02, 1); nappe(-.8, [[-8, -1, 1.2], [4, 11, 1.2]], -.06, 0);
      K.regard(P, 4, -29.6, { yeux: 'rond', e: 6.6 }); if (K.p.bouche) K.levres(P, 'trait', 7.4, -23.6); else K.bec = [7.4, -24]; if (K.p.oeil === 'open') { RC.poser(P, ['..k', 'kk.'], 2, -34.4, { k: ['ink', .3] }); RC.poser(P, ['k.', '.k'], 10, -34.4, { k: ['ink', .3] }); } for (const x of [0, 12]) { P.dot(x, -26.4, 'D', .75); P.dot(x + 1, -26.4, 'D', .75); }
    },
  };

  // ------------------------------------------------------------------ la pluie : elle a horreur d'être mouillée
  N.pluie = {
    ep: [10, -21], ep2: [12, -28], main: [8, 5], main2: [3, -5], tete: [1, -32, 8], lueur: 0,
    pieds(P, K) {
      for (let i = 0; i < 8; i++) { const u = (K.ph * 2 + i * .39) % 1, x = -11 + i * 3.2 - K.v * u * 7 + K.p.x * .6, y = -18 + u * 17; if (u < .86) { P.line(x, y, x - K.v * 1.4, y + 2, 'cloth', .8); P.dot(x, y + 3, 'cloth', .95); } else { P.dot(x - 2, -1.6, 'cloth', .9); P.dot(x + 1, -2, 'cloth', .9); } }
      for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 7, 5), b = i ? -.16 : 0; P.use(xf((i ? 6 : -5) + dx + K.p.x * .5, dy + min(0, K.p.y + 4) * .8)); P.begin(.6).limb(-1, -8.6, 3, -1, -3, 2.8).ball(2, -2.4, 4.4, 2.4).commit('Dl', { bias: b }); P.line(-4, -9.6, 2, -9.6, 'D', .95 + b); P.line(-4, -.6, 6, -.6, 'D', .24); } P.use(null); // des bottes, vides, mais très volontaires
    },
    dos(P, K) {
      const [X, Y] = [K.h2[0] - K.p.x, K.h2[1] - K.p.y], u = .1 + K.w(2, .03) - K.v * .16 + K.p.h2x * .01, [x, y] = [X - 7 + sin(u) * 4, Y - (K.nu ? 21 : 28)]; P.begin().limb(X, Y + 3, 1, x, y, 1).commit('wood', { bias: .16 }); // le parapluie
      RC.dans(P, xf(x, y, u), () => { const e = (k) => sin(k / 5 * PI - PI / 2) * 18, B = []; P.begin().poly([...Array(9)].map((_, i) => { const a = PI + i / 8 * PI; return [cos(a) * 18, sin(a) * 11 + 2]; }), { bevel: 5, curve: .8 }).commit('C'); const id = P.order; for (const k of [1, 3]) P.begin().poly([[0, -10], [e(k), 3], [e(k + 1), 3]], { bevel: 0 }).commit('B', { only: [id], relief: true }); for (let k = 0; k < 5; k++) { const m = (e(k) + e(k + 1)) / 2; P.begin().ball(m, 3.4, (e(k + 1) - e(k)) / 2 + .2, 2.4).commit('ink', { only: [id], edge: 0, bias: -.1 }); } P.line(0, -9, 0, -12, 'gold', .8); boule(P, 'gold', 0, -12.6, 1.2, 1.4); });
    },
    corps(P, K) {
      nue(P, K, 'A', [[-9.4, -24.6, 7.4], [0, -26, 10], [10, -25, 7.6], [-4, -32, 7.4], [5.6, -32, 7]], [[-9, -28, 4.4], [5.6, -35.6, 3.8], [-3, -35, 4.2, .08], [11, -27.6, 3.8]]); K.regard(P, 2.4, -28, { yeux: 'grand', e: 6 }); K.levres(P, 'trait', 5.6, -23); P.line(-1.6, -31.6, 1.4, -32.6, 'ink', .3); P.line(8, -32.6, 10, -31.6, 'ink', .3);
    },
  };

  // ------------------------------------------------------------------ la tornade : elle rend toujours. Presque toujours
  const VACHE = ['..........k..k.', 'k.wwwwwkkwwwww.', 'k.wwkkkkkwwwkwk', 'kwwwkkkkwwwwwww', '..wwwkkwwwwwppp', '..wwwwwwwkwwppp', '..wwwppwwkk....', '..w.w..w..w....', '..w.w..w..w....', '..k.k..k..k....'], PORTE = ['.rrrrr.', 'rrdddrr', 'rrdddrr', 'rrrrrrr', 'rrrrror', 'rrdddrr', 'rrdddrr', 'rrrrrrr', 'rrrrrrr'], POULE = ['....rr.', 'w...wk.', 'ww.wwwo', 'wwwwwr.', '.wwww..', '..o.o..'];
  N.tornade = {
    ep: [8, -26], ep2: [11, -33], main: [11, 7], main2: [9, 3], gauche: [-9, -29, -10, 4], tete: [1, -42, 9], lueur: 0,
    orbite(P, K, devant) { for (const [r, R, y, d, c] of [[VACHE, 19, -21, 2.6, { w: ['eyewhite', .85], k: ['ink', .2], p: ['j3', .7] }], [PORTE, 17, -45, .4, { r: ['D', .6], d: ['D', .36], o: ['gold', .95] }], [POULE, 21, -36, 4.6, { w: ['eyewhite', .9], r: ['scarf', .6], o: ['gold', .8], k: ['ink', .1] }]]) { const u = K.a + d, z = sin(u); if (z > 0 === devant) RC.poser(P, r, cos(u) * R - r[0].length / 2, y + z * 4 - 4, c); } },
    dos(P, K) { this.orbite(P, K, false); },
    corps(P, K) {
      const n = 9, R = (i) => 1.8 + i * i * .1 + i * .72, Y = (i) => -2 - i * 5, X = (i) => sin(K.a * 2 - i * .8) * (.8 + i * .2) + K.v * (4 - i) * 1.3; for (const [x, r] of [[-8, 2.6], [7, 3], [-2, 2.2], [2.6, 1.8]]) boule(P, 'B', x + K.w(x, 1.6), -r * .5, r * 1.7, r, -.06);
      for (const [i, d, l] of [[7.6, -1, 8], [5.6, -1, 6], [4, 1, 6], [6.6, 1, 8], [2.6, -1, 5]]) P.begin().lock(X(i) + d * R(i) * .7, Y(i), d * (l + K.w(i, 1.4)), -2 + K.w(i + 2, 1.2), 3, d * 2.4).commit('A', { bias: d < 0 ? -.1 : 0 });
      P.begin(2); for (let i = 0; i < n; i++) P.ball(X(i), Y(i), R(i), 3.6); const id = P.commit('A'); // l'entonnoir, puis le vent qui s'enroule dessus
      for (let j = 0; j < 7; j++) { const z = (j + K.ph * 3) % 7 + .4, L = []; for (let q = 0; q <= 8; q++) { const u = PI - q / 8 * PI, i = z + q / 8 * 1.1; if (i > 8.2) break; L.push([X(i) + cos(u) * R(i) * .96, Y(i) + sin(u) * 2.6]); } if (L.length > 2) { P.path(L, null, -.2); P.path(L.map((v) => [v[0], v[1] + 1]), null, -.12); P.path(L.map((v) => [v[0], v[1] - 1]), null, .12); } }
      const x = X(8), y = Y(8); P.begin().ball(x, y - 1.6, R(8) - 1, 2.6).commit('A', { only: [id], bias: -.24, edge: 1 }); P.begin().ball(x + .8, y - 1.2, R(8) - 5, 1.3).commit('A', { only: [id], bias: -.42, edge: 0 }); const q = X(6) * .6; K.regard(P, 2 + q, -32.6, { yeux: 'rond', e: 6.4 }); if (K.p.oeil === 'open') { RC.poser(P, ['..k', 'kk.'], q, -37.4); RC.poser(P, ['k..', '.kk'], 7.6 + q, -37.4); } K.levres(P, 'dents', 5 + q, -27.4);
    },
    devant(P, K) { this.orbite(P, K, true); },
  };
  RC.espece('nuage', { pen: [176, 160, 78, 132], allure: 'flotte', haut: 4, fight: { front: 13, hit: [2, 28], reach: 26, shadow: [30, 6, 0], chips: ['#e8eef8', '#8098ba'] }, dessin: derouler(N, 'ciel', 'orage', mainNue) });

  /* ================= ASTRE =================
     Des gens d'en haut. Choix : astre (etoile, croissant, soleil, comete, eclipse, planete, constellation). */
  const Z = {};
  /* un gant sans bras ; son revers devient métal quand il porte l'armure */
  function gant(P, K, S, H, loin) { const b = loin ? -.16 : .02, m = K.f.gant || 'B', c = K.fer && !loin ? K.fer : K.f.revers || m; P.use(xf(H[0], H[1], clamp(K.p[loin ? 'wb' : 'wa'] * .3, -.5, .4))); P.begin().poly([[-7, -3.6], [-2.6, -2.6], [-2.6, 2.8], [-7, 3.8]], { bevel: 1.6, curve: .5 }).commit(c, { bias: b + .05 }); P.begin(.8).ball(0, 0, 3.7, 3.4).ball(1.6, -2.8, 1.5, 1.8).commit(m, { bias: b }); P.line(1, .4, 3, .4, null, -.16); P.use(null); }
  const scintille = (P, x, y, r, m = 'G') => { P.dot(x, y, m, .98); for (let i = 1; i <= r; i++) for (const [u, v] of [[i, 0], [-i, 0], [0, i], [0, -i]]) P.dot(x + u, y + v, m, .95 - i / (r + 1) * .5); };
  /* un regard de lumière, pour les visages noirs */
  const lueurs = (P, K, style, x, y, q) => { const e = K.p.oeil, clos = { blink: 1, closed: 1, happy: 1, hurt: 1 }[e]; K.regard(P, x, y, Object.assign({ yeux: clos ? 'braise' : style }, q, e === 'open' ? null : { s: ['G', .85] })); };
  Object.assign(RC.OEIL, { piDiva: [['h..h.h', '.hhhhh', '.hwwkh', '..hhh.'], ['h.h', 'hhh', 'wkh', 'hh.']], piAstre: [['..h..', '.hhh.', 'hhkhh', '.hhh.', '..h..'], ['.h.', 'hkh', '.h.']] });

  // ------------------------------------------------------------------ l'étoile : elle est tombée ; on a fait des vœux au lieu de l'aider
  Z.etoile = {
    ep: [6, -22], ep2: [6, -22], main: [11, 4], gauche: [-6, -23, -11, 1], miroir: 1, tete: [.6, -30, 7],
    bras(P, K, S, H, loin) { if (!loin) { P.begin().ball(H[0], H[1], 3, 2.8).commit('A', { bias: .04 }); P.dot(H[0] + 1, H[1] - 1, 'A', .98); } },
    corps(P, K) {
      P.use(null); const c = K.T(0, -21), n = K.T(K.w(2, .8) - K.v * 5, -41 + (K.nu ? 0 : 4)), J = [0, 1].map((i) => { const [dx, dy] = RC.pas(K.p, i, 2, 6, 5); return [(i ? 9 : -9) + dx + K.p.x * .5, -2.4 + dy + min(0, K.p.y + 4) * .8]; }); K.J = J;
      P.begin(3.4).ball(c[0], c[1], 8.6, 8).limb(c[0], c[1], 7, n[0], n[1], 1.9); for (const [x, y] of J) P.limb(c[0], c[1] + 2, 6.6, x, y, 2.4); const b = P.limb(c[0], c[1] - 2, 6, K.h2[0], K.h2[1], 2).limb(c[0], c[1] - 1, 5.8, K.h[0], K.h[1], 2.1).commit('A');
      P.use(K.C); for (const [x, y, r] of [[-7, -15, 1.6], [6.4, -12.4, 1.3], [-3.4, -33, 1.2]]) { P.begin().ball(x, y, r).commit('A', { only: [b], edge: 0, bias: -.24 }); P.dot(x + 1, y + 1, 'A', .95); } fente(P, [[8, -25], [6, -22], [8, -19]]);
      K.regard(P, 2, -23.4, { yeux: 'grand', e: 6 }); K.levres(P, 'sourire', 5, -18.4); for (const x of [-2, 9]) { P.dot(x, -20, 'D', .7); P.dot(x + 1, -20, 'D', .7); }
      RC.dans(P, xf(-8, -26, -.5), () => { P.begin().poly(rect(-1.6, -4.6, 1.6, 4.6, .8), { bevel: 1 }).commit('B', { shadow: [0, 1, .2] }); P.begin().poly(rect(-4.6, -1.6, 4.6, 1.6, .8), { bevel: 1 }).commit('B'); P.dot(0, 0, 'B', .3); }); // deux sparadraps en croix
      P.use(xf(J[0][0], J[0][1], .2)); P.begin().poly(rect(-4, -4.4, 4, -1.6, .4), { bevel: 1, curve: .5 }).commit('B', { bias: -.02 }); P.line(-3, -2, 3, -4, 'B', .4); P.use(K.C); // une cheville bandée
      for (let i = 0; i < 3; i++) { const u = K.a + i * TAU / 3, x = K.w(2, .8) - K.v * 5 + cos(u) * 9, y = -41 + sin(u) * 2.6; if (K.nu && (sin(u) > 0 || abs(cos(u)) > .4)) scintille(P, x, y, sin(u) > 0 ? 1 : 0, 'C'); }
    },
    plaque(P, K) { // elle porte l'armure par les pointes
      P.use(null); const c = K.T(0, -21), bout = (x, y, r, l, i) => { const a = atan2(y - c[1], x - c[0]); P.use(xf(x, y, a)); P.begin().poly([[-l, -r * 1.25], [-l * .4, -r], [2.6, -1.2], [3.4, 0], [2.6, 1.2], [-l * .4, r], [-l, r * 1.25]], { bevel: 2.4, curve: .7 }).commit(K.fer, { bias: i ? -.1 : 0, shadow: [0, 1, .2] }); P.line(-l + 1.4, -r, -l + 1.4, r, K.fer, .95); };
      const J = K.J; bout(J[1][0], J[1][1], 4, 6.4, 1); bout(J[0][0], J[0][1], 4, 6.4, 0); bout(K.h2[0], K.h2[1], 3.4, 7, 1); if (K.nu) bout(...K.T(K.w(2, .8) - K.v * 5, -41), 3.4, 8, 0); P.use(K.C); RC.plaque(P, K.g, [[-9, -15], [0, -13.4], [9, -15], [9, -11], [0, -9], [-9, -11]], { bv: 1.6, lisse: false }); boule(P, K.fer, .4, -11.4, 3, 2.8, .1); P.dot(0, -12, K.fer, .98); RC.ornement(P, K.g, -11, -25, -.9, .8); // et une ceinture de championne
    },
  };

  // ------------------------------------------------------------------ le croissant : il compte les moutons ; il lui en manque un
  Z.croissant = {
    ep: [6, -20], ep2: [7, -24], main: [10, 4], main2: [8, -3], tete: [1, -38, 7.4], gant: 'eyewhite', revers: 'B', lueur: .6,
    dos(P, K) { P.use(K.C); const [x, y] = [7.4, -12], s = K.w(3, 1.6) - K.v * 5; P.line(x, y, x + s * .6, y + 7, 'eyewhite', .7); RC.dans(P, xf(x + s * .8, y + 10, s * .08), () => { const L = []; for (let i = 0; i < 10; i++) { const u = i / 10 * TAU - PI / 2, r = i & 1 ? 1.8 : 4; L.push([cos(u) * r, sin(u) * r]); } P.begin().poly(L, { bevel: 1.4 }).commit('G', { glow: K.dort ? .4 : .7 }); }); }, // sa veilleuse
    corps(P, K) {
      const L = []; for (let i = 0; i <= 14; i++) { const u = -.92 - i / 14 * (TAU - 1.84); L.push([-2 + cos(u) * 15, -26 + sin(u) * 15]); } L.push([5, -17], [1.4, -18.6], [3.4, -20.6], [1, -21.6], [3, -23.2], [7.6, -25.4], [6.6, -27.6], [1.6, -30.4], [2.4, -34]);
      const id = P.begin().poly(L, { bevel: 6, curve: .8 }).commit('A'); for (const [x, y, r] of [[-10.4, -31, 2.6], [-12.6, -23, 1.7], [-7.6, -16.6, 2.2], [-3, -37, 1.6]]) { P.begin().ball(x, y, r, r * .9).commit('A', { only: [id], edge: 0, bias: -.18 }); P.path([[x - r, y + 1], [x, y + r], [x + r, y + 1]], 'A', .96); }
      K.oeil = [-1.6, -28.4]; const e = K.p.oeil; if (e === 'open') { RC.poser(P, ['kkkk', '.kkk', '..k.'], -3.6, -29.4); P.path([[-4, -32.6], [-2, -33.4], [0, -32.8]], 'ink', .3); } else RC.yeux(P, 'grand', -1.6, -28.4, e, { e: 0 }); K.levres(P, 'trait', -.6, -21); P.dot(-5, -24, 'D', .7); P.dot(-4, -24, 'D', .7); P.dot(-5, -23, 'D', .75); P.dot(-4, -23, 'D', .8);
      if (K.dort || K.p.oeil === 'blink') for (const [d, x] of [[0, 0], [.5, 3]]) { const u = (K.ph + d) % 1; RC.poser(P, u > .3 ? ['www', '.w.', 'www'] : ['ww', 'ww'], 9 + x + u * 5, -32 - u * 14, { w: ['eyewhite', .95 - u * .4] }); }
    },
    chapeau(P, K) { // le bonnet de nuit, trop long
      const s = K.w(2, 1.4), L = [[3, -38.6, 6], [-1.4, -45.4, 5], [-9, -48 + s * .3, 4], [-16 - K.v * 4, -43 + s, 3], [-19 - K.v * 7, -36 + s * 1.4 - K.v * 4, 2]]; for (let i = L.length - 1; i > 0; i--) P.begin().limb(...L[i], ...L[i - 1]).commit(i & 1 ? 'B' : 'C', { edge: 2, shadow: [0, 1, .16] }); boule(P, 'eyewhite', L[4][0] - .4, L[4][1] + 3, 2.9, 2.8, 0, { tex: grain(.2, 1) }); P.begin(.6).limb(-3.4, -37.6, 2.3, 8.6, -35, 2.1).commit('eyewhite', { tex: grain(.14, 1), shadow: [0, 1, .2] });
    },
    plaque(P, K) { const L = [], M = []; for (let i = 0; i <= 8; i++) { const u = 2.86 - i / 8 * 2; L.push([-2 + cos(u) * 15.8, -26 + sin(u) * 15.8]); M.unshift([-2 + cos(u) * 9.4 + 1, -26 + sin(u) * 9]); } RC.plaque(P, K.g, [...L, ...M], { bv: 2.6, lisse: false, filet: M.slice(1, 8).map(([x, y]) => [x * 1.24 + .5, y + 2.4]) }); RC.ornement(P, K.g, -13, -20, -1.4, .9); },
    autre(P, K, h) { P.use(xf(h[0], h[1] + 3, .16 + K.w(3, .06))); P.begin().poly(spline([[-7, -4], [0, -5], [7, -4], [6, 1], [7, 6], [0, 5.4], [-7, 6], [-6, 1]], true, 3), { bevel: 3.4, curve: .8 }).commit('C'); for (const x of [-4, 0, 4]) P.line(x, -4, x, 5, 'eyewhite', .8); P.use(null); }, // l'oreiller ne le quitte pas
  };

  // ------------------------------------------------------------------ le soleil : il s'est décerné une médaille
  Z.soleil = {
    ep: [9, -20], ep2: [10, -26], main: [8.6, 5], main2: [9, -3], tete: [.6, -34, 9.4], gant: 'eyewhite', revers: 'C',
    corps(P, K) {
      const n = 12, r0 = K.p.oeil === 'happy' || K.fx > .3 ? 1.4 : K.p.oeil === 'hurt' || K.dort ? -2 : 0; for (let i = 0; i < n; i++) { const u = (i + K.ph) / n * TAU * 1, l = (i & 1 ? 17.6 : 20.4) + r0 + K.w(i * 2, .6), d = .17; if (!K.nu && sin(u) < -.5) continue; P.begin().poly([[cos(u - d) * 11, -26 + sin(u - d) * 11], [cos(u) * l - K.v * 3, -26 + sin(u) * l], [cos(u + d) * 11, -26 + sin(u + d) * 11]], { bevel: 1.4 }).commit('G', { glow: i & 1 ? .4 : .56 }); }
      boule(P, 'A', 0, -26, 12.6, 12.4, .04); boule(P, 'A', 2.4, -29, 8, 7, .08, { edge: 0, only: [P.order] });
      K.regard(P, 2.6, -28.4, { yeux: 'lourd', e: 6.4, p: ['A', .42], s: ['A', .16] }); boule(P, 'A', 8, -24.4, 2.3, 1.9, .06, { edge: 1 }); K.levres(P, 'sourire', 5.4, -20.6); for (const x of [-3, 11]) { P.dot(x, -24, 'D', .7); P.dot(x + 1, -24, 'D', .7); P.dot(x, -23, 'D', .8); }
      if (!K.fer) { P.begin().poly([[-13, -27], [-10.4, -31], [8.4, -14.6], [4, -12.6]], { bevel: 1.4 }).commit('C', { shadow: [0, 1, .16] }); }
    },
    plaque(P, K) { RC.plaque(P, K.g, [[-12.6, -21], [-6, -17.4], [2, -16.4], [9, -17.4], [12.6, -21], [10.6, -15.4], [6, -12], [0, -10.8], [-6, -12], [-10.6, -15.4]], { bv: 2.6, lisse: false, filet: [[-8, -16.6], [0, -13.4], [8, -16.6]] }); RC.plaque(P, K.g, [[-15, -27], [-11, -29.4], [-8, -26], [-9.6, -21], [-14.6, -22]], { bv: 2.2 }); RC.ornement(P, K.g, -12, -26, -.8, .9); },
    devant(P, K) { const x = 2.4, y = -13.6 + K.w(2, .4); P.begin().poly([[x - 3, y], [x - 3.6, y + 7], [x - .6, y + 5.4]], { bevel: .8 }).commit('C', { bias: -.06 }); P.begin().poly([[x + 3, y], [x + 4, y + 6.6], [x + .8, y + 5.4]], { bevel: .8 }).commit('C', { bias: .04 }); boule(P, 'D', x, y, 3.6, 3.5, .04); P.line(x, y - 1, x, y + 1, 'D', .1); P.dot(x - 1, y - 1, 'D', .1); }, // la médaille : premier prix, jury unique
    autre(P, K, h) { P.use(xf(h[0], h[1], -.1 + K.w(3, .06))); P.begin().limb(0, 3, 1.3, 0, -4, 1.1).commit('gold'); P.begin().ball(0, -9.4, 4.8, 5.8).commit('gold'); P.begin().ball(0, -9.4, 3.2, 4.2).commit('cloth', { edge: 1, bias: .16 }); boule(P, 'A', .2, -8.8, 2.3, 2.3, .1, { edge: 0 }); P.dot(-.6, -9.6, 'ink', .1); P.dot(1, -9.6, 'ink', .1); P.dot(-1.6, -12, 'eyewhite', .98); P.use(null); }, // le miroir : il s'y plaît
  };

  // ------------------------------------------------------------------ la comète : soixante-seize ans de retard
  Z.comete = {
    ep: [11, -21], ep2: [12, -26], main: [8, 5], main2: [8, 1], tete: [4, -31, 8.4], gant: 'B', revers: 'C', lueur: .7,
    dos(P, K) { // la traîne
      const v = 1 + max(0, K.v) * .4, M = [[2, -31, -24, -11, 7, 0], [-1, -27, -33, -8, 8, 1], [0, -22, -27, -1, 8, 2], [2, -18, -19, 3, 6, 3], [1, -29, -15, -9, 6, 4]]; for (const [k, g] of [[1, .24], [.8, .44], [.56, .66], [.34, .9]]) { P.begin(1.2).ball(3, -25, 9 * k, 9 * k); for (const [x, y, dx, dy, w, i] of M) P.lock(x, -25 + (y + 25) * k, (dx * v + K.w(i, 1.6)) * k ** .8, dy * k + K.w(i * 1.3, 2.2) - K.p.y * .3, w * k * 1.1, K.w(i, 2.4)); P.commit('G', { edge: k === 1 ? 2 : 0, glow: g }); }
      for (let i = 0; i < 6; i++) { const u = (K.ph + i / 6) % 1; if (u < .9) scintille(P, -10 - u * 26 * v, -26 - u * 10 + sin(i * 2.2) * 6, u < .4 ? 1 : 0); }
    },
    corps(P, K) {
      const id = bloc(P, 'A', [[-6.6, -25], [-4.4, -32], [2, -35.6], [9, -34], [13.4, -28], [13, -21], [8, -15.6], [0, -15], [-5, -19]], -.04, { bv: 3, cv: .5 }); face(P, id, 'A', [[-4.4, -32], [2, -35.6], [9, -34], [13.4, -28], [6, -30], [0, -29.6]], [.2, -.84], .03); face(P, id, 'A', [[-6.6, -25], [-4.4, -32], [0, -29.6], [-1.4, -20], [-5, -19]], [-.6, -.1]); face(P, id, 'A', [[-5, -19], [-1.4, -20], [9, -19], [8, -15.6], [0, -15]], [-.1, .7]); fente(P, [[-3, -27], [-1, -24], [-3, -21]]);
      K.regard(P, 4.6, -26, { yeux: 'rond', e: 6.4 }); if (K.p.oeil === 'open') { RC.poser(P, ['..k', 'kk.'], 2.4, -31); RC.poser(P, ['k.', '.k'], 10.4, -31); } K.levres(P, 'dents', 7.6, -20.6); const u = (K.ph * 2) % 1; if (!K.dort) { P.dot(-2 - u * 5, -31 - u * 4, 'cloth', .95); P.dot(-3 - u * 5, -31 - u * 4, 'cloth', .7); }
      P.begin().poly([[1.6, -15.6], [5.4, -15.4], [4.4, -12.6], [1.6, -13]], { bevel: .8 }).commit('C', { bias: .06 }); P.begin().lock(2.6, -13.4, -15 - K.v * 4, 5 - K.v * 7 + K.w(2, 1.6), 4.6, -2.4).commit('C'); // la cravate a pris du retard aussi
    },
    plaque(P, K) { RC.plaque(P, K.g, [[-6.4, -20.4], [2, -17.4], [13, -20.4], [11.4, -14.6], [4.4, -12], [-3, -13.6]], { bv: 2.4, filet: [[-3, -17], [4, -14.6], [10, -17]] }); RC.plaque(P, K.g, [[-8.6, -28], [-4.6, -30.6], [-1.4, -27], [-3.4, -21.6], [-8, -22.6]], { bv: 2.2 }); RC.ornement(P, K.g, -5.4, -27, -.9, .9); },
    autre(P, K, h) { const [x, y] = [h[0] + 3.4, h[1] - 3]; P.path([[h[0], h[1]], [h[0] + 1, h[1] + 4], [h[0] - 5, h[1] + 6]], 'gold', .6); boule(P, 'gold', x, y - 5.4, 1.4, 1.2); boule(P, 'gold', x, y, 4.8, 4.8); boule(P, 'eyewhite', x, y, 3.4, 3.4, 0, { edge: 1 }); const u = K.a * 3; P.line(x, y, x + cos(u) * 2.6, y + sin(u) * 2.6, 'ink', .1); P.line(x, y, x, y - 2, 'ink', .1); }, // la montre : elle avance, elle
  };

  // ------------------------------------------------------------------ l'éclipse : rare, donc chère
  Z.eclipse = {
    ep: [10, -21], ep2: [11, -26], main: [9, 5], main2: [8, -3], tete: [.6, -33, 9], gant: 'B', lueur: .7,
    corps(P, K) {
      const n = 13; for (const [k, g] of [[1, .2], [.72, .42], [.46, .68]]) { P.begin(1).ball(0, -26, 12 + 1.6 * k, 11.8 + 1.6 * k); for (let i = 0; i < n; i++) { const u = i / n * TAU + .24, l = (6 + (i * 7 % 5) * 2.2 + (abs(cos(u)) > .8 ? 4 : 0) + K.fx * 4 + K.w(i * 1.7, 1.4)) * k * (K.dort ? .6 : 1); if (!K.nu && sin(u) < -.6) continue; P.lock(cos(u) * 9, -26 + sin(u) * 9, cos(u) * (l + 2) - K.v * l, sin(u) * (l + 2) + K.w(i, 1), 6.4 * (.5 + k * .5), (i & 1 ? 2 : -2) + K.w(i, 1)); } P.commit('G', { edge: k === 1 ? 2 : 0, glow: g }); }
      boule(P, 'Al', 0, -26, 12, 11.8, -.16); const A = []; for (let i = 0; i <= 9; i++) { const u = -1.5 + i / 9 * 2.1; A.push([cos(u) * 11.4, -26 + sin(u) * 11.2]); } P.path(A, 'G', .8); P.path(A.slice(1, 7).map(([x, y]) => [x - 1, y]), 'G', .5); // le premier rayon qui revient
      { const r = 2 + (sin(K.a * 2) > 0 ? 1 : 0) + (K.fx > .3 ? 2 : 0); boule(P, 'G', 8.6, -33.4, 2.4, 2.4, 0, { edge: 0, glow: .9 }); scintille(P, 9, -34, r + 1, 'eyewhite'); }
      lueurs(P, K, 'piDiva', 1.6, -27, { e: 7 }); K.bec = [5, -20]; if (K.p.bouche) RC.bouche(P, 'sourire', 5, -20, K.p.bouche, { k: ['C', .66], m: ['maw', .5], t: ['C', .85], w: ['eyewhite', .95] }); else RC.poser(P, ['.r.r.', 'RrrrR', '.rrr.'], 2.6, -21.4, { r: ['C', .72], R: ['C', .5] }); P.dot(-1.6, -21.6, 'eyewhite', .8); // une mouche, à droite du sourire
      for (let i = 0; i < 9; i++) { const u = i / 8 * PI, x = -cos(u) * 11.4, y = -16.6 + sin(u) * 3.6; boule(P, 'eyewhite', x, y, 1.6, 1.5, i & 1 ? -.1 : .04); } // un collier de perles : des lunes, dit-elle
    },
    plaque(P, K) { RC.plaque(P, K.g, [[-10.4, -16], [0, -12.4], [10.4, -16], [8, -10.4], [0, -7.4], [-8, -10.4]], { bv: 2.4, filet: [[-7, -12.6], [0, -10], [7, -12.6]] }); RC.plaque(P, K.g, [[-15, -26.6], [-11, -29], [-8, -25.4], [-9.6, -20.4], [-14.6, -21.4]], { bv: 2.2 }); RC.ornement(P, K.g, -12, -25.6, -.8, .9); },
    autre(P, K, h) { const o = .5 + .5 * abs(sin(K.a)) * .3 + K.fx * .3; P.use(xf(h[0], h[1], .3)); for (let i = 0; i < 6; i++) { const u = -PI / 2 + (i - 2.5) * .36 * o * 1.7; P.begin().poly([[0, 0], [cos(u - .15) * 13, sin(u - .15) * 13], [cos(u) * 14, sin(u) * 14], [cos(u + .15) * 13, sin(u + .15) * 13]], { bevel: 1 }).commit(i & 1 ? 'C' : 'D', { shadow: [1, 0, .12] }); } boule(P, 'gold', 0, 0, 1.4, 1.4); P.use(null); }, // l'éventail
  };

  // ------------------------------------------------------------------ la planète : ses deux lunes ne se parlent plus
  /* une lune, boudeuse ; elle fait la main */
  function lune(P, K, S, H, loin) { const m = loin ? 'B' : 'D', r = loin ? 4 : 4.8, b = loin ? -.08 : .02, d = loin ? -1 : 1; boule(P, m, H[0], H[1], r, r * .96, b); P.dot(H[0] - d * 2, H[1] + 2, m, .2); P.dot(H[0] + d * -1, H[1] - 3, m, .3); const x = H[0] + d * 1.4, y = H[1]; if (K.dort) { P.dot(x - 1, y, 'ink', .2); P.dot(x + 1, y, 'ink', .2); } else { P.line(x - 2, y - 2, x - 1, y - 1, 'ink', .2); P.line(x + 1, y - 1, x + 2, y - 2, 'ink', .2); P.dot(x - 1, y, 'ink', .1); P.dot(x + 1, y, 'ink', .1); } P.path([[x - 1, y + 3], [x, y + 2], [x + 1, y + 3]], 'ink', .2); }
  Z.planete = {
    ep: [12, -18], ep2: [13, -26], main: [9, 3], gauche: [-13, -26, -8, -5], miroir: 1, tete: [.6, -33, 9], bras: lune, lueur: 0,
    anneau(P, K, devant) { const n = 12, t = -.16 + K.w(1, .03), c = cos(t), q = sin(t), m = K.fer || 'C', pt = (i, r) => { const u = (devant ? 0 : PI) + i / n * PI, x = cos(u) * r, y = sin(u) * r * .27; return [x * c - y * q, -22.6 + x * q + y * c]; }; for (const [r, w, b] of K.fer ? [[20, 2.3, .02]] : [[21.4, 1.2, .1], [18.4, 1.7, -.06]]) { P.begin(.4); for (let i = 0; i < n; i++) P.limb(...pt(i, r), w, ...pt(i + 1, r), w); P.commit(m, { bias: b + (devant ? 0 : -.2), shadow: devant ? [0, 2, .22] : [0, 0, 0] }); } if (K.fer && devant) for (const i of [2, 4, 6, 8, 10]) P.dot(...pt(i, 20), m, .98); },
    dos(P, K) { this.anneau(P, K, false); },
    corps(P, K) {
      const id = boule(P, 'A', 0, -26, 12.6, 12.4), bande = (y, h, m, b, i) => { const L = [], M = []; for (let j = 0; j <= 8; j++) { const x = -14 + j * 3.5, c = (1 - (x / 14) ** 2) * 2.2 - x * .14; L.push([x, y + c + sin(K.a + j * 1.3 + i) * .7]); M.unshift([x, y + h + c + sin(K.a + j * 1.1 + i * 2) * .7]); } P.begin().poly([...L, ...M], { bevel: 0 }).commit(m, { only: [id], edge: 0, relief: true, bias: b }); };
      bande(-37.6, 3, 'B', 0, 0); bande(-31.4, 2, 'A', -.14, 1); bande(-23.4, 3.4, 'B', -.02, 2); bande(-17.6, 2, 'A', -.16, 3); P.begin().ball(-6.6, -24.4, 3.4, 2.2, .1).commit('D', { only: [id], edge: 1 }); P.dot(-6.6, -24.6, 'D', .9); P.dot(-5.6, -24.6, 'D', .85); // une tempête, vieille de trois siècles ; il n'en parle pas
      this.anneau(P, K, true); K.regard(P, 2.6, -30, { yeux: 'rond', e: 6.6 }); K.levres(P, 'trait', 6, -25);
    },
    plaque(P, K) { RC.plaque(P, K.g, [[-7.6, -16.4], [0, -15], [8.4, -17], [5.6, -13], [0, -11.6], [-5, -13]], { bv: 2.2 }); },
  };

  // ------------------------------------------------------------------ la constellation : un cygne, dit-on ; de face, une casserole
  Z.constellation = {
    ep: [4, -19], ep2: [7, -22], main: [15, 4], main2: [9, -2], tete: [8.6, -40.8, 6.6], lueur: .5,
    bras(P, K, S, H, loin) { fil(P, [S, [(S[0] + H[0]) / 2 + K.w(2, .5), (S[1] + H[1]) / 2 + 2.4], H], 'B', loin ? .55 : .85); boule(P, 'G', H[0], H[1], loin ? 1.8 : 2.5, loin ? 1.8 : 2.5, 0, { glow: loin ? .6 : .85 }); scintille(P, H[0], H[1], loin ? 2 : 4); },
    pieds(P, K) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(K.p, i, 2, 6, 5), h = K.T(i ? 4 : -5, -13), x = (i ? 6 : -5) + dx + K.p.x * .5, y = -1.6 + dy + min(0, K.p.y + 4) * .7; fil(P, [h, [(h[0] + x) / 2 - 1.6, (h[1] + y) / 2], [x, y]], 'B', i ? .55 : .85); scintille(P, x, y, i ? 1 : 2); P.line(x, y + 1, x + 3, y + 1, 'B', i ? .5 : .8); } },
    corps(P, K) {
      const s = K.w(2, 1) - K.v * 3, id = P.begin(3).ball(-2, -18, 12.4, 7.6).limb(-12, -20, 4, -20 - K.v * 2, -26 + s, 1).limb(6, -18, 5.4, 12, -26, 3.8).limb(12, -26, 3.8, 8.6, -33, 3.6).ball(9.4, -37.6, 6.2, 5.8).commit('A', { bias: -.06 }), aile = P.begin(1).lock(3, -20, -20 - K.v * 4, -9 + s, 11, -3).lock(1, -18, -17 - K.v * 3, -3 + s * .7, 8, -2).commit('A', { bias: .08 }), S = [[9.4, -42], [12, -31], [13, -25], [5, -19], [-4, -13.4], [-11, -19], [-18, -26 + s], [-15, -30 + s], [-3, -24]];
      for (const [x, y, t] of [[-6, -20, .7], [0, -15, .5], [3, -22, .6], [-9, -15, .5], [11, -22, .6], [-10, -25, .7], [6, -36, .5]]) if (sin(K.a + x) > -.6) P.dot(x, y, 'B', t); // la poussière d'étoiles
      for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 8], [8, 7], [5, 8]]) P.line(...S[i], ...S[j], 'B', .75); S.forEach(([x, y], i) => scintille(P, x, y, i % 3 === 0 ? 2 : 1));
      P.begin().poly([[14.6, -39.4], [21, -37], [14.6, -34.6]], { bevel: 1.4 }).commit('D'); P.line(15, -37, 19, -37, 'D', .2); if (K.p.bouche && K.p.bouche !== 'grin') { P.begin().poly([[14, -35], [19, -33], [14, -32.6]], { bevel: 1 }).commit('D', { bias: -.1 }); } K.bec = [18, -36]; lueurs(P, K, 'piAstre', 9, -37.6, { e: 5 });
    },
    plaque(P, K) { RC.plaque(P, K.g, [[-11, -19], [-3, -24], [5, -19.4], [8, -15], [3, -11], [-4, -10.4], [-9, -13]], { bv: 2.4, lisse: false, filet: [[-8, -17], [-3, -20.6], [3, -17], [-3, -13.4], [-8, -17]] }); RC.ornement(P, K.g, -3, -21, 0, .9); },
  };
  RC.espece('astre', { pen: [176, 156, 78, 128], allure: 'flotte', haut: 4, fight: { front: 13, hit: [2, 26], reach: 26, shadow: [28, 6, 0], chips: ['#ffe480', '#a8d8ff'] }, dessin: derouler(Z, 'astre', 'etoile', gant) });
});
