/* recrues-legendes1.js : quatorze légendes, première série. Un corps chacune, dessiné pour elle seule ; rien ici ne sert deux fois, sauf l'outillage du début.
   trois-souris, mort-conge, personne, fenetre, trone, main-geant, dette, planton ; et la descendance des boss : gelee-reine, louveteau, petite-ombre, colosse-kit, armure-vide, oeuf-etoile.
   Les matières des boss (gelee, ruPierre, capNoir, nidCiel…) sont définies dans betes-*.js : on les nomme au moment de dessiner, jamais au chargement. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, mul, ap, ik, chain, spline, hash2, noise, lerp, clamp, smooth, ARMES, METALS, GLOWS, NOLINE } = RIG, { sin, cos, PI, abs, min, max, sqrt, floor, round, atan2 } = Math, TAU = PI * 2, { K } = RIG.CLIPS;
  /* une boule, une plaque à angles vifs, une plaque aux bords lisses, une mèche, un membre */
  const bo = (P, x, y, rx, ry, m, o) => P.begin().ball(x, y, rx, ry, (o && o.rot) || 0).commit(m, o);
  const pl = (P, l, m, b = 1.4, o = {}) => P.begin().poly(l, { bevel: b, curve: o.cv || 0 }).commit(m, o);
  const co = (P, l, m, b = 2, o = {}, n = 3) => P.begin().poly(spline(l, true, n), { bevel: b, curve: o.cv || 0 }).commit(m, o);
  const me = (P, x, y, dx, dy, w, c, m, o) => P.begin().lock(x, y, dx, dy, w, c).commit(m, o);
  const li = (P, ax, ay, ra, bx, by, rb, m, o) => P.begin().limb(ax, ay, ra, bx, by, rb).commit(m, o);
  /* le corps penche et s'écrase autour d'un point à la hauteur h */
  const corps = (p, h = 8) => mul(xf(p.x, p.y - h, p.lean, 1 / sqrt(p.s), p.s), xf(0, h));
  /* l'arme tenue en (x, y) ; quand sa pointe entrerait dans le sol (il dort, il s'accroupit), elle se couche par terre. Rend l'angle retenu */
  function arme(P, g, x, y, a, o = {}) { const L = g.arme >= 0 ? ARMES.fiche(g.famille || 'lame', g.arme).L * (o.k || 1) : 0; if (L && a > 0 && y + sin(a) * L > -2) a = Math.asin(clamp((-2 - y) / L, -.2, 1)); RC.arme(P, g, x, y, a, o); return a; }
  /* l'épaule forgée : une boule de métal et son ornement */
  const epaule = (P, g, x, y, r = 3.6, a = -.5, k = .8) => { if (!(g.armure >= 0)) return; bo(P, x, y, r, r * .86, RC.metal(g), { shadow: [1, 1, .2] }); RC.ornement(P, g, x - .4, y - r * .5, a, k); };
  const paire = (g) => g.arme >= 0 && g.famille === 'jumelles', cache = (p) => p.oeil === 'closed' || p.oeil === 'blink';

  /* ================= MONSIEUR TOULEMONDE : trois souris dans un manteau =================
     Trois étages qui oscillent chacun à son heure ; celui du bas regarde de l'autre côté. A : le manteau ; B, C, D : les pelages, de haut en bas.
     À l'effort, le manteau s'ouvre et l'on voit tout. La nuit, celle du bas monte la garde. */
  const REGARD = { open: ['wk', 'kk'], blink: ['..', 'kk'], closed: ['..', 'kk'], happy: ['.k.', 'k.k'], angry: ['kk', 'wk'], hurt: ['k.', '.k', 'k.'], wide: ['ww', 'wk', 'kk'], sad: ['.k', 'wk'] };
  /* un museau de souris dans une ouverture : x, y au centre, s : le côté où elle regarde */
  function minois(P, x, y, r, m, s, etat, parle) {
    bo(P, x - s * r * .8, y - r * 1.02, r * .6, r * .64, m, { bias: -.14 }); P.begin(1).ball(x, y, r, r * .92).limb(x + s * r * .4, y + r * .34, r * .56, x + s * r * 1.3, y + r * .5, r * .28).commit(m, { shadow: [0, 1, .2] }); bo(P, x - s * r * .06, y - r * 1.04, r * .62, r * .66, m, {}); bo(P, x - s * r * .06, y - r * .98, r * .3, r * .36, 'scar', { edge: 0 });
    RC.poser(P, REGARD[etat] || REGARD.open, x + (s > 0 ? r * .16 : -r * .16 - 2), y - r * .36); P.dot(x + s * r * 1.5, y + r * .4, 'scar', .5); P.dot(x + s * r * 1.5 - s, y + r * .4, 'scar', .3); if (parle) RC.poser(P, ['mm'], x + s * r * .62 - 1, y + r * .84);
  }
  RC.espece('trois-souris', {
    pen: [180, 156, 76, 132], allure: 'pas', haut: 7, fight: { front: 11, hit: [2, 28], reach: 26, shadow: [28, 6, 0], chips: ['#eedcaa', '#82604a'] },
    dessin(P, p, g) {
      const w = p.ph * TAU, m = p.m * TAU, dort = p.dort, ouvre = clamp(p.fx * 1.1 + (p.oeil === 'happy' ? .5 : 0), 0, 1), parle = p.bouche === 'talk' || p.bouche === 'yell' ? (p.bouche === 'yell' ? 7 : 1 << floor(p.ph * 2.99)) : 0;
      // les quatre hauteurs : pan, ventre, épaules, tête. Une onde les remonte
      const H = [-3, -17, -31, -39.4].map((y, i) => [p.x + (i ? 1 : .2) * (1.3 * sin(w - i * 1.5) * (dort ? .4 : 1) + p.ma * 2.6 * sin(m - i * 1.2)) - p.v * i * 1.5 - p.lean * y * .9 + (dort ? i * i * .5 : 0), y * p.s + p.y * [.35, .9, 1.05, 1.2][i] + (dort ? i * .9 : 0)]);
      const X = (y) => { const i = y > -17 ? 0 : y > -31 ? 1 : 2, a = [-3, -17, -31, -39.4], t = clamp((y - a[i]) / (a[i + 1] - a[i]), 0, 1); return [lerp(H[i][0], H[i + 1][0], t), lerp(H[i][1], H[i + 1][1], t) + (y > -3 ? y + 3 : 0)]; }, Q = (x, y) => { const q = X(y); return [q[0] + x, q[1]]; }, T = xf(H[3][0] + p.tx, H[3][1] + p.ty, p.tilt + p.lean * .4 - p.v * .06);
      // la queue qui dépasse, et une autre, plus haut, qui n'est à personne
      for (const [x, y, l, b, k] of [[-8, -5, 19, 1.5, 0], [-8, -21, 9, 1.2, 2]]) { const q = Q(x, y), C = chain(q[0], q[1], PI - .1 + p.v * .3, l * (k ? 1 - ouvre * .2 : 1), 7, dort ? -.5 : b, .5, w + k, 3); C.forEach((c) => { c[1] = min(c[1], -.6); }); P.begin(.6); for (let i = 0; i < 7; i++) P.limb(C[i][0], C[i][1], 1.5 - i * .14, C[i + 1][0], C[i + 1][1], 1.36 - i * .14); P.commit('scar', { bias: -.06 }); }
      // le bras du fond : une manche bien trop longue
      const eF = Q(5.4, -30), h2 = [eF[0] + 7.6 + p.h2x, eF[1] + 5.4 + p.h2y]; RC.acc(P, g, p, 'dos', ...Q(-7, -28), p.lean, .9); RC.bras(P, 'A', eF, h2, 2.6, { sens: -1, bias: -.2, main: 3 }); if (!paire(g)) { bo(P, h2[0] + 1.6, h2[1] + 1, 1.7, 1.6, 'C', { bias: -.06 }); RC.acc(P, g, p, 'main', h2[0] + 1.6, h2[1] + 1, 0, .9); }
      // deux petits pieds roses : ils sont à celle du bas, et ils vont où ils veulent
      for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 5.4, 3), x = H[0][0] + (i ? 4 : -3.6) + dx, y = min(0, p.y * .8) + dy; P.begin(.8).ball(x, y - 1.6, 3, 1.7).ball(x - 3 + p.ma * 5, y - 1.3, 1.9, 1.3).commit('scar', { bias: i ? -.1 : .08 }); }
      // le manteau : trois bosses, une par souris
      const u = 1 + ouvre * .1, D = [[-7, -34], [-8.6, -30], [-7, -25.4], [-10.6, -19.4], [-9, -14.4], [-12.8 - p.v * 2, -5]], F = [[13 - p.v * 1.4 + ouvre * 2, -5.4], [9.6, -14], [11.4, -19], [8, -25.4], [9.2, -30], [6.8, -34], [0, -35.4]];
      const id = P.begin().poly(spline([...D.map(([x, y]) => Q(x * u, y)), Q(-4, -3.6 - ouvre), Q(3, -3 - ouvre), ...F.map(([x, y]) => Q(x * u, y))], true, 3), { bevel: 5, curve: .55 }).commit('A', { shadow: [0, 1, .2], tex: (x, y) => ((round(x) + round(y)) & 3 ? 0 : -.05) });
      // entre deux boutons, quelqu'un regarde ; sous le pan aussi, mais de l'autre côté
      const fente = (l) => P.begin().poly(spline(l, true, 3), { bevel: 0 }).commit('maw', { only: [id], bias: -.24 }), o1 = 4 + ouvre * 2.6, o0 = 4.4 + ouvre * 3;
      fente([Q(3.4 - o1, -17), Q(3.4, -23.6 - ouvre), Q(3.6 + o1, -17), Q(3.4, -12)]); fente([Q(-1, -14.6 - ouvre * 2), Q(-1 + o0 * 1.1, -7), Q(1 + o0, -2.6), Q(-2 - o0, -2.6), Q(-1 - o0 * 1.2, -7)]);
      const q1 = Q(3.8 + ouvre * .6, -16.8 + .5 * sin(w)), q0 = Q(-1.8 - ouvre * .6, -7.2), e1 = cache(p) || dort ? p.oeil : p.ph > .3 && p.ph < .38 ? 'blink' : p.oeil, e0 = dort ? (p.ph > .5 && p.ph < .6 ? 'blink' : 'open') : p.oeil === 'blink' ? 'open' : p.oeil;
      // les bords du manteau, ses boutons, sa ceinture dénouée
      const bord = (l) => { P.path(l.map((q) => Q(...q)), 'A', .86); P.path(l.map((q) => Q(q[0] - 1, q[1])), 'A', .2); }; bord([[3.4, -23.6 - ouvre], [3.4 - o1 * .8, -19.6]]); bord([[3.4 - o1 * .7, -14], [-1, -14.6 - ouvre * 2], [-1 - o0 * .95, -9.6]]);
      minois(P, q0[0], q0[1], 3.9 + ouvre * .5, 'D', -1, e0, parle & 4); minois(P, q1[0], q1[1], 3.9 + ouvre * .5, 'C', 1, e1, parle & 2);
      P.begin().poly([Q(-7.6, -26.6), Q(8.6, -26.6), Q(8.8, -24.4), Q(-7.8, -24.2)], { bevel: 1 }).commit('A', { bias: -.16 }); const n = Q(1.4, -25.4); me(P, n[0], n[1], 2.4 - p.v * 3, 7 + sin(w), 2.4, 1.4, 'A', { bias: -.1, edge: 1 }); me(P, n[0], n[1], -2.6 - p.v * 3, 5.4 - sin(w), 2.4, -1.4, 'A', { bias: -.18, edge: 1 }); bo(P, n[0], n[1], 1.7, 1.5, 'A', { bias: .02 });
      for (const [x, y] of [[5.8, -29.6], [7.6, -11.4], [-2.4, -29.6]]) { const q = Q(x, y); bo(P, q[0], q[1], 1.2, 1.2, 'B', { edge: 1, bias: -.2 }); P.dot(q[0] - .4, q[1] - .6, 'eyewhite', .5); }
      if (ouvre > .35) for (const [x, y, d] of [[-1.4, -17, -1], [7.4, -16.4, 1]]) { const q = Q(x + d * ouvre * 1.6, y - ouvre * 2.4 + sin(w * 2 + d)); bo(P, q[0], q[1], 1.5, 1.4, 'scar', { bias: .1 }); }
      // l'armure forgée : prise à la taille d'un seul, portée par celle du haut
      RC.plaque(P, g, [Q(-7.4, -32.4), Q(-3, -34), Q(3, -33.8), Q(8.4, -32), Q(8.8, -27.6), Q(5.4, -23.8), Q(-4.6, -23.6), Q(-8.2, -27.4)], { bv: 3, filet: [Q(-5, -30), Q(1, -26.4), Q(6.6, -30)] });
      if (g.armure >= 0) { P.path([Q(-8, -25), Q(-9.4, -19)], 'leather', .5); P.path([Q(7, -25), Q(9.6, -20)], 'leather', .4); }
      // le col relevé, puis la tête
      const c0 = Q(0, -33.6); P.begin().limb(c0[0], c0[1] + 1, 4.6, H[3][0] + p.tx * .6, H[3][1] - 1, 4.4).commit('B', { bias: -.16 }); RC.acc(P, g, p, 'cou', c0[0], c0[1], 0, .9); co(P, [Q(-7.4, -32), Q(-8.6, -38.4), Q(-4.6, -36.4), Q(-1.6, -32.4)], 'A', 1.6, { bias: .02 }); co(P, [Q(7.8, -32.4), Q(9, -37), Q(5.4, -35.6), Q(2, -32.4)], 'A', 1.6, { bias: -.08 });
      const oreille = (x, y, a, b) => { P.begin().ball(x, y, 5, 5.6, a).commit('B', { bias: b, shadow: [1, 1, .18] }); P.begin().ball(x + .5, y + .5, 3, 3.7, a).commit('scar', { edge: 0, bias: b - .06 }); }, tr = p.ph > .52 && p.ph < .6 ? .3 : 0, surpris = p.oeil === 'hurt' || p.oeil === 'wide';
      P.use(T); oreille(7.4, -8.4, .4, -.14); P.begin(1.4).ball(0, -4.6, 6.6, 5.8).limb(3, -3.4, 4, 9.6, -1.8, 1.9).commit('B', { shadow: [0, 1, .22] }); P.begin(1).ball(5, -.6, 4, 2.6).limb(6, -.8, 2.2, 9.6, -1.2, 1.4).commit('B', { edge: 0, bias: .26 });
      bo(P, 11.4, -2.6, 1.5, 1.3, 'scar', { bias: -.1 }); P.dot(11, -3.6, 'scar', .95); RC.yeux(P, 'perle', 2.8, -5.6, p.oeil, { e: 4.6 });
      // la fausse moustache : elle tient par une ficelle, et pas toujours
      const mx = 7.6 + (surpris ? 2 : 0), my = .2 + (surpris ? 3 : p.bouche ? .8 : 0); if (p.bouche === 'yell' || (parle & 1)) RC.poser(P, ['mmm', '.m.'], 5, .6); P.path([[4.4, -.6], [0, -2], [-4, -5]], 'ink', .5); RC.poser(P, ['.hh.hh.', 'hmmhmmh', 'm..m..m'], mx - 4.2, my - 2.4, { h: ['hRoux', .72], m: ['hRoux', .36] });
      RC.acc(P, g, p, 'visage', 5, -5.4, 0, .9);
      // le chapeau melon, entre les oreilles ; il saute quand elle saute
      const hy = -9.4 - max(0, -p.y) * .22 - (surpris ? 4 : 0) + (dort ? 3.4 : 0), hx = .6 - p.v * 1.2;
      if (g.casque >= 0) RC.coiffe(P, g, p, .4, -5.2, 6.9, -.04); else if (!RC.porte(g, 'tete')) { const M = mul(T, xf(hx, hy, (dort ? .34 : -.08) - p.v * .14 + (surpris ? -.3 : 0))); P.use(M); P.begin().poly(spline([[-6, .6], [-6, -4], [-3, -8], [1.6, -8.2], [5.4, -4.4], [6, .4]], false, 4), { bevel: 4, curve: .7 }).commit('chardark', { bias: .08 }); P.path([[-5.6, -1.4], [0, -.6], [5.6, -1.4]], 'scarf', .5); P.path([[-5.6, -.4], [0, .4], [5.6, -.4]], 'scarf', .3); co(P, [[-10, -1.4], [-6, 1.4], [0, 2.2], [6, 1.4], [10, -1.8], [6, -.2], [0, .6], [-6, -.2]], 'chardark', 1, { bias: .34, shadow: [0, 1, .24] }); } else RC.coiffe(P, g, p, .4, -5.2, 6.4, 0);
      P.use(T); oreille(-7 - tr * 2, -7.6, -.36 - tr, 0); P.use(null);
      // le bras de devant, l'arme et l'épaule
      const eN = Q(-5.8, -30), h = [eN[0] + 14 + p.hx, eN[1] + 3.2 + p.hy], wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0] + 1.6, h2[1] + 1, p.wb] }); bo(P, h[0], h[1], 2, 1.9, 'B', { bias: .1 }); const k = ik(eN[0], eN[1], h[0] - 1.6, h[1] - .4, 7.5, 7.5, 1);
      P.begin(1).limb(eN[0], eN[1], 3, k.x, k.y, 2.6).limb(k.x, k.y, 2.6, k.ex, k.ey, 3).commit('A', { shadow: [1, 1, .18], bias: .03 }); P.path([[k.ex + 1.4, k.ey - 2.6], [k.ex + 1.8, k.ey + 2.4]], 'A', .16); epaule(P, g, eN[0] - .6, eN[1] - 1, 4);
      return { hand: h, wa, head: ap(T, 0, -5), eye: ap(T, 5, -5.6), mouth: ap(T, 8, 0), chest: Q(1, -24) };
    },
  });

  /* ================= LA MORT, EN CONGÉ =================
     Chemise à fleurs, bermuda, sandales. Elle sirote : tout ressort entre les côtes. Les fleurs de la chemise s'ouvrent ou se fanent selon l'humeur.
     Pour dormir, un transat. A : les os ; B : la chemise ; C : les fleurs ; D : le bermuda ; G : ce qui brille au fond des yeux. */
  const FLEUR = [['.f.f.', 'fffff', '.fof.', 'fffff', '.f.f.'], ['..f.f..', '.fffff.', 'fffofff', '.foOof.', 'fffofff', '.fffff.', '..f.f..'], ['.f', 'ff']];
  function crane(P, p, g) { // origine sous le menton ; elle regarde à droite
    const cri = p.bouche === 'yell' ? 2.4 : p.bouche === 'talk' ? 1.4 : p.bouche === 'grin' ? .5 : 0, f = p.oeil;
    P.begin(1).ball(2.6, -3.6 + cri, 5, 2.8).commit('A', { bias: -.06 }); if (cri > 1) P.begin().ball(4, -4.6 + cri * .4, 3.8, cri * .7).commit('ink', { edge: 0, bias: -.1 }); // la mâchoire
    P.begin(1.4).ball(-.6, -13, 9.8, 8.8).limb(1, -8, 6, 5, -7.4, 4.2).commit('A', { shadow: [0, 1, .24] }); P.begin().ball(-5.4, -6.6, 2, 2.6).shade(-.14); P.path([[-6, -17], [-5, -15], [-6, -13.6], [-5, -12]], 'A', .34);
    const o = f === 'happy' ? [['.kkk.', 'k...k'], ['.kk', 'k.k']] : f === 'closed' || f === 'blink' ? [['k...k', '.kkk.'], ['k.k', '.k.']] : f === 'hurt' ? [['kk...', '.kkk.', 'kk...'], ['..k', 'kk.', '..k']] : f === 'angry' ? [['kk...', 'kkkk.', 'kkghk', '.kkk.'], ['..k', 'kkk', 'ghk', '.k.']] : f === 'wide' ? [['.kkk.', 'kkkkk', 'kkghk', 'kkggk', 'kkkkk', '.kkk.'], ['.k.', 'kkk', 'ghk', 'ggk', 'kkk', '.k.']] : [['.kkk.', 'kkkkk', 'kkghk', 'kkggk', '.kkk.'], ['.k.', 'kkk', 'ghk', 'ggk', '.k.']];
    RC.poser(P, o[0], -1.8, -13 + (o[0].length < 4 ? 1.6 : 0)); RC.poser(P, o[1], 5.6, -13 + (o[1].length < 4 ? 1.6 : 0)); RC.poser(P, ['k.', 'kk'], 4, -8.4);
    RC.poser(P, ['k.......k', 'kkkkkkkkk', '.wkwkwkw.', cri > 1 ? '.........' : '.kwkwkwk.'], 0, -7); if (f === 'happy' || p.bouche === 'grin') for (const x of [-3.6, 9]) P.dot(x, -7.6, 'scar', .7);
  }
  function chapeau(P, r = 1) { // de la paille tressée, un ruban, un bord mou
    co(P, [[-14, -.4], [-9, -2.6], [0, -3.4], [9, -3], [14.6, -.8], [9, 2.2], [0, 3], [-9, 2]], 'hBlond', 1.6, { bias: .02, shadow: [0, 2, .3], tex: (x, y) => ((round(x) + round(y * 2)) & 1 ? .1 : -.08) });
    P.begin().poly(spline([[-7, -.6], [-7, -5.4], [-4.4, -8.6], [0, -7.8], [4.6, -8.8], [7, -5.4], [7, -.6], [0, .6]], true, 3), { bevel: 3, curve: .6 }).commit('hBlond', { bias: .08, tex: (x, y) => ((round(x) + round(y)) & 1 ? .08 : -.08) });
    P.begin().poly([[-7.2, -3.4], [0, -2.2], [7.2, -3.4], [7.2, -.8], [0, .4], [-7.2, -.8]], { bevel: 1, curve: .4 }).commit('C', { bias: -.08 }); if (r) { P.begin(.4); for (let i = 0; i < 5; i++) P.ball(-5 + cos(i * 1.257) * 2, -2.4 + sin(i * 1.257) * 1.9, 1.5); P.commit('eyewhite', { edge: 1, bias: .3 }); P.dot(-5, -2.4, 'gold', .8); }
  }
  /* un os : deux bosses et une tige */
  const os = (P, a, b, r, bias = 0) => { P.begin(.7).limb(a[0], a[1], r, b[0], b[1], r).ball(a[0], a[1], r * 1.6).ball(b[0], b[1], r * 1.5).commit('A', { bias }); };
  const main = (P, x, y, b = 0) => { bo(P, x, y, 2.3, 2, 'A', { bias: b }); P.dot(x + .6, y - .6, 'A', .3); P.dot(x + .6, y + .6, 'A', .3); P.dot(x + 1.8, y, 'A', .95); };
  function coco(P, x, y, a, boit) { RC.dans(P, xf(x, y, a), () => { P.line(-.6, -2, -3, -8.4, 'B', .8); P.line(-3, -8.4, -4.6, -8.8, 'B', .6); P.begin().ball(0, 0, 4, 3.6).commit('wood', { bias: .08 }); P.begin().ball(0, -2.2, 3.4, 1.3).commit('eyewhite', { edge: 1 }); P.begin().ball(.2, -2, 2.4, .8).commit('D', { edge: 0, bias: .3 }); P.line(3.4, -7, 1.8, -2, 'wood', .7); co(P, [[-.6, -7], [4, -11], [7.6, -6.4], [3.6, -7.4]], 'B', 1.2, { bias: .1 }); P.path([[3.8, -10], [3.4, -7.8]], 'eyewhite', .9); P.path([[1.6, -8.6], [1, -7.2]], 'eyewhite', .9); }); }
  RC.espece('mort-conge', {
    pen: [184, 160, 78, 134], allure: 'pas', haut: 8, fight: { front: 10, hit: [2, 26], reach: 26, shadow: [28, 6, 0], chips: ['#f2ecd6', '#847478'] },
    clips: {
      // elle porte la coco à la bouche, boit, et attend poliment que ça ressorte
      repos: RC.boucle(36, 9, (t) => { const b = sin(t * TAU * 2), v = K(t, [[0, 0], [.16, 0], [.3, 1, 'o'], [.48, 1], [.62, 0, 'o'], [1, 0]]); return { s: 1 + .018 * b, hy: -.6 * sin(t * TAU * 2 - .8), h2x: -4.6 * v, h2y: -13 * v, gorge: v > .9 ? 1 : 0, fuite: clamp((t - .4) / .5, 0, 1), tilt: -.1 * v, ty: -.4 * b, oeil: v > .9 ? 'closed' : t > .72 && t < .77 ? 'blink' : 'open', v: .06 * b }; }),
      // un salut du chapeau, à la place d'un saut
      joie: RC.boucle(18, 12, (t) => { const u = K(t, [[0, 0], [.25, 1, 'o'], [.6, 1], [.85, 0, 'o'], [1, 0]]); return { s: 1 + .03 * sin(t * TAU * 2), y: -1.6 * abs(sin(t * TAU)), salut: u, tilt: .16 * u, lean: .08 * u, hy: -3 - 2 * sin(t * TAU), wa: -1.3, oeil: 'happy', bouche: 'grin' }; }),
    },
    dessin(P, p, g) {
      const w = p.ph * TAU, nue = g.casque < 0 && !RC.porte(g, 'tete'), paume = !paire(g) && !RC.porte(g, 'main'), gai = p.oeil === 'happy', triste = p.oeil === 'angry' || p.oeil === 'hurt' || p.oeil === 'sad';
      const fleurs = (T, L) => { P.use(T); for (const [x, y, s] of L) { const F = triste ? 2 : gai && s ? 1 : 0; RC.poser(P, FLEUR[F], x - [2.5, 3.5, 1][F], y - [2.5, 3.5, 1][F], { f: ['C', triste ? .3 : .74], o: ['gold', .85], O: ['gold', .5] }); } P.use(null); };
      if (p.dort) { // le transat
        const b = sin(w) * .8, T = xf(-1, -9, -.42), R = (x, y) => ap(T, x, y), h = [15, -5.6]; for (const [a, c] of [[[-21, 0], [9, -14]], [[-7, -16], [14, 0]]]) { P.begin().limb(a[0], a[1], 1.4, c[0], c[1], 1.4).commit('wood', { bias: -.1 }); } P.begin().poly(spline([[-20, -21], [-8, -10.4], [6, -7], [17, -12], [18, -9.4], [6, -3.4], [-9, -6.6], [-23, -18.4]], true, 3), { bevel: 1.4 }).commit('eyewhite', { bias: .1 }); { const t = P.order; for (const x of [-21, -14.6, -8, -1.4, 5, 11.4]) P.begin().poly([[x, -24], [x + 3, -24], [x + 3.4, 0], [x + .4, 0]], { bevel: 0 }).commit('C', { only: [t], bias: -.04 }); } li(P, -23, -20, 1.5, -18, -23, 1.5, 'wood');
        for (const [i, dy] of [[1, -1.4], [0, 0]]) { os(P, [4, -9 + dy], [12, -15 + dy], 1.2, i ? -.16 : 0); os(P, [12, -15 + dy], [21, -7 + dy], 1.1, i ? -.16 : 0); P.begin().poly([[19.6, -8 + dy], [23.4, -12.6 + dy], [25, -11.4 + dy], [21.4, -5.6 + dy]], { bevel: 1 }).commit('leather', { bias: i ? -.1 : .1 }); P.line(21, -9.4 + dy, 23, -8 + dy, 'C', .6); }
        co(P, [[-2, -13], [4, -14.6], [11, -17.4], [13, -13.6], [6, -8], [-1, -7.4]], 'D', 2.4, { cv: .4 }); const id = co(P, [[-15, -20.4 - b], [-9, -21 - b], [0, -15.4 - b * .6], [2.4, -10], [-3, -7], [-10, -10.6], [-16, -16]], 'B', 3, { cv: .5 }); fleurs(null, [[-10, -16 - b, 0], [-3.6, -11.6, 0], [-6, -17 - b, 0]]); RC.plaque(P, g, [[-14, -20 - b], [-7, -20.4 - b], [0, -14.6], [-2, -8.6], [-9, -11.4], [-14.6, -16]], { bv: 2.4, filet: [[-10, -18 - b], [-5, -13], [-2, -14]] });
        os(P, [-4, -13], [3, -10.4], 1.1); os(P, [3, -10.4], [8.4, -13.4 - b * .5], 1.1); P.use(xf(-17, -17 - b * .5, -.5)); crane(P, Object.assign({}, p, { oeil: 'closed' }), g); if (g.casque >= 0) RC.coiffe(P, g, p, -.4, -12, 9, 0); else { P.use(mul(xf(-17, -17 - b * .5, -.5), xf(3.4, -14.6, .5))); chapeau(P); } P.use(null); coco(P, 27, -4, 0); arme(P, g, h[0] - 34, -2, 0);
        return { hand: [-19, -2], wa: 0, head: [-20, -26], eye: [-14, -24], mouth: [-12, -20], chest: [-6, -14], light: [-14, -24, '#58dc60', 10, .2] };
      }
      const C = corps(p, 14), Q = (x, y) => ap(C, x, y), T = mul(C, xf(.6 + p.tx, -29.4 + p.ty, p.tilt + p.lean * .3)), h2b = [Q(6.6, -26)[0] + 8.4 + p.h2x, Q(6.6, -26)[1] + 7 + p.h2y], sal = p.salut || 0, hs = ap(T, 12.4, -14.6), h2 = [lerp(h2b[0], hs[0], sal), lerp(h2b[1], hs[1], sal)];
      // le chapeau pend dans le dos quand un casque prend sa place
      if (!nue) { P.use(mul(C, xf(-8, -22 + p.v * 2, -1.2 - p.v * .3))); chapeau(P, 0); P.use(null); } RC.acc(P, g, p, 'dos', ...Q(-6, -22), p.lean, .9);
      const eF = Q(5.6, -26), k2 = ik(eF[0], eF[1], h2[0], h2[1], 7.4 + sal * 1.6, 7.6 + sal * 1.6, 1); os(P, eF, [k2.x, k2.y], 1.1, -.18); os(P, [k2.x, k2.y], [k2.ex, k2.ey], 1.05, -.16);
      // les jambes et les sandales
      for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 6, 3.6), b = i ? -.18 : 0, a = Q(i ? 3 : -2.8, -13), f = [p.x * .4 + (i ? 4.4 : -3.4) + dx, dy + min(0, p.y * .9)], k = ik(a[0], a[1], f[0], f[1] - 2.6, 6.4, 6, -1); os(P, a, [k.x, k.y], 1.2, b); os(P, [k.x, k.y], [k.ex, k.ey], 1.1, b);
        P.begin(.6).limb(k.ex - .6, k.ey + .8, 1.2, k.ex + 4, k.ey + 1.3, 1.1).commit('A', { bias: b }); P.begin().poly([[k.ex - 2.8, k.ey + 1.6], [k.ex + 6, k.ey + 1.6], [k.ex + 6, k.ey + 2.8], [k.ex - 2.8, k.ey + 2.8]], { bevel: .8 }).commit('leather', { bias: b }); P.path([[k.ex - 1.4, k.ey - .4], [k.ex + 1, k.ey + .6], [k.ex + 3, k.ey + .2]], 'leather', .8 + b); P.dot(k.ex + 5, k.ey + .6, 'A', .3); }
      // le bermuda, la chemise ouverte sur les côtes
      for (const [i, l] of [[1, [[.6, -17], [6.4, -17], [7.6, -8.6], [1.8, -8]]], [0, [[-6.6, -17], [1.4, -17], [.8, -8], [-7.4, -8.4]]]]) P.begin().poly(l.map((q) => Q(q[0] + p.ma * (i ? 1 : -1) * sin(p.m * TAU) * (q[1] > -12 ? 1.6 : 0), q[1])), { bevel: 2, curve: .3 }).commit('D', { bias: i ? -.2 : 0 }); P.path([Q(-7, -9.4), Q(.4, -9)], 'D', .9);
      P.use(C); const id = P.begin().poly(spline([[-5.4, -28], [0, -29.6], [6, -28.4], [8.4, -25], [7.6, -19], [8.6 - p.v * 1.4, -14.4], [1, -13.4], [-8.4 - p.v * 2, -14], [-7.4, -20], [-7.8, -25.6]], true, 3), { bevel: 4, curve: .5 }).commit('B', { shadow: [0, 1, .2] });
      P.begin().poly([[1, -29.6], [5.6, -28.6], [6, -23], [5, -14], [2.6, -14], [2.4, -22]], { bevel: 0 }).commit('ink', { only: [id] }); for (const y of [-25.4, -22.8, -20.4, -18]) { P.line(2.8, y, 5.4, y - .6, 'A', .78); } P.line(3.6, -26, 3.8, -16, 'A', .9); P.path([[1.2, -29], [2.2, -22], [2.4, -14]], 'B', .92); P.path([[6, -28.4], [6.2, -22], [5.2, -14]], 'B', .9); P.use(null);
      fleurs(C, [[-3, -24.6, 1], [-.4, -17.2, 0], [-6, -17.4, 1]]);
      // ce qu'elle a bu ressort par les côtes
      if (p.fuite > 0 && p.fuite < 1) for (let i = 0; i < 4; i++) { const u = clamp(p.fuite * 1.6 - i * .16, 0, 1); if (u > 0 && u < 1) { const q = Q(4 + (i & 1) * 1.6, -19); P.dot(q[0], q[1] + u * u * 19, 'D', .9); P.dot(q[0], q[1] + u * u * 19 - 1, 'D', .7); } } if (p.fuite > .8) { const q = Q(4.4, 0); bo(P, q[0] + 1, -.4, 3.4 * smooth(.8, .95, p.fuite), .6, 'D', { bias: .3, flag: NOLINE }); }
      // un sablier en pendentif, couché : lui aussi se repose ; et le reçu de la faux, qui dépasse de la poche
      P.use(mul(C, xf(-3, -20.6, -.06 + p.v * .2))); P.path([[-1, -7.6], [-3, -2]], 'gold', .5); if (!(g.armure >= 0)) { P.begin().poly([[-3.4, -1.6], [-2.6, -1.6], [0, -.3], [2.6, -1.6], [3.4, -1.6], [3.4, 1.8], [2.6, 1.8], [0, .5], [-2.6, 1.8], [-3.4, 1.8]], { bevel: .8 }).commit('gold'); P.dot(-1.8, .4, 'eyewhite', .8); P.dot(-1.8, 1, 'hBlond', .6); P.dot(1.6, .4, 'eyewhite', .8); } P.use(null);
      RC.plaque(P, g, [Q(-7.6, -27), Q(-3, -28.6), Q(1.6, -27.6), Q(2.2, -21), Q(1.4, -17.4), Q(-6.6, -17), Q(-8, -21)], { bv: 2.6, filet: [Q(-6, -25), Q(-2.6, -20.4), Q(1, -25)] });
      RC.acc(P, g, p, 'cou', ...Q(1, -28), 0, .9); os(P, Q(.8, -28), Q(.8, -31), 1.3, -.1);
      // la tête, le chapeau
      P.use(T); crane(P, p, g); RC.acc(P, g, p, 'visage', 4, -10.6, 0, 1.1); if (nue) { const s = p.salut || 0, u = p.oeil === 'hurt' ? 3.6 : max(0, -p.y) * .16; P.use(mul(T, xf(-.6 + s * 2, -20 - s * 1.6 - u, -.1 + s * .6 - p.v * .1))); chapeau(P); } else RC.coiffe(P, g, p, -.4, -11.8, 9, -.02); P.use(null);
      if (paume && sal < .2) { coco(P, h2[0] + 1.4, h2[1] - 1, -(p.gorge || 0) * .5); main(P, h2[0], h2[1], -.06); } else main(P, h2[0], h2[1], -.06); RC.acc(P, g, p, 'main', h2[0] + 1, h2[1], 0, .9);
      // le bras de devant : une manche courte, deux os
      const eN = Q(-6, -26), h = [eN[0] + 14 + p.hx, eN[1] + 6 + p.hy], wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }), k = ik(eN[0], eN[1], h[0], h[1], 7.8, 8, 1); os(P, eN, [k.x, k.y], 1.2); os(P, [k.x, k.y], [k.ex, k.ey], 1.1); main(P, h[0], h[1], .04);
      const a = atan2(k.y - eN[1], k.x - eN[0]), S = xf(eN[0], eN[1], a); P.use(S).begin().poly(spline([[-3, -2.8], [1, -3.6], [6, -3.4], [6.4, 3], [1, 3.6], [-3, 2.6]], true, 3), { bevel: 2.4, curve: .5 }).commit('B', { shadow: [1, 1, .2] }); P.path([[5.4, -2.8], [5.8, 2.4]], 'B', .3); P.use(null); fleurs(S, [[1.8, .2, 1]]); epaule(P, g, eN[0] - .8, eN[1] - 1.4, 3.8);
      return { hand: h, wa, head: ap(T, 0, -12), eye: ap(T, 3, -11), mouth: ap(T, 5, -5), chest: Q(0, -21), light: [...ap(T, 4, -11), '#58dc60', 12, .22] };
    },
  });

  /* ================= PERSONNE =================
     On ne voit que ce qu'il porte : chapeau, lunettes, écharpe, gants, et ses pas. Les lunettes font tout le visage. L'armure forgée lui dessine
     enfin un corps, creux : on voit l'envers des plaques par le col. A : les gants ; B : le chapeau ; C et D : l'écharpe ; G : l'éclat des verres. */
  function lunettes(P, p) { // origine entre les deux verres ; chaque humeur change la forme des verres et de leur reflet
    const V = { open: ['.oooo.', 'ogglbo', 'oglbbo', 'olbbgo', 'obbgbo', '.oooo.'], blink: ['......', '......', 'oooooo', 'ogglbo', 'oooooo', '......'], closed: ['......', '......', '......', 'o....o', '.oooo.', '......'], happy: ['......', '.oooo.', 'oggggo', 'oo..oo', 'o....o', '......'], angry: ['oo....', 'oboo..', 'oglooo', 'oglbbo', 'olbbgo', '.oooo.'], hurt: ['oo....', '.ooo..', '...ooo', '...ooo', '.ooo..', 'oo....'], wide: ['oooooo', 'oggggo', 'ogglbo', 'oglbbo', 'olbbgo', 'obbggo', 'oooooo'], sad: ['....oo', '..oobo', 'ooglbo', 'oglbbo', 'obbbgo', '.oooo.'] }, L = V[p.oeil] || V.open, tourne = p.oeil === 'angry' || p.oeil === 'sad' || p.oeil === 'hurt';
    const M = { o: ['gold', .74], g: ['G', .97], l: ['G', .7], b: ['G', .3] }, N = (tourne ? L.map((r) => r.split('').reverse().join('')) : L).map((r) => r.slice(0, 2) + r.slice(3)); P.path([[-4.4, -.6], [-9, -1.8]], 'gold', .4); P.path([[1.6, -1], [3.6, -1]], 'gold', .92); RC.poser(P, L, -4.6, -3.4, M); RC.poser(P, N, 3.6, -3.4, M);
  }
  /* une trace de pas, semelle et talon, sans contour ; u : 0 fraîche, 1 effacée */
  const trace = (P, x, y, u) => { const l = 5 * (1 - u); if (l < 1) return; for (const [a, b, c] of [[0, l, 2.4], [-3.6, -3.6 + l * .5, 2]]) P.begin().poly([[x + a, y - c], [x + b - .8, y - c], [x + b, y - c * .5], [x + b - .8, y], [x + a, y]], { bevel: 0 }).commit('ash', { bias: -.2 + u * .1, flag: NOLINE, edge: 0 }); };
  /* une main ouverte dans son gant blanc : doigts en l'air pour un signe, en bas quand elle pend */
  const PAUME = ['..w.w.w..', '..w.w.w.w', '..w.w.w.w', 'w.wwwwwws', 'wwwwwwwws', '.wwwwwws.', '..wwwws..', '..sssss..', '..ddddd..'], PEND = ['..ddddd..', '..sssss..', '..wwwwws.', '.wwwwwws.', 'wwwwwwws.', 'w.wswsws.', '..w.w.w..', '....w.w..'], BLANC = { w: ['A', .84], s: ['A', .55], d: ['A', .4] };
  RC.espece('personne', {
    pen: [184, 156, 82, 132], allure: 'pas', haut: 8, fight: { front: 10, hit: [2, 26], reach: 26, shadow: [22, 4, 0], chips: ['#ffe480', '#d46614'] },
    clips: {
      // un papillon se pose sur une épaule qu'on ne voit pas ; il s'immobilise pour ne pas le gêner
      repos: RC.boucle(40, 9, (t) => { const b = sin(t * TAU * 2), q = K(t, [[0, 0], [.3, 0], [.4, 1, 'o'], [.78, 1], [.88, 0, 'i'], [1, 0]]); return { s: 1 + .02 * b * (1 - q), hy: -.7 * b, h2y: -7 * (1 - q) - .7 * sin(t * TAU * 2 - 1.2), h2x: (1 - q) * 2.4 * sin(t * TAU * 5), tilt: -.16 * q, tx: -.8 * q, papillon: t, tape: t < .3 ? max(0, sin(t / .3 * PI * 6)) : 0, oeil: q > .9 && t < .6 ? 'wide' : t > .62 && t < .76 ? 'happy' : t > .1 && t < .14 ? 'blink' : 'open' }; }),
    },
    dessin(P, p, g) {
      const w = p.ph * TAU, C = corps(p, 12), Q = (x, y) => ap(C, x, y), T = mul(C, xf(1 + p.tx, -33 + p.ty, p.tilt + p.lean * .5)), mur = g.armure >= 0, dort = p.dort, W = p.ma > .8 ? 40 : 14, lev = min(0, p.y);
      // les traces : fraîches sous lui, effacées derrière
      if (!dort) { if (p.ma > .3) for (let i = 0; i < 5; i++) { trace(P, 9 - (i + (p.m * 2) % 1) * W * .8, (i & 1) ^ (p.m >= .5 ? 1 : 0) ? -2 : 0, clamp((i + (p.m * 2) % 1) / 5, 0, .95)); } else if (lev > -2) { trace(P, 4.4, -2, 0); trace(P, -3.6, 0, (p.tape || 0) > .4 ? .5 : 0); } }
      // l'écharpe : elle traîne loin derrière, avec un temps de retard
      const n0 = Q(-1.6, -29), bas = (C, r) => C.forEach((c, i) => { c[1] = min(c[1], -r); }), pan = (len, a, bd, r, ph, b) => { const S = chain(n0[0], n0[1], a, len, 9, bd, .5 + abs(p.v) * .2, w + ph, 3.4); bas(S, r); for (let i = 8; i >= 0; i--) P.begin().limb(S[i][0], S[i][1], r, S[i + 1][0], S[i + 1][1], r * 1.04).commit(i % 3 === 2 ? 'D' : 'C', { bias: b, edge: i === 8 ? 2 : 0 }); const e = S[9]; for (const d of [-1, 0, 1]) P.line(e[0] - sin(e[2]) * d * 1.8, e[1] + cos(e[2]) * d * 1.8, e[0] - sin(e[2]) * d * 2.2 + cos(e[2]) * 3, e[1] + cos(e[2]) * d * 2.2 + sin(e[2]) * 3, 'D', .7 + b); };
      RC.acc(P, g, p, 'dos', ...Q(-5, -25), p.lean, .9); pan(dort ? 20 : 26, PI - .7 + p.v * .75, dort ? -.6 : -.9 - p.v * .5, 2.7, 0, -.1);
      // le bras du fond : un gant, et rien au bout
      const eF = Q(6, -26), h2 = [eF[0] + 10 + p.h2x, eF[1] + 2.6 + p.h2y]; if (mur) { const k = ik(eF[0], eF[1], h2[0], h2[1], 7.6, 7.6, 1), a = atan2(k.ey - k.y, k.ex - k.x); P.use(xf(k.ex, k.ey, a)); pl(P, [[-7, -2.4], [-1, -2], [-1, 2], [-7, 2.4]], RC.metal(g), 1.4, { bias: -.2, cv: .4 }); P.use(null); }
      const gant = (x, y, a, b) => { P.use(xf(x, y, a)); P.begin(.5).ball(.2, 0, 3.3, 3.1).limb(-.4, -1.6, 1.3, 2, -3, 1.2).commit('A', { bias: b, shadow: [1, 1, .16] }); P.begin().poly([[-5.4, -3], [-2.4, -2.6], [-2.4, 2.6], [-5.4, 3]], { bevel: 1, curve: .4 }).commit('A', { bias: b - .16 }); P.begin().ball(-5.6, 0, 1, 2.6).commit('ink', { edge: 0, bias: -.1 }); for (const Y of [-.9, 1]) P.line(1.4, Y, 3, Y, 'A', .3 + b); P.use(null); };
      if (paire(g)) gant(h2[0], h2[1], 0, -.14); else RC.poser(P, dort || p.oeil === 'hurt' ? PEND : PAUME, h2[0] - 4.5, h2[1] - 5, BLANC); if (!paire(g)) RC.acc(P, g, p, 'main', h2[0] + 2, h2[1], 0, .9);
      // avec une armure : deux jambières vides, une cuirasse creuse, une ceinture
      if (mur) { const m = RC.metal(g), lu = RC.rang(g) >= 3 ? GLOWS[g.armure] : m, kl = RC.rang(g) >= 3 ? .55 : .1;
        for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 6, 3.8), b = i ? -.18 : 0, a = Q(i ? 3.4 : -2.8, -14), f = [p.x * .4 + (i ? 4.6 : -3.4) + dx, dy + min(0, p.y * .9)], k = ik(a[0], a[1], f[0], f[1] - 2.4, 6.6, 6.6, -1), an = atan2(k.ey - k.y, k.ex - k.x); P.use(xf(k.x, k.y, an)); pl(P, [[-1, -2.8], [5.4, -2.4], [6, 2], [-1, 2.6]], m, 1.8, { bias: b, cv: .5 }); bo(P, -.6, 0, 2.9, 2.6, m, { bias: b + .04 }); P.line(1.6, -.6, 4.8, -.4, lu, kl); P.use(null); co(P, [[k.ex - 2.6, k.ey - 1], [k.ex + 1.4, k.ey - 1.4], [k.ex + 5, k.ey + 1], [k.ex + 5.2, k.ey + 2.4], [k.ex - 2.8, k.ey + 2.4]], m, 1.6, { bias: b - .06 }); }
        co(P, [Q(-6.4, -15.4), Q(-1, -15), Q(-1.6, -9.6), Q(-5, -8), Q(-8, -10)], m, 1.8, { bias: -.04, cv: .3 }); co(P, [Q(2, -15), Q(6.6, -15.4), Q(8.4, -10), Q(5.4, -8.2), Q(2.4, -9.6)], m, 1.8, { bias: -.1, cv: .3 });
        co(P, [Q(-6, -27), Q(0, -29.4), Q(6.4, -27.4), Q(3, -24.6), Q(-3, -24.6)], 'dark', 1, { bias: -.2 }); // l'envers de la dossière
        co(P, [Q(-7.4, -26.4), Q(-3, -26), Q(1, -24.2), Q(4.6, -26), Q(8.2, -26.4), Q(8.6, -21), Q(6.4, -15), Q(-5.6, -15), Q(-8.2, -21)], m, 3.6, { cv: .7, shadow: [0, 1, .24] }); P.path([Q(2, -23.6), Q(2.4, -15.6)], m, .86); P.path([Q(1, -23.6), Q(1.4, -15.6)], m, .12); P.path([Q(-5.6, -22.6), Q(-1.6, -19), Q(4, -20.4), Q(7, -23)], lu, kl);
        P.path([Q(-6.4, -14.8), Q(6.8, -14.8)], 'leather', .5); P.path([Q(-6.4, -13.8), Q(6.8, -13.8)], 'leather', .25); bo(P, ...Q(1.4, -14.4), 1.5, 1.3, 'gold'); }
      else { const c = Q(0, -13), e = Q(4.2, -20); P.begin().ball(c[0], c[1], 6.8, 2.2).commit('ink', { edge: 0, bias: -.1 }); P.path([[c[0] - 6, c[1] - 1], [c[0], c[1] - 2.2], [c[0] + 6, c[1] - 1]], 'leather', .2); co(P, [[c[0] - 7.4, c[1] - .6], [c[0], c[1] + 1.6], [c[0] + 7.4, c[1] - .6], [c[0] + 7.2, c[1] + 2], [c[0], c[1] + 4.2], [c[0] - 7.2, c[1] + 2]], 'leather', 1.2, { cv: .4 }); pl(P, [[c[0] - .4, c[1] + 1], [c[0] + 3.4, c[1] + .8], [c[0] + 3.4, c[1] + 4.2], [c[0] - .4, c[1] + 4.4]], 'gold', 1, {}); P.dot(c[0] + 1.6, c[1] + 2.6, 'leather', .2); co(P, [[c[0] - 7.6, c[1] + 1], [c[0] - 3.4, c[1] + 2.4], [c[0] - 3, c[1] + 6.4], [c[0] - 5.6, c[1] + 7.4], [c[0] - 8, c[1] + 5.4]], 'leather', 1.6, { bias: .06 }); P.dot(c[0] - 5.2, c[1] + 4, 'gold', .8); // une ceinture autour de rien
        P.use(xf(e[0], e[1], -.08 + p.v * .2)); pl(P, [[-4.6, -3.2], [4.6, -3.2], [4.6, 3.2], [-4.6, 3.2]], 'eyewhite', .8, { bias: .1 }); P.begin().poly([[-4.6, -3.2], [4.6, -3.2], [4.6, -1.2], [-4.6, -1.2]], { bevel: 0 }).commit('scarf', { only: [P.order], bias: .1 }); P.path([[-3, .8], [-1.6, .2], [-.6, 1.4], [.8, .2], [2.6, 1]], 'ink', .3); P.use(null); }
      if (!mur && p.fx > .5) { const L = [[-7, -27], [-8.4, -20], [-7, -13], [-5, -6], [-4.6, -1], [5.4, -1], [5, -6], [6.8, -13], [8.6, -20], [7.6, -27]]; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i * 4 + j + floor(p.ph * 24)) % 3 === 0) { const q = Q(lerp(L[i][0], L[i + 1][0], j / 4), lerp(L[i][1], L[i + 1][1], j / 4)); P.dot(q[0], q[1], 'G', .5 + .5 * p.fx); } } // à l'effort, on devine quelqu'un
      // l'écharpe, deux tours autour d'un cou absent
      RC.acc(P, g, p, 'cou', ...Q(0, -29), 0, 1); co(P, [Q(-6.4, -30.4), Q(0, -32), Q(6.6, -30.6), Q(5, -28.4), Q(-5, -28.4)], 'ink', 1, { bias: -.1 }); const e1 = co(P, [Q(-7.4, -30.6), Q(-3, -28.8), Q(3, -28.6), Q(7.6, -30.6), Q(7.4, -27), Q(3, -24.8), Q(-3, -25), Q(-7.4, -27.2)], 'C', 2, { cv: .5, shadow: [0, 1, .2] }); for (const x of [-5, .6, 5.4]) P.begin().poly([Q(x, -31), Q(x + 2, -31), Q(x + 1.4, -24), Q(x - .6, -24)], { bevel: 0 }).commit('D', { only: [e1] });
      { const q = Q(-3.4, -26), S = chain(q[0], q[1], PI / 2 + .1 + p.v * .5, 12, 5, .2, .3, w + 2, 2.4); for (let i = 4; i >= 0; i--) P.begin().limb(S[i][0], S[i][1], 2.4, S[i + 1][0], S[i + 1][1], 2.6).commit(i === 2 || i === 4 ? 'D' : 'C', { edge: i === 4 ? 2 : 0, shadow: i === 4 ? [1, 1, .16] : null }); const e = S[5]; for (const d of [-1.6, 0, 1.6]) P.line(e[0] + d, e[1] + 2, e[0] + d - p.v * 2, e[1] + 4.4, 'D', .8); }
      // les lunettes, le chapeau : entre les deux, il y a quelqu'un
      P.use(T); RC.acc(P, g, p, 'visage', 3, -7, 0, 1); RC.dans(P, xf(2.4, -7.6 + (p.oeil === 'wide' ? -1.4 : p.oeil === 'hurt' ? 1.4 : 0), p.oeil === 'hurt' ? .24 : 0), () => lunettes(P, p)); if (p.bouche === 'talk' || p.bouche === 'yell') for (const [a, l] of [[-.5, 3], [0, 3.6], [.5, 3]]) P.line(10 + cos(a) * 1.6, -3.6 + sin(a) * 1.6 * 2, 10 + cos(a) * (1.6 + l * (p.bouche === 'yell' ? 1 : .6)), -3.6 + sin(a) * 2 * (1.6 + l * .5), 'eyewhite', .8);
      if (!RC.coiffe(P, g, p, .4, -9.4, 6.8, 0) && !RC.porte(g, 'tete')) { const u = p.oeil === 'wide' ? 2.4 : p.oeil === 'hurt' ? 4 : max(0, -p.y) * .2; P.use(mul(T, xf(.2 - p.v * 1.4, -13.4 - u + (dort ? 5 : 0), -.07 - p.v * .12 + (dort ? .3 : 0))));
        co(P, [[-12, .2], [-7, 2.6], [0, 3.6], [7, 2.8], [12.4, 0], [7, -1], [0, -.6], [-7, -1]], 'B', 1.4, { bias: -.24 }); P.begin().ball(0, 1.2, 7, 1.6).commit('ink', { edge: 0, bias: -.1 }); // le dessous : personne là-dedans non plus
        P.begin().poly(spline([[-6.4, -.6], [-6.8, -6], [-5, -11.4], [-1.4, -9.8], [3, -11.8], [6, -6.6], [6.6, -.6], [0, .8]], true, 3), { bevel: 3, curve: .6 }).commit('B', { bias: .02 }); P.begin().poly([[-6.8, -3.8], [0, -2.4], [6.8, -3.8], [6.8, -.6], [0, .8], [-6.8, -.6]], { bevel: .8, curve: .4 }).commit('C', { bias: -.1 }); co(P, [[-12.4, -1], [-7, -2.2], [-6.8, -.6], [0, 1], [6.8, -.6], [7, -2], [12.8, -1.2], [7, 1.8], [0, 2.8], [-7, 1.6]], 'B', 1, { bias: .1, shadow: [0, 1, .2] }); me(P, -5.4, -1.8, -4.6 - p.v * 2, -8, 2.6, -1.6, 'gold', { bias: .1 }); } P.use(null);
      // le gant de devant, l'arme, l'épaule
      const eN = Q(-6, -26), libre = g.arme < 0, h = libre ? [eN[0] - 1.6 + p.hx * 1.6, eN[1] + 11 + p.hy] : [eN[0] + 13.4 + p.hx, eN[1] + 7.4 + p.hy], wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] });
      if (mur) { const k = ik(eN[0], eN[1], h[0], h[1], 8.4, 8.4, 1), a = atan2(k.ey - k.y, k.ex - k.x); P.use(xf(k.ex, k.ey, a)); pl(P, [[-8, -2.8], [-1.6, -2.4], [-1.6, 2.2], [-8, 2.6]], RC.metal(g), 1.6, { cv: .5 }); P.line(-6.6, -.6, -3, -.4, RC.rang(g) >= 3 ? GLOWS[g.armure] : RC.metal(g), .2); P.use(null); }
      if (libre && !(p.fx > .3) && p.hy > -6) RC.poser(P, PEND, h[0] - 4.5, h[1] - 3, BLANC); else gant(h[0], h[1], p.wa * .3 + .1, .04); if (mur) epaule(P, g, eN[0] - .4, eN[1] - .6, 4.6, -.5, .9);
      // le papillon
      if (p.papillon != null) { const t = p.papillon, pose = t > .4 && t < .78, a = t * TAU, z = Q(-7.4, -28.6 - (mur ? 3 : 0)), u = t < .4 ? 1 - smooth(.12, .4, t) : t > .78 ? smooth(.78, 1, t) : 0, x = z[0] + (cos(a * 2) * 9 - 13) * u, y = z[1] - u * 17 + sin(a * 5) * 2.4 * u, o = pose ? (floor(t * 40) % 9 < 7 ? 0 : 1) : floor(t * 40) & 1; RC.poser(P, o ? ['b...b', 'bb.bb', '.bkb.', 'bb.bb'] : ['..bb.', '..bbb', '.kbb.', '..b..'], x - 2, y - 3.6, { b: [pose ? 'G' : 'G', .62], k: ['ink', .1] }); }
      return { hand: h, wa, head: ap(T, 0, -10), eye: ap(T, 3, -8), mouth: ap(T, 6, -4), chest: Q(0, -21) };
    },
  });

  /* ================= LA FENÊTRE =================
     Une fenêtre du Système qui a pris des jambes pour comprendre les gens. Son visage est fait de carrés, posés un peu trop bien. Quand elle réfléchit,
     une barre se remplit ; quand elle parle, du texte défile ; quand on la frappe, des copies s'ouvrent derrière. A : le cadre ; C : les bottes ; D : le pansement ; G : la lumière. */
  const VISAGES = { // yeux (gauche, droite), bouche : 1 carré = 1 lettre
    open: [['##', '##', '##'], ['##', '##', '##'], ['#....#', '.####.']], blink: [['..', '..', '##'], ['..', '..', '##'], ['#....#', '.####.']], happy: [['.##.', '#..#'], ['.##.', '#..#'], ['######', '#....#', '.####.']],
    angry: [['##..', '.###', '..##'], ['..##', '###.', '##..'], ['.####.', '#....#']], hurt: [['#..', '.##', '#..'], ['..#', '##.', '..#'], ['#.#.#.', '.#.#.#']], wide: [['###', '#.#', '###'], ['###', '#.#', '###'], ['.##.', '.##.']],
    sad: [['..##', '.##.', '.##.'], ['##..', '.##.', '.##.'], ['.####.', '#....#']], closed: [['....', '####'], ['....', '####'], ['.##.']],
  };
  RC.espece('fenetre', {
    pen: [186, 150, 78, 126], allure: 'pas', haut: 8, fight: { front: 14, hit: [2, 26], reach: 26, shadow: [34, 6, 0], chips: ['#88dcff', '#2c70ec'] },
    clips: {
      // elle regarde, elle ne comprend pas, elle charge, elle sourit : c'est ce qu'il fallait faire
      repos: RC.boucle(48, 9, (t) => { const b = sin(t * TAU * 3), c = t > .4 && t < .74; return { s: 1 + .016 * b, hy: -.6 * sin(t * TAU * 3 - .8), h2y: -.6 * b, charge: c ? clamp((t - .42) / .28, 0, 1) : 0, regard: t < .16 ? 0 : t < .28 ? -1 : t < .4 ? 1 : 0, oeil: t > .76 && t < .96 ? 'happy' : t > .1 && t < .13 ? 'blink' : 'open', tilt: t > .16 && t < .4 ? .05 * (t < .28 ? -1 : 1) : 0 }; }),
      technique: { n: 34, fps: 24, hit: .62, next: 'repos', pose(t, g) { const r = RC.GARDE[RC.genre(g)]; return Object.assign({}, RC.BASE, { ph: (t * 2) % 1, charge: t < .54 ? K(t, [[0, .01], [.1, .1], [.3, .7], [.36, .72], [.5, 1]]) : 0, y: K(t, [[0, 0], [.2, -5, 'o'], [.56, -8], [.66, 1.5, 'i2'], [1, 0]]), s: K(t, [[0, 1], [.1, .9, 'o'], [.3, 1.04, 'o'], [.56, 1.08], [.66, .9, 'i2'], [1, 1]]), hy: K(t, [[0, 0], [.5, -10, 'o'], [.56, -9], [.66, 1, 'i2'], [1, 0]]), hx: K(t, [[0, 0], [.5, 2], [.66, 7, 'i2'], [1, 0]]), wa: K(t, [[0, r], [.5, -1.57, 'o'], [.56, -1.45], [.66, .2, 'i2'], [1, r]]), h2y: K(t, [[0, 0], [.4, -8, 'o'], [1, 0]]), oeil: t < .56 ? 'open' : t < .8 ? 'angry' : 'happy', bouche: t > .56 && t < .8 ? 'yell' : '', fx: K(t, [[0, 0], [.5, 1, 'o'], [.7, 1], [1, 0]]), eclat: t > .54 && t < .72 ? 1 : 0 }); } },
    },
    dessin(P, p, g) {
      const w = p.ph * TAU, dort = p.dort, C = mul(corps(p, 13), xf(0, 0)), haut = dort ? 7 : 0, F = mul(C, xf(p.tx * .6, -29 + p.ty * .6 + haut, p.tilt + (dort ? .06 : 0) - p.v * .03)), Q = (x, y) => ap(F, x, y), L = 17.4, H = 14, choc = p.oeil === 'hurt', gr = RC.gros(P) ? 2 : 1;
      RC.acc(P, g, p, 'dos', ...Q(-10, 0), p.lean, .9);
      // les copies qui s'ouvrent quand on la touche
      if (choc || p.eclat) for (const i of [2, 1]) { P.use(mul(F, xf(-5 * i, -4.6 * i))); pl(P, [[-L, -H], [L, -H], [L, H], [-L, H]], 'A', 1, { bias: -.12 }); pl(P, [[-L + 1.6, -H + 5], [L - 1.6, -H + 5], [L - 1.6, H - 1.6], [-L + 1.6, H - 1.6]], 'ink', 0, { edge: 0 }); P.path([[-L + 2, -H + 2.6], [L - 8, -H + 2.6]], 'G', .4); P.use(null); }
      // le bras du fond : des carrés en file
      const bras = (a, h, b, n = 5) => { const k = ik(a[0], a[1], h[0], h[1], 7.4, 7.4, 1); for (let i = 0; i < n; i++) { const u = i / (n - 1), q = u < .5 ? [lerp(a[0], k.x, u * 2), lerp(a[1], k.y, u * 2)] : [lerp(k.x, h[0], u * 2 - 1), lerp(k.y, h[1], u * 2 - 1)], r = 1.5; P.begin().poly([[q[0] - r, q[1] - r], [q[0] + r, q[1] - r], [q[0] + r, q[1] + r], [q[0] - r, q[1] + r]], { bevel: .6 }).commit('G', { glow: .5 + b + .16 * sin(w * 2 - i) }); } }, main = (x, y, b) => { P.begin(.4).ball(x, y, 2.7, 2.5).limb(x - .6, y - 1.6, 1.1, x + 1.2, y - 3, 1).commit('D', { bias: b, shadow: [1, 1, .16] }); P.line(x + 1.2, y - .8, x + 2.4, y - .8, 'D', .3); P.line(x + 1.2, y + .8, x + 2.4, y + .8, 'D', .3); };
      const eF = Q(L - 1, 3), h2 = [eF[0] + 7 + p.h2x, eF[1] + 5 + p.h2y]; bras(eF, h2, -.1); main(h2[0], h2[1], -.12); if (!paire(g)) RC.acc(P, g, p, 'main', h2[0] + 1, h2[1], 0, .9);
      // les jambes : des bottes un peu grandes, empruntées
      for (const i of [1, 0]) { const [dx, dy] = RC.pas(p, i, 2, 6, 3.8), b = i ? -.18 : 0, a = [C[4] + (i ? 5 : -5) * C[0] + 0, 0], hq = ap(C, i ? 5 : -5, -15 + haut), f = [p.x * .5 + (i ? 6.4 : -5) + dx + (dort ? 7 : 0), dy + min(0, p.y * .9)], k = ik(hq[0], hq[1], f[0], f[1] - 5, 6, 6, -1); P.begin(.8).limb(hq[0], hq[1], 2.2, k.x, k.y, 2).limb(k.x, k.y, 2, k.ex, k.ey, 2).commit('A', { bias: b - .1 }); co(P, [[k.ex - 3, k.ey - 1.4], [k.ex + 2.6, k.ey - 1.4], [k.ex + 2.8, k.ey + 1.6], [k.ex + 6.4, k.ey + 2.4], [k.ex + 7, k.ey + 5], [k.ex - 3, k.ey + 5]], 'C', 2, { bias: b, cv: .3 }); P.path([[k.ex - 2.8, k.ey - .4], [k.ex + 2.6, k.ey - .4]], 'C', .86 + b); P.path([[k.ex - 2.6, k.ey + 4.6], [k.ex + 6.6, k.ey + 4.6]], 'C', .06); }
      // le panneau : une tranche, un cadre, un bandeau, un écran
      P.use(F); pl(P, [[-L - 2.4, -H + 2], [-L, -H], [-L, H], [-L - 2.4, H - 1]], 'A', .8, { bias: -.26 }); const cadre = pl(P, [[-L, -H], [L, -H], [L, H], [-L, H]], 'A', 1.6, { bias: .02, shadow: [0, 1, .2] });
      const ecran = pl(P, [[-L + 2, -H + 5.6], [L - 2, -H + 5.6], [L - 2, H - 2], [-L + 2, H - 2]], 'ink', 0, { edge: 0, tex: () => -.06 }); { const o = P.order; P.begin().poly([[-L + 2, -H + 5.6], [L - 2, -H + 5.6], [L - 2, H - 2], [-L + 2, H - 2]], { bevel: 0 }).commit('B', { only: [o], bias: -.42, tex: (x, y) => ((round(y) & 1) ? .05 : 0) + smooth(12, 0, Math.hypot(x - Q(0, 2)[0] - P.ox, y - Q(0, 2)[1] - P.oy)) * .1 }); }
      P.path([[-L + 1, -H + 1], [L - 1, -H + 1]], 'G', .72); P.path([[-L + 1, H - 1], [-L + 1, -H + 1]], 'G', .5); for (const [x, y] of [[-L, -H], [L - 1, -H], [-L, H - 1], [L - 1, H - 1]]) { P.dot(x, y, 'G', .97); }
      P.path([[-L + 3, -H + 3.4], [-L + 9, -H + 3.4]], 'G', .9); P.path([[-L + 11, -H + 3.4], [-L + 14, -H + 3.4]], 'G', .6);
      // la croix de fermeture, cachée sous un pansement : on ne sait jamais
      RC.poser(P, ['r.r', '.r.', 'r.r'], L - 6.4, -H + 1.6, { r: ['scarf', .7] }); P.use(mul(F, xf(L - 4.4, -H + 3, -.5))); co(P, [[-5, -1.8], [5, -1.8], [5.4, 0], [5, 1.8], [-5, 1.8], [-5.4, 0]], 'D', 1, { shadow: [0, 1, .2] }); P.begin().poly([[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]], { bevel: 0 }).commit('D', { only: [P.order], bias: -.16 }); P.dot(-.6, -.4, 'D', .3); P.dot(.8, .6, 'D', .3); P.use(F);
      // le visage, en carrés
      const f = VISAGES[p.oeil] || VISAGES.open, v = (p.regard || 0) * 2, lu = .82 + .1 * sin(w * 3), pose = (r, cx, y) => RC.poser(P, r.map((l) => l), cx - r[0].length / 2, y, { '#': ['G', lu] });
      if (dort) { const u = (p.ph * 2) % 2, x = lerp(-9, 7, abs(u - 1)), y = -2 + 4 * abs(sin(w * 1.5)); RC.poser(P, ['####', '#..#', '####'], x, y, { '#': ['G', .5] }); } // en veille : un petit carré se promène
      else if (p.charge > 0) { pose(['##', '##'], -6 + 2 * sin(w * 2), -4.6); pose(['##', '##'], 5 + 2 * sin(w * 2), -4.6); P.begin().poly([[-11, 3], [11, 3], [11, 8], [-11, 8]], { bevel: 0 }).commit('G', { glow: .4, edge: 0 }); P.begin().poly([[-10, 4], [10, 4], [10, 7], [-10, 7]], { bevel: 0 }).commit('ink', { edge: 0 }); const n = floor(p.charge * 7.99); for (let i = 0; i < n; i++) P.begin().poly([[-9.4 + i * 2.7, 4.4], [-7.4 + i * 2.7, 4.4], [-7.4 + i * 2.7, 6.6], [-9.4 + i * 2.7, 6.6]], { bevel: 0 }).commit('G', { glow: .9, edge: 0 }); }
      else { pose(f[0], -6 + v, -5.4 + (f[0].length < 3 ? 1 : 0)); pose(f[1], 6 + v, -5.4 + (f[1].length < 3 ? 1 : 0)); const cri = p.bouche === 'yell' ? ['######', '#....#', '#....#', '.####.'] : null; if (p.bouche === 'talk' || (p.bouche === '' && p.h2x === 2)) { const n = floor(p.ph * 24) % 12; for (const [y, l] of [[3, 11], [6, 8]]) for (let i = 0; i < l; i++) if ((y === 3 ? i : i + 11) <= n * 1.8 && i % 4 !== 3) P.dot(-10 + i * 1.9, y, 'G', .9); } else pose(cri || (p.oeil === 'open' && p.bouche === 'grin' ? VISAGES.happy[2] : f[2]), v, 2.4); }
      if (choc) for (const [y, d] of [[-3, 3], [1, -4], [6, 2]]) P.path([[-L + 3, y], [L - 3, y]], 'G', .5 + .1 * d); // des lignes de travers
      if (p.eclat) RC.poser(P, ['.......#', '......##', '#....##.', '##..##..', '.####...', '..##....'], -4, -3, { '#': ['G', .98] });
      P.use(null);
      // le cadre forgé : quatre coins, une traverse, un ornement
      if (g.armure >= 0) { const m = RC.metal(g), lu2 = RC.rang(g) >= 3 ? GLOWS[g.armure] : m, k2 = RC.rang(g) >= 3 ? .6 : .1; P.use(F); for (const [x, y, sx, sy] of [[-L, -H, 1, 1], [-L, H, 1, -1], [L, H, -1, -1]]) { P.begin().poly([[x - 2 * sx, y - 2 * sy], [x + 9 * sx, y - 2 * sy], [x + 7 * sx, y + 2 * sy], [x + 2.4 * sx, y + 2.6 * sy], [x + 2 * sx, y + 7 * sy], [x - 2 * sx, y + 9 * sy]], { bevel: 1.6, curve: .3 }).commit(m, { shadow: [0, 1, .24], bias: sy < 0 ? -.05 : .02 }); P.dot(x + sx * .8, y + sy * .8, lu2, k2 > .3 ? .8 : .08); } pl(P, [[-8, H - 2], [8, H - 2], [6, H + 3.4], [0, H + 5.6], [-6, H + 3.4]], m, 1.8, { cv: .4, shadow: [0, 1, .2] }); P.path([[-4.6, H + .4], [0, H + 3], [4.6, H + .4]], lu2, k2); P.use(null); }
      RC.acc(P, g, p, 'visage', ...Q(1, -3), 0, 1.2); RC.acc(P, g, p, 'cou', ...Q(0, H), 0, 1.1); RC.coiffe(P, g, p, ...Q(-2, -H - 3), 7, p.tilt); P.use(null);
      // le bras de devant et l'arme
      const eN = Q(-L + 1, 4), h = [eN[0] + 13 + p.hx, eN[1] + 9.4 + p.hy], wa = arme(P, g, h[0], h[1], p.wa, { seconde: [h2[0], h2[1], p.wb] }); bras(eN, h, .06); main(h[0], h[1], .04); epaule(P, g, eN[0] - 1.4, eN[1] - 1.4, 4, -.6, .8);
      return { hand: h, wa, head: Q(0, -H), eye: Q(1, -4), mouth: Q(0, 4), chest: Q(0, 2), light: [...Q(0, 0), '#48acfc', 30, dort ? .2 : .42] };
    },
  });
});
