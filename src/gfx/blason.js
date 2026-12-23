/* blason.js : le blason de la guilde. RIG.JOBS.blason(forme, motif, couleur 1, couleur 2, n) → { w: n, h: n, ax, ay, px }, pour n = 16, 24, 32, 48.
   Huit formes, chacune sa matière : l'écu émaillé, la rondache de planches, la cornue ciselée, la bannière brodée, le losange taillé, le sceau de cire, la
   tour rivetée, le rouage. Douze motifs, en relief dans la seconde couleur : sculptés à 32 et 48 pixels, posés à la main à 24 et à 16.
   Les couleurs sont dans l'ordre de DATA.guilde.blason ; aucune matière nouvelle : A est la couleur 1, B la couleur 2 (voir RIG.palette). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { spline, xf, hash2, noise, clamp, RC, LINE, DETAIL } = RIG, O = RIG.SIGNES.outils, { toile, at, f, S, F, B, L, T, D, R, deux, branches, ech, FEU } = O, PI = Math.PI, TAU = PI * 2;

  /* ---------- les couleurs ---------- */
  Object.assign(RC.TEINTES, { // celles que la table des recrues n'a pas à la bonne valeur
    'bl-rouge': '#2a0610 #560c1a #8c1720 #c62f2a #e85a40 #f99268 #ffd4a8', 'bl-or': '#3a1a10 #643410 #9c5e18 #d08e26 #f4ba38 #ffde70 #fff6c0', 'bl-mousse': '#101c0e #24401e #41692a #6c9a34 #94c046 #c4e072 #f0f8b4', 'bl-sapin': '#05160f #0b2e24 #124a36 #1f6c4a #36905e #6cba80 #bce8b8',
    'bl-turquoise': '#04202a #0a3c48 #125e6c #1f8694 #40b0b4 #86d8cc #dcf8ec', 'bl-roi': '#080e34 #12225c #1d3d90 #2e62bc #5490dc #90c0f4 #dcf0ff', 'bl-indigo': '#0c0a28 #1a1648 #2e2874 #4a40a0 #7468c8 #a89ee8 #dcd6fc', 'bl-violet': '#1a0a2c #36144e #5c2478 #86409e #b066c4 #d49ae2 #f6d2f8',
    'bl-rose': '#320e2a #5e1e46 #942f62 #cc588c #ee8cac #fcbecc #fff0ea', 'bl-acier': '#10131e #283044 #465068 #6c788e #98a4b4 #c6d0d8 #f4fafc', 'bl-creme': '#33242a #6a5450 #a08674 #cebc9c #ece0c4 #faf4e0 #ffffff', 'bl-suie': '#040308 #0e0c14 #1a1822 #2a2834 #464452 #706e7e #aaa8b4',
  });
  /* { nom, hex : la pastille, celle de DATA.guilde.blason, teinte : son nom dans la table des recrues, trait, rampe : six tons du plus sombre au plus clair } */
  const COULEURS = [['Rouge braise', '#c8352e', 'bl-rouge'], ['Orange forge', '#e8752a', 'citrouille'], ['Or', '#f2b632', 'bl-or'], ['Vert mousse', '#7fae3a', 'bl-mousse'], ['Vert sapin', '#2f7d4f', 'bl-sapin'], ['Turquoise', '#2a8f9c', 'bl-turquoise'], ['Bleu roi', '#2f62b8', 'bl-roi'],
    ['Indigo', '#4a3a9a', 'bl-indigo'], ['Violet', '#8a3f9e', 'bl-violet'], ['Rose', '#c9568a', 'bl-rose'], ['Cuir', '#7a4a2c', 'cuir'], ['Acier', '#8f99a8', 'bl-acier'], ['Crème', '#f3e9d2', 'bl-creme'], ['Suie', '#23222b', 'bl-suie']].map(([nom, hex, teinte]) => { const [trait, ...rampe] = RC.TEINTES[teinte].split(' '); return { nom, hex, teinte, trait, rampe }; });

  /* ---------- l'outillage ---------- */
  const P = () => O.P, gd = () => O.n > 20, tgd = () => O.n > 28;
  /* le champ creusé dans son bord : le bord fait de l'ombre en haut à gauche, la lumière accroche en bas à droite */
  const creux = (force = .2) => (x, y, nx, ny, s) => (s < 1.4 ? (nx * .5 + ny * .8 < 0 ? -force : force * .45) : 0);
  /* à partir de 32 pixels, un semis à peine plus clair que le fond : le travail du graveur */
  const semis = (pas) => (x, y) => { const p = pas * O.k, q = (v) => ((v % p) + p) % p, r = Math.floor(y / p); return tgd() && Math.abs(q(x + (r & 1 ? p / 2 : 0)) - p / 2) + Math.abs(q(y) - p / 2) < 1.2 ? .1 : 0; };
  const cumul = (...l) => (...a) => l.reduce((s, g) => s + g(...a), 0);
  const plat = (pts, ton, tex, edge = 0) => P().begin().poly(pts, { bevel: 1.4 }).commit('A', { edge, tex: (x, y, nx, ny, s) => ton + tex(x, y, nx, ny, s) - relief(nx, ny) }); // un pan d'émail : ton 0 = la couleur dite
  const relief = (nx, ny) => { const nz = Math.sqrt(Math.max(.02, 1 - nx * nx - ny * ny)); return .64 * (Math.max(0, (nx * -.4514 - ny * .7021 + nz * .5517 + .2) / 1.2) - .6264); }; // ce que la lumière ajouterait au biseau : on le retire, creux() s'en charge
  const rond = (r) => { const p = []; for (let i = 0; i < 28; i++) p.push([Math.cos(i * TAU / 28) * r, Math.sin(i * TAU / 28) * r]); return p; };
  const rivet = (x, y, m = 'Bm', r = 1.15) => { if (tgd()) B(m, x, y, r, r); else D(x, y, m === 'Bm' ? 'B' : m, .97); };

  /* ---------- les formes. m : centre et grandeur du motif, en seizièmes ---------- */
  const ECU0 = [[-13, -13.4], [-6, -12], [0, -13.6], [6, -12], [13, -13.4], [12.6, 0], [9.6, 7.4], [0, 14.6], [-9.6, 7.4], [-12.6, 0]], CORNU = [[-14.8, -14.4], [-8, -10.8], [-3, -11.4], [0, -14], [3, -11.4], [8, -10.8], [14.8, -14.4], [13, -7.4], [11.4, -4], [11.6, 1], [8.8, 7.4], [0, 15], [-8.8, 7.4], [-11.6, 1], [-11.4, -4], [-13, -7.4]];
  const FANION = [[-11.4, -11.4], [11.4, -11.4], [11.4, 14.8], [0, 9.4], [-11.4, 14.8]], TOUR = [[-12.8, -14.4], [-7.4, -14.4], [-7.4, -10.6], [-2.8, -10.6], [-2.8, -14.4], [2.8, -14.4], [2.8, -10.6], [7.4, -10.6], [7.4, -14.4], [12.8, -14.4], [12.8, 7.6], [7, 14.4], [-7, 14.4], [-12.8, 7.6]];
  const dents = (r, q, nb, a0) => { const p = []; for (let i = 0; i < nb; i++) { const a = a0 + i * TAU / nb, w = TAU / nb; for (const [d, l] of [[-.27, q], [-.2, r], [.2, r], [.27, q]]) p.push([Math.cos(a + d * w) * l, Math.sin(a + d * w) * l]); } return p; };
  const FORMES = [
    { nom: 'Écu', m: [0, -1.2, .72], peint() { // émail sur métal, une arête au milieu, un reflet en travers
      f('Bm', ECU0, { bevel: 2.2 }); const i = ech(ECU0, gd() ? .8 : .82, 0, -.2), g = [i[2], i[7]]; plat([i[0], i[1], g[0], g[1], i[8], i[9]], .02, cumul(creux(), semis(5), (x, y) => { const u = (x + y) / O.k + 13; return gd() && u > 0 && u < 4.4 ? .12 : 0; }), 2); plat([g[0], i[3], i[4], i[5], i[6], g[1]], -.14, cumul(creux(), semis(5)));
      if (tgd()) { rivet(-11, -11.4); rivet(11, -11.4); rivet(0, 12.6); } } },
    { nom: 'Rondache', m: [0, 0, .72], peint() { // cinq planches peintes, cerclées et cloutées
      B('Bm', 0, 0, 14.6); const pl = tgd() ? 5 : 4.4; P().begin().poly(rond(11.5), { bevel: 2.6 }).commit('A', { bias: -.02, tex: cumul(creux(.24), (x) => { const u = (x / O.k + 11.5) / 23 * pl, e = u - Math.floor(u); return e * O.k * 23 / pl < 1 ? -.26 : (Math.floor(u) % 2 ? .05 : -.02); }, (x, y) => (tgd() ? (noise(x * .9, y * .16) - .5) * .14 : 0)) });
      if (gd()) for (let i = 0; i < 8; i++) { const a = i * PI / 4 + PI / 8; rivet(Math.cos(a) * 13, Math.sin(a) * 13); } } },
    { nom: 'Cornue', m: [0, -.8, .68], peint() { // une pointe, deux cornes, le champ taillé en quatre
      f('Bm', CORNU, { bevel: 2 }); const i = [[-10.4, -8.6], [0, -10.4], [10.4, -8.6], [9.2, 1], [6.6, 6.4], [0, 11.8], [-6.6, 6.4], [-9.2, 1]], c = [0, .2]; plat([i[7], i[0], i[1], c], .1, creux(), 2); plat([i[1], i[2], i[3], c], -.02, creux()); plat([i[3], i[4], i[5], c], -.17, creux()); plat([i[5], i[6], i[7], c], -.06, creux());
      if (tgd()) { T([[-13, -12.8], [-9.4, -10.8]], 'B', .97); T([[13, -12.4], [11.4, -7]], 'B', .3); } } },
    { nom: 'Bannière', brode: 1, m: [0, -1.8, .62], peint() { // du drap qui pend, ourlé au point de croix
      L('wood', -13.4, -12.8, 1.4, 13.4, -12.8, 1.4, { bias: .14 }); deux((d) => B('Bm', d * 14, -12.8, 1.9, 1.9)); const pli = (x, y) => { const u = Math.sin((x / O.k) * .74 + 1 + (y / O.k) * .05) * (.5 + (y / O.k + 11) / 34); return gd() ? (u > .5 ? .09 : u < -.42 ? -.12 : 0) : 0; };
      f('A', FANION, { bevel: 0, bias: -.01, tex: (x, y) => pli(x, y) + (y / O.k < -9.8 ? -.22 : 0) }); const o = tgd() ? 1.4 : .7, b = [[-11.4 + o, -10.6], [-11.4 + o, 14.2 - o * 1.4], [0, 8.8 - o * 1.4], [11.4 - o, 14.2 - o * 1.4], [11.4 - o, -10.6]];
      if (gd()) { T(b, 'B', .66); for (let i = 1; i < b.length; i++) { const [x0, y0] = b[i - 1], [x1, y1] = b[i], l = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) * O.k / 2)); for (let j = 0; j < l; j++) D(x0 + (x1 - x0) * (j + .5) / l, y0 + (y1 - y0) * (j + .5) / l, 'B', .34); } }
      if (tgd()) for (const x of [-8.6, 0, 8.6]) f('A', R(x - 1.4, -15, 2.8, 4.6), { bevel: .9, bias: .04 }); } },
    { nom: 'Losange', m: [0, 0, .6], peint() { // quatre facettes, comme une pierre
      const l = (r) => [[0, -r], [r, 0], [0, r], [-r, 0]]; f('Bm', l(15.4), { bevel: 1.9 }); const i = l(gd() ? 12.2 : 12.6), c = [0, 0]; plat([i[3], i[0], c], .12, creux(), 2); plat([i[0], i[1], c], -.02, creux()); plat([i[1], i[2], c], -.18, creux()); plat([i[2], i[3], c], -.06, creux()); } },
    { nom: 'Sceau', cire: 1, m: [0, -2.4, .64], peint() { // de la cire tombée un peu trop vite, et son ruban
      deux((d) => { f('B', [[d * 1, 4], [d * 7.4, 5], [d * 10, 15], [d * 6.4, 12.8], [d * 3.4, 15.2]], { bevel: 1.2, bias: d > 0 ? -.1 : .02 }); if (tgd()) T([[d * 4, 8], [d * 7, 14]], 'B', d > 0 ? .3 : .85); });
      const r = [13, 13.8, 12.6, 13.4, 12.8, 14, 13, 12.4, 13.6, 12.9, 13.9, 12.5], p = r.map((q, i) => [Math.cos(i * TAU / 12 - .3) * q, Math.sin(i * TAU / 12 - .3) * q * .96 - 2.4]); S('Al', p, { bevel: 3, curve: .2, bias: .04, shadow: [0, 1, .34] }); P().begin().ball(0, -2.4, 9.9).commit('Al', { edge: 0, bias: -.17, tex: (x, y, nx, ny, s) => (s < 1.5 ? (nx * .5 + ny * .8 < 0 ? -.2 : .24) : 0) });
      if (tgd()) { T([[-9, -10], [-6.6, -12]], 'A', .97); D(-10.4, -8, 'A', .9); } } },
    { nom: 'Tour', m: [0, 1.4, .72], peint() { // trois créneaux, deux ferrures
      f('Bm', TOUR, { bevel: 1.8 }); const i = [[-10.2, -8], [10.2, -8], [10.2, 6.6], [5.8, 11.8], [-5.8, 11.8], [-10.2, 6.6]]; f('A', i, { bevel: 0, curve: .34, bias: -.02, tex: cumul(creux(.24), semis(5.6)) }); if (gd()) for (const [x, y] of [[-10, -12.4], [0, -12.4], [10, -12.4], [-9.4, 11], [9.4, 11]]) rivet(x, y); } },
    { nom: 'Rouage', m: [0, 0, .62], peint() { // huit dents de métal, une plaque au moyeu
      f('Bm', dents(15.6, 12.2, 8, PI / 8), { bevel: 1.7 }); P().begin().ball(0, 0, 11).commit('Bm', { edge: 0, bias: -.2 }); P().begin().poly(rond(gd() ? 10 : 10.4), { bevel: 1.4 }).commit('A', { tex: cumul(creux(.24), (x, y) => (tgd() ? (Math.hypot(x, y) / O.k % 2.8 < .7 ? .06 : 0) : 0)) }); } },
  ];

  /* ---------- les motifs, à partir de 32 pixels : une boîte de ±12, tout en B ---------- */
  const SCULPTE = [
    /* marteau */ () => { L('B', 0, -4, 1.7, 0, 11.4, 2, { bias: .04 }); L('Bm', 0, 9.4, 2.2, 0, 11.6, 2.2); f('Bm', [[-10, -11], [3.4, -11], [11.6, -8.4], [11.6, -6.4], [3.4, -2.6], [-10, -2.6]], { bevel: 2, shadow: [0, 1, .3] }); f('Bm', [[-12.4, -12], [-8.6, -12], [-8.6, -1.6], [-12.4, -1.6]], { bevel: 1.4, bias: .06 }); f('Bm', [[-2.6, -11.8], [2.6, -11.8], [2.6, -1.8], [-2.6, -1.8]], { bevel: 1.2, bias: -.08 }); },
    /* enclume */ () => { f('Bm', [[-3.4, -2], [6.6, -2], [5.6, 3], [7.4, 6.4], [11.6, 8.4], [11.6, 12], [5.4, 12], [4, 10], [-1, 10], [-2.6, 12], [-9, 12], [-9, 8.4], [-4.4, 6.4], [-2.6, 3]], { bevel: 2, bias: -.08 }); f('Bm', [[-14.4, -8], [-6, -9.4], [12.4, -9.4], [12.4, -3.4], [8, -1], [-4.4, -1], [-8.6, -3.6]], { bevel: 2, shadow: [0, 1, .3] }); F('Bm', [[-13.6, -8.4], [-6, -9.8], [12.6, -9.8], [12.6, -7], [-6.4, -7]], -.1, -.66, { bias: .12 }); T([[-6, -9], [9, -9]], 'B', .97); T([[-6.4, -6.4], [-6.4, -2]], 'B', .3); D(9.4, -8, 'A', .1); },
    /* flamme */ () => { S('Bl', ech(FEU, .94, -.2, -.4), { bevel: 2.6, curve: .3 }); S('B', ech(FEU, .6, .2, 3.9), { bevel: 0, edge: 1, bias: .16 }); S('B', ech(FEU, .34, .4, 6.6), { bevel: 0, edge: 0, bias: .34 }); },
    /* couronne */ () => { f('Bm', [[-12, -7], [-6.4, -.4], [-4.6, -10], [0, -1.6], [4.6, -10], [6.4, -.4], [12, -7], [9.6, 5], [-9.6, 5]], { bevel: 1.8 }); f('Bm', [[-10, 5], [10, 5], [9.4, 10.4], [-9.4, 10.4]], { bevel: 1.6, bias: .06 }); for (const [x, y] of [[-12, -8], [-4.6, -11], [4.6, -11], [12, -8]]) B('Bl', x, y, 1.9); for (const x of [-6, 0, 6]) B('Al', x, 7.6, 1.5, 1.5); },
    /* escargot */ () => { L('B', 9.4, -3, 1, 8.6, -9.6, .8, { bias: .1 }); L('B', 11, -3, 1, 13, -8.6, .8, { bias: .1 }); B('Bl', 8.4, -10.4, 1.5); B('Bl', 13.2, -9.4, 1.5); S('B', [[-13, 10.6], [-9, 7], [4, 6.6], [6.6, 2], [7.4, -3], [11, -4.4], [13.4, -1.6], [12.4, 4], [9.6, 10.4], [0, 11.4]], { bevel: 2, bias: .12 }); P().begin().ball(-2.6, -1.4, 9.6, 9.2).commit('Bl', { shadow: [0, 1, .3], bias: -.06 }); const p = []; for (let i = 0; i <= 40; i++) { const a = PI * .62 + i * .29, r = 8.2 * (1 - i / 44); p.push([-2.4 + Math.cos(a) * r, -1.2 + Math.sin(a) * r * .96]); } T(p, 'B', .12); T(p.map(([x, y]) => [x + .8, y + .9]).slice(4, 30), 'B', .9); D(11.6, -.6, 'ink', .1); },
    /* œil */ () => { S('Bl', [[-13, .6], [-7, -5.6], [0, -7.6], [7, -5.6], [13, .6], [7, 5.8], [0, 7.4], [-7, 5.8]], { bevel: 2 }); B('A', 0, 0, 5.6, 5.6); P().begin().ball(0, 0, 4.2).commit('Al', { edge: 0, bias: .14 }); B('ink', 0, 0, 1.6, 4, { edge: 0 }); B('eyewhite', -1.8, -2, 1.1, 1.1, { edge: 0 }); for (const [x, y, a] of [[-9, -8.6, -.7], [0, -11.4, 0], [9, -8.6, .7]]) { L('Bm', x, y, .9, x - Math.sin(a) * -2, y - Math.cos(a) * 2, .7); } },
    /* trois points */ () => { for (const x of [-9.6, 0, 9.6]) { B('Bm', x, 0, 4.2, 4.2); D(x - 1.6, -1.8, 'B', .98); } },
    /* chevron */ () => { const c = (y, w, h) => { const a = [[-w, y + w * .74], [0, y], [w, y + w * .74], [w, y + w * .74 + h], [0, y + h], [-w, y + w * .74 + h]]; f('Bm', a, { bevel: 1.5, shadow: [0, 1, .3] }); P().begin().poly([[0, y], [w, y + w * .74], [w, y + w * .74 + h], [0, y + h]], { bevel: 0 }).shade(-.13); }; c(-11.6, 12.4, 5); c(-1.8, 12.4, 5); },
    /* clef */ () => { P().begin(.5); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, b = (i + 1) * TAU / 10; P().limb(Math.cos(a) * 4.6, -7 + Math.sin(a) * 4.6, 1.7, Math.cos(b) * 4.6, -7 + Math.sin(b) * 4.6, 1.7); } P().commit('Bm'); f('Bm', [[-1.5, -1.6], [1.5, -1.6], [1.5, 12.4], [-1.5, 12.4]], { bevel: 1.2 }); f('Bm', [[1.4, 4], [6.6, 4], [6.6, 6.4], [1.4, 6.4]], { bevel: 1, edge: 1 }); f('Bm', [[1.4, 8.6], [7.6, 8.6], [7.6, 12.2], [1.4, 12.2]], { bevel: 1, edge: 1 }); f('Bm', R(-3, -2.4, 6, 2.6), { bevel: 1, bias: .08 }); },
    /* tasse */ () => { P().begin(.5).limb(7, -2, 1.5, 11.6, -1, 1.5).limb(11.6, -1, 1.5, 11.6, 3, 1.5).limb(11.6, 3, 1.5, 6, 5.4, 1.5).commit('Bm'); S('B', [[-11, 10.4], [0, 9.4], [9, 10.4], [0, 12.6]], { bevel: 1, bias: .08 }); f('Bl', [[-9, -4], [8, -4], [7.4, 4], [4.4, 9.4], [-5.4, 9.4], [-8.4, 4]], { bevel: 1.6, curve: .5 }); P().begin().ball(-.5, -4, 8.4, 2.1).commit('B', { bias: .2 }); P().begin().ball(-.5, -3.8, 6.6, 1.2).commit('A', { edge: 0, bias: -.1 }); for (const [x, d] of [[-4, 1], [2.6, -1]]) T([[x, -7.4], [x + d, -9], [x, -10.6], [x + d, -12.4]], 'B', .9); },
    /* étoile */ () => { const p = branches(13, 5.6, 5, 0, .8); f('Bm', p, { bevel: 0, shadow: [0, 1, .3] }); for (let i = 0; i < 10; i++) { const a = -PI / 2 + (i + .5) * PI / 5, c = Math.cos(a + (i & 1 ? .5 : -.5)), s = Math.sin(a + (i & 1 ? .5 : -.5)); F('Bm', [p[i], p[(i + 1) % 10], [0, .8]], c * .42, s * .42, { bias: .1 }); } },
    /* patte */ () => { S('Bl', [[0, -1.4], [5, 1.4], [8.4, 6.4], [6.4, 10.6], [2, 9.4], [0, 9.8], [-2, 9.4], [-6.4, 10.6], [-8.4, 6.4], [-5, 1.4]], { bevel: 2.8, curve: .3 }); for (const [x, y, a] of [[-10, -1.4, -.5], [-3.9, -7.6, -.16], [3.9, -7.6, .16], [10, -1.4, .5]]) B('Bl', x, y, 2.7, 3.8, { r: a }); },
  ];
  /* ---------- les motifs posés à la main, à 24 puis à 16 pixels. 0-5 : B du sombre au clair ; a-f : A ; # : encre ; * : blanc ---------- */
  const GRILLES = [
    /* marteau */ [`
552.........
5425555443..
542444444433
442444444332
4423333332..
332.421.....
....432.....
....432.....
....432.....
....432.....
....443.....
....332.....`, `
52......
5255543.
42444433
4233332.
42.42...
...42...
...42...
...32...`],
    /* enclume */ [`
....55555555
455555555554
.44444444443
...344444432
....444433..
....44443...
....44443...
....444433..
..4444444433
..4444444332
..3322222222`, `
..555555
55555554
.3444443
..34433.
..4443..
..44433.
.4444433
.3322222`],
    /* flamme */ [`
.....4......
.....44.....
....443.....
...4443..4..
..44443.44..
.444443444..
.4444554443.
44455554443.
44455554443.
44455554433.
.444555433..
..4443332...`, `
...4....
..44....
..443.4.
.444444.
44455443
44555543
.455543.
..4433..`],
    /* couronne */ [`
5....55....5
4....54....4
54..5443..54
544.4443.443
.5444444443.
.4444444433.
.4444444333.
............
.5544444433.
.44b44b44b3.
.3333322222.`, `
5..54..5
4..44..4
54544343
.544443.
.444433.
........
.544433.
.333222.`],
    /* escargot */ [`
.........5.5
..3443...4.4
.344433..4.4
341111321555
4133331215#5
413113121555
341313121554
.31333215544
553222155444
555555555443
.4444444333.`, `
.....5.5
.343.4.4
34113555
4131315#
41331255
.3332554
55555544
4444433.`],
    /* œil */ [`
....4444....
..44....43..
.4........3.
...444444...
.4555555554.
45555cc55543
4555c*#c5554
4555c##c5553
.4555cc5544.
...444443...`, `
..4444..
.4....3.
..5555..
.55cc55.
55c*#c54
.55cc54.
..5444..`],
    /* trois points */ [`
.55...55...55.
5544.5544.5544
4433.4433.4433
.32...32...32.`, `
55.55.55
54.54.54
32.32.32`],
    /* chevron */ [`
.....54.....
....5543....
...554433...
..554..433..
.554.54.433.
554.5543.433
54.554433.43
..554..433..
.554....433.
554......433
54........43`, `
...54...
..5543..
.554433.
554..433
54.54.43
..5543..
.554433.
554..433`],
    /* clef */ [`
..5554..
.554443.
554..443
54....43
544..433
.444433.
...43...
...43...
...43...
...44443
...43.32
...44432`, `
.5554.
54..43
54..43
.4443.
..43..
..4443
..43..
..4432`],
    /* tasse */ [`
..4....5....
...4....5...
..5....4....
............
.555555554..
.4bbbbbb4443
.544444443.3
.544444443.3
.4444444333.
..44444433..
...333322...
.4444333322.`, `
..5..5..
.5..5...
........
5555554.
54444343
44444333
.44433..
33333322`],
    /* étoile */ [`
.....55.....
.....54.....
....5543....
....5543....
555555443333
.5555544333.
..55554333..
...555433...
..55544333..
..554..333..
.554....333.
.5........3.`, `
...54...
...54...
55554333
.555433.
..5543..
.554433.
.55..33.
.5....3.`],
    /* patte */ [`
...54..54...
..554..554..
..544..544..
55.44..44.55
554......554
443..55..443
.3..5544..3.
...554443...
..55444433..
..54444433..
..444..333..
...3....2...`, `
..5..5..
.54..54.
.43..43.
5..55..5
4.5544.4
.554443.
.544433.
..3..2..`],
  ].map((l) => l.map((g) => g.split('\n').filter(Boolean)));

  /* pose une grille au centre du champ : un trait net tout autour, pris au champ lui-même */
  function pochoir(r, cx, cy) {
    const p = P(), n = p.w, w = Math.max(...r.map((l) => l.length)), X = Math.round(n / 2 + cx * O.k - w / 2), Y = Math.round(n / 2 + cy * O.k - r.length / 2), pris = new Set(); for (let y = 0; y < r.length; y++) for (let x = 0; x < r[y].length; x++) if (r[y][x] !== '.') pris.add((Y + y) * n + X + x);
    for (const i of pris) for (const [j, bas] of [[i + 1, 1], [i - 1, 0], [i + n, 1], [i - n, 0]]) if (!pris.has(j) && p.mat[j] && !(p.flag[j] & (DETAIL | LINE))) { if (bas || n > 20) p.flag[j] |= LINE; else p.tone[j] -= .2; }
    for (let y = 0; y < r.length; y++) for (let x = 0; x < r[y].length; x++) { const c = r[y].charCodeAt(x); if (c === 46) continue; if (c === 35) p._dot(X + x, Y + y, 'ink', .1); else if (c === 42) p._dot(X + x, Y + y, 'eyewhite', .9); else p._dot(X + x, Y + y, c > 96 ? 'A' : 'B', ((c > 96 ? c - 97 : c - 48) + .5) / 6); }
    return pris;
  }
  /* de la broderie : le fil brille un rang sur deux, en biais */
  function broder(pris) { const p = P(), n = p.w; for (const i of pris) { const x = i % n, y = (i / n) | 0; if (p.mat[i] && !(p.flag[i] & LINE)) p.tone[i] += (x + y) % 3 === 0 ? -.13 : (x + y) % 3 === 1 ? .05 : 0; } }

  RIG.JOBS.blason = (forme = 0, motif = 0, c1 = 0, c2 = 1, n = 48) => {
    const Q = FORMES[forme] || FORMES[0], [cx, cy, g] = Q.m, a = COULEURS[c1] || COULEURS[0], b = COULEURS[c2] || COULEURS[1]; toile(n); Q.peint(); const p = P(), i = SCULPTE[motif] ? motif : 0; let pris;
    if (n < 28) pris = pochoir(GRILLES[i][n < 20 ? 1 : 0], cx, cy); else { const rang = p.order; p.use(null); RC.dans(p, xf(cx * O.k, cy * O.k, 0, g), () => { at(); SCULPTE[i](); }); pris = []; for (let j = 0; j < n * n; j++) if (p.ord[j] > rang) pris.push(j); }
    if (Q.brode && n > 20) broder(pris); p.finish(); const px = new Uint32Array(n * n), fr = p.frame({ pal: a.teinte + '|' + b.teinte + '|cuir|bl-acier|feuOr' }); RIG.draw(px, n, n, fr, n / 2, n / 2, {}); return { w: n, h: n, ax: n / 2, ay: n / 2, px };
  };
  RIG.BLASON = { formes: FORMES.length, motifs: SCULPTE.length, couleurs: COULEURS, nomsFormes: FORMES.map((q) => q.nom), nomsMotifs: ['Marteau', 'Enclume', 'Flamme', 'Couronne', 'Escargot', 'Œil', 'Trois points', 'Chevron', 'Clef', 'Tasse', 'Étoile', 'Patte'] };
});
