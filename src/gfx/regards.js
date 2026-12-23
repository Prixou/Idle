/* regards.js : les yeux et les bouches des créatures quand l'image est FINE. Des formes, pas des motifs : une orbite, une paupière, un iris,
   une pupille, un reflet ; des lèvres, des crocs. À petite échelle, recrues.js garde ses motifs dessinés pixel par pixel. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { spline } = RIG, { min, max } = Math;

  /* ================= AGRANDIR UN MOTIF =================
     un motif de lettres, n fois plus fin, les escaliers arrondis d'après les voisins (Scale2x, Scale3x) */
  const vois = (r) => (x, y) => (r[y] && r[y][x]) || '.';
  const x2 = (r) => { const c = vois(r), d = []; r.forEach((l, y) => { let h = '', b = ''; for (let x = 0; x < l.length; x++) { const p = c(x, y), n = c(x, y - 1), e = c(x + 1, y), s = c(x, y + 1), o = c(x - 1, y); h += (o === n && o !== s && n !== e ? n : p) + (n === e && n !== o && e !== s ? e : p); b += (s === o && s !== e && o !== n ? o : p) + (e === s && e !== n && s !== o ? s : p); } d.push(h, b); }); return d; };
  const x3 = (r) => { const c = vois(r), d = []; r.forEach((l, y) => { const L = ['', '', '']; for (let x = 0; x < l.length; x++) { const E = c(x, y), A = c(x - 1, y - 1), B = c(x, y - 1), C = c(x + 1, y - 1), D = c(x - 1, y), F = c(x + 1, y), G = c(x - 1, y + 1), H = c(x, y + 1), I = c(x + 1, y + 1), ok = B !== H && D !== F;
    L[0] += (ok && D === B ? D : E) + (ok && ((D === B && E !== C) || (B === F && E !== A)) ? B : E) + (ok && B === F ? F : E); L[1] += (ok && ((D === B && E !== G) || (D === H && E !== A)) ? D : E) + E + (ok && ((B === F && E !== I) || (H === F && E !== C)) ? F : E); L[2] += (ok && D === H ? D : E) + (ok && ((D === H && E !== I) || (H === F && E !== G)) ? H : E) + (ok && H === F ? F : E); } d.push(...L); }); return d; };
  const GRANDS = [null, null, new WeakMap(), new WeakMap(), new WeakMap(), new WeakMap(), new WeakMap()];
  RIG.agrandir = (r, n) => { if (n < 2) return r; n = min(6, n); let d = GRANDS[n].get(r); if (d) return d; const l = r.reduce((m, s) => max(m, s.length), 0), q = r.map((s) => s.padEnd(l, '.')); d = n === 2 ? x2(q) : n === 3 ? x3(q) : n === 4 ? x2(x2(q)) : n === 6 ? x3(x2(q)) : null; if (!d) { const g = x3(x2(q)); d = []; for (let y = 0; y < q.length * 5; y++) { let s = ''; for (let x = 0; x < l * 5; x++) s += g[Math.floor(y * 6 / 5)][Math.floor(x * 6 / 5)]; d.push(s); } } GRANDS[n].set(r, d); return d; };
  /* combien de pixels fins pour un pixel de motif */
  RIG.facteur = (P) => { const e = P.echelle(); return P.fin ? max(1, min(6, Math.round(e))) : e > 1.6 ? 2 : 1; };

  /* ================= LE REGARD, À L'ÉCHELLE DU JEU =================
     Pas de blanc de l'œil, pas d'œil rond : une orbite creuse, noire, et au fond une lueur. o : { etat, e: écart de l'œil lointain (0 : un seul œil), c: couleur [matière, ton], k: encre } */
  const LUEURS = { leather: ['hot', .5], ink: ['fang', .62], iris: ['iris', .95], scarf: ['eyeR', .6], gold: ['gold', .8] };
  const NOIRS = {
    creux: [['kkkk', 'kihk', '.kk.'], ['kk', 'ih', 'k.']], point: [['kk', 'hk'], ['k', 'h']], las: [['kkkk', '.ihk'], ['kk', 'ih']], fente: [['kkkk', 'kikh', '.kk.'], ['kk', 'ih', 'k.']], grand: [['.kkkk.', 'kkkkkk', 'kkihkk', 'kkiikk', 'kkkkkk', '.kkkk.'], ['.k.', 'kkk', 'kih', 'kii', 'kkk', '.k.']],
    cyclope: [['..kkkk..', '.kkkkkk.', 'kkkiikkk', 'kkihhikk', 'kkihhikk', 'kkkiikkk', '.kkkkkk.', '..kkkk..'], null], bouton: [['.kk.', 'khkk', 'kkhk', '.kk.'], ['kk', 'hk', 'kh', 'kk']],
  }, GENRE = { point: 'point', las: 'las', lourd: 'las', fente: 'fente', malin: 'fente', bouc: 'fente', phare: 'grand', disque: 'grand', facette: 'grand', cyclope: 'cyclope', bouton: 'bouton' };
  const HUMEURS = { blink: [['kkkk'], ['kk']], closed: [['kkkk'], ['kk']], happy: [['kkkk', '.ii.'], ['kk', 'i.']], hurt: [['kk..', '.kkk'], ['.k', 'kk']], angry: [['kk..', 'kkkk', '.ihk'], ['.kk', 'kkk', 'ih.']], sad: [['..kk', 'kkkk', 'kih.'], ['k.', 'kk', 'ih']], wide: [['kkkk', 'khhk', 'kiik', '.kk.'], ['kk', 'hh', 'ii', 'kk']] };
  RIG.oeilNoir = function (P, style, x, y, o = {}) {
    const g = GENRE[style] || 'creux', gros = g === 'grand' || g === 'cyclope', S = (!gros || o.etat !== 'wide') && HUMEURS[o.etat] || NOIRS[g], c = LUEURS[(o.c || ['gold'])[0]] || o.c, n = max(1, Math.round(P.echelle())), e = o.e == null ? 5 : o.e, cle = { k: o.k || ['ink', .1], i: [c[0], c[1] * .72, { emit: 1 }], h: [c[0], min(.97, c[1] + .16), { emit: 1 }] };
    const met = (r, cx) => { if (!r) return; const w = r.reduce((m, l) => max(m, l.length), 0) / 2, h = r.length / 2; P.begin().ball(cx, y - .4, w + 1, h + .8).shade(-.17); P.stamp(RIG.agrandir(r, n), cx - w, y - h, cle); };
    met(S[0], x); if (e && S[1] && NOIRS[g][1]) met(S[1], x + e);
  };

  /* ================= LES YEUX =================
     w, h : demi-largeur, demi-hauteur ; lid : part cachée par la paupière au repos ; g : le genre d'œil ; p : la pupille ; inc : un œil en amande, relevé vers la tempe */
  const TYPES = {
    rond: { g: 'blanc', w: 1.95, h: 1.7, lid: .24 }, grand: { g: 'blanc', w: 1.7, h: 1.6, lid: .2 }, lourd: { g: 'blanc', w: 2.05, h: 1.65, lid: .48 }, las: { g: 'blanc', w: 2.05, h: 1.65, lid: .46 }, cyclope: { g: 'blanc', w: 4.1, h: 3.4, lid: .14, veines: 1 },
    perle: { g: 'noir', w: 1.75, h: 1.65, lid: .12 }, bille: { g: 'noir', w: 1.35, h: 1.3, lid: .1 }, point: { g: 'noir', w: 1, h: 1, lid: 0 }, doux: { g: 'noir', w: 1.95, h: 1.55, lid: .26, cils: 1 }, fard: { g: 'noir', w: 2.1, h: 1.35, lid: .3, cils: 2 },
    fente: { g: 'iris', w: 1.95, h: 1.75, lid: .14, p: 'fente' }, malin: { g: 'iris', w: 2.05, h: 1.35, lid: .2, p: 'fente', inc: .35 }, amande: { g: 'iris', w: 2.05, h: 1.6, lid: .14, p: 'fente', inc: .3 }, bouc: { g: 'iris', w: 2, h: 1.5, lid: .22, p: 'barre' }, disque: { g: 'iris', w: 2.4, h: 2.3, lid: .14, p: 'rond' }, phare: { g: 'iris', w: 2.9, h: 2.8, lid: .1, p: 'rond' }, oiseau: { g: 'iris', w: 1.75, h: 1.65, lid: .2, p: 'rond' },
    lueur: { g: 'feu', w: 1.9, h: 1.1 }, braise: { g: 'feu', w: 1.15, h: 1.1 }, vide: { g: 'vide', w: 2.1, h: 2.1 }, facette: { g: 'facette', w: 2.4, h: 2.5 }, bouton: { g: 'bouton', w: 1.9, h: 1.9 },
  };
  RIG.aOeil = (style) => !!TYPES[style];
  const trait = (P, L, r, m, ton, only) => { P.begin(); for (let i = 1; i < L.length; i++) P.limb(L[i - 1][0], L[i - 1][1], r, L[i][0], L[i][1], r); P.commit(m, { ton, edge: 0, only, grain: false }); };
  const arc = (x, y, w, h, a, b, n = 6) => { const L = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; L.push([x + w * Math.cos(t), y + h * Math.sin(t)]); } return L; };
  /* un œil. o : { etat, loin, c: iris [matière, ton], k: encre, p: paupière [matière, ton], s: sourcil [matière, ton] ou rien, feu: matière qui brille } */
  RIG.oeil = function (P, style, x, y, o) {
    const T = TYPES[style], u = 1 / P.echelle(), loin = o.loin, e = o.etat, feu = T.g === 'feu' || T.g === 'vide', F = o.feu || 'G', K = o.k || ['ink', .1], C = o.c || ['iris', .6], L = o.p || ['A', .34], W = T.w * (loin ? .72 : 1), H = T.h * (e === 'wide' ? 1.14 : 1), fin = max(.27, u * .52), M = feu ? [F, .75] : K;
    if (e === 'blink' || e === 'closed') { if (!feu) P.begin().ball(x, y, W + .3, H * .9).shade(-.05); trait(P, arc(x, y - H * .25, W * .96, H * .7, Math.PI * .96, Math.PI * .04), fin, M[0], M[1]); if (!feu) P.path(arc(x, y - H * .1, W * .8, H * .75, Math.PI * 1.16, Math.PI * 1.84), null, -.12); return; }
    if (e === 'happy') { trait(P, arc(x, y + H * .5, W * .96, H * .95, Math.PI * 1.04, Math.PI * 1.96), fin * 1.1, M[0], M[1]); return; }
    if (e === 'hurt') { const d = loin ? -1 : 1; trait(P, [[x - W * .8 * d, y - H * .7], [x + W * .7 * d, y], [x - W * .8 * d, y + H * .7]], fin, M[0], M[1]); return; }
    if (T.g === 'feu') { const q = W, s = style === 'braise' ? 0 : loin ? -.35 : .35; P.begin().ball(x, y, W + .9, H + .8).shade(-.24); if (s) { P.begin().poly(spline([[x - q, y - H * .5 - s], [x + q * .3, y - H * .5 + s * .4], [x + q, y + s], [x + q * .2, y + H * .8], [x - q * .7, y + H * .3 - s]], true, 3), { bevel: 0 }).commit(F, { edge: 0, glow: .55 }); P.begin().ball(x + .1, y + .05, W * .5, H * .42).commit(F, { edge: 0, glow: .95 }); } else { P.begin().ball(x, y, W, H).commit(F, { edge: 0, glow: .5 }); P.begin().ball(x, y, W * .55, H * .55).commit(F, { edge: 0, glow: .95 }); } if (e === 'angry') P.begin().poly(loin ? [[x - W - .6, y - H * .1], [x + W + .6, y - H - .5], [x - W - .6, y - H - 1]] : [[x - W - .6, y - H - .5], [x + W + .6, y - H * .1], [x + W + .6, y - H - 1]], { bevel: 0 }).commit(L[0], { ton: L[1] * .6, edge: 0 }); return; }
    if (T.g === 'vide') { P.begin().ball(x, y, W, H).commit('ink', { ton: .06, edge: 0 }); P.path(arc(x, y, W + .3, H + .3, .5, 2.4), null, .16); P.begin().ball(x + .3, y + .1, W * .42, H * .42).commit(F, { edge: 0, glow: .5 }); P.begin().ball(x + .35, y, W * .2, H * .2).commit(F, { edge: 0, glow: .97 }); if (e === 'angry') paupiere(P, x, y, W, H, .05, .4, loin, L, K, [P.order, P.order - 1, P.order - 2], fin); return; }
    if (T.g === 'facette') { P.begin().ball(x, y, W, H).commit(o.c ? o.c[0] : 'ink', { edge: 1, ton: null, bias: -.3, tex: (X, Y) => ((Math.floor(X * u * 2.4 + (Math.floor(Y * u * 2.4) & 1) * .5) + Math.floor(Y * u * 2.4)) & 1 ? .1 : -.05) }); P.begin().ball(x - W * .35, y - H * .4, W * .34, H * .26).commit('eyewhite', { ton: .82, edge: 0, only: [P.order] }); P.path(arc(x, y, W * .8, H * .8, .3, 1.6), 'eyewhite', .36); return; }
    if (T.g === 'bouton') { P.begin().ball(x, y, W, H).commit(C[0], { edge: 2, bias: C[1] - .75 }); P.path(arc(x, y, W * .66, H * .66, 0, 6.28, 10), null, -.16); for (const [a, b] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) P.dot(x + a * W * .7, y + b * H * .7, K[0], K[1]); P.path([[x - .28 * W, y - .28 * H], [x + .28 * W, y + .28 * H]], 'fang', .7); return; }
    // l'orbite, puis le globe
    P.begin().ball(x, y - .1, W + .7, H + .65).shade(-.13); const inc = T.inc ? (loin ? -T.inc : T.inc) * H : 0, noir = T.g === 'noir', globe = T.g === 'blanc' ? ['eyewhite', .7] : noir ? ['ink', .1] : C;
    if (T.inc) P.begin().poly(spline([[x - W, y - inc * .8], [x - W * .3, y - H], [x + W * .5, y - H * .7], [x + W, y + inc * .8], [x + W * .3, y + H * .9], [x - W * .5, y + H * .55]], true, 4), { bevel: 0 }); else P.begin().ball(x, y, W, H); P.commit(globe[0], { ton: globe[1], edge: 0, grain: false }); const id = [P.order];
    if (T.g === 'blanc') {
      P.begin().ball(x, y + H * .9, W, H * .7).shade(.1, id); if (T.veines) for (const [a, b, c, d] of [[-.95, .1, -.6, .16], [-.9, .4, -.62, .3], [.95, .2, .62, .2], [-.8, -.5, -.56, -.34], [.8, .55, .56, .44]]) P.path([[x + a * W, y + b * H], [x + (a + c) / 2 * W, y + (b + d) / 2 * H + .2], [x + c * W, y + d * H]], 'scar', .72);
      const r = T.veines ? H * .62 : H * .74, ix = x + W * (loin ? .12 : .2); P.begin().ball(ix, y, r, r * 1.04).commit(C[0], { ton: C[1] * .55, edge: 0, only: id }); P.begin().ball(ix, y, r - max(u * .8, r * .16), r - max(u * .8, r * .16)).commit(C[0], { ton: C[1], edge: 0, only: id }); P.begin().ball(ix, y + r * .5, r * .66, r * .4).shade(.2, id); if (T.veines) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; P.line(ix + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, ix + Math.cos(a) * r * .84, y + Math.sin(a) * r * .84, null, i & 1 ? .16 : -.12); }
      P.begin().ball(ix, y, r * .5, r * .52).commit('ink', { ton: .06, edge: 0, only: id }); P.begin().poly([[x - W - 1, y - H - 1], [x + W + 1, y - H - 1], [x + W + 1, y - H * .42], [x - W - 1, y - H * .42]], { bevel: 0 }).shade(-.2, id); eclat(P, ix - r * .38, y - r * .34, T.veines ? .62 : r * .2, u, id);
    } else if (noir) { P.begin().ball(x + W * .06, y + H * .5, W * .66, H * .38).commit(o.c && o.c[0] !== 'ink' ? o.c[0] : 'leather', { ton: .34, edge: 0, only: id }); P.path(arc(x, y, W + u * .8, H + u * .8, .5, 2.6), null, .14); eclat(P, x - W * .3, y - H * .38, W * .2, u, id); if (W > 1.4) P.dot(x + W * .4, y + H * .4, 'eyewhite', .5); }
    else { // l'iris emplit l'œil : sombre au bord, clair en bas
      P.begin().poly([[x - W - 1, y - H - 1], [x + W + 1, y - H - 1], [x + W + 1, y - H * .3], [x - W - 1, y - H * .3]], { bevel: 0 }).shade(-.16, id); P.begin().ball(x, y + H * .6, W * .7, H * .4).shade(.14, id); const cx = x + W * (loin ? .06 : .16); if (T.p === 'fente') P.begin().ball(cx, y, max(u * .55, W * .17), H * .86); else if (T.p === 'barre') P.begin().ball(cx, y, W * .56, max(u * .55, H * .22)); else P.begin().ball(cx, y, min(W, H) * (T.h > 2 ? .42 : .5), min(W, H) * (T.h > 2 ? .42 : .52)); P.commit('ink', { ton: .06, edge: 0, only: id }); eclat(P, cx - W * .3, y - H * .34, W * .16, u, id);
    }
    // la paupière et le regard qu'elle donne
    const lid = T.lid * (e === 'wide' ? .2 : 1), a = e === 'angry' ? [lid + .02, lid + .3] : e === 'sad' ? [lid + .34, lid] : [lid + .03, lid]; paupiere(P, x, y, W, H, a[0], a[1], loin, L, K, id, fin, inc);
    if (T.cils && !loin) for (let i = 0; i < T.cils + 1; i++) P.line(x - W * (.95 - i * .3), y - H * (.35 + i * .3), x - W * (1.25 - i * .22), y - H * (.7 + i * .36), K[0], K[1]);
    // le sourcil, ou l'arcade
    const s = o.s, S = s || [L[0], L[1] * .62], q = loin ? -1 : 1, yb = y - H - .85, z = e === 'angry' ? .55 : e === 'sad' ? -.55 : 0; if (z || e === 'wide' || s) { const b = [[x - W * .95, yb - (e === 'wide' ? .6 : 0) - z * q * .8 + (z ? .25 : .3)], [x, yb - (e === 'wide' ? .9 : 0) - (z ? 0 : .15)], [x + W * .95, yb - (e === 'wide' ? .6 : 0) + z * q * .9 + (z ? .25 : .3)]]; trait(P, b, s ? .42 : .34, S[0], S[1]); }
  };
  function eclat(P, x, y, r, u, id) { if (r > u * .9) P.begin().ball(x, y, r, r).commit('eyewhite', { ton: .97, edge: 0, only: id }); else P.dot(x, y, 'eyewhite', .97); }
  /* a, b : part cachée côté tempe et côté nez (l'œil lointain est en miroir) */
  function paupiere(P, x, y, W, H, a, b, loin, L, K, id, fin, inc = 0) {
    if (loin) [a, b] = [b, a]; const q = W + .5, ya = y - H + 2 * H * a - inc * .5, yb = y - H + 2 * H * b + inc * .5, m = max(a, b) > .001; if (m) P.begin().poly([[x - q, y - H - 1.4], [x + q, y - H - 1.4], [x + q, yb], [x, (ya + yb) / 2 - H * .08], [x - q, ya]], { bevel: 0 }).commit(L[0], { ton: L[1], edge: 0, only: id });
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8 * 2 - 1, yl = ya + (yb - ya) * (t + 1) / 2 - H * .08 * (1 - t * t), yo = y - H * Math.sqrt(max(0, 1 - t * t)) - inc * (1 - Math.abs(t)) * .1; pts.push([x + t * W, max(yl, yo)]); } trait(P, pts, fin, K[0], K[1]);
    P.path(arc(x, y, W, H, .35, 2.8), null, -.16);
  }

  /* ================= LES BOUCHES =================
     x, y au centre ; w : demi-largeur ; dents : ce qui se voit quand elle s'ouvre */
  const LEVRES = { trait: { w: 1.7 }, sourire: { w: 2.1, c: .35 }, crocs: { w: 2.7, d: 'crocs' }, dents: { w: 2.6, d: 'dents' }, large: { w: 4, c: .5, d: 'plates' }, cousue: { w: 3.4, d: 'fil' } };
  RIG.aLevres = (style) => !!LEVRES[style];
  RIG.levres = function (P, style, x, y, e, cle) {
    const S = LEVRES[style], w = S.w, u = 1 / P.echelle(), K = (cle && cle.k) || ['ink', .1], Fg = (cle && cle.f) || ['fang', .9], fin = max(.25, u * .5), ouvre = e === 'yell' ? 1 : e === 'talk' ? .5 : 0, c = e === 'sad' ? -.6 : e === 'grin' ? .75 : S.c || .08;
    if (ouvre) {
      const h = (S.w > 3 ? 1.6 : 1.45) * ouvre + .35, G = spline([[x - w * .9, y - .5], [x, y - .55 - .1 * ouvre], [x + w * .9, y - .5], [x + w * .7, y + h * .55], [x, y + h], [x - w * .7, y + h * .55]], true, 4); P.begin().poly(G, { bevel: 0 }).commit('maw', { ton: .1, edge: 0 }); const id = [P.order];
      if (ouvre > .6) P.begin().ball(x + w * .1, y + h * .95, w * .5, h * .4).commit('maw', { ton: .72, edge: 0, only: id }); if (S.d === 'crocs') for (const s of [-1, 1]) { P.begin().poly([[x + s * w * .72 - .45, y - .5], [x + s * w * .72 + .45, y - .5], [x + s * w * .66, y + .9]], { bevel: 0 }).commit(Fg[0], { ton: Fg[1], edge: 0 }); if (ouvre > .6) P.begin().poly([[x + s * w * .42 - .35, y + h * .86], [x + s * w * .42 + .35, y + h * .86], [x + s * w * .44, y + h * .3]], { bevel: 0 }).commit(Fg[0], { ton: Fg[1] * .9, edge: 0 }); }
      else if (S.d === 'dents' || S.d === 'plates') { P.begin().poly([[x - w * .82, y - .5], [x + w * .82, y - .5], [x + w * .7, y + .15], [x - w * .7, y + .15]], { bevel: 0 }).commit(Fg[0], { ton: Fg[1] * .92, edge: 0, only: id }); for (let i = -2; i <= 2; i++) P.dot(x + i * w * .3, y - .2, null, -.3); }
      trait(P, G.concat([G[0]]), fin, K[0], K[1]); P.path([[x - w * .5, y + h + .35], [x + w * .5, y + h + .35]], null, -.14); if (S.d === 'fil') for (let i = -1; i <= 1; i++) P.line(x + i * w * .45, y - .9, x + i * w * .45, y + h + .3, K[0], K[1]); return;
    }
    const B = [[x - w, y - c * .7], [x - w * .55, y + c * .25], [x, y + c * .5], [x + w * .55, y + c * .25], [x + w, y - c * .7]]; if (e === 'grin' && S.d && S.d !== 'fil') { const D = spline([[x - w, y - .8], [x, y - .1], [x + w, y - .8], [x + w * .5, y + .7], [x - w * .5, y + .7]], true, 4); P.begin().poly(D, { bevel: 0 }).commit(Fg[0], { ton: Fg[1] * .9, edge: 0 }); for (let i = -2; i <= 2; i++) P.line(x + i * w * .32, y - .4, x + i * w * .32, y + .4, null, -.34); trait(P, D.concat([D[0]]), fin, K[0], K[1]); return; }
    trait(P, B, fin, K[0], K[1]); P.dot(x - w - u * .4, y - c * .7 - u * .3, null, -.2); P.path([[x - w * .5, y + c * .5 + .75], [x + w * .5, y + c * .5 + .75]], null, -.12); P.path([[x - w * .3, y + c * .5 + .4], [x + w * .3, y + c * .5 + .4]], null, .08);
    if (S.d === 'crocs') for (const s of [-1, 1]) P.begin().poly([[x + s * w * .72 - .4, y - .1], [x + s * w * .72 + .4, y - .1], [x + s * w * .7, y + 1.15]], { bevel: 0 }).commit(Fg[0], { ton: Fg[1], edge: 0 }); else if (S.d === 'fil') for (let i = -3; i <= 3; i++) P.line(x + i * w * .3, y - .7, x + i * w * .3 + .2, y + .8, K[0], K[1]);
    else if (S.d === 'dents') { P.begin().poly([[x - w * .55, y], [x + w * .55, y], [x + w * .5, y + .6], [x - w * .5, y + .6]], { bevel: 0 }).commit(Fg[0], { ton: Fg[1] * .85, edge: 0 }); for (let i = -1; i <= 1; i++) P.dot(x + i * w * .3, y + .3, null, -.3); }
  };
});
