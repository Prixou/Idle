/* icones-parure.js : les six petites pièces (gants, jambières, bottes, collier, ceinture, talisman), leurs gemmes, leurs ensembles, et les signes de la page du personnage.
   Les pièces entrent dans RIG.ITEMS.KIND : un seul dessin, de la case de 24 pixels au gros plan de l'enclume. Tout est sculpté dans une boîte de ±16, y vers le bas.
   Six silhouettes par pièce (ARMURES.FORME) ; à partir du sixième métal, la même silhouette porte une pierre et des éclats de plus.
   Ce fichier vient après icones-dessin.js et icones-signes.js. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { xf, mul, mat, spline, clamp, METAL, SOFTMETAL, EMIT, DETAIL, LINE } = RIG, PI = Math.PI, TAU = PI * 2, { sin, cos, abs, min, max } = Math, KIND = RIG.ITEMS.KIND, FORME = RIG.ARMURES.FORME;
  mat('pGrenat', '#24020c', ['#4a0516', '#860d24', '#c41c30', '#f0504c', '#ffa890', '#fff0e4'], { curve: SOFTMETAL });
  mat('pEmeraude', '#02200e', ['#06401e', '#0c6c2e', '#1f9e40', '#5cd866', '#b8f8a0', '#f8ffe4'], { curve: SOFTMETAL });
  mat('pAmbre', '#2e1206', ['#5e2a06', '#a85c0a', '#e09418', '#ffcc44', '#fff2a4', '#fffdea'], { curve: SOFTMETAL });
  mat('pCreux', '#0a0713', ['#120d1d', '#1a1329', '#251b39', '#33264d', '#463565', '#5d4983'], { amb: .3, dif: .4 });
  mat('pNuit', '#040309', ['#0b0813', '#15101f', '#211a30', '#322845', '#4b3e63', '#7a6c98'], { curve: SOFTMETAL });

  /* ================= L'OUTILLAGE =================
     P : le crayon ; K : le grossissement (0,75 pour 24 pixels, 1,5 pour 48, 2,5 à 3,4 sur l'enclume) ; gd : assez grand pour les détails ; fin : assez grand pour les ciselures */
  let P, K = 1, Z = null, gd = true, fin = false; const NEUTRE = xf(0, 0);
  const pose = (M) => { Z = M; P.use(mul(xf(0, 0, 0, K), M)); };
  const ouvre = (p, k) => { P = p; K = k - .0625; gd = k > .62; fin = k >= 1.15; pose(NEUTRE); }; // un pixel de marge tout autour : la place du contour
  const dans = (x, y, a, s, g, sy) => { const V = Z; pose(mul(V, xf(x, y, a, s, sy == null ? s : sy))); g(); pose(V); };       // dessine dans un sous-repère
  const f = (m, pts, o = {}) => P.begin().poly(pts, o).commit(m, o);
  const S = (m, pts, o = {}) => f(m, spline(pts, true, 4), o);
  const F = (m, pts, nx, ny, o = {}) => f(m, pts, Object.assign({ flat: [nx, ny], edge: 0 }, o));
  const B = (m, x, y, rx, ry = rx, o = {}) => P.begin().ball(x, y, rx, ry, o.r || 0).commit(m, o);
  const L = (m, ax, ay, ra, bx, by, rb, o = {}) => P.begin().limb(ax, ay, ra, bx, by, rb).commit(m, o);
  const corne = (m, x, y, dx, dy, w, b = 0, o = {}) => P.begin().lock(x, y, dx, dy, w, b).commit(m, o);
  /* un trait : un pixel dans une icône, un vrai jonc sur l'enclume ; m null : assombrit (t < 0) ou éclaircit ce qui est là */
  function T(pts, m, t, w = .42) { if (P.echelle() < 1.9) P.path(pts, m, t); else if (!m) P.sillon(pts, w * 1.2, -t * .8); else { P.begin(); for (let i = 1; i < pts.length; i++) P.limb(pts[i - 1][0], pts[i - 1][1], w, pts[i][0], pts[i][1], w); P.commit(m, { ton: t, edge: 0, glow: t }); } }
  function D(x, y, m, t, r = .62) { if (P.echelle() < 1.9) P.dot(x, y, m, t); else { P.begin().ball(x, y, r); P.commit(m, { ton: t, edge: 0, glow: t }); } }
  const clou = (m, x, y, r = 1.1) => { if (P.echelle() < 1.15) D(x, y, m, .97); else { P.begin().ball(x, y, r).commit(m, { edge: 1, bias: .1 }); if (P.echelle() < 1.9) P.dot(x - .3, y - .3, m, .99); } };
  const deux = (g) => { g(1); g(-1); };
  const branches = (r, q, nb = 4, x = 0, y = 0, a0 = -PI / 2) => { const p = []; for (let i = 0; i < nb * 2; i++) { const a = a0 + i * PI / nb, l = i & 1 ? q : r; p.push([x + cos(a) * l, y + sin(a) * l]); } return p; };
  const astre = (x, y, r, m = 'g3', q = .3) => { f(m, branches(r, r * q, 4, x, y), { bevel: 0, glow: .55 }); if (r * P.echelle() > 2.4) f(m, branches(r * .56, r * .22, 4, x, y), { bevel: 0, edge: 0, glow: .97 }); else D(x, y, m, .99); };
  /* la maille : un grain serré d'anneaux, posé sur la dernière forme ; marqué comme un détail pour que le nettoyage le garde */
  function maille(q = .2) { const { w, h, mat: M, tone: U, flag: G, ord: R } = P, id = P.order, p = max(1, Math.round(K * .7)); for (let y = 1, i = w; y < h - 1; y++) for (let x = 0; x < w; x++, i++) if (R[i] === id && M[i] && !(G[i] & (LINE | DETAIL))) { const a = Math.floor(x / p), b = Math.floor(y / p); if ((a + b) & 1) { U[i] = max(.04, U[i] - q); G[i] |= DETAIL; } else if (p > 1 && x % p === 0 && y % p === 0) { U[i] += .16; G[i] |= DETAIL; } } }
  /* une pierre taillée : couronne à facettes franches, table claire, un éclat */
  function pierre(m, x, y, rx, ry, o = {}) {
    if (rx * P.echelle() < 2) { B(m, x, y, rx, ry, { bias: .06 }); D(x - rx * .3, y - ry * .4, m, .99); return; }
    const p = [[-.5, -1], [.5, -1], [1, -.45], [1, .4], [.45, 1], [-.45, 1], [-1, .4], [-1, -.45]].map(([a, b]) => [x + a * rx, y + b * ry]), N = [[0, -.8], [.6, -.6], [.85, .1], [.6, .7], [0, .85], [-.5, .5], [-.7, 0], [-.6, -.6]];
    for (let i = 0; i < 8; i++) F(m, [p[i], p[(i + 1) % 8], [x, y]], N[i][0], N[i][1], { edge: i ? 0 : 2 }); const q = p.map(([a, b]) => [x + (a - x) * .54, y + (b - y) * .54]); F(m, q, 0, 0, { bias: -.2 }); F(m, [q[7], q[0], q[1], [x - rx * .5, y + ry * .3]], 0, 0, { bias: .1 }); T([[x - rx * .34, y - ry * .34], [x + rx * .06, y - ry * .46]], m, .99, .3); if (o.lueur) D(x + rx * .2, y + ry * .35, o.lueur, .7);
  }
  /* la lumière tombe d'en haut à gauche : le bas s'enfonce dans l'ombre */
  function veille(n = .2) { const { w, h, mat: M, tone: U, flag: G } = P, s = 1 / (32 * K); for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (M[i] && !(G[i] & (EMIT | DETAIL))) U[i] += n * (.45 - ((x - P.ox) * .35 + (y - P.oy) * .9) * s * 1.5 - .45) - n * .12; }
  /* ---- à 12 et 8 pixels, tout est posé à la main ----
     Mêmes signes que POSE (icones-signes.js) : 0…5 premier métal, a…f deuxième, u…z troisième, # noir, * blanc ; cles : d'autres lettres, { E: ['eyeA', .6] } */
  const PETITS = {}, petit = (id, mats, grand, menu, cles = {}) => { PETITS[id] = [mats.split(' '), grand.split('/'), menu.split('/'), cles]; };
  function mosaique(q, mats = q[0]) {
    const l = P.w > 10 ? q[1] : q[2]; let w = 0; for (const r of l) w = max(w, r.length); const X = max(0, (P.w - w) >> 1), Y = max(0, (P.h - l.length) >> 1);
    l.forEach((r, y) => { for (let x = 0; x < r.length; x++) { const c = r[x], v = c.charCodeAt(0); if (c === '.') continue; const s = q[3][c] || (c === '#' ? ['ink', .1] : c === '*' ? ['fang', .99] : v < 58 ? [mats[0], (v - 47.5) / 6] : v > 116 ? [mats[2], (v - 116.5) / 6] : [mats[1], (v - 96.5) / 6]); P._dot(X + x, Y + y, s[0], s[1]); } });
  }
  petit('gants', '', '....4.4/..4.4.3.3/..4.4.3.3/..4444332/5.4444332/544444332/.44444322/..444322/..dddddd/.55444433/.54444332', '..4.4.3/..4.433/4.44433/4444432/.444432/.dddddd/5544433');
  petit('bottes', '', '.ddddd/.54433/.54432/.54432/.ddddd/.54432/.544432/544444433/5444444433/5444443332/bbbbbbbbbb', '.dddd/.5432/.5432/.dddd/.54432/5444443/bbbbbbb');
  petit('jambieres', '', 'ddddedddd/544443333/544444333/5444.4333/5555.4443/4dd4.4dd3/.444.433/.443.432/.443.432/.ddd.ddc', 'dddeddd/5443443/544.443/5d4.4d3/.43.43/.43.42/.dd.dc');
  petit('collier', '', '..44444/.4.....3/4.......3/4.......3/4.......2/.4.....3/..4...3/...443/..4yz43/..4xy32/...432', '.44443/4....3/4....3/.4..3/..44/.4yz3/..43');
  petit('ceinture', '', '..bbbbbbb/.b.......b/c.........b/dd.......cc/ddd54443ccb/.dd5#y#3cc/..d5#x#3c/...54443', '.bbbbb/d.....c/dd...cc/.d543c/..5y3/..443');
  petit('talisman', '', '....44/...4..3/....43/..555443/.54444332/.54yyx332/.54yzx332/.44xxw332/..444332/...4332/....32', '..44/..43/.55443/.5yz32/.4yx32/.4432/..32');
  const DOUBLURE = ['leather', 'leather', 'gold', 'dark', 'dark', 'cloth'];
  /* une pièce entre dans KIND : (crayon, métal, grossissement) */
  const piece = (nom, dessin) => { KIND[nom] = (p, t, k) => { t = clamp(t | 0, 0, 9); ouvre(p, k); p.light(-.45, -.75, .5); if (k < .45) { const c = FORME[t] < (nom === 'bottes' ? 2 : nom === 'gants' || nom === 'jambieres' ? 1 : 0); mosaique(PETITS[nom], [c ? 'leather' : 'm' + t, c ? 'm' + t : nom === 'ceinture' && FORME[t] !== 5 ? 'leather' : DOUBLURE[FORME[t]], t === 7 ? 'j0' : 'j' + t]); return p.use(null); } const fe = p.fin; if (k > 2) p.fin = true; dessin('m' + t, 'g' + t, 'j' + t, FORME[t], t > 5, t); veille(); p.fin = fe; p.use(null); }; };

  /* ================= GANTS : une seule main, dressée, vue de dos ================= */
  const DOIGTS = [[-5.3, -1.6, -7.6, -9.6], [-1.8, -3, -2.6, -13], [1.9, -3, 2.4, -13.2], [5.3, -1.6, 7, -10]];
  const cale = (x) => (Math.round(P.ox + x * K) - P.ox) / K, petite = () => K < .9; // cale : au bord d'un pixel ; en petit, deux pixels par doigt, un pixel d'ombre entre deux
  const doigts = () => { if (!petite()) return DOIGTS; const x0 = cale(-4.3 / K * .75); return [-9.4, -12.6, -12.6, -9.4].map((y, i) => { const x = x0 + (i * 3 - 0) / K; return [x, -2, x, y]; }); }, gros = (r) => (petite() ? .99 / K : r);
  function poing(m, g) { // un poing fermé : quatre phalanges, le pouce en travers
    const PH = [[-6.6, -8.2], [-2.2, -9.4], [2.2, -9.4], [6.6, -8.2]]; f('dark', [[-5, 4], [5, 4], [6.4, 12], [-6.4, 12]], { bevel: 1.6, bias: .06 }); S(m, [[-9.6, -7], [0, -11], [9.6, -7], [9.8, 1], [6, 7], [-6, 7], [-9.8, 1]], { bevel: 3, bias: -.26 });
    for (const [x, y] of PH) { f(m, [[x - 2.1, y + 5], [x + 2.1, y + 5], [x * .92 + 1.9, 2.6], [x * .92 - 1.9, 2.6]], { bevel: 1.4, bias: -.1 }); }
    for (const [x, y] of PH) { f(m, [[x - 2.3, y + .6], [x - 1.5, y - 1.6], [x * 1.04, y - 2.8], [x + 1.5, y - 1.6], [x + 2.3, y + .6], [x + 2.2, y + 6], [x - 2.2, y + 6]], { bevel: 1.5, bias: .08 }); if (g) T([[x, y + .6], [x, y + 3.6]], g, .5); }
    L(m, -9.4, -.4, 2.9, .6, 4, 2.7, { bias: .1, shadow: [0, 1, .28] }); L(m, .6, 4, 2.7, 4.6, 3, 2.3, { edge: 1, bias: .02 }); if (g) T([[-8.4, -1], [-1.4, 2.2]], g, .45);
  }
  piece('gants', (m, g, j, forme, r) => dans(0, 0, petite() ? 0 : .1, 1, () => {
    if (forme === 0) { // mitaines de cuir, une plaque clouée sur le dos
      L('leather', -5.6, 5, 3, -10.8, .4, 2.7, { bias: -.06 }); if (K > .9) B('ink', -11.4, -.4, 1.9, 1.5, { r: -.8, edge: 1, bias: -.2 });
      for (const [x, y, X, Y] of doigts()) { const a = x + (X - x) * .62, b = y + (Y - y) * .62; L('leather', x, y, gros(2.2), a, b, gros(2.3), { bias: .06 }); if (K > .9) B('ink', a, b - 1.2, 1.7, 1.2, { edge: 1, bias: -.2 }); else D(a, b - 1.6, 'ink', .2); }
      S('leather', [[-7.6, -2], [0, -4], [7.6, -2], [7.8, 6], [5.4, 10], [-5.4, 10], [-8, 6]], { bevel: 3.4, curve: .3, bias: .04 });
      S(m, [[-5, -1.8], [0, -3], [5, -1.8], [5.6, 3.4], [0, 6.4], [-5.6, 3.4]], { bevel: 1.8, curve: .4, shadow: [0, 1, .24] }); T([[0, -1.8], [0, 5]], m, .3); for (const [x, y] of [[-3.4, 0], [3.4, 0], [-3.4, 3], [3.4, 3]]) clou(m, x, y, .9);
      f('leather', [[-6.6, 8.6], [6.6, 8.6], [8.6, 15], [-8.6, 15]], { bevel: 1.6, curve: .4, bias: -.02, shadow: [0, -1, .2] }); T([[-7, 10.8], [7, 10.8]], 'leather', .12); f(m, [[-2.4, 9.4], [2.4, 9.4], [2.4, 13.2], [-2.4, 13.2]], { bevel: 1 }); D(0, 11.4, 'ink', .2, .9); T([[-8, 13.6], [8, 13.6]], 'leather', .85);
    } else if (forme === 1) { // gants de maille, doigts de cuir ferré
      L('leather', -5.6, 5, 2.8, -11.6, -2.4, 2.1, { bias: -.08 }); L(m, -9, .8, 2.5, -10.4, -1, 2.4, { edge: 1 });
      for (const [x, y, X, Y] of doigts()) { L('leather', x, y, gros(2.1), X, Y, gros(1.8), { bias: -.04 }); L(m, x + (X - x) * .3, y + (Y - y) * .3, gros(2.1), x + (X - x) * .56, y + (Y - y) * .56, gros(2), { edge: petite() ? 0 : 1, bias: .02 }); }
      S(m, [[-7.6, -2], [0, -4], [7.6, -2], [7.8, 6], [5.4, 10], [-5.4, 10], [-8, 6]], { bevel: 3.4, curve: .3 }); maille(); for (const [x, y] of [[-5.3, -1.8], [-1.8, -3], [1.9, -3], [5.3, -1.8]]) B(m, x, y, 1.7, 1.6, { edge: 1, bias: .08 });
      f(m, [[-6.6, 7.4], [6.6, 7.4], [9.6, 15], [-9.6, 15]], { bevel: 2, curve: .55, shadow: [0, -1, .24] }); f('gold', [[-9, 13], [9, 13], [9.9, 15.4], [-9.9, 15.4]], { bevel: .9, bias: -.06, edge: 1 }); f('leather', [[-7.2, 8.6], [7.2, 8.6], [7.8, 10.6], [-7.8, 10.6]], { bevel: .7, edge: 1 }); clou('gold', 0, 9.6, 1.4);
    } else if (forme === 2) { // gantelets : des lames qui se recouvrent, un grand canon évasé
      const lames = (x, y, X, Y, r0, r1, n) => { for (let i = n - 1; i >= 0; i--) { const a = i / n, b = min(1, (i + 1.25) / n); L(m, x + (X - x) * a, y + (Y - y) * a, r0 + (r1 - r0) * a, x + (X - x) * b, y + (Y - y) * b, r0 + (r1 - r0) * b, { edge: gd ? 2 : 1, bias: i & 1 ? -.06 : .04 }); } };
      lames(-5.6, 4.6, -11.8, -2.6, 2.8, 2, 2); for (const [x, y, X, Y] of doigts()) if (petite()) { L(m, x, y, gros(2), X, Y, gros(2)); T([[x - 1.2, cale(-6)], [x + .8, cale(-6)]], m, .12); } else lames(x, y, X, Y, 2.2, 1.8, 3);
      S(m, [[-7.4, -2.4], [0, -4.6], [7.4, -2.4], [7, 5], [0, 8], [-7, 5]], { bevel: 2.6, curve: .6, shadow: [0, -1, .2] }); T([[0, -4], [0, 7]], m, .97); if (gd) T([[1, -4], [1, 7]], m, .12); T([[-6.6, -1.6], [0, -3.6], [6.6, -1.6]], 'gold', .75);
      f('cloth', [[-7, 8], [7, 8], [9, 15.4], [-9, 15.4]], { bevel: 1.4, bias: -.1 }); f(m, [[-5.6, 4.6], [0, 6.6], [5.6, 4.6], [10.4, 13.4], [0, 16], [-10.4, 13.4]], { bevel: 2, curve: .6, shadow: [0, -1, .26] }); T([[-10, 12.8], [0, 15.4], [10, 12.8]], 'gold', .8, .6); T([[0, 7], [0, 14.4]], m, .95); if (r) pierre('j0', 0, 1, 2.6, 2.8); else if (gd) B('j2', 0, 11, 1.7, 1.9, { edge: 1 });
    } else if (forme === 3) { // poings : fermés, massifs, une feuille de métal sur chaque phalange
      poing(m, g);
      f(m, [[-5.6, 7.6], [0, 9.6], [5.6, 7.6], [10.6, 12.4], [6, 13.4], [0, 16], [-6, 13.4], [-10.6, 12.4]], { bevel: 1.8, curve: .6, shadow: [0, -1, .24] }); T([[0, 10], [0, 14.6]], g, .6); if (gd) deux((d) => T([[d * 2, 11], [d * 6.4, 11.4]], g, .35)); if (r) { pierre('j9', 0, 11.8, 2.6, 2.6); deux((d) => corne(m, d * 7.6, 9.4, d * 7, -6.4, 3, d * 1.6, { bias: .1 })); }
    } else if (forme === 4) dans(0, 1.6, 0, petite() ? .94 : .88, () => { // serres : cinq griffes recourbées
      const griffe = (x, y, a, l, c, w) => dans(x, y, a, 1, () => { corne(r ? 'j8' : m, 0, -l * .52, c, -l * .82, w, c * .5, { bias: .16 }); L(m, 0, 0, 2.1, 0, -l * .5, 1.9, { bias: -.02 }); B(m, 0, -l * .5, 2.2, 1.8, { edge: 1, bias: .1 }); });
      griffe(-5.6, 4, -1.05, 9, -2, 3.4); griffe(-5.4, -1.6, -.42, 9.4, -2.2, 3.6); griffe(-1.8, -3, -.14, 12, -1.6, 3.8); griffe(1.9, -3, .1, 12, 1.6, 3.8); griffe(5.4, -1.6, .4, 9.4, 2.4, 3.6);
      f(m, [[-7.6, -2], [-3, -4.6], [0, -2.6], [3, -4.6], [7.6, -2], [6.4, 5], [0, 9.4], [-6.4, 5]], { bevel: 2.4, curve: .5, shadow: [0, -1, .2] }); f(g, [[0, -.8], [2.2, 2.2], [0, 6.4], [-2.2, 2.2]], { bevel: 0, glow: .4, edge: 1 }); T([[0, .8], [0, 4]], g, .97);
      deux((d) => corne(m, d * 6, 9.4, d * 7, -5.4, 4, d * 1.4, { bias: .06 })); f(m, [[-5.4, 6.4], [0, 10], [5.4, 6.4], [9, 15], [4, 13], [0, 16], [-4, 13], [-9, 15]], { bevel: 1.8, curve: .5 }); T([[-4.6, 8.4], [0, 11.4], [4.6, 8.4]], m, .9); if (r) { deux((d) => D(d * 5.4, 11, g, .9)); }
    }); else { // mains d'astre : fines, une étoile au dos, une aile à chaque poignet
      deux((d) => { if (K > .9) corne(m, d * 5, 10, d * 9.4, -8.6, 4.4, d * -1.6, { bias: .1 }); else corne(m, d * 5, 11, d * 10.4, -6.4, 5, d * -1.6, { bias: .1 }); if (K > .9) corne(m, d * 5, 12, d * 10, -4.4, 4, d * -1.4, { bias: .02 }); corne(m, d * 5, 13.6, d * 9, -.6, 3.8, d * -1, { bias: -.06 }); });
      L(m, -5, 4.6, 2.5, -10.8, -3.6, 1.6, { bias: -.02 }); for (const [x, y, X, Y] of doigts()) { if (petite()) L(m, x, y, gros(2), X, Y, gros(2)); else L(m, x * .94, y, 2, X * .96, Y - .8, 1.5); if (K > .9) { const a = x + (X - x) * .5, b = y + (Y - y) * .5; T([[a - 1.4, b], [a + 1.4, b]], m, .16); } }
      S('cloth', [[-6.8, -2], [0, -4], [6.8, -2], [6.6, 5], [4.4, 10], [-4.4, 10], [-6.6, 5]], { bevel: 3, bias: -.06 }); T([[-6, -2.4], [0, -4.2], [6, -2.4]], m, .98, .7); f(m, [[-5, 8], [0, 6.6], [5, 8], [6.4, 14], [0, 16], [-6.4, 14]], { bevel: 1.8, curve: .5, shadow: [0, -1, .24] }); T([[-5.4, 12], [0, 13.6], [5.4, 12]], m, .12);
      astre(0, 1.6, r ? 6 : 5.2); if (r) { pierre(j, 0, 10.8, 2, 2.2); astre(-2.6, -14.4, 2.2, g); }
    }
  }));

  /* ================= BOTTES : de profil, la pointe à droite ================= */
  const TIGE = [[-7.4, -13.4], [3.4, -13.4], [2.6, -5], [2.8, 1], [6.6, 4.6], [11.4, 6.6], [14, 9.6], [14, 12.6], [-7.4, 12.6], [-8, 8], [-6.6, 2], [-6.6, -5]];
  piece('bottes', (m, g, j, forme, r) => dans(forme === 4 ? -.4 : forme === 5 ? -1.4 : -2.6, forme === 4 ? .9 : .3, 0, forme === 4 ? .92 : forme === 5 ? .99 : 1.03, () => {
    if (forme === 0) { // sabots : une semelle de bois épaisse, le bout de cuivre relevé, une bride
      f('wood', [[-9.6, 7.4], [4, 9], [14.6, 4], [15.4, 7], [11, 13.6], [4, 14.4], [2, 12.6], [-2, 12.6], [-3, 14.6], [-9.6, 14.6]], { bevel: 1.6, bias: .1 }); T([[-8, 10.4], [3, 11], [11, 9]], 'wood', .16); if (fin) T([[-8, 12.4], [-3, 12.6]], 'wood', .2);
      S('leather', [[-8.6, -7], [-3, -9.4], [3, -7.4], [3, -1], [8, 1.4], [12, 4], [8, 9.4], [-9, 9.4], [-9.8, 2]], { bevel: 3.6, curve: .4, bias: .02 }); B('ink', -3, -6.6, 5, 2, { bias: -.2 }); T([[-7.6, -5.4], [-3, -4.4], [1.6, -5.4]], 'leather', .88);
      f(m, [[4.4, 1], [9, -.4], [16, -6.4], [16, 1], [12.4, 8], [5.4, 9.4], [3.4, 5]], { bevel: 2, curve: .4 }); for (const [x, y] of [[6, 3], [6.6, 7], [11.4, 1.4]]) clou(m, x, y, .9); f(m, [[-10.2, 4], [-5.6, 5.4], [-5.6, 9.6], [-10, 9.4]], { bevel: 1.2 });
      f('leather', [[-9.6, -2.4], [3.4, -1.6], [3.8, 1.4], [-9.8, .8]], { bevel: 1, bias: -.12 }); f(m, [[-4.4, -3], [-.4, -2.8], [-.4, 2], [-4.4, 1.8]], { bevel: 1 }); if (gd) D(-2.4, -.4, 'ink', .2, .8);
    }
    else if (forme === 1) { // bottes de cavalier : cuir haut, bout ferré, trois boucles
      f('ink', [[-8, 11.4], [14.6, 11.4], [14.4, 14], [3, 14], [2, 13], [-1, 13], [-1.4, 14.6], [-8, 14.6]], { bevel: .8, bias: .1 }); S('leather', TIGE, { bevel: 3.6, curve: .3, }); f('leather', [[-8.6, -15], [4.6, -15], [4, -9.6], [-8, -9.6]], { bevel: 1.6, curve: .4, bias: .1, shadow: [0, 1, .24] });
      S(m, [[8, 5.4], [11.6, 6.8], [14.4, 9.6], [14.4, 12.4], [7.6, 12.4]], { bevel: 1.8, curve: .3, }); f(m, [[-8.6, 7.6], [-3, 8.6], [-3, 12.4], [-8.2, 12.4]], { bevel: 1.2, }); for (const y of [-6.6, -1.4]) { f('leather', [[-7, y], [3, y], [3, y + 2.4], [-7, y + 2.4]], { bevel: .8, bias: -.12 }); f(m, [[-1.6, y - .8], [2, y - .8], [2, y + 3.2], [-1.6, y + 3.2]], { bevel: .9, }); if (fin) D(.2, y + 1.2, 'ink', .2); }
      f('leather', [[-4, 3.4], [5.6, 4.4], [6.4, 7], [-5, 6]], { bevel: .8, bias: -.1 }); clou(m, .6, 5.2, 1.2);
    }
    else if (forme === 2) { // solerets : lames articulées, pointe effilée
      const G = [[-6.6, -13.6], [2.6, -13.6], [3, -7], [1.6, .4], [-5.4, .4], [-7.4, -6]]; f('dark', [[-6, -1], [2, -1], [4.4, 5], [-6.4, 5]], { bevel: 1.4 });
      for (let i = 4; i >= 0; i--) { const x = -1 + i * 3.3, y = 2 + i * 1.75; f(m, [[x - 4.4, y + .4], [x + .4, y - .6], [x + 4.6 + (i === 4 ? 2.4 : 0), y + 3.6 + (i === 4 ? 1.6 : 0)], [x + 4 + (i === 4 ? 2.6 : 0), 13], [x - 4.4, 13]], { bevel: 1.2, bias: (i & 1 ? -.1 : .04) }); } S(m, [[-8.6, 5], [-5, 2.4], [-1.6, 4], [-1.4, 13], [-8.6, 13]], { bevel: 1.8, curve: .3, });
      S(m, G, { bevel: 2.6, curve: .6, shadow: [0, 1, .26] }); T([[-1, -13], [-.4, -6], [-1.4, 0]], m, .98); T([[.2, -13], [.8, -6], [0, 0]], m, .14); T([[-6.4, -12], [2.4, -12]], 'gold', .78, .6); f(m, [[-8, -1.4], [3, -1.4], [3.8, 1.6], [-7.8, 1.6]], { bevel: 1.1, bias: .04 }); T([[-7, .4], [3, .4]], 'gold', .7); clou('gold', -4, 7.6, 1.3); if (r) pierre('j0', -2, -7.4, 2.2, 2.8);
    }
    else if (forme === 3) { // grèves : trois feuilles s'ouvrent autour du mollet, le bout du pied se relève en pointe
      S(m, [[-7, 3], [1, 2], [5, 5], [9.6, 7.4], [13, 6.4], [17, 1.6], [16.6, 8], [12.6, 13.4], [-7.2, 13.4], [-8, 8]], { bevel: 2.4, curve: .3, bias: -.04 }); T([[4.4, 5], [3, 12.6]], m, .12); T([[9, 7.6], [8, 12.6]], m, .12); T([[-6.8, 11.6], [11.6, 11.6]], m, .16);
      f(m, [[-6, -3], [-9.4, -9], [-9.6, -14.4], [-4, -10], [-1.4, -3]], { bevel: 1.3, bias: -.08 }); f(m, [[2, -3], [5.6, -8.6], [6.6, -13.6], [.6, -9.6], [-2.4, -3]], { bevel: 1.3, bias: -.14 });
      S(m, [[-6.6, -7], [-2, -8.4], [2.8, -7], [2.4, 0], [3.4, 4], [-1.6, 6], [-6.8, 4.4], [-5.8, -1]], { bevel: 2.6, curve: .5, shadow: [0, 1, .22] }); f(m, [[-1.8, -16.4], [2.2, -10], [3.2, -4], [1.4, 2], [-1.4, 6.6], [-4.6, 2], [-6.4, -4], [-5.6, -10]], { bevel: 1.9, curve: .3, bias: .08, shadow: [0, 1, .26] });
      T([[-1.7, -13.6], [-1.6, 4]], g, .6); if (gd) for (const y of [-7, -2.6]) { T([[-1.8, y + 2], [-4.6, y - .4]], g, .35); T([[-1.4, y + 2], [1.4, y - .4]], g, .35); } T([[6, 7.4], [10, 9.6], [14, 7]], g, .4); if (r) pierre('j9', -1.6, -5, 1.9, 2.8);
    }
    else if (forme === 4) { // éperons : acérés, une molette de nuit au talon
      f('dark', [[-6, -13], [2.6, -13], [2.4, 2], [-6, 3]], { bevel: 2, }); f(m, [[-7, 1], [2.4, 0], [6, 4.6], [11, 6], [17.4, 12.6], [12, 13.6], [-7.4, 13.6], [-7.6, 8]], { bevel: 2, curve: .3, }); T([[3.6, 2.6], [2, 12.6]], m, .1); T([[7.6, 5.4], [6.6, 12.6]], m, .1); T([[4.6, 3.4], [7, 5.6], [11, 7]], m, .92);
      f(m, [[-7.4, -9], [-4.4, -11], [-1.4, -17], [1.6, -11.4], [5.4, -12.4], [3.6, -3], [0, 3.4], [-4.6, 1.4]], { bevel: 1.8, curve: .4, bias: .04, shadow: [0, 1, .24] }); T([[-1.4, -14], [-.6, -5], [0, 1.6]], g, .5); if (gd) T([[-1, -9], [-.4, -3]], g, .97); L(m, -7, 8.4, 1.4, -10.4, 7.6, 1.2, { }); 
      { f(m, branches(5, 1.7, 6, -11.6, 7.4), { bevel: .9, bias: .16 }); B(g, -11.6, 7.4, 1.4, 1.4, { glow: .7, edge: 1 }); } if (r) f('j8', [[4, 2], [9.4, -3.4], [7.4, 4.8]], { bevel: 1, bias: .1 });
    }
    else { // foulées : une aile à la cheville, le pied touche à peine terre
      S('cloth', [[-6.6, -11], [2.6, -11], [2, -4], [2.4, 1.6], [6.4, 5], [11.4, 7], [13, 11], [-6.4, 11.6], [-7, 7], [-5.8, 1]], { bevel: 3 }); f(m, [[-8, -13.6], [-3.4, -11.4], [-1.6, -15.4], [.4, -11.4], [4.6, -13.8], [3.6, -8.4], [-7, -8.4]], { bevel: 1.4, bias: .04, shadow: [0, 1, .24] });
      S(m, [[6, 4], [11, 5.8], [14.6, 9], [15.4, 12.6], [5, 12.6], [4.4, 8]], { bevel: 2, curve: .3, }); f(m, [[-7.6, 7.4], [-2, 9], [5.4, 11], [5.4, 12.8], [-7.6, 12.8]], { bevel: 1.3, }); S(m, [[-7, 0], [2.4, -.6], [5, 3.4], [1, 5], [-6.6, 4]], { bevel: 1.5, bias: .04 });
      { corne(m, -4, 4, -11.6, -10, 5, 2, { bias: .1 }); corne(m, -4, 5, -11.6, -5.4, 4.4, 1.6, { bias: .02 }); corne(m, -4, 6, -9.4, -1, 3.6, 1.2, { bias: -.06 }); } astre(-1, 1.8, 3.6); if (r) { pierre(j, -1.6, -10.6, 2, 2); astre(12.6, 1, 2.4, g); }
    }
  }));

  /* ================= JAMBIÈRES : les deux jambes de face, tenues à la taille ================= */
  piece('jambieres', (m, g, j, forme, r) => {
    const jambe = (n, pts, o) => deux((d) => S(n, pts.map(([x, y]) => [d * x, y]), o)), CUIR = [[.4, -9], [9.4, -11], [10.6, -3], [9, 4], [8.6, 14], [2.6, 14], [2.2, 4], [.8, -1]];
    const taille = (n, y, h, w = 9.6, o = {}) => f(n, [[-w, y], [w, y], [w + .8, y + h], [-w - .8, y + h]], Object.assign({ bevel: 1.2, curve: .4, shadow: [0, 1, .26] }, o)), boucle = (n, y, a = 2.2) => { f(n, [[-a, y - a], [a, y - a], [a, y + a], [-a, y + a]], { bevel: 1 }); if (gd) D(0, y, 'ink', .2, .9); };
    if (forme === 0) { // braies de cuir, genoux de cuivre
      jambe('leather', CUIR, { bevel: 3.6, curve: .3 }); f('leather', [[-9, -12], [9, -12], [9.6, -6], [2, -1], [-2, -1], [-9.6, -6]], { bevel: 2, bias: .04, edge: 0 }); T([[0, -8], [0, -1]], 'leather', .1); if (gd) for (const y of [-7, -4.4]) T([[-1.4, y], [1.4, y]], 'fang', .5);
      deux((d) => { S(m, [[d * 3, -.4], [d * 6, -2.4], [d * 9, -.4], [d * 8.6, 4], [d * 6, 6], [d * 3.4, 4]], { bevel: 1.9, curve: .4, shadow: [0, 1, .24] }); clou(m, d * 6, 1.6); T([[d * 2.6, 9.4], [d * 8.8, 9.4]], 'leather', .84); T([[d * 2.6, 10.8], [d * 8.8, 10.8]], 'leather', .12); T([[d * 9, -8], [d * 9.6, -3]], 'leather', .14); }); taille('leather', -14.4, 3.6, 9.4, { bias: .1 }); boucle(m, -12.6);
    } else if (forme === 1) { // chausses de maille, genouillères de fer
      deux((d) => { S(m, CUIR.map(([x, y]) => [d * x, y]), { bevel: 3.6, curve: .3, bias: -.04 }); maille(); }); deux((d) => { S(m, [[d * 2.4, -.6], [d * 6, -3.6], [d * 9.8, -.6], [d * 9.2, 4], [d * 6, 6.6], [d * 3, 4]], { bevel: 2, curve: .5, shadow: [0, 1, .26] }); T([[d * 3.4, 1.4], [d * 6, 2.6], [d * 8.8, 1.4]], 'gold', .7); f('leather', [[d * 2.2, 10.4], [d * 9.2, 10.4], [d * 9.4, 14.4], [d * 2, 14.4]], { bevel: 1.2, bias: -.04 }); clou('gold', d * 5.8, 12.4); });
      deux((d) => f('leather', [[d * 1.4, -11], [d * 8, -11], [d * 7, -5.4], [d * 3.6, -4]], { bevel: 1.4, bias: .02 })); taille('leather', -14.6, 4, 9.6, { bias: .06 }); deux((d) => clou('gold', d * 6.4, -12.6)); boucle('gold', -12.6, 2.4);
    } else if (forme === 2) { // jambières de plates : cuissot, genouillère, grève
      deux((d) => { S(m, [[d * .8, -11], [d * 9.8, -11], [d * 10.8, -5], [d * 9.4, .6], [d * 2.4, .6], [d * 1, -4]], { bevel: 2.8, curve: .4, bias: -.02 }); T([[d * 4, -10], [d * 5, 0]], m, d > 0 ? .1 : .97); S(m, [[d * 2.6, 3], [d * 9, 3], [d * 9.8, 7], [d * 8, 14.6], [d * 3, 14.6], [d * 2, 8]], { bevel: 2.4, curve: .5 }); T([[d * 5.6, 4], [d * 5.4, 14]], m, d > 0 ? .16 : .97); T([[d * 3, 13.4], [d * 8, 13.4]], 'gold', .72);
        f(m, [[d * 7, -3], [d * 11.8, -4], [d * 12.8, 1.6], [d * 10.6, 6], [d * 7, 5]], { bevel: 1.2, bias: -.06 }); S(m, [[d * 2, 0], [d * 5.8, -2.6], [d * 9.6, 0], [d * 8.6, 4.4], [d * 5.8, 6], [d * 3, 4.4]], { bevel: 2, curve: .5, bias: .06, shadow: [0, 1, .24] }); if (r) pierre('j0', d * 5.8, 1.8, 1.8, 2.2); else clou('gold', d * 5.8, 1.8, 1.4); T([[d * 2, -8], [d * 9.8, -8]], 'gold', .66); });
      f('cloth', [[-3, -11], [3, -11], [2.6, -2], [0, .4], [-2.6, -2]], { bevel: 1.2 }); taille(m, -15, 4, 9.6, { bias: .04 }); T([[-9.6, -11.4], [9.6, -11.4]], 'gold', .75); boucle('gold', -13, 2.3);
    } else if (forme === 3) { // cuissards : deux grandes feuilles sur les cuisses
      jambe('dark', CUIR, { bevel: 3, bias: .04 }); deux((d) => { f(m, [[d * 2.4, 6], [d * 6, 4], [d * 9.4, 6], [d * 8.6, 14.4], [d * 6, 16], [d * 3, 14.4]], { bevel: 1.8, curve: .4 }); T([[d * 5.8, 6], [d * 5.8, 14]], g, .4); corne(m, d * 9, -9, d * 6.4, -5, 4, d * -1, { bias: .1 });
        f(m, [[d * .8, -11], [d * 6, -12.4], [d * 11.4, -10.4], [d * 12, -4], [d * 9.4, 2.4], [d * 5, 7], [d * 2, 1]], { bevel: 2.2, curve: .4, shadow: [0, 1, .24] }); T([[d * 6, -11], [d * 6.4, -3], [d * 5, 5]], g, .55); if (gd) { T([[d * 6.4, -4], [d * 10, -7]], g, .35); T([[d * 6, -.4], [d * 9.4, -3]], g, .35); T([[d * 6.2, -4], [d * 2.6, -7.4]], g, .35); } if (r) pierre('j9', d * 5.8, 9, 1.6, 2.2); });
      taille(m, -15, 3.8, 9.4, { bias: .06 }); f(m, [[0, -16], [3.4, -13], [2, -8], [0, -4.6], [-2, -8], [-3.4, -13]], { bevel: 1.4, shadow: [0, 1, .2] }); pierre('j3', 0, -11.4, 1.8, 2.4);
    } else if (forme === 4) { // tassettes : des lames noires qui pendent, en pointes
      jambe('dark', CUIR, { bevel: 3, bias: -.02 }); deux((d) => { f(m, [[d * 2.4, 5], [d * 9.4, 4], [d * 8.6, 11], [d * 6, 15.6], [d * 3.4, 11]], { bevel: 1.6, curve: .4 }); T([[d * 6, 6], [d * 6, 13]], g, .35);
        for (const [y, w, l] of [[-2, 12.4, 9.6], [-6.4, 11.6, 8.6], [-10.6, 10.6, 8]]) f(m, [[d * 1.6, y - 1], [d * w * .96, y - 1.6], [d * (w + 2.4), y + l * .34], [d * w * .84, y + l * .46], [d * w * .62, y + l], [d * w * .4, y + l * .5], [d * 2, y + l * .66]].map(([a, b]) => [a, b]), { bevel: 1.5, bias: y < -8 ? .08 : -.02, shadow: [0, 1, .24] }); if (gd) T([[d * 3, -9.4], [d * 9.4, -10]], m, .92); });
      f('chardark', [[-2.4, -10], [2.4, -10], [2, 4], [0, 8.6], [-2, 4]], { bevel: 1, bias: .14 }); T([[0, -7], [0, 5]], g, .3); taille(m, -15, 4, 9.4, { bias: .06 }); f(m, [[-4, -14.6], [0, -16.4], [4, -14.6], [2.4, -9.4], [0, -6.6], [-2.4, -9.4]], { bevel: 1.4 }); f(g, [[-2, -13], [0, -11.6], [2, -13], [0, -9]], { bevel: 0, glow: .6, edge: 1 }); if (r) deux((d) => corne('j8', d * 9, -11, d * 6, -4, 3.4, d * -1.4, { bias: .14 }));
    } else { // jupons d'astre : des pans de nuit étoilée sous une ceinture d'or
      jambe('dark', [[1, -4], [8, -4], [8, 4], [7.6, 15], [3, 15], [2.6, 4]], { bevel: 2.4, bias: .04 }); deux((d) => { f(m, [[d * 2.6, 7], [d * 5.6, 5], [d * 8.6, 7], [d * 8, 15.4], [d * 3, 15.4]], { bevel: 1.6, curve: .4 }); T([[d * 5.6, 7], [d * 5.4, 14]], m, .98); f('cloth', [[d * 3, -11], [d * 9.4, -11], [d * 14.4, 5], [d * 11, 8.4], [d * 8.6, 5.4], [d * 5, 8]], { bevel: 2, bias: -.06 }); T([[d * 14, 4.6], [d * 11, 7.6], [d * 8.6, 4.6], [d * 5.4, 7]], m, .95); if (gd) for (const [x, y, t] of [[7, -4, .95], [10.6, 1.4, .8], [7.4, 2.6, .6], [11.6, 4.4, .95]]) D(d * x, y, 'g5', t); T([[d * 7, -9], [d * 9.4, 4]], null, -.14); });
      f(m, [[-3.6, -11], [3.6, -11], [3, 1], [0, 5.4], [-3, 1]], { bevel: 1.6, shadow: [0, 1, .26] }); deux((d) => { f(m, [[d * 2, -12], [d * 10, -13], [d * 11.4, -8.4], [d * 6, -5.6], [d * 2, -7.6]], { bevel: 1.6, curve: .3, shadow: [0, 1, .2] }); }); taille(m, -15.4, 3.6, 9.4, { bias: .08 }); astre(0, -4, 4.4); if (r) { pierre(j, 0, -13, 2.2, 2); deux((d) => D(d * 7, -9.4, g, .95)); }
    }
  });

  /* ================= COLLIERS : une chaîne en couronne, ce qui pend au milieu ================= */
  const tour = (n, a0, a1, rx, ry, cy, g) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / (n - 1); g(cos(a) * rx, cy + sin(a) * ry, a, i); } };
  /* une chaîne : maillons à plat et de chant, en alternance ; à 24 pixels, un grain sur deux */
  function chaine(m, rx, ry, cy, n, o = {}) { const a0 = o.a0 == null ? PI * .5 : o.a0, a1 = o.a1 == null ? PI * 2.5 : o.a1, r = o.r || 1.7; tour(n, a0, a1, rx, ry, cy, (x, y, a, i) => { const e = i & 1; dans(x, y, a + PI / 2, 1, () => { B(m, 0, 0, r * 1.25, e ? r * .55 : r, { edge: gd ? 2 : 1, bias: e ? -.1 : .06 }); if (!e && fin) B('ink', 0, 0, r * .55, r * .34, { edge: 0, bias: -.2 }); }); }); }
  piece('collier', (m, g, j, forme, r) => {
    if (forme === 0) { // collier de cuir : perles de cuivre et une dent
      P.begin(.5); tour(20, PI * .5, PI * 2.5, 11.4, 11, -3.6, (x, y, a, i) => { const b = PI * .5 + TAU * (i + 1) / 19; P.limb(x, y, 1.1, cos(b) * 11.4, -3.6 + sin(b) * 11, 1.1); }); P.commit('leather', { bias: .06 });
      L('leather', -1.4, -14.8, 1.2, 2.4, -14.4, 1.2); for (const [a, q] of [[.16, 2.3], [.28, 2.7], [.72, 2.7], [.84, 2.3]]) { const x = cos(PI * a) * 11.4, y = -3.6 + sin(PI * a) * 11; B(m, x, y, q, q); D(x - .6, y - .8, m, .99); if (gd) T([[x - q * .7, y + .8], [x + q * .7, y + .8]], m, .2); }
      deux((d) => corne('fang', d * 3.6, 7.6, d * .9, 5.4, 2.8, d * .6, { bias: -.12 })); f(m, [[-3, 5], [3, 5], [2.6, 8.4], [-2.6, 8.4]], { bevel: 1.2 }); corne('fang', 0, 7.6, -.6, 8.4, 4.8, -1.4, { bias: -.02 });
    } else if (forme === 1) { // torque : un jonc de fer tordu, ouvert, deux têtes rondes
      const p = []; tour(28, PI * .68, PI * 2.32, 11.6, 11.4, -.6, (x, y) => p.push([x, y])); P.begin(.6); for (let i = 1; i < p.length; i++) { const w = 2 + sin(i / 27 * PI) * .9; P.limb(p[i - 1][0], p[i - 1][1], w, p[i][0], p[i][1], w); } P.commit(m); for (let i = 2; i < 26; i += gd ? 2 : 3) { const a = PI * (.68 + 1.64 * i / 27), c = cos(a), s = sin(a); T([[c * 9, -.6 + s * 8.8], [cos(a + .16) * 14, -.6 + sin(a + .16) * 13.8]], m, .1); }
      deux((d) => { const [x, y] = d < 0 ? p[0] : p[27]; B('gold', x * 1.06, y - .8, 2.9, 2.6, { bias: -.06 }); B(m, x * .78, y + 1.6, 3.8, 3.6, { bias: .06 }); D(x * .78 - 1.2, y + .2, m, .99); if (gd) B('ink', x * .78, y + 2.2, 1.2, 1.2, { edge: 0 }); });
    } else if (forme === 2) { // médaillon : un disque ciselé, une pierre au centre
      chaine(m, 10.4, 9.4, -5.4, 17, { a0: PI * .72, a1: PI * 2.28 }); deux((d) => L(m, d * 7, 1.4, 1.3, d * 3.6, 3, 1.3)); B(m, 0, 7, 8.4, 8.4); P.begin().ball(0, 7, 6.6).commit('gold', { edge: 1, bias: -.1 }); P.begin().ball(0, 7, 5.4).commit(m, { edge: 1, bias: -.12 }); if (gd) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39; D(cos(a) * 7.5, 7 + sin(a) * 7.5, 'gold', .9, .7); T([[cos(a) * 3.4, 7 + sin(a) * 3.4], [cos(a) * 5, 7 + sin(a) * 5]], m, .1); }
      pierre(r ? 'j0' : 'j2', 0, 7, 3.2, 3.6); B(m, 0, -1.4, 2, 1.8, { bias: .06 });
    } else if (forme === 3) { // pendentif : une longue goutte dans sa feuille
      chaine(m, 9.4, 9.6, -5.6, 19, { a0: PI * .6, a1: PI * 2.4, r: 1.35 });
      f(j, [[0, .4], [5, 7.4], [0, 16], [-5, 7.4]], { bevel: 0, edge: 2 }); F(j, [[0, .4], [0, 16], [-5, 7.4]], -.5, -.3, { bias: .04 }); F(j, [[0, .4], [5, 7.4], [0, 16]], .55, .35, { bias: -.1 }); F(j, [[0, 4], [2.4, 7.6], [0, 12], [-2.4, 7.6]], .1, .1, { bias: -.2 }); T([[-1.4, 5.8], [-2.6, 7.8]], j, .99); T([[0, 7], [0, 9.4]], g, .9);
      deux((d) => { f(m, [[0, -2.4], [d * 4.6, .6], [d * 7, 6.4], [d * 3.4, 5], [d * 1, 3.4]], { bevel: 1.3, bias: d < 0 ? .06 : -.08, shadow: [0, 1, .2] }); if (gd) T([[d * 1.8, .4], [d * 5, 4]], g, .4); }); S(m, [[-2.6, -1], [0, -5], [2.6, -1], [0, 2.4]], { bevel: 1.4, bias: .1 }); D(0, -1.2, g, .9, .8); if (r) { deux((d) => corne(m, d * 5, 2, d * 6, -4.4, 3, d * -1.4, { bias: .1 })); }
    } else if (forme === 4) { // carcan : un collier de fer noir, hérissé, sa chaîne rompue
      const pic = (a, l, w) => { const c = cos(a), s = sin(a); f(m, [[c * 9 - s * w, -2 + s * 7.4 + c * w], [c * (10 + l), -2 + s * (8.4 + l)], [c * 9 + s * w, -2 + s * 7.4 - c * w]], { bevel: 1, bias: .1 }); }; for (const [a, l] of [[1.08, 3.4], [1.26, 4.6], [1.5, 5.4], [1.74, 4.6], [1.92, 3.4], [.87, 4.6], [.13, 4.6], [.72, 4], [.28, 4]]) pic(PI * a, l, 2.1);
      P.begin().ball(0, -2, 12, 9.6).commit(m, { bias: -.04 }); P.begin().ball(0, -4, 9.4, 6.8).commit(m, { ton: .2 }); P.begin().ball(0, -2.6, 8.4, 5.2).commit('pNuit', { edge: 1, ton: .12 }); P.begin(); { const h = [], b = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; h.push([cos(a) * 9.4, -4 + sin(a) * 6.6]); b.unshift([cos(a) * 12.4, -2.4 + sin(a) * 11.4]); } P.poly(h.concat(b), { bevel: 2, curve: .4 }); } P.commit(m, { bias: .02 });
      deux((d) => { T([[d * 11, 0], [d * 6.4, 5.6]], m, .92); clou(m, d * 9.4, 2.4); f(m, [[d * 3.4, 5.6], [d * 8, 3.4], [d * 6, 10.4]], { bevel: 1, bias: .1 }); }); f(m, [[-4, 2.4], [4, 2.4], [5.4, 7], [0, 13.4], [-5.4, 7]], { bevel: 1.6, shadow: [0, 1, .24] }); f(g, [[0, 3.8], [2.4, 7], [0, 10.8], [-2.4, 7]], { bevel: 0, glow: .4, edge: 1 }); T([[0, 5.4], [0, 8.8]], g, .98); B(m, 0, 14.4, 1.6, 1.4, { bias: .1 }); if (r) deux((d) => corne('j8', d * 3, 9.4, d * 4.4, 5, 2.8, d * 1.2, { bias: .1 }));
    } else { // rivière d'astres : deux rangs de pierres, une étoile
      const rang = (rx, ry, cy, n, q, a0, a1) => tour(n, a0, a1, rx, ry, cy, (x, y, a, i) => { pierre(i & 1 ? j : 'g3' === g ? j : 'j2', x, y, q, q); }); P.begin(.4); tour(17, PI * .9, PI * 2.1, 12, 10.6, -3.4, (x, y, a, i) => { const b = PI * (.9 + 1.2 * (i + 1) / 16); if (i < 16) P.limb(x, y, 1.5, cos(b) * 12, -3.4 + sin(b) * 10.6, 1.5); }); P.commit(m); if (gd) tour(9, PI * 1.02, PI * 1.98, 12, 10.6, -3.4, (x, y) => D(x, y, m, .99));
      const arc = (rx, ry, cy, w) => { P.begin(.4); for (let i = 0; i < 12; i++) { const a = PI * i / 12, b = PI * (i + 1) / 12; P.limb(cos(a) * rx, cy + sin(a) * ry, w, cos(b) * rx, cy + sin(b) * ry, w); } P.commit(m, { bias: -.06 }); }; arc(12, 12.4, -3.4, 1.3); arc(7.4, 6.4, -3.4, 1); L(m, -11.6, -3.4, 1.2, -7, -3, 1); L(m, 11.6, -3.4, 1.2, 7, -3, 1);
      tour(5, PI * .12, PI * .88, 7.4, 6.4, -3.4, (x, y) => pierre('j2', x, y, 1.6, 1.6)); for (const a of [.06, .2, .34, .66, .8, .94]) pierre(j === 'j5' ? 'j5' : j, cos(PI * a) * 12, -3.4 + sin(PI * a) * 12.4, 2.1, 2.1); f(m, branches(6.6, 2.7, 4, 0, 9.4), { bevel: 1.6, bias: .06, shadow: [0, 1, .2] }); astre(0, 9.4, 4.4); if (r) astre(9.4, -13, 2.4, g);
    }
  });

  /* ================= CEINTURES : la boucle vue d'un peu haut, l'envers du cuir au fond ================= */
  function lien(n, o = {}) { // l'arrière dans l'ombre, l'avant qui passe devant ; h : hauteur du cuir
    const rx = o.rx || 14.4, ry = o.ry || 5.4, cy = o.cy == null ? -3.4 : o.cy, h = o.h || 7.4, N = 14, bande = (s, y0, y1) => { const a = [], b = []; for (let i = 0; i <= N; i++) { const q = PI * i / N; a.push([cos(q) * rx, cy + s * sin(q) * ry + y0]); b.unshift([cos(q) * rx, cy + s * sin(q) * ry + y1]); } return a.concat(b); };
    f(o.fond || n, bande(-1, 0, h * .86), { bevel: 1, bias: -.24 }); if (gd) T(bande(-1, h * .2, h * .2).slice(2, N - 1), o.fond || n, .06); f(n, bande(1, 0, h), { bevel: 1.8, curve: .5, bias: .02}); if (o.ourlet) { T(bande(1, 1.1, 1.1).slice(0, N + 1), o.ourlet, o.ton || .8, o.jonc); T(bande(1, h - 1.4, h - 1.4).slice(0, N + 1), o.ourlet, (o.ton || .8) - .14, o.jonc); }
    return (q, v = .5) => { const a = PI * (1 - q); return [cos(a) * rx, cy + sin(a) * ry + h * v, -cos(a) * .42]; }; // q : 0 à gauche, 1 à droite
  }
  const sur = (R, q, g, s = 1) => { const [x, y, a] = R(q); dans(x, y, a, s, g); };
  piece('ceinture', (m, g, j, forme, r) => {
    if (forme === 0) { // une lanière, un anneau, la langue qui pend
      const R = lien('leather', { h: 6.4, cy: -4 }); for (const q of [.12, .24, .78, .9]) sur(R, q, () => clou(m, 0, 0, 1.2)); f('leather', [[1.4, 3], [6, 2], [7.4, 12], [5, 15.4], [2.6, 12.6]], { bevel: 1.4, bias: .08, shadow: [0, 1, .24] }); if (gd) for (const y of [7.6, 10.4]) D(4.4, y, 'ink', .2, .7); f(m, [[2.2, 11.4], [7.2, 11], [7.6, 13], [5, 16], [2.6, 13.4]], { bevel: 1 });
      B(m, 0, 4.4, 5.8, 5.6); P.begin().ball(0, 4.4, 3.4, 3.2).commit('leather', { bias: -.3 }); L(m, -4.4, 4.4, 1, 3.8, 4.4, .8, { edge: 1, bias: .1 });
    } else if (forme === 1) { // ceinturon : large, une boucle carrée, deux sacoches
      const R = lien('leather', { h: 8.4, ry: 5, cy: -5, ourlet: 'leather', ton: .86 }); deux((d) => { dans(d * 9.6, 5.4, d * -.16, 1, () => { f('leather', [[-3.6, -3.4], [3.6, -3.4], [4, 6], [0, 7.4], [-4, 6]], { bevel: 1.8, curve: .4, bias: .02, shadow: [0, 1, .24] }); f('leather', [[-4, -4], [4, -4], [3.6, 1], [0, 2.8], [-3.6, 1]], { bevel: 1.2, bias: .12, shadow: [0, 1, .2] }); clou(m, 0, 1.2, 1.1); }); });
      f(m, [[-6, -3], [6, -3], [6, 7.4], [-6, 7.4]], { bevel: 1.9, shadow: [0, 1, .24] }); f('ink', [[-3.4, -.6], [3.4, -.6], [3.4, 5], [-3.4, 5]], { bevel: 0, edge: 1, bias: -.2 }); f('leather', [[-3.4, .8], [3.4, .8], [3.4, 3.8], [-3.4, 3.8]], { bevel: .8, bias: .06, edge: 1 }); L(m, -4.6, 2.2, 1.1, 4, 2.2, .8, { edge: 1, bias: .14 }); deux((d) => { clou('gold', d * 4.8, -1.8, .8); clou('gold', d * 4.8, 6.2, .8); });
    } else if (forme === 2) dans(-1, -.6, -.62, .98, () => { // baudrier : porté en travers, plaques d'argent, un anneau pour l'épée
      const R = lien('cloth', { h: 7, rx: 15.6, ry: 6.4, cy: -4.4, ourlet: 'gold', ton: .78, jonc: .5, fond: 'leather' }); for (const q of [.13, .29, .71, .87]) sur(R, q, () => { f(m, [[-2, -2.6], [2, -2.6], [2, 2.6], [-2, 2.6]], { bevel: 1.2 }); });
      f(m, branches(6.6, 5.2, 4, 0, 5.4, 0), { bevel: 2, bias: .02, shadow: [0, 1, .24] }); pierre(r ? 'j0' : 'j2', 0, 5.4, 3, 3); P.begin(.4); for (let i = 0; i < 10; i++) { const a = i * TAU / 10, b = a + TAU / 10; P.limb(8 + cos(a) * 3, 11.6 + sin(a) * 3, .9, 8 + cos(b) * 3, 11.6 + sin(b) * 3, .9); } P.commit(m, { bias: .06 });
    });
    else if (forme === 3) { // boucle : une feuille large comme deux mains
      const R = lien('dark', { h: 7, ourlet: m, ton: .62, cy: -5 }); for (const q of [.07, .18, .82, .93]) sur(R, q, () => { f(m, [[-2, 0], [0, -3], [2, 0], [0, 3]], { bevel: 1, bias: .06 }); });
      B(m, 0, 3.6, 9.2, 8.6, { bias: .02, shadow: [0, 1, .24] }); P.begin().ball(0, 3.6, 6.2, 5.8).commit('pNuit', { ton: .16 }); if (K > .9) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39; T([[cos(a) * 6.8, 3.6 + sin(a) * 6.4], [cos(a + .24) * 8.2, 3.6 + sin(a + .24) * 7.8]], g, .35); }
      { const w = K > .9 ? 1 : .62; f(m, [[0, -7.4], [3.4 * w, -1], [4 * w, 4], [0, 14.8], [-4 * w, 4], [-3.4 * w, -1]], { bevel: 1.8, curve: .3, bias: .08, shadow: [0, 1, .24] }); } if (K > .9) T([[0, -5], [0, 12]], g, .5); if (gd) deux((d) => { T([[0, 1], [d * 2.6, -1.4]], g, .35); T([[0, 7.4], [d * 2.6, 5]], g, .35); }); if (r) pierre('j9', 0, 3.4, 2.4, 3.2);
    } else if (forme === 4) { // sangles : trois lanières, une gueule de fer
      const R = lien('chardark', { h: 9.4, ry: 4.8, cy: -5.4 }); for (const [y, t] of [[2.8, .5], [5.8, .42]]) { const p = []; for (let i = 0; i <= 12; i++) { const a = PI * i / 12; p.push([cos(a) * 14.2, -5.4 + sin(a) * 4.8 + y]); } T(p, 'ink', .1, .5); } for (const q of [.08, .2, .32, .68, .8, .92]) { const [x, y] = R(q, .5); f(m, [[x - 1.7, y - 3], [x, y - 5.4], [x + 1.7, y - 3], [x + 1.4, y + 2], [x, y + 5.2], [x - 1.4, y + 2]], { bevel: 1.1, bias: .08 }); }
      f(m, [[-6.4, -6.4], [-3, -4.4], [0, -6], [3, -4.4], [6.4, -6.4], [7, 1], [3.4, 6.4], [2.4, 10.6], [0, 7.6], [-2.4, 10.6], [-3.4, 6.4], [-7, 1]], { bevel: 2, curve: .3, shadow: [0, 1, .26] }); deux((d) => { f(g, [[d * 1.4, .4], [d * 5, -2.2], [d * 4.4, .8], [d * 2.4, 1.8]], { bevel: 0, glow: .5, edge: 1 }); D(d * 3.4, -.2, g, .98); f('fang', [[d * 1, 5], [d * 2.8, 5], [d * 1.8, 8.4]], { bevel: 0, bias: -.1 }); if (r) corne('j8', d * 5.6, -4.6, d * 4.4, -7, 3.2, d * 1.4, { bias: .12 }); }); L('ink', -.6, 3.6, .7, .6, 3.6, .7, { edge: 0 });
    } else { // écharpe : une soie de nuit nouée sous une étoile
      f('cloth', [[-2.6, 3], [2, 3], [-1.4, 15.4], [-4, 13], [-8, 15.6]], { bevel: 1.4, bias: -.1 }); f('cloth', [[.4, 3], [4.4, 3], [10.4, 13], [6.4, 12.6], [4, 16]], { bevel: 1.4, bias: -.02 }); if (K > .9) { T([[-7.4, 14.8], [-3.8, 12.4], [-1.4, 14.6]], m, .95, .6); T([[4.2, 15], [6.6, 11.8], [9.8, 12.4]], m, .95, .6); } if (gd) { D(-3.6, 9.4, 'g5', .9); D(5, 8.4, 'g5', .7); D(2.6, 11, 'g5', .95); }
      const R = lien('cloth', { h: 7, cy: -4.4, ourlet: m, ton: .9 }); if (gd) for (const [q, v] of [[.12, .5], [.22, .7], [.3, .36], [.72, .6], [.82, .4], [.92, .62]]) { const [x, y] = R(q, v); D(x, y, 'g5', q > .5 ? .7 : .95); }
      if (K > .9) deux((d) => corne(m, d * 3, 2.6, d * 8, -3.4, 4, d * -1.4, { bias: .08 })); f(m, branches(7.6, 3.4, 4, 0, 3), { bevel: 1.8, bias: .06, shadow: [0, 1, .24] }); astre(0, 3, 5.2); if (r) { pierre(j, 0, 3, 1.8, 1.8); deux((d) => sur(R, d > 0 ? .85 : .15, () => pierre(j, 0, 0, 1.7, 1.7))); }
    }
  });

  /* ================= TALISMANS : on les tient dans la main, jamais au cou ================= */
  piece('talisman', (m, g, j, forme, r) => {
    if (forme === 0) { // fétiche : un petit visage de cuivre, des plumes, un nœud
      for (const [a, l, n, o] of [[-.98, 9.4, 'charlight', -.1], [.98, 9.4, 'charlight', -.1], [-.52, 11, 'scarf', -.04], [.52, 11, 'scarf', -.12], [0, 11.4, 'fang', -.16]]) dans(0, -4, a, 1, () => { corne(n, 0, -1, 0, -l, 4.6, .6, { bias: o }); T([[0, -3], [0, -l * .8]], null, -.16); });
      L('leather', -2.4, 7, .8, -5.4, 13, .8); L('leather', 2.4, 7, .8, 5.4, 13, .8); L('leather', 0, 7, .8, 0, 14, .8); for (const [x, y] of [[-5.4, 12.6], [5.4, 12.6]]) B(m, x, y, 1.9, 1.9); corne('fang', 0, 11, 0, 5, 3, .4, { bias: -.1 });
      S(m, [[-6.8, -6], [0, -8.6], [6.8, -6], [7.6, 1], [4.6, 7], [0, 9], [-4.6, 7], [-7.6, 1]], { bevel: 2.8, curve: .4, shadow: [0, -1, .24] }); deux((d) => { f('ink', [[d * 1.6, -1.6], [d * 5.6, -3.4], [d * 5.2, .4], [d * 2.6, 1]], { bevel: 0, edge: 1, bias: -.2 }); D(d * 3.4, -.9, 'hot', .75, .9); if (gd) T([[d * 6, -4.4], [d * 1.6, -2.8]], m, .97); }); f(m, [[-1.2, -5], [1.2, -5], [1.9, 2.6], [-1.9, 2.6]], { bevel: .9, bias: .12, edge: 1 });
      f('ink', [[-2.6, 4.4], [2.6, 4.4], [1.4, 6.4], [-1.4, 6.4]], { bevel: 0, edge: 1, bias: -.2 }); if (gd) { for (const x of [-1.2, 1.2]) D(x, 5, 'fang', .8, .6); deux((d) => T([[d * 6, 2], [d * 3.6, 3.4]], m, .1)); }
    } else if (forme === 1) { // amulette : un œil de fer dans son triangle
      L('leather', -1.4, -10, .9, -3, -15, .9); L('leather', 1.4, -10, .9, 3, -15, .9); L('leather', -3, -15, .9, 3, -15, .9); B('gold', 0, -11, 2.4, 2.2); f(m, [[0, -11], [3, -9.6], [13.4, 8], [12, 11.4], [-12, 11.4], [-13.4, 8], [-3, -9.6]], { bevel: 2.4, curve: .2 }); f(m, [[0, -6.4], [9.4, 8.4], [-9.4, 8.4]], { bevel: .9, bias: -.26, edge: 1 });
      S('fang', [[-6, 4], [0, -.4], [6, 4], [0, 7.6]], { bevel: 1.4, bias: -.14 }); B('j2', 0, 3.6, 2.6, 2.8, { edge: 1 }); D(0, 3.6, 'ink', .1, 1); D(-1, 2.6, 'j2', .99); for (const [x, y] of [[0, -8.4], [10.6, 9.4], [-10.6, 9.4]]) clou('gold', x, y, 1.2); for (const x of [-6, 0, 6]) { L(m, x, 11, .8, x, 13, .8); f(m, [[x - 1.8, 12.4], [x + 1.8, 12.4], [x, 16]], { bevel: .8, bias: .04 }); }
    } else if (forme === 2) { // insigne : un ruban, un écu d'argent
      f('cloth', [[-7.4, -15], [7.4, -15], [6, -3], [-6, -3]], { bevel: 1.2, bias: .04 }); deux((d) => { f(r ? 'gold' : 'scarf', [[d * 2.4, -15], [d * 5, -15], [d * 4, -3], [d * 2, -3]], { bevel: 0, edge: 0, bias: -.02 }); }); f(m, [[-8.4, -15.8], [8.4, -15.8], [8.4, -13], [-8.4, -13]], { bevel: 1 });
      f(m, [[-9.4, -4.4], [0, -7], [9.4, -4.4], [10, 3], [6, 10.6], [0, 15.6], [-6, 10.6], [-10, 3]], { bevel: 2, shadow: [0, -1, .24] }); { const p = [[-6.8, -2.2], [0, -4.2], [6.8, -2.2], [7.2, 2.8], [4.4, 8.8], [0, 12.4], [-4.4, 8.8], [-7.2, 2.8]], c = [0, 2.6]; F(m, [p[7], p[0], p[1], c], -.35, -.5, { edge: 1 }); F(m, [p[1], p[2], p[3], c], .25, -.35); F(m, [p[3], p[4], p[5], c], .6, .5); F(m, [p[5], p[6], p[7], c], -.2, .4); }
      f('gold', branches(5.4, 2.3, 5, 0, 2.8), { bevel: 1.3, bias: .04 }); if (r) pierre('j0', 0, 2.8, 1.9, 1.9); else clou('gold', 0, 2.8, 1);
    } else if (forme === 3) { // relique : une lueur gardée dans une cage de feuilles
      B(m, 0, -13, 2.6, 2.4); if (gd) B('ink', 0, -13, 1.1, 1, { edge: 0 }); S('ink', [[0, -8], [6.4, -2], [6.4, 6], [0, 11], [-6.4, 6], [-6.4, -2]], { bevel: 0, bias: -.1 }); S(g, [[0, -4], [4, .4], [3.6, 5.4], [0, 8.4], [-3.6, 5.4], [-4, .4]], { bevel: 0, glow: .12, edge: 0 }); S(g, [[0, -2], [2.6, 1.6], [0, 6.6], [-2.6, 1.6]], { bevel: 0, glow: .5, edge: 0 }); D(0, 2, g, .99, 1.2);
      deux((d) => { const c = spline([[d * 1.6, -9], [d * 7.6, -4], [d * 8.6, 3], [d * 5.4, 9], [d * 1.4, 12]], false, 3); P.begin(.4); for (let i = 1; i < c.length; i++) P.limb(c[i - 1][0], c[i - 1][1], 1.5, c[i][0], c[i][1], 1.5); P.commit(m); corne(m, d * 7, -4, d * 5.6, -5, 3.8, d * -1.4, { bias: .1 }); corne(m, d * 7.8, 4, d * 6, 1.4, 3.6, d * 1.6, { bias: -.02 }); }); L(m, 0, -9, 1.3, 0, 11, 1.3); if (gd) T([[0, -8], [0, 10]], m, .98);
      f(m, [[-4.6, -9.4], [0, -12.4], [4.6, -9.4], [2.6, -6.4], [-2.6, -6.4]], { bevel: 1.4, bias: .06 }); f(m, [[-4.6, 9.4], [4.6, 9.4], [2.4, 13], [0, 16], [-2.4, 13]], { bevel: 1.4 }); if (r) pierre('j9', 0, 2, 2.4, 3.2);
    } else if (forme === 4) { // totem : deux visages l'un sur l'autre, des cornes
      deux((d) => corne(m, d * 4, -10, d * 7, -4.8, 4.4, d * -2, { bias: .1 })); f(m, [[-6, -11], [-2, -13], [2, -13], [6, -11], [6.6, -3], [5, 1.4], [-5, 1.4], [-6.6, -3]], { bevel: 2, curve: .4 }); f(m, [[-5, 1.6], [5, 1.6], [7.6, 5], [6.4, 11], [-6.4, 11], [-7.6, 5]], { bevel: 1.8, curve: .4, bias: -.06 }); f(m, [[-8, 11.4], [8, 11.4], [9.4, 15.6], [-9.4, 15.6]], { bevel: 1.4, bias: -.02 }); deux((d) => f(m, [[d * 7, 3.6], [d * 12.4, 1], [d * 10, 8], [d * 7, 9]], { bevel: 1.2, bias: .06 }));
      deux((d) => { f(g, [[d * 1.4, -6.4], [d * 5, -8.4], [d * 4.4, -5.6]], { bevel: 0, glow: .55, edge: 1 }); f(g, [[d * 1.6, 5], [d * 5, 4], [d * 4.6, 6.6], [d * 2, 6.8]], { bevel: 0, glow: .3, edge: 1 }); }); f(m, [[-1.2, -9], [1.2, -9], [1.8, -3.4], [-1.8, -3.4]], { bevel: .9, bias: .14, edge: 1 }); T([[-3.4, -1.4], [3.4, -1.4]], 'ink', .1, .6); for (const x of [-2, 0, 2]) D(x, -.6, 'fang', .7, .6); T([[-3, 9], [0, 8.4], [3, 9]], 'ink', .1, .6); if (gd) T([[-7, 13.4], [7, 13.4]], g, .3); if (r) f('j8', [[0, -16.4], [2.4, -12.6], [0, -9.6], [-2.4, -12.6]], { bevel: 1, bias: .14 });
    } else { // astrolabe : des cercles qui tournent autour d'une étoile
      const cercle = (rx, ry, a, w, o) => { P.begin(.3); for (let i = 0; i < 24; i++) { const p = i * TAU / 24, q = p + TAU / 24, c = cos(a), s = sin(a), X = (u) => cos(u) * rx * c - sin(u) * ry * s, Y = (u) => cos(u) * rx * s + sin(u) * ry * c; P.limb(X(p), Y(p) + 1, w, X(q), Y(q) + 1, w); } P.commit(m, o); };
      P.begin().ball(0, 1, 11).commit('cloth', { bias: -.3 }); if (gd) for (const [x, y, t] of [[-6, -3, .9], [5, 6, .7], [6, -4, .95], [-4, 7, .6], [-8, 3, .7], [1, -7, .8]]) D(x, y, 'g5', t); cercle(12.4, 12.4, 0, 1.6, { bias: .02 }); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; if (gd) T([[cos(a) * 11.6, 1 + sin(a) * 11.6], [cos(a) * 13, 1 + sin(a) * 13]], m, .1); } cercle(11.6, 3.6, -.5, .95, { bias: .1 }); if (K > .9) cercle(11.6, 3.6, .9, .9, { bias: -.1 });
      B(m, 0, -13.4, 2.4, 2.2, { bias: .1 }); f(m, branches(6.6, 2.6, 4, 0, 1), { bevel: 1.4, bias: .08 }); astre(0, 1, 5, 'g3'); B(j, 10.4, -4.6, 1.9, 1.9, { bias: .1 }); if (r) { pierre(j, 0, 1, 2, 2); B(j, -8.4, 9.4, 1.9, 1.9, { bias: .1 }); astre(-11.6, -11, 2.6, g); } else B(j, -8.4, 9.4, 1.5, 1.5);
    }
  });

  /* ================= LES SIGNES ================= */
  const { I, POSE, outils: O } = RIG.SIGNES, NOUVEAUX = [], signe = (id, g) => { NOUVEAUX.push(id); I[id] = () => { ouvre(O.P, O.k); if (O.k < .45 && PETITS[id]) mosaique(PETITS[id]); else g(); }; }, E = (x, y, m, t = .8) => O.apres.push([x, y, m, t]); // étincelle posée après le contour
  const { COEUR } = O, ech = (p, s, x = 0, y = 0) => p.map(([a, b]) => [x + a * s, y + b * s]);
  const PETITES = ['gants', 'jambieres', 'bottes', 'collier', 'ceinture', 'talisman'];
  for (const nom of PETITES) for (let t = 0; t < 10; t++) I[nom + '-' + t] = () => KIND[nom](O.P, t, O.k);


  /* ================= GEMMES : cinq pierres, cinq rangs, de l'éclat brut au joyau serti ================= */
  const TAILLES = { // chacune sa coupe : on les reconnaît à leur forme autant qu'à leur couleur
    grenat: ['pGrenat', 'g7', [[-.62, -.86], [.62, -.86], [1, -.3], [.52, .5], [0, 1], [-.52, .5], [-1, -.3]]], emeraude: ['pEmeraude', 'g3', [[-.5, -1], [.5, -1], [.86, -.62], [.86, .62], [.5, 1], [-.5, 1], [-.86, .62], [-.86, -.62]]],
    ambre: ['pAmbre', 'g5', [[0, -1], [.4, -.46], [.78, .06], [.8, .5], [.46, .9], [0, 1], [-.46, .9], [-.8, .5], [-.78, .06], [-.4, -.46]]], saphir: ['j2', 'g8', [[0, -1], [.49, -.52], [1, 0], [.49, .52], [0, 1], [-.49, .52], [-1, 0], [-.49, -.52]]], amethyste: ['j4', 'g4', [[0, -1], [.82, -.5], [.82, .5], [0, 1], [-.82, .5], [-.82, -.5]]],
  };
  /* une taille franche : la couronne de facettes, une ceinture d'étoiles entre elles, la table */
  function taille(m, F0, x, y, r, o = {}) {
    const p = F0.map(([a, b]) => [x + a * r, y + b * r]), n = p.length, c = [x, y], a = (q, t) => q.map(([u, v]) => [x + (u - x) * t, y + (v - y) * t]), mi = (u, v) => [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], b = o.bias || 0;
    for (let i = 0; i < n; i++) { const q = p[(i + 1) % n], [u, v] = mi(p[i], q), d = Math.hypot(u - x, v - y) || 1; F(m, [p[i], q, c], (u - x) / d * .74, (v - y) / d * .74, { edge: i ? 0 : 2, bias: b }); }
    if (o.fines && gd) { const q = a(p, .78); for (let i = 0; i < n; i++) { const u = mi(q[i], q[(i + 1) % n]), k = mi(p[i], p[(i + 1) % n]), d = Math.hypot(u[0] - x, u[1] - y) || 1; F(m, [q[i], mi(q[i], k), k, mi(q[(i + 1) % n], k), q[(i + 1) % n], a([u], .7)[0]], (u[0] - x) / d * .3 - .1, (u[1] - y) / d * .3, { bias: b + (i & 1 ? .1 : -.1) }); } }
    const t = a(p, o.table || .52); F(m, t, .1, .1, { bias: b - .22 }); F(m, [t[0], t[1], c, t[n - 1]], 0, 0, { bias: b + .02 }); if (o.eclat !== 0) { const h = a(p, .7); T([h[n - 1], mi(h[n - 1], h[0])], m, .99); }
  }
  for (const id in TAILLES) { const [m, g, F0] = TAILLES[id];
    signe(`gemme-${id}-0`, () => { // l'éclat brut, encore pris dans sa roche
      F('char', [[-10, 4], [-6, -1], [2, -2], [4, 6], [-2, 11], [-9, 10]], -.3, -.2, { edge: 2, bias: .1 }); F('char', [[2, -2], [9, 1], [10, 7], [4, 11], [-2, 11], [4, 6]], .4, .3, { bias: .06 }); dans(-.6, .6, .3, 1, () => { F(m, [[-5, 4], [-6, -4], [-1, -10], [0, 4]], -.3, .1, { edge: 2, bias: -.24 }); F(m, [[-1, -10], [4.6, -5], [4, 4], [0, 4]], .6, .2, { bias: -.14 }); F(m, [[-6, -4], [-1, -10], [-1.6, -3]], -.2, -.3, { bias: -.16 }); });
    });
    signe(`gemme-${id}-1`, () => { dans(0, .6, .18, 1, () => { S(m, F0.map(([a, b]) => [a * 8.4, b * 8.8]), { bevel: 5, curve: .3, bias: -.12 }); P.begin().ball(-2.4, -3.2, 2.8, 1.6, -.6).commit(m, { edge: 0, bias: .3 }); if (gd) T([[2.4, 5], [4.6, 2.4]], m, .5); }); }); // poli à la main
    signe(`gemme-${id}-2`, () => taille(m, F0, 0, 0, 10.4)); // taillé
    signe(`gemme-${id}-3`, () => { taille(m, F0, 0, 0, 13, { fines: 1, table: .5 }); E(-12, -10, g, .8); E(12, 9, g, .5); }); // taillé fin
    signe(`gemme-${id}-4`, () => { // le joyau : serti d'or, il éclaire tout seul
      const q = F0.map(([a, b]) => [a * 14.4, b * 14.4]); f(id === 'ambre' ? 'iron' : 'gold', q, { bevel: 2, bias: id === 'ambre' ? .06 : -.04 }); P.begin().poly(F0.map(([a, b]) => [a * 11.6, b * 11.6]), { bevel: 0 }).commit('ink', { edge: 0, bias: -.2 }); taille(m, F0, 0, 0, 11, { fines: 1, table: .46, bias: .06 }); f(g, branches(5, 1.3, 4), { bevel: 0, edge: 0, glow: .5 }); f(g, branches(2.8, 1, 4), { bevel: 0, edge: 0, glow: .97 });
      F0.forEach(([a, b], i) => { if (!(i & 1) || F0.length < 7) B(id === 'ambre' ? 'm1' : 'gold', a * 12.6, b * 12.6, 1.9, 1.9, { edge: 1, bias: .12 }); }); for (const [x, y, t] of [[-14, -11, .9], [14, -10, .7], [13, 12, .9], [-13, 12, .6]]) { E(x, y, g, t); if (gd) for (const [a, b] of [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) E(x + a, y + b, g, .2); }
    });
  }
  signe('chaton', () => { // le logement vide : quatre griffes de fer autour d'un trou
    B('iron', 0, 0, 11.6, 11.6, { bias: .02 }); P.begin().ball(0, 0, 8.8).commit('pNuit', { bias: 0, ton: .3 }); P.begin().ball(0, 1.2, 7.8, 7.4).commit('pNuit', { edge: 0, ton: .06 }); T([[-5.4, 6.4], [0, 8.4], [5.4, 6.4]], 'pNuit', .6); for (const a of [PI * .25, PI * .75, PI * 1.25, PI * 1.75]) { const c = cos(a), q = sin(a); L('iron', c * 12.4, q * 12.4, 2.2, c * 7.6, q * 7.6, 1.5, { bias: .14 }); D(c * 11.6 - .5, q * 11.6 - .6, 'iron', .95); }
  });

  /* ================= ENSEMBLES : sept petits blasons, sombres, une seule figure claire ================= */
  const CHAMP = [[-9.4, -10.4], [0, -12.8], [9.4, -10.4], [9.4, .6], [6.4, 6.8], [0, 12], [-6.4, 6.8], [-9.4, .6]];
  function blason(id, bord, champ, b, g) { signe('ensemble-' + id, () => { f(bord, CHAMP.map(([x, y]) => [x * 1.34, y * 1.24 + .2]), { bevel: 2, bias: -.02 }); f(champ, CHAMP.map(([x, y]) => [x * 1.06, y * 1.02]), { bevel: 1.6, curve: .34, bias: b, edge: 1 }); if (gd) for (const [x, y] of [[-10.8, -11], [10.8, -11], [0, 13.4]]) clou(bord, x, y, 1); g(); }); }
  blason('carrier', 'iron', 'brick', -.16, () => { // le pic planté dans la pierre
    F('iGres', [[-8, 5], [-3, 1.6], [3, 1.6], [8, 5], [5.4, 9.4], [0, 12], [-5.4, 9.4]], -.1, -.2, { edge: 2 }); F('iGres', [[3, 1.6], [8, 5], [5.4, 9.4], [0, 12], [1, 6]], .5, .4); L('wood', 0, 5, 1.3, 0, -9, 1.3, { bias: .2 }); S('m1', [[-9.4, -3.4], [-5, -8.4], [0, -9.8], [5, -8.4], [9.4, -3.4], [4, -5.4], [0, -6], [-4, -5.4]], { bevel: 1.4, bias: .1, shadow: [0, 1, .3] }); f('gold', [[-1.8, -10.4], [1.8, -10.4], [1.8, -5], [-1.8, -5]], { bevel: .9 });
  });
  blason('meute', 'iron', 'char', -.02, () => { // la tête du loup, de face
    deux((d) => { f('ash', [[d * 2, -5], [d * 6.4, -11], [d * 8.4, -2], [d * 5.4, 1]], { bevel: 1.4, bias: d < 0 ? .1 : -.02 }); f('ink', [[d * 4, -5], [d * 6.2, -8.6], [d * 6.8, -3.4]], { bevel: 0, edge: 0 }); }); f('ash', [[-6.4, -3], [0, -6], [6.4, -3], [8.4, 2.4], [4.4, 4.4], [2.4, 9.4], [0, 10.6], [-2.4, 9.4], [-4.4, 4.4], [-8.4, 2.4]], { bevel: 2, curve: .4, bias: .08 }); f('ashlight', [[-1.6, -1], [1.6, -1], [2.8, 6], [0, 9.4], [-2.8, 6]], { bevel: 1, edge: 1 });
    f('ink', [[-1.8, 6], [1.8, 6], [0, 8.6]], { bevel: 0, edge: 0 }); deux((d) => { f('ink', [[d * 1.6, 1.6], [d * 6, -1.4], [d * 5.4, 2]], { bevel: 0, edge: 0 }); D(d * 3.8, .4, 'eyeA', .85, .9); if (gd) D(d * 4.6, 0, 'eyeA', .5, .6); });
  });
  blason('lampe', 'iron', 'water', -.24, () => { // une lanterne sous l'eau, encore allumée
    P.begin().ball(0, 1, 7.6, 7).commit('g8', { edge: 0, glow: .04 }); P.begin(.4); for (let i = 0; i < 6; i++) { const a = PI + i * PI / 6, q = a + PI / 6; P.limb(cos(a) * 3.4, -6 + sin(a) * 3.6, .9, cos(q) * 3.4, -6 + sin(q) * 3.6, .9); } P.commit('iron', { bias: .2 }); f('iron', [[-5, -3.4], [-2.4, -6.6], [2.4, -6.6], [5, -3.4]], { bevel: 1, bias: .1 }); f('g8', [[-4, -3.2], [4, -3.2], [4.4, 5.4], [-4.4, 5.4]], { bevel: 0, glow: .3 }); S('g8', [[0, -2.4], [2.6, 1.6], [0, 4.6], [-2.6, 1.6]], { bevel: 0, edge: 0, glow: .7 }); D(0, 1.8, 'g8', .99, 1.1);
    for (const x of [-4.2, 4.2]) L('iron', x, -3, .8, x * 1.06, 5.4, .8, { bias: .16 }); f('iron', [[-5.6, 5], [5.6, 5], [4.6, 8], [-4.6, 8]], { bevel: 1, bias: .1 }); if (gd) for (const [x, y] of [[-7.4, -6], [7, -3.4], [6.4, -8.4]]) D(x, y, 'water', .9, .8);
  });
  blason('vaur', 'gold', 'cloth', -.2, () => { // le heaume des gardes de Vaur, et ce qui brille dedans
    f('m1', [[-5.4, -8.6], [5.4, -8.6], [6.8, -2], [6.4, 4.4], [3.4, 8], [0, 10], [-3.4, 8], [-6.4, 4.4], [-6.8, -2]], { bevel: 1.8, curve: .5, bias: -.12 }); f('ink', [[-6, -3.4], [6, -3.4], [6, -.6], [-6, -.6]], { bevel: 0, edge: 1, ton: .02 }); deux((d) => { D(d * 3.2, -2, 'g3', .8, 1); if (gd) D(d * 4.4, -2, 'g3', .3, .7); }); f('gold', [[-1.2, -8.8], [1.2, -8.8], [1.4, 9.4], [0, 10.4], [-1.4, 9.4]], { bevel: .8, bias: .04 }); f('gold', [[-6.4, .4], [6.4, .4], [6.4, 2.2], [-6.4, 2.2]], { bevel: .7, bias: -.06, edge: 1 }); if (gd) deux((d) => { for (const [x, y] of [[2.8, 4.4], [4.6, 4.4], [2.8, 6.4]]) D(d * x, y, 'ink', .1, .5); });
  });
  blason('serment', 'pNuit', 'chardark', .06, () => { // l'épée brisée net, la promesse qui fuit par la cassure
    dans(1.4, -4, .16, 1, () => { F('m1', [[-2.6, 2.4], [-2.6, -6], [0, -9], [0, 1]], -.4, -.3, { edge: 2 }); F('m1', [[0, 1], [0, -9], [2.6, -6], [2.6, 3.4]], .5, .2); }); dans(-1.2, 2.4, -.12, 1, () => { F('m1', [[-2.6, 5], [-2.6, -1.4], [0, -.2], [0, 5]], -.4, -.3, { edge: 2 }); F('m1', [[0, 5], [0, -.2], [2.6, -2], [2.6, 5]], .5, .2); f('m4', [[-6.4, 3.6], [6.4, 3.6], [5.4, 6], [-5.4, 6]], { bevel: 1, bias: .1 }); L('leather', 0, 6, 1.2, 0, 8.6, 1.2); }); T([[-5, -2.4], [-2, -.6], [1, -1.6], [5.4, -.2]], 'g4', .6, .7); T([[-2, -.6], [1, -1.6]], 'g4', .98); if (gd) { D(6, -4, 'g4', .5); D(-6, 1.4, 'g4', .4); D(5, 3, 'g4', .8); }
  });
  blason('etoile', 'm3', 'pNuit', .02, () => { // l'étoile du veilleur
    f('m9', branches(9.4, 3, 4, 0, -.4), { bevel: 1.4, bias: .02 }); f('m9', branches(5.6, 2.6, 4, 0, -.4, -PI / 4), { bevel: 1.2, bias: -.1 }); f('g3', branches(5.6, 1.7, 4, 0, -.4), { bevel: 0, glow: .5, edge: 0 }); D(0, -.4, 'g3', .99, 1.3); for (const [x, y, t] of [[-6.4, -7, .9], [6.6, -6, .5], [5.4, 6, .8], [-5, 6.4, .5]]) D(x, y, 'g8', t, .7);
  });
  blason('nuit', 'dark', 'pNuit', -.06, () => { // l'astre éteint, un filet de feu tout autour
    f('hot', branches(10, 6.4, 8, 0, -.6, 0), { bevel: 0, glow: .02 }); P.begin().ball(0, -.6, 7.2).commit('hot', { edge: 0, glow: .24 }); P.begin().ball(0, -.6, 6.4).commit('hot', { edge: 0, glow: .6 }); P.begin().ball(.7, .1, 5.6).commit('ink', { edge: 0, ton: .02 }); T([[-5.4, -3.4], [-3.4, -5.6]], 'hot', .99, .8); D(3.4, -5.4, 'hot', .97, .8);
  });

  /* ================= ATTRIBUTS : une couleur, une figure ================= */
  signe('attr-force', () => { f('pGrenat', branches(15.4, 10, 10), { bevel: 1.6, bias: -.18 }); dans(0, 1.4, 0, .98, () => { poing('m7'); f('m7', [[-6, 8], [6, 8], [7.4, 13], [-7.4, 13]], { bevel: 1.4, bias: -.02 }); T([[-6.4, 9.8], [6.4, 9.8]], 'gold', .8, .6); }); });
  signe('attr-agilite', () => { // une aile déployée : les rémiges, les couvertures, l'attache d'or
    const plume = (x, y, a, l, w, b) => dans(x, y, a, 1, () => { f('pEmeraude', spline([[0, w * .3], [l * .4, w * .6], [l * .82, w * .4], [l, -w * .1], [l * .8, -w * .44], [l * .3, -w * .46]], true, 3), { bevel: 1.5, bias: b }); T([[l * .2, 0], [l * .86, 0]], 'pEmeraude', b > -.06 ? .88 : .62, .3); });
    [[-.98, 25, .06], [-.78, 24.4, .02], [-.58, 22.4, -.04], [-.38, 19.6, -.1], [-.17, 16, -.16], [.06, 12, -.22]].forEach(([a, l, b], i) => plume(-10 + i * .7, 7.6 + i * .8, a, l, 5.6, b)); [[-1.14, 15, .16], [-.82, 14, .1], [-.48, 12.4, .04], [-.12, 10, -.04]].forEach(([a, l, b], i) => plume(-10.6 + i * .5, 8 + i * 1, a, l, 5.4, b));
    B('gold', -9.4, 9.4, 3.8, 3.6, { shadow: [1, -1, .2] }); pierre('pEmeraude', -9.4, 9.4, 1.9, 1.9); E(-13, -10, 'g3', .8); E(12, 9, 'g3', .5); E(5, 13, 'g3', .8);
  });
  signe('attr-endurance', () => { // un cœur d'ambre cerclé de fer
    S('pAmbre', ech(COEUR, 1, 0, .8), { bevel: 5, curve: .3, bias: -.1 }); if (gd) P.begin().ball(-6.6, -5.4, 2.6, 1.7, -.7).commit('pAmbre', { edge: 0, bias: .5 }); for (const a of [-1, 1]) { P.begin(.3).limb(-10.6 * a, -8.4, 1.6, 0, 2.4, 1.9).limb(0, 2.4, 1.9, 6.4 * a, 8.4, 1.5).commit('iron', { bias: .16, shadow: [0, 1, .26] }); }
    f('iron', branches(5.4, 4, 4, 0, 2.4), { bevel: 1.6, bias: .16, shadow: [0, 1, .24] }); clou('gold', 0, 2.4, 1.8); for (const [x, y] of [[-8.8, -6.8], [8.8, -6.8], [-5, 7], [5, 7]]) clou('iron', x, y, .9); if (gd) { T([[-10, 2], [-8.4, 4.4]], 'pAmbre', .95); T([[-2.6, -5.4], [0, -4]], 'pAmbre', .9); } E(12, 9, 'g5', .7); E(-13, 8, 'g5', .4);
  });
  signe('attr-esprit', () => { // un œil ouvert dans une flamme bleue
    const FL = [[.6, -15.4], [3, -9.4], [8.4, -8.4], [10.6, -1], [15, 1.6], [10.4, 7.4], [5.4, 12], [0, 14.6], [-5.4, 12], [-10.4, 7.4], [-15, 1.6], [-10.6, -1], [-9.4, -7], [-4.4, -7.4], [-2.4, -10.4]]; f('j2', FL, { bevel: 2.6, bias: -.12 }); f('g8', ech(FL, .78, 0, 1), { bevel: 0, edge: 0, glow: .06 }); S('fang', [[-10.4, 2], [-4.4, -3], [0, -4.2], [4.4, -3], [10.4, 2], [4.4, 6.6], [0, 7.6], [-4.4, 6.6]], { bevel: 1.8, curve: .3, bias: -.06 }); B('j2', 0, 1.6, 4.8, 5, { edge: 1 }); P.begin().ball(0, 1.6, 2.4, 3.6).commit('ink', { edge: 0, ton: .05 }); D(-1.6, -.4, 'fang', .99, 1); if (gd) T([[2, 4.4], [3.2, 2.6]], 'g8', .4); E(-12, -9, 'g8', .8); E(11, -12, 'g8', .5);
  });
  signe('attr-chance', () => { // une étoile filante
    for (const [x, y, X, Y, w, b] of [[3, -1, -16, 9, 6, .06], [5, 2, -14, 12.4, 5.4, -.06], [1, -4, -15, 4, 4.4, -.14]]) corne('j4', x, y, X, Y, w, 1, { bias: b }); T([[-1, 2], [-8, 7]], 'g4', .5, .5); f('gold', branches(10.4, 4.4, 5, 5, -4.4, -PI / 2 + .2), { bevel: 2.4, bias: -.02 }); f('j4', branches(6.4, 2.8, 5, 5, -4.4, -PI / 2 + .2), { bevel: 1.6, bias: .1, edge: 1 }); D(3.6, -5.6, 'j4', .99, 1); E(-12, -8, 'g4', .8); E(13, 9, 'g4', .6); E(-5, -12, 'g4', .4); E(4, 12, 'g4', .9);
  });

  /* ================= FAÇONS DE FORGER ================= */
  const maillet = (m, s = 1, chaud) => { L('wood', -13, 0, 1.6, 5, 0, 1.6, { bias: .1 }); L('leather', -13, 0, 1.9, -8, 0, 1.9); f(m, [[3, -8.6], [10.4, -8.6], [11.2, -6], [11.2, 6], [10.4, 8.6], [3, 8.6], [2.2, 6], [2.2, -6]], { bevel: 2.4, bias: .1 }); f('gold', [[2.2, -2.4], [11.6, -2.4], [11.6, 2.4], [2.2, 2.4]], { bevel: 1.1, bias: -.04 }); if (chaud) f('hot', [[2.6, 6], [11, 6], [10.4, 9], [3, 9]], { bevel: 0, edge: 0, glow: .4 }); };
  signe('facon-classique', () => { // le marteau et la pince, croisés
    dans(1, 1, -PI * .75, 1, () => { deux((d) => P.begin(.4).limb(-15, d * 3.8, 1.5, -3, d * 1.2, 1.7).limb(-3, d * 1.2, 1.7, 4, d * -3.6, 1.9).limb(4, d * -3.6, 1.9, 12, d * -1.4, 1.7).commit('iron', { bias: d < 0 ? .22 : .1 })); clou('m1', 0, 0, 1.8); }); dans(-1, 1.2, -PI / 4, 1.02, () => maillet('m1')); 
  });
  signe('facon-soignee', () => { // le compas d'or, un trait juste
    P.begin(.2); for (let i = 0; i < 9; i++) { const a = PI * (.14 + i * .08), b = a + PI * .08; P.limb(cos(a) * 14, -1 + sin(a) * 15, .6, cos(b) * 14, -1 + sin(b) * 15, .6); } P.commit('g8', { glow: .3 }); deux((d) => { f('gold', [[d * .2, -9], [d * 3.6, -9], [d * 10, 8], [d * 7, 9]], { bevel: 1.2, bias: d < 0 ? .08 : -.06 }); f('m1', [[d * 6.8, 8], [d * 10, 7], [d * 10.4, 15.4]], { bevel: .9, bias: .06 }); }); P.begin(.2).limb(-5, 2, 1, 0, 3.4, 1).limb(0, 3.4, 1, 5, 2, 1).commit('m1'); clou('gold', 0, 3.4, 1.4); B('gold', 0, -9.4, 4, 4, { bias: .04 }); B('j2', 0, -9.4, 1.8, 1.8, { edge: 1 }); L('gold', 0, -13, 1.3, 0, -14.6, 1.3, { bias: .1 }); E(11, -9, 'g5', .9); E(-11, -6, 'g5', .5); E(12, 2, 'g8', .7);
  });
  signe('facon-audacieuse', () => { // le coup de trop : tout explose sous le marteau
    f('hot', branches(11.4, 4.4, 7, 3.6, 5, .3), { bevel: 0, glow: .06 }); f('hot', branches(8, 3.6, 7, 3.6, 5, .5), { bevel: 0, edge: 0, glow: .4 }); f('hot', branches(5, 2.4, 6, 3.6, 5), { bevel: 0, edge: 0, glow: .8 }); dans(-3.2, -3.4, PI * .22, .92, () => maillet('m1', 1, 0)); for (const [x, y, t] of [[14, -4, .7], [13, 13, .5], [-7, 12, .7], [7, -9, .4], [-3, 14, .4], [15, 4, .9]]) { E(x, y, 'hot', t); if (gd) E(x + (x > 3 ? 1 : -1), y + (y > 5 ? 1 : -1), 'hot', t * .5); }
  });

  /* ================= LA PAGE DU PERSONNAGE ================= */
  signe('sac', () => dans(0, .3, 0, .96, () => { // la besace, pendue à son clou : un grand rabat, une bandoulière, deux coins de laiton
    P.begin(.5).limb(-11, -1, 1.5, -1.4, -14.4, 1.4).limb(-1.4, -14.4, 1.4, 1.4, -14.4, 1.4).limb(1.4, -14.4, 1.4, 11, -1, 1.5).commit('leather', { bias: -.2 }); T([[-10.6, -2.4], [-2, -14.4]], 'leather', .56, .3); f('gold', [[4.4, -11.4], [8.4, -8.8], [6.4, -5.6], [2.6, -8.4]], { bevel: 1, bias: -.06 }); L('iron', 0, -15.6, 1.3, 0, -14, 1.3, { bias: .2 }); f('leather', [[-11, -3], [11, -3], [13.4, 6], [12.8, 13], [8, 15.4], [-7, 15], [-12.6, 13.4], [-13.6, 6]], { bevel: 3.4, curve: .4, bias: -.14 });
    deux((d) => f('gold', [[d * 13, 9.4], [d * 12.4, 13.6], [d * 9, 15.2], [d * 7.4, 14.6]], { bevel: 1, bias: -.08 })); f('leather', [[-11.6, -5.4], [11.6, -5.4], [13, 1.6], [10.4, 6], [4, 8.6], [-4, 8.6], [-10.4, 6], [-13, 1.6]], { bevel: 2.4, curve: .4, bias: -.02, shadow: [0, 1, .3] }); { const c = [[-11.4, 1.4], [-9.4, 4.4], [-3.6, 6.8], [3.6, 6.8], [9.4, 4.4], [11.4, 1.4]]; T(c, 'leather', .16); if (gd) for (let i = 0; i < 5; i++) for (const t of [.3, .8]) D(c[i][0] + (c[i + 1][0] - c[i][0]) * t, c[i][1] + (c[i + 1][1] - c[i][1]) * t, 'leather', .95, .5); }
    f('leather', [[-2.4, 2], [2.4, 2], [2.2, 12], [0, 13.4], [-2.2, 12]], { bevel: 1, bias: -.06, shadow: [0, 1, .2] }); f('gold', [[-3.6, 5], [3.6, 5], [3.6, 10], [-3.6, 10]], { bevel: 1.2 }); f('ink', [[-1.4, 6.6], [1.4, 6.6], [1.4, 8.6], [-1.4, 8.6]], { bevel: 0, edge: 0 }); if (gd) deux((d) => clou('gold', d * 10.4, -3.4, 1.1));
  }));
  signe('creuset', () => dans(0, -.2, 0, .95, () => { // la terre noire, le métal blanc de chaleur, une coulée sur le bord
    f('hot', [[-6, 13], [-4, 8.4], [-1.6, 11], [1, 8], [3.4, 11], [6, 8.8], [7, 13]], { bevel: 0, glow: .04 }); f('coal', [[-13, 11], [-8, 9.4], [-3, 12], [4, 9.6], [9, 11.4], [13.4, 11], [14, 14.6], [-14, 14.6]], { bevel: 1.4, bias: .1 }); if (gd) for (const [x, y] of [[-9, 12.4], [-1, 13.4], [6, 12.4], [11, 13]]) D(x, y, 'hot', .3, .8);
    S('pNuit', [[-10.6, -6], [10.6, -6], [9.4, 4], [6.4, 11.4], [0, 12.6], [-6.4, 11.4], [-9.4, 4]], { bevel: 4.4, curve: .4, bias: .1 }); T([[-9, 6.4], [-3, 9], [3, 9], [9, 6.4]], 'hot', .1, .7); T([[-9.6, 1], [-3.6, 3.4], [3.6, 3.4], [9.6, 1]], 'iron', .7, .8); T([[-9.6, 2], [-3.6, 4.4], [3.6, 4.4], [9.6, 2]], 'iron', .2, .6);
    P.begin(.6).ball(0, -6.4, 12.4, 4.2).limb(8, -7.4, 3, 14.4, -8.4, 1.4).commit('pNuit', { bias: .24 }); P.begin(.5).ball(0, -6.2, 9.8, 2.7).limb(6, -6.8, 1.6, 12.4, -7.8, .8).commit('hot', { edge: 1, glow: .4 }); P.begin().ball(-1, -6.4, 7, 1.7).commit('hot', { edge: 0, glow: .72 }); P.begin().ball(-2.4, -6.6, 3.6, .9).commit('hot', { edge: 0, glow: .97 });
    P.begin(.4).limb(13.4, -7.4, 1.1, 14, -2, 1).limb(14, -2, 1, 14, 3, 1.5).commit('hot', { edge: 1, glow: .55 }); D(13.6, -5, 'hot', .97); for (const [x, y, t] of [[-6, -12, .7], [2, -14, .9], [7, -11.6, .5], [-10, -11, .4], [-1, -11, .5]]) E(x, y, 'hot', t);
  }));
  signe('fusion', () => { // trois éclats, trois pierres, un seul cœur
    ['pGrenat', 'j2', 'pAmbre'].forEach((m, i) => dans(0, 0, i * TAU / 3 - .3, 1, () => { f(m, [[-1.4, -5.6], [-6.4, -9.4], [-5, -15.4], [2.4, -14.4], [7.4, -9], [3.4, -7.4]], { bevel: 0, edge: 2 }); F(m, [[-1.4, -5.6], [-6.4, -9.4], [-5, -15.4], [-.4, -10]], -.4, -.3, { bias: -.02 }); F(m, [[-5, -15.4], [2.4, -14.4], [7.4, -9], [-.4, -10]], .1, -.55, { bias: -.1 }); F(m, [[-.4, -10], [7.4, -9], [3.4, -7.4], [-1.4, -5.6]], .4, .5); }));
    f('hot', branches(7.4, 2.6, 3, 0, 0, -PI / 2 - .3 + PI / 3), { bevel: 0, glow: .5 }); P.begin().ball(0, 0, 4.4).commit('g5', { glow: .5, edge: 0 }); P.begin().ball(0, 0, 2.8).commit('g5', { glow: .97, edge: 0 }); for (let i = 0; i < 3; i++) { const a = -PI / 2 - .3 + PI / 3 + i * TAU / 3; for (const [r, t] of [[10, .8], [13, .4]]) E(cos(a) * r, sin(a) * r, 'g5', t); }
  });
  signe('arsenal', () => { // le râtelier : une épée, une hache, une pique
    f('wood', [[-14, 10], [14, 10], [15, 14.8], [-15, 14.8]], { bevel: 1.6, bias: .04 }); L('wood', 0, -11, 1.3, 0, 12, 1.3, { bias: .16 }); L('wood', 9, -7, 1.2, 9, 12, 1.2, { bias: .1 });
    F('m1', [[-11.4, 6], [-11.4, -10], [-9, -15], [-9, 6]], -.4, -.3, { edge: 2 }); F('m1', [[-9, 6], [-9, -15], [-6.6, -10], [-6.6, 6]], .5, .2); f('gold', [[-13, 5], [-5, 5], [-5, 7.4], [-13, 7.4]], { bevel: .9 }); L('leather', -9, 8, 1.2, -9, 11, 1.2); B('gold', -9, 12, 1.7);
    f('m4', [[-.6, -10.6], [-3, -13.8], [-5, -9], [-3.4, -3.4], [-.6, -6]], { bevel: 1.6, bias: .14 }); f('m4', [[.6, -10.6], [3, -13.8], [5, -9], [3.4, -3.4], [.6, -6]], { bevel: 1.6 }); f('gold', [[-1.6, -12], [1.6, -12], [1.6, -4.6], [-1.6, -4.6]], { bevel: .8 }); F('m5', [[9, -15.6], [6, -9.4], [9, -5]], -.4, -.3, { edge: 2 }); F('m5', [[9, -15.6], [12, -9.4], [9, -5]], .5, .2); f('scarf', [[7.4, -5.4], [10.6, -5.4], [12.4, -.4], [9.4, -2]], { bevel: 1 });
    deux((d) => f('wood', [[d * 15.4, -1], [d * 12.8, -1], [d * 12.8, 12], [d * 15.4, 12]], { bevel: 1.2, bias: d < 0 ? .1 : -.04 })); f('wood', [[-15, .6], [15, .6], [15, 4], [-15, 4]], { bevel: 1.2, bias: .12, shadow: [0, 1, .3] }); for (const x of [-14, 14]) clou('iron', x, 2.2, 1.2); T([[-12, 1.2], [12, 1.2]], 'wood', .9, .3);
  });
  signe('essence', () => { // une goutte de métal, lumineuse au-dedans
    P.begin().ball(0, 13.4, 9.4, 2).commit('m5', { bias: -.14 }); P.begin().ball(0, 13.2, 5.4, 1).commit('hot', { edge: 0, glow: .5 }); S('m5', [[1, -15.6], [3, -8.4], [8.4, -.6], [9.4, 5], [6, 10.4], [0, 12.2], [-6, 10.4], [-9.4, 5], [-8.4, -.6], [-3, -8.4]], { bevel: 5, curve: .4, bias: -.12 }); P.begin(1).ball(.6, 4, 6, 6).ball(.6, -2, 2.6, 4).commit('hot', { edge: 0, glow: .44 }); P.begin(1).ball(1, 4.6, 4.2, 4.2).ball(.8, 0, 1.6, 2.6).commit('hot', { edge: 0, glow: .7 }); B('hot', 1.4, 5.2, 2.2, 2.2, { edge: 0, glow: .97 });
    P.begin().ball(-4.6, -.4, 1.5, 3.4, .5).commit('m5', { edge: 0, ton: .97 }); for (const [x, y, t] of [[-11, -8, .8], [11, -9, .5], [13, 3, .8], [-13, 5, .5], [8, -14, .3]]) E(x, y, 'g5', t);
  });
  signe('contrat', () => { // roulé, noué, scellé
    dans(-.6, 0, -.62, 1, () => { f('iPapier', [[-13.4, -5.6], [13.4, -5.6], [13.4, 5.6], [-13.4, 5.6]], { bevel: 4.8, curve: .3, bias: -.04 }); T([[-11, -2.4], [11, -2.4]], 'iPapier', .3, .3); if (gd) T([[-11, 1.4], [11, 1.4]], 'iPapier', .46, .3); deux((d) => { B('iPapier', d * 13.4, 0, 2.4, 6.2, { bias: d < 0 ? .1 : -.06 }); P.begin().ball(d * 13.6, 0, 1.3, 4).commit('iPapier', { edge: 0, ton: .2 }); T([[d * 13.4, -1.4], [d * 13.4, 1.8]], 'iPapier', .7, .4); }); f('scarf', [[-2.6, -6], [2.6, -6], [2.6, 6], [-2.6, 6]], { bevel: 2.4, bias: -.04 }); });
    f('scarf', [[-1, 3], [3, 4], [2.4, 14.6], [0, 12.4], [-3.4, 14]], { bevel: 1, bias: -.1 }); f('scarf', [[3, 3], [6, 2], [10.4, 12], [7, 11.4], [5.6, 14]], { bevel: 1, bias: -.02 }); f('pGrenat', branches(7.4, 6, 9, 2.4, 2, .2), { bevel: 1.8, bias: .02, shadow: [0, 1, .28] }); P.begin().ball(2.4, 2, 4.6).commit('pGrenat', { edge: 1, bias: -.12 }); f('gold', branches(3.8, 1.3, 4, 2.4, 2), { bevel: .8, bias: .06, edge: 1 });
  });
  signe('niveau-objet', () => { // la plaque du maître : deux chevrons qui montent
    f('iron', [[-11, -9], [0, -15], [11, -9], [11, 8], [0, 15], [-11, 8]], { bevel: 2.4, bias: .06 }); f('pNuit', [[-7.6, -7], [0, -11], [7.6, -7], [7.6, 6], [0, 10.6], [-7.6, 6]], { bevel: 1, bias: .02, edge: 1 }); for (const [y, b] of [[2.4, -.16], [-4.6, .06]]) f('gold', [[-6.4, y + 4], [0, y - 2.4], [6.4, y + 4], [6.4, y + 7.4], [0, y + 1.4], [-6.4, y + 7.4]].map(([x, z]) => [x * .92, z * .96]), { bevel: 1.2, bias: b, edge: 1 }); if (gd) for (const [x, y] of [[-9.2, -7.8], [9.2, -7.8], [-9.2, 6.8], [9.2, 6.8]]) clou('iron', x, y, .9); E(0, -13, 'g5', .9);
  });
  signe('onglet-attributs', () => { // les cinq pierres, une par pointe
    const M = ['pGrenat', 'pEmeraude', 'pAmbre', 'j2', 'j4'], q = (r, i) => [cos(-PI / 2 + i * TAU / 5) * r, .8 + sin(-PI / 2 + i * TAU / 5) * r]; P.begin(.3); for (let i = 0; i < 5; i++) { const a = q(10.6, i), b = q(10.6, i + 1); P.limb(a[0], a[1], 1.2, b[0], b[1], 1.2); } P.commit('gold', { bias: -.14 }); f('pNuit', [0, 1, 2, 3, 4].map((i) => q(8.4, i)), { bevel: 1.4, bias: .06, edge: 1 }); f('gold', branches(6.4, 2.6, 5, 0, .8), { bevel: 1.3, bias: -.02 }); if (gd) D(0, .8, 'gold', .99); for (let i = 0; i < 5; i++) { const [x, y] = q(10.8, i); B('gold', x, y, 4.6, 4.6, { bias: -.06 }); pierre(M[i], x, y, 3.4, 3.4); }
  });
  signe('onglet-combat', () => dans(0, -.4, 0, .95, () => { // deux lames croisées sur un écu
    const lame = (d) => dans(d * 9.6, 11.4, d > 0 ? -PI * .73 : -PI * .27, 1, () => { L('leather', -4, 0, 1.4, .6, 0, 1.4); B('gold', -5, 0, 1.8); F('m1', [[1, -2.3], [25, -2.3], [31, 0], [1, 0]], -.1, -.6, { edge: 2, bias: .06 }); F('m1', [[1, 0], [31, 0], [25, 2.3], [1, 2.3]], .2, .75); f('gold', [[-.4, -4.6], [2, -4.6], [2.4, 4.6], [0, 4.6]], { bevel: 1 }); }, d > 0 ? -1 : 1);
    lame(1); lame(-1); f('iron', CHAMP.map(([x, y]) => [x * .82, y * .76 - .2]), { bevel: 1.8, bias: .06, shadow: [0, 1, .3] }); f('scarf', CHAMP.map(([x, y]) => [x * .56, y * .54 - .2]), { bevel: 2, curve: .5, bias: -.08, edge: 1 }); f('gold', branches(4.4, 1.9, 4, 0, -1.6), { bevel: 1.1, bias: .04, edge: 1 });
  }));
  signe('onglet-pouvoirs', () => { // l'anneau de nuit, et l'éclair qu'on y garde
    B('pNuit', 0, 0, 14.6, 14.6, { bias: .2 }); P.begin().ball(0, 0, 11.2).commit('pNuit', { edge: 1, ton: .1 }); P.begin().ball(0, 0, 9).commit('g4', { edge: 0, glow: .02 }); if (gd) for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; T([[cos(a) * 12.4, sin(a) * 12.4], [cos(a + .2) * 13.4, sin(a + .2) * 13.4]], 'g4', i & 1 ? .3 : .6, .5); } f('g4', [[3.4, -14.4], [-7, 2], [-1, 2], [-3.6, 14.4], [7.4, -2.6], [1.4, -2.6], [6.4, -14.4]], { bevel: 0, glow: .5 }); f('g4', [[2.6, -11], [-4.4, .8], [.8, .8], [-1.4, 9.4], [5, -1.4], [0, -1.4], [4.2, -11]], { bevel: 0, edge: 0, glow: .97 }); E(-9, -9, 'g4', .8); E(9, 8, 'g4', .8); E(-8, 7, 'g4', .4);
  });
  signe('onglet-ensembles', () => { // trois écus liés : un devant, deux derrière
    const e = (x, y, k, bord, champ, b, g) => { f(bord, CHAMP.map(([a, c]) => [x + a * k, y + c * k]), { bevel: 1.5, bias: .02, shadow: [0, 1, .28] }); f(champ, CHAMP.map(([a, c]) => [x + a * k * .72, y + c * k * .74]), { bevel: 1.4, curve: .5, bias: b, edge: 1 }); if (g) g(); }; e(-7.4, -4.6, .78, 'iron', 'water', -.1); e(7.4, -4.6, .78, 'iron', 'scarf', -.12); T([[-9.4, -8], [-9.4, -2]], 'water', .9, .5); T([[6, -8], [6, -2]], 'scarf', .9, .5); e(0, 3.4, .98, 'gold', 'm4', -.06, () => f('gold', branches(5.4, 2.1, 4, 0, 2.8), { bevel: 1.2, bias: .04, edge: 1 }));
  });
  signe('dragon', () => dans(-1.1, .7, 0, .91, () => { // de profil, tourné vers la gauche : l'œil de braise, la gorge qui s'allume
    corne('fang', 6, -7.4, 9.4, -7, 4, -2.2, { bias: -.3 }); S('pNuit', [[4, 15.6], [3.4, 8], [1, 2], [6, -5], [12, -1], [14.6, 6], [14.6, 15.6]], { bevel: 4, bias: .16 }); for (const [x, y, a, l] of [[10, -4, .5, 5.4], [13, .4, .9, 5], [14, 5.4, 1.2, 4.4], [14, 10.4, 1.4, 4]]) dans(x, y, a, 1, () => f('m7', [[-2.2, .6], [0, -l], [2.2, .6]], { bevel: 1, bias: -.06 })); if (gd) for (const [x, y] of [[6, 6], [6.4, 9.4], [7, 12.6]]) T([[x - 1.4, y], [x + 2, y + .8]], 'm7', .5);
    S('pNuit', [[-10.4, 12.4], [-6.4, 8.4], [1, 5.4], [6, 5], [4.6, 9.6], [-1.4, 11.8], [-7, 13.4]], { bevel: 1.8, bias: .16 }); S('hot', [[-9, 6.4], [-3, 4], [3, 3.4], [2.6, 7.4], [-3, 9]], { bevel: 0, glow: .2 }); S('hot', [[-4.6, 6.4], [0, 4.6], [2.6, 5], [0, 7.4]], { bevel: 0, edge: 0, glow: .66 }); for (const [x, y] of [[-8, 10], [-5, 8.8], [-2, 7.8]]) f('fang', [[x - .9, y + .8], [x, y - 2], [x + .9, y + .5]], { bevel: 0, edge: 0, ton: .7 });
    corne('fang', 3.4, -7, 11.4, -8.4, 5, -3, { bias: -.14 }); if (gd) for (const t of [.3, .5]) T([[3.4 + 11.4 * t - 1, -7 - 7 * t - 2.4], [3.4 + 11.4 * t + 1.4, -7 - 7 * t + .4]], 'fang', .2); f('pNuit', [[-15.4, 1], [-14.4, -2.4], [-11, -3.4], [-6, -3.4], [-2, -8], [4, -9.4], [9, -6], [10, 0], [6.4, 5], [0, 4.6], [-5, 5.6], [-11, 7], [-14.6, 5]], { bevel: 2.8, curve: .3, bias: .24 });
    for (const [x, y, X, Y, w] of [[-3, -6.6, 1.4, -4.4, 2.6], [.6, -8.6, 2.8, -5, 3]]) corne('m7', x, y, X, Y, w, -.6, { bias: -.02 }); corne('pNuit', 6, 1.4, 8, 3, 4, 1, { bias: .3 }); corne('pNuit', 5, 4, 6.4, 5, 3.4, .8, { bias: .2 }); for (const [x, y, l] of [[-12.6, 6.4, 3.4], [-9.4, 6.2, 2.6], [-6, 5.4, 2.8], [-3, 4.8, 2]]) f('fang', [[x - 1, y - .8], [x + 1, y - 1], [x, y + l]], { bevel: 0, edge: 0, ton: .84 });
    T([[-6.4, -3.6], [-2, -5.4], [3.4, -5]], 'pNuit', .97, .7); f('eyeA', [[-3.4, -2.8], [1.4, -4], [.6, -1.4], [-1.6, -1]], { bevel: 0, glow: .4, edge: 2 }); D(-1, -2.4, 'ink', .05, .8); D(-13.4, .4, 'ink', .05, .9); if (gd) { D(-13.4, -1.4, 'm7', .7); T([[-10, 1.4], [-4, .8], [1, 1.4]], 'pNuit', .86, .4); D(.2, -3, 'eyeA', .97); } E(-13, 12, 'hot', .5); E(-15, 9.4, 'hot', .8); E(-11, 15, 'hot', .3);
  }));

  /* ================= LES MÊMES, À 12 ET 8 PIXELS ================= */
  petit('attr-force', 'm7 pGrenat', '..44.43.33/.4414413321/54414413322/44314313222/55444333222/11111133322/.4443333222/..3332222/..dddddc/..443332', '.44.33/.414132/5414132/5444332/1111322/.33322/.dddc');
  petit('attr-agilite', 'pEmeraude gold', '.......4444/.....444443/...44443332/..4454443/.4454433322/.4544443/.54443332/d5443322/ded33/.d', '....444/..44443/.454433/.45443/45433/d543/.d');
  petit('attr-endurance', 'pAmbre iron', '.544.433/d54444433d/4d444433d3/44d4443d33/444deed333/444deed332/.44dccd32/..d4332c/...3322/....32', '.54.43/d54433d/4d443d3/44dfd33/.4dcd3/..332/...2');
  petit('attr-esprit', 'j2 g8 fang', '.....4/..4.443/..444443/.44bbbb333/.4yyyyyy33/4yy2##2yy3/.4yy##yy33/.34yyyy33/..333332/...3332', '...4/..443/.44443/4y##y3/4y##y3/.34432/..332');
  petit('attr-chance', 'j4 gold', '.......e/......eed/....eeefddc/.....efedc/...4.eeddc/..43.ed.dc/.4433/4433.3/443.33/43..3', '....e/..eefdd/...eed/.4.ed.d/443/43.3/4.3');
  petit('facon-classique', 'm1 wood gold', '.54444443/544xyx4433/544xyx4433/.44xyx332/....ed/....dc/....dc/....dc/....cb/....bb', '.544443/54xy433/.4xy43/...dc/...dc/...dc/...cb');
  petit('facon-soignee', 'gold m1 g8', '....44/....54/...4433/...4..3/..44..33/..4dddc3/.44....33/.4......3/.d......c/.dxyyyyxc/...x..x', '...4/..443/..4.3/.4dd3/.4..3/d....c/.xyyx');
  petit('facon-audacieuse', 'hot m1 wood', 'yx......2/.yx.ee/..xdeed.2/...eddc3/..eddc4532/...cc455432/..2.4555431/.2..344432/....2.332/...1...2', 'y..ee/.xddd/..ddc3/.dc453/..45543/.2.343/..1.2');
  petit('chaton', 'iron pNuit', '5..3333..4/.5aaaaaa4/.aaaaaaaa/3aaaaaaaa2/3aaaaaaaa2/3aaaaaaaa2/3acaaaaca2/.aaccccaa/.4aaaaaa3/4..2222..3', '5.333.4/.5aaa4/3aaaaa2/3aaaaa2/3accca2/.4aaa3/4.222.3');
  petit('creuset', 'pNuit hot', '..ddeed/.feeffedd/4dffeeddc4/54444443.d/.5433322.d/.4433322/.3333221/..333221/..ccbbcc/.bbccbbaa', '..eeed/4feffd4/5444433/.43332c/.43322/..3322/.bccba');
  petit('fusion', 'pGrenat j2 pAmbre', '...4443/..444332/...3322/....DE/.zyEFFE.ed/zyxDFFD.edc/yxwx.D.ddcb/.xww...dcb/..w.....b', '..443/..4332/...3/zyEFE.e/yxDFDed/xxw.ddc/.w...c', { D: ['g5', .3], E: ['g5', .6], F: ['g5', .99] });
  petit('arsenal', 'wood m1 gold', '.f..ded..y/.e.eeddc.yx/.e.d.4.c.yx/.e...4...4/.e...4...4/44444444443/33333333332/.yyy.3...2/..x..3...2/..x..2...2/33333332222', '.f.ed.y/.e.d4cx/.e..4.4/4444443/.y..3.2/.x..2.2/3333332');
  petit('essence', 'm5 hot', '....5/....54/...553/..55443/.554de33/.54deed32/.44deffd2/.43deffd2/.33dddd22/..332222', '...5/..543/.54d3/54ded2/4deed2/3ddd2/.222');
  petit('contrat', 'iPapier pGrenat gold', '.......444/.....44453/...444453/..444dd3/.544deed/445deyed/544deedc/43.dddc/...c.cc/..c...c', '....444/..44453/.44dd3/44deyd/543ddc/4..c.c');
  petit('niveau-objet', 'iron pNuit gold', '...4444/.44bbbb33/4bbbyybbb3/4bbyyyybb3/4byybbyyb3/4bybxxbyb3/4bbxxxxbb2/4bxxbbxxb2/4bxbbbbxb2/.33bbbb22/...3322', '..444/4bbybb3/4byyyb3/4ybbby3/4bbxbb2/4bxxxb2/.3bbb2/...2');
  { const c = { R: ['pGrenat', .75], r: ['pGrenat', .4], G: ['pEmeraude', .7], g: ['pEmeraude', .4], B: ['j2', .7], b: ['j2', .3], V: ['j4', .7], v: ['j4', .4], A: ['pAmbre', .7], a: ['pAmbre', .45], W: ['water', .7], w: ['water', .4], S: ['scarf', .6], s: ['scarf', .4], I: ['iron', .75], i: ['iron', .5], E: ['eyeA', .6], C: ['fang', .5] };
    petit('onglet-attributs', 'gold pNuit', '....RR/....Rr/.VV.44.GG/.Vv4554Gg/...4444/..344443/..34..43/.BB4..3AA/.Bb....Aa', '..RR/..Rr/VV44GG/Vv44Gg/.4444/BB..AA/Bb..Aa', c);
    petit('onglet-ensembles', 'gold m4', 'IIII..IIIi/IWW4444SSi/Iw4deed3Si/.I4deec3i/..4ddcc3/..4ddcc3/..4dccc2/...3cc2/....32', 'II...Ii/IW444Si/I4dcc3i/.4dcc3/.4ccb2/..3b2/...2', c);
    petit('dragon', 'pNuit m7 hot', '.......*C/....d.4C/...4445d/.44555443d/4445E5433/54454443333/4444433333d/*.*.*44332/.xxw443332d/..43..3332/.443..333c', '.....*C/..d44Cd/.45E443/5444443/*.*4433/.xw4433/.43.333', { E: c.E, C: c.C });
  }
  petit('onglet-combat', 'm1 scarf gold', '5........4/.54....43/..4dddd3/..deeedd/..deyedd/..cdyddc/..3cddc3/.y43cc34y/..yy..xx/.yx....yx', '5.....4/.4ddd3/.deydd/.cdydc/..ccc/y.3.3.y/.y...x');
  petit('onglet-pouvoirs', 'pNuit g4', '...4444/.44aabb33/.4aaabca3/4aaacdaaa3/4aabdeaaa3/4aaeeeeaa2/4aaaedcaa2/4aaadbaaa2/.3acbaaa2/.33baaa22/...3222', '..444/.4aad3/4aadaa3/4aeeea2/4aadaa2/.3daa2/..222');
  { // les blasons : un écu, une figure posée dessus
    const E12 = ['5544444433', '4bbbbbbbb3', '4bbbbbbbb3', '4bbbbbbbb3', '4bbbbbbbb3', '4bbbbbbbb2', '4bbbbbbbb2', '.3bbbbbb2', '..3bbbb2', '...3bb2', '....22'], E8 = ['5444443', '4bbbbb3', '4bbbbb3', '4bbbbb3', '4bbbbb2', '.3bbb2', '..3b2'], sur2 = (e, f0) => { const q = f0.split('/'); return e.map((l, y) => [...l].map((c, x) => { const v = (q[y - 1] || '')[x - 1]; return v && v !== '.' && c !== '.' && !(x === 0) ? v : c; }).join('')).join('/'); };
    for (const [id, mats, g, m] of [['carrier', 'iron brick m1', '..zzzz../zyyyyyyz/z..yx..y/...yx.../...yx.../...yx.../..xx', '.zyx./z.y.x/..y../..y../..x'], ['meute', 'iron chardark ashlight', '......../.y....x./.yy..xx./.yyyxxx./.yEyxEx./..yyxx../..yyxx../...##', 'y...x/yyyxx/yEyEx/.yyx./..#'], ['lampe', 'iron water g8', '...ii.../..iwwi../..wyyw../..yzzy../..yzzy../..wyyw../...ii', '.iwi./.wyw./.yzy./.yzy./.iii'], ['vaur', 'gold cloth m1', '.zyyyxx./.zyyyxx./.#g##g#./.zy##xw./.zyyxxw./..yyxw', '.yyx./.yyx./.g#g./.y#x./.yxw'],
      ['serment', 'pNuit chardark m1', '....z.../...zy.../...zy.../.V#.yV../..VV#.../...zy.../.vvvvvv./...xx', '..z../..y../VV.V./..y../.vvv'], ['etoile', 'm3 pNuit m9', '...y..../...y..../..yzy.../yyzzzyy./..yzy.../...y..../...y', '..y../..y../yyzyy/..y../..y'], ['nuit', 'dark pNuit hot', '..xyyx../.y####x./y######w/y######w/x######v/.w####v./..wvvu', '.yyx./y###w/y###w/x###v/.wvv']]) petit('ensemble-' + id, mats, sur2(E12, g), sur2(E8, m), { E: ['eyeA', .5], i: ['iron', .6], g: ['g3', .5], V: ['g4', .4], v: ['m4', .6] });
  }

  RIG.SIGNES.POSE('sac', 'leather gold', '....44\n...4..3\n..4....3\n.5444444432\n554444443332\n554444443332\n114444443311\n4411eded1132\n44332dd22332\n443332223332\nd4333333322d\n.dd2222222dd', '..443\n.4...3\n5444443\n5544332\n11edd11\n442d232\nd33322c'); // l'ancien sac à dos avait ses grilles : la besace prend leur place

  /* ================= CASES VIDES : la pièce, gravée en creux dans la nuit ================= */
  function creux() { // la matière s'efface : ne restent que les arêtes, l'ombre au bord haut et la lueur au bord bas
    const { w, h, mat: M, tone: U, flag: G } = P, id = RIG.BY.pCreux.id, N = M.length, plein = new Uint8Array(N), t0 = new Float32Array(N); for (let i = 0; i < N; i++) if (M[i]) { plein[i] = 1; t0[i] = G[i] & LINE ? 0 : U[i]; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!plein[i]) continue; const haut = y < 1 || !plein[i - w] || x < 1 || !plein[i - 1], bas = y > h - 2 || !plein[i + w] || x > w - 2 || !plein[i + 1]; M[i] = id; const trait = G[i] & LINE; G[i] = DETAIL; U[i] = trait ? .06 : haut ? .1 : bas ? .74 : t0[i] < .3 ? .26 : t0[i] < .62 ? .42 : .56; } P.light(.45, .75, .5);
  }
  for (const [nom, g] of [['casque', () => KIND.casque(P, 1, K)], ['armure', () => KIND.armure(P, 2, K)], ['gants', () => KIND.gants(P, 1, K)], ['jambieres', () => KIND.jambieres(P, 1, K)], ['bottes', () => KIND.bottes(P, 1, K)], ['arme', () => KIND.lame(P, 1, K)], ['collier', () => KIND.collier(P, 0, K)], ['anneau', () => KIND.anneau(P, 2, K)], ['ceinture', () => KIND.ceinture(P, 0, K)], ['talisman', () => KIND.talisman(P, 1, K)]]) signe('vide-' + nom, () => { g(); creux(); });
  RIG.PARURE = { PETITES, SIGNES: NOUVEAUX, ids: PETITES.flatMap((p) => FORME.map((_, t) => p + '-' + t)).concat(NOUVEAUX) };
});
