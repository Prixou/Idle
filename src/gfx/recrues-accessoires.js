/* recrues-accessoires.js : ce que les recrues portent en plus de l'équipement, un nom par objet (docs/GUILDE-DESSIN.md, section 5).
   Chacun est dessiné dans son repère, à la taille d'une tête de rayon 6,4 : tete (origine au sommet du crâne), visage (entre les yeux), cou (milieu),
   dos (entre les épaules, l'objet part vers x négatif), main (paume), sol (derrière les pieds), autour (centre du corps, rayon 22). D, C et G : les teintes de la recrue. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, spline, chain, xf, hash2, NOLINE } = RIG, { accessoire: A, dans, poser, gros } = RC, { sin, cos, abs, max, min, floor, PI } = Math, TAU = PI * 2;

  /* ================= OUTILS =================
     formes en une ligne ; o : les options de commit, plus b (biseau), c (bombé), k (fusion) ; toutes rendent le numéro de partie */
  const boule = (P, m, x, y, rx, ry = rx, o = {}) => P.begin().ball(x, y, rx, ry, o.r || 0).commit(m, o);
  const bloc = (P, m, pts, o = {}) => P.begin().poly(pts, { bevel: o.b == null ? 1.2 : o.b, curve: o.c || 0, flat: o.flat }).commit(m, o);
  const galet = (P, m, pts, o = {}) => bloc(P, m, spline(pts, true, o.n || 3), Object.assign({ b: 2, c: .5 }, o)); // n : finesse de la courbe, 2 pour les grandes formes (le coût suit la surface fois le nombre de points)
  const tige = (P, m, x, y, r, X, Y, R = r, o) => P.begin().limb(x, y, r, X, Y, R).commit(m, o);
  const meche = (P, m, x, y, dx, dy, w, c = 0, o) => P.begin().lock(x, y, dx, dy, w, c).commit(m, o);
  const E1 = { edge: 1 };
  /* onde(p, n, d) : n battements par boucle, décalés de d ; part(u) : de 0 à 1 puis recommence */
  const onde = (p, n = 1, d = 0) => sin((p.ph * n + d) * TAU), part = (u) => ((u % 1) + 1) % 1;
  /* un motif au pixel, centré en (x, y) quelle que soit la taille du porteur */
  const motif = (P, r, x, y, cle) => { const u = (gros(P) ? 2 : 1) / P.echelle(); poser(P, r, x - r[0].length / 2 * u, y - r.length / 2 * u, cle); };
  /* le même, cerné de sombre là où il passe devant le corps (dans le vide, le trait final s'en charge) */
  const cerne = (P, r, x, y, cle) => { const u = 1 / P.echelle() * (gros(P) ? 2 : 1), n = Object.fromEntries(Object.keys(cle).map((l) => [l, [null, -.24]])); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) motif(P, r, x + i * u, y + j * u, n); motif(P, r, x, y, cle); };
  const miroir = (r) => r.map((l) => [...l].reverse().join(''));
  const point = (P, x, y, m, t) => motif(P, ['a'], x, y, { a: [m, t] });
  /* perce la forme en cours : anneaux, anses, trous d'un masque */
  const trou = (P, x, y, rx, ry = rx) => { const c = RIG.ap(P.T, x, y), s = P.echelle(); for (let j = max(0, P.y0); j <= P.y1; j++) for (let i = max(0, P.x0); i <= P.x1; i++) if (((i + .5 - c[0]) / rx / s) ** 2 + ((j + .5 - c[1]) / ry / s) ** 2 < 1) P.S[j * P.w + i] = -1; return P; };
  /* ce qui est léger (fil, étincelle, fumée) se dessine sans le trait sombre qui cerne tout le reste */
  const leger = (P, f) => { const d = P._dot, propre = Object.prototype.hasOwnProperty.call(P, '_dot'); P._dot = function (x, y, ...q) { const i = y * this.w + x, n = this.ord[i], m = this.mat[i]; d.call(this, x, y, ...q); if (x >= 0 && y >= 0 && x < this.w && y < this.h && (!m || n !== this.ord[i] || this.flag[i] & 1)) this.flag[i] |= NOLINE; return this; }; f(); if (propre) P._dot = d; else delete P._dot; };
  const fil = (P, pts, m, t) => leger(P, () => P.path(pts, m, t));
  /* une flamme : trois tons, la pointe danse et se couche sous le vent */
  const feu = (P, p, x, y, w, h, m = 'hot', d = 0) => { const a = onde(p, 2, d), H = h * (1 + .12 * onde(p, 3, d + .3)), X = a * w * .2 - p.v * h * .55; meche(P, m, x, y, X, -H, w, a * w * .24, { edge: 0, glow: .4 }); meche(P, m, x, y - .2, X * .5, -H * .62, w * .62, a * w * .12, { edge: 0, glow: .66 }); point(P, x + X * .1, y - H * .2, m, .97); };
  /* un éclat qui passe : un point, une croix, un point ; d : son moment dans la boucle */
  const eclat = (P, p, x, y, d = 0) => { const u = part(p.ph + d); if (u < .24) motif(P, u > .06 && u < .18 ? ['.a.', 'aaa', '.a.'] : ['a'], x, y, { a: ['eyewhite', .99] }); };
  /* fumée ou vapeur : n bouffées qui montent de h et s'effacent */
  const vapeur = (P, p, x, y, n, h, m = 'hBlanc') => { for (let i = 0; i < n; i++) { const u = part(p.ph + i / n), r = .5 + 1.7 * sin(u * PI * .94 + .1); P.begin().ball(x + sin(u * 5 + i * 2) * 1.4 - p.v * u * 9, y - u * h, r, r * .9).commit(m, { edge: 0, flag: NOLINE, bias: -.12 }); } };
  /* la hauteur de l'origine au-dessus du sol, dans ses propres unités : une cape descend aux talons, sur un petit comme sur un grand */
  const terre = (P) => (P.oy - P.T[5]) / P.echelle();
  /* deux corps à part : les gens (poings devant la poitrine, museau qui avance) et le Champignon (visage plat, bras croisé sous le menton) */
  const gens = (g) => !!g.allure, champi = (g) => !!g.look && g.look.e === 'champignon';
  /* une petite fleur, cœur compris : cinq pétales ronds */
  const corolle = (P, x, y, r, m, coeur = 'gold', a0 = -.3) => { for (let i = 0; i < 5; i++) { const a = a0 + i / 5 * TAU; boule(P, m, x + cos(a) * r * .62, y + sin(a) * r * .58, r * .46, r * .46, { edge: 1, bias: i === 2 ? -.1 : 0 }); } boule(P, coeur, x, y, r * .34, r * .34, E1); };
  const FLEUR = ['.p.', 'pcp', '.p.'], fleurette = (P, x, y, m, t = .7, c = 'gold') => motif(P, FLEUR, x, y, { p: [m, t], c: [c, .8] });
  const feuille = (P, x, y, dx, dy, w, c = 0, m = 'hVert', o) => { meche(P, m, x, y, dx, dy, w, c, Object.assign({ edge: 1 }, o)); P.line(x + dx * .1, y + dy * .1, x + dx * .8, y + dy * .8, m, .2); };

  /* ================= SUR LA TÊTE =================
     tout ce qui se coiffe penche un peu vers l'arrière quand on court */
  const T = (nom, f, k = .08) => A(nom, 'tete', (P, p, g) => dans(P, xf(0, 0, -p.v * k), () => f(P, p, g)));

  T('hautdeforme', (P) => {
    galet(P, 'chardark', [[-9, 0], [-4, .6], [4, .4], [9, -.4], [8, 1.8], [0, 3.2], [-8, 2.2]], { b: 1.2, c: 0, bias: .05, shadow: [0, 1, .2] }); bloc(P, 'chardark', [[-4.8, 1], [-5, -4], [-6, -11], [0, -11.8], [6, -11.6], [5.2, -4], [4.8, .8]], { b: 2, c: .7, bias: .06 });
    bloc(P, 'D', [[-5, .2], [-5.1, -2.8], [5.1, -3], [5, 0]], { b: 1, c: .6, edge: 1 }); P.line(2.8, -10, 2.6, -4, 'chardark', .86); P.line(-5.4, -10.4, 5.4, -10.8, 'chardark', .7);
  });
  T('couronne', (P, p) => {
    bloc(P, 'gold', [[-6, 2.2], [-7, -5], [-3.6, -1.4], [0, -7.2], [3.6, -1.6], [7, -5.2], [6, 2]], { b: 1.6, c: .6, shadow: [0, 1, .2] }); P.path([[-5.6, .8], [0, 1.6], [5.6, .6]], 'gold', .14);
    for (const [x, y] of [[-7, -5.6], [0, -8], [7, -5.8]]) boule(P, 'gold', x, y, 1.3, 1.3, { edge: 1, bias: .1 }); motif(P, ['rs', 'rr'], 0, -1.8, { r: ['j7', .4], s: ['j7', .8] }); point(P, -4, -.6, 'j2', .7); point(P, 4, -.8, 'j2', .7); eclat(P, p, 5, -4, .7);
  });
  T('bougie', (P, p) => {
    boule(P, 'cire', .2, 1.4, 4, 1.6, { bias: -.08 }); bloc(P, 'cire', [[-2.2, 1.6], [-2.2, -6], [2.2, -6.2], [2.2, 1.4]], { b: 1.4, c: .6 }); tige(P, 'cire', -2, -5.4, .9, -2.2, -2.8, .9, { edge: 1, bias: .16 }); tige(P, 'cire', 2, -5.6, .8, 2, -4, .9, { edge: 1, bias: .1 }); P.line(0, -7.6, 0, -6.4, 'ink', .1); feu(P, p, 0, -6.8, 4.4, 8);
  });
  T('fleur', (P, p) => { const a = onde(p) * .5 - p.v * 2; P.path([[-.4, 1.4], [-.2, -1], [a * .5, -3.6]], 'hVert', .5); feuille(P, -.2, .4, -4.4, -2, 2.6, .6); corolle(P, a, -6.6, 5, 'hPivoine'); });
  T('bonnet', (P, p) => { // tricoté main, un peu trop grand
    const a = -p.v * 2.4 + onde(p) * .4; boule(P, 'C', -.6 + a, -8.4, 2.9, 2.8); for (const [x, y] of [[-1.4, -9.6], [.6, -9], [-.8, -7.4]]) point(P, x + a, y, 'C', .86);
    galet(P, 'D', [[-6.8, 3], [-6.6, -2.4], [-3, -6.6], [2, -6.8], [6, -3.2], [6.8, 2.4], [0, 3.6]], { b: 3.4, c: .6, shadow: [0, 1, .2] }); for (const x of [-4, -1.2, 1.6, 4.2]) P.path([[x * 1.1, .4], [x * .9, -3], [x * .4, -6.2]], null, -.14);
    galet(P, 'D', [[-7.6, 1.4], [0, 1.8], [7.4, .8], [7.8, 3.6], [0, 5], [-7.6, 4.6]], { b: 1.6, c: .5, bias: .06 }); for (let x = -6; x < 7; x += 2) P.line(x, 1.8, x, 4, null, -.16);
  });
  /* une longue pointe de tissu qui retombe derrière et traîne ; rend le bout, où pend le pompon */
  const pointe = (P, p, L, r, m, raie) => {
    const c = chain(0, -1.4, -1.9 - p.v * .5, L, 7, -2.1 + p.v * .9, .16, p.ph * TAU, 3); P.begin(1.2); for (let i = 0; i < 7; i++) P.limb(c[i][0], c[i][1], r * (1 - i * .125), c[i + 1][0], c[i + 1][1], r * (.875 - i * .125)); const id = P.commit(m);
    if (raie) for (const i of [2, 4, 6]) { const [x, y, a] = c[i], s = sin(a) * r, k = cos(a) * r; tige(P, raie, x + s, y - k, 1.1, x - s, y + k, 1.1, { only: [id] }); } return c[7];
  };
  T('bonnet-nuit', (P, p) => { const e = pointe(P, p, 21, 6, 'D', 'C'); galet(P, 'D', [[-7, .6], [0, 1], [7, 0], [7.2, 3], [0, 4.4], [-7, 3.8]], { b: 1.4, bias: .1 }); boule(P, 'C', e[0] - .4, e[1] + 1, 2.4, 2.3); point(P, e[0] - .6, e[1], 'C', .9); });
  T('bonnet-noel', (P, p) => {
    const e = pointe(P, p, 18, 6.2, 'scarf'); P.begin(1); for (let i = 0; i < 6; i++) P.ball(-6.4 + i * 2.6, 2.4 - (i === 0 || i === 5 ? .6 : 0) + (i & 1) * .4, 2, 1.9); P.commit('hBlanc', { shadow: [0, 1, .2] }); boule(P, 'hBlanc', e[0] - .4, e[1] + 1, 2.7, 2.6);
  });
  T('chapeau-paille', (P) => {
    const paille = { tex: (x, y) => ((floor(x) + floor(y)) & 1 ? .08 : -.08) }; for (const [x, y, X, Y] of [[-10, 1.6, -13, .4], [10.4, .8, 13, 2.4]]) P.line(x, y, X, Y, 'hBlond', .7);
    galet(P, 'hBlond', [[-11.6, 1.2], [-6, -1.4], [0, -2], [6, -1.6], [11.6, .8], [7, 3.4], [0, 4], [-7, 3.6]], Object.assign({ b: 1.6, c: .2, bias: .1, shadow: [0, 2, .24] }, paille)); galet(P, 'hBlond', [[-5.6, .6], [-5.2, -4.4], [-2, -6.6], [2.6, -6.6], [5.4, -4.4], [5.8, .4], [0, 1.6]], Object.assign({ b: 3, edge: 1 }, paille));
    galet(P, 'D', [[-5.9, .8], [-5.7, -1.6], [0, -.8], [5.7, -1.8], [6, .6], [0, 1.8]], { b: 1, edge: 1 }); fleurette(P, 4, -.4, 'fang', .9);
  });
  T('chapeau-pointu', (P, p) => {
    const a = -p.v * 3 + onde(p) * .5; boule(P, 'D', 0, 1, 10.4, 2.8, { shadow: [0, 2, .24], bias: -.04 });
    galet(P, 'D', [[-5.6, 1], [-4.4, -5], [-3.6, -9.4], [-8.4 + a, -14.4], [-3.4 + a * .7, -14.8], [1.4, -10.6], [3.6, -5], [5.6, .8], [0, 1.8]], { b: 2.6, c: .4, edge: 1 }); P.path([[-3.4, -9], [0, -8.2], [2, -9]], null, -.16);
    galet(P, 'C', [[-5.4, .8], [-5, -2.2], [0, -1.4], [4.8, -2.4], [5.6, .6], [0, 1.6]], { b: 1, edge: 1 }); motif(P, ['ooo', 'o.o', 'ooo'], 1.6, -.6, { o: ['gold', .8] });
  });
  T('tricorne', (P) => { // le bord relevé, galonné, et la cocarde
    galet(P, 'hNoir', [[-12, 1.8], [-9, -3], [-5, -6.8], [0, -8.4], [5.2, -7], [9.2, -3.4], [12.2, 1.2], [6.6, 1.6], [0, 3.4], [-6.6, 2]], { b: 2.4, c: .5, shadow: [0, 1, .2] }); P.path([[-11.4, 1.2], [-8.6, -2.8], [-4.8, -6.2], [0, -7.6], [4.8, -6.4], [8.6, -3], [11.4, .6]], 'gold', .8); P.path([[-6.6, 1.4], [0, 2.4], [6.6, 1]], 'hNoir', .14);
    P.path([[-7, -2.4], [-2.6, .8]], null, -.14); P.path([[7.4, -2.8], [3.4, .6]], null, -.14); boule(P, 'D', 0, -3, 2.6, 2.6, E1); point(P, 0, -3, 'fang', .9);
  });
  T('beret', (P) => { tige(P, 'D', -2.4, -4, .8, -1.8, -6.6, .7); galet(P, 'D', [[-11, 1.6], [-9.6, -2.6], [-3, -5], [4, -4], [7.6, -.6], [6.4, 1.6], [0, 1.6], [-7, 3.6]], { b: 2.8, c: .6, shadow: [0, 1, .2] }); galet(P, 'D', [[-6, 2.4], [0, .8], [6.6, .4], [6.8, 2], [0, 3.2], [-6, 4.4]], { b: .8, bias: -.2, edge: 1 }); }, .04);
  T('melon', (P) => {
    galet(P, 'hFonce', [[-6.2, .6], [-6.6, -4], [-4.4, -7.8], [0, -9], [4.4, -8], [6.6, -4.4], [6.2, .4], [0, 1.6]], { b: 4, c: .6 }); galet(P, 'D', [[-6.5, .8], [-6.6, -1.6], [0, -.8], [6.6, -1.8], [6.5, .6], [0, 1.6]], { b: .8, edge: 1 });
    galet(P, 'hFonce', [[-9.6, -1.2], [-7, .8], [0, 1.6], [7, .6], [9.6, -1.6], [8.4, 2], [0, 3.6], [-8.4, 2.4]], { b: 1.2, bias: .08, shadow: [0, 1, .2] });
  });
  T('toque', (P, p) => {
    const a = onde(p) * .5, s = 1 + .04 * onde(p, 1, .2); dans(P, xf(-p.v * 1.4, -4, -p.v * .12 + a * .04, 1 / s, s), () => P.begin(1.8).ball(-4.6, -5, 4, 4).ball(0, -7.4, 4.8, 4.4).ball(4.8, -5.2, 3.8, 3.8).ball(0, -2.4, 5.2, 4).commit('hBlanc')); for (const [x, y] of [[-2.8, -9.4], [2.6, -9.6]]) P.path([[x, y - 1.4], [x * .8, y + 2], [x * .9, y + 4]], null, -.16);
    bloc(P, 'hBlanc', [[-5.6, 2], [-5.4, -4], [5.4, -4.4], [5.6, 1.8], [0, 2.8]], { b: 1.4, c: .6, shadow: [0, 1, .2] }); for (const x of [-3.4, -.8, 1.8, 4]) P.line(x, -2.8, x, .8, null, -.12);
  });
  T('casserole', (P, p) => dans(P, xf(0, 0, onde(p, 2) * abs(p.v) * .09), () => { // la queue vers l'arrière ; elle brinquebale à la course
    tige(P, 'wood', -7, .4, 1.3, -15, -2.4, 1.6); point(P, -14.6, -2.4, 'ink', .1); galet(P, 'm1', [[-6.4, 2.4], [-6.6, -3.6], [-4.6, -5.6], [0, -6], [4.6, -5.8], [6.6, -4], [6.4, 2.2], [0, 3.2]], { b: 2.4, c: .7 }); bloc(P, 'm1', [[-7.4, 3.8], [-7.4, 1.8], [7.4, 1.4], [7.4, 3.4]], { b: 1, c: .5, bias: .06, shadow: [0, 1, .2] });
    for (const x of [-6.8, -4.8]) P.dot(x, -.2, 'm1', .1); P.path([[1.6, -3.4], [3, -1.8], [2.4, -.2]], 'm1', .16);
  }));
  T('nid', (P, p) => { // deux œufs, et un troisième qui a quelque chose à dire
    const u = part(p.ph + .1), h = u > .3 && u < .9 ? min(1, (u - .3) * 9, (.9 - u) * 9) * 4 : 0; for (const [x, y, X, Y] of [[-6, 0, -10, -2], [6, 0, 10, -1.6], [-5, 2.4, -9.6, 3], [5, 2.6, 9.8, 2.6]]) P.line(x, y, X, Y, 'hBure', .5);
    for (const x of [-4.6, 4.6]) { boule(P, 'hAzur', x, -2, 2.5, 3, { bias: .2 }); point(P, x - .6, -2.4, 'hAzur', .4); } if (h) { boule(P, 'hOcre', 0, -1.4 - h, 2.8, 2.7); point(P, 1, -2 - h, 'ink', .1); bloc(P, 'hRoux', [[2.4, -2.4 - h], [5.4, -1.2 - h], [2.2, -.2 - h]], { b: .6, edge: 1 }); } else boule(P, 'hAzur', 0, -2.6, 2.5, 3, { bias: .24 });
    galet(P, 'hBure', [[-8.6, -1], [-4, .2], [0, .6], [4, 0], [8.6, -1.4], [7, 2.8], [0, 4.4], [-7, 3]], { b: 2, tex: (x, y) => (hash2(x | 0, (y + x * .5) | 0) - .5) * .5 });
  });
  T('oiseau', (P, p) => { // il s'est posé là et se trouve bien
    const c = onde(p) > .5 ? 1.4 : 0, w = p.v > .4 ? -7 * abs(onde(p, 2)) : 1; meche(P, 'D', -3, -3.4, -7, -2, 3.6, .4, { bias: -.14 }); for (const x of [-.4, 1.8]) P.line(x, 0, x, 2, 'gold', .6); P.begin(1).ball(-.2, -3.8, 4.8, 3.8).ball(3.6 + c * .4, -8 + c, 3.3, 3.2).commit('D'); galet(P, 'fang', [[2, -5.8], [4.4, -4], [3, -1.2], [-.6, -.6], [.4, -3]], { b: 1.6, edge: 0, bias: -.1 });
    bloc(P, 'gold', [[6.4 + c * .4, -9 + c], [10 + c * .4, -7.4 + c * 1.6], [6.2 + c * .4, -6.6 + c]], { b: .8 }); point(P, 4.6 + c * .4, -8.6 + c, 'ink', .05); meche(P, 'D', 1.4, -5.4, -7, w, 4.4, .8, { bias: -.1 }); P.path([[-4.4, -4.4 + w * .7], [-1, -4.4 + w * .4]], null, -.16);
  });
  T('souris', (P, p) => { // elle renifle ; la queue pend
    const n = onde(p, 3) * .4, q = chain(-5.4, -.4, 2.6 + p.v * .3, 11, 6, 1.6, .5, p.ph * TAU, 3); P.path(q, 'scar', .75); P.begin(1).ball(-2, -2.6, 4.6, 3.8).commit('hArgent', { bias: -.06 }); boule(P, 'hArgent', 4.2, -7.6, 1.7, 2.1, { bias: -.2 });
    galet(P, 'hArgent', [[-1, -5.8], [2.6, -7], [6, -5], [9, -2 + n], [7.4, -.6], [2, -.4], [-1, -2.4]], { b: 2.4 }); boule(P, 'hArgent', .2, -7.6, 2.8, 2.9); boule(P, 'scar', .4, -7.4, 1.5, 1.7, { edge: 0 }); point(P, 4.6, -4, 'ink', .05); point(P, 9, -2 + n, 'scar', .7); boule(P, 'scar', 2.6, .6, 1.3, .9, E1); boule(P, 'scar', -3, .8, 1.5, .9, E1);
  });
  T('plume', (P, p) => {
    const a = onde(p) * .8 - p.v * 4; for (const [x, X, Y, w, m, b] of [[-4, -5, -10, 4.4, 'C', -.08], [-1.6, -2, -16, 6.4, 'D', 0]]) { meche(P, m, x, 2, X + a, Y, w, -2, { bias: b, b: 1.6 }); P.path([.1, .4, .7, .92].map((u) => [x + (X + a) * u - 2 * sin(u * PI / 2) * u, 2 + Y * u]), m, .92); for (const u of [.42, .62]) P.line(x + (X + a) * u - 1.4, 2.4 + Y * u, x + (X + a) * u - 4, 1.4 + Y * u, m, .06); }
    galet(P, 'leather', [[-6.8, 2.6], [0, .6], [6.6, 1.2], [6.8, 3.2], [0, 2.8], [-7, 5]], { b: 1, shadow: [0, 1, .2] }); for (const [x, y] of [[-3.6, 2.8], [0, 1.8], [3.6, 2]]) point(P, x, y, 'gold', .85);
  });
  T('cornes', (P) => { for (const s of [1, -1]) { const c = spline([[s * 3.6, 2.4], [s * 7.4, .4], [s * 9.4, -3.8], [s * 7.6, -9]], false, 3); P.begin(.6); for (let i = 1; i < c.length; i++) P.limb(...c[i - 1], 2.5 * (1 - (i - 1) / 9.4), ...c[i], 2.5 * (1 - i / 9.4)); P.commit('fang', { bias: s > 0 ? -.2 : -.06 }); for (const i of [2, 4, 6]) P.line(c[i][0] - 1.6, c[i][1] - .2, c[i][0] + 1.4, c[i][1] + .8, null, -.3); } }, .03);
  T('bois', (P) => { // des bois de cerf, et ce que la forêt y a laissé
    for (const s of [1, -1]) { const o = { bias: s > 0 ? -.04 : .1 }; P.begin(.5).limb(s * 2.6, 2.4, 1.4, s * 5.6, -3, 1.2).limb(s * 5.6, -3, 1.2, s * 6.4, -8.4, 1).limb(s * 6.4, -8.4, 1, s * 3.6, -13, .6).limb(s * 5, -2, 1.1, s * 10.4, -4.8, .6).limb(s * 6.4, -7, 1, s * 11.4, -11.4, .6).commit('wood', o); }
    feuille(P, -9, -4.4, -2, 4.4, 2.6); feuille(P, 6, -7.6, -3, 2.6, 2.4); boule(P, 'cire', 9.6, -3, 1.3, 1.3, E1);
  }, .03);
  T('champignon', (P) => { tige(P, 'fang', 5, 2.4, 1.2, 6, -.4, 1.1, { bias: -.1 }); galet(P, 'scarf', [[3.2, -.4], [6, -3], [9, -.6], [6, .4]], { b: 1.4 }); tige(P, 'fang', -1, 2.4, 2.2, -.6, -4, 1.8, { bias: -.08 }); galet(P, 'scarf', [[-7.6, -3.6], [-6, -8], [-.6, -10.6], [4.8, -8.2], [6.4, -3.8], [-.6, -2.6]], { b: 3, c: .6 }); for (const [x, y, r] of [[-3.6, -6.4, 1.3], [.8, -8, 1.4], [3.4, -5, 1.1], [-.6, -4.6, 1]]) boule(P, 'fang', x, y, r, r * .8, { edge: 0 }); }, .04);
  T('aureole', (P, p) => { // elle tient avec du fil de fer, et clignote comme une enseigne
    const y = -7.6 + onde(p) * .7, e = p.ph > .6 && p.ph < .72 && !(p.ph > .64 && p.ph < .68); fil(P, [[-4.4, 2], [-7.4, -2], [-6.6, y]], 'iron', .8); trou(P.begin().ball(0, y, 7.8, 2.9), 0, y, 5.8, 1.4).commit('g5', { glow: e ? .1 : .4 }); if (!e) P.path([[-4.6, y - 1.8], [0, y - 2.6], [4.6, y - 1.8]], 'g5', .8);
  });
  T('lampe-mineur', (P, p) => { // la vieille calotte de cuir et sa lampe de cuivre
    galet(P, 'leather', [[-7.2, 3.4], [-7, -1.4], [-3, -4.4], [2, -4.6], [6, -2], [7, 2.4], [0, 3.6]], { b: 3, c: .6, shadow: [0, 1, .2] }); P.path([[-7, 2], [0, 2.4], [6.8, 1.2]], 'leather', .12); P.path([[-1.6, -4], [-.8, -1], [-1, 2]], null, -.16);
    boule(P, 'gold', 5.6, -1, 3.9, 4.2, { bias: -.04 }); boule(P, 'hot', 6.4, -1, 2.5, 2.9, { edge: 1, glow: .62 + .1 * onde(p, 2) }); point(P, 6.8, -1.6, 'hot', .99); leger(P, () => { for (const [a, d] of [[-.7, 0], [0, .33], [.7, .66]]) { const r = 6 + 2 * part(p.ph + d); P.line(6.4 + cos(a) * r, sin(a) * r - 1, 6.4 + cos(a) * (r + 1.6), sin(a) * (r + 1.6) - 1, 'hot', .72); } });
  });
  T('fez', (P, p) => {
    const a = onde(p) * .8 - p.v * 5; bloc(P, 'scarf', [[-5.8, 2.6], [-4.4, -6.8], [4.4, -7.2], [5.8, 2.2], [0, 3.4]], { b: 1.6, c: .8, bias: -.04, shadow: [0, 1, .2] }); boule(P, 'scarf', 0, -7, 4.5, 1.6, { edge: 1, bias: .1 });
    P.path([[0, -7.4], [-4.4, -6.6], [-6.8, -4.8], [-7.4 + a * .4, -1.6]], 'gold', .8); meche(P, 'gold', -7.4 + a * .4, -2.4, a * .7, 5.6, 3, 0); point(P, 0, -7.6, 'gold', .95);
  });
  T('turban', (P, p) => { // trois tours, un joyau, une plume
    meche(P, 'C', 1.6, -5, -3 - p.v * 3 + onde(p) * .5, -9.4, 4.4, -1.6); galet(P, 'D', [[-7.6, 3], [-8.4, -2], [-4.6, -6.8], [1.6, -7.6], [7, -4.8], [8, 1.2], [0, 3.6]], { b: 3.6, c: .6, bias: -.1, shadow: [0, 1, .2] });
    galet(P, 'D', [[-8, -3], [-4.4, -7.2], [2, -7.8], [4.6, -5.6], [-1, -4.4], [-6, -.6]], { b: 2, edge: 1, bias: .04 }); galet(P, 'D', [[-8.4, 1], [-5, -1.4], [2, -4], [6.6, -5.4], [8, -2.4], [2, -.6], [-4, 2.4], [-7.6, 3.4]], { b: 2, edge: 1 }); boule(P, 'gold', 2.8, -3.4, 2.5, 2.5); boule(P, 'G', 2.8, -3.4, 1.4, 1.4, { edge: 0, glow: .6 }); point(P, 3.2, -4, 'G', .98);
  });
  T('bandana', (P, p) => {
    for (const d of [0, 1]) meche(P, 'D', -6.4, 3.4, -8 - p.v * 2, 3.4 - p.v * 3 + d * 3 + onde(p, 1, d * .2) * 1.6, 2.8, 1, { bias: -.08 - d * .08 }); galet(P, 'D', [[-7, 4.8], [-7, 0], [-3, -2], [3, -1.8], [6.8, 1], [7.4, 4.2], [2, 3.4], [-2, 4]], { b: 2.4, c: .6, shadow: [0, 1, .2] });
    for (const [x, y] of [[-4, 1], [-.6, 0], [2.8, .8], [-2.4, 2.8], [5.2, 2.6], [1, 2.2]]) point(P, x, y, 'fang', .9); boule(P, 'D', -7, 3.4, 1.7, 1.7, { edge: 1, bias: .06 });
  }, .02);
  T('casquette', (P) => { galet(P, 'C', [[3, .8], [8, .4], [13, 2.4], [13, 4], [7, 4], [2, 4]], { b: 1.2, bias: .04 }); galet(P, 'D', [[-7, 3.8], [-7, -1.4], [-3, -4.8], [2.4, -4.8], [6.4, -1.4], [6.8, 2.8], [0, 3.6]], { b: 3, c: .6, shadow: [0, 1, .2] }); P.path([[-.4, -4.4], [1, -1], [1.2, 3]], null, -.16); P.path([[-7, 2.4], [0, 2.6], [6.6, 1.8]], null, -.14); boule(P, 'C', -.4, -5, 1.2, 1, E1); motif(P, ['ff', 'ff'], 4.2, .2, { f: ['fang', .85] }); });
  T('noeud', (P, p) => { const a = onde(p) * .5; for (const s of [-1, 1]) meche(P, 'D', s * .8, -1.4, s * 4.6 - p.v * 3, 5 + s * .4, 3, s * .8, { bias: -.12 }); for (const s of [1, -1]) { galet(P, 'D', [[s * .6, -3.4], [s * 4.6, -8 - a], [s * 9, -7.4 - a], [s * 9.4, -1 + a * .5], [s * 5, -.4]], { b: 2.2, bias: s < 0 ? .04 : 0 }); P.path([[s * 2, -3.6], [s * 5, -4.6], [s * 6.6, -4.2]], null, -.22); } boule(P, 'D', 0, -3, 2.1, 2.4, { bias: .12 }); });
  T('couronne-fleurs', (P, p) => {
    for (const [x, y, dx, dy] of [[-6, 3, -4, 1], [-5, 1.4, -3, -3], [-1.8, 0, -1, -4], [2.4, 0, 1.6, -3.6], [5.4, 1.4, 3.8, -2], [6.4, 3, 4, 1.4]]) feuille(P, x, y, dx, dy, 2.6); corolle(P, -5.4, 2, 4, 'hAzur'); corolle(P, 5.6, 1.6, 4, 'hPivoine', 'gold', .3); corolle(P, 0, .4, 4.4, 'fang', 'gold', 0);
    const u = part(p.ph + .4); if (u < .8) point(P, -8 - u * 5 + sin(u * 9) * 1.4, 4 + u * 16, 'hPivoine', .75);
  });
  T('feuille', (P, p) => { const a = onde(p) * .8 - p.v * 1.4; P.path([[-7.6, -1.4], [-10, -4], [-9.4, -6.6]], 'hVert', .3); galet(P, 'hVert', [[-8.8, -1], [-5, -5.4], [1, -6], [7, -3], [11.4, 2 - a], [4.4, 2.4], [-3, 2.4]], { b: 1.6, c: .5, shadow: [0, 1, .2] }); P.path([[-8, -1.2], [0, -2], [6, -.8], [10, 1.4 - a]], 'hVert', .88); for (const [x, X, Y] of [[-4, -2, -4.6], [0, 2.4, -4.4], [4, 6, -2.6], [-3.4, -1.4, 1.4], [1, 3, 1.4]]) P.line(x, -1.6, X, Y, 'hVert', .24); boule(P, 'g8', -3, -3.4, 1.3, 1.2, { edge: 0, glow: .3 }); point(P, -3.4, -3.8, 'g8', .98); });
  T('bulle', (P, p) => { // elle gonfle, elle éclate, elle recommence
    const u = part(p.ph + .5), r = 3 + 5 * min(1, u * 1.2), y = -r - .4; if (u > .92) { leger(P, () => { for (let i = 0; i < 7; i++) P.dot(cos(i / 7 * TAU) * 8.4, -8 + sin(i / 7 * TAU) * 8.4, 'g8', .7); }); return; } trou(P.begin().ball(0, y, r, r), 0, y, r - 1.1).commit('g8', { glow: .3, flag: NOLINE }); const q = r * .62; P.path([[-q, y - q * .3], [-q * .6, y - q * .9], [0, y - q]], 'g8', .98); P.path([[q, y + q * .2], [q * .6, y + q * .8]], 'g6', .6); point(P, q * .7, y - q * .7, 'g9', .3);
  });
  T('eclair', (P, p) => { const a = floor(p.ph * 8) & 1; bloc(P, 'G', [[2, -17], [-5.4, -7.2], [-1, -7.6], [-3.6, .8], [5.2, -9.8], [.8, -9.6], [5, -17]], { b: 0, glow: a ? .5 : .66 }); P.path([[2.4, -15.6], [-2.8, -8.8], [.8, -8.6], [-1.6, -2.6]], 'G', .97); leger(P, () => { for (const [x, y, d] of [[-7, -11, 0], [7.4, -6, 1], [6.8, -14, 0], [-6, -3, 1]]) if (a === d) P.path([[x, y], [x + 1.4, y - 1], [x + 1, y - 2.4]], 'G', .8); }); });
  T('nuage', (P, p) => { // il ne pleut que sur lui
    const x0 = -p.v * 3, b = onde(p) * .6; leger(P, () => { for (let i = 0; i < 5; i++) { const u = part(p.ph * 2 + i * .37), x = x0 - 5 + i * 2.6 - p.v * u * 3; P.line(x, -8 + u * 9, x - p.v, -6.4 + u * 9, 'g8', .3); } });
    P.begin(.6).ball(x0 - 5.8, -11 + b, 3.4, 3).ball(x0 - 2.4, -14.6 + b, 3.8, 3.6).ball(x0 + 2.8, -13.6 + b, 3.8, 3.8).ball(x0 + 6.6, -10.8 + b, 3, 2.7).ball(x0, -10.4 + b, 5, 2.4).commit('ashlight'); for (const [x, y] of [[-5.4, -12], [-1, -14], [3.4, -13]]) P.path([[x0 + x - 1, y + b + 1.4], [x0 + x + 1, y + b + 2], [x0 + x + 2.4, y + b + 1]], null, -.14);
  });
  T('flamme', (P, p) => { feu(P, p, -4, 3, 6, 9, 'G', .3); feu(P, p, 4, 2.6, 6, 8, 'G', .62); feu(P, p, 0, 2.6, 8.6, 15, 'G', 0); const u = part(p.ph + .2); leger(P, () => P.dot(3 - p.v * u * 8, -10 - u * 9, 'G', .8 - u * .4)); }, 0);
  T('houx', (P) => { for (const s of [1, -1]) { bloc(P, 'hVert', [[0, 1.4], [s * 2.6, 1], [s * 4, 2.6], [s * 5.8, .2], [s * 8.4, .6], [s * 8.4, -2], [s * 10.8, -4.6], [s * 7.4, -4.8], [s * 5.8, -6.6], [s * 4, -4], [s * 1.4, -4.4]], { b: 1.6, bias: s > 0 ? .06 : -.06 }); P.line(0, 0, s * 8.8, -3.4, 'hVert', .86); } for (const [x, y] of [[-1.9, .4], [1.9, .2], [0, -2.6]]) { boule(P, 'cire', x, y, 2, 2); point(P, x + .4, y - .8, 'cire', .99); } }, .03);
  T('coquille-oeuf', (P) => { bloc(P, 'fang', spline([[-7, 2], [-6.8, -2.6], [-4, -7], [0, -8.8], [4, -7.2], [6.8, -3], [7, 2]], false, 3).concat([[5.2, .8], [3.6, 3.8], [1.4, 1.2], [-.6, 4.2], [-2.6, 1.4], [-4.8, 3.8]]), { b: 3.4, c: .6, bias: -.12, shadow: [0, 1, .2] }); for (const [x, y] of [[-4, -2.6], [-1, -5.4], [2.6, -3], [4.8, -1], [.4, -1.4], [-2.4, .2]]) point(P, x, y, 'D', .6); P.path([[1, -8.4], [2, -6], [1.2, -4.6], [2.4, -3.8]], 'fang', .05); });
  T('entonnoir', (P) => { bloc(P, 'm1', [[-1.8, -5.6], [-1.4, -12], [1.4, -13.4], [1.8, -5.8]], { b: 1.2, c: .6 }); bloc(P, 'm1', [[-8, 2.4], [-1.8, -6.4], [1.8, -6.6], [8, 2]], { b: 1.4, c: .7 }); bloc(P, 'm1', [[-9, 4], [-9, 1.8], [9, 1.4], [9, 3.6]], { b: 1, c: .5, bias: .06, shadow: [0, 1, .2] }); trou(P.begin().ball(-9.4, .4, 2, 2), -9.4, .4, 1).commit('m1', { bias: -.1 }); });
  T('livre-tete', (P, p) => dans(P, xf(0, 0, .05 * onde(p) + p.v * .05), () => { // deux livres en équilibre
    const livre = (x, y, l, h, m) => { bloc(P, 'fang', [[x - l + .6, y], [x - l + .6, y - h], [x + l - .8, y - h - .4], [x + l - .8, y - .4]], { b: 0 }); P.line(x - l + 2, y - h * .5, x + l - 2, y - h * .5 - .4, 'fang', .3); bloc(P, m, [[x - l, y - h - 1.2], [x + l, y - h - 1.6], [x + l, y - h], [x - l + 1.4, y - h + .4], [x - l + 1.4, y - .2], [x + l, y - .4], [x + l, y + 1.2], [x - l, y + 1.6]], { b: .8 }); }; livre(0, 1, 8.8, 2.6, 'D'); dans(P, xf(.6, -3.2, -.07), () => livre(0, 0, 7.2, 2.2, 'C')); P.path([[4, 2], [4.4, 4.4], [3.6, 6.4]], 'scarf', .6);
  }));
  T('theiere', (P, p) => {
    vapeur(P, p, 9.6, -9.4, 3, 9); trou(P.begin().ball(-6.6, -3.6, 3.6, 3.8), -6.4, -3.6, 1.9, 2.2).commit('hBlanc', { bias: -.08 }); P.begin(.8).limb(4, -2.6, 2, 7.4, -4.4, 1.3).limb(7.4, -4.4, 1.3, 9.4, -8, 1).commit('hBlanc', { bias: -.04 }); boule(P, 'hBlanc', 0, -3.4, 6.2, 5.2); bloc(P, 'D', [[-5.6, -3], [0, -2.2], [6, -3.2], [6, -1.4], [0, -.4], [-5.6, -1.4]], { b: .8, edge: 0 }); for (const x of [-3.4, -.4, 2.8]) point(P, x, -1.6, 'gold', .85); boule(P, 'hBlanc', .2, -8, 3.6, 1.4, { bias: .06 }); boule(P, 'gold', .2, -9.8, 1.3, 1.2);
  });
  T('pomme', (P, p) => { // il y a quelqu'un
    const h = .6 + .4 * onde(p, 1, .1); P.path([[0, -7.6], [.2, -9.6], [1.4, -11]], 'wood', .4); feuille(P, .4, -9.4, -6, -1.4, 3.6, -.8, 'hMousse'); P.begin(1.4).ball(-2.2, -3.6, 4.3, 5).ball(2.2, -3.6, 4.3, 5).commit('cire', { shadow: [0, 1, .2] }); boule(P, 'ink', 3.6, -4, 1.7, 1.5, { edge: 0 });
    P.begin(.4).limb(3.6, -4, 1.1, 4.6 + h * 2.4, -4.4, 1.2).limb(4.6 + h * 2.4, -4.4, 1.2, 5 + h * 3, -5 - h * 2.4, 1.4).commit('hRose', { bias: .1 }); point(P, 5.4 + h * 3, -5.4 - h * 2.4, 'ink', .05); P.path([[-4.6, -4.6], [-4.2, -6.4], [-2.8, -7.2]], 'cire', .96);
  });
  T('cible', (P, p) => { // la flèche vibre encore
    const a = onde(p, 4) * .03; tige(P, 'wood', -3, 2.4, .9, -1, -2, .9); tige(P, 'wood', 3, 2.4, .9, 1, -2, .9); [['scarf', 7.4], ['fang', 5.5], ['scarf', 3.6], ['fang', 1.7]].forEach(([m, r], i) => boule(P, m, 0, -8, r * .94, r, { edge: i ? 0 : 2, bias: i & 1 ? -.1 : 0 })); dans(P, xf(.2, -8, 2.75 + a), () => { tige(P, 'wood', 0, 0, .7, -12, 0, .7, { bias: .2 }); for (const s of [-1, 1]) meche(P, 'D', -9, 0, -4.4, s * 2.4, 2.2, 0, E1); });
  });
  T('antenne', (P, p) => {
    const c = chain(0, 1.6, -1.57 - p.v * .3, 12, 8, onde(p) * .3 - p.v * .5, .12, p.ph * TAU * 2, 3), e = c[8], u = part(p.ph * 2); P.path(c.map((q, i) => [q[0] + (i === 0 || i === 8 ? 0 : i & 1 ? 2 : -2), q[1]]), 'iron', .8); boule(P, 'G', e[0], e[1] - 2, 2.7, 2.7, { glow: u < .5 ? .66 : .34 }); point(P, e[0] + .6, e[1] - 2.8, 'G', .98);
    if (u < .6) leger(P, () => { const r = 4.4 + u * 7; for (const s of [-1, 1]) P.path([[e[0] + s * r * .8, e[1] - 2 - r * .6], [e[0] + s * r, e[1] - 2], [e[0] + s * r * .8, e[1] - 2 + r * .6]], 'G', .8 - u * .6); });
  });

  /* ================= SUR LE VISAGE =================
     au pixel : l'œil proche vers x = −2, le lointain vers +3, le bout du nez vers +6, la bouche vers y = +4 */
  const V = (nom, f) => A(nom, 'visage', f), CLE = { o: ['gold', .82], O: ['gold', .4], w: ['eyewhite', .98], k: ['ink', .06], b: ['chardark', .8], v: ['g8', .5] };
  V('lunettes', (P, p) => { P.line(-5, -1, -8.4, -.4, 'chardark', .2); motif(P, ['.mmmmm.mmm.', 'mww...mw..m', 'mw....m...m', 'm.....m...m', 'm....vm..vm', '.mmmmm.mmm.'], .2, 0, { m: ['chardark', .14], w: ['eyewhite', .98], v: ['g8', .8] }); eclat(P, p, -4, -2, .2); });
  V('lunettes-noires', (P, p) => { P.line(-5, -1, -8.4, -.6, 'ink', .1); motif(P, ['kkkkkkkkkkk', 'kwbkkk.kwbk', 'kbkkkk.kbkk', 'kkkkkk.kkkk', '.kkkk...kk.'], .2, .2, CLE); eclat(P, p, -4, -1, .2); });
  V('monocle', (P, p) => { const a = onde(p) * .8 - p.v * 3; P.path([[-4.4, 3], [-6 + a * .3, 6], [-5.4 + a, 9.6], [-8 + a * .5, 12]], 'gold', .5); motif(P, ['..ooo..', '.oO.Oo.', 'oO...Oo', 'o.....O', 'oO...OO', '.oO.OO.', '..OOO..'], -2, 0, { o: ['gold', .75], O: ['gold', .22] }); eclat(P, p, -4, -2, .2); });
  V('lorgnon', (P, p) => { // des demi-lunes au bout du nez, et leur ruban
    const a = onde(p) * .6; meche(P, 'D', -3.4, 3, -6 - p.v * 3, 4 - p.v * 3 + a, 2, 1.6, E1); motif(P, ['OoooO.OooO', 'OvwvOOOvwO', '.OOO...OO.'], .6, 2, { o: ['gold', .8], O: ['gold', .16], v: ['j8', .8], w: ['eyewhite', .98] }); eclat(P, p, 3.6, 2, .2);
  });
  V('bandeau-oeil', (P) => { P.line(-4, -2.4, -9.4, -4.4, 'ink', .2); P.line(0, -3, 6.4, -6.4, 'ink', .2); motif(P, ['.kkkk.', 'kkbbkk', 'kbkkkk', 'kkkkkk', '.kkkk.', '..kk..'], -2, .4, { k: ['chardark', .12], b: ['chardark', .7] }); });
  V('masque', (P, p) => {
    const s = 1 / P.echelle() * (gros(P) ? 2 : 1); for (const d of [0, 1]) meche(P, 'D', -5.4, -.6, -7 - p.v * 2, -2 + d * 4 - p.v * 3 + onde(p, 1, d * .2), 2.2, 1, { bias: -.12, edge: 1 }); P.begin().poly(spline([[-7, -2.4], [-2.4, -3.6], [.8, -2.2], [4, -3.4], [7.4, -2.8], [6.8, 1.4], [3.8, 2.8], [1, 1.2], [-2.4, 3], [-6, 2.2]], true, 3), { bevel: 1.6, curve: .4 });
    trou(P, -2, 0, 2.2 * s, 1.4 * s); trou(P, 3, 0, 1.6 * s, 1.4 * s).commit('D'); point(P, -5.4, -1.4, 'gold', .9); point(P, 6, -1.6, 'gold', .9); point(P, .8, -1, 'gold', .9);
  });
  V('moustache', (P, p) => { const a = p.bouche ? onde(p, 4) * .5 : onde(p) * .15; P.begin(.8).ball(2.4, 2.8, 1.7, 1.4).lock(2.2, 2.8, -6.4, 2 + a, 4, -1.2).lock(2.6, 2.8, 5, 2 - a, 3.6, 1).commit('hBrun', { shadow: [0, 1, .16] }); });
  V('guidon', (P, p) => { const a = p.bouche ? onde(p, 4) * .4 : onde(p) * .2; for (const [s, l] of [[-1, 7], [1, 6]]) { const c = spline([[2.4, 2.8], [2.4 + s * l * .5, 4 + a], [2.4 + s * l, 2.4 + a], [2.4 + s * l * .94, -.4 + a], [2.4 + s * l * .7, .4 + a]], false, 3); P.begin(.5); for (let i = 1; i < c.length; i++) P.limb(...c[i - 1], max(.6, 1.5 - i * .09), ...c[i], max(.6, 1.42 - i * .09)); P.commit('hNoir', { bias: .06 }); } });
  V('barbe', (P, p) => { // longue, blanche, et plus vieille que lui
    const a = onde(p) * .5 - p.v * 3; P.begin(1).lock(-4.8, 1, .8, 5, 2.4, 0); for (const [x, dx, l, w] of [[-3.4, -1.6, 7, 4], [-.8, -.8, 11, 5], [2, .2, 9.4, 4.6], [4.4, .6, 6, 3.6]]) P.lock(x, 4.4, dx + a * l * .1, l, w, .4); P.commit('hBlanc', { shadow: [0, 1, .16] }); for (const [x, X, Y] of [[-2.4, -3, 9], [0, -.6, 12], [2.6, 2.4, 10]]) P.line(x, 7, X + a * .8, Y, null, -.2); P.begin(.6).lock(2.4, 3.2, -4.6, 1.8, 2.4, -.8).lock(2.8, 3.2, 3.8, 1.6, 2.2, .8).commit('hBlanc', { bias: .1, edge: 1 });
  });
  V('barbe-tressee', (P, p) => { // deux tresses, deux anneaux d'or
    const a = onde(p) * .6 - p.v * 4; galet(P, 'hBlond', [[-5, 1], [-3, 4.4], [1.6, 5.2], [5.4, 4.2], [5, 7], [1.4, 8.2], [-3.6, 7]], { b: 2, edge: 1, shadow: [0, 1, .16] }); P.begin(.6).lock(2.4, 3.4, -5, 1.6, 2.4, -.8).lock(2.8, 3.4, 4, 1.6, 2.2, .8).commit('hBlond', { bias: .1, edge: 1 });
    for (const [x, d] of [[-1.8, 0], [3, 1]]) { P.begin(.4); for (let i = 0; i < 3; i++) P.ball(x + a * i * .24 + (i & 1 ? .5 : -.5), 7.6 + i * 1.9, 1.9 - i * .2, 1.3); P.commit('hBlond', { bias: d * .06 }); boule(P, 'scarf', x + a * .7, 13, 1.5, 1, E1); meche(P, 'hBlond', x + a * .72, 13.4, a * .3, 3, 2.6, 0, E1); }
  });
  V('pipe', (P, p) => { const y = onde(p) * .3; vapeur(P, p, 10.4, .6, 3, 11, 'ashlight'); P.begin(.6).limb(3.4, 4.8, .7, 8.6, 6.6 + y, .9).commit('wood', { bias: -.1 }); bloc(P, 'wood', [[7.6, 2.4 + y], [12.6, 1.8 + y], [12.2, 6 + y], [10.4, 7.8 + y], [8, 7 + y]], { b: 1.6, c: .5 }); boule(P, 'hot', 10.2, 2.2 + y, 1.7, .8, { edge: 0, glow: .4 + .25 * onde(p, 2) }); });
  V('nez-rouge', (P, p, g) => { const c = champi(g), x = c ? 1.9 : 5.8, y = c ? 2.4 : 1.4, r = (c ? 2.2 : 2.7) * (1 + .05 * onde(p, 2)); boule(P, 'cire', x, y, r, r * .96); point(P, x + .7, y - 1.2, 'eyewhite', .99); });
  V('cicatrice', (P) => { // du sourcil à la joue, recousue à la maison
    for (const q of [[[-3.4, -6.4], [-3, -2.8]], [[-2.8, 3], [-2.4, 7.6]]]) { P.path(q.map(([x, y]) => [x + .8, y]), 'scar', .8); P.path(q, 'scar', .04); } for (const [x, y] of [[-3.2, -4.6], [-2.7, 4.2], [-2.5, 6.4]]) P.line(x - 1.5, y + .4, x + 1.5, y - .4, 'scar', .1);
  });
  V('larme', (P, p) => { for (const [x, d] of [[-3.6, 0], [3.6, .5]]) { const u = part(p.ph + d + .3), k = min(1, .5 + u * 2.4), y = 3 + u * u * 8, X = x - u * .8 - p.v * u * 3; bloc(P, 'g8', [[0, -2.7], [.7, -1], [1.4, .5], [.9, 1.5], [0, 1.8], [-.9, 1.5], [-1.4, .5], [-.7, -1]].map(([a, b]) => [X + a * k - b * p.v * .3, y + b * k]), { b: .8, glow: .3 }); point(P, X - .5, y + .2, 'g8', .98); } });
  V('pansement', (P) => { tige(P, 'hBlanc', -8, 2, 1.4, -2.8, 5.8, 1.4, { bias: .06 }); tige(P, 'hBlanc', -8, 5.8, 1.4, -2.8, 2, 1.4, { bias: .06 }); motif(P, ['rr', 'rr'], -5.4, 3.9, { r: ['scar', .6] }); });
  V('paille', (P, p) => { const a = onde(p, 2) * .8 - p.v; P.path([[3.4, 4.8], [7.4, 4 + a * .4], [11, 2.2 + a]], 'hBlond', .7); for (const [x, y] of [[11, 1.8], [12.4, 1], [12, 2.4], [13.6, .4]]) boule(P, 'hBlond', x, y + a, .9, .8, { edge: 0, bias: .14 }); });

  /* ================= AU COU =================
     origine au milieu du cou ; ce qui pend balance et part vers l'arrière à la course */
  const ARC = [[-6, -1.6], [-3, 1.6], [1.6, 3], [5, 1.6], [6.6, -1.2]], arc = (u) => { const t = u * 4, i = min(3, floor(t)), f = t - i; return [ARC[i][0] + (ARC[i + 1][0] - ARC[i][0]) * f, ARC[i][1] + (ARC[i + 1][1] - ARC[i][1]) * f]; };
  /* les gens ont les poings devant la poitrine : tout se porte plus haut et plus serré ; le Champignon croise le bras juste dessous : ce qui pend reste au-dessus */
  const K = (nom, f, e = 1) => A(nom, 'cou', (P, p, g) => dans(P, gens(g) ? xf(-.2, -.6, 0, .86) : champi(g) ? xf(0, .8, 0, 1, e) : xf(), () => f(P, p, g)));
  /* un tour de cou plat ; pend(P, p, g, k, f) : f dans un repère qui balance, accroché devant */
  const collier = (P, m, h = 2, o) => galet(P, m, [[-6.6, -2], [-2, .8], [2, 1.6], [6.6, -1.6], [6.6, -1.6 + h], [2.4, 2 + h], [-2, 1.2 + h], [-6.6, -1.8 + h]], Object.assign({ b: 1, c: .3, edge: 1, shadow: [0, 1, .2] }, o));
  const pend = (P, p, g, k, f, a = 0, bas = 0) => { const c = champi(g); dans(P, xf(gens(g) ? 3 : c && a ? .4 : 2, c ? (bas ? terre(P) * bas : -.2) : gens(g) ? 1 : 2.4, k * (onde(p) * .12 + p.v * .5) + (c ? a : 0), c ? .86 : 1), f); };
  K('echarpe', (P, p) => {
    for (const d of [1, 0]) RIG.HUMAIN.ribbon(P, -4, d - .4, { w: 2.4, ang: PI * (.8 - d * .1) + p.v * (.36 + d * .1), bend: .4, amp: .4, ph: (p.ph + d * .2) * TAU, len: 15 - d * 4, k: 4 }, d ? 'C' : 'D', -.06 - d * .04, 5);
    galet(P, 'D', [[-7, -2], [0, -.2], [7, -2], [7.2, 1.4], [0, 4], [-7.2, 2]], { b: 2, c: .4, shadow: [0, 1, .2] }); P.path([[-6, .4], [0, 2.2], [6.4, 0]], null, -.16);
  });
  K('noeud-papillon', (P, p) => { const a = onde(p, 2) * .2 * (1 + p.v); collier(P, 'fang', 1.2); for (const s of [-1, 1]) { bloc(P, 'D', [[2.4, 2], [2.4 + s * 5.4, -1.2 - a], [2.4 + s * 5.8, 4.8 + a]], { b: 1.6, c: .4, bias: s * .05 }); point(P, 2.4 + s * 4, 1.8, 'fang', .85); } boule(P, 'D', 2.4, 2, 1.6, 1.8, { bias: .12 }); });
  K('cravate', (P, p) => {
    dans(P, xf(2.6, 2, onde(p) * .06 + p.v * .9), () => { bloc(P, 'D', [[-1.4, 0], [1.4, 0], [2.8, 7], [.2, 9.6], [-2.4, 7]], { b: 1.2, c: .3 }); for (const y of [3, 5.6]) P.line(-1.8, y + 1, 2, y - .8, 'C', .75); }); collier(P, 'fang', 1.2); bloc(P, 'D', [[1, .2], [4.4, .2], [3.7, 3.6], [1.7, 3.6]], { b: 1, bias: .08 });
    for (const s of [-1, 1]) bloc(P, 'fang', [[2.6 + s * .8, -.4], [2.6 + s * 4.4, -1.8], [2.6 + s * 3.2, 2.6]], { b: .8, edge: 1 });
  });
  K('medaille', (P, p, g) => { for (const x of [-6, 6.6]) P.begin().limb(x, -1.8, 1.1, gens(g) ? 3 : 2, 2, 1.1).commit('scarf', { edge: 1, bias: x * .01 }); pend(P, p, g, .5, () => { boule(P, 'gold', 0, 3.6, 3.4, 3.4); boule(P, 'gold', 0, 3.6, 2, 2, { edge: 1, bias: .1 }); motif(P, ['.a.', 'aaa', 'a.a'], 0, 3.6, { a: ['gold', .16] }); eclat(P, p, 2, 1.8, .2); }); });
  K('clochette', (P, p, g) => { collier(P, 'scarf', 2.2); pend(P, p, g, 1.6, () => { galet(P, 'gold', [[-1, 0], [1, 0], [2.6, 3], [3.6, 5.2], [-3.6, 5.2], [-2.6, 3]], { b: 1.6 }); P.line(-3, 4.8, 3, 4.8, 'gold', .2); boule(P, 'iron', onde(p, 2) * .8, 6.2, 1.1, 1.1, E1); if (part(p.ph * 2) < .3) leger(P, () => { P.line(-5, 4, -7, 3, 'gold', .9); P.line(5, 4, 7, 3, 'gold', .9); }); }); });
  K('collier-dents', (P, p) => { P.path(ARC, 'leather', .15); for (let i = 0; i < 7; i++) { const [x, y] = arc(.06 + i * .147), a = (i - 3) * .24, l = i === 3 ? 6 : 4.4; meche(P, 'fang', x, y - .4, sin(a) * l - p.v * 1.4, cos(a) * l + onde(p, 1, i * .1) * .3, 2.6, 0, { edge: 2 }); } }, .7);
  K('perles', (P, p) => { for (let i = 0; i < 8; i++) { const [x, y] = arc(i / 7), g = i === 4; boule(P, g ? 'D' : 'hBlanc', x, y + .4 + onde(p, 1, i * .1) * .2, g ? 2.2 : 1.6, g ? 2.2 : 1.6, { bias: i < 2 ? -.12 : 0 }); } }, .7);
  K('fraise', (P, p) => { const s = 1 + onde(p) * .03; P.begin(1); for (let i = 0; i < 9; i++) { const a = i / 8 * PI; P.ball(.4 + cos(a) * 8 * s, -.4 + sin(a) * 3.4, 2, 2.2); } P.ball(.4, 0, 8, 2.6).commit('hBlanc', { shadow: [0, 1, .24] }); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * PI; P.line(.4 + cos(a) * 5, -.6 + sin(a) * 1.4, .4 + cos(a) * 9.4 * s, sin(a) * 4.6, null, -.3); } });
  K('cle-cou', (P, p, g) => { P.path([[-5, -1.6], [2, 2.4], [6.4, -1.4]], 'leather', .2); pend(P, p, g, 1.2, () => { P.begin().limb(0, 3, 1, 0, 8.4, 1).limb(0, 8, .8, 2.4, 8, .8).limb(0, 6, .8, 2, 6, .8).commit('m1'); trou(P.begin().ball(0, 1.6, 2.7, 2.5), 0, 1.6, 1.2).commit('m1', { bias: .06 }); eclat(P, p, 1.4, .4, .1); }, -1.15); });
  K('guirlande', (P, p) => { // les ampoules s'allument l'une après l'autre
    for (const s of [0, 1]) { const q = ARC.map(([x, y]) => [x * 1.1, y + s * 3.4 * (1 - abs(x) / 9)]); fil(P, q, 'hVert', .3); for (let i = 0; i < 5; i++) { const u = (i + .5 + s * .5) / 5.6, t = min(3, floor(u * 4)), f = u * 4 - t, x = q[t][0] + (q[t + 1][0] - q[t][0]) * f, y = q[t][1] + (q[t + 1][1] - q[t][1]) * f, m = ['g7', 'g5', 'g3', 'g2'][(i + s) & 3], on = part(p.ph * 2 + i * .25 + s * .5) < .5; boule(P, m, x, y + 1.2, 1.2, 1.5, { edge: 1, glow: on ? .6 : .14 }); } }
  }, .7);
  K('medaillon', (P, p, g) => { P.path([[-5, -1.6], [2, 2.4], [6.4, -1.4]], 'gold', .3); pend(P, p, g, .8, () => { boule(P, 'gold', 0, 3.6, 3.6, 4); boule(P, 'G', 0, 3.6, 2.2, 2.6, { edge: 1, glow: .42 + .14 * onde(p) }); point(P, .8, 2.4, 'G', .98); boule(P, 'gold', 0, -.6, 1, 1, E1); }); });
  K('foulard', (P, p) => {
    for (const d of [0, 1]) meche(P, 'D', -5.6, 0, -5.6 - p.v * 3, 4 - p.v * 5 + d * 2.6 + onde(p, 1, d * .2), 2.8, 1, { bias: -.1 - d * .06 }); const y = 9.4 - p.v * 1.4 + onde(p) * .4; galet(P, 'D', [[-6.8, -2], [0, -.4], [6.8, -2], [6.6, 1], [4, 5.4], [1.8, y], [-1.6, 5.6], [-5.6, 2]], { b: 2, c: .4, shadow: [0, 1, .2] });
    P.path([[-6, .4], [0, 1.6], [6, .2]], null, -.16); for (const [x, Y] of [[-2.4, 3], [1, 3.4], [4, 2.8], [1.4, 6.4]]) point(P, x, Y, 'fang', .9);
  });
  K('etiquette', (P, p, g) => { P.path([[-4.6, -1.6], [2, 2.6], [6, -1.4]], 'scarf', .5); pend(P, p, g, 1.6, () => { bloc(P, 'fang', [[1, 0], [3.4, 1.8], [3, 8.6], [-3, 8.4], [-1.6, 1.6]], { b: .8, bias: -.1 }); point(P, .8, 1.8, 'ink', .1); P.line(-1, 4.2, 2, 4.4, 'ink', .4); P.line(-1.4, 6.2, 1.2, 6.4, 'scarf', .4); }, 0, .42); });

  /* ================= DANS LE DOS =================
     origine entre les épaules ; le corps cache tout ce qui est à droite de x = −3, l'objet part vers x négatif et rebondit un peu à chaque pas */
  const D = (nom, f, k = .5) => A(nom, 'dos', (P, p, g) => dans(P, xf(0, (.3 * onde(p) + abs(onde(p)) * max(0, p.v) * 1.6) * k, -p.v * .06 * k), () => f(P, p, g)));
  D('sac', (P, p) => { // la couverture roulée dessus, la gamelle dessous
    boule(P, 'D', -8.6, -7.6, 6.4, 3); for (const x of [-12, -5.4]) P.line(x, -10, x, -5, 'leather', .3); galet(P, 'hBure', [[-15, -4], [-9, -6], [-2, -4.4], [-1, 5], [-4, 9], [-11, 9.4], [-15.4, 5.6]], { b: 3, c: .6 }); galet(P, 'leather', [[-15.6, -4], [-9, -6.4], [-2, -5], [-2.4, .6], [-8.6, 2.6], [-15, 1]], { b: 1.6, c: .4, edge: 1, bias: .04 });
    galet(P, 'hBure', [[-14, 3.4], [-9, 4], [-8.6, 8], [-13.4, 8]], { b: 1, bias: .1 }); boule(P, 'gold', -8.6, 2.2, 1.2, 1.2, E1); dans(P, xf(-15, 4, onde(p, 2) * .2 + p.v * .5), () => { boule(P, 'iron', 0, 3.4, 2.8, 2.8); boule(P, 'iron', .2, 3.2, 1.6, 1.6, { edge: 1, bias: -.2 }); });
  });
  D('cape', (P, p) => {
    const L = max(10, min(33, terre(P) - 1)), v = max(0, p.v), q = (u, s) => [(s ? -4 - 8 * u : 4 - 3 * u) - v * L * (s ? .62 : .3) * u ** 1.2 + onde(p, 1, u * .7) * u * (1 + v * 2), -3 + L * u * (1 - (s ? .34 : .12) * v * u) + (s ? onde(p, 1, .3 + u * .5) * v * 2 * u : 0)];
    const U = [0, .25, .5, .75, 1]; P.begin().poly(spline(U.map((u) => q(u, 1)).concat(U.map((u) => q(1 - u, 0))), true, 2), { bevel: 3, curve: .5 }); const id = P.commit('D'); for (const f of [.28, .55, .8]) P.path(U.slice(1).map((u) => { const a = q(u, 1), b = q(u, 0); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }), null, f === .55 ? .1 : -.16);
    P.begin(); for (let i = 0; i < 6; i++) { const a = q(.96, 1), b = q(.96, 0), x = (f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; P.limb(...x(i / 6), 1.1, ...x((i + 1) / 6), 1.1); } P.commit('C', { only: [id] }); galet(P, 'C', [[-6.4, -3], [-2, -5.6], [4, -5], [4, -1.6], [-4, -.6]], { b: 1.4, bias: .06 });
  }, 0);
  D('carquois', (P, p) => {
    const t = onde(p, 2) * .4 * (1 + 2 * abs(p.v)); for (const [x, y, m, b] of [[-14.4, -10, 'C', -.1], [-11.6, -13, 'D', 0], [-8, -11.4, 'fang', -.06]]) { P.line(-8, -2, x, y + t, 'wood', .7); for (const s of [-1, 1]) meche(P, m, x * .94 - .4, y * .9 + t + 1.4, s * 2.2 - 1.6, -4.4, 3, s * .6, { edge: 1, bias: b }); }
    P.begin().limb(-4, 9, 2.6, -8.8, -5, 3.8).commit('leather'); P.begin().limb(-11.6, -4.6, 1.5, -6, -6.4, 1.5).commit('gold', { edge: 1 }); P.line(-7.4, 5, -3, 3.4, 'gold', .5); for (const u of [.2, .5]) point(P, -7.4 + u * 3, -1 + u * 9, 'gold', .8);
  });
  D('ailes-papillon', (P, p) => {
    const bat = p.v > .3 ? .8 + .2 * onde(p, 2) : .9 + .1 * onde(p); for (const s of [1, 0]) dans(P, xf(s * 1.4 - 1, 0, -.16 - s * .16 + .08 * onde(p), bat * (s ? .88 : 1), 1), () => {
      const o = { b: 2, c: .4, n: 2, bias: s ? -.14 : 0 }; galet(P, 'C', [[-1, 1], [-9, 0], [-17, 3], [-20, 9], [-14, 13], [-6, 9]], o); if (!s) boule(P, 'G', -14.4, 7, 2, 2, { edge: 1, glow: .5 }); galet(P, 'D', [[-1, 2], [-6, -7], [-15, -15], [-24, -16], [-25, -8], [-19, -.4], [-9, 3]], o);
      if (!s) { boule(P, 'C', -18, -9.4, 3.6, 3.4, E1); boule(P, 'G', -18, -9.4, 1.8, 1.8, { edge: 0, glow: .6 }); for (const q of [[[-3, 0], [-9, -7], [-17, -14]], [[-3, .6], [-10, -2], [-20, -3]]]) P.path(q, 'D', .14); }
    });
  });
  D('ailes-mecaniques', (P, p) => { // des baleines de laiton, de la toile, et un rouage qui tourne vraiment
    const a = onde(p, p.v > .3 ? 2 : 1) * .2 + .1, W = [-11, -11], F = [[-26, -13], [-25, -2], [-18, 6], [-9, 9], [-1, 5]], m = (i) => [0, 1].map((j) => (F[i][j] + F[i + 1][j]) * .42 + W[j] * .16);
    for (const s of [1, 0]) dans(P, xf(s * 2 - 1, -s * 1.6, a - s * .2), () => {
      const o = { bias: s ? -.16 : 0, b: .8, edge: 1 }; bloc(P, 'D', [W, F[0], m(0), F[1], m(1), F[2], m(2), F[3], m(3), F[4], [-1, 0]], o); if (!s) for (const i of [1, 3]) bloc(P, 'C', [W, F[i], m(i), F[i + 1]], o);
      for (const q of F.slice(0, 4)) P.line(...W, ...q, 'gold', s ? .3 : .55); P.begin(.4).limb(0, 0, 1.5, ...W, 1.5).limb(...W, 1.5, ...F[0], .8).commit('gold', { bias: o.bias }); boule(P, 'iron', ...W, 1.8, 1.8, E1);
    }); dans(P, xf(-3.6, .4, p.ph * TAU), () => { P.begin(); for (let i = 0; i < 4; i++) { const b = i * PI / 4; P.limb(cos(b) * 4.6, sin(b) * 4.6, .8, -cos(b) * 4.6, -sin(b) * 4.6, .8); } P.ball(0, 0, 3.2).commit('gold'); }); boule(P, 'iron', -3.6, .4, 1.3, 1.3, E1);
  });
  D('hotte', (P) => { // la récolte du jour
    for (const [x, y, m] of [[-12, -8, 'cire'], [-7, -9.6, 'cire'], [-3.4, -8, 'hBlond'], [-9.6, -7, 'hMousse']]) { boule(P, m, x, y, 2.7, 2.6); point(P, x + .6, y - 1, m, .97); } feuille(P, -6.4, -11.4, -3, -3, 2.4); const osier = { tex: (x, y) => ((floor(x / 2) + floor(y / 2)) & 1 ? .1 : -.12) }; bloc(P, 'hBlond', [[-15, -6], [-1.6, -6], [-3.4, 9.4], [-12.8, 9.4]], Object.assign({ b: 1.6, c: .7, bias: -.06 }, osier)); P.begin().limb(-15, -6, 1.4, -1.6, -6, 1.4).commit('hBure', { edge: 1, bias: .1 }); P.begin().limb(-13.6, 3, .8, -2.6, 3, .8).commit('hBure', { edge: 1 });
  });
  D('tonneau', (P, p) => {
    galet(P, 'wood', [[-13.4, -8], [-8, -9], [-2.6, -8], [-1, 0], [-2.6, 8.4], [-8, 9.6], [-13.4, 8.4], [-15.4, 0]], { b: 3.4, c: .7 }); for (const x of [-11.6, -8.4, -5.2]) P.path([[x + .4, -8], [x * 1.05, 0], [x + .4, 8.6]], null, -.2); for (const y of [-5.4, 5.4]) { P.begin(); const q = [[-14.6, y - .6], [-8, y + .6], [-1.6, y - .6]]; P.limb(...q[0], .9, ...q[1], .9).limb(...q[1], .9, ...q[2], .9).commit('iron', { edge: 1, bias: .06 }); }
    P.begin(.4).limb(-14, 2.6, 1, -18, 2.6, 1).limb(-17.4, .6, .7, -17.4, 4.4, .9).commit('gold'); const u = part(p.ph * 2); point(P, -17.4 - p.v * u * 4, 5.4 + u * u * 9, 'hOcre', .8);
  });
  D('parchemins', (P) => { // trois plans roulés dans un étui
    const rouleau = (x, y, X, Y, r, b) => { const a = Math.atan2(Y - y, X - x), s = sin(a) * r, c = cos(a) * r; bloc(P, 'fang', [[x + s, y - c], [X + s, Y - c], [X - s, Y + c], [x - s, y + c]], { b: 1.4, c: .7, bias: b - .1 }); boule(P, 'hToile', X, Y, r, 1.6, { r: a + PI / 2, edge: 1, bias: -.1 }); point(P, X, Y, 'leather', .2); const u = .72; P.begin().limb(x + (X - x) * u + s, y + (Y - y) * u - c, .7, x + (X - x) * u - s, y + (Y - y) * u + c, .7).commit('D', E1); };
    rouleau(-3, 2, -4.4, -15, 2.3, -.1); rouleau(-7, 2, -17, -8, 2.3, -.04); rouleau(-5, 2, -11.4, -14.4, 2.8, .06); P.begin().limb(-3.4, 9, 2.8, -8, -3, 4.2).commit('leather'); P.begin().limb(-11.6, -2, 1.3, -4.4, -4.8, 1.3).commit('gold', E1); boule(P, 'scarf', -6.4, 3, 1.6, 1.6, E1);
  });
  D('fanion', (P, p) => {
    const w = (u) => onde(p, 1, -u * .7) * (1 + u * 1.6), X = -12.4, Y = -33; P.begin().limb(-3, 9, 1, X, Y, .8).commit('wood'); boule(P, 'gold', X, Y - 1, 1.6, 1.8); const H = [], B = []; for (let i = 0; i <= 5; i++) { const u = i / 5; H.push([X + .4 - u * 17, Y + 1.4 + w(u)]); B.push([X + 2 - u * 17, Y + 11.4 + w(u) - u * 1.4]); } P.begin().poly(H.concat([[X - 12, Y + 6 + w(.7)]], B.reverse()), { bevel: 1.2, flat: [.1, -.2] }); const id = P.commit('D', { tex: (x) => sin((x - P.ox) * .5 + p.ph * TAU) * .1 });
    P.begin().limb(X, Y + 6.4 + w(0), 1.4, X - 14, Y + 6 + w(.8), 1.4).commit('C', { only: [id], edge: 0 });
  });
  D('cle-remontage', (P, p) => { // on l'entend cliqueter
    const c = cos(p.ph * TAU); P.begin().limb(-2, 1, 1.6, -9, 1, 1.4).commit('gold', { bias: -.08 }); boule(P, 'iron', -4, 1, 1.2, 2.6, E1); for (const s of c > 0 ? [-1, 1] : [1, -1]) { const h = abs(c), y = 1 + s * c * 5.6; if (h > .3) trou(P.begin().ball(-11.6, y, 4.2, 1 + 4 * h), -11.6, y, 2, max(.4, 2.6 * h - .6)).commit('gold', { bias: s * c > 0 ? -.1 : .06 }); else boule(P, 'gold', -11.6, y, 4.2, 1.2); } boule(P, 'gold', -10.6, 1, 2, 2, { bias: .06 }); if (abs(c) > .9) point(P, -13.6, 1 - 6.4 * abs(c), 'eyewhite', .98);
  });
  D('bouclier-dos', (P) => { boule(P, 'iron', -8.4, 1, 8.4, 9.6); const id = boule(P, 'D', -8.4, 1, 6.8, 8, E1); for (const s of [0, 1]) P.begin().poly(s ? [[-8.4, 1], [0, 1], [0, 12], [-8.4, 12]] : [[-8.4, 1], [-17, 1], [-17, -9], [-8.4, -9]], { bevel: 0, flat: [0, 0] }).commit('C', { only: [id], edge: 1 }); boule(P, 'gold', -8.4, 1, 2.6, 2.9); point(P, -8, 0, 'gold', .98); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .4; point(P, -8.4 + cos(a) * 7.7, 1 + sin(a) * 8.9, 'gold', .85); } });
  D('luth', (P, p) => dans(P, xf(-8, 4, -.62), () => {
    P.begin(.6).limb(0, -4, 1.4, 0, -15, 1.2).limb(0, -15, 1.3, -3.4, -17.6, 1.1).commit('leather', { bias: .04 }); for (const y of [-14, -16.4]) for (const s of [-1, 1]) point(P, s * 2.6 - (y < -15 ? 1.6 : 0), y, 'fang', .9); galet(P, 'wood', [[0, -8], [4.6, -3.4], [6.4, 2], [3.6, 6.8], [0, 7.6], [-3.6, 6.8], [-6.4, 2], [-4.6, -3.4]], { b: 3.4, c: .5, bias: .16 }); boule(P, 'ink', 0, -.6, 2.4, 2.4, E1); tige(P, 'leather', -2.6, 4.6, .8, 2.6, 4.6, .8, E1); P.line(onde(p, 5) * .3, -14, 0, 4, 'gold', .92);
  }));
  D('horloge', (P, p) => { // il est toujours l'heure de quelque chose
    bloc(P, 'wood', [[-15, 10], [-15, -7], [-8.4, -12], [-1.4, -7], [-1.4, 10]], { b: 1.4, c: .3 }); boule(P, 'gold', -8.2, -3.4, 5.2, 5.2); boule(P, 'fang', -8.2, -3.4, 4, 4, { edge: 1, bias: -.1 }); for (const [a, l] of [[p.ph * TAU - PI / 2, 3.2], [-.5, 2.2]]) P.line(-8.2, -3.4, -8.2 + cos(a) * l, -3.4 + sin(a) * l, 'ink', .08); for (let i = 0; i < 4; i++) point(P, -8.2 + cos(i * PI / 2) * 3.4, -3.4 + sin(i * PI / 2) * 3.4, 'scarf', .4);
    bloc(P, 'ink', [[-12, 3], [-4.4, 3], [-4.4, 8.6], [-12, 8.6]], { b: 0, edge: 1 }); const x = -8.2 + onde(p, 1) * 2.2; P.line(-8.2, 3, x, 6, 'gold', .6); boule(P, 'gold', x, 6.4, 1.5, 1.5, E1);
  });
  D('fagot', (P) => { // du bois sec, pour ce soir
    for (const [x, X, y, r, b] of [[-15, -2, 7.4, 2.6, -.1], [-17, -1, 3, 2.7, 0], [-15.4, -1, -1.6, 2.6, -.04], [-17.4, -2, -6, 2.6, .04], [-13.4, -2, -9.8, 2, .02]]) { P.begin().limb(x, y, r, X, y - .6, r).commit('wood', { bias: b }); boule(P, 'hBlond', x - .4, y, 1.5, r - .3, { edge: 1 }); point(P, x - .4, y, 'wood', .55); P.line(x + 4, y - .6, x + 8, y - .8, null, -.2); } feuille(P, -9, -11, -5, -3, 2.8); for (const x of [-11.4, -5]) P.begin().limb(x, -11.6, .8, x + .4, 9.6, .8).commit('hToile', { edge: 1, bias: .1 });
  });
  D('marmite', (P, p) => { vapeur(P, p, -9, -10, 3, 12); P.begin(.4).limb(-5.4, -6, .9, -2.4, -15, .9).commit('wood'); boule(P, 'iron', -8.4, 1.6, 7.6, 7.4); P.begin().ball(-8.4, -5, 7, 2.4).commit('iron', { bias: .1 }); boule(P, 'D', -8.4, -5.2, 5.4, 1.5, { edge: 1, bias: .06 }); const u = part(p.ph * 2); if (u < .7) boule(P, 'D', -10 + (p.ph > .5 ? 3 : 0), -5.6, .8 + u * 1.2, .8 + u, { edge: 0, bias: .2 }); for (const x of [-13, -4.6]) tige(P, 'iron', x, 7.4, 1.1, x + (x < -8 ? -1 : 1), 10, 1); boule(P, 'gold', -15, -2, 1.4, 1.4, E1); });
  D('bouquet', (P, p) => {
    for (const [x, y, dx, dy] of [[-15, -6, -5, -1.4], [-5, -12, 1, -6], [-13, -12, -5, -5]]) feuille(P, x, y, dx, dy, 3); [[-15.4, -6.4, 5, 'hAzur'], [-4.4, -8.4, 5, 'fang'], [-8.4, -14.4, 5.4, 'D'], [-10, -6.4, 5.4, 'hPivoine']].forEach(([x, y, r, m], i) => corolle(P, x + onde(p, 1, i * .2) * .4 - p.v * 1.4, y, r, m, 'gold', i)); bloc(P, 'hToile', [[-16, -1.4], [-10, -3], [-4, -3.4], [-1.6, -2], [-3.6, 9.6], [-6, 9.8]], { b: 1.4, c: .4 }); P.path([[-12, -1.4], [-7, 4], [-5, 9]], null, -.16); tige(P, 'D', -9.8, 4.4, 1.2, -2.8, 3, 1.2, E1);
  });
  D('ballons', (P, p) => {
    [[-19, -22, 'C', .3], [-8.6, -31, 'G', .6], [-14, -28, 'D', 0]].forEach(([x, y, m, d]) => { const X = x - p.v * 7 + onde(p, 1, d) * 1.2, Y = y + p.v * 7 + onde(p, 1, d + .3) * .8; fil(P, spline([[-3, 1], [(X - 3) * .5 + 1, Y * .4], [X + .4, Y + 6.4]], false, 3), 'fang', .7); bloc(P, m, [[X - 1.2, Y + 7.4], [X + .2, Y + 5.6], [X + 1.4, Y + 7.4]], { b: .6, glow: .4 }); boule(P, m, X, Y, 5.2, 6.2, { glow: .5 }); point(P, X + 1.8, Y - 3, 'eyewhite', .98); point(P, X + 2.4, Y - 2, 'eyewhite', .9); });
  }, 0);
  D('coussin', (P, p) => { const a = onde(p) * .3; for (const [x, y] of [[-16.4, -7.4], [-16.6, 9.6], [-1, -8]]) meche(P, 'gold', x, y, x < -8 ? -3 : 1, y < 0 ? -2 : 3, 3, 0); const id = galet(P, 'D', [[-17, -8 - a], [-8.6, -6.4], [-.6, -8.4 - a], [-2, 1], [-.6, 10 + a], [-8.6, 8.4], [-17, 10 + a], [-15.4, 1]], { b: 5, c: .8 }); for (const x of [-12.6, -5.4]) P.begin().limb(x, -9, .9, x, 11, .9).commit('C', { only: [id], edge: 0 }); boule(P, 'gold', -9, 1, 1.3, 1.3, E1); P.path([[-11, -1], [-9, 1], [-7, -1.4]], null, -.16); });

  /* ================= DANS LA MAIN =================
     la paume est à l'origine : ce qui se tient laisse voir le poing, ce qui se pose est au-dessus ; tout tient à moins de 13 au-dessous (les petits ont la main basse) */
  const M = (nom, f) => A(nom, 'main', f), manche = (P, m, x, y, X, Y, r = .9) => { const a = 1.7 / Math.hypot(X - x, Y - y), u = -y / (Y - y); tige(P, m, x, y, r, x + (X - x) * (u - a), y + (Y - y) * (u - a), r); tige(P, m, x + (X - x) * (u + a), y + (Y - y) * (u + a), r, X, Y, r); };
  M('lanterne', (P, p) => dans(P, xf(.4, 0, onde(p) * .1 + p.v * .4), () => {
    P.path([[-3.4, 4], [-2.4, 1.4], [0, .4], [2.4, 1.4], [3.4, 4]], 'iron', .7); bloc(P, 'iron', [[-1.4, 2], [1.4, 2], [4.8, 5], [-4.8, 5]], { b: .8 }); bloc(P, 'hot', [[-3.4, 5], [3.4, 5], [4.2, 10.6], [-4.2, 10.6]], { b: 0, glow: .44 + .08 * onde(p, 3) }); feu(P, { ph: p.ph, v: 0 }, 0, 10.4, 3.8, 5); P.line(-3, 5, -3.8, 10, 'iron', .5); P.line(3, 5, 3.8, 10, 'iron', .3); bloc(P, 'iron', [[-5, 10.4], [5, 10.4], [4.2, 13], [-4.2, 13]], { b: .8 });
  }));
  M('livre', (P, p) => { // il tourne ses pages tout seul
    dans(P, xf(3.4, -2.6, -.08 + onde(p) * .04), () => { bloc(P, 'D', [[-9, -6], [0, -3], [9, -6.6], [9.4, 1.4], [0, 4.6], [-9.4, 1.8]], { b: .8, bias: -.06 }); for (const s of [-1, 1]) { galet(P, 'fang', [[0, -3.6], [s * 4, -6.4], [s * 8.2, -6.6], [s * 8.4, .2], [s * 4, .4], [0, 3]], { b: 1.4, bias: s < 0 ? -.16 : -.02, edge: 1 }); for (const y of [-4, -2]) P.line(s * 3, y - .4, s * 6.6, y - 1.2, 'leather', .55); } const c = cos(p.ph * TAU), h = abs(sin(p.ph * TAU)); if (sin(p.ph * TAU) > 0) bloc(P, 'fang', [[0, -3.4], [c * 8, -6 - h * 4], [c * 8, .4 - h * 4], [0, 3]], { b: .4, edge: 1 }); P.line(0, -3, 0, 3, 'fang', .1); });
  });
  M('chope', (P, p) => {
    const y = -abs(onde(p)) * .6; trou(P.begin().ball(-.6, -2.4 + y, 3.4, 3.4), -.4, -2.4 + y, 1.8, 2).commit('iron'); bloc(P, 'wood', [[1, -7.4 + y], [9.4, -7.4 + y], [8.8, 3 + y], [1.6, 3 + y]], { b: 1.4, c: .7 }); for (const x of [3.6, 6.2]) P.line(x, -7 + y, x, 2.4 + y, null, -.2); for (const Y of [-5, .8]) tige(P, 'gold', 1.4, Y + y, .8, 8.8, Y + y, .8, E1);
    P.begin(1).ball(2.4, -8.4 + y, 2, 1.8).ball(5, -9 + y, 2.4, 2.2).ball(8, -8.2 + y, 2.1, 1.8).commit('hBlanc', { bias: -.04 }); const u = part(p.ph); tige(P, 'hBlanc', 8.8, -7.6 + y, 1, 8.8, -6.4 + u * 4 + y, 1, { edge: 1, bias: -.08 });
  });
  M('bouclier', (P, p) => dans(P, xf(6.6, .4, onde(p) * .03 + p.v * .08), () => { // écartelé, bordé, bosselé
    const E = (k) => spline([[-6.6, -8], [0, -9], [6.6, -8], [7, 0], [0, 10]].map(([x, y]) => [x * k, y * k]), true, 1); bloc(P, 'gold', E(1), { b: 1.6 }); const id = bloc(P, 'D', E(.78), { b: 2, c: .4, edge: 1 }); for (const s of [0, 1]) P.begin().poly(s ? [[0, 0], [9, 0], [9, 12], [0, 12]] : [[0, 0], [-9, 0], [-9, -12], [0, -12]], { bevel: 0, flat: [0, 0] }).commit('C', { only: [id] }); boule(P, 'gold', 0, 0, 2.4, 2.4); point(P, .4, -.8, 'gold', .99);
  }));
  M('parapluie', (P, p) => { // ouvert, même quand il fait beau
    dans(P, xf(0, 0, .5 + p.v * .1 + onde(p) * .04), () => { manche(P, 'wood', 0, 8, 0, -22, .8); P.begin(.4).limb(0, 8, .9, -1.4, 10, .9).limb(-1.4, 10, .9, -3.4, 8.6, .8).commit('wood'); P.begin().poly(spline([[-12.4, -14.6], [-9, -21.6], [0, -25.4], [9, -21.6], [12.4, -14.6]], false, 4).concat([[8.4, -16.6], [4.2, -14.4], [0, -16.6], [-4.2, -14.4], [-8.4, -16.6]]), { bevel: 3, curve: .6 }); const id = P.commit('D'); for (const s of [-1, 1]) P.begin().poly([[0, -25.4], [s * 4.2, -14], [s * 8.6, -16]], { bevel: 0 }).commit('C', { only: [id] }); boule(P, 'gold', 0, -26, 1.1, 1.6); });
  });
  M('fleur-main', (P, p) => { const a = onde(p) * .8 - p.v * 2; P.path([[-1, 9], [-.4, 2.4]], 'hVert', .4); P.path([[.6, -2], [a * .4 + 2, -5], [a + 4, -7.4]], 'hVert', .5); feuille(P, -.8, 6, -5, -2, 2.8, .6); feuille(P, .4, 4.6, 5, -1.4, 2.8, -.6); corolle(P, a + 4.4, -9.4, 5.6, 'D'); const u = part(p.ph + .5); if (u < .75) motif(P, ['aa', '.a'], a + 8 + sin(u * 8) * 2, -6 + u * 16, { a: ['D', .75] }); });
  M('bourse', (P, p) => { // une pièce saute, retombe, et recommence
    const u = p.ph, y = -5 - 13 * 4 * u * (1 - u), l = abs(cos(u * TAU * 2)); if (y < -5) { boule(P, 'gold', 2, y, .8 + 1.9 * l, 2.7, { bias: l < .4 ? .2 : 0 }); if (l > .5) point(P, 2, y, 'gold', .25); } galet(P, 'leather', [[-.4, -1.4], [2, -.4], [4.4, -1.4], [7.4, 4], [7, 9], [2, 11], [-3, 9], [-3.4, 4]], { b: 3, c: .6 }); galet(P, 'leather', [[-2, -4.4], [2, -3.4], [6, -4.6], [4, -1], [0, -1]], { b: 1, bias: .06 }); tige(P, 'gold', -.4, -.9, .9, 4.4, -.9, .9, E1); motif(P, ['.o.', 'ooo', '.o.'], 2, 5.6, { o: ['gold', .85] });
  });
  M('potion', (P, p) => { // ça bouillonne ; il ne faut pas secouer
    dans(P, xf(2.4, -2, onde(p) * .06 + p.v * .2), () => { P.begin(.8).ball(0, -4, 5.6, 5.4).limb(0, -8, 1.8, 0, -12, 1.8).commit('g8', { glow: .2 }); const id = P.begin().ball(0, -4, 4.4, 4.2).commit('G', { edge: 0, glow: .45 }); P.begin().ball(0, -8.6 + onde(p, 2) * .3, 6, 2.4).commit('g8', { only: [id], glow: .12 }); for (let i = 0; i < 3; i++) { const u = part(p.ph * 2 + i / 3); point(P, -2 + i * 2, -1 - u * 5, 'G', .97); } point(P, 2.6, -6.4, 'eyewhite', .98); point(P, 1.8, -7.2, 'eyewhite', .9); bloc(P, 'wood', [[-1.6, -14.8], [1.6, -14.8], [1.3, -12], [-1.3, -12]], { b: .6 }); tige(P, 'gold', -1.8, -11.6, .8, 1.8, -11.6, .8, E1); }); const u = part(p.ph + .4); vapeur(P, p, 2.4, -17, 2, 7, 'hSpectre');
  });
  M('cloche', (P, p) => dans(P, xf(0, 0, onde(p, 2) * .3 + p.v * .2), () => { tige(P, 'wood', 0, -4.6, 1.1, 0, -1.8, 1); tige(P, 'gold', 0, 1.8, 1, 0, 3, 1.2); boule(P, 'iron', -onde(p, 2) * 2.4, 11.4, 1.5, 1.5); galet(P, 'gold', [[-1.6, 2.4], [1.6, 2.4], [3.4, 5], [4, 8.6], [5.8, 11], [-5.8, 11], [-4, 8.6], [-3.4, 5]], { b: 2.4, c: .5 }); P.line(-5, 10, 5, 10, 'gold', .2); if (abs(onde(p, 2)) > .7) leger(P, () => { const s = onde(p, 2) > 0 ? 1 : -1; P.line(s * 7.4, 10, s * 9.6, 11, 'gold', .92); P.line(s * 7.4, 7, s * 10, 6.4, 'gold', .92); }); }));
  M('balai', (P, p) => dans(P, xf(0, 0, .3 + onde(p) * .03 + p.v * .1), () => { manche(P, 'wood', 0, 11, 0, -9, 1); P.begin(.6); for (let i = 0; i < 5; i++) P.lock((i - 2) * 1.2, -8, (i - 2) * 2 + onde(p, 1, i * .1) * .4 - p.v * 2, -12 + abs(i - 2) * 1.4, 4.4, (i - 2) * .4); P.commit('hBlond'); for (const x of [-3, -1, 1.4, 3.4]) P.line(x * .8, -10.4, x * 1.6, -17, null, -.24); tige(P, 'D', -3, -8.6, 1.3, 3, -8.6, 1.3, E1); }));
  M('poisson', (P, p) => { // frais du matin, et pas d'accord
    const a = onde(p, 2) * .16; dans(P, xf(2, -1, -.5 + a * .5), () => { for (const s of [-1, 1]) meche(P, 'hAzur', -4.6, 0, -5.4, s * 3.6 + a * 14, 3.4, s, { bias: -.06 }); meche(P, 'hAzur', 3, -3.4, -5, -3.4, 4, 1, { bias: -.1 }); const id = galet(P, 'hAzur', [[-6, -.6], [0, -4.4], [7, -3.8], [11.4, .4], [7, 4], [0, 4], [-6, .8]], { b: 3, c: .6 }); P.begin().ball(4, 4, 8, 3.6).commit('hArgent', { only: [id], bias: .1 }); P.path([[6, -3], [4.8, 0], [6, 3]], 'hAzur', .12); boule(P, 'eyewhite', 8, -1.2, 1.3, 1.3, E1); point(P, 8.4, -1.2, 'ink', .05); for (const x of [-2, .6, 3]) P.path([[x, -2], [x - .8, -.6], [x, .8]], 'hAzur', .16); });
    const u = part(p.ph * 2); point(P, 4 - p.v * u * 4, 4 + u * u * 8, 'g8', .8);
  });
  M('drapeau', (P, p) => { // au vent d'arrière au repos ; à la charge la hampe s'incline et l'étoffe traîne
    const c = p.v > .6, t = c ? .85 : .1, L = 27, T1 = [sin(t) * L, -cos(t) * L], d = c ? -1 : 1; manche(P, 'wood', -sin(t) * 11, cos(t) * 11, ...T1, .9); boule(P, 'gold', T1[0], T1[1] - .6, 1.6, 1.8); const w = (u) => onde(p, 2, -u * .8) * (.4 + u * 1.8), H = [], B = [], n = 5; for (let i = 0; i <= n; i++) { const u = i / n; H.push([T1[0] - sin(t) * 1.6 + d * u * 17, T1[1] + cos(t) * 1.6 + w(u) + u]); B.push([T1[0] - sin(t) * 12 + d * u * (c ? 12 : 17), T1[1] + cos(t) * 12 + w(u) + u * (c ? 4 : 1)]); }
    const id = P.begin().poly(H.concat(B.slice().reverse()), { bevel: 1.4 }).commit('D', { tex: (x) => sin((x - P.ox) * .5 * d - p.ph * TAU * 2) * .1 }), m = (i) => [(H[i][0] + B[i][0]) / 2, (H[i][1] + B[i][1]) / 2]; P.begin(); for (let i = 0; i < n; i++) P.limb(...m(i), 1.7, ...m(i + 1), 1.7); P.commit('C', { only: [id] });
  });
  M('canne-peche', (P, p) => { // ça mord
    const a = onde(p) * .8 - p.v * 3, X = 19 + a * .4, Y = 3 + abs(onde(p, 3)) * -1.4; manche(P, 'wood', -4, 6, 7, -10, .9); P.path(spline([[7, -10], [13, -16], [17, -16.6 + a * .3]], false, 4), 'wood', .6); boule(P, 'iron', 2.4, -1.4, 1.5, 1.5, E1); fil(P, [[17, -16.6 + a * .3], [18 + a * .3, -6], [X, Y - 3]], 'fang', .8);
    dans(P, xf(X, Y, 1.5 + onde(p, 2) * .4), () => { for (const s of [-1, 1]) meche(P, 'D', 3.6, 0, 3.6, s * 2.6, 2.4, 0, E1); galet(P, 'D', [[-3.4, 0], [0, -2.6], [4, -.4], [4, .4], [0, 2.6]], { b: 1.6 }); }); point(P, X - .4, Y - 1.4, 'ink', .05);
  });
  M('parchemin', (P, p) => { // la quête, en toutes lettres
    const a = onde(p) * .5 - p.v * 2; bloc(P, 'fang', [[-3, -9], [9, -9.6], [9.4 + a * .5, 5], [-2.6 + a * .5, 5.6]], { b: 1, c: .3, bias: -.08 }); for (const [y, l] of [[-6, 7], [-3.6, 8], [-1.2, 6], [1.2, 4]]) P.line(-.6, y, -.6 + l, y - .3, 'leather', .4); tige(P, 'hToile', -3.4, -9.6, 1.6, 9.6, -10.2, 1.6, { bias: .1 }); tige(P, 'hToile', -3 + a, 6, 1.6, 9.8 + a, 5.4, 1.6, { bias: .04 }); boule(P, 'cire', 7 + a * .4, 2.6, 1.9, 1.9, E1); for (const s of [0, 1]) P.line(6.4 + s * 1.6, 4, 6 + s * 2.6, 8, 'scarf', .5);
  });
  M('torche', (P, p) => { manche(P, 'wood', -2, 9, 3, -8, 1.2); boule(P, 'hToile', 3, -8, 2.9, 2.5, { bias: -.14 }); feu(P, p, 3.4, -8, 9, 14); leger(P, () => { for (let i = 0; i < 3; i++) { const u = part(p.ph + i / 3); P.dot(3 + sin(i * 4 + u * 4) * 3 - p.v * u * 12, -16 - u * 10, 'hot', .9 - u * .6); } }); });
  M('eventail', (P, p) => dans(P, xf(0, 0, .5 + onde(p, 2) * .2 + p.v * .1), () => {
    const R = 13, n = 6, q = (i, r) => { const a = -PI / 2 + (i / n - .5) * 2.4; return [cos(a) * r, sin(a) * r]; }; for (let i = 0; i < n; i++) bloc(P, i & 1 ? 'C' : 'D', [q(i, 3), q(i, R), q(i + .5, R - 1.2), q(i + 1, R), q(i + 1, 3)], { b: 1, edge: 1 }); for (let i = 0; i <= n; i++) P.line(...q(i, 1.6), ...q(i, R - .6), 'gold', i & 1 ? .4 : .75); boule(P, 'gold', 0, -1, 1.4, 1.4, E1);
  }));
  M('peluche', (P, p) => dans(P, xf(0, 0, onde(p) * .12 + p.v * .6), () => { // tenue par la patte, comme il se doit
    const o = { bias: -.04 }; tige(P, 'hBure', .4, 1.8, 1.4, 2, 5, 1.5, o); for (const x of [.4, 4]) tige(P, 'hBure', x, 9, 1.6, x + (x < 2 ? -1 : 1), 12, 1.6, o); boule(P, 'hBure', 2.2, 8.4, 3.2, 3.4); boule(P, 'hToile', 2.4, 8.8, 1.8, 2, { edge: 0 }); tige(P, 'hBure', 4.4, 6.8, 1.3, 7, 8.4, 1.4, o); for (const x of [.8, 6]) boule(P, 'hBure', x, 1.4, 1.5, 1.5, o); boule(P, 'hBure', 3.4, 3.6, 3.4, 3); boule(P, 'hToile', 4.2, 4.6, 1.5, 1.1, { edge: 0 }); point(P, 2.4, 3.2, 'ink', .05); point(P, 5.2, 3.2, 'ink', .05); point(P, 4.2, 4, 'ink', .05); tige(P, 'D', 1.4, 6.2, .8, 4.4, 6.2, .8, E1);
  }));
  M('miroir', (P, p) => dans(P, xf(0, 0, .34 + onde(p) * .03), () => { manche(P, 'gold', 0, 7, 0, -4.4, 1); boule(P, 'gold', 0, -11, 5.8, 7); boule(P, 'hAzur', 0, -11, 4.2, 5.4, { edge: 1, bias: .16 }); const u = part(p.ph + .2) * 12 - 6; for (const d of [0, 1.4]) if (abs(u + d) < 3.6) P.line(u + d - 1.6, -9, u + d + 1.6, -13.4, 'eyewhite', d ? .7 : .98); boule(P, 'D', 0, -18, 1.5, 1.5, E1); }));
  M('loupe', (P, p) => dans(P, xf(0, 0, .4 + onde(p) * .04), () => { manche(P, 'wood', 0, 7, 0, -4, 1.2); trou(P.begin().ball(0, -10, 6.2, 6.2), 0, -10, 4.5).commit('gold'); P.path([[-3, -10.4], [-2, -12.6], [0, -13.6]], 'g8', .95); P.path([[1.4, -7], [2.6, -8], [3.4, -9.6]], 'g8', .5); eclat(P, p, 1.6, -12, .2); }));

  /* ================= AU SOL, DERRIÈRE LES PIEDS =================
     origine au sol ; ce qui a des pattes court avec lui, ce qui n'en a pas suit en sautillant */
  const court = (p) => p.ma > .5 || (p.wa === undefined && p.v > .9 && p.lean > .2), RECUL = { touffue: 11, raton: 11, toupet: 14, castor: 18, crins: 18, ecailles: 16, fine: 14 }; // une queue qui traîne cacherait tout : on recule
  const S = (nom, f) => A(nom, 'sol', (P, p, g) => dans(P, xf(-((g.allure && RECUL[g.allure.queue]) || 0), 0), () => f(P, p, g)));
  const I = (nom, f) => S(nom, (P, p, g) => { const c = court(p), s = c ? abs(onde(p)) : 0; dans(P, xf(0, -5 * s, c ? .16 * onde(p, 2) : 0, 1 + .08 * (c ? .5 - s : 0), 1 - .1 * (c ? .5 - s : 0)), () => f(P, p, g)); });
  /* quatre pattes au trot : i de 0 à 3 → avance et levée */
  const patte = (p, i, a = 3) => { const u = (p.ph * 2 + [0, .5, .5, 0][i]) * TAU; return [sin(u) * a, max(0, cos(u)) * -2]; };
  S('chat', (P, p) => { // il dort ; mais si l'on part sans lui, il galope
    const m = 'hRoux', raie = (q) => { for (const [x, y, X, Y] of q) P.line(x, y, X, Y, m, .2); }; if (court(p)) {
      const e = onde(p), q = chain(-7, -8, -2.6 + e * .3, 11, 5, -.8, .3, p.ph * TAU, 3); P.begin(.4); q.slice(1).forEach((c, i) => P.limb(q[i][0], q[i][1], 1.4, c[0], c[1], 1.3)); P.commit(m, { bias: -.06 }); for (const [x, s, b] of [[-5, 1, -.12], [5, -1, -.12], [-6, 1, 0], [4, -1, 0]]) tige(P, m, x, -5, 1.6, x + s * e * -5 + (b ? 1 : 0), -.8, 1.1, { bias: b }); P.begin(1.4).ball(-4, -7, 4.4, 3.4).ball(3, -7.4 - e * .6, 4.2, 3.2).commit(m); raie([[-4, -10, -4, -7], [-1, -10, -1, -7.4], [2, -10, 2, -7.6]]);
      for (const x of [6, 9.6]) bloc(P, m, [[x - 1.4, -11 - e], [x, -15 - e], [x + 1.6, -11 - e]], { b: .6 }); boule(P, m, 8, -10 - e, 3.6, 3); boule(P, 'fang', 9.8, -8.8 - e, 1.8, 1.3, { edge: 0 }); point(P, 8.6, -10.4 - e, 'ink', .05); point(P, 11.4, -9.4 - e, 'scar', .5); return;
    }
    const r = 1 + .05 * onde(p), t = onde(p, 2) * (p.ph > .5 ? 1.4 : .3); boule(P, m, -.6, -4.4 * r, 8, 4.6 * r); raie([[-4, -8.4 * r, -5, -5.4], [-1, -9 * r, -1.6, -6], [2, -8.8 * r, 1.6, -6]]); P.begin(.6).limb(-7.4, -2.4, 1.6, -2, -.8, 1.6).limb(-2, -.8, 1.6, 2.4, -1.4 - t, 1.3).commit(m, { bias: .04 }); boule(P, 'fang', 2.8, -1.6 - t, 1.3, 1.1, { edge: 0 });
    for (const x of [3.6, 7.6]) bloc(P, m, [[x - 1.6, -6.6], [x + (p.ph > .8 && p.ph < .9 ? .8 : 0), -10], [x + 1.6, -6.4]], { b: .6 }); boule(P, m, 5.4, -4, 3.9, 3.3); boule(P, 'fang', 6.6, -2.6, 2, 1.4, { edge: 0 }); motif(P, ['k..k', '.kk.'], 5, -4, { k: ['ink', .1] }); point(P, 7.6, -3.4, 'scar', .5);
  });
  S('poule', (P, p) => {
    const c = court(p), b = c ? 0 : max(0, onde(p, 1, .1)) ** .5, pic = c ? 0 : b * (.86 + .14 * onde(p, 4)), hx = 6 + pic * 4, hy = -13 + pic * 10.4, a = c ? onde(p, 2) : 0; for (const [i, x] of [[0, -.6], [1, 1.8]]) { const [dx, dy] = c ? patte(p, i, 4) : [0, 0]; P.line(x, -4, x + dx, -1 + dy, 'gold', .5); P.line(x + dx - 1, -.6 + dy, x + dx + 2, -.6 + dy, 'gold', .7); }
    for (const [dx, dy, B] of [[-7, -6, -.1], [-8, -3, 0], [-7.4, -.4, -.06]]) meche(P, 'hBlanc', -3, -7, dx, dy, 4, 1, { bias: B }); P.begin(1.6).ball(0, -7, 6, 4.8).limb(3, -8, 2.8, hx, hy, 2).ball(hx, hy, 2.5, 2.4).commit('hBlanc'); for (const [x, y] of [[-.8, -2.2], [.8, -2.8], [2, -1.8]]) boule(P, 'cire', hx + x, hy + y, 1.1, 1.2, E1); bloc(P, 'gold', [[hx + 2, hy - 1], [hx + 5, hy + .6], [hx + 2, hy + 1.2]], { b: .6, edge: 1 }); boule(P, 'cire', hx + 2, hy + 2.4, .9, 1.4, E1); point(P, hx + 1, hy - .4, 'ink', .05); meche(P, 'hBlanc', 2, -8.4, -8, 2 - (c ? 5 + 5 * a : 0), 5, -1, { bias: -.1 });
    if (!c && b > .9) for (const x of [9.4, 12]) point(P, x, -1.4 - (p.ph * 40 % 2), 'hBlond', .8);
  });
  I('caisse', (P, p) => { // quelque chose regarde dehors
    bloc(P, 'wood', [[-8, -13], [8, -13], [8, 0], [-8, 0]], { b: 1, bias: -.12 }); bloc(P, 'ink', [[-6, -10], [6, -10], [6, -5.4], [-6, -5.4]], { b: 0, edge: 0 }); const u = part(p.ph + .3), r = p.ph > .5 ? 1 : 0; if (!(u > .86 && u < .95)) for (const x of [-2, 2]) motif(P, ['ww', 'wk'], x + r, -7.6, { w: ['hot', .9], k: ['ink', .05] }); for (const y of [-11.6, -4, -1.4]) tige(P, 'wood', -7.6, y, 1.3, 7.6, y, 1.3, { edge: 1, bias: .06 }); for (const x of [-7, 7]) { tige(P, 'wood', x, -12.4, 1.4, x, -.6, 1.4, { bias: .1 }); for (const y of [-11.6, -1.6]) point(P, x, y, 'iron', .95); }
  });
  I('valise', (P) => { P.begin(.4).limb(-3, -11, .9, -2.4, -13.6, .9).limb(-2.4, -13.6, .9, 2.4, -13.6, .9).limb(2.4, -13.6, .9, 3, -11, .9).commit('leather', { bias: -.1 }); galet(P, 'leather', [[-9, -10.4], [0, -11.4], [9, -10.4], [9.4, -5], [9, -.4], [0, 0], [-9, -.4], [-9.4, -5]], { b: 2.4 }); P.line(-9, -6.6, 9, -6.6, null, -.2); for (const x of [-5, 5]) tige(P, 'gold', x, -7.4, .9, x, -5.6, .9, E1); boule(P, 'D', -1.4, -8.8, 2.4, 1.8, E1); bloc(P, 'C', [[1, -5], [6.4, -5.6], [7, -2], [1.6, -1.4]], { b: .5, edge: 1 }); bloc(P, 'fang', [[-7.4, -4.4], [-3, -4], [-3.4, -1.2], [-7.6, -1.6]], { b: .5, edge: 1 }); point(P, -5.4, -2.8, 'cire', .6); point(P, 4, -3.4, 'fang', .9); });
  S('flaque', (P, p) => { // elle le suit partout
    const o = { edge: 0, flag: NOLINE }; P.begin(1).ball(-2, -1.8, 9.4, 2.2).ball(5, -1.2, 5, 1.6).commit('water', Object.assign({ bias: -.04 }, o)); boule(P, 'g8', -1.6, -2, 6.8, 1.1, Object.assign({ glow: .2 }, o)); P.line(-5, -2.6, -2, -2.6, 'g8', .8); for (const [x, d] of [[-3, 0], [4, .5]]) { const u = part(p.ph + d); if (u < .5) leger(P, () => P.line(x + p.v * 2 * (1 - u * 2), -18 + u * 32, x, -16 + u * 30, 'g8', .6)); else { const r = (u - .5) * 11; leger(P, () => { P.line(x - r, -1.6, x - r * .6, -2.8, 'g8', .85); P.line(x + r, -1.6, x + r * .6, -2.8, 'g8', .85); if (u < .7) for (const s of [-1, 1]) P.dot(x + s * r * 1.2, -3 - r, 'g8', .9); }); } }
  });
  I('champignons', (P, p) => { [[-5.4, 7, 4.4, 'D', 0], [1.4, 11, 5.6, 'scarf', .3], [7.4, 5, 3.4, 'C', .6]].forEach(([x, h, r, m, d]) => { const a = onde(p, 1, d) * .4; tige(P, 'fang', x, -1, 1.7, x + a, -h + 1, 1.2, { bias: -.1 }); galet(P, m, [[x + a - r, -h + 1], [x + a - r * .6, -h - r * .7], [x + a, -h - r * .94], [x + a + r * .6, -h - r * .7], [x + a + r, -h + 1], [x + a, -h + 1.8]], { b: 2.4 }); for (const [u, v] of [[-.4, .4], [.3, .56]]) boule(P, 'fang', x + a + u * r, -h - v * r, 1, .9, { edge: 0 }); }); const u = part(p.ph); leger(P, () => { for (const s of [-1, .4, 1.4]) P.dot(1.4 + s * 4, -14 - u * 7 - s, 'fang', .9 - u * .5); }); });
  S('petit-chien', (P, p) => { // assis, sage, ravi
    const m = 'hBrun', o = { bias: -.12 }, c = court(p), w = onde(p, 4) * 1.6, tete = (x, y) => { boule(P, m, x, y, 4.2, 3.8); galet(P, 'fang', [[x + 1, y - .6], [x + 5.4, y - .4], [x + 6, y + 1.6], [x + 3, y + 3], [x + .6, y + 2.4]], { b: 1.4, edge: 0, bias: -.06 }); motif(P, ['kk', 'kk'], x + 5.8, y - .4, { k: ['ink', .06] }); if (p.dort) P.line(x, y - 1, x + 1.6, y - 1, 'ink', .05); else motif(P, ['k', 'k'], x + 1.4, y - 1.4, { k: ['ink', .05] }); meche(P, m, x - 1.6, y - 2.4, -3 - (c ? 2 : 0), 5 - (c ? 3 : 0), 3.8, .6, o); if (!p.dort) boule(P, 'cire', x + 3.6, y + 3.6, 1.1, 1.5 + .3 * onde(p, 4), { edge: 1 }); };
    if (c) { const y = -7.4 - abs(onde(p, 2)); meche(P, m, -6, y, -3 + w, -6, 2.6, -1); for (const i of [0, 1, 2, 3]) { const [dx, dy] = patte(p, i, 3.4), x = i < 2 ? -4 : 4; tige(P, m, x + (i & 1), y + 2, 1.6, x + dx, -1 + dy, 1.3, i & 1 ? {} : o); } P.begin(1).ball(-3, y, 4.2, 3.4).ball(3, y - .4, 4, 3.4).commit(m); tige(P, 'D', 4.4, y - 3.4, 1, 6.6, y + .4, 1, E1); tete(7.4, y - 5); return; }
    meche(P, m, -4.4, -2, -4 + w, -5, 2.8, -1.4); P.begin(1.4).ball(-1.4, -3.8, 5, 3.9).limb(-1, -4.4, 3.8, 1.6, -9, 3).commit(m); galet(P, 'fang', [[1.4, -9], [4, -8], [3.6, -3.6], [1.6, -4]], { b: 1.4, edge: 0, bias: -.08 }); tige(P, m, 2.6, -5, 1.6, 3.8, -.8, 1.4); boule(P, m, -1, -1.4, 3, 1.5, { edge: 1 }); tige(P, 'D', -.6, -9.6, 1.1, 4, -8.8, 1.1, E1); point(P, 3.4, -7.4, 'gold', .95); tete(2.4, -12.6);
  });
  S('fleurs', (P, p) => { // elles poussent où il passe
    const c = court(p) ? 1 : 0; for (const [x, dx, h, b] of [[-8, -2, 6, -.1], [-4, -1, 8, 0], [0, 1, 7, -.06], [4, .6, 8, 0], [7.4, 2, 6, -.08]]) meche(P, 'hVert', x, 0, dx + onde(p, 1, x * .1) * .8 - c * 3, -h, 2.6, 0, { bias: b, edge: 1 }); [[-6.4, 9, 4, 'hPivoine'], [5.6, 10, 4.2, 'hAzur'], [-.6, 14, 4.8, 'D'], [9.4, 6, 3.2, 'fang'], [-10, 5.4, 3, 'hOcre']].forEach(([x, h, r, m], i) => { const X = x + onde(p, 1, i * .17) * .9 - c * h * .3; P.path([[x, -1], [(x + X) / 2, -h * .5], [X, -h]], 'hVert', .45); corolle(P, X, -h, r, m, m === 'hOcre' ? 'leather' : 'gold', i); });
  });
  I('crane', (P, p) => { // il a son avis sur tout
    const o = p.bouche || part(p.ph * 2) < .3 ? 1.4 : 0; tige(P, 'fang', -9, -1.4, 1.1, 8, -1, 1.1, { bias: -.2 }); for (const y of [-2.6, -.6]) { boule(P, 'fang', -9.4, y, 1.4, 1.2, { bias: -.16 }); boule(P, 'fang', 8.6, y + .2, 1.4, 1.2, { bias: -.16 }); } galet(P, 'fang', [[-1, -4 + o], [5.4, -4 + o], [5, -1 + o * .5], [0, -.8 + o * .5]], { b: 1, bias: -.16 }); P.begin(1.6).ball(0, -9, 6, 5.2).ball(2.6, -5.6, 3.6, 2.6).commit('fang'); boule(P, 'ink', -.4, -7.8, 1.8, 2, { edge: 0 }); boule(P, 'ink', 4, -7.8, 1.4, 1.8, { edge: 0 }); for (const x of [-.2, 4]) point(P, x, -7.8, 'G', .7 + .28 * onde(p)); point(P, 2.2, -5.4, 'ink', .1); for (const x of [.6, 2.6, 4.6]) P.line(x, -4.4, x, -3.4, 'ink', .2); P.path([[-4, -12], [-2.4, -10.4], [-3, -9]], 'fang', .2);
  });
  I('lampe', (P, p) => { // on y voit toujours clair chez lui
    boule(P, 'gold', 0, -1.2, 5, 1.5); tige(P, 'gold', 0, -1.6, .9, 0, -19, .8, { bias: -.04 }); boule(P, 'gold', 0, -9, 1.5, 1.5, E1); leger(P, () => { for (const [x, X] of [[-3, -5.4], [3, 5.4], [0, 0]]) for (let i = 0; i < 3; i++) P.dot(x + (X - x) * i / 2, -14 + i * 3 + part(p.ph) * 2, 'hot', .7 - i * .14); }); boule(P, 'hot', 0, -16.6, 2.6, 1.6, { edge: 0, glow: .8 }); bloc(P, 'D', [[-3.4, -26], [3.4, -26], [7.8, -17], [-7.8, -17]], { b: 1, c: .7, bias: .14 }); P.path([[-7, -17.6], [0, -17], [7, -17.6]], 'C', .8); P.path([[-3.2, -25.4], [3.2, -25.4]], 'C', .7); boule(P, 'gold', 0, -26.8, 1.1, 1.1, E1); const a = onde(p, 1) * .8 - p.v * 2; P.line(4.4, -16.6, 4.4 + a, -11.4, 'gold', .7); point(P, 4.4 + a, -10.6, 'gold', .95);
  });
  I('tabouret', (P) => { for (const [x, X, b] of [[0, 1, -.16], [-5, -7, 0], [5, 7, -.04]]) tige(P, 'wood', x, -9, 1.4, X, -.8, 1.2, { bias: b }); tige(P, 'wood', -5.6, -4, .8, 6, -4, .8, E1); boule(P, 'wood', 0, -9.4, 8, 2.4); galet(P, 'D', [[-7.4, -10], [-6, -13.4], [0, -14], [6, -13.4], [7.4, -10], [0, -8.8]], { b: 2.6, c: .5 }); P.path([[-6.6, -10.2], [0, -9.4], [6.6, -10.2]], 'C', .7); point(P, 0, -13, 'gold', .85); });

  /* ================= TOUT AUTOUR =================
     origine au centre du corps, rayon 22 ; rien plus bas que +8 : les petits ont les pieds tout près. Ce qui passe derrière est caché par le corps */
  const derriere = (P, f) => {
    const M = P.mat.slice(), { commit, _dot } = P; P.commit = function (m, o) { for (let j = max(0, this.y0); j <= min(this.h - 1, this.y1); j++) for (let i = max(0, this.x0); i <= min(this.w - 1, this.x1); i++) if (M[j * this.w + i]) this.S[j * this.w + i] = -1; return commit.call(this, m, Object.assign({}, o, { edge: 0, shadow: 0 })); };
    P._dot = function (x, y, ...q) { return x >= 0 && y >= 0 && x < this.w && y < this.h && M[y * this.w + x] ? this : _dot.call(this, x, y, ...q); }; f(); delete P.commit; delete P._dot;
  };
  /* n choses pareilles qui se relaient sur une ellipse penchée : à la fin de la boucle chacune est à la place de la suivante. f(P, a, sens) ; sens : vers où elle va */
  const O = (nom, f) => A(nom, 'autour', f), ronde = (P, p, n, f, o = {}) => {
    const { rx = 22, ry = 6, y = -4, d = .3, k = 5 } = o, l = []; for (let i = 0; i < n; i++) { const a = (i + p.ph) / n * TAU; l.push([sin(a), () => dans(P, xf(cos(a) * rx, y + sin(a) * ry + sin(a * 2 + 1) * k - cos(a) * d * rx * .3), () => f(P, a, sin(a) > 0 ? -1 : 1))]); }
    derriere(P, () => { for (const [z, g] of l) if (z < 0) g(); }); for (const [z, g] of l) if (z >= 0) g();
  };
  /* n choses qui montent (h > 0) ou tombent (h < 0), chacune sa vie, réparties au hasard ; f(P, u, i), u : son âge */
  const pluie = (P, p, n, h, f, o = {}) => { const { l = 22, bas = 7, s = 1, v = 6 } = o; for (let i = 0; i < n; i++) { const u = part(p.ph + i / n), x = (part(i * .618 + .13) * 2 - 1) * l * s, y = h > 0 ? bas - u * h : bas + h + u * -h, g = () => dans(P, xf(x + sin(u * TAU + i) * 2 - p.v * v * (h > 0 ? u : 1 - u), y), () => f(P, u, i)); if (i & 1) derriere(P, g); else g(); } };
  O('lucioles', (P, p) => ronde(P, p, 7, (P, a) => { const t = .5 + .5 * sin(a * 3 + p.ph * TAU); leger(P, () => motif(P, t > .7 ? ['..c..', '.bab.', 'caaac', '.bab.', '..c..'] : t > .3 ? ['.b.', 'bab', '.b.'] : ['b'], 0, 0, { a: ['G', .97], b: ['G', .62], c: ['G', .3] })); }, { k: 9 }));
  const PAPILLON = [['DD...DD', 'DCD.DCD', 'DDDkDDD', '.DDkDD.', '.DC.CD.'], ['....DD', '...DCD', '.kDDCD', '..kDD.', '...DD.']];
  O('papillons', (P, p) => ronde(P, p, 3, (P, a, s) => { const r = PAPILLON[part(p.ph * 6 + a / TAU * 1.5) < .55 ? 0 : 1]; cerne(P, s < 0 ? miroir(r) : r, 0, onde(p, 3) * 1.4, { D: ['D', .7], C: ['C', .9], k: ['ink', .1] }); }, { k: 8, y: -8 }));
  O('bulles', (P, p) => pluie(P, p, 7, 34, (P, u, i) => { if (u > .95) { leger(P, () => { for (const [x, y] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) P.dot(x, y, 'g8', .8); }); return; } const r = 1.2 + (i * 7 % 5) * .55 + u; trou(P.begin().ball(0, 0, r, r), 0, 0, r - 1).commit('g8', { glow: .34, flag: NOLINE, edge: 0 }); point(P, -r * .4, -r * .5, 'g8', .98); }, { v: 12 }));
  const NOTES = [['..aa.', '..a.a', '..a..', 'aaa..', 'aaa..'], ['..aaaa', '..a..a', '..a..a', 'aaa.aa', 'aaa.aa']];
  O('notes', (P, p) => pluie(P, p, 5, 30, (P, u, i) => { if (u > .04 && u < .96) cerne(P, NOTES[i & 1], sin(u * TAU * 1.5 + i) * 2, 0, { a: i % 3 ? ['D', .74] : ['gold', .82] }); }, { v: 14 }));
  O('etoiles', (P, p) => ronde(P, p, 5, (P, a) => { const t = part(a / TAU * 2 + .5); cerne(P, t < .2 ? ['..a..', '..w..', 'awwwa', '..w..', '..a..'] : ['..a..', 'aawaa', '.aaa.', '.a.a.'], 0, 0, { a: ['gold', .85], w: ['eyewhite', .98] }); }, { k: 4, y: -7, ry: 8 }));
  O('feuilles', (P, p) => pluie(P, p, 7, -34, (P, u, i) => { const m = ['hRoux', 'hOcre', 'scarf'][i % 3]; dans(P, xf(sin(u * TAU * 1.5) * 5, 0, u * TAU * (i & 1 ? 1 : -1) + i, 1, .55 + .45 * abs(cos(u * TAU + i))), () => { P.line(-6, .6, -3, 0, m, .3); galet(P, m, [[-4, 0], [-1, -2.6], [2, -2], [5, 0], [2, 2.2], [-1, 2.6]], { b: 1, edge: 1 }); P.line(-3, 0, 3, 0, m, .12); }); }, { v: 16 }));
  O('mouches', (P, p) => { for (let i = 0; i < 6; i++) { const q = i / 6, x = cos(q * TAU) * 15 + onde(p, 2, q * 3) * 6, y = -11 + sin(q * TAU) * 9 + onde(p, 3, q * 2) * 5; cerne(P, ((r) => (cos(p.ph * 2 * TAU + q * 3 * TAU) < 0 ? miroir(r) : r))((floor(p.ph * 16) + i) & 1 ? ['v..', '.v.', 'kkr'] : ['...', 'vv.', 'kkr']), x, y, { k: ['hVert', .34], r: ['hVert', .78], v: ['ashlight', .84] }); } });
  O('neige', (P, p) => pluie(P, p, 14, -36, (P, u, i) => leger(P, () => motif(P, i % 3 === 0 ? ['.a.', 'aaa', '.a.'] : i % 3 === 1 ? ['a'] : ['aa', 'aa'], 0, 0, { a: ['hBlanc', i % 3 ? .82 : .95] })), { l: 25 }));
  O('braises', (P, p) => pluie(P, p, 13, 36, (P, u, i) => leger(P, () => motif(P, u < .5 && i % 3 === 0 ? ['.b.', 'bab', '.b.'] : u < .8 ? ['a'] : ['b'], sin(u * 9 + i * 2) * 2, 0, { a: ['hot', .96 - u * .4], b: ['hot', .5 - u * .3] })), { v: 16 }));
  O('ames', (P, p) => ronde(P, p, 3, (P, a, s) => { const w = onde(p, 2, a / TAU) * 1.4; P.begin(.8).ball(0, 0, 3.4, 3.6).lock(-s, .6, -s * 9, 2.4 + w, 6.4, s * 1.6); P.commit('G', { glow: .42, edge: 0 }); boule(P, 'G', s * .4, -.4, 2, 2.2, { edge: 0, glow: .7 }); motif(P, ['k.k', 'k.k'], s, -.4, { k: ['ink', .14] }); }, { k: 5, y: -8, ry: 8 }));
  O('eclairs', (P, p) => { const n = floor(p.ph * 10) % 10; for (let i = 0; i < 4; i++) { const a = (i + hash2(n, i * 7 + 1)) / 4 * TAU, l = 3 + (hash2(n, i + 9) * 3 | 0), q = []; for (let j = 0; j <= l; j++) { const r = 11 + j * 3.4, d = (j & 1 ? 1 : -1) * (1.4 + hash2(n * 5 + j, i) * 2.4); q.push([cos(a) * r - sin(a) * d, min(7, -7 + sin(a) * r * .9 + cos(a) * d)]); } const f = () => leger(P, () => { P.path(q.map(([u, v]) => [u + 1 / P.echelle(), v]), 'G', .4); P.path(q, 'G', .9); if (gros(P)) P.path(q.map(([u, v]) => [u, v + 1 / P.echelle()]), 'G', .9); }); if (i & 1) derriere(P, f); else f(); } });
  O('pages', (P, p) => ronde(P, p, 5, (P, a) => { const c = cos(a * 3), l = 1 + 3.4 * abs(c), b = sin(a * 2) * 1.6; bloc(P, 'fang', [[-l, -4 + b], [l, -4 - b], [l, 4 - b], [-l, 4 + b]], { b: .6, bias: c < 0 ? -.2 : -.02 }); if (l > 2.6 && c > 0) for (const y of [-2, 0, 2]) P.line(-l + 1.4, y + b * .5, l - 1.6 - (y > 1 ? 1.4 : 0), y - b * .5, 'leather', .4); }, { k: 6, y: -8 }));
  const ABEILLE = [['..vv...', '.vvvv..', '.okoko.', 'kokokok', '.okoko.'], ['.......', 'vvv....', '.vkoko.', 'kokokok', '.okoko.']];
  O('abeilles', (P, p) => ronde(P, p, 5, (P, a, s) => { const r = ABEILLE[floor(p.ph * 16) & 1]; cerne(P, s < 0 ? miroir(r) : r, 0, onde(p, 3) * 1.6, { v: ['eyewhite', .9], o: ['gold', .72], k: ['ink', .1] }); }, { k: 8, y: -7 }));
});
