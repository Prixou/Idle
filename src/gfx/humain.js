/* humain.js : les gens. Un squelette d'une dizaine de points, des vêtements en polygones, l'équipement par-dessus.
   humain(P, pose, tenue) ; tenue = { id, allure, famille, arme, armure, casque } (−1 = rien). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { xf, mul, ap, ik, chain, spline, clamp, lerp, METALS, GLOWS, ARMES, ARMURES } = RIG, PI = Math.PI;

  /* ================= TÊTE =================
     repère : origine = menton/cou, y vers le haut négatif, regard vers +x */
  function head(P, T, o, gear) {
    const h = gear.casque, V = ARMURES.couvre(h), wind = o.wind || 0;
    P.use(T).begin(1.2).ball(-2.2, -9, 5.8, 6).ball(-3.4, -5.4, 3.6, 3.6);
    if (V.cheveux === 'tout') P.lock(-5, -7.4, -4.6 - wind, 2.4, 4, .8).lock(-4.6, -4.6, -3 - wind, 3.4, 3.4, .5);
    P.commit('hair', { bias: -.14 });
    // crâne + mâchoire
    P.begin(1.4).ball(.8, -8.6, 6, 6).ball(2.6, -4.7, 4.1, 3.7).commit('skin', { edge: 1 });
    P.begin().poly([[6.2, -7], [7.7, -4.6], [6, -3.8]], { bevel: 1 }).commit('skin', { edge: 0, bias: .02 }); // nez
    P.begin().ball(-2.4, -5.8, 1.6, 2.1).commit('skin', { edge: 1, bias: -.08 }); P.dot(-2.4, -5.8, 'skin', .22); // oreille
    face(P, o);
    hair(P, o, V.cheveux, wind);
    if (o.eye === 'angry' && !V.visage) { P.stamp(['kk..', '.kkk'], -1.2, -8.4, { k: ['hair', .04] }); P.stamp(['..k', 'kk.'], 4.8, -8.4, { k: ['hair', .04] }); } // regard décidé
    if (h >= 0) ARMURES.casque(P, h, T);
    P.use(null);
  }
  /* visage : pixels posés à la main */
  const EYE = { k: ['ink', .1], b: ['ink', .4], w: ['eyewhite', .9], v: ['eyewhite', .2], i: ['iris', .4], l: ['iris', .9], d: ['iris', .1] };
  function face(P, o) {
    const e = o.eye || 'open';
    if (e === 'blink') { P.stamp(['kkk'], -.2, -5.6, EYE); P.stamp(['kk'], 5, -5.6, EYE); }
    else if (e === 'hurt') { P.stamp(['kk.', '.kk', 'kk.'], -.2, -7, EYE); P.stamp(['.k', 'k.', '.k'], 5, -7, EYE); }
    else {
      P.stamp(['kkk', 'wdl', 'vii'], -.2, -7.4, EYE); P.stamp(['kk', 'dl', 'ii'], 5, -7.4, EYE);
      if (e !== 'angry') { P.stamp(['kkk'], -.6, -9.2, { k: ['hair', .12] }); P.stamp(['kk'], 5, -9.2, { k: ['hair', .12] }); }
    }
    if (o.mouth === 'yell') P.stamp(['kkk', 'mtm', '.k.'], 3, -3.4, { k: ['maw', .1], m: ['maw', .5], t: ['maw', .9] });
    else if (o.mouth === 'grin') P.stamp(['..k', 'kk.'], 3.2, -3.4, { k: ['skin', .02] });
    else P.stamp(['kk'], 3.6, -2.6, { k: ['skin', .04] });
    P.dot(.2, -3.6, 'skin', .4); P.dot(1.2, -3.6, 'skin', .5); // joue
    if (o.soot !== false) { P.dot(-.8, -2.8, 'skin', .1); P.dot(.2, -2.8, 'skin', .22); } // trace de suie
  }
  function hair(P, o, h, w) {
    if (h !== 'tout') { // sous un casque : quelques mèches
      P.begin().lock(-3.6, -5, -2.4 - w * .5, 4, 3.2, .6).commit('hair', { edge: 1 });
      if (h === 'meches') P.begin().lock(1, -11, 2.6, 3, 2.8, .5).commit('hair', { edge: 1 });
      return;
    }
    // mèches arrière, larges et franches
    const B = [[-3.6, -11.4, -6 - w, -1.4, 5, -1], [-2.4, -12.8, -4 - w, -4.6, 4.8, -.8], [.6, -13.4, -1.4 - w, -5.4, 4.4, -1]];
    for (const l of B) P.begin().lock(...l).commit('hair', { edge: 2, bias: -.02 });
    P.begin(.6).poly(spline([[-4.8, -4.4], [-7, -8.4], [-5.8, -13], [-1.4, -15.8], [3.8, -15.2], [7, -12.4], [7.6, -9.8], [4.4, -11], [.8, -10.2], [-2, -9.2], [-2.4, -6.2]], true, 4), { bevel: 3.4, curve: .5 }).commit('hair', { edge: 1, shadow: [1, 1, .2] });
    P.begin().lock(3, -14.4, 3.4 - w, -3.8, 2.6, .9).commit('hair', { edge: 0, bias: .06 }); // épi
    // frange
    const F = [[-1, -13, -2, 6, 3.8, .8], [2.2, -13.2, .8, 5.6, 3.8, .7], [5, -12.8, 2.2, 4.6, 3.4, .5]];
    for (const l of F) P.begin().lock(...l).commit('hair', { edge: 1, bias: .04, shadow: [0, 1, .18] });
    P.path([[-4.8, -11.4], [-3.4, -13.4], [-1, -14.4]], 'hair', .8); P.path([[1.6, -13.6], [3.4, -13.4]], 'hair', .8);
    P.dot(-5.4, -9.6, 'hair', .68); P.dot(5.4, -12, 'hair', .8);
  }

  /* ================= CORPS ================= */
  function jambe(P, hx, hy, f, bias, t, E) {
    const k = ik(hx, hy, f[0], f[1] - 3, 10.6, 10.2, -1), a = Math.atan2(k.y - k.ey, k.x - k.ex), c = Math.cos(a), s = Math.sin(a);
    P.use(null).begin(1.4).limb(hx, hy, 3.9, k.x, k.y, 3).limb(k.x, k.y, 3, k.ex, k.ey, 2.4).commit(E.jambe || 'pants', { bias });
    // botte : tige dans l'axe du tibia, pied plat, revers
    P.begin(1).limb(k.ex + c * 6, k.ey + s * 6, 2.9, k.ex, k.ey + .4, 2.4);
    P.use(xf(k.ex, k.ey, f[2] || 0)).poly(spline([[-2.5, -2.4], [2, -2.6], [3.4, -.4], [5.6, 1], [6, 2.9], [-2.7, 2.9]], true, 3), { bevel: 2 }).commit('boots', { bias }); P.line(-2.4, 2.3, 5.4, 2.3, 'boots', .02);
    P.use(null).begin().limb(k.ex + c * 7, k.ey + s * 7, 3.2, k.ex + c * 5.8, k.ey + s * 5.8, 3.2).commit('boots', { bias: bias + .22, edge: 1 });
    if (t >= 0) ARMURES.jambiere(P, t, k, a, f, bias); return k;
  }
  function bras(P, sx, sy, h, bend, bias, t, E) {
    const k = ik(sx, sy, h[0], h[1], 8.6, 8.4, bend), fa = Math.atan2(k.ey - k.y, k.ex - k.x), sl = E.manche || 'shirt', mb = bias + (E.bias || 0), tex = E.tex || null;
    P.use(null).begin().limb(k.x, k.y, 2.4, k.ex, k.ey, 2).commit('skin', { bias, shadow: [1, 1, .16] });
    P.begin(1).limb(sx, sy, 3.2, k.x, k.y, 2.9).commit(sl, { bias: mb, shadow: [1, 1, .18], tex });
    const u = .86; P.begin().limb(lerp(sx, k.x, u), lerp(sy, k.y, u), 3.3, k.x + Math.cos(fa) * .8, k.y + Math.sin(fa) * .8, 3).commit(sl, { bias: mb + .1, edge: 1, tex }); // revers de manche
    const T = xf(k.ex, k.ey, fa); if (t < 0 || !ARMURES.brassard(P, t, T, bias)) P.use(T).begin().poly([[-4.4, -2.8], [-.6, -2.4], [-.6, 2.4], [-4.4, 2.8]], { bevel: 1.4 }).commit('glove', { bias: bias + .05 });
    P.use(null); return { k, fa };
  }
  function poing(P, x, y, a, bias, t) {
    P.use(xf(x, y, a)).begin(.8).ball(0, 0, 2.7, 2.5).commit((t >= 0 && ARMURES.gantelet(t)) || 'glove', { bias, shadow: [0, 1, .15] });
    P.line(.8, -1.4, .8, 1.4, null, -.24); P.line(-1.2, -1.4, -1.2, 1.4, null, -.18); P.use(null);
  }

  /* ruban souple : sert à l'écharpe, aux bannières… w : { ang, bend, amp, ph, k, len, w } */
  function ribbon(P, x, y, w, name, bias, n = 7) {
    const c = chain(x, y, w.ang, w.len, n, w.bend, w.amp, w.ph, w.k || 4.4), A = [], B = [];
    for (let i = 0; i <= n; i++) { const t = i / n, r = w.w * (.55 + .55 * Math.sin(.3 + t * 2.1)), s = Math.sin(c[i][2]), k = Math.cos(c[i][2]); A.push([c[i][0] + s * r, c[i][1] - k * r]); B.unshift([c[i][0] - s * r, c[i][1] + k * r]); }
    const e = c[n], ca = Math.cos(e[2]), sa = Math.sin(e[2]), r = w.w * .9; // bout en queue d'aronde
    const end = [[e[0] + ca * 3.6 + sa * r, e[1] + sa * 3.6 - ca * r], [e[0] + ca * .2, e[1] + sa * .2], [e[0] + ca * 2.6 - sa * r, e[1] + sa * 2.6 + ca * r]];
    P.use(null).begin().poly(spline(A, false, 3).concat(end, spline(B, false, 3)), { bevel: 1.8 }).commit(name, { bias });
    for (let i = 1; i < n; i++) { // plis : le ton suit la courbure du tissu
      const d = c[i + 1][2] - c[i - 1][2], q = clamp(-d * .9, -.24, .24); if (Math.abs(q) < .06) continue;
      P.begin().limb(c[i][0], c[i][1], w.w, c[i + 1][0], c[i + 1][1], w.w).shade(q, [P.order]);
    }
    return c;
  }

  /* p : une pose de gestes.js ; tenue.armure et tenue.arme : métal, ou −1 */
  const NU = { manche: null, jambe: null };
  function humain(P, p, tenue) {
    const t = tenue.armure, E = t < 0 ? NU : ARMURES.etoffe(t), AF = ARMES.fiche(tenue.famille, tenue.arme), lourd = E.jambe || (t >= 0 && ARMURES.FORME[t] >= 2);
    const px = p.x, py = -22.4 + p.y, TT = xf(px, py, p.lean), at = (x, y) => ap(TT, x, y);
    const shN = at(-3.6 + p.twist * 2.6, -14.8), shF = at(4.2 - p.twist * 2.6, -15.2), neck = at(.8, -17.4);
    const HT = xf(neck[0] + p.head[0], neck[1] + p.head[1], p.lean * .3 + p.tilt), hN = p.hR, hF = p.hL, W = p.scarf;

    if (t >= 0) ARMURES.cape(P, t, at(-3.4, -15.6), at(3, -15.6), p);
    const sk = at(-2.4, -17.2);
    if (W) { ribbon(P, sk[0], sk[1] + .6, { ang: W.ang - .42, bend: W.bend, amp: W.amp, ph: W.ph + .9, len: W.len * .62, w: 1.9 }, 'scarf', -.22, 5); ribbon(P, sk[0], sk[1], { ang: W.ang, bend: W.bend, amp: W.amp, ph: W.ph, len: W.len, w: 2.1 }, 'scarf', -.06); }
    const loin = () => { // le bras du fond, et ce qu'il tient
      if (AF.paire && tenue.arme >= 0 && !p.tool) ARMES.dessin(P, tenue.famille, tenue.arme, xf(hF[0], hF[1], p.wb == null ? p.wa : p.wb));
      const a = bras(P, shF[0], shF[1], hF, p.bL == null ? 1 : p.bL, -.14, t, E); if (p.farTool) p.farTool(P, xf(hF[0], hF[1], p.fa == null ? a.fa : p.fa), p); poing(P, hF[0], hF[1], p.fa == null ? a.fa : p.fa, -.1, t);
    };
    if (!p.farFront) loin();
    jambe(P, px + 2.6, py + .6, p.fL, -.14, t, E); jambe(P, px - 1.8, py + 1, p.fR, 0, t, E);

    // torse
    P.use(TT).begin().poly(spline([[-5.8, -15], [-2.8, -17.8], [3.8, -17.8], [6.9, -14.2], [6.2, -9], [4.8, -3], [4.8, 1.4], [-4.8, 1.4], [-4.6, -4], [-5.9, -9]], true, 3), { bevel: 4.8, curve: .75 }).commit(E.manche || 'shirt', { shadow: [0, 2, .2], tex: E.tex || null, bias: E.bias || 0 });
    if (!lourd && !E.tex) { // bavette du tablier
      P.begin().poly([[-1, -13.4], [5.6, -13.4], [6, -6], [5.2, .5], [-3.8, .5], [-3, -6]], { bevel: 1.6, curve: .6 }).commit('leather', { shadow: [-1, 1, .14] });
      P.line(-.8, -13.4, -3.2, -17, 'leather', .4); P.line(5.4, -13.4, 4.2, -17, 'leather', .5);
      P.path([[-.8, -9.4], [5, -9.4]], 'leather', .2); P.dot(0, -12.4, 'gold', .8); P.dot(4.8, -12.4, 'gold', .8); P.path([[-2.4, -5.6], [-3, -1]], 'leather', .74);
    }
    if (t >= 0) { ARMURES.plastron(P, t, TT, p); ARMURES.tassettes(P, t, TT, p); }
    tablier(P, TT, p, lourd);
    P.use(TT).begin().poly([[-5.4, -2], [5.4, -1.6], [5.4, 1.2], [-5.4, .9]], { bevel: 1.2, curve: .4 }).commit('boots', { bias: .06, shadow: [0, 1, .16] });
    P.begin().poly([[1.4, -2.4], [4.6, -2.2], [4.6, 1.7], [1.4, 1.6]], { bevel: .9 }).commit(lourd ? METALS[t] : 'gold'); P.dot(2.8, -.4, 'ink', .4);
    if (!E.jambe && !p.noHammer) marteauCeinture(P, TT);
    P.use(null);
    if (p.farFront) loin();

    const pres = () => { // le bras de devant, l'arme, l'épaulière
      const T = xf(hN[0], hN[1], p.wa); if (tenue.arme >= 0 && !p.tool) ARMES.dessin(P, tenue.famille, tenue.arme, T);
      const a = bras(P, shN[0], shN[1], hN, p.bR == null ? 1 : p.bR, .02, t, E);
      if (t >= 0) ARMURES.epauliere(P, t, shN, p.lean + (Math.atan2(a.k.y - shN[1], a.k.x - shN[0]) - PI / 2) * .5);
      if (p.tool) p.tool(P, T, p); poing(P, hN[0], hN[1], p.wa, .06, t);
    };
    if (p.behind) pres();
    P.begin().limb(neck[0], neck[1] + 1, 2.6, HT[4], HT[5] - 2, 2.5).commit('skin', { bias: -.22, edge: 1 });
    head(P, HT, p, tenue);
    // écharpe enroulée
    P.use(xf(neck[0], neck[1] + .8, p.lean * .6)).begin(1).poly(spline([[-6, .2], [-5, -3], [0, -1.6], [5.6, -2.6], [6.6, .8], [3.6, 3.6], [-2.8, 3.4]], true, 4), { bevel: 2.8, curve: .3 }).commit('scarf', { shadow: [0, 1, .22] });
    P.path([[-5, -.8], [-1, .8], [2, .6], [5.6, -.6]], 'scarf', .14); P.path([[-3.6, 1.6], [.6, 2.4]], 'scarf', .24); P.path([[-4.2, -2], [-1.4, -.9]], 'scarf', .74); P.path([[2, -.9], [4.8, -1.8]], 'scarf', .74);
    if (!p.behind) pres();
    P.use(null);
    return { hand: hN, wa: p.wa, len: AF.L, head: [HT[4], HT[5] - 8], chest: at(1, -10), root: [px, py] };
  }

  function marteauCeinture(P, TT) {
    P.use(mul(TT, xf(-5, 1.4, 1.35))).begin().limb(0, 0, 1, 8.4, 0, 1).commit('wood');
    P.begin().poly([[-1.6, -3], [1.8, -3], [1.8, 3], [-1.6, 3]], { bevel: 1.1 }).commit('iron');
  }
  function tablier(P, TT, p, lourd) { // bas du tablier : il suit le mouvement avec retard. lourd : une armure le recouvre en partie
    const s = p.sway || 0, q = (x, y) => [x - s * y * .42, y], w = lourd ? 3 : 0, mt = 'leather'; P.use(TT);
    P.begin().poly([q(-5.2 + w, -.4), q(5.4 - w * .4, -.4), q(6.8 - w * .7, 5.6), q(5.6 - w * .6, 9), q(1, 9.8), q(-5.2 + w, 8.6), q(-6 + w, 5)], { bevel: 1.8, curve: .5 }).commit(mt, { shadow: [0, 1, .24] });
    P.path([q(1.4, 2), q(1.8, 5.6), q(1.2, 8.6)], mt, .22);
    if (!lourd) { P.path([q(-2.8, 2.6), q(-3.4, 7)], mt, .3); P.path([q(3.8, 2.6), q(4.6, 7)], mt, .66); P.path([q(-4.8, 7.4), q(1, 8.6), q(5.2, 7.8)], mt, .78); } else P.path([q(-1.6, 7.6), q(1, 8.6), q(4, 8)], 'gold', .7);
  }

  RIG.HUMAIN = { humain, head, ribbon };
});
