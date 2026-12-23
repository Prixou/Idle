/* recrues-objets.js : les Objets qui ont mal tourné. Quatre espèces : « coffre » (le couvercle est la bouche), « outil » (bras et jambes, ou ça flotte),
   « automate » (mécanique) et « vetement » (vide, mais debout). Le choix « forme » dit lequel ; chaque forme est une fiche F dans la table de son espèce. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, ap, spline, chain, hash2, clamp, lerp } = RIG, { sin, cos, abs, max, min, PI, sqrt, floor } = Math, TAU = PI * 2;

  /* ================= RACCOURCIS ================= */
  /* pl : contour droit ; co : contour arrondi ; bo : boule ; b : biseau ; o : options de commit, plus cv (bombé) */
  const pl = (P, pts, m, b = 1.4, o = {}) => P.begin().poly(pts, { bevel: b, curve: o.cv || 0 }).commit(m, o);
  const co = (P, pts, m, b = 2, o = {}, n = 3) => P.begin().poly(spline(pts, true, n), { bevel: b, curve: o.cv || 0 }).commit(m, o);
  const bo = (P, x, y, rx, ry, m, o) => P.begin().ball(x, y, rx, ry).commit(m, o);
  const fil = (x, y) => (hash2(x / 6 | 0, y | 0) - .5) * .13; // veines du bois, couchées
  const debout = (x, y) => (hash2(x | 0, y / 7 | 0) - .5) * .12; // veines du bois, debout
  const clous = (P, l, m = 'gold', t = .9) => { for (const [x, y] of l) P.dot(x, y, m, t); };

  /* ce qu'on porte sur la tête, posé sur un dessus plat en (x, y) : casque forgé (e : de combien il s'enfonce), ou accessoire */
  const chef = (P, g, p, x, y, r = 6, a = 0, e = 0) => { if (g.casque >= 0) RC.coiffe(P, g, p, x, y - r * (.3 - e), r, a); else RC.acc(P, g, p, 'tete', x, y, a, r / 6.4); };
  /* un ruban plat le long d'une chaîne c, de demi-largeur r(i) : langue, cravate, ficelle */
  const lame = (c, r) => { const G = [], D = []; c.forEach(([x, y, w], i) => { const q = r(i); G.push([x - sin(w) * q, y + cos(w) * q]); D.unshift([x + sin(w) * q, y - cos(w) * q]); }); return [G, D]; };

  /* une corde ou un ruban mou d'un point à l'autre : il pend de m au milieu */
  const pendu = (a, b, m, n = 6) => { const L = []; for (let i = 0; i <= n; i++) { const t = i / n; L.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t) + m * 4 * t * (1 - t)]); } return L; };
  const corde = (P, L, r, m, o) => { P.begin(.4); for (let i = 1; i < L.length; i++) P.limb(L[i - 1][0], L[i - 1][1], r, L[i][0], L[i][1], r); return P.commit(m, o); };
  /* une bouffée (fumée, vapeur) sans contour : n ronds qui montent de (x, y) */
  const vapeur = (P, p, x, y, m = 'hBlanc', n = 3, h = 13, r = 2.4) => { for (let i = 0; i < n; i++) { const t = (p.ph + i / n) % 1; P.begin().ball(x - t * t * 5 * (1 + p.v) + sin(t * 7 + i * 2) * 1.4, y - t * h, r * (.5 + t) * (t > .8 ? .6 : 1), r * (.45 + t * .8) * (t > .8 ? .6 : 1)).commit(m, { edge: 0, flag: RIG.NOLINE, bias: .1 - t * .3 }); } };

  /* de combien s'ouvre un couvercle, en radians ; en dormant, il ronfle */
  const OUV = { '': .1, talk: .28, yell: .54, grin: .2, sad: .04 };
  const baille = (p, k = 1) => (p.dort ? .08 + .06 * sin(p.ph * TAU) : OUV[p.bouche || ''] + .02 * sin(p.ph * TAU + 1)) * k;

  /* la clé du dos : elle tourne, de face puis de profil ; elle s'arrête quand on dort */
  const remontoir = (P, p, x, y, k = 1, m = 'Dm') => { const w = p.dort ? .5 : (p.ph * 2 + p.m * p.ma) * PI, c = abs(cos(w)), u = x - 5.6 * k; P.begin(.3).limb(x + 1, y, 1.1 * k, u, y, 1.1 * k).commit(m); for (const d of [-1, 1]) { const q = d * (1.2 + 3 * c) * k; bo(P, u - 1.4 * k, y + q, 2.7 * k, (.8 + 2.2 * c) * k, m, { bias: d * cos(w) > 0 ? .05 : -.1 }); if (c > .5) P.dot(u - 1.6 * k, y + q, 'ink', .2); } };

  /* ================= LE MONTAGE =================
     F = { h : hauteur des hanches ; jb : [matière, rayon, [longueur, hauteur du pied], matière du pied] ; ec : écart des pieds ; cx : leur milieu ; dandine : sans jambes, il se balance
           eA, mA : épaule du bras armé, repos de sa main depuis l'épaule ; eB, mB : l'autre bras, devant à gauche (ou derrière le corps si der) ; br : [matière, rayon, matière de la main, son rayon] ; bras(P, p, épaule, main, autre, g) : un bras à soi
           ep : [x, y, taille] de l'épaulière forgée ; dos, cou : place des accessoires [x, y, taille] ; sol(P, p, g, o, C) : ce qui se dessine d'abord, dans le repère du sol (C : celui du corps) ; f(P, p, g, o) : le corps, casque et visage compris ; tete, oeil, bouche, torse : points rendus ; cle : [x, y, taille] de la clé du dos ; bal : il se balance même à l'arrêt }
     Tout est dit dans le repère du corps : origine entre les hanches. */
  function monter(P, p, g, o, F) {
    const ro = (F.dandine ? F.dandine * sin(p.m * TAU) * p.ma : 0) + (F.bal ? F.bal * (1 - p.ma) * sin(p.ph * TAU) * (p.dort ? .4 : 1) : 0), C = xf(p.x + (F.bal ? ro * 12 : 0), p.y - F.h - (F.dandine && !F.bal ? abs(ro) * 9 : 0), p.lean * (F.pl || 1) + ro, 1 / sqrt(p.s), p.s), T = (q) => ap(C, q[0], q[1]), at = (ou, q, a) => q && RC.acc(P, g, p, ou, ...T(q), a || 0, q[2] || 1);
    const [mb, rb, mm, rm] = F.br || ['A', 1.8, 'A', 2.4], eA = T(F.eA), eB = T(F.eB), h = [eA[0] + F.mA[0] + p.hx, eA[1] + F.mA[1] + p.hy], mB = F.mB.call ? F.mB(p) : F.mB, h2 = [eB[0] + mB[0] + p.h2x, eB[1] + mB[1] + p.h2y];
    const bras = (s, m, autre) => (F.bras ? F.bras(P, p, s, m, autre, g) : RC.bras(P, mb, s, m, rb, { sens: autre && !F.der ? 1 : -1, main: rm, mm, bias: autre ? -.1 : 0, l: F.lb })), second = () => { RC.arme(P, F.der ? { arme: -1 } : Object.assign({}, g, { arme: g.famille === 'jumelles' ? g.arme : -1 }), h2[0], h2[1], PI - p.wb); bras(eB, h2, 1); RC.acc(P, g, p, 'main', h2[0], h2[1], 0, .9); };
    if (F.sol) { F.sol(P, p, g, o, C); P.use(null); } at('dos', F.dos, p.lean); if (F.cle) RC.dans(P, C, () => remontoir(P, p, ...F.cle)); if (F.der) second();
    if (F.jb) for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, F.pas || 4.6, 3.2), e = F.ec || 4.4, c = F.cx || 0, H = T([c + (i ? e - .6 : .4 - e), -.4]), S = [p.x * .5 + c + (i ? e : -e) + dx, dy + min(0, p.y + 2) * .8], l = max(F.l || F.h * .56, Math.hypot(H[0] - S[0], H[1] - S[1]) * .52); RC.jambe(P, F.jb[0], H, S, l, l, F.jb[1], { pied: F.jb[2], mp: F.jb[3], bias: i ? -.14 : 0 }); }
    RC.dans(P, C, () => F.f(P, p, g, o)); P.use(null); at('cou', F.cou); if (!F.der) second();
    RC.arme(P, g, h[0], h[1], p.wa, F.der ? { seconde: [h2[0], h2[1], p.wb] } : {}); bras(eA, h, 0);
    if (F.ep && g.armure >= 0) { const [x, y, k] = F.ep, q = T([x, y]); P.begin().ball(q[0], q[1], 3.8 * k, 3.2 * k).commit(RC.metal(g), { shadow: [1, 1, .2] }); RC.ornement(P, g, q[0], q[1] - 2 * k, x < 0 ? -.5 : .5, .8 * k); }
    return { hand: h, head: T(F.tete || [2, -26]), eye: T(F.oeil || [4, -20]), mouth: T(F.bouche || [8, -14]), chest: T(F.torse || [0, -12]), light: F.lum && F.lum(p, o, T) };
  }

  /* ================= COFFRES ================= */
  const COFFRES = {
    /* le coffre au trésor : pattes de lion, langue de velours, et ses dernières pièces */
    tresor: {
      h: 6, ec: 8, jb: ['A', 2.6, [8, 4], 'Dm'], eA: [13, -8], mA: [8, 1], eB: [-13, -8], mB: [-6, 5], br: ['Cm', 1.8, 'Dm', 2.6], ep: [-14, -11, .9], dos: [-12, -12, 1], tete: [2, -26], oeil: [6, -20], bouche: [12, -14],
      f(P, p, g) {
        const a = baille(p), L = xf(-15, -14, -a), q = ap(L, 29, 0);
        pl(P, [[-14, -11], [13.4, -11], [q[0] - .8, q[1] + .8], [-14.4, -14.6]], 'maw', 0, { bias: -.26 });
        for (const [x, y] of [[-3, -14.2], [2, -14.8], [7.4, -14.4], [11, -13.8], [4.6, -16]]) if (y > q[1] - 1) bo(P, x, y, 2.6, 1.6, 'gold', { edge: 1, bias: .04 }); if (a > .15) P.dot(2 + 4 * sin(p.ph * TAU), -15.4, 'gold', 1);
        // la caisse
        pl(P, [[-15, -14.8], [-5, -14], [-5, 0], [-14.6, -1.6]], 'A', 1.4, { bias: -.17, tex: fil }); pl(P, [[-5, -14], [14, -14.6], [13.6, -1.2], [-5, 0]], 'A', 1.6, { tex: fil });
        for (const y of [-9.6, -5]) { P.line(-14.6, y - 1, -5.4, y, null, -.2); P.line(-4.6, y, 13.4, y - .6, null, -.2); }
        RC.plaque(P, g, [[-4, -11.6], [4, -10], [13, -11.8], [12.8, -1.6], [4, 1.6], [-4, -.6]], { lisse: false, bv: 2.4, cv: .5, filet: [[-2, -8.4], [4, -4], [11, -8.8]] });
        for (const [x, w, y] of [[-14.6, 1.6, -1], [-5, 1.7, 0], [12.8, 1.7, -.6]]) pl(P, [[x - w, y - 14.4], [x + w, y - 14.4], [x + w, y + .6], [x - w, y + .6]], 'Cm', 1); clous(P, [[-5, -8], [-5, -3], [12.6, -8], [12.6, -3]], 'Cm', .98);
        pl(P, [[-15.4, -15.2], [-5, -14.6], [14.4, -15.2], [14.4, -12.8], [-5, -12], [-15.4, -13]], 'Cm', 1, { shadow: [0, 1, .24] });
        // la langue de velours, à franges d'or
        const la = PI / 2 - .5 + p.v * .5 + .12 * sin(p.ph * TAU) - a * .4, c = chain(7, -14.6, la, 11 + a * 8, 4, .8, .2, p.ph * TAU, 2), [G, D] = lame(c, (i) => 3.4 + .25 * i);
        co(P, G.concat(D), 'B', 1.6, { shadow: [1, 1, .2] }); P.path(c.map((v) => [v[0], v[1]]), null, -.14); const e = c[4]; for (const i of [-3, -1, 1, 3]) { const x = e[0] - sin(e[2]) * i, y = e[1] + cos(e[2]) * i; P.line(x, y, x + cos(e[2]) * 2.4, y + sin(e[2]) * 2.4, 'gold', i & 2 ? .7 : .92); }
        RC.dans(P, L, () => { // le couvercle : le bout bombé, le dessus, les ferrures, les yeux
          for (const x of [13, 18.6, 24.6]) pl(P, [[x - 1.6, -1], [x + 1.6, -1], [x + .2, 3.4]], 'fang', 1, { edge: 1, bias: -.06 });
          co(P, [[0, 0], [.2, -6], [2.6, -10.2], [5.4, -11.4], [8.6, -9.6], [10.2, -5], [10, .4]], 'A', 2.2, { bias: -.17 }); co(P, [[10, .4], [10, -5], [8.4, -9.4], [5, -11.6], [20, -11.8], [26.4, -9.4], [29, -4.8], [29, 0], [20, .2]], 'A', 3.4, { cv: .34, tex: fil });
          P.path([[8.8, -8.6], [25.8, -8.8]], null, -.16); for (const [x, u] of [[9.6, -4.4], [27.4, -2]]) co(P, [[x + u - 1.6, -11.8], [x + u + 1.8, -11.6], [x + 1.4, -5.6], [x + 1.6, .4], [x - 1.6, .4], [x - 1.6, -5.4]], 'Cm', 1);
          pl(P, [[-.6, -1.6], [10, -1.2], [29.6, -1.6], [29.6, .8], [10, 1.2], [-.6, .8]], 'Cm', 1, { shadow: [0, -1, .16] }); co(P, [[15.4, -2.6], [21.4, -2.6], [21, 2], [18.4, 3.6], [15.8, 2]], 'Dm', 1.2); P.dot(18, 0, 'ink', .1); P.dot(18, 1, 'ink', .1);
          RC.yeux(P, 'lourd', 16, -6.4, p.oeil, { e: 7, c: ['gold', .6], p: ['A', .3], s: ['ink', .1] }); RC.acc(P, g, p, 'visage', 19, -6.4, 0, .9); chef(P, g, p, 13, -11.4, 6, -.06);
        });
      },
    },
    /* la valise : trop pleine, d'où les manches, et la cravate qui dépasse */
    valise: {
      h: 6, ec: 5, jb: ['D', 2.2, [7, 3], 'leather'], eA: [12, -14], mA: [9, 5], eB: [-11, -14], mB: [-6, 8], ep: [-11.6, -12, .9], dos: [-10, -14, 1], tete: [1, -30], oeil: [4, -20], bouche: [8, -15],
      bras(P, p, s, h, autre) { RC.bras(P, 'B', s, h, 1.9, { sens: autre ? 1 : -1, main: 0 }); bo(P, h[0], h[1], 2.5, 2.5, 'B', { bias: .08 }); P.dot(h[0] - 1, h[1] + 1, 'gold', .9); },
      f(P, p, g) {
        const a = baille(p, .8), L = xf(-12, -16, -a), q = ap(L, 25, 0);
        pl(P, [[-11.6, -14], [12.4, -14], [q[0] - .6, q[1] + .8], [-11.6, -16.4]], 'maw', 0, { bias: -.26 });
        co(P, [[-12.6, -16], [-6, -16], [-6, .4], [-10, .2], [-12.4, -2]], 'A', 1.6, { bias: -.18 }); co(P, [[-6, -16], [13, -16], [13.4, -8], [13, -1.6], [11, .4], [-3.6, .6], [-6, -1]], 'A', 2, { tex: (x, y) => (hash2(x >> 1, y >> 1) - .5) * .07 }, 4);
        for (const [x, y, d] of [[-4.6, -.8, 1], [12, -.8, -1]]) co(P, [[x - 1.4 * d, y + 1.4], [x + 4 * d, y + 1.2], [x + .4 * d, y - 4.6], [x - 1.6 * d, y - 4.2]], 'C', 1);
        RC.plaque(P, g, [[-5, -11.6], [4, -10.4], [12.8, -11.8], [12.8, -4], [4, -1.6], [-5, -3.8]], { lisse: false, bv: 2.2, cv: .5, filet: [[-2, -8], [4, -5], [10.6, -8.2]] });
        if (!(g.armure >= 0)) { bo(P, 7.4, -10.4, 3.9, 3.7, 'cloth', { edge: 1 }); RC.poser(P, ['..s..', 'sssss', '.sss.', '.s.s.'], 5, -12.8, { s: ['gold', .92] }); pl(P, [[2, -5.6], [9.6, -6.6], [10.2, -2.2], [2.8, -1.4]], 'hToile', .6, { edge: 1, bias: .14 }); P.line(3.6, -4.4, 8.4, -5, 'eyeR', .3); P.line(3.8, -2.8, 7, -3.2, 'ink', .4); }
        // la cravate prise dans la fermeture
        const c = chain(-1, -15.4, PI / 2 + .1 + p.v * .6 + .14 * sin(p.ph * TAU), 10, 3, .3, .2, p.ph * TAU, 2), [G, D] = lame(c, (i) => [1.5, 1.9, 2.5, 2.9][i]), e = c[3];
        pl(P, G.concat([[e[0] + cos(e[2]) * 3.4, e[1] + sin(e[2]) * 3.4]], D), 'D', 1.4, { shadow: [1, 1, .2] }); for (let i = 1; i < 4; i++) P.line(c[i][0] - 1.8, c[i][1] + .6, c[i][0] + 1.8, c[i][1] - 1.6, null, .26);
        RC.dans(P, L, () => {
          P.begin(.6).limb(7.6, -9, 1.1, 8.6, -13.4, 1.2).limb(8.6, -13.4, 1.2, 15.4, -13.6, 1.2).limb(15.4, -13.6, 1.2, 16.6, -9, 1.1).commit('C');
          co(P, [[-.4, 0], [-.4, -8], [2, -10.4], [6.4, -10.2], [6.4, 0]], 'A', 1.6, { bias: -.18 }); co(P, [[6.2, 0], [6, -9], [8.4, -10.6], [22.6, -10.6], [25.4, -8.4], [25.4, 0]], 'A', 2, { tex: (x, y) => (hash2(x >> 1, y >> 1) - .5) * .07 }, 4);
          for (const [x, d] of [[7.6, 1], [24, -1]]) co(P, [[x - 1.6 * d, -7], [x - .8 * d, -10.6], [x + 3.4 * d, -10.8], [x + .4 * d, -7.4]], 'C', 1); pl(P, [[-.8, -1.4], [6.2, -1.2], [25.8, -1.4], [25.8, .6], [6.2, .9], [-.8, .6]], 'gold', .9, { bias: -.1 });
          RC.yeux(P, 'rond', 13, -5.4, p.oeil, { e: 7, c: ['iris', .5] }); RC.acc(P, g, p, 'visage', 16, -5.4, 0, .9); chef(P, g, p, 11.4, g.casque >= 0 ? -10.4 : -13.6, 6, -.04);
        });
      },
    },
    /* la boîte à musique : la danseuse tourne et se bat, le socle subit ; son tiroir est sa bouche */
    musique: {
      h: 5, ec: 7, jb: ['Dm', 1.8, [5, 3], 'Dm'], eA: [4, -31], mA: [8, 3], eB: [-.6, -31], mB: [-7, -8], ep: [-11, -10, .8], dos: [-12, -8, .9], cou: [1, -29, .5], tete: [2, -38], oeil: [4, -8], bouche: [5, -2], torse: [0, -14],
      bras(P, p, s, h, autre) { RC.bras(P, 'hPale', s, h, 1, { sens: autre ? 1 : -1, main: 1.5, bias: autre ? -.08 : 0 }); },
      f(P, p, g) {
        const a = baille(p), w = p.ph * TAU, u = cos(w), m = g.armure >= 0 ? RC.metal(g) : null;
        RC.dans(P, xf(-1, -12, -a * .3), () => { pl(P, [[-11, 0], [8.6, -.6], [4.6, -14.4], [-13.6, -13]], 'A', 1.4, { bias: -.1 }); pl(P, [[-9.4, -1.2], [6.8, -1.8], [3.4, -13], [-11.6, -11.8]], 'B', .8, { bias: -.16, edge: 1 }); bo(P, -3.4, -7.2, 5.6, 4.6, 'Dm', { edge: 1 }); bo(P, -3.4, -7.2, 4.6, 3.7, 'j5', { edge: 0, bias: -.1 }); P.line(-6, -6, -2.6, -9.6, 'j5', .95); P.line(-4, -4.8, -.8, -8.4, 'j5', .8); });
        pl(P, [[-12, -12.8], [-5, -12], [-5, 0], [-11.6, -1.2]], 'A', 1.2, { bias: -.17 }); const id = pl(P, [[-5, -12], [12, -12.6], [11.8, -.8], [-5, 0]], 'A', 1.4);
        if (m) pl(P, [[-11.4, -10.6], [-5.8, -10], [-5.8, -1.4], [-11, -2.4]], m, 1.6, { cv: .4 }); else for (const [x, y] of [[-8.4, -8.6], [-8.4, -3.6]]) P.begin().poly([[x, y - 2.4], [x + 1.8, y], [x, y + 2.4], [x - 1.8, y]], { bevel: .6 }).commit('Dm', { edge: 1 });
        pl(P, [[-12.8, -13.6], [-5, -13], [12.8, -13.6], [12.8, -11.6], [-5, -11], [-12.8, -11.8]], 'Dm', .9, { shadow: [0, 1, .2] }); P.path([[-4, -10], [11, -10.6]], null, .12, { on: true });
        const t = a * 9; pl(P, [[-1.6, -4], [8.6, -4.4], [8.6, -1.4 + t * .4], [-1.6, -1 + t * .4]], 'maw', 0, { bias: -.2 }); pl(P, [[-2.2 + t * .2, -4.4 + t], [9.2 + t * .3, -4.8 + t], [9.2 + t * .3, -1 + t], [-2.2 + t * .2, -.6 + t]], m || 'A', 1, { bias: m ? 0 : .12 }); bo(P, 3.6 + t * .25, -2.7 + t, 1.3, 1.2, 'Dm', { edge: 1 });
        RC.yeux(P, 'lourd', 1.4, -7.4, p.oeil, { e: 6, c: ['gold', .6], s: ['ink', .1] }); RC.acc(P, g, p, 'visage', 3.6, -7.4, 0, .75);
        P.line(-12, -6, -15, -6, 'Dm', .6); P.line(-15, -6, -15 + 1.4 * u, -6 + 3.6 * sin(w), 'Dm', .8); bo(P, -15 + 1.4 * u, -6 + 3.8 * sin(w), 1.4, 1.4, 'Bl');
        // la danseuse, sur son ressort
        RC.dans(P, xf(1.6, -13.4 + sin(w * 2) * .6, -p.v * .2, 1.14), () => {
          for (const y of [0, -1.6]) P.path([[-2, y], [2, y - .8]], 'iron', .8); P.begin(.5).limb(0, -1.4, .9, 0, -9.6, 1.3).commit('hBlanc'); P.begin(.5).limb(0, -9.6, 1.3, 5.4 * u, -6.4, 1.1).limb(5.4 * u, -6.4, 1.1, .8 * u, -3.4, .8).commit('hBlanc', { bias: u < 0 ? -.12 : 0 });
          bo(P, 0, -10.2, 8.6, 2.7, 'C', { bias: -.1 }); bo(P, 0, -11.4, 7, 2.1, 'C', { edge: 1, bias: .1 }); for (let i = 0; i < 9; i++) { const q = w + i / 9 * TAU, y = sin(q); if (y > -.2) P.line(cos(q) * 3, -11, cos(q) * 8, -10 + 2 * y, null, i & 1 ? -.2 : .14, { on: true }); }
          P.begin(.8).limb(0, -12, 1.9, .2, -16.4, 2.5).commit(m || 'C', { bias: .04 }); P.begin().limb(.3, -17.4, 1, .6, -19.4, .9).commit('hPale');
          bo(P, .8, -22, 3.6, 3.6, 'hPale', { bias: .04 }); P.begin(1).ball(-.8, -23.4, 3.7, 2.7).limb(-2.6, -22, 1.4, -3, -20, 1).ball(-1.8, -27, 1.9, 1.8).commit('D'); const q = p.oeil, z = ['ink', .1]; if (q === 'closed' || q === 'blink' || q === 'hurt') RC.poser(P, ['kkk'], 1.4, -22, { k: z }); else RC.poser(P, q === 'happy' ? ['.k.', 'k.k'] : ['k.k', 'k.k'], 1.4, -23, { k: z }); P.dot(1, -20.4, 'scar', .75); P.dot(2.8, -19.8, 'cire', .7);
          chef(P, g, p, 0, g.casque >= 0 ? -24 : -28, 4.2, 0, .3);
        });
      },
    },
    /* le cercueil : une chambre, un lit, très calme. La courtepointe lui sert de langue */
    cercueil: {
      h: 5, ec: 4, jb: ['C', 2.2, [9, 4.4], 'C'], eA: [11.6, -20], mA: [8, 10], eB: [-14, -20], mB: [-4, 12], br: ['C', 2, 'B', 2.4], ep: [-14, -20, .95], dos: [-11, -20, 1], tete: [2, -46], oeil: [4, -29], bouche: [8, -22], torse: [0, -14],
      f(P, p, g) {
        const a = baille(p, .85), L = xf(-15.6, -23, -a), q = ap(L, 28, 0), dame = [-5.6, .2, 5.4, .2];
        pl(P, [[-14, -20], [11.6, -20], [q[0] - .8, q[1] + 1], [-14.6, -23.6]], 'B', 0, { bias: -.34 }); if (a > .06) co(P, [[-13, -22], [-10, -23.6 - a * 10], [-2, -23.6 - a * 14], [2, -22]], 'fang', 2, { bias: -.2 });
        pl(P, [[-5.4, .2], [-11.8, -23], [-15.8, -22.2], [-8.8, -1]], 'A', 1.2, { bias: -.2, tex: debout }); pl(P, [[-5.4, .2], [5.8, .2], [12.2, -23], [-11.8, -23]], 'A', 1.4, { tex: debout }); P.path([[-9.8, -21], [-4.2, -1.6], [4.6, -1.6], [10, -21]], 'Dm', .55);
        RC.plaque(P, g, [[-10, -19], [0, -17.4], [10.4, -19], [6.6, -5], [0, -1.4], [-6, -4.6]], { lisse: false, bv: 2.6, cv: .5, filet: [[-6, -15], [0, -7], [6.4, -15.2]] });
        if (!(g.armure >= 0)) { RC.dans(P, xf(-3.4, -12.6, .1 * sin(p.ph * TAU) + p.v * .3), () => { bo(P, 0, -.4, 1.2, 1.2, 'Dm'); P.line(0, 0, -2, 2.4, 'ink', .4); P.line(0, 0, 2, 2.4, 'ink', .4); pl(P, [[-3, 2.4], [3.4, 2.4], [3.4, 8], [-3, 8]], 'fang', .6, { bias: -.06 }); P.line(-1.6, 4.4, 1.8, 4.4, 'eyeR', .2); P.line(-1.6, 6.2, .8, 6.2, 'ink', .4); }); }
        const c = chain(6, -23.4, PI / 2 + p.v * .3 + .08 * sin(p.ph * TAU), 9 + a * 6, 3, .1, .2, p.ph * TAU, 2), [G, D] = lame(c, (i) => 4.4 + .3 * i), id = pl(P, G.concat(D), 'B', 1.6, { shadow: [1, 1, .22] });
        for (let i = 0; i < 6; i++) if (i % 2 === (i / 2 | 0) % 2) { const e = c[i / 2 | 0], s = i % 2 ? .8 : -4.6; P.begin().poly([[e[0] + s, e[1] + .4], [e[0] + s + 4, e[1] + .4], [e[0] + s + 4, e[1] + 3.6], [e[0] + s, e[1] + 3.6]], { bevel: 0 }).commit('C', { only: [id] }); } P.path(c.map((v) => [v[0] + .2, v[1]]), null, -.18, { on: true });
        RC.dans(P, L, () => {
          pl(P, [[0, .6], [3.8, 0], [2.6, -5.6], [9.4, -18], [6, -17.2], [-1.4, -5]], 'A', 1.2, { bias: -.2, tex: debout }); pl(P, [[3.8, 0], [28, 0], [29.4, -5.6], [22.6, -18], [9.4, -18], [2.6, -5.6]], 'A', 1.5, { tex: debout }); P.path([[5.6, -1], [4.8, -5.6], [10.4, -16], [21.6, -16], [27.2, -5.6], [26.4, -1]], 'Dm', .6);
          bo(P, 16.2, -14, 1.7, 1.7, 'Dm'); bo(P, 16.9, -14.4, 1.2, 1.2, 'A', { edge: 0 }); RC.yeux(P, 'lourd', 13.6, -6.6, p.oeil, { e: 7, c: ['iris', .6], p: ['B', .5] }); RC.acc(P, g, p, 'visage', 16.4, -6.6, 0, .85); chef(P, g, p, 15.6, -17.6, 6);
        });
      },
    },
    /* le tonneau : le robinet pour nez, et le nez coule */
    tonneau: {
      h: 6, ec: 5.6, jb: ['A', 2.6, [8, 3.8], 'leather'], eA: [12.4, -10], mA: [9, 2], eB: [-12.6, -10], mB: [-6, 6], br: ['Cm', 1.8, 'leather', 2.6], ep: [-12.6, -13, .95], dos: [-10, -14, 1], tete: [1, -32], oeil: [4, -24], bouche: [8, -18],
      f(P, p, g) {
        const a = baille(p), L = xf(-13, -18, -a), q = ap(L, 26, 0), douve = (x, y) => (abs(((x + 15) % 4.8) - 2.4) > 1.9 ? -.2 : 0) + debout(x, y), cercle = (y, x0, x1, h = 1.1) => co(P, [[x0, y - h], [(x0 + x1) / 2, y - h + 1.2], [x1, y - h], [x1, y + h], [(x0 + x1) / 2, y + h + 1.2], [x0, y + h]], 'Cm', .9);
        pl(P, [[-12, -16], [12.6, -16], [q[0] - .8, q[1] + .8], [-12.4, -18.6]], 'maw', 0, { bias: -.24 }); if (a > .14) { bo(P, 1, -17.6, 11, 1.4 + a * 2, 'B', { edge: 1 }); P.line(-3, -18.4, 3, -18.8, 'B', .9); }
        co(P, [[-9.4, .4], [-12.8, -7], [-13, -18], [-4, -17.4], [5, -17.4], [13.4, -18], [13.4, -7], [10.2, .4], [0, 1.4]], 'A', 4, { cv: .5, tex: douve });
        RC.plaque(P, g, [[-9, -14.4], [2, -13.4], [11.4, -14.6], [11, -4.6], [2, -1.6], [-8.4, -4.4]], { lisse: false, bv: 2.6, cv: .5, filet: [[-5, -11], [2, -6], [8, -11.2]] }); cercle(-2.6, -11.4, 12);
        RC.dans(P, L, () => {
          co(P, [[-.2, 0], [.8, -6], [3.4, -11], [12, -11.8], [22.4, -11], [25.2, -6], [26.2, 0], [13, 1.4]], 'A', 3, { cv: .5, tex: douve }); bo(P, 12.8, -11, 9.8, 2.3, 'A', { bias: .08, tex: fil }); P.path([[4, -11], [21.6, -11]], null, -.18, { on: true }); cercle(-.4, -.4, 26.6);
          for (const x of [11, 12, 21, 22]) P.dot(x, -2.4, 'scar', .55); RC.yeux(P, 'rond', 13.6, -5.8, p.oeil, { e: 6.4, c: ['iris', .4] });
          // le robinet et sa goutte
          P.begin(.4).limb(23, -3.6, 1.7, 30.6, -3.6, 1.7).limb(30.6, -3.6, 1.7, 31, -.8, 1.4).commit('Dm'); P.begin().limb(28, -5, .7, 28, -7.4, .7).commit('Dm'); P.begin().limb(26.4, -7.8, .9, 29.6, -7.8, .9).commit('rust', { bias: .1 });
          const t = p.ph; if (!p.dort) RC.poser(P, t < .3 ? ['b'] : t < .55 ? ['b', 'b'] : ['.b.', 'bbb', '.b.'], t < .55 ? 31 : 30, t < .55 ? 1 : 1 + (t - .55) * 28, { b: ['B', .8] });
          RC.acc(P, g, p, 'visage', 17, -5.8, 0, .85); chef(P, g, p, 12, -12, 6);
        });
      },
    },
    /* le panier à pique-nique : des yeux sous le rabat, des saucisses pour bras, des fourmis derrière */
    panier: {
      h: 6, ec: 6.4, jb: ['A', 2, [6, 3.4], 'D'], eA: [14, -9], mA: [8, 3], eB: [-14, -9], mB: [-5, 6], ep: [-13.6, -10, .9], dos: [-13, -14, .9], tete: [2, -32], oeil: [9, -17], bouche: [10, -13], torse: [0, -8],
      bras(P, p, s, h, autre) { const m = [(s[0] + h[0]) / 2, max(s[1], h[1]) + 2.4], n = 4; let a = s; for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, b = [u * u * s[0] + 2 * u * t * m[0] + t * t * h[0], u * u * s[1] + 2 * u * t * m[1] + t * t * h[1]], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, w = Math.atan2(b[1] - a[1], b[0] - a[0]); P.begin().ball(x, y, Math.hypot(b[0] - a[0], b[1] - a[1]) * .56 + .3, 1.9, w).commit('Dl', { bias: autre ? -.08 : .02 }); a = b; } bo(P, h[0], h[1], 2.3, 2.1, 'Dl'); },
      f(P, p, g) {
        const a = p.dort ? .12 : .56 + baille(p) * 1.1, tresse = (x, y) => { const u = floor((x + 40) / 3), v = floor((y + 60) / 2.4); return ((u + v) & 1 ? .1 : -.12) - (((x + 40) % 3) < .9 ? .1 : 0); };
        P.begin(1).limb(-9, -13, 2.4, -14.4, -27 + p.v, 2.7).commit('hOcre', { bias: .04 }); for (const y of [-17, -21, -25]) P.line(-13 - (y + 22) * .2, y, -9.6 - (y + 22) * .2, y - 1.4, 'hOcre', .92); P.begin(.6).limb(-3.4, -13, 2, -3.8, -20, 2).limb(-3.8, -20, 1.2, -4, -25, 1.1).commit('hVert'); bo(P, -4, -26, 1.4, 1.2, 'wood');
        const anse = spline([[-10, -12], [-9, -23], [0, -30.6], [9, -24], [11, -12]], false, 4); P.begin(.4); for (let i = 1; i < anse.length; i++) P.limb(anse[i - 1][0], anse[i - 1][1], 1.3, anse[i][0], anse[i][1], 1.3); P.commit('A', { bias: .06 }); for (let i = 1; i < anse.length; i += 2) P.dot(anse[i][0], anse[i][1], null, -.24);
        pl(P, [[1, -13], [14.4, -13], [14 - a * 2, -13 - sin(a) * 13], [1, -15.4]], 'maw', 0, { bias: -.26 }); if (!p.dort) RC.yeux(P, 'rond', 9.4, -16.4, p.oeil, { e: 4.4, c: ['iris', .5] });
        pl(P, [[-15.4, -13.8], [-6, -13], [-6, 0], [-13.8, -1.4]], 'A', 1.6, { bias: -.18, tex: tresse }); const id = pl(P, [[-6, -13], [15.4, -13.6], [13.6, -1], [-6, 0]], 'A', 1.8, { tex: tresse });
        RC.plaque(P, g, [[-5, -7.4], [4, -6], [14, -8], [13, -1.4], [4, 1.8], [-5, -.6]], { lisse: false, bv: 2.2, cv: .5, filet: [[-2, -4.6], [4, -2], [11, -4.8]] });
        const w = p.v * 1.4, n = co(P, [[-5, -13.4], [13, -13.8], [13.6, -9], [10.4 - w, -4.6], [7, -8], [3 - w, -3], [-1, -7.6], [-4.4 - w, -5]], 'fang', 1.2, { bias: -.04, shadow: [0, 1, .2] }, 2); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) if ((i + j) & 1) P.begin().poly([[-5.6 + i * 2.8, -14 + j * 2.8], [-2.8 + i * 2.8, -14 + j * 2.8], [-2.8 + i * 2.8, -11.2 + j * 2.8], [-5.6 + i * 2.8, -11.2 + j * 2.8]], { bevel: 0 }).commit('C', { only: [n] });
        P.begin(.4).limb(-15.6, -13.8, 1.3, -6, -13, 1.4).limb(-6, -13, 1.4, 15.6, -13.8, 1.3).commit('A', { bias: .08 }); for (let x = -15; x < 16; x += 2) P.dot(x, -13.4, null, -.2);
        pl(P, [[-15.6, -14.6], [1, -14], [.6, -16.4], [-14, -16.8]], 'A', 1, { tex: tresse }); RC.dans(P, xf(1.4, -14.6, -a), () => { pl(P, [[0, -1], [14.6, -1.2], [14.8, 1], [0, 1.2]], 'A', 1, { tex: tresse, bias: .06 }); });
        chef(P, g, p, -1, g.casque >= 0 ? -29 : -31, 5.4);
      },
      sol(P, p) { const N = { flag: RIG.NOLINE | RIG.DETAIL, edge: 0, bias: -.2 }, c = (x, y, w, m, o) => pl(P, [[x, y], [x + w, y], [x + w, y + 1.1], [x, y + 1.1]], m, 0, o); for (let i = 0; i < 5; i++) { const x = floor(-22 - i * 7 + (p.ma ? 0 : 4 * sin(p.ph * TAU + i))), d = floor(p.ph * 16 + i) & 1; c(x, -3, 4, 'ink', N); c(x + d, -2, 1, 'ink', N); c(x + 2 + d, -2, 1, 'ink', N); if (i & 1) c(x + 1, -5, 2, i === 1 ? 'hOcre' : 'hVert', { flag: RIG.NOLINE | RIG.DETAIL, edge: 0 }); } },
    },
    /* la boîte aux lettres : la porte est une mâchoire, une lettre lui sert de langue, le drapeau se lève quand il y a du courrier */
    lettres: {
      h: 17, l: 9.2, ec: 4.4, cx: -2, pas: 6, jb: ['C', 1.6, [8, 3.4], 'D'], eA: [3, .6], mA: [14, 6], eB: [-12, .4], mB: [-5, 8], br: ['C', 1.5, 'fang', 2.3], ep: [-12, -13, .9], dos: [-10, -8, .9], tete: [-2, -20], oeil: [2, -10], bouche: [14, -7], torse: [-2, -7],
      f(P, p, g) {
        const t = p.dort ? .1 : clamp(.5 + baille(p) * 2.2, 0, 1.8), si = sin(t), co_ = cos(t), porte = (u, v) => [6.6 + u + v * si * .72, .8 - v * co_ + v * si * .2], w = p.fx > .1 ? p.fx : p.oeil === 'happy' || p.oeil === 'wide' ? 1 : p.bouche === 'talk' ? .7 : .1, arche = [[6.6, 1], [6.4, -9], [8, -14.4], [11.2, -16.2], [14.4, -14.4], [16, -9], [16, 1]];
        co(P, [[-15, 1], [-15.6, -7], [-14, -13], [-9, -16.2], [9, -16.4], [11, -14], [11, -8], [10, 1]], 'A', 4, { cv: .3 }); P.path([[-13.4, -13.4], [-9, -15.2], [6.6, -15.4]], null, .16);
        RC.plaque(P, g, [[-14, -6], [-5, -5], [5.6, -6], [5.8, -1], [-5, 1.6], [-14, -.8]], { lisse: false, bv: 1.8, cv: .5, filet: [[-11, -4], [-5, -1.4], [3, -4]] }); if (!(g.armure >= 0)) RC.poser(P, ['.dd', 'd.d', '..d', '.d.', 'ddd'], -12, -7, { d: ['fang', .9] });
        pl(P, spline(arche, false, 3), 'maw', 0, { bias: -.26 }); for (const [x, y, r] of [[13, -8, .16], [10.4, -7, -.14]]) RC.dans(P, xf(x, y, r + p.v * .1), () => { pl(P, [[-3.4, -5], [3.4, -5], [3.4, 6], [-3.4, 6]], 'fang', .5, { bias: -.05 }); P.path([[-3, -4.6], [0, -1.8], [3, -4.6]], 'ink', .4); bo(P, 0, -1.6, 1, 1, 'cire', { edge: 0 }); });
        P.begin(.4); const ar = spline(arche, false, 3); for (let i = 1; i < ar.length; i++) P.limb(ar[i - 1][0], ar[i - 1][1], 1.2, ar[i][0], ar[i][1], 1.2); P.commit('Dm'); pl(P, [[-15.8, -.4], [16, -.4], [16, 2], [-15.4, 2]], 'C', 1, { bias: -.1 });
        co(P, [porte(.4, 0), porte(.4, 10), porte(3, 15.4), porte(6.4, 15.4), porte(9, 10), porte(9, 0)], 'A', 1.6, { bias: t > .6 ? .1 : 0, shadow: [0, 1, .2] }); const e = t > .9 ? [porte(2, 1), porte(2, 12), porte(7.4, 12), porte(7.4, 1)] : null; if (e) { pl(P, e, 'fang', .5, { bias: -.02, edge: 1 }); P.path([porte(2.4, 11.6), porte(4.8, 8), porte(7, 11.6)], 'ink', .4); } else bo(P, ...porte(4.8, 11), 1.2, 1, 'Dm');
        RC.yeux(P, 'perle', -3.4, -10, p.oeil, { e: 5, s: ['ink', .1] }); RC.acc(P, g, p, 'visage', -1, -10, 0, .9);
        RC.dans(P, xf(-9, -9, PI + w * PI / 2 + .05 * sin(p.ph * TAU)), () => { P.line(0, 0, 11, 0, 'iron', .7); P.line(0, 1, 11, 1, 'iron', .4); pl(P, [[6, .6], [12.4, .6], [12.4, 6.4], [6, 6.4]], 'Dl', .8); }); bo(P, -9, -9, 1.4, 1.4, 'iron'); chef(P, g, p, -1, -16, 6);
      },
    },
    /* le coffre-fort : il a oublié sa combinaison, il essaie toute la journée. Il parle la bouche fermée */
    fort: {
      h: 4.6, ec: 8.4, jb: ['A', 2.6, [7, 3.4], 'A'], eA: [14, -13], mA: [9, 6], eB: [-15, -13], mB: [-6, 9], br: ['Am', 2.6, 'Am', 3.6], ep: [-14, -20, 1.1], dos: [-14, -14, 1], tete: [0, -30], oeil: [4, -18], bouche: [4, -7], torse: [0, -12],
      f(P, p, g) {
        const w = p.dort ? 0 : floor(p.ph * 8) * .8 * (p.ph < .5 ? 1 : -1), f = p.oeil;
        pl(P, [[-15.6, -26.4], [-7, -27.6], [-7, .4], [-14.8, -1.6]], 'Am', 1.4, { bias: -.12 }); pl(P, [[-15.6, -26.6], [6, -28.4], [15, -27.6], [-7, -26.4]], 'Am', .8, { bias: .1 }); pl(P, [[-7, -27], [15, -27.4], [14.8, -.6], [-7, .4]], 'Am', 2, {});
        pl(P, [[-4.6, -24.4], [12.6, -24.8], [12.4, -3], [-4.6, -2.2]], 'A', 1.6, { bias: .04, edge: 1, shadow: [-1, -1, .2] }); for (const y of [-21, -7]) pl(P, [[12, y - 2], [15.6, y - 2], [15.6, y + 2], [12, y + 2]], 'Dm', 1); clous(P, [[-6, -25], [13.4, -25.6], [-6, -2], [13.4, -2]], 'Am', .95);
        pl(P, [[-13.4, -20], [-8.6, -20.6], [-8.8, -13], [-13, -13.4]], 'fang', .5, { edge: 1, bias: -.2 }); for (const y of [-18.4, -16.6, -14.8]) { P.line(-12.6, y, -9.8, y - .3, 'ink', .4); P.line(-12.8, y + .4, -9.6, y - .8, 'eyeR', .3); }
        RC.plaque(P, g, [[-6.4, -10.4], [4, -9], [14.6, -10.8], [14.4, -1.4], [4, 1.6], [-6.4, -.6]], { lisse: false, bv: 2.4, cv: .5, filet: [[-3, -7], [4, -2.6], [11, -7.4]] });
        // l'œil cadran, l'œil serrure
        bo(P, .6, -17.6, 5, 5, 'Dm'); bo(P, .6, -17.6, 3.7, 3.7, 'fang', { edge: 1 }); for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + w; P.dot(.6 + cos(q) * 3.4, -17.6 + sin(q) * 3.4, 'ink', .4); }
        if (f === 'closed' || f === 'blink' || f === 'hurt') P.line(-2.4, -17.4, 4, -17.4, 'ink', .1); else { bo(P, 1.4, -17.4, 1.5, 1.5, 'ink', { edge: 0 }); P.line(1.4, -17.4, 1.4 + 3 * cos(w - 1.2), -17.4 + 3 * sin(w - 1.2), 'cire', .5); P.dot(.8, -18.4, 'eyewhite', .9); }
        co(P, [[7.2, -21.4], [11.6, -21.4], [11.8, -16], [9.4, -13.2], [7, -16]], 'Dm', 1.2); if (f === 'closed' || f === 'blink' || f === 'hurt') P.line(7.6, -17.8, 11, -17.8, 'ink', .1); else RC.poser(P, ['kk', 'kk', '.k', '.k'], 8.4, -20, { k: ['ink', .1] });
        if (f === 'angry') { P.line(-3.4, -24, 3.6, -21.4, 'ink', .1); P.line(-3.4, -23, 3.6, -20.4, 'ink', .1); P.line(7.4, -21.4, 12, -23.6, 'ink', .1); } if (f === 'happy') { P.path([[-2, -16.4], [.6, -18.6], [3.4, -16.4]], 'ink', .1); }
        RC.dans(P, xf(4.6, -10.4, (p.bouche ? .3 : .06) * sin(p.ph * TAU * 2)), () => { P.begin(.6).limb(-5.4, .8, 1.3, 0, -.6, 1).limb(0, -.6, 1, 5.4, .8, 1.3).commit('Dm'); bo(P, 0, -.4, 2, 2, 'Dm', { bias: .06 }); }); RC.bouche(P, 'cousue', 4.6, -5.8, p.bouche); RC.acc(P, g, p, 'visage', 5, -17, 0, 1); chef(P, g, p, 0, -27.4, 6.2);
      },
    },
    /* le piano droit : tombé d'une fenêtre, la corde est encore autour. Le clavier lui sert de dents */
    piano: {
      h: 4.6, ec: 6, cx: 2, jb: ['Dm', 1.8, [8, 2.8], 'Dm'], eA: [15, -12], mA: [9, 4], eB: [-15, -12], mB: [-5, 8], br: ['A', 2, 'fang', 2.7], ep: [-14.6, -14, 1], dos: [-14, -14, 1], tete: [0, -34], oeil: [4, -24], bouche: [6, -14], torse: [2, -8],
      f(P, p, g) {
        const a = baille(p, .8), L = xf(-15.4, -16, -a), q = ap(L, 31, 0), fl = 2 + p.fx * 3 + sin(p.ph * TAU * 2);
        pl(P, [[-14, -13], [15, -13], [q[0] - .6, q[1] + .8], [-14.6, -16.6]], 'maw', 0, { bias: -.26 }); if (a > .16) for (let i = 0; i < 6; i++) P.line(-4 + i * 3.4, -15, -2 + i * 3.4, -16 - (i + 2) * 3.4 * a * .8, 'gold', .6);
        pl(P, [[-15.4, -14.6], [-8, -14], [-8, .4], [-14.8, -1.4]], 'A', 1.4, { bias: -.16, tex: debout }); pl(P, [[-8, -13], [15.4, -13.4], [15.2, -.6], [-8, .4]], 'A', 1.6, { tex: fil }); pl(P, [[-5, -9], [12.6, -9.4], [12.6, -2.6], [-5, -2]], 'A', 1, { bias: -.12, edge: 1 });
        RC.plaque(P, g, [[-6, -9.4], [4, -8.4], [14.4, -9.8], [14, -2.4], [4, 1.2], [-6, -1.2]], { lisse: false, bv: 2.4, cv: .5, filet: [[-3, -6.6], [4, -2.4], [11, -7]] });
        // le clavier : blanches, noires
        pl(P, [[-9.6, -12.6], [17.6, -13.2], [17.6, -10.4], [-9.6, -9.8]], 'A', 1.2, { bias: .08, shadow: [0, 1, .24] }); pl(P, [[-9, -16.6], [16.8, -17], [17.2, -12.8], [-9, -12.4]], 'fang', .6, { bias: .1 }); for (let i = 0; i < 10; i++) { const x = -6.6 + i * 2.6; P.line(x, -16.4, x, -13, 'ink', .4); if (i % 7 !== 2 && i % 7 !== 6) RC.poser(P, ['kk', 'kk'], x - .6, -16.8, { k: ['ink', .1] }); }
        RC.dans(P, L, () => {
          pl(P, [[0, 0], [7.4, .4], [7.4, -14.6], [.4, -13.6]], 'A', 1.4, { bias: -.16, tex: debout }); pl(P, [[7.4, .4], [30.8, 0], [30.8, -15], [7.4, -14.6]], 'A', 1.6, { tex: fil }); pl(P, [[10, -2.6], [28.6, -2.8], [28.6, -12], [10, -11.8]], 'A', 1, { bias: .06, edge: 1 }); pl(P, [[-.8, -13.6], [7.4, -14.8], [31.8, -15.2], [31.8, -17], [7.4, -16.8], [-.8, -15.4]], 'A', .9, { bias: .12 });
          for (const x of [9, 30]) { P.path([[x, -5], [x + (x < 20 ? -2 : 2), -5], [x + (x < 20 ? -2 : 2), -7]], 'Dm', .8); const X = x + (x < 20 ? -2 : 2); pl(P, [[X - 1.2, -7], [X + 1.2, -7], [X + 1.2, -11], [X - 1.2, -11]], 'fang', .6); P.begin().lock(X, -11, -p.v * 2, -fl - 2, 3).commit('G', { edge: 0, glow: .6 }); P.dot(X, -12, 'G', .97); }
          RC.yeux(P, 'grand', 15.4, -7, p.oeil, { e: 8, s: ['ink', .1], c: ['iris', .6] }); RC.acc(P, g, p, 'visage', 19, -7, 0, 1);
          // la corde du déménageur, coupée net
          P.begin(.4).limb(3.6, .6, 1.2, 4, -16, 1.2).commit('hToile'); for (let y = -15; y < 0; y += 2) P.dot(3.8, y, null, -.24); const c = chain(4, -16.4, -PI / 2 - .3 - p.v * .7 + .14 * sin(p.ph * TAU), 11, 5, -.8, .3, p.ph * TAU, 2); P.begin(.4); for (let i = 0; i < 5; i++) P.limb(c[i][0], c[i][1], 1.2, c[i + 1][0], c[i + 1][1], 1.2); P.commit('hToile'); const e = c[5]; for (const k of [-.6, 0, .6]) P.line(e[0], e[1], e[0] + cos(e[2] + k) * 3, e[1] + sin(e[2] + k) * 3, 'hToile', .85); bo(P, 4, -16.4, 1.9, 1.7, 'hToile');
          chef(P, g, p, 15, -16.6, 5.8);
        });
      },
    },
    /* les poupées gigognes : la fente s'ouvre, une plus petite regarde dehors */
    gigogne: {
      h: 0, dandine: .13, eA: [10.4, -15], mA: [8, 4], eB: [-11, -15], mB: [-5, 7], br: ['Bl', 1.7, 'fang', 2.1], ep: [-11, -18, .9], dos: [-9, -20, 1], cou: [1, -28, .9], tete: [1, -45], oeil: [4, -33], bouche: [4, -28], torse: [0, -12],
      f(P, p, g) {
        const a = baille(p, .9), L = xf(-12, -18, -a), q = ap(L, 24, 0);
        pl(P, [[-11, -16], [11, -16], [q[0] - .8, q[1] + .8], [-11.6, -18.8]], 'maw', 0, { bias: -.26 }); if (a > .12) { bo(P, 3, -16.6, 7.4, 3 + a * 9, 'C', { edge: 1 }); bo(P, 4, -16.8, 5, 2.2 + a * 7, 'fang', { edge: 1, bias: -.12 }); const y = -17.6 - a * 4; RC.poser(P, ['kk..kk', 'kk..kk'], 2, y, { k: ['ink', .1] }); P.dot(2, y, 'eyewhite', .9); P.dot(6, y, 'eyewhite', .9); }
        const id = co(P, [[-11.8, -18], [-13, -10], [-9.6, -1.6], [-5, .2], [5, .2], [9.6, -1.6], [13, -10], [11.8, -18], [0, -17.2]], 'Al', 5, { cv: .4 }, 4); bo(P, 2.4, -7.4, 7.6, 6.8, 'B', { edge: 1, only: [id] });
        const fleur = (x, y, r) => { for (let i = 0; i < 5; i++) { const q = i / 5 * TAU - PI / 2; bo(P, x + cos(q) * r, y + sin(q) * r, r * .62, r * .62, 'C', { edge: 0 }); } bo(P, x, y, r * .5, r * .5, 'D', { edge: 0 }); };
        if (!(g.armure >= 0)) { fleur(3, -8, 3); P.path([[-2, -5], [-4.6, -3], [-3, -6.6]], 'hVert', .7); P.path([[7.6, -5], [9.4, -3.4], [8.4, -7]], 'hVert', .7); } RC.plaque(P, g, [[-10, -13.6], [1, -12], [11, -13.6], [11.4, -7], [7.4, -1.4], [-6.6, -1.4], [-11, -7]], { bv: 3, cv: .6, filet: [[-6, -10], [1, -4.6], [8, -10.2]] });
        P.path([[-12.4, -16.4], [0, -15.4], [12.4, -16.4]], 'D', .75);
        RC.dans(P, L, () => {
          co(P, [[0, 0], [.6, -5.4], [4.4, -9.4], [3.4, -15], [4.8, -21.4], [11.8, -26.4], [19, -21.4], [20.4, -15], [19.4, -9.4], [23.4, -5.4], [24, 0], [12, 1]], 'Al', 4, { cv: .36 }, 4); P.path([[.4, -1.4], [12, -.6], [23.6, -1.4]], 'D', .75);
          bo(P, 13, -15.4, 6.2, 5.8, 'fang', { edge: 1, bias: -.04 }); for (const s of [-1, 1]) P.begin().lock(13.4, -21, s * 6, 4.4, 3.4, s * 2).commit('D', { edge: 0 }); for (const x of [9.6, 17]) { P.dot(x, -13, 'scar', .75); P.dot(x + 1, -13, 'scar', .75); } if (!(g.armure >= 0)) { P.begin(.6).lock(12.4, -9, -6, 4.4, 4, 1).lock(12.8, -9, 5.4, 4.6, 4, -1).commit('B'); bo(P, 12.6, -8.6, 1.9, 1.6, 'B', { bias: .1 }); } else RC.plaque(P, g, [[3, -7], [12, -8.4], [21.4, -7], [22.6, -1.6], [12, 0], [1.4, -1.6]], { bv: 1.8 });
          RC.yeux(P, 'grand', 11.6, -16, p.oeil, { e: 5, s: ['ink', .1], c: ['iris', .6] }); RC.bouche(P, 'sourire', 14, -11.8, p.bouche); RC.acc(P, g, p, 'visage', 14, -16, 0, .85); chef(P, g, p, 11.6, -25.6, 6, 0, g.casque >= 0 ? .4 : 0);
        });
      },
    },
  };

  RC.espece('coffre', {
    pen: [184, 146, 74, 124], allure: 'pas', fight: { front: 15, hit: [2, 18], reach: 26, shadow: [38, 7, 0], chips: ['#d09e6a', '#5e3226'] },
    dessin: (P, p, g, o) => monter(P, p, g, o, COFFRES[o.forme] || COFFRES.tresor),
  });

  /* ================= OUTILS =================
     Chacun a son allure : F.allure (« pas » d'office, « saut », « flotte ») choisit les gestes de repos, de marche et de fête. */
  const MODES = { pas: RC.gestes('pas'), saut: RC.gestes('saut', { haut: 8 }), flotte: RC.gestes('flotte', { haut: 4 }) };
  const allures = (T) => { const C = {}; for (const n of ['repos', 'course', 'marche', 'joie', 'dort', 'parle']) C[n] = Object.assign({}, MODES.pas[n], { pose: (t, g) => MODES[(g && g.look && T[g.look.o.forme] || {}).allure || 'pas'][n].pose(t, g) }); return C; };

  const OUTILS = {
    /* l'enclume à la retraite, sur sa souche, sous son napperon ; la bigorne lui fait un nez */
    enclume: {
      h: 5, ec: 5.4, jb: ['B', 2.6, [9, 4], 'B'], eA: [9, -16], mA: [10, 6], eB: [-8, -16], mB: [-8, 7], br: ['Am', 2.1, 'leather', 3], dos: [-10, -16, 1], cou: [1, -13, 1], tete: [0, -34], oeil: [4, -26], bouche: [6, -20], torse: [0, -14],
      f(P, p, g) {
        co(P, [[-10, .4], [-8.6, -5], [-9.6, -10], [10, -10], [9, -5], [10.6, .4], [0, 1.4]], 'B', 3, { cv: .4, tex: debout }); pl(P, [[-9.4, -6], [9.4, -6], [9.4, -3.6], [-9.4, -3.6]], 'Dm', .8);
        pl(P, [[-11.6, -9.4], [-9.6, -13.6], [10, -13.6], [12, -9.4]], 'Am', 1.4); pl(P, [[-6, -13], [-7, -20], [8.6, -20], [7, -13]], 'Am', 2, { cv: .3 });
        co(P, [[11, -30.4], [19, -29.8], [28, -31], [22, -25.6], [16, -22.6], [11, -21.4]], 'Am', 3, { cv: .3 }, 3); pl(P, [[-15, -30], [-15, -25], [-8, -19.4], [9.4, -19.4], [13, -23], [13, -30]], 'Am', 2.4, { cv: .2 }); pl(P, [[-15.6, -31.4], [13.4, -31.6], [13.4, -29], [-15.6, -28.8]], p.fx > .3 ? 'G' : 'Am', .8, p.fx > .3 ? { glow: .3 + p.fx * .4 } : { bias: .16 });
        for (const [x, y] of [[-10, -25], [-6, -22.6], [10, -27]]) P.dot(x, y, null, -.3);
        if (p.fx > .5) for (let i = 0; i < 6; i++) { const q = -PI * (.2 + i * .12), r = 5 + 9 * p.fx; P.line(4 + cos(q) * r, -31 + sin(q) * r, 4 + cos(q) * (r + 3), -31 + sin(q) * (r + 3), 'G', .8); }
        const L = [[-14.6, -32.4], [-1, -32.6], [-.6, -28.6]]; for (let i = 0; i < 4; i++) L.push([-2.2 - i * 3.4, -26.4 + (i & 1) * .6 + p.v * (i & 1)], [-4 - i * 3.4, -28.6]); const n = pl(P, L, 'fang', .8, { bias: -.02, shadow: [0, 1, .2] }); for (let i = 0; i < 4; i++) P.dot(-3 - i * 3, -30 + (i & 1), 'ink', .5);
        RC.yeux(P, 'lourd', 2.6, -24.8, p.oeil, { e: 6.4, c: ['gold', .6], p: ['A', .3], s: ['ink', .1] }); RC.bouche(P, 'trait', 5.4, -20.8, p.bouche); RC.acc(P, g, p, 'visage', 5.4, -24.8, 0, .9); chef(P, g, p, -5, -31.6, 6.2);
      },
    },
    /* le grimoire : les pages battent comme des ailes, son visage est écrit dessus, ses signets lui servent de bras */
    grimoire: {
      allure: 'flotte', h: 12, eA: [3, -3], mA: [13, 0], eB: [-1, -3], mB: [-9, 5], dos: [0, -12, .9], cou: [1, -4, .9], tete: [1, -22], oeil: [0, -16], bouche: [2, -10], torse: [0, -10],
      bras(P, p, s, h, autre) { const L = pendu(s, h, 3 + 2 * sin(p.ph * TAU + (autre || 0))); corde(P, L, 1.5, 'C', { bias: autre ? -.1 : 0 }); const e = L[L.length - 1]; for (const k of [-1, 1]) P.begin().lock(e[0], e[1], k * 3 - 1 - p.v * 3, 5, 2.4).commit('C', { edge: 1 }); bo(P, h[0], h[1], 2, 1.8, 'C', { bias: .06 }); },
      lum: (p, o, T) => [...T([1, -14]), '#d0b0ff', 26, .22],
      f(P, p, g) {
        const b = p.dort ? .9 : .1 + .3 * (1 + sin(p.ph * TAU * (p.ma ? 2 : 1))) * (p.ma ? 1 : .45) - p.fx * .1, W = [-1, 1].map((d) => (d < 0 ? 15 : 14) * cos(b)), up = 6 * sin(b);
        for (const i of [0, 1]) { // une aile : couverture, tranche, page
          const d = i ? 1 : -1, w = W[i], X = (x) => 1 + d * x, bias = i ? 0 : -.08; pl(P, [[X(-.6), -1], [X(w + 1.8), -4 - up], [X(w + 1.8), -25 - up], [X(-.6), -20.6]], 'A', 1.2, { bias }); for (const y of [-4, -25]) pl(P, [[X(w + 2.2), y - up - (y < -9 ? 1 : -.6)], [X(w - 3), y - up - (y < -9 ? .4 : -.4)], [X(w + 2), y - up + (y < -9 ? 5 : -5)]], 'Dm', .8, { edge: 1 });
          const id = pl(P, spline([[X(0), -2.6], [X(w * .5), -5.6 - up * .6], [X(w), -5.6 - up]], false, 3).concat(spline([[X(w), -24 - up], [X(w * .55), -26.4 - up * .7], [X(0), -20.6]], false, 4)), 'B', 1.2, { bias: bias + .02, tex: (x) => (abs(x - P.ox) < 3 ? -.14 : 0) }); P.path([[X(1), -3.6], [X(w * .5), -6.8 - up * .6], [X(w - .6), -6.8 - up]], null, -.2);
          for (let j = 0; j < 3; j++) { const y = -13 + j * 2.4; P.path([[X(3 + (j === 2 && !i ? 4 : 0)), y], [X(w * .5), y - up * .5 - 1], [X(w - 3 - (j === 2 && i ? 3 : 0)), y - up]], 'ink', .55, { on: true }); } P.path([[X(4), -10.4], [X(w * .5 + 1), -11.8 - up * .5]], 'eyeR', .2, { on: true });
        }
        P.begin().limb(1, -20.4, 1.1, 1, -1.4, 1.1).commit('A', { bias: -.06 }); const m = (W[0] + W[1]) / 4 + .6; RC.yeux(P, 'rond', 1.6 - m, -16.6 - up * .5, p.oeil, { e: m * 2 - .6, s: ['ink', .1], c: ['iris', .4] }); if (p.bouche) RC.bouche(P, 'trait', 1.4, -13, p.bouche); RC.acc(P, g, p, 'visage', 1.4, -16.6, 0, 1.1);
        // les fautes s'envolent : une lettre à la fois, et des pages dans l'effort
        for (let i = 0; i < 3; i++) { const t = (p.ph + i / 3) % 1; if (!p.dort) RC.poser(P, [['g.g', '.g.', 'g.g'], ['ggg', 'g..', 'gg.'], ['.g.', 'g.g', 'ggg']][i], -9 + i * 9 + 2 * sin(t * 6), -26 - up - t * 12, { g: ['G', .9 - t * .5] }); }
        if (p.fx > .4) for (let i = 0; i < 4; i++) { const q = i * 1.7 + p.ph * 5, r = 13 + 9 * p.fx; RC.dans(P, xf(1 + cos(q) * r, -15 + sin(q) * r * .7, q), () => pl(P, [[-3, -3.6], [3, -3.6], [3, 3.6], [-3, 3.6]], 'B', .6)); }
        chef(P, g, p, 1, g.casque >= 0 ? -24.6 : -21, 6);
      },
    },
    /* le miroir : la marquise est partie, son reflet est resté */
    miroir: {
      h: 5, ec: 6.4, jb: ['Am', 1.8, [7, 3.2], 'Am'], eA: [12.6, -17], mA: [8, 7], eB: [-12.6, -17], mB: [-6, 9], br: ['Am', 1.5, 'fang', 2.3], dos: [-8, -18, 1], tete: [0, -43], oeil: [4, -22], bouche: [5, -17], torse: [0, -16],
      f(P, p, g) {
        pl(P, [[-9, 0], [-6, -4], [6, -4], [9, 0]], 'Am', 1.4, { bias: -.08 }); for (const d of [-1, 1]) { P.begin(.6).limb(d * 7, -1, 1.4, d * 14, -9, 1.3).limb(d * 14, -9, 1.3, d * 13.4, -19, 1.4).commit('Am', { bias: d < 0 ? -.1 : 0 }); }
        for (const [x, y, X, Y, w] of [[-4, -38, -11, -4, 5], [4, -38, 11, -3.4, 5], [0, -38, 0, -7, 6]]) P.begin().lock(x, y, X * .7, Y, w, X * .1).commit('Am', { bias: .04 }); bo(P, 0, -38.6, 2.6, 2.4, 'C');
        bo(P, 0, -21, 13, 18, 'Am'); const id = bo(P, 0, -21, 10, 15, 'B', { edge: 1, bias: -.24, tex: (x, y) => ((x - P.ox + (y - P.oy)) % 9 > 6 ? .06 : 0) });
        const D = { only: [id], relief: true }; bo(P, 1.6, -8, 9, 6.4, 'C', D); bo(P, 1.6, -13, 3, 4, 'hPale', Object.assign({ bias: -.14 }, D)); // la robe, le cou
        for (const [x, y, r] of [[-5.4, -21, 3.6], [-6, -16, 2.8], [8, -21, 3], [8.2, -16.4, 2.4]]) bo(P, x, y, r, r, 'hBlanc', Object.assign({ bias: -.12 }, D)); P.begin(2).ball(-1, -31, 6, 5.4).ball(4, -29.6, 5, 5).ball(0, -26, 7.4, 4).commit('hBlanc', Object.assign({ bias: -.04 }, D));
        bo(P, 1.6, -20.6, 5.4, 5.8, 'hPale', Object.assign({ bias: .02 }, D)); for (const x of [-1.6, 6]) P.dot(x, -18, 'scar', .8); P.dot(.4, -16.4, 'ink', .1); P.path([[-6, -29], [0, -27], [7, -28.6]], null, -.2, { on: true });
        RC.yeux(P, 'lourd', .4, -21, p.oeil, { e: 5, c: ['iris', .6], p: ['C', .4], s: ['ink', .4] }); if (p.bouche === 'yell' || p.bouche === 'talk') RC.bouche(P, 'trait', 3, -16.6, p.bouche); else RC.poser(P, p.bouche === 'sad' ? ['.r.', 'r.r'] : ['r.r', '.r.'], 2, -17.4, { r: ['cire', .6] });
        const q = ((p.ph + .2) % 1) * 40 - 20; for (const [d, w] of [[0, 3], [5, 1.2]]) P.begin().poly([[q + d, -40], [q + d + w, -40], [q + d + w - 18, 0], [q + d - 18, 0]], { bevel: 0 }).shade(.12, [id]); P.path([[-7, -10], [-4.6, -11.6], [-5, -14], [-2.6, -15]], 'eyewhite', .9); // l'éclat qui passe, la fêlure
        for (const d of [-1, 1]) bo(P, d * 13.2, -20, 2, 2, 'Am', { bias: .06 }); RC.acc(P, g, p, 'visage', 3, -21, 0, .85); chef(P, g, p, 0, g.casque >= 0 ? -37 : -42, 6.2);
      },
    },
    /* la théière : une trompe, un couvercle qui sursaute */
    theiere: {
      h: 5, ec: 5, jb: ['A', 2.2, [7, 3.2], 'Dm'], eA: [10, -7], mA: [11, 3], eB: [-11, -9], mB: [-6, 8], br: ['Al', 1.9, 'Al', 2.4], dos: [-12, -12, .9], cou: [2, -22, 1], tete: [0, -28], oeil: [4, -15], bouche: [6, -10], torse: [0, -10],
      f(P, p, g) {
        const j = (p.bouche === 'yell' ? 5 : p.bouche === 'talk' ? 1.6 : 0) + p.fx * 3 + .5 * (1 + sin(p.ph * TAU * 2)) * (p.dort ? .3 : 1), sp = [[9, -9, 4], [15.6, -10, 3.2], [19, -15.6, 2.4], [22.4, -19.4, 1.9]];
        corde(P, spline([[-10, -18], [-17.4, -18.6], [-19, -11], [-10, -5]], false, 4), 1.7, 'Dm');
        P.begin(1); for (let i = 1; i < 4; i++) P.limb(sp[i - 1][0], sp[i - 1][1], sp[i - 1][2], sp[i][0], sp[i][1], sp[i][2]); P.commit('Al'); bo(P, 22.8, -20, 2.4, 1.3, 'Dm'); vapeur(P, p, 24, -22, 'hBlanc', 3, 14, 2.2);
        pl(P, [[-7, 1], [-6, -2], [6, -2], [7, 1]], 'Dm', 1); const id = P.begin(2).ball(0, -11, 13.4, 10.6).ball(0, -16, 9.6, 6).commit('Al'); P.path([[-12.4, -6.6], [-6, -4], [0, -3.2], [6, -4], [12.4, -6.6]], 'Dm', .7);
        for (const [x, y, r] of [[-6.4, -10, 2.3], [-2.4, -6.4, 1.6]]) { for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; bo(P, x + cos(q) * r, y + sin(q) * r, r * .6, r * .6, 'C', { only: [id] }); } bo(P, x, y, r * .5, r * .5, 'gold', { only: [id] }); } P.path([[-9.6, -7], [-8, -6], [-5, -4.4]], 'hVert', .6, { on: true });
        RC.dans(P, xf(0, -21 - j, p.v * -.2 + (j > 2 ? .14 : 0)), () => { if (j > 2) vapeur(P, p, 2, 2, 'hBlanc', 2, 9, 2.6); co(P, [[-8, 0], [-6, -3.4], [0, -5.4], [6, -3.4], [8, 0], [0, 1.6]], 'Al', 2.4, { cv: .3 }); P.path([[-7.6, -.4], [0, 1], [7.6, -.4]], 'Dm', .7); if (!(g.casque >= 0)) bo(P, 0, -6.4, 2, 1.9, 'Dm'); chef(P, g, p, 0, g.casque >= 0 ? -3 : -7.6, 6); });
        for (const x of [-1.6, 9.4]) { P.dot(x, -12, 'scar', .7); P.dot(x + 1, -12, 'scar', .7); } RC.yeux(P, 'grand', 1.4, -15, p.oeil, { e: 6.6, c: ['iris', .6] }); RC.bouche(P, 'sourire', 4.6, -10.6, p.bouche); RC.acc(P, g, p, 'visage', 4, -15, 0, 1);
      },
    },
    /* l'horloge comtoise : ses aiguilles lui servent de moustache, et disent son humeur */
    horloge: {
      h: 3.6, ec: 5, jb: ['Dm', 1.8, [6, 3], 'Dm'], eA: [9.4, -23], mA: [9, 11], eB: [-9, -23], mB: [-7, 12], br: ['A', 1.7, 'Dm', 2.3], dos: [-8, -20, 1], cou: [1, -25, .9], tete: [0, -46], oeil: [2, -34], bouche: [3, -29], torse: [0, -14],
      f(P, p, g) {
        const w = p.ph * TAU, f = p.oeil, d = f === 'happy' ? -3.4 : f === 'hurt' || f === 'sad' || f === 'closed' ? 2.8 : f === 'angry' ? -2 : .4;
        pl(P, [[-9.6, .4], [-9.6, -7.4], [10.4, -7.4], [10.4, .4]], 'A', 1.6, { tex: fil }); pl(P, [[-10.4, -8.6], [11, -8.6], [11, -6.6], [-10.4, -6.6]], 'A', .8, { bias: .1 });
        co(P, [[-8, -8], [-10.4, -14], [-7.4, -21], [-6.6, -26], [7.4, -26], [8.4, -21], [11.4, -14], [9, -8]], 'A', 2.6, { cv: .3, tex: debout }); bo(P, .5, -14.6, 5.4, 6.2, 'Dm', { edge: 1 }); const v = bo(P, .5, -14.6, 4.2, 5, 'maw', { edge: 0, bias: -.22 }), X = .5 + 2.6 * sin(w), Y = -12.6 - .8 * abs(sin(w)); P.line(.5, -19.6, X, Y, 'gold', .6); bo(P, X, Y, 2.4, 2.4, 'gold', { only: [v], relief: true });
        pl(P, [[-10.6, -26], [-10.6, -40.6], [12, -40.6], [12, -26]], 'A', 1.8, { tex: debout }); pl(P, [[-11.4, -27], [12.8, -27], [12.8, -25], [-11.4, -25]], 'A', .8, { bias: .1 }); co(P, [[-11.6, -40], [-8, -43.6], [-3, -43], [.6, -47], [4.4, -43], [9.4, -43.6], [13, -40], [.6, -39.4]], 'A', 1.8, { bias: .04 }); bo(P, .6, -47.6, 1.7, 1.7, 'Dm'); for (const x of [-10.4, 11.6]) bo(P, x, -42.4, 1.4, 1.6, 'Dm');
        bo(P, .8, -33, 9.2, 8.4, 'Dm'); bo(P, .8, -33, 7.8, 7.1, 'fang', { edge: 1, bias: .05 }); for (let i = 0; i < 12; i++) if (i % 3 === 0) RC.poser(P, i % 6 ? ['kk'] : ['k', 'k'], .2 + cos(i / 12 * TAU) * 6.6, -33.4 + sin(i / 12 * TAU) * 5.8, { k: ['Dm', .4] }); else P.dot(.8 + cos(i / 12 * TAU) * 6.6, -33 + sin(i / 12 * TAU) * 6, 'Dm', .55);
        RC.yeux(P, 'grand', -1.6, -34, f, { e: 6, c: ['iris', .4], s: ['ink', .1] }); const tr = p.bouche === 'yell' ? sin(w * 6) * 1.6 : 0; P.begin().lock(1.6, -31.4, -6.4, d + tr, 2.8, -.8).lock(1.8, -31.4, 7, d - tr, 3, .8).commit('ink', { edge: 0, bias: .24 }); bo(P, 1.7, -31.6, 1.2, 1.2, 'Dm', { edge: 0 });
        if (p.bouche) RC.bouche(P, 'trait', 2.4, -28.6, p.bouche); RC.acc(P, g, p, 'visage', 2, -34, 0, .85); chef(P, g, p, .6, g.casque >= 0 ? -42 : -48, 6.2);
      },
    },
    /* le réverbère : il a peur du noir, c'est pour ça qu'il fait ce métier */
    reverbere: {
      allure: 'saut', h: 0, eA: [3, -25], mA: [11, 9], eB: [-3, -25], mB: [-9, 10], br: ['A', 1.3, 'A', 2], dos: [-3, -22, .8], cou: [0, -28, .9], tete: [0, -48], oeil: [2, -36], bouche: [3, -32], torse: [0, -20],
      lum: (p, o, T) => [...T([-p.v * 4, -36]), '#ffd890', p.dort ? 22 : 46, p.dort ? .2 : .5],
      f(P, p, g) {
        const u = -p.v * 5, r = p.oeil === 'wide' || p.oeil === 'hurt' || p.oeil === 'closed' && !p.dort ? sin(p.ph * 60) * .8 : 0, L = spline([[0, -4], [0, -14], [u * .3, -22], [u + r, -30]], false, 4);
        co(P, [[-8.6, .6], [-7, -3.4], [-3, -5.4], [-2.4, -9], [2.4, -9], [3, -5.4], [7, -3.4], [8.6, .6]], 'A', 2, { cv: .3 }); P.path([[-6.6, -2.6], [6.6, -2.6]], null, .2); corde(P, L, 1.7, 'A'); for (const [x, y, w] of [[0, -11, 3], [u * .3, -21, 2.6], [u, -28.6, 3.6]]) pl(P, [[x - w, y - 1], [x + w, y - 1], [x + w, y + 1], [x - w, y + 1]], 'Dm', .8);
        P.begin(.4).limb(u * .5 - 6.6, -25, 1, u * .5 + 6.6, -25, 1).commit('A'); for (const d of [-1, 1]) bo(P, u * .5 + d * 7, -25, 1.5, 1.5, 'Dm');
        RC.dans(P, xf(u + r, -29.6, -p.v * .12), () => {
          const q = p.dort ? .28 : .56 + .04 * sin(p.ph * TAU * 3); pl(P, [[-5, 0], [-8, -11.6], [8.4, -11.6], [5.4, 0]], 'G', 0, { glow: q, tex: (x, y) => .3 * max(0, 1 - Math.hypot(x - P.B[4], y - P.B[5] + 6 * P.echelle()) / (8 * P.echelle())) - .06 });
          for (const [a, b, c, d] of [[-5, 0, -8, -11.6], [5.4, 0, 8.4, -11.6]]) P.begin(.3).limb(a, b, .8, c, d, .8).commit('A'); pl(P, [[-6, -1], [6.4, -1], [5, 2], [-4.6, 2]], 'A', 1); pl(P, [[-10, -11], [-5, -15.6], [-2.6, -18.4], [3, -18.4], [5.4, -15.6], [10.4, -11]], 'A', 1.8); P.path([[-9, -11.4], [9.4, -11.4]], 'Dm', .7); if (!(g.casque >= 0)) { bo(P, .2, -19.6, 1.8, 1.8, 'Dm'); }
          RC.yeux(P, 'grand', -.8, -6.6, p.oeil, { e: 5, s: ['ink', .1], c: ['cuir' && 'leather', .6] }); RC.bouche(P, 'trait', 1.8, -2.6, p.bouche); RC.acc(P, g, p, 'visage', 1.6, -6.6, 0, .9); chef(P, g, p, .2, g.casque >= 0 ? -15.4 : -21, 6);
        });
      },
    },
    /* la chaise : elle trotte, elle a une queue de paille et un pied plus court */
    chaise: {
      h: 14, pl: .7, eA: [7, -9], mA: [13, 5], eB: [15, -12], mB: [6, 7], der: 1, br: ['A', 1.4, 'A', 2.1], dos: [-6, -6, .9], cou: [9, -13, .8], tete: [11, -33], oeil: [12, -24], bouche: [13, -17], torse: [0, -4],
      sol(P, p) { const C = xf(p.x, p.y - 14, p.lean * .7, 1 / sqrt(p.s), p.s); for (const [x, z, i] of [[-8, 1, 1], [13, 1, 3], [-12, 0, 0], [8, 0, 2]]) { const [dx, dy] = RC.pas(p, i, 4, 5, 4), a = ap(C, x, z ? -3 : 0), c = i === 2, v = dy + min(0, p.y + 2) * .8; P.begin(.4).limb(a[0], a[1], 1.7, p.x * .5 + x + dx + (x < 0 ? -1 : 1), v - (z ? 3 : 1) - (c ? 2 : 0), 1.3).commit('A', { bias: z ? -.18 : 0, tex: debout }); if (c && !p.ma && v > -1) pl(P, [[x - 2.4, -2.6], [x + 5, -2.2], [x + 4.6, 0], [x - 2, 0]], 'fang', .6, { bias: -.1 }); } },
      f(P, p, g) {
        const t = baille(p) * 9, q = sin(p.ph * TAU) * .2 + p.v * .6; for (const [a, l] of [[-.5, 9], [-.1, 11], [.3, 9]]) P.begin().lock(-13, -2.4, cos(PI * .86 + a + q) * l, sin(PI * .86 + a + q) * l, 3, .8).commit('B', { bias: a * .2 });
        P.begin(.4).limb(15, -3, 1.6, 17, -30, 1.5).commit('A', { bias: -.14 }); bo(P, 17.2, -31.6, 1.9, 1.9, 'A', { bias: -.1 });
        pl(P, [[-13.6, -.6], [-8.6, -5], [15, -5], [10, -.6]], 'B', .8, { tex: (x, y) => (((floor(x) + floor(y) * 2) % 4) < 2 ? .08 : -.12) }); pl(P, [[-14, -1], [10.4, -1], [10.4, 2.2], [-14, 2.2]], 'A', 1.2, { tex: fil });
        co(P, [[-11, -2.4], [-8, -7.6], [2, -8.4], [6.4, -6], [5, -2], [-4, -1.4]], 'C', 2.4, { cv: .4 }); for (const [x, y] of [[-10.6, -2.4], [5, -2.2]]) P.begin().lock(x, y, x < 0 ? -2 : 1, 4, 2).commit('Dm', { edge: 1 }); P.dot(-2.6, -5, null, -.3);
        pl(P, [[6.6, -15.4 + t], [17, -17.4 + t], [17, -13.4 + t], [6.6, -11.4 + t]], 'A', 1.4, { bias: -.04, tex: fil }); if (t > 1) pl(P, [[7, -19], [17, -21], [17, -17 + t], [7, -15 + t]], 'maw', 0, { bias: -.2 });
        co(P, [[5.4, -18.6], [5.8, -26.4], [10, -30.4], [16.4, -31], [18.4, -27.6], [18, -20.6], [12, -18]], 'A', 2, { cv: .24, tex: fil }, 4); P.begin(.4).limb(6.6, .6, 1.7, 6, -28, 1.6).commit('A', { bias: .04 }); bo(P, 5.8, -29.8, 2.1, 2.1, 'A', { bias: .06 });
        RC.yeux(P, 'rond', 10, -24.6, p.oeil, { e: 5.4, c: ['iris', .4], s: ['ink', .1] }); RC.acc(P, g, p, 'visage', 12.6, -24.6, 0, .85); chef(P, g, p, 11.6, -30, 5.8, .04);
      },
    },
    /* la cloche : elle saute sur son battant, elle a un pansement sur sa fêlure */
    cloche: {
      allure: 'saut', h: 6, eA: [9.6, -8], mA: [11, 1], eB: [-9.6, -8], mB: [-10, 2], dos: [-9, -14, 1], cou: [0, -3, 1], tete: [0, -28], oeil: [2, -13], bouche: [4, -7], torse: [0, -10],
      bras(P, p, s, h, autre) { const L = pendu(s, h, 2 + p.v * 3); corde(P, L, 1.3, 'hToile', { bias: autre ? -.1 : 0 }); L.forEach((q, i) => i & 1 && P.dot(q[0], q[1], null, -.3)); bo(P, h[0], h[1], 2.5, 2.4, 'hToile', { bias: .04 }); P.begin().lock(h[0], h[1] + 1, -1.4 - p.v * 3, 5, 2.6).commit('hToile', { edge: 1 }); },
      f(P, p, g) {
        const b = -p.v * 3 + sin(p.ph * TAU) * .8; P.begin(.4).limb(0, -2, 1.3, b, 2.4, 1.3).commit('D'); bo(P, b, 3.2, 3.4, 3, 'D');
        for (const d of [-1, 1]) corde(P, spline([[d * 1, -23], [d * 5, -26], [d * 3.6, -29], [0, -29.4]], false, 3), 1.2, 'Am', { bias: d < 0 ? -.1 : 0 }); const id = co(P, [[-13, .4], [-11, -3.4], [-9, -11], [-7.6, -18.6], [-4, -22.8], [4, -22.8], [7.8, -18.6], [9.4, -11], [11.4, -3.4], [13.4, .4], [0, 1.8]], 'Am', 4, { cv: .3 }, 4);
        co(P, [[-13.6, .6], [-12.4, -2.6], [0, -1.4], [12.8, -2.6], [14, .6], [0, 2.6]], 'Am', 1.2, { bias: .08 }); for (const y of [-19, -5]) P.path([[-(y < -9 ? 7.4 : 10.4), y], [0, y + 1], [y < -9 ? 7.6 : 10.6, y]], null, -.24, { on: true }); for (let i = 0; i < 6; i++) P.dot(-5 + i * 2.2, -20.4 + (i & 1), null, .3);
        P.path([[-6, 1], [-4.4, -3], [-6.4, -6], [-3.6, -9.6], [-5, -12.4]], 'ink', .1); P.path([[-5, 1], [-3.4, -3], [-5.4, -6]], null, .3); RC.dans(P, xf(-5.2, -8, .5), () => { co(P, [[-4, -1.6], [4, -1.6], [4.6, 0], [4, 1.6], [-4, 1.6], [-4.6, 0]], 'hPale', 1, { edge: 1 }); pl(P, [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]], 'fang', .4, { edge: 0 }); });
        RC.yeux(P, 'rond', -.4, -13, p.oeil, { e: 5.8, c: ['iris', .4], s: ['ink', .1] }); RC.bouche(P, 'large', 3, -7.4, p.bouche); RC.acc(P, g, p, 'visage', 2.4, -13, 0, .9);
        if (p.fx > .4 || p.s < .86) for (const d of [-1, 1]) for (const r of [17, 21]) { const L = []; for (let i = -2; i <= 2; i++) L.push([d * r * cos(i * .2), -8 + r * sin(i * .2)]); P.path(L, 'gold', r > 18 ? .6 : .95); } chef(P, g, p, 0, g.casque >= 0 ? -22.4 : -29.4, 6);
      },
    },
    /* le parapluie : une tête de colvert, une jupe plissée qui s'ouvre quand il saute ou quand il se fâche */
    parapluie: {
      allure: 'saut', h: 0, eA: [3.4, -25], mA: [11, 9], eB: [-3.4, -25], mB: [-9, 11], br: ['Bl', 1.5, 'fang', 2.2], dos: [-4, -20, .8], cou: [0, -28, .9], tete: [2, -44], oeil: [4, -38], bouche: [12, -34], torse: [0, -18],
      f(P, p, g) {
        const k = clamp(p.fx * 1.3 + max(0, -p.y - 2) * .1 + (p.oeil === 'happy' ? .3 : 0), 0, 1), R = lerp(6.6, 18, k), Y = lerp(-6.4, -14, k), n = 6, X = (u) => R * sin(u * 1.4) / sin(1.4), H = (u) => Y + 2.4 * cos(u * 1.5);
        P.begin(.3).limb(0, -20, .9, 0, -3, .9).commit('wood'); pl(P, [[-1.6, -4.6], [1.6, -4.6], [.5, .4], [-.5, .4]], 'Dm', .6); if (k > .2) pl(P, [[-2, -26], [X(-1), Y], [0, Y + 3.4], [X(1), Y], [2, -26]], 'A', 0, { bias: -.34 });
        for (let i = 0; i < n; i++) { const u = -1 + i * 2 / n, v = u + 2 / n, m = (u + v) / 2; P.begin().poly([[u * 2, -28], [X(u) * .72, lerp(-27, Y, .42 + k * -.1)], [X(u), H(u)], [X(m), H(m) - 1.6 - k], [X(v), H(v)], [X(v) * .72, lerp(-27, Y, .42 + k * -.1)], [v * 2, -28]], { bevel: 1 }).commit('A', { bias: (i & 1 ? -.1 : .06) - abs(m) * .08, edge: 1 }); P.path([[X(u), H(u) - 1.4], [X(m), H(m) - 3 - k], [X(v), H(v) - 1.4]], 'D', .75); P.dot(X(u), H(u) + .6, 'Dm', .9); }
        pl(P, [[-6.8, -17.4], [6.8, -17.4], [6.8, -15], [-6.8, -15]].map(([x, y]) => [x * (1 + k * .5), y]), 'D', .8, { shadow: [0, 1, .2] }); bo(P, 2 + k, -16.2, 1.5, 1.4, 'Dm');
        // le manche : un canard, très bien né
        P.begin(1).limb(0, -27, 2.4, .4, -33, 2.7).ball(2, -36.6, 5.4, 5).commit('Cl'); pl(P, [[-2.8, -30.4], [3.2, -30.4], [3.2, -28.4], [-2.8, -28.4]], 'fang', .8); P.begin().lock(-2, -36, -4, 1.4, 3, -.8).commit('Cl', { edge: 1 });
        const a = p.bouche === 'yell' ? 2.6 : p.bouche ? 1.3 : 0; pl(P, [[5, -34.4], [13, -34.6 + a], [12, -32.8 + a], [5, -32.4]], 'hOcre', .8, { bias: -.16 }); if (a) pl(P, [[6, -35], [12, -35], [12, -34 + a], [6, -33.4]], 'maw', 0, {}); pl(P, [[5.6, -38], [9, -36.8], [14.4, -36.4], [14.6, -34.6], [6, -34.2]], 'hOcre', 1); P.dot(9, -36.2, 'ink', .3);
        RC.yeux(P, 'lourd', 2.8, -37.4, p.oeil, { e: 0, c: ['gold', .6], p: ['C', .3], s: ['ink', .1] }); RC.acc(P, g, p, 'visage', 3, -37.4, 0, .85); chef(P, g, p, 1, -41, 5.4, 0, g.casque >= 0 ? .1 : 0);
      },
    },
    /* la tirelire : cassée une fois, recollée à l'or ; une pièce dépasse encore */
    tirelire: {
      h: 6, ec: 6.6, jb: ['Al', 2.8, [6, 3.6], 'Bl'], eA: [12.4, -5], mA: [10, 2], eB: [-12.4, -8], mB: [-6, 7], br: ['Al', 2, 'Bl', 2.6], dos: [-13, -12, .9], cou: [4, -4, 1.1], tete: [2, -26], oeil: [6, -15], bouche: [10, -8], torse: [0, -11],
      f(P, p, g) {
        const j = p.fx * 5 + (p.oeil === 'happy' ? 2 : 0) + abs(sin(p.ph * TAU)) * .8; if (p.fx > .3) for (let i = 0; i < 5; i++) { const q = -PI * (.22 + i * .14), r = 8 + 12 * p.fx; bo(P, -2 + cos(q) * r, -20 + sin(q) * r, 1.8, 1.8 * abs(cos(p.ph * 9 + i)) + .5, 'gold'); }
        corde(P, spline([[-13, -13], [-17, -15], [-16.6, -18.6], [-14.4, -17], [-17, -13.6], [-20, -15]], false, 3), .9, 'Al'); bo(P, -2, -23 - j, 3.4, 3.4, 'gold', { edge: 1 }); P.dot(-2, -23.4 - j, 'gold', 1);
        for (const [x, d, b] of [[9, 1, -.08], [-1.6, -1, 0]]) { P.begin(.4).lock(x + 1, -19, d * 3 - 1, -7 + p.v * 2, 6.4, d * 1.4).commit('Al', { bias: b }); P.begin().lock(x + 1, -19, d * 2.4 - 1, -4.6 + p.v * 2, 3, d).commit('Bl', { edge: 0, bias: -.06 }); }
        const id = P.begin(2).ball(-1.4, -11, 13.4, 10.4).ball(5, -12, 9, 8.6).commit('Al'); pl(P, [[-6, -21.6], [2.4, -21.8], [2.4, -19.8], [-6, -19.6]], 'maw', 0, { edge: 0, bias: -.3 });
        // les fêlures d'or
        for (const L of [[[-13, -13], [-9, -14.6], [-8, -10], [-3, -9], [-4.4, -4], [-1, -1.6]], [[-8, -10], [-11.4, -6], [-10, -3]], [[-3, -9], [0, -12.6], [-2, -17], [.6, -20]], [[0, -12.6], [2.4, -11.6]]]) P.path(L, 'gold', .92, { on: true });
        for (let i = 0; i < 5; i++) { const q = i / 5 * TAU; bo(P, -8.4 + cos(q) * 2, -17 + sin(q) * 1.8, 1.2, 1.1, 'C', { edge: 0, only: [id] }); }
        const n = bo(P, 7.6, -8.6, 4.4, 3.5, 'Bl', { shadow: [1, 1, .18] }); for (const x of [6, 8.8]) RC.poser(P, ['k', 'k'], x, -9.6, { k: ['ink', .2] }); for (const x of [.6, 1.6, 12.4]) P.dot(x, -9, 'scar', .75);
        RC.yeux(P, 'grand', 2.6, -13.6, p.oeil, { e: 8.6, s: ['ink', .1], c: ['iris', .6] }); RC.bouche(P, 'sourire', 7.6, -3.6, p.bouche); RC.acc(P, g, p, 'visage', 7, -13.6, 0, 1); chef(P, g, p, 4, g.casque >= 0 ? -18.6 : -20.6, 6);
      },
    },
    /* la porte : la maison est partie sans elle, et de l'autre côté il fait nuit */
    porte: {
      h: 5, ec: 5.6, jb: ['A', 2.6, [8, 3.8], 'leather'], eA: [12.6, -20], mA: [8, 9], eB: [-13, -20], mB: [-6, 12], br: ['D', 2, 'gold', 2.6], dos: [-12, -20, 1], tete: [0, -46], oeil: [3, -31], bouche: [3, -17], torse: [0, -18],
      lum: (p, o, T) => [...T([6, -20]), '#a8c0ff', 34, .12 + .4 * clamp(p.fx + (p.oeil === 'happy' ? .6 : 0), 0, 1)],
      f(P, p, g) {
        const q = p.dort ? .06 : clamp(.6 + p.fx * .8 + (p.oeil === 'happy' ? .4 : 0) + (p.bouche === 'yell' ? .2 : 0) + .05 * sin(p.ph * TAU), 0, 1.2), S = cos(q), pers = 3.4 * sin(q);
        const id = pl(P, [[-10, -39], [11, -39], [11, 0], [-10, 0]], 'B', 0, { bias: -.2, tex: (x, y) => (y - P.oy > -8 * P.echelle() ? .16 : y - P.oy > -16 * P.echelle() ? .08 : 0) }); for (const [x, y, t] of [[9, -35, .95], [6, -29, .7], [9.4, -23, .8], [3, -36, .6], [7.4, -17, .95], [0, -30, .5], [9, -11, .6]]) P.dot(x, y + (x % 2 ? 0 : .4) * sin(p.ph * TAU), 'eyewhite', t, { only: [id] });
        P.begin().ball(6.4, -32.6, 3, 3).commit('G', { edge: 0, glow: .5, only: [id] }); P.begin().ball(5, -33.4, 2.6, 2.6).commit('B', { edge: 0, bias: -.2, only: [id] }); pl(P, [[-10, 0], [11, 0], [11, -3], [7, -5.4], [3, -3.4], [-2, -6], [-10, -3]], 'B', 0, { edge: 0, bias: -.36, only: [id] });
        // l'huisserie
        for (const [a, b] of [[-13, -9.6], [10.4, 13.8]]) pl(P, [[a, -40], [b, -40], [b, .6], [a, .6]], 'D', 1.2, { tex: debout, bias: a < 0 ? -.08 : 0 }); pl(P, [[-14.6, -43], [15.4, -43], [14, -38.6], [-13, -38.6]], 'D', 1.4); pl(P, [[-15.4, -45], [16.2, -45], [16.2, -42.4], [-15.4, -42.4]], 'D', .9, { bias: .1 }); pl(P, [[-14, -1], [15, -1], [15, 1.4], [-14, 1.4]], 'stone', .8);
        RC.dans(P, xf(-9.6, 0, 0), () => {
          const X = (u) => u * 20.4 * S, V = (u, y) => y + (y < -19 ? -1 : 1) * pers * u, Q = (a, b, c, d) => [[X(a), V(a, b)], [X(c), V(c, b)], [X(c), V(c, d)], [X(a), V(a, d)]]; pl(P, Q(0, -38, 1, -.6), 'A', 1.4, { tex: debout, shadow: [1, 0, .2] });
          for (const [a, b, c, d] of [[.12, -35, .88, -24], [.12, -13, .88, -4]]) { pl(P, Q(a, b, c, d), 'A', 1, { edge: 1, bias: -.1 }); pl(P, Q(a + .1, b + 2, c - .1, d - 2), 'A', 1, { edge: 0, bias: .08 }); } for (const y of [-33, -7]) P.begin(.4).limb(0, y, 1, X(.3), V(.3, y), .8).commit('iron', { edge: 1 });
          RC.yeux(P, 'grand', X(.36), V(.5, -28), p.oeil, { e: X(.4), c: ['gold', .6], s: ['ink', .1] }); const e = X(.54), y = V(.5, -22); bo(P, e, y, 1.6, 1.5, 'gold'); corde(P, spline([[e - 1.6, y], [e - 2, y + 3.4 + p.v], [e, y + 5 + p.v], [e + 2, y + 3.4 + p.v], [e + 1.6, y]], false, 3), .7, 'gold', { edge: 1 });
          const b = baille(p) * 8, w = X(.22); pl(P, [[e - w - 1, -16.4], [e + w + 1, -16.4], [e + w + 1, -12.4 + b * .4], [e - w - 1, -12.4 + b * .4]], 'gold', .8); pl(P, [[e - w, -15.4], [e + w, -15.4], [e + w, -13 + b * .4], [e - w, -13 + b * .4]], 'maw', 0, { edge: 0, bias: -.24 }); if (b > 2.4) pl(P, [[e - w + 1, -15], [e + w - 1, -15], [e + w - 1, -12.6 + b * .4], [e - w + 1, -12.6 + b * .4]], 'fang', .4, { edge: 0 });
          bo(P, X(.9), V(.9, -17), 1.5, 1.6, 'gold'); RC.acc(P, g, p, 'visage', X(.56), V(.5, -28), 0, .95);
        });
        chef(P, g, p, 0, -44.4, 6.4);
      },
    },
    /* le lustre : il est tombé avec un morceau du plafond, et il l'a gardé */
    lustre: {
      allure: 'flotte', h: 13, eA: [7, -9], mA: [11, 5], eB: [-7, -9], mB: [-10, 6], br: ['Dm', 1.4, 'Dm', 2.2], dos: [-6, -14, .8], tete: [0, -34], oeil: [2, -15], bouche: [3, -10], torse: [0, -12],
      lum: (p, o, T) => [...T([0, -20]), '#ffdf9a', p.dort ? 26 : 50, p.dort ? .2 : .5],
      f(P, p, g) {
        const b = -p.v * .5 + .12 * sin(p.ph * TAU), larme = (x, y, k = 1) => RC.dans(P, xf(x, y, b, k), () => { P.line(0, 0, 0, 2, 'Dm', .6); P.begin().poly([[0, 1.6], [1.7, 4.6], [0, 7.4], [-1.7, 4.6]], { bevel: 1 }).commit('Bl', { edge: 1 }); });
        const cierge = (x, y, i) => { const h = p.dort ? 2 : 4.4 + p.fx * 3 + sin(p.ph * TAU * 2 + i * 2); pl(P, [[x - 1.4, y - 5.6], [x + 1.4, y - 5.6], [x + 1.4, y], [x - 1.4, y]], 'fang', .7); bo(P, x, y, 3.2, 1.2, 'Dm'); P.begin().lock(x, y - 5.6, -p.v * 3, -h, 3.4).commit('G', { edge: 0, glow: .62 }); P.dot(x, y - 7, 'G', .98); };
        for (const d of [-1, 1]) { corde(P, spline([[d * 2, -8], [d * 7, -4.6], [d * 12, -8], [d * 11, -15]], false, 4), 1.2, 'Dm', { bias: -.14 }); cierge(d * 11, -15.6, d); }
        // la rosace de plâtre, arrachée au plafond
        for (const [x, l] of [[-7, 3], [-1, 4.4], [5, 3.4]]) P.begin(.3).limb(x, -35, .9, x + 1, -36 - l, .7).commit('wood', { edge: 1 }); pl(P, [[-12, -31], [-13.4, -33.6], [-9, -35.4], [-6.6, -34.8], [-4, -37], [-.6, -35.4], [3, -37.6], [6.4, -35], [9, -36], [12.6, -33.4], [11.4, -31]], 'fang', 1.6, { bias: .04 }); co(P, [[-9, -31.6], [-6, -29.4], [0, -28.4], [6, -29.4], [9, -31.6]], 'fang', 1.4, { bias: -.06 }); P.path([[4, -36], [2.4, -33.6], [4.6, -31.6]], 'ink', .4); for (const x of [-6, -2, 2, 6]) P.dot(x, -30.6, null, -.26);
        for (let y = -29; y < -22; y += 2.4) bo(P, .4 * ((y | 0) & 1), y, 1.5, 1.3, 'Dm'); for (const d of [-1, 1]) { const L = pendu([d * 1.6, -23], [d * 16.4, -11], 3 + p.v); L.forEach((q, i) => i && P.dot(q[0], q[1], 'Bl', i & 1 ? .95 : .6)); }
        bo(P, 0, -6, 5.4, 3, 'Dm', { bias: -.08 }); larme(0, -4, 1.2); const id = P.begin(1).ball(0, -14, 8.4, 7.6).commit('Dm', { bias: .06 }); P.path([[-7.6, -9.8], [0, -7.6], [7.6, -9.8]], null, -.24, { on: true }); pl(P, [[-6, -21], [6, -21], [4, -19], [-4, -19]], 'Dm', .8);
        for (const d of [-1, 1]) { corde(P, spline([[d * 5, -8], [d * 10, -2.6], [d * 17, -5], [d * 17, -11]], false, 4), 1.4, 'Dm', { bias: d < 0 ? -.06 : .02 }); larme(d * 9, -3.4, .9); larme(d * 17, -10, .9); cierge(d * 17, -11.6, d + 3); }
        RC.yeux(P, 'grand', -1.4, -14.4, p.oeil, { e: 6.4, c: ['iris', .6], s: ['ink', .1] }); RC.bouche(P, 'sourire', 2, -10.4, p.bouche); RC.acc(P, g, p, 'visage', 1.6, -14.4, 0, .9); chef(P, g, p, 0, g.casque >= 0 ? -34 : -36.4, 6);
      },
    },
    /* le soufflet : ses poignées lui servent de jambes, sa tuyère de nez ; il soupire */
    soufflet: {
      h: 9, l: 5, ec: 4, jb: ['A', 1.7, [7, 3.2], 'A'], eA: [10.6, -12], mA: [9, 5], eB: [-14, -11], mB: [-5, 9], br: ['C', 1.8, 'A', 2.5], dos: [-12, -14, .9], tete: [1, -34], oeil: [4, -16], bouche: [5, -7], torse: [0, -13],
      f(P, p, g) {
        const r = p.bouche === 'yell' ? 0 : p.dort ? .5 + .5 * sin(p.ph * TAU) : .55 + .45 * sin(p.ph * TAU), e = 4.6 + r * 6.4, G = [[0, 1], [6, -1], [10.6, -6], [10.8, -12], [7.4, -18], [3.6, -24], [2.4, -28]], goutte = (x, k, y = 0) => G.map(([u, v]) => [x + u * k, v * k + y]).concat(G.slice().reverse().map(([u, v]) => [x - u * k, v * k + y]));
        co(P, goutte(1 - e, .96), 'A', 1.6, { bias: -.14 }, 2); for (let i = 0; i < 5; i++) co(P, goutte(1 - e * (4.4 - i) / 5, i & 1 ? .93 : .8, i & 1 ? 0 : -1.6), 'B', 1, { bias: i & 1 ? .08 : -.24, edge: 1 }, 2);
        co(P, goutte(1.4, 1), 'A', 2.6, { tex: debout }, 3); const F = spline(goutte(1.4, .84, -1.6), true, 2); for (let i = 0; i < F.length; i += 2) RC.poser(P, ['dd'], F[i][0], F[i][1], { d: ['gold', .85] }); co(P, [[1.4, -.6], [-1.2, -3], [1.4, -5], [4, -3]], 'C', .8, { edge: 1 });
        // la tuyère, qui pend quand il est triste
        const d = p.oeil === 'sad' || p.oeil === 'hurt' || p.dort ? 5 : p.bouche === 'yell' ? -2 : 1.6 - r * 2; pl(P, [[-2.6, -25], [5.6, -25], [5, -22.6], [-2, -22.6]], 'Dm', 1); P.begin(.8).limb(1.4, -26, 2.8, 3, -30.4, 2.4).limb(3, -30.4, 2.4, 10, -31.4 + d * .4, 1.9).limb(10, -31.4 + d * .4, 1.9, 16, -29.6 + d, 1.5).commit('Dm'); bo(P, 16.6, -29.4 + d, 1.4, 2, 'Dm', { bias: .06 }); P.dot(17, -29.4 + d, 'ink', .2);
        const s = (p.ph + .5) % 1; if (p.bouche === 'yell') for (let i = 0; i < 6; i++) { const q = 19 + i * 4 + (p.ph * 40) % 4; P.line(q, -30 + d + (i % 3 - 1) * (i + 1) * .9, q + 3, -30 + d + (i % 3 - 1) * (i + 1.6) * .9, i & 1 ? 'G' : 'hBlanc', .9); } else if (s < .6) for (let i = 0; i < 2; i++) P.begin().ball(19 + s * 14 + i * 4, -29 + d + s * 3 - i * 2, 1.4 + s * 2, 1.2 + s * 1.6).commit('hBlanc', { edge: 0, flag: RIG.NOLINE, bias: .1 - s * .5 });
        RC.yeux(P, 'lourd', -1.6, -13.4, p.oeil, { e: 7, c: ['iris', .6], p: ['A', .3], s: ['ink', .1] }); RC.bouche(P, 'trait', 2, -8, p.bouche || 'sad'); RC.acc(P, g, p, 'visage', 2, -13.4, 0, .9); chef(P, g, p, 0, g.casque >= 0 ? -28 : -32, 5.6);
      },
    },
    /* le cheval à bascule : lancé au grand galop depuis trente ans, sur place */
    cheval: {
      h: 0, eA: [9, -17], mA: [12, 2], eB: [6, -18], mB: [13, -4], der: 1, br: ['A', 2.1, 'D', 2.4], dos: [-6, -25, .9], cou: [9, -24, 1], tete: [12, -41], oeil: [15, -34], bouche: [21, -28], torse: [2, -18],
      f(P, p, g) {
        const r = p.ma ? .17 * sin(p.m * TAU) * p.ma : p.dort ? .02 * sin(p.ph * TAU) : .07 * sin(p.ph * TAU), laine = (x, y, a, l, w, n = 3) => P.begin().lock(x, y, cos(a) * l, sin(a) * l, w, n).commit('B', { edge: 1 });
        RC.dans(P, xf(r * 16, 0, r), () => {
          for (const d of [1, 0]) { const L = []; for (let i = 0; i <= 8; i++) { const u = i / 4 - 1; L.push([u * 20 + d * 3, -.8 - u * u * 5 - d * 3]); } corde(P, L, 1.5, 'C', { bias: d ? -.18 : 0 }); if (!d) for (const u of [0, 8]) bo(P, L[u][0], L[u][1] - .6, 2, 2, 'Dm'); }
          P.begin(.4).limb(-8, -14, 2.8, -13, -3, 1.6).commit('A', { bias: -.16 }); P.begin(.4).limb(-5, -13, 3.2, -9.4, -1.6, 1.8).commit('A'); for (const [x, y, b] of [[-13.4, -3, -.16], [-9.8, -1.6, 0]]) pl(P, [[x - 2, y - 1.4], [x + 2.6, y - 1.4], [x + 3, y + 1.4], [x - 2.4, y + 1.4]], 'D', .6, { bias: b });
          for (let i = 0; i < 3; i++) laine(-13, -19, PI * .74 + i * .22 + sin(p.ph * TAU + i) * .1 + p.v * .4, 12 - i, 3.4, 2);
          const id = P.begin(2).ball(-6, -17, 7.6, 7).ball(4, -19, 7.4, 6.6).limb(6, -21, 5, 12, -31, 3.8).commit('A'); for (const [x, y] of [[-9, -19], [-6, -14], [-11, -15], [7, -15]]) bo(P, x, y, 1.6, 1.4, 'A', { edge: 0, bias: -.14, only: [id] });
          // la selle et sa frange
          co(P, [[-7.6, -23], [-1, -22.6], [3, -26], [4.6, -20], [2, -13], [-5, -13]], 'C', 1.4, { shadow: [0, 1, .2] }); for (let i = 0; i < 4; i++) P.dot(-4.4 + i * 2, -12.4, 'gold', .9); P.path([[-6, -15.4], [2, -15.4]], 'gold', .8, { on: true }); if (!(g.look && g.look.a.length > 2)) corde(P, spline([[-7, -23], [-3, -25], [1, -24.6], [4, -27.4]], false, 3), 1.2, 'D');
          for (let i = 0; i < 5; i++) laine(12 - i * 1.9, -38 + i * 4.2, PI * .8 + sin(p.ph * TAU + i) * .1 - p.v * .3, 7, 3.6, 2);
          for (const [x, b] of [[14.6, -.1], [10.6, 0]]) P.begin().lock(x, -37, -1 + p.v * -2, -6.4, 3.4, .6).commit('A', { bias: b }); const a = baille(p) * 5; P.begin(.6).limb(17, -30, 2.4, 22, -26.6 + a, 1.9).commit('A', { bias: -.12 }); P.begin(1).ball(13.6, -34, 5, 5).limb(14, -33.6, 4.2, 22, -29.6, 3.2).commit('A'); if (a > 1) P.line(17.6, -28.6, 23, -26.8 + a * .4, 'maw', .3);
          P.dot(23.4, -30.6, 'ink', .1); P.dot(24.4, -30, 'ink', .1); P.begin(.3).limb(17.4, -36.6, .8, 19, -28, .8).commit('D', { edge: 1 }); P.path([[19, -28.4], [12, -25], [4, -26.4]], 'D', .6); bo(P, 19, -28.6, 1.2, 1.2, 'gold', { edge: 1 }); for (const x of [14.6, 15.6]) P.dot(x, -30.6, 'scar', .7); laine(14, -38.4, .7 + p.v * .4, 5, 3, 1);
          RC.yeux(P, 'grand', 14, -33.4, p.oeil, { e: 0, c: ['iris', .4], s: ['ink', .1] }); RC.acc(P, g, p, 'visage', 15, -33.4, 0, .85); chef(P, g, p, 11.6, -38.6, 5.4, .1);
        });
      },
    },
  };

  RC.espece('outil', {
    pen: [184, 156, 74, 132], allure: 'pas', clips: allures(OUTILS), fight: { front: 12, hit: [2, 20], reach: 26, shadow: [34, 6, 0], chips: ['#ffd763', '#a8691c'] },
    dessin: (P, p, g, o) => monter(P, p, g, o, OUTILS[o.forme] || OUTILS.enclume),
  });

  /* ================= AUTOMATES =================
     Tous ont une clé dans le dos. Elle tourne. Personne ne sait qui la remonte. */
  const AUTOMATES = {
    /* le poêle ambulant : la grille est son sourire, le feu son appétit */
    chaudiere: {
      h: 6, ec: 6.6, jb: ['Dm', 2, [8, 3.6], 'Dm'], eA: [13, -13], mA: [9, 5], eB: [-13.6, -13], mB: [-6, 8], br: ['Am', 2.2, 'leather', 3.2], ep: [-13, -16, 1], dos: [-13, -12, 1], cle: [-13, -10, 1.1], cou: [1, -23, 1.1], tete: [-1, -34], oeil: [5, -19], bouche: [6, -10], torse: [0, -13],
      lum: (p, o, T) => [...T([6, -10]), '#ff9a40', 34, p.dort ? .25 : .45 + p.fx * .3],
      f(P, p, g) {
        const a = baille(p), h = 3.4 + a * 7, j = 1 + .5 * sin(p.ph * TAU * 3) + p.fx; corde(P, [[-6, -24], [-6.4, -34], [-9.6, -37.4]], 2.6, 'Am', { bias: -.1 }); pl(P, [[-9.4, -30.4], [-3.4, -30.4], [-3.4, -28.4], [-9.4, -28.4]], 'Dm', .8); bo(P, -11, -38, 2.4, 3, 'Am'); vapeur(P, p, -12.6, -40, 'stone', 3, 12, 2.8);
        co(P, [[-9.6, 0], [-14, -6], [-14.6, -14], [-10.4, -22], [0, -24.6], [10.4, -22], [14.6, -14], [14, -6], [9.6, 0], [0, 1.4]], 'Am', 5, { cv: .4 }, 4); pl(P, [[-12.6, -24.6], [12.6, -24.6], [11, -21.6], [-11, -21.6]], 'Am', 1.2, { bias: .1 }); P.path([[-13.6, -4.4], [0, -2.4], [13.6, -4.4]], 'Dm', .7);
        RC.plaque(P, g, [[-13.6, -8.6], [-4, -6], [4, -3.4], [14, -7.6], [12, -1], [4, 2], [-7, 1.2], [-12.4, -3]], { lisse: false, bv: 2.4, cv: .5, filet: [[-10, -5], [4, -.6], [11, -4]] });
        // la gueule : braises, grille, et ce qu'il vient d'avaler
        const id = co(P, [[-4, -13.4], [5, -14.4], [14, -13.8], [13, -9 + h * .6], [5, -8 + h], [-3, -9 + h * .6]], 'Dm', 1.4, {}, 3), m = co(P, [[-2.4, -12], [5, -12.8], [12.4, -12.4], [11.6, -9.6 + h * .6], [5, -9.4 + h], [-1.8, -9.6 + h * .6]], 'maw', 0, { edge: 0, bias: -.1 }, 3);
        for (let i = 0; i < 4; i++) P.begin().lock(-.6 + i * 3.8, -8 + h * .8, sin(p.ph * TAU * 2 + i * 2) * 1.6, -(4.4 + (i & 1) * 2 + h * .4) * j, 4.6).commit('G', { edge: 0, glow: .4, only: [m] }); for (let i = 0; i < 4; i++) P.line(0 + i * 3.4, -13, .2 + i * 3.2, -8.6 + h, 'ink', .3, { only: [id, m] });
        // la plaque chauffante et sa casserole d'yeux : deux cadrans
        RC.yeux(P, 'grand', 2, -17, p.oeil, { e: 8, c: ['G', .7], s: ['ink', .1] }); for (const [x, y] of [[-9, -18], [-10.6, -12]]) P.dot(x, y, null, .3); RC.acc(P, g, p, 'visage', 6, -17, 0, 1); if (!(g.casque >= 0) && !(g.look && g.look.a.length)) { const y = -25 - (p.bouche === 'yell' ? 3 : abs(sin(p.ph * TAU * 2)) * .8); pl(P, [[1, y], [11, y], [10, y - 4], [2, y - 4]], 'gold', 1.2); P.line(11, y - 3, 15, y - 3.6, 'gold', .7); } chef(P, g, p, 2, -24.6, 6.4);
      },
    },
    /* le soldat de plomb : soudé à son socle, qu'il emporte partout */
    soldat: {
      allure: 'saut', h: 0, eA: [7.4, -26], mA: [9, 10], eB: [-7.6, -26], mB: [-4, 12], br: ['Al', 2, 'fang', 2.4], ep: [-7.4, -28, 1], dos: [-7, -22, 1], cle: [-7, -20], cou: [1, -29, .9], tete: [0, -52], oeil: [3, -35], bouche: [4, -31], torse: [0, -20],
      f(P, p, g) {
        bo(P, 0, -1.6, 12.6, 3, 'Cl', { bias: -.14 }); bo(P, 0, -2.8, 12.6, 2.8, 'C', { edge: 1 }); for (const [x, d] of [[-10, -1], [-7, 1], [8, -1], [10.6, 1]]) P.begin().lock(x, -3, d * 1.2 + p.v * -2, -4, 2).commit('C', { edge: 1 }); P.path([[-9, -.8], [0, .6], [9, -.8]], 'gold', .8);
        for (const [x, b] of [[2.8, -.12], [-2.8, 0]]) { P.begin(.4).limb(x, -4, 2.3, x, -15, 2.8).commit('B', { bias: b }); P.begin(.5).limb(x, -8, 2.7, x, -3.4, 2.5).limb(x, -3.4, 2.1, x + 2.4, -3, 1.9).commit('ink', { bias: .24 + b }); } P.line(-4.8, -13, -4.8, -8.6, 'fang', .8);
        co(P, [[-7.4, -13], [-7, -21], [-8, -28], [0, -30.4], [8, -28], [7, -21], [7.6, -13], [0, -11.6]], 'Al', 3, { cv: .3 }); if (!(g.armure >= 0)) { P.begin(.2).limb(-6, -28, 1, 6, -16, 1).commit('fang', { edge: 1 }); P.begin(.2).limb(6.6, -28, 1, -5.6, -16, 1).commit('fang', { edge: 1 }); bo(P, .4, -22, 1.8, 1.8, 'gold', { edge: 1 }); } else RC.plaque(P, g, [[-7.6, -27.6], [0, -29], [8, -27.6], [7.4, -20], [5, -14.6], [0, -13], [-4.8, -14.6], [-7, -20]], { filet: [[-4, -24], [0, -18], [4.6, -24]] }); pl(P, [[-7.4, -16], [7.6, -16], [7.6, -13.6], [-7.4, -13.6]], 'fang', .8); bo(P, .4, -14.8, 1.7, 1.5, 'gold');
        for (const d of [-1, 1]) { bo(P, d * 7.4, -28, 2.8, 1.8, 'gold'); for (let i = -1; i < 2; i++) P.dot(d * 7.4 + i * 2, -25.8, 'gold', .6); } pl(P, [[-3, -31], [3.6, -31], [3.6, -28.6], [-3, -28.6]], 'gold', .8);
        bo(P, 1, -35, 5.8, 5.4, 'hPale'); for (const x of [-.4, 5.4]) { P.dot(x, -32.6, 'scar', .8); P.dot(x + 1, -32.6, 'scar', .8); } RC.yeux(P, 'grand', 1.4, -34.4, p.oeil, { e: 4.4, s: ['ink', .1], c: ['iris', .4] }); if (p.bouche) RC.bouche(P, 'trait', 3.4, -30.6, p.bouche); P.begin().lock(3.6, -32.4, -4.4, .4, 2, -.8).lock(3.6, -32.4, 4, .4, 1.8, .8).commit('ink', { edge: 0, bias: .3 }); RC.acc(P, g, p, 'visage', 3.4, -34.4, 0, .85);
        // le shako, cabossé
        if (g.casque >= 0) RC.coiffe(P, g, p, .6, -38, 6.4, 0); else RC.dans(P, xf(.4, -38, -.05), () => { pl(P, [[-6.4, .6], [-6.8, -6], [-5, -8], [-6.4, -12.6], [6.4, -13], [6, -6], [6.4, .4]], 'ink', 2, { bias: .3 }); pl(P, [[-7, -13.6], [7, -14], [7, -11.6], [-7, -11.4]], 'gold', .8); co(P, [[-6.6, .4], [0, 1], [7.4, .4], [10, 2.4], [2, 2.6], [-6, 2]], 'ink', .8, { bias: .4 }); RC.poser(P, ['.d.', 'ddd', '.d.', 'd.d'], .4, -7.6, { d: ['gold', .85] }); P.path([[-6, -3], [0, -1], [6.4, -3.4]], 'gold', .75); for (const [h, w] of [[8, 4.4], [6, 3]]) P.begin().lock(0, -13, -2 - p.v * 3, -h, w, -1.6).commit(h > 7 ? 'Al' : 'fang', { edge: 1 }); RC.acc(P, g, p, 'tete', 0, -14, 0, .9); });
        for (const [x, y] of [[-5, -18], [-4, -19], [5, -24], [6, -14]]) P.dot(x, y, 'm1', .8); // la peinture s'écaille
      },
    },
    /* le scaphandre : le pilote est un poisson rouge. Il a loué */
    scaphandre: {
      h: 7, ec: 5.6, jb: ['A', 3.2, [9, 4.8], 'ink'], eA: [9.6, -16], mA: [10, 7], eB: [-9.6, -16], mB: [-6, 10], br: ['A', 2.8, 'leather', 3.2], ep: [-10.4, -18, 1], dos: [-10, -12, 1], cle: [-10, -8], cou: [1, -18, 1.2], tete: [0, -43], oeil: [3, -30], bouche: [6, -27], torse: [0, -10],
      f(P, p, g) {
        P.use(null); const e = ap(xf(p.x, p.y - 7, p.lean), -7, -36); RIG.HUMAIN.ribbon(P, e[0], e[1], { ang: PI * .86 + p.v * .4, len: 20, bend: -1.5, amp: .3, ph: p.ph * TAU, k: 1, w: (t) => 1.6 }, 'ink', .3, 6); P.use(xf(p.x, p.y - 7, p.lean, 1 / sqrt(p.s), p.s));
        co(P, [[-9, 0], [-10.6, -8], [-9, -17], [0, -19.6], [9, -17], [10.8, -8], [9, 0], [0, 1.6]], 'A', 4, { cv: .4, tex: (x, y) => ((y - P.oy | 0) % 6 === 0 ? -.12 : 0) }, 3); RC.plaque(P, g, [[-9, -16.6], [0, -17.8], [9.2, -16.6], [9.4, -8], [6, -3], [0, -1.4], [-6, -3], [-9.4, -8]], { filet: [[-5, -13], [0, -6.6], [5.6, -13]] });
        if (!(g.armure >= 0)) { for (const d of [-1, 1]) P.begin(.2).limb(d * 6, -17, 1, d * 5.6, -4, 1).commit('leather', { edge: 1 }); bo(P, .4, -11, 4, 3.6, 'Dm'); P.begin().ball(.4, -11, 2.8, 2.5).commit('fang', { edge: 1 }); P.line(.4, -11, 2, -12.4, 'cire', .5); } pl(P, [[-10, -4], [10, -4], [10, -1.4], [-10, -1.4]], 'leather', .8); for (const x of [-6, 0, 6]) pl(P, [[x - 2, -4.4], [x + 2, -4.4], [x + 2, 0], [x - 2, 0]], 'iron', .8);
        // le bocal : cuivre, eau, poisson
        co(P, [[-10, -17], [-8, -20.4], [8, -20.4], [10.4, -17], [0, -15.4]], 'Dm', 1.4); bo(P, 0, -30, 11.4, 11, 'Dm'); for (const [x, y] of [[-8.6, -22], [8.6, -22], [0, -18.6]]) P.dot(x, y, 'gold', 1); bo(P, 1.2, -29.6, 10, 9.6, 'gold', { edge: 1 }); const w = p.v * 2.4 + .7 * sin(p.ph * TAU), id = bo(P, 1.2, -29.6, 8.8, 8.4, 'ink', { edge: 0 });
        pl(P, [[-9, -35 + w], [-3, -35.8 + w * .4], [4, -35 - w * .4], [11, -35.8 - w], [11, -20], [-9, -20]], 'B', 0, { edge: 0, bias: -.02, only: [id], tex: (x, y) => .2 * clamp((P.B[5] - 29 * P.echelle() - y) / (9 * P.echelle()), -1, 1) }); P.path([[-6, -35.2 + w * .8], [-2, -35.8 + w * .4], [4, -35 - w * .4], [8, -35.6 - w * .8]], 'eyewhite', .9);
        const y = -29 + sin(p.ph * TAU) * .7 + (p.dort ? 3 : 0), q = sin(p.ph * TAU * 3) * 2; P.begin().lock(-.6, y, -6.4, -4.6 + q, 5, 1).lock(-.6, y, -6, 4.4 + q, 4.6, -1).commit('Cl', { edge: 1, only: [id], relief: true, bias: .06 }); P.begin().lock(1.6, y - 3, -1.6, -4, 4.4).commit('Cl', { edge: 1, bias: .04 }); P.begin(1).ball(3.2, y, 4.9, 4.1).commit('Cl', { edge: 1 }); P.begin().lock(1, y + 1.4, -2.4, 2.6 + q * .4, 2.8).commit('Cl', { edge: 1, bias: .1 });
        for (let i = 0; i < 3; i++) { const t = (p.ph * 1.5 + i / 3) % 1; if (!p.dort || !i) RC.poser(P, i & 1 ? ['w'] : ['.w.', 'w.w', '.w.'], 7 + sin(t * 9 + i) * 1.2, y - t * 6, { w: ['eyewhite', .9] }); } RC.yeux(P, 'rond', 3, y, p.oeil, { e: 4.6, c: ['ink', .4], s: ['ink', .1] }); RC.poser(P, p.bouche === 'yell' ? ['.r.', 'rmr', '.r.'] : ['rr', 'mr'], 5.6, y + 1.4, { r: ['cire', .8], m: ['maw', .4] });
        P.path([[-4.4, -33.4], [-3.4, -35], [-1.6, -36]], 'eyewhite', 1); P.dot(-5, -31, 'eyewhite', 1); RC.acc(P, g, p, 'visage', 4, y, 0, 1); for (const d of [-1, 1]) if (d < 0) { bo(P, d * 10.4, -29, 2, 3, 'Dm', { bias: -.08 }); P.dot(d * 10.4, -29, 'ink', .3); } P.begin().limb(-6, -38, 1.6, -7.6, -40.4, 1.4).commit('Dm'); chef(P, g, p, 1, g.casque >= 0 ? -39 : -41, 6.4);
      },
    },
    /* le distributeur : deux de ses bonbons le regardent. Il donne des conseils */
    distributeur: {
      h: 5, ec: 5.6, jb: ['Am', 2.2, [8, 3.6], 'Am'], eA: [10, -11], mA: [10, 4], eB: [-10.4, -11], mB: [-7, 7], br: ['Cm', 1.7, 'fang', 2.5], ep: [-10, -13, .9], dos: [-10, -14, 1], cle: [-9, -6], tete: [0, -44], oeil: [4, -27], bouche: [4, -5], torse: [0, -8],
      f(P, p, g) {
        const a = baille(p), B = [[-8, -20], [-3, -18.6], [2.6, -19], [8, -20.4], [-9, -25], [-4, -23.4], [4.6, -22.4], [10, -25], [-7.4, -30], [-3, -29], [-1, -34], [4, -34], [9, -31], [-5, -34]], M = ['Cl', 'j3', 'j2', 'hRose', 'j7'], s = p.dort ? 0 : p.v * 1.6;
        bo(P, .6, -26.4, 12.6, 11.4, 'Bl', { bias: -.3 }); B.forEach(([x, y], i) => bo(P, .6 + x - s * (i % 3) * .5, y + abs(s) * (i & 1) * -.8 + (p.fx > .4 ? sin(i * 9 + p.ph * 40) * 1.4 : 0), 2.9, 2.8, M[(i * 3 + (i / 5 | 0)) % 5], { edge: 1, bias: -.06 }));
        const f = p.oeil, z = f === 'open' || f === 'wide' || f === 'angry'; for (const x of [-1, 8]) { bo(P, x, -27, 4.7, 4.5, z ? 'eyewhite' : 'fang', { edge: 1 }); if (z) RC.poser(P, ['.kk.', 'kkwk', 'kkkk', '.kk.'], x - .6, -28.4, RC.ENCRE); } if (!z) RC.yeux(P, 'point', -.4, -25.6, f, { e: 9 }); if (f === 'angry') { P.line(-5, -32, 1.6, -30, 'ink', .1); P.line(6.4, -30, 12, -32, 'ink', .1); }
        P.path([[-8.4, -30], [-6.6, -33.4], [-3, -35.8]], 'eyewhite', 1); P.path([[-7.4, -30], [-5.6, -33]], 'eyewhite', 1); P.path([[11, -21], [9, -18.4]], 'eyewhite', .5); RC.acc(P, g, p, 'visage', 4, -27, 0, 1.1);
        pl(P, [[-8.6, -36], [9.8, -36], [7.6, -39.4], [-6.4, -39.4]], 'Al', 1.6); bo(P, .6, -40.4, 2.2, 1.8, 'Dm'); pl(P, [[-9.8, -36.6], [11, -36.6], [11, -34.8], [-9.8, -34.8]], 'Dm', .8);
        pl(P, [[-10, 0], [-8, -14.6], [9, -14.6], [11, 0]], 'Al', 2, { cv: .3 }); pl(P, [[-10.4, -16.6], [11.4, -16.6], [10, -13.6], [-9, -13.6]], 'Dm', 1); RC.plaque(P, g, [[-8.6, -13], [0, -12], [9.6, -13], [10.6, -5], [8, 0], [0, 1.6], [-7.6, 0], [-9.6, -5]], { lisse: false, bv: 2.4 });
        RC.dans(P, xf(4, -9.6, (p.bouche ? p.ph * 6 : .3 * sin(p.ph * TAU)) + .5), () => { bo(P, 0, 0, 3.4, 3.2, 'Dm'); P.begin(.4).limb(-3, 0, 1.2, 3, 0, 1.2).commit('Dm', { bias: .1 }); }); pl(P, [[-.4, -5], [8.4, -5], [8.4, -.6 + a * 4], [-.4, -.6 + a * 4]], 'maw', 0, { bias: -.2 }); if (a > .2) bo(P, 4.2, -1.4 + a * 2, 2.2, 2, 'Cl', { edge: 1 }); pl(P, [[-1, -5.6], [9, -5.6], [9 + a * 2, -2.4 - a * 4], [-1 + a * 2, -2.4 - a * 4]], 'Dm', .8, { bias: .06 });
        if (p.fx > .3) for (let i = 0; i < 4; i++) bo(P, 10 + p.fx * (6 + i * 5), -4 - sin(i * .9 + p.fx * 2) * 7, 2.3, 2.3, ['Cl', 'Dl', 'j3', 'Cl'][i]); chef(P, g, p, .6, g.casque >= 0 ? -37 : -41.6, 6.2);
      },
    },
    /* la boîte à biscuits : elle ne contient que de la couture. Comme toutes les autres */
    biscuits: {
      h: 7, ec: 6, l: 3.6, jb: ['Dl', 2.4, [7, 3.6], 'Dl'], eA: [12, -11], mA: [10, 3], eB: [-12, -11], mB: [-7, 7], ep: [-12, -13, .95], dos: [-12, -10, 1], cle: [-12, -7], cou: [1, -17, 1.2], tete: [0, -36], oeil: [4, -25], bouche: [5, -20], torse: [0, -8],
      bras(P, p, s, h, autre) { const L = pendu(s, h, 3.6 + sin(p.ph * TAU + (autre || 0)), 7); corde(P, L, 1.7, 'hOcre', { bias: autre ? -.06 : .06 }); L.forEach((q, i) => { P.dot(q[0], q[1] - .6, 'ink', .3); if (i % 2) P.dot(q[0], q[1] + .4, 'ink', .3); }); bo(P, h[0], h[1], 2.6, 2.5, 'm1'); for (const [x, y] of [[-1, -.6], [.6, -1], [0, .8]]) P.dot(h[0] + x, h[1] + y, 'm1', .2); },
      f(P, p, g) {
        const a = baille(p) * .5, bob = sin(p.ph * TAU) * .4; co(P, [[-11.6, -15], [-12, -2], [-7, .6], [0, 1.4], [7, .6], [12, -2], [11.8, -15], [0, -13.4]], 'Am', 2.4, { cv: .5 }); RC.plaque(P, g, [[-11.4, -12], [0, -10.4], [11.6, -12], [11.6, -4], [6, -.4], [0, .6], [-6, -.4], [-11.4, -4]], { lisse: false, bv: 2.4, cv: .5, filet: [[-7, -8.6], [0, -4], [7.4, -8.8]] });
        if (!(g.armure >= 0)) { bo(P, .4, -6.6, 7, 4.8, 'fang', { edge: 1 }); P.begin().ball(-1.8, -6.4, 2.7, 2.5).commit('hOcre', { edge: 1 }); for (const [x, y] of [[-3, -7], [-1.4, -5.6], [-1, -7.4]]) P.dot(x, y, 'ink', .4); bo(P, 3.6, -7.4, 2, 1.6, 'hOcre', { edge: 1, bias: .06 }); bo(P, 3.4, -4.6, 1.8, 1.3, 'B', { edge: 0 }); P.path([[-9, -12.4], [-9.6, -2.4]], 'Dm', .7); P.path([[9.6, -12.4], [9.8, -2.4]], 'Dm', .7); }
        P.begin().lock(-9, -15, -4, 7, 4.6, 2).commit('B', { shadow: [0, 1, .2] }); corde(P, pendu([8, -15], [13.4, -3 + bob], -2), .6, 'cire', { edge: 1 }); P.line(13.4, -3 + bob, 14.4, 2 + bob, 'm1', .9); // un ruban, un fil et son aiguille
        RC.dans(P, xf(0, -15, -a), () => {
          bo(P, .4, -10.6 + bob, 9.6, 7.8, 'C', { tex: (x, y) => .05 * sin(x * 1.7) * sin(y * 1.9) }); for (const q of [-7, -3, 1.6, 6]) P.path([[.6, -17.4 + bob], [q * 1.15 + .4, -11.4 + bob], [q * .7 + .4, -4.4 + bob]], null, -.18, { on: true }); for (let i = 0; i < 5; i++) { const w = -PI / 2 + (i - 2) * .62; P.begin().lock(.6, -17.4 + bob, cos(w) * 5.4, sin(w) * 2 + 2.4, 2.6).commit('hVert', { edge: 1 }); }
          for (const [x, y, u, v, m] of [[-5, -14.6, -5, -5, 'j2'], [-8, -11, -6, -1.4, 'gold'], [6, -15, 4, -5.4, 'j3'], [-1.6, -16, -1, -6, 'eyewhite']]) { P.line(x, y + bob, x + u, y + v + bob, 'm1', .8); bo(P, x + u, y + v + bob, 1.6, 1.6, m, { edge: 1 }); }
          RC.yeux(P, 'bouton', 0, -9.8 + bob, p.oeil, { e: 7, c: ['fang', .9] }); RC.bouche(P, 'trait', 3.6, -5.8 + bob, p.bouche); RC.acc(P, g, p, 'visage', 3, -9.8 + bob, 0, 1); co(P, [[-12.6, 0], [-12, -3], [-6, -4.2], [0, -4.4], [6, -4.2], [12.4, -3], [12.8, 0], [0, 1.8]], 'Am', 1.2, { bias: .06 }); P.path([[-12, -.6], [0, 1], [12.2, -.6]], 'Dm', .8); chef(P, g, p, 0, (g.casque >= 0 ? -16.4 : -18.6) + bob, 6.2);
        });
      },
    },
    /* l'orgue de Barbarie : il tourne sa propre manivelle, sinon il s'arrête de parler */
    orgue: {
      h: 6, ec: 6, jb: ['B', 2.2, [8, 3.6], 'ink'], eA: [12, -15], mA: [9, 6], eB: [-11, -16], mB: (p) => { const w = p.dort ? 1 : -p.ph * TAU * 2; return [-6 + 3 * cos(w), 7 + 3 * sin(w)]; }, br: ['C', 2, 'fang', 2.5], ep: [-12, -17, .95], dos: [-12, -12, 1], cle: [-12, -5, .9], cou: [1, -19, 1.1], tete: [0, -43], oeil: [4, -20], bouche: [4, -14], torse: [0, -10],
      f(P, p, g) {
        const w = p.dort ? 1 : -p.ph * TAU * 2, jeu = p.dort ? 0 : 1; for (let i = 0; i < 7; i++) { const h = [6, 9, 12, 14, 12, 9, 6][i] + jeu * max(0, sin(p.ph * TAU * 2 + i * 1.9)) * 1.4 + p.fx * 2, x = -10.4 + i * 3.6; pl(P, [[x - 1.7, -26], [x - 1.7, -27.6 - h], [x + 1.7, -27.6 - h], [x + 1.7, -26]], 'Dm', 1.3, { cv: .6 }); P.dot(x, -30, 'ink', .1); P.dot(x + 1, -30, 'ink', .1); bo(P, x, -27.8 - h, 1.8, .8, 'Dm', { edge: 1, bias: .06 }); }
        pl(P, [[-13, -26.4], [-6, -25.6], [-6, 0], [-12.4, -1.6]], 'A', 1.4, { bias: -.17, tex: debout }); pl(P, [[-6, -25.8], [14, -26.4], [13.6, -1], [-6, 0]], 'A', 1.8, { tex: fil }); co(P, [[-14.6, -28.4], [0, -29.4], [15.4, -28.4], [14.6, -25.4], [0, -24.6], [-13.8, -25.4]], 'A', 1.2, { bias: .1 }); P.path([[-13.6, -26.6], [0, -25.8], [14.6, -26.6]], 'Dm', .8);
        for (const d of [0, 1]) P.begin().lock(d ? 13 : -4.6, -23.8, 0, 9, 3, d ? 1.4 : -1.4).commit('Dm', { edge: 1 }); // volutes
        RC.plaque(P, g, [[-5, -10.4], [4, -9], [13, -10.6], [12.8, -2], [4, 1.4], [-5, -.8]], { lisse: false, bv: 2.4, cv: .5, filet: [[-2, -7.4], [4, -3], [10, -7.6]] }); if (!(g.armure >= 0)) { pl(P, [[-3.6, -9.4], [11.6, -9.8], [11.4, -2.4], [-3.6, -1.8]], 'B', 1, { edge: 1 }); for (const x of [.6, 4, 7.4]) P.begin().poly([[x, -8.6], [x + 1.6, -5.8], [x, -3], [x - 1.6, -5.8]], { bevel: .6 }).commit('Dm', { edge: 1 }); }
        // le carton perforé, plié en accordéon : son écharpe et sa mémoire
        const c = []; for (let i = 0; i < 7; i++) c.push([-12.6 - i * 1.5 + (i & 1) * 2.4 - p.v * i * 1.2, -10 + i * 1.6 + sin(p.ph * TAU + i) * .4]); for (let i = 0; i < 6; i++) { const [x, y] = c[i], [u, v] = c[i + 1]; pl(P, [[x, y - 2.8], [u, v - 2.8], [u, v + 2.8], [x, y + 2.8]], 'fang', .4, { bias: i & 1 ? -.16 : .04, edge: 1 }); P.dot((x + u) / 2, (y + v) / 2 - 1.4 + (i % 3) * 1.4, 'ink', .3); }
        bo(P, -14, -9, 1.8, 1.8, 'Dm'); P.begin(.3).limb(-14, -9, .9, -17 + 3 * cos(w), -9 + 3 * sin(w), .9).commit('Dm'); // la manivelle
        const s = p.bouche ? .5 + .5 * sin(p.ph * TAU * 4) : .3; pl(P, [[-1, -14.6], [9.4, -14.8], [9.4, -11.6 + s], [-1, -11.4 + s]], 'maw', 0, { bias: -.2 }); for (let i = 0; i < 4; i++) P.line(.4 + i * 2.6, -14, .4 + i * 2.6, -11.6 + s, 'Dm', .85); RC.yeux(P, 'lourd', 1.2, -18.4, p.oeil, { e: 6.8, c: ['iris', .6], p: ['A', .3], s: ['ink', .1] }); RC.acc(P, g, p, 'visage', 4.4, -18.4, 0, 1);
        if (jeu) for (let i = 0; i < 3; i++) { const t = (p.ph + i / 3) % 1; RC.poser(P, i & 1 ? ['.ggg', '.g.g', 'gg.g', 'gg.g'] : ['.gg', '.g.', 'gg.', 'gg.'], -8 + i * 9 + 3 * sin(t * 7), -41 - t * 12 - (i & 1) * 3, { g: ['G', .9 - .5 * t] }); } chef(P, g, p, 1, g.casque >= 0 ? -38 : -43, 6.2);
      },
    },
    /* le diable en boîte : il prévient avant de surgir */
    diable: {
      h: 5, ec: 6, jb: ['Dm', 2, [7, 3.4], 'Dm'], eA: [5, -26], mA: [11, 5], eB: [-5, -26], mB: [-8, 7], br: ['Bl', 1.8, 'fang', 2.4], ep: [-5.6, -28, .9], dos: [-4, -22, .9], cle: [-11, -7, 1], cou: [1, -29, .9], tete: [1, -47], oeil: [4, -36], bouche: [6, -31], torse: [0, -20],
      f(P, p, g) {
        RC.dans(P, xf(-9.6, -14.6, -.5 - p.v * .1), () => { pl(P, [[-1.6, .6], [1, .6], [1, -15], [-1.6, -15]], 'A', 1, { bias: -.1 }); pl(P, [[1, 0], [3.4, -1], [3.4, -13.6], [1, -14.6]], 'C', .8, { bias: -.24 }); });
        pl(P, [[-11, -14.6], [-6, -16.4], [12, -16.6], [10, -14.4]], 'maw', 0, { bias: -.24 }); const n = 6, B = [-.4 + p.v * -1, -26.4]; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = lerp(1, B[0], t), y = lerp(-12.4, B[1] + 2, t), r = lerp(6, 4, t); corde(P, spline([[x - r, y], [x, y + 1.8], [x + r, y - .6], [x, y - 2.6]], false, 3), .9, 'iron', { bias: .04 }); }
        pl(P, [[-11.4, -15], [-5, -14.4], [-5, 0], [-11, -1.4]], 'A', 1.4, { bias: -.17 }); pl(P, [[-5, -14.4], [12, -15], [11.6, -1], [-5, 0]], 'A', 1.8); RC.plaque(P, g, [[-4, -12.4], [4, -11], [11, -12.6], [10.8, -2], [4, 1.2], [-4, -.8]], { lisse: false, bv: 2.4, cv: .5, filet: [[-1.6, -9.4], [4, -4.4], [8.6, -9.6]] });
        if (!(g.armure >= 0)) { const e = []; for (let i = 0; i < 10; i++) { const q = i / 10 * TAU - PI / 2 + .1 * sin(p.ph * TAU), r = i & 1 ? 2.2 : 5; e.push([3.6 + cos(q) * r, -7.4 + sin(q) * r]); } pl(P, e, 'D', 1, { edge: 1 }); } for (const L of [[[-11, -13.4], [-5, -12.8], [11.6, -13.4]], [[-10.8, -2.8], [-5, -1.6], [11.4, -2.4]]]) P.path(L, 'C', .8); clous(P, [[-4, -13.6], [10.6, -14], [-4, -1], [10.6, -1.8]]);
        // le diable : redingote, nœud papillon, cornes cirées
        RC.dans(P, xf(B[0], B[1], -p.v * .16), () => {
          co(P, [[-5.6, 4], [-5.4, -2], [-3, -4.6], [3.6, -4.6], [6, -2], [6, 4], [0, 5.6]], 'Bl', 2.4); pl(P, [[-1.6, -4], [3, -4], [1.6, 4.6], [-.4, 4.6]], 'fang', .8, { edge: 1 }); for (const y of [0, 2.4]) P.dot(.8, y, 'ink', .2);
          const v = sin(p.ph * TAU) * .5; P.begin().lock(-4.6, -13, -5, -4.4, 5, 2.6).lock(6, -13.4, 5.4, -4.6, 4.6, -2.6).commit('fang', { bias: .02 }); bo(P, 1, -10.4 + v * .3, 7.4, 7, 'Cl'); P.begin().lock(-5.6, -9.6, -4.6, -1.6, 4, -1).commit('Cl', { edge: 1 }); P.begin().lock(-1.6, -16.4, 5, -1.4, 4, .6).lock(2.4, -16.8, 4, 1, 3.6, .8).commit('ink', { bias: .3, edge: 1 });
          P.begin().lock(3.6, -5, .6, 4 + v, 3.6, -.6).commit('ink', { bias: .3, edge: 1 }); RC.yeux(P, 'rond', 1, -10.6, p.oeil, { e: 5.6, c: ['gold', .6], s: ['ink', .1] }); RC.bouche(P, 'crocs', 4, -6.4, p.bouche || 'grin'); for (const x of [-2, 7.6]) P.dot(x, -7.6, 'scar', .8);
          P.begin().lock(.6, -3.6, -4.6, -1.6, 4, 0).lock(.8, -3.6, 4.6, -1.6, 4, 0).commit('D', { edge: 1 }); bo(P, .7, -3.8, 1.2, 1.2, 'D', { edge: 1, bias: .1 }); RC.acc(P, g, p, 'visage', 3.6, -10.6, 0, .95); chef(P, g, p, .8, g.casque >= 0 ? -18 : -16.4, 6);
        });
      },
    },
    /* le faux automate : du carton, une passoire, quelqu'un dedans */
    faux: {
      h: 9, ec: 4.4, jb: ['hPale', 1.9, [8, 3.6], 'leather'], eA: [10.6, -15], mA: [9, 6], eB: [-11, -15], mB: [-5, 9], br: ['Cm', 2.3, 'hPale', 2.4], ep: [-11, -17, .95], dos: [-10, -10, 1], cle: [-10.6, -8, .9, 'A'], cou: [1, -18, 1.1], tete: [0, -39], oeil: [4, -26], bouche: [4, -20], torse: [0, -9],
      f(P, p, g) {
        const b = sin(p.ph * TAU) * .3; for (const x of [-4.4, 4.4]) pl(P, [[x - 2.6, -1], [x + 2.6, -1], [x + 2.4, 3], [x - 2.4, 3]], 'hRose', .8); // le caleçon
        pl(P, [[-11, -18], [-5, -17.4], [-5, .6], [-10.4, -.8]], 'A', 1, { bias: -.17 }); pl(P, [[-5, -17.4], [11.6, -18], [11.2, -.2], [-5, .6]], 'A', 1.2); pl(P, [[-5, -17.4], [11.6, -18], [10.6, -15.4], [-5, -15]], 'A', .4, { bias: .12, edge: 1 }); pl(P, [[-2, -18.4], [6.6, -18.6], [6.6, 0], [4, .4], [4, -15]], 'cloth', 0, { edge: 0, bias: .3, only: [] });
        RC.plaque(P, g, [[-4, -14.4], [4, -13], [10.8, -14.6], [10.6, -3], [4, .4], [-4, -2]], { lisse: false, bv: 2.2, cv: .5, filet: [[-1.6, -11], [4, -6], [8.6, -11.2]] });
        if (!(g.armure >= 0)) { bo(P, -1, -10, 2.6, 2.6, 'fang', { edge: 1 }); P.line(-1, -10, .4 + cos(p.ph * TAU), -11.6, 'cire', .5); for (const [x, m] of [[4, 'eyeR'], [7.4, 'hVert']]) bo(P, x, -10.6, 1.4, 1.4, m, { edge: 1 }); RC.poser(P, ['k.k...k..kk.', '.k...kk....k', '.k.k..k...k.', 'k.k...k..kkk'], -2.6, -6, { k: ['ink', .3] }); } P.path([[-10.6, -9], [-5, -8.2]], null, -.2); pl(P, [[-10.4, -6], [-6, -5.6], [-6, -3], [-10.2, -3.4]], 'hToile', .4, { edge: 1, bias: .1 }); // du ruban adhésif
        P.begin().limb(-2, -18, 2.4, -1.8, -20, 2.4).commit('hPale', { bias: -.14 }); RC.dans(P, xf(0, -19 + b, p.tilt * .5 + .03), () => {
          pl(P, [[-9.4, -13], [-3.6, -12.4], [-3.6, .6], [-8.8, -.6]], 'A', 1, { bias: -.17 }); pl(P, [[-3.6, -12.4], [10.6, -13], [10.4, 0], [-3.6, .6]], 'A', 1.2); pl(P, [[-9.8, -13.4], [-4, -14.8], [11, -14.8], [10.6, -12.6], [-3.6, -12]], 'A', .8, { bias: .12 });
          const v = pl(P, [[-1.6, -10], [9, -10.4], [9, -5], [-1.6, -4.6]], 'maw', 0, { edge: 1, bias: -.24 }); bo(P, 3.6, -7, 7, 5, 'hPale', { edge: 0, only: [v] }); RC.yeux(P, 'rond', 1.4, -6.4, p.oeil, { e: 4.8, c: ['iris', .5], s: ['ink', .2] }); bo(P, 4.4, -4, 1.9, 1.7, 'hPale'); P.dot(4.4, -3.6, 'scar', .7);
          if (p.bouche) pl(P, [[1.4, -1.8], [7.4, -2], [7.4, .4 + (p.bouche === 'yell' ? 1.6 : 0)], [1.4, .6 + (p.bouche === 'yell' ? 1.6 : 0)]], 'maw', 0, { edge: 0 }); else P.path([[1, -1.6], [2.4, -.8], [3.8, -1.6], [5.2, -.8], [6.6, -1.6], [8, -.8]], 'ink', .2); RC.acc(P, g, p, 'visage', 4, -6.8, 0, .9);
          if (g.casque >= 0) chef(P, g, p, 1, -13.6, 6.2); else { P.line(1, -14, 1, -20, 'iron', .8); for (const d of [-1, 0, 1]) P.path([[1, -17], [1 + d * 3 - .4, -20], [1 + d * 1.6 - p.v * 2, -24]], 'iron', .8); RC.acc(P, g, p, 'tete', 1, -14.6, 0, .95); } // un fouet de cuisine, pour l'antenne
        });
      },
    },
    /* le culbuto : on l'a peint en général, il y croit */
    culbuto: {
      h: 0, dandine: .22, bal: .09, eA: [11, -24], mA: [9, 7], eB: [-11, -24], mB: [-6, 9], br: ['Al', 2.4, 'fang', 2.7], ep: [-10.6, -25, 1.1], dos: [-11, -18, 1], cle: [-13, -12, 1.1], cou: [0, -26, 1.1], tete: [0, -46], oeil: [3, -34], bouche: [4, -28], torse: [0, -16],
      f(P, p, g) {
        const id = P.begin(1).ball(0, -13, 15, 13.4).ball(0, -20, 11.4, 8).commit('Al'); bo(P, 0, 1, 12, 5, 'Dm', { only: [id], edge: 1 }); pl(P, [[-3, -30], [4.6, -30], [6.6, -3], [-3.4, -3]], 'fang', 2, { only: [id], edge: 1, relief: true, cv: .4 }); for (let i = 0; i < 3; i++) bo(P, 1.4 + i * .3, -21.6 + i * 5.6, 1.6, 1.5, 'Dm', { edge: 1 });
        RC.plaque(P, g, [[-12, -21], [0, -19.6], [12, -21], [14, -12], [9, -4], [0, -1.8], [-9, -4], [-14, -12]], { bv: 3.4, cv: .6, filet: [[-8, -16], [0, -8], [8.4, -16.2]] }); P.begin(.2).limb(-9, -24, 1.7, 13, -8, 1.7).commit('C', { edge: 1, shadow: [0, 1, .2] }); for (const [x, y, m] of [[-7.4, -14, 'gold'], [-9.6, -11, 'Dm'], [-5.8, -10.4, 'gold']]) { P.line(x, y - 3, x, y - 1, 'C', .8); bo(P, x, y, 1.7, 1.7, m, { edge: 1 }); }
        for (const d of [-1, 1]) { bo(P, d * 10, -26, 3.8, 2.2, 'Dm'); for (let i = -2; i < 3; i++) P.line(d * 10 + i * 1.5, -24.4, d * 10 + i * 1.6, -22.6, 'Dm', .7); }
        const h = bo(P, .6, -33, 8, 7.6, 'hPale'); for (const x of [-3, 7]) { P.dot(x, -30, 'scar', .8); P.dot(x + 1, -30, 'scar', .8); P.dot(x, -29.4, 'scar', .8); } bo(P, 4.6, -31.4, 2.1, 1.8, 'hPale', { bias: .06 }); RC.yeux(P, 'lourd', 1.4, -33.6, p.oeil, { e: 6, c: ['iris', .5], p: ['hPale', .3], s: ['fang', .8] });
        if (p.bouche) RC.bouche(P, 'large', 4, -26.6, p.bouche); const m = sin(p.ph * TAU) * .5 + (p.bouche === 'yell' ? -1.6 : 0); P.begin().lock(4, -29.6, -8, -1 + m, 4.4, -2.4).lock(4.4, -29.6, 7.4, -1.4 + m, 4, 2.4).commit('fang', { bias: .04 }); for (const x of [-5.6]) P.begin().lock(x, -36, -1.6, 6, 3.4, .6).commit('fang'); RC.acc(P, g, p, 'visage', 4, -33.6, 0, 1);
        if (g.casque >= 0) RC.coiffe(P, g, p, .6, -37, 7.6, 0); else if (!RC.porte(g, 'tete')) { co(P, [[-12, -37], [-9, -42], [0, -46.6], [9, -42.6], [13, -37.6], [0, -39]], 'ink', 2.4, { bias: .32 }); P.path([[-11.4, -37.4], [0, -39.4], [12.4, -38]], 'Dm', .85); bo(P, 1, -42, 2, 2, 'C', { edge: 1 }); P.dot(1, -42, 'fang', .9); P.begin().lock(-7, -41, -6 - p.v * 3, -4, 5, -2).commit('fang'); } else RC.acc(P, g, p, 'tete', .6, -40, 0, 1.05);
      },
    },
  };

  RC.espece('automate', {
    pen: [184, 156, 74, 132], allure: 'pas', clips: allures(AUTOMATES), fight: { front: 13, hit: [2, 20], reach: 26, shadow: [36, 7, 0], chips: ['#d5dde7', '#ffd763'] },
    dessin: (P, p, g, o) => monter(P, p, g, o, AUTOMATES[o.forme] || AUTOMATES.chaudiere),
  });

  /* ================= VÊTEMENTS =================
     Vides, mais debout. Ce qui manque se voit à la lueur, au noir du col, ou pas du tout. */
  const HABITS = {
    /* l'armure vide : des pièces qui flottent, une lueur entre elles. Rouillée quand elle est seule ; tout le métal du joueur, en grand */
    armure: {
      h: 18, eA: [9.6, -14], mA: [11, 9], eB: [-9.6, -14], mB: [-7, 12], dos: [-7, -10, 1.1], cou: [0, -17, 1.2], tete: [0, -36], oeil: [3, -25], bouche: [5, -20], torse: [0, -9],
      lum: (p, o, T) => [...T([0, -12]), '#9fe8ff', 40, (p.dort ? .16 : .34) + p.fx * .4],
      bras(P, p, s, h, autre, g) {
        const M = g.armure >= 0 ? RC.metal(g) : 'Am', f = RC.rang(g), b = autre ? -.1 : 0, k = RIG.ik(s[0], s[1], h[0], h[1], 9, 9.4, autre ? 1 : -1), w = Math.atan2(k.ey - k.y, k.ex - k.x); ame(P, [s, [k.x, k.y], [k.ex, k.ey]], p, 1.5); P.use(null);
        RC.dans(P, xf(k.ex, k.ey, w), () => { pl(P, [[-8.6, -3], [-1.4, -3.6], [-1.4, 3.6], [-8.6, 2.6]], M, 1.8, { cv: .5, bias: b }); if (f >= 3) P.line(-7, 0, -2.6, 0, RIG.GLOWS[g.armure], .5); if (f === 4) pl(P, [[-7.6, 2], [-11.6, 5], [-3.4, 3]], M, 1); bo(P, 1, 0, 3.4, 3.1, M, { bias: b + .04 }); P.line(1.6, -2.4, 3.4, -1.6, M, .1); P.line(2.2, .4, 4.2, .4, M, .1); });
        RC.dans(P, xf(k.x, k.y), () => { bo(P, 0, 0, 3, 3, M, { bias: b + .06 }); if (f >= 2) RC.ornement(P, g, 0, 0, autre ? -1.2 : 1.6, .5); });
      },
      sol(P, p, g, o, C) {
        const M = g.armure >= 0 ? RC.metal(g) : 'Am', f = RC.rang(g), T = (x, y) => ap(C, x, y), a = T(-9, -16), b = T(6, -16), A = chain(a[0], a[1], PI / 2 + .3 + p.v * .75 + max(0, p.lean) * .6, 36, 5, .16, .13, p.ph * TAU, 3), B = chain(b[0], b[1], PI / 2 + .14 + p.v * .5 + max(0, p.lean) * .5, 34, 5, .1, .1, p.ph * TAU + 1, 3), bas = [];
        const e = A[5], u = B[5]; for (let i = 1; i < 7; i++) { const t = i / 7; bas.push([lerp(e[0], u[0], t), lerp(e[1], u[1], t) + (i & 1 ? -5 : 2.4) * (f >= 5 ? .3 : 1)]); } // la cape, en lambeaux
        const id = pl(P, A.map((q) => [q[0], min(q[1], -.6)]).concat(bas.map((q) => [q[0], min(q[1], -.6)]), B.slice().reverse().map((q) => [q[0], min(q[1], -.6)])), 'B', 2.4, { bias: -.06 }); for (const t of [.22, .48, .74]) P.path(A.map((q, i) => i && [lerp(q[0], B[i][0], t), min(-1, lerp(q[1], B[i][1], t))]).filter(Boolean), null, t < .4 ? -.18 : .12, { on: true }); if (f >= 2) P.path(A.slice(1).map((q) => [q[0] + 1, min(q[1], -1)]), 'gold', .8);
        if (f >= 5) for (let i = 0; i < 9; i++) { const q = i % 5 + 1, t = .15 + (i * 37 % 60) / 100; P.dot(lerp(A[q][0], B[q][0], t), min(-2, lerp(A[q][1], B[q][1], t)), 'eyewhite', i & 1 ? 1 : .6, { only: [id] }); }
        for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 5.6, 4), h = T(i ? 4.4 : -4.4, 0), F = [p.x * .5 + (i ? 6 : -5.6) + dx, dy - 2.6 + min(0, p.y + 2) * .8], l = max(8.6, Math.hypot(h[0] - F[0], h[1] - F[1]) * .52), k = RIG.ik(h[0], h[1], F[0], F[1], l, l, -1), w = Math.atan2(F[1] - k.y, F[0] - k.x), s = i ? -.14 : 0; ame(P, [h, [k.x, k.y], F], p, 1.7); P.use(null);
          RC.dans(P, xf(F[0], F[1], dy < -1 ? -.2 : 0), () => { co(P, [[-3.4, -1.4], [.6, -2.4], [4, -1], [8.4, 1], [8.8, 2.8], [-3.6, 2.8]], M, 1.8, { bias: s }); P.line(1.6, -1.6, 2.6, 2, M, .12); P.line(4.6, -.6, 5.2, 2, M, .12); if (f === 4) pl(P, [[8, .6], [12.4, -.6], [8.6, 2.6]], M, .8, { bias: s }); });
          RC.dans(P, xf(k.x, k.y, w), () => { pl(P, [[1.6, -3], [8, -2.4], [8.4, 2.4], [1.6, 3.2]], M, 1.8, { cv: .5, bias: s }); if (f >= 3) P.line(3, 0, 7.4, 0, RIG.GLOWS[g.armure], .5); bo(P, -.2, 0, 3.4, 3.2, M, { bias: s + .06 }); }); }
      },
      f(P, p, g) {
        const M = g.armure >= 0 ? RC.metal(g) : 'Am', f = RC.rang(g), Q = f >= 3 ? RIG.GLOWS[g.armure] : null, y = (i) => sin(p.ph * TAU - i * .9) * .7 * (p.dort ? .4 : 1), S = { shadow: [0, 1, .22], cv: .5 };
        ame(P, [[0, 0], [0, -8], [0, -22]], p, 3.4 + p.fx * 3); if (!p.dort) for (let i = 0; i < 3; i++) { const t = (p.ph + i / 3) % 1; P.begin().lock(-4 + i * 4 + sin(t * 6 + i) * 2, -18 - t * 16, -1 - p.v * 5, -4 * (1 - t), 2.6 * (1 - t)).commit('G', { edge: 0, glow: .4 * (1 - t) }); }
        // la braconnière, le pan de tissu, les tassettes
        for (let i = 2; i >= 0; i--) co(P, [[-8.4 - i * .7, -4 + i * 2.4 + y(0)], [0, -2.6 + i * 2.4 + y(0)], [8.6 + i * .7, -4 + i * 2.4 + y(0)], [9.2 + i * .7, -1 + i * 2.4 + y(0)], [0, .8 + i * 2.4 + y(0)], [-9 - i * .7, -1 + i * 2.4 + y(0)]], M, 1.4, Object.assign({ bias: -.05 }, S));
        const v = -p.v * 3 + sin(p.ph * TAU) * .5; pl(P, [[-3, 1], [4, 1], [4.6 + v, 12], [.8 + v, 15], [-3 + v, 12]], 'C', 1.4, { shadow: [1, 1, .2] }); P.path([[-2, 2], [-1.8 + v, 11.6]], 'Dm', .7); P.path([[3.2, 2], [3.6 + v, 11.6]], 'Dm', .7); RC.poser(P, ['.d.', 'ddd', '.d.', '.d.'], .4 + v * .4, 6, { d: ['Dm', .85] }); for (const d of [-1, 1]) co(P, [[d * 3.4, 2 + y(1)], [d * 10, 1.4 + y(1)], [d * 11.4 + v * .5, 7 + y(1)], [d * 7.4 + v * .5, 10.6 + y(1)], [d * 4 + v * .5, 7 + y(1)]], M, 1.8, S);
        // la cuirasse
        const Y = -6.6 + y(1.4); co(P, [[-7, Y], [-9.6, Y - 5], [-9, Y - 10], [-4, Y - 12.4], [4.6, Y - 12.4], [9.6, Y - 10], [10, Y - 5], [7.4, Y], [0, Y + 1.6]], M, 4, { cv: .6, shadow: [0, 1, .24] }, 4); P.line(1.8, Y - 11.4, 2, Y, M, .9); P.line(.8, Y - 11.4, 1, Y, M, .12); P.path([[-7.4, Y - 1.6], [0, Y], [7.6, Y - 1.6]], f >= 1 ? 'gold' : M, f >= 1 ? .8 : .1);
        if (f < 0) { for (const [a, b] of [[-5, -4], [-6, -8], [5, -3], [-3, -9]]) { P.dot(a, Y + b, 'rust', .7); P.dot(a + 1, Y + b, 'rust', .4); } P.path([[4, Y - 9], [5.6, Y - 7], [5, Y - 5.6]], 'ink', .3); } else if (f === 2) P.path([[-7, Y - 9], [1.4, Y - 6.6], [8, Y - 9]], 'gold', .8); else if (f === 5) { const e = []; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU - PI / 2, r = i & 1 ? 1.6 : 5; e.push([1.4 + cos(q) * r, Y - 6 + sin(q) * r]); } pl(P, e, 'g3', 0, { edge: 1, glow: .5 }); }
        if (Q) { P.path([[-7, Y - 8.6], [-3, Y - 4], [1.4, Y - 2.6], [5, Y - 4], [8, Y - 8.6]], Q, .55); if (f < 5) bo(P, 1.4, Y - 6, 1.9, 2.2, Q, { edge: 1, glow: .5 }); }
        for (const d of [-1, 1]) RC.dans(P, xf(d * 10.4, Y - 9 + y(2 + d * .4), d * .1, d * 1.34 * (f >= 0 ? 1 : .9), 1.34), () => { if (f >= 0) RIG.ARMURES.epauliere(P, g.armure, [0, 0], 0); else { for (let i = 1; i >= 0; i--) co(P, [[-4.6, .6 + i * 2.4], [-2, -3.6 + i * 2], [2.4, -3.4 + i * 2], [4.6, .8 + i * 2.4], [0, 2 + i * 2.4]], M, 1.6, { shadow: [0, 1, .2] }); P.dot(-1, 1, 'rust', .7); } });
        // le gorgerin, puis le heaume, qui flotte ; dedans, personne
        const H = Y - 13 + y(2.6); co(P, [[-5.6, H + 1.4], [-4.6, H - 1.6], [4.8, H - 1.6], [6, H + 1.4], [0, H + 3]], M, 1.4, { bias: .06 }); const n = H - 2.6 + y(3.4) * .8; P.begin().lock(-3, n + 1, -2 - p.v * 4, -3, 4).lock(3, n + 1, 1 - p.v * 4, -2.4, 4).commit('G', { edge: 0, glow: .5 });
        RC.dans(P, xf(0, n, p.tilt * .7 + .02 * sin(p.ph * TAU)), () => {
          if (!(g.casque >= 0) && !RC.porte(g, 'tete')) for (const [l, h, w, b] of [[13, 7, 7, 0], [9, 8.4, 5, .12], [5, 9, 3.4, .22]]) P.begin().lock(-.6, -15.4, -l - p.v * 4, -h + sin(p.ph * TAU) * .7, w, -5).commit('C', { bias: b, edge: 1 }); // le panache
          if (g.casque >= 0) RC.dans(P, xf(0, 0, 0, 1.22), () => { co(P, [[-5, -1], [-5.6, -9], [0, -13], [7, -9], [7, -1]], 'ink', 2, { bias: -.3 }); RIG.ARMURES.casque(P, g.casque, null); });
          else { co(P, [[-7.4, -1], [-8.2, -8], [-6, -14], [.4, -17], [6.4, -14.4], [9, -8.6], [8.6, -2.6], [4.4, .8], [-2, .6]], M, 4, { cv: .6 }, 4); pl(P, [[-1.6, -10.4], [9.6, -10.6], [9.4, -6], [-1.2, -5.6]], 'ink', 0, { edge: 0, bias: -.1 }); P.path([[-7.6, -11.4], [1, -12], [9, -11.6]], f >= 1 ? 'gold' : M, f >= 1 ? .85 : .92); P.path([[-7.6, -5], [1, -4.6], [9.4, -5.4]], M, .92); P.line(3.6, -16, 4, -11.6, M, .92); P.line(4, -4, 4, .2, M, .14); for (const [x, v] of [[1, -2.6], [1, -.8], [6.4, -3], [6.4, -1.4]]) P.dot(x, v, 'ink', .1); if (f < 0) { P.dot(-5, -9, 'rust', .6); P.dot(-4, -4, 'rust', .7); P.dot(-3, -13, 'rust', .5); } else if (f >= 3) RC.ornement(P, g, -4.4, -12, -.9, 1.1); RC.acc(P, g, p, 'tete', 0, -16.4, 0, 1); }
          if (g.casque >= 0 && RIG.ARMURES.FORME[g.casque] === 4) P.dot(5, -8, 'G', .95); else RC.yeux(P, 'lueur', 1.6, g.casque >= 0 ? -8.4 : -8, p.oeil, { e: 5 }); RC.acc(P, g, p, 'visage', 4, -8, 0, 1);
        });
      },
    },
    /* une paire de bottes, en désaccord sur tout ; les lacets tiennent l'arme */
    bottes: {
      h: 0, eA: [16, -27], mA: [8, 9], eB: [-16, -26], mB: [-6, 11], dos: [-14, -16, .8], tete: [9, -38], oeil: [10, -20], bouche: [18, -4], torse: [0, -14],
      bras(P, p, s, h, autre) { const L = pendu(s, h, 4 + 1.4 * sin(p.ph * TAU + (autre || 0) * 2)); corde(P, L, 1.2, 'C', { bias: autre ? -.1 : .04 }); for (const k of [-1, 1]) corde(P, spline([[h[0], h[1]], [h[0] + k * 4, h[1] - 3], [h[0] + k * 4.6, h[1] + 1.6], [h[0], h[1]]], false, 3), .9, 'C'); pl(P, [[h[0] - 1, h[1]], [h[0] + 1, h[1]], [h[0] + 1.4 - p.v * 3, h[1] + 5], [h[0] - .6 - p.v * 3, h[1] + 5]], 'Dm', .5); },
      f() {},
      sol(P, p, g) {
        for (const i of [1, 0]) {
          const [dx, dy] = RC.pas(p, i, 2, 7, 6), yeux = i && p.oeil === 'open' && !p.dort ? 'angry' : p.oeil, dit = p.dort ? 0 : p.bouche ? (sin(p.ph * TAU * 4 + i * PI) > 0 || p.bouche === 'yell' ? 1 : .2) : i ? .12 : .34 + .1 * sin(p.ph * TAU), b = i ? -.1 : 0;
          RC.dans(P, xf(p.x + (i ? 10 : -9.6) + dx, dy + p.y * .9, p.lean * .5 + (dy < -1 ? -.16 : 0) + (i ? .03 : -.03) - p.tilt * .5, 1 / sqrt(p.s), p.s), () => {
            pl(P, [[-6, -1.8], [11.4, -1.8], [11, .4], [-5.6, .4]], 'ink', .8, { bias: .3 + b }); pl(P, [[-6, -2.4], [-1, -2.4], [-1.4, 1], [-6, 1]], 'ink', .8, { bias: .24 + b }); const a = -dit * .5; if (dit > .15) { pl(P, [[-1, -2], [11.6, -2], [11.6 + a * 5, -4 + a * 16], [-1, -5]], 'maw', 0, { bias: -.2, edge: 0 }); for (let j = 0; j < 4; j++) P.line(2 + j * 2.6, -2, 2 + j * 2.6, -3.6, 'iron', .9); }
            RC.dans(P, xf(-1, -2.4, a * .9), () => {
              pl(P, [[-4, -27], [5.6, -27.4], [5, -32 + (i ? 0 : 1.6)], [1, -33.4], [-3, -31]], i ? 'C' : 'D', 1, { bias: -.1 + b }); // la languette, ou la chaussette
              co(P, [[-5, .8], [-5.6, -8], [-6, -18], [-6.4, -27], [0, -26.4], [7, -28], [6.6, -18], [6, -11], [8.4, -8], [11.6, -5.6], [12.6, -2], [12, .8], [4, 1.4]], 'A', 3, { cv: .4, bias: b }); pl(P, [[-7, -28.6], [0, -27.4], [7.6, -29], [7.4, -25.4], [0, -23.8], [-6.8, -25]], 'B', 1.2, { bias: b, shadow: [0, 1, .2] }); P.path([[-5, -5], [-1.6, -6], [0, -2], [-.4, 1]], null, -.22, { on: true });
              if (g.armure >= 0) { RC.plaque(P, g, [[-5.4, -13.4], [.6, -12], [6, -13.6], [6, -8], [2.4, -4], [-3.6, -4], [-5.4, -8]], { lisse: false, bv: 1.6, cv: .3, filet: [[-2.6, -10], [.6, -6.4], [3.6, -10.2]] }); RC.plaque(P, g, [[6, -7.6], [10.6, -5.8], [12.6, -2], [12, .8], [5.6, 1]], { bv: 1.4, cv: .3, bias: b }); } else { P.line(-4, -2, 4, -2.2, 'B', .7); P.path([[7.4, -6.8], [6.6, -3], [7, 1]], null, -.24, { on: true }); for (let j = 0; j < 3; j++) { P.line(-1.6, -12 + j * 2.6, 3, -11 + j * 2.6, 'C', .85); P.dot(-2.2, -12 + j * 2.6, 'Dm', .9); P.dot(3.6, -11 + j * 2.6, 'Dm', .9); } }
              RC.yeux(P, i ? 'lourd' : 'rond', i ? -1.8 : -.6, -18, yeux, { e: 5.6, c: ['iris', i ? .3 : .6], p: ['A', .3], s: ['ink', .1] }); if (i) { if (g.casque >= 0) RC.coiffe(P, g, p, 0, -30, 6.4, 0); } else { RC.acc(P, g, p, 'visage', 1, -18, 0, .85); if (!(g.casque >= 0)) RC.acc(P, g, p, 'tete', 0, -31, 0, .9); }
            });
          });
        } P.use(null);
      },
    },
    /* le gant d'un géant : il marche sur deux doigts, et tient l'arme du pouce */
    gant: {
      h: 13, eA: [11.6, -6], mA: [10, 2], eB: [-11, -8], mB: [-6, 8], dos: [-9, -14, 1], cou: [0, -15, 1.2], tete: [0, -37], oeil: [3, -12], bouche: [5, -5], torse: [0, -8],
      bras(P, p, s, h, autre) { const k = RIG.ik(s[0], s[1], h[0], h[1], 8, 8, autre ? 1 : -1), b = autre ? -.1 : .02; P.begin(1.4).limb(s[0], s[1], 3.4, k.x, k.y, 3.1).limb(k.x, k.y, 3.1, h[0], h[1], 2.8).commit('A', { bias: b }); if (autre) P.begin(1.2).ball(h[0] - .4, h[1] + 2.6, 2.6, 2.2).commit('A', { bias: b - .06 }); else P.path([[k.x - 1, k.y - 2.4], [h[0], h[1] - 2]], null, .2); },
      sol(P, p, g, o, C) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 6, 4.4), h = ap(C, i ? 4.6 : -4.6, -1), F = [p.x * .5 + (i ? 6 : -5.6) + dx, dy - 2.6 + min(0, p.y + 2) * .8], l = max(6.6, Math.hypot(h[0] - F[0], h[1] - F[1]) * .52), k = RIG.ik(h[0], h[1], F[0], F[1], l, l, -1), b = i ? -.14 : 0; P.begin(1.6).limb(h[0], h[1], 4.4, k.x, k.y, 3.8).limb(k.x, k.y, 3.8, F[0], F[1], 3.3).ball(F[0] + 1.2, F[1] + .2, 3.7, 2.8).commit('A', { bias: b }); P.path([[k.x - 2.4, k.y - .4], [k.x + 2.6, k.y + .6]], null, -.24, { on: true }); if (g.armure >= 0) { const w = Math.atan2(F[1] - k.y, F[0] - k.x); RC.dans(P, xf(k.x, k.y, w), () => { RC.plaque(P, g, [[-1.4, -3.6], [5, -3.4], [5, 1.6], [-1.4, 2.4]], { bv: 1.4, bias: b }); RC.plaque(P, g, [[-7.4, -3.8], [-2, -3.8], [-2, 2.6], [-7, 2.6]], { bv: 1.4, bias: b }); }); } } },
      f(P, p, g) {
        const r = sin(p.ph * TAU) * .5, m = RC.metal(g); co(P, [[-9.4, -14], [-13.4, -26 + r], [-6, -28 + r], [0, -26.4 + r], [6, -28 + r], [13.6, -26 + r], [9.6, -14]], 'C', 2, { bias: -.12 }); // la doublure
        pl(P, [[-8.6, -13], [-12.4, -24.4 + r], [-4, -22.6 + r], [4.4, -22.6 + r], [12.8, -24.4 + r], [9, -13]], m || 'B', 2.4, { cv: .5, shadow: [0, 1, .2] }); for (const x of [-7, 0, 7.4]) P.line(x * .7, -14, x * 1.2, -22.4 + r, null, -.2, { on: true }); P.path([[-11.6, -23 + r], [-4, -21.2 + r], [4.4, -21.2 + r], [12, -23 + r]], m && RC.rang(g) >= 3 ? RIG.GLOWS[g.armure] : 'Dm', .8); if (m) for (const d of [-1, 1]) RC.dans(P, xf(d * 11, -22 + r, d * .5), () => RC.ornement(P, g, 0, 0, 0, .9));
        const id = P.begin(2).ball(0, -7, 12.4, 9.4).ball(0, -2.6, 10, 5).commit('A'); for (const x of [-4, 1.4]) P.path([[x, -13], [x * 1.1, -10.6]], null, .2, { on: true }); pl(P, [[-10.4, -15], [10.6, -15], [10, -11.8], [-10, -11.8]], 'Dm', 1, { shadow: [0, 1, .2] }); pl(P, [[-1.4, -15.8], [4, -15.8], [4, -11], [-1.4, -11]], 'gold', 1); P.line(1.4, -14.6, 1.4, -12, 'ink', .4);
        if (m) RC.plaque(P, g, [[-10, -6], [0, -3.6], [10, -6], [8, 1.4], [0, 2.6], [-8, 1.4]], { bv: 2, filet: [[-6, -2.6], [0, -1], [6.4, -2.8]] }); else { for (const x of [-4.4, 0, 4.6]) P.path([[x, -1], [x * 1.05, 2]], null, -.2, { on: true }); pl(P, [[-11, -4], [-7, -4.8], [-6, -.6], [-9.6, .2]], 'C', .5, { edge: 1, only: [id] }); for (const [x, y] of [[-10.6, -2.6], [-9, -4.6], [-6.4, -3], [-8, -.4]]) P.dot(x, y, 'fang', .8); } // une pièce cousue
        RC.yeux(P, 'grand', -2.6, -6.4, p.oeil, { e: 7, c: ['iris', .4], s: ['ink', .1] }); RC.bouche(P, 'cousue', 1, -2, p.bouche); RC.acc(P, g, p, 'visage', 1, -6.6, 0, 1.05); chef(P, g, p, 0, g.casque >= 0 ? -25 : -27, 6.4);
      },
    },
    /* le casque : il a regardé dedans, il n'y a personne ; l'écho lui tient compagnie */
    casque: {
      h: 5, ec: 6, jb: ['leather', 2.4, [9, 4.4], 'leather'], eA: [11, -9], mA: [10, 5], eB: [-12, -9], mB: [-6, 8], br: ['iron', 1.6, 'leather', 2.8], dos: [-11, -12, 1], cou: [0, -2, 1.2], tete: [0, -40], oeil: [5, -17], bouche: [8, -10], torse: [0, -10],
      lum: (p, o, T) => [...T([6, -15]), '#ffe0a0', 20, p.dort ? .1 : .24],
      f(P, p, g) {
        const a = p.dort ? .04 : p.bouche === 'yell' ? .9 : p.bouche ? .5 : p.oeil === 'blink' ? 0 : .22 + .03 * sin(p.ph * TAU), M = RC.metal(g) || 'Am'; for (const [l, h, w, b] of [[14, 6, 8, 0], [11, 9, 6, .1], [7, 11, 4.4, .2]]) P.begin().lock(-1, -28, -l - p.v * 5, -h + sin(p.ph * TAU) * .8, w, -6).commit('B', { bias: b, edge: 1 });
        co(P, [[-12.4, 0], [-13.6, -10], [-11, -21], [-3, -28.4], [6, -27.4], [12, -20], [13, -10], [11, 0], [0, 1.6]], 'ink', 2, { bias: -.24 }); RC.yeux(P, 'lueur', 2.6, -13.4, p.oeil === 'blink' ? 'open' : p.oeil, { e: 6 }); if (!p.dort) for (const [x, y] of [[7, -7.4], [2, -5.4]]) P.dot(x + 2 * sin(p.ph * TAU + x), y - (p.ph * 5 + x) % 5, 'G', .5);
        co(P, [[-12.6, 1], [-14.4, -8], [-12.6, -20], [-6, -27.6], [2, -30], [9, -26.4], [13, -20], [6, -20.6], [-1, -19.4], [-3, -10], [-4, 0], [-8, 2.4]], M, 4, { cv: .6 }, 4); P.path([[-12.6, -8], [-11, -19.6], [-5.6, -26]], M, .92); for (const y of [-17, -11, -5]) bo(P, -9.4, y, 1.2, 1.2, 'Dm', { edge: 1 }); if (!(g.armure >= 0)) { P.path([[-7, -22], [-5.6, -20], [-6.4, -18]], 'ink', .3); P.dot(-5, -23, M, .2); }
        co(P, [[-4, 1], [-3.4, -4], [4, -2.6], [12.4, -4], [13, 0], [5, 3], [-2, 2.6]], M, 1.6, { bias: -.04 }); for (const x of [1, 4, 7, 10]) P.dot(x, .4, 'ink', .1);
        RC.dans(P, xf(-2.4, -19.4, -a), () => { co(P, [[-1, -1], [6, -2.8], [14.6, -2], [17.4, 2.6], [12, 5.6], [2, 5]], M, 2, { cv: .4 }); P.path([[1, .8], [8, .4], [15.6, 1.6]], 'ink', .1); P.path([[1, 1.8], [8, 1.4], [15, 2.6]], 'ink', .1); for (const x of [4, 7.4, 10.6]) P.dot(x, 4, 'ink', .1); }); bo(P, -2.4, -19.4, 2.2, 2.2, 'Dm');
        pl(P, [[-9, -27.6], [-1.4, -31.4], [1.4, -31.6], [1, -28.4], [-6, -25.6]], 'Dm', .9); if (g.armure >= 0) RC.ornement(P, g, -9.6, -20, -.9, 1.3); RC.acc(P, g, p, 'visage', 6, -14.6, 0, 1.1); chef(P, g, p, 1, g.casque >= 0 ? -28.4 : -30, 6.4);
      },
    },
    /* le manteau numéro 31 : il attend sur son cintre, avec la lampe et le casque de mineur */
    manteau: {
      h: 6, eA: [9.6, -25], mA: [8, 13], eB: [-9.6, -25], mB: [-5, 15], ep: [-9.6, -26, 1.1], dos: [-9, -18, 1.1], tete: [0, -48], oeil: [3, -34], bouche: [4, -30], torse: [0, -16],
      lum: (p, o, T) => [...T([6, -39]), '#ffdf90', 40, p.dort ? .2 : .42],
      bras(P, p, s, h, autre) { const k = RIG.ik(s[0], s[1], h[0], h[1], 9, 9, autre ? 1 : -1), b = autre ? -.12 : 0, w = Math.atan2(k.ey - k.y, k.ex - k.x); P.begin(1.4).limb(s[0], s[1], 3.6, k.x, k.y, 3.2).limb(k.x, k.y, 3.2, k.ex, k.ey, 3.8).commit('A', { bias: b }); RC.dans(P, xf(k.ex, k.ey, w), () => { bo(P, 1.4, 0, 1.6, 3, 'ink', { edge: 1, bias: -.2 }); pl(P, [[-3.4, -4], [1, -4.2], [1, 4.2], [-3.4, 4]], 'B', 1.2, { bias: b }); P.dot(-1.4, -2, 'Dm', .9); }); },
      sol(P, p) { for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 5, 3.4), x = p.x * .5 + (i ? 4.6 : -4.6) + dx, y = dy + min(0, p.y + 2) * .8; co(P, [[x - 3.4, y - .2], [x - 3.6, y - 5.4], [x + 2, y - 5.6], [x + 3, y - 3], [x + 6.4, y - 1.8], [x + 6.4, y - .2]], 'ink', 1.6, { bias: i ? .14 : .28 }); } },
      f(P, p, g, o) {
        const v = -p.v * 4, w = sin(p.ph * TAU) * .8, noir = [[-6, -24], [-5.4, -32], [6, -32], [7, -24]]; pl(P, noir, 'ink', 0, { bias: -.3 }); P.begin(.3).limb(-7, -26.6, .9, .4, -30, .9).limb(.4, -30, .9, 8, -26.6, .9).commit('wood', { edge: 1 }); RC.yeux(P, 'lueur', 1, -28.2, p.oeil, { e: 5 });
        // les pans, l'un sur l'autre, et l'ourlet qui goutte
        co(P, [[-6, -28], [-11, -24], [-10.4, -12], [-12 + v, 1 + w * .4], [-5 + v, 3], [2 + v, 2], [9 + v, 3.2], [12 + v, .6], [10.6, -12], [11.2, -24], [6.6, -28], [0, -23]], 'A', 3, { cv: .3 }); co(P, [[1, -22], [5, -25], [8, -14], [9.4 + v, 2.2], [3 + v, 2.6], [-1 + v, 1.6], [0, -10]], 'A', 2, { bias: .05, edge: 1, shadow: [-1, 0, .22] }); for (const [a, b] of [[-7, -8.4], [-3.6, -4.6]]) P.path([[a, -14], [b + v * .8, 1]], null, -.16, { on: true });
        RC.plaque(P, g, [[-9.4, -23], [0, -21], [10, -23], [10, -14], [5, -9.4], [0, -8], [-4.6, -9.4], [-9.4, -14]], { bv: 3, filet: [[-6, -19], [0, -13], [6.6, -19]] }); pl(P, [[-10.8, -10.4], [11, -10.4], [11.2, -7.6], [-11, -7.6]], 'leather', .9); pl(P, [[-1, -11], [3.6, -11], [3.6, -7], [-1, -7]], 'Dm', .8);
        if (!(g.armure >= 0)) { for (const y of [-19, -14.6]) for (const x of [1.4, 6]) bo(P, x + (y > -16 ? .4 : 0), y, 1.1, 1.1, 'Dm', { edge: 1 }); } for (const [x, y] of [[-8, -4.6], [6.4, -4.6]]) { pl(P, [[x - 2.6 + v * .5, y], [x + 2.4 + v * .5, y], [x + 2.6 + v * .7, y + 4.4], [x - 2.4 + v * .7, y + 4.4]], 'A', .8, { edge: 1, bias: -.06 }); }
        // le col relevé, l'écharpe qu'on lui avait tricotée, le jeton de vestiaire
        co(P, [[-7.4, -23], [-9.4, -30.6], [-5, -29.4], [-.6, -23.4], [-2, -20.6]], 'B', 1.4); co(P, [[2, -20.6], [1.4, -23.4], [7, -29.6], [10.4, -30.6], [8.6, -23]], 'B', 1.4, { bias: .04 }); RC.dans(P, xf(-4, -20, .14 * sin(p.ph * TAU) + p.v * .3), () => { P.line(0, 0, 0, 3, 'gold', .6); bo(P, 0, 6.6, 4.4, 4.2, 'gold', { edge: 1 }); RC.poser(P, ['kk.k', '.k.k', 'kk.k', '.k.k', 'kk.k'], -1.8, 4.4, { k: ['ink', .1] }); });
        if (!p.dort) for (const [x, q] of [[-9, 0], [3, .4], [10, .7]]) { const t = (p.ph + q) % 1; if (t > .3) P.line(x + v, 3 + (t - .3) * 4, x + v, 4 + (t - .3) * 4, 'j5', .8); }
        RC.acc(P, g, p, 'visage', 3, -28.6, 0, 1); RC.acc(P, g, p, 'cou', 0, -23, 0, 1); RC.dans(P, xf(.6, -33.4 + sin(p.ph * TAU - .8) * .7, p.tilt * .6 - p.v * .06), () => { if (g.casque >= 0) return RC.coiffe(P, g, p, .4, -2, 7, 0); if (RC.porte(g, 'tete')) return RC.acc(P, g, p, 'tete', 0, -3, 0, 1); co(P, [[-9.6, 1.4], [-8.4, -4], [-4.6, -8], [1, -9], [6.4, -7.4], [9, -3], [10.4, 1.4], [0, 2.8]], 'C', 3, { cv: .5 }); co(P, [[-10.4, .4], [0, -1], [12.6, .6], [11.6, 2.6], [0, 1.8], [-10, 2.6]], 'C', 1, { bias: .1 }); pl(P, [[-8.8, -2.4], [9.6, -2.8], [9.8, -.6], [-9, -.2]], 'leather', .6); bo(P, 6.6, -4.4, 3, 3, 'Dm'); bo(P, 7.4, -4.4, 2, 2.1, 'G', { edge: 0, glow: p.dort ? .4 : .75 }); });
      },
    },
    /* le majordome : à force de s'effacer, il n'en reste que la tenue */
    majordome: {
      h: 15, ec: 3.6, jb: ['B', 1.9, [7, 3], 'ink'], l: 8, eA: [6.6, -14], mA: [12, 5], eB: [-6.4, -14], mB: [-9, 1], br: ['Al', 2.2, 'fang', 2.7], ep: [-6.6, -15, 1], dos: [-6, -9, 1], tete: [0, -41], oeil: [3, -28], bouche: [4, -23], torse: [0, -9],
      sol(P, p, g, o, C) { const a = ap(C, -4, -4), A = chain(a[0], a[1], PI / 2 + .34 + p.v * .7, 17, 3, .1, .14, p.ph * TAU, 2), [G, D] = lame(A, (i) => 4.6 - i * .9); pl(P, G.concat(D), 'A', 1.6, { bias: -.14 }); },
      f(P, p, g) {
        const v = sin(p.ph * TAU) * .6; co(P, [[-5.6, 1.4], [-7, -6], [-7.4, -14], [-3.4, -17.4], [4, -17.4], [7.8, -14], [7.4, -6], [6, 1.4]], 'Al', 3, { cv: .4 }); pl(P, [[-1.4, -17], [4.4, -17], [4.6, -4], [2, -.6], [-.6, -4]], 'fang', 1, { edge: 1 }); pl(P, [[-1, -6.6], [4.8, -6.6], [4.6, -2], [2.2, .4], [-.4, -2]], 'C', .8, { edge: 1 }); for (const y of [-12, -9]) P.dot(1.8, y, 'gold', .9);
        co(P, [[-3.4, -17], [-1, -17], [1, -6], [-3, -8.6]], 'Al', 1, { bias: .12, edge: 1 }); co(P, [[4, -17], [6, -16.6], [6.6, -8.6], [4, -6]], 'Al', 1, { bias: .12, edge: 1 }); RC.plaque(P, g, [[-7, -13.6], [0, -12], [7.6, -13.6], [7, -5], [4, -1.4], [0, .4], [-3.4, -1.4], [-6.6, -5]], { filet: [[-4, -10], [1, -4.4], [5, -10.2]] });
        P.path([[-5, -5], [-3, -2.6], [.6, -3.4]], 'gold', .85); co(P, [[-3, -16.4], [-3.4, -20], [4.6, -20.4], [5, -16.6], [1, -15.4]], 'fang', 1); P.path([[-2.4, -19.4], [1, -18.6], [4.2, -19.6]], 'ink', .2); P.begin().lock(1, -16.4, -4.6, -1.4, 4, 0).lock(1.4, -16.4, 4.4, -1.4, 4, 0).commit('C', { edge: 1 });
        // un monocle, une moustache, un chapeau : le reste est sous-entendu
        RC.dans(P, xf(0, -22.4 + v, p.tilt * .6), () => {
          const f = p.oeil, z = f === 'open' || f === 'angry' || f === 'wide'; bo(P, 5, -6, 3.2, 3.2, 'gold'); bo(P, 5, -6, 2.2, 2.2, 'j5', { edge: 0, bias: z ? .1 : -.2 }); P.line(3.8, -5.2, 5.8, -7.4, 'eyewhite', 1); corde(P, pendu([6.6, -3.8], [5.4, 6 - v], -3.4, 5), .5, 'gold', { edge: 0 }); if (f === 'angry') { P.line(-2.4, -10.4, 1, -8.6, 'hBlanc', .9); P.line(3.6, -9.6, 7.4, -11, 'hBlanc', .9); } else { const y = z ? (f === 'wide' ? -12.4 : -10.4) : -9; P.path([[-2.6, y + .8], [-.6, y], [1, y + .4]], 'hBlanc', .9); P.path([[3.6, y], [5.4, y - .6], [7.4, y + .4]], 'hBlanc', .9); }
          const m = p.bouche === 'yell' ? -1 : p.bouche ? .6 * sin(p.ph * 50) : 0; P.begin().lock(2.6, -1.8, -6.6, -.6 + m, 3.4, -2).lock(2.8, -1.8, 6.6, -1 + m, 3.2, 2).commit('hBlanc', { bias: .06 }); RC.acc(P, g, p, 'visage', 3, -6, 0, .9); if (p.bouche === 'yell' || p.bouche === 'talk') RC.poser(P, ['.w.w', 'w..w'], 10, -4, { w: ['eyewhite', .9] });
          if (g.casque >= 0) RC.coiffe(P, g, p, .6, -12.6 - v * .6, 6.6, 0); else if (RC.porte(g, 'tete')) RC.acc(P, g, p, 'tete', .4, -13 - v * .6, 0, 1); else RC.dans(P, xf(0, -12.6 - v * .8, -.06), () => { co(P, [[-5.6, .4], [-5.8, -4], [-3, -7.6], [3.4, -7.8], [6.4, -4], [6.4, .2]], 'A', 2.6, { cv: .5 }); pl(P, [[-5.8, -2.4], [6.6, -2.6], [6.6, .2], [-5.8, .4]], 'C', .6); co(P, [[-9, -.6], [0, 1], [10, -.8], [8.6, 1.8], [0, 2.8], [-8, 1.8]], 'A', 1, { bias: .12 }); });
        });
      },
    },
    /* la robe de bal : elle répète dans l'armoire depuis trente ans */
    robe: {
      h: 0, dandine: .12, bal: .045, eA: [5.6, -30], mA: [12, 5], eB: [-5.4, -30], mB: [-9, 7], ep: [-6, -31, .9], dos: [-5, -26, 1], cou: [0, -33, .8], tete: [0, -48], oeil: [3, -38], bouche: [4, -35], torse: [0, -26],
      bras(P, p, s, h, autre) { const k = RIG.ik(s[0], s[1], h[0], h[1], 8.4, 8.6, autre ? 1 : -1), b = autre ? -.1 : 0; P.begin(.8).limb(lerp(s[0], k.x, .55), lerp(s[1], k.y, .55), 1.7, k.x, k.y, 1.7).limb(k.x, k.y, 1.7, k.ex, k.ey, 1.6).ball(k.ex, k.ey, 2.1, 2).commit('fang', { bias: b }); P.line(lerp(s[0], k.x, .6) - 1.4, lerp(s[1], k.y, .6), lerp(s[0], k.x, .6) + 1.6, lerp(s[1], k.y, .6) + .8, 'Dm', .9); bo(P, s[0], s[1], 3.2, 2.8, 'A', { bias: b + .06 }); },
      f(P, p, g) {
        const w = p.ph * TAU, u = p.v * 5, tour = (p.oeil === 'happy' ? 1 : p.fx) + p.ma * .4, R = 15 + tour * 4, H = (x, k = 1) => [x * k + u * (1 - k * .2), -1.4 + 1.2 * sin(w + x * .5) - tour * 3 * (x * x) / 200]; // l'ourlet, qui tourne
        const jupe = (r, y0, m, o, dy = 0) => { const L = [[-3.6, y0], [-6.6, y0 + 4], [-r * .82, y0 + 13]]; for (let i = 0; i <= 8; i++) { const x = lerp(-r, r, i / 8), q = H(x); L.push([q[0], q[1] + dy + (i & 1 ? 1.4 : 0)]); } L.push([r * .84, y0 + 13], [7, y0 + 4], [4, y0]); return pl(P, L, m, 3, o); };
        jupe(R + 1, -20, 'B', { bias: -.1 }, 1.4); const id = jupe(R, -23.4, 'A', { cv: .3 }, -1.6); for (let i = 0; i < 6; i++) { const q = ((i / 6 + p.ph * (tour > .5 ? 1 : .0)) % 1) * 2 - 1, x = sin(q * 1.4) * R; P.path([[x * .24, -21], [x * .7, -12], [H(x)[0], -3]], null, i & 1 ? -.2 : .14, { on: true }); }
        for (const d of [-1, 1]) co(P, [[d * 1, -22], [d * 6, -21], [d * 11.4 + u * .4, -13], [d * 9 + u * .6, -8], [d * 4 + u * .4, -13.6]], 'A', 2, { bias: d < 0 ? -.06 : .1, edge: 1, shadow: [0, 1, .24] }); for (const [x, y] of [[-9 + u * .6, -8.4], [9.4 + u * .6, -8.4]]) { P.begin().lock(x, y, -3, 2.4, 3).lock(x, y, 3, 2.4, 3).commit('C', { edge: 1 }); bo(P, x, y, 1.2, 1.2, 'Dm', { edge: 1 }); }
        co(P, [[-3.4, -21], [-5.4, -28], [-5, -32.6], [0, -31], [5.4, -32.8], [5.8, -28], [3.8, -21], [0, -18.6]], 'A', 2.4, { cv: .5 }); RC.plaque(P, g, [[-5.4, -31.6], [0, -30], [5.8, -31.8], [6, -27], [3.8, -21.4], [0, -19], [-3.4, -21.4], [-5.6, -27]], { filet: [[-3, -28], [.4, -24], [3.8, -28.2]] }); if (!(g.armure >= 0)) { for (let i = 0; i < 4; i++) { P.line(-1, -29.4 + i * 2.4, 1.8, -28.6 + i * 2.4, 'C', .9); P.line(1.8, -29.4 + i * 2.4, -1, -28.6 + i * 2.4, 'C', .7); } }
        const L = [[-5.4, -32.4], [-3, -31.4], [0, -30.4], [3, -31.4], [5.8, -32.6]]; for (const [x, y] of L) bo(P, x, y, 1.7, 1.5, 'B', { edge: 1 }); for (let i = 0; i < 5; i++) P.dot(-3 + i * 1.6, -35 + (i - 2) * (i - 2) * -.3 + 1, 'eyewhite', 1);
        // le masque de bal, et une perruque de plumes tenue par rien
        RC.dans(P, xf(0, -37.4 + sin(w - .9) * .8, p.tilt), () => {
          for (const [x, y, l, a] of [[-3, -4, -7, -8], [0, -5, -3, -11], [3, -4, 3.4, -9]]) P.begin().lock(x, y, l - p.v * 3, a, 4.6, -1.6).commit('C', { edge: 1, bias: x * .03 }); co(P, [[-5.6, -6], [-2, -5.4], [1.6, -4.4], [5, -5.6], [9, -6.8], [8, -1.6], [5, .4], [1.8, -.8], [-1.4, .6], [-4.6, -1.4]], 'fang', 1.4, { cv: .4 }); P.path([[-5, -5.4], [-2, -4.8], [1.6, -3.8], [5, -5], [8.4, -6.2]], 'Dm', .85); bo(P, 1.7, -4.8, 1.4, 1.4, 'G', { edge: 1, glow: .5 });
          const f = p.oeil, z = f === 'open' || f === 'wide' || f === 'angry'; if (z) for (const [x, d] of [[-1.8, 1], [5.2, -1]]) { RC.poser(P, f === 'angry' ? (d > 0 ? ['kk..', 'kkkk', '.kkk'] : ['..kk', 'kkkk', 'kkk.']) : ['.kkk', 'kkkk', 'kkk.'], x - 1.6, -4, { k: ['ink', .1] }); P.dot(x + .6, -2.8, 'G', .95); } else RC.yeux(P, 'point', -1.6, -2, f, { e: 6.8 }); if (p.bouche) RC.bouche(P, 'trait', 2, 2.6, p.bouche); RC.acc(P, g, p, 'visage', 2, -2.6, 0, .9); chef(P, g, p, 1, g.casque >= 0 ? -5.4 : -6.4, 5.8);
        });
      },
    },
    /* la chaussette : une marionnette qui n'a plus besoin de main */
    chaussette: {
      allure: 'saut', h: 0, eA: [5.4, -15], mA: [11, 3], eB: [-5.6, -15], mB: [-9, 5], br: ['C', 1.1, 'C', 2], dos: [-6, -16, .9], cou: [1, -20, 1], tete: [0, -38], oeil: [3, -31], bouche: [11, -25], torse: [0, -13],
      bras(P, p, s, h, autre) { corde(P, pendu(s, h, 2.4 + p.v * 2 + sin(p.ph * TAU), 5), 1, 'C', { bias: autre ? -.1 : .06 }); bo(P, h[0], h[1], 2.5, 2.4, 'C', { bias: autre ? -.06 : .06 }); P.path([[h[0] - 1.6, h[1] - .8], [h[0] + 1.4, h[1] + .6]], null, -.24); P.path([[h[0] - .6, h[1] + 1.4], [h[0] + 1.4, h[1] - 1.2]], null, .2); },
      f(P, p, g, o) {
        const a = baille(p), u = p.v * -3 + sin(p.ph * TAU) * .7, rayures = (y0) => (x, y) => { const q = floor((y0 - y) / (3 * P.echelle())); return q % 2 === 0 ? .0 : 0; };
        co(P, [[-9, .4], [-8, -3], [-5.4, -4], [6, -4], [8.4, -3], [9.4, .4], [0, 1.4]], 'A', 2.4, { bias: -.1 }); const L = spline([[0, -2], [-.6 + u * .2, -10], [u * .6, -18], [1 + u, -25]], false, 4); P.begin(1); for (let i = 1; i < L.length; i++) P.limb(L[i - 1][0], L[i - 1][1], 6.4 - i * .06, L[i][0], L[i][1], 6.3); const id = P.commit('A', { tex: (x, y) => ((x | 0) & 1 ? .04 : -.05) }); for (let i = 0; i < 4; i++) { const [x, y] = L[2 + i * 3] || L[L.length - 1]; pl(P, [[x - 9, y - 1.5], [x + 9, y - 1.5], [x + 9, y + 1.6], [x - 9, y + 1.6]], 'B', 0, { only: [id], edge: 0, relief: true, bias: -.02 }); }
        RC.plaque(P, g, [[-6.4, -17], [0, -15.6], [6.6, -17], [7, -10], [3, -5], [-2.6, -5], [-7, -10]], { filet: [[-4, -13], [0, -8], [4, -13.2]] }); if (!(g.armure >= 0)) { pl(P, [[-5, -9.4], [.4, -10], [1, -5], [-4.4, -4.6]], 'C', .6, { edge: 1, only: [id] }); for (const [x, y] of [[-5, -8], [-3, -10.2], [1, -8.6], [-2, -4.4], [.8, -6]]) P.dot(x, y, 'fang', .9); }
        // la tête : le talon derrière, la pointe devant, la main d'autrefois au milieu
        RC.dans(P, xf(1 + u, -26, p.tilt * .6), () => {
          co(P, [[-5.6, 3], [2, 4], [11, 4 + a * 8], [14, 2 + a * 9], [11, -.6 + a * 6], [0, -2]], 'A', 2, { bias: -.14 }); co(P, [[-1, 1], [10, 2 + a * 7], [12, -1 + a * 3], [9, -3], [0, -3]], 'maw', 0, { edge: 0, bias: -.16 }); if (a > .2) bo(P, 6, 1 + a * 4, 3.4, 1.4, 'cire', { edge: 0 });
          const t = P.begin(2).ball(-.6, -3.4, 7.4, 6.4).limb(2, -4, 5.4, 11, -3.2 - a * 5, 4.2).commit('A', { tex: (x) => ((x | 0) & 1 ? .04 : -.05) }); bo(P, 14, -3.2 - a * 6, 4.4, 5, 'C', { only: [t], edge: 1, relief: true }); bo(P, -7.4, -1.4, 4.4, 5, 'C', { only: [t], edge: 1, relief: true, bias: -.06 }); P.path([[4, .8], [9, .6 - a * 4], [13, -.6 - a * 5]], null, -.24, { on: true });
          for (let i = 0; i < 5; i++) corde(P, chain(-3 + i * 1.4, -9, -PI / 2 - .7 + i * .32 - p.v * .4, 6 + (i & 1) * 2, 2, -.3, .3, p.ph * TAU + i, 2), .7, 'D', { edge: 1 }); // la frange, en laine
          RC.yeux(P, 'bouton', .4, -5.6, p.oeil, { e: 6, c: ['fang', .9] }); P.dot(12.8, -4.6 - a * 5.4, 'ink', .2); RC.acc(P, g, p, 'visage', 3.4, -5.6, 0, 1); chef(P, g, p, -.4, g.casque >= 0 ? -8.4 : -9.6, 6);
        });
      },
    },
    /* le drap : il sèche. C'est tout */
    drap: {
      allure: 'flotte', h: 5, eA: [9.4, -14.6], mA: [10, 1], eB: [-9.4, -14.6], mB: [-8, 0], ep: [-9.6, -17, .9], dos: [-8, -14, 1], cou: [0, -19, 1.2], tete: [0, -36], oeil: [3, -26], bouche: [5, -20], torse: [0, -13],
      bras(P, p, s, h, autre) { const b = autre ? -.1 : 0; P.begin(1.6).limb(s[0], s[1], 4, lerp(s[0], h[0], .5), lerp(s[1], h[1], .5) - 1, 3.4).limb(lerp(s[0], h[0], .5), lerp(s[1], h[1], .5) - 1, 3.4, h[0], h[1], 2.9).commit('A', { bias: b }); P.begin().lock(h[0] - 2, h[1] + 1, -2 - p.v * 3, 6 + sin(p.ph * TAU) * .8, 5, 1).commit('A', { bias: b - .08, edge: 1 }); },
      f(P, p, g) {
        const w = p.ph * TAU, u = -p.v * 6, L = [[-8, -30], [-10, -22], [-10.6, -12], [-12 + u * .6, -2]]; for (let i = 0; i <= 6; i++) { const x = -12 + i * 4; L.push([x + u, (i & 1 ? 3.4 : -1) + sin(w + i * 1.3) * 1]); } L.push([12.4 + u * .6, -2], [11, -12], [10.4, -22], [8.4, -30], [0, -33.4]); const id = co(P, L, 'A', 5, { cv: .3 });
        for (const x of [-7, -2.4, 2.6, 7.4]) P.path([[x * .6, -16], [x * .9 + u * .4, -8], [x + u, 0]], null, x < 0 ? -.16 : .1, { on: true }); for (const [x, y] of [[-6.4, -13], [6.6, -11], [-2, -6], [8.6, -3], [-9.4 + u * .5, -4]]) { for (let i = 0; i < 4; i++) { const q = i / 4 * TAU + .8; bo(P, x + cos(q) * 1.5, y + sin(q) * 1.5, 1.1, 1.1, 'B', { edge: 0, only: [id] }); } P.dot(x, y, 'D', .8); } P.path([[-11.6 + u * .6, -2.6], [-4 + u * .8, -1.6], [4 + u * .8, -1.8], [12 + u * .6, -2.8]], 'C', .6, { on: true });
        RC.plaque(P, g, [[-8.6, -18], [0, -16.4], [9, -18], [9.4, -11], [5, -7], [0, -5.6], [-5, -7], [-9, -11]], { filet: [[-5, -14], [0, -9], [5.4, -14.2]] }); P.begin().ball(1, -25.6, 7.6, 5.4).shade(.03, [id]);
        // la corde à linge, encore pincée aux deux coins
        corde(P, pendu([-14 - p.v * 3, -33 + sin(w)], [15 - p.v * 3, -32.4 - sin(w)], 2.4, 7), .8, 'hToile'); for (const [x, y, r] of [[-7, -31.4, -.2], [7.6, -31.2, .2]]) RC.dans(P, xf(x, y, r + sin(w) * .06), () => { pl(P, [[-1.8, -4.6], [-.3, -4.6], [0, 4], [-1.6, 4]], 'hOcre', .6); pl(P, [[.3, -4.6], [1.8, -4.6], [1.6, 4], [0, 4]], 'hOcre', .6, { bias: -.1 }); P.line(-1.4, -.6, 1.4, -.6, 'iron', .9); });
        const f = p.oeil; if (f === 'open' || f === 'wide' || f === 'angry') { for (const x of [-2, 5]) bo(P, x, -25, 2.3, f === 'wide' ? 3.6 : 3, 'ink', { edge: 0, bias: -.2 }); for (const x of [-1.4, 5.6]) P.dot(x, -26, 'eyewhite', 1); if (f === 'angry') { P.line(-4.4, -29.4, -.4, -27.6, 'ink', .1); P.line(3.4, -27.6, 7.4, -29.4, 'ink', .1); } } else RC.yeux(P, 'point', -2, -24, f, { e: 7, s: ['ink', .1] }); RC.poser(P, p.bouche === 'yell' ? ['.kk.', 'kkkk', 'kkkk', '.kk.'] : p.bouche === 'talk' ? ['.kk.', 'kkkk', '.kk.'] : p.bouche === 'grin' ? ['k..k', '.kk.'] : ['.kk.'], .4, -20.8, { k: ['ink', .1] }); for (const x of [-5, 8]) { P.dot(x, -21.4, 'scar', .8); P.dot(x - 1, -21.4, 'scar', .8); }
        if (!p.dort) { const t = (p.ph * 1.6) % 1; P.line(-11 + u, 4 + t * 4, -11 + u, 5 + t * 4, 'j5', .85); } RC.acc(P, g, p, 'visage', 3, -25, 0, 1.05); chef(P, g, p, .4, g.casque >= 0 ? -30 : -33, 6.4);
      },
    },
  };
  /* l'âme : la lueur qui tient les morceaux ensemble, le long d'une chaîne de points */
  const ame = (P, L, p, r) => { P.begin(1); for (let i = 1; i < L.length; i++) P.limb(L[i - 1][0], L[i - 1][1], r * .8, L[i][0], L[i][1], r * (.7 + .2 * sin(p.ph * TAU * 2 + i))); P.commit('G', { edge: 0, glow: p.dort ? .2 : .42 + p.fx * .2 }); };

  RC.espece('vetement', {
    pen: [184, 156, 74, 132], allure: 'pas', clips: allures(HABITS), fight: { front: 12, hit: [2, 20], reach: 26, shadow: [34, 6, 0], chips: ['#a4bce6', '#7c412c'] },
    dessin: (P, p, g, o) => monter(P, p, g, o, HABITS[o.forme] || HABITS.armure),
  });
});
