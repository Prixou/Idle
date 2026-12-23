/* portraits-dessin.js : les visages des dialogues. Un buste fait 96 × 96 pixels, un visage de liste 32 × 32 ou 24 × 24.
   Les volumes (crâne, cheveux, habits) sont sculptés au crayon ; le regard, les sourcils et la bouche se posent pixel par
   pixel, avec un dessin à part pour les petites tailles. Repère de la tête : origine sous le menton, regard vers +x. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, xf, mul, ap, spline, clamp, lerp, Pen } = RIG, TAU = Math.PI * 2;

  /* ---------- matières propres aux portraits ---------- */
  const PEAU = { amb: .3, dif: .56, wrap: .35 }, CHEV = { amb: .16, dif: .66 };
  mat('vPale', '#2c1830', ['#5d3a58', '#95657a', '#cb9893', '#f0c8b0', '#ffe6d0', '#fffaf0'], PEAU);
  mat('vBrune', '#2a1018', ['#4a2028', '#7a3a34', '#a65b40', '#cc8455', '#ebb27c', '#ffdca8'], PEAU);
  mat('vNoire', '#16081a', ['#2b142a', '#4a2432', '#6f3a38', '#965640', '#be7e54', '#e8b27c'], PEAU);
  mat('vRoux', '#2c0c14', ['#4c1420', '#7e2822', '#b44a26', '#df7a32', '#f8ae55', '#ffdc94'], CHEV);
  mat('vBlond', '#3a1c18', ['#6a3a22', '#9c6428', '#cc9636', '#eec456', '#ffe690', '#fffad0'], CHEV);
  mat('vRose', '#38102e', ['#641e48', '#9c3462', '#d0567e', '#f0869c', '#ffb8bc', '#ffe6de'], CHEV);
  mat('vMousse', '#081a1c', ['#0f2c2c', '#1c4a3a', '#306c46', '#569256', '#92bc6c', '#d2e09a'], { amb: .18, dif: .62 });
  mat('vViolet', '#160a2c', ['#26124a', '#421f70', '#673496', '#9458b8', '#c48cd8', '#eec6f0'], { amb: .2, dif: .62 });
  mat('vBure', '#22101a', ['#3c2026', '#62392e', '#8c5a3a', '#b4834e', '#d8ae70', '#f2d8a0'], { amb: .2, dif: .62 });
  mat('vSpectre', '#07143a', ['#0f2560', '#1d4596', '#3a74c8', '#6eaaec', '#aedcff', '#eefaff'], { amb: .22, dif: .58 });
  mat('vFumee', '#0a1a48', ['#1c3a80', '#3f6cb6', '#74a4de', '#aed2f6', '#e0f4ff', '#ffffff'], { amb: .2, dif: .66 });

  /* ---------- humeurs : tout est en pixels du buste ----------
     bi, bo : sourcil au bord intérieur et extérieur ; by : les deux ; ouv : ouverture de l'œil en plus ; lid : paupière qui
     descend ; low : paupière du bas qui monte ; gx, gy : regard ; mc : coins de la bouche (+ vers le haut) ; mo : ouverture ;
     mw : largeur ; mk : un seul coin monte ; tilt, dx, dy : la tête ; rouge : joues */
  const HUM = {
    neutre: {},
    sourire: { by: -1, bo: -1, low: 1.4, mc: 2.6, mw: 1.5, mo: 2, dents: 1, tilt: -.05, rouge: 1 },
    colere: { bi: 4, bo: -2, lid: 2, low: .8, mc: -1.4, mo: 2, dents: 1, serre: 1, tilt: .07, dx: 2, dy: 1, gx: .4, ride: 1 },
    triste: { bi: -3, bo: 2, lid: 1.6, gy: 1, gx: -.6, mc: -2, mw: -1.5, tilt: .1, dy: 2, larme: 1 },
    surprise: { by: -4, bi: -1, ouv: 2, mc: -1, mo: 5, mw: -4, tilt: -.05, dy: -2, dx: -1, petit: 1 },
    inquiet: { bi: -3.2, bo: 1, by: -1, ouv: .6, gx: -1.6, mc: -1, mk: -1.2, mw: -1, tilt: -.05, dx: -1, sueur: 1, petit: 1 },
    fier: { by: -1, bo: -1.6, bi: 1, lid: 1.8, mc: 1.6, mk: 1.6, mw: .5, tilt: -.13, dy: -1, dx: 1 },
  };

  const PEAUX = ['vPale', 'skin', 'vBrune', 'vNoire', 'vNoire'];
  const TEINTES = { noir: 'dark', chatain: 'hair', roux: 'vRoux', blond: 'vBlond', argent: 'ash', blanc: 'ashlight', bleu: 'cloth', vert: 'vMousse', rose: 'vRose', violet: 'vViolet' };
  const COULEURS = { rouge: 'scarf', bleu: 'cloth', noir: 'dark', or: 'vBure', violet: 'vViolet', vert: 'vMousse', rose: 'vRose' };
  const IRIS = { teal: ['iris', .1, .5, .9], or: ['j0', .1, .3, .5], gris: ['j1', .1, .3, .55], bleu: ['j2', .1, .5, .7], vert: ['j3', .1, .45, .7], violet: ['j4', .1, .45, .7], rouge: ['j7', .1, .3, .5], brun: ['hair', .1, .4, .7], braise: ['hot', .3, .6, .8], nuit: ['dark', .1, .3, .7] };

  /* ---------- la fiche de chacun : ce qui s'ajoute à son allure ----------
     L largeur, J mâchoire, M menton, joue ; nez [longueur, largeur, busqué] ; oeil { w, o ouverture, p pente } ; sou épaisseur du sourcil */
  const FICHES = {};
  const DEF = { L: 1, J: 1, M: 0, joue: 0, nez: [0, 0, 0], iris: 'brun', oeil: { w: 11, o: 6.4, p: .5, lid: .5 }, sou: 3, arc: 1.6, bw: 12, taille: 1.2, cou: 1, carrure: 1, hum: {} };

  /* ================= PETITS OUTILS ================= */
  const S = (pts, d = 4) => spline(pts, true, d);
  /* des mèches posées une à une : chacune se détache de la précédente */
  function meches(c, name, L, o = {}) { L.forEach((l, i) => c.P.begin().lock(...l).commit(name, { edge: o.edge == null ? 1 : o.edge, bias: (o.bias || 0) + (o.alt ? (i % 2 ? .05 : -.05) : 0), shadow: o.shadow })); }
  function forme(c, name, pts, o = {}) { return c.P.begin(o.k || 0).poly(o.vif ? pts : S(pts, o.d), { bevel: o.bevel == null ? 3 : o.bevel, curve: o.curve == null ? .5 : o.curve }).commit(name, o); }
  const ombre = (c, pts, k, only) => c.P.begin().poly(S(pts), { bevel: 0 }).shade(-k, only);

  /* ================= VISAGE ================= */
  function contour(q) {
    const { L, J, M, joue: g } = q;
    return S([[-13 * L, -36], [-8 * L, -45], [3, -48], [12 * L, -45], [16 * L, -37], [16.6 * L, -29], [15.2 * L, -24], [16.6 * L + g * .6, -18], [15 * L + g, -11], [11 * J + g * .4, -4 + M], [6.4, -.6 + M], [1.4 * J, -.8 + M], [-6 * J - g * .3, -5 + M * .7], [-11 * J - g, -11.4], [-13.6 * L - g * .4, -19], [-14 * L, -28]], 3);
  }
  function tete(c) {
    const { P, q, T, K } = c, { L, J, M } = q; P.use(T);
    if (!q.sansOreille) { P.begin().ball(-13.6 * L, -20.5, 3.6 * (q.oreille || 1), 5.6 * (q.oreille || 1), .16).commit(K, { bias: -.04 }); if (c.fin) { P.path([[-15 * L, -23], [-13.4 * L, -22], [-13.6 * L, -18]], K, .18); P.dot(-12.6 * L, -20, K, .1); } }
    const f = c.face = P.begin().poly(contour(q), { bevel: 6, curve: .34 }).commit(K, { bias: -.16 + (q.bias || 0) });
    // la pénombre : le front sous les cheveux, les orbites, tout le côté tourné vers le fond
    ombre(c, [[-14 * L, -46], [18 * L, -46], [17 * L, -32], [4, -34], [-9 * L, -31], [-14 * L, -26]], .12, [f]); ombre(c, [[-10 * L, -25.4], [3, -26.4], [15 * L, -26], [15 * L, -19.6], [9, -18.4], [4, -20], [-4, -18], [-10 * L, -20]], .14, [f]); ombre(c, [[-15 * L, -30], [-9 * L, -28], [-8.4 * L, -14], [-3.6, -4], [0, 2 + M], [-14 * J, 0]], .1, [f]);
    // les plans : tempe et joue du fond, creux des yeux, dessous de la pommette, mâchoire
    ombre(c, [[14 * L, -42], [18 * L, -30], [18 * L, -16], [12 * J, -1], [8.6, -.5], [11.4 * J, -8], [13 * L, -16], [12.6 * L, -22], [14 * L, -28]], .16, [f]);
    ombre(c, [[-9 * L, -26], [2, -27], [6, -25], [3, -20.6], [-6, -21]], .09, [f]); ombre(c, [[7.6, -26], [14.6 * L, -26], [15 * L, -21], [9, -21]], .07, [f]);
    ombre(c, [[-14 * L, -16], [-7 * L, -13.6], [-2, -6], [2, -.5 + M], [-6 * J, -3 + M], [-13 * J, -10]], .13 + (q.creux || 0), [f]);
    if (q.creux) ombre(c, [[-8, -15], [-3, -11], [-3, -6], [-6, -8]], q.creux, [f]);
    P.begin().ball(4, -38, 6, 3).shade(.09, [f]); P.begin().ball(-6 * L, -16.4, 4, 2, .3).shade(.1, [f]); P.begin().ball(5.6, -3 + M, 3, 1.6).shade(.07, [f]);
    if (c.h.rouge || q.rouge) for (const [x, r] of [[-6.5 * L, 3.8], [12.6 * L, 2.4]]) P.begin().ball(x, -14, r, 2).commit('scar', { only: [f], bias: K === 'vNoire' ? -.22 : K === 'vBrune' ? -.12 : .1 });
  }
  function nez(c) {
    const { P, q, K } = c, [l, w, b] = q.nez, x = 10.6 + l * .7, y = -13.4 + l * .5, f = c.face; if (!c.fin) { nezPetit(c); return; }
    P.use(c.T).begin(1).poly([[5.4, -25], [8.2, -25], [9 + b * 1.4, -20], [x + .4, y - 2.6], [x, y + .4], [x - 3, y + 1.4], [3.6 - w, y + 1], [3.2 - w, y - 2], [5.4, -18]], { bevel: 2.4, curve: .3 });
    if (w > 1) P.ball(x - 2.4, y - 1.4, 2.6 + w * .6, 2.6 + w * .4); const n = P.commit(K, { edge: 0, bias: -.06 + (q.bias || 0) });
    ombre(c, [[8.4, -24], [9.6 + b * 1.4, -20], [x + 1.4, y - 2], [x, y + 2], [x - 2, y - 1]], .16, [n, f]);
    P.path([[8.4 + b, -21.6], [9.4 + b * 1.3, -18.6], [x + .5, y - 2]], K, .3); P.dot(x + .6, y - 1, K, .24); P.dot(x + .2, y + .2, K, .16);
    P.path([[3.8 - w * .8, y + 1.2], [x - 3.4, y + 2], [x - .6, y + 1.4]], K, .16); P.dot(4.6 - w * .6, y + .4, K, .04); P.dot(x - 2.4, y + .8, K, .04);
    P.dot(3 - w, y - 1, K, .32); P.dot(3 - w, y, K, .26); P.path([[x - 2.6, y - 3], [x - 2, y - 2.2]], K, .93); P.path([[6.6, -22], [7.2 + b, -18.6]], K, .82);
    ombre(c, [[3.6, y + 2], [x, y + 2], [9, y + 4], [5, y + 4]], .12, [f]);
  }

  /* le regard adulte : l'iris passe sous la paupière, l'œil est moins grand ouvert */
  const FINES = [['.dd.', 'dGpd', 'dppd', 'mppm', 'mmmm', '.ll.'], ['.d.', 'dGd', 'dpd', 'mpm', 'mmm', '.l.'], ['.d.', 'dpd', 'mpm', '.m.'], ['.d.', 'dpd', '.m.']];
  const PRUNELLES = [['.ddd.', 'ddddd', 'dGppd', 'mpppm', 'mmpmm', '.lll.'], ['.dd.', 'dddd', 'dGpd', 'mppm', 'mmmm', '.ll.'], ['.dd.', 'dGpd', 'dppd', '.mm.'], ['.d.', 'dpd', 'dpd', '.m.']];
  /* un œil : w pixels de large, côté s (−1 près, +1 loin) ; tout est posé droit sur la grille */
  function oeil(c, cx, cy, w, s) {
    w = Math.max(4, Math.round((w - 1) * c.kp)); const { P, q, h, K } = c, e = q.oeil, p0 = ap(mul(P.B, c.T), cx, cy), X = Math.round(p0[0] - w / 2), Y = Math.round(p0[1]), I = IRIS[q.iris], put = (x, y, m, t) => P._dot(X + x, Y + y, m, t);
    const ouv = Math.max(1.6, (e.o * .8 + (h.ouv || 0) * (q.expr || 1)) * c.kp), pente = e.p, G = FINES[(s < 0 ? 0 : 1) + (h.petit ? 2 : 0)], gw = G[0].length, gx = Math.round((w - gw) / 2 + (s < 0 ? .6 : .1) + (h.gx || 0)), gy = Math.round(-G.length / 2 - ouv * .08 + (h.gy || 0)), lid = (h.lid || 0) + (e.lid || 0), W = q.blanc || ['eyewhite', .2, .9]; let coin = 0;
    for (let i = 0; i < w; i++) {
      const u = (i + .5) / w * 2 - 1, o = u * s, arc = 1 - Math.pow(Math.abs(u), 2.8), bas = 1 - u * u;
      if (c.clos) { // paupière close : un arc de cils
        const y = Math.round((h.mc > 1 ? 1 - 2.4 * bas : .2 + 1.8 * bas) - pente * o * .5); put(i, y, 'ink', .1); put(i, y + 1, o > -.4 && (e.cils || o < .8) ? 'ink' : K, .12); if (i > 0 && i < w - 1) { put(i, y - 1, K, .42); put(i, y - 3, K, .4); } continue;
      }
      if (q.braise) { const m = Math.round(o * -pente + (h.gy || 0)), e = Math.round((ouv * .5 - lid * .3) * bas); for (let y = -e; y <= e; y++) put(i, m + y, 'hot', Math.min(.95, .1 + bas * .75 - Math.abs(y) * .16 + (Math.abs(i - w / 2) < 2 ? .16 : 0))); put(i, m - e - 1, 'ink', .1); put(i, m - e - 2, K, .1); put(i, m + e + 1, 'hot', .05); put(i, m + e + 2, K, .16); continue; }
      const yb = Math.round(ouv * .42 * bas - pente * o * .5 - (h.low || 0) * arc * (q.expr || 1)), yt = Math.min(yb, Math.round(Math.max(-ouv * .58 * arc - pente * o, -ouv * .58 + lid)));
      for (let y = yt; y <= yb; y++) {
        const g = (G[y - gy] || '')[i - gx], t = g && g !== '.' ? g : ''; if (!t) put(i, y, W[0], y === yt ? W[1] : W[2]); else if (t === 'p') put(i, y, 'ink', .1); else if (t === 'G') put(i, y, 'eyewhite', .95); else put(i, y, I[0], t === 'd' || y === yt ? I[1] : t === 'm' ? I[2] : I[3]);
      }
      if (o > 1 - 2 / w) coin = yt; put(i, yt - 1, 'ink', .1); if ((e.cils && o > -.5) || (o > -.1 && o < .8)) put(i, yt - 2, 'ink', .1); else if (i > 0 && i < w - 1) put(i, yt - 2, K, .22);
      if (i > 0 && i < w - 1) { put(i, yb + 1, K, q.cerne || o > .2 ? .16 : .34); if (q.cerne) { put(i, yb + 2, K, .5); if (o < .5) put(i, yb + 3, K, .32); } if (lid < 3 && Math.abs(u) < .75) put(i, yt - 4, K, .42); }
    }
    if (c.clos || q.braise) return; const ox = s < 0 ? -1 : w, oy = coin; put(ox, oy, 'ink', .1); if (e.cils) { put(ox + s, oy - 1, 'ink', .1); put(ox + s * 2, oy - 2, 'ink', .1); put(ox, oy - 1, 'ink', .1); }
  }
  /* un sourcil : du bord intérieur (a) au bord extérieur (b) */
  function sourcil(c, xa, xb, y) {
    const { P, q, h } = c, ex = q.expr || 1, k = P.B[0], A = ap(mul(P.B, c.T), xa, y + (q.bi || 0) + ((h.bi || 0) + (h.by || 0)) * ex), B = ap(mul(P.B, c.T), xb, y - (q.pentes || 0) + ((h.bo || 0) + (h.by || 0)) * ex), n = Math.abs(Math.round(B[0] - A[0])), s = Math.sign(B[0] - A[0]);
    for (let i = 0; i <= n; i++) {
      const u = i / n, yy = lerp(A[1], B[1], u) - Math.sin(u * Math.PI * .9) * q.arc * k, e = Math.max(1, Math.round(q.sou * (c.fin ? .8 * c.kp : c.n > 28 ? .46 : .4) * (u < .12 ? .8 : u < .6 ? 1 : 1.25 - u * .9)));
      for (let j = 0; j < e; j++) P._dot(Math.round(A[0]) + s * i, Math.round(yy) - j, c.H, (j === e - 1 && e > 1 ? .5 : .12) + (q.souTon || 0));
      if (q.brous && i % 3 === 1) P._dot(Math.round(A[0]) + s * i, Math.round(yy) - e, c.H, .6);
    }
  }
  const sexeDe = (q) => !q.oeil.cils;
  function regard(c) {
    const { P, q, h, K } = c, L = q.L, y = -21.4 + (q.ye || 0); if (!c.fin) { regardPetit(c); return; }
    P.use(c.T); if (c.face && !q.braise) { const f = [c.face]; P.bosse(4.4, -26.6, 5, 2.6, .14, f); P.bosse(-7.4 * L, -17.4, 5, 3, .16, f, .3); P.sillon([[1.6, -25.6], [3.4, -21], [3, -17]], 1.6, .08, f); P.sillon([[2.2, -11.6], [.6, -8.4], [.8, -6]], 1.4, q.vieux ? .16 : .07, f); P.sillon([[-9 * L, -14], [-5, -9.6], [-3.4, -5]], 2.4, sexeDe(q) ? .09 : .05, f); P.bosse(5.8, -9.8, 4.4, 1.6, .08, f); P.sillon([[3.4, -4.2 + q.M * .7], [8.8, -4.2 + q.M * .7]], 1.2, .1, f); }
    if (h.ride || q.vieux) { P.path([[6, -29], [6.4, -26.6]], K, .26); P.path([[8, -29], [7.8, -27]], K, .3); }
    if (q.vieux) { P.path([[-6, -37], [2, -38], [9, -37]], K, .36); P.path([[-3, -34], [4, -35], [11, -34]], K, .36); P.path([[-10 * L, -20], [-12 * L, -21.6]], K, .3); P.path([[-10 * L, -18], [-12 * L, -17.4]], K, .3); }
    oeil(c, -3.4 * L, y, q.oeil.w, -1); oeil(c, 11.2 * L - .4, y, q.oeil.w - 2, 1);
    const Y = -27.6 + (q.ye || 0) + (q.sy || 0); sourcil(c, 2.6, -9 * L, Y); sourcil(c, 8.4, 15.8 * L, Y);
    if (h.larme && !q.fierte) { const p = ap(mul(P.B, c.T), -5.6 * L, y + 4), X = Math.round(p[0]), Yy = Math.round(p[1]); for (const [a, b, m, t] of [[0, 0, 'g8', .5], [0, 1, 'g8', .3], [0, 2, 'g8', .3], [0, 3, 'g8', .5], [1, 3, 'g8', .3], [0, 4, 'g8', .8]]) P._dot(X + a, Yy + b, m, t); }
  }
  /* la bouche : une ligne, une ouverture, des lèvres. mc relève les coins, mo ouvre */
  function bouche(c) {
    const { P, q, h, K } = c, ex = q.expr || 1, mo = Math.max((h.mo || 0), c.parle * 2.3 * (q.large || 1)); if (!c.fin) { bouchePetite(c, mo); return; }
    const w = Math.max(5, Math.round((q.bw * .92 + (h.mw || 0) * ex - c.parle * .8) * c.kp)), p = ap(mul(P.B, c.T), 6.8 + (q.mx || 0), -7.4 + (q.my || 0) + q.M * .5), X = Math.round(p[0] - w / 2), Y = Math.round(p[1]), mc = (h.mc || 0) * ex + (q.mc || 0), R = q.levres, put = (x, y, m, t) => P._dot(X + x, Y + y, m, t);
    for (let i = 0; i < w; i++) {
      const bord = i === 0 || i === w - 1, u = (i + .5) / w * 2 - 1, y = Math.round(-mc * (u * u - .35) - ((h.mk || 0) + (q.mk || 0)) * Math.max(0, -u) * 1.3 + (h.sueur ? Math.sin(i * 1.5) * .7 : 0)), o = h.serre && !c.parle ? (bord ? 0 : Math.round(mo)) : Math.round(mo * Math.sqrt(1 - u * u));
      if (o < 1) { put(i, y, K, bord ? .2 : .06); if (R && !bord) { put(i, y - 1, R, .45); put(i, y + 1, R, u < .1 ? .75 : .6); if (Math.abs(u) < .55) put(i, y + 2, R, .5); } else if (!bord && Math.abs(u) < .6) { put(i, y + 2, K, .36); put(i, y + 1, K, .64); } continue; }
      put(i, y - 1, R && !bord ? R : K, R ? .45 : .06);
      for (let j = 0; j <= o; j++) { let m = 'maw', t = .1; if (j === 0 && (h.dents || q.dents) && !bord) { m = 'fang'; t = .7; if (q.trou && i === (w >> 1) + 1) { m = 'maw'; t = .1; } } else if (h.serre && !c.parle) { m = 'fang'; t = i % 3 === 0 || j === 1 ? .2 : .6; } else if (j >= o - 1 && o > 2 && Math.abs(u) < .6) t = .6; put(i, y + j, m, t); }
      put(i, y + o + 1, R && !bord ? R : K, R ? .65 : .24); if (!bord && Math.abs(u) < .6) put(i, y + o + 2, K, .42);
    }
    if (mc > .8 || q.plis) { const f = (a, b, t) => put(a, b - Math.round(mc), K, t); f(-1, 1, .3); f(-2, -1, .36); if (mc > 2 || q.plis) { f(-3, -2, .4); f(w, 1, .26); } }
  }

  /* --- la même chose, redessinée pour 32 et 24 px --- */
  function nezPetit(c) { const { P, K } = c, p = ap(mul(P.B, c.T), 9.6, -14), X = Math.round(p[0]), Y = Math.round(p[1]); P._dot(X, Y - 1, K, .86); P._dot(X + 1, Y - 1, K, .34); P._dot(X + 1, Y, K, .24); P._dot(X, Y, K, .3); if (c.n > 28) P._dot(X - 1, Y, K, .36); }
  function regardPetit(c) {
    const { P, q, h, K } = c, B = mul(P.B, c.T), I = IRIS[q.iris], g = c.n > 28, y = -21 + (q.ye || 0), W = q.blanc || ['eyewhite', .2, .9];
    for (const s of [-1, 1]) {
      const p = ap(B, s < 0 ? -3.4 * q.L : 11.4 * q.L, y), w = g ? (s < 0 ? 4 : 3) : (s < 0 ? 3 : 2), X = Math.round(p[0] - w / 2), Y = Math.round(p[1]), haut = g ? (h.ouv ? 3 : (h.lid || 0) + (q.oeil.lid || 0) > 1.4 ? 1 : 2) : (h.ouv ? 2 : 1), ic = g ? (s < 0 ? 2 : 1) + (h.gx < -1 ? -1 : 0) : (s < 0 ? 1 : 0) + (h.gx < -1 ? 0 : 0);
      if (q.braise && !c.clos) { for (let i = 0; i < w; i++) { P._dot(X + i, Y, 'hot', i && i < w - 1 ? .9 : .4); if (g || h.ouv) P._dot(X + i, Y - 1, 'hot', i && i < w - 1 ? .6 : .2); } continue; }
      if (c.clos || (h.low && h.mc > 1 && q.expr !== .4)) { for (let i = 0; i < w; i++) P._dot(X + i, Y + (h.mc > 1 && i > 0 && i < w - 1 ? -1 : 0), 'ink', .1); continue; }
      for (let i = 0; i < w; i++) { P._dot(X + i, Y - haut, 'ink', .1); for (let j = 0; j < haut; j++) { const ir = i === ic || (g && s < 0 && i === ic - 1 && !h.petit); P._dot(X + i, Y - haut + 1 + j, ir ? (i === ic && j === 0 ? 'ink' : I[0]) : W[0], ir ? (j === 0 ? .1 : I[3]) : W[2]); } }
      if (q.oeil.cils) P._dot(X + (s < 0 ? -1 : w), Y - haut, 'ink', .1);
    }
    const Y = -27.8 + (q.ye || 0) + (q.sy || 0); sourcil(c, 2, -8.6 * q.L, Y); sourcil(c, 9, 15 * q.L, Y);
    if (h.larme && !q.fierte && g) { const p = ap(B, -5, y + 4); P._dot(Math.round(p[0]), Math.round(p[1]), 'g8', .5); P._dot(Math.round(p[0]), Math.round(p[1]) + 1, 'g8', .3); }
  }
  function bouchePetite(c, mo) {
    const { P, q, h, K } = c, g = c.n > 28, p = ap(mul(P.B, c.T), 6.6, -6.8 + (q.my || 0) + q.M * .5), mc = (h.mc || 0) * (q.expr || 1) + (q.mc || 0), rond = mo > 3 && mc < 1, w = rond ? (g ? 3 : 2) : (g ? 5 : 4) + (mc > 1.6 && g ? 1 : 0), X = Math.round(p[0] - w / 2), Y = Math.round(p[1]) - (rond ? 1 : 0), R = q.levres;
    for (let i = 0; i < w; i++) {
      const b = i === 0 || i === w - 1, put = (y, m, t) => P._dot(X + i, Y + y, m, t); if (rond) { put(0, 'maw', .1); put(1, 'maw', b ? .1 : .4); if (g && !b) { put(2, 'maw', .7); put(-1, 'maw', .1); } continue; }
      if (b) { put(mc > 1.2 ? -1 : mc < -1.2 ? 1 : 0, K, .06); if (h.mk > 1 && i && mc <= 1.2) put(-1, K, .06); continue; }
      if (mo < 1.4) put(0, R || K, R ? .3 : .06); else { put(0, h.dents ? 'fang' : 'maw', h.dents ? .8 : .1); put(1, 'maw', h.serre ? .1 : .3); if (g) put(-1, K, .16); }
    }
  }

  /* ================= CHEVEUX ================= */
  const COIFFES = {
    epi: { arriere(c, m) { forme(c, m, [[-16, -10], [-20, -26], [-17, -42], [-6, -52], [8, -54], [18, -46], [19, -34], [4, -30], [-8, -22], [-10, -10]], { bias: -.14 }); meches(c, m, [[-14, -40, -12, -5, 9, -2], [-15, -32, -10, 3, 8, -1], [-13, -22, -8, 8, 7, 2], [-9, -47, -9, -9, 9, -2], [0, -50, -4, -11, 9, -2]], { bias: -.06, edge: 2 }); },
      avant(c, m) { forme(c, m, [[-16, -20], [-17, -34], [-12, -46], [0, -54], [12, -52], [19, -42], [18, -32], [14, -37], [6, -39], [-4, -37], [-9, -32], [-11, -20]], { edge: 1, shadow: [1, 2, .16], bevel: 5 });
        meches(c, m, [[-8, -48, -5, 20, 9, 3], [-2, -49, 0, 19, 9, 2.4], [6, -49, 4, 17, 8, 1.6], [12, -46, 5, 14, 7, 1], [-13, -38, 1, 19, 6, 1]], { shadow: [0, 1, .16], alt: 1 }); meches(c, m, [[4, -50, 10, -9, 7, 2], [10, -48, 12, -3, 6, 2]], { edge: 1, bias: .05 }); } },
    plaque: { avant(c, m) { forme(c, m, [[-15, -18], [-16, -34], [-11, -45], [2, -51], [13, -47], [17.6, -37], [15, -39], [5, -43], [-5, -39], [-10, -32], [-11, -18]], { edge: 1, shadow: [0, 1, .16] }); if (c.fin) { c.P.path([[-13, -30], [-9, -40], [2, -47]], m, .1); c.P.path([[-14, -34], [-9, -43], [0, -49]], m, .7); } } },
    boucles: { arriere(c, m) { boucles(c, m, [[-16, -14, 7], [-20, -24, 8], [-20, -36, 8], [-14, -46, 9], [-3, -53, 9], [9, -53, 8], [18, -45, 7], [20, -34, 5]], -.14); }, avant(c, m) { boucles(c, m, [[-14, -22, 4.6], [-15, -31, 5.6], [-11, -40, 6.4], [-3, -45, 6.4], [6, -47, 6], [13, -43, 5], [17, -36, 4], [-5, -38, 4], [3, -40, 4]], .02); } },
    court: { arriere(c, m) { forme(c, m, [[-14, -14], [-18, -26], [-17, -40], [-8, -50], [4, -52], [16, -46], [18, -34], [0, -30], [-10, -14]], { bias: -.12 }); },
      avant(c, m) { forme(c, m, [[-15, -18], [-16.6, -34], [-12, -46], [0, -53], [12, -51], [18.6, -42], [17, -31], [14, -37], [7, -41], [-3, -37], [-9, -31], [-11, -18]], { edge: 1, shadow: [1, 2, .16], bevel: 5 }); meches(c, m, [[-2, -51, -9, 16, 9, 3], [6, -52, -7, 14, 9, 3], [12, -49, 3, 14, 7, 1], [-11, -42, -3, 18, 7, 2]], { alt: 1 }); } },
    rase: { avant(c, m) { if (c.q.crane) return; const f = c.face; c.P.begin().poly(S([[-15, -20], [-17, -36], [-8, -50], [6, -50], [17, -44], [17, -34], [12, -41], [2, -44], [-8, -40], [-11, -30], [-11, -20]]), { bevel: 0 }).commit(m, { only: [f], bias: -.1 }); } },
    chignon: { arriere(c, m) { c.P.begin(2).ball(-4, -58, 10, 8.4, -.2).ball(-12, -52, 6, 5).commit(m, {}); if (c.fin) { c.P.path([[-12, -58], [-6, -62], [3, -60]], m, .8); c.P.path([[-10, -54], [-4, -57], [4, -56]], m, .16); c.P.path([[-11, -61], [-3, -52]], m, .2); } forme(c, m, [[-14, -14], [-17, -26], [-16, -42], [-6, -50], [8, -50], [17, -42], [18, -32], [0, -30], [-10, -14]], { bias: -.14 }); },
      avant(c, m) { forme(c, m, [[-14, -16], [-16.6, -32], [-12, -45], [0, -52], [12, -50], [18, -41], [17.6, -28], [15, -35], [8, -43], [-2, -40], [-9, -32], [-11, -18]], { edge: 1, shadow: [1, 1, .16], bevel: 5 }); meches(c, m, [[-3, -50, -10, 20, 8, 4], [6, -50, 9, 17, 7, -4], [-13, -26, -1, 17, 3.4, 2]], { alt: 1 }); } },
    long: { arriere(c, m) { forme(c, m, [[-14, 14], [-20, 4], [-21, -20], [-18, -42], [-6, -52], [8, -53], [18, -46], [21, -30], [20, -6], [18, 10], [8, 4], [-4, 6]], { bias: -.18, d: 3 }); meches(c, m, [[-17, -24, -5, 34, 8, 3], [-14, -14, -2, 32, 8, -2], [18, -24, 2, 30, 6, -2]], { bias: -.08, alt: 1 }); },
      avant(c, m) { forme(c, m, [[-13, -8], [-17, -20], [-17, -36], [-11, -47], [1, -53], [13, -50], [19, -40], [18, -26], [15.4, -34], [8, -45], [0, -42], [-8, -34], [-10, -20]], { edge: 1, shadow: [1, 1, .16], bevel: 5 }); meches(c, m, [[4, -51, -14, 24, 9, 5], [7, -50, 9, 24, 7, -5], [-12, -34, -3, 36, 7, 2], [-9, -30, -3, 26, 4, 2]], { alt: 1 }); } },
    capuche: { arriere(c, m) { forme(c, 'dark', [[-16, -6], [-19, -26], [-13, -46], [4, -54], [18, -46], [21, -28], [18, -8], [0, 2]], { bias: -.3, curve: 0 }); },
      avant(c, m) { forme(c, c.Hs, [[-14, -34], [-9, -49], [3, -53], [14, -48], [17, -36], [10, -41], [0, -42], [-8, -38]], { edge: 1, bias: -.1 }); meches(c, c.Hs, [[-4, -46, -7, 19, 8, 3], [3, -46, -3, 16, 7, 2], [10, -44, 4, 13, 6, 0], [-11, -36, -1, 20, 5, 1]], { alt: 1, shadow: [0, 1, .16] }); capuche(c, m); } },
    queue: { arriere(c, m) { const Q = c.q.queueHaut ? -8 : 0; meches(c, m, [[-14, -44 + Q * .4, -17, 10, 9, 5], [-14, -42 + Q * .4, -20, 26, 10, 7], [-13, -40 + Q * .3, -14, 38, 9, 6]], { edge: 1, bias: -.08, alt: 1 }); forme(c, m, [[-14, -16], [-17, -30], [-14, -44], [-2, -51], [10, -51], [18, -42], [18, -32], [0, -30], [-10, -16]], { bias: -.12 }); c.P.begin().ball(-16, -44, 3.4, 4, .6).commit(c.q.lien || 'gold'); },
      avant(c, m) { forme(c, m, [[-13, -17], [-16.4, -30], [-13, -43], [-2, -51], [11, -50], [18, -41], [17, -31], [13, -38], [5, -42], [-4, -38], [-9, -30], [-10.6, -18]], { edge: 1, shadow: [1, 1, .16], bevel: 5 }); meches(c, m, [[8, -49, 7, 20, 7, -3], [2, -49, -9, 17, 8, 3], [-10, -36, -2, 22, 4, 2]], { alt: 1 }); if (c.fin) { c.P.path([[-13, -38], [-6, -45], [4, -48]], m, .78); c.P.path([[-14, -33], [-8, -41], [0, -45]], m, .16); } } },
    crete: { arriere(c, m) { meches(c, m, [[-13, -34, -13, -4, 11, -2], [-12, -40, -13, -11, 12, -2], [-7, -44, -9, -16, 12, -2], [0, -46, -3, -18, 12, -1], [6, -46, 4, -15, 10, 1]], { edge: 2, alt: 1 }); },
      avant(c, m) { c.P.begin().poly(S([[-15, -20], [-17, -36], [-8, -49], [0, -50], [-6, -42], [-11, -32], [-11, -20]]), { bevel: 0 }).commit(m, { only: [c.face], bias: -.24 }); meches(c, m, [[-6, -43, -5, -14, 10, -2], [1, -43, 1, -17, 11, 1], [7, -43, 6, -13, 9, 2], [3, -46, 7, 11, 7, 2]], { alt: 1 }); } },
    tresse: { arriere(c, m) { forme(c, m, [[-14, -14], [-17, -28], [-14, -44], [-2, -51], [10, -51], [18, -42], [18, -32], [0, -30], [-10, -14]], { bias: -.12 }); for (const [x, y, a] of [[-16, -22, .16], [-12, -16, .04], [19, -22, -.12]]) tresse(c, m, x, y, a, 7); },
      avant(c, m) { forme(c, m, [[-14, -20], [-16.4, -32], [-13, -44], [-2, -51.6], [11, -50.6], [18, -41], [16.6, -33], [11, -41], [2, -44], [-7, -39], [-10, -31], [-11, -20]], { edge: 1, shadow: [1, 1, .16], bevel: 5 }); if (c.fin) for (const d of [0, 6, 12]) c.P.path([[-12 + d * .7, -32 - d * .7], [-8 + d, -44 - d * .3], [0 + d, -50]], m, .1); } },
    voile: { arriere(c, m) { forme(c, m, [[-24, 24], [-22, -10], [-20, -34], [-12, -50], [4, -57], [18, -49], [23, -30], [22, -8], [26, 20], [0, 26]], { bias: -.12, bevel: 6 }); },
      avant(c, m) { const w = 'shirt'; forme(c, w, [[-15, -10], [-17, -30], [-12, -46], [2, -52], [15, -47], [19, -32], [17, -14], [14.4, -24], [14, -34], [8, -38], [-4, -37], [-10, -30], [-11, -16], [-7, -4], [6, 3], [2, 6], [-9, 1]], { edge: 1, shadow: [1, 1, .2], bevel: 2.4 });
        forme(c, m, [[-22, 6], [-22, -20], [-18, -40], [-8, -53], [5, -58], [18, -51], [24, -34], [24, -14], [20, 2], [19.4, -20], [17, -38], [9, -46], [-3, -46], [-12, -38], [-15, -24], [-14, -6], [-10, 6]], { edge: 1, shadow: [1, 1, .16], bevel: 5 }); if (c.fin) { c.P.path([[-18, -4], [-18, -26], [-13, -42]], m, .66); c.P.path([[-14, -47], [-4, -54], [6, -55]], m, .7); } } },
  };
  function boucles(c, m, L, bias) { for (const [x, y, r] of L) { c.P.begin().ball(x, y, r, r * .92).commit(m, { edge: 1, bias }); if (c.fin && r > 4) { c.P.path([[x - r * .5, y + r * .1], [x - r * .2, y - r * .45], [x + r * .35, y - r * .3]], m, .74 + bias); c.P.path([[x - r * .1, y + r * .5], [x + r * .5, y + r * .2], [x + r * .5, y - r * .2]], m, .12); } } }
  function tresse(c, m, x, y, a, n) { for (let i = 0; i < n; i++) { const px = x + Math.sin(a) * -i * 5 + (i % 2 ? .7 : -.7), py = y + i * 4.6; c.P.begin().ball(px, py, 3.4 - i * .12, 3.1, i % 2 ? .5 : -.5).commit(m, { edge: 1, bias: i % 2 ? .04 : -.04 }); } c.P.begin().ball(x + Math.sin(a) * -n * 5, y + n * 4.6, 2.6, 2).commit('gold', {}); }
  function capuche(c, m) {
    forme(c, m, [[-19, 6], [-23, -12], [-22, -34], [-13, -51], [3, -60], [17, -52], [24, -35], [24, -12], [18, 4], [19.4, -14], [18.4, -33], [11, -45], [2, -49], [-7, -45], [-14.6, -33], [-15.6, -14], [-11, 3]], { edge: 1, shadow: [1, 2, .22], bevel: 5, curve: .35 });
    if (c.fin) { c.P.path([[-12, 0], [-16.6, -14], [-15.6, -33], [-8, -46], [2, -50.4], [12, -46], [19, -33], [20, -14]], m, .72); c.P.path([[-20, -8], [-19, -30], [-12, -46]], m, .3); c.P.path([[-6, -53], [3, -57], [12, -52]], m, .8); }
  }

  /* ================= BARBES ================= */
  function barbe(c, genre) {
    const { P, q, H: m } = c, J = q.J, g = q.joue; P.use(c.T);
    if (genre === 'courte') {
      const f = P.begin().poly(S([[-13.6 * q.L - g * .4, -20], [-9 * J, -13], [-3, -11.6], [1, -11], [7, -10.6], [12, -11], [15.6 * q.L + g, -17], [15.6 * J + g, -9], [11.4 * J + g * .4, -1 + q.M], [6, 3 + q.M], [-1, 2.4 + q.M], [-8 * J, -3 + q.M], [-13 * J - g, -10]], 3), { bevel: 3, curve: .5 }).commit(m, { edge: 1, bias: -.04 });
      if (c.fin) for (let i = 0; i < 26; i++) { const x = -11 * J + (i * 7.3) % (24 * J), y = -9 + (i * 5.1) % 9 + q.M * .5; P.line(x, y, x + .6, y + 1.6, null, i % 2 ? .14 : -.14, { on: 1 }); } return f;
    }
    if (genre === 'longue') {
      const N = q.barbeL || 26; forme(c, m, [[-14 * q.L, -20], [-9 * J, -12], [1, -11], [12, -11], [16 * q.L, -18], [17 * J, -6], [14 * J, N * .5], [6, N], [-4, N * .8], [-13 * J, N * .3], [-15 * J, -8]], { edge: 1, bias: -.1, bevel: 5, shadow: [1, 2, .2] });
      const B = []; for (let i = 0; i < 9; i++) { const u = i / 8, x = lerp(-12 * J, 15 * J, u); B.push([x, -10 + 3 * Math.sin(u * Math.PI) - 2 * Math.abs(u - .5), (3 - x) * .42, N * (.72 + .34 * Math.sin(u * Math.PI)) + 8, 6.4, (u - .5) * -5]); } [0, 8, 1, 7, 2, 6, 3, 5, 4].forEach((i) => meches(c, m, [B[i]], { bias: i % 2 ? .02 : -.06 }));
    }
  }
  function moustache(c, genre) {
    const { P, q, H: m } = c, y = -10.2 + q.M * .5 + (q.my || 0) - Math.max(0, (c.h.mo || 0) * .2); P.use(c.T);
    if (genre === 'ciree') { // les pointes montent avec l'humeur
      const v = (c.h.mc || 0) * .16 * (q.expr || 1); volute(c, m, 8, y, Math.PI - .7 + v * .6, 24, 2.5, 1.12 + v, .02); volute(c, m, 6.4, y, .7 - v * .6, 19, 2.4, -1.24 - v, -.04); if (c.fin) { P.path([[5, y - .6], [0, y + 1.4], [-5, y + 2]], m, .84); P.path([[9, y + .4], [13, y + 2]], m, .7); } return;
    }
    const k = genre === 'grosse' ? 1.3 : 1; for (const l of [[7, y - .4, -14 * k, 6 * k, 7 * k, -2], [7, y - .4, 10 * k, 6 * k, 6.4 * k, 2]]) P.begin().lock(...l).commit(m, { edge: 1, bias: .06, shadow: [0, 1, .16] });
    if (c.fin) { P.path([[4, y], [-2, y + 2.6], [-5, y + 5]], m, .84); P.path([[4, y + 2], [-1, y + 4.6]], m, .2); P.path([[9, y + .4], [13, y + 3]], m, .76); }
  }

  /* ================= HABITS =================  repère du buste : 0…96, le cou vers (45, 70) */
  const BUSTE = [[0, 100], [2, 91], [9, 84], [22, 79], [33, 73], [59, 73], [71, 79], [84, 84], [92, 91], [95, 100]];
  const tronc = (c, m, o = {}) => { const w = c.q.carrure || 1, dy = o.dy || 0; return forme(c, m, BUSTE.map(([x, y]) => [47 + (x - 47) * w, y + dy]), Object.assign({ vif: 0, bevel: 8, curve: .45, d: 3 }, o)); };
  function cou(c) {
    const { P, q, K } = c, w = 9.6 * q.cou; P.use(null); forme(c, K, [[45 - w - 2, 84], [45 - w, 72], [45 - w + 1, 56], [45 + w + 1, 56], [46 + w, 72], [48 + w, 84]], { bias: -.16, bevel: 4 });
    ombre(c, [[45 - w, 62], [45 + w + 3, 62], [47 + w, 73], [44, 76], [45 - w + 3, 70]], .2);
    if (c.fin && !q.cache) { P.path([[42, 76], [47, 80]], K, .22); P.path([[56, 74], [53, 80]], K, .16); }
  }
  const TENUES = {
    forgeron(c, m) { const { P } = c; tronc(c, 'shirt'); if (c.fin) { P.path([[14, 84], [18, 94]], 'shirt', .3); P.path([[78, 84], [76, 95]], 'shirt', .26); } P.begin().poly([[24, 100], [28, 76], [36, 73], [36, 100]], { bevel: 1.4 }).commit('leather', { shadow: [1, 1, .16] }); P.begin().poly([[62, 100], [62, 73], [68, 76], [70, 100]], { bevel: 1.4 }).commit('leather', { shadow: [1, 1, .16] }); P.begin().poly([[26, 90], [70, 90], [72, 101], [24, 101]], { bevel: 2 }).commit('leather', { bias: .04 }); P.begin().ball(31, 90, 2, 2).ball(66, 90, 2, 2).commit('gold'); },
    noble(c, m) { const { P } = c; tronc(c, m); forme(c, m, [[24, 100], [28, 78], [36, 66], [40, 78], [47, 100]], { vif: 1, edge: 1, bias: .1, bevel: 2 }); forme(c, m, [[72, 100], [68, 78], [59, 66], [56, 78], [50, 100]], { vif: 1, edge: 1, bias: .02, bevel: 2 }); if (c.fin) { P.path([[36, 67], [28, 79], [24, 95]], 'gold', .7); P.path([[59, 67], [68, 79], [72, 95]], 'gold', .5); } },
    garde(c, m) { const { P } = c, f = c.q.fer || 'm1'; tronc(c, f, { bias: -.12 }); for (const [x, y, b, k] of [[14, 84, .34, 0], [82, 84, -.34, -.05]]) { // épaulières à trois lames
        for (let i = 2; i >= 0; i--) { P.begin().ball(x - Math.sign(b) * i * 1.6, y + i * 5, 15 - i, 8.4, -b * .8).commit(f, { bias: -.1 + k - i * .03, shadow: [0, 2, .16] }); } if (c.fin) { const s = Math.sign(b); P.path([[x - 13, y + 1 + s * 3], [x - 7, y - 5 + s * 1.6], [x, y - 7.4], [x + 7, y - 5 - s * 1.6], [x + 13, y + 1 - s * 3]], 'gold', .66); for (const d of [-7, 0, 7]) P.dot(x + d, y - Math.abs(d) * .12 - s * d * .24, f, .98); } }
      forme(c, f, [[30, 75], [36, 67], [57, 67], [64, 75], [62, 83], [47, 87], [32, 83]], { bevel: 3, bias: -.06 }); if (c.fin) { P.path([[32, 81.6], [47, 85.4], [63, 81.6]], 'gold', .7); P.path([[37, 68], [47, 72], [57, 68]], f, .9); } forme(c, m, [[35, 101], [37, 87], [47, 90], [58, 87], [60, 101]], { vif: 1, bevel: 2, edge: 1 }); },
    bure(c, m) { const { P } = c; tronc(c, m); forme(c, m, [[18, 84], [24, 72], [36, 65], [47, 70], [59, 65], [70, 72], [76, 84], [62, 90], [47, 94], [32, 90]], { edge: 1, bias: .06, bevel: 6, shadow: [0, 2, .2] }); if (c.fin) { P.path([[24, 80], [34, 86], [46, 89]], m, .3); P.path([[70, 80], [60, 86], [50, 89]], m, .24); P.path([[28, 74], [36, 79]], m, .74); } },
    cuir(c, m) { const { P } = c; tronc(c, 'leather'); forme(c, m, [[24, 78], [32, 70], [47, 74], [60, 69], [70, 77], [62, 84], [47, 88], [32, 85]], { edge: 1, bevel: 4, shadow: [0, 2, .2] }); P.begin().poly([[10, 82], [16, 79], [76, 101], [64, 101]], { bevel: 1.2 }).commit('boots', { bias: .12, shadow: [0, 1, .18] }); if (c.fin) { for (let i = 0; i < 6; i++) P.dot(18 + i * 9, 83.6 + i * 3.4, 'gold', .8); P.path([[28, 78], [40, 82], [50, 83]], m, .3); P.path([[32, 73], [42, 77]], m, .78); } },
    robe(c, m) { const { P } = c; tronc(c, m); forme(c, m, [[30, 78], [33, 64], [40, 71], [47, 100], [36, 100]], { vif: 1, edge: 1, bias: .1, bevel: 2 }); forme(c, m, [[65, 78], [62, 64], [56, 71], [49, 100], [60, 100]], { vif: 1, edge: 1, bias: .02, bevel: 2 }); if (c.fin) { P.path([[33, 65], [40, 72], [47, 96]], 'm2', .8); P.path([[62, 65], [56, 72], [49, 96]], 'm2', .6); P.path([[14, 84], [18, 95]], m, .16); P.path([[80, 84], [78, 95]], m, .16); } },
    cape(c, m) { const { P } = c; tronc(c, m); forme(c, m, [[16, 86], [18, 72], [28, 60], [34, 72], [47, 80], [60, 72], [66, 60], [78, 72], [80, 86], [62, 92], [47, 88], [32, 92]], { edge: 1, bias: .06, bevel: 4 }); P.begin().ball(47, 86, 3.6, 3.6).commit('gold'); if (c.fin) P.dot(46, 85, 'gold', .95); },
    haillons(c, m) { const { P } = c; tronc(c, m); forme(c, 'shirt', [[34, 70], [47, 82], [60, 70], [66, 76], [56, 88], [47, 92], [36, 88], [27, 76]], { edge: 1, bias: -.12, bevel: 2 }); P.begin().poly([[12, 84], [22, 82], [24, 92], [13, 93]], { bevel: 1 }).commit('vBure', { edge: 1 }); if (c.fin) { for (const [a, b] of [[12, 85], [16, 82.6], [21, 83], [24, 88], [22, 93], [14, 94]]) P.line(a - 1, b - 1, a + 1, b + 1, 'shirt', .7); P.path([[70, 82], [73, 88], [71, 94]], m, .1); } },
  };

  /* ================= CHACUN SON DÉTAIL ================= */
  /* un verre rond autour d'un œil, posé sur la grille */
  function verre(c, cx, cy, r, m, o = {}) {
    const { P } = c, k = P.B[0], p = ap(mul(P.B, c.T), cx, cy), X = Math.round(p[0]), Y = Math.round(p[1]), R = r * k * (c.q.taille || 1);
    for (let y = -Math.ceil(R); y <= R; y++) for (let x = -Math.ceil(R); x <= R; x++) {
      const d = Math.hypot(x, y); if (d > R + .3 || (o.demi && y < -R * .1)) continue;
      if (d > R - (c.fin ? 1.5 : .8) || (o.demi && y < -R * .1 + 1)) P._dot(X + x, Y + y, m, .62 - (x + y) / R * .28);
      else if (c.fin) { const v = x + y * .9; if (v > -R * .98 && v < -R * .7) P._dot(X + x, Y + y, 'blind', .85); else if (v > R * .74 && v < R * .9) P._dot(X + x, Y + y, null, .16); else P._dot(X + x, Y + y, null, .05); }
    }
    return [X, Y, R];
  }
  /* une volute de fumée : une queue qui s'enroule en s'affinant */
  function volute(c, m, x, y, a, L, r, tour, bias, onde = 0, ph = 0) { const n = 9, p = RIG.chain(x, y, a, L, n, tour * 1.7, onde, ph, 6); c.P.begin(1.4); for (let i = 0; i < n; i++) c.P.limb(p[i][0], p[i][1], r * (1 - i / n * .82), p[i + 1][0], p[i + 1][1], r * (1 - (i + 1) / n * .82)); c.P.commit(m, { edge: 1, bias }); }
  const rides = (c) => { const { P, q, K } = c, L = q.L; if (!c.fin) return; P.path([[-9.6 * L, -21], [-12 * L, -22.6]], K, .3); P.path([[-9.6 * L, -19], [-12 * L, -18]], K, .3); P.path([[2.4, -12], [.4, -9], [0, -6.4]], K, .32); };
  const taches = (c, L, m, t) => { if (c.fin) for (const [x, y] of L) c.P.dot(x, y, m, t); };
  const boucleOreille = (c, m = 'gold') => { c.P.begin().ball(-13.6 * c.q.L, -13, 1.9, 2.3).commit(m, {}); };

  Object.assign(FICHES, {
    ilan: { iris: 'teal', sou: 3.2, oeil: { w: 11, o: 6.6, p: .3 }, hum: { sourire: { mk: 1, mo: 1.4 }, inquiet: { mk: -1.6 } },
      fond(c) { for (const [a, b] of [[-.1, -.2], [0, 0]]) { const p = RIG.chain(22, 80, Math.PI + .5 + a * 2, 30, 6, -.9 + a, .3, 1.2 + b * 4, 4), A = [], B = []; p.forEach(([x, y], i) => { const r = 5.4 - i * .3; A.push([x, y - r]); B.unshift([x, y + r]); }); c.P.begin().poly(S(A.concat(B)), { bevel: 3 }).commit('scarf', { bias: -.16 + b * .4 }); } },
      habit(c) { const { P } = c; P.use(xf(1, 9, 0, .98, .92)); forme(c, 'scarf', [[18, 82], [20, 70], [32, 62], [47, 64], [62, 62], [73, 71], [74, 82], [62, 92], [46, 96], [28, 92]], { bevel: 7, curve: .3, shadow: [0, 3, .22], bias: -.08 }); forme(c, 'scarf', [[21, 72], [36, 79], [52, 81], [71, 72], [75, 79], [60, 90], [43, 92], [22, 84]], { edge: 1, bevel: 5, bias: -.02 }); forme(c, 'scarf', [[56, 84], [66, 80], [74, 90], [78, 104], [60, 104], [54, 92]], { edge: 2, bevel: 3, bias: -.04, shadow: [-2, 1, .2] });
        if (c.fin) { P.path([[24, 75], [38, 84], [54, 86]], 'scarf', .2); P.path([[28, 73], [42, 77.6]], 'scarf', .8); P.path([[28, 85], [40, 89]], 'scarf', .2); P.path([[62, 85], [68, 97]], 'scarf', .2); P.path([[23, 71], [32, 65]], 'scarf', .8); P.path([[66, 83], [72, 92]], 'scarf', .78); } },
      peinture(c) { const { P, K } = c; if (!c.fin) { P.dot(-7, -13, K, .3); return; } P.path([[-10, -13], [-5, -11.4]], K, .32); P.path([[-9, -11.6], [-6, -10.6]], K, .24); P.path([[-8, -14.4], [-6, -13.8]], K, .4); P.dot(12, -36, K, .3); P.dot(13, -35, K, .3); },
      devant(c) { if (c.fin) { c.P.line(-6.4, -31.4, -5, -26, c.K, .7); c.P.line(-5.6, -31.4, -4.2, -26, c.K, .56); } } }, // un sourcil coupé par un éclat de métal

    gaspard: { L: .92, J: .78, M: 3, creux: .1, nez: [3, -.6, 1.6], iris: 'gris', oeil: { w: 10, o: 5, p: -.2, lid: 1 }, sou: 2, arc: 2.6, sy: -1, taille: 1.1, y: -1, stache: 'ciree', bw: 9, my: 1.6, fierte: 1, tissu: 'dark', cou: .8, carrure: .9,
      hum: { sourire: { mc: 1.1, mk: 0, mo: 0, by: -.6, bo: 0, low: .8, rouge: 0, tilt: 0, mw: 1 }, colere: { mo: 0, bi: 2.4, bo: -1, lid: 1, mc: -.8, tilt: 0, serre: 0 }, surprise: { mo: 2, by: -4, ouv: 2, tilt: 0 }, triste: { bi: -2, bo: 1, lid: 1, tilt: .06 }, inquiet: { tilt: 0, mk: -.6 }, fier: { tilt: -.1, by: -2, lid: 1.6 } },
      habit(c) { const { P } = c; forme(c, 'shirt', [[34, 82], [36, 64], [46, 70], [57, 64], [60, 82], [47, 90]], { vif: 1, bevel: 2 }); forme(c, 'shirt', [[34, 66], [45, 74], [38, 80], [33, 76]], { vif: 1, edge: 2, bevel: 1.4, bias: .06 }); forme(c, 'shirt', [[60, 66], [49, 74], [56, 80], [61, 76]], { vif: 1, edge: 2, bevel: 1.4, bias: -.06 });
        forme(c, 'vViolet', [[42, 74], [52, 74], [55, 84], [47, 101], [39, 84]], { vif: 1, bevel: 2.4, bias: -.06 }); P.begin().ball(47, 80, 2.4, 2.4).commit('gold'); if (c.fin) P.path([[43, 86], [47, 92], [51, 86]], 'vViolet', .2); },
      devant(c) { const { P } = c; forme(c, 'dark', [[-13.6, -38], [-14.6, -54], [-9, -62], [3, -64], [14, -61], [18, -53], [17, -37], [2, -41]], { bevel: 5, curve: .7 }); forme(c, 'vViolet', [[-14, -43], [2, -47], [17.4, -42.6], [17, -36.6], [2, -41], [-13.8, -37]], { vif: 1, edge: 1, bevel: 1.4, bias: -.1 }); forme(c, 'dark', [[-22, -35], [-16, -39], [2, -42.6], [19, -38], [24, -34], [18, -33.4], [2, -36.6], [-15, -33]], { bevel: 1.6, curve: .3, shadow: [0, 2, .24], bias: .08 });
        if (c.fin) { P.path([[-10, -56], [-4, -60], [4, -61]], 'dark', .84); P.path([[-10, -53], [-6, -57]], 'dark', .7); }
        const [X, Y, R] = verre(c, -2.8, -21, 6.6, 'gold'); if (c.fin) for (let i = 0; i < 34; i++) { const u = i / 33, x = X - R - Math.sin(u * 3.1) * 5 - u * 1, y = Y + 2 + u * 40; if (i % 2) P._dot(Math.round(x), Math.round(y), 'gold', .75); else P._dot(Math.round(x), Math.round(y), 'gold', .4); } } },

    suie: { L: 1.03, J: .84, M: -2, joue: 1.6, nez: [-2, .4, 0], iris: 'brun', oeil: { w: 11, o: 8, p: 0 }, sou: 2.6, sy: -3.4, arc: 2, bw: 11, trou: 1, taille: 1.16, cou: .74, carrure: .8, hum: { sourire: { mo: 3.4, mc: 3.4, mw: 3, low: .8 }, fier: { mo: 2, dents: 1, mc: 2.6, lid: .4 }, surprise: { mo: 6 } },
      fond(c) { const { P } = c; P.begin().limb(74, 101, 1.6, 85, 26, 1.4).commit('wood'); for (let i = 0; i < 22; i++) { const a = i / 22 * TAU; P.begin().lock(85 + Math.cos(a) * 3, 20 + Math.sin(a) * 2.4, Math.cos(a) * 10, Math.sin(a) * 9, 4, 1).commit('char', { edge: 1, bias: i % 2 ? .1 : -.06 }); } P.begin().ball(85, 20, 3, 3).commit('iron'); },
      habit(c) { forme(c, 'cloth', [[27, 80], [32, 72], [45, 76], [59, 71], [66, 79], [54, 86], [44, 92], [36, 86]], { bevel: 3, shadow: [0, 2, .2] }); if (c.fin) { c.P.path([[32, 78], [42, 83]], 'cloth', .24); c.P.path([[58, 76], [50, 83]], 'cloth', .24); c.P.path([[34, 75], [42, 78]], 'cloth', .8); } },
      peinture(c) { const { P } = c; for (const [x, y, a, b] of [[-9, -11, 4, 2], [4, -38, 4, 1.6]]) P.begin().ball(x, y, a, b, .3).commit('char', { only: [c.face], bias: -.06 }); },
      devant(c) { const { P } = c; forme(c, 'cloth', [[-17, -36], [-12, -43], [2, -47.6], [14, -44], [19, -36], [14, -38], [2, -41.6], [-10, -37]], { vif: 1, bevel: 1.6, edge: 2, shadow: [0, 1, .2] }); if (c.fin) P.path([[-13, -39.6], [2, -45], [14, -41.4]], 'cloth', .82); P.begin().lock(-15, -39, -9, -7, 6, 1).lock(-15, -38, -11, 1, 5, -1).commit('cloth', { bias: .06 });
        verre(c, 11, -20, 6.8, 'gold'); verre(c, -3.6, -20.4, 8, 'gold'); if (c.fin) { P.line(-11.6, -21.4, -15, -22.6, 'gold', .5); P.dot(4, -22.4, 'gold', .8); P.dot(4.6, -15.6, 'char', .2); P.dot(8.6, -13.4, 'char', .3); P.dot(9.4, -13.4, 'char', .3); } } },

    maera: { J: 1, M: .4, creux: .05, nez: [1, 0, .8], iris: 'gris', cerne: 1, oeil: { w: 11, o: 5.6, p: .3, lid: .8, cils: 1 }, levres: 'scar', sou: 2.6, sy: .6, arc: 1, expr: .85, fierte: 1, mc: -.3, cou: 1.02, tissu: 'cloth', hum: { sourire: { mo: 0, mc: 2.8, low: 1.6, rouge: 0, tilt: -.06 }, colere: { mo: 0, serre: 0, mc: -1.4 }, triste: { gy: 2, lid: 2.4 }, surprise: { mo: 3 } },
      habit(c) { const { P } = c; forme(c, 'cloth', [[-6, 101], [0, 84], [12, 76], [26, 74], [36, 80], [30, 90], [22, 101]], { bevel: 5, shadow: [2, 1, .2] }); if (c.fin) { P.path([[6, 86], [4, 100]], 'cloth', .2); P.path([[16, 80], [14, 100]], 'cloth', .24); P.path([[10, 82], [20, 78]], 'cloth', .82); } P.begin().ball(31, 82, 4.4, 4.4).commit('gold'); P.begin().ball(31, 82, 2, 2).commit('j2', { edge: 1 }); },
      peinture(c) { rides(c); }, devant(c) { const { P, K } = c, X = c.fin ? [[-7.6, -34], [-6, -27], [-6.6, -20], [-4.4, -12], [-5, -8]] : [[-7, -16], [-5, -11]]; if (!c.clos || !c.fin) { P.path(X.slice(0, 2), 'scar', .5); P.path(X.slice(c.fin ? 2 : 0), 'scar', .5); } else P.path(X, 'scar', .5); if (c.fin) { P.path([[-6.6, -34], [-5.2, -28]], 'scar', .9); P.path([[-5, -16], [-3.4, -11.6], [-4, -8]], 'scar', .9); } meches(c, 'ashlight', [[7, -51, -11, 13, 5, 3], [10, -50, 6, 12, 3, -2]], { bias: -.06 }); } },

    aubin: { L: 1.16, J: 1.3, M: 1, joue: 2.6, nez: [0, 2, 1], iris: 'brun', oeil: { w: 10, o: 5, p: -.8, lid: 1 }, sou: 3.4, arc: 2.4, pentes: -1, taille: 1.1, y: 2, cou: 1.6, carrure: 1.2, crane: 1, tissu: 'vBure', hum: { colere: { bi: 2, bo: 0, mo: 0, serre: 0, lid: 1.4, mc: -1.6 }, sourire: { low: 2.4, mo: 0, mc: 2.6 }, surprise: { mo: 3.6 }, fier: { tilt: 0, mk: 0, mc: 2, lid: 2 } },
      peinture(c) { const { P, H } = c; forme(c, H, [[-15.6, -14], [-19, -26], [-17.4, -37], [-12, -42], [-13, -32], [-12.6, -22]], { edge: 1, bevel: 3 }); forme(c, H, [[17, -38], [20, -34], [19.6, -26], [18, -30]], { edge: 1, bevel: 2 }); P.begin().ball(1, -46, 7, 2).shade(.1, [c.face]); },
      avant(c) { const { P } = c; P.use(null); for (let i = 0; i < 11; i++) { const a = Math.PI * (.06 + .88 * i / 10), x = 47 + Math.cos(a) * 29, y = 74 + Math.sin(a) * 19; P.begin().ball(x, y, 3.3, 3.3).commit(i === 5 ? 'gold' : 'wood', { bias: .16, shadow: [0, 2, .2] }); if (c.fin) P.dot(x - 1.4, y - 1.4, i === 5 ? 'gold' : 'wood', .95); } } },

    ysolde: { L: .95, J: .8, M: 0, nez: [-1.4, -1, 0], iris: 'vert', oeil: { w: 11, o: 6, p: 1.2, lid: 1.4, cils: 1 }, sou: 1.8, arc: 3, sy: -1, pentes: 1, bw: 9, levres: 'scarf', taille: 1.12, y: 0, cou: .72, carrure: .84, fierte: 1, tissu: 'vViolet',
      hum: { sourire: { mo: 0, mc: 1.8, mk: 1.4, lid: .8, rouge: 0, tilt: -.09 }, colere: { mo: 0, serre: 0, mc: -.6, bi: 2.6, lid: 1.4, tilt: -.04 }, surprise: { mo: 2.6, by: -3, tilt: .04 }, triste: { lid: 1.8 }, fier: { lid: 1.4, by: -2 } },
      fond(c) { const { P } = c, D = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * (1.16 - 1.32 * i / 14) + Math.PI, r = i % 2 ? 41 : 37.6; D.push([47 + Math.cos(a) * r, 69 + Math.sin(a) * r * .84]); } D.push([66, 88], [28, 88]); // la grande collerette, un éventail raide derrière la tête
        P.begin().poly(D, { bevel: 2, curve: .3 }).commit('vViolet', { bias: -.16 }); if (!c.fin) return; for (let i = 0; i < 15; i++) { const [x, y] = D[i]; if (i % 2) { P.line(47, 72, x, y, 'vViolet', .74); P.dot(x, y, 'gold', .9); P.dot(x + 1, y, 'gold', .6); } else P.line(47, 72, x, y, 'vViolet', .1); if (i < 14) P.line(x, y + 1, D[i + 1][0], D[i + 1][1] + 1, 'gold', .55); } },
      habit(c) { const { P, K } = c; forme(c, K, [[34, 74], [58, 74], [60, 84], [47, 101], [33, 84]], { vif: 1, bevel: 1, bias: -.08, edge: 1 }); if (c.fin) { P.path([[38, 82], [45, 86]], K, .4); P.path([[56, 82], [50, 86]], K, .34); } P.path([[33, 78], [38, 85], [47, 89], [55, 85], [60, 78]], 'gold', .7); P.path([[33, 79], [38, 86], [47, 90], [55, 86], [60, 79]], 'gold', .4); P.begin().poly([[47, 87], [51, 91], [47, 97], [43, 91]], { bevel: 1.6 }).commit('j7'); if (c.fin) P.dot(46, 90, 'eyewhite', .95); },
      devant(c) { const { P } = c; boucleOreille(c, 'j7'); if (c.fin) { P.dot(1, -7.6, 'ink', .1); P.line(-20, -63, 4, -51, 'gold', .5); P.line(-20, -64, 4, -52, 'gold', .85); } P.begin().ball(-21, -64, 2.2, 2.2).commit('j7'); for (const [x, y] of [[-13, -40], [-8, -45.4], [-1, -48.6], [7, -49]]) P.begin().ball(x, y, 1.5, 1.5).commit('ashlight', { edge: 1, bias: .1 }); } },

    dorn: { L: 1.12, J: 1.24, joue: 1.6, nez: [1, 3, 0], iris: 'brun', oeil: { w: 10, o: 5, p: -.2, lid: .6 }, sou: 4.4, brous: 1, arc: 1.6, taille: 1.08, y: -4, cou: 1.4, carrure: 1.1, crane: 1, large: 1.7, bw: 11, barbeL: 27, fierte: 1, tissu: 'scarf', hum: { sourire: { mo: 3.6 }, colere: { mo: 4, serre: 0 } },
      peinture(c) { const { P } = c; P.begin().ball(1, -46, 7, 2).shade(.1, [c.face]); if (c.fin) { P.path([[4, -44], [8, -41], [7, -39]], c.K, .34); rides(c); } },
      devant(c) { const { P } = c; for (const [x, y] of [[-5, 13], [10, 15]]) { P.begin().poly([[x - 3.4, y - 2], [x + 3.4, y - 1.6], [x + 3, y + 2.4], [x - 3, y + 2]], { bevel: 1.4 }).commit('gold'); if (c.fin) P.dot(x - 1, y, 'gold', .95); }
        P.begin(1).limb(-14.6, -19.6, 1.9, -21, -25, 2.8).limb(-21, -25, 2.8, -29, -37, 5.6).commit('m0'); P.begin().ball(-30.6, -39.4, 8, 4.6, -.62).commit('m0', { bias: .06 }); P.begin().ball(-31.2, -40.2, 5.8, 2.6, -.62).commit('coal', { edge: 1 }); P.begin().ball(-20.6, -24.6, 3.6, 1.6, 2.2).commit('gold', { edge: 1 }); } }, // le cornet de cuivre

    nim: { L: .98, J: .84, M: -.6, nez: [-1.4, -.4, 0], iris: 'or', oeil: { w: 11, o: 6.8, p: 1.3, cils: 1 }, sou: 2.4, arc: 1.4, pentes: 1.2, bw: 11, mk: 1, taille: 1.1, y: 1, poil: 'hair', cou: .8, carrure: .88, tissu: 'vMousse', hum: { sourire: { mk: 2, mo: 1.8, mw: 2 }, fier: { mk: 2.6 } },
      peinture(c) { const { P, K } = c; forme(c, 'scarf', [[-16, -33], [-8, -38], [4, -39.6], [17, -36], [17, -30.6], [4, -33.8], [-8, -32], [-15, -27]], { vif: 1, bevel: 1.6, edge: 1, shadow: [0, 1, .16] }); if (c.fin) { P.path([[-13, -32], [-6, -35.6], [4, -37]], 'scarf', .84); taches(c, [[-7, -15], [-4.6, -14], [-9, -14], [-6, -12.6], [-2.4, -15], [12.6, -14.6], [14, -13]], K, .3); P.path([[4.6, -20.4], [8.6, -17.6]], 'scar', .4); P.path([[4.6, -19.6], [8.6, -16.8]], 'scar', .85); } boucleOreille(c); },
      avant(c) { const { P } = c; for (const [x, a] of [[14, -.5], [82, .5]]) { P.use(xf(x, 74, a)); P.begin().limb(0, 16, 2, 0, 3, 1.8).commit('leather', { bias: -.06 }); P.begin().ball(0, 0, 2.8, 2.8).commit('gold'); P.begin().poly([[-5, 15], [5, 15], [5, 18], [-5, 18]], { bevel: 1 }).commit('m1'); } P.use(null); } },

    oswin: { L: .94, J: .84, M: 1, creux: .08, nez: [2.6, .6, 1], iris: 'gris', cerne: 1, oeil: { w: 10, o: 5, p: -.6, lid: .8 }, sou: 3.6, brous: 1, arc: 2.2, pentes: -1.6, taille: 1.08, y: -4, vieux: 1, barbeL: 28, bw: 9, carrure: .86, tissu: 'cloth', fierte: 1,
      devant(c) { const { P } = c; verre(c, 11.4, -16.4, 4.6, 'gold', { demi: 1 }); verre(c, -2, -16.6, 5.4, 'gold', { demi: 1 }); if (c.fin) { P.line(4, -17, 7, -17.4, 'gold', .8); P.line(-7.6, -17.4, -13, -21, 'gold', .5); }
        P.begin().poly(S([[-13, -20], [-19, -34], [-26, -50], [-33, -60], [-32, -46], [-26, -34], [-17, -22]]), { bevel: 2.6 }).commit('shirt', { bias: .02 }); if (c.fin) { P.path([[-12, -18], [-20, -34], [-32, -58]], 'shirt', .3); P.path([[-24, -40], [-30, -45]], 'shirt', .34); P.path([[-21, -34], [-27, -38]], 'shirt', .34); } P.path([[-12, -18], [-9, -12]], 'ink', .3); } },

    orvane: { L: 1.04, J: 1.06, M: 1, creux: .1, nez: [2, 1.4, 1], peau: 'vSpectre', poil: 'vFumee', iris: 'braise', braise: 1, brume: 1, oeil: { w: 12, o: 6, p: 1, lid: .6 }, sou: 5, brous: 1, bi: 1.4, arc: .8, sy: 1.6, taille: 1.04, y: -13, vieux: 1, barbeL: 30, bw: 11, fierte: 1, froid: 1, carrure: 1.1, cou: 1.3, tissu: 'cloth', tenue: 'cape', bias: -.2, expr: .9,
      hum: { sourire: { mo: 1, dents: 0, rouge: 0 }, colere: { mo: 4, serre: 0, dents: 0 }, surprise: { mo: 4 }, fier: { mk: 0 } },
      fond(c) { for (const l of [[18, 72, -2.0, 46, 9, .5], [76, 70, -1.1, 44, 9, -.5], [26, 40, -2.2, 34, 7, .9], [66, 38, -.9, 32, 7, -.9], [30, 26, -1.9, 26, 6, .7], [58, 24, -1.2, 24, 6, -.7]]) volute(c, 'vSpectre', ...l, -.36, .5); c.P.fumee = c.P.order; }, // il traîne sa propre fumée
      devant(c) { const { P } = c; for (const [x, y, a, b] of [[0, -42, 9, -42], [4.5, -42, 4.5, -36.6]]) { P.line(x, y, a, b, 'hot', .74); if (c.fin) P.line(x + (x === a ? 1 : 0), y + (y === b ? 1 : 0), a + (x === a ? 1 : 0), b + (y === b ? 1 : 0), 'hot', .5); } // sur le front, la marque du premier marteau
        if (!c.fin) return; let nv = 0; for (const l of [[-13, -6, 2.05, 48, 4.4, .1], [17, -7, 1.1, 46, 4.4, -.1], [-11, -4, 1.9, 48, 4.4, -.1], [14.6, -5, 1.25, 46, 4.4, .1], [-8, -3, 1.78, 46, 4.4, .1], [11.6, -4, 1.38, 46, 4.4, -.1], [-4.6, -2, 1.66, 44, 4.2, -.1], [8.4, -2, 1.5, 44, 4.2, .1], [2, 0, 1.58, 42, 4.6, 0]]) volute(c, 'vFumee', ...l, -.2 + (++nv % 3) * .07, .5, nv * 1.7); moustache(c, 'grosse'); bouche(c); // la barbe coule comme une fumée lourde
        for (const L of [[[-4, -2], [-5, 5], [-8, 14], [-7, 20]], [[8, 0], [9.4, 7], [13, 15], [12, 21]], [[2, 2], [1.4, 9], [3, 17], [1, 24]], [[-8, 4], [-13, 9], [-17, 16]], [[13, 3], [17, 8], [22, 14]]]) { P.path(L, 'hot', .3); P.dot(L[1][0], L[1][1], 'hot', .7); P.dot(L[1][0], L[1][1] - 1, 'hot', .5); } // des braises y couvent
        const r = RIG.rng(41); for (let i = 0; i < 14; i++) P.dot(-24 + r() * 52, -50 + r() * 66, 'hot', .2 + r() * .5); } },
    systeme: { froid: 1, tout: sceau },
    inconnu: { peau: 'dark', poil: 'dark', coiffe: 'capuche', tenue: 'cape', tissu: 'char', iris: 'nuit', blanc: ['ash', .3, .85], bias: -.22, nez: [0, 0, 0], bw: 8, taille: 1.1, fierte: 1, oeil: { w: 10, o: 5, p: .6, lid: .6 }, hum: { sourire: { mo: 0, rouge: 0 }, colere: { mo: 0, serre: 0, lid: 1.2 }, surprise: { mo: 3 } } },

    /* --- les rivaux --- */
    navet: { L: 1.12, J: .98, M: -1, joue: 3, nez: [-1, 1.6, 0], iris: 'bleu', oeil: { w: 10, o: 7, p: -.5 }, sou: 2.6, arc: 2.6, oreille: 1.36, rouge: 1, dents: 1, bw: 11, taille: 1.14, carrure: 1, cou: 1.1, hum: { neutre: { mo: 1.4, mc: .8, dents: 1 } },
      devant(c) { const { P } = c; meches(c, c.H, [[2, -49, -9, -17, 7, -4], [3, -49, 1, -20, 7, 1], [4, -49, 11, -14, 7, 4]], { edge: 2, bias: .06 }); if (c.fin) { taches(c, [[-7, -16], [-4, -14.6], [-9, -13], [-5.6, -12], [13, -15], [14.6, -13]], 'scar', .55); P.line(10, -7, 23, -13, 'vBlond', .5); P.line(10, -8, 23, -14, 'vBlond', .8); P.begin().ball(24.6, -15, 3, 1.5, -.5).commit('vBlond'); } } },
    pioche: { J: 1, iris: 'brun', nez: [-.6, .6, 0], oeil: { w: 11, o: 6.4, p: .5, cils: 1 }, sou: 3, bw: 12, taille: 1.16, carrure: .96, tissu: 'gold', mc: .5, hum: { sourire: { mw: 3 } },
      peinture(c) { const { P } = c; if (c.fin) { P.begin().poly([[3.6, -19.6], [10.4, -18.4], [10.2, -15.6], [3.2, -16.6]], { bevel: .6 }).commit('shirt', { edge: 1 }); P.dot(6, -17.6, 'shirt', .3); P.dot(8, -17.2, 'shirt', .3); taches(c, [[-9, -12], [-8, -11], [-6, -11.6]], c.K, .22); } },
      devant(c) { const { P } = c; forme(c, 'boots', [[-17, -36], [-10, -43], [3, -46.6], [18, -42], [18, -37], [3, -41], [-10, -37.6], [-16, -31]], { vif: 1, bevel: 1.4 }); for (const [x, y, r] of [[-3, -44, 5.6], [10, -44.4, 4.8]]) { P.begin().ball(x, y, r, r * .9).commit('gold', { shadow: [0, 1, .2] }); P.begin().ball(x, y, r - 1.7, r * .9 - 1.7).commit('j5', { edge: 1 }); if (c.fin) P.dot(x - 1.4, y - 1, 'eyewhite', .95); } } },
    ombre: { L: .95, J: .8, creux: .06, nez: [0, -.6, 0], iris: 'violet', cerne: 1, oeil: { w: 11, o: 5.4, p: .8, lid: 1.6 }, sou: 2.4, bw: 9, mc: -.8, taille: 1.1, y: 1, tissu: 'dark', expr: .9, carrure: .88, hum: { sourire: { mo: 0, mk: 1.6, mc: .6, rouge: 0 }, surprise: { mo: 4.6 } },
      peinture(c) { if (c.fin) { const { P } = c; P.path([[-6, -15], [-6, -11]], 'dark', .3); P.path([[-3, -15], [-3, -12.6]], 'dark', .3); P.dot(2, -5, 'scar', .6); P.dot(12, -34, 'scar', .6); } },
      avant(c) { const { P } = c; P.use(c.T); meches(c, 'dark', [[4, -46, 12, 34, 10, -5], [0, -46, 13, 26, 7, -3]], { shadow: [-1, 1, .16], alt: 1 }); if (c.fin) P.path([[7, -44], [14, -30], [15, -18]], 'j4', .5); } },
    grosbill: { L: 1.1, J: 1.32, M: 2, nez: [0, 2.2, 1.6], iris: 'brun', oeil: { w: 10, o: 4.6, p: .2, lid: 1 }, sou: 4, arc: .6, bi: 1, bw: 14, trou: 1, dents: 1, taille: 1.12, y: 1, cou: 1.7, carrure: 1.16, hum: { sourire: { mo: 3, mc: 2, mw: 3 }, neutre: { mk: .8 } },
      peinture(c) { const { P, K } = c; for (const x of [-10, -5]) P.begin().poly([[x, -17], [x + 3, -16.6], [x + 1.6, -9], [x - 1, -10]], { bevel: 0 }).commit('scarf', { only: [c.face], bias: -.2 }); P.begin().poly([[13, -17], [15.4, -17], [14.6, -9], [12.6, -9.6]], { bevel: 0 }).commit('scarf', { only: [c.face], bias: -.2 }); if (c.fin) for (let i = 0; i < 18; i++) P.dot(-9 + (i * 5.3) % 24, -5 + (i * 3.1) % 6, K, .3); },
      devant(c) { boucleOreille(c); } },
    selene: { L: .94, J: .78, nez: [-1.6, -1, 0], iris: 'bleu', oeil: { w: 11, o: 6, p: .8, lid: 1.6, cils: 1 }, sou: 1.6, arc: 2, bw: 8, levres: 'scar', taille: 1.14, cou: .74, carrure: .8, expr: .7, hum: { sourire: { mo: 0, mc: 1.6, rouge: 0 }, surprise: { mo: 2.4 }, colere: { mo: 0, serre: 0 } },
      devant(c) { const { P } = c; P.path([[-13, -34], [-6, -39], [4, -41], [14, -38]], 'm2', .8); if (c.fin) P.path([[-13, -33], [-6, -38], [4, -40], [14, -37]], 'm2', .4); P.begin().ball(4.4, -43, 4.6, 4.6).commit('m2'); P.begin().ball(6.4, -44, 3.6, 3.6).commit('cloth', { edge: 0, bias: -.1 }); P.begin().ball(4, -35.6, 1.4, 2).commit('j2', { edge: 1 }); boucleOreille(c, 'm2'); } },
    tankpapy: { L: 1.08, J: 1.2, joue: 1, nez: [1, 2, 0], iris: 'bleu', oeil: { w: 10, o: 4.6, p: -.8, lid: 1.2 }, sou: 5.4, brous: 1, arc: 1.4, pentes: -2, sy: 1, taille: 1.08, y: -3, cou: 1.5, carrure: 1.14, crane: 1, rouge: 1, barbeL: 25, bw: 11, tissu: 'vMousse',
      peinture(c) { const { P } = c; P.begin().ball(1, -46, 7, 2).shade(.1, [c.face]); for (const [x, y, r] of [[-6, -42, 1.6], [-2, -44, 1], [9, -43, 1.3]]) P.begin().ball(x, y, r, r * .8).shade(-.14, [c.face]); forme(c, c.H, [[-14.4, -14], [-19, -22], [-17, -31], [-13, -33], [-12.6, -22]], { edge: 1, bevel: 3 }); },
      devant(c) { const { P } = c; if (c.fin) P.path([[4, -46], [9, -41], [7, -38]], 'scar', .6); }, avant(c) { const { P } = c; P.begin().poly([[69, 80], [77, 80], [75, 90], [71, 90]], { bevel: 1 }).commit('scarf'); P.begin().ball(73, 92, 3.6, 3.6).commit('gold'); } },
    mimosa: { L: 1, J: .82, joue: 1.4, M: -1, nez: [-2, -.4, 0], iris: 'vert', oeil: { w: 11, o: 7.4, p: .8, cils: 1 }, sou: 2, arc: 2.4, sy: -1, bw: 10, levres: 'scar', rouge: 1, taille: 1.12, cou: .76, carrure: .84, mc: .8,
      devant(c) { const { P } = c; for (const [x, y, r] of [[-15, -36, 3.2], [-10, -42, 3.6], [-17, -29, 2.6], [-12, -34.6, 2.4], [-5, -45, 2.6]]) { P.begin().ball(x, y, r, r).commit('vBlond', { bias: .04, shadow: [0, 1, .2] }); if (c.fin) { P.dot(x - 1, y - 1.4, 'vBlond', .98); P.dot(x + 1, y + .6, 'vBlond', .5); P.dot(x - 1, y + 1, 'vBlond', .5); } } P.begin().lock(-18, -34, -8, -3, 4, 1).lock(-17, -26, -7, 4, 4, -1).commit('vMousse', { bias: .1 }); taches(c, [[-6, -14], [-4, -13], [-8, -13], [13, -14]], 'scar', .5); } },
    braskor: { L: 1.08, J: 1.24, M: 1, nez: [.4, 2.4, 0], iris: 'or', oeil: { w: 11, o: 5.2, p: .4, lid: .8 }, sou: 4, arc: .8, bw: 13, taille: 1.12, cou: 1.6, carrure: 1.16, fierte: 1, tissu: 'scarf', hum: { sourire: { mw: 3, mo: 2.6 } },
      peinture(c) { const { P } = c; if (!c.fin) return; for (const [a, b, x, y] of [[-10, -17, -4, -15], [-10, -14, -4, -12], [-9, -11, -5, -9.4], [13, -16, 16, -17], [13, -13, 16, -14]]) { P.line(a, b, x, y, 'shirt', .7); } P.path([[5, -38], [5, -31]], 'shirt', .7); P.dot(2, -35, 'shirt', .7); P.dot(8, -35, 'shirt', .7); },
      devant(c) { boucleOreille(c); const { P } = c; if (c.fin) P.path([[10.4, -13], [11.4, -11.6], [10, -11.4]], 'gold', .8); } },
    corbeau: { L: .95, J: .8, creux: .08, nez: [1, -.8, .8], iris: 'nuit', cerne: 1, oeil: { w: 11, o: 6, p: .4, lid: .8 }, sou: 1.8, arc: 1.4, bw: 8, taille: 1.02, y: 3, cache: 1, carrure: .86, expr: .7, fierte: 1, tissu: 'dark', hum: { sourire: { mo: 0, mc: 2.4, mw: 3, rouge: 0 }, surprise: { mo: 3 }, colere: { mo: 0, serre: 0 } },
      avant(c) { const { P } = c, h = c.h, b = c.parle > 1 ? 2 : 0; P.use(xf(80, 80, (h.tilt || 0) * -1.5)); // la corneille sur l'épaule
        P.begin().poly(S([[9, -2], [12, 8], [16, 22], [6, 12]]), { bevel: 2 }).commit('char', { bias: -.06 }); P.begin(3).ball(3, -2, 8, 10, .3).ball(-1, -15, 6, 5.6).commit('char'); meches(c, 'char', [[5, -8, 7, 17, 9, 2], [2, -4, 5, 14, 6, 1]], { bias: .04, alt: 1 });
        P.begin().poly([[-5.6, -18], [-15, -13.4 - b * .4], [-5, -13.6]], { bevel: 1 }).commit('iron'); if (b) P.begin().poly([[-5.4, -13], [-12, -10.4], [-4.6, -11]], { bevel: .8 }).commit('iron', { bias: -.1 }); P.begin().ball(-2, -16.4, 1.7, 1.7).commit('eyeA', { edge: 1, glow: .5 }); P.dot(-2.4, -16.8, 'ink', .1); if (c.fin) { P.path([[-3, -20], [1, -20.6], [4, -18]], 'char', .74); P.path([[-1, -8], [0, 0]], 'char', .66); } P.use(null);
        P.begin().poly([[45, 84], [47, 80], [49, 84], [53, 86], [49, 88], [47, 96], [45, 88], [41, 86]], { bevel: 1 }).commit('m2'); } },
    kaiser: { L: 1.02, J: 1.12, M: 1.6, nez: [.6, 0, .4], iris: 'bleu', oeil: { w: 11, o: 5.6, p: .6, lid: 1.2 }, sou: 3, arc: 1.8, mk: 1.6, bw: 13, dents: 1, taille: 1.16, carrure: 1.08, cou: 1.2, coiffe: 'long1', tissu: 'gold', tenue: 'garde', fer: 'm5', hum: { neutre: { tilt: -.05, mc: .8 }, sourire: { mw: 4, mo: 2.6 }, fier: { tilt: -.16, mw: 3, mo: 1.6, dents: 1, lid: 2 } },
      habit(c) { const { P } = c; for (const [x, s] of [[17, -1], [78, 1]]) for (let i = 0; i < 5; i++) P.begin().lock(x - 11 + i * 5.4, 82 - (i % 2) * 2, s * 3 + (i - 2) * 2.4, -13, 9, s * 2).commit('shirt', { edge: 1, bias: (i % 2) * .08 - .1 }); P.begin().ball(47, 82, 4, 4).commit('j7'); },
      devant(c) { const { P } = c; if (c.fin) { P.path([[6.8, -2.4], [6.8, .4]], c.K, .3); } P.path([[-14, -35], [-7, -40.6], [4, -43], [16, -39.6]], 'gold', .8); P.path([[-14, -34], [-7, -39.6], [4, -42], [16, -38.6]], 'gold', .4); P.begin().poly([[1.6, -42], [4.4, -51], [7.4, -42], [4.4, -39.6]], { bevel: 1.6 }).commit('gold'); if (c.fin) P.dot(4.4, -43, 'j7', .7); } },
    lune: { L: 1, J: .96, nez: [0, .8, 0], iris: 'violet', oeil: { w: 11, o: 5.6, p: 1.2, lid: 1, cils: 1 }, sou: 2.4, arc: 1, pentes: 1, levres: 'vViolet', bw: 10, taille: 1.14, carrure: 1, queueHaut: 1, lien: 'm4', tissu: 'vViolet', fer: 'm4', expr: .8, fierte: 1, hum: { sourire: { mo: 0, mc: 2 }, colere: { serre: 1 } },
      devant(c) { const { P } = c, m = 'm2'; P.begin().poly(S([[-1, -36], [-9, -33], [-12.4, -24], [-11, -14], [-5, -8.6], [-9.6, -15], [-10, -23], [-7, -30]]), { bevel: 1.6 }).commit(m, { shadow: [1, 1, .2] }); if (c.fin) { P.dot(-11, -24, 'g4', .5); P.dot(-10, -15, 'g4', .5); P.dot(-6, -32, 'g4', .5); } boucleOreille(c, 'm2'); } }, // un croissant de fer soudé autour de l'œil
    azrel: { L: .96, J: .84, M: 1, creux: .05, nez: [1, -.8, .4], iris: 'rouge', cerne: 1, oeil: { w: 11, o: 5, p: .8, lid: 1.8 }, sou: 2, arc: .8, bw: 9, taille: 1.14, carrure: 1, tissu: 'scarf', expr: .45, fierte: 1, hum: { sourire: { mo: 0, rouge: 0, mc: 2.4 }, colere: { mo: 0, serre: 0 }, surprise: { mo: 2, lid: -1.4 }, triste: { gy: 1 } },
      habit(c) { const { P } = c; forme(c, 'scarf', [[8, 92], [10, 70], [20, 50], [28, 68], [40, 84], [36, 98]], { vif: 1, bevel: 3 }); forme(c, 'scarf', [[86, 92], [84, 70], [76, 52], [66, 68], [54, 84], [58, 98]], { vif: 1, bevel: 3, bias: -.08 }); if (c.fin) { P.path([[20, 51], [28, 69], [40, 85]], 'gold', .8); P.path([[76, 53], [66, 69], [54, 85]], 'gold', .5); } },
      peinture(c) { if (c.fin) { c.P.path([[12, -36], [12.6, -32]], 'scar', .6); } } },
  });
  COIFFES.long1 = { arriere: COIFFES.court.arriere, avant(c, m) { forme(c, m, [[-15, -18], [-17, -32], [-13, -45], [-2, -54], [12, -54], [20, -45], [18, -33], [15, -40], [6, -44], [-4, -42], [-10, -33], [-11, -19]], { edge: 1, shadow: [1, 2, .16], bevel: 5 }); meches(c, m, [[12, -45, -22, -9, 9, -3], [15, -42, -25, -3, 9, -4], [13, -40, -22, 6, 8, -4], [15, -46, 5, 12, 7, 2]], { alt: 1 }); } };

  /* le Système : pas de visage. Un sceau d'angles et de lumière froide ; l'humeur règle l'iris */
  function sceau(c) {
    const { P, h } = c, X = 47, Y = 47, losange = (r, k = 1) => [[X, Y - r], [X + r * k, Y], [X, Y + r], [X - r * k, Y]], oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * TAU; return [X + Math.cos(a) * r, Y + Math.sin(a) * r]; }); P.use(c.fin ? null : xf(47 - 47 * .66, 44 - 47 * .66, 0, .66));
    P.begin().poly(oct(38), { bevel: 3 }).commit('cloth', { bias: -.24 }); P.begin().poly(oct(33), { bevel: 2 }).commit('dark', { bias: -.1 }); const fd = P.order;
    if (c.fin) for (let y = 16; y < 80; y += 3) P.begin().poly([[14, y], [80, y], [80, y + 1], [14, y + 1]], { bevel: 0 }).shade(.14, [fd]);
    const trait = (L, m, t) => P.path(L.concat([L[0]]), m, t); trait(oct(35), 'g8', .3); if (c.fin) { trait(oct(36), 'g8', .1); trait(losange(30), 'g8', .3); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, C = Math.cos(a), Q = Math.sin(a); P.begin().poly([[X + C * 36 - Q * 2.6, Y + Q * 36 + C * 2.6], [X + C * (i % 2 ? 41 : 46), Y + Q * (i % 2 ? 41 : 46)], [X + C * 36 + Q * 2.6, Y + Q * 36 - C * 2.6]], { bevel: 1 }).commit('j8'); }
    P.begin().poly(losange(25, .92), { bevel: 5 }).commit('j2', { bias: -.12, shadow: [0, 2, .3] }); P.begin().poly(losange(17, .92), { bevel: 3 }).commit('cloth', { edge: 1, bias: -.2 });
    const o = c.clos ? 1 : clamp(8 + (h.ouv || 0) * 1.6 - (h.lid || 0) * 2 + c.parle * 1.4, 2, 13), l = h.petit ? 2.6 : 4.4; // l'œil : une fente qui s'ouvre
    P.begin().poly(S([[X - 15, Y], [X, Y - o], [X + 15, Y], [X, Y + o]], 5), { bevel: 0 }).commit(h.bi > 2 ? 'g7' : 'g8', { glow: .3 }); if (!c.clos) { P.begin().poly(losange(Math.min(o, l + 2), .8), { bevel: 0 }).commit('ink', { edge: 0 }); P.begin().poly(losange(Math.min(o, l + 2) * .5, .8), { bevel: 0 }).commit('g8', { edge: 0, glow: .9 }); }
    if (c.fin) { const p = -(h.bi || 0) * .5 + (h.bo || 0) * .5; for (const s of [-1, 1]) { P.line(X + s * 5, Y - 19 + (h.by || 0) - p, X + s * 14, Y - 15 + (h.by || 0) + p, 'g8', .6); P.line(X + s * 5, Y + 20, X + s * 13, Y + 14, 'g8', .3); } P.path([[X - 14, Y - 6], [X - 5, Y - 15]], 'j2', .95); }
  }

  /* ================= ASSEMBLAGE ================= */
  function buste(P, id, hum, allure, o) {
    const F = FICHES[id] || {}, A = allure || {}, q = Object.assign({}, DEF, F), h = Object.assign({}, HUM[hum] || HUM.neutre, q.hum[hum]), n = o.n || 96, ex = q.expr || 1, sexe = q.oeil.cils ? 0 : 1; if (id !== 'suie' && id !== 'navet') { q.M += sexe ? 1.8 : 1; q.L *= .97; q.taille *= .97; q.creux = (q.creux || 0) + (sexe ? .05 : .02); }
    if (A.corps === 'fort' && !F.L) { q.L = 1.08; q.J = 1.2; q.cou = 1.35; q.carrure = 1.14; } if (A.age === 'vieux') q.vieux = 1;
    const c = { P, q, h, n, kp: o.kp || 1, fin: n > 60 || !!o.visage, parle: o.parle || 0, clos: !!o.clos, souffle: o.souffle || 0, K: q.peau || PEAUX[A.peau] || 'skin', H: q.poil || TEINTES[A.teinte] || 'hair', id, hum };
    c.Hs = q.meche || c.H; const M = q.tissu || COULEURS[A.couleur] || 'cloth', co = COIFFES[q.coiffe || A.coiffure], capuche = A.coiffure === 'capuche', mc = capuche ? M : A.coiffure === 'voile' ? 'dark' : c.H;
    c.M = M; q.M += Math.max(0, Math.max((h.mo || 0), c.parle * 2) - 1) * .5; const sc = q.taille, y = 71 + (q.y || 0) + (h.dy || 0) * ex - c.souffle; c.T = xf(44 + (q.x || 0) + (h.dx || 0) * ex, y, (h.tilt || 0) * ex + (q.tilt || 0), sc);
    if (q.tout) { q.tout(c); return; }
    P.use(null); if (q.fond) q.fond(c); P.use(c.T); if (co && co.arriere) co.arriere(c, mc);
    P.base(mul(o.base || xf(), xf(0, -c.souffle * .6))); P.use(null); cou(c); (TENUES[q.tenue || A.tenue] || TENUES.robe)(c, M); if (q.habit) q.habit(c); P.base(o.base || xf());
    P.use(c.T); tete(c); if (q.peinture) { P.use(c.T); q.peinture(c); } const b = q.barbe || A.barbe; if (b && b !== 'moustache') barbe(c, b); P.use(c.T);
    nez(c); P.use(c.T); bouche(c); if (b === 'longue' || b === 'moustache' || q.stache) moustache(c, q.stache || 'grosse'); regard(c);
    P.use(c.T); if (co && co.avant) co.avant(c, mc); P.use(c.T); if (q.devant) q.devant(c); P.use(c.T); if (h.sueur && !q.fierte && c.fin) P.stamp(['.a.', 'aab', 'abb', 'bcb', '.b.'], -12.4 * q.L, -33, { a: ['g8', .5], b: ['g8', .3], c: ['g8', .9] }); P.use(null); if (q.avant) q.avant(c); P.use(null);
  }

  /* la couleur : rampes, puis lumière froide dans le dos et feu de forge devant */
  function eclaire(P, n, o) {
    const s = { w: n, h: n, px: new Uint32Array(n * n) }, k = n / 96, f = { w: n, h: n, sombre: 1, ax: 0, ay: 0, mat: P.mat, flag: P.flag, nx: new Int8Array(n * n), ny: new Int8Array(n * n), tone: new Uint8Array(n * n) };
    for (let i = 0; i < n * n; i++) { f.nx[i] = P.nx[i] * 127; f.ny[i] = P.ny[i] * 127; f.tone[i] = clamp(Math.round(P.tone[i] * 200) + 20, 0, 255); }
    RIG.draw(s.px, n, n, f, 0, 0, { lights: o.froid ? [] : [{ x: 122 * k, y: 92 * k, z: 26 * k, r: 44 * k, c: [255, 120, 40], i: .8, gain: .06 }, { x: -20 * k, y: 26 * k, z: 14 * k, r: 40 * k, c: [70, 120, 255], i: .7, gain: .04 }] });
    const px = s.px, src = px.slice(), vide = (x, y) => x >= 0 && x < n && y >= 0 && y < n && !P.mat[y * n + x], larg = n > 60 ? 2 : 1;
    const teint = (i, c, a) => { const p = src[i], f = (v, w) => Math.round(v + (w - v) * a); px[i] = (0xff000000 | f((p >> 16) & 255, c[2]) << 16 | f((p >> 8) & 255, c[1]) << 8 | f(p & 255, c[0])) >>> 0; };
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x; if (!P.mat[i] || (P.flag[i] & (RIG.LINE | RIG.EMIT))) continue; let d = 0, g = 0;
      for (let j = 1; j <= larg + 1 && !d; j++) if (vide(x + j, y)) d = j; for (let j = 1; j <= larg + 1 && !g; j++) if (vide(x - j, y)) g = j; // le trait compte pour un
      if (P.ord[i] <= P.fumee) continue; if (d > 0 && P.nx[i] > -.2) teint(i, o.froid ? [255, 130, 50] : [255, 156, 62], d <= larg ? .62 : .3); else if (g > 0 && P.nx[i] < .2) teint(i, [110, 160, 255], g <= larg ? .5 : .24);
    }
    if (o.brume) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if ((P.ord[y * n + x] <= P.fumee && (x + y) & 1) || TRAME[(y & 3) * 4 + (x & 3)] < Math.max((y / n - .84) / .16, (Math.abs(x / n - .48) - .33) / .15) * 12) px[y * n + x] = 0; // les bords se défont
    return s;
  }
  const TRAME = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  /* RIG.JOBS.portrait(id, humeur, taille, allure, { parle: 0…2, clos, souffle }) → { w, h, px } */
  function portrait(id, hum, n = 96, allure, o = {}) {
    const P = new Pen(n, n, 0, 0); P.light(-.5, -.62, .6); const v = n > 60 && !!o.visage || (n > 40 && n <= 60), k = v ? n / 59 : n > 60 ? n / 96 : n / (n > 28 ? 59 : 56), base = n > 60 && !v ? xf(0, 0, 0, k) : xf(n / 2 - 47.5 * k, n * .985 - 73 * k, 0, k); // petit : on se rapproche du visage
    P.base(base); buste(P, id, hum, allure, Object.assign({}, o, { n, base, visage: v, kp: v ? Math.min(1, k) : n > 60 ? Math.min(1, k * 1.12) : 1 })); P.finish(); return eclaire(P, n, FICHES[id] || {});
  }
  RIG.JOBS.portrait = portrait;
  RIG.PORTRAITS = { FICHES, HUM, humeurs: Object.keys(HUM) };
});
