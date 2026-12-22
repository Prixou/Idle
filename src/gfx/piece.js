/* piece.js : l'atelier d'Orvane, la nuit. Tout le décor est sculpté (matière + relief), donc la lumière
   du foyer glisse vraiment sur les pierres. 260 px de large, centré : on rogne les bords selon l'écran. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, mat, xf, mul, spline, rng, noise, hash2, lerp, clamp } = RIG, PI = Math.PI;
  mat('nuit', '#070a1c', ['#0b1030', '#16265a', '#2c4f8a', '#5e93b8', '#cfe8ee', '#fffbe0'], { emit: true });
  mat('dalle', '#0e0c1a', ['#1b1829', '#2b2740', '#413c5a', '#5f5976', '#878098', '#b9b1be'], { amb: .16, dif: .6 });

  const W = 260, H = 150, UP = 42, FLOOR = 112, GY = 130, FIRE = { x: 197, y: 94, x0: 178, x1: 216, y0: 72, y1: 110 }, ANVIL = { x: 135, y: 131, top: 101 }, HERO_X = 103;
  const box = (P, x, y, w, h, m, o, b = 1.6) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: b, curve: (o && o.curve) || 0 }).commit(m, o);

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
  function windowAt(P, x, y) { // fenêtre en ogive sur la lune
    const arch = (w, h, o) => { const p = [[x - w, y + h]]; for (let i = 0; i <= 10; i++) { const a = PI + i / 10 * PI; p.push([x + Math.cos(a) * w, y + Math.sin(a) * w * 1.15 + o]); } p.push([x + w, y + h]); return p; };
    P.begin().poly(arch(18, 25, 0), { bevel: 3 }).commit('stone', { bias: .08 }); for (let i = 0; i < 9; i++) { const a = PI + (i + .5) / 9 * PI; P.line(x + Math.cos(a) * 14, y + Math.sin(a) * 16, x + Math.cos(a) * 19, y + Math.sin(a) * 21, null, -.2); } for (const q of [8, 17]) for (const s of [-1, 1]) P.line(x + s * 14, y + q, x + s * 18, y + q, null, -.2);
    P.begin().poly(arch(13.4, 23, 0), { bevel: 0 }).commit('nuit', { glow: .2 }); const id = [P.order];
    P.begin().ball(x + 3, y + 1, 15, 15).commit('nuit', { only: id, glow: .3 }); P.begin().ball(x + 4, y, 10.4, 10.4).commit('nuit', { only: id, glow: .46 }); P.begin().ball(x + 4.4, y - .6, 6.4, 6.4).commit('nuit', { only: id, glow: .95 }); P.begin().ball(x + 6.4, y + 1.4, 2, 1.8).commit('nuit', { only: id, glow: .7 }); P.begin().ball(x + 2, y - 2.6, 1.4, 1.3).commit('nuit', { only: id, glow: .7 });
    for (const [a, b] of [[-9, -6], [-7, 6], [-10, 12], [10, 12], [-3, -12]]) P.dot(x + a, y + b, 'nuit', .7); P.begin().poly(spline([[x - 14, y + 17], [x - 8, y + 14], [x - 3, y + 17], [x + 3, y + 12], [x + 8, y + 16], [x + 14, y + 14], [x + 14, y + 24], [x - 14, y + 24]], true, 3), { bevel: 0 }).commit('nuit', { only: id, glow: .02 });
    P.begin().limb(x, y - 15, .8, x, y + 23, .8).limb(x - 13, y + 6, .8, x + 13, y + 6, .8).commit('iron', { bias: -.1, edge: 1 }); box(P, x - 20, y + 23, 40, 4.6, 'stone', { bias: .16, shadow: [0, 2, .22] }, 1.8);
    P.begin().poly([[x - 11, y + 23.4], [x - 8, y + 23.4], [x - 8.4, y + 17.6], [x - 10.6, y + 17.6]], { bevel: 1 }).commit('fang', { bias: -.3 }); P.dot(x - 9.6, y + 16.4, 'ink', .4); // bougie éteinte
  }
  function beams(P, r) {
    const plank = (x, y, w, h, o) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: 2.4, curve: .2 }).commit('wood', Object.assign({ tex: (a, b) => (noise(a * (w > h ? .09 : .8), b * (w > h ? .8 : .09)) - .5) * .4, shadow: [0, 3, .22] }, o));
    for (const x of [22, 96, 150]) { plank(x, -4, 11, 22, { bias: -.12 }); } plank(-4, 7, W + 8, 12, { bias: -.04 }); for (let x = 12; x < W; x += 37) { P.dot(x, 10, 'iron', .8); P.dot(x + 1, 15, 'iron', .6); }
    plank(28, 19, 11, 94, { shadow: [3, 0, .26] }); P.begin().poly([[38, 19], [54, 19], [38, 36]], { bevel: 2 }).commit('wood', { bias: -.04, shadow: [1, 2, .24] }); for (const y of [30, 98]) { box(P, 27.4, y, 12.2, 4, 'iron', { curve: .3, shadow: [0, 1, .2] }, 1.2); P.dot(30, y + 2, 'iron', .95); P.dot(36, y + 2, 'iron', .95); }
  }
  function attic(P) { // au-dessus de la poutre : ce que voient les écrans hauts (et seulement eux)
    const r = rng(77), W0 = { tex: (a, b) => (noise(a * .09, b * .8) - .5) * .4 }; wall(P, r, -UP - 4, -4); P.begin().poly([[FIRE.x - 22, -UP], [FIRE.x + 22, -UP], [FIRE.x + 22, 2], [FIRE.x - 22, 2]], { bevel: 5, curve: .5 }).commit('brick', { bias: -.06, tex: (x, y) => { const c = Math.floor(y / 4.4), u = ((x + (c & 1) * 5) % 10 + 10) % 10, v = ((y % 4.4) + 4.4) % 4.4; return (u < 1.1 || v < 1.1 ? -.2 : 0) + (hash2(Math.floor((x + (c & 1) * 5) / 10), c) - .5) * .2; }, shadow: [-3, 2, .26] });
    for (const x of [22, 96, 150]) P.begin().poly([[x, -UP], [x + 11, -UP], [x + 11, 0], [x, 0]], { bevel: 2.4, curve: .2 }).commit('wood', { bias: -.14, tex: (a, b) => (noise(a * .8, b * .09) - .5) * .4, shadow: [2, 1, .2] });
    for (let x = -6, k = 0; x < W; x += 19, k++) P.begin().poly([[x + .5, -UP], [x + 18.6, -UP], [x + 18.6, -UP + 9], [x + .5, -UP + 9]], { bevel: 2 }).commit('wood', Object.assign({ bias: -.2 - (k % 3) * .03, shadow: [0, 3, .2] }, W0)); P.begin().poly([[-4, -UP + 9], [W + 4, -UP + 9], [W + 4, -UP + 14], [-4, -UP + 14]], { bevel: 1.8 }).commit('wood', Object.assign({ bias: -.08, shadow: [0, 3, .24] }, W0));
    // le stock, posé sur la poutre : barres liées, tonnelet, sacs
    for (const [y, a, b] of [[3.4, 112, 146], [5.4, 108, 147], [1.6, 114, 144]]) P.begin().limb(a, y, 1.3, b, y, 1.3).commit('iron', { edge: 1, bias: .02 }); for (const x of [117, 139]) P.begin().limb(x, .4, 1, x, 7, 1).commit('leather', { bias: -.06 });
    P.begin().poly([[46, -8], [60, -8], [62, -.6], [60, 7], [46, 7], [44, -.6]], { bevel: 3.4, curve: .6 }).commit('wood', { bias: -.02, tex: (a) => (Math.abs((((a - 53) % 5) + 5) % 5) < 1 ? -.18 : 0), shadow: [2, 1, .24] }); for (const x of [47.4, 57.4]) P.begin().poly([[x, -8.4], [x + 2, -8.4], [x + 2.2, 7.2], [x - .2, 7.2]], { bevel: .8, curve: .4 }).commit('iron');
    for (const [x, w, h, b] of [[80, 8, 12, 0], [90, 6.4, 9, -.05]]) { P.begin().poly(spline([[x - w * .8, 7], [x - w, 1], [x - w * .5, 7 - h], [x + w * .3, 7 - h * 1.04], [x + w, .6], [x + w * .8, 7]], true, 4), { bevel: 4 }).commit('leather', { bias: b - .04, shadow: [2, 1, .22] }); P.begin().limb(x - w * .4, 6.6 - h, 1, x + w * .3, 6.4 - h, 1).commit('rust', { bias: .06 }); P.begin().poly([[x - 2.6, 6 - h], [x + 1.8, 6 - h], [x + 2.8, 3 - h], [x - 3.4, 3.4 - h]], { bevel: 1 }).commit('leather', { bias: b + .04 }); }
  }
  function rack(P) { // râtelier : chaque outil a sa forme
    P.begin().poly([[86, 37], [150, 36], [150, 42], [86, 43]], { bevel: 1.8 }).commit('wood', { tex: (a, b) => (noise(a * .1, b) - .5) * .4, shadow: [0, 2, .26], bias: .06 }); for (const x of [89, 147]) { P.dot(x, 39, 'iron', .95); P.dot(x, 40, 'iron', .3); }
    const peg = (x) => { P.begin().ball(x, 40, 1.3).commit('iron'); }, S = { shadow: [-2, 1, .2] };
    peg(95); RIG.tongs(P, xf(95, 47, PI / 2 + .04, .96)); peg(106); RIG.hammer(P, xf(106, 60, -PI / 2 - .05, .8, .8)); peg(117);
    P.begin(.4); for (let i = 0; i < 12; i++) { const a = -PI * .5 + .6 + i / 12 * (2 * PI - 1.2), b = -PI * .5 + .6 + (i + 1) / 12 * (2 * PI - 1.2); P.limb(117 + Math.cos(a + PI) * 4.6, 47.6 + Math.sin(a + PI) * 5.4, 1.7, 117 + Math.cos(b + PI) * 4.6, 47.6 + Math.sin(b + PI) * 5.4, 1.7); } P.commit('iron', S); for (const [x, y] of [[112.6, 46], [113.6, 50], [121.4, 46], [120.4, 50]]) P.dot(x, y, 'ink', .2);
    peg(129); P.begin().limb(129, 42, 1.4, 129, 47, 1.4).commit('wood', { bias: .1 }); P.begin().poly([[126.6, 47], [131.4, 47], [130.4, 63], [129, 65], [127.6, 63]], { bevel: 1.1 }).commit('iron', S); for (let y = 50; y < 62; y += 2) P.line(127.6, y, 130, y - 1, null, -.16); // lime
    peg(140); RIG.hammer(P, xf(140, 57, -PI / 2 + .06, .66, .66)); P.begin(.3); for (let i = 0; i < 5; i++) P.begin().ball(147, 44 + i * 3.4, i & 1 ? .9 : 1.5, 1.9).commit('iron', { edge: 1 }); P.begin(.3).limb(147, 61, 1, 147, 64, 1).limb(147, 64, 1, 144.4, 65.4, 1).limb(144.4, 65.4, 1, 143.6, 62.6, .7).commit('iron');
  }
  function furnace(P, r) {
    const cx = FIRE.x, brick = (x, y) => { const c = Math.floor(y / 4.4), o = (c & 1) * 5, u = ((x + o) % 10 + 10) % 10, v = ((y % 4.4) + 4.4) % 4.4; return (u < 1.1 || v < 1.1 ? -.2 : 0) + (hash2(Math.floor((x + o) / 10), c) - .5) * .2; };
    P.begin().poly([[cx - 22, 0], [cx + 22, 0], [cx + 24, 22], [cx + 37, 62], [cx - 37, 62], [cx - 24, 22]], { bevel: 5, curve: .5 }).commit('brick', { tex: brick, bias: -.02, shadow: [-3, 2, .26] });
    box(P, cx - 26, 19, 52, 5, 'iron', { curve: .5, shadow: [0, 2, .22] }, 1.6); for (let i = -2; i < 3; i++) P.dot(cx + i * 10, 21, 'iron', .97);
    // l'écu du maître, une étoile sur une enclume
    P.begin().poly(spline([[cx - 10, 30], [cx, 28], [cx + 10, 30], [cx + 9, 42], [cx, 52], [cx - 9, 42]], true, 4), { bevel: 2.2 }).commit('iron', { bias: .06, shadow: [0, 2, .24] }); P.begin().poly([[cx, 31], [cx + 1.8, 35.6], [cx + 6.6, 37], [cx + 1.8, 38.8], [cx, 45], [cx - 1.8, 38.8], [cx - 6.6, 37], [cx - 1.8, 35.6]], { bevel: 1 }).commit('gold', { bias: .06 }); P.dot(cx, 37, 'g3', .9); P.dot(cx - 1, 37, 'g3', .4); P.dot(cx, 36, 'g3', .4);
    // corps de pierre
    P.begin().poly([[cx - 37, 64], [cx + 37, 64], [cx + 37, 114], [cx - 37, 114]], { bevel: 3 }).commit('stone', { bias: -.2 });
    for (let y = 65, k = 0; y < 113; y += 12, k++) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const x = s < 0 ? cx - 37 + i * 9 + (k & 1) * 2 : cx + 20 + i * 9 - (k & 1) * 2; P.begin().poly([[x + .6, y + .8], [x + 8.4, y + .8], [x + 8.6, y + 11], [x + .6, y + 11]], { bevel: 2.2 }).commit('stone', { edge: 0, bias: (r() - .5) * .14 + .02, tex: (a, b) => (noise(a * .6, b * .6) - .5) * .14 }); }
    // gueule : fond noir, claveaux
    const mouth = (g, b) => { const p = [[cx - 19 - g, b]]; for (let i = 0; i <= 12; i++) { const a = PI + i / 12 * PI; p.push([cx + Math.cos(a) * (19 + g), 91 + Math.sin(a) * (19 + g)]); } p.push([cx + 19 + g, b]); return p; };
    P.begin().poly(mouth(6.4, 111), { bevel: 2.4 }).commit('stone', { bias: .1, shadow: [0, 1, .2] }); for (let i = 1; i < 9; i++) { const a = PI + i / 9 * PI; P.line(cx + Math.cos(a) * 19, 91 + Math.sin(a) * 19, cx + Math.cos(a) * 26, 91 + Math.sin(a) * 26, null, -.26); } for (const y of [94, 102]) for (const s of [-1, 1]) P.line(cx + s * 19, y, cx + s * 25, y, null, -.26);
    P.begin().poly([[cx - 4, 64.6], [cx + 4, 64.6], [cx + 3, 73], [cx - 3, 73]], { bevel: 1.8 }).commit('stone', { bias: .2 }); // clef de voûte
    P.begin().poly(mouth(0, 111), { bevel: 0 }).commit('coal', { bias: -.3 });
    // linteau
    box(P, cx - 42, 58, 84, 7, 'stone', { bias: .14, shadow: [0, 3, .28], tex: (a, b) => (noise(a * .3, b) - .5) * .2 }, 2.4); for (const s of [-1, 1]) P.begin().poly([[cx + s * 32, 65], [cx + s * 40, 65], [cx + s * 37, 73], [cx + s * 33, 72]], { bevel: 1.6 }).commit('stone', { bias: .04 });
    // sur le linteau : un pot, un lingot, un crâne de loup
    P.begin(.4); for (let i = 0; i < 5; i++) { const a = -1.2 + i * .6, b = a + .6; P.limb(cx - 27.6 + Math.cos(a) * 2.8, 51.4 + Math.sin(a) * 3, .8, cx - 27.6 + Math.cos(b) * 2.8, 51.4 + Math.sin(b) * 3, .8); } P.commit('rust', { bias: .02 }); P.begin().poly(spline([[cx - 35, 57.6], [cx - 36.6, 54], [cx - 34.4, 50.4], [cx - 33.6, 47.6], [cx - 34.4, 45.6], [cx - 28.8, 45.6], [cx - 29.6, 47.6], [cx - 28.8, 50.4], [cx - 26.6, 54], [cx - 28.2, 57.6]], false, 3), { bevel: 3 }).commit('rust', { bias: .06 }); P.path([[cx - 35, 52.4], [cx - 31.6, 53.4], [cx - 28, 52.4]], 'rust', .9); P.line(cx - 33.6, 45.8, cx - 29.6, 45.8, 'ink', .4); for (const [x, y, m] of [[cx + 23, 57.6, 'm1'], [cx + 31, 57.6, 'm0'], [cx + 27, 54, 'm2']]) P.begin().poly([[x - 3.6, y], [x - 2.6, y - 3.4], [x + 2.6, y - 3.4], [x + 3.6, y]], { bevel: 1.2 }).commit(m, { bias: -.08 });
    // seuil
    P.begin().poly([[cx - 40, 111], [cx + 40, 111], [cx + 43, 120], [cx - 43, 120]], { flat: [0, -.5] }).commit('stone', { bias: .06, edge: 1 }); P.begin().poly([[cx - 43, 119.4], [cx + 43, 119.4], [cx + 43, 125], [cx - 43, 125]], { bevel: 1.8 }).commit('stone', { bias: -.06, shadow: [0, 2, .26] }); for (let x = -28; x < 40; x += 18) P.line(cx + x, 112, cx + x * 1.06, 124, null, -.2);
    P.begin().limb(cx - 21, 110, 1.7, cx + 21, 110, 1.7).commit('iron', { bias: .04 }); for (const s of [-1, 1]) P.begin().limb(cx + s * 19, 112, 1.5, cx + s * 19, 105, 1.5).commit('iron');
    for (const [x, y, q] of [[cx - 30, 119, 2.6], [cx - 26, 118, 2], [cx - 34, 121, 2.2], [cx + 27, 118, 2.4], [cx + 32, 120, 3]]) P.begin().ball(x, y, q, q * .8).commit('coal', { bias: .12 }); P.dot(cx - 26, 117, 'hot', .4); P.dot(cx + 27, 117, 'hot', .3);
  }
  const TROUGH = { x: 190, y: 143, w: 19 };
  function trough(P, x, y) { // baquet de trempe : on voit l'eau, elle reflète le feu
    P.begin().ball(x, y - 13, 22, 5).commit('wood', { bias: -.06 }); P.begin().ball(x, y - 12.6, TROUGH.w, 3.6).commit('water', { bias: -.3, edge: 1 }); P.begin().ball(x, y - 14.6, TROUGH.w, 2).shade(-.2);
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
  function crate(P, x, y) { // caisse de minerais
    for (const [dx, h, w, m, l] of [[-7, 9, 4, 'j2', -2], [-2, 13, 5, 'j3', 0], [4, 10, 4.6, 'j4', 2], [8, 7, 3.6, 'j0', 3]]) { P.begin().poly([[x + dx - w * .5, y - 12], [x + dx - w * .5 + l * .4, y - 12 - h * .6], [x + dx + l, y - 12 - h], [x + dx, y - 11]], { flat: [-.5, -.3] }).commit(m); P.begin().poly([[x + dx, y - 11], [x + dx + l, y - 12 - h], [x + dx + w * .5 + l * .4, y - 12 - h * .55], [x + dx + w * .5, y - 12]], { flat: [.55, .1] }).commit(m, { edge: 0 }); }
    box(P, x - 13, y - 14, 26, 14, 'wood', { shadow: [0, 2, .3] }, 1.4); for (const q of [-14, -7]) box(P, x - 13, y + q, 26, 6, 'wood', { bias: .05, edge: 1 }, 1.2); for (const s of [-1, 1]) box(P, x + s * 10 - 2, y - 14.6, 4, 15, 'wood', { bias: .1, edge: 1 }, 1);
  }

  function room() {
    const P = new Pen(W, H + UP, 0, UP), r = rng(2024); P.light(-.55, -.6, .58); wall(P, r); attic(P); floor(P, r); windowAt(P, 65, 54); rack(P); beams(P, r); furnace(P, r); barrel(P, 53, 129);
    P.begin().ball(ANVIL.x - 4, ANVIL.y - .4, 21, 4).shade(-.26); RIG.stump(P, xf(ANVIL.x, ANVIL.y, 0), 13, 6); RIG.anvil(P, xf(ANVIL.x, ANVIL.y - 8, 0, -1.02, 1)); P.begin().ball(TROUGH.x, 145, 27, 4).shade(-.24); trough(P, TROUGH.x, TROUGH.y); crate(P, 226, 140); P.finish({ outline: false, clean: true }); return P.frame();
  }
  /* arche du foyer : vrai si (x, y) est dans la gueule */
  const inMouth = (x, y) => { const dx = x - FIRE.x, dy = y - 91; return y < 109 && (dy > 0 ? Math.abs(dx) < 18.6 : dx * dx + dy * dy < 18.6 * 18.6); };
  /* le décor sous un niveau de lumière : f = foyer 0..NF−1, b = éclat du coup 0..NB−1 */
  const NF = 7, NB = 3, WARM = [255, 132, 44], MOON = [70, 120, 255], BLADE = { x: 127, y: 100, n: 29 }; let G = null;
  const lights = (f, b) => [{ x: FIRE.x, y: FIRE.y - 6, z: 24, r: 58, c: WARM, i: 1.02 + f * .74, gain: .46 }, { x: 64, y: 58, z: 26, r: 34, c: MOON, i: .5, gain: .26 }, { x: BLADE.x + 14, y: BLADE.y - 8, z: 15, r: 24 + b * 34, c: [255, 190, 96], i: .5 + b * 1.25, gain: .4 }];
  function lit(f, b) { G = G || room(); const h = H + UP, px = new Uint32Array(W * h); RIG.draw(px, W, h, G, 0, UP, { lights: lights(f / (NF - 1), b / (NB - 1)).map((l) => Object.assign(l, { y: l.y + UP })), amb: -.3, tint: [.72, .74, 1] }); return { w: W, h, px }; }
  /* pochoir du ciel vu par la fenêtre : l'ombre n'y tombe pas */
  function pane() { G = G || room(); return { px: G.mat.map((m) => (m === RIG.BY.nuit.id ? 1 : 0)) }; }
  RIG.JOBS.lit = lit; RIG.JOBS.pane = pane;
  RIG.ROOM = { W, H, UP, GY, FIRE, ANVIL, TROUGH, HERO_X, BLADE, WARM, NF, NB, room, inMouth, lit };
});
