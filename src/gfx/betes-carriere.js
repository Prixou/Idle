/* betes-carriere.js : ce qui vit dans la Carrière abandonnée. La règle du lieu : on n'y voit que ce que les mineurs ont laissé,
   et ce qui l'a avalé. Une gelée de suie coiffée d'une botte, un rat qui porte sa bougie, et la montagne qui a mangé tout le reste. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, xf, mul, ap, ik, chain, spline, clamp, lerp } = RIG, { K, ACTORS } = RIG.CLIPS, PI = Math.PI, TAU = PI * 2, { sin, cos, max, min, abs, hypot } = Math;

  mat('gelee', '#04121e', ['#0d2036', '#14404e', '#1f6c6a', '#38a58c', '#86e0ae', '#ecffdc'], { amb: 0, dif: 0 });      // verre fumé : tout le ton vient de peau()
  mat('geleeFer', '#04121e', ['#071626', '#0f2f40', '#1d5059', '#3f827c', '#7cbca4', '#c4ecc8'], { amb: .1, dif: .66 }); // fer vu au travers
  mat('geleeBois', '#0b1218', ['#15171f', '#2b2b2a', '#4c4932', '#7a703e', '#ab9a54', '#e0cd84'], { amb: .1, dif: .66 }); // bois et cuir vus au travers
  mat('grandePierre', '#1d1426', ['#4a3546', '#7c6062', '#b0907c', '#dcc09a', '#f6e4bc', '#fffbe6'], { amb: .16, dif: .66 }); // blocs taillés : ses dents
  mat('grandNoyau', '#3a0a1a', ['#641426', '#a82a22', '#e85c20', '#ffa034', '#ffe07a', '#fffbe0'], { amb: .2, dif: .7 });
  mat('ratPoil', '#07060f', ['#0c0b18', '#17172b', '#272942', '#414663', '#6d7595', '#b4bfd6'], { amb: .08, dif: .64 });
  mat('ratChaud', '#160810', ['#341a24', '#6a3428', '#ab5f34', '#e8a04e', '#ffdd8c'], { amb: .1, dif: .72 });            // le même poil, éclairé par sa bougie

  /* ---------- outils communs ---------- */
  /* remplit un grand contour ; s = distance au bord (balayage puis deux passes) : le coût ne dépend pas du nombre de points */
  let D = new Float32Array(0);
  function masse(P, pts, bev = 6) {
    const q = pts.map((v) => ap(P.T, v[0], v[1])); let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9;
    for (const v of q) { ax = min(ax, v[0]); bx = max(bx, v[0]); ay = min(ay, v[1]); by = max(by, v[1]); }
    const [x0, y0, x1, y1] = P._box(ax, ay, bx, by), w = x1 - x0 + 3, h = y1 - y0 + 3, n = q.length; if (w < 4 || h < 4) return P; if (D.length < w * h) D = new Float32Array(w * h); D.fill(0, 0, w * h);
    for (let y = 0; y < h - 2; y++) {
      const Y = y + y0 + .5, X = []; for (let i = 0, j = n - 1; i < n; j = i++) { const a = q[i], b = q[j]; if ((a[1] > Y) !== (b[1] > Y)) X.push((b[0] - a[0]) * (Y - a[1]) / (b[1] - a[1]) + a[0]); }
      X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) for (let x = max(0, Math.ceil(X[i] - x0 - .5)); x <= min(w - 3, Math.floor(X[i + 1] - x0 - .5)); x++) D[(y + 1) * w + x + 1] = 99;
    }
    for (let i = w + 1; i < w * h - w - 1; i++) if (D[i]) D[i] = min(D[i], D[i - 1] + 1, D[i - w] + 1, D[i - w - 1] + 1.41, D[i - w + 1] + 1.41);
    for (let i = w * h - w - 2; i > w; i--) if (D[i]) D[i] = min(D[i], D[i + 1] + 1, D[i + w] + 1, D[i + w + 1] + 1.41, D[i + w - 1] + 1.41);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, d = D[i]; if (!d) continue; const f = bev > d ? (1 - d / bev) * .6 : 0; P._put((y + y0 - 1) * P.w + x + x0 - 1, d, (D[i - 1] - D[i + 1]) * f, (D[i - w] - D[i + w]) * f); }
    return P;
  }
  const goutte = (P, x, y, r) => { if (r < .6) P.dot(x, y, 'gelee', .8); else if (r < 1.5) P.stamp(['ab', 'bc'], x, y, { a: ['gelee', .95], b: ['gelee', .7], c: ['gelee', .5] }); else if (r < 2.3) P.stamp(['.ab.', 'abbc', 'bbcc', '.cc.'], x - 1, y - 1, { a: ['gelee', .95], b: ['gelee', .7], c: ['gelee', .5] }); else P.begin().ball(x, y, r, r).commit('gelee', { tex: (a, b, nx, ny, s) => (s < 1.2 ? .74 : .46) }); };
  /* gerbe de gouttes : partie en t0, retombée en t1 ; portée dx, hauteur h */
  const gerbe = (t, t0, t1, x, y, liste) => (t <= t0 || t >= t1 ? [] : liste.map(([dx, h, r], i) => { const u = (t - t0) / (t1 - t0) * (1 + .06 * (i % 3)); return u > 1 ? null : [x + dx * u, min(-1, y * (1 - u) - h * 4 * u * (1 - u)), r]; }).filter(Boolean));
  const clip = (B, n, fps, o, pose) => Object.assign({ n, fps, pose: (t) => Object.assign({}, B, pose(t)) }, o);
  const OEIL = { k: ['ink', .1], p: ['ink', .1], w: ['fang', .92], v: ['fang', .45], a: ['gelee', .74], b: ['gelee', .55] }, REGARD = Object.assign({}, OEIL, { w: ['ink', .3], v: ['ink', .2], p: ['hot', .82, { emit: 1 }] });

  /* ==================== GELÉE DE SUIE ==================== */
  /* la botte, semelle au ciel : origine à la cheville, là où elle s'enfonce. dans : numéro du corps, pour la part vue au travers */
  function botte(P, T, dans) {
    const o = dans ? { only: [dans], relief: true, tex: (x, y, nx, ny, s) => (s < 1 ? -.3 : 0) } : {}, c = dans ? 'geleeBois' : 'leather'; P.use(T);
    P.begin().poly(spline([[-4, 8], [-3.7, 2], [-5.6, -1.4], [-10, -2.4], [-12, -4.6], [-11.2, -7], [5.4, -7.4], [5.8, -3], [4.8, 1.6], [5.4, 8]], true, 3), { bevel: 3, curve: .4 }).commit(c, o);
    if (!dans) {
      P.begin().poly([[-12.4, -6.6], [6.4, -7], [6.4, -9.8], [1.6, -9.8], [.8, -8.6], [-12, -8.4]], { bevel: 1.2 }).commit('boots', { bias: .06 });
      for (let i = 0; i < 6; i++) P.dot(-10.6 + i * 2.6, i > 4 ? -9.6 : -8.4, 'iron', .95);
      P.begin().poly([[-12.6, -6.6], [-12.2, -4], [-9, -2.6], [-8, -4.6], [-8.4, -6.8]], { bevel: 1.4 }).commit('iron', { edge: 1, bias: .06 });
      for (let i = 0; i < 3; i++) P.line(-5.4 + i * 1.6, -2.6 + i * 1.5, -3.2 + i * 1.6, -3.4 + i * 1.5, 'fang', .5);
    } else P.begin().poly([[-4.2, 7], [5.6, 7], [5.6, 10], [-4.2, 10]], { bevel: 1 }).commit('geleeBois', Object.assign({}, o, { bias: -.2 }));
    P.use(null);
  }

  /* contour du corps : u de −1 (devant) à 1, v de 0 (sol) à 1 (sommet) */
  const BORD = [[-1.02, 0], [-1.1, .1], [-.98, .2], [-1.06, .36], [-1.04, .52], [-.9, .66], [-.84, .82], [-.6, .95], [-.3, 1.02], [.2, 1.03], [.5, .93], [.76, .74], [.92, .5], [1, .3], [1.24, .16], [1.42, .05], [1.3, -.02], [.9, -.03], [.5, .02], [.1, -.03], [-.4, .02], [-.8, -.03]];
  const YEUX = {
    vexe: [['....aaa.', '..aabbba', 'aabkkkkk', 'kkkwwwwk', 'kppwwwwk', 'kppwwwvk', '.kpwwvk.', '..kkkk..'], ['aa...', 'bbaa.', 'kkkba', 'kwwkk', 'kpwwk', 'kpwvk', '.kkk.']],
    rond: [['.aakkaa.', '.kwwwwk.', 'kwwwwwwk', 'kwppwwwk', 'kwppwwvk', 'kwwwwwvk', '.kwwvvk.', '..kkkk..'], ['.kkk.', 'kwwwk', 'kpwwk', 'kpwwk', 'kwwvk', 'kwvvk', '.kkk.']],
    ferme: [['........', '........', 'kk....k.', '.kkkkk..', '..k..k..'], ['.....', '.....', 'k...k', '.kkk.', '.k...']],
    las: [['........', '........', 'kkkkkkkk', 'kbbbbbbk', 'kppwwwvk', '.kkkkkk.'], ['.....', '.....', 'kkkkk', 'kbbbk', 'kpwvk', '.kkk.']],
  };
  function gelee(P, p) {
    const h = 25 * p.s, w = 18.5 / Math.sqrt(max(.3, p.s)), X = p.x, Y = p.y, a = p.a, L = p.lean, O = p.bouche;
    const m = (u, v) => [X + u * w * (1 + (1 - p.s) * .35 * (1 - v)) + L * max(0, v) ** 1.5, Y - v * h];
    const ch = m(-.06, 1.01), T = p.botte ? xf(...p.botte) : xf(ch[0], min(ch[1], -9), -.1 + p.tilt + L * .02);
    for (const g of p.g) goutte(P, ...g);
    if (!p.botte) botte(P, T);
    const pts = BORD.map(([u, v], i) => m(u * (1 + p.rid * .045 * sin(a - i * 1.7)), v)), sol = P.oy + Y;
    const peau = (x, y, nx, ny, s) => (s < 1.25 ? .72 : s < 2.6 ? .56 : .42) - (sol - y < 4 ? .14 : 0), id = masse(P.begin(), spline(pts, true, 3), 7).commit('gelee', { tex: peau });
    const aplat = (t, f) => { f(P.begin(2)); P.commit('gelee', { only: [id], bias: t }); };
    // suie : dépôt au fond, volutes qui montent, grains en suspension
    aplat(.25, (q) => q.ball(...m(.05, .12), w * .74, h * .13).ball(...m(-.2 + .1 * sin(a), .22), w * .3, h * .16).ball(...m(.4, .24 + .04 * cos(a)), w * .24, h * .14));
    aplat(.1, (q) => q.ball(...m(.1, .08), w * .5, h * .07));
    if (h > 12) for (const [u, v, f] of [[.3, .5, 0], [.46, .62, 2], [.1, .4, 4], [.24, .7, 1]]) { const q = m(u + .06 * sin(a + f), v + .05 * cos(a + f)); P.dot(...q, 'gelee', .1, { on: true }); if (f < 2) P.dot(q[0] + 1, q[1], 'gelee', .1, { on: true }); }
    if (h > 10) P.begin().poly(spline([m(.84, .3), m(.86, .52), m(.66, .74), m(.62, .6), m(.7, .42), m(.66, .26)], true, 3), { bevel: 0 }).commit('gelee', { only: [id], bias: .6 }); // lumière qui a traversé
    if (!p.botte) botte(P, T, id);
    // reflets, et la coulure qui pend du bord de la botte
    P.begin().poly([m(-.8, .7), m(-.66, .86), m(-.44, .95), m(-.5, .86), m(-.66, .72)], { bevel: 0 }).commit('gelee', { only: [id], bias: .95 }); P.dot(...m(-.78, .6), 'gelee', .95);
    if (!p.botte) { const q = m(.28, .98), l = 3.5 + 1.6 * sin(a - 1); P.line(q[0], q[1], q[0] + .6, q[1] + l, 'gelee', .74); P.line(q[0] + 1, q[1] + 1, q[0] + 1.4, q[1] + l + 1, 'gelee', .6); P.dot(q[0] + .6, q[1] + l + 1, 'gelee', .95); }
    // bouche : une moue, ou un trou où ne reste qu'une dent
    const b = m(-.6, .25);
    if (O > .15) {
      const c = m(-.66, .28), rx = w * (.24 + .12 * O), ry = h * .1 + h * .17 * O; P.begin().ball(c[0], c[1], rx + 1.4, ry + 1.4).commit('gelee', { only: [id], bias: .74 }); P.begin().ball(c[0], c[1], rx, ry).commit('gelee', { only: [id], bias: .03 });
      P.begin().ball(c[0] + 1, c[1] + ry * .7, rx * .7, ry * .42).commit('maw', { only: [id], bias: -.08 }); P.stamp(['ww', 'wv', 'wv'], c[0] - 3, c[1] - ry + .6, OEIL); if (O > .6) P.stamp(['w', 'v'], c[0] + 3, c[1] - ry + 1.4, OEIL);
    } else if (h > 12) P.stamp(p.oeil === 'las' ? ['.kk.kk.', 'k..k..k'] : ['..kkkk..', '.k....k.', 'k......k', '..aaaa..'], b[0] - 4, b[1] - 1, OEIL);
    if (p.oeil) { const e1 = m(-.3, .56), e2 = m(-.8, .55), y = YEUX[p.oeil]; P.stamp(y[0], e1[0] - 4, e1[1] - 5, REGARD); P.stamp(y[1], e2[0] - 2, e2[1] - 4, REGARD); }
    if (p.botte) botte(P, T);
    return { eye: m(-.7, .58), mouth: m(-.9, .32), nose: m(-1, .4), chest: m(0, .5) };
  }

  const G0 = { x: 0, y: 0, s: 1, lean: 0, tilt: 0, rid: 1, a: 0, bouche: 0, oeil: 'vexe', g: [], botte: null };
  ACTORS.gelee = {
    pen: [180, 112, 96, 96], light: [-.5, -.7, .55], rim: [1, -1], draw: gelee,
    fight: { front: 22, hit: [16, 14], reach: 40, shadow: [52, 8, 2], chips: ['#86e0ae', '#1f6c6a'] },
    clips: {
      repos: clip(G0, 16, 11, { loop: true }, (t) => { const a = t * TAU; return { s: 1 + .055 * sin(a), a, tilt: .09 * sin(a - 1.3), lean: .8 * sin(a - .6), oeil: t > .8 && t < .92 ? 'las' : 'vexe' }; }),
      course: clip(G0, 14, 20, { loop: true }, (t) => { // un bond par boucle : elle s'écrase, s'étire, retombe
        const y = t > .22 && t < .8 ? -15 * sin((t - .22) / .58 * PI) : 0, d = (q) => { const u = (t - q + 1) % 1; return u > .22 && u < .8 ? -15 * sin((u - .22) / .58 * PI) : 0; };
        return { y, s: K(t, [[0, .66], [.1, .6, 'o'], [.26, 1.3, 'i2'], [.5, 1.02], [.76, 1.16], [.86, .72, 'i2'], [1, .66]]), a: t * TAU, rid: 1.6, lean: K(t, [[0, 2], [.26, -5, 'o'], [.6, 0], [.8, 4], [1, 2]]), tilt: K(t, [[0, .22], [.14, .28], [.34, .3, 'o'], [.62, -.22], [.86, -.1], [1, .22]]), g: [[25, d(.12) - 3, 2], [33, d(.2) - 2, 1]] };
      }),
      attaque: clip(G0, 24, 30, { hit: .42, next: 'repos' }, (t) => ({ // se ramasse, gueule ouverte, s'écrase sur sa proie
        x: K(t, [[0, 0], [.26, 8, 'o'], [.32, 7], [.44, -17, 'i2'], [.6, -15], [.8, -3], [1, 0]]), y: K(t, [[0, 0], [.28, 0], [.36, -11, 'o'], [.46, 0, 'i2'], [.68, 0], [.77, -4, 'o'], [.86, 0, 'i'], [1, 0]]),
        s: K(t, [[0, 1], [.24, .58, 'o'], [.29, .56], [.38, 1.42, 'i2'], [.44, 1.2], [.51, .5, 'i2'], [.62, .7], [.76, 1.14, 'o'], [.88, .92], [1, 1]]), lean: K(t, [[0, 0], [.26, 7, 'o'], [.4, -12, 'i2'], [.52, -4], [.7, 3], [1, 0]]), tilt: K(t, [[0, 0], [.26, -.18, 'o'], [.44, .5, 'i2'], [.56, -.42, 'i2'], [.72, .2], [.86, -.08], [1, 0]]),
        bouche: K(t, [[0, 0], [.24, .1], [.36, 1, 'o'], [.46, 1], [.51, 0, 'i2'], [1, 0]]), oeil: t > .47 && t < .62 ? 'ferme' : 'vexe', rid: K(t, [[0, 1], [.5, 1], [.56, 3, 'o'], [1, 1]]), a: t * TAU * 2, g: gerbe(t, .48, .8, -18, -4, [[-20, 9, 1.6], [-13, 14, 1], [20, 10, 1.6], [28, 7, 1], [6, 17, .5]]),
      })),
      touche: clip(G0, 10, 26, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.22, 8, 'o'], [.55, 5], [1, 0]]), s: K(t, [[0, 1], [.2, .72, 'o'], [.5, 1.16], [.75, .94], [1, 1]]), lean: K(t, [[0, 0], [.2, 9, 'o'], [.55, -4], [1, 0]]), tilt: K(t, [[0, 0], [.22, .5, 'o'], [.6, -.24], [1, 0]]), rid: 2.6, a: t * TAU * 2, oeil: t < .62 ? 'ferme' : 'vexe', bouche: K(t, [[0, 0], [.2, .4, 'o'], [.6, 0]]), g: gerbe(t, .02, .8, -14, -16, [[-12, 8, 1.6], [-18, 4, 1], [8, 18, 1]]) })),
      mort: clip(G0, 20, 24, { hold: true }, (t) => ({ // elle gonfle, éclate ; la botte saute, et retombe enfin à l'endroit
        x: K(t, [[0, 0], [.2, 5, 'o'], [1, 5]]), s: K(t, [[0, 1], [.1, .8, 'o'], [.26, 1.36, 'o'], [.44, .3, 'i2'], [.54, .4], [.64, .24], [.86, .26], [.9, .19], [1, .2]]), rid: K(t, [[0, 1], [.26, 3], [.5, 2], [1, .3]]), a: t * TAU * 2, tilt: K(t, [[0, 0], [.2, .3]]),
        oeil: t < .12 ? 'ferme' : t < .4 ? 'rond' : '', bouche: K(t, [[0, 0], [.2, .7, 'o'], [.38, .9], [.44, 0, 'i2']]), g: gerbe(t, .32, .74, 4, -14, [[-34, 12, 2], [-24, 22, 1.6], [-14, 8, 1], [30, 14, 2], [40, 9, 1], [16, 24, 1]]),
        botte: t < .3 ? null : [K(t, [[.3, 4], [.86, 7, 'l']]), K(t, [[.3, -30], [.52, -52, 'o'], [.84, -10, 'i'], [.9, -12.4, 'o'], [.96, -10.6, 'i']]), K(t, [[.3, .2], [.84, PI, 'l'], [.9, PI + .14], [1, PI]])],
      })),
      apparait: clip(G0, 18, 26, { next: 'repos' }, (t) => ({ s: K(t, [[0, .16], [.3, .22], [.56, 1.34, 'o'], [.72, .84], [.86, 1.07], [1, 1]]), tilt: K(t, [[0, 0], [.5, -.3], [.7, .24], [1, 0]]), rid: K(t, [[0, .4], [.5, 2.4], [1, 1]]), a: t * TAU, oeil: t < .4 ? '' : t < .6 ? 'ferme' : 'vexe', g: gerbe(t, .36, .86, 0, -8, [[-22, 14, 1.6], [24, 12, 1.6], [-12, 22, 1]]) })),
    },
  };

  /* ==================== RAT CHARBONNIER ==================== */
  const ROSE = 'scar';
  function rat(P, p) {
    P.base(xf(0, 0, 0, 1.12)); const R = xf(p.x, p.y, p.pitch), at = (x, y) => ap(R, x, y), e = p.ete; // ete : étirement du dos
    const han = at(9 + e, -9.4), sho = at(-5.4 - e * .6, -8.6), dos = at(3.4, -13.6 - p.bosse), hd = at(-13.6 - e + p.hx, -11.4 + p.hy);
    // queue : annelée, elle fouette avec un temps de retard
    const t = p.queue, tr = at(16 + e, -8), tc = chain(tr[0], tr[1], t[0], 25, 9, t[1], t[2], t[3], 3.2);
    P.begin(1); for (let i = 0; i < 9; i++) P.limb(tc[i][0], tc[i][1], 1.75 - i * .13, tc[i + 1][0], tc[i + 1][1], 1.62 - i * .13); P.commit(ROSE, { bias: -.3 }); for (let i = 1; i < 9; i += 2) P.dot(tc[i][0], tc[i][1], null, -.16);
    const pat = (ax, ay, f, r, arriere, loin) => {
      const kx = arriere ? 1 : -1, k = ik(ax, ay, f[0] + (arriere ? 2.4 : .8), f[1] - 1.8, arriere ? 5 : 4.4, arriere ? 5 : 4.4, kx), b = loin ? -.2 : 0; f = [k.ex - (arriere ? 2.4 : .8), k.ey + 1.8]; if (arriere) P.begin(2).ball(ax, ay, 5.4 * r, 5.2 * r).limb(ax, ay, 4.4 * r, k.x, k.y, 2.2).commit('ratPoil', { bias: b, edge: loin ? 2 : 1 });
      else P.begin(1).limb(ax, ay, 3.2, k.x, k.y, 1.9).commit('ratPoil', { bias: b, edge: loin ? 2 : 1 });
      P.begin().limb(k.x, k.y, 1.5, k.ex, k.ey, 1.1).commit(ROSE, { bias: b - .24 }); P.begin(1).limb(f[0] + (arriere ? 2.6 : 1), f[1] - 1.1, 1.1, f[0] - 2, f[1] - .9, 1).commit(ROSE, { bias: b - .14 }); for (let i = 0; i < 3; i++) P.dot(f[0] - 3.6 + i * 1.5, f[1] - .6 + (i & 1) * .3, 'fang', loin ? .3 : .8);
    };
    pat(han[0] - 3, han[1] + 1.6, p.bF, .8, true, true); pat(sho[0] - 2, sho[1] + 1.4, p.fF, 1, false, true);
    // tronc : croupe haute, taille creuse, garrot sec
    P.begin(3).ball(han[0], han[1], 8.2, 7.4).limb(dos[0], dos[1] + 5, 5.6, sho[0], sho[1], 5.2).ball(sho[0], sho[1], 5.8, 5.4).limb(sho[0] - 1, sho[1] - .6, 4.6, hd[0] + 1, hd[1] + .6, 3.6).commit('ratPoil', { shadow: [0, 1, .16] });
    // poil hérissé, en paquets de tailles inégales
    for (const [x, y, l, s] of [[15, -13, 6, 4.4], [10.4, -15.8, 5, 4], [6.4, -16.6, 7.6, 4.8], [1.8, -16.4, 5, 4], [-2, -14.8, 7, 4.6], [-6, -13.6, 5, 3.8]]) { const q = at(x + e * x / 14, y - p.bosse * (1 - abs(x - 3) / 14)), a = -.62 - p.poil * .55 + p.pitch; P.begin().lock(q[0] - 1, q[1] + 2.4, cos(a) * l * (.8 + .4 * p.poil), sin(a) * l * (.8 + .4 * p.poil), s, .8).commit(x < 0 && p.feu > .3 ? 'ratChaud' : 'ratPoil', { edge: 1, bias: x < 0 ? -.08 : .05 }); }
    for (const [x, y] of [[8, -8], [5, -5.6], [11.4, -5.4], [-3, -6.6]]) { const q = at(x, y); P.line(q[0], q[1], q[0] + 2.4, q[1] + 1.4, null, -.16); } // mèches de flanc
    pat(han[0] + .8, han[1] + 1.4, p.bN, 1, true, false); pat(sho[0] + .8, sho[1] + 1.6, p.fN, 1, false, false);
    const lum = teteRat(P, p, hd); P.base(xf());
    const s = (q) => [q[0] * 1.12, q[1] * 1.12]; return Object.assign({ eye: s([hd[0] - 3, hd[1] - 1]), mouth: s([hd[0] - 7, hd[1] + 3]), nose: s([hd[0] - 11, hd[1] + 1]), chest: s(sho) }, lum);
  }
  function teteRat(P, p, hd) {
    const F = p.tour ? -1 : 1, T = mul(xf(hd[0] + (p.tour ? 2 : 0), hd[1], p.tete * F), [F * 1.2, 0, 0, 1.2, 0, 0]), J = p.gueule, H = p.oreille; P.use(T);
    const oreille = (x, y, r, a, b) => { P.begin(1).ball(x + cos(a) * r, y + sin(a) * r, r * 1.06, r * .84, a).limb(x, y, r * .4, x + cos(a) * r, y + sin(a) * r, r * .6).commit('ratPoil', { bias: b }); P.begin().ball(x + cos(a) * r - .3, y + sin(a) * r + .2, r * .66, r * .5, a).commit(ROSE, { edge: 0, bias: b - .16 }); };
    oreille(-.6, -2.4, 3, -1.9 + H * .9, -.1);
    if (J > .1) { P.begin().poly([[1, 1.6], [-8, 2.2], [-6.4, 3.4 + J * 4], [-1, 4 + J * 1.6]], { bevel: 1 }).commit('maw', { bias: -.14 }); P.use(mul(T, xf(0, 2.2, -J * .7))); P.begin(1).limb(0, .4, 2, -6, .6, 1).commit('ratPoil', { bias: -.04 }); P.stamp(['w', 'w'], -6.4, -1.6, OEIL); P.use(T); }
    const c = P.begin(1.6).ball(0, -.2, 4.9, 4.3).limb(-2.4, .6, 3.3, -9.6, 1.9, 1.3).commit('ratPoil', { shadow: [0, 1, .2], edge: 1 });
    P.stamp(['ww', 'wv', 'vv'], F > 0 ? -9.4 : -8.6, 2.6, OEIL); // incisives
    oreille(2.2, -2.6, 3.5, -1.1 + H, .04); P.dot(3.6 + H, -7.6 + H * 2, null, -.5);
    // le poil que la bougie éclaire
    P.use(null); if (p.feu > .2) { const fx = P.ox + (hd[0]) * 1.12, fy = P.oy + (hd[1] - 14) * 1.12; P.use(T).begin().poly([[-13, .8], [-8, .7], [-5.4, -.6], [-1, 0], [2.4, -1.2], [6, -7], [-6, -7]], { bevel: 0 }).commit('ratChaud', { only: [c], tex: (x, y, nx, ny) => { const dx = fx - x, dy = fy - y, d = hypot(dx, dy); return -.02 + p.feu * .42 * max(0, (nx * dx + ny * dy) / d + .2) * max(0, 1.5 - d / 17); } }); } P.use(T);
    if (!p.tour) P.begin(1).lock(3, 1.6, 5, 2.6, 3.6, .6).commit('ratPoil', { edge: 1, bias: .07 });
    P.stamp(['nn', 'nm'], -11.2, .2, { n: ['scar', .8], m: ['scar', .4] }); // truffe
    for (const y of [1.6, 2.8]) { P.dot(-7.4, y, 'ink', .1); P.line(-6, y + .6, -3.4, y + 1.6 + p.nez, 'ratPoil', .62); } // moustaches
    if (p.oeil === 'ferme') P.path([[-5, -2.2], [-3.4, -1], [-5, .2]], 'eyeA', .5); else { P.stamp(p.oeil === 'rond' ? ['kkkk', 'kwak', 'kaak', 'kkkk'] : ['kkk..', 'kaakk', 'kwaak', '.kkk.'], -5.2, -2.4, { k: ['ink', .1], a: ['eyeA', .5], w: ['eyeA', .97] }, { flip: F < 0 }); }
    // la bougie : collée au front dans sa propre cire, une coulure lui barre le sourcil
    const B = mul(T, xf(-.4, -3.8, -.1 + p.bougie)); P.use(T); P.begin(1).ball(-.4, -3.9, 2.7, 1.1).limb(-2.6, -3.6, .7, -3, -2.6, .6).limb(1.2, -3.6, .8, 1.5, -.8, .8).commit('fang', { bias: -.16 });
    P.use(B); P.begin().poly([[-1.5, 0], [-1.4, -5], [1.4, -5.4], [1.5, 0]], { bevel: 1.4 }).commit('fang', { edge: 1, bias: -.1 }); P.line(-1.1, -4.8, -1.1, -2, 'fang', .96); P.line(1.2, -3.6, 1.2, -1, 'fang', .3); P.dot(0, -6, 'ink', .1);
    const m = ap(B, 0, -5.8), k = p.feu; P.use(null);
    if (k > .05) { P.begin().lock(m[0], m[1] + 1, p.vent[0], p.vent[1] * k, 4.2 * (.6 + .4 * k), p.vent[2]).commit('hot', { glow: .5, edge: 0 }); P.begin().lock(m[0], m[1] + .8, p.vent[0] * .5, p.vent[1] * .55 * k, 2.4, 0).commit('hot', { glow: .9, edge: 0 }); }
    for (const [x, y, v] of p.fumee) P.stamp(v > .5 ? ['.a', 'ab'] : ['a'], m[0] + x, m[1] + y, { a: ['charlight', .5], b: ['charlight', .34] });
    return k > .1 ? { light: [m[0] * 1.12, m[1] * 1.12 - 3, '#ffb35a', 26, .55 * k] } : {};
  }

  const R0 = { x: 0, y: 0, pitch: 0, ete: 0, bosse: 0, hx: 0, hy: 0, tete: 0, tour: 0, gueule: 0, oreille: 0, nez: 0, oeil: '', poil: .3, bougie: 0, feu: 1, vent: [.6, -7.4, 0], fumee: [], fN: [-6, 0], fF: [-11.4, -.5], bN: [11, 0], bF: [5, -.5], queue: [.1, -.5, .3, 0] };
  const vif = (t, a, b) => (t > a && t < b ? 1 : 0), flamme = (a, dx = 0) => [dx + .9 * sin(a * 3), -7.2 - .9 * cos(a * 5), .9 * sin(a * 2 + 1)];
  ACTORS.rat = {
    pen: [156, 92, 80, 76], light: [-.45, -.75, .5], rim: [1, -1], draw: rat,
    fight: { front: 26, hit: [16, 12], reach: 34, shadow: [48, 7, 2], chips: ['#505678', '#ffb35a'] },
    clips: {
      repos: clip(R0, 28, 15, { loop: true }, (t) => { // se hausse, une patte en l'air, renifle à petits coups ; se retourne d'un bloc ; revient
        const a = t * TAU, r = vif(t, .57, .86), h = K(t, [[0, 0], [.06, -.2], [.14, 1, 'o'], [.44, 1], [.52, 0], [1, 0]]), s = vif(t, .14, .46) * sin(t * TAU * 9), d = K(t, [[0, 0], [.5, 0], [.57, 1, 'i2'], [.63, 0, 'o'], [.81, 0], [.86, 1, 'i2'], [.93, 0, 'o'], [1, 0]]);
        return { tour: r, x: .8 * h, y: .3 + .35 * sin(a * 2), pitch: .2 * h + .05 * r, hy: -2.4 * h + s * .7 + d * 3 - 4.6 * r, hx: -s * .5, tete: .2 * h + s * .07 + .1 * r, nez: s, oreille: r ? -.25 : .3 * h + s * .1, bougie: -.18 * d + .06 * sin(a * 2) - s * .04, vent: flamme(a, d * 4 * (t < .7 ? -1 : 1) - s), poil: .3 + .5 * r, fN: [-6 - 4 * h, -6.4 * h - abs(s)], fF: [-11.4 + 2 * h, -.5], queue: [.1 + .14 * sin(a) - .5 * r, -.5 - .4 * r, .3 + .2 * r, a], bosse: .5 * sin(a * 2 - .5) + 1.4 * d };
      }),
      course: clip(R0, 10, 22, { loop: true }, (t) => { // galop rasant : le dos se ramasse et se détend
        const a = t * TAU, f = (c, q, l, h) => [c - cos(a + q) * l, -max(0, sin(a + q)) * h]; return { y: -1.4 - 2.2 * sin(a + .5), pitch: .1 * sin(a), ete: 2.6 * sin(a), bosse: -2.4 * sin(a), hy: 1.4 - .8 * sin(a - .6), hx: -1, tete: -.06 + .08 * sin(a - .5), oreille: .8, poil: .1, fN: f(-9, .2, 9, 6), fF: f(-11, .9, 9, 6), bN: f(10, PI + .4, 9, 5), bF: f(7, PI + 1, 9, 5), queue: [-.16 + .2 * sin(a - .7), -.1, .3, a], bougie: .22 + .05 * sin(a), vent: [5.6 + sin(a), -4.4 - cos(a * 2), -1.4], gueule: .2 };
      }),
      attaque: clip(R0, 24, 32, { hit: .42, next: 'repos' }, (t) => ({ // tapi, croupe qui frétille, puis une flèche
        x: K(t, [[0, 0], [.24, 7, 'o'], [.3, 7.4], [.42, -15, 'i2'], [.54, -17], [.7, -8], [.84, -2], [1, 0]]) + (t > .12 && t < .28 ? sin(t * 90) * .7 : 0), y: K(t, [[0, .3], [.24, 2.8, 'o'], [.3, 2.8], [.38, -13, 'o'], [.46, -9], [.56, 1.6, 'i2'], [.7, -4, 'o'], [.82, 1, 'i'], [1, .3]]),
        pitch: K(t, [[0, 0], [.24, -.12, 'o'], [.36, .4, 'o'], [.46, -.1, 'i2'], [.56, -.14], [.72, .08], [1, 0]]), ete: K(t, [[0, 0], [.26, -2.4, 'o'], [.4, 4.6, 'i2'], [.56, -1], [1, 0]]), bosse: K(t, [[0, 0], [.26, 1.6], [.4, -1.6], [.56, 2], [1, 0]]), hy: K(t, [[0, 0], [.26, 2.4], [.38, -1], [.5, 1.6], [1, 0]]), tete: K(t, [[0, 0], [.26, .1], [.38, .34, 'o'], [.46, -.34, 'i2'], [.6, -.1], [1, 0]]),
        gueule: K(t, [[0, 0], [.2, .1], [.36, 1.2, 'o'], [.41, 1.2], [.45, .05, 'i2'], [.54, .1], [.6, .6], [.7, .1], [1, 0]]), oreille: K(t, [[0, 0], [.2, .9, 'o'], [.7, .8], [1, 0]]), poil: K(t, [[0, .3], [.24, 1.2, 'o'], [.6, .8], [1, .3]]),
        fN: K(t, [[0, R0.fN], [.26, [-7, 0]], [.38, [-23, -15], 'o'], [.46, [-24, -10]], [.56, [-20, 0], 'i2'], [.68, [-19, -4]], [.82, [-9, 0]], [1, R0.fN]]), fF: K(t, [[0, R0.fF], [.26, [-11, -.5]], [.38, [-26, -12], 'o'], [.46, [-27, -8]], [.56, [-25, -.5], 'i2'], [.7, [-20, -5]], [.82, [-13, -.5]], [1, R0.fF]]),
        bN: K(t, [[0, R0.bN], [.3, [15, 0]], [.4, [17, -5], 'o'], [.48, [10, -9]], [.57, [-1, 0], 'i2'], [.7, [5, -4]], [.82, [10, 0]], [1, R0.bN]]), bF: K(t, [[0, R0.bF], [.3, [9, -.5]], [.4, [13, -3], 'o'], [.48, [5, -8]], [.57, [-6, -.5], 'i2'], [.7, [0, -4]], [.82, [4, -.5]], [1, R0.bF]]),
        queue: [K(t, [[0, .1], [.24, -.9, 'o'], [.34, -.7], [.46, .5, 'i2'], [.62, -.6], [1, .1]]), K(t, [[0, -.5], [.26, -1.2], [.46, .2], [.62, -.9], [1, -.5]]), .3, t * TAU * 2], bougie: K(t, [[0, 0], [.26, -.12], [.42, .3], [.56, -.26, 'i2'], [.7, .1], [1, 0]]),
        vent: K(t, [[0, [.6, -7.4, 0]], [.24, [-2.4, -6.6, .6]], [.36, [6.8, -4, -1.6], 'i2'], [.5, [7, -3, -1.6]], [.62, [-4, -7, 1]], [.8, [1.6, -8, 0]], [1, [.6, -7.4, 0]]]),
      })),
      touche: clip(R0, 10, 26, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.24, 9, 'o'], [.6, 6], [1, 0]]), y: K(t, [[0, .3], [.2, -5, 'o'], [.5, 1, 'i'], [1, .3]]), pitch: K(t, [[0, 0], [.2, .3, 'o'], [.55, -.04], [1, 0]]), bosse: K(t, [[0, 0], [.24, 3, 'o'], [1, 0]]), tete: K(t, [[0, 0], [.2, .6, 'o'], [.6, -.1], [1, 0]]), gueule: K(t, [[0, 0], [.14, 1, 'o'], [.6, .1], [1, 0]]), oreille: K(t, [[0, 0], [.2, 1.1, 'o'], [1, 0]]), oeil: t < .55 ? 'ferme' : '', poil: 1.2, fN: K(t, [[0, R0.fN], [.24, [-4, -6], 'o'], [.5, [1, 0], 'i'], [1, R0.fN]]), fF: K(t, [[0, R0.fF], [.24, [-9, -8], 'o'], [.5, [-5, -.5], 'i'], [1, R0.fF]]), queue: [K(t, [[0, .1], [.24, -1, 'o'], [1, .1]]), -.6, .5, t * TAU], bougie: K(t, [[0, 0], [.2, .5, 'o'], [.55, -.3], [1, 0]]), feu: K(t, [[0, 1], [.2, .4, 'o'], [.7, 1.1], [1, 1]]), vent: K(t, [[0, [.6, -7.4, 0]], [.24, [-6, -5, 1.4], 'o'], [.6, [3, -8, 0]], [1, [.6, -7.4, 0]]]) })),
      mort: clip(R0, 18, 22, { hold: true }, (t) => { // bond, chute sur le flanc ; la bougie s'éteint la dernière, un filet de fumée
        const u = K(t, [[0, 0], [.56, 1, 'i'], [1, 1]]); return { x: K(t, [[0, 0], [.3, 8, 'o'], [1, 10]]), y: K(t, [[0, .3], [.22, -10, 'o'], [.52, 2.8, 'i2'], [.62, 1.2, 'o'], [.72, 3, 'i'], [1, 3]]), pitch: K(t, [[0, 0], [.24, .5, 'o'], [.54, -.08, 'i2'], [1, -.04]]), ete: K(t, [[0, 0], [.54, 2], [1, 2.6]]), hy: K(t, [[0, 0], [.5, 1], [.6, 2, 'i2'], [1, 2.2]]), hx: -u * 2, tete: K(t, [[0, 0], [.22, .7, 'o'], [.58, -.2, 'i2'], [1, -.1]]), gueule: K(t, [[0, 0], [.16, 1.1, 'o'], [.6, .35], [1, .3]]), oreille: K(t, [[0, 0], [.2, 1], [.7, 1.3]]), oeil: t < .3 ? 'rond' : 'ferme', poil: K(t, [[0, .8], [.6, 0]]), bosse: K(t, [[0, 0], [.6, -2]]),
          fN: K(t, [[0, R0.fN], [.24, [-6, -12], 'o'], [.56, [-14, -.4], 'i2'], [1, [-15, 0]]]), fF: K(t, [[0, R0.fF], [.24, [-12, -14], 'o'], [.56, [-21, -.5], 'i2'], [1, [-22, -.5]]]), bN: K(t, [[0, R0.bN], [.24, [17, -8], 'o'], [.56, [21, 0], 'i2'], [1, [22, 0]]]), bF: K(t, [[0, R0.bF], [.24, [12, -8], 'o'], [.56, [13, -.5], 'i2'], [1, [14, -.5]]]),
          queue: [K(t, [[0, .1], [.24, -1.1, 'o'], [.6, .1, 'i2'], [.72, -.1], [1, .06]]), K(t, [[0, -.5], [.6, 0], [1, .1]]), .3 * (1 - u) + .12, t * 6], bougie: K(t, [[0, 0], [.24, .4], [.56, -.3, 'i2'], [.7, .06], [1, 0]]), feu: K(t, [[0, 1], [.5, .8], [.62, .34, 'i2'], [.74, .5], [.8, 0]]), vent: K(t, [[0, [.6, -7.4, 0]], [.24, [-3, -8, 1]], [.5, [3, -8, 0]], [1, [0, -6, 0]]]), fumee: t < .78 ? [] : [[sin(t * 20), -4 - (t - .78) * 20, 1], [1 + sin(t * 20 + 2) * 1.4, -9 - (t - .78) * 26, .3]] };
      }),
      apparait: clip(R0, 16, 24, { next: 'repos' }, (t) => ({ x: K(t, [[0, 12], [.5, -2, 'o'], [1, 0]]), y: K(t, [[0, 0], [.3, -9, 'o'], [.55, 2, 'i2'], [.8, .3]]), pitch: K(t, [[0, .3], [.5, -.1], [1, 0]]), gueule: K(t, [[0, .8], [.7, .8], [1, 0]]), oreille: K(t, [[0, 1], [.7, .6], [1, 0]]), feu: K(t, [[0, .3], [.6, 1.3], [1, 1]]), poil: K(t, [[0, 1.2], [1, .3]]), fN: K(t, [[0, [-10, -8]], [.55, [-9, 0], 'i'], [1, R0.fN]]), fF: K(t, [[0, [-16, -10]], [.55, [-15, -.5], 'i'], [1, R0.fF]]), queue: [K(t, [[0, -.8], [1, .1]]), -.5, .3, t * TAU] })),
    },
  };

  /* ==================== CELLE QUI A MANGÉ LA CARRIÈRE ==================== */
  /* Une forme = son contour (23 points, du pied avant au pied arrière puis dessous), la place de ce qu'elle a avalé [x, y, angle], ses yeux, sa gueule.
     Tout est mis à plat pour que K passe d'une forme à l'autre ; ce qui flotte lit la même courbe avec un temps de retard. */
  const NC = 23, OBJ = { wagon: 0, rails: 1, potence: 2, c1: 3, c2: 4, c3: 5, bloc: 6, noyau: 7 }, NO = 8, iY = 2 * NC + 3 * NO, plat = (c, o, yeux, g) => [...c.flat(), ...o.flat(), ...yeux, ...g.flat()];
  const DEBOUT = plat(
    [[-58, 0], [-66, -8], [-61, -18], [-64, -32], [-58, -46], [-62, -58], [-58, -74], [-46, -90], [-28, -101], [-8, -106], [12, -102], [26, -90], [42, -82], [54, -64], [57, -44], [64, -26], [78, -13], [86, -2], [70, 2], [40, 0], [10, 3], [-20, 0], [-42, 3]],
    [[36, -7, -.24], [50, -50, -.62], [28, -58, .16], [0, -84, -.3], [46, -58, .7], [2, -10, 2.6], [-22, -103, .2], [20, -46, 0]], [-34, -78, 0], [[-61, -40], [-32, -60], [-1, -36], [-32, -13]]);
  const VAGUE = plat( // dressée : un col qui s'enroule au-dessus de sa proie
    [[-34, 0], [-42, -8], [-34, -18], [-30, -32], [-28, -46], [-46, -60], [-68, -78], [-76, -98], [-66, -122], [-42, -138], [-10, -142], [16, -130], [36, -108], [45, -82], [48, -56], [55, -32], [66, -14], [74, -2], [60, 2], [36, 0], [12, 3], [-10, 0], [-24, 3]],
    [[28, -14, .3], [40, -66, -1], [16, -84, .5], [-18, -122, -.6], [30, -92, 1.1], [6, -34, 2.2], [-30, -139, -.1], [14, -62, 0]], [-44, -119, -.1], [[-64, -92], [-36, -104], [-8, -66], [-28, -48]]);
  const ABATTUE = plat( // l'instant où elle s'écrase
    [[-96, 0], [-108, -6], [-106, -17], [-98, -27], [-88, -33], [-80, -41], [-66, -47], [-48, -50], [-28, -52], [-6, -54], [14, -53], [32, -49], [46, -43], [58, -36], [66, -28], [75, -18], [86, -9], [92, -2], [74, 2], [42, 0], [10, 3], [-30, 0], [-66, 3]],
    [[24, -4, .16], [56, -26, -.2], [16, -28, .8], [-34, -38, -1], [38, -34, .3], [-2, -10, 2.9], [-58, -34, 0], [2, -26, 0]], [-66, -37, -.12], [[-104, -9], [-80, -25], [-42, -12], [-74, -3]]);
  const FLAQUE = plat( // affalée : le noyau affleure
    [[-78, 0], [-88, -4], [-86, -10], [-74, -15], [-64, -21], [-54, -27], [-42, -29], [-30, -27], [-20, -22], [-10, -18], [6, -18], [20, -23], [36, -26], [52, -22], [66, -15], [78, -9], [90, -5], [97, -1], [78, 2], [42, 0], [8, 3], [-28, 0], [-54, 3]],
    [[48, -3, .34], [72, -10, -.1], [30, -17, .5], [-72, -9, -.4], [76, -6, .5], [26, -20, -.2], [-22, -8, .2], [-2, -26, 0]], [-45, -23, 0], [[-80, -8], [-58, -18], [-30, -8], [-56, -1]]);
  const VIDEE = plat( // il ne reste qu'une peau, et tout ce qu'elle a rendu
    [[-86, 0], [-97, -2], [-94, -5], [-82, -6], [-70, -7], [-58, -8], [-44, -8], [-30, -7], [-18, -7], [-6, -7], [8, -8], [22, -8], [38, -9], [54, -8], [68, -6], [82, -5], [96, -3], [104, -1], [84, 2], [44, 0], [8, 2], [-30, 0], [-58, 2]],
    [[34, -1, 0], [76, -8, 0], [62, -14, .12], [-62, -5, -.12], [30, -25, .1], [2, -18, -.3], [-34, -5, .1], [-4, -8, 0]], [-52, -5, 0], [[-70, -3], [-58, -5], [-44, -3], [-58, -2]]);
  /* étire, penche, déplace une forme entière */
  const mue = (F, sx = 1, sy = 1, dx = 0, pli = 0) => F.map((v, i) => { if (i >= 2 * NC && i < iY + 3) { const j = (i - 2 * NC) % 3; if (j === 2) return v; return j ? v * sy : v * sx + dx + pli * (-F[i + 1] / 100) ** 1.5; } const y = i < iY ? i & 1 : (i - iY - 3) & 1; return y ? v * sy : v * sx + dx + pli * max(0, -F[i + 1] / 100) ** 1.5; });

  /* ce qu'elle a avalé. M : les matières (vraies, ou vues au travers) ; o : options de pose */
  const VRAI = { fer: 'iron', rouille: 'rust', bois: 'wood', or: 'gold', pierre: 'grandePierre' }, NOYE = { fer: 'geleeFer', rouille: 'geleeFer', bois: 'geleeBois', or: 'geleeBois', pierre: 'geleeFer' };
  const choses = {
    rails(P, M, o) {
      const l = [[-30, 5], [-16, 6], [0, 3], [14, -5], [24, -17], [26, -30]], b = [[-27, -3], [-14, -2], [-2, -5], [8, -12], [15, -21], [16, -31]];
      for (let i = 0; i < 4; i++) { const a = l[i], c = b[i]; P.begin().limb(a[0] + 4, a[1] + 1.6, 1.7, c[0] + 4, c[1] - 1.6, 1.7).commit(M.bois, o(.04)); }
      for (const q of [b, l]) { const s = spline(q, false, 3); P.begin(); for (let i = 1; i < s.length; i++) P.limb(s[i - 1][0], s[i - 1][1], 1.25, s[i][0], s[i][1], 1.25); P.commit(M.fer, o(.12)); }
    },
    potence(P, M, o, p) {
      P.begin().poly([[-2.4, 14], [-2, -62], [2.4, -62], [2.6, 14]], { bevel: 1.6 }).commit(M.bois, o(0)); P.begin().limb(1, -38, 1.5, -17, -56, 1.4).commit(M.bois, o(-.04)); P.begin().poly([[-31, -60.4], [6, -63.4], [6, -59], [-31, -56.6]], { bevel: 1.4 }).commit(M.bois, o(.08));
      P.begin().poly([[-3.4, -64.6], [3.6, -64.6], [3.6, -57], [-3.4, -57]], { bevel: 1 }).commit(M.fer, o(0));
      const c = chain(-28, -57, PI / 2 + p.crochet, 17, 6, 0, .16, p.a, 1.2); for (let i = 0; i < 6; i++) P.dot(c[i][0], c[i][1], M.fer, i & 1 ? .4 : .85, o(0)); const q = c[6]; P.line(c[4][0], c[4][1], q[0], q[1], M.fer, .7, o(0));
      P.begin().limb(q[0], q[1], 1.2, q[0] - .4, q[1] + 3.6, 1.2).limb(q[0] - .4, q[1] + 3.6, 1.2, q[0] - 3.4, q[1] + 3.8, 1).commit(M.fer, o(.14));
    },
    wagon(P, M, o) {
      P.begin().ball(-9, -3.4, 4.2, 4.2).commit(M.fer, o(-.1)); P.begin().ball(9, -3.4, 4.2, 4.2).commit(M.fer, o(-.1)); for (const x of [-9, 9]) { P.dot(x, -3.8, M.fer, .9, o(0)); P.dot(x - 1, -3.8, M.fer, .9, o(0)); }
      for (const [x, y, w, h, a] of [[-9, -23, 5, 4, -.2], [0, -25.4, 6, 5, .24], [9, -23, 5, 3.6, .1]]) { const T = P.T; P.T = mul(T, xf(x, y, a)); P.begin().poly([[-w, -h], [w, -h + 1], [w, h], [-w, h]], { bevel: 1.8 }).commit(M.pierre, o(-.08)); P.T = T; }
      const c = P.begin().poly([[-18, -21.4], [18, -21.4], [13, -5.6], [-13, -5.6]], { bevel: 2.2, curve: .3 }).commit(M.rouille, o(0));
      P.begin().poly([[-19.4, -23], [19.4, -23], [19, -19.6], [-19, -19.6]], { bevel: 1.2 }).commit(M.fer, o(.1)); for (const x of [-8, 0, 8]) P.line(x, -19, x * .78, -7, null, -.2, o(0)); for (const x of [-15, -11, -4, 4, 11, 15]) P.dot(x, -21.4, M.fer, .95, o(0)); return c;
    },
    casque(P, M, o) {
      P.begin().poly([[-6.4, 0], [-6, -4], [-3, -7.4], [2, -7.8], [5.6, -4.6], [6.4, 0]], { bevel: 3.4, curve: .3 }).commit(M.or, o(0)); P.begin().poly([[-9, -.8], [8, -.8], [7.6, 1.4], [-9, 1.4]], { bevel: 1 }).commit(M.or, o(-.14));
      P.begin().ball(-5.6, -3.6, 2, 2).commit(M.fer, o(.1)); P.dot(-6.4, -4.4, 'fang', o(0).only ? .3 : .95, o(0)); P.line(-1, -7, 0, -2, null, .12, o(0));
    },
    bloc(P, M, o) { P.begin().poly([[-8, -6], [7, -7], [8, 5], [-7, 6]], { bevel: 2 }).commit(M.pierre, o(0)); P.line(-4, -3, 3, 1, null, -.14, o(0)); },
  };
  const LISTE = [['potence', 'potence'], ['rails', 'rails'], ['wagon', 'wagon'], ['c1', 'casque'], ['c2', 'casque'], ['c3', 'casque'], ['bloc', 'bloc']];
  const GRANDS = {
    vexe: [['..............aaaa.', '..........aaaaabbba', '......aaaaabbbbbkkk', '..aaaaabbbbbkkkkwwk', 'aaabbbbbkkkkwwwwwwk', '.abbkkkkwwwwwwwwwwk', '..kkwwpppwwwwwwwwvk', '..kwwwpppwwwwwwwwvk', '..kwwwpppwwwwwwwvk.', '...kwwwpwwwwwwwvvk.', '....kkwwwwwwvvvkk..', '......kkkkkkkkk....'],
      ['aaa.........', 'abbbaaa.....', 'kkkbbbbaaa..', 'kwwkkkbbbbaa', 'kwwwwwkkkbba', 'kwppwwwwwkkk', 'kwppwwwwwwvk', 'kwppwwwwwwvk', '.kwpwwwwwvk.', '..kwwwwvvk..', '...kkkkkk...']],
    ferme: [['..................a', '..............aaakk', '.........aaakkkkkkk', '....aaakkkkkkkkaa..', '.aakkkkkkkaaa......', '.kkkkkkaa..........', '..aakkkkkkkaa......', '.....aaakkkkkkkkk..', '.........aaaaaa....'],
      ['a...........', 'kkaaa.......', 'kkkkkkaaa...', '.aakkkkkkkaa', '....aakkkkkk', '..aakkkkkkaa', 'kkkkkkaaa...', '.aaaa.......']],
    sonne: [['.....kkkkkkkkk.....', '...kkwwwwwwwwwkk...', '..kwwwwwwwwwwwwwk..', '..kwwwwwwwwwpppwk..', '.kwwwwwwwwwwpppwvk.', '.kwwwwwwwwwwwpwwvk.', '..kwwwwwwwwwwwwvk..', '..kkwwwwwwwwwvvkk..', '..bbkkwwwwvvvkkbb..', '....bbkkkkkkkbb....'],
      ['...kkkkkk...', '..kwwwwwwk..', '.kwwwwwwwwk.', 'kwwwwwwwwwvk', 'kwppwwwwwwvk', 'kwppwwwwwvk.', '.kwpwwwwvvk.', '..kkwwvvkk..', '...bkkkkb...']],
    fou: [['.....aakkkkkkkaaa..', '...aakkwwwwwwwkkaa.', '..akkwwwwwwwwwwwkka', '..kkwwwwwwwwwwwwwk.', '.kkwwwwwwwwwwwwwwvk', '.kwwwwppwwwwwwwwwvk', '.kwwwwppwwwwwwwwwvk', '.kwwwwwwwwwwwwwwvvk', '..kwwwwwwwwwwwwwvk.', '..kkwwwwwwwwwvvvkk.', '....kkkwwwvvvkkk...', '.......kkkkkk......'],
      ['..aakkkkkaa.', '.akkwwwwwkka', '.kwwwwwwwwwk', 'kwwwwwwwwwwk', 'kwwppwwwwwvk', 'kwwppwwwwwvk', 'kwwwwwwwwwvk', '.kwwwwwwwvk.', '..kkwwvvkk..', '....kkkk....']],
  };

  function grande(P, p) {
    const F = p.f, O = p.o, a = p.a, c = [], ob = (n) => { const i = 2 * NC + 3 * n; return [O[i], O[i + 1], O[i + 2]]; };
    const haut = max(0, min(1, -F[19] / 60)); // 0 : flaque, 1 : debout
    for (let i = 0; i < NC; i++) { const q = (i + 1) % NC * 2, r = (i + NC - 1) % NC * 2, dx = F[q] - F[r], dy = F[q + 1] - F[r + 1], L = hypot(dx, dy) || 1, k = i > 17 || i === 0 ? 0 : p.rid * (.4 + .6 * haut) * 1.5 * sin(a - i * 1.35); c.push([F[2 * i] + dy / L * k, F[2 * i + 1] - dx / L * k]); }
    // chaque chose flotte à son rythme
    const flot = (n) => { const v = ob(n), k = p.flot * (n === OBJ.noyau ? .5 : 1), s = p.saut && p.saut[n] ? p.saut[n] : [0, 0, 0]; return xf(v[0] + 1.8 * k * sin(a + n * 1.9) + s[0], v[1] + 2.2 * k * cos(a + n * 2.3) + s[1], v[2] + .1 * k * sin(a + n * 1.3 + .6) + s[2]); };
    const pose = (M, o) => { for (const [n, f] of LISTE) { if (p.bras && n === 'bloc') continue; P.use(flot(OBJ[n])); choses[f](P, M, o, p); } P.use(null); };
    for (const g of p.g) goutte(P, ...g);
    for (const [x, k, h, cote] of p.lames) { // couronne d'éclaboussure : des langues épaisses, puis des gouttes
      P.begin(4); for (let i = 0; i < 4; i++) { const e = -.42 - i * .3, l = h * [.6, .86, .66, .9][i], X = x + cote * (i * 9 - 8 * k), dx = -cote * cos(e) * l, dy = sin(e) * l; P.limb(X, 0, 6 * (1 - .4 * k), X + dx * .6, dy * .74, 3.4 * (1 - .5 * k)).limb(X + dx * .6, dy * .74, 3.4 * (1 - .5 * k), X + dx, dy, 2.6).ball(X + dx, dy, 3.8 - 1.4 * k, 3.8 - 1.4 * k); }
      P.commit('gelee', { tex: (a, b, nx, ny, s) => (s < 1.2 ? .76 : s < 2.4 ? .58 : .42) }); if (k > .25) for (let i = 0; i < 4; i++) { const e = -.42 - i * .3, l = h * (1.05 + .3 * k); goutte(P, x + cote * i * 9 - cote * cos(e) * l, sin(e) * l * (i & 1 ? .8 : 1), i & 1 ? 1 : 1.6); }
    }
    if (!p.rendu) pose(VRAI, (b) => ({ bias: b }));
    // --- la peau : claire au bord, sombre au cœur
    const N = ob(OBJ.noyau), bat = p.bat, nx0 = P.ox + N[0], ny0 = P.oy + N[1], sol = P.oy - 3;
    const peau = (x, y, nx, ny, s) => { const d = hypot(x - nx0, (y - ny0) * 1.1) - 3 * sin(Math.atan2(y - ny0, x - nx0) * 5 + a); const e = s + 2.4 * sin(x * .13 + y * .07) + (nx + ny) * 5, c = d < 19 + 5 * bat ? .62 : d < 28 + 6 * bat ? .42 : 0; return max(c, s < 1.3 ? .74 : e < 4.4 ? .58 : e < 17 ? .42 : .27) - (y > sol - 1 ? .12 : 0); };
    const id = masse(P.begin(), spline(c, true, 3), 9).commit('gelee', { tex: peau }), dans = (t, f) => { f(P.begin(3)); P.commit('gelee', { only: [id], bias: t }); };
    const m = (i, j, u, v = 0) => [lerp(c[i][0], c[j][0], u), lerp(c[i][1], c[j][1], u) + v]; // un point pris entre deux points du contour
    if (haut > .3) dans(.12, (q) => q.ball(...m(3, 14, .7, 22 * haut), 34, 9 * haut).ball(...m(3, 14, .34, 26 * haut), 22, 6 * haut).ball(...m(14, 16, .4, 6), 14, 8 * haut)); // suie déposée
    if (!p.rendu) pose(NOYE, (b) => ({ only: [id], relief: true, bias: b + .04, tex: (x, y, nx, ny, s) => (s < 1 ? -.24 : 0) }));
    if (haut <= .5) for (const i of [4, 6, 11, 13]) if (F[2 * i + 1] < -12) P.line(c[i][0], c[i][1] + 3, c[i + 1][0] - 2, c[i + 1][1] + 3, 'gelee', .95, { on: true });
    // --- lumière qui a traversé, reflets mouillés
    if (haut > .5) {
      const q = [m(11, 9, 0), m(12, 9, 0), m(13, 9, 0), m(14, 9, 0)]; P.begin().poly(spline([[q[0][0] - 1, q[0][1] + 6], [q[1][0] - 3, q[1][1] + 6], [q[2][0] - 4, q[2][1] + 3], [q[3][0] - 5, q[3][1] + 2], [q[3][0] - 10, q[3][1] - 4], [q[2][0] - 10, q[2][1] + 6], [q[1][0] - 9, q[1][1] + 10]], true, 3), { bevel: 0 }).shade(.13, [id]);
      const r = [c[6], c[7], c[8], c[9]]; P.begin().poly(spline([[r[0][0] + 6, r[0][1] + 1], [r[1][0] + 4, r[1][1] + 4], [r[2][0] - 2, r[2][1] + 4], [r[2][0] + 1, r[2][1] + 7], [r[1][0] + 7, r[1][1] + 7]], true, 3), { bevel: 0 }).commit('gelee', { only: [id], bias: .9 }); P.begin().ball(r[3][0] + 3, r[3][1] + 5, 3, 1.4, .1).commit('gelee', { only: [id], bias: .9 });
    }
    // plis de graisse et coulures
    if (haut > .4) {
      const pli = (l, t) => { P.path(l, 'gelee', t, { on: true }); P.path(l.map((v) => [v[0] + .6, v[1] + 1.1]), 'gelee', .2, { on: true }); };
      pli(spline([m(3, 14, .02, 10), m(3, 14, .22, 17), m(3, 14, .5, 15)], false, 5), .56);
      for (const [n, k, l, f] of [[10, 0, 13, 0], [11, 3, 20, 2], [12, 2, 12, 4], [13, -1, 15, 1]]) { const x = c[n][0] - k, y = c[n][1] + 1, e = l * haut * (1 + .18 * sin(a + f)); P.begin(1).limb(x, y, 1.8, x + 1, y + e * .7, .7).ball(x + 1, y + e, 1.8, 2.3).commit('gelee', { only: [id], bias: .6 }); P.dot(x, y + e - 1, 'gelee', .95, { on: true }); }
    }
    // bulles qui montent
    for (let i = 0; i < 6; i++) { const u = ((a / TAU + i * .37) % 1 + 1) % 1, q = m(19 - (i % 3), 12 - (i % 4), u); if (haut > .5) P.stamp(i & 1 ? ['.a.', 'a.a', '.a.'] : ['a'], q[0] - 20 + i * 4, q[1], { a: ['gelee', .66] }, { on: true }); }
    noyau(P, flot(OBJ.noyau), p);
    gueule(P, p, F, id, a);
    if (p.oeil) { const y = GRANDS[p.oeil], ex = F[iY] + 1.2 * sin(a + .4) * p.flot, ey = F[iY + 1] + sin(a) * p.flot, r = F[iY + 2]; P.stamp(y[0], ex + 1, ey - 6 + r * 14, REGARD); P.stamp(y[1], ex - 17, ey - 5 - r * 14, REGARD, { on: p.oeil === 'ferme' }); }
    if (p.rendu) pose(VRAI, (b) => ({ bias: b }));
    if (p.bras) bras(P, p, F);
    return { eye: [F[iY], F[iY + 1]], mouth: [F[iY + 3] + 10, F[iY + 4]], nose: [F[10], F[11]], chest: [N[0], N[1]], light: [N[0], N[1], '#ff9a30', p.nu ? 52 : 40, .35 + .4 * bat] };
  }
  /* le noyau : une braise de géode, qui bat deux coups */
  function noyau(P, T, p) {
    const b = p.bat, r = 10.4 + 1.8 * b, k = p.eteint || 0; P.use(T);
    if (!p.nu) for (let i = 0; i < 9; i++) { const c = chain(cos(i * .7 + .3) * r * .9, sin(i * .7 + .3) * r * .9, i * .7 + .3, 10 + (i * 5 % 4) * 4 + 3 * b, 5, (i & 1 ? .7 : -.6), .3, p.a + i, 2); P.path(c, 'grandNoyau', .2 + .34 * b, { on: true }); if (i & 1) P.line(c[3][0], c[3][1], c[3][0] + cos(i * .7 + 1.2) * 6, c[3][1] + sin(i * .7 + 1.2) * 6, 'grandNoyau', .12 + .3 * b, { on: true }); } // veines qui le retiennent
    const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; pts.push([cos(a) * r * (i % 2 ? 1.06 : .92), sin(a) * r * (i % 3 ? 1 : .88)]); }
    const n = P.begin().poly(pts, { bevel: r * .8 }).commit('grandNoyau', { edge: p.nu ? 2 : 1, bias: -.2 + .14 * b - .3 * k });
    P.begin().poly([[-r * .55, -r * .5], [r * .1, -r * .7], [r * .3, -r * .05], [-r * .2, r * .2]], { bevel: 0 }).commit('grandNoyau', { only: [n], bias: -.02 + .16 * b - .4 * k });
    const v = (.72 + .24 * b) * (1 - k) + .06; P.path([[-r * .8, r * .1], [-r * .2, r * .2], [r * .3, -r * .05], [r * .8, -r * .3]], 'grandNoyau', v); P.path([[-r * .2, r * .2], [r * .1, r * .8]], 'grandNoyau', v); P.path([[r * .3, -r * .05], [r * .1, -r * .7]], 'grandNoyau', v - .1); P.path([[-r * .2, r * .2], [-r * .55, -r * .5]], 'grandNoyau', v - .2); // failles ardentes
    P.dot(-r * .4, -r * .4, 'grandNoyau', .98 - k * .5); P.dot(-r * .4 + 1, -r * .4, 'grandNoyau', .98 - k * .5); P.use(null);
  }
  /* la gueule : un gouffre bordé de lèvres molles, des blocs taillés pour dents */
  function gueule(P, p, F, id, a) {
    const i = iY + 3, [lx, ly, ux, uy, rx, ry, dx, dy] = F.slice(i, i + 8), pin = p.pince, my = (ly + ry) / 2, U = [ux, lerp(uy, my, pin)], W = [dx, lerp(dy, my, pin)], L = [lx, ly], R = [rx, ry], h = hypot(U[0] - W[0], U[1] - W[1]);
    const s = spline([L, U, R, W], true, 6); if (h > 5) { masse(P.begin(), s, 0).commit('gelee', { only: [id], bias: .04 }); const g = [(lx + rx) / 2 + 3, (U[1] + W[1]) / 2 + 1]; P.begin(2).ball(g[0], g[1], abs(rx - lx) * .3, h * .3).commit('ink', { only: [id], bias: -.3 }); P.begin().ball(W[0] + 4, W[1] - h * .08, abs(rx - lx) * .24, h * .15).commit('gelee', { only: [id], bias: .24 }); }
    const dent = (q, r, l, w, b) => { const t = Math.atan2(r[1] - q[1], r[0] - q[0]); P.use(xf(q[0], q[1], t)); P.begin().poly([[-w, -2], [w, -2], [w * .84, l], [-w * .7, l * .94]], { bevel: 1.8 }).commit('grandePierre', { edge: 1, bias: b }); P.line(-w * .4, l * .4, w * .3, l * .55, null, -.14); P.use(null); };
    if (h > 5) for (const [j, l, w] of [[1, .24, 3.4], [2.5, .34, 4.6], [4, .27, 4], [5.4, .38, 5], [7, .28, 4.2], [8.6, .32, 4.2], [10, .22, 3.2]]) { const e = Math.floor(j); dent(s[e], s[e + 1], min(13, h * l), w * min(1, .5 + h / 50), -.02); }
    if (h > 9) for (const [j, l, w] of [[14.4, .2, 4.2], [16.4, .3, 4.8], [18.6, .22, 4.4], [20.6, .28, 4]]) { const e = Math.floor(j); dent(s[e], s[e + 1], min(10, h * l), w * min(1, .5 + h / 50), -.14); }
    // lèvres, par-dessus les racines
    const levre = (x, y, r, t) => { P.begin(); for (let q = x; q < y; q++) { const v = s[q % 24], z = s[(q + 1) % 24]; P.limb(v[0], v[1], r, z[0], z[1], r); } P.commit('gelee', { bias: .5, edge: 0, tex: (X, Y, nx, ny) => (ny < -.3 ? t : ny > .4 ? -.18 : 0) }); };
    levre(12, 24, 1.7, .2); levre(0, 12, 2.3, .26);
    if (h > 14) for (const [j, l, f] of [[3, .5, 0], [8, .34, 2], [5, .2, 4]]) { const v = s[j], e = h * l * (1 + .16 * sin(a + f)); P.line(v[0], v[1] + 2, v[0], v[1] + e, 'gelee', .72); P.dot(v[0] - 1, v[1] + e, 'gelee', .72); P.dot(v[0], v[1] + e + 1, 'gelee', .95); } // bave
  }
  /* un bras lui pousse au sommet du crâne et brandit le bloc qu'elle portait en chapeau */
  function bras(P, p, F) {
    const [x, y, r, w] = p.bras, sx = lerp(F[16], F[18], .4), sy = lerp(F[17], F[19], .4) + 7, cx = min(sx, x) - 12 * r, cy = min(sy, y) - 10 - 14 * r, q = (u) => [(1 - u) * (1 - u) * sx + 2 * u * (1 - u) * cx + u * u * x, (1 - u) * (1 - u) * sy + 2 * u * (1 - u) * cy + u * u * y];
    P.use(xf(x, y, w)); P.begin().poly([[-13, -10], [9, -12], [12, 9], [-11, 11]], { bevel: 2.6 }).commit('grandePierre', {}); P.path([[-9, -5], [-3, -2], [-5, 5]], null, -.16); P.path([[-3, -2], [4, -5]], null, -.16); P.dot(-9, -8, 'grandePierre', .95); P.dot(-8, -8, 'grandePierre', .95); P.use(null);
    const peau = (X, Y, nx, ny, s) => (hypot(X - P.ox - sx, Y - P.oy - sy) < 12 ? (s < 3 ? .58 : .42) : s < 1.3 ? .74 : s < 3.4 ? .58 : .42); P.begin(3); for (let i = 0; i < 7; i++) { const a = q(i / 7), b = q((i + 1) / 7), e = (u) => 10 - 11 * u + 6.4 * u * u; P.limb(a[0], a[1], e(i / 7), b[0], b[1], e((i + 1) / 7)); } P.commit('gelee', { tex: peau, edge: 0 });
    const v = q(.86), d = Math.atan2(y - v[1], x - v[0]); P.use(xf(x, y, d)); for (const k of [-8, 0, 8]) P.begin(1).limb(-7, k * .5, 3.4, -1, k, 2.8).limb(-1, k, 2.8, 6 - abs(k) * .2, k * .8, 2).commit('gelee', { tex: (X, Y, nx, ny, s) => (s < 1 ? .74 : .5), edge: 1 }); P.use(null);
  }

  const B0 = { a: 0, rid: 1, flot: 1, bat: .3, pince: .22, oeil: 'vexe', crochet: 0, g: [], bras: null, lames: [], nu: 0, rendu: 0, saut: null };
  const pouls = (u) => { u = ((u % 1) + 1) % 1; return max(0, sin(min(1, u / .22) * PI)) + .6 * max(0, sin(clamp((u - .26) / .22, 0, 1) * PI)); }; // boum-boum
  const geste = (n, fps, o, f, pose, retard = .06) => clip(B0, n, fps, o, (t) => Object.assign({ f: f(t), o: f(o.loop ? t - retard : max(0, t - retard)) }, pose(t)));
  const lames = (t, t0, d, l) => (t < t0 || t > t0 + d ? [] : l.map(([x, h, c]) => { const k = (t - t0) / d; return [x, k, h * sin((.32 + .68 * k) * PI), c]; }));
  const souffle = (t) => { const s = sin(t * TAU); return mue(DEBOUT, 1 - .018 * s, 1 + .028 * s, 0, 1.6 * sin(t * TAU - .8)); };
  const RAMASSE = mue(DEBOUT, 1.12, .82, 6, 8), LANCE = mue(DEBOUT, 1.02, .98, -8, -16), TASSE = mue(DEBOUT, 1.16, .74, 2, 0), GONFLE = mue(DEBOUT, .94, 1.12, 2, 4);
  ACTORS['grande-gelee'] = {
    pen: [284, 216, 156, 196], light: [-.5, -.7, .55], rim: [1, -1], draw: grande,
    fight: { front: 60, hit: [30, 40], reach: 66, shadow: [150, 14, 8], chips: ['#86e0ae', '#1f6c6a'], cri: [-34, -38] },
    clips: {
      repos: geste(24, 12, { loop: true }, souffle, (t) => ({ a: t * TAU, bat: pouls(t * 2), pince: .24 + .1 * sin(t * TAU - .5), crochet: .16 * sin(t * TAU - 1.4) })),
      marche: geste(20, 13, { loop: true }, (t) => { const s = sin(t * TAU); return mue(DEBOUT, 1 + .09 * s, 1 - .08 * s, -5 * s, -9 * sin(t * TAU + 1)); }, (t) => ({ a: t * TAU, rid: 2, flot: 1.5, bat: pouls(t * 2), pince: .3, crochet: .34 * sin(t * TAU - 1.6) })),
      rugit: geste(34, 17, { hit: .4, next: 'repos' }, (t) => { const v = t > .4 && t < .8 ? sin(t * 150) * .012 : 0; return K(t, [[0, DEBOUT], [.28, RAMASSE, 'o'], [.4, mue(DEBOUT, 1.02 + v, 1.14 - v, -2, -14), 'i2'], [.8, mue(DEBOUT, 1.02 + v, 1.12 - v, -2, -12)], [1, DEBOUT]]); }, (t) => ({ a: t * TAU * 3, rid: t > .4 && t < .82 ? 2.4 : 1, flot: 1.4, bat: K(t, [[0, .3], [.4, 1.3, 'i'], [.8, 1], [1, .3]]), pince: K(t, [[0, .24], [.28, .8, 'o'], [.4, -.22, 'i2'], [.8, -.16], [1, .24]]), oeil: t > .1 && t < .38 ? 'ferme' : t < .84 && t > .38 ? 'fou' : 'vexe', crochet: K(t, [[0, 0], [.3, .4], [.44, -.9, 'o'], [.6, .5], [.8, -.2], [1, 0]]), g: gerbe(t, .4, .7, -40, -40, [[-50, 6, 2.4], [-38, 18, 1.6], [-60, 14, 1], [-26, 26, 1.6]]) })),
      attaque: geste(28, 32, { hit: .4, next: 'repos' }, (t) => K(t, [[0, DEBOUT], [.24, RAMASSE, 'o'], [.4, LANCE, 'i2'], [.56, LANCE], [1, DEBOUT]]), (t) => ({ // un bras lui pousse, un bloc au poing
        a: t * TAU, rid: 1.6, bat: K(t, [[0, .3], [.36, 1], [1, .3]]), pince: K(t, [[0, .24], [.24, .62], [.42, -.06, 'i2'], [.6, .1], [1, .24]]), crochet: K(t, [[0, 0], [.26, -.5], [.46, .8, 'i2'], [.66, -.4], [1, 0]]), oeil: 'vexe', bras: t < .05 || t > .88 ? null : K(t, [[.05, [-14, -88, .3, .2]], [.24, [6, -132, .9, .9], 'o'], [.3, [10, -134, .9, 1]], [.355, [-58, -112, 1, .1], 'i'], [.4, [-86, -14, 1.1, -1.1], 'l'], [.46, [-86, -11, 1.1, -1.2]], [.6, [-84, -14, 1, -1.1]], [.88, [-30, -108, .3, .2]]]), g: gerbe(t, .4, .76, -86, -8, [[-16, 14, 1.6], [14, 18, 1.6], [-26, 8, 1], [4, 26, 1]]) })),
      leve: geste(22, 30, { next: 'tenu' }, (t) => K(t, [[0, DEBOUT], [.32, TASSE, 'o'], [.86, mue(VAGUE, .97, 1.05, 2), 'o'], [1, VAGUE]]), (t) => ({ a: t * TAU, rid: 1.6, flot: 1.4, bat: K(t, [[0, .3], [1, 1.1]]), pince: K(t, [[0, .24], [.32, .8, 'o'], [.8, 0, 'o'], [1, 0]]), oeil: t > .1 && t < .34 ? 'ferme' : t > .34 ? 'fou' : 'vexe', crochet: K(t, [[0, 0], [.34, .5], [.7, -.9], [1, -.4]]), g: gerbe(t, .5, 1, 20, -30, [[24, 20, 1.6], [34, 10, 1]]) }), .1),
      tenu: geste(8, 20, { loop: true }, (t) => mue(VAGUE, 1 + .012 * sin(t * TAU), 1 - .012 * sin(t * TAU), 1.2 * sin(t * TAU * 2), -2 + 2 * sin(t * TAU)), (t) => ({ a: t * TAU, rid: 1.5, bat: 1 + .3 * sin(t * TAU), pince: 0, oeil: 'fou', crochet: -.4 + .14 * sin(t * TAU) })),
      frappe: geste(26, 34, { hit: .16, next: 'repos' }, (t) => K(t, [[0, VAGUE], [.16, ABATTUE, 'i2'], [.24, mue(ABATTUE, 1.05, .84), 'o'], [.42, mue(ABATTUE, .98, 1.06)], [.8, mue(DEBOUT, .97, 1.06)], [1, DEBOUT]]), (t) => ({ a: t * TAU * 2, rid: K(t, [[0, 1], [.16, 1], [.22, 4, 'o'], [.7, 1.4], [1, 1]]), bat: K(t, [[0, 1.2], [.2, 1.4], [.5, .2], [1, .3]]), pince: K(t, [[0, 0], [.12, -.2], [.17, .5, 'i2'], [.5, .5], [1, .24]]), oeil: t < .14 ? 'fou' : t < .4 ? 'ferme' : 'vexe', crochet: K(t, [[0, -.4], [.18, 1.4, 'i2'], [.36, -.6], [.6, .4], [1, 0]]), lames: lames(t, .15, .3, [[-98, 42, 1], [78, 30, -1]]), g: gerbe(t, .15, .62, -86, -4, [[-26, 18, 2.4], [-18, 34, 1.6], [-36, 10, 1.6], [-8, 26, 1], [24, 36, 1.6], [40, 24, 1], [-42, 22, 1]]).concat(gerbe(t, .17, .66, 76, -4, [[24, 16, 1.6], [16, 26, 1]])) })),
      frappe2: geste(26, 34, { hit: .16, next: 'repos' }, (t) => K(t, [[0, TASSE], [.16, mue(DEBOUT, 1, 1.02, -12, -14), 'i2'], [.4, LANCE], [1, DEBOUT]]), (t) => ({ // le revers : le bloc remonte du sol
        a: t * TAU, rid: 2, bat: K(t, [[0, 1], [.16, 1.2], [1, .3]]), pince: K(t, [[0, .5], [.16, -.1, 'i2'], [.5, .1], [1, .24]]), oeil: t < .5 ? 'fou' : 'vexe', crochet: K(t, [[0, .6], [.2, -1, 'i2'], [.45, .5], [1, 0]]), bras: t > .84 ? null : K(t, [[0, [-70, -10, 1, -1.4]], [.07, [-76, -10, 1.1, -1.2]], [.16, [-96, -44, 1.2, -.2], 'i'], [.27, [-62, -126, 1.1, 1.3], 'o'], [.42, [-48, -128, 1, 1.5]], [.84, [-28, -106, .3, .2]]]), g: gerbe(t, .15, .6, -92, -34, [[-26, 26, 1.6], [-14, 40, 1.6], [-34, 12, 1], [6, 48, 1]]) })),
      touche: geste(9, 28, { next: 'repos' }, (t) => K(t, [[0, DEBOUT], [.22, mue(DEBOUT, .97, 1.01, 5, 6), 'o'], [1, DEBOUT]]), (t) => ({ a: t * TAU, rid: 3, flot: 1, bat: K(t, [[0, .3], [.2, 1.2, 'o'], [1, .3]]), pince: K(t, [[0, .24], [.2, .5, 'o'], [1, .24]]), oeil: t < .5 ? 'ferme' : 'vexe', crochet: K(t, [[0, 0], [.3, -.5], [.7, .3], [1, 0]]), g: gerbe(t, .02, .9, -50, -50, [[-22, 6, 1.6], [-14, 14, 1]]) })),
      rompt: geste(20, 32, { next: 'aterre' }, (t) => K(t, [[0, DEBOUT], [.2, mue(DEBOUT, .92, 1.1, 8, 14), 'o'], [.4, mue(DEBOUT, .96, 1.02, 2, -8)], [.72, mue(FLAQUE, 1.06, .8), 'i2'], [.86, mue(FLAQUE, .98, 1.12), 'o'], [1, FLAQUE]]), (t) => ({ a: t * TAU, rid: 2.4, flot: 1 - .5 * t, bat: K(t, [[0, 1.3], [.7, 1.3], [1, .4]]), pince: K(t, [[0, .1], [.2, -.2, 'o'], [.7, .3], [1, .1]]), nu: t > .6 ? 1 : 0, oeil: t < .24 ? 'ferme' : 'sonne', crochet: K(t, [[0, 0], [.3, .8], [.74, -.9, 'i2'], [1, 0]]), lames: lames(t, .66, .3, [[-80, 34, 1], [82, 28, -1]]), g: gerbe(t, .66, 1, 0, -10, [[-70, 24, 2.4], [-46, 34, 1.6], [58, 26, 2.4], [84, 14, 1.6], [24, 40, 1]]) })),
      aterre: geste(18, 15, { loop: true }, (t) => mue(FLAQUE, 1 + .02 * sin(t * TAU), 1 - .07 * sin(t * TAU)), (t) => ({ a: t * TAU, flot: .5, bat: pouls(t * 2) * 1.2, nu: 1, pince: .24 + .34 * sin(t * TAU), oeil: 'sonne', crochet: .1 * sin(t * TAU) })),
      releve: geste(16, 32, { next: 'repos' }, (t) => K(t, [[0, FLAQUE], [.2, mue(FLAQUE, 1.05, .8), 'o'], [.66, mue(DEBOUT, .92, 1.1), 'o'], [.84, mue(DEBOUT, 1.04, .95)], [1, DEBOUT]]), (t) => ({ a: t * TAU, rid: 2, flot: .5 + .5 * t, bat: K(t, [[0, .4], [.6, 1.2], [1, .3]]), nu: t < .3 ? 1 : 0, pince: K(t, [[0, .1], [.3, .6], [.66, 0], [1, .24]]), oeil: t < .3 ? 'sonne' : t < .6 ? 'ferme' : 'vexe', crochet: K(t, [[0, 0], [.4, .6], [.7, -.7], [1, 0]]) })),
      mort: geste(38, 21, { hold: true }, (t) => K(t, [[0, DEBOUT], [.1, TASSE, 'o'], [.3, GONFLE, 'o'], [.36, mue(DEBOUT, 1.02, 1.1)], [.42, GONFLE], [.56, mue(FLAQUE, 1.06, .9), 'i2'], [.66, mue(FLAQUE, 1, 1.1), 'o'], [.88, mue(VIDEE, 1, 1, -16)], [1, mue(VIDEE, 1, 1, -16)]]), (t) => { // elle enfle, crève, se vide ; tout ce qu'elle avait mangé retombe
        const s = LISTE.map(([n], i) => { const j = OBJ[n], u = clamp((t - .46 - i * .012) / (.34 + i * .02), 0, 1); return [j, [0, -sin(u * PI) * [18, 26, 16, 46, 58, 70, 24][i], (i > 2 ? sin(u * PI) * (i & 1 ? 2.6 : -2.2) : 0)]]; }), saut = []; for (const [j, v] of s) saut[j] = v;
        return { a: t * TAU * 2, saut, rid: K(t, [[0, 2], [.4, 3.4], [.7, 2], [1, .2]]), flot: K(t, [[0, 1], [.44, 1.6], [.6, .3], [.8, 0]]), bat: t < .44 ? .6 + .7 * abs(sin(t * 44)) : K(t, [[.44, 1.5], [.7, .5], [.78, 1], [.9, 0]]), eteint: K(t, [[.7, 0], [.95, 1]]), nu: t > .5 ? 1 : 0, rendu: t > .52 ? 1 : 0, pince: K(t, [[0, .2], [.12, .7], [.3, -.24, 'o'], [.44, -.2], [.6, .5], [1, 1]]), oeil: t < .14 ? 'ferme' : t < .56 ? 'sonne' : t < .74 ? 'ferme' : '', crochet: K(t, [[0, 0], [.3, .7], [.6, -1.1], [.76, .6], [.9, -.2], [1, 0]]), lames: lames(t, .5, .2, [[-80, 40, 1], [78, 32, -1]]), g: gerbe(t, .46, .84, 0, -40, [[-92, 30, 2.6], [-66, 46, 2], [-40, 58, 1.6], [70, 40, 2.6], [96, 22, 2], [40, 60, 1.6], [-104, 14, 1], [18, 70, 1]]) };
      }),
    },
  };
});
