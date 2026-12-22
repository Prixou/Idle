/* heros-dessin.js : la salle d'armes. Un grand vitrail (l'étoile sur l'enclume), deux colonnes, des trophées, une estrade.
   Et deux gestes propres à cet écran : « contemple » (il lève sa pièce) et « regard » (il se tourne vers le joueur). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, Surf, mat, xf, spline, rng, noise, clamp, lerp, ARMES, c32 } = RIG, { K } = RIG.CLIPS, PI = Math.PI, TAU = PI * 2;
  // une seule matière pour tout le vitrail : le ton choisit la couleur du verre
  mat('vitrail', '#060614', ['#0b1138', '#152a68', '#2350a0', '#3f8ccc', '#8fd8ec', '#7a1c3c', '#d04438', '#f0a030', '#ffe08a', '#fffbe0'], { emit: true });
  const verre = (i) => ({ glow: (i + .5) / 10 + .22, edge: 0 }); // +.22 : la salle est assombrie d'autant à la cuisson

  function plan(W, H) { const pied = Math.max(H - 17 - Math.round(clamp((H - 150) * .14, 0, 16)), 119); return { W, H, cx: W >> 1, pied, sol: pied - 13, vy: Math.max(-40, Math.round(pied - 128 - clamp((H - 150) * .62, 0, 70))), vh: 96 }; }

  function ogive(x, y0, y1, w, n = 9) { const p = [[x - w, y1]], R = w * 1.36, h = Math.sqrt(R * R - (R - w) * (R - w)), a1 = Math.atan2(h, R - w); for (let i = 0; i <= n; i++) { const a = a1 * i / n; p.push([x - w + R - Math.cos(a) * R, y0 + h - Math.sin(a) * R]); } for (let i = n - 1; i >= 0; i--) { const a = a1 * i / n; p.push([x + w - R + Math.cos(a) * R, y0 + h - Math.sin(a) * R]); } p.push([x + w, y1]); return p; }

  function vitrail(P, x, y, h, w) {
    P.begin().poly(ogive(x, y - 9, y + h + 4, w + 9), { bevel: 4 }).commit('stone', { bias: .02, shadow: [0, 2, .3] }); P.begin().poly(ogive(x, y - 4, y + h + 2, w + 4), { bevel: 2 }).commit('stone', { bias: -.16, edge: 1 });
    P.begin().poly(ogive(x, y, y + h, w), { bevel: 0 }).commit('vitrail', verre(0)); const id = [P.order], ex = x, ey = y + 34, r = rng(8);
    // verres en rayons autour de l'étoile : bleu nuit au bord, bleu clair au cœur
    for (let k = 4; k >= 0; k--) { const R0 = 9 + k * 13, R1 = R0 + 13; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + PI / 16, b = a + TAU / 16, c = [[ex + Math.cos(a) * R0, ey + Math.sin(a) * R0], [ex + Math.cos(b) * R0, ey + Math.sin(b) * R0], [ex + Math.cos(b) * R1, ey + Math.sin(b) * R1], [ex + Math.cos(a) * R1, ey + Math.sin(a) * R1]]; const q = r(); P.begin().poly(c, { bevel: 0 }).commit('vitrail', Object.assign(verre(k === 0 ? 4 : k === 1 ? (q < .4 ? 4 : 3) : k === 2 ? (q < .2 ? 7 : q < .6 ? 3 : 2) : q < .12 ? 5 : q < .6 ? 2 : 1), { only: id })); } }
    for (let k = 0; k < 5; k++) { const R = 9 + k * 13; for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; const X = ex + Math.cos(a) * R, Y = ey + Math.sin(a) * R; if (dansOgive(X, Y, x, y, y + h, w)) P.dot(X, Y, 'ink', .02); } } for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + PI / 16; for (let d = 9; d < 74; d++) { const X = ex + Math.cos(a) * d, Y = ey + Math.sin(a) * d; if (dansOgive(X, Y, x, y, y + h, w)) P.dot(X, Y, 'ink', .02); } } // plombs
    // l'enclume, rouge sombre, et l'étoile d'or au-dessus
    P.begin().poly([[x - 21, ey + 16], [x - 11, ey + 13], [x + 15, ey + 13], [x + 15, ey + 20], [x + 8, ey + 24], [x + 6, ey + 31], [x + 13, ey + 37], [x + 13, ey + 41], [x - 13, ey + 41], [x - 13, ey + 37], [x - 6, ey + 31], [x - 8, ey + 24], [x - 14, ey + 21]], { bevel: 0 }).commit('vitrail', Object.assign(verre(5), { edge: 2 })); P.begin().poly([[x - 11, ey + 13], [x + 15, ey + 13], [x + 15, ey + 16], [x - 17, ey + 16]], { bevel: 0 }).commit('vitrail', verre(6)); P.begin().poly([[x - 3, ey + 21], [x + 4, ey + 21], [x + 2, ey + 34], [x - 2, ey + 34]], { bevel: 0 }).commit('vitrail', verre(6));
    const etoile = (R, q, i, a0) => { const p = []; for (let k = 0; k < 16; k++) { const a = a0 + k * PI / 8, d = k & 1 ? R * q : k % 4 ? R * .58 : R; p.push([ex + Math.cos(a) * d, ey + Math.sin(a) * d]); } P.begin().poly(p, { bevel: 0 }).commit('vitrail', Object.assign(verre(i), { edge: i === 7 ? 2 : 0 })); }; etoile(25, .3, 7, 0); etoile(18, .3, 8, 0); etoile(9, .36, 9, 0);
    for (const s of [-1, 1]) for (let k = 0; k < Math.floor(h / 12); k++) { const Y = y + h - 6 - k * 12, X = x + s * (w - 2.6); if (dansOgive(X + s * 2, Y - 4, x, y, y + h, w)) P.begin().poly([[X, Y - 4], [X + 2, Y], [X, Y + 4], [X - 2, Y]], { bevel: 0 }).commit('vitrail', Object.assign(verre(k & 1 ? 6 : 7), { edge: 2 })); }
  }
  function dansOgive(X, Y, x, y0, y1, w) { if (Y > y1 - 1 || Y < y0 || Math.abs(X - x) > w - 1) return false; const R = w * 1.36, h = Math.sqrt(R * R - (R - w) * (R - w)), c = y0 + h; return Y > c || Math.hypot(Math.abs(X - x) + R - w, Y - c) < R - .6; }

  function colonne(P, x, y0, y1, s) {
    P.begin().poly([[x - 8, y0 - 4], [x + 8, y0 - 4], [x + 8, y1], [x - 8, y1]], { bevel: 5, curve: .8 }).commit('stone', { bias: -.04, tex: (a, b) => (noise(a * .5, b * .18) - .5) * .2 + (Math.abs((((a - x) % 5) + 5) % 5) < 1 ? -.12 : 0), shadow: [s * -4, 2, .28] });
    for (const [y, w, h] of [[y1 - 6, 11, 6], [y1 - 10, 9.6, 4], [y0 + 10, 10, 4], [y0 + 4, 12, 6]]) P.begin().poly([[x - w, y], [x + w, y], [x + w, y + h], [x - w, y + h]], { bevel: 1.8, curve: .5 }).commit('stone', { bias: .1, shadow: [0, 2, .24] });
  }
  function banniere(P, x, y, h, m) {
    P.begin().limb(x - 9, y, 1.2, x + 9, y, 1.2).commit('gold', { bias: -.06 }); P.begin().poly([[x - 7, y + 1], [x + 7, y + 1], [x + 6.4, y + h * .5], [x + 7, y + h], [x, y + h - 6], [x - 7, y + h], [x - 6.4, y + h * .5]], { bevel: 1.6 }).commit(m, { bias: -.08, tex: (a) => Math.sin((a - x) * 1.1) * .1, shadow: [2, 2, .3] });
    for (const s of [-1, 1]) P.line(x + s * 5, y + 2, x + s * 5, y + h - 4, 'gold', .5); P.begin().poly([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [x + Math.cos(i * PI / 4) * (i & 1 ? 1.5 : 4.4), y + h * .4 + Math.sin(i * PI / 4) * (i & 1 ? 1.5 : 5)]), { bevel: 1 }).commit('gold', { edge: 1 });
  }
  function brasero(P, x, y) { for (const s of [-1, 0, 1]) P.begin().limb(x + s * 3, y - 18, 1, x + s * 7, y, 1.1).commit('iron', { bias: -.06 }); P.begin().ball(x, y - 9, 4.6, 1.2).commit('iron', { edge: 1 }); P.begin().poly(spline([[x - 9, y - 26], [x + 9, y - 26], [x + 6.4, y - 19], [x, y - 17], [x - 6.4, y - 19]], true, 3), { bevel: 2.6 }).commit('iron', { bias: .04 }); P.begin().ball(x, y - 26, 9, 2).commit('hot', { glow: .3, edge: 2 }); for (const d of [-5, -1, 3, 6]) P.dot(x + d, y - 26, 'hot', .7); }

  function salle(W, H) {
    const L = plan(W, H), { cx, pied, sol } = L, P = new Pen(W, H, 0, 0), r = rng(12), hv = Math.max(L.vy, -40), ecart = Math.min(W * .4, 80); P.light(-.2, -.75, .6);
    P.begin().poly([[-2, -2], [W + 2, -2], [W + 2, sol + 2], [-2, sol + 2]], { bevel: 0 }).commit('stone', { bias: -.44, edge: 0 });
    for (let y = -4, k = 0; y < sol; k++) { const h = 9 + r() * 3; for (let x = -r() * 14 - (k & 1) * 8; x < W;) { const w = 13 + r() * 12; P.begin().poly([[x + .8, y + .8], [x + w - .8, y + .8], [x + w - .6, y + h - .7], [x + .8, y + h - .7]], { bevel: 2.2 }).commit('stone', { edge: 0, bias: (r() - .5) * .14 - .2, tex: (a, c) => (noise(a * .6, c * .6) - .5) * .16 }); x += w; } y += h; }
    vitrail(P, cx, hv, sol - 14 - hv, 37);
    // trophées entre les colonnes et le vitrail : lames d'autrefois, écu
    for (const s of [-1, 1]) { const x = cx + s * 59, y = sol - 54; if (Math.abs(x - cx) < ecart + 4) { P.begin().poly(spline([[x - 9, y - 10], [x, y - 13], [x + 9, y - 10], [x + 8, y + 3], [x, y + 12], [x - 8, y + 3]], true, 4), { bevel: 2.4 }).commit(s < 0 ? 'cloth' : 'iron', { bias: -.1, shadow: [1, 3, .3] }); for (const q of [-1, 1]) ARMES.dessin(P, 'lame', s < 0 ? 1 : 2, xf(x - q * 9, y + 15, -PI / 2 + q * .62, .72)); P.use(null); P.begin().ball(x, y, 2.6, 2.6).commit('gold'); } }
    for (const s of [-1, 1]) { const x = cx + s * (ecart + 7); colonne(P, x, -3, sol + 2, s); banniere(P, x, Math.max(8, sol - 104), 50, 'scarf'); }
    // dallage en fuite, tapis de marches
    P.begin().poly([[0, sol], [W, sol], [W, H + 2], [0, H + 2]], { flat: [0, -.5] }).commit('dalle', { bias: -.26, edge: 1 }); const rg = [0, 5, 12, 22, 36, 56];
    for (let k = 0; k < 5; k++) for (let i = -9; i < 10; i++) { const f = (u, y) => cx + u * (15 + y * .52), a = rg[k], b = rg[k + 1], o = (k & 1) * .5; P.begin().poly([[f(i + o, a) + .5, sol + a + .5], [f(i + 1 + o, a) - .5, sol + a + .5], [f(i + 1 + o, b) - .5, sol + b - .4], [f(i + o, b) + .5, sol + b - .4]], { bevel: 1.2 }).commit('dalle', { edge: 0, bias: (r() - .5) * .14 - .04, tex: (x, y) => (noise(x * .35, y * .9) - .5) * .18 }); }
    for (const [w, y, h, b] of [[70, pied + 7, 6, -.06], [58, pied + 1, 6, .02], [46, pied - 5, 6, .1]]) { // l'estrade : trois marches rondes, filet d'or
      P.begin().ball(cx, y + h, w, 9.4).commit('stone', { bias: b - .3, shadow: [0, 3, .34] }); P.begin().ball(cx, y, w, 9.4).commit('stone', { flat: true, bias: b - .06, edge: 1, tex: (a, c) => (noise(a * .3, c * .8) - .5) * .18 });
      for (let i = 0; i < 80; i++) { const a = i / 80 * PI, X = cx + Math.cos(a) * (w - 2.4), Y = y + Math.sin(a) * 7.8; P.dot(X, Y, 'gold', i % 4 ? .5 : .8); } }
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13; P.begin().ball(cx + Math.cos(a) * 34, pied - 5 + Math.sin(a) * 5.6, 1.5, .8).commit('gold', { edge: 0, bias: -.05 }); }
    for (const s of [-1, 1]) brasero(P, cx + s * (ecart + 4), sol + 11);
    P.finish({ outline: false }); const f = P.frame(), px = new Uint32Array(W * H), B = (s) => ({ x: cx + s * (ecart + 4), y: sol - 20, z: 15, r: 25, c: [255, 140, 56], i: 1.25, gain: .46 });
    RIG.draw(px, W, H, f, 0, 0, { lights: [{ x: cx, y: hv + 40, z: 22, r: 44, c: [90, 150, 255], i: 1, gain: .34 }, { x: cx, y: pied - 50, z: 40, r: 44, c: [255, 220, 160], i: 1.1, gain: .42 }, B(-1), B(1)], amb: -.22, tint: [.74, .74, 1] });
    // la couleur du vitrail coule sur les dalles
    const S = { w: W, h: H, px }; for (let y = sol + 1; y < H; y++) for (let x = 0; x < W; x++) { const u = (x - cx) / (30 + (y - sol) * .5), v = (y - sol) / (H - sol); if (Math.abs(u) > 1) continue; const c = Math.abs(u) < .16 ? [255, 190, 90] : Math.floor((u + 1) * 5 + v * 2) & 1 ? [70, 130, 240] : [60, 190, 220], a = (.2 - .12 * v) * (Math.abs(u) > .8 ? .5 : 1), i = y * W + x, p = px[i]; px[i] = (0xff000000 | (Math.min(255, ((p >> 16) & 255) + c[2] * a) << 16) | (Math.min(255, ((p >> 8) & 255) + c[1] * a) << 8) | Math.min(255, (p & 255) + c[0] * a)) >>> 0; }
    return S;
  }
  /* la lumière qui tombe d'en haut, en trois paliers francs */
  function cone(W, H) { const { cx, pied } = plan(W, H), s = new Surf(W, H, false); for (let y = 0; y < Math.min(H, pied + 5); y++) { const w = lerp(20, 50, y / pied); for (let x = 0; x < W; x++) { const u = Math.abs(x - cx) / w, n = noise((x - cx) / w * 5 + 9, 2) * .5; const q = u < .42 + n * .3 ? 3 : u < .7 + n * .2 ? 2 : u < 1 ? 1 : 0, fin = 1 - Math.max(0, (y - pied) / 5); if (q) s.px[y * W + x] = ((Math.round(q * 9 * fin * (1 - y / pied * .35)) << 24) | (c32('#ffe9b8') & 0xffffff)) >>> 0; } } return s; }

  RIG.JOBS.heros = (quoi, W, H) => (quoi === 'salle' ? salle(W, H) : cone(W, H));
  RIG.HEROS = { plan };

  /* ---------- gestes ---------- */
  const G = RIG.GESTES, bout = (p, g) => { const f = g.arme >= 0 ? ARMES.fiche(g.famille, g.arme) : null; if (f && f.two) p.hL = [p.hR[0] + Math.cos(p.wa) * f.two, p.hR[1] + Math.sin(p.wa) * f.two]; return p; };
  G.contemple = { n: 30, fps: 11, next: 'repos', pose(t, g) { // il lève son arme devant lui et la suit des yeux
    const b = G.repos.pose(0, g), u = K(t, [[0, 0], [.2, 1, 'b'], [.78, 1], [1, 0]]), v = K(t, [[0, 0], [.28, 0], [.66, 1], [.8, 1], [1, 0]]), a = t * TAU;
    return bout(Object.assign({}, b, { y: lerp(b.y, -.2, u) + Math.sin(a * 2) * .25, lean: lerp(b.lean, -.07, u), tilt: lerp(0, -.2, u), twist: -.35 * u, hR: [lerp(b.hR[0], 13, u), lerp(b.hR[1], -33, u)], wa: lerp(b.wa, -1.42 + .3 * v, u), hL: b.hL && [lerp(b.hL[0], 5, u), lerp(b.hL[1], -23, u)], eye: u > .5 ? 'wide' : 'open', mouth: v > .4 && v < 1 ? 'grin' : '', wind: Math.sin(a) * .5 }), g); } };
  G.regard = { n: 26, fps: 11, next: 'repos', pose(t, g) { // un coup d'œil au joueur, un clignement, un sourire
    const b = G.repos.pose((t * 1.45) % 1, g), u = K(t, [[0, 0], [.16, 1, 'o'], [.84, 1], [1, 0]]), cl = (t > .36 && t < .42) || (t > .06 && t < .11); return bout(Object.assign({}, b, { twist: -.7 * u, lean: b.lean - .12 * u, tilt: -.07 * u, head: [-1.4 * u, b.head[1] - .4 * u], eye: cl ? 'blink' : u > .5 ? (t > .5 ? 'happy' : 'open') : b.eye, mouth: u > .5 && t > .44 ? 'grin' : '' }), g); } };
});
