/* armes-emblemes.js : les vingt-cinq armes emblématiques (src/data/emblemes.js), dessinées une par une. Aucune ne ressemble à une autre, aucune ne ressemble à ce qui sort de la forge.
   Repère d'armes.js : origine = la main, +x = vers la pointe. RIG.EMBLEMES[id] = { L, two, fam, lueur, L2 (la seconde lame d'une paire), f(P, gros, t, seconde, ph, o) } :
     gros : on voit les détails fins ; t : le métal dont elle est faite (son fil, sa virole) ; seconde : 1 pour l'autre main ; ph : 0 à 1, ce qui bouge ; o.court : une hampe raccourcie, pour les icônes.
   Une tenue qui porte emb (un id) passe par ici : RIG.armer, RIG.ficheArme et RIG.formeDe sont enveloppées à la fin du fichier.
   Tâches : iconeEmbleme(id, taille, { vide, t }) et apparatEmbleme(id, L, H, i, { t }), douze images qui bouclent. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, METAL, SOFTMETAL, METALS, GLOWS, xf, mul, ap, clamp, lerp, hash2, noise, Pen, spline, GRAIN, QUOI, NOLINE, EMIT, LINE } = RIG, { sin, cos, min, max, abs, floor, round, hypot, atan2, PI } = Math, TAU = PI * 2;
  const UP = [-.25, -.62], DOWN = [.2, .75];

  /* ================= MATIÈRES ================= */
  mat('emJade', '#04241c', ['#0a4436', '#157052', '#2ba06e', '#6cd494', '#c4f7c4', '#ffffff'], { curve: METAL });
  mat('emBleu', '#080c38', ['#121c68', '#24409e', '#4474cc', '#86b2ee', '#d0e8ff', '#ffffff'], { curve: METAL });
  mat('emSang', '#0c020a', ['#160510', '#2c081a', '#500c28', '#8c1a3c', '#dc4866', '#ffc4cc'], { curve: METAL });
  mat('emBlanc', '#33263c', ['#655a78', '#9a90a8', '#ccc4cc', '#efe6dc', '#fffaf0', '#ffffff'], { curve: METAL });
  mat('emAbysse', '#04182c', ['#0a3450', '#125c78', '#1f8a9c', '#5cc4c0', '#baf2de', '#ffffff'], { curve: METAL });
  mat('emLapis', '#060a30', ['#0d1858', '#1a2e92', '#2f52c8', '#5a86ec', '#b0ccfc'], { amb: .16, dif: .62, spec: .5, pow: 12 });
  mat('emLaque', '#2a040a', ['#560a14', '#8c1420', '#c2262a', '#e8583c', '#ffa878'], { amb: .16, dif: .62, spec: .5, pow: 12 });
  mat('emBasalte', '#0a0508', ['#18101a', '#2c1e28', '#463238', '#6a4c4a', '#9a7466', '#caa48a'], { amb: .16, dif: .66 });
  mat('emOlivier', '#2a1410', ['#4a2a1c', '#7a4e2c', '#a87840', '#d0a45c', '#f0d08c', '#fff0c0'], { amb: .16, dif: .66 });
  mat('emTourbe', '#0c0a10', ['#1c161c', '#32262a', '#4e3a36', '#725646', '#9c7e5e', '#c8ac84'], { amb: .16, dif: .66 });
  mat('emOs', '#2e1c26', ['#5e4048', '#927068', '#c4a68e', '#e6d2b0', '#faf2d8', '#ffffff'], { amb: .22, dif: .62, spec: .16, pow: 10 });
  mat('emEcaille', '#04201a', ['#0a3a2a', '#14603a', '#2a8c48', '#5cbc58', '#b0e878', '#f0ffc0'], { amb: .16, dif: .6, spec: .4, pow: 12 });
  mat('emCorail', '#4a0e1c', ['#8a2030', '#cc4448', '#f47c6c', '#ffb8a0', '#ffeadc'], { amb: .24, dif: .6, spec: .16, pow: 10 });
  mat('emGlace', '#0e3466', ['#2464a4', '#4498d4', '#7cc8f0', '#b8ecfc', '#eafdff', '#ffffff'], { curve: SOFTMETAL });
  mat('emPlume', '#4a3038', ['#8c6a68', '#c4a48c', '#ecd6ae', '#fff2d4', '#ffffff'], { amb: .3, dif: .56 });
  mat('emRoussi', '#2a0a08', ['#501410', '#8e2c14', '#d0561c', '#f8943c', '#ffd484', '#fff8dc'], { amb: .24, dif: .58 });
  mat('emCriniere', '#2e1208', ['#5c2a0e', '#965018', '#cc8026', '#f0b048', '#ffdf8c'], { amb: .2, dif: .62 });
  mat('emFeuille', '#0a2018', ['#12402c', '#1c6440', '#35924c', '#68bd56', '#aade72', '#ecfaba'], { amb: .24, dif: .6 });
  /* les lueurs : une par teinte de src/data/emblemes.js */
  const LU = { feuVert: 'emV', feuRose: 'emR', feuBleu: 'emB', feuOr: 'emO', feuGlace: 'emG', feuViolet: 'emU', braise: 'emF', lune: 'emL' };
  mat('emV', '#0a4420', ['#107a30', '#20b048', '#58dc60', '#a0f888', '#dcffc0', '#ffffff'], { emit: true });
  mat('emR', '#6a0c50', ['#a81878', '#dc3c9c', '#f874bc', '#ffacd8', '#ffdcec', '#ffffff'], { emit: true });
  mat('emB', '#14207c', ['#2038c0', '#2c70ec', '#48acfc', '#88dcff', '#ccf8ff', '#ffffff'], { emit: true });
  mat('emO', '#6a3a08', ['#a86410', '#dc9420', '#fac440', '#ffe480', '#fff8c8', '#ffffff'], { emit: true });
  mat('emG', '#0c4c74', ['#1480a8', '#28b8d0', '#60e4e4', '#a8fcf0', '#e0fffa', '#ffffff'], { emit: true });
  mat('emU', '#30107c', ['#5020b8', '#7c40e4', '#a878fa', '#d0b0ff', '#ecdcff', '#ffffff'], { emit: true });
  mat('emF', '#5a1008', ['#a81c08', '#e04410', '#fa7c1c', '#ffb43c', '#ffe07c', '#ffffe0'], { emit: true });
  mat('emL', '#3a3c70', ['#6468a8', '#989cd8', '#c4c8f4', '#e4e8ff', '#f8faff', '#ffffff'], { emit: true });

  /* ce que chaque matière a dans le grain, à grande échelle */
  const pas = (v, n) => ((v % n) + n) % n;
  Object.assign(GRAIN, {
    emPoli: (u, v) => { const d = pas(u + v * .9 + noise(u * .08, 3) * 6, 11); return (d < 1.5 ? .15 : d < 2.1 ? .02 : d > 8.6 && d < 9.4 ? .08 : 0) + (noise(u * .3 + 2, v * 1.6) - .5) * .06; }, // l'acier poli : des reflets en biais
    emMartele: (u, v) => { const a = floor(v * .62), x = pas(u * .5 + (a & 1) * .5, 1) - .5, y = pas(v * .62, 1) - .5, r = hypot(x, y); return r < .4 ? (x + y) * .34 : .07; }, // les coups de marteau restent visibles
    emOnde: (u, v) => { const q = pas(v * 1.2 + sin(u * .8) * .8 + noise(u * .16, 2) * 2, 1.7); return q < .5 ? -.16 : q < .8 ? .1 : 0; }, // l'eau qui court
    emHexa: (u, v) => { const a = floor(v * .7 + .5), x = pas(u * .42 + (a & 1) * .5, 1) - .5, y = pas(v * .7 + .5, 1) - .5; return abs(x) > .4 || abs(y) > .38 ? .2 : -.04; }, // l'écaille de tortue
    emNoueux: (u, v) => (noise(u * .16, v * 1.7 + 4) - .5) * .34 + (hash2(floor(u * .7), floor(v * .9)) > .95 ? -.16 : 0),
  });
  Object.assign(QUOI, { emJade: 'emPoli', emBleu: 'emPoli', emSang: 'emPoli', emBlanc: 'emPoli', emAbysse: 'emPoli', emBasalte: 'pierre', emOlivier: 'emNoueux', emTourbe: 'emNoueux', emOs: 'pierre', emEcaille: 'ecaille', emPlume: 'plume', emRoussi: 'plume', emCriniere: 'poil', emGlace: 'emPoli', emLapis: 'pierre' });

  /* ================= OUTILS ================= */
  function lisse(A, n = 4) { // Catmull-Rom sur toutes les colonnes : [x, y, demi-largeur, …]
    if (!n) return A; const R = [], g = (i) => A[clamp(i, 0, A.length - 1)];
    for (let i = 0; i < A.length - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < n; j++) { const t = j / n, u = t * t, v = u * t; R.push(b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v))); } }
    R.push(A[A.length - 1].slice()); return R;
  }
  /* les bords d'une ligne épaisse : [x, y, demi-largeur du haut, demi-largeur du bas] → { h, m, b } ; e : retrait vers l'intérieur */
  function bords(A, e = 0) {
    const h = [], m = [], b = [];
    A.forEach(([x, y, w, w2 = w], i) => { const p = A[max(0, i - 1)], q = A[min(A.length - 1, i + 1)], l = hypot(q[0] - p[0], q[1] - p[1]) || 1, a = -(q[1] - p[1]) / l, c = (q[0] - p[0]) / l, H = max(0, w - e), B = max(0, w2 - e); h.push([x - a * H, y - c * H]); m.push([x, y]); b.push([x + a * B, y + c * B]); });
    return { h, m, b };
  }
  const env = (a) => a.slice().reverse(), miroir = (f) => { f(-1); f(1); };
  const po = (P, m, pts, o = {}) => P.begin().poly(o.vif ? pts : spline(pts, true, 3), { bevel: o.b == null ? 1.3 : o.b, curve: o.c || 0, flat: o.flat }).commit(m, o);
  const ligne = (P, m, A, o = {}) => { const B = bords(lisse(A, o.n)); return P.begin().poly(B.h.concat(env(B.b)), { bevel: o.b == null ? 1.6 : o.b, curve: o.c || 0 }).commit(m, o); }; // un corps courbe, bombé
  const boule = (P, m, x, y, rx, ry = rx, a = 0, o) => P.begin().ball(x, y, rx, ry, a).commit(m, o);
  /* un trait d'une épaisseur donnée : un pixel de loin, une vraie nervure de près */
  function fil(P, pts, m, t = .8, w = .5) { if (P.echelle() * w < 1.25) return P.path(pts, m, t); P.begin(); for (let i = 1; i < pts.length; i++) P.limb(pts[i - 1][0], pts[i - 1][1], w / 2, pts[i][0], pts[i][1], w / 2); P.commit(m, { edge: 0, ton: t, grain: false }); return P; }
  /* une veine qui brille : large et sourde, puis fine et claire */
  function veine(P, A, g, o = {}) { const L = lisse(A, o.n), B = bords(L); P.begin().poly(B.h.concat(env(B.b)), { bevel: 0 }).commit(g, { edge: o.edge || 0, glow: o.t || .36 }); fil(P, L, g, .84, max(.4, A[1][2] * .8)); }
  /* une lame droite à quatre pans : deux plats, deux tranchants ; le tranchant du bas est du métal de la forge */
  function epee(P, m, A, t, o = {}) {
    const L = lisse(A, o.n == null ? 4 : o.n), B = bords(L), k = P.echelle(), g = o.grain || 'emPoli';
    P.begin().poly(B.h.concat(env(B.m)), { flat: UP }).commit(m, { bias: o.bias || 0, grain: g }); P.begin().poly(B.m.concat(env(B.b)), { flat: DOWN }).commit(m, { edge: 0, bias: o.bias || 0, grain: g });
    const e = o.fil == null ? .9 : o.fil; if (!e) return L;
    if (k > 1.25) { const C = bords(L, e); P.begin().poly(B.h.concat(env(C.h)), { flat: UP }).commit(m, { edge: 0, bias: (o.bias || 0) + .2, grain: false }); P.begin().poly(C.b.concat(env(B.b)), { flat: DOWN }).commit(METALS[t], { edge: 0, bias: .3, grain: false }); if (k > 1.8) { fil(P, C.h, m, .22, .3); fil(P, C.b, m, .16, .3); } }
    else { const C = bords(L, .55); P.path(C.h, m, .82); P.path(C.b, METALS[t], .72); }
    return L;
  }
  const virole = (P, x, h, t, w = .9) => { P.begin().poly([[x - w, -h], [x + w, -h], [x + w, h], [x - w, h]], { bevel: .8, curve: .3 }).commit(METALS[t], { bias: .06 }); if (P.echelle() > 1.8) { fil(P, [[x, -h + .5], [x, h - .5]], t > 2 ? GLOWS[t] : METALS[t], .9, .35); } }; // ce qui dit le métal
  function manche(P, a, b, r, m = 'leather', filet) { // une poignée tressée
    P.begin().limb(a, 0, r, b, 0, r).commit(m, { grain: false }); const k = P.echelle(), n = k > 1.4 ? 1.35 : 2; for (let x = a + .4; x < b; x += n) { fil(P, [[x, -r + .2], [x + 1, r - .2]], m, .2, .35); if (k > 1.4) fil(P, [[x + .55, -r + .3], [x + 1.5, r - .3]], filet || m, filet ? .75 : .62, .3); }
  }
  const reflet = (P, x, y, r, n = .98) => { const s = P.echelle(), p = ap(P.T, x, y), q = max(1, round(r * s * .34)); const X = floor(p[0] - r * s * .34), Y = floor(p[1] - r * s * .4); for (let i = 0; i < q; i++) for (let j = 0; j < max(1, q - i); j++) P._dot(X + i, Y + j, 'eyewhite', n); };
  function gemme(P, x, y, r, j, serti = 'gold', o = {}) { boule(P, serti, x, y, r + (o.s || .8), (o.ry || r) + (o.s || .8)); boule(P, j, x, y, r, o.ry || r, 0, { edge: 1 }); if (P.echelle() * r > 1.6) reflet(P, x, y, r); }
  const dans = (P, x, y, a, k, f) => { const T = P.T; P.T = mul(T, xf(x, y, a, k)); f(); P.T = T; }; // un morceau à part, dans son petit repère
  /* un œil : l'iris brille, la pupille est une fente dans le sens de l'arme */
  function oeil(P, x, y, r, g, a = 0, serti = 'gold') { boule(P, serti, x, y, r + .9, r * .8 + .9, a); boule(P, g, x, y, r, r * .78, a, { edge: 1, glow: .5 }); if (P.echelle() * r > 1.8) { boule(P, g, x, y, r * .6, r * .5, a, { edge: 0, glow: .82 }); } fil(P, [[x - cos(a) * r * .7, y - sin(a) * r * .7], [x + cos(a) * r * .7, y + sin(a) * r * .7]], 'ink', .05, r * .36); }
  /* un pixel de lumière, sans contour : étincelles, vent, gouttes */
  function grain1(P, x, y, m, t) { const p = ap(P.T, x, y), X = floor(p[0]), Y = floor(p[1]); if (X < 0 || Y < 0 || X >= P.w || Y >= P.h) return; const i = Y * P.w + X, libre = !P.mat[i] || (P.flag[i] & NOLINE); P._dot(X, Y, m, t); if (libre) P.flag[i] |= NOLINE; }
  function trace(P, pts, m, t, w = .5, queue = 1) { // un trait de lumière libre : vent, éclair ; il s'amincit vers la fin
    const k = P.echelle(); for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [c, d] = pts[i], n = max(1, Math.ceil(hypot(c - a, d - b) * k * 1.3)), u = i / pts.length, W = max(1, round(w * k * (queue ? sin(u * PI) : 1))); for (let j = 0; j < n; j++) { const x = lerp(a, c, j / n), y = lerp(b, d, j / n); for (let q = 0; q < W; q++) grain1(P, x, y + (q - (W - 1) / 2) / k, m, typeof t === 'function' ? t(u) : t); } }
  }
  /* trois éclats courent le long de l'arme, chacun à son heure */
  function scintille(P, A, g, ph, n = 3) {
    if (ph == null) return; const L = lisse(A, 3), T = P.T; for (let j = 0; j < n; j++) { const u = pas(ph + j / n, 1), v = sin(u * PI), q = L[min(L.length - 1, floor(pas(j * .37 + .16 + u * .3, 1) * L.length))], d = (j & 1 ? 1 : -1) * (q[2] || 0) * .62, p = ap(T, q[0], q[1] + d), X = floor(p[0]), Y = floor(p[1]); if (v < .3) continue;
      const met = (i, k, t) => { const x = X + i, y = Y + k; if (x < 0 || y < 0 || x >= P.w || y >= P.h) return; const z = y * P.w + x, l = !P.mat[z] || (P.flag[z] & NOLINE); P._dot(x, y, g, t); if (l) P.flag[z] |= NOLINE; }; met(0, 0, .99); if (v > .6) for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) met(i, k, .7); if (v > .85 && P.echelle() > 1.4) for (const [i, k] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) met(i, k, .5); }
  }
  /* des signes gravés, tournés avec l'arme. mot : une lettre par signe */
  const SIGNES = { f: [[0, 1, 0, -1], [0, -.7, .7, -1], [0, -.1, .7, -.4]], u: [[-.5, 1, -.5, -1], [-.5, -1, .5, -.4], [.5, -.4, .5, 1]], t: [[0, 1, 0, -1], [-.6, -.4, 0, -1], [.6, -.4, 0, -1]], r: [[-.4, 1, -.4, -1], [-.4, -1, .5, -.5], [.5, -.5, -.4, 0], [-.4, 0, .5, 1]], h: [[-.5, 1, -.5, -1], [.5, 1, .5, -1], [-.5, -.3, .5, .3]], s: [[.5, -1, -.4, -.3], [-.4, -.3, .4, .3], [.4, .3, -.5, 1]], d: [[0, -1, .6, 0], [.6, 0, 0, 1], [0, 1, -.6, 0], [-.6, 0, 0, -1]], o: [[0, -1, .6, -.2], [.6, -.2, -.5, 1], [0, -1, -.6, -.2], [-.6, -.2, .5, 1]], m: [[-.6, 1, -.6, -1], [.6, 1, .6, -1], [-.6, -1, .6, 0], [.6, -1, -.6, 0]], i: [[0, 1, 0, -1]], x: [[-.6, -.8, .6, .8], [.6, -.8, -.6, .8]] };
  function graver(P, mot, x0, x1, y, h, g, t = .8) { const n = mot.length, k = P.echelle(); for (let i = 0; i < n; i++) { const x = lerp(x0, x1, n > 1 ? i / (n - 1) : .5), Y = typeof y === 'function' ? y(x) : y; if (k * h < 1.5) { if (!(i & 1) || k > .8) P.dot(x, Y, g, t); continue; } for (const [a, b, c, d] of SIGNES[mot[i]] || SIGNES.i) fil(P, [[x + b * h, Y - a * h], [x + d * h, Y - c * h]], g, t, .38); } }
  /* un éventail de plumes : de l'angle a0 à l'angle a1, de la longueur l0 à l1 */
  function plumes(P, m, x, y, n, a0, a1, l0, l1, w, o = {}) { for (let i = n - 1; i >= 0; i--) { const u = n > 1 ? i / (n - 1) : 0, a = lerp(a0, a1, u), l = lerp(l0, l1, u), X = x + (o.dx || 0) * u, Y = y + (o.dy || 0) * u; P.begin().lock(X, Y, cos(a) * l, sin(a) * l, w * (1 - u * (o.fin || .2)), (o.k || 0)).commit(m, { edge: i === n - 1 ? 2 : 1, bias: (o.bias || 0) - u * (o.d == null ? .1 : o.d), shadow: [0, 1, .14] }); if (P.echelle() > 1.7) fil(P, [[X + cos(a) * l * .1, Y + sin(a) * l * .1], [X + cos(a) * l * .8, Y + sin(a) * l * .8]], m, .3, .3); } }
  /* un ruban, une cordelette : elle flotte */
  function ruban(P, m, x, y, a, l, w, ph, o = {}) { const C = RIG.chain(x, y, a, l, 7, o.k == null ? .5 : o.k, o.amp || .5, (ph || 0) * TAU + (o.d || 0), 3.4), A = C.map(([X, Y], i) => [X, Y, w * (o.pointe ? 1 - i / 7 * .9 : 1 - i / 7 * .25)]); const L = lisse(A, 2), B = bords(L); P.begin().poly(B.h.concat(env(B.b)), { bevel: w * .8 }).commit(m, { bias: o.bias || 0, edge: o.edge == null ? 2 : o.edge }); return C[7]; }
  const spirale = (x, y, r, tours, a0 = 0, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, a = a0 + u * tours * TAU; return [x + cos(a) * r * (1 - u * .92), y + sin(a) * r * (1 - u * .92)]; });
  const goutte = (P, m, x, y, a, l, w, o) => P.begin().lock(x, y, cos(a) * l, sin(a) * l, w, 0).commit(m, o);
  const cristal = (P, m, x, y, a, l, w, o = {}) => { const c = cos(a), s = sin(a), q = (u, v) => [x + c * u - s * v, y + s * u + c * v]; P.begin().poly([q(0, -w * .7), q(l * .55, -w), q(l, 0), q(0, 0)], { flat: [s * .6 - c * .2, -c * .6 - s * .2] }).commit(m, o); P.begin().poly([q(0, 0), q(l, 0), q(l * .55, w), q(0, w * .7)], { flat: [-s * .6, c * .6] }).commit(m, Object.assign({}, o, { edge: 0 })); };

  const E = (RIG.EMBLEMES = {});
  const arme = (id, fam, L, two, lueur, f, plus) => { E[id] = Object.assign({ id, fam, L, two, lueur: LU[lueur], teinte: lueur, f }, plus); };

  /* ================= LES LAMES ================= */
  arme('harpe', 'lame', 41, 0, 'feuVert', (P, gros, t, s, ph) => { // une grande faucille : l'acier est devenu pierre là où il a croisé le regard ; deux serpents pour garde
    const A = [[4, 0, 2.6, 2.4], [11, -1.4, 3, 2.7], [19, -4.4, 3.7, 3.2], [27, -7, 4.3, 3.8], [34.4, -6.4, 4.5, 4], [39.4, -1.6, 4, 3.6], [40.6, 5, 3, 3], [37.4, 11.4, 1.9, 2], [31.4, 15, .1, .1]], L = lisse(A, 5), B = bords(L), C = bords(L, 1.3);
    const id = P.begin().poly(B.h.concat(env(B.b)), { bevel: 3.6 }).commit('m2', { grain: 'emPoli' });
    P.begin().poly(C.b.concat(env(B.b)), { bevel: .6 }).commit(METALS[t], { edge: 0, bias: .22, grain: false }); // le tranchant est à l'intérieur de la courbe
    veine(P, L.slice(9, -6).map(([x, y], i, a) => [x, y, .75 * sin((i + 1) / (a.length + 1) * PI) + .15]), 'emV', { n: 0 });
    const R = [[3, -4], [15, -7], [13.4, -5], [17, -4.6], [14, -2.6], [15.6, -.6], [12, .4], [13, 3], [3, 4]]; P.begin().poly(R, { bevel: 1.2 }).commit('stone', { only: [id], relief: false, bias: .12 }); // la pierre gagne
    for (const q of [[[13.6, -5.6], [15.4, -4.4], [14, -2.6], [15.4, -.8]], [[8, -3.4], [10, -1.2], [8.4, .6], [9.4, 2.4]]]) fil(P, q, 'emV', .55, .35);
    if (gros) { fil(P, C.h.slice(12), 'm2', .16, .35); graver(P, 'xidi', 24, 33, (x) => -8.4 + abs(x - 30) * .12, .8, 'emV', .5); }
    manche(P, -4, 3, 1.4, 'dark', 'gold'); virole(P, 4.4, 2.8, t);
    miroir((q) => { // deux serpents sortent de la poignée et se dressent
      const S = lisse([[-1, q * .8, 1], [2, q * 3.4, 1.35], [6, q * 5.6, 1.4], [9.4, q * 4.6, 1.3], [11.4, q * 6.6, 1.2]], 4); P.begin(.3); for (let i = 1; i < S.length; i++) P.limb(S[i - 1][0], S[i - 1][1], S[i - 1][2], S[i][0], S[i][1], S[i][2]); P.commit('emEcaille', { shadow: [0, 1, .2] });
      P.begin(.4).ball(12.4, q * 7.2, 2, 1.5, q * .7).ball(14, q * 8.2, 1.2, .9, q * .7).commit('emEcaille', { bias: .08 }); P.dot(12.6, q * 7.2 - .5, 'emO', .9); if (gros) { fil(P, [[14.4, q * 8.4], [16, q * 9], [17, q * 8.6]], 'emR', .5, .3); fil(P, [[13, q * 8.3], [14.8, q * 8.7]], 'ink', .1, .3); }
    });
    oeil(P, 2.2, 0, 1.9, 'emV', PI / 2); gemme(P, -5.4, 0, 1.3, 'j3'); scintille(P, A.slice(3), 'emV', ph);
  });

  arme('kusanagi', 'lame', 44, -6, 'feuVert', (P, gros, t, s, ph) => { // longue, courbe, verte comme l'herbe ; le vent tourne autour
    const c = (x) => -8 * ((x - 4) / 40) ** 2, w = ph == null ? .1 : ph;
    /* le vent : de longues entailles dans l'air, du côté du tranchant, et des brins fauchés qui s'envolent */
    for (const [d, a, b, g, k] of ph == null ? [[6, 14, 41, .62, .9], [9, 22, 43, .42, .8]] : [[6, 16, 42, .62, .9], [9.4, 24, 47, .42, .8], [12.6, 31, 46, .26, .6], [-7, 26, 44, .36, .6]]) { const v = sin((w + d * .1) * TAU) * 1.4, A = []; for (let j = 0; j <= 16; j++) { const x = lerp(a, b, j / 16) + v; A.push([x, c(x) + d * (.55 + .45 * sin(j / 16 * PI))]); } trace(P, A, 'emV', g, k); }
    if (ph != null) for (let i = 0; i < 5; i++) { const u = pas(w + i * .2, 1), x = 14 + i * 7 + u * 5, y = c(x) + (i & 1 ? 7 + u * 5 : -5 - u * 5); trace(P, [[x, y], [x + 1.6, y - 1 + sin(u * 9)]], 'emFeuille', .8 - u * .4, .6, 0); }
    for (const [x, l, a] of [[8, 9.6, -.62], [13.4, 8.8, -.56], [19, 7.6, -.5], [24.6, 6, -.44]]) goutte(P, 'emFeuille', x, c(x) - 1, a, l, 2.4, { bias: .04 }); // des brins le long du dos
    const A = []; for (let i = 0; i <= 9; i++) { const u = i / 9, x = 4 + 40 * u; A.push([x - u * .6, c(x), u > .95 ? .1 : 3 - u * .8, u > .95 ? .1 : 3.1 - u * .6]); } const L = lisse(A, 3), B = bords(L);
    P.begin().poly(B.h.concat(env(B.m)), { flat: UP }).commit('emJade', { grain: 'emPoli', bias: -.26 }); P.begin().poly(B.m.concat(env(B.b)), { flat: DOWN }).commit('emJade', { edge: 0, bias: .06, grain: 'emPoli' });
    const H = L.map(([x, y, , b], i) => [x, y + b * (i > 24 ? .2 : .42 + .22 * sin(i * 1.7))]); P.begin().poly(H.concat(env(B.b)), { flat: DOWN }).commit('emBlanc', { edge: 0, bias: .34, grain: false }); // la trempe ondule
    if (gros) { fil(P, B.m, 'emJade', .95, .35); fil(P, bords(L, .7).h.slice(2, 22), 'emJade', .15, .4); fil(P, B.b, METALS[t], .8, .4); graver(P, 'shio', 9, 21, (x) => c(x) - .9, .6, 'emV', .9); }
    manche(P, -11, 2, 1.4, 'emBlanc', 'emFeuille'); for (let x = -10; x < 1; x += 2.6) P.begin().poly([[x, 0], [x + 1, -.8], [x + 2, 0], [x + 1, .8]], { bevel: .4 }).commit('emFeuille', { edge: 0, bias: -.1 });
    boule(P, 'gold', -11.6, 0, 1.6, 1.9); virole(P, 5, 2.7, t, 1.3);
    P.begin(.3); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.ball(2.8 + cos(a) * .9, sin(a) * 4.6, 1.25, 1.5); } P.commit('gold', { bias: -.04 }); boule(P, 'emEcaille', 2.8, 0, 1.1, 3.6, 0, { edge: 1 }); P.dot(2.9, -5.6, 'emV', .9); P.dot(2.9, 5.2, 'emV', .9); // le serpent à huit têtes, en rond
    const q = ruban(P, 'emLaque', -12.6, 0, PI * .72, 9, .8, w, { k: -.5, pointe: 1 }); ruban(P, 'emLaque', -12.6, 0, PI * .86, 7, .7, w, { k: -.7, d: 1, pointe: 1, bias: -.1 }); void q;
    scintille(P, A.slice(3), 'emV', ph, 2);
  });

  arme('gram', 'lame', 46, -6, 'feuBleu', (P, gros, t, s, ph) => { // brisée, reforgée : les morceaux ne sont pas tout à fait en face, la soudure brille encore
    const M = [ // chaque morceau : [décalage, contour du haut, contour du bas]
      [0, [[4, -4], [12.6, -4.3]], [[14.6, 4.2], [4, 4]]], [-.8, [[13.8, -4.3], [22, -4.1]], [[25.4, 4], [15.8, 4.2]]], [.6, [[23.2, -4.1], [33.6, -3.8]], [[31.4, 3.8], [26.6, 4]]], [-.3, [[34.8, -3.8], [40, -3.3], [46.4, 0]], [[40, 3.3], [32.6, 3.8]]]];
    const F = [[[13.2, -4.8], [15.4, -1.8], [12.8, .4], [15.2, 4.4]], [[22.6, -4.8], [25.4, -1.4], [23.2, .8], [26, 4.2]], [[34.2, -4.4], [31.8, -1], [34.4, .8], [32, 4.2]]];
    for (const q of F) { P.begin(); for (let i = 1; i < q.length; i++) P.limb(q[i - 1][0], q[i - 1][1], 1.1, q[i][0], q[i][1], 1.1); P.commit('emB', { glow: .3 }); }
    M.forEach(([d, h, b], i) => { const mi = [[i ? F[i - 1][1][0] * .5 + F[i - 1][2][0] * .5 + .5 : 4, d], [i < 3 ? F[i][1][0] * .5 + F[i][2][0] * .5 - .5 : 46.4, i < 3 ? d : 0]], H = h.map(([x, y]) => [x, y + d]), D = b.map(([x, y]) => [x, y + d]), k = gros ? .85 : .5;
      P.begin().poly([...H, mi[1], mi[0]], { flat: UP }).commit('emBleu', { grain: 'emPoli', edge: 1, bias: -.2 }); P.begin().poly([mi[0], mi[1], ...D], { flat: DOWN }).commit('emBleu', { edge: 0, grain: 'emPoli', bias: -.04 });
      if (gros) { fil(P, H.map(([x, y]) => [x, y + k * .5]), 'emBleu', .9, .7); fil(P, D.map(([x, y]) => [x, y - k * .4]), METALS[t], .8, .7); } else { P.path(H.map(([x, y]) => [x, y + .4]), 'emBleu', .8); P.path(D.map(([x, y]) => [x, y - .4]), METALS[t], .66); } });
    for (const q of F) fil(P, q, 'emB', .84, .7);
    if (gros) for (const [a, b, y] of [[6.4, 11.6, 0], [17.4, 21.8, -.8], [27, 30.6, .6]]) { P.begin().poly([[a - .8, y - 1.3], [b + .8, y - 1.3], [b + .8, y + 1.3], [a - .8, y + 1.3]], { bevel: .3 }).commit('emBleu', { edge: 0, bias: -.24, grain: false }); graver(P, a < 7 ? 'fut' : a < 18 ? 'hst' : 'rd', a, b, y, .85, 'emB', .8); } else for (const [a, b, y] of [[6, 12, 0], [17, 22, -.8], [27, 31, .6]]) P.line(a, y, b, y, 'emBleu', .12);
    manche(P, -9, 2, 1.45, 'dark', 'gold'); P.begin(.5).ball(-11, 0, 2.2).ball(-10.4, -2.4, 1.6).ball(-10.4, 2.4, 1.6).commit('gold'); if (gros) { boule(P, 'j2', -11, 0, 1, 1, 0, { edge: 1 }); }
    miroir((q) => { // la garde : deux têtes de dragon qui mordent vers la lame
      ligne(P, 'gold', [[2.6, 0, 1.9], [2.4, q * 4, 1.8], [2.8, q * 7.4, 1.7], [5, q * 9.4, 1.8], [7.4, q * 8.8, 1.5]], { b: 1.6 }); po(P, 'gold', [[6, q * 10.6], [10.8, q * 9], [12.4, q * 7.6], [9.6, q * 7.6], [7, q * 7.2], [5.4, q * 8.6]], { b: 1.1, bias: .05 }); goutte(P, 'gold', 5.6, q * 10, PI + q * -.6, 4, 1.6, { bias: -.06 }); P.dot(8.4, q * 9 - .4, 'emB', .95); if (gros) { fil(P, [[8.4, q * 8], [11.6, q * 7.9]], 'ink', .1, .3); fil(P, spirale(2.6, q * 4, 1.3, 1.2, q), 'gold', .1, .3); } });
    virole(P, 4.8, 4, t, 1); boule(P, 'gold', 2.6, 0, 1.9, 2.4); gemme(P, 2.6, 0, 1.1, 'j2', 'gold', { s: .5 }); scintille(P, [[8, 0, 4], [44, 0, 3]], 'emB', ph);
  });

  arme('durandal', 'lame', 43, -6, 'feuOr', (P, gros, t, s, ph) => { // large, droite, massive ; le rocher est resté accroché, en morceaux
    const w = ph == null ? .2 : ph;
    epee(P, 'emBlanc', [[4, 0, 4.6], [8, 0, 4.6], [30, 0, 5.4], [36, 0, 5.6], [40.4, 0, 3.4], [43, 0, .1]], t, { n: 0, fil: 1.1 });
    P.begin().poly([[5, -1.5], [31, -1.3], [34, 0], [31, 1.3], [5, 1.5]], { bevel: .5 }).commit('gold', { edge: 1, bias: .02 }); fil(P, [[6, 0], [32, 0]], 'emO', .8, .7);
    const lys = (x, y, k, m, g) => { P.begin(.2 * k).lock(x - 1 * k, y, 6 * k, 0, 2.6 * k).commit(m, { edge: 1 }); miroir((q) => P.begin().lock(x, y + q * .5 * k, 3.4 * k, q * 2.8 * k, 1.9 * k, q * -1.3 * k).commit(m, { edge: 1 })); P.begin().poly([[x + .3 * k, y - 2.1 * k], [x + 1.4 * k, y - 2.1 * k], [x + 1.4 * k, y + 2.1 * k], [x + .3 * k, y + 2.1 * k]], { bevel: .4 }).commit(m, { edge: 1, bias: .12 }); if (g) P.dot(x + 1, y, g, .95); };
    if (gros) { lys(33, 0, .72, 'gold', 'emO'); graver(P, 'xixixi', 10, 28, -2.9, .5, 'gold', .5); graver(P, 'xixixi', 10, 28, 2.9, .5, 'gold', .4); }
    for (const [x, y, r, d] of [[35, -8, 2.6, 0], [40.6, -6.4, 1.7, 1], [30.4, 8, 2.1, 2], [38, 7.4, 2.7, 3], [27, -8.4, 1.3, 4], [43.6, 4, 1.2, 5]]) { const v = sin((w + d * .17) * TAU) * .5, q = (a, k) => [x + cos(a + d) * r * k, y + v + sin(a + d) * r * k]; P.begin().poly([q(0, 1.1), q(1.1, .9), q(2.2, 1.15), q(3.3, .85), q(4.6, 1.05)], { bevel: r * .7 }).commit('stone', { bias: .1 }); if (r > 2) fil(P, [q(.4, .7), q(2, .2), q(3.6, .6)], 'emO', .5, .4); }
    manche(P, -9, 2, 1.5, 'emLapis', 'gold'); boule(P, 'gold', -12, 0, 3.4); boule(P, 'emLaque', -12, 0, 2.3, 2.3, 0, { edge: 1 }); fil(P, [[-14, 0], [-10, 0]], 'gold', .85, .7); fil(P, [[-12, -2], [-12, 2]], 'gold', .85, .7); if (gros) P.dot(-12, 0, 'emO', .99);
    miroir((q) => { P.begin().poly([[1.4, 0], [4.8, 0], [4.4, q * 5], [4.7, q * 8.4], [1.7, q * 8.4], [1.9, q * 5]], { bevel: 1.4 }).commit('gold'); P.begin(.2).lock(3.2, q * 7.6, 0, q * 5, 2.8).commit('gold', { edge: 1, bias: .06 }); for (const d of [-1, 1]) P.begin().lock(3.2 + d * .5, q * 8.6, d * 3, q * 2.6, 1.9, -d * q * 1.2).commit('gold', { edge: 1 }); if (gros) { fil(P, [[1.8, q * 8.5], [4.6, q * 8.5]], 'gold', .2, .5); fil(P, [[3, q * 3], [3, q * 7]], 'emO', .6, .4); } });
    virole(P, 5.4, 4.5, t, .8); po(P, 'gold', [[1, -2.6], [5, -3], [6.4, 0], [5, 3], [1, 2.6]], { b: 1.4 }); gemme(P, 3.2, 0, 1.4, 'j5'); scintille(P, [[8, 0, 4.6], [41, 0, 5]], 'emO', ph);
  });

  arme('tyrfing', 'lame', 45, -6, 'feuRose', (P, gros, t, s, ph) => { // noire et rouge, barbelée ; un œil dans la garde, qui ne dort pas
    const H = [[4, -2.6], [8, -3], [9.6, -6.4], [11.4, -3.6], [17, -3.7], [18.8, -7.2], [20.8, -4.2], [26.6, -4.2], [28.6, -7.4], [31, -4], [36, -3.4], [46, .6]], B = [[46, .6], [35, 3.2], [32.6, 6.4], [30, 3.6], [24.6, 3.9], [22.6, 7.2], [20, 3.8], [14.8, 3.6], [13, 6.2], [10.8, 3.2], [4, 2.6]];
    P.begin().poly([...H, [4, 0]], { flat: UP }).commit('capNoir', { grain: 'emPoli', bias: -.16 }); P.begin().poly([[4, 0], ...B], { flat: DOWN }).commit('capNoir', { edge: 0, grain: 'emPoli', bias: -.06 });
    const V = [[5, 0, .7], [10, -.8, .8], [15, .7, .85], [21, -.7, .85], [27, .6, .8], [33, -.4, .65], [40, .4, .3]]; veine(P, V, 'emR'); for (const [a, b, c, d] of [[10, -.8, 9.8, -4.6], [15, .7, 13.2, 4.8], [20.4, -.7, 19, -5.4], [24.6, .3, 22.8, 5.4], [29, 0, 28.6, -5.6], [33, -.3, 32.4, 4.6]]) fil(P, [[a, b], [lerp(a, c, .5) + .7, lerp(b, d, .5)], [c, d]], 'emR', .42, .45);
    if (gros) { fil(P, H.map(([x, y]) => [x, y + .4]), 'emSang', .72, .7); fil(P, B.map(([x, y]) => [x, y - .4]), METALS[t], .62, .5); } else { P.path(H.map(([x, y]) => [x, y + .4]), 'emSang', .7); P.path(B.map(([x, y]) => [x, y - .4]), METALS[t], .56); }
    manche(P, -9, 2, 1.4, 'chardark', 'emSang'); miroir((q) => { // la garde : deux griffes d'aile
      ligne(P, 'capNoir', [[2, 0, 2.2], [1.6, q * 4.4, 1.9], [3.4, q * 8.2, 1.5], [8, q * 10.8, .9], [12.6, q * 9.4, .1]], { b: 1.8 }); goutte(P, 'capNoir', 1.8, q * 5, PI + q * -.9, 5.6, 2, { edge: 1 }); goutte(P, 'capNoir', 3.6, q * 8.4, q * 1.75, 4, 1.6, { edge: 1 }); if (gros) { fil(P, [[2.2, q * 2.6], [2.4, q * 5.6], [4.6, q * 8.6], [8, q * 10]], 'emR', .4, .35); } });
    virole(P, 4.6, 3, t); oeil(P, 2.2, 0, 2.2, 'emR', PI / 2, 'capNoir'); po(P, 'capNoir', [[-9.4, -1.6], [-12, -2.6], [-15.6, 0], [-12, 2.6], [-9.4, 1.6]], { b: 1.4 }); P.dot(-12, 0, 'emR', .9);
    const C = RIG.chain(-14.6, .4, PI * .62, 11, 5, .5, .4, (ph || 0) * TAU, 3); for (let i = 1; i < 6; i++) { const [x, y, a] = C[i]; P.begin().ball(x, y, 1.35, .95, a).commit('iron', { edge: 1, bias: .06 }); P.dot(x, y, 'ink', .1); } // une chaîne, cassée
    scintille(P, V.map(([x, y]) => [x, y, 3]), 'emR', ph);
  });

  arme('excalibur', 'lame', 47, -6, 'feuOr', (P, gros, t, s, ph) => { // blanche, fine, immense ; la garde s'ouvre comme deux ailes
    const A = [[4, 0, 3.3], [10, 0, 3], [20, 0, 3.1], [30, 0, 3.8], [36, 0, 3.7], [42, 0, 2.2], [47.4, 0, .1]]; epee(P, 'emBlanc', A, t, { bias: .05, fil: 1 });
    veine(P, [[6, 0, 1.2], [14, 0, 1.05], [28, 0, 1.1], [35, 0, .8], [40, 0, .1]], 'emO', { t: .5, n: 0 });
    if (gros) { graver(P, 'dxoshmdx', 9, 31, 0, .72, 'gold', .12); fil(P, [[7, -1.5], [28, -1.5], [36, -1.1], [41, 0]], 'gold', .7, .3); fil(P, [[7, 1.5], [28, 1.5], [36, 1.1], [41, 0]], 'gold', .5, .3); }
    manche(P, -9, 2, 1.4, 'emLapis', 'gold'); boule(P, 'gold', -11.4, 0, 2.5); gemme(P, -11.4, 0, 1.4, 'j2', 'gold', { s: .5 }); goutte(P, 'gold', -13.4, 0, PI, 3, 1.6, { edge: 1 });
    miroir((q) => { // une aile de chaque côté
      plumes(P, 'gold', 2.4, q * 2, 4, q * .52, q * 1.32, 13.6, 7.6, 3, { k: q * 1.6, d: .1, fin: .1 }); ligne(P, 'gold', [[1.4, 0, 1.7], [1.2, q * 4, 1.6], [3, q * 8, 1.2], [7, q * 10.6, .5]], { b: 1.4, bias: .08 }); if (gros) { fil(P, [[1.4, q * 2.4], [1.8, q * 5], [3.6, q * 8.2]], 'gold', .98, .3); } });
    P.begin().poly([[-.6, 0], [2.6, -3.6], [8.4, 0], [2.6, 3.6]], { bevel: 1.5 }).commit('gold', { bias: .06 }); gemme(P, 2.8, 0, 1.9, 'j2', 'gold', { ry: 1.6, s: .5 }); virole(P, 8.6, 1.3, t, .5);
    if (ph != null) for (let i = 0; i < 5; i++) { const u = pas(ph + i * .2, 1), q = i & 1 ? 1 : -1, x = 12 + i * 7.4; grain1(P, x + u * 2, q * (4.4 + u * 5), 'emO', u < .5 ? .9 : .5); if (u < .4) grain1(P, x + u * 2 + 1, q * (4 + u * 5), 'emO', .7); } scintille(P, A.slice(1), 'emO', ph, 4);
  });

  /* ================= LES MASSES ================= */
  arme('nemee', 'masse', 33, -5, 'feuOr', (P, gros, t, s, ph) => { // un tronc d'olivier, la crinière du lion nouée au col, ses griffes plantées dedans
    const w = (ph || 0) * TAU, V = lisse([[-9, 0, 2, 2], [-7, 0, 1.7, 1.7], [0, 0, 1.6, 1.6], [7, .2, 2.2, 2.4], [14, -.4, 3.4, 3.2], [20, .2, 5.2, 5], [26, -.2, 7, 6.8], [31, 0, 7, 6.6], [34, 0, 4.6, 4.4], [35, 0, .6, .6]], 4), B = bords(V);
    ruban(P, 'emCriniere', 8, 2, PI * .74, 12, 1.1, ph, { k: -.6 }); // la queue
    { const C = RIG.chain(8, 2, PI * .74, 12, 7, -.6, .5, w, 3.4)[7]; for (const a of [-.5, 0, .5]) goutte(P, 'emTourbe', C[0], C[1], C[2] + a, 4, 2, { edge: 1 }); }
    const id = P.begin(1.2).poly(B.h.concat(env(B.b)), { bevel: 5, curve: .3 }).ball(24, -6, 2.6, 2).ball(30, 5.6, 2.8, 2.2).commit('emOlivier');
    if (gros) { for (const [q, n] of [[[[4, -.8], [12, -1.6], [20, -2.6], [28, -4.6], [33, -3]], .24], [[[5, .8], [13, .6], [20, 1.2], [27, 0], [33, 1]], .2], [[[10, 1.8], [18, 3.4], [26, 4.4], [32, 3.4]], .24]]) P.sillon(lisse(q, 3), .5, n, [id]); fil(P, spirale(27.6, 1.4, 1.9, 1.6), 'emOlivier', .14, .4); fil(P, spirale(22, -2, 1.2, 1.4, 2), 'emOlivier', .16, .35); } else { P.line(20, -2, 30, -3.4, 'emOlivier', .24); P.line(20, 2.4, 31, 2, 'emOlivier', .2); boule(P, 'emOlivier', 27, 1, 1.6, 1.3, 0, { edge: 1, bias: -.16 }); }
    for (const [x, y, a, l] of [[24.6, -5.8, -1.9, 7], [30.4, -5.6, -1.1, 7.4], [24.2, 5.6, 1.9, 7], [30.2, 5.4, 1.15, 7.4], [34, 0, -.1, 6]]) { boule(P, 'gold', x, y, 2, 1.7, a, { edge: 1, bias: -.05 }); P.begin().lock(x, y, cos(a) * l, sin(a) * l, 3, sin(a) < 0 ? -1.6 : 1.6).commit('emOs', { edge: 1, bias: .06 }); } // les griffes
    for (let r = 2; r >= 0; r--) miroir((q) => { for (let i = 0; i < 3; i++) { const a = q * (2.5 - i * .5 - r * .1) + sin(w + i + r) * .08; P.begin().lock(16 - r * 2, q * (3.4 - i * 1.3), cos(a) * (9.4 - r * .8), sin(a) * (8.4 - r), 4, q * 1.2).commit('emCriniere', { edge: 1, bias: .06 - r * .08 - (q > 0 ? .06 : 0) }); } }); // la crinière
    ligne(P, 'gold', [[16.4, -4.6, 1], [17, 0, 1.1], [16.4, 4.4, 1]], { b: .9 }); virole(P, 18.6, 4.4, t, .7);
    for (const [x, y, a] of [[32, -6, -.9], [33.4, -4.2, -.2], [30.4, -7, -1.7]]) { goutte(P, 'emFeuille', x, y, a, 4.6, 2.2, { edge: 1, bias: a < -1 ? .08 : 0 }); if (gros) fil(P, [[x + cos(a), y + sin(a)], [x + cos(a) * 3.6, y + sin(a) * 3.6]], 'emFeuille', .92, .3); } // l'arbre n'est pas mort
    manche(P, -5.6, 3, 1.9, 'leather'); boule(P, 'emOlivier', -8.8, 0, 2.6, 2.4); scintille(P, V.slice(18), 'emO', ph);
  });

  arme('labrys', 'masse', 34, -5, 'feuRose', (P, gros, t, s, ph) => { // deux croissants immenses, un crâne de taureau au milieu, le labyrinthe gravé dans le bronze
    P.begin().limb(-11, 0, 1.4, 34, 0, 1.5).commit('emTourbe'); for (const x of [8, 12, 30.6]) P.begin().poly([[x - .8, -2], [x + .8, -2], [x + .8, 2], [x - .8, 2]], { bevel: .7 }).commit('gold');
    miroir((q) => {
      const ext = lisse([[7, q * 9.4], [11.6, q * 15.4], [17, q * 18], [22, q * 18.6], [27, q * 18], [32.4, q * 15.4], [37, q * 9.4]], 5), int = lisse([[37, q * 9.4], [31.6, q * 10.6], [27.4, q * 7.6], [25.4, q * 1.4], [18.6, q * 1.4], [16.6, q * 7.6], [12.4, q * 10.6], [7, q * 9.4]], 4), bias = q > 0 ? -.03 : -.1;
      const a = P.begin().poly(ext.concat(int), { bevel: 3 }).commit('ruBronze', { bias }); const e2 = ext.map(([x, y]) => [22 + (x - 22) * .88, y - q * (2.2 - abs(x - 22) * .05)]);
      P.begin().poly(ext.concat(env(e2)), { bevel: 1.6 }).commit(METALS[t], { edge: 0, bias: .12, only: undefined }); fil(P, e2, 'emR', .55, .45);
      if (gros) { const M = [[-6.4, 1], [-6.4, 3.2], [-2.2, 3.2], [-2.2, 1.6], [-4.4, 1.6], [-4.4, 2.4]]; for (const d of [0, 6]) fil(P, M.map(([u, v]) => [22.8 + u + d, q * (8.6 + v)]), 'emR', .72, .4); fil(P, [[19.4, q * 7.6], [24.6, q * 7.6]], 'ruBronze', .1, .4); fil(P, [[19.6, q * 6.4], [24.4, q * 6.4]], 'ruBronze', .95, .35); } else fil(P, [[17.6, q * 11], [22, q * 12.4], [26.4, q * 11]], 'emR', .6); void a;
    });
    miroir((q) => { ligne(P, 'emOs', [[25, q * 1.6, 1.7], [28.4, q * 5, 1.7], [33, q * 6.4, 1.4], [38, q * 4.6, .8], [41, q * 1.6, .1]], { b: 1.5, bias: .02 }); if (gros) for (const [x, y] of [[27.6, 4.4], [29.6, 5.4], [31.6, 6]]) fil(P, [[x - .3, q * (y - 1.4)], [x + .3, q * (y + 1.4)]], 'emOs', .3, .3); }); // les cornes
    po(P, 'emOs', [[27.4, -2.6], [27.8, 0], [27.4, 2.6], [23.4, 3.2], [20, 1.9], [16.4, 1.9], [15.4, 0], [16.4, -1.9], [20, -1.9], [23.4, -3.2]], { b: 1.8, bias: .04 }); miroir((q) => { boule(P, 'ink', 24, q * 1.7, 1.2, .85, q * .5, { edge: 0 }); P.dot(24, q * 1.7, 'emR', .9); if (gros) boule(P, 'emR', 24, q * 1.7, .55, .45, 0, { edge: 0, glow: .8 }); boule(P, 'ink', 17, q * .7, .5, .35, 0, { edge: 0 }); });
    virole(P, 14.4, 2.1, t); manche(P, -8, 3, 1.6, 'leather', 'gold'); po(P, 'gold', [[-10.4, -2], [-12.6, -1.6], [-14.6, 0], [-12.6, 1.6], [-10.4, 2]], { b: 1.2 }); scintille(P, [[12, -15, 0], [22, -17.4, 0], [32, -13, 0], [32, 13, 0], [22, 17.4, 0], [12, 15, 0]], 'emR', ph);
  });

  arme('sharur', 'masse', 33, -5, 'feuBleu', (P, gros, t, s, ph) => { // une tête de lapis-lazuli, deux ailes d'or, une bouche : elle parle
    const w = ph == null ? .2 : ph, bat = sin(w * TAU) * .07, dit = .5 + .5 * sin(w * TAU * 2);
    miroir((q) => { plumes(P, 'emPlume', 18.4, q * 3, 5, q * (1.28 + bat), q * (2.5 + bat), 15.6, 9, 3.6, { k: q * -1.6, fin: .1, d: .12 }); plumes(P, 'gold', 19.4, q * 3.4, 4, q * (1.2 + bat), q * (2.3 + bat), 10, 6.4, 2.9, { k: q * -1, fin: .1, d: .06, bias: .04 }); });
    P.begin().limb(-10, 0, 1.4, 20, 0, 1.6).commit('gold', { bias: -.06 }); if (gros) graver(P, 'xtxdxtxd', 6, 17, 0, .7, 'gold', .1); else for (let x = 5; x < 17; x += 3) P.line(x, -1.4, x + 1, 1.4, 'gold', .2);
    boule(P, 'emLapis', 25.4, 0, 7.4, 6.8); if (gros) for (let i = 0; i < 14; i++) P.dot(20 + hash2(i, 3) * 11, (hash2(i, 9) - .5) * 11, 'gold', .8, { on: 1 }); // les paillettes d'or du lapis
    po(P, 'gold', [[18.4, -4.6], [20.6, -5.4], [21.2, 0], [20.6, 5.4], [18.4, 4.6]], { b: 1.1 }); virole(P, 18, 3.6, t, .8);
    for (const [x, r] of [[30.4, 5.2], [32.8, 4.2], [35, 3]]) { P.begin().poly([[x - 1.2, -r], [x + 1.2, -r + .7], [x + 1.2, r - .7], [x - 1.2, r]], { bevel: 1, curve: .4 }).commit('gold', { bias: .02 }); miroir((q) => goutte(P, 'gold', x, q * (r - 1), q * .5, 4.4, 1.8, { edge: 1, bias: q < 0 ? .1 : -.04 })); } boule(P, 'gold', 36.8, 0, 1.5); // la tiare à cornes des dieux
    miroir((q) => { boule(P, 'gold', 26.6, q * 2.9, 1.9, 1.6, 0, { edge: 1 }); boule(P, 'emB', 26.6, q * 2.9, 1.25, 1, 0, { edge: 0, glow: .6 }); P.dot(26.6, q * 2.9, 'eyewhite', .99); fil(P, [[28.8, q * 1.2], [28.6, q * 4.4]], 'gold', .8, .6); });
    P.begin().ball(22.6, 0, .9 + dit * .8, 2.9).commit('gold', { edge: 1 }); P.begin().ball(22.6, 0, .4 + dit * .6, 2.1).commit('emB', { edge: 0, glow: .82 }); fil(P, [[27.4, 0], [24.8, 0]], 'gold', .7, .8);
    if (ph != null) for (let i = 0; i < 3; i++) { const u = pas(w * 2 + i / 3, 1); if (u < .75) trace(P, [[22 - u * 4, -9.6 - u * 5], [24.6 - u * 3, -10.8 - u * 6], [27.4 - u * 2, -10.4 - u * 5.6]], 'emB', .8 - u * .5, .4, 0); } // ce qu'elle dit
    manche(P, -8, 3, 1.6, 'emLapis', 'gold'); boule(P, 'gold', -11, 0, 2.2); gemme(P, -11, 0, 1.2, 'j2', 'gold', { s: .3 }); scintille(P, [[20, 0, 6], [32, 0, 6]], 'emB', ph, 2);
  });

  arme('dagda', 'masse', 35, -5, 'feuVert', (P, gros, t, s, ph) => { // un bout tue : chêne noir, fer, pointes. L'autre réveille : il est en fleurs
    const w = (ph || 0) * TAU; for (const [a, l] of [[2.5, 7], [3.5, 7.4], [2.9, 9]]) { const X = -11 + cos(a) * l, Y = sin(a) * l; ligne(P, 'emTourbe', [[-10, 0, 1.2], [-10.6 + cos(a) * l * .5, sin(a) * l * .4, .9], [X, Y, .3]], { b: .9 }); for (const d of [-.9, 0, .9]) goutte(P, 'emFeuille', X, Y, a + d + sin(w + d) * .1, 4.2, 2.6, { edge: 1, bias: d < 0 ? .1 : 0 }); }
    for (const [x, y] of [[-14.6, -4.6], [-16.4, 3], [-19.6, .4]]) { P.begin(.2); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 1; P.ball(x + cos(a) * 1.3, y + sin(a) * 1.3, 1, 1); } P.commit('emBlanc', { edge: 1, bias: .06 }); P.dot(x, y, 'emV', .9); if (gros) boule(P, 'emO', x, y, .7, .7, 0, { edge: 0 }); }
    ligne(P, 'emTourbe', [[-11, 0, 1.6], [-4, .3, 1.7], [4, -.3, 1.9], [11, .4, 2.6], [17, 0, 4.4]], { b: 2 }); const S = []; for (let i = 0; i <= 24; i++) S.push([-9 + i * 1.05, sin(i * .8) * 1.9]); for (let i = 1; i < S.length; i++) if (cos((i - .5) * .8) > 0) fil(P, [S[i - 1], S[i]], 'emFeuille', .7, .8); // une liane monte le long du manche
    for (const [a, l] of [[-2.5, 5.6], [-1.95, 6.4], [-1.35, 7], [-.75, 7.2], [-.2, 7.4], [.35, 7.2], [.9, 7], [1.5, 6.6], [2.1, 6]]) { const c = cos(a), d = sin(a), x = 25 + c * 7.6, y = d * 7.4; P.begin().poly([[x - d * 2, y + c * 2], [x + c * l, y + d * l], [x + d * 2, y - c * 2]], { bevel: 1.2 }).commit('iron', { bias: .04 }); if (gros) fil(P, [[x - d * .6, y + c * .6], [x + c * l * .8, y + d * l * .8]], 'iron', .92, .3); }
    const id = P.begin(1.5).ball(25, 0, 9, 8.6).ball(18, 0, 4.6, 5).commit('emTourbe', { bias: .04 }); P.begin().ball(25, 0, 6.8, 6.6).ball(25, 0, 6.8, 6.6).commit('iron', { edge: 1 }); boule(P, 'emTourbe', 25, 0, 5.6, 5.4, 0, { edge: 1, bias: -.1 }); if (gros) for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; P.dot(25 + cos(a) * 6.2, sin(a) * 6, 'iron', .98); } void id;
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - .5, A = []; for (let j = 0; j <= 16; j++) { const u = j / 16, b = a + u * 4.6, r = 2.7 * (1 - u * .8); A.push([25 + cos(a) * 2.7 + cos(b) * r, sin(a) * 2.7 + sin(b) * r]); } fil(P, A, 'emV', .5, 1.15); fil(P, A.slice(1, 13), 'emV', .92, .5); } // le triskèle
    virole(P, 16.2, 4.8, t, 1); manche(P, -5, 3, 1.9, 'leather'); if (ph != null) for (let i = 0; i < 5; i++) { const u = pas(ph + i * .2, 1); grain1(P, -13 - i * 1.6 + sin(w + i) * 1.4, -6 - u * 7 + i, 'emV', .9 - u * .6); } scintille(P, [[20, 0, 6], [32, 0, 6]], 'emV', ph, 2);
  });

  arme('volcan', 'masse', 34, -5, 'braise', (P, gros, t, s, ph) => { // d'un côté l'enclume, de l'autre le cratère ; la montagne coule encore
    const w = ph == null ? .3 : ph; P.begin().limb(-10, 0, 1.5, 32, 0, 1.6).commit('iron'); for (let i = 0; i < 6; i++) { const u = pas(w + i / 6, 1), a = -PI / 2 + (i - 2.5) * .2, l = 6 + 5 * sin(u * PI), x = 23.6 + (i - 2.5) * 1.5; P.begin().lock(x, -13, cos(a) * l * .5 - 1, sin(a) * l, 4.4 - abs(i - 2.5) * .5, i & 1 ? 2 : -2).commit('emF', { edge: 0, glow: .28 + (i % 3) * .14, flag: NOLINE }); } // le feu sort du cratère
    P.begin().lock(23.6, -12.6, -1.4, -7, 4, sin(w * TAU) * 2).commit('emF', { edge: 0, glow: .84, flag: NOLINE });
    const K = [[15, 0], [14.6, -4], [17, -8], [18.6, -13.4], [21, -12.4], [23.4, -13.8], [26, -12.4], [28.8, -13.6], [30, -8], [32.6, -4], [32.4, 1], [31.6, 8], [15.6, 8]]; const id = P.begin().poly(K, { bevel: 3, curve: .35 }).commit('emBasalte'); boule(P, 'emF', 23.6, -12.6, 4, 1.2, 0, { edge: 0, glow: .8 });
    const F = [[[22, -12], [20.6, -8], [22.4, -4.6], [20, -1], [21.4, 3], [19.6, 7.6]], [[25.6, -12], [27.4, -7.6], [26, -3.6], [28.4, 0], [27, 4], [28.4, 7.6]], [[22.4, -4.6], [26, -3.6]], [[20, -1], [16, -1.6]], [[28.4, 0], [32, -1]], [[21.4, 3], [27, 4]]]; for (const [i, q] of F.entries()) { fil(P, q, 'emF', .24, 1.3); fil(P, q, 'emF', i < 2 ? .72 : .5, .6); } void id; // la lave dans les fentes
    P.begin().poly([[13.4, 7], [33.8, 7], [35, 9], [35, 13.6], [33, 15.4], [14.2, 15.4], [12.2, 13.6], [12.2, 9]], { bevel: 1.8 }).commit('ruBronze', { bias: -.02 }); P.begin().poly([[13.6, 13.6], [33.6, 13.6], [33, 15.6], [14.2, 15.6]], { bevel: .6 }).commit(METALS[t], { edge: 1, bias: .06 }); if (gros) { graver(P, 'fxdxhxt', 15.6, 31.6, 10.6, 1.1, 'emF', .66); for (const x of [14, 33.2]) boule(P, 'gold', x, 10.4, .9, .9, 0, { edge: 1 }); } else for (let x = 15; x < 33; x += 3) P.dot(x, 10.6, 'emF', .7);
    P.begin().poly([[16, -1.6], [18.4, -2.6], [18.4, 2.6], [16, 1.6]], { bevel: .8 }).commit('gold', { edge: 1 }); P.begin().poly([[31, -2.6], [36, -1.9], [36, 1.9], [31, 2.6]], { bevel: 1 }).commit('ruBronze');
    for (const x of [10.6, 13]) P.begin().poly([[x - .8, -2.4], [x + .8, -2.4], [x + .8, 2.4], [x - .8, 2.4]], { bevel: .8 }).commit('ruBronze'); virole(P, 8.4, 2.1, t, .7); manche(P, -8, 3, 1.7, 'leather', 'rust'); boule(P, 'ruBronze', -11, 0, 2.4); P.dot(-11, 0, 'emF', .9);
    if (ph != null) for (let i = 0; i < 6; i++) { const u = pas(w + i / 6, 1); grain1(P, 23.6 + (hash2(i, 5) - .5) * 12 + sin(u * 6 + i) * 1.4, -16 - u * 10, 'emF', .95 - u * .7); }
  });

  arme('mjollnir', 'masse', 26, 0, 'feuBleu', (P, gros, t, s, ph) => { // un manche trop court, une tête énorme
    const w = ph == null ? .1 : ph, q0 = floor(w * 8); P.begin().limb(-7, 0, 1.6, 12, 0, 1.8).commit('emTourbe');
    const an = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU; an.push([-10.4 + cos(a) * 2.6, sin(a) * 2.6]); } P.begin(); for (let i = 1; i < 13; i++) P.limb(an[i - 1][0], an[i - 1][1], .75, an[i][0], an[i][1], .75); P.commit('gold'); ruban(P, 'leather', -12.6, 1, PI * .6, 9, .9, ph, { k: .5 });
    const H = [[10.4, -5.4], [10.8, -13.4], [13, -15.6], [24, -15.6], [26.2, -13.4], [26.6, -5.4], [28.4, 0], [26.6, 5.4], [26.2, 13.4], [24, 15.6], [13, 15.6], [10.8, 13.4], [10.4, 5.4]]; P.begin().poly(H, { bevel: 2.8 }).commit('m2', { bias: -.06, grain: 'emMartele' });
    miroir((q) => { P.begin().poly([[11.6, q * 11.6], [25.4, q * 11.6], [25.6, q * 13.4], [24, q * 15.2], [13, q * 15.2], [11.4, q * 13.4]], { bevel: 1.2 }).commit('gold', { edge: 1 }); P.begin().poly([[13.6, q * 14.6], [23.4, q * 14.6], [23, q * 16.6], [14, q * 16.6]], { bevel: .8 }).commit(METALS[t], { bias: .06 }); if (gros) { fil(P, [[12, q * 11.2], [25, q * 11.2]], 'm2', .1, .35); graver(P, 'xdx', 14.6, 22.4, q * 13.2, .7, 'gold', .1); } });
    if (gros) { P.begin().poly([[12.8, -9.6], [24.2, -9.6], [24.2, 9.6], [12.8, 9.6]], { bevel: .5 }).commit('m2', { edge: 0, bias: -.3, grain: false }); fil(P, [[12.8, -9.6], [24.2, -9.6], [24.2, 9.6], [12.8, 9.6], [12.8, -9.6]], 'm2', .85, .4); }
    { const A = [], B = [], n = 40; for (let i = 0; i <= n; i++) { const u = i / n * TAU, y = -8 + 16 * i / n; A.push([18.5 + sin(u * 2) * 3.6, y]); B.push([18.5 - sin(u * 2) * 3.6, y]); } fil(P, A, 'emB', .55, .8); fil(P, B, 'emB', .55, .8); if (gros) { fil(P, A, 'emB', .93, .3); fil(P, B, 'emB', .93, .3); } } // l'entrelacs
    gemme(P, 18.5, 0, 2.2, 'j2', 'gold', { s: .9 }); if (gros) boule(P, 'emB', 18.5, 0, 1, 1, 0, { edge: 0, glow: .8 }); P.dot(18.5, 0, 'emB', .99);
    po(P, 'gold', [[9, -3.6], [11.6, -5], [11.6, 5], [9, 3.6]], { b: 1.2, vif: 1 }); manche(P, -6.4, 7, 1.8, 'leather', 'gold'); virole(P, 7.6, 2.5, t, .8);
    if (ph != null) for (let j = 0; j < 3; j++) { if (hash2(q0, j + 3) < .3) continue; const c = hash2(q0, j) < .5 ? -1 : 1, A = [[13 + hash2(q0, j + 7) * 11, c * 15.4]]; for (let i = 0; i < 4; i++) A.push([A[i][0] + (hash2(q0 + i, j) - .5) * 9, A[i][1] + c * (1 + hash2(q0 + i, j + 11) * 3)]); trace(P, A, 'emB', .82, .6, 0); }
    scintille(P, [[13, -13, 0], [24, -13, 0], [24, 13, 0], [13, 13, 0]], 'emB', ph, 2);
  });

  /* ================= LES JUMELLES ================= deux lames qui ne se ressemblent pas : seconde = 1 pour l'autre main */
  arme('fenrir', 'jumelles', 28, 0, 'feuGlace', (P, gros, t, s, ph) => { // une tête de loup d'où sort le croc : l'un d'ivoire, l'autre de glace, cassé
    const fur = s ? 'ashdark' : 'hArgent', C = ruban(P, 'emL', -4.6, 0, PI * .8, 9, .7, ph, { k: -.8, d: s, bias: -.2 }); if (gros) P.dot(C[0], C[1], 'emL', .9); // le lien brisé
    po(P, 'maw', [[4, -2.4], [12, -4], [16.4, -3], [15, 1], [14.4, 5], [6, 5.4]], { b: 1, bias: .02 }); if (!s) { const F = [[6, .4, 1.8, 1.8], [11, -.4, 2.5, 2.4], [18, -1.4, 2.8, 2.7], [24, .8, 1.8, 1.8], [29, 5.4, .1, .1]], id = ligne(P, 'emOs', F, { b: 3 }); veine(P, [[14, -.2, .3], [19, -.4, .6], [24, 1.6, .5], [28, 4.6, .1]], 'emG', { t: .5 }); if (gros) { for (const x of [11, 14, 17.4]) P.sillon([[x, -3.6], [x + 1.2, -.6], [x + .4, 2]], .4, .24, [id]); fil(P, bords(lisse(F), .5).h.slice(1, 14), 'emOs', .97, .4); } fil(P, bords(lisse(F), .45).b.slice(3), METALS[t], .8, .5); }
    else { epee(P, 'emGlace', [[6, .4, 1.8], [12, -.2, 2.6], [19, -1, 2.9], [23, .6, 2.4]], t, { n: 3 }); cristal(P, 'emGlace', 21, -1.6, -.16, 6.6, 1.5); cristal(P, 'emGlace', 21, 1, .5, 7.6, 1.8, { bias: .06 }); for (const q of [[[10, -2], [14, .4], [17, -1.6], [21, .4]], [[14, .4], [15.6, 2]]]) fil(P, q, 'emG', .72, .5); for (const [x, y, a] of [[12, -3.4, -1.1], [16, -3.6, -.9], [12.6, 2.6, 1.2]]) cristal(P, 'emGlace', x, y, a, 3.4, 1); }
    manche(P, -4, 3, 1.4, 'dark'); boule(P, 'iron', -4.6, 0, 1.7); for (const [x, y, a, l] of [[4, -3, -2.5, 6], [3.4, -.6, 3.1, 5], [4, 2, 2.6, 5.4]]) goutte(P, fur, x, y, a, l, 3, { edge: 1, bias: -.08 });
    dans(P, 0, 0, 0, 1.16, () => { // la tête : mâchoire du bas, oreilles, crâne, museau, crocs, œil
      po(P, fur, [[3, 1.4], [7, 2.6], [12, 3.2], [13, 4.2], [10, 5.4], [5, 5], [2, 3]], { b: 1.3, bias: -.14 }); for (const x of [8, 11.6]) P.begin().lock(x, 3.8, .6, -2.4, 1.4).commit('fang', { edge: 1 });
      for (const [x, d, b] of [[6.4, .8, -.16], [3.4, 0, .04]]) { P.begin().poly([[x - 2.6, -3 + d], [x - 5, -10.6 + d], [x + 2, -4.6 + d]], { bevel: 1.2 }).commit(fur, { bias: b }); if (P.echelle() > 1.3) P.begin().poly([[x - 2.2, -4.6 + d], [x - 3.8, -8.4 + d], [x + .2, -5 + d]], { bevel: 0 }).commit('ink', { edge: 0, bias: .1 }); }
      po(P, fur, [[1, -.6], [1.4, -4.4], [5, -6.2], [8, -5.8], [9.8, -4.6], [14, -4.2], [15.4, -3.2], [15, -1.4], [11, -.4], [7.6, 1.2], [3.6, 1.8]], { b: 2.2, bias: .04 }); for (const [x, y] of [[2.6, .6], [4.4, 1.2]]) goutte(P, fur, x, y, 2.3, 4, 2, { edge: 1, bias: -.04 });
      for (const x of [9.4, 13.4]) P.begin().lock(x, -1.1, .4, x > 13 ? 3.8 : 2.2, 1.5).commit('fang', { edge: 1 }); boule(P, 'nose', 15, -3.2, 1, .9, 0, { edge: 0 });
      P.begin().poly([[6.4, -4.4], [9.4, -3.2], [8.2, -2.4], [6.4, -3]], { bevel: 0 }).commit('emG', { edge: 1, glow: .7 }); P.dot(7.6, -3.2, 'emG', .99); if (gros) { fil(P, [[5.6, -4.9], [9.8, -3.7]], 'ink', .1, .45); fil(P, [[10.6, -3.4], [11.4, -1.8]], fur, .16, .35); fil(P, [[12, -3.5], [12.8, -2]], fur, .16, .35); fil(P, [[2.4, -3.4], [5, -5.2]], fur, .95, .35); }
    }); scintille(P, [[16, 0, 3], [27, 2, 1]], 'emG', ph, 2);
  }, { ecart: 6.4, angle: 1.1 });

  arme('hydre', 'jumelles', 27, 0, 'feuVert', (P, gros, t, s, ph) => { // une glande de venin, et ce qui en pousse : une dent d'un côté, deux de l'autre
    const w = ph == null ? .5 : ph, dent = (A, m) => { const id = ligne(P, m || 'emOs', A, { b: 2.4 }), L = lisse(A), B = bords(L, .6); P.begin().poly(B.b.slice(6).concat(env(bords(L).b.slice(6))), { bevel: .5 }).commit(METALS[t], { edge: 0, bias: .1, grain: false }); veine(P, A.map(([x, y, a], i) => [x, y, i && i < A.length - 1 ? a * .26 : .1]), 'emV', { t: .3 }); if (gros) fil(P, B.h.slice(2, -4), 'emOs', .97, .4); return id; };
    if (!s) { for (const [x, y, l] of [[11, -2.6, 5], [15, -3.2, 4.4], [19, -3, 3.4]]) P.begin().lock(x, y, -l * .5, -l, 2, -.6).commit('emOs', { edge: 1, bias: -.08 }); dent([[6, 0, 3], [12, -1.2, 3], [18, -1.6, 2.4], [23, .4, 1.4], [28, 4.6, .1]]); }
    else { dent([[6, 1.4, 2.2], [11, 3, 2.1], [16.4, 4, 1.7], [22, 2.8, .9], [26, .2, .1]]); dent([[6, -1.4, 2.4], [11, -4, 2.3], [17, -5, 1.9], [23, -3.2, 1], [28, .6, .1]]); }
    manche(P, -4, 3, 1.5, 'emEcaille'); ligne(P, 'emEcaille', [[-3, 0, 1.4], [-6, .6, 1.3], [-8.4, -1, 1], [-7.4, -3.6, .7], [-5, -3.4, .2]], { b: 1.2 }); // la queue s'enroule
    miroir((q) => { for (const [a, l] of [[1.3, 6.6], [1.85, 5.8], [2.4, 5]]) { P.begin().lock(4.4, q * 2, cos(a) * l, q * sin(a) * l, 2.6, q * -1).commit('emEcaille', { edge: 1, bias: q < 0 ? .06 : -.06 }); if (gros) fil(P, [[4.4 + cos(a) * 1.6, q * (2 + sin(a) * 1.6)], [4.4 + cos(a) * l * .84, q * (2 + sin(a) * l * .84)]], 'emV', .4, .3); } });
    boule(P, 'emEcaille', 5, 0, 4.2, 4.6); boule(P, 'emV', 5.6, 0, 2.7, 2.9, 0, { edge: 1, glow: .3 }); boule(P, 'emV', 5.2, -.5, 1.7, 1.9, 0, { edge: 0, glow: .56 }); if (gros) { boule(P, 'emV', 4.8, -1, .8, .9, 0, { edge: 0, glow: .92 }); boule(P, 'emV', 6.8, 1.2, .5, .5, 0, { edge: 0, glow: .75 }); } else P.dot(5, -1, 'emV', .95); // la glande luit au travers
    { const u = pas(w * 2 + s * .5, 1), X = s ? 27 : 27.4, Y = s ? 1 : 5; if (u < .3) { P.begin().ball(X, Y + u * 3, .5 + u * 2.4, .6 + u * 3).commit('emV', { glow: .7, flag: NOLINE }); } else P.begin().ball(X - (u - .3) * 3, Y + 1 + (u - .3) * 9, .9, 1.2).commit('emV', { glow: .7, flag: NOLINE }); } scintille(P, [[10, 0, 3], [24, 0, 2]], 'emV', ph, 2);
  }, { ecart: 6.6, angle: 1.1 });

  arme('icare', 'jumelles', 28, 0, 'feuOr', (P, gros, t, s, ph) => { // deux ailes : l'une est encore blanche, l'autre a déjà pris feu
    const m = s ? 'emRoussi' : 'emPlume', w = (ph || 0) * TAU, N = 8; // les rémiges, de la plus longue à la plus courte
    for (let i = 0; i < N; i++) { const u = i / (N - 1), x = 4.6 + (1 - u) * 14, y = -(1 - u) * 5.4, a = lerp(.04, 1.02, u) + sin(w + i * .7) * .03, l = lerp(12.6, 7.4, u) * (s && (i === 2 || i === 5) ? .66 : 1), c = cos(a), d = sin(a); P.begin().lock(x, y, c * l, d * l, 4, 1).commit(m, { edge: 1, bias: .1 - u * .14, shadow: [0, 1, .16] }); if (gros) { fil(P, [[x + c, y + d], [x + c * l * .86, y + d * l * .86]], m, s ? .2 : .36, .35); for (const v of [.45, .65]) fil(P, [[x + c * l * v, y + d * l * v], [x + c * l * (v - .1) - d * 1.3, y + d * l * (v - .1) + c * 1.3]], m, .24, .3); }
      if (s) { P.begin().lock(x + c * l * .72, y + d * l * .72, c * (4 + sin(w * 2 + i) * 1.2), d * 4 - .6, 2.8, 1).commit('emF', { edge: 0, glow: .4 }); fil(P, [[x + c * l * .8, y + d * l * .8], [x + c * l, y + d * l]], 'emF', .86, .7); } }
    for (let i = 0; i < 5; i++) { const u = i / 4, x = 5 + (1 - u) * 11.6, y = -(1 - u) * 4.8; P.begin().lock(x, y, 5.4, 3.2 + u * 1.6, 3, .8).commit(m, { edge: 1, bias: .06 - u * .1 }); } // les couvertures
    ligne(P, 'gold', [[3, .6, 1.6], [8, -3, 1.7], [14, -6, 1.5], [20, -7.4, 1.1], [27, -6.4, .1]], { b: 1.4, bias: s ? -.1 : .02 }); fil(P, [[6, -1.4], [12, -5], [19, -7.2]], METALS[t], .85, .5); for (const [x, y] of [[8, -3], [14, -6], [20, -7.4]]) { P.begin().limb(x, y, 1.5, x + 1.4, y + 2.6, .9).commit('gold', { edge: 1, bias: .06 }); }
    for (const [x, y, l] of [[6, 3.4, 4], [9.4, 1, 5.4], [3.4, 2.6, 2.6]]) P.begin(.4).limb(x, y - 2, 1.1, x - .6, y + l * (s ? 1 : .7), .55).ball(x - .6, y + l * (s ? 1 : .7), .9).commit('hot', { edge: 1, glow: s ? .56 : .74 }); // la cire coule
    manche(P, -4, 2.6, 1.4, 'leather', 'gold'); boule(P, 'gold', -4.8, 0, 1.8); if (gros) P.dot(-4.8, 0, 'emO', .95); gemme(P, 3.6, .4, 1.5, s ? 'j7' : 'j0'); scintille(P, [[10, -4, 0], [26, -4, 0], [16, 4, 0]], s ? 'emF' : 'emO', ph, 2);
  }, { ecart: 6, angle: 1.1 });

  arme('furies', 'jumelles', 31, 0, 'feuRose', (P, gros, t, s, ph) => { // une grande colère, une petite : la garde est un petit bonhomme furieux, bras en l'air
    if (!s) { const A = [[4, 0, 2.4], [8, 0, 3.4], [13, 0, 3.6], [18, 0, 2.7], [23, 0, 3], [27, 0, 2.3], [31.4, 0, .1]]; miroir((q) => { for (const [x, l] of [[9, 5.4], [14, 5], [22, 4.4]]) P.begin().lock(x, q * 2.4, -l * .7, q * l * .8, 2.4, q * -.8).commit('emSang', { edge: 1, bias: .02 }); }); epee(P, 'emSang', A, t, { bias: -.12 }); veine(P, [[6, 0, .8], [12, 0, 1], [18, 0, .7], [24, 0, .8], [29, 0, .1]], 'emR'); if (gros) graver(P, 'xsxsx', 9, 24, 0, .8, 'emR', .97); }
    else { const A = [[4, 0, 3.8], [8, 0, 4], [12, 0, 2.7], [19, 0, .1]]; epee(P, 'gold', A, t, { bias: .02, n: 3 }); veine(P, [[5, 0, .9], [9, 0, 1], [16, 0, .1]], 'emR'); }
    const m = s ? 'emSang' : 'gold'; miroir((q) => { P.begin(.3).limb(2.6, q * 1, 1.3, 3.4, q * 4.6, 1.15).limb(3.4, q * 4.6, 1.15, 7, q * 5.4, .9).commit(m, { bias: q < 0 ? .04 : -.04 }); boule(P, m, 7.6, q * 5.5, 1.3, 1.3, 0, { edge: 1 }); P.begin(.3).limb(-3.4, q * .8, 1.2, -5.4, q * 3.2, 1.1).limb(-5.4, q * 3.2, 1.1, -7.6, q * 3, 1).commit(m, { bias: q < 0 ? 0 : -.08 }); }); // bras et jambes
    manche(P, -4, 3, 1.5, s ? 'leather' : 'dark', s ? undefined : 'emSang'); boule(P, m, 3.6, 0, 2.3, 2.1); P.dot(4.2, -.9, 'emR', .95); P.dot(4.2, .9, 'emR', .95); if (gros) { boule(P, 'emR', 4.3, -.9, .5, .42, 0, { edge: 0, glow: .8 }); boule(P, 'emR', 4.3, .9, .5, .42, 0, { edge: 0, glow: .8 }); fil(P, [[2.5, -1.1], [2.9, -.4], [2.5, .3], [2.9, 1]], 'ink', .1, .35); for (const q of [-1, 1]) fil(P, [[5.4, q * 1.5], [4.8, q * .5]], 'ink', .1, .35); } // la tête, sourcils froncés
    if (s) miroir((q) => ligne(P, 'emOs', [[-7.6, q * .6, .9], [-10, q * 2.6, .8], [-9.4, q * 5, .1]], { b: .8 })); else for (const a of [2.5, 3.14, 3.8]) goutte(P, 'emSang', -4, 0, a, 5, 1.6, { edge: 1, bias: .16 }); scintille(P, s ? [[8, 0, 3], [17, 0, 1]] : [[8, 0, 3], [29, 0, 2]], 'emR', ph, s ? 2 : 3);
  }, { L2: 19, ecart: 7 });

  arme('soleil-lune', 'jumelles', 26, 0, 'lune', (P, gros, t, s, ph) => { // un soleil d'or à rayons de flamme, un croissant d'argent où dort un lapin
    const w = ph == null ? 0 : ph;
    if (!s) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, l = i === 0 ? 11 : i & 1 ? 4.6 : 7, c = cos(a), d = sin(a); if (abs(abs(a - PI)) < .3) continue; P.begin().lock(14 + c * 5, d * 5, c * l, d * l, i & 1 ? 2 : 3.2, i & 1 ? 0 : (i % 4 ? 1.2 : -1.2) * (i ? 1 : 0)).commit(i & 1 ? 'emO' : 'gold', { edge: 1, glow: .42 + .2 * sin(w * TAU + i), bias: d < 0 ? .08 : 0 }); }
      boule(P, 'gold', 14, 0, 6.8); boule(P, 'ruTurq', 14, 0, 5.5, 5.5, 0, { edge: 1 }); if (gros) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; fil(P, [[14 + cos(a) * 4.4, sin(a) * 4.4], [14 + cos(a) * 5.6, sin(a) * 5.6]], 'ruTurq', .2, .3); } boule(P, 'emO', 14, 0, 4.2, 4.2, 0, { edge: 1, glow: .46 }); boule(P, 'emO', 13.4, -.6, 2.8, 2.8, 0, { edge: 0, glow: .7 });
      miroir((q) => fil(P, [[15, q * 1], [15, q * 2.2]], 'ink', .1, .6)); fil(P, [[12, -1.2], [11.6, 0], [12, 1.2]], 'ink', .1, .5); fil(P, [[21.6, 0], [23.4, 0]], METALS[t], .9, .6); }
    else { const A = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = -PI / 2 - .74 + (PI + 1.48) * (1 - u) + PI; A.push([18 + cos(a) * 8.6, sin(a) * 8.6, .1 + 4.1 * Math.pow(sin(u * PI), .7)]); } const L = lisse(A, 2), B = bords(L); P.begin().poly(B.h.concat(env(B.b)), { bevel: 2.6 }).commit('m6', { bias: -.04 }); fil(P, bords(L, .5).h.slice(2, -2), METALS[t], .8, .45); fil(P, L.slice(5, -5).map(([x, y]) => [x, y]), 'emL', .5, .6);
      if (gros) { for (let i = 0; i < 5; i++) { const q = L[6 + i * 4]; boule(P, 'm6', q[0], q[1], .8, .8, 0, { edge: 1, bias: -.14 }); } }
      dans(P, 2.8, 0, 0, 1, () => { P.begin(.4).ball(12.6, .6, 1.9, 1.4).ball(14.4, -.2, 1.1, 1).limb(14.4, -.8, .5, 13.4, -3.2, .42).limb(15, -.7, .5, 15.4, -3.2, .42).commit('emL', { edge: 0, glow: .74 }); P.dot(14.9, -.2, 'ink', .1); }); // le lapin de la lune
      for (let i = 0; i < 4; i++) { const z = sin((w + i * .25) * TAU); if (z > 0) grain1(P, 21 + [0, 3, 5, 1][i], [-3.4, .8, -1.6, 3.6][i], 'emL', .4 + z * .5); } }
    manche(P, -4, 3, 1.4, s ? 'cloth' : 'leather', s ? 'm6' : 'gold'); const m = s ? 'm6' : 'gold'; for (const [x, h] of [[4, 3.4], [5.6, 2.4], [7, 1.6]]) P.begin().poly([[x - .8, -h], [x + .8, -h], [x + .8, h], [x - .8, h]], { bevel: .6 }).commit(m, { bias: -.02 }); // des marches de pyramide
    boule(P, m, -4.8, 0, 1.9); P.dot(-4.8, 0, s ? 'emL' : 'emO', .95); ruban(P, s ? 'cloth' : 'scarf', -6, 0, PI * .8, 7, .8, ph, { k: -.7, pointe: 1, d: s * 2 }); scintille(P, [[10, 0, 5], [20, 0, 6]], s ? 'emL' : 'emO', ph, 2);
  }, { ecart: 7, angle: 1.16 });

  arme('ganmo', 'jumelles', 31, 0, 'feuGlace', (P, gros, t, s, ph) => { // deux épées droites : la noire porte l'écaille de tortue, la blanche l'eau qui court ; un fil rouge les relie
    const m = s ? 'emBlanc' : 'capNoir', g = s ? 'emOnde' : 'emHexa', A = [[4, 0, 2.7], [12, 0, 2.5], [22, 0, 2.5], [26, 0, 2.3], [31.4, 0, .1]]; epee(P, m, A, t, { grain: gros ? g : undefined, bias: s ? -.02 : .06, fil: .7 });
    if (!gros) { if (s) for (let x = 7; x < 25; x += 4) { P.line(x, -.9, x + 2, .1, 'emG', .5); } else for (let x = 7; x < 25; x += 4) P.dot(x, -1, 'capNoir', .9); } fil(P, [[6, 0], [27, 0]], s ? 'emG' : 'emF', s ? .6 : .5, .5); if (gros) fil(P, [[8, 0], [22, 0]], s ? 'emG' : 'emF', .92, .25);
    const o = s ? 'm6' : 'ruBronze'; miroir((q) => { P.begin(.6).ball(3, q * 1.4, 1.7, 1.9).ball(4, q * 3.6, 1.5, 1.4).ball(5.4, q * 4.6, 1, .9).commit(o, { bias: q < 0 ? .02 : -.06 }); if (gros) fil(P, spirale(4, q * 3.4, 1, 1.1, q * 2), o, .12, .3); }); virole(P, 5, 2.1, t, .6); // la garde : deux nuages
    manche(P, -5.4, 2.4, 1.4, s ? 'shirt' : 'dark', 'emLaque'); po(P, o, [[-5, -1.4], [-7.6, -2.3], [-8.6, 0], [-7.6, 2.3], [-5, 1.4]], { b: 1 }); gemme(P, 3, 0, 1.1, s ? 'j1' : 'j7', o, { s: .4 });
    ruban(P, 'emLaque', -8.4, 0, PI * .8, 6, .5, ph, { k: -.5, edge: 1 }); { const C = RIG.chain(-8.4, 0, PI * .8, 6, 7, -.5, .5, (ph || 0) * TAU, 3.4)[7]; boule(P, 'gold', C[0], C[1], 1, 1); for (const d of [-.4, 0, .4]) ruban(P, s ? 'hJais' : 'hArgent', C[0], C[1], C[2] + d - .2, 8, .75, ph, { k: .3, d: d * 2, pointe: 1, edge: 1, bias: d * .2 }); } // chacune porte une mèche de l'autre
    scintille(P, A, s ? 'emG' : 'emF', ph, 2);
  });

  /* ================= LES LANCES ================= o.court : la hampe s'arrête juste derrière la main */
  const queue = (o, x = -24, y = -10) => (o.court ? y : x);
  arme('gaebolg', 'lance', 48, -11, 'feuRose', (P, gros, t, s, ph, o) => { // l'échine d'un monstre marin : des vertèbres pour hampe, trente épines en arrière
    const q0 = queue(o, -25); P.begin().limb(q0, 0, 1, 20, 0, 1.1).commit('emOs', { bias: -.16 }); for (let x = q0; x < 19; x += 2.7) { P.begin(.3).ball(x, 0, 1.35, 1.7).commit('emOs', { edge: 1, bias: -.02 }); if (x < -14 || x > 4) P.begin().lock(x, -1.2, -1.8, -2.6 - (x > 4 ? (x - 4) * .12 : 0), 1.2, .4).commit('emOs', { edge: 1, bias: .04 }); }
    for (let i = 0; i < 8; i++) miroir((q) => { const x = 19 + i * 3.4 + (q > 0 ? 1.5 : 0), l = 8.4 - i * .72; P.begin().lock(x, q * 1.4, -l * .82, q * l * .74, 2.7, q * -1.5).commit('emOs', { edge: i ? 1 : 2, bias: (q < 0 ? .08 : -.05) - .02 * (i & 1) }); if (i & 1 || gros) { const X = x - l * .82, Y = q * (1.4 + l * .74); fil(P, [[lerp(x, X, .62), lerp(q * 1.4, Y, .66)], [X, Y]], 'emR', .6, .5); } });
    const A = [[16, 0, 2], [22, 0, 2.5], [30, 0, 2.4], [38, 0, 2.2], [48.4, 0, .1]]; epee(P, 'emOs', A, t, { n: 3, grain: 'pierre', fil: .7 }); veine(P, [[17, 0, .7], [26, 0, .95], [36, 0, .7], [44, 0, .1]], 'emR'); if (gros) for (let x = 20; x < 42; x += 2.8) fil(P, [[x, -1.6], [x + 1, 0], [x, 1.6]], 'emOs', .24, .3);
    for (const x of [12, 14, 16]) P.begin().limb(x, -1.7, .8, x + .5, 1.7, .8).commit('leather', { edge: 1 }); virole(P, 18, 2.2, t, .7); manche(P, -13, -8, 1.8, 'leather', 'emSang'); manche(P, -3, 3, 1.8, 'leather', 'emSang'); goutte(P, 'emOs', q0, 0, PI, 5, 2.8); ruban(P, 'emSang', 13, 1.6, PI * .62, 7, .8, ph, { k: .4, pointe: 1, bias: .2 }); scintille(P, A, 'emR', ph);
  });

  arme('trident', 'lance', 49, -11, 'feuGlace', (P, gros, t, s, ph, o) => { // trois dents, chacune une marée ; du corail a poussé dessus
    const w = ph == null ? .2 : ph, q0 = queue(o, -26); P.begin().limb(q0, 0, 1.4, 26, 0, 1.5).commit('emAbysse', { bias: -.1 }); if (gros) for (let x = q0 + 1; x < 25; x += 2.4) fil(P, [[x, -1.3], [x + 1.2, 1.3]], 'emAbysse', .9, .3);
    for (const [x, q, k] of [[20, -1, 1], [23, 1, 1.15], [16, 1, .7]]) for (const [a, l] of [[2.3, 6], [1.75, 7.4], [2.8, 4.6]]) { const X = x + cos(a) * l * k, Y = q * sin(a) * l * k; P.begin(.3).limb(x, q, 1.1, lerp(x, X, .6), lerp(q, Y, .5), .9).limb(lerp(x, X, .6), lerp(q, Y, .5), .9, X, Y, .6).ball(X, Y, .85).commit('emCorail', { edge: 1, bias: q < 0 ? .06 : -.05 }); if (gros) P.dot(X, Y, 'emCorail', .95); }
    for (const [d, r, g] of ph == null ? [] : [[0, 5, .5], [.4, 7.6, .35]]) { const A = []; for (let j = 0; j <= 14; j++) { const u = j / 14, y = lerp(-12, 12, u); A.push([33 + r * .5 + sin((u * 1.4 + w + d) * TAU) * 1.5 - abs(y) * .18, y]); } trace(P, A, 'emG', (u) => (u > .3 && u < .7 ? g + .25 : g), .8); } // une vague passe entre les dents
    miroir((q) => { ligne(P, 'emAbysse', [[26.6, 0, 2.2], [27, q * 5.2, 2.2], [30.4, q * 9.6, 2.1], [36, q * 10.6, 1.9], [42, q * 9.4, 1.4]], { b: 1.7, bias: q < 0 ? .02 : -.06 }); epee(P, 'emAbysse', [[36.4, q * 10.8, .9], [38.6, q * 10.4, 3.4], [41, q * 9.8, 2.6], [48, q * 8, .1]], t, { n: 0, fil: .7, bias: .04 }); fil(P, [[28, q * 5.6], [31, q * 9.4], [36, q * 10.4]], 'gold', .8, .45); if (gros) for (const [x, y] of [[28.8, 6.8], [33.2, 10.2]]) boule(P, 'emL', x, q * y, .6, .6, 0, { edge: 0, glow: .7 }); });
    P.begin().limb(27, 0, 2.1, 42, 0, 1.7).commit('emAbysse'); epee(P, 'emAbysse', [[37.6, 0, 1], [40, 0, 4.4], [43, 0, 3.2], [51.4, 0, .1]], t, { n: 0, fil: .8, bias: .06 }); fil(P, [[29, 0], [47, 0]], 'emG', .7, .6);
    for (const a of [-1.1, -.55, 0, .55, 1.1]) P.begin().lock(25, sin(a) * 1.6, cos(a) * 6, sin(a) * 6.4, 2.8).commit('gold', { edge: 1, bias: a < 0 ? .06 : -.06 }); boule(P, 'gold', 25.4, 0, 2.2, 2.6); boule(P, 'emL', 26, 0, 1.6, 1.6, 0, { edge: 1, glow: .62 }); P.dot(25.6, -.6, 'emL', .99); // la coquille et sa perle
    virole(P, 22, 2, t, .7); manche(P, -13, -8, 1.8, 'emLapis', 'gold'); manche(P, -3, 3, 1.8, 'emLapis', 'gold'); goutte(P, 'gold', q0, 0, PI, 4.6, 3); boule(P, 'gold', q0, 0, 1.8); scintille(P, [[30, 0, 9], [47, 0, 7]], 'emG', ph);
  });

  arme('ruyi', 'lance', 51, -11, 'feuOr', (P, gros, t, s, ph, o) => { // du fer noir cerclé d'or. Il grandit : chaque tronçon est plus gros que le précédent, et la lumière sort des joints
    const w = ph == null ? .25 : ph, q0 = queue(o, -26, -12), bloc = (a, b, r, m, bias, r2 = r) => P.begin().poly([[a, -r], [b, -r2], [b, r2], [a, r]], { bevel: r * .95 }).commit(m, { bias: bias || 0 });
    bloc(q0 - 1, q0 + 4, 2.7, 'gold'); boule(P, 'gold', q0 - 1.4, 0, 1.4, 2);
    [[q0 + 4, 11, 1.6], [12.6, 23.6, 2.7], [25.4, 38, 4]].forEach(([a, b, r], i) => {
      bloc(a, b, r, 'capNoir', .02); const N = i ? (i === 1 ? 'hxt' : 'dhx') : 'tx'; if (gros) graver(P, N, a + (i ? 4 : 15) , b - (i ? 3.6 : 2.4), 0, r * .62, 'emO', .5 + .4 * sin((w + i * .2) * TAU)); else for (let x = max(4.6, a + 4); x < b - 2; x += 2.4) P.line(x, -r * .5, x, r * .4, 'emO', .6);
      if (i) { bloc(a, a + 2.4, r + .7, 'gold', .04); if (gros) fil(P, [[a + 1.2, -r - .3], [a + 1.2, r + .3]], 'gold', .15, .35); } bloc(b - 2, b, r + .7, 'gold', -.02);
      P.begin().poly([[b, -r - .2], [b + 1.6, -r - .8], [b + 1.6, r + .8], [b, r + .2]], { bevel: 0 }).commit('emO', { edge: 1, glow: .56 + .3 * sin((w - i * .2) * TAU) });
    });
    bloc(39.6, 49, 5.2, 'gold'); for (const [x, m] of [[40.6, 'gold'], [48, 'gold']]) bloc(x - 1.1, x + 1.1, 6, m, .08); P.begin().poly([[42.4, -5.4], [43, -5.4], [43, 5.4], [42.4, 5.4]], { bevel: .3 }).commit(METALS[t], { edge: 0, bias: .1 }); bloc(49.2, 51.6, 4.6, 'gold', .1, 3);
    P.begin(.5).ball(45.4, 0, 1.5, 1.7).ball(44.8, -2.3, 1.1, 1.3).ball(44.8, 2.3, 1.1, 1.3).commit('emLaque', { edge: 1 }); if (gros) { P.dot(45.4, 0, 'emO', .95); miroir((q) => fil(P, spirale(44.8, q * 2.3, .8, 1, q), 'gold', .9, .3)); }
    manche(P, -13, -8, 1.9, 'emLaque', 'gold'); manche(P, -3, 3, 1.9, 'emLaque', 'gold');
    if (ph != null) miroir((q) => { for (const d of [0, .5]) { const u = pas(w + d, 1); trace(P, [[38 + u * 5, q * (7 + u * 3.4)], [49 + u * 5, q * (7 + u * 3.4)]], 'emO', .8 - u * .7, .5, 0); } }); scintille(P, [[14, 0, 2], [46, 0, 5]], 'emO', ph); // l'écho de sa vraie taille
  });

  arme('dragon-vert', 'lance', 51, -11, 'feuVert', (P, gros, t, s, ph, o) => { // la lame sort de la gueule d'un dragon
    const w = (ph || 0) * TAU, q0 = queue(o, -26); P.begin().limb(q0, 0, 1.4, 24, 0, 1.5).commit('capNoir', { bias: .04 }); for (let x = q0 + 6; x < 20; x += 7.5) { if (abs(x) < 4) continue; P.begin().poly([[x - .8, -2], [x + .8, -2], [x + .8, 2], [x - .8, 2]], { bevel: .7 }).commit('gold', { edge: 1 }); } if (gros) for (let x = 5; x < 17; x += 2) fil(P, [[x, -1.2], [x + 1, 1.2]], 'emV', .3, .3);
    for (let i = 0; i < 5; i++) ruban(P, 'emLaque', 18, 1.4, PI * (.42 + i * .07), 10 - i * .6, 1, (ph || 0) + i * .12, { k: .5, pointe: 1, edge: 1, bias: .06 - i * .05 }); boule(P, 'gold', 18, 1.6, 1.6, 1.6); // la houppe rouge
    goutte(P, 'emJade', 33, -2.4, -2.3, 9.4, 3.4, { bias: -.06 }); const H = [[26, -1.4], [31, -2.8], [37, -4.6], [42.6, -8.4], [47, -14.6]], F = [[47, -14.6], [51.8, -8], [53, -.4], [50, 7], [44, 12.2], [36.6, 13.6], [30, 10.8], [32.4, 7], [26, 2.4]], h = lisse(H, 4), f = lisse(F, 5); const id = P.begin().poly(h.concat(f), { bevel: 5.5 }).commit('emJade', { bias: -.1 });
    { const e = f.slice(0, 29).map(([x, y]) => { const a = atan2(y - .6, x - 36); return [x - cos(a) * 1.7, y - sin(a) * 1.7]; }); P.begin().poly(f.slice(0, 29).concat(env(e)), { bevel: .8 }).commit(METALS[t], { edge: 0, bias: .12, grain: false }); fil(P, e, 'emJade', .18, .35); } // le tranchant
    veine(P, [[32, -.2, .4], [38, -1.6, .8], [43.6, -4, .8], [47.4, -9.4, .1]], 'emV', { t: .4 }); if (gros) { for (const [x, y, a] of [[37.4, 3.6, 0], [43.4, 1.6, 1], [40.6, 7.4, 2], [46.6, -3.4, 0]]) fil(P, spirale(x, y, 1.7, 1.3, a), 'emV', .5, .4); P.sillon(lisse([[31, -1.6], [37, -3.2], [42.6, -6.8], [46.4, -11.6]], 3), .4, -.2, [id]); } else { P.dot(37, 3, 'emV', .5); P.dot(41, 2, 'emV', .5); }
    miroir((q) => { ligne(P, 'gold', [[23, q * 4, 1.3], [18, q * 7.4, 1.1], [13, q * 7.6 + (q < 0 ? -3 : 0), .1]], { b: .9, bias: q < 0 ? .05 : -.06 }); }); for (const [x, y, a, l] of [[22, -5, -2.75, 10], [20, -3, 3.3, 9.6], [19.4, 0, 3.05, 8.4], [19.6, 3, 2.7, 8.6], [23, 5, 2.4, 7]]) goutte(P, 'emFeuille', x, y, a + sin(w + x) * .06, l, 3.6, { edge: 1, bias: y < 0 ? .08 : -.06 }); // cornes et crinière
    po(P, 'gold', [[19, .8], [24, 1.8], [29, 3.6], [35, 6], [34.6, 8], [29, 7.6], [23.6, 5.4], [19, 3.6]], { b: 1.4, bias: -.1 }); po(P, 'gold', [[18.4, 1.6], [18.4, -3.2], [22, -6.4], [26.4, -6.4], [30, -5.2], [35.6, -5.8], [37, -3.8], [34, -2], [28, -1], [24.6, .8]], { b: 2.2 });
    for (const [x, y, l] of [[29, -1.4, 2.6], [32, -1.8, 2.8], [35, -2.8, 3.4]]) P.begin().lock(x, y, .2, l, 1.3).commit('fang', { edge: 1 }); for (const [x, y] of [[29, 4.2], [32.4, 5.4]]) P.begin().lock(x, y, .4, -2.8, 1.4).commit('fang', { edge: 1 }); boule(P, 'gold', 35.2, -5.8, 1.5, 1.2, 0, { edge: 1, bias: .1 }); goutte(P, 'gold', 26.6, -5.6, -2.7, 4.6, 2, { edge: 1, bias: .14 });
    boule(P, 'ink', 26.6, -3.8, 1.7, 1.2, .2, { edge: 0, bias: .1 }); boule(P, 'emV', 26.8, -3.7, 1.1, .8, 0, { edge: 0, glow: .7 }); P.dot(26.8, -3.8, 'emV', .97); trace(P, lisse([[34, -4.4], [37, -8 + sin(w)], [33, -10.4], [29, -9.6 + sin(w + 1)]], 4), 'gold', .85, .5, 0); virole(P, 20.4, 2.5, t, .7);
    manche(P, -13, -8, 1.8, 'emFeuille', 'gold'); manche(P, -3, 3, 1.8, 'emFeuille', 'gold'); epee(P, 'emJade', [[q0, 0, 1.6], [q0 - 2, 0, 1.8], [q0 - 7, 0, .1]], t, { n: 0, fil: 0, bias: -.1 }); scintille(P, [[34, 0, 6], [48, 0, 7]], 'emV', ph);
  });

  arme('gungnir', 'lance', 52, -11, 'feuViolet', (P, gros, t, s, ph, o) => { // deux corbeaux la guident ; un seul œil, comme son maître
    const w = (ph || 0) * TAU, q0 = queue(o, -26); P.begin().limb(q0, 0, 1.3, 30, 0, 1.4).commit('m6', { bias: -.26 }); const S = []; for (let i = 0; i <= 60; i++) { const x = q0 + 1 + i / 60 * (24 - q0); S.push([x, sin(x * .74) * 1.3]); } for (let i = 1; i < S.length; i++) if (cos((S[i][0] - .3) * .74) > 0) fil(P, [S[i - 1], S[i]], 'emU', .55, .7); if (gros) graver(P, 'ftrhuf', 6, 20, 0, .8, 'emU', .97);
    const debout = !o.court && P.T[1] < -.8 * hypot(P.T[0], P.T[1]); miroir((q) => { // un corbeau de chaque côté : l'aile en arrière, le bec vers l'ennemi ; lance dressée, celui du côté du visage replie la sienne
      const plie = debout && q < 0; plumes(P, 'capNoir', 26, q * 3, plie ? 4 : 6, q * ((plie ? 2.5 : 1.62) + sin(w) * .05), q * ((plie ? 3 : 2.8) + sin(w) * .04), plie ? 11 : 17, plie ? 8 : 9, 4, { k: q * -2.2, fin: .1, d: .06, bias: q < 0 ? .1 : .03 }); po(P, 'capNoir', [[23.6, q * 1], [25, q * 5.6], [29.6, q * 8.4], [34, q * 9.2], [36.4, q * 7.6], [35.6, q * 5], [31.6, q * 2.6]], { b: 2, bias: q < 0 ? .12 : .04 }); po(P, 'gold', [[35.4, q * 9], [39, q * 8.4], [42.4, q * 6.2], [38, q * 6.4], [35.6, q * 5.8]], { b: 1, edge: 1 }); boule(P, 'emU', 34, q * 7.2, 1.1, 1, 0, { edge: 0, glow: .62 }); P.dot(34, q * 7.2, 'emU', .99); if (gros) { fil(P, [[36.4, q * 7.2], [41, q * 6.8]], 'ink', .1, .3); for (const v of [0, 1, 2]) fil(P, [[27 + v * 1.8, q * (4 + v * 1.2)], [25.6 + v * 1.8, q * (5.6 + v)]], 'capNoir', .7, .3); } });
    const A = [[29, 0, 1.4], [33, 0, 1.9], [36, 0, 3.4], [40, 0, 2.5], [46, 0, 1.6], [53, 0, .1]]; epee(P, 'm6', A, t, { n: 3, bias: .02, fil: .8 }); veine(P, [[33, 0, .5], [37, 0, 1], [43, 0, .6], [50, 0, .1]], 'emU', { t: .4 }); if (gros) { fil(P, [[35.4, -1.4], [37, 0], [35.4, 1.4]], 'emU', .97, .3); }
    po(P, 'gold', [[23.6, -1.8], [27, -3.4], [30.6, -1.9], [31.4, 0], [30.6, 1.9], [27, 3.4], [23.6, 1.8]], { b: 1.4 }); oeil(P, 27.4, 0, 1.9, 'emU', PI / 2, 'gold'); virole(P, 23, 2, t, .7); manche(P, -13, -8, 1.8, 'dark', 'm6'); manche(P, -3, 3, 1.8, 'dark', 'm6'); goutte(P, 'gold', q0, 0, PI, 5, 3); boule(P, 'gold', q0, 0, 1.7); scintille(P, A, 'emU', ph);
  });

  arme('foudre', 'lance', 49, -11, 'feuBleu', (P, gros, t, s, ph, o) => { // de la lumière pure, qui casse à chaque instant ; une seule chose à tenir : la poignée d'or
    const q0 = floor((ph == null ? .2 : ph) * 6), al = (i, j) => (hash2(q0 * 13 + i, j + 5) - .5), c0 = -5;
    const eclair = (Z, k, clair) => { const L = Z.map(([x, y, w], i) => [x, y + (i && i < Z.length - 1 ? al(i, floor(k * 9) + floor(abs(x))) * 2 : 0), w]), B = bords(L); P.begin().poly(B.h.concat(env(B.b)), { bevel: 0 }).commit('emB', { glow: clair ? .36 : .2 }); const b = bords(L, .8); P.begin().poly(b.h.concat(env(b.b)), { bevel: 0 }).commit('emB', { edge: 0, glow: clair ? .72 : .5 }); fil(P, L, 'emB', .99, clair ? 1.2 : .6); };
    for (const [d, n] of [[1, 1], [-1, o.court ? .56 : .66]]) { const X = (x) => c0 + d * (9 + x * n), y = (v) => v * (.5 + n * .5); miroir((q) => { eclair([[X(-1), q * 1.4, 1.5], [X(6), y(q * 7.4), 1.7], [X(9.4), y(q * 4.6), 1.6], [X(17), y(q * 11.4), 1.5], [X(20), y(q * 8.2), 1.2], [X(30), y(q * 10), .1]], q + 3 + d, 0); }); eclair([[X(-2), 0, 2.9], [X(9), y(-4.8), 2.9], [X(12), y(2.4), 2.8], [X(23), y(-4), 2.5], [X(26.4), y(3), 2.2], [X(36), y(-1.6), 1.3], [X(45), y(.6), .1]], 2 + d, 1); }
    for (const [d, g] of [[1, .04], [-1, -.06]]) for (const a of [-.95, .95, -.48, .48, 0]) { P.begin().lock(c0 + d * 7.4, sin(a) * 1.8, d * cos(a) * 7.6, sin(a) * 7.4, 3, d * a * -1.4).commit('gold', { edge: 1, bias: (a < 0 ? .08 : -.04) + g }); if (gros) fil(P, [[c0 + d * (8.4), sin(a) * 2.6], [c0 + d * (7.4 + cos(a) * 5.6), sin(a) * 7]], 'gold', .25, .3); } // deux calices d'or
    P.begin().limb(c0 - 7, 0, 1.9, c0 + 7, 0, 1.9).commit('gold', { bias: -.04 }); for (const x of [-7.4, 7.4]) boule(P, 'gold', c0 + x, 0, 1.7, 2.8); virole(P, c0 + 5.4, 2.4, t, .6); virole(P, c0 - 5.4, 2.4, t, .6); manche(P, c0 - 4, c0 + 4, 1.9, 'emLapis', 'gold'); if (!o.court) manche(P, -3, 2, 1.9, 'emLapis', 'gold');
    if (ph != null) for (let j = 0; j < 4; j++) { const x = c0 + (hash2(q0, j) - .4) * 60, d = hash2(q0, j + 9) < .5 ? -1 : 1, A = [[x, d * 5]]; for (let i = 0; i < 3; i++) A.push([A[i][0] + (hash2(q0 + i, j + 2) - .5) * 9, A[i][1] + d * (1.4 + hash2(q0 + i, j + 7) * 3)]); trace(P, A, 'emB', .7, .5, 0); } scintille(P, [[10, 0, 6], [40, 0, 5]], 'emB', ph);
  });

  /* ================= LA DERNIÈRE ================= */
  arme('heritiere', 'lame', 47, -6, 'feuOr', (P, gros, t, s, ph) => { // née d'une enclume et de beaucoup de coups : la pointe est encore rouge, l'enclume sert de garde, le marteau de pommeau
    const w = ph == null ? .3 : ph; ruban(P, 'scarf', -9.6, 1, PI * .74, 13, 1.5, ph, { k: -.5 }); ruban(P, 'scarf', -9.6, 1, PI * .9, 10, 1.2, ph, { k: -.7, d: 1.2, bias: -.12 });
    const A = [[5, 0, 3.4], [9, 0, 4.2], [20, 0, 3.9], [31, 0, 4.4], [38, 0, 3.8], [47.4, 0, .1]], L = epee(P, 'emBlanc', A, t, { grain: 'emMartele', bias: -.06, fil: 1 });
    const chaud = (x0, g, e) => { const Q = bords(L.filter(([x]) => x > x0), e), z = [[x0 + 3.4, 3], [x0 + .6, 1.4], [x0 + 3, .2], [x0, -1.2], [x0 + 2.6, -3]].map(([x, y]) => [x, y]); P.begin().poly(Q.h.concat(env(Q.b), z), { bevel: 0 }).commit('emF', { edge: 0, glow: g }); }; chaud(29.6, .22, 0); chaud(33.4, .4, .35); chaud(37.4, .58, .7); chaud(41, .8, .9); // le métal refroidit par paliers
    P.begin().poly([[7, -1.7], [30, -1.5], [33, 0], [30, 1.5], [7, 1.7]], { bevel: .5 }).commit('gold', { edge: 1, bias: -.1 }); [['j7', 9.4], ['j3', 14], ['j0', 18.6], ['j2', 23.2], ['j4', 27.8]].forEach(([j, x], i) => { boule(P, j, x, 0, 1.75 - i * .06, 1.35, 0, { edge: 1 }); P.dot(x - .4, -.4, 'eyewhite', .98); if (gros) fil(P, [[x + 1.9, -.9], [x + 2.7, 0], [x + 1.9, .9]], 'gold', .95, .3); }); // les cinq pierres
    manche(P, -9, 2, 1.45, 'leather', 'scarf'); // la garde : une enclume couchée, la table vers la lame
    P.begin().poly([[5.8, -5], [5.4, -8], [2.6, -12.6], [1.8, -8], [2.2, -4.4], [.8, -2.6], [-.6, -4], [-1.6, -4], [-1.6, 4], [-.6, 4], [.8, 2.6], [2.2, 4.2], [2.2, 8.6], [5.8, 8.6]], { bevel: 1.4 }).commit('iron', { bias: .04 }); P.begin().poly([[4.6, -5.4], [6.4, -5.4], [6.4, 9], [4.6, 9]], { bevel: .6 }).commit(METALS[t], { edge: 1, bias: .08 }); if (gros) { boule(P, 'ink', 3.8, 7, .55, .55, 0, { edge: 0 }); fil(P, [[2.4, -5], [2.6, -10.6]], 'iron', .95, .3); }
    { const E5 = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = i & 1 ? 1.1 : 2.7; E5.push([3 + cos(a) * r, sin(a) * r]); } P.begin().poly(E5, { bevel: 0 }).commit('emO', { glow: .62 }); if (gros) boule(P, 'emO', 3, 0, .8, .8, 0, { edge: 0, glow: .96 }); } // l'étoile
    P.begin().poly([[-14.8, -4.6], [-10.4, -4.6], [-10, -3.4], [-10, 3.4], [-10.4, 4.6], [-14.8, 4.6], [-15.2, 3.4], [-15.2, -3.4]], { bevel: 1.3 }).commit('iron', { bias: .06 }); for (const y of [-2.6, 2.6]) P.begin().poly([[-15.4, y - .7], [-9.8, y - .7], [-9.8, y + .7], [-15.4, y + .7]], { bevel: .5 }).commit('gold', { edge: 1 }); P.dot(-12.6, 0, 'emO', .95);
    if (ph != null) for (let i = 0; i < 6; i++) { const u = pas(w + i / 6, 1), q = i & 1 ? 1 : -1; grain1(P, 34 + i * 2.2 + u * 3, q * (2 + u * 9), 'emF', .95 - u * .7); if (u < .3) grain1(P, 35 + i * 2.2 + u * 3, q * (2 + u * 9), 'emF', .6); } scintille(P, A, 'emO', ph, 4);
  });


  /* ================= SERVICE ================= */
  const id = (g) => (g && g.emb && E[g.emb] ? g.emb : ''), phase = (p) => (p ? pas((p.scarf ? p.scarf.ph / TAU : p.ph || 0), 1) : 0);
  /* dessine une arme emblématique dans le repère T (ou le repère en cours) */
  RIG.dessinEmbleme = (P, id, t, T, seconde) => dessin(P, id, t, T, seconde, undefined, {}); // dans un crayon à soi
  function dessin(P, nom, t, T, seconde, ph, o) { const e = E[nom], s = P.T; if (T) P.use(T); e.f(P, P.fin || P.echelle() > 1.8, clamp(t | 0, 0, 9), seconde ? 1 : 0, ph, o || {}); if (T) P.use(null); else P.T = s; }
  const fiche = (nom, seconde) => { const e = E[nom]; return { L: seconde && e.L2 ? e.L2 : e.L, two: e.two, paire: e.fam === 'jumelles', lueur: e.lueur }; };
  /* une arme aussi longue ne traverse pas le plancher : elle se couche un peu, et sa pointe racle */
  function relever(T, L) { if (!T || T[5] > 0 || T[5] + T[1] * L < 2.5) return T; const s = clamp((1 - T[5]) / L, -1, 1), a = Math.asin(s); return xf(T[4], T[5], T[0] < 0 ? PI - a : a); }
  { const armer0 = RIG.armer, fiche0 = RIG.ficheArme, forme0 = RIG.formeDe;
    RIG.armer = (P, g, T, seconde, p) => { const n = id(g); if (!n) return armer0(P, g, T, seconde); dessin(P, n, seconde && g.arme2 != null ? g.arme2 : g.arme, p ? relever(T, fiche(n, seconde).L) : T, seconde, phase(p)); };
    RIG.ficheArme = (g, seconde) => { const n = id(g); return n && g.arme >= 0 ? fiche(n, seconde) : fiche0(g, seconde); };
    RIG.formeDe = (g, seconde) => { const n = id(g); return n ? 'emb-' + n : forme0(g, seconde); }; }
  RIG.EMBLEME = { dessin, fiche, LUEURS: LU };

  /* ================= IMAGES ================= */
  const JOUR = [-.45, -.75, .5], CADRE = {};
  /* la boîte qu'occupe l'arme en diagonale, dans son repère : [milieu x, milieu y, demi-étendue], mesurée une fois */
  function poseDe(e, P, t, T, ph, o) { // une paire s'ouvre en V ; une arme seule monte vers la droite
    if (e.fam === 'jumelles') { const d = e.ecart || 5, a = -(e.angle || 1.02); dessin(P, e.id, t, mul(T, mul(xf(-d, 6.6), mul([-1, 0, 0, 1, 0, 0], xf(0, 0, a)))), 1, ph, o); dessin(P, e.id, t, mul(T, xf(d, 6.6, a)), 0, ph, o); } else dessin(P, e.id, t, mul(T, xf(0, 0, -PI / 4)), 0, ph, o);
  }
  function cadre(e, o, cle) { const c = e.id + cle; if (CADRE[c]) return CADRE[c]; const P = new Pen(220, 220, 110, 110); poseDe(e, P, 2, xf(0, 0, 0, 1.2), undefined, o); const f = P.frame(); return (CADRE[c] = [(f.w / 2 - f.ax) / 1.2, (f.h / 2 - f.ay) / 1.2, f.w / 2.4, f.h / 2.4]); }
  /* l'arme peinte seule dans L × H : rend l'image et sa forme pleine */
  function peindre(nom, L, H, marge, t, ph, o, fin, autour) { // rien n'est coupé : si le trait touche le bord, on recadre et on repeint (jamais en pleine boucle : l'arme sauterait)
    if (ph === undefined) { const c = nom + ':' + L + ':' + H + (o.court ? 'c' : ''), libre = L < 40 ? 1 : 2; for (let n = 0; ; n++) { const j = AJUSTE[c] || [1, 0, 0], q = peint(nom, L, H, marge, t, ph, o, fin, null, j), { f } = q, x0 = L / 2 - f.ax, y0 = H / 2 - f.ay, a = x0 - libre, b = L - libre - x0 - f.w, u = y0 - libre, v = H - libre - y0 - f.h; if (n > 5 || min(a, b, u, v) >= 0) return q; const g = a + b < 0 || u + v < 0 || n > 2 ? .965 : 1; AJUSTE[c] = [j[0] * g, j[1] + (b - a) / 2, j[2] + (v - u) / 2]; } }
    return peint(nom, L, H, marge, t, ph, o, fin, autour, [1, 0, 0]);
  }
  const AJUSTE = {};
  function peint(nom, L, H, marge, t, ph, o, fin, autour, [aj, dx, dy]) {
    const e = E[nom], [cx, cy, rx, ry] = cadre(e, o, o.court ? 'c' : ''), s = aj * min((L / 2 - marge) / rx, (H / 2 - marge) / ry), P = new Pen(L, H, L / 2, H / 2); P.light(...JOUR); P.fin = fin == null ? s >= 1.5 : fin; if (autour) autour(P, 0, s); const o1 = P.order; poseDe(e, P, t, xf(dx - cx * s, dy - cy * s, 0, s), ph, o); const seule = new Uint8Array(L * H); for (let i = 0; i < seule.length; i++) seule[i] = P.mat[i] && P.ord[i] > o1 && !(P.flag[i] & NOLINE) ? 1 : 0; if (autour) { P.use(null); autour(P, 1, s); } P.finish({ rim: [1, 1] }); return { P, s, seule, f: P.frame() };
  }
  const u32 = (c, a = 255) => ((a << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  RIG.JOBS.iconeEmbleme = (nom, n, o = {}) => {
    const e = E[nom], { f, P } = peindre(nom, n, n, n < 40 ? 1.5 : 2.5, o.t == null ? 5 : o.t, undefined, { court: 1 }), px = new Uint32Array(n * n), R = RIG.BY[e.lueur].ramp, plein = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) if (P.mat[i]) plein[i] = 1;
    if (o.vide) { // sa silhouette, bordée de sa couleur
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x; if (!plein[i]) continue; const bord = !x || !y || x === n - 1 || y === n - 1 || !plein[i - 1] || !plein[i + 1] || !plein[i - n] || !plein[i + n]; px[i] = bord ? u32(R[(x + y) % 5 < 3 ? 1 : 0]) : u32(R[0].map((v, k) => round(v * .16 + [16, 14, 26][k] * .8))); } return { w: n, h: n, px };
    }
    const D = halo(plein, n, n), r = n < 40 ? 1 : n < 80 ? 2 : 4; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, d = D[i]; if (plein[i] || d > r) continue; if (d <= r / 2) px[i] = u32(R[1], 92); else if ((x + y) & 1) px[i] = u32(R[1], 60); } // le halo : une bande franche, puis une trame
    RIG.draw(px, n, n, f, n / 2, n / 2, { rim: R[3], rimK: .5 }); return { w: n, h: n, px };
  };
  RIG.JOBS.pieceEmbleme = (nom, n) => peindre(nom, n, n, 1.5, 5, undefined, { court: 1 }).f; // la même, sans halo, éclairée par la scène où elle est posée
  /* la distance à la forme, en pixels */
  function halo(plein, w, h) { const D = new Float32Array(w * h).fill(99); for (let i = 0; i < D.length; i++) if (plein[i]) D[i] = 0; const p = (i, j, d) => { if (D[j] + d < D[i]) D[i] = D[j] + d; }; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) p(i, i - 1, 1); if (y) { p(i, i - w, 1); if (x) p(i, i - w - 1, 1.4); if (x < w - 1) p(i, i - w + 1, 1.4); } } for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) p(i, i + 1, 1); if (y < h - 1) { p(i, i + w, 1); if (x < w - 1) p(i, i + w + 1, 1.4); if (x) p(i, i + w - 1, 1.4); } } return D; }

  /* ================= L'APPARAT =================
     L'arme en grand, et ce qu'elle fait au monde autour d'elle. Douze images qui bouclent : tout ce qui bouge avance d'un nombre entier de tours. */
  const EFFET = { harpe: 'pierre', kusanagi: 'vent', gram: 'eau', durandal: 'lumiere', tyrfing: 'sang', excalibur: 'lumiere', nemee: 'pierre', labrys: 'sang', sharur: 'etoile', dagda: 'nature', volcan: 'feu', mjollnir: 'foudre', fenrir: 'glace', hydre: 'poison', icare: 'feu', furies: 'sang', 'soleil-lune': 'etoile', ganmo: 'glace', gaebolg: 'sang', trident: 'eau', ruyi: 'lumiere', 'dragon-vert': 'dragon', gungnir: 'etoile', foudre: 'foudre', heritiere: 'heritage' };
  /* un bruit qui boucle : la grille se répète tous les n rangs en y */
  const boucle = (x, y, n) => { const ix = floor(x), iy = floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), h = (i, j) => hash2(i + 91, pas(j, n) + 17); return lerp(lerp(h(ix, iy), h(ix + 1, iy), u), lerp(h(ix, iy + 1), h(ix + 1, iy + 1), u), v); };
  RIG.JOBS.apparatEmbleme = (nom, L = 150, H = 130, i = 0, o = {}) => {
    L -= L & 1; H -= H & 1; // des côtés pairs : le crayon se centre sur un pixel entier
    const e = E[nom], t = pas(i, 12) / 12, ph = t * TAU, px = new Uint32Array(L * H), R = RIG.BY[e.lueur].ramp, cx = L / 2, cy = H / 2, k = min(L / 150, H / 130), Z = EFFET[nom], S1 = (d = 0, n = 1) => sin(ph * n + d);
    const met = (x, y, c, a = 255) => { x = floor(x); y = floor(y); if (x < 0 || y < 0 || x >= L || y >= H) return; const j = y * L + x; if ((px[j] >>> 24) <= a) px[j] = u32(c, a); };
    const trait = (Q, c, a, w = 1) => { for (let q = 1; q < Q.length; q++) { const [x0, y0] = Q[q - 1], [x1, y1] = Q[q], n = max(1, Math.ceil(max(abs(x1 - x0), abs(y1 - y0)))); for (let j = 0; j <= n; j++) for (let v = 0; v < w; v++) met(lerp(x0, x1, j / n) + (v & 1), lerp(y0, y1, j / n) + (v >> 1), c, a); } };
    const etoile = (x, y, z, C = R) => { if (z <= .1) return; met(x, y, C[5]); if (z > .35) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) met(x + a, y + b, C[4]); if (z > .75) for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) met(x + a, y + b, C[3], 200); };
    const monte = (N, C, sens = 1, vie = .9) => { for (let j = 0; j < N; j++) { const u = pas(t * (1 + (j & 1)) + hash2(j, 3), 1), x = L * (.08 + .84 * hash2(j, 7)) + sin(ph + j * 2.4) * 3; if (u > vie) continue; const y = sens > 0 ? H * (1 - u) : H * u; met(x, y, C[u < .3 ? 4 : u < .6 ? 3 : 2]); if (j % 3 === 0) { met(x + 1, y, C[3]); met(x, y + 1, C[2]); } } };
    /* derrière tout : un disque de lueur, en trois paliers tramés, qui respire */
    { const r0 = (52 + 3 * S1()) * k; for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const d = hypot(x - cx, (y - cy) * 1.06) + (boucle(x * .06, y * .06 + t * 3, 3) - .5) * 9; if (d > r0 * 1.16) continue; const q = d / r0; if (q < .56) met(x, y, R[1], 84); else if (q < .8) met(x, y, R[0], 92); else if (q < 1) met(x, y, R[0], (x + y) & 1 ? 84 : 44); else if (((x + y) & 1) && (y & 1)) met(x, y, R[0], 60); } }
    const fl = (haut, dens, C) => { for (let x = 0; x < L; x++) for (let y = 0; y < H; y++) { const d = H - y, X = x + sin(y * .12 + ph) * 3, q = boucle(X * .085, y * .05 + t * 5, 5) * 1.2 + boucle(X * .2, y * .12 + t * 5, 5) * .3 - d / haut * dens - (2 * (x - cx) / L) ** 4 * 1.1; if (q > .82) met(x, y, C[4]); else if (q > .64) met(x, y, C[3]); else if (q > .5) met(x, y, C[2]); else if (q > .38) met(x, y, C[1], 210); else if (q > .3 && ((x + y) & 1)) met(x, y, C[0], 180); } };
    let autour = null;
    if (Z === 'lumiere' || Z === 'heritage') { const N = 16, r1 = 67 * k; for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) { const dx = x - cx, dy = (y - cy) * 1.14, d = hypot(dx, dy); if (d < 8 || d > r1 * 1.1) continue; const a = atan2(dy, dx) / TAU * N + t * 2, n = pas(floor(a), N), v = abs(a - floor(a) - .5) * 2, g = 1 - d / (r1 * (n & 1 ? 1.08 : .8)); if (g <= 0 || v > .2 + g * .34) continue; met(x, y, R[v < .1 && g > .4 ? 3 : g > .5 ? 2 : 1], g > .6 ? 200 : g > .32 ? 150 : (x + y) & 1 ? 130 : 60); }
      for (let a = 0; a < TAU; a += .012) { const u = pas(a / TAU * 24 + t * 2, 1); if (u < .7) met(cx + cos(a) * 50 * k, cy + sin(a) * 50 * k, R[3], 200); if (u > .3 && u < .4) for (let q = 0; q < 3; q++) met(cx + cos(a) * (53 + q) * k, cy + sin(a) * (53 + q) * k, R[4], 220); } monte(18, R); for (let j = 0; j < 7; j++) etoile(L * (.1 + .8 * hash2(j, 31)), H * (.08 + .8 * hash2(j, 32)), sin(pas(t + hash2(j, 33), 1) * PI)); }
    if (Z === 'heritage') { // les étincelles du marteau, et les cinq pierres qui tournent
      for (let j = 0; j < 26; j++) { const u = pas(t * 2 + hash2(j, 41), 1), a = -PI * (.05 + .9 * hash2(j, 42)), v = (30 + 46 * hash2(j, 43)) * k, x = cx - 22 * k + cos(a) * v * u, y = cy + 26 * k + sin(a) * v * u + 40 * k * u * u; const C = RIG.BY.emF.ramp; met(x, y, C[u < .4 ? 5 : u < .7 ? 3 : 2]); met(x - cos(a), y - sin(a) - u, C[u < .5 ? 3 : 1], 200); }
      const G = ['j7', 'j3', 'j0', 'j2', 'j4']; autour = (P, av, s) => { for (let j = 0; j < 5; j++) { const a = [.3, 1.2, 3, 3.85, 4.75][j] + .08 * S1(j * 2), x = cos(a) * 62 * k, y = sin(a) * 50 * k + 2.4 * S1(j * 1.3); if (av) continue; P.begin().poly([[x, y - 5], [x + 3.4, y - 1], [x, y + 5], [x - 3.4, y - 1]], { bevel: 2.4 }).commit(G[j]); P.dot(x - 1, y - 2, 'eyewhite', .98); } }; }
    if (Z === 'pierre') { // des blocs en orbite, le sol fendu
      for (let j = 0; j < 9; j++) { const a = j / 9 * TAU + .2, Q = [[cx + cos(a) * 26 * k, cy + sin(a) * 22 * k]]; for (let q = 1; q < 6; q++) Q.push([cx + cos(a + (hash2(j, q) - .5) * .34) * (26 + q * 8.4) * k, cy + sin(a + (hash2(j, q) - .5) * .34) * (22 + q * 8) * k]); const z = .5 + .5 * sin(ph + j * 2); trait(Q, R[z > .6 ? 3 : 2], 150 + 60 * z | 0, 2); trait(Q.slice(0, 4), R[z > .5 ? 5 : 3], 220); }
      autour = (P, av) => { for (let j = 0; j < 11; j++) { const a = j / 11 * TAU + .1 * S1(j * 1.3), m = 56 + 12 * hash2(j, 5), x = cos(a) * m * k, y = sin(a) * (m - 10) * k + S1(j * 2.1) * 3, r = (3 + 5 * hash2(j, 6)) * k; if ((sin(a) > .1) !== !!av) continue; const q = (b, f) => [x + cos(b) * r * f, y + sin(b) * r * f]; P.begin().poly([q(.2, 1.1), q(1.3, .8), q(2.4, 1.15), q(3.5, .9), q(4.7, 1.1), q(5.6, .8)], { bevel: r * .6 }).commit('stone', { bias: .14 }); P.path([q(.4, .6), q(2, .3), q(3.8, .7)], e.lueur, .6); } }; monte(12, R); }
    if (Z === 'vent') { for (let j = 0; j < 7; j++) { const y0 = H * (.1 + j * .135), rx = (46 + 16 * hash2(j, 2)) * k, a0 = ph + j * 1.9, Q = []; for (let a = 0; a <= 2.6; a += .08) Q.push([cx + cos(a0 + a) * rx, y0 + sin(a0 + a) * rx * .2]); for (let q = 1; q < Q.length; q++) { const u = q / Q.length; trait([Q[q - 1], Q[q]], R[u > .8 ? 5 : u > .45 ? 3 : 2], u > .3 ? 230 : 130, u > .35 ? 2 : 1); } }
      autour = (P, av) => { for (let j = 0; j < 12; j++) { const u = pas(t + j / 12, 1), a = ph * 1 + j * 2.6, x = cos(a) * (40 + 22 * hash2(j, 6)) * k, y = (H * .5 - u * H) * .94; if ((sin(a) > 0) !== !!av) continue; P.begin().lock(x, y, cos(a * 2) * 7, sin(a * 2) * 5, 3.2, 1.2).commit('emFeuille', { bias: .08 }); } }; }
    const d0 = (x, y) => hypot((x - cx) / (L * .47), (y - cy) / (H * .485)) + (boucle(x * .1, y * .1 + t * 3, 3) - .5) * .09; // le bord du médaillon, un peu irrégulier
    if (Z === 'eau') { for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) for (const [b, amp, n, d, c] of [[.66, 7, 2, 0, 1], [.78, 6, 3, 2, 2], [.9, 4, 2, 4, 3]]) { const u = x / L * TAU, h = H * b + sin(u * n + ph + d) * amp * k + sin(u * (n + 3) - ph + d) * 2; if (y > h && (d0(x, y) < 1 || (d0(x, y) < 1.06 && (x + y) & 1))) { met(x, y, R[y < h + 1.5 ? 5 : y < h + 4 ? c : c - 1], y < h + 4 ? 235 : 150 + c * 22); } }
      for (const [rx, yy, v] of [[60, -.02, 1], [48, .2, -1]]) for (let a = 0; a < TAU; a += .01) { const u = pas(a / TAU * 3 + v * t, 1), x = cx + cos(a) * rx * k, y = cy + yy * H + sin(a) * rx * .26 * k + sin(a * 4 + ph) * 2; if (u < .82) { met(x, y, R[u > .6 ? 5 : 3], 235); met(x, y + 1, R[2], 210); met(x, y + 2, R[1], 150); } } for (let j = 0; j < 14; j++) { const u = pas(t + hash2(j, 51), 1), x = L * (.1 + .8 * hash2(j, 52)) + (hash2(j, 53) - .5) * 20 * u, y = H * .74 - sin(u * PI) * (22 + 40 * hash2(j, 54)) * k; met(x, y, R[4]); met(x, y + 1, R[3]); if (j & 1) { met(x + 1, y, R[5]); met(x + 1, y + 1, R[3]); } } }
    if (Z === 'sang') { // trois entailles, l'une après l'autre ; des éclats montent
      for (let j = 0; j < 4; j++) { const u = pas(t + j / 4, 1), a = [-.5, .72, -1.15, .1][j], r = 84 * k, larg = 7 * sin(min(1, u * 2.2) * PI / 2) * (1 - u) ** .7 * k; if (u > .86) continue; for (let v = -1; v <= 1; v += .008) { const X = v * r, c = 12 * (1 - v * v) * (j & 1 ? 1 : -1), w = larg * (1 - v * v); if ((v + 1) / 2 > u * 3.4) break; for (let q = -w; q <= w; q += .7) { const x = cx + cos(a) * X - sin(a) * (c + q), y = cy + sin(a) * X + cos(a) * (c + q), z = abs(q) / (w || 1); met(x, y, R[(z < .3 ? 5 : z < .65 ? 3 : 1) - (u < .3 ? 0 : u < .55 ? 1 : z < .65 ? 2 : 1)], u < .6 ? 240 : 190); } } }
      autour = (P, av) => { for (let j = 0; j < 14; j++) { const u = pas(t + hash2(j, 61), 1), x = (hash2(j, 62) - .5) * L * .9 + S1(j) * 3, y = H * .5 - u * H, a = ph + j; if ((j & 1) !== av || u > .92) continue; P.begin().poly([[x + cos(a) * 3.6, y + sin(a) * 3.6], [x + cos(a + 2) * 1.8, y + sin(a + 2) * 1.8], [x + cos(a + 3.4) * 3, y + sin(a + 3.4) * 3]], { bevel: 1 }).commit(e.lueur, { glow: .3 + .5 * (1 - u) }); } }; }
    if (Z === 'etoile') { const N = 13, Q = Array.from({ length: N }, (_, j) => [L * (.05 + .9 * hash2(j, 71)), H * (.05 + .88 * hash2(j, 77))]); for (let j = 1; j < N; j++) { let b = 0, d = 1e9; for (let q = 0; q < j; q++) { const m = hypot(Q[q][0] - Q[j][0], Q[q][1] - Q[j][1]); if (m < d) { d = m; b = q; } } trait([Q[b], Q[j]], R[2], 130 + 70 * S1(j) | 0); } Q.forEach(([x, y], j) => etoile(x, y, .55 + .45 * S1(j * 1.7, 1 + (j & 1))));
      for (const [r, n, v] of [[56, 3, 1], [44, 8, -1]]) for (let a = 0; a < TAU; a += .01) { const x = cx + cos(a) * r * k, y = cy + (sin(a) * .34 - cos(a) * .3) * r * k, u = pas(a / TAU * n + v * t, 1); if (u < .8) { met(x, y, R[u > .6 ? 5 : u > .3 ? 3 : 2], 230); if (n === 3) met(x, y + 1, R[2], 170); } } if (nom === 'soleil-lune') { const q = pas(t * 1, 1); for (let a = 0; a < TAU; a += .02) for (const d of [0, 1]) met(cx + cos(a) * (18 + d) * k, cy - 34 * k + sin(a) * (18 + d) * k, R[d ? 3 : 5], 240); void q; for (let y = -17; y <= 17; y++) for (let x = -17; x <= 17; x++) if (hypot(x, y) < 17) met(cx + x * k, cy - 34 * k + y * k, [14, 12, 30], 245); } }
    if (Z === 'nature') { // une couronne vivante : deux lianes tressées, des feuilles, des fleurs
      autour = (P, av) => { if (av) return; const N = 72, pt = (a, s) => { const r = 55 + sin(a * 6 + s * PI) * 3.4 + sin(ph + a * 2) * .8; return [cos(a) * r * 1.08 * k, sin(a) * r * k]; };
        for (const s of [0, 1]) for (let j = 1; j <= N; j++) { const a = j / N * TAU, p0 = pt(a - TAU / N, s), p1 = pt(a, s); if (cos(a * 6 + s * PI) > .3 && s) continue; P.begin().limb(p0[0], p0[1], 1.8, p1[0], p1[1], 1.8).commit('emTourbe', { edge: 1, bias: .1 - s * .08 }); }
        for (let j = 0; j < 30; j++) { const a = j / 30 * TAU + .05, q = pt(a, j & 1), b = a + (j & 1 ? .9 : 2.5) + S1(j) * .16, l = (7.4 + 3.6 * hash2(j, 82)) * k; P.begin().lock(q[0], q[1], cos(b) * l, sin(b) * l, 5 * k, j & 1 ? 1.4 : -1.4).commit('emFeuille', { edge: 1, bias: (hash2(j, 83) - .4) * .24 }); P.path([[q[0] + cos(b) * 2, q[1] + sin(b) * 2], [q[0] + cos(b) * l * .8, q[1] + sin(b) * l * .8]], 'emFeuille', .92); }
        for (let j = 0; j < 8; j++) { const q = pt(j / 8 * TAU + .3, 0), g = 2.6 + .5 * S1(j * 1.6); P.begin(.3); for (let f = 0; f < 5; f++) { const b = f / 5 * TAU + j; P.ball(q[0] + cos(b) * g, q[1] + sin(b) * g, 2.1, 2.1); } P.commit('emBlanc', { edge: 1, bias: .1 }); P.begin().ball(q[0], q[1], 1.5).commit('emO', { edge: 0, glow: .6 }); } }; for (let j = 0; j < 14; j++) { const x = cx + sin(ph + j * 2.2) * (30 + 30 * hash2(j, 81)) * k, y = cy + cos(ph * (j & 1 ? 1 : -1) + j * 1.7) * 46 * k; etoile(x, y, .5 + .5 * S1(j, 2)); } }
    if (Z === 'feu') { fl(108 * k, .95, R === RIG.BY.emO.ramp ? RIG.BY.emF.ramp : R); monte(26, RIG.BY.emF.ramp, 1, .96); }
    if (Z === 'poison') { fl(96 * k, .9, [R[0], R[0], R[1], R[1], R[2]].map((c, j) => c.map((v) => v * (j < 2 ? .5 : .8) | 0))); for (let j = 0; j < 12; j++) { const u = pas(t + hash2(j, 91), 1), x = L * (.08 + .84 * hash2(j, 92)) + S1(j) * 2, y = H * (1.02 - u * .95), r = (2 + (j % 4) * 1.3) * (u > .88 ? 1.35 : 1); for (let a = 0; a < TAU; a += .16) if (u < .88 || floor(a * 3) & 1) met(x + cos(a) * r, y + sin(a) * r, R[u > .88 ? 5 : 3]); if (u < .88) met(x - r * .4, y - r * .4, R[5]); } monte(10, R); }
    if (Z === 'foudre') { const q = floor(t * 6), A = (x, y, X, Y, n, sd) => { const Q = [[x, y]]; for (let j = 1; j < n; j++) Q.push([lerp(x, X, j / n) + (hash2(sd + j, 3) - .5) * 22 * k, lerp(y, Y, j / n) + (hash2(sd + j, 9) - .5) * 10 * k]); Q.push([X, Y]); return Q; }; for (let j = 0; j < 5; j++) { if (hash2(q, j + 40) < .2) continue; const sd = q * 31 + j * 7, x = L * (.04 + .92 * hash2(sd, 1)), B = A(x, 0, L * (.1 + .8 * hash2(sd, 2)), H * (.7 + .3 * hash2(sd, 4)), 9, sd); for (const d of [-1, 2]) trait(B.map(([a, b]) => [a + d, b]), R[1], 170); trait(B, R[4], 255, 2); trait(B, R[5]); const m = B[4]; trait(A(m[0], m[1], m[0] + (hash2(sd, 5) - .5) * 60, m[1] + 30, 5, sd + 50), R[3], 230); }
      for (let a = 0; a < TAU; a += .012) { const r = (46 + (boucle(a * 3.8197, q, 6) - .5) * 12) * k; met(cx + cos(a) * r, cy + sin(a) * r, R[3], 220); if (hash2(floor(a * 9), q) > .5) met(cx + cos(a) * (r + 1), cy + sin(a) * (r + 1), R[5], 230); } monte(12, R); }
    if (Z === 'glace') { for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + PI / 6, c = cos(a), d = sin(a), b = (r, w) => [cx + c * r * k - d * w * k, cy + d * r * k + c * w * k]; trait([b(6, 0), b(54, 0)], R[3], 220, 2); for (const r of [22, 36, 49]) for (const s of [-1, 1]) trait([b(r, 0), b(r + 11 - r * .08, s * (12 - r * .1))], R[r === 36 ? 4 : 3], 200, 2); trait([b(14, -8), b(14, 8)], R[2], 180); }
      autour = (P, av) => { if (!av) for (let j = 0; j < 15; j++) { const b = PI / 2 + (7 - j) * .19, x = cos(b) * 58 * k, y = sin(b) * 58 * k, l = (15 + 19 * hash2(j, 14)) * k, a = b + PI + (hash2(j, 18) - .5) * .5; cristal(P, 'emGlace', x, y, a, l, 4.4 * k, { bias: -.06 + .1 * hash2(j, 15) }); } }; for (let j = 0; j < 22; j++) { const u = pas(t + hash2(j, 16), 1), x = L * hash2(j, 17) + sin(ph + j) * 3, y = H * u; if (j % 3) met(x, y, R[4]); else etoile(x, y, .5); } }
    if (Z === 'dragon') { // un dragon s'enroule autour d'elle : le corps derrière, une boucle devant la hampe, la tête au-dessus du tranchant
      const N = 96, A = []; for (let j = 0; j <= N; j++) { const u = j / N, a = -.3 + u * 4.5, r = 52 + 4.4 * sin(a * 5 - ph) * (1 - u * .5) - (u < .2 ? (.2 - u) * 50 : 0); A.push([cos(a) * r * 1.16 * k, sin(a) * r * .98 * k, u]); }
      const gros = (u) => (1 + 6.2 * Math.pow(sin(min(1, u * 1.1 + .02) * PI * .6), .9)) * k, dir = (j) => { const p = A[max(0, j - 1)], q = A[min(N, j + 1)]; return atan2(q[1] - p[1], q[0] - p[0]); };
      autour = (P, av) => { if (av) return; for (let j = 2; j < N; j += 4) { const [x, y, u] = A[j], a = dir(j) - PI / 2, l = gros(u) * 1.1 + 5; P.begin().lock(x, y, cos(a - .6) * l, sin(a - .6) * l, gros(u) * 1.1, 1).commit('emV', { edge: 1, glow: .26 }); } // la crête
        for (let j = 1; j <= N; j++) { const [x, y, u] = A[j], [X, Y] = A[j - 1]; P.begin().limb(X, Y, gros(u), x, y, gros(u)).commit('emEcaille', { edge: j % 3 ? 0 : 1, bias: j % 3 ? 0 : -.08 }); } { const B = A.map(([x, y, u], j) => { const a = dir(j) + PI / 2; return [x + cos(a) * gros(u) * .55, y + sin(a) * gros(u) * .55]; }); for (let j = 6; j < N; j++) if (j % 3) P.begin().limb(B[j - 1][0], B[j - 1][1], gros(j / N) * .3, B[j][0], B[j][1], gros(j / N) * .3).commit('gold', { edge: 0, bias: -.04 }); } // les écailles, le ventre d'or
        for (const j of [30, 66]) { const [x, y] = A[j], a = dir(j) + PI / 2 + .3 * S1(j); const X = x + cos(a) * 14 * k, Y = y + sin(a) * 14 * k; P.begin(.8).limb(x, y, 3.4 * k, X, Y, 2 * k).commit('emEcaille'); for (const b of [-.7, 0, .7]) P.begin().lock(X, Y, cos(a + b) * 7 * k, sin(a + b) * 7 * k, 2.6 * k, 0).commit('gold', { edge: 1, bias: .06 }); } // les pattes
        const [x, y] = A[N], T = P.T; P.T = mul(T, xf(x, y + 2 * k, dir(N) + .42 + .06 * S1(), 1.5 * k)); for (const [X, Y, b, l, m] of [[-4, 4, 2.9, 14, 'emFeuille'], [-4, 0, 3.3, 17, 'emFeuille'], [-2, -4, -2.7, 15, 'emFeuille'], [1, -5.6, -2.5, 12, 'gold'], [-2, -5, -2.9, 13, 'gold']]) P.begin().lock(X, Y, cos(b + .1 * S1(b)) * l, sin(b + .1 * S1(b)) * l, m === 'gold' ? 2.4 : 4.4, 1.6).commit(m, { edge: 1, bias: .04 });
        P.begin().poly(spline([[-5, 1], [2, 2.6], [10, 5.6], [9.6, 7.6], [1, 7.4], [-5, 5]], true, 3), { bevel: 1.4 }).commit('emEcaille', { bias: -.1 }); po(P, 'maw', [[0, 1], [10, 1], [9, 5], [1, 3.6]], { b: .6 }); P.begin().poly(spline([[-7, 4], [-6, -4], [0, -6.6], [5, -5], [13.4, -4.4], [15.4, -2], [10, 1.4], [2, 2]], true, 3), { bevel: 2 }).commit('emEcaille', { bias: .04 });
        for (const X of [5, 8, 12]) P.begin().lock(X, 1 - X * .06, .3, 3.4, 1.4).commit('fang', { edge: 1 }); P.begin().ball(2.8, -2.8, 2.1, 1.4).commit('ink', { edge: 0 }); P.begin().ball(3, -2.7, 1.3, .9).commit('emO', { edge: 0, glow: .7 }); P.begin().ball(13.4, -4, 1.4, 1.1).commit('emEcaille', { edge: 1, bias: .12 }); P.path(spline([[13, -3], [19, -8], [22, -3 + S1() * 2], [28, -6 + S1(1) * 2]], false, 4), 'gold', .95); P.path(spline([[11, 6], [14, 11], [11, 15 + S1(2)]], false, 4), 'emFeuille', .9); P.T = T; };
      monte(16, R); }
    /* l'arme, un halo serré contre elle, puis ce qui passe devant */
    const { P, f, seule } = peindre(nom, L, H, 9 * k, o.t == null ? 5 : o.t, t, { court: e.fam === 'lance' ? 1 : 0 }, undefined, autour), plein = new Uint8Array(L * H); for (let j = 0; j < plein.length; j++) plein[j] = P.mat[j] ? 1 : 0;
    const D = halo(seule, L, H), r = 3 + (.5 + .5 * S1(0, 2)) * 1.6; for (let j = 0; j < px.length; j++) { const d = D[j]; if (plein[j] || d > r + 2) continue; if (d <= 1.5) px[j] = u32(R[3], 235); else if (d <= r) px[j] = u32(R[1], 190); else if ((j + floor(j / L)) & 1) px[j] = u32(R[0], 150); }
    RIG.draw(px, L, H, f, L / 2, H / 2, { rim: R[3], rimK: .5 }); if (Z !== 'pierre' && Z !== 'dragon') for (let j = 0; j < 6; j++) { const u = pas(t + j / 6, 1), x = L * (.12 + .76 * hash2(j, 101)), y = H * (.95 - u * .9); if (u < .85) { met(x, y, R[4]); met(x, y + 1, R[2]); } }
    return { w: L, h: H, px };
  };
});
