/* armures.js : tout le métal que l'on porte, du cuivre (0) à l'aurore (9). Chaque fonction reçoit le métal t ≥ 0 et
   dessine par-dessus le corps, dans le repère que lui donne humain.js. Le corps, les habits et les visages sont là-bas.
   FORME : quelle silhouette pour quel métal. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { xf, spline, clamp, lerp, METALS, GLOWS } = RIG, PI = Math.PI;
  const FORME = [0, 1, 2, 3, 4, 5, 5, 2, 4, 3];

  /* ================= CASQUES ================= */
  /* T : repère de la tête (origine au menton, regard vers +x, sommet du crâne vers y = −15) */
  function casque(P, t, T) {
    const m = METALS[t], g = GLOWS[t], tier = FORME[t]; P.use(T);
    if (tier === 0) { // calotte
      P.begin().poly(spline([[-6.6, -9], [-6.2, -13], [-2, -16.2], [2.8, -16], [6.6, -13], [7.4, -10]], false, 4).concat([[7.4, -9], [-6.6, -8]]), { bevel: 4, curve: .7 }).commit(m, { shadow: [0, 1, .2] });
      P.line(-.6, -15.6, .4, -10.4, m, .12); P.line(.4, -15.6, 1.4, -10.4, m, .82);
      P.begin().poly([[-7.4, -9.4], [8, -10.6], [8.2, -8.6], [-7.4, -7.4]], { bevel: 1 }).commit(m, { bias: .06 });
      for (const [x, y] of [[-4.6, -8.8], [-.6, -9.2], [3.8, -9.6]]) P.dot(x, y, m, .1);
      P.path([[-2.6, -7.4], [-1.8, -3], [.6, -.8]], 'leather', .25);
    } else if (tier === 1) { // heaume à nasal
      P.begin().poly(spline([[-6.8, -3.6], [-7.2, -9.4], [-5, -14.2], [.8, -17.2], [5.4, -14.4], [7.6, -10.4]], false, 4).concat([[7.6, -9], [-1, -8.4], [-2.4, -2.8]]), { bevel: 4, curve: .7 }).commit(m, { shadow: [0, 1, .22] });
      P.begin().poly([[-7, -9.8], [8, -10.8], [8.2, -8.8], [-7, -7.6]], { bevel: 1 }).commit('gold', { bias: -.12 });
      P.begin().poly([[6, -9.2], [7.8, -9.2], [8.2, -4.2], [6.8, -4.2]], { bevel: .8 }).commit(m, { bias: .06 });
      P.line(.8, -16.6, 1.4, -11.4, m, .86); P.line(-.2, -16.6, .4, -11.4, m, .14);
    } else if (tier === 2) { // salade : queue effilée, plumet
      P.begin().lock(-1, -15.8, -9, -1.6, 4.4, -3.4).commit('cloth'); P.begin().lock(-.6, -16, -6.4, -5, 4, -2.4).commit('cloth', { edge: 1, bias: .14 });
      P.begin().poly(spline([[-12.4, -3.4], [-8, -8.4], [-6.6, -13], [-1, -17], [4.8, -15.6], [8, -11]], false, 4).concat([[7.8, -9.4], [-1.8, -7.6], [-4.8, -4], [-11.6, -2]]), { bevel: 4, curve: .6 }).commit(m, { shadow: [0, 1, .22] });
      P.begin().poly(spline([[-1.4, -11.4], [4, -13.4], [9.2, -11.2], [8.8, -8.8], [3.6, -10], [-1, -8.4]], true, 3), { bevel: 1.3 }).commit(m, { bias: .06 });
      P.line(1.6, -10.8, 7.6, -10.6, 'ink', .3); P.dot(-3, -9.4, 'gold', .8); P.path([[-10.6, -3.4], [-5.6, -5.6], [-3, -8]], 'gold', .6);
    } else if (tier === 3) { // bassinet ailé
      P.begin().poly(spline([[-6.8, -2.6], [-7.4, -9], [-5.4, -14], [0, -17.6], [5.2, -14.6], [7.8, -10.2]], false, 4).concat([[8.2, -8.2], [3, -9.4], [-.8, -8], [-1.6, -2.6], [-3.8, -1]]), { bevel: 4, curve: .7 }).commit(m, { shadow: [0, 1, .22] });
      for (const l of [[-2.6, -13.6, -10.6, -8.2, 4.4], [-3.2, -10.8, -9.6, -3.4, 4], [-3.4, -8, -7, .6, 3.4]]) P.begin().lock(l[0], l[1], l[2], l[3], l[4], -1.4).commit(m, { bias: .08 }); // aile à trois plumes
      P.begin().ball(-2.6, -9.8, 1.7).commit(m, { bias: -.06 });
      P.path([[1.4, -16.6], [3.8, -13.4], [4.8, -10]], g, .55);
    } else if (tier === 4) { // masque cornu
      P.begin().poly(spline([[-3.4, -13.6], [-8.4, -15], [-11.8, -20.6], [-11, -23.4], [-7, -18.6], [-1, -16]], true, 4), { bevel: 2 }).commit(m, { bias: .04 });
      P.begin().poly(spline([[-7, -3], [-7.6, -9.6], [-4.4, -14.8], [2, -16.4], [6.8, -13.2], [8.6, -8.4]], false, 4).concat([[8.8, -4.6], [5.6, -.4], [2, -1.2], [-2, -2]]), { bevel: 3.4, curve: .8 }).commit(m, { shadow: [0, 1, .22] });
      P.begin().poly(spline([[1.6, -15.4], [3.8, -19], [3.4, -23.8], [5.2, -25.4], [7.6, -19.6], [6, -13.4]], true, 4), { bevel: 2 }).commit(m, { bias: .06 });
      P.begin().poly([[-2.4, -9.6], [4.8, -6.6], [9.2, -8.6], [9, -5.4], [5, -4], [-2, -6.4]], { bevel: 0 }).shade(-.3);
      P.begin().poly([[-1.4, -8.4], [4.8, -6], [8.8, -7.6], [8.6, -6.2], [4.8, -4.6], [-1.2, -7]], { bevel: 0 }).commit(g, { edge: 0, glow: .5 }); P.path([[1.4, -7], [4.8, -5.4], [7.4, -6.4]], g, .97);
      P.path([[4.4, -15.4], [4.6, -8.6]], m, .84); P.path([[3.4, -15.4], [3.6, -8.8]], m, .08);
      P.path([[2.4, -3.4], [3, -1.2]], m, .06); P.path([[4.8, -3.6], [5, -1]], m, .06); P.path([[7, -4.2], [6.8, -2]], m, .06); P.line(-4.6, -7, -3, -3, m, .66);
    } else { // couronne d'étoiles
      P.begin().poly([[-6, -14], [-8.6, -20.6], [-4, -17.4], [-2.4, -23.4], [.4, -18.4], [3.4, -27], [5, -18.2], [8.8, -22.4], [7.6, -14]], { bevel: 1.8 }).commit(m, { shadow: [0, 1, .18] });
      P.begin().poly(spline([[-6.8, -14.8], [.6, -14.4], [7.8, -15.2], [8, -12.8], [.6, -11.8], [-6.8, -12.4]], true, 3), { bevel: 1.2 }).commit(m, { bias: .06, shadow: [0, 1, .24] });
      P.begin().poly([[3.6, -17.2], [4.6, -14.6], [6.6, -13.4], [4.6, -12.2], [3.6, -9.6], [2.6, -12.2], [.6, -13.4], [2.6, -14.6]], { bevel: 0 }).commit('g3', { glow: .7 }); P.dot(3.6, -13.4, 'g3', .98);
      P.path([[-5.4, -13], [-1, -12.6]], m, .14); for (const [x, y] of [[-8.6, -20.8], [-2.4, -23.6], [3.4, -27], [8.8, -22.6]]) P.dot(x, y, g, .95);
    }
    P.use(null);
  }


  /* ================= CORPS ================= */
  /* ce que le métal impose au tissu : matière des manches, du torse et des jambes ; null : la personne garde ses habits */
  const maille = (x, y) => (((Math.floor(x) + (Math.floor(y) & 1)) & 1) ? .1 : -.1);
  function etoffe(t) {
    const f = FORME[t]; if (f === 1) return { manche: METALS[t], jambe: null, tex: maille, bias: -.08 }; if (f === 4) return { manche: 'dark', jambe: 'dark' }; if (f === 5) return { manche: 'cloth', jambe: 'cloth' }; return { manche: null, jambe: null };
  }
  /* TT : repère du torse (origine au bassin, cou vers y = −17) */
  function plastron(P, t, TT) {
    const tier = FORME[t], m = METALS[t], g = GLOWS[t]; P.use(TT);
    if (tier === 0) { for (const [x, y] of [[1.2, -6.4], [4, -6.4], [1, -3.4], [3.8, -3.4]]) P.begin().ball(x, y, 1.15).commit(m, { edge: 1 }); return P.use(null); } // boutons rivetés sur le tablier
    if (tier === 1) { P.path([[-4.4, -13.4], [0, -8.4], [4.6, -2.4]], 'leather', .5); P.path([[-4.4, -12.4], [0, -7.4], [4.6, -1.4]], 'leather', .25); P.begin().ball(.4, -8, 1.5).commit('gold'); return P.use(null); } // baudrier
    for (let i = 1; i >= 0; i--) P.begin().poly([[-4.8 + i * .3, -4.6 + i * 2.2], [5.2 - i * .2, -4.6 + i * 2.2], [5, -1.6 + i * 2.2], [-4.6, -1.6 + i * 2.2]], { bevel: 1.2, curve: .5 }).commit(m, { bias: -.06 });
    P.begin().poly(spline([[-5.2, -13.2], [-1.6, -16.2], [3.6, -16.2], [7.2, -13], [7, -8], [4.8, -3.6], [-4, -3.6], [-5.4, -8.4]], true, 3), { bevel: 4, curve: .7 }).commit(m, { shadow: [0, 1, .24] });
    P.line(3, -15, 3.2, -4.6, m, .88); P.line(2, -14.8, 2.2, -4.6, m, .16);
    if (tier === 2) { P.path([[-4, -12.6], [1, -11.2], [6, -12.2]], 'gold', .7); }
    if (tier === 3) { P.path([[-3.2, -12.4], [.2, -9], [2.8, -10.2], [5.8, -12]], g, .55); P.begin().ball(3, -9.8, 1.6).commit(g); }
    if (tier === 4) { P.begin().poly([[1, -13], [5, -13], [3.2, -6.4]], { bevel: 0 }).commit(g, { glow: .45 }); P.path([[-4.4, -12], [-1.4, -7.4]], m, .78); }
    if (tier === 5) { P.begin().poly([[2.4, -14], [3.3, -11.4], [5.6, -10.4], [3.3, -9.4], [2.4, -6.8], [1.5, -9.4], [-.8, -10.4], [1.5, -11.4]], { bevel: 0 }).commit('g3', { edge: 1, glow: .4 }); P.path([[-4.4, -12.6], [-3.6, -6]], m, .9); }
    P.use(null);
  }
  /* les pans qui pendent de la ceinture ; s : balancement */
  function tassettes(P, t, TT, p) {
    const tier = FORME[t], m = METALS[t], s = p.sway || 0, q = (x, y) => [x - s * y * .42, y]; if (tier < 2) return; P.use(TT);
    for (const S of [[[-5.6, -.6], [-1, -.6], [-1.4, 6], [-4, 9], [-7.6, 6]], [[3, -.6], [5.6, -.6], [8.2, 5.6], [5.6, 8.4], [3, 6]]])
      P.begin().poly(S.map((v) => q(...v)), { bevel: 1.8, curve: .3 }).commit(tier === 2 ? 'cloth' : m, { bias: -.03, shadow: [0, 1, .2] });
    P.use(null);
  }
  /* k : genou et cheville rendus par ik ; a : angle du tibia ; f : [x, y, angle] du pied */
  function jambiere(P, t, k, a, f, bias) {
    const tier = FORME[t], m = METALS[t], c = Math.cos(a), s = Math.sin(a);
    if (tier >= 3) { // soleret par-dessus la botte
      P.use(xf(k.ex, k.ey, f[2] || 0)).begin(1).poly(spline([[-2.5, -2.4], [2, -2.6], [3.4, -.4], [5.6, 1], [6, 2.9], [-2.7, 2.9]], true, 3), { bevel: 2 }).commit(m, { bias: bias - .1 }); P.line(-2.4, 2.3, 5.4, 2.3, m, .02); P.line(1.2, -1.4, 2.6, 1.6, m, .12);
      P.use(null).begin().limb(k.ex + c * 7, k.ey + s * 7, 3.2, k.ex + c * 5.8, k.ey + s * 5.8, 3.2).commit(m, { bias: bias + .06, edge: 1 });
    }
    if (tier >= 2) { // jambière + genouillère
      P.use(xf(k.x, k.y, a + PI)); P.begin().poly([[-1, -3.4], [8, -2.8], [8.6, 2], [-1, 3]], { bevel: 2, curve: .5 }).commit(m, { bias }); P.begin().ball(-.4, -.6, 3.2, 2.8).commit(m, { bias: bias + .04 });
      if (tier === 3 || tier === 5) P.line(2, -.8, 7, -.6, m, .86);
    }
    P.use(null);
  }
  /* repère du poignet : l'avant-bras va vers x négatif. Rend false si la personne garde son gant de cuir */
  function brassard(P, t, T, bias) {
    const tier = FORME[t], m = METALS[t], g = GLOWS[t]; if (tier < 1) return false; P.use(T);
    P.begin().poly([[-6.6, -3], [-.8, -2.5], [-.8, 2.4], [-6.6, 2.9]], { bevel: 1.8, curve: .5 }).commit(tier === 1 ? 'leather' : m, { bias });
    if (tier === 1) { P.line(-5, -2.4, -5, 2.2, m, .7); P.line(-2.6, -2, -2.6, 2, m, .7); } if (tier >= 3) P.line(-5.4, -.4, -2.4, -.4, g, .4);
    if (tier === 4) P.begin().poly([[-6, 2], [-9.6, 4.6], [-3, 2.6]], { bevel: 1 }).commit(m, { bias }); P.use(null); return true;
  }
  const gantelet = (t) => (FORME[t] >= 4 ? METALS[t] : null); // matière du poing ; null : gant de cuir

  /* s : point de l'épaule ; a : angle du bras */
  function epauliere(P, t, s, a) {
    const tier = FORME[t], m = METALS[t], g = GLOWS[t];
    P.use(xf(s[0], s[1], clamp(a, -.7, .7)));
    const S = { shadow: [1, 1, .2] };
    if (tier === 0) { P.begin().ball(-.4, -.2, 4.2, 3.8).commit(m, S); P.path([[-3.6, 1.2], [0, 2], [3, 1.2]], m, .12); P.dot(-.4, 1, m, .95); }
    else if (tier === 1) { P.begin().poly([[-5, .6], [4.2, .8], [4, 3.6], [-.4, 4.6], [-4.8, 3.2]], { bevel: 1.4 }).commit(m, Object.assign({ bias: -.06 }, S)); P.begin().ball(-.4, -.2, 4.8, 3.9).commit(m, S); P.dot(-3, 2.4, m, .95); P.dot(2, 2.6, m, .95); }
    else if (tier === 2) for (let i = 2; i >= 0; i--) P.begin().poly(spline([[-6 + i * .5, -.4 + i * 2.2], [-3.6, -4.6 + i * 2.1], [1.8, -4.8 + i * 2.1], [5 - i * .4, -.6 + i * 2.2], [-.2, 1.8 + i * 2]], true, 3), { bevel: 2.4, curve: .5 }).commit(m, S);
    else if (tier === 3) {
      P.begin().lock(-3, -2.6, -7, -4.6, 3.6, -1).commit(m, { bias: .06 });
      for (let i = 1; i >= 0; i--) P.begin().poly(spline([[-6.8, 1.2 + i * 2.8], [-4.2, -4.8 + i * 2.5], [2.2, -5 + i * 2.5], [5.4, -.4 + i * 2.5], [-.6, 2.8 + i * 2.5]], true, 3), { bevel: 2.8, curve: .5 }).commit(m, S);
      P.path([[-4.8, .8], [-.6, 1.8], [3.2, -.4]], g, .5);
    } else if (tier === 4) {
      for (const [x, y, X, Y] of [[-4.6, -1.6, -11.4, -7], [-2.4, -3.6, -6, -12.4], [1, -4, 2.2, -11]]) P.begin().poly([[x - 1.9, y + 1.4], [X, Y], [x + 2.2, y - .2]], { bevel: 1.2 }).commit(m, { bias: .06 });
      P.begin().poly(spline([[-7, 2], [-5, -4.2], [1.8, -5.2], [5.8, -.8], [2.2, 4.4], [-3, 5]], true, 3), { bevel: 3, curve: .6 }).commit(m, S); P.path([[-5, 1.8], [-1, 3], [3.4, 1]], g, .4);
    } else {
      P.begin().lock(-2, -3, -9.6, -7.6, 4.6, -1.8).commit(m, { bias: .1 }); P.begin().lock(-3.4, -.6, -8.4, -3.4, 3.8, -1.2).commit(m, { bias: .02 });
      for (let i = 1; i >= 0; i--) P.begin().poly(spline([[-7, .8 + i * 3], [-4.6, -5.2 + i * 2.7], [2.6, -5.4 + i * 2.7], [6, -.6 + i * 2.8], [-.6, 3.2 + i * 2.8]], true, 3), { bevel: 3, curve: .5 }).commit(m, S);
      P.path([[-5.6, 1], [-1, 2.4], [4.4, -.2]], m, .96); P.path([[-4.8, 4], [-.8, 5.2], [3.6, 3]], m, .9);
    }
    P.use(null);
  }
  function cape(P, t, a, b, p) { // a, b : attaches aux épaules. Elle s'ouvre vers l'arrière et suit le souffle, avec retard
    const tier = FORME[t]; if (tier < 4) return;
    const w = p.scarf || { ph: 0 }, s = p.sway || 0, N = 6, A = [], B = [], rag = [], wv = (t, k) => Math.sin(w.ph - t * 3.2 + k) * 2.2 * t;
    for (let i = 0; i <= N; i++) { const t = i / N, lift = Math.max(0, s) * t * 9; A.push([a[0] - 1.6 - t * 11 - s * t * 12 + wv(t, 0), a[1] + t * 30 - lift]); B.unshift([b[0] - t * 6 - s * t * 9 + wv(t, .6) * .6, b[1] + t * 32 - lift]); }
    const e = A[N], f = B[0], M = 6; for (let i = 1; i < M; i++) { const t = i / M; rag.push([lerp(e[0], f[0], t), lerp(e[1], f[1], t) + (i & 1 ? -3.4 : 1.6) * (tier === 4 ? 1.3 : .35)]); }
    const m = tier === 5 ? 'cloth' : 'chardark'; P.use(null).begin().poly(A.concat(rag, B), { bevel: 2.4 }).commit(m, { bias: tier === 5 ? -.12 : .12 });
    for (const [u, k] of [[.24, -.16], [.5, .14], [.7, -.14]]) { const L = []; for (let i = 1; i <= N; i++) L.push([lerp(A[i][0], B[N - i][0], u) + .4, lerp(A[i][1], B[N - i][1], u)]); P.path(L, null, k); } // plis
    if (tier === 5) for (const [u, i] of [[.16, 3], [.36, 5], [.12, 5], [.4, 2], [.22, 1], [.56, 4], [.3, 6]]) P.dot(lerp(A[i][0], B[N - i][0], u), lerp(A[i][1], B[N - i][1], u) - 1.5, 'g5', i & 1 ? .95 : .7); // ciel étoilé
    if (tier === 5) P.path(A.slice(1).map((q) => [q[0] + .8, q[1]]), 'gold', .6);
  }

  /* ce que le casque laisse voir : cheveux 'tout' (couronne), 'meches' (quelques mèches dépassent) ou 'rien' ; visage caché ou non */
  const couvre = (t) => (t < 0 || FORME[t] === 5 ? { cheveux: 'tout' } : { cheveux: FORME[t] < 3 ? 'meches' : 'rien', visage: FORME[t] === 4 });
  RIG.ARMURES = { casque, couvre, etoffe, plastron, tassettes, epauliere, brassard, gantelet, jambiere, cape, FORME };
});
