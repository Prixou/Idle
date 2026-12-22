/* piece.js : l'atelier des Courtecendre. Tout le décor est sculpté (matière + relief), donc la lumière du foyer glisse
   vraiment sur les pierres. 260 px de large, centré : on rogne les bords selon l'écran (de 40 à 220 au plus étroit).
   À gauche la porte (visiteurs) et le guichet (comptoir, ouvert sur la rue), en haut la galerie des apprentis et son
   échelle, sous elle l'établi, à droite le foyer. Les ouvertures sont des trous : la scène peint le ciel et les gens
   derrière. L'état de la partie choisit les pièces : { hat, gal, ban, app, four, gel }. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, Surf, mat, xf, mul, spline, rng, noise, hash2, lerp } = RIG, { K, ACTORS } = RIG.CLIPS, PI = Math.PI, TAU = PI * 2;
  mat('nuit', '#070a1c', ['#0b1030', '#16265a', '#2c4f8a', '#5e93b8', '#cfe8ee', '#fffbe0'], { emit: true });
  mat('dalle', '#0e0c1a', ['#1b1829', '#2b2740', '#413c5a', '#5f5976', '#878098', '#b9b1be'], { amb: .16, dif: .6 });

  const W = 260, H = 150, UP = 100, FLOOR = 112, GY = 130, FIRE = { x: 199, y: 94, x0: 180, x1: 218, y0: 72, y1: 110 }, ANVIL = { x: 152, y: 131, top: 101 }, HERO_X = 120, GAL = { x0: 64, x1: 168, y: 60 };
  const PORTE = { x: 52, x0: 43, x1: 61, y0: 66, y1: 113 }, HAT = { x: 83, x0: 70, x1: 96, y0: 64, y1: 97 }, ECH = { x: 105, y0: 60, y1: 114 }, BANC = { x: 141, x0: 122, x1: 160, y: 99 };
  const box = (P, x, y, w, h, m, o, b = 1.6) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: b, curve: (o && o.curve) || 0 }).commit(m, o);
  const VEINE = { tex: (a, b) => (noise(a * .09, b * .8) - .5) * .4 }, FIL = { tex: (a, b) => (noise(a * .8, b * .09) - .5) * .4 };

  function wall(P, r, y0 = -5, y1 = FLOOR) {
    box(P, 0, y0, W, y1 - y0, 'stone', { bias: -.36, edge: 0 }, 0);
    for (let y = y0, k = 0; y < y1; k++) { const h = 9 + r() * 2.6; for (let x = -r() * 14 - (k & 1) * 8; x < W;) { const w = 12 + r() * 12, j = () => (r() - .5) * 1.6; const b = [[x + 1.4, y + 1 + j() * .4], [x + w - 1.6, y + 1 + j() * .4], [x + w - .6 + j() * .3, y + 2.4], [x + w - .6 + j() * .3, y + h - 1.8], [x + w - 1.8, y + h - .7], [x + 1.4, y + h - .7], [x + .6, y + h - 2], [x + .6, y + 2.2]]; const q = r(); P.begin().poly(b, { bevel: 2.4 }).commit(q < .07 ? 'brick' : 'stone', { edge: 0, bias: (r() - .5) * .16 - .04, tex: (a, c) => (noise(a * .6, c * .6) - .5) * .16 }); if (q > .9) P.path([[x + w * .4, y + 2], [x + w * .5, y + h * .5], [x + w * .44, y + h - 2]], null, -.16); x += w; } y += h; }
    if (y1 === FLOOR) for (let i = 0; i < 26; i++) { const x = r() * 150, y = 88 + r() * 22; P.begin().ball(x, y, 3 + r() * 6, 2 + r() * 3).shade(-.07); } // suie et humidité au pied du mur
  }
  function floor(P, r) {
    P.begin().poly([[0, FLOOR], [W, FLOOR], [W, H], [0, H]], { flat: [0, -.5] }).commit('dalle', { bias: -.3, edge: 0 }); const rows = [[112, 118], [118, 126], [126, 137], [137, 152]];
    rows.forEach(([a, b], k) => { const n = 18 - k * 3, w = W / n * 1.5; for (let i = -n; i < n * 2; i++) { const u = (i + (k & 1) * .5) * w, f = (y) => 130 + (u - 130) * (y - 40) / 78, g = (y) => 130 + (u + w - 130) * (y - 40) / 78; if (g(b) < -4 || f(b) > W + 4) continue; P.begin().poly([[f(a) + .7, a + .6], [g(a) - .5, a + .6], [g(b) - .6, b - .6], [f(b) + .8, b - .6]], { bevel: 1.3 }).commit('dalle', { edge: 0, bias: (r() - .5) * .13 - .03, tex: (x, y) => (noise(x * .35, y * .9) - .5) * .2 }); } });
    P.begin().poly([[0, FLOOR - 1.4], [W, FLOOR - 1.4], [W, FLOOR + 1.6], [0, FLOOR + 1.6]]).shade(-.2);
  }
  /* un trou dans le mur, son encadrement de pierre. arc : 0 linteau droit, sinon hauteur du cintre */
  function trou(P, o, arc, e = 3.4) {
    const x = (o.x0 + o.x1) / 2, w = (o.x1 - o.x0) / 2, bord = (g) => { const p = [[x - w - g, o.y1 + (arc ? 0 : g * .4)]]; if (arc) for (let i = 0; i <= 10; i++) { const a = PI + i / 10 * PI; p.push([x + Math.cos(a) * (w + g), o.y0 + arc + Math.sin(a) * (arc + g)]); } else p.push([x - w - g, o.y0 - g], [x + w + g, o.y0 - g]); p.push([x + w + g, o.y1 + (arc ? 0 : g * .4)]); return p; };
    P.begin().poly(bord(e), { bevel: 2 }).commit(arc ? 'stone' : 'wood', { bias: .06, shadow: [1, 2, .26] });
    if (arc) { for (let i = 1; i < 6; i++) { const a = PI + i / 6 * PI; P.line(x + Math.cos(a) * w, o.y0 + arc + Math.sin(a) * arc, x + Math.cos(a) * (w + e), o.y0 + arc + Math.sin(a) * (arc + e), null, -.26); } for (const y of [84, 94, 104]) for (const s of [-1, 1]) P.line(x + s * w, y, x + s * (w + e), y, null, -.24); }
    P.begin().poly(bord(0), { bevel: 0 }).commit('nuit', { glow: .1, edge: 1 });
  }
  function guichet(P, c) { // le comptoir : une baie à mi-corps ouverte sur la rue, volet relevé en auvent, large tablette
    trou(P, HAT, 0); const { x0, x1, y0, y1 } = HAT, x = HAT.x;
    if (c.hat) { // volet relevé, enseigne et clochette
      P.begin().poly([[x0 - 3, y0 - 1], [x1 + 3, y0 - 1], [x1 + 5, y0 + 4.6], [x0 - 5, y0 + 4.6]], { flat: [0, .5] }).commit('wood', Object.assign({ bias: .06, shadow: [0, 2, .3] }, VEINE)); for (let i = 1; i < 5; i++) P.line(lerp(x0 - 3, x1 + 3, i / 5), y0 - .6, lerp(x0 - 5, x1 + 5, i / 5), y0 + 4, null, -.2);
      P.line(x1 - 2.6, y0 + 5, x1 - 2.6, y0 + 8, 'iron', .6); P.begin().poly([[x1 - 4, y0 + 8], [x1 - 1.4, y0 + 8], [x1 - .2, y0 + 12], [x1 - 5.2, y0 + 12]], { bevel: 1 }).commit('gold', { edge: 1 });
    } else for (const i of [0, 1, 2]) box(P, x0 + 1 + i * 8.7, y0, 2, y1 - y0, 'wood', { bias: -.12, edge: 1 }, .8); // barreaudage
    box(P, x0 - 6, y1 - .6, x1 - x0 + 12, 4.6, 'wood', Object.assign({ bias: c.hat ? .16 : .02, shadow: [0, 4, .3] }, VEINE), 1.6); for (const s of [-1, 1]) P.begin().poly([[x + s * 15, y1 + 4], [x + s * 11, y1 + 4], [x + s * 15, y1 + 11]], { bevel: 1 }).commit('wood', { bias: -.04 });
    if (c.hat) { P.begin().ball(x0 - .6, y1 - 2.6, 2.6, 2).commit('gold', { edge: 1, bias: -.06 }); P.dot(x0 - 1.4, y1 - 3.6, 'gold', .98); box(P, x1 - 4, y1 - 3.4, 6, 2.8, 'leather', { bias: .1, edge: 1 }, .8); P.line(x1 - 3.6, y1 - 1.4, x1 + 1, y1 - 1.4, 'fang', .7); } // bourse et livre des commandes
  }
  function charpente(P) { // plafond, solives, poteau de gauche, et tout ce que voient les écrans hauts
    const r = rng(77), pl = (x, y, w, h, o) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: 2.4, curve: .2 }).commit('wood', Object.assign({ shadow: [0, 3, .22] }, w > h ? VEINE : FIL, o));
    for (const x of [30, 94, 158]) pl(x, -UP, 9, UP + 8, { bias: -.16, shadow: [2, 1, .2] });
    for (let k = 0; k < 2; k++) for (const x of [34, 98]) P.begin().poly([[x + 4, -58 + k * 4], [x + 60, -34], [x + 60, -28], [x + 4, -52 + k * 4]], { bevel: 2 }).commit('wood', Object.assign({ bias: -.2, shadow: [0, 3, .2] }, VEINE));
    pl(-4, -UP, W + 8, 13, { bias: -.1 }); pl(-4, -32, W + 8, 9, { bias: -.08 }); pl(-4, 7, W + 8, 11, { bias: -.04 }); for (let x = 12; x < W; x += 37) { P.dot(x, 10, 'iron', .8); P.dot(x + 1, 14, 'iron', .6); }
    // la lucarne ronde, et le stock posé sur les poutres
    P.begin().ball(72, -60, 14.6, 14.6).commit('stone', { bias: .06, shadow: [1, 2, .26] }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.line(72 + Math.cos(a) * 11, -60 + Math.sin(a) * 11, 72 + Math.cos(a) * 15, -60 + Math.sin(a) * 15, null, -.22); } P.begin().ball(72, -60, 11, 11).commit('nuit', { glow: .1, edge: 1 }); P.begin().limb(72, -71, .8, 72, -49, .8).limb(61, -60, .8, 83, -60, .8).commit('iron', { bias: -.1, edge: 1 });
    for (const [y, a, b] of [[3.4, 112, 146], [5.4, 108, 147], [1.6, 114, 144]]) P.begin().limb(a, y, 1.3, b, y, 1.3).commit('iron', { edge: 1, bias: .02 }); for (const x of [117, 139]) P.begin().limb(x, .4, 1, x, 7, 1).commit('leather', { bias: -.06 });
    P.begin().poly([[52, -8], [66, -8], [68, -.6], [66, 7], [52, 7], [50, -.6]], { bevel: 3.4, curve: .6 }).commit('wood', { bias: -.02, tex: (a) => (Math.abs((((a - 59) % 5) + 5) % 5) < 1 ? -.18 : 0), shadow: [2, 1, .24] }); for (const x of [53.4, 63.4]) P.begin().poly([[x, -8.4], [x + 2, -8.4], [x + 2.2, 7.2], [x - .2, 7.2]], { bevel: .8, curve: .4 }).commit('iron');
    for (const [x, y, w, h, b] of [[82, 7, 7, 11, 0], [128, -32, 8, 12, -.04], [139, -32, 6.4, 9, -.08]]) { P.begin().poly(spline([[x - w * .8, y], [x - w, y - 6], [x - w * .5, y - h], [x + w * .3, y - h * 1.04], [x + w, y - 6.4], [x + w * .8, y]], true, 4), { bevel: 4 }).commit('leather', { bias: b - .04, shadow: [2, 1, .22] }); P.begin().limb(x - w * .4, y - .4 - h, 1, x + w * .3, y - .6 - h, 1).commit('rust', { bias: .06 }); }
    pl(28, 18, 10, 95, { shadow: [3, 0, .26] }); for (const y of [30, 98]) { box(P, 27.4, y, 11.2, 4, 'iron', { curve: .3, shadow: [0, 1, .2] }, 1.2); P.dot(30, y + 2, 'iron', .95); P.dot(35, y + 2, 'iron', .95); }
  }
  /* la galerie des apprentis : un plancher suspendu, une échelle. Fermée : des housses, des toiles d'araignée */
  function galerie(P, c) {
    const { x0, x1, y } = GAL; P.begin().poly([[x0, 18], [x1, 18], [x1, y - 3], [x0, y - 3]]).shade(-.1);
    for (const [x, h] of [[74, 12], [104, 9], [150, 13]]) { box(P, x - 4, y - 5 - h * 1.7, 13, 2.4, 'wood', { bias: -.06, shadow: [0, 2, .2] }, 1); if (c.gal) { P.begin().ball(x, y - 7.6 - h * 1.7, 2, 2).commit('rust', { edge: 1 }); P.line(x + 4, y - 6 - h * 1.7, x + 4, y - 12 - h * 1.7, 'iron', .7); P.line(x + 6, y - 6 - h * 1.7, x + 6, y - 10 - h * 1.7, 'gold', .6); } }
    if (!c.gal) for (const [x, w, h] of [[78, 10, 15], [118, 11, 17], [146, 9, 13]]) { P.begin().poly(spline([[x - w, y], [x - w * .7, y - h * .7], [x - w * .2, y - h], [x + w * .3, y - h * .8], [x + w * .8, y - h * .5], [x + w, y]], false, 4), { bevel: 5, curve: .4 }).commit('shirt', { bias: -.36, shadow: [2, 1, .3] }); for (const q of [-.5, .1, .6]) P.line(x + w * q * .7, y - h * .6, x + w * q, y - 1, null, -.12); }
    if (!c.gal) for (let i = 0; i < 5; i++) { const a = .16 + i * .3; P.line(x0 + 1, 19, x0 + 1 + Math.cos(a) * 15, 19 + Math.sin(a) * 15, 'dalle', .5); if (i < 4) for (const q of [6, 10, 14]) P.line(x0 + 1 + Math.cos(a) * q, 19 + Math.sin(a) * q, x0 + 1 + Math.cos(a + .3) * q, 19 + Math.sin(a + .3) * q, 'dalle', .5); }
    P.begin().poly([[x0 - 2, y - 1], [x1, y - 1], [x1, y + 1], [x0 - 2, y + 1]], { flat: [0, -.8] }).commit('wood', Object.assign({ bias: .1, edge: 1 }, VEINE)); box(P, x0 - 2, y + 1, x1 - x0 + 2, 4, 'wood', Object.assign({ bias: -.02, shadow: [0, 4, .34] }, VEINE), 1.4); for (let x = x0 + 5; x < x1; x += 14) { P.dot(x, y + 3, 'iron', .9); P.line(x + 6, y - 1, x + 6, y, null, -.2); }
    for (const [x, s] of [[x0 + 1, 1], [x1 - 3, -1]]) P.begin().poly([[x, y + 5], [x + s * 7, y + 5], [x, y + 13]], { bevel: 1.2 }).commit('wood', { bias: -.06 });
    const { x, y1 } = ECH; for (const s of [-1, 1]) P.begin().limb(x + s * 6.6 - 1, y1, 1.6, x + s * 5 + 1, y - 7, 1.4).commit('wood', Object.assign({ bias: .04, shadow: [2, 1, .3] }, FIL)); for (let i = 0; i < 9; i++) { const q = y1 - 5 - i * 6; if (q > y - 4) { P.begin().limb(x - 6, q, 1, x + 6, q, 1).commit('wood', { bias: .14, edge: 1, shadow: [0, 2, .24] }); if (c.gal && i > 1) P.line(x - 2, q - 1, x + 2, q - 1, null, .1); } }
  }
  function etabli(P, c) { // sous la galerie : un râtelier où chaque outil a sa forme, une planche épaisse, un étau
    const { x0, x1, y } = BANC, S = { shadow: [-2, 1, .24] }; box(P, x0, 70, x1 - x0, 4.4, 'wood', Object.assign({ bias: .04, shadow: [0, 2, .26] }, VEINE), 1.4); const peg = (x) => { P.begin().ball(x, 72.4, 1.2).commit('iron'); };
    peg(126); RIG.tongs(P, xf(126, 78, PI / 2 + .04, .84)); peg(133); RIG.hammer(P, xf(133, 87, -PI / 2 - .05, .68, .68)); peg(151); P.begin().limb(151, 74, 1.2, 151, 78, 1.2).commit('wood', { bias: .1 }); P.begin().poly([[149, 78], [153, 78], [152.4, 91], [151, 93], [149.8, 91]], { bevel: 1 }).commit('iron', S); for (let q = 80; q < 91; q += 2) P.line(150, q, 152, q - 1, null, -.16);
    peg(157); P.begin(.4); for (let i = 0; i < 9; i++) { const a = PI * .5 + .6 + i / 9 * (TAU - 1.2), b = PI * .5 + .6 + (i + 1) / 9 * (TAU - 1.2); P.limb(157 + Math.cos(a) * 3.4, 78 + Math.sin(a) * 4, 1.3, 157 + Math.cos(b) * 3.4, 78 + Math.sin(b) * 4, 1.3); } P.commit('iron', S);
    P.begin().limb(x0 + 3, y + 3, 2, x0 + 1, FLOOR + 3, 1.8).limb(x1 - 3, y + 3, 2, x1 - 1, FLOOR + 3, 1.8).commit('wood', { bias: -.1 }); box(P, x0 - 2, y - 1, x1 - x0 + 4, 4.4, 'wood', Object.assign({ bias: c.ban ? .16 : .02, shadow: [0, 4, .32] }, VEINE), 1.4);
    for (let i = 0; i < 8; i++) P.line(x0 + 1 + i * 2.4, y - .6, x0 + 1.4 + i * 2.4, y + 1, 'wood', .06); // les encoches du père
    if (c.ban) { P.begin().poly([[x0 + 2, y - 8], [x0 + 5, y - 8], [x0 + 5, y - 1], [x0 + 2, y - 1]], { bevel: 1 }).poly([[x0 + 6.6, y - 8], [x0 + 9.6, y - 8], [x0 + 9.6, y - 1], [x0 + 6.6, y - 1]], { bevel: 1 }).limb(x0, y - 4, 1, x0 + 12, y - 4, 1).commit('iron', { bias: .04 }); }
  }
  /* le haut fourneau grandit : 1 cerclages, 2 soufflet et tuyau de cuivre, 3 gueule gravée de runes, 4 couronne d'or et creuset */
  function essor(P, cx, n) {
    for (const [y, w] of [[23, 25], [55, 35.4]]) P.begin().poly([[cx - w, y - 2], [cx, y], [cx + w, y - 2], [cx + w + .8, y + 1.6], [cx, y + 3.4], [cx - w - .8, y + 1.6]], { bevel: 1.2, curve: .5 }).commit('iron', { shadow: [0, 1, .24], bias: .06 });
    if (n > 1) for (const [x, w] of [[cx - 24, 3.4], [cx + 25, 3]]) { P.begin().poly([[x - w, -UP], [x + w, -UP], [x + w, 40], [x - w, 40]], { bevel: 3, curve: .7 }).commit('m0', { bias: -.12, shadow: [-2, 2, .3] }); for (const y of [-60, -26, 2, 30]) box(P, x - w - 1, y, w * 2 + 2, 3.4, 'm0', { bias: .1, curve: .6, shadow: [0, 1, .2] }, 1); }
    if (n > 3) { P.begin().poly([[cx - 27, 23], [cx - 27, 15], [cx - 21, 19], [cx - 14, 11], [cx - 7, 18], [cx, 8], [cx + 7, 18], [cx + 14, 11], [cx + 21, 19], [cx + 27, 15], [cx + 27, 23]], { bevel: 1.6, curve: .4 }).commit('gold', { shadow: [0, 2, .26] }); for (const x of [-14, 0, 14]) P.dot(cx + x, 18, 'g5', .9); }
  }
  function gel(P, n) { // la forge éteinte : stalactites aux poutres, givre sur tout ce qui regarde le ciel
    const r = rng(11), gl = (x, y, l, w = 1.6) => { P.begin().poly([[x - w, y], [x + w, y], [x + .2, y + l]], { bevel: 1, curve: .5 }).commit('water', { bias: .22, edge: 1 }); P.dot(x - .6, y + 1, 'blind', .7); };
    for (let x = GAL.x0; x < GAL.x1; x += 4 + r() * 6) gl(x, GAL.y + 5, 3 + r() * 7 * n); for (let x = 162; x < 238; x += 4 + r() * 8) gl(x, 65, 2 + r() * 6 * n); for (let x = 40; x < 170; x += 5 + r() * 9) gl(x, 18, 3 + r() * 8); for (const x of [139, 145, 166]) gl(x, 113, 4, 1.1);
    for (let i = 0; i < P.w * P.h; i++) { const x = i % P.w, y = (i / P.w | 0) - UP; if (y < 12 || (y < FLOOR && P.mat[i] === RIG.BY.stone.id && hash2(x >> 2, y) < .6) || !P.mat[i] || P.mat[i] === RIG.BY.nuit.id || P.ny[i] > -.45 || (y > FLOOR && hash2(x >> 1, y) < .84)) continue; const q = noise(x * .22, y * .3 + 9) + (P.ord[i] !== P.ord[i - P.w] ? .24 : -.1); if (q > 1.04 - n * .2) { P.mat[i] = RIG.BY.water.id; P.tone[i] = q > .98 - n * .1 ? .94 : .74; } }
  }

  function furnace(P, r, four) {
    const cx = FIRE.x, brick = (x, y) => { const c = Math.floor(y / 4.4), o = (c & 1) * 5, u = ((x + o) % 10 + 10) % 10, v = ((y % 4.4) + 4.4) % 4.4; return (u < 1.1 || v < 1.1 ? -.2 : 0) + (hash2(Math.floor((x + o) / 10), c) - .5) * .2; };
    P.begin().poly([[cx - 22, 0], [cx + 22, 0], [cx + 24, 22], [cx + 37, 62], [cx - 37, 62], [cx - 24, 22]], { bevel: 5, curve: .5 }).commit('brick', { tex: brick, bias: -.02, shadow: [-3, 2, .26] });
    box(P, cx - 26, 19, 52, 5, 'iron', { curve: .5, shadow: [0, 2, .22] }, 1.6); for (let i = -2; i < 3; i++) P.dot(cx + i * 10, 21, 'iron', .97);
    // l'écu du maître, une étoile sur une enclume
    P.begin().poly(spline([[cx - 10, 30], [cx, 28], [cx + 10, 30], [cx + 9, 42], [cx, 52], [cx - 9, 42]], true, 4), { bevel: 2.2 }).commit('iron', { bias: .06, shadow: [0, 2, .24] }); P.begin().poly([[cx, 31], [cx + 1.8, 35.6], [cx + 6.6, 37], [cx + 1.8, 38.8], [cx, 45], [cx - 1.8, 38.8], [cx - 6.6, 37], [cx - 1.8, 35.6]], { bevel: 1 }).commit('gold', { bias: .06 }); P.dot(cx, 37, 'g3', .9); P.dot(cx - 1, 37, 'g3', .4); P.dot(cx, 36, 'g3', .4);
    if (four) essor(P, cx, four);
    // corps de pierre
    P.begin().poly([[cx - 37, 64], [cx + 37, 64], [cx + 37, 114], [cx - 37, 114]], { bevel: 3 }).commit('stone', { bias: -.2 });
    for (let y = 65, k = 0; y < 113; y += 12, k++) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = s < 0 ? cx - 37 + i * 9 + (k & 1) * 2 : cx + 20 + i * 9 - (k & 1) * 2; P.begin().poly([[x + .6, y + .8], [x + 8.4, y + .8], [x + 8.6, y + 11], [x + .6, y + 11]], { bevel: 2.2 }).commit('stone', { edge: 0, bias: (r() - .5) * .14 + .02, tex: (a, b) => (noise(a * .6, b * .6) - .5) * .14 }); }
    // gueule : fond noir, claveaux
    const mouth = (g, b) => { const p = [[cx - 19 - g, b]]; for (let i = 0; i <= 12; i++) { const a = PI + i / 12 * PI; p.push([cx + Math.cos(a) * (19 + g), 91 + Math.sin(a) * (19 + g)]); } p.push([cx + 19 + g, b]); return p; };
    P.begin().poly(mouth(6.4, 111), { bevel: 2.4 }).commit('stone', { bias: .1, shadow: [0, 1, .2] }); for (let i = 1; i < 9; i++) { const a = PI + i / 9 * PI; P.line(cx + Math.cos(a) * 19, 91 + Math.sin(a) * 19, cx + Math.cos(a) * 26, 91 + Math.sin(a) * 26, null, -.26); } for (const y of [94, 102]) for (const s of [-1, 1]) P.line(cx + s * 19, y, cx + s * 25, y, null, -.26);
    P.begin().poly([[cx - 4, 64.6], [cx + 4, 64.6], [cx + 3, 73], [cx - 3, 73]], { bevel: 1.8 }).commit('stone', { bias: .2 }); // clef de voûte
    P.begin().poly(mouth(0, 111), { bevel: 0 }).commit('coal', { bias: -.3 });
    if (four > 2) for (let i = 1; i < 8; i++) { const a = PI + (i + .5) / 9 * PI, m = 'g' + (four > 3 ? 5 : 0); P.stamp(['a.', 'ba', '.a'], cx + Math.cos(a) * 22.6 - 1, 91 + Math.sin(a) * 22.6 - 1, { a: [m, .5], b: [m, .9] }); }
    // linteau
    box(P, cx - 42, 58, 84, 7, 'stone', { bias: .14, shadow: [0, 3, .28], tex: (a, b) => (noise(a * .3, b) - .5) * .2 }, 2.4); for (const s of [-1, 1]) P.begin().poly([[cx + s * 32, 65], [cx + s * 40, 65], [cx + s * 37, 73], [cx + s * 33, 72]], { bevel: 1.6 }).commit('stone', { bias: .04 });
    // sur le linteau : un pot, un lingot, un crâne de loup
    P.begin(.4); for (let i = 0; i < 5; i++) { const a = -1.2 + i * .6, b = a + .6; P.limb(cx - 27.6 + Math.cos(a) * 2.8, 51.4 + Math.sin(a) * 3, .8, cx - 27.6 + Math.cos(b) * 2.8, 51.4 + Math.sin(b) * 3, .8); } P.commit('rust', { bias: .02 }); P.begin().poly(spline([[cx - 35, 57.6], [cx - 36.6, 54], [cx - 34.4, 50.4], [cx - 33.6, 47.6], [cx - 34.4, 45.6], [cx - 28.8, 45.6], [cx - 29.6, 47.6], [cx - 28.8, 50.4], [cx - 26.6, 54], [cx - 28.2, 57.6]], false, 3), { bevel: 3 }).commit('rust', { bias: .06 }); P.path([[cx - 35, 52.4], [cx - 31.6, 53.4], [cx - 28, 52.4]], 'rust', .9); P.line(cx - 33.6, 45.8, cx - 29.6, 45.8, 'ink', .4); for (const [x, y, m] of [[cx + 23, 57.6, 'm1'], [cx + 31, 57.6, 'm0'], [cx + 27, 54, 'm2']]) P.begin().poly([[x - 3.6, y], [x - 2.6, y - 3.4], [x + 2.6, y - 3.4], [x + 3.6, y]], { bevel: 1.2 }).commit(m, { bias: -.08 });
    // seuil
    P.begin().poly([[cx - 40, 111], [cx + 40, 111], [cx + 43, 120], [cx - 43, 120]], { flat: [0, -.5] }).commit('stone', { bias: .06, edge: 1 }); P.begin().poly([[cx - 43, 119.4], [cx + 43, 119.4], [cx + 43, 125], [cx - 43, 125]], { bevel: 1.8 }).commit('stone', { bias: -.06, shadow: [0, 2, .26] }); for (let x = -28; x < 40; x += 18) P.line(cx + x, 112, cx + x * 1.06, 124, null, -.2);
    P.begin().limb(cx - 21, 110, 1.7, cx + 21, 110, 1.7).commit('iron', { bias: .04 }); for (const s of [-1, 1]) P.begin().limb(cx + s * 19, 112, 1.5, cx + s * 19, 105, 1.5).commit('iron');
    for (const [x, y, q] of [[cx - 30, 119, 2.6], [cx - 26, 118, 2], [cx - 34, 121, 2.2], [cx + 27, 118, 2.4], [cx + 32, 120, 3]]) P.begin().ball(x, y, q, q * .8).commit('coal', { bias: .12 }); P.dot(cx - 26, 117, 'hot', .4); P.dot(cx + 27, 117, 'hot', .3);
  }
  const TROUGH = { x: 205, y: 143, w: 19 };
  function trough(P, x, y, gel) { // baquet de trempe : on voit l'eau, elle reflète le feu
    P.begin().ball(x, y - 13, 22, 5).commit('wood', { bias: -.06 }); P.begin().ball(x, y - 12.6, TROUGH.w, 3.6).commit('water', { bias: -.3, edge: 1 }); P.begin().ball(x, y - 14.6, TROUGH.w, 2).shade(-.2); if (gel) { P.begin().ball(x, y - 12.4, TROUGH.w - 1, 3).commit('water', { bias: .24, edge: 1 }); P.path([[x - 12, y - 13], [x - 5, y - 11.6], [x + 1, y - 13.4], [x + 9, y - 11.4]], 'water', .95); P.line(x - 5, y - 11.6, x - 8, y - 10, 'water', .95); }
    P.begin().poly([[x - 22, y - 12], [x - 19, y - 9.4], [x - 9, y - 8], [x + 9, y - 8], [x + 19, y - 9.4], [x + 22, y - 12], [x + 18.6, y + 3], [x + 9, y + 5], [x - 9, y + 5], [x - 18.6, y + 3]], { bevel: 2.4, curve: .66 }).commit('wood', { tex: (a) => (Math.abs((((a - x) % 6) + 6) % 6) < 1 ? -.2 : 0) + (noise(a * .9, 3) - .5) * .2, shadow: [0, 2, .3] });
    for (const [q, w] of [[-5.6, 20.6], [1.2, 19]]) P.begin().poly([[x - w, y + q - 2.4], [x - 9, y + q - .6], [x + 9, y + q - .6], [x + w, y + q - 2.4], [x + w - .4, y + q], [x + 9, y + q + 2], [x - 9, y + q + 2], [x - w + .4, y + q]], { bevel: 1.2, curve: .6 }).commit('iron', { shadow: [0, 1, .2] });
  }
  function barrel(P, x, y) { // tonneau : les lames des jours passés, gardes en l'air
    for (const [dx, a, t, k, h] of [[-7, -.12, 0, 1.2, 33], [6.6, .1, 2, .98, 35], [-.4, .02, 1, 1.02, 39]]) RIG.ARMES.dessin(P, 'lame', t, xf(x + dx, y - h, PI / 2 - a, k)); P.use(null);
    P.begin().ball(x, y - 26, 11.6, 3.4).commit('wood', { bias: -.02 }); P.begin().ball(x, y - 25.6, 9.6, 2.2).commit('ink', { bias: -.2, edge: 1 });
    for (const [dx, t] of [[-6, 0], [6, 2], [-.4, 1]]) { const m = 'm' + t; P.line(x + dx - 1, y - 27, x + dx * .9 - 1, y - 24.4, m, .7); P.line(x + dx, y - 27, x + dx * .9, y - 24.4, m, .3); }
    P.begin().poly([[x - 11.6, y - 25.4], [x - 5, y - 23], [x + 5, y - 23], [x + 11.6, y - 25.4], [x + 13, y - 13], [x + 11, y - 1], [x + 5, y + .6], [x - 5, y + .6], [x - 11, y - 1], [x - 13, y - 13]], { bevel: 5, curve: .74 }).commit('wood', { tex: (a) => (Math.abs((((a - x) % 5.4) + 5.4) % 5.4) < 1 ? -.18 : 0), shadow: [2, 1, .3] });
    for (const q of [-19, -5]) P.begin().poly([[x - 12.6, y + q - 2.6], [x - 5, y + q - 1.2], [x + 5, y + q - 1.2], [x + 12.6, y + q - 2.6], [x + 12.6, y + q + .4], [x + 5, y + q + 1.8], [x - 5, y + q + 1.8], [x - 12.6, y + q + .4]], { bevel: 1.2, curve: .74 }).commit('iron', { shadow: [0, 1, .2] });
  }
  function minerais(P, x, y) { // caisse de minerais
    for (const [dx, h, w, m, l] of [[-7, 9, 4, 'j2', -2], [-2, 13, 5, 'j3', 0], [4, 10, 4.6, 'j4', 2], [8, 7, 3.6, 'j0', 3]]) { P.begin().poly([[x + dx - w * .5, y - 12], [x + dx - w * .5 + l * .4, y - 12 - h * .6], [x + dx + l, y - 12 - h], [x + dx, y - 11]], { flat: [-.5, -.3] }).commit(m); P.begin().poly([[x + dx, y - 11], [x + dx + l, y - 12 - h], [x + dx + w * .5 + l * .4, y - 12 - h * .55], [x + dx + w * .5, y - 12]], { flat: [.55, .1] }).commit(m, { edge: 0 }); }
    box(P, x - 13, y - 14, 26, 14, 'wood', { shadow: [0, 2, .3] }, 1.4); for (const q of [-14, -7]) box(P, x - 13, y + q, 26, 6, 'wood', { bias: .05, edge: 1 }, 1.2); for (const s of [-1, 1]) box(P, x + s * 10 - 2, y - 14.6, 4, 15, 'wood', { bias: .1, edge: 1 }, 1);
  }

  const cle = (c) => [c.hat, c.gal, c.ban, c.app, c.four, c.gel].map((v) => +v || 0).join('');
  function room(c) {
    const P = new Pen(W, H + UP, 0, UP), r = rng(2024); P.light(-.55, -.6, .58); wall(P, r); attic(P); floor(P, r); charpente(P); trou(P, PORTE, 9); guichet(P, c); galerie(P, c); etabli(P, c); furnace(P, r, c.four); barrel(P, 24, 134);
    P.begin().poly([[42, 113], [62, 113], [64, 118], [40, 118]], { flat: [0, -.6] }).commit('stone', { bias: .06, edge: 1 }); // le pas de la porte
    P.begin().ball(ANVIL.x - 4, ANVIL.y - .4, 21, 4).shade(-.26); RIG.stump(P, xf(ANVIL.x, ANVIL.y, 0), 13, 6); RIG.anvil(P, xf(ANVIL.x, ANVIL.y - 8, 0, -1.02, 1)); P.begin().ball(TROUGH.x, 145, 27, 4).shade(-.24); trough(P, TROUGH.x, TROUGH.y, c.gel); minerais(P, 238, 140); if (c.gel) gel(P, c.gel); P.finish({ outline: false, clean: true }); return P.frame();
  }
  function attic(P) { wall(P, rng(77), -UP - 4, -4); P.begin().poly([[FIRE.x - 22, -UP], [FIRE.x + 22, -UP], [FIRE.x + 22, 2], [FIRE.x - 22, 2]], { bevel: 5, curve: .5 }).commit('brick', { bias: -.06, tex: (x, y) => { const c = Math.floor(y / 4.4), u = ((x + (c & 1) * 5) % 10 + 10) % 10, v = ((y % 4.4) + 4.4) % 4.4; return (u < 1.1 || v < 1.1 ? -.2 : 0) + (hash2(Math.floor((x + (c & 1) * 5) / 10), c) - .5) * .2; }, shadow: [-3, 2, .26] }); }
  /* arche du foyer : vrai si (x, y) est dans la gueule */
  const inMouth = (x, y) => { const dx = x - FIRE.x, dy = y - 91; return y < 109 && (dy > 0 ? Math.abs(dx) < 18.6 : dx * dx + dy * dy < 18.6 * 18.6); };

  /* ---------- la lumière : heure × foyer (0..NF−1) × éclat du coup (0..NB−1) ---------- */
  const NF = 6, NB = 3, WARM = [255, 132, 44], BLADE = { x: 144, y: 100, n: 29 }, NOIRE = { x: 82, y: 142, top: 107 };
  const HEURES = { // jour : couleur du dehors, sa force, ambiance et teinte de la pièce
    nuit: { c: [70, 120, 255], i: .55, amb: -.3, tint: [.72, .74, 1] }, aube: { c: [255, 150, 150], i: .8, amb: -.24, tint: [.84, .76, .98] }, jour: { c: [226, 232, 210], i: 1.05, amb: -.15, tint: [.95, .92, .96] }, soir: { c: [255, 126, 62], i: .95, amb: -.23, tint: [.92, .76, .88] }, pluie: { c: [130, 160, 190], i: .6, amb: -.25, tint: [.74, .8, .94] },
  };
  const G = new Map(); // relief des derniers états de la pièce
  function relief(c) { const k = cle(c); let g = G.get(k); if (!g) { g = room(c); if (G.size > 2) G.delete(G.keys().next().value); G.set(k, g); } return g; }
  function lit(c, heure, f, b) {
    const g = relief(c), h = H + UP, px = new Uint32Array(W * h), q = f / (NF - 1), e = b / (NB - 1), n = RIG.BY.nuit.id; let L, amb, tint;
    if (heure === 'noir') { // l'Éveil : tout est éteint, seule l'enclume noire éclaire, un peu plus à chaque coup
      amb = -.86 + q * .46; tint = [.5 + q * .1, .62 + q * .12, 1]; L = [{ x: NOIRE.x, y: NOIRE.top - 10, z: 20, r: 14 + q * 62 + e * 70, c: [70, 170, 255], i: q * 1.75 + e * 1.3, gain: .46 }, { x: NOIRE.x + 60, y: 40, z: 30, r: 30 + e * 90, c: [60, 110, 255], i: e * .9 + Math.max(0, q - .7), gain: .3 }];
    } else {
      const D = HEURES[heure]; amb = D.amb + (c.gel ? -.04 : 0); tint = c.gel ? D.tint.map((v, i) => v * [.86, .96, 1.04][i]) : D.tint;
      L = [{ x: FIRE.x, y: FIRE.y - 6, z: 24, r: 26 + q * 44, c: WARM, i: q * 1.9, gain: .46 }, { x: HAT.x + 4, y: 84, z: 24, r: 40, c: D.c, i: D.i, gain: .3 }, { x: 74, y: -44, z: 28, r: 50, c: D.c, i: D.i * .8, gain: .26 }, { x: BLADE.x + 14, y: BLADE.y - 8, z: 15, r: 22 + b * 17, c: [255, 190, 96], i: (c.gel ? 0 : .4 * Math.min(1, q * 3)) + e * 1.25, gain: .4 }];
      if (c.app) L.push({ x: 96, y: 48, z: 16, r: 26, c: [255, 170, 80], i: .7, gain: .34 }, { x: 142, y: 48, z: 16, r: 26, c: [255, 170, 80], i: .7, gain: .34 });
    }
    RIG.draw(px, W, h, g, 0, UP, { lights: L.filter((l) => l.i > .02).map((l) => Object.assign(l, { y: l.y + UP })), amb, tint }); for (let i = 0; i < px.length; i++) if (g.mat[i] === n) px[i] = 0; return { w: W, h, px };
  }
  RIG.JOBS.lit = lit; RIG.JOBS.trous = (c) => ({ px: relief(c).mat.map((m) => (m === RIG.BY.nuit.id ? 1 : 0)) }); // pochoir : l'ombre d'Ilan ne tombe pas sur le ciel

  /* ---------- le dehors, vu par la porte, le guichet et la lucarne : 80 × 180, coin en (30, −80) ---------- */
  const DEHORS = {
    nuit: { ciel: ['#0a0f2c', '#101c46', '#1a2f68', '#2a4a88'], toit: ['#0a0c20', '#141a38', '#22305a'], sol: ['#141830', '#222a4c', '#364672'], feu: '#ffcf6a' }, aube: { ciel: ['#3a3a78', '#7a4f8e', '#c8708a', '#f4a884', '#ffdca0'], toit: ['#2a1c3e', '#46305a', '#8a5470'], sol: ['#3a2a48', '#5c4460', '#96707a'], feu: '#ffe0a0' },
    jour: { ciel: ['#3f8ec8', '#62b0dc', '#96d2ea', '#ccecee'], toit: ['#5a3a48', '#8a5450', '#c07e60'], sol: ['#6a6272', '#948a8e', '#c4b8a8'], feu: '#3a3048' }, soir: { ciel: ['#3a2a60', '#7a3a6a', '#c8504c', '#f48a3c', '#ffc860'], toit: ['#1e1230', '#3a1e40', '#7a3a48'], sol: ['#2e1c34', '#543044', '#945248'], feu: '#ffd26a' }, pluie: { ciel: ['#232c40', '#33405a', '#485a74', '#64788e'], toit: ['#161c2c', '#242e42', '#3c4c62'], sol: ['#222a3a', '#38465a', '#5e7488'], feu: '#ffc868' },
  };
  RIG.JOBS.dehors = (h) => {
    const s = new Surf(80, 194, false), D = DEHORS[h] || DEHORS.nuit, r = rng(5), X = -30, Y = 80; s.gradient(0, 100, D.ciel); s.gradient(100, 194, D.ciel);
    if (h === 'nuit') { for (let i = 0; i < 46; i++) s.set(r() * 80, r() * 160, r() < .3 ? '#e8f4ff' : '#7a9ad0'); for (const [x, y, q] of [[76, -62, 6], [88, 71, 4.4]]) { s.disc(x + X, y + Y, q + 2, '#2c4f8a').disc(x + X, y + Y, q, '#cfe8ee').disc(x + X - 1, y + Y - 1, q * .66, '#fffbe0'); s.set(x + X + 1, y + Y + 1, '#9cc0dc'); } }
    if (h === 'jour' || h === 'aube') for (const [x, y, w] of [[44, 18, 14], [58, 26, 11], [50, 150, 13], [12, 40, 10]]) for (let i = 0; i < 5; i++) s.disc(x + (i - 2) * w / 4, y - (i % 2) * 2, 2.6 + (i % 3), h === 'jour' ? '#f4fbf4' : '#ffc8a0');
    if (h === 'soir') s.disc(60, 158, 6, '#fff0a0').disc(60, 158, 4, '#ffffe0');
    if (h === 'pluie') for (let i = 0; i < 9; i++) s.disc(r() * 80, 130 + r() * 24, 4 + r() * 4, i & 1 ? '#3a4860' : '#2c384e');
    for (const [x, w, y, c] of [[36, 12, 84, 0], [46, 12, 70, 1], [68, 9, 82, 1], [76, 8, 86, 0], [88, 12, 79, 1]]) { for (let j = 0; j < w * .7; j++) for (let i = -j; i <= j; i++) if (Math.abs(i) <= w * .6) s.set(x + X + i + w / 2 - 4, y + Y + j, i < 0 ? D.toit[c + 1] : D.toit[c]); s.rect(x + X - 3, y + Y + w * .7, w - 1, 40, D.toit[c ? 1 : 0]); s.rect(x + X + 1, y + Y + w * .7 + 3, 2, 3, D.feu); }
    for (let y = 103; y < 114; y++) for (let x = 0; x < 80; x++) s.set(x, y + Y, D.sol[noise(x * .5, y * .9) > .62 ? 2 : (x + (y >> 1) * 3) % 7 && y % 3 ? 1 : 0]); return s;
  };

  /* ---------- les lieux des récits, au même gabarit que l'atelier (sol à 112, pieds à 130) ---------- */
  const LIEUX = {
    comptoir(P, r) { // la boutique : la baie sur la rue, le mur d'armes, le grand comptoir de bois au milieu
      wall(P, r); attic(P); floor(P, r); trou(P, { x0: 32, x1: 74, y0: 34, y1: 92 }, 14); P.begin().limb(53, 34, 1, 53, 92, 1).limb(32, 66, 1, 74, 66, 1).commit('iron', { bias: -.1, edge: 1 }); box(P, 26, 91, 54, 5, 'stone', { bias: .16, shadow: [0, 3, .26] }, 1.8);
      for (const x of [16, 88, 178]) P.begin().poly([[x, -UP], [x + 8, -UP], [x + 8, 112], [x, 112]], { bevel: 2.4, curve: .2 }).commit('wood', Object.assign({ bias: -.06, shadow: [2, 1, .24] }, FIL)); for (const y of [-36, 8]) box(P, -4, y, W + 8, 10, 'wood', Object.assign({ bias: -.04, shadow: [0, 4, .28] }, VEINE), 2.4);
      for (const y of [44, 74]) { box(P, 98, y, 78, 4, 'wood', Object.assign({ bias: .06, shadow: [0, 3, .3] }, VEINE), 1.4); } [['lame', 1, 106], ['masse', 1, 120], ['lame', 2, 134], ['lance', 0, 148], ['jumelles', 1, 162]].forEach(([f, t, x]) => RIG.ARMES.dessin(P, f, t, xf(x, 42, -PI / 2 + (x % 3 - 1) * .05, .62))); P.use(null);
      for (const [x, m] of [[106, 'm0'], [122, 'm1'], [138, 'm2']]) { P.begin().ball(x, 68, 5.6, 6).commit(m, { shadow: [2, 1, .26] }); P.begin().poly([[x - 1, 68], [x + 5, 68], [x + 4, 74], [x, 74]]).commit('ink', { edge: 0 }); P.begin().poly([[x - 6, 69], [x + 6, 69], [x + 5, 71], [x - 5.6, 71]], { bevel: .8 }).commit(m, { bias: .1 }); } for (const [x, h, m] of [[152, 9, 'rust'], [160, 12, 'scarf'], [168, 8, 'j3']]) { P.begin().poly(spline([[x - 3, 74], [x - 3.6, 74 - h * .5], [x - 1, 74 - h], [x + 1, 74 - h], [x + 3.6, 74 - h * .5], [x + 3, 74]], false, 3), { bevel: 2 }).commit(m, { shadow: [2, 1, .2] }); }
      P.begin().ball(214, 60, 14, 14).commit('wood', { bias: .04, shadow: [2, 3, .3] }); P.begin().ball(214, 60, 11, 11).commit('scarf', { bias: -.1, edge: 1 }); P.begin().poly([[214, 51], [216, 57], [222, 60], [216, 63], [214, 70], [212, 63], [206, 60], [212, 57]], { bevel: 1.2 }).commit('gold'); for (const s of [-1, 1]) RIG.ARMES.dessin(P, 'lame', 1, xf(214 + s * 15, 80, -PI / 2 - s * .62, .9)); P.use(null);
      P.begin().limb(130, 18, .8, 130, 24, .8).commit('iron'); P.begin().poly([[125, 24], [135, 24], [137, 35], [123, 35]], { bevel: 1.4 }).commit('iron'); P.begin().poly([[126.6, 26], [133.4, 26], [134.6, 33], [125.4, 33]]).commit('hot', { glow: .8, edge: 0 });
      P.begin().ball(130, 132, 34, 5).shade(-.26); P.begin().poly([[106, 107], [154, 107], [152, 133], [108, 133]], { bevel: 2 }).commit('wood', Object.assign({ bias: -.02, shadow: [0, 2, .3] }, FIL)); for (const x of [112, 126, 140]) P.begin().poly([[x, 112], [x + 9, 112], [x + 9, 129], [x, 129]], { bevel: 1.6 }).commit('wood', { bias: .06, edge: 1 }); box(P, 102, 103, 56, 4.6, 'wood', Object.assign({ bias: .2, shadow: [0, 3, .34] }, VEINE), 1.6);
      box(P, 140, 99.4, 11, 3.6, 'leather', { bias: .12, edge: 1 }, .8); P.line(141, 102, 150, 102, 'fang', .7); P.begin().ball(112, 100.6, 3, 2.6).commit('gold', { edge: 1 }); P.line(110, 98.4, 114, 98.4, 'gold', .96); barrel(P, 30, 136); minerais(P, 236, 142);
    },
    taniere(P, r) { // sous la tanière du Balafré : racines, marches, un jour froid qui tombe d'en haut
      box(P, 0, -UP, W, H + UP, 'dalle', { bias: -.34, edge: 0 }, 0); for (let i = 0; i < 90; i++) { const x = r() * W, y = -UP + r() * 220, q = 7 + r() * 15; P.begin().poly(spline([[x - q, y], [x - q * .5, y - q * .6], [x + q * .5, y - q * .5], [x + q, y + 1], [x + q * .4, y + q * .6], [x - q * .5, y + q * .5]], true, 3), { bevel: 4 }).commit('dalle', { edge: r() < .4 ? 1 : 0, bias: (r() - .5) * .16 - .1, tex: (a, b) => (noise(a * .3, b * .3) - .5) * .24 }); }
      P.begin().poly(spline([[22, -30], [40, -46], [64, -44], [78, -26], [76, -4], [60, 8], [34, 6], [22, -10]], true, 5), { bevel: 0 }).commit('nuit', { glow: .1, edge: 2 }); for (let i = 0; i < 9; i++) { const x = 14 + i * 7, y = 112 - i * 13; if (y > 0) box(P, -6, y - 13, 62 - i * 5.4, 13.6, 'stone', { bias: -.1 + (i & 1) * .03, shadow: [2, 2, .3] }, 2.6); }
      for (let i = 0; i < 11; i++) { let x = 70 + i * 18 + r() * 9, y = -UP, w = 2.4 + r() * 3.4, l = 60 + r() * 86 + (i > 7 ? 40 : 0); const pts = [[x, y]]; while (y < -UP + l) { y += 11; x += (r() - .5) * 11; pts.push([x, y]); } P.begin(1.4); for (let k = 1; k < pts.length; k++) P.limb(pts[k - 1][0], pts[k - 1][1], w * (1 - (k - 1) / pts.length) + .5, pts[k][0], pts[k][1], w * (1 - k / pts.length) + .5); P.commit('wood', { bias: -.14, shadow: [3, 2, .3], tex: (a, b) => (noise(a * .8, b * .1) - .5) * .5 }); }
      P.begin().poly([[0, FLOOR], [W, FLOOR], [W, H], [0, H]], { flat: [0, -.5] }).commit('dalle', { bias: -.14, edge: 1, tex: (a, b) => (noise(a * .16, b * .5) - .5) * .5 }); for (const [x, y, a, k] of [[36, 126, .2, 1], [214, 122, -.3, .9], [226, 138, .5, 1.1], [186, 142, 2.8, .8]]) { P.use(xf(x, y, a, k)).begin().limb(-7, 0, 1.2, 7, 0, 1.2).commit('fang', { bias: -.2 }); for (const s of [-1, 1]) P.begin().ball(s * 7, -1, 1.8, 1.6).ball(s * 7.4, 1.2, 1.6, 1.6).commit('fang', { bias: -.14, edge: 1 }); } P.use(null);
      P.begin(1).ball(204, 128, 6, 5).ball(198, 131, 4.6, 3).commit('fang', { bias: -.12 }); P.begin().ball(203, 128, 1.7, 1.9).commit('ink'); P.dot(196, 131, 'ink', .1); for (const x of [195, 197, 199]) P.dot(x, 133, 'ink', .2);
    },
    rue(P, r) { // la grand-rue de Satelle au soir, devant le Classement
      P.begin().poly([[-2, -UP], [W + 2, -UP], [W + 2, 100], [-2, 100]], { bevel: 0 }).commit('nuit', { glow: .1, edge: 0 }); const maison = (x, w, h, m, b, pig) => { const y = 112 - h; P.begin().poly([[x, y], [x + w, y], [x + w, 113], [x, 113]], { bevel: 2 }).commit(m, { bias: b, tex: (a, c) => (noise(a * .3, c * .3) - .5) * .16, shadow: [3, 1, .3] }); for (let q = y + 18; q < 100; q += 26) box(P, x - 1, q, w + 2, 3, 'wood', Object.assign({ bias: -.04, shadow: [0, 2, .2] }, VEINE), 1); for (const q of [x, x + w - 3]) box(P, q, y, 3, h, 'wood', { bias: -.06 }, 1);
        for (let q = y + 24, k = 0; q < 88; q += 26, k++) for (let i = 0; i < Math.floor(w / 20); i++) { const X = x + 7 + i * 19, L = r() < .6; box(P, X - 1.4, q - 1.4, 10.8, 13.8, 'wood', { bias: .02 }, 1); P.begin().poly([[X, q], [X + 8, q], [X + 8, q + 11], [X, q + 11]]).commit(L ? 'hot' : 'ink', { glow: L ? .62 : 0, bias: .1, edge: 0 }); P.line(X + 4, q, X + 4, q + 10, 'wood', .2); P.line(X, q + 5, X + 7, q + 5, 'wood', .2); }
        P.begin().poly([[x - 6, y + 2], [x + w * .5, y - pig], [x + w + 6, y + 2]], { bevel: 3 }).commit('brick', { bias: -.06, tex: (a, c) => ((((c % 4) + 4) % 4) < 1 ? -.18 : 0) + (hash2(Math.floor(a / 5), Math.floor(c / 4)) - .5) * .16, shadow: [0, 3, .3] }); };
      maison(-8, 66, 118, 'dalle', .06, 44); maison(194, 74, 132, 'dalle', .02, 50); maison(56, 44, 84, 'brick', -.04, 30); maison(164, 40, 96, 'stone', -.04, 34);
      P.begin().poly([[0, 111], [W, 111], [W, H], [0, H]], { flat: [0, -.5] }).commit('dalle', { bias: -.2, edge: 1 }); for (let y = 113, k = 0; y < H; k++) { const h = 3.4 + k * .9; for (let x = -((k & 1) * 5) - r() * 3; x < W;) { const w = 8 + k * 1.4 + r() * 4; P.begin().poly([[x + .8, y + .6], [x + w - .6, y + .6], [x + w - .3, y + h - .6], [x + .4, y + h - .6]], { bevel: 1.6 }).commit('stone', { edge: 0, bias: (r() - .5) * .16 - .04 }); x += w; } y += h; }
      // le Classement : treize lignes, la première en or
      for (const x of [100, 158]) P.begin().limb(x, 44, 2.6, x, 116, 3).commit('wood', FIL); box(P, 96, 40, 66, 58, 'wood', Object.assign({ bias: -.04, shadow: [3, 4, .34] }, VEINE), 2.4); box(P, 100, 47, 58, 48, 'ink', { bias: .2, edge: 1 }, 1); P.begin().poly([[92, 41], [129, 28], [166, 41], [166, 45], [92, 45]], { bevel: 2 }).commit('brick', { shadow: [0, 3, .3] }); P.stamp(['..a..', '.aaa.', 'aabaa', '.aaa.', '..a..'], 127, 34, { a: ['gold', .8], b: ['g8', .9] });
      for (let i = 0; i < 13; i++) { const y = 49 + i * 3.4, m = i ? 'g8' : 'g5', q = i ? .25 + (i < 3 ? .3 : 0) : .8; P.line(103, y, 105, y, m, q); P.line(108, y, 122 + hash2(i, 4) * 20, y, m, q); P.line(149, y, 154, y, m, q * .8); }
      P.begin().limb(74, 60, 1.6, 74, 122, 2.2).commit('iron'); P.begin().ball(74, 123, 5, 2).commit('iron'); P.begin().poly([[69, 48], [79, 48], [77, 60], [71, 60]], { bevel: 1.2 }).commit('iron'); P.begin().poly([[70.6, 50], [77.4, 50], [76, 58.6], [72, 58.6]]).commit('hot', { glow: .84, edge: 0 }); P.begin().poly([[68, 48], [74, 42], [80, 48]], { bevel: 1 }).commit('iron');
    },
  };
  const LUM = { comptoir: { heure: 'jour', amb: -.2, tint: [.94, .88, .96], L: [[130, 34, 20, 60, [255, 168, 84], 1.5], [60, 78, 26, 50, [226, 226, 210], 1]] }, taniere: { heure: 'nuit', amb: -.26, tint: [.66, .82, 1], L: [[56, -20, 30, 70, [120, 190, 255], 1.3], [70, 90, 26, 54, [110, 180, 255], .8]] }, rue: { heure: 'soir', amb: -.2, tint: [.9, .78, .96], L: [[74, 54, 16, 46, [255, 170, 80], 1.5], [190, 30, 40, 90, [255, 130, 90], .8]] } };
  RIG.JOBS.lieu = (nom) => {
    const P = new Pen(W, H + UP, 0, UP), h = H + UP, D = LUM[nom], n = RIG.BY.nuit.id, px = new Uint32Array(W * h), C = DEHORS[D.heure]; P.light(-.55, -.6, .58); LIEUX[nom](P, rng(41)); P.finish({ outline: false, clean: true }); const g = P.frame(); RIG.draw(px, W, h, g, 0, UP, { lights: D.L.map(([x, y, z, r, c, i]) => ({ x, y: y + UP, z, r, c, i, gain: .42 })), amb: D.amb, tint: D.tint });
    const s = new Surf(W, h, false); s.gradient(0, nom === 'taniere' ? UP + 14 : h, C.ciel); if (nom === 'taniere') { for (let i = 0; i < 16; i++) s.set(24 + hash2(i, 3) * 52, 56 + hash2(i, 5) * 50, '#9cc0ea'); s.disc(56, 78, 8, '#2c4f8a').disc(56, 78, 6, '#cfe8ee').disc(55, 77, 4, '#fffbe0'); } if (nom === 'rue') for (let i = 0; i < 12; i++) { const x = hash2(i, 1) * W, y = 60 + hash2(i, 2) * 90; for (let k = -14; k < 14; k++) for (let q = 0; q < 3 - Math.abs(k) / 7; q++) s.set(x + k, y + q, '#ffb46a'); } if (nom === 'comptoir') { const d = RIG.JOBS.dehors('jour'); for (let y = 0; y < 80; y++) for (let x = 0; x < 46; x++) s.px[(y + 30 + UP) * W + x + 30] = d.px[Math.min(193, y + 112) * 80 + x + 2] || s.px[(y + 30 + UP) * W + x + 30]; }
    for (let i = 0; i < px.length; i++) if (g.mat[i] === n || !px[i]) px[i] = s.px[i] || 0xff120a08;
    if (nom === 'taniere') for (let y = 70; y < h - 8; y++) { const t = (y - 70) / (h - 78), a = lerp(34, 78, t), b = lerp(74, 168, t); for (let x = a | 0; x < b; x++) { const u = (x - a) / (b - a), v = Math.min(1, Math.min(u, 1 - u) * 5) * (1 - t * .45), k = v > .7 ? 3 : v > .4 ? 2 : v > .12 ? 1 : 0; if (k) s.mixAt.call({ px, i: (X, Y) => Y * W + X }, x, y, '#7ab4ff', k * .07); } } // le jour froid qui tombe d'en haut
    return { w: W, h, px };
  };

  /* ---------- les gestes de l'atelier, en plus de ceux de gestes.js ---------- */
  const O = RIG.OBJETS, B = { x: 0, y: .5, lean: .06, twist: 0, head: [0, 0], tilt: 0, fR: [-5, 0, 0], fL: [5, 0, 0], sway: 0, wind: 0, eye: 'open', noHammer: true }, S1 = Math.sin, geste = (n, fps, pose, o) => Object.assign({ n, fps, loop: true, pose: (t, g) => Object.assign({}, B, pose(t, t * TAU, g)) }, o);
  const pan = (a, k = 1) => ({ ang: PI * .84, bend: .34, amp: .3 * k, ph: a, len: 19, k: 4.2 }), ASSIS = { y: 9, lean: .1, fR: [8, 0, 0], fL: [13, 0, 0], sway: -.6 };
  const PLUS = {
    froid: geste(16, 12, (t, a) => ({ y: 1.6 + .4 * S1(a * 4), x: .5 * S1(a * 4), lean: .2, tilt: .12, hR: [9 + S1(a * 3) * 1.2, -33], hL: [10 - S1(a * 3) * 1.2, -34.4], wa: -.8, eye: t > .4 && t < .7 ? 'closed' : 'sad', scarf: pan(a) })),
    essuie: geste(26, 13, (t, a) => ({ y: .8 + .4 * S1(a), lean: K(t, [[0, .06], [.3, -.06], [.75, -.04], [1, .06]]), tilt: K(t, [[0, 0], [.25, -.16], [.75, -.14], [1, 0]]), hR: K(t, [[0, [8, -22]], [.22, [10, -43], 'o'], [.4, [2, -45]], [.55, [10, -43]], [.7, [2, -45]], [1, [8, -22]]]), wa: K(t, [[0, .6], [.22, -2.4], [.7, -2.4], [1, .6]]), bR: 1, hL: [9, -18], farTool: (P, T) => RIG.hammer(P, mul(T, xf(0, 0, 0, .95))), fa: 1.2, eye: t > .18 && t < .74 ? 'closed' : 'open', mouth: t > .74 ? 'grin' : '', scarf: pan(a) }), { loop: false, next: 'repos' }),
    attise: geste(20, 15, (t, a) => ({ x: K(t, [[0, 0], [.4, -2], [.55, 4, 'i2'], [.8, 3], [1, 0]]), y: 3, lean: K(t, [[0, .3], [.4, .2], [.55, .5, 'i2'], [1, .3]]), fR: [-8, 0, 0], fL: [9, 0, 0], hR: K(t, [[0, [11, -22]], [.4, [5, -22]], [.55, [16, -21], 'i2'], [1, [11, -22]]]), wa: .1 + .06 * S1(a * 2), hL: K(t, [[0, [17, -22]], [.4, [11, -22]], [.55, [21, -20], 'i2'], [1, [17, -22]]]), tool: O.tison, eye: 'angry', scarf: pan(a), wind: -.4 }), { hit: .55 }),
    contemple: geste(24, 11, (t, a) => ({ y: .8 + .4 * S1(a), lean: -.02, tilt: -.06 + .08 * S1(a), hR: [12, -29 + .5 * S1(a)], wa: -1.3 + .34 * S1(a), hL: [9, -24], twist: -.3, eye: t > .7 && t < .76 ? 'blink' : 'open', mouth: 'grin', scarf: pan(a) })),
    croise: geste(24, 9, (t, a) => ({ y: .4 + .5 * S1(a), lean: -.05, tilt: .05 + .03 * S1(a - .8), hR: [6.4, -27 + .5 * S1(a)], hL: [-1, -27.6 + .5 * S1(a)], wa: -.3, fa: 2.8, bR: 1, bL: -1, farFront: true, fR: [-6, 0, 0], fL: [6, 0, 0], eye: 'angry', scarf: null })),
    registre: geste(24, 12, (t, a) => Object.assign({}, ASSIS, { tilt: .18 + .02 * S1(a), hL: [13, -20], fa: -.1, farTool: O.registre, hR: [13 + S1(a * 5) * (t < .8 ? 1.6 : 0) + (t > .8 ? 1.4 : 0), -25 + (t > .8 ? -2.6 : 0) + S1(a * 9) * .5], wa: -1.9, tool: O.plume, farFront: false, eye: t > .84 && t < .92 ? 'blink' : 'open' })),
    montre: geste(24, 10, (t, a) => Object.assign({}, ASSIS, { fL: [13, 0, t < .6 ? -.24 * Math.max(0, S1(a * 5)) : 0], tilt: K(t, [[0, .2], [.6, .22], [.72, -.06], [.88, -.06], [1, .2]]), hR: [11, -27 + .3 * S1(a)], wa: -.2, tool: O.montre, hL: [10, -17], fa: .1, farTool: O.registre, eye: t > .62 && t < .66 ? 'blink' : 'open' })),
    tend: geste(18, 10, (t, a) => ({ y: .6 + .4 * S1(a), lean: .16, hR: [17, -27 + .4 * S1(a)], wa: -.05, hL: [-1, -20], fa: 1.2, eye: t > .6 && t < .66 ? 'blink' : 'open' })),
  };
  PLUS.triste = geste(24, 9, (t, a) => ({ y: 1.6 + .4 * S1(a), lean: .16, tilt: .24 + .02 * S1(a), hR: [5, -18.6], wa: 1.2, hL: [8, -18.4], fa: 1.3, eye: t > .5 && t < .7 ? 'closed' : 'sad', mouth: 'sad', scarf: pan(a, .5) }));
  PLUS.fache = geste(16, 12, (t, a) => ({ y: .6, x: .5 * S1(a * 3), lean: .2, tilt: -.04 + .05 * S1(a * 2), hR: [10 + S1(a * 2), -22 + 3 * S1(a * 2)], wa: -.2, hL: [-3, -21], fa: 2.2, eye: 'angry', mouth: (t * 6 | 0) & 1 ? 'yell' : 'talk', scarf: pan(a * 2) }));
  PLUS.quittance = Object.assign({}, PLUS.tend, { pose: (t, g) => Object.assign(PLUS.tend.pose(t, g), { tool: O.papier }) });
  PLUS.coussin = geste(18, 10, (t, a) => ({ y: .6 + .4 * S1(a), lean: .1, tilt: .08, hR: [12, -23], wa: 0, hL: [15, -23], fa: 0 }));
  for (const k in PLUS) if (!ACTORS.humain.clips[k]) ACTORS.humain.clips[k] = PLUS[k];

  RIG.ROOM = { W, H, UP, GY, FLOOR, FIRE, ANVIL, TROUGH, HERO_X, BLADE, WARM, NF, NB, GAL, PORTE, HAT, ECH, BANC, NOIRE, HEURES, DEHORS, LUM, cle, room, inMouth, lit };
});
