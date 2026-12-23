/* gestes.js : les gestes des humains, et la fiche ACTORS.humain. Repère du corps : origine au sol entre les pieds, regard vers la droite.
   Un geste = une liste de clés [instant de 0 à 1, { voies }, courbe] ; une voie absente d'une clé est interpolée, ou tenue si c'est un mot.
   Il part de la garde de l'arme et y revient. L'écharpe, le tablier et les cheveux suivent le corps tout seuls, en retard (traine). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { HUMAIN, CLIPS, lerp, clamp, xf, mul, ap } = RIG, { K, ACTORS } = CLIPS, PI = Math.PI, TAU = PI * 2, { sin, cos, min, max, abs } = Math;

  /* ================= LES GARDES ================= */
  // x, y : bassin ; hR, wa : main de l'arme et son angle ; hL, wb : l'autre main ; prise : 1 quand elle tient le manche, à « two » de la première
  const BASE = { x: 0, y: .5, lean: .12, twist: 0, tilt: 0, head: [0, 0], fR: [-7, 0, 0], fL: [6.4, 0, 0], hR: [8, -27], wa: -.4, hL: [11, -31], wb: -.4, prise: 0, wind: 0, ecart: 0, eye: 'angry', mouth: '', behind: false, farFront: false };
  const GARDE = {
    nu: () => ({ lean: .18, y: 1.4, hR: [7, -30], hL: [13, -34] }),
    lame: (f) => (f.two > 0 ? { hR: [7.4, -21], wa: -1.12 } : f.two < 0 ? { hR: [6, -24], wa: -.94 } : f.L < 20 ? { hR: [8, -26], wa: -.62, hL: [10, -32] } : { hR: [7.4, -26], wa: -1.03, hL: [10, -31.4] }),
    masse: () => ({ y: 1.8, lean: .1, twist: -.3, hR: [2.6, -31.6], wa: -2.42, behind: true, fR: [-8.4, 0, 0], fL: [7.6, 0, 0] }),                       // la tête de l'arme repose sur l'épaule
    jumelles: () => ({ y: 5, x: -1, lean: .36, tilt: -.12, twist: -.2, hR: [-7.6, -21.6], wa: 2.86, hL: [16, -28], wb: -.72, fR: [-10.6, 0, 0], fL: [8.6, 0, 0] }), // bas sur pattes, une dague haute, une basse
    lance: () => ({ y: 2.6, lean: .2, twist: .5, hR: [8.4, -25], wa: -.1, fR: [-10, 0, 0], fL: [8.4, 0, 0] }),
  };
  // en ville, on porte son arme sans menacer personne
  const PORT = {
    nu: () => ({ hR: [-3.4, -19.6], hL: [7.4, -20] }),
    lame: (f) => (f.L < 20 ? { hR: [-2.6, -20], wa: 2.2, hL: [7.4, -20] } : { hR: [7.6, -29], wa: -2.4, behind: true, hL: [7, -20] }),
    masse: () => ({ hR: [2.6, -31.6], wa: -2.42, behind: true, hL: [7, -20] }),
    jumelles: () => ({ hR: [-3.4, -19.6], wa: 2.3, hL: [7.6, -20], wb: 1.9 }),
    lance: () => ({ hR: [11.4, -26], wa: -1.5, hL: [5.4, -20] }),
  };
  /* ce qui distingue deux tenues pour les gestes : l'arme, sa forme, l'attitude de la personne */
  const cleDe = (g) => { const m = RIG.maniere(g); return (g.arme < 0 ? 'nu' : g.famille + g.arme + RIG.formeDe(g)) + (m ? '~' + m.att : ''); };
  const poser = (T, sus, deux, quoi) => { const M = new Map(); return (g) => { const k = cleDe(g); let s = M.get(k); if (!s) { const f = RIG.ficheArme(g), fam = g.arme < 0 ? 'nu' : g.famille || 'lame', A = RIG.attitude(g), nu = fam === 'nu', plus = A && A[quoi]({ L: f.L, two: f.two, fam }); if (plus && nu && quoi === 'garde') { if (plus.hR) plus.hR = [plus.hR[0], Math.min(-19.6, plus.hR[1])]; plus.behind = false; } s = Object.assign({}, BASE, sus, T[fam](f), plus, { L: f.L, two: nu ? 0 : f.two, fam, vie: A && A.vie, soi: !!A }); if (deux && s.two && !(plus && plus.prise === 0)) { s.prise = 1; s.hL = [s.hR[0] + cos(s.wa) * s.two, s.hR[1] + sin(s.wa) * s.two]; } M.set(k, s); } return s; }; };
  const garde = poser(GARDE, {}, true, 'garde'), port = poser(PORT, { y: .2, lean: .05, eye: 'open', fR: [-5, 0, 0], fL: [4, 0, 0] }, false, 'port'), forgeron = () => FORGERON;
  const FORGERON = Object.assign({}, BASE, { y: 1, lean: .2, noHammer: true, L: 14, two: 0, fam: 'nu' });

  const MINEUR = Object.assign({}, FORGERON, { two: 6.4, prise: 1 });

  /* ================= LE MÉTIER ================= */
  const VOIES = ['x', 'y', 'lean', 'twist', 'tilt', 'head', 'hR', 'wa', 'hL', 'wb', 'prise', 'fR', 'fL', 'fa', 'wind', 'ecart'], MOTS = ['eye', 'mouth', 'behind', 'farFront', 'bR', 'bL', 'tool', 'farTool', 'noHammer', 'dos'];
  /* anime(images, images par seconde, options, clés(s, tenue), après(pose, t, s)) ; options.de : la tenue de départ */
  function anime(n, fps, o, cles, apres) {
    const M = new Map(), de = o.de || garde;
    const pistes = (g) => {
      const s = de(g), k = cleDe(g) + (g.allure && g.allure.accessoire); let P = M.get(k); if (P) return P; P = { s, mots: [], voies: [] };
      const L = cles(s, g).slice().sort((a, b) => a[0] - b[0]);
      if (s.dos && de === garde && !o.loop) L.push([.06, { dos: null }], ...(o.hold ? [] : [[.95, { dos: s.dos }]]));
      if (s.soi && !o.loop && !o.hold && de === garde) { if (s.two && !s.prise && !L.some((c) => c[1].prise != null)) L.push([.1, { prise: 1 }], [.84, { prise: 1 }]); L.push([.94, { behind: !!s.behind }]); } // il quitte sa pose à lui pour frapper à deux mains, et la reprend
      for (const v of VOIES) { if (s[v] == null && !L.some((c) => c[1][v] != null)) continue; const l = L.filter((c) => c[1][v] != null).map((c) => [c[0], c[1][v], c[2]]); if (s[v] != null) { const pres = (x) => (s.soi && (v === 'wa' || v === 'wb') && l.length ? s[v] + TAU * Math.round((x - s[v]) / TAU) : s[v]), fin = l.length && l[l.length - 1][1]; if (!l.length || l[0][0] > 0) l.unshift([0, pres(l.length && l[0][1])]); if (!o.hold && l[l.length - 1][0] < 1) l.push([1, pres(fin)]); } P.voies.push([v, l]); P[v] = l; }
      for (const m of MOTS) { const l = L.filter((c) => c[1][m] !== undefined).map((c) => [c[0], c[1][m]]); if (s[m] !== undefined || l.length) P.mots.push([m, [[-1, s[m]]].concat(l)]); }
      M.set(k, P); return P;
    };
    return Object.assign({ n, fps, pose(t, g) {
      const P = pistes(g), p = {}; for (const [v, l] of P.voies) { const q = K(t, l); p[v] = typeof q === 'number' ? q : q.slice(); } for (const [m, l] of P.mots) for (const c of l) if (c[0] <= t) p[m] = c[1];
      p.scarf = { ang: PI * .9, bend: .34, amp: .46, ph: t * TAU * (o.onde || (o.loop ? 1 : max(1, Math.round(n / fps * 1.4)))), len: 22, k: 4.2 }; p.sway = 0;
      traine(p, P, t, fps / n, o.loop); if (apres) apres(p, t, P.s, g); return tenir(p, P.s, g);
    } }, o);
  }
  /* ce qui pend et ce qui flotte : la vitesse récente de la nuque, amortie, avec un léger retour */
  function traine(p, P, t, f, boucle) {
    let vx = 0, vy = 0, ax, ay; for (let i = 0; i < 8; i++) { let u = t - i * .032 * f; u = boucle ? (u + 2) % 1 : max(0, u); const l = K(u, P.lean), x = K(u, P.x) + sin(l) * 17 + K(u, P.twist) * 1.4, y = K(u, P.y) - cos(l) * 17; if (i) { const w = Math.exp(-i * .24) * cos(i * .46); vx += (ax - x) * w; vy += (ay - y) * w; } ax = x; ay = y; }
    p.scarf.ang += clamp(vx * .05 + vy * .07, -1, .8); p.scarf.len += clamp(abs(vx) * .3, 0, 4); p.scarf.bend = .34 - clamp(vx * .02, -.1, .24); p.sway = clamp(vx * .09 - vy * .02, -1.1, 1.1); p.wind = max(p.wind || 0, clamp(vx * .18, 0, 2.6));
  }
  /* l'autre main sur le manche, et rien qui se décroche : une main hors de portée glisse le long du manche ou se rapproche de l'épaule */
  const LONG = 16.9, portee = (h, s) => { const dx = h[0] - s[0], dy = h[1] - s[1], d = Math.hypot(dx, dy); if (d > LONG) { h[0] = s[0] + dx / d * LONG; h[1] = s[1] + dy / d * LONG; } };
  /* une arme ne s'enfonce pas dans le sol : elle racle */
  const racle = (h, a, L, ep) => { const m = (.5 - ep - h[1]) / L; if (m >= 1 || sin(a) <= m) return a; const q = Math.asin(max(-1, m)), tour = Math.round(a / TAU) * TAU, r = a - tour; return tour + (cos(a) >= 0 ? q : r > 0 ? PI - q : -PI - q); };
  function tenir(p, s, g) {
    const T = xf(p.x, -22.4 + p.y, p.lean), sR = ap(T, -3.6 + p.twist * 2.6, -14.8), sL = ap(T, 4.2 - p.twist * 2.6, -15.2); portee(p.hR, sR);
    const arme = !p.tool && s.fam !== 'nu', bas = (h) => [0, arme && HUMAIN.adapte ? HUMAIN.adapte(p, g)[h][1] : p[h][1]]; // un nain a les mains plus bas
    if (arme) p.wa = racle(bas('hR'), p.wa, s.L, s.fam === 'masse' ? 3 : s.fam === 'lame' && s.two > 0 ? 13 : 0); // le croissant de la faux descend plus bas que son manche
    if (s.two && p.prise > 0) { let d = s.two, x, y; for (let i = 0; i < 14; i++) { x = p.hR[0] + cos(p.wa) * d; y = p.hR[1] + sin(p.wa) * d; if (Math.hypot(x - sL[0], y - sL[1]) <= LONG || abs(d) < 3.4) break; d *= .9; } p.hL[0] = lerp(p.hL[0], x, p.prise); p.hL[1] = lerp(p.hL[1], y, p.prise); }
    portee(p.hL, sL); if (arme && s.fam === 'jumelles') p.wb = racle(bas('hL'), p.wb, s.L, 0); return p;
  }
  /* un geste, une version par famille d'arme ; la lame sert de défaut */
  const parFamille = (v) => Object.assign(v.lame, { variantes: { masse: v.masse, jumelles: v.jumelles, lance: v.lance } });
  const tremble = (p, t, a, f = 40) => { const q = sin(t * TAU * f) * a; p.hR[0] += q; p.hR[1] += q * .6; p.x += q * .4; };
  const vibre = (p, t, t0, a, v = 9) => { if (t > t0) p.wa += a * Math.exp(-(t - t0) * v) * sin((t - t0) * 95); }; // la hampe résonne

  /* ================= LAME ================= */
  const G = BASE.fR, D = BASE.fL;
  const LAME = {
    // taille : du ciel vers le sol
    coup1: anime(24, 32, { hit: .39, trail: [.3, .47], next: 'repos' }, () => [
      [.13, { behind: true }], [.33, { behind: false }], [.27, { mouth: 'yell' }], [.62, { mouth: '' }],
      [.22, { fL: [5, -3, -.25] }, 'o'], [.26, { x: -3.4, y: 1.8, lean: -.22, twist: -1.1, tilt: .12, hR: [-7, -47], wa: -2.75, hL: [13, -36], fR: [-8, 0, 0] }, 'o'], [.335, { hR: [7, -48], wa: -1.5 }, 'i2'],
      [.385, { x: 6, y: 4, lean: .46, twist: 1.1, tilt: -.16, hR: [19, -28], wa: -.05, hL: [-3, -25], fR: [-12, -.4, .4], fL: [15, 0, 0] }, 'i2'], [.44, { hR: [17, -19], wa: .62 }, 'o'],
      [.62, { x: 6.6, y: 3.4, lean: .5, twist: 1, tilt: -.12, hR: [16, -18], wa: .74, hL: [-4, -24] }, 'o'], [.65, { fR: [-12, -.4, .4], fL: [15, 0, 0] }], [.85, { fR: [-9, -2, .2], fL: [9, -2, 0] }]]),
    // revers : du sol vers le ciel
    coup2: anime(24, 32, { hit: .39, trail: [.3, .5], next: 'repos' }, () => [
      [.42, { behind: true }], [.78, { behind: false }], [.3, { mouth: 'yell' }], [.62, { mouth: '' }], [.22, { fL: [5, -2, -.2] }, 'o'], [.27, { x: -4, y: 4.6, lean: .3, twist: -1.2, tilt: -.12, hR: [-9, -20], wa: 2.7, hL: [9, -28], fR: [-9, 0, 0] }, 'o'], [.335, { hR: [5, -15], wa: 1.3 }, 'i2'],
      [.385, { x: 6, y: 1.6, lean: .2, twist: 1.2, tilt: .1, hR: [19, -26], wa: .05, hL: [-5, -31], fR: [-11, -.4, .4], fL: [14, 0, 0] }, 'i2'], [.45, { hR: [14, -45], wa: -1.15 }, 'o'],
      [.52, { y: -.8, lean: -.1, tilt: .14, fR: [-10, -1, .6] }, 'o'], [.62, { x: 7, y: 0, lean: -.08, twist: 1, hR: [10, -47], wa: -1.75, hL: [-5, -30] }, 'o'], [.66, { fR: [-10, -.4, .5], fL: [14, 0, 0] }], [.85, { fR: [-9, -2, .2], fL: [9, -2, 0] }]]),
    // estoc : tout le corps derrière la pointe
    coup3: anime(24, 32, { hit: .39, trail: [.32, .44], next: 'repos' }, () => [
      [.3, { mouth: 'yell' }], [.6, { mouth: '' }], [.24, { fL: [4, -3, -.2], wa: -.1 }, 'o'], [.28, { x: -4.4, y: 3.4, lean: -.12, twist: -1.3, tilt: .06, hR: [-9, -31], hL: [14, -33], fR: [-8, 0, 0] }, 'o'],
      [.385, { x: 8, y: 6, lean: .56, twist: 1.3, tilt: -.2, hR: [26, -30], wa: .03, hL: [-6, -31], fR: [-11.6, -.6, .5], fL: [18, 0, 0] }, 'i2'], [.5, { x: 9, y: 5.6, hR: [27, -29.6], wa: .05 }, 'o'], [.64, { x: 8.4, y: 5, lean: .5, twist: 1.1, hR: [24, -29], hL: [-6, -28], fR: [-11.6, -.4, .5], fL: [18, 0, 0] }], [.84, { fR: [-9, -2, .2], fL: [10, -2, 0] }]]),
    // taille ardente : la lame traîne derrière lui, puis passe par le ciel en un seul grand arc
    technique: anime(39, 30, { hit: .47, hits: [.47], trail: [.36, .6], next: 'repos' }, (s) => [
      [.02, { eye: 'closed' }], [.2, { eye: 'angry' }], [.36, { mouth: 'yell' }], [.72, { mouth: '' }], [.38, { behind: true }], [.43, { behind: false }],
      [.14, { x: -3, y: 3, hR: [-6, -27], wa: -2.9 }], [.27, { x: -6, y: 8, lean: .3, twist: -1.3, tilt: -.1, hR: [-14, -22], wa: -3.62, hL: [10, -30], fR: [-13, 0, 0], fL: [5.6, 0, 0] }, 'o'], [.36, { x: -6.6, y: 8.6, lean: .26, hR: [-15, -21.4], wa: -3.7 }],
      [.42, { x: 0, y: 1, lean: 0, twist: -.6, hR: [0, -50], wa: -1.95, fL: [8, -5, -.2] }, 'i2'], [.462, { x: 8, y: 3, lean: .36, twist: .8, hR: [21, -36], wa: -.5, fR: [-10, -.4, .5], fL: [18, 0, 0] }, 'l'], [.5, { hR: [21, -22], wa: .5 }, 'l'], [.55, { x: 10, y: 9.4, lean: .68, twist: 1.4, hR: [17, -13], wa: .9, hL: [-8, -30] }, 'o'],
      [.76, { x: 10, y: 9, lean: .62, twist: 1.2, tilt: -.28, hR: [15, -13.4], wa: 1, hL: [-8, -28], fR: [-9, -.4, .5], fL: [18, 0, 0] }, 'o'], [.9, { fR: [-8.6, -1.6, .2], fL: [10, -2, 0] }]].concat(s.two > 0 ? [[.5, { prise: 1 }]] : []), (p, t) => { if (t > .2 && t < .37) tremble(p, t, .5); }),
  };

  /* ================= MASSE ================= le corps tire l'arme, l'arme emporte le corps */
  const M1 = [[0, 0], [.13, -.1, 'o'], [.225, 1, 'i2'], [.66, 1.02], [.94, 0], [1, 0]];
  const MASSE = {
    // écrasement : de l'épaule jusque dans le sol
    coup1: anime(39, 30, { hit: .23, trail: [.14, .28], path: M1, next: 'repos' }, (s) => [
      [.2, { behind: false }], [.86, { behind: true }], [.14, { mouth: 'yell' }], [.44, { mouth: '' }], [.5, { eye: 'blink' }], [.56, { eye: 'angry' }],
      [.11, { x: -4, y: .6, lean: -.32, twist: -1.2, tilt: .1, hR: [-3, -46], wa: -2.86, fR: [-9, 0, 0], fL: [6, -5, -.3] }, 'o'], [.17, { x: 3, lean: .06, hR: [6, -52], wa: -1.9 }, 'i2'],
      [.215, { x: 8, y: 6.6, lean: .66, twist: 1.1, tilt: -.26, hR: [21, -24], wa: .1, fR: [-9.6, -.5, .5], fL: [16.5, 0, 0] }, 'i2'], [.245, { y: 9, lean: .8, hR: [20, -16], wa: .6 }, 'o'], [.29, { y: 7.6, hR: [19.6, -17.6], wa: .5 }, 'o'],
      [.36, { x: 8.4, y: 8.4, lean: .76, hR: [20, -16], wa: .6 }], [.5, { x: 7, y: 7, lean: .6, tilt: -.1, hR: [19, -16.4], wa: .62, fR: [-9.6, -.5, .5], fL: [16.5, 0, 0] }],
      [.63, { x: 1, y: 6, lean: .1, twist: .4, hR: [13, -17], wa: .66 }], [.76, { x: -2, y: 2.4, lean: -.06, twist: -.2, tilt: 0, hR: [11, -30], wa: -.7, fR: [-9.6, 0, 0], fL: [11, -2, -.1] }, 'i2'], [.87, { x: 0, y: 1, lean: .02, hR: [8, -36], wa: -2.1, fL: [7.6, 0, 0] }], [.93, { y: 3.6, hR: [3, -30], wa: -2.5 }, 'i2']]),
    // remontée : un tour complet, du sol au ciel, qui finit sur l'épaule
    coup2: anime(39, 30, { hit: .23, trail: [.14, .32], path: M1, next: 'repos' }, (s) => [
      [.04, { behind: false }], [.28, { behind: true }], [.14, { mouth: 'yell' }], [.46, { mouth: '' }],
      [.1, { x: -5, y: 6, lean: .34, twist: -1.3, tilt: -.1, hR: [-9, -23], wa: -3.75, fR: [-10, 0, 0], fL: [6, -1, 0] }, 'o'], [.165, { x: 0, y: 7, hR: [3, -23], wa: -4.8 }, 'i2'],
      [.215, { x: 7, y: 3, lean: .26, twist: 1, tilt: .1, hR: [19, -27], wa: -6.1, fR: [-10, -.4, .4], fL: [15, 0, 0] }, 'l'], [.265, { x: 8, y: -2, lean: -.14, hR: [15, -47], wa: -7.2, fR: [-9, -2.5, .8] }, 'l'],
      [.34, { x: 6, y: -2.6, lean: -.32, tilt: .2, twist: .7, hR: [4, -53], wa: -8.1, fR: [-9, -2.5, .8], fL: [15, 0, 0] }, 'o'], [.46, { x: 3, y: 0, lean: -.34, hR: [2, -50], wa: -8.5, fR: [-10, 0, 0], fL: [14, -2, -.3] }],
      [.62, { x: -3, y: 4.4, lean: -.14, tilt: .06, twist: -.3, hR: [3, -36], wa: -8.9, fL: [6, 0, 0], fR: [-12, 0, 0] }, 'i2'], [.7, { x: -3, y: 5, hR: [2.4, -30.4], wa: s.wa - TAU - .1 }, 'o'], [.84, { x: -1, y: 1.4, fR: [-10, -1.4, .1] }], [1, { wa: s.wa - TAU }]]),
    // bélier : la tête de l'arme en avant, puis elle tombe et l'entraîne
    coup3: anime(39, 30, { hit: .23, trail: [.15, .27], path: M1, next: 'repos' }, () => [
      [.06, { behind: false }], [.88, { behind: true }], [.15, { mouth: 'yell' }], [.4, { mouth: '' }],
      [.06, { hR: [1, -34], wa: -1.5 }, 'i2'], [.12, { x: -6, y: 5, lean: -.06, twist: -1.2, tilt: .04, hR: [-7, -29], wa: -.1, fR: [-11, 0, 0], fL: [5, -4, -.2] }, 'o'],
      [.215, { x: 9, y: 6.6, lean: .66, twist: 1.2, tilt: -.26, hR: [26, -31], wa: -.02, fR: [-8.6, -.6, .5], fL: [18, 0, 0] }, 'i2'], [.3, { x: 10, y: 7, hR: [27, -30], wa: .06 }, 'o'],
      [.42, { x: 10, y: 9, lean: .8, hR: [23, -19], wa: .72 }, 'i2'], [.46, { y: 8, hR: [22.6, -20.4], wa: .6 }, 'o'], [.56, { x: 9, y: 8.4, lean: .7, tilt: -.14, hR: [21, -17], wa: .66, fR: [-8.6, -.6, .5], fL: [18, 0, 0] }],
      [.68, { x: 3, y: 6, lean: .12, twist: .4, hR: [13, -17], wa: .7 }], [.79, { x: -2, y: 2.4, lean: -.06, twist: -.2, tilt: 0, hR: [11, -30], wa: -.7, fR: [-9.6, 0, 0], fL: [11, -2, -.1] }, 'i2'], [.89, { x: 0, y: 1, lean: .02, hR: [8, -36], wa: -2.1, fL: [7.6, 0, 0] }], [.95, { y: 3.2, hR: [3, -30.2], wa: -2.5 }, 'i2']]),
    // coup de tonnerre : un bond, et le sol se fend
    technique: anime(42, 30, { hit: .5, hits: [.5], trail: [.42, .54], next: 'repos' }, () => [
      [.45, { behind: false }], [.94, { behind: true }], [.4, { mouth: 'yell' }], [.66, { mouth: '' }],
      [.13, { x: -2, y: 10, lean: .42, twist: -.8, tilt: -.2, hR: [2, -24], wa: -2.95 }, 'o'], [.17, { fR: [-8.4, 0, 0], fL: [7.6, 0, 0] }], [.21, { x: 0, y: -5, lean: 0, hR: [2, -50], wa: -2.5, fR: [-8, -2, .8], fL: [6, -4, .5] }, 'i2'],
      [.36, { x: 4, y: -25, lean: -.36, twist: -1.2, tilt: .22, hR: [-6, -73], wa: -2.9, fR: [-10, -25, 1], fL: [9, -31, -.1] }, 'o'], [.43, { x: 5, y: -25.6, lean: -.4, hR: [-6, -74], wa: -3, fR: [-9, -26, 1], fL: [10, -30, 0] }], [.465, { x: 6, y: -14, lean: .2, twist: .2, hR: [14, -60], wa: -1.3 }, 'i2'],
      [.488, { x: 7, y: 9, lean: .84, twist: 1.1, tilt: -.36, hR: [21, -17], wa: .5, fR: [-8, -.4, .5], fL: [16, 0, 0] }, 'l'], [.53, { y: 11, lean: .94, hR: [20, -13], wa: .66 }, 'o'], [.58, { y: 9.6, hR: [20, -15], wa: .58 }],
      [.74, { x: 7, y: 9.4, lean: .86, tilt: -.3, hR: [20, -14.4], wa: .62, fR: [-8, -.4, .5], fL: [16, 0, 0] }], [.83, { x: 1, y: 5, lean: .12, tilt: 0, twist: .3, hR: [13, -18], wa: .5 }], [.9, { x: -1, y: 2, lean: -.04, hR: [10, -33], wa: -1.2, fR: [-9, 0, 0], fL: [10, -2, 0] }], [.96, { y: 3.4, hR: [3, -30.6], wa: -2.5 }, 'i2']], (p, t) => { if (t > .5 && t < .74) tremble(p, t, .5 * (1 - (t - .5) / .24)); }),
  };

  /* ================= JUMELLES ================= ramassé, nerveux, jamais droit */
  const JUMELLES = {
    // la dague proche fauche de haut en bas
    coup1: anime(13, 30, { hit: .39, trail: [.2, .56], next: 'repos' }, () => [
      [.15, { x: -3, y: 6, lean: .2, twist: -1.2, hR: [-11, -33], wa: -2.5, hL: [14, -30], wb: -.5, fR: [-11, 0, 0], fL: [7, -2, -.2] }, 'o'], [.27, { hR: [9, -42], wa: -1.3 }, 'i2'],
      [.36, { x: 7, y: 6.4, lean: .56, twist: 1.2, tilt: -.24, hR: [22, -29], wa: -.1, hL: [2, -25], wb: 2.2, fR: [-10, -.6, .5], fL: [15, 0, 0] }, 'l'], [.52, { hR: [16, -15], wa: 1.1, hL: [-3, -25], wb: 2.7 }, 'o'], [.66, { x: 6, y: 6, lean: .5, twist: .9, fR: [-10, -.6, .5], fL: [15, 0, 0] }], [.84, { fR: [-11, -1.4, .2], fL: [11, -1.6, 0] }]]),
    // la dague du fond remonte
    coup2: anime(13, 30, { hit: .39, trail: [.2, .56], next: 'repos' }, () => [
      [.3, { farFront: true }], [.74, { farFront: false }], [.15, { x: -2, y: 7.4, lean: .42, twist: 1.1, tilt: -.16, hL: [0, -17], wb: 2.5, hR: [3, -25], wa: -.4, fL: [7, -2, -.2] }, 'o'], [.27, { hL: [13, -15], wb: 1.2 }, 'i2'],
      [.36, { x: 7, y: 4.6, lean: .4, twist: -1.1, hL: [24, -29], wb: -.1, hR: [-9, -27], wa: 2.7, fR: [-10, -.6, .5], fL: [15, 0, 0] }, 'l'], [.52, { hL: [17, -46], wb: -1.35, lean: .24 }, 'o'], [.66, { x: 6, y: 4, lean: .24, twist: -.9, hL: [15, -46], wb: -1.6, hR: [-9, -26], fR: [-10, -.6, .5], fL: [15, 0, 0] }], [.84, { fR: [-11, -1.4, .2], fL: [11, -1.6, 0] }]]),
    // ciseaux : les deux lames se croisent sur la cible
    coup3: anime(14, 30, { hit: .4, trail: [.22, .58], next: 'repos' }, () => [
      [.28, { mouth: 'yell' }], [.6, { mouth: '' }], [.17, { x: -3, y: 3, lean: -.06, twist: 0, tilt: 0, hR: [-10, -45], wa: -2.4, hL: [-4, -19], wb: 2.6, fL: [6, -4, -.3] }, 'o'], [.3, { hR: [8, -46], wa: -1.2, hL: [13, -15], wb: 1.1 }, 'i2'],
      [.38, { x: 9, y: 7, lean: .64, tilt: -.3, hR: [23, -30], wa: 0, hL: [24, -26], wb: -.1, fR: [-9, -.6, .5], fL: [17, 0, 0] }, 'l'], [.52, { hR: [17, -14], wa: 1, hL: [23, -42], wb: -1 }, 'o'], [.68, { x: 8, y: 7, lean: .56, hR: [14, -14], wa: 1.2, hL: [21, -43], wb: -1.2, fR: [-9, -.6, .5], fL: [17, 0, 0] }], [.85, { fR: [-11, -1.4, .2], fL: [11, -1.6, 0] }]]),
    // danse des lames : huit entailles, une main puis l'autre, et il finit dos courbé, bras ouverts
    technique: anime(42, 30, { hit: .167, hits: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => .167 + i * .072), trail: [.13, .74], next: 'repos' }, () => {
      const L = [[.12, { mouth: 'yell' }], [.7, { mouth: '' }], [.1, { x: -5, y: 8, lean: .3, twist: -1.3, hR: [-12, -34], wa: -2.5, hL: [0, -18], wb: 2.6, fR: [-12, 0, 0], fL: [5, -1, 0] }, 'o']], ph = [[5, -45], -1.8], pb = [[8, -13], 1.6];
      for (let i = 0; i < 8; i++) {
        const t = .16 + i * .072, R = i % 2 === 0, bas = (i >> 1) % 2 === (R ? 0 : 1), a = bas ? ph : pb, b = bas ? pb : ph, m = R ? 'hR' : 'hL', w = R ? 'wa' : 'wb', d = R ? 0 : 4;
        L.push([t - .036, { [m]: [a[0][0] + d, a[0][1]], [w]: a[1], farFront: !R }, 'io'], [t, { [m]: [20 + d + (i % 3), -29 + (i % 3) * 2], [w]: bas ? -.05 : .05, twist: R ? 1.3 : -1.3, x: 3 + i * .9, y: 5.4 + (i % 2) * 2.4, lean: .44 + (i % 2) * .16, tilt: -.2 }, 'l'], [t + .036, { [m]: [b[0][0] + d, b[0][1]], [w]: b[1] }, 'l']);
        L.push([t - .02, { [R ? 'fL' : 'fR']: R ? [12 + (i % 3) * 1.4, -2.6, 0] : [-9 + i * .5, -2.6, .4] }], [t + .01, { [R ? 'fL' : 'fR']: R ? [13 + (i % 3) * 1.4, 0, 0] : [-8 + i * .5, -.4, .4] }]);
      }
      L.push([.72, { farFront: false }], [.75, { x: 12, y: 9.4, lean: .84, tilt: -.44, twist: .2, hR: [-9, -34], wa: 3.3, hL: [-1, -41], wb: 3.75, fR: [-7, -.5, .5], fL: [19, 0, 0] }, 'o'], [.87, { x: 12, y: 9.6, lean: .84, hR: [-9.6, -34.6], wa: 3.4, hL: [-1.6, -41.6], wb: 3.85, fR: [-7, -.5, .5], fL: [19, 0, 0] }], [.94, { fL: [12, -2, 0], fR: [-10, -1, .2], hR: [-2, -24], wa: 1.6, hL: [12, -32], wb: 1 }]); return L;
    }),
  };

  /* ================= LANCE ================= la distance, la ligne droite, le bout qui vibre */
  const L1 = [[0, 0], [.17, -.1, 'o'], [.28, 1, 'i2'], [.6, 1.02], [.9, 0], [1, 0]];
  const LANCE = {
    // estoc en fente
    coup1: anime(30, 30, { hit: .3, trail: [.22, .34], path: L1, next: 'repos' }, () => [
      [.2, { mouth: 'yell' }], [.5, { mouth: '' }], [.16, { x: -8, y: 7, lean: -.04, twist: -1.2, tilt: .06, hR: [-8, -27], wa: -.05, fR: [-12, 0, 0], fL: [4, -3, -.2] }, 'o'],
      [.28, { x: 9, y: 7.4, lean: .62, twist: 1.2, tilt: -.26, hR: [27, -30], wa: 0, fR: [-9.6, -.6, .5], fL: [19, 0, 0] }, 'i2'], [.36, { x: 9.8, hR: [28, -29.6], wa: .03 }, 'o'], [.54, { x: 9, y: 7, lean: .56, twist: 1, hR: [25, -29], wa: .04, fR: [-9.6, -.6, .5], fL: [19, 0, 0] }],
      [.72, { x: 1, y: 3, lean: .16, twist: 0, hR: [6, -27], wa: 0, fL: [12, -2.4, 0] }], [.84, { fL: [8.4, 0, 0], fR: [-10, -1, .1] }]], (p, t) => vibre(p, t, .29, .075)),
    // balayage : la hampe décrit un grand demi-cercle
    coup2: anime(30, 30, { hit: .3, trail: [.19, .4], path: L1, next: 'repos' }, () => [
      [.06, { behind: true }], [.21, { behind: false }], [.2, { mouth: 'yell' }], [.5, { mouth: '' }], [.16, { x: -4, y: 2, lean: -.2, twist: -1.2, tilt: .1, hR: [-2, -45], wa: -2.35, fR: [-11, 0, 0], fL: [5, -4, -.3] }, 'o'], [.235, { x: 2, lean: .1, hR: [9, -47], wa: -1.3 }, 'i2'],
      [.285, { x: 7, y: 6, lean: .46, twist: 1, tilt: -.16, hR: [20, -31], wa: -.18, fR: [-10.6, -.5, .5], fL: [16.5, 0, 0] }, 'l'], [.36, { y: 8, lean: .56, hR: [17, -20], wa: .5 }, 'o'], [.55, { x: 7, y: 7.6, lean: .52, twist: .9, hR: [16.4, -19.6], wa: .56, fR: [-10.6, -.5, .5], fL: [16.5, 0, 0] }],
      [.74, { x: 0, y: 3.4, lean: .2, hR: [10, -23], wa: .16, fL: [11, -2.4, 0] }], [.86, { fL: [8.4, 0, 0], fR: [-10, -1, .1] }]], (p, t) => vibre(p, t, .34, .06)),
    // plongeon : les mains au-dessus de la tête, la pointe pique vers le bas
    coup3: anime(30, 30, { hit: .3, trail: [.22, .34], path: L1, next: 'repos' }, () => [
      [.07, { behind: true }], [.64, { behind: false }], [.2, { mouth: 'yell' }], [.5, { mouth: '' }], [.16, { x: -5, y: -1, lean: -.2, twist: -.9, tilt: .16, hR: [-1, -51], wa: .16, fR: [-9, -2, .7], fL: [4, -6, -.3] }, 'o'],
      [.28, { x: 9, y: 6, lean: .6, twist: 1.1, tilt: -.2, hR: [25, -38], wa: .4, fR: [-9.6, -.6, .5], fL: [18, 0, 0] }, 'i2'], [.36, { x: 9.6, y: 7, hR: [25.4, -36.6], wa: .43 }, 'o'], [.54, { x: 9, y: 6.6, lean: .54, twist: .9, hR: [23, -36], wa: .42, fR: [-9.6, -.6, .5], fL: [18, 0, 0] }],
      [.72, { x: 1, y: 3, lean: .16, twist: 0, hR: [8, -32], wa: .1, fL: [12, -2.4, 0] }], [.84, { fL: [8.4, 0, 0], fR: [-10, -1, .1] }]], (p, t) => vibre(p, t, .29, .07)),
    // percée : il devient la lance ; de .3 à .7 il ne touche plus terre
    technique: anime(39, 30, { hit: .36, hits: [.36], trail: [.3, .72], vol: [.3, .72], next: 'repos' }, () => [
      [.3, { mouth: 'yell' }], [.74, { mouth: '' }], [.18, { x: -8, y: 9, lean: .16, twist: -1.2, tilt: -.06, hR: [-4, -25], wa: .02, fR: [-15, 0, 0], fL: [4, 0, 0] }, 'o'], [.28, { x: -9.4, y: 10, lean: .2, hR: [-5.4, -23.6], fR: [-15, 0, 0], fL: [4, 0, 0] }],
      [.345, { x: 6, y: -2, lean: 1.12, twist: 1.2, tilt: -.5, hR: [32, -34], wa: 0, fR: [-12, -13, 1.1], fL: [-9, -7, 1] }, 'i2'], [.68, { x: 7, y: -1, lean: 1.16, tilt: -.52, hR: [33, -33], wa: .02, fR: [-11.6, -14, 1.2], fL: [-8, -8, 1.1] }],
      [.76, { x: 3, y: 8, lean: .3, twist: .6, tilt: -.1, hR: [18, -26], wa: .02, fR: [-13, 0, 0], fL: [17, 0, -.16] }, 'i2'], [.86, { x: 1, y: 7, lean: .22, hR: [14, -25], wa: -.04, fL: [16, 0, 0], fR: [-13, 0, 0] }], [.94, { fR: [-11, -1.4, .1], fL: [11, -1.4, 0] }]], (p, t) => { if (t > .18 && t < .3) tremble(p, t, .5); if (t > .34 && t < .72) { p.wa += .02 * sin(t * 150); p.y += .5 * sin(t * 90); p.scarf.amp = .3; p.scarf.ang = PI * 1.02; p.scarf.len = 27; p.scarf.ph = t * TAU * 5; p.wind = 2.6; p.sway = .9; } vibre(p, t, .76, .05); }),
  };

  /* ================= SE DÉFENDRE, TOMBER, SE RELEVER ================= */
  const PARE = { nu: { hR: [12, -36], hL: [15, -40] }, lame: { hR: [17, -29], wa: -1.36 }, masse: { hR: [16, -29], wa: -1.1 }, jumelles: { hR: [16, -30], wa: -.8, hL: [19, -31], wb: -1.9 }, lance: { hR: [15, -31], wa: -1.2 } };
  const appui = (s) => (s.fam === 'nu' ? { hR: [11, -13], hL: [12, -14] } : s.fam === 'lance' ? { hR: [13, -25], wa: -1.5, prise: 0, hL: [9, -13] } : s.fam === 'jumelles' ? { hR: [6, -s.L + 1], wa: 1.7, hL: [15, -s.L + 1], wb: 1.45 } : { hR: [13, -min(s.L, 27) + 1], wa: 1.5, prise: 0, hL: [12, -min(s.L, 27) - 1] });
  const AGENOUX = { x: 1, y: 11, lean: .44, twist: .1, tilt: .16, fR: [-15, -1, 1.3], fL: [9, 0, 0] };
  const GISANT = { x: -6, y: 18.6, lean: -1.5, twist: 0, tilt: -1.02, head: [0, 0], fR: [13.6, -.4, -1], fL: [14.6, 0, -1.3], hR: [-20, -4], wa: 2.98, hL: [-6, -3], wb: .2, prise: 0 };
  const COURSE = {
    nu: (p, a) => { p.hR = [-6 + cos(a) * 11, -24 - cos(a) * 4]; p.hL = [6 - cos(a) * 11, -25 + cos(a) * 4]; },
    lame: (p, a, s) => { p.hR = s.two ? [1, -23] : [-8 + cos(a) * 2, -23]; p.wa = (s.two ? 2.5 : 2.72) + sin(a * 2) * .06; p.hL = [9 - cos(a) * 9, -29 - cos(a) * 2]; },
    masse: (p, a) => { p.hR = [6 + cos(a), -31]; p.wa = -2.5 + sin(a * 2) * .07; p.lean = .3; },
    jumelles: (p, a) => { p.lean = .62; p.tilt = -.3; p.y += 2; p.hR = [-9 + cos(a) * 1.6, -28]; p.wa = 3 + sin(a * 2) * .08; p.hL = [-3 - cos(a) * 1.6, -34]; p.wb = 3.3 - sin(a * 2) * .08; },
    lance: (p, a) => { p.hR = [6 + cos(a) * 1.4, -24]; p.wa = .06 + sin(a * 2) * .03; p.lean = .4; },
  };
  const pas = (t, o) => { const q = (t + o) % 1; if (q < .6) { const u = q / .6; return [7.6 - 15.2 * u, 0, u < .14 ? -.24 * (1 - u / .14) : u > .76 ? .5 * (u - .76) / .24 : 0]; } const u = (q - .6) / .4; return [-7.6 + 15.2 * u * u * (3 - 2 * u), -4.4 * sin(u * PI), lerp(.5, -.24, u)]; };

  /* ================= OUTILS ================= */
  const MARTEAU = (P, T) => RIG.hammer(P, mul(T, xf(0, 0, 0, .95))), PINCES = (P, T) => RIG.tongs(P, T), RIEN = () => {};
  function PIOCHE(P, T) { // manche, puis le croissant de fer : la pointe est à [17, 10]
    P.use(T); P.begin().limb(-6, 0, 1.2, 19, 0, 1.1).commit('wood', { bias: .1 }); P.begin().limb(-5, 0, 1.5, 0, 0, 1.5).commit('leather');
    P.begin().poly(RIG.spline([[14.6, -9], [17.6, -5], [18.8, 0], [18, 6], [15.6, 11.4], [15.2, 5], [15, 0], [14.8, -4]], true, 3), { bevel: 1.6 }).commit('iron', { bias: .08 }); P.begin().ball(17, 0, 2.3).commit('iron', { bias: -.04 }); P.dot(17, 0, 'gold', .8); P.line(17.6, -4, 18, 3, 'iron', .9); P.use(null);
  }
  function POIGNEE(P, T, p) { // la barre du soufflet et le début de sa chaîne
    const x = p.hR[0] + 1, y = p.hR[1]; P.use(null).begin().limb(x, y - 3, .8, x, y - 26, .8).commit('iron'); for (let i = 5; i < 26; i += 3) P.dot(x, y - i, 'iron', .9);
    P.begin().limb(x - 6, y + .6, 1.4, x + 6.6, y - .6, 1.4).commit('wood', { bias: .1 }); P.begin().ball(x, y - 1.6, 1.7).commit('gold');
  }
  function LIVRE(P, T, p) { // un registre ouvert, tenu à deux mains
    P.use(xf((p.hR[0] + p.hL[0]) / 2 + .6, (p.hR[1] + p.hL[1]) / 2 - 1.6, -.24)); P.begin().poly([[-8, -2], [0, .4], [8, -2.4], [8, 1.4], [0, 3.6], [-8, 1.8]], { bevel: 1.2 }).commit('leather', { bias: .06 });
    P.begin().poly([[-7, -4.4], [-3, -4], [0, -1.6], [0, 1.4], [-7, -.8]], { flat: [-.3, -.6] }).commit('shirt', { edge: 1, bias: .1 }); P.begin().poly([[0, -1.6], [3, -4.2], [7, -4.8], [7, -1.2], [0, 1.4]], { flat: [.3, -.5] }).commit('shirt', { edge: 1, bias: .02 }); P.use(null);
  }

  /* ================= TOUS LES GESTES ================= */
  const calme = (n, fps, o, cles, apres) => anime(n, fps, Object.assign({ de: port, next: 'repos' }, o), cles, apres), CLIN = (a) => [[a, { eye: 'blink' }], [a + .07, { eye: 'open' }]];
  const GESTES = {
    repos: anime(18, 11, { loop: true }, (s) => (s.eye === 'closed' ? [] : [[.58, { eye: 'blink' }], [.66, { eye: s.eye }]]), (p, t, s) => { const a = t * TAU, b = sin(a), c = sin(a - .7), j = s.fam === 'jumelles' ? 1.8 : 1; if (s.vie) s.vie(p, t, b); p.y += .5 * b * j; p.lean += .014 * b; p.head = [0, .4 * c]; p.hR[0] += .3 * c; p.hR[1] += .9 * c; p.wa += (s.fam === 'masse' ? .02 : .035) * c; p.hL[1] += .8 * sin(a - 1.2) * j; p.wb += .06 * sin(a - 1.4); p.sway = .06 * sin(a - 1); }),
    // course : une foulée avance de 62 px en .59 s
    course: anime(10, 17, { loop: true, vitesse: 105, onde: 2 }, (s) => [[0, { dos: null, behind: s.fam === 'masse', farFront: false, eye: 'angry', mouth: '', head: [0, 0] }]], (p, t, s) => {
      const a = t * TAU, b = abs(sin(a + .5)), f = (q) => { const c = cos(q), n = sin(q); return [1 + c * 10.5, -max(0, n) * 8.4, n > 0 ? .5 * c + .35 * n : -.1 * c]; };
      p.x = 1; p.y = 1.6 - b * 3; p.lean = .34; p.tilt = -.1; p.fR = f(a); p.fL = f(a + PI); p.twist = -cos(a) * .8; if (s.two) p.prise = 1; COURSE[s.fam](p, a, s); p.hR[1] += b; Object.assign(p.scarf, { ang: PI, bend: .1, amp: .3, len: 25 }); p.sway = .75 + .2 * sin(a * 2); p.wind = 2;
    }),
    // marche : en ville, sans hâte
    marche: anime(16, 15, { loop: true, de: port, vitesse: 24 }, () => [[.4, { eye: 'blink' }], [.47, { eye: 'open' }]], (p, t, s) => {
      const a = t * TAU, c = cos(a - .3), b = cos(a * 2 + .5); p.fR = pas(t, 0); p.fL = pas(t, .5); p.y = 1 + .8 * b; p.x = .4; p.lean = .07 + .012 * b + (s.soi ? (s.lean - .05) * .8 : 0); p.twist = -c * .55; p.head = [0, .3 * sin(a * 2)]; p.sway = .16 + .16 * sin(a * 2 - .8);
      p.hL = [4.6 + c * 6.4, -20.4 - abs(c) * 1.2]; if (s.behind) p.hR[1] += .5 * b; else if (s.fam === 'lance') { p.hR = [11 - c * 1.6, -26 + .7 * b]; p.wa = -1.5 + c * .06; } else { p.hR = [-2.4 - c * 6.4, -20.2 - abs(c) * 1.2]; p.wa = 2.2 + c * .3; p.wb = 1.9 - c * .3; } p.scarf.ang += .05 + .04 * b;
    }),
    coup1: parFamille({ lame: LAME.coup1, masse: MASSE.coup1, jumelles: JUMELLES.coup1, lance: LANCE.coup1 }),
    coup2: parFamille({ lame: LAME.coup2, masse: MASSE.coup2, jumelles: JUMELLES.coup2, lance: LANCE.coup2 }),
    coup3: parFamille({ lame: LAME.coup3, masse: MASSE.coup3, jumelles: JUMELLES.coup3, lance: LANCE.coup3 }),
    technique: parFamille({ lame: LAME.technique, masse: MASSE.technique, jumelles: JUMELLES.technique, lance: LANCE.technique }),

    touche: anime(12, 24, { next: 'repos' }, (s) => [[0, { eye: 'hurt', mouth: 'yell' }], [.6, { mouth: '' }], [.7, { eye: 'angry' }], [.2, { x: -5.4, lean: -.38, tilt: -.28, twist: -.5, fL: [5, -4, -.5] }, 'o'], [.24, { y: 2.8, hR: [s.hR[0] - 6, s.hR[1] + 3], wa: s.wa - .5, hL: [9, -41], wb: s.wb - .7, fR: [-11.6, 0, 0] }, 'o'], [.52, { x: -4.4, lean: -.2, fL: [5, 0, 0], hR: [s.hR[0] - 5, s.hR[1] + 3], fR: [-11.6, 0, 0] }], [.78, { fR: [-9, -2, .1] }]]),
    // parade : l'arme accroche le coup, il encaisse un pas de recul
    parade: anime(17, 30, { hit: .24, next: 'repos' }, (s) => { const q = PARE[s.fam], z = (d, y, w) => { const o = { hR: [q.hR[0] + d, q.hR[1] + y] }; if (q.wa != null) o.wa = q.wa + w; if (q.hL) o.hL = [q.hL[0] + d, q.hL[1] + y]; if (q.wb != null) o.wb = q.wb - w; return o; }; return [
      [.02, { behind: false }], [.8, { behind: s.behind }], [.24, { eye: 'closed', mouth: 'grin' }], [.36, { eye: 'angry' }], [.7, { mouth: '' }],
      [.17, Object.assign({ x: 3.6, y: 2.4, lean: .3, twist: .7, fL: [10, 0, 0] }, z(1, 0, 0)), 'o'], [.3, Object.assign({ x: -4, y: 6, lean: -.1, twist: -.3, tilt: .12, fR: [-13, 0, 0], fL: [7, -.6, -.2] }, z(-5, 2, -.3)), 'o'], [.42, Object.assign({ x: -6.4, y: 6.4, lean: .06 }, z(-6, 3, -.22)), 'o'], [.62, Object.assign({ x: -5.6, y: 5, lean: .14, tilt: 0, fR: [-13, 0, 0], fL: [3, 0, 0] }, z(-5, 3, -.1))], [.84, { fR: [-9, -1.8, .1] }]]; }, (p, t) => { if (t > .24 && t < .6) p.hR[0] += sin(t * 130) * (.6 - t) * 3; }),
    // garde : ramassé derrière l'avant-bras
    garde: anime(14, 14, { loop: true, onde: 2 }, (s) => [[0, { dos: null, farFront: !s.two, eye: 'hurt', behind: s.behind }]], (p, t, s) => { const a = t * TAU, q = sin(a * 3) * .4; p.x = -3; p.y = 5.4 + q * .4; p.lean = .1; p.tilt = .22; p.twist = -.5; p.fR = [-12, 0, 0]; p.fL = [7, 0, 0]; p.hR = s.two ? [11 + q * .4, -33] : [2 + q * .3, -24]; if (s.two) { p.wa = s.fam === 'lame' ? -1.3 : -1.15; p.behind = false; } p.hL = [13 + q * .4, -43 + q * .4]; p.bL = 1; p.wb = -1.2; Object.assign(p.scarf, { ang: PI, bend: .1, amp: .34, len: 25 }); p.sway = .7 + q * .3; p.wind = 2.4; }),
    joie: anime(26, 16, { next: 'repos' }, (s) => [[.26, { eye: 'happy', mouth: 'grin' }], [.86, { eye: 'angry', mouth: '' }], [.2, { behind: true }], [.86, { behind: s.behind }], [.14, { y: 5, lean: .26, hR: [4, -22], wa: s.fam === 'masse' ? -2 : -1, fR: [-7, 0, 0], fL: [6.4, 0, 0] }, 'o'], [.3, { y: -4.4, lean: .02, tilt: -.2, twist: .9, prise: 0, hR: [13, -57], wa: -1.3, hL: s.fam === 'jumelles' ? [18, -47] : [9, -22], wb: -1.2, fR: [-7, -3.4, .5], fL: [6.4, -3.4, .4] }, 'o'], [.42, { y: 2, fR: [-7, 0, 0], fL: [6.4, 0, 0], hR: [13, -49] }, 'i2'], [.56, { y: 0, hR: [13, -52], wa: -1.15 }], [.7, { y: .8, hR: [13, -51], wa: -1.4, lean: .02, tilt: -.16, twist: .9, prise: 0 }], [.84, { hR: [10, -38] }]]),
    // il plie : un genou, puis l'arme plantée pour ne pas tomber
    genou: anime(18, 18, { hold: true }, (s) => [[0, { eye: 'hurt', mouth: 'yell' }], [.4, { mouth: '' }], [.6, { eye: 'closed' }], [.04, { behind: false }], [.16, { x: -4, y: 2, lean: -.18, tilt: -.16 }, 'o'], [.3, { fR: [-13, -2, .7], fL: [7, 0, 0] }], Object.assign([.5, Object.assign({}, AGENOUX, appui(s), { y: 13.4, lean: .6 }), 'i2']), [.7, { y: 10.6, lean: .4 }, 'o'], [1, Object.assign({}, AGENOUX, appui(s))]]),
    // KO : repoussé, il chancelle, plie, et tombe sur le dos
    chute: anime(32, 20, { hold: true }, () => [[0, { eye: 'hurt', mouth: 'yell' }], [.36, { mouth: '' }], [.6, { eye: 'closed' }], [.02, { behind: true }], [.2, { behind: false }],
      [.1, { x: -5, y: 1, lean: -.4, tilt: -.3, twist: -.6, prise: 0, hR: [-8, -36], wa: -2.2, hL: [10, -44], wb: -1.2, fL: [6, -5, -.5] }, 'o'], [.26, { x: -9, y: 4, lean: -.06, tilt: .1, hR: [-8, -22], wa: 1.9, hL: [4, -26], wb: 1.6, fR: [-13, 0, 0], fL: [2, 0, 0] }], [.42, { x: -7, y: 10, lean: .36, tilt: .4, hR: [-2, -17], wa: 1.2, hL: [7, -17], fR: [-13, 0, 0], fL: [5, 0, 0] }, 'io'],
      [.56, { x: -7, y: 15, lean: -.5, tilt: -.1, hR: [-14, -20], wa: 2.2, hL: [4, -28], wb: -.6, fR: [2, 0, 0], fL: [10, 0, -.2] }, 'i2'], [.66, Object.assign({}, GISANT, { fR: [12, -5, -1], fL: [13, -7, -1.3], hL: [-10, -20] }), 'i2'], [.72, { y: 16.8, lean: -1.42, hR: [-20, -6.4], fL: [14.6, 0, -1.3], fR: [13.6, -.4, -1] }, 'o'], [.8, GISANT, 'i2'], [1, GISANT]], (p, t) => { if (t > .6) { const u = min(1, (t - .6) / .2); p.scarf.ang = lerp(p.scarf.ang, PI * .99, u); p.scarf.amp *= 1 - .8 * u; p.scarf.bend *= 1 - u; p.scarf.len = 16; p.scarf.ph = TAU; p.sway *= 1 - u; } }),
    // de terre au genou (à .45, exactement la pose de « genou »), puis debout
    releve: anime(34, 20, { next: 'repos' }, (s) => [[0, { eye: 'closed', behind: false }], [.12, { eye: 'hurt' }], [.6, { eye: 'angry' }], [.93, { behind: s.behind }], [0, GISANT], [.08, { hR: [-19, -6] }], [.24, { x: -5, y: 17, lean: -.4, tilt: .2, hR: [-14, -8], wa: 2.7, hL: [6, -17], wb: .6, fR: [6, 0, 0], fL: [11, 0, 0] }, 'io'], [.44, Object.assign({}, AGENOUX, appui(s))], [.58, Object.assign({}, AGENOUX, appui(s), { y: 12, lean: .5 })], [.78, { x: 1, y: 3.4, lean: .44, tilt: 0, fR: [-10, -2, .3], fL: [8, 0, 0], hR: [12, -27], wa: s.fam === 'lance' ? -1.2 : s.fam === 'masse' ? .6 : 1.1 }, 'o'], [.9, { fR: s.fR }]]),

    /* ---------- la forge ---------- */
    // le marteau monte lentement, tombe d'un coup, rebondit
    forge: anime(30, 25, { de: forgeron, loop: true, hit: .5, outil: [14, 6] }, () => [[0, { tool: MARTEAU, farTool: PINCES, fa: .09, x: 0, y: 1, tilt: 0, twist: 0, hR: [16, -35], wa: -.72, hL: [13, -31] }], [.42, { mouth: 'grin' }], [.14, { behind: true }], [.46, { behind: false }], [.47, { eye: 'blink' }], [.58, { eye: 'angry', mouth: '' }],
      [.15, { hR: [7, -45], wa: -1.5 }], [.34, { hR: [-6, -52], wa: -2.6, lean: -.04 }, 'o'], [.38, { x: -1.6, y: .2, tilt: .1, twist: -1 }], [.43, { hR: [-7, -52.4], wa: -2.72, lean: -.07 }], [.47, { hR: [8, -50], wa: -1, hL: [12.6, -31.4] }, 'i2'], [.5, { x: 1.8, y: 3, lean: .36, tilt: -.02, twist: .8, hR: [15.4, -38.6], wa: .1 }, 'i2'], [.52, { hL: [13, -29.8] }, 'l'], [.56, { hR: [17, -43], wa: -.66 }, 'o'], [.62, { x: 1.2, y: 2, lean: .3, hL: [13, -31] }], [.68, { hR: [17, -37], wa: -.36, twist: .5 }], [.8, { hR: [16.6, -36.4], wa: -.6 }], [1, { x: 0, y: 1, lean: .2, twist: 0, tilt: 0, hR: [16, -35], wa: -.72, hL: [13, -31] }]], (p) => { p.scarf.len = 19; p.scarf.ang -= .3; }),
    // il lève les yeux vers son œuvre, marteau au repos
    fier: anime(28, 13, { de: forgeron, loop: true }, () => [[0, { tool: MARTEAU, eye: 'open', mouth: 'grin', y: .4, lean: -.07, tilt: -.2, twist: -.4, hR: [12, -22], wa: 1.16, hL: [6.4, -25], fL: [6, 0, 0] }], [.5, { eye: 'blink' }], [.57, { eye: 'happy' }], [.9, { eye: 'open' }], [1, { y: .4, lean: -.07, tilt: -.2, twist: -.4, hR: [12, -22], wa: 1.16, hL: [6.4, -25], fL: [6, 0, 0] }]], (p, t) => { const b = sin(t * TAU); p.y += .5 * b; p.lean -= .02 * b; p.hR[1] += b * .5; p.wa += b * .04; p.hL[1] += .5 * sin(t * TAU - .6); p.scarf.ang -= .18; p.scarf.len = 20; }),
    // un coup de pioche dans la paroi : elle s'enfonce, il l'arrache
    pioche: anime(32, 25, { de: () => MINEUR, loop: true, hit: .47, outil: [17, 10] }, () => { const R = { x: 0, y: 2, lean: .16, twist: .2, tilt: 0, hR: [10, -24], wa: -1.1, fR: [-9, 0, 0], fL: [7.4, 0, 0] }; return [[0, Object.assign({ tool: PIOCHE }, R)], [.1, { behind: true }], [.42, { behind: false, mouth: 'grin' }], [.46, { eye: 'blink' }], [.56, { eye: 'angry', mouth: '' }],
      [.3, { x: -4, y: 1, lean: -.26, twist: -1.1, tilt: .1, hR: [-3, -48], wa: -2.7, fL: [6, -2.6, -.2] }, 'o'], [.37, { hR: [-4, -48.6], wa: -2.8, x: -4.4 }], [.42, { hR: [6, -49], wa: -2.1, fL: [9, 0, 0] }, 'i2'], [.465, { x: 5, y: 5, lean: .46, twist: 1, tilt: -.16, hR: [17, -27], wa: -.96, fR: [-10, -.4, .4], fL: [11, 0, 0] }, 'l'], [.5, { x: 5.4, y: 5.6, hR: [17.4, -26], wa: -.9 }, 'o'], [.62, { x: 5, y: 5, lean: .42, hR: [17, -26], wa: -.93 }], [.7, { x: 1, y: 6, lean: .02, twist: .3, hR: [12.6, -25], wa: -1.12, fL: [11, 0, 0], fR: [-10, 0, 0] }, 'i2'], [1, R]]; }, (p, t) => { p.scarf.len = 18; p.scarf.ang -= .2; if (t > .47 && t < .58) p.wa += .05 * sin(t * 190) * (1 - (t - .47) / .11); }),
    // il tire la barre du soufflet de tout son poids, puis se laisse remonter
    tirage: anime(28, 16, { de: forgeron, loop: true, hit: .42 }, () => { const R = { x: 1, y: -.6, lean: .02, tilt: -.2, hR: [12, -49], hL: [15, -49.6], fR: [-6, -.8, .3], fL: [6, 0, 0] }; return [[0, Object.assign({ tool: POIGNEE, wa: 0, fa: 0, behind: true }, R)], [.32, { behind: false }], [.8, { behind: true }], [.1, R], [.36, { mouth: 'grin' }], [.62, { mouth: '' }], [.42, { x: -3, y: 6.4, lean: .3, tilt: .06, hR: [10, -27], hL: [13, -27.6], fR: [-7, 0, 0], fL: [8, 0, 0] }, 'i2'], [.52, { y: 5.4, hR: [10, -28], hL: [13, -28.6] }, 'o'], [.62, { x: -3, y: 6, lean: .28, hR: [10, -27], hL: [13, -27.6] }], [1, R]]; }, (p) => { p.scarf.ang -= .4; p.scarf.len = 18; }),

    /* ---------- la vie ---------- */
    parle: calme(32, 12, { loop: true, next: undefined }, () => [[0, { mouth: 'talk', y: .4 }], [.1, { mouth: '' }], [.16, { mouth: 'talk' }], [.3, { mouth: '' }], [.36, { mouth: 'talk' }], [.44, { mouth: '' }], [.5, { mouth: 'talk' }], [.62, { mouth: '' }], [.7, { mouth: 'talk' }], [.78, { mouth: '' }], ...CLIN(.32), ...CLIN(.82), [.12, { hL: [15, -31], fa: -.5, lean: .1, tilt: -.05 }, 'o'], [0, { fa: .9 }], [.26, { hL: [14, -28], fa: 0 }], [.38, { hL: [17, -33], fa: -.7, tilt: .06, lean: .06 }, 'o'], [.56, { hL: [13, -28], fa: .2 }], [.66, { hL: [15, -30], fa: -.2, tilt: -.03 }, 'o'], [.9, { hL: [8, -21], fa: .9, tilt: 0 }], [1, { fa: .9 }]], (p, t) => { p.y += .4 * sin(t * TAU); p.head = [.3 * sin(t * TAU * 2), .5 * sin(t * TAU * 3)]; }),
    ecoute: calme(30, 10, { loop: true, next: undefined }, () => [...CLIN(.2), ...CLIN(.74), [.44, { tilt: .06 }], [.5, { head: [.4, 1.2], tilt: .14 }, 'o'], [.56, { head: [0, 0], tilt: .05 }], [.62, { head: [.3, 1], tilt: .12 }, 'o'], [.7, { head: [0, 0], tilt: .04 }], [0, { hL: [6.6, -20] }]], (p, t) => { const b = sin(t * TAU * 1), c = sin(t * TAU - .8); p.y += .45 * b; p.lean += .014 * b; p.twist = .1 * c; p.hR[1] += .5 * c; p.hL[1] += .5 * c; p.sway = .06 * c; }),
    // assis sur une caisse de 11 px ; le registre est à la main de ceux qui portent un livre
    assis: calme(30, 10, { loop: true, next: undefined, assise: 11 }, (s, g) => assis(s, !!(g.allure && g.allure.accessoire === 'livre')), souffler),
    lit: calme(36, 10, { loop: true, next: undefined, assise: 11 }, (s) => assis(s, true), souffler),
    salue: calme(26, 15, {}, () => [[.1, { eye: 'happy', mouth: 'grin', farFront: true }], [.86, { eye: 'open', mouth: '', farFront: false }], [.2, { hL: [14, -49], fa: -1.5, tilt: -.1, lean: -.02, y: .2, twist: -.3 }, 'o'], [0, { fa: .8 }], [.3, { hL: [17, -48], fa: -1.1 }], [.4, { hL: [12.6, -49], fa: -1.8 }], [.5, { hL: [17, -48], fa: -1.1 }], [.6, { hL: [12.6, -49], fa: -1.8 }], [.7, { hL: [15, -48], fa: -1.4, tilt: -.06, lean: 0 }], [.82, { lean: .14, tilt: .12, head: [.4, .8] }], [1, { fa: .8 }]]),
    reflechit: calme(32, 10, { loop: true, next: undefined }, (s) => [[0, { tool: s.fam === 'nu' ? undefined : RIEN, farFront: true, hL: [9.4, -37.6], fa: -1.9, hR: [8, -27.4], wa: .1, behind: false, lean: .1, tilt: .1, y: .6 }], ...CLIN(.3), [.5, { tilt: -.08, head: [0, -.6] }], [.62, { tilt: -.08, head: [0, -.6], hL: [9.4, -37.6] }], [.68, { hL: [9.6, -39], fa: -2 }], [.74, { hL: [9.4, -37.6], fa: -1.9 }], [1, { hL: [9.4, -37.6], fa: -1.9, hR: [8, -27.4], wa: .1, lean: .1, tilt: .1, y: .6 }]], (p, t) => { const b = sin(t * TAU); p.y += .4 * b; p.hR[1] += .3 * b; }),
    // surprise : un petit bond en arrière, les mains devant
    surprise: calme(18, 22, {}, () => [[0, { eye: 'wide', mouth: 'yell' }], [.72, { eye: 'open', mouth: '' }], [.1, { y: 2.6, lean: .16 }, 'o'], [.28, { x: -6, y: -5, lean: -.24, tilt: -.16, twist: -.4, hL: [11, -42], fR: [-12, -5, .4], fL: [1, -7, -.4] }, 'o'], [.44, { x: -8, y: 4, lean: -.08, fR: [-14, 0, 0], fL: [0, 0, 0], hL: [11, -38] }, 'i2'], [.66, { x: -8, y: 2, lean: -.12, tilt: -.06, hL: [10, -37], fR: [-14, 0, 0], fL: [0, 0, 0] }], [.84, { fR: [-10, -2, .1] }]], (p, t) => { p.fa = -1.3; }),
    // le geste de métier : la main se lève, retient son souffle, lâche
    role: anime(28, 24, { hit: .46, next: 'repos' }, (s) => [[.04, { eye: 'closed' }], [.4, { eye: 'angry', mouth: 'yell' }], [.74, { mouth: '' }], [.1, { farFront: true }], [.86, { farFront: false }], [0, { fa: -.4 }], [.26, { x: -2, y: 4, lean: .24, twist: .5, tilt: .1, prise: 0, hL: [9, -29], fa: -1 }, 'o'], [.36, { y: 4.4, hL: [8.6, -28] }], [.45, { x: 1, y: -1.4, lean: -.12, twist: -.8, tilt: -.18, hL: [13, -54], fa: -1.4, fR: [-8, -1.4, .4] }, 'i2'], [.6, { y: -.4, hL: [13, -53], fR: [-8, 0, 0] }, 'o'], [.74, { x: 1, y: 0, lean: -.08, twist: -.6, tilt: -.12, prise: 0, hL: [13, -52], fa: -1.4 }], [1, { fa: -.4 }]]),
    applaudit: calme(12, 18, { loop: true, next: undefined, hit: .42 }, (s) => [[0, { tool: s.fam === 'nu' ? undefined : RIEN, behind: false, farFront: false, eye: 'happy', mouth: 'grin', hR: [5, -27], wa: -.5, hL: [18, -40], fa: -1.3, tilt: -.04 }], [.42, { hR: [13, -33.4], hL: [14, -34], fa: -.7, wa: -.8 }, 'i2'], [.56, { hR: [13, -33.4], hL: [14, -34], fa: -.7 }], [1, { hR: [5, -27], wa: -.5, hL: [18, -40], fa: -1.3, tilt: -.04 }]], (p, t) => { p.y += .8 * sin(t * TAU - .6); p.head = [0, .5 * sin(t * TAU - 1.2)]; }),
  };
  function assis(s, livre) {
    const A = { x: -3, y: 7, lean: livre ? .2 : .06, tilt: livre ? .2 : 0, fR: [6.4, 0, 0], fL: [10.6, 0, 0], hR: livre ? [7.6, -25] : [5.4, -17.4], wa: livre ? -.3 : .4, hL: livre ? [14.4, -26.4] : [10, -18.4], fa: livre ? -.5 : .5 }, T = livre ? LIVRE : s.fam === 'nu' ? undefined : RIEN;
    return [[0, Object.assign({ tool: T, noHammer: true, behind: false }, A)], ...CLIN(.24), ...CLIN(.8), ...(livre ? [[.56, { hR: [7.6, -25], tilt: .2 }], [.62, { hR: [11, -29], wa: -1 }, 'o'], [.68, { hR: [13.6, -27.6], wa: -.4, tilt: .24 }], [.74, { hR: [7.6, -25], wa: -.3, tilt: .16 }]] : [[.4, { tilt: 0 }], [.5, { tilt: -.12, head: [.5, 0] }], [.66, { tilt: -.12, head: [.5, 0] }]]), [1, A]];
  }
  function souffler(p, t) { const b = sin(t * TAU); p.lean -= .02 * b; p.head = [p.head[0], p.head[1] + .4 * b]; p.hR[1] -= .3 * b; p.hL[1] -= .3 * b; p.sway = -1.2; p.scarf.ang -= .35; p.scarf.len = 18; }

  ACTORS.humain = { clips: GESTES, pen: [190, 156, 90, 132], light: [.5, -.7, .55], rim: [-1, -1], draw: (P, p, g) => HUMAIN.humain(P, p, g) };
  /* extrémités de l'arme à l'instant t, [x, y] à 30 % de la lame puis au bout ; seconde : la dague de l'autre main. Sert aux traînées. */
  CLIPS.bladeAt = function (name, t, g, seconde) {
    const C = CLIPS.clipOf('humain', name, g), q = C.pose(t, g), p = HUMAIN.adapte ? HUMAIN.adapte(q, g) : q, a = seconde ? p.wb : p.wa, h = seconde ? p.hL : p.hR, c = cos(a), s = sin(a), o = C.outil;
    if (o) return [h[0] + c * o[0], h[1] + s * o[0], h[0] + c * o[0] - s * o[1], h[1] + s * o[0] + c * o[1]]; const L = RIG.ficheArme(g).L; return [h[0] + c * L * .3, h[1] + s * L * .3, h[0] + c * L, h[1] + s * L];
  };
  RIG.GESTES = GESTES;
});
