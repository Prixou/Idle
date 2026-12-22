/* icones-dessin.js : les icônes. Les armes et casques réutilisent les dessins portés par Ilan : un seul dessin
   par objet, donc ce qu'on forge est exactement ce qu'on voit sur lui. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, ARMES, ARMURES, xf, mul, spline, clamp, lerp } = RIG, PI = Math.PI, M = RIG.METALS, G = RIG.GLOWS;
  const mirror = (f) => { f(1); f(-1); };

  function bake(n, draw, o = {}) { const P = new Pen(n, n, n / 2, n / 2); P.light(...(o.light || [-.45, -.75, .5])); draw(P, n / 32); P.finish({ rim: o.rim }); return P.frame(); }

  /* ---- armes : le même dessin que dans la main, cadré tout seul en diagonale ---- */
  const CADRE = {}; // [milieu x, milieu y, demi-étendue], mesuré une fois par arme
  function cadre(famille, t) {
    const cle = famille + t; if (CADRE[cle]) return CADRE[cle]; const P = new Pen(128, 128, 64, 64); ARMES.dessin(P, famille, t, xf(0, 0, -PI / 4)); const f = P.frame();
    return (CADRE[cle] = [f.w / 2 - f.ax, f.h / 2 - f.ay, Math.max(f.w, f.h) / 2]);
  }
  function arme(famille, P, t, k) {
    const [cx, cy, r] = cadre(famille, t), s = 14.6 / r * k, T = mul(xf(-cx * s, -cy * s), xf(0, 0, -PI / 4, s));
    if (famille === 'jumelles') { ARMES.dessin(P, famille, t, mul(xf(0, 0, 0, -1, 1), T)); P.use(null); } ARMES.dessin(P, famille, t, T); P.use(null);
  }

  /* ---- armures : vues de face ---- */
  const TORSO = [[-3.4, -12.4], [-8, -11.6], [-9.6, -6], [-8, .4], [-7.4, 5], [-8.4, 9.6], [-5, 12], [0, 13], [5, 12], [8.4, 9.6], [7.4, 5], [8, .4], [9.6, -6], [8, -11.6], [3.4, -12.4], [2.4, -9.6], [0, -8.4], [-2.4, -9.6]];
  const mail = (x, y) => (((Math.floor(x) + (Math.floor(y) & 1)) & 1) ? .1 : -.1);
  function armure(P, tier, k) {
    const m = M[tier], g = G[tier]; tier = ARMURES.FORME[tier]; P.use(xf(0, 0, 0, k)); const body = (name, o) => P.begin().poly(spline(TORSO, true, 3), { bevel: 5.4, curve: .72 }).commit(name, Object.assign({ shadow: [0, 1, .2] }, o));
    P.begin().ball(0, -10.8, 4.6, 2.8).commit('ink', { bias: -.2 }); // encolure, côté dos
    if (tier === 0) { // jaque de cuir clouté de cuivre
      mirror((s) => P.begin().poly([[s * 7, -11], [s * 12.6, -7.4], [s * 11.6, -1.6], [s * 7.4, -3]], { bevel: 2, curve: .3 }).commit('shirt', { bias: -.1 }));
      body('leather'); P.path([[0, -8], [0, 12]], 'leather', .1); P.path([[1, -8], [1, 12]], 'leather', .72);
      for (let y = 0; y < 3; y++) mirror((s) => { P.begin().ball(s * (4.2 - y * .1), -4.6 + y * 4.6, 2.2).commit(m); });
      mirror((s) => { P.begin().ball(s * 9.6, -8.6, 4.4, 3.9).commit(m, { shadow: [0, 1, .2] }); P.dot(s * 9.6, -7, m, .1); });
    } else if (tier === 1) { // haubert et épaulières
      mirror((s) => P.begin().poly([[s * 7, -11], [s * 13, -7], [s * 12.4, 1], [s * 7.4, -1]], { bevel: 2, curve: .3 }).commit(m, { bias: -.12, tex: mail }));
      body(m, { tex: mail, bias: -.06 }); P.begin().poly([[-8.4, 3.2], [8.4, 3.2], [8.2, 6], [-8.2, 6]], { bevel: 1.2, curve: .4 }).commit('leather', { shadow: [0, 1, .2] }); P.begin().ball(0, 4.6, 2, 1.9).commit('gold');
      P.path([[-6.6, -10.6], [0, -4], [6.4, 2.6]], 'leather', .6); P.path([[-6.6, -9.4], [0, -2.8], [5.4, 2.6]], 'leather', .2); P.begin().ball(-1.6, -4.4, 1.5).commit(m);
      mirror((s) => { P.begin().poly([[s * 5.6, -7], [s * 13.6, -7], [s * 13, -3.6], [s * 6.4, -3.8]], { bevel: 1.4 }).commit(m, { bias: -.06 }); P.begin().ball(s * 9.8, -8.8, 4.8, 4.1).commit(m, { shadow: [0, 1, .2] }); P.dot(s * 7.2, -5, m, .95); P.dot(s * 11.8, -5, m, .95); });
    } else if (tier === 2) { // plastron à lames, liseré d'or
      for (let i = 1; i >= 0; i--) P.begin().poly([[-7.6 - i * .6, 4 + i * 3.4], [7.6 + i * .6, 4 + i * 3.4], [8.8 + i * .4, 9 + i * 3.6], [0, 11 + i * 3], [-8.8 - i * .4, 9 + i * 3.6]], { bevel: 1.8, curve: .5 }).commit(m, { bias: -.08 });
      P.begin().poly(spline(TORSO.map(([x, y]) => [x, Math.min(y, 5.6 + (Math.abs(x) < 2 ? 1.6 : 0))]), true, 3), { bevel: 5, curve: .74 }).commit(m, { shadow: [0, 1, .24] });
      P.line(0, -8, 0, 6, m, .12); P.line(1, -8, 1, 6, m, .92); P.path([[-7.4, 4.4], [0, 6.4], [7.4, 4.4]], 'gold', .7); P.path([[-3, -11.4], [-2, -8.8], [0, -7.6], [2, -8.8], [3, -11.4]], 'gold', .7);
      mirror((s) => { for (let i = 2; i >= 0; i--) P.begin().ball(s * (10 + i * .4), -9.6 + i * 2.7, 5 - i * .2, 3.9).commit(m, { shadow: [0, 1, .16] }); P.path([[s * 6, -9.4], [s * 10, -12.4], [s * 13.6, -10.4]], 'gold', .66); });
    } else if (tier === 3) { // cuirasse nervurée comme une feuille
      mirror((s) => P.begin().poly([[s * 1, 5], [s * 8, 4], [s * 10.4, 12], [s * 5, 14.6]], { bevel: 1.8 }).commit(m, { bias: -.06 })); P.begin().poly([[-3, 5], [3, 5], [2.4, 12.6], [0, 15], [-2.4, 12.6]], { bevel: 1.6 }).commit(m, { bias: .02, shadow: [0, 1, .2] });
      P.begin().poly(spline(TORSO.map(([x, y]) => [x * .96, Math.min(y, 6 + (Math.abs(x) < 2 ? 2 : 0))]), true, 3), { bevel: 5, curve: .74 }).commit(m, { shadow: [0, 1, .24] });
      P.path([[0, -7], [0, 7]], g, .6); mirror((s) => { P.path([[0, -2.4], [s * 3.4, -5.4], [s * 6.6, -5.8]], g, .45); P.path([[0, 2], [s * 3, -.4], [s * 5.8, -.8]], g, .3); });
      mirror((s) => { P.begin().lock(s * 8, -9, s * 7.6, -5.4, 4.6, s * -1.4).commit(m, { bias: .08 }); for (let i = 1; i >= 0; i--) P.begin().poly(spline([[s * 4.6, -9 + i * 2.6], [s * 8.4, -13 + i * 2.4], [s * 13.6, -9.4 + i * 2.6], [s * 14.4, -4.6 + i * 2.6], [s * 9, -5.4 + i * 2.6]], true, 3), { bevel: 2.6, curve: .5 }).commit(m, { shadow: [0, 1, .18] }); });
      P.begin().ball(0, -4.4, 1.9, 2.2).commit('j3');
    } else if (tier === 4) { // carapace d'obsidienne
      mirror((s) => P.begin().poly([[s * .6, 4.6], [s * 8.4, 3.4], [s * 11.6, 13.4], [s * 7.6, 11], [s * 4.6, 15]], { bevel: 1.4 }).commit(m, { bias: -.04 })); P.begin().poly([[-2.8, 5], [2.8, 5], [0, 15.4]], { bevel: 1.4 }).commit('dark', { bias: .1 });
      P.begin().poly([[-3.4, -12], [-8.6, -11], [-9.8, -5], [-7.4, 1], [-8, 6], [0, 8.4], [8, 6], [7.4, 1], [9.8, -5], [8.6, -11], [3.4, -12], [0, -7.4]], { bevel: 4.4, curve: .7 }).commit(m, { shadow: [0, 1, .24] });
      P.begin().poly([[-5.4, -7], [0, 3.4], [5.4, -7], [3.4, -6.4], [0, -.6], [-3.4, -6.4]], { bevel: 0 }).commit(g, { glow: .5, edge: 1 }); P.path([[-3.4, -5], [0, 1.4], [3.4, -5]], g, .97); mirror((s) => { P.path([[s * 6, 1], [s * 2.6, 5.4]], m, .86); P.path([[s * 7, 3.4], [s * 4.6, 6.4]], m, .1); });
      mirror((s) => { for (const [x, y, X, Y] of [[12, -7.6, 16, -12], [9, -10.4, 11.4, -17], [6, -10.6, 5.8, -15.6]]) P.begin().poly([[s * (x - 2.2), y + 1.4], [s * X, Y], [s * (x + 2), y + .8]], { bevel: 1.2 }).commit(m, { bias: .08 }); P.begin().poly(spline([[s * 4.6, -8.4], [s * 8, -12], [s * 13.4, -9.4], [s * 14.4, -4], [s * 9.4, -3]], true, 3), { bevel: 2.8, curve: .5 }).commit(m, { shadow: [0, 1, .2] }); });
    } else { // plastron d'astralite, étoile et ciel
      mirror((s) => P.begin().poly([[s * 1, 5], [s * 8.4, 4], [s * 11, 13.6], [s * 3, 14.6]], { bevel: 2 }).commit('cloth', { bias: -.1 })); for (const [x, y] of [[-6, 9.4], [6.6, 8.4], [-3.6, 12.6], [4.4, 12.2], [8.6, 12]]) P.dot(x, y, 'g5', .95);
      P.begin().poly([[-3.2, 4.6], [3.2, 4.6], [2.6, 12.6], [0, 15.4], [-2.6, 12.6]], { bevel: 1.6 }).commit(m, { shadow: [0, 1, .2] });
      P.begin().poly(spline(TORSO.map(([x, y]) => [x, Math.min(y, 5.8 + (Math.abs(x) < 2 ? 2 : 0))]), true, 3), { bevel: 5, curve: .74 }).commit(m, { shadow: [0, 1, .24] });
      P.path([[-7.6, 4.6], [0, 7], [7.6, 4.6]], m, .1); P.path([[-7.6, 3.4], [0, 5.8], [7.6, 3.4]], m, .97);
      P.begin().poly([[0, -9.4], [1.7, -4.8], [6, -3], [1.7, -1.2], [0, 3.6], [-1.7, -1.2], [-6, -3], [-1.7, -4.8]], { bevel: 0 }).commit('g3', { glow: .62 }); P.begin().poly([[0, -6.4], [1, -4], [3.2, -3], [1, -2], [0, .4], [-1, -2], [-3.2, -3], [-1, -4]], { bevel: 0 }).commit('g3', { edge: 0, glow: .97 });
      mirror((s) => { P.begin().lock(s * 8, -9.4, s * 8.4, -6.4, 5, s * -1.8).commit(m, { bias: .1 }); P.begin().lock(s * 10, -7.4, s * 6.6, -3, 4, s * -1).commit(m, { bias: .02 }); for (let i = 1; i >= 0; i--) P.begin().ball(s * 9.6, -8.6 + i * 2.6, 5, 4.2).commit(m, { shadow: [0, 1, .18] }); P.path([[s * 5.6, -7], [s * 9.6, -5.2], [s * 13.6, -7]], m, .97); });
    }
    P.use(null);
  }

  /* ---- casques : celui d'Ilan, visage dans l'ombre ---- */
  const HC = [[.4, -10, 1.55], [.6, -9.6, 1.45], [-1.6, -10.6, 1.36], [-1.4, -10, 1.36], [-1.2, -12.8, 1.16], [.4, -18.6, 1.62]];
  function casque(P, t, k) {
    const tier = ARMURES.FORME[t], [cx, cy, s] = HC[tier], T = mul(xf(0, 0, 0, s * k), xf(-cx, -cy)); P.use(T);
    if (tier < 5) { // l'intérieur, dans l'ombre du métal
      P.begin(1).ball(-.4, -8.6, 6, 6.2).ball(1.4, -5, 4.6, 4).commit(M[t], { bias: -.62 }); P.begin().ball(2, -6, 3.4, 4).commit('ink', { edge: 0, bias: -.3 }); if (tier < 3) P.path([[-4.4, -3], [-1, -.8], [3, -1.2]], 'leather', .4);
    }
    else P.begin().poly([[-6.6, -14], [-7.6, -19], [-1, -15.6], [6, -19.6], [7.8, -14], [.4, -12.8]], { bevel: 1.4 }).commit(M[t], { bias: -.4 });
    P.use(null); ARMURES.casque(P, t, T);
  }

  /* ---- anneaux ---- */
  function anneau(P, tier, k) {
    const m = M[tier], g = G[tier]; tier = ARMURES.FORME[tier]; P.use(xf(0, 2.6 * k, 0, k)); const band = (r0, r1, name, a0 = 0, a1 = 2 * PI, o) => { const n = 26; P.begin(.8); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / n), b = lerp(a0, a1, (i + 1) / n), w = (q) => lerp(r1, r0, .5 - .5 * Math.sin(q)); P.limb(Math.cos(a) * 8.4, Math.sin(a) * 8.2, w(a), Math.cos(b) * 8.4, Math.sin(b) * 8.2, w(b)); } P.commit(name, o); };
    if (tier === 0) { band(2.4, 2, m); for (let i = 0; i < 5; i++) { const a = PI * (.16 + i * .17); P.line(Math.cos(a) * 7, Math.sin(a) * 6.8, Math.cos(a) * 9.8, Math.sin(a) * 9.6, m, .1); } P.begin().ball(0, -8.6, 4.2, 3.6).commit(m); P.begin().ball(0, -9, 2.7, 2.3).commit('j0'); P.dot(-1, -10, 'j0', .98); }
    else if (tier === 1) { band(3, 2.1, m); P.begin().poly([[-5.4, -12.4], [5.4, -12.4], [6.4, -6], [-6.4, -6]], { bevel: 1.7 }).commit(m, { bias: .04 }); P.begin().poly([[-3.6, -11], [3.6, -11], [4.2, -7.4], [-4.2, -7.4]], { bevel: 0 }).shade(-.24); P.stamp(['.aaa.', 'aaaaa', '..a..', '.aaa.'], -2, -11, { a: [m, .9] }); }
    else if (tier === 2) { band(2.2, 1.7, m); mirror((s) => P.begin().poly([[s * 2, -9], [s * 6.4, -8.4], [s * 6, -5]], { bevel: 1 }).commit(m)); P.begin().ball(0, -10, 4.9, 4.3).commit(m); P.begin().ball(0, -10.2, 3.6, 3.1).commit('j2'); P.path([[-1.6, -11.6], [0, -12.2]], 'j2', .98); P.dot(-1.8, -10.6, 'j2', .98); P.dot(1.6, -8.6, 'j2', .7); mirror((s) => { P.dot(s * 4, -12.6, m, .95); P.dot(s * 4, -7.6, m, .95); }); }
    else if (tier === 3) { band(2, 1.6, m); P.path([[-6.8, 5.4], [-2, 8.6], [3, 8.4], [7, 5]], g, .5); mirror((s) => { P.begin().lock(s * 3, -7, s * 7, -4, 4.4, s * 1.2).commit(m, { bias: .06 }); P.begin().lock(s * 4, -6, s * 6, .6, 3.8, s * 1).commit(m); }); gem(P, 0, -10.6, 3.8, 4.8, 'j3'); }
    else if (tier === 4) { band(2.6, 1.8, m); mirror((s) => { P.begin().poly([[s * 7.4, -4.4], [s * 11.8, -8.6], [s * 8.6, -1]], { bevel: 1.1 }).commit(m, { bias: .06 }); P.begin().lock(s * 5.4, -5.4, s * -1.2, -10.4, 4, s * -2.4).commit(m, { bias: .06 }); }); P.begin().poly([[0, -15.4], [4, -10], [0, -4.6], [-4, -10]], { bevel: 1.6 }).commit('j4'); P.begin().poly([[-.6, -13.4], [.6, -13.4], [.9, -10], [.4, -6.6], [-.4, -6.6], [-.9, -10]], { bevel: 0 }).commit('g4', { edge: 0, glow: .95 }); mirror((s) => P.begin().lock(s * 5, -6, s * -2.4, -5.4, 3, s * -1.4).commit(m, { bias: .1 })); }
    else { band(2.3, 1.7, m); P.path([[-6.4, 5.8], [-2, 8.8], [3, 8.6], [6.8, 5.4]], m, .98); mirror((s) => { P.begin().lock(s * 3.4, -7.6, s * 7.6, -3, 4, s * -1).commit(m, { bias: .1 }); P.begin().lock(s * 4.4, -6.4, s * 6.6, 1, 3.4, s * -.8).commit(m); }); const st = (r, q, y) => { const p = []; for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, l = i & 1 ? q : r; p.push([Math.cos(a) * l, y + Math.sin(a) * l]); } return p; }; P.begin().poly(st(7.4, 3, -10), { bevel: 1.6 }).commit(m, { bias: .06 }); P.begin().poly(st(5.4, 2, -10), { bevel: 1.2 }).commit('j5'); P.begin().poly(st(3, 1.1, -10), { bevel: 0 }).commit('g3', { edge: 0, glow: .97 }); }
    P.use(null);
  }
  function gem(P, x, y, rx, ry, m) { // taille émeraude : table claire, facettes franches
    const o = [[x - rx * .55, y - ry], [x + rx * .55, y - ry], [x + rx, y - ry * .5], [x + rx, y + ry * .5], [x + rx * .55, y + ry], [x - rx * .55, y + ry], [x - rx, y + ry * .5], [x - rx, y - ry * .5]], N = [[0, -.8], [.6, -.6], [.8, 0], [.6, .6], [0, .8], [-.6, .6], [-.8, 0], [-.6, -.6]];
    for (let i = 0; i < 8; i++) P.begin().poly([o[i], o[(i + 1) % 8], [x, y]], { flat: N[i] }).commit(m, { edge: i ? 0 : 2 }); P.begin().poly(o.map(([a, b]) => [lerp(x, a, .52), lerp(y, b, .52)]), { flat: [-.2, -.5] }).commit(m, { edge: 0, bias: .12 }); P.path([[x - rx * .3, y - ry * .3], [x, y - ry * .42]], m, .99);
  }

  /* ---- icônes de navigation et d'interface (24 px) ---- */
  const NAV = {
    aventure(P) { // deux épées croisées
      for (const f of [-1, 1]) { P.use(xf(-f * 7.8, 8, f > 0 ? -PI / 4 : -PI * .75, .9, .9 * (f > 0 ? 1 : -1))); P.begin().limb(-3, 0, 1.4, 3, 0, 1.4).commit('leather', { bias: .06 }); P.begin().ball(-3.8, 0, 1.8).commit('gold'); P.begin().poly([[4, -2.6], [20.4, -2.6], [25.4, 0], [4, 0]], { flat: [-.1, -.5] }).commit('m1', { bias: .12 }); P.begin().poly([[4, 0], [25.4, 0], [20.4, 2.6], [4, 2.6]], { flat: [.2, .75] }).commit('m1', { edge: 0, bias: .06 }); P.line(6, -1.2, 19, -1.2, 'm1', .97); P.begin().poly([[1.8, -5.6], [4.8, -5], [4.8, 5], [1.8, 5.6]], { bevel: 1.1 }).commit('gold'); P.begin().ball(3.4, 0, 1.4).commit('scarf', { edge: 1 }); }
      P.use(null);
    },
    forge(P) { RIG.anvil(P, xf(-.4, 10.4, 0, .62)); P.use(xf(1.6, -6.4, -.62, .8)); P.begin().limb(-1, 0, 1.2, 12.6, 0, 1.2).commit('wood', { bias: .1 }); P.begin().poly([[-3.4, -4.6], [2.4, -4.6], [2.4, 4.6], [-3.4, 4.6]], { bevel: 1.6 }).commit('iron', { bias: .1 }); P.use(null); for (const [x, y, t] of [[-7, -1.4, .9], [-9, -4, .5], [-3.4, 1.4, .98], [-10.4, .4, .4], [-5.8, -5.6, .4]]) P.dot(x, y, 'hot', t); },
    mine(P) {
      P.use(null); for (const [x, y, w, h, m] of [[4.6, 9.6, 3.6, 7, 'j2'], [8, 9.8, 2.6, 4.6, 'j2'], [1.4, 9.8, 2.4, 4, 'j2']]) { P.begin().poly([[x - w * .5, y], [x - w * .6, y - h * .6], [x, y - h], [x, y]], { flat: [-.5, -.4] }).commit(m); P.begin().poly([[x, y], [x, y - h], [x + w * .6, y - h * .6], [x + w * .5, y]], { flat: [.6, .1] }).commit(m, { edge: 0 }); }
      P.use(xf(-1.6, .4, -PI * .27, .82)); P.begin().limb(-12, 0, 1.4, 9, 0, 1.4).commit('wood', { bias: .12 }); P.begin().poly(spline([[6, -12.4], [10.6, -6.4], [12, 0], [10.6, 6.4], [6, 12.4], [7.4, 5.4], [7.8, 0], [7.4, -5.4]], true, 4), { bevel: 1.8 }).commit('iron', { bias: .14 }); P.begin().poly([[6.4, -2.4], [11.6, -2.2], [11.6, 2.2], [6.4, 2.4]], { bevel: 1 }).commit('gold', { bias: -.06 });
    },
    sac(P) {
      P.use(null).begin(.4).limb(-4.6, -5, 1.1, -2.4, -9.6, 1.1).limb(-2.4, -9.6, 1.1, 2.4, -9.6, 1.1).limb(2.4, -9.6, 1.1, 4.6, -5, 1.1).commit('boots', { bias: .2 });
      P.begin().poly(spline([[-6.6, -5.4], [6.6, -5.4], [9, 2], [7.8, 9], [0, 10.4], [-7.8, 9], [-9, 2]], true, 4), { bevel: 4.6, curve: .6 }).commit('leather'); mirror((s) => P.begin().poly([[s * 6.8, 1], [s * 10.2, 2], [s * 9.8, 7.6], [s * 6.6, 8.2]], { bevel: 1.6 }).commit('leather', { bias: s > 0 ? -.12 : .04 }));
      P.begin().poly(spline([[-7.4, -6], [0, -7.4], [7.4, -6], [7.4, -.6], [3.6, 2.8], [-3.6, 2.8], [-7.4, -.6]], true, 4), { bevel: 2.4, curve: .5 }).commit('leather', { bias: .1, shadow: [0, 1, .26] }); P.path([[-6, -.4], [-3, 1.6], [3, 1.6], [6, -.4]], 'leather', .84); P.begin().poly([[-1.6, .4], [1.6, .4], [1.6, 5.2], [-1.6, 5.2]], { bevel: 1 }).commit('gold'); P.dot(-.2, 3, 'ink', .2);
    },
    cite(P) {
      P.use(null); const wall = (x, y, w, h, b = 0) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: 1.4, curve: .5 }).commit('stone', { bias: b }), roof = (x, y, w, h, m = 'scarf') => { P.begin().poly([[x - 1.4, y], [x + w / 2, y - h], [x + w / 2, y]], { flat: [-.6, -.3] }).commit(m); P.begin().poly([[x + w / 2, y], [x + w / 2, y - h], [x + w + 1.4, y]], { flat: [.7, 0] }).commit(m, { edge: 0 }); };
      wall(-9.6, 0, 5.6, 10); roof(-9.6, 0, 5.6, 6.4, 'cloth'); wall(4, 1, 5.8, 9); roof(4, 1, 5.8, 6, 'cloth'); wall(-4.4, -3.4, 8.8, 13.4, .06); for (let i = -4; i < 5; i += 3) P.begin().poly([[i - .4, -5.4], [i + 1.4, -5.4], [i + 1.4, -3], [i - .4, -3]], { bevel: .8 }).commit('stone', { bias: .1 }); wall(-2.4, -8.4, 4.8, 5); roof(-2.4, -8, 4.8, 4.2);
      P.begin().poly(spline([[-2, 10.4], [-2, 5.4], [0, 3.4], [2, 5.4], [2, 10.4]], false, 3), { bevel: 0 }).commit('ink'); for (const [x, y] of [[-7, 4.4], [6.8, 5], [-.2, -.4], [-7, 7], [6.8, 7.4]]) { P.dot(x, y, 'g5', .7); P.dot(x, y + 1, 'g5', .3); }
    },
  };

  const KIND = { armure, casque, anneau }; for (const f of ['lame', 'masse', 'jumelles', 'lance']) KIND[f] = (P, t, k) => arme(f, P, t, k);
  /* item('lame'|'masse'|'jumelles'|'lance'|'armure'|'casque'|'anneau', métal, taille) */
  const item = (kind, t, n = 32) => bake(n, (P, k) => KIND[kind](P, Math.min(9, t), k), kind === 'armure' || kind === 'casque' || kind === 'anneau' ? {} : { light: [-.2, -.86, .5] });
  const nav = (name, n = 24) => bake(n, (P) => NAV[name](P));
  RIG.JOBS.item = item; RIG.JOBS.nav = nav;
  RIG.ITEMS = { item, nav, bake, NAV, KIND };
});
