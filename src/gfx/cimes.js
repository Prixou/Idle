/* cimes.js : ce qu'il y a au-dessus des lieux des récits, pour les écrans très hauts : la charpente du toit de la forge et
   du comptoir, le ciel de la grand-rue, le plafond de la tanière. Même largeur et mêmes coordonnées que piece.js (le haut
   de la pièce est à −UP) ; l'image monte de HAUT pixels et recouvre la pièce de BORD pixels, le temps de cacher le raccord. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, Surf, xf, spline, rng, noise, hash2, lerp } = RIG, { W, UP, FIRE, HEURES, DEHORS, WARM } = RIG.ROOM, PI = Math.PI;
  const HAUT = 176, BORD = 16, H = HAUT + BORD, SEUIL = -UP, CIME = -UP - HAUT;
  const VEINE = (a, b, c, d) => { const l = Math.hypot(c - a, d - b) || 1, ux = (c - a) / l, uy = (d - b) / l; return { tex: (x, y) => (noise((x * ux + y * uy) * .09, (y * ux - x * uy) * .8) - .5) * .4 }; }; // le fil du bois suit la poutre
  const box = (P, x, y, w, h, m, o, b = 1.6) => P.begin().poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], { bevel: b, curve: (o && o.curve) || 0 }).commit(m, o);
  /* une poutre de (a, b) à (c, d), épaisse de e */
  const poutre = (P, a, b, c, d, e, o) => { const l = Math.hypot(c - a, d - b) || 1, nx = -(d - b) / l * e / 2, ny = (c - a) / l * e / 2; P.begin().poly([[a + nx, b + ny], [c + nx, d + ny], [c - nx, d - ny], [a - nx, b - ny]], { bevel: 2.4, curve: .2 }).commit('wood', Object.assign({ shadow: [1, 3, .26] }, VEINE(a, b, c, d), o)); };
  const cheville = (P, x, y) => { P.dot(x, y, 'iron', .9); P.dot(x + 1, y + 1, 'iron', .3); };

  /* le pignon : un mur de pierre, la ferme de bois, le dessous du toit. F : le faîte ; pente en pixels par pixel */
  const F = { x: 130, y: CIME + 26, k: 1.02 }, toit = (x) => F.y + Math.abs(x - F.x) * F.k;
  function pignon(P, r) {
    box(P, 0, CIME, W, SEUIL - CIME + 2, 'stone', { bias: -.42, edge: 0 }, 0);
    for (let y = CIME, k = 0; y < SEUIL; k++) { const h = 9 + r() * 2.6; for (let x = -r() * 14 - (k & 1) * 8; x < W;) { const w = 12 + r() * 12, q = r(); if (y + h > toit(x + w / 2) - 12) P.begin().poly([[x + 1.4, y + 1], [x + w - 1.6, y + 1], [x + w - .6, y + 2.4], [x + w - .6, y + h - 1.8], [x + w - 1.8, y + h - .7], [x + 1.4, y + h - .7], [x + .6, y + h - 2], [x + .6, y + 2.2]], { bevel: 2.4 }).commit(q < .07 ? 'brick' : 'stone', { edge: 0, bias: (r() - .5) * .16 - .1, tex: (a, c) => (noise(a * .6, c * .6) - .5) * .16 }); x += w; } y += h; }
    // la cheminée traverse le toit
    P.begin().poly([[FIRE.x - 22, CIME], [FIRE.x + 22, CIME], [FIRE.x + 22, SEUIL + 2], [FIRE.x - 22, SEUIL + 2]], { bevel: 5, curve: .5 }).commit('brick', { bias: -.08, tex: (x, y) => { const c = Math.floor(y / 4.4), u = ((x + (c & 1) * 5) % 10 + 10) % 10, v = ((y % 4.4) + 4.4) % 4.4; return (u < 1.1 || v < 1.1 ? -.2 : 0) + (hash2(Math.floor((x + (c & 1) * 5) / 10), c) - .5) * .2; }, shadow: [-3, 2, .26] });
    // l'œil-de-bœuf du pignon, sur le dehors
    const X = 96, Y = SEUIL - 46; P.begin().ball(X, Y, 12.6, 12.6).commit('stone', { bias: .02, shadow: [1, 2, .26] }); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; P.line(X + Math.cos(a) * 9, Y + Math.sin(a) * 9, X + Math.cos(a) * 13, Y + Math.sin(a) * 13, null, -.22); } P.begin().ball(X, Y, 9, 9).commit('nuit', { glow: .1, edge: 1 }); P.begin().limb(X, Y - 9, .7, X, Y + 9, .7).limb(X - 9, Y, .7, X + 9, Y, .7).commit('iron', { bias: -.1, edge: 1 });
  }
  function ferme(P, r) {
    const bas = SEUIL + 3; // le dessous du toit : des voliges qui descendent vers nous, avec leurs chevrons
    for (const s of [-1, 1]) {
      const bord = s < 0 ? -4 : W + 4; P.begin().poly([[F.x, F.y], [bord, toit(bord)], [bord, CIME - 4], [F.x, CIME - 4]], { bevel: 0, flat: [s * .3, .5] }).commit('wood', { bias: -.42, edge: 0, tex: (x, y) => { const u = (((y - toit(x)) % 9) + 9) % 9; return (u < 1.2 ? -.2 : 0) + (noise(x * .09, y * .5) - .5) * .26; } });
      for (const d of [34, 74, 114]) { const x = F.x + s * d; P.begin().poly([[x - 3, toit(x - 3 * s) - 3], [x + 3, toit(x + 3 * s) - 3], [x + 3 + s * 9, CIME - 4], [x - 3 + s * 9, CIME - 4]], { bevel: 1.6 }).commit('wood', { bias: -.3, shadow: [2, 1, .2] }); }
    }
    // la ferme : entrait retroussé, contrefiches, poinçon, puis les deux arbalétriers par-dessus
    const e = SEUIL - 78, demi = (e - F.y) / F.k; poutre(P, F.x - demi, e, F.x + demi, e, 9, { bias: -.08 }); for (const s of [-1, 1]) poutre(P, F.x + s * 5, e + 4, F.x + s * (demi + 26), toit(F.x + s * (demi + 26)) + 2, 5.6, { bias: -.14 });
    poutre(P, F.x, F.y, F.x, bas - 4, 9, { bias: -.1, shadow: [3, 1, .24] }); for (const s of [-1, 1]) { poutre(P, F.x, F.y + 3, F.x + s * 140, toit(F.x + s * 140) + 3, 12, { bias: -.02, shadow: [-s * 2, 4, .32] }); poutre(P, F.x + s * 4, bas - 30, F.x + s * 34, bas - 2, 6, { bias: -.12 }); }
    for (const [x, y] of [[F.x, F.y + 9], [F.x - demi + 6, e], [F.x + demi - 7, e], [F.x, e], [F.x - 2, bas - 26], [F.x + 2, bas - 22]]) cheville(P, x, y); for (const s of [-1, 1]) for (const d of [40, 92]) { const x = F.x + s * d; box(P, x - 4, toit(x) - 8, 9, 8, 'wood', { bias: .02, shadow: [0, 2, .24] }, 2); P.line(x - 2, toit(x) - 5, x + 2, toit(x) - 5, null, -.2); } // bouts des pannes
    // un palan oublié, sa corde et son crochet ; une ferrure
    const px = 154, py = e + 5; P.begin().limb(px, py, .8, px, py + 9, .8).commit('iron'); P.begin().ball(px, py + 12, 4.4, 4.4).commit('wood', { bias: .1, edge: 1 }); P.dot(px, py + 12, 'iron', .9); for (let y = py + 15; y < SEUIL - 14; y++) { P.dot(px - 3, y, 'leather', y % 3 ? .62 : .4); if (y < SEUIL - 34) P.dot(px + 3 + (y > SEUIL - 48 ? Math.round((y - SEUIL + 48) * .2) : 0), y, 'leather', y % 3 ? .5 : .3); } P.begin(1).limb(px - 3, SEUIL - 14, 1.2, px - 3, SEUIL - 10, 1.2).limb(px - 3, SEUIL - 10, 1.2, px, SEUIL - 7, 1.1).limb(px, SEUIL - 7, 1.1, px + 2, SEUIL - 10, .9).commit('iron', { edge: 1 });
    // des herbes à sécher, une toile, et quelqu'un qui dort là depuis des années
    for (const [x, h, m, b] of [[52, 13, 'm3', -.3], [60, 16, 'leather', -.02], [68, 12, 'm3', -.36]]) { const y = SEUIL - 1; P.line(x, y - h - 12, x, y - h, 'leather', .5); P.begin().poly(spline([[x - 1, y - h - 2], [x + 1, y - h - 2], [x + 3.4, y - h * .3], [x + 1.6, y - 2], [x - 1.8, y - 2], [x - 3.4, y - h * .3]], true, 3), { bevel: 2 }).commit(m, { bias: b, tex: (a, c) => (hash2(a | 0, (c / 2) | 0) - .5) * .5 }); } P.begin().limb(44, SEUIL - 29, 1.1, 76, SEUIL - 27, 1.1).commit('wood', { bias: -.04, shadow: [0, 2, .2] });
    for (let i = 0; i < 4; i++) { const a = PI * (.12 + i * .13), x0 = F.x + 5, y0 = e + 5; P.line(x0, y0, x0 + Math.cos(a) * 17, y0 + Math.sin(a) * 17, 'dalle', .46); if (i < 3) for (const q of [6, 10, 14]) P.line(x0 + Math.cos(a) * q, y0 + Math.sin(a) * q, x0 + Math.cos(a + PI * .13) * q, y0 + Math.sin(a + PI * .13) * q, 'dalle', .42); }
    chouette(P, F.x - 30, e - 4.6);
    P.begin().poly([[-4, SEUIL - 3], [W + 4, SEUIL - 3], [W + 4, SEUIL + 11], [-4, SEUIL + 11]], { bevel: 2.4, curve: .2 }).commit('wood', Object.assign({ bias: -.06, shadow: [0, 3, .22] }, VEINE(0, 0, 1, 0))); for (let x = 18; x < W; x += 52) cheville(P, x, SEUIL + 3);
  }
  function chouette(P, x, y) { // posée sur l'entrait, un œil entrouvert
    P.begin(1).ball(x, y - 6, 5, 6.6).commit('leather', { bias: -.06, shadow: [2, 1, .26], tex: (a, b) => (((a | 0) + (b | 0)) & 1 ? .08 : -.08) }); P.begin(1).ball(x, y - 12.4, 4.8, 4.2).commit('leather', { bias: .02 }); P.begin().ball(x - 1.8, y - 12.4, 1.9, 2.1).ball(x + 1.8, y - 12.4, 1.9, 2.1).commit('leather', { bias: .16 });
    P.dot(x - 2, y - 13, 'g5', .95); P.dot(x - 1, y - 13, 'g5', .7); P.line(x + 1, y - 13, x + 2, y - 13, 'ink', .2); P.dot(x, y - 11, 'gold', .8); P.dot(x - 4, y - 17, 'leather', .4); P.dot(x + 4, y - 17, 'leather', .4); P.dot(x - 1.6, y, 'gold', .5); P.dot(x + 1.6, y, 'gold', .5);
  }

  /* le plafond de la tanière : les mêmes blocs, les mêmes racines (même tirage que piece.js), et une dalle qui dépasse */
  function voute(P) {
    const r = rng(41), R = []; for (let i = 0; i < 450; i++) r(); for (let i = 0; i < 11; i++) { let x = 70 + i * 18 + r() * 9, y = -UP; const w = 2.4 + r() * 3.4, l = 60 + r() * 86 + (i > 7 ? 40 : 0), pts = [[x, y]]; while (y < -UP + l) { y += 11; x += (r() - .5) * 11; pts.push([x, y]); } R.push([pts, w]); }
    const q = rng(97); box(P, 0, CIME, W, SEUIL - CIME + 2, 'dalle', { bias: -.36, edge: 0 }, 0); for (let i = 0; i < 84; i++) { const x = q() * W, y = lerp(SEUIL + BORD, CIME, q()), g = 8 + q() * 15; P.begin().poly(spline([[x - g, y], [x - g * .5, y - g * .6], [x + g * .5, y - g * .5], [x + g, y + 1], [x + g * .4, y + g * .6], [x - g * .5, y + g * .5]], true, 3), { bevel: 4 }).commit('dalle', { edge: q() < .4 ? 1 : 0, bias: (q() - .5) * .16 - .12 - (SEUIL - y) / HAUT * .16, tex: (a, b) => (noise(a * .3, b * .3) - .5) * .24 }); }
    for (const [pts, w] of R) { const n = pts.length; let [x, y] = pts[0], e = w + .5; P.begin(1.4); for (let k = 1; k < 4 && k < n; k++) P.limb(pts[k - 1][0], pts[k - 1][1], w * (1 - (k - 1) / n) + .5, pts[k][0], pts[k][1], w * (1 - k / n) + .5); while (y > CIME) { const X = x + (q() - .5) * 9, E = Math.min(9, e + .16 + q() * .2); P.limb(X, y - 11, E, x, y, e); x = X; y -= 11; e = E; } P.commit('wood', { bias: -.15, shadow: [3, 2, .3], tex: (a, b) => (noise(a * .8, b * .1) - .5) * .5 }); }
  }

  /* nom : forge, comptoir, taniere ou rue ; heure : celle de la forge ; gel : la forge éteinte */
  RIG.JOBS.cime = (nom, heure = 'soir', gel = 0) => {
    const px = new Uint32Array(W * H);
    if (nom === 'rue') { // le ciel du soir continue, les étoiles s'allument, des oiseaux rentrent
      const s = new Surf(W, HAUT, false); s.gradient(0, HAUT, ['#0a0820', '#130e30', '#1f1642', '#2c2052', DEHORS.soir.ciel[0]]); for (let i = 0; i < 70; i++) { const y = Math.pow(hash2(i, 8), 1.5) * HAUT * .9, x = hash2(i, 6) * W; s.set(x, y, hash2(i, 2) < .24 ? '#fff0d0' : y < HAUT * .5 ? '#8f86d0' : '#6a5ca8'); if (hash2(i, 9) < .08) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s.set(x + a, y + b, '#7468b8'); }
      const M = [184, 54]; s.disc(M[0], M[1], 13, '#241a4a').disc(M[0], M[1], 9, '#f2dcb0').disc(M[0] - 1, M[1] - 1, 7.4, '#fff6d8').disc(M[0] + 5, M[1] - 2, 8.4, '#1a1238'); // un croissant
      for (const [x, y, l, c] of [[40, 96, 46, '#4a2f66'], [58, 99, 30, '#5e3a74'], [196, 122, 52, '#5a3770'], [214, 126, 30, '#7a4478'], [104, 146, 40, '#6a3c72'], [16, 150, 34, '#7a4478']]) for (let k = -l; k < l; k++) { const e = Math.round((1 - (k / l) * (k / l)) * 2.6 * (.6 + noise(k * .12, y))); for (let j = 0; j < e; j++) s.set(x + k, y - j, c); }
      for (const [x, y] of [[92, 70], [101, 64], [110, 69], [84, 78], [120, 77]]) { s.set(x - 2, y - 1, '#0a0818'); s.set(x - 1, y, '#0a0818'); s.set(x, y + 1, '#0a0818'); s.set(x + 1, y, '#0a0818'); s.set(x + 2, y - 1, '#0a0818'); } px.set(s.px); return { w: W, h: H, px };
    }
    const P = new Pen(W, H, 0, -CIME), r = rng(nom === 'comptoir' ? 63 : 58), n = RIG.BY.nuit.id; P.light(-.55, -.6, .58); let L, amb, tint, ciel;
    if (nom === 'taniere') { voute(P); amb = -.3; tint = [.62, .8, 1]; L = [[56, SEUIL + 40, 30, 110, [120, 190, 255], .8]]; }
    else { pignon(P, r); ferme(P, r); const D = HEURES[nom === 'comptoir' ? 'jour' : heure] || HEURES.nuit; ciel = (DEHORS[nom === 'comptoir' ? 'jour' : heure] || DEHORS.nuit).ciel; amb = D.amb - .1; tint = gel ? D.tint.map((v, i) => v * [.86, .96, 1.04][i]) : D.tint; L = [[100, SEUIL - 42, 26, 58, D.c, D.i * .9], [FIRE.x - 40, SEUIL + 30, 34, 84, gel ? D.c : WARM, gel ? .2 : .5]]; }
    P.finish({ outline: false, clean: true }); const g = P.frame(); RIG.draw(px, W, H, g, 0, -CIME, { lights: L.map(([x, y, z, R, c, i]) => ({ x, y: y - CIME, z, r: R, c, i, gain: .34 })), amb, tint });
    if (ciel) { const s = new Surf(W, H, false); s.gradient(HAUT - 60, HAUT - 34, ciel); for (let i = 0; i < 9; i++) s.set(88 + hash2(i, 3) * 17, HAUT - 55 + hash2(i, 5) * 18, '#e8f4ff'); for (let i = 0; i < px.length; i++) if (g.mat[i] === n) px[i] = s.px[i]; }
    // plus on monte, plus la lumière se perd : l'assombrissement tombe par paliers tramés
    for (let y = 0; y < HAUT; y++) for (let x = 0; x < W; x++) { const i = y * W + x, v = px[i]; if (!v || g.mat[i] === n) continue; const k = 1 - Math.floor((1 - y / HAUT) * 7 + RIG.bayer(x, y) - .5) / 7 * .62; px[i] = ((v >>> 24) << 24 | Math.round((v >> 16 & 255) * k) << 16 | Math.round((v >> 8 & 255) * k) << 8 | Math.round((v & 255) * k)) >>> 0; }
    if (nom === 'taniere') for (let y = HAUT + 1; y < H; y++) for (let x = 0; x < W; x++) if (RIG.bayer(x, y) < (y - HAUT) / (BORD + 1)) px[y * W + x] = 0; // pas de ligne nette : la roche se fond en trame dans celle de la pièce
    return { w: W, h: H, px };
  };
  RIG.CIME = { HAUT, BORD };
});
