/* wolf.js : une seule anatomie de loup, tourné vers la gauche. Le loup cendré et le Vieux Balafré
   ne diffèrent que par leurs proportions (BUILD), leurs matières et leurs cicatrices. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { xf, mul, ap, ik, chain, spline, clamp, lerp } = RIG, { K, ACTORS } = RIG.CLIPS;
  const PI = Math.PI, TAU = PI * 2;

  const BUILD = {
    loup: { s: 1, up: 4.6, fur: 'ash', light: 'ashlight', dark: 'ashdark', eye: 'eyeA', chest: .96, hump: 0, neck: 1, head: 1.14, hind: .88, tuft: 1.05, paw: .92, hack: 5.4, rows: [4, 4, 3], leg: 1.16 },
    balafre: { s: 1.6, up: 3.6, fur: 'char', light: 'charlight', dark: 'chardark', eye: 'eyeR', chest: 1.18, hump: 3.8, neck: 1.2, head: 1.2, hind: .9, tuft: .84, paw: 1.16, hack: 8.6, rows: [7, 7, 5], leg: 1.12, boss: true },
  };

  function paw(P, x, y, r, m, bias, claws) {
    P.begin(1).ball(x - .8, y - 1.9, 3.5 * r, 2.1 * r).ball(x + 1, y - 2.4, 2.4 * r, 2.2 * r).commit(m, { bias });
    P.line(x - 2.2 * r, y - 2.2, x - 2.2 * r, y - .8, null, -.22); P.line(x - .2, y - 2.2, x - .2, y - .8, null, -.22);
    for (let i = 0; i < 3; i++) { const cx = x - 4.2 * r + i * 1.9 * r; if (claws) P.begin().poly([[cx - .3, y - 1.7 * r], [cx + 1.3 * r, y - 1.6 * r], [cx - 1.3 * r, y + .5]], { bevel: .8 }).commit('claw', { edge: 1, bias: bias * .5 }); else P.dot(cx, y - .7, 'claw', .7 + bias); }
  }
  function foreleg(P, B, sx, sy, f, bias, m, near) {
    const wx = f[0] + 1.4, wy = f[1] - 6.6, k = ik(sx, sy, wx, wy, 8.6 * B.leg, 8.4 * B.leg, -1), c = B.chest;
    P.begin(2.4).limb(sx, sy, near ? 5.4 * c : 4.6, k.x, k.y, 3 * c).limb(k.x, k.y, 2.9 * c, wx, wy, 2.2 * B.paw).limb(wx, wy, 2.2 * B.paw, f[0] + .2, f[1] - 2.4, 1.9 * B.paw).commit(m, { bias, edge: near ? 1 : 2 });
    if (near) P.begin().lock(k.x + 1.2, k.y - .8, 4, 3.4, 3.4 * B.tuft, -.6).commit(m, { bias: bias - .06, edge: 1 });
    paw(P, f[0], f[1], B.paw, m, bias, B.boss); return k;
  }
  function hindleg(P, B, hx, hy, f, bias, m, near) {
    const kx = f[0] + 5.6, ky = f[1] - 9, k = ik(hx, hy, kx, ky, 9.6 * B.leg, 9.2 * B.leg, 1), h = B.hind;
    P.begin(3).ball(hx + .8, hy, 7.2 * h, 7.6 * h).limb(hx, hy + 1, 6.2 * h, k.x, k.y, 3.8 * h).limb(k.x, k.y, 3.5 * h, k.ex, k.ey, 2.2).limb(k.ex, k.ey, 2.2 * B.paw, f[0] + .6, f[1] - 2.2, 1.9 * B.paw).commit(m, { bias, edge: near ? 1 : 2 });
    if (near) for (const [a, b, c, d, w] of [[hx + 6 * h, hy + 1.4, 3, 5, 4], [k.ex - .4, k.ey - .8, 3.4, .4, 2.8]]) P.begin().lock(a, b, c, d, w * B.tuft, -.8).commit(m, { bias: bias - .06, edge: 1 });
    paw(P, f[0], f[1], B.paw, m, bias, B.boss); return k;
  }

  function wolf(P, p, kind = 'loup') {
    const B = BUILD[kind], F = B.fur, S = B.s, H = p.hackle || 0; P.base(xf(0, 0, 0, S));
    const R = xf(p.x || 0, (p.y || 0) - B.up, p.pitch || 0), at = (x, y) => ap(R, x, y); // repère du tronc
    const hip = at(13.5, -21.5), sho = at(-9, -20), wi = at(-7, -28.5 - B.hump), nb = at(-13, -25.5 - B.hump * .6);
    const HA = p.head || 0, nl = 9.5 * B.neck, na = PI + (p.neck == null ? .18 : p.neck), hd = [nb[0] + Math.cos(na) * nl, nb[1] + Math.sin(na) * nl];

    // --- queue
    const t = p.tail || {}, tr = at(13.5 + 6 * B.hind, -25), tc = chain(tr[0], tr[1], t.ang == null ? .5 : t.ang, B.boss ? 21 : 22, 7, t.bend == null ? .5 : t.bend, t.amp == null ? .3 : t.amp, t.ph || 0, 2.8);
    const tw = (u) => (1.5 + Math.sin(Math.min(1, u) * 2.75) * 3) * (B.boss ? 1.1 : 1);
    P.begin(2); for (let i = 0; i < 7; i++) P.limb(tc[i][0], tc[i][1], tw(i / 7), tc[i + 1][0], tc[i + 1][1], tw((i + 1) / 7));
    for (let i = 2; i < 7; i++) { const q = tc[i], a = q[2]; P.lock(q[0], q[1] + 1.2, Math.cos(a + .55) * 6.4, Math.sin(a + .55) * 6.4, 3.8, .5); if (i & 1) P.lock(q[0], q[1] - 1.2, Math.cos(a - .4) * 5.6, Math.sin(a - .4) * 5.6, 3.4, -.5); }
    P.commit(F, { bias: -.08 }); const tid = P.order;
    { const q = tc[7], a = q[2], c = Math.cos(a), s = Math.sin(a); P.begin().ball(q[0] - c, q[1] - s, 4, 5).commit(B.dark, { only: [tid], bias: -.02 }); P.begin().lock(q[0] - c * 4, q[1] - s * 4, c * 9.4, s * 9.4, 6.4, .5).commit(B.dark, { edge: 1, bias: -.02 }); }

    // --- pattes du fond
    hindleg(P, B, hip[0] - 2, hip[1] + 2.6, p.bF, -.26, F, false);
    foreleg(P, B, sho[0] - 2.8, sho[1] + 1, p.fF, -.26, F, false);

    // --- crinière dressée le long du dos
    const back = spline([[hd[0] + 4, hd[1] - 5], [nb[0] - 1, nb[1] - 7.4 * B.neck], [wi[0], wi[1] - 4], at(2, -28.6 - B.hump * .3), at(12, -29)], false, 4), nB = back.length - 1;
    for (let i = nB - 1; i >= 0; i -= B.boss ? 1 : 2) { const u = i / nB, l = (B.hack * (.6 + .9 * Math.sin(u * PI)) * (.7 + .7 * H)) * (i % 4 < 2 ? .8 : 1.08), a = -.55 - H * .55 + u * .5; P.begin().lock(back[i][0] - 1, back[i][1] + 2.6, Math.cos(a) * l, Math.sin(a) * l - 1, 5.2 * B.tuft, .7).commit(B.dark, { edge: 1, bias: .06 }); }

    // --- tronc : masses fondues les unes dans les autres
    const c = at(-9, -21.5), l1 = at(9, -22.8), l0 = at(-1, -23), ru = at(13.6, -21.8);
    P.begin(4.5).ball(c[0], c[1], 10.4 * B.chest, 10.2 * B.chest, .25).limb(l1[0], l1[1], 6.4 * B.hind, l0[0], l0[1], 7.2 * (.4 + .6 * B.chest)).ball(ru[0], ru[1], 7.8 * B.hind, 7.6 * B.hind)
      .ball(wi[0], wi[1] + 1, 5.6 + B.hump * .7, 5 + B.hump * .5).limb(nb[0], nb[1], 8.4 * B.neck, hd[0] + 1, hd[1] + .4, 6.2 * B.neck);
    const body = P.commit(F, { shadow: [0, 1, .16] });
    const dk = [at(21, -26)]; for (let i = 0; i <= 9; i++) { const u = i / 9; dk.push(at(21 - u * 34, -23.8 - B.hump * u - (i & 1 ? 3 : 0) - Math.sin(u * 3) * 1.6)); } dk.push([hd[0] + 2, hd[1] - 2], [hd[0] + 2, hd[1] - 12], at(-8, -46), at(22, -40));
    P.begin().poly(dk, { bevel: 0 }).commit(B.dark, { only: [body], bias: .03 });
    const lt = [[hd[0] - 2, hd[1] + 4]]; for (let i = 0; i <= 8; i++) { const u = i / 8; lt.push(at(-17 + u * 30, -15.6 - (i & 1 ? 2.8 : 0) + Math.sin(u * 2.6) * 1.2 - u * 2)); } lt.push(at(14, -4), at(-22, -4), [hd[0] - 4, hd[1] + 10]);
    P.begin().poly(lt, { bevel: 0 }).commit(B.light, { only: [body], bias: -.14 });
    P.begin().ball(...at(3.4, -20), 4.4, 5.6, .3).shade(-.09, [body]);
    if (B.boss) for (let i = 0; i < 4; i++) P.path([at(.6 + i * 2.5, -24.4 + i * .6), at(1.8 + i * 2.5, -20.8 + i * .5), at(.8 + i * 2.5, -17 + i * .4)], null, -.13); // côtes

    hindleg(P, B, hip[0] + .6, hip[1] + 2, p.bN, -.04, F, true);
    foreleg(P, B, sho[0] + .4, sho[1] + .6, p.fN, .0, F, true);

    // --- collerette, trois rangs de mèches
    const nx = nb[0] - hd[0], ny = nb[1] - hd[1], K = B.neck;
    const row = (u, n, len, m, bias, y0, y1, w) => { for (let i = 0; i < n; i++) { const v = i / (n - 1), x = hd[0] + nx * u + 2 - v * 2.8, y = hd[1] + ny * u + lerp(y0, y1, v), a = lerp(-.02, 1.4, v) + .06, l = len * (i & 1 ? .84 : 1.06); P.begin().lock(x, y, Math.cos(a) * l, Math.sin(a) * l, w * B.tuft, .9).commit(m, { edge: 1, bias: bias + (i & 1 ? -.05 : .04) }); } };
    const w = B.boss ? [5.4, 5.2, 5] : [6.6, 6.2, 5.6];
    row(1.2, B.rows[0], 10 * K, F, .0, -5 * K, 9 * K, w[0]); row(.68, B.rows[1], 9 * K, F, .08, -5.2 * K, 7 * K, w[1]); row(.2, B.rows[2], 7.6 * K, B.light, -.1, -1.8, 6 * K, w[2]);

    if (B.boss) wounds(P, at, p);
    headOf(P, B, p, hd, HA);
    const HT = mul(xf(0, 0, 0, S), xf(hd[0], hd[1], HA, B.head)); P.base(xf());
    return { mouth: ap(HT, -11, 4), eye: ap(HT, -5.6, -1.6), chest: [c[0] * S, c[1] * S], nose: ap(HT, -14, 0) };
  }

  function headOf(P, B, p, hd, HA) {
    const T = xf(hd[0], hd[1], HA, B.head), F = B.fur, J = p.jaw || 0, ear = p.ear || 0; P.use(T);
    const E = (x, y, a, l, w) => { const c = Math.cos(a), s = Math.sin(a); return [[x - w, y + .6], [x - w * .55 + c * l * .5, y + s * l * .5 - .3], [x + c * l, y + s * l], [x + w * .8 + c * l * .45, y + s * l * .45 + .3], [x + w, y + 1.4]]; };
    P.begin().poly(E(-2.4, -4.2, -1.5 + ear * .9, 7.6, 2.3), { bevel: 1.6 }).commit(B.dark, { bias: -.02 }); // oreille du fond
    // mâchoire basse et gueule
    P.begin().poly([[-.6, 2], [-11.6, 4], [-10.4, 4.6 + J * 3.4], [-3, 5.4 + J * 1.8]], { bevel: 1 }).commit('maw', { bias: -.26 });
    P.use(mul(T, xf(-1.4, 3.4, -J * .66)));
    P.begin(1.2).limb(0, .6, 2.9, -8.8, 1.2, 1.7).ball(-9.2, .7, 1.8, 1.7).commit(B.light, { bias: -.2 });
    P.begin().poly([[0, -1.8], [-9.4, -.8], [-9.2, .3], [0, .8]], { bevel: 1 }).commit('maw', { edge: 0, bias: -.05 });
    if (J > .3) P.begin().limb(-1, -.2, 1.2, -6.6 - J, -.8, 1).commit('maw', { edge: 1, bias: .36 }); // langue
    const tooth = (x, y, w, l, b, e = 0) => P.begin().poly([[x - w, y], [x + w, y], [x - w * .5, y + l]], { bevel: .7 }).commit('fang', { edge: e, bias: b }), big = B.boss;
    tooth(-8.3, .4, .85, -3.9, -.04, 1); for (let i = 0; i < (big ? 3 : 1); i++) tooth(-5.6 + i * 1.9, .4, .6, -2 + i * .3, -.24);
    P.use(T);
    // crocs du haut
    if (J > .3) for (let i = 0; i < (big ? 4 : 2); i++) tooth(-9.1 + i * (big ? 1.95 : 2.7), 3.6, big ? .72 : .8, Math.min(1.5 + J * 2, 3.7) - i * .34, -.12);
    tooth(-11.7, 3.4, big ? 1 : 1.15, big ? 5 : Math.min(5, 2.8 + J * 4), .02, 1);
    // crâne + museau, avec un vrai décroché au front
    P.begin(2).ball(-.6, -.8, 6.2, 5.7).limb(-5, .9, 4.1, -12, 1.6, 2.7).ball(-4, -3, 3.2, 2.2);
    const sk = P.commit(F, { shadow: [0, 1, .24] });
    P.begin().poly([[-2.6, 2.8], [-6, 1.8], [-9, 2.4], [-14.4, 1.8], [-15.4, 6], [0, 7.6], [3, 4]], { bevel: 0 }).commit(B.light, { only: [sk], bias: -.08 });
    P.begin().poly([[-6.6, -4], [-15, -1.6], [-15, .2], [-8, -.4], [-5, -1], [-2, -3], [4, -3], [2, -9]], { bevel: 0 }).commit(B.dark, { only: [sk], bias: .09 });
    if (J > .2) { P.path([[-7.2, .8], [-8.8, -1.2]], null, -.24); P.path([[-9.4, 1], [-10.8, -.6]], null, -.24); P.path([[-5.2, 2.4], [-6.8, .8]], null, -.18); } // plis du grognement
    P.path([[-13.4, 3.6], [-9, 3.4], [-4, 3.2], [-1, 5]], F, -.1);
    for (const l of [[1.4, -1.8, 7, 1.6, 4.4], [.6, 1.4, 6.6, 4.4, 4.4], [-1, 4, 4.4, 6, 3.8]]) P.begin().lock(l[0], l[1], l[2], l[3], l[4] * B.tuft, .7).commit(B.light, { edge: 1, bias: -.1 }); // joues
    P.begin(.6).ball(-14, .5, 1.8, 1.6).commit('nose'); P.dot(-14.6, -.4, 'nose', .95);
    // oreille proche
    const ea = -1.1 + ear, e = E(1.6, -4, ea, 9, 3), A = xf(1.6, -4, ea);
    P.begin().poly(B.boss ? [e[0], e[1], ap(A, 7, -2), ap(A, 5, -.4), ap(A, 7.4, 1.2), e[3], e[4]] : e, { bevel: 1.8 }).commit(F, { bias: .05 });
    P.begin().poly(E(1.4, -3.8, ea, 5.6, 1.3), { bevel: 1 }).commit('scar', { edge: 0, bias: -.48 });
    eyes(P, B, p);
  }
  function eyes(P, B, p) {
    const e = B.eye; if (p.eye === 'shut') { P.path([[-7, -1.2], [-4.2, -1]], 'ink', .1); return; }
    if (B.boss) {
      P.begin().poly([[-8.8, -2.4], [-3, -3.8], [-2.6, -.2], [-7, .4]], { bevel: 0 }).shade(-.34);
      P.begin().poly([[-8, -1.6], [-3.4, -2.9], [-3.6, -.7], [-6.6, -.1]], { bevel: 0 }).commit(e, { glow: .4 }); P.dot(-6.2, -1.5, e, .8); P.dot(-5.4, -1.5, e, .98);
      P.begin().poly([[-9.8, -2.1], [-2, -5.2], [-1.4, -3.4], [-8.8, -1.3]], { bevel: .9 }).commit(B.dark, { edge: 0, bias: .02 });
      // la balafre : du front à la babine, en passant par l'œil
      const s = [[-1.6, -6], [-3, -4], [-4.4, -1.8], [-5.6, .6], [-6.4, 2.8]];
      P.path(s.map((v) => [v[0] + .7, v[1] + .1]), 'char', .04, { on: true }); P.path(s, 'scar', .72, { on: true }); P.path(s.map((v) => [v[0] - .6, v[1]]), 'scar', .4, { on: true });
      P.path([[-9, -1.4], [-10.6, 1.8]], 'scar', .66, { on: true }); P.path([[-11, -.8], [-12, 1.6]], 'scar', .5, { on: true });
      P.dot(-6.2, -1.5, e, .8); P.dot(-5.4, -1.5, e, .98);
    } else {
      P.stamp(['.kkk', 'kabk', 'kakk', '.k..'].slice(0, 3), -7.8, -3.4, { k: ['ink', .1], a: [e, .5], b: [e, .95] });
      P.path([[-8.4, -2.6], [-3.4, -4.4]], B.dark, .08);
    }
    if (p.glare) P.dot(-6.2, -2, e, .99);
  }

  /* tout ce que le Vieux Balafré a gardé de ses vainqueurs malheureux */
  function wounds(P, at, p) {
    P.use(null);
    const slash = (x, y, dx, dy, w) => { // entaille large au milieu, bord sombre, cœur clair
      const L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, up = [], lo = [];
      for (let i = 0; i <= 4; i++) { const t = i / 4, h = Math.sin(t * PI) * w, c = Math.sin(t * PI) * 1.4; up.push(at(x + dx * t + nx * (c + h), y + dy * t + ny * (c + h))); lo.unshift(at(x + dx * t + nx * (c - h), y + dy * t + ny * (c - h))); }
      P.begin().poly(up.concat(lo), { bevel: .8 }).commit('scar', { edge: 1, bias: -.26 }); P.line(...at(x + dx * .3 + nx * 1.2, y + dy * .3 + ny * 1.2), ...at(x + dx * .62 + nx * 1.3, y + dy * .62 + ny * 1.3), 'scar', .62);
    };
    slash(-4.4, -29.6, 6.4, 12.6, .52); slash(-.8, -30.6, 6.2, 11.6, .5); slash(2.8, -29.4, 5, 9, .42);
    slash(12.8, -25.6, 3.4, 7.6, .4);
    const k = p.stick || 0, S = at(-.6, -33.4);
    P.use(xf(S[0], S[1], -1.12 + k * .05)); // épée brisée
    P.begin().poly([[-3, -1.3], [9, -1.3], [9, 0], [-3, 0]], { flat: [-.25, -.62] }).commit('iron'); P.begin().poly([[-3, 0], [9, 0], [9, 1.3], [-3, 1.3]], { flat: [.2, .75] }).commit('rust', { edge: 0 });
    P.begin().poly([[8.4, -3.6], [10, -3.2], [10, 3.2], [8.4, 3.6]], { bevel: .9 }).commit('gold', { bias: -.16 }); P.begin().limb(10, 0, .9, 13.6, 0, .9).commit('leather'); P.begin().ball(14.4, 0, 1.2).commit('gold', { bias: -.16 });
    P.use(null); P.begin().lock(S[0] - 3.4, S[1] + 2, 5.6, -2.4, 3.4, -.6).commit('chardark', { edge: 1, bias: .06 });
    for (const [x, y, a, l] of [[7.4, -29.4, -.95, 10], [11.4, -28.4, -.55, 8.6]]) { // flèches
      const s = at(x, y); P.use(xf(s[0], s[1], a + k * .06)).begin().limb(-2, 0, .5, l + 1, 0, .5).commit('wood', { bias: .2 });
      P.begin().poly([[l - 3.4, -.5], [l - 1.4, -2], [l + 2, -2], [l + .6, -.5]], { bevel: .6 }).commit('ashlight', { bias: -.12 }); P.begin().poly([[l - 3.4, .5], [l - 1.4, 2], [l + 2, 2], [l + .6, .5]], { bevel: .6 }).commit('scarf', { bias: -.12 });
    }
    P.use(null);
  }

  const STAND = { x: 0, y: 0, pitch: 0, neck: .16, head: .04, jaw: .5, ear: .2, hackle: .35, fN: [-8.6, 0], fF: [-16.6, -.6], bN: [14.6, 0], bF: [6.6, -.6], tail: { ang: .5, bend: .3, amp: .35, ph: 0 } };

  /* ---------- loups ---------- */
  const ST = STAND, tail = (a, o) => Object.assign({ ang: .5, bend: .3, amp: .34, ph: a }, o);
  const WOLFCLIPS = {
    repos: { n: 18, fps: 11, loop: true, pose(t) { const a = t * TAU, b = Math.sin(a); return Object.assign({}, ST, { y: .3 + .5 * b, neck: ST.neck + .05 * Math.sin(a - .8), head: ST.head + .04 * Math.sin(a - 1.2), jaw: .52 + .1 * Math.sin(a * 2), ear: t > .4 && t < .5 ? .55 : .2, tail: tail(a), hackle: .35 + .1 * b }); } },
    course: { n: 10, fps: 18, loop: true, pose(t) {
      const a = t * TAU, f = (c, p, l, h) => [c - Math.cos(p) * l, -Math.max(0, Math.sin(p)) * h]; return Object.assign({}, ST, { y: -1 - Math.sin(a * 1 + .6) * 2.2, pitch: Math.sin(a) * .1, neck: .26 + Math.sin(a) * .08, head: -.02, jaw: .6, ear: .7, hackle: .5, fN: f(-11, a, 12, 8), fF: f(-14, a + .7, 12, 8), bN: f(13, a + PI + .5, 12, 7), bF: f(10, a + PI + 1.1, 12, 7), tail: tail(a, { ang: .1, amp: .3 }) });
    } },
    attaque: { n: 26, fps: 30, hit: .44, next: 'repos', pose(t) {
      return Object.assign({}, ST, {
        x: K(t, [[0, 0], [.3, 5, 'o'], [.44, -4, 'i2'], [.6, -3], [1, 0]]), y: K(t, [[0, .3], [.3, 4.6, 'o'], [.38, -7, 'o'], [.46, -4], [.56, 1.4, 'i2'], [.7, .6], [1, .3]]), pitch: K(t, [[0, 0], [.3, -.05, 'o'], [.39, .26, 'o'], [.5, .02], [.58, -.06], [1, 0]]),
        neck: K(t, [[0, ST.neck], [.3, -.02, 'o'], [.4, .3, 'o'], [.5, .02, 'i2'], [.62, .06], [1, ST.neck]]), head: K(t, [[0, ST.head], [.3, .16], [.4, .22, 'o'], [.48, -.2, 'i2'], [.6, -.1], [1, ST.head]]), jaw: K(t, [[0, .5], [.26, .3], [.38, 1.15, 'o'], [.44, 1.1], [.48, .1, 'i2'], [.6, .2], [1, .5]]), ear: K(t, [[0, .2], [.28, .9, 'o'], [.6, .8], [1, .2]]), hackle: K(t, [[0, .35], [.3, 1, 'o'], [.6, .8], [1, .35]]),
        fN: K(t, [[0, ST.fN], [.3, [-7, 0], 'o'], [.4, [-24, -13], 'o'], [.48, [-23, -9]], [.56, [-15, 0], 'i2'], [.74, [-15, 0]], [.88, [-11, -2]], [1, ST.fN]]), fF: K(t, [[0, ST.fF], [.3, [-15, -.6]], [.4, [-28, -11], 'o'], [.48, [-27, -7]], [.57, [-21, -.6], 'i2'], [.74, [-21, -.6]], [.88, [-18, -2]], [1, ST.fF]]),
        bN: K(t, [[0, ST.bN], [.3, [13, 0]], [.4, [24, -5], 'o'], [.48, [22, -5]], [.58, [12, 0], 'i2'], [1, ST.bN]]), bF: K(t, [[0, ST.bF], [.3, [6, -.6]], [.4, [18, -4], 'o'], [.48, [16, -5]], [.58, [4, -.6], 'i2'], [1, ST.bF]]), tail: tail(t * TAU, { ang: K(t, [[0, .5], [.3, .1, 'o'], [.42, .7], [.58, -.2], [1, .5]]) }), glare: t > .1 && t < .45,
      });
    } },
    touche: { n: 10, fps: 24, next: 'repos', pose(t) { return Object.assign({}, ST, { x: K(t, [[0, 0], [.2, 5, 'o'], [.5, 4], [1, 0]]), y: K(t, [[0, .3], [.22, 1.6, 'o'], [1, .3]]), pitch: K(t, [[0, 0], [.2, .1, 'o'], [1, 0]]), neck: K(t, [[0, ST.neck], [.2, .74, 'o'], [.5, .5], [1, ST.neck]]), head: K(t, [[0, ST.head], [.2, .5, 'o'], [.6, .2], [1, ST.head]]), jaw: K(t, [[0, .5], [.16, 1, 'o'], [.6, .7], [1, .5]]), ear: K(t, [[0, .2], [.16, 1.1, 'o'], [.7, .9], [1, .2]]), fN: K(t, [[0, ST.fN], [.2, [-11, -4], 'o'], [.5, [-8, 0]], [1, ST.fN]]), eye: t < .55 ? 'shut' : '', tail: tail(t * TAU, { ang: K(t, [[0, .5], [.2, 1, 'o'], [1, .5]]) }) }); } },
    mort: { n: 16, fps: 18, hold: true, pose(t) { return Object.assign({}, ST, { x: K(t, [[0, 0], [.3, 6, 'o'], [1, 7]]), y: K(t, [[0, .3], [.2, -2, 'o'], [.62, 12, 'i2'], [.72, 10.6, 'o'], [.84, 12]]), pitch: K(t, [[0, 0], [.2, .16, 'o'], [.62, -.1, 'i2'], [1, -.06]]), neck: K(t, [[0, ST.neck], [.2, .8, 'o'], [.66, -.32, 'i2'], [1, -.3]]), head: K(t, [[0, ST.head], [.2, .5, 'o'], [.66, -.12, 'i2'], [1, -.08]]), jaw: K(t, [[0, .6], [.2, 1, 'o'], [.7, .3], [1, .25]]), ear: 1.2, hackle: 0, fN: K(t, [[0, ST.fN], [.6, [-17, 0]], [1, [-18, 0]]]), fF: K(t, [[0, ST.fF], [.6, [-22, -.6]], [1, [-22, -.6]]]), bN: K(t, [[0, ST.bN], [.6, [19, 0]], [1, [19, 0]]]), bF: K(t, [[0, ST.bF], [.6, [10, -.6]], [1, [10, -.6]]]), eye: t > .16 ? 'shut' : '', tail: tail(t * 3, { ang: K(t, [[0, .5], [.6, .9], [1, .7]]), amp: .2 }) }); } },
  };
  const B0 = Object.assign({}, ST, { neck: .02, head: -.02, jaw: .56, hackle: .6, fN: [-8.4, 0], fF: [-17, -.6], bN: [14, 0], bF: [5.6, -.6], tail: { ang: .72, bend: .1, amp: .3, ph: 0 } });
  const BOSSCLIPS = {
    repos: { n: 20, fps: 9, loop: true, pose(t) { const a = t * TAU, b = Math.sin(a); return Object.assign({}, B0, { y: .4 + .55 * b, pitch: .008 * b, neck: B0.neck + .04 * Math.sin(a - .9), head: B0.head + .035 * Math.sin(a - 1.3), jaw: .54 + .13 * Math.sin(a - .4), ear: t > .3 && t < .42 ? .5 : .16, hackle: .6 + .16 * b, tail: tail(a, { ang: .72, bend: .1, amp: .26 }), stick: b }); } },
    marche: { n: 18, fps: 11, loop: true, pose(t) {
      const a = t * TAU, f = (c, p) => { const q = ((p / TAU) % 1 + 1) % 1; return q < .64 ? [c - 5 + q / .64 * 10, 0] : [c + 5 - (q - .64) / .36 * 10, -Math.sin((q - .64) / .36 * PI) * 4.4]; };
      return Object.assign({}, B0, { y: .6 + Math.sin(a * 2) * .7, pitch: Math.sin(a * 2 + .6) * .016, neck: B0.neck + .06 * Math.sin(a * 2 - .8), head: B0.head - .03 * Math.sin(a * 2), jaw: .42, hackle: .7, fN: f(-10, a), fF: f(-15.6, a + PI), bN: f(13, a + PI * .5), bF: f(8, a + PI * 1.5), tail: tail(a, { ang: .72, bend: .1, amp: .2 }), stick: Math.sin(a * 2), glare: true });
    } },
    rugit: { n: 34, fps: 14, next: 'repos', pose(t) {
      const sh = t > .34 && t < .8 ? Math.sin(t * 160) * .022 : 0; return Object.assign({}, B0, { x: K(t, [[0, 0], [.24, 2.4], [.36, -1.6, 'o'], [.8, -1.4], [1, 0]]), y: K(t, [[0, .4], [.24, 2.8], [.36, -1, 'o'], [.8, -.8], [1, .4]]), pitch: K(t, [[0, 0], [.24, -.04], [.36, .1, 'o'], [.8, .09], [1, 0]]) + sh * .3, neck: K(t, [[0, B0.neck], [.24, -.22], [.38, .5, 'o'], [.8, .46], [1, B0.neck]]) + sh, head: K(t, [[0, B0.head], [.24, -.1], [.38, .44, 'o'], [.8, .4], [1, B0.head]]) + sh, jaw: K(t, [[0, .55], [.24, .2], [.36, 1.25, 'o'], [.8, 1.2], [.92, .5], [1, .55]]), ear: K(t, [[0, .16], [.3, .9], [.8, .9], [1, .16]]), hackle: K(t, [[0, .6], [.24, .4], [.38, 1.5, 'o'], [.8, 1.4], [1, .6]]), tail: tail(t * TAU * 2, { ang: K(t, [[0, .72], [.38, -.1, 'o'], [.8, 0], [1, .72]]), bend: .1, amp: .3 }), stick: sh * 40, glare: t > .3 });
    } },
    attaque: { n: 36, fps: 30, hit: .52, next: 'repos', pose(t) {
      return Object.assign({}, B0, {
        x: K(t, [[0, 0], [.18, 3, 'o'], [.36, 4], [.5, -7, 'i2'], [.72, -6], [1, 0]]), y: K(t, [[0, .4], [.16, 3.2, 'o'], [.36, -3.4, 'o'], [.42, -3.8], [.52, 3.6, 'i'], [.6, 2.4, 'o'], [.74, 2], [1, .4]]), pitch: K(t, [[0, 0], [.16, -.05, 'o'], [.36, .46, 'o'], [.43, .5], [.52, -.06, 'i'], [.74, -.04], [1, 0]]),
        neck: K(t, [[0, B0.neck], [.16, -.12], [.36, .2, 'o'], [.43, .24], [.53, -.16, 'i'], [.74, -.12], [1, B0.neck]]), head: K(t, [[0, B0.head], [.36, .02], [.43, .06], [.54, -.12, 'i'], [.74, -.06], [1, B0.head]]), jaw: K(t, [[0, .55], [.3, 1.1, 'o'], [.46, 1.2], [.54, .5], [.62, .9], [1, .55]]), ear: K(t, [[0, .16], [.3, .9], [.7, .8], [1, .16]]), hackle: K(t, [[0, .6], [.36, 1.4, 'o'], [.6, 1.2], [1, .6]]),
        fN: K(t, [[0, B0.fN], [.16, [-7, 0]], [.36, [-19, -25], 'o'], [.43, [-20, -27]], [.52, [-23, 0], 'i'], [.76, [-23, 0]], [.88, [-15, -3]], [1, B0.fN]]), fF: K(t, [[0, B0.fF], [.16, [-15, -.6]], [.36, [-26, -20], 'o'], [.43, [-27, -22]], [.53, [-30, -.6], 'i'], [.76, [-30, -.6]], [.88, [-22, -3]], [1, B0.fF]]),
        bN: K(t, [[0, B0.bN], [.36, [12, 0]], [1, B0.bN]]), bF: K(t, [[0, B0.bF], [.36, [4, -.6]], [1, B0.bF]]), tail: tail(t * TAU, { ang: K(t, [[0, .72], [.36, .5], [.54, .1, 'i'], [1, .72]]), bend: .1 }), stick: K(t, [[0, 0], [.36, 1], [.54, -3, 'i'], [.7, 1.4], [1, 0]]), glare: t > .1 && t < .6,
      });
    } },
    touche: { n: 9, fps: 24, next: 'repos', pose(t) { return Object.assign({}, B0, { x: K(t, [[0, 0], [.2, 2.4, 'o'], [1, 0]]), y: .6, pitch: K(t, [[0, 0], [.2, .03, 'o'], [1, 0]]), neck: K(t, [[0, B0.neck], [.2, .3, 'o'], [1, B0.neck]]), head: K(t, [[0, B0.head], [.2, .24, 'o'], [1, B0.head]]), jaw: K(t, [[0, .5], [.2, .9, 'o'], [1, .55]]), ear: .9, eye: t < .4 ? 'shut' : '', hackle: 1, tail: tail(t * TAU, { ang: .72, bend: .1 }), stick: K(t, [[0, 0], [.2, 2, 'o'], [.5, -1.4], [1, 0]]) }); } },
    mort: { n: 26, fps: 14, hold: true, pose(t) { return Object.assign({}, B0, { x: K(t, [[0, 0], [.3, 3, 'o'], [1, 4]]), y: K(t, [[0, .4], [.24, -2.6, 'o'], [.42, 3, 'i2'], [.5, 2.2], [.74, 11.4, 'i2'], [.8, 10.4, 'o'], [.88, 11.2]]), pitch: K(t, [[0, 0], [.24, .2, 'o'], [.42, .02, 'i2'], [.74, -.08, 'i2'], [1, -.05]]), neck: K(t, [[0, B0.neck], [.24, .64, 'o'], [.44, .1], [.78, -.34, 'i2'], [1, -.32]]), head: K(t, [[0, B0.head], [.24, .5, 'o'], [.44, .1], [.78, -.06, 'i2'], [1, -.02]]), jaw: K(t, [[0, .6], [.22, 1.25, 'o'], [.5, .8], [.8, .3], [1, .24]]), ear: 1.1, hackle: K(t, [[0, .8], [.7, 0]]), fN: K(t, [[0, B0.fN], [.4, [-9, 0]], [.76, [-20, 0]], [1, [-21, 0]]]), fF: K(t, [[0, B0.fF], [.4, [-17, -.6]], [.76, [-27, -.6]], [1, [-27, -.6]]]), bN: K(t, [[0, B0.bN], [.76, [20, 0]], [1, [20, 0]]]), bF: K(t, [[0, B0.bF], [.76, [10, -.6]], [1, [10, -.6]]]), eye: t > .5 ? 'shut' : '', tail: tail(t * 3, { ang: K(t, [[0, .72], [.7, .94], [1, .8]]), amp: .16, bend: 0 }), stick: K(t, [[0, 0], [.24, 2], [.74, -2, 'i2'], [.8, 2], [1, 0]]) }); } },
  };

  /* le grand coup, coupé en morceaux : il se dresse (leve), menace (tenu, en boucle), retombe (frappe). La rupture : il
     s'affaisse (rompt), halète (aterre, en boucle), se relève (releve) */
  const A = BOSSCLIPS.attaque, D = BOSSCLIPS.mort, souffle = (p, t, k) => Object.assign({}, p, { y: (p.y || 0) + Math.sin(t * TAU) * k });
  Object.assign(BOSSCLIPS, {
    leve: { n: 14, fps: 18, next: 'tenu', pose: (t) => A.pose(t * .42) },
    tenu: { n: 6, fps: 14, loop: true, pose: (t) => { const p = A.pose(.42); return Object.assign({}, p, { x: (p.x || 0) + (t < .5 ? .5 : -.5), y: (p.y || 0) + Math.sin(t * TAU) * .7 }); } },
    frappe: { n: 21, fps: 30, hit: .17, next: 'repos', pose: (t) => A.pose(.42 + t * .58) },
    rompt: { n: 12, fps: 18, next: 'aterre', pose: (t) => D.pose(t * .5) },
    aterre: { n: 12, fps: 10, loop: true, pose: (t) => souffle(D.pose(.5), t, .8) },
    releve: { n: 10, fps: 18, next: 'repos', pose: (t) => D.pose(.5 * (1 - t)) },
  });

  ACTORS.loup = { clips: WOLFCLIPS, pen: [132, 92, 70, 82], light: [-.5, -.7, .55], rim: [1, -1], draw: (P, p) => wolf(P, p, 'loup'),
    fight: { front: 25, hit: [20, 25], reach: 42, shadow: [66, 9, 2], chips: ['#747c94', '#32364e'] } };
  ACTORS.balafre = { clips: BOSSCLIPS, pen: [216, 178, 104, 160], light: [-.5, -.7, .55], rim: [1, -1], draw: (P, p) => wolf(P, p, 'balafre'),
    fight: { front: 56, hit: [44, 44], reach: 78, shadow: [118, 12, 6], chips: ['#54475a', '#21192b'], cri: [-58, -66] } };

  /* ---------- la Souche-qui-marche : un arbre mort qu'un champignon fait marcher. On l'a presque abattue ; la hache est restée ---------- */
  RIG.mat('soucheEcorce', '#120a18', ['#1d1526', '#352836', '#544044', '#7a5c50', '#a88866', '#dcc294'], { amb: .08, dif: .72 });
  RIG.mat('soucheCoeur', '#3a1c20', ['#6b3c30', '#a56c42', '#dba35e', '#f7d593', '#fff6d2'], { amb: .2, dif: .62 });
  RIG.mat('soucheMousse', '#0c1c1a', ['#173029', '#2a5038', '#4d7c40', '#86aa50', '#c8d878'], { amb: .22, dif: .58 });
  const EC = 'soucheEcorce', CO = 'soucheCoeur', MO = 'soucheMousse', LU = 'g3';

  /* une racine : elle sort à plat du tronc, plonge, puis court sur le sol en s'affinant */
  function racine(P, h, f, r, b, s) {
    const dx = f[0] - h[0], y = f[1], c = spline([h, [h[0] + dx * .42, lerp(h[1], y, .06) - 1.4 * r], [h[0] + dx * .86, lerp(h[1], y, .52)], [f[0] + s * 1.4, y - 1.4], [f[0] + s * 5.4 * r, y - .7 + (y < -1 ? 1.4 : 0)], [f[0] + s * 8.6 * r, y - 1.4 - (f[2] || 0)]], false, 2), n = c.length - 1, q = (t) => r * (4.2 * (1 - t) ** .8 + .7 + .9 * Math.exp(-(((t - .52) / .1) ** 2))); // un nœud au genou
    P.begin(1.2); for (let i = 0; i < n; i++) P.limb(c[i][0], c[i][1], q(i / n), c[i + 1][0], c[i + 1][1], q((i + 1) / n)); P.commit(EC, { bias: b, shadow: [0, 1, .2] });
    P.path(c.slice(1, n - 1).map((v, i) => [v[0] - .4 * s, v[1] + (i & 1 ? .8 : .2)]), null, -.26); P.path(c.slice(1, n - 3).map((v, i) => [v[0] + s * (1.8 - i * .14) * r, v[1] - .6]), null, .1); // fibres
    { const k = c[n >> 1]; P.dot(k[0], k[1], EC, .02); P.dot(k[0] + s, k[1] - 1, EC, .5 + b); }
    const m = c[n - 4], e = c[n - 2]; P.line(m[0] - s, m[1] + 1, m[0] - s * 1.4, Math.min(0, m[1] + 4), EC, .22 + b * .4); P.line(e[0], e[1], e[0] + s * 2.6, e[1] - 2.4, EC, .3 + b * .5);
  }
  function chapeau(P, x, y, w, g) { // champignon luisant : pied, chapeau, points de lumière
    P.begin().limb(x, y, .8, x + w * .06, y - w * .55, .7).commit(LU, { glow: .04, edge: 1 });
    P.begin().poly(spline([[x - w * .62, y - w * .5], [x - w * .34, y - w * .96], [x + w * .1, y - w * 1.1], [x + w * .5, y - w * .84], [x + w * .66, y - w * .44], [x, y - w * .34]], true, 3), { bevel: 1 }).commit(LU, { glow: .26 * g + .02, edge: 1 });
    P.path([[x - w * .5, y - w * .44], [x, y - w * .32], [x + w * .5, y - w * .4]], LU, .06); P.path([[x - w * .24, y - w * .84], [x + w * .1, y - w * .94]], LU, .62 * g); if (w > 5) P.dot(x + w * .26, y - w * .62, LU, .8 * g);
  }

  function souche(P, p) {
    const T = xf(p.x, -10 + p.y, p.lean), at = (x, y) => ap(T, x, y), g = p.glow, J = p.jaw, m = p.mou, tr0 = [[-22, 9], [-10, 15], [6, 15], [21, 9], [-15, 12], [15, 13]];
    const R = p.R.map((f, i) => { const q = at(...tr0[i]); return [lerp(f[0], q[0], m), Math.min(0, lerp(f[1], q[1], m)), f[2] + 3 * m]; }); // m : les racines lâchent le sol et suivent le tronc
    racine(P, at(-6, -2), R[4], .78, -.22, -1); racine(P, at(7, -2), R[5], .78, -.22, 1);
    // petit bras du fond : une branche cassée, trois rameaux
    { const s = at(-9, -27), h = p.hF, k = ik(s[0], s[1], h[0], h[1], 10, 11, 1), a = Math.atan2(k.ey - k.y, k.ex - k.x), q = p.doigts;
      P.begin(1).limb(s[0], s[1], 3.4, k.x, k.y, 2.3).limb(k.x, k.y, 2.3, k.ex, k.ey, 1.6).commit(EC, { bias: -.1 }); P.begin().lock(k.x, k.y, -2, -6, 2.6, .5).commit(EC, { bias: -.1, edge: 1 });
      for (const [d, l] of [[-.9 - q, 7], [-.1, 9], [.8 + q, 6.4]]) P.begin().lock(k.ex, k.ey, Math.cos(a + d) * l, Math.sin(a + d) * l, 2.6, .9).commit(EC, { bias: -.06, edge: 1 }); }

    P.use(T);
    // éclats dressés : là où l'arbre a cédé
    for (const [x, w, y, X, b] of [[0, 4, -45, -1.4, -.12], [12, 4, -44.6, 14, -.06], [3.6, 5, -51, 4.6, .02], [8.6, 5, -47.6, 10, .1]]) { P.begin().poly([[x - w / 2, -36], [X - .5, y], [X + .5, y + .4], [x + w / 2, -36]], { bevel: 1.5 }).commit(CO, { bias: b - .12, edge: 1 }); P.line(x + .6, -38, X + .2, y + 3, CO, .2); }
    // le tronc, noueux, évasé vers les racines
    P.begin().poly(spline([[-17, 5], [-13, -4], [-11.6, -10], [-13.4, -15], [-11.8, -20], [-14, -26], [-13.6, -32], [-12.4, -38], [0, -36], [12.8, -39], [14, -31], [11.6, -22], [13.4, -12], [12.6, -5], [18, 4], [0, 6]], true, 2), { bevel: 7.4, curve: .74 });
    const tr = P.commit(EC, { shadow: [0, 2, .26] });
    // écorce : longues plaques qui se décollent, fentes d'ombre à leur gauche
    for (const [x, y, dx, dy, w, b] of [[11, -37, 2.4, 13, 5, -.1], [7, -36, .6, 17, 5, .02], [-12, -36, -2.4, 8, 4.4, .06], [12, -22, 1.6, 12, 5, -.12], [8, -18, 1, 14, 5, -.04], [-12.4, -10, -2.4, 11, 4.6, .06], [3.6, -4, .2, 8, 4, 0], [12, -9, 5, 12, 5, -.1], [-5, -3, -1.6, 8, 4, .04]]) { P.begin().lock(x, y, dx, dy, w, .6).commit(EC, { edge: 1, bias: b }); P.line(x + dx * .1, y + dy * .16, x + dx * .6, y + dy * .62, null, -.16); }
    P.path([[-6, -35.6], [-7, -31.6]], null, -.24); P.path([[-1, -35.6], [-.6, -32]], null, -.24); P.path([[3, -35.4], [2.4, -32]], null, -.2);
    // la coupe et ses cernes
    P.begin().poly(spline([[-12.8, -38], [-7, -40.8], [1, -41.6], [9, -40.8], [13, -39], [6, -35.8], [-5, -35.4]], true, 3), { flat: [-.2, -.5] }).commit(CO, { edge: 1, bias: .02 });
    P.path(spline([[-8.8, -38], [-3, -39.8], [4, -39.8], [9.4, -38.6], [4, -36.8], [-4, -36.6]], true, 2), CO, .4); P.path([[-3.6, -38.2], [1, -38.8], [4.6, -38.2]], CO, .28);
    // gueule : une déchirure de travers, dents d'échardes, la lueur du champignon au fond
    { const h = [[-13, -12.4], [-8.4, -14.4], [-3.4, -13], [2, -14.6], [8, -10.6]], b = [[5.4, -8 + J * 1.4], [.8, -8.4 + J * 5], [-5, -7.6 + J * 6.4], [-11.4, -8 + J * 3.4]];
      P.begin().poly(h.concat(b), { bevel: 0 }).commit('ink', { edge: 1, bias: -.4 });
      P.begin().poly([[-9, -9.6 + J * 3], [-4, -10.4 + J * 3.4], [3, -10 + J * 2.6], [.4, -8.8 + J * 4.6], [-5, -8.2 + J * 5.8]], { bevel: 0 }).commit(LU, { edge: 0, glow: .1 * g + .1 * J * g });
      for (const [x, y, l, w] of [[-10.6, -13, 4, 1.4], [-5.6, -13.6, 5, 1.8], [-.6, -13.6, 4, 1.4], [4, -13, 3, 1.3]]) P.begin().poly([[x - w, y], [x + w, y], [x - .3, y + l]], { bevel: .6 }).commit(CO, { edge: 0, bias: .08 });
      for (const [x, y] of [[-8.2, -7.6 + J * 4.6], [-3, -7.4 + J * 6], [2, -8 + J * 4.4]]) P.begin().poly([[x - 1.5, y + .6], [x + 1.5, y + .6], [x + .3, y - 3.2]], { bevel: .6 }).commit(CO, { edge: 0, bias: -.08 }); }
    // yeux creux, la braise verte au fond
    P.begin().poly([[-13, -28], [-7, -26.4], [-6, -22.4], [-9, -20.4], [-12.6, -22]], { bevel: 0 }).commit('ink', { edge: 1, bias: -.4 }); P.begin().poly([[-2.6, -25.6], [5, -29], [6.4, -24.6], [3, -20.6], [-1.6, -21]], { bevel: 0 }).commit('ink', { edge: 1, bias: -.4 });
    if (g > .15) { const k = (v) => [LU, v * g]; P.stamp(['.aa', 'bcb', '.ba'], -12, -26, { a: k(.3), b: k(.6), c: k(.98) }); P.stamp(['.aa.', 'abcb', '.ba.'], -.6, -25, { a: k(.25), b: k(.6), c: k(.98) }); }
    P.path([[-9.4, -19.6], [-9.8, -17]], LU, .12 * g + .02); P.path([[2, -19.6], [2.4, -16.4]], LU, .12 * g + .02); // sève qui coule des yeux
    // nez : un moignon de branche
    P.begin(.6).limb(-4.4, -22.6, 2.8, -14, -18.4, 1.9).commit(EC, { bias: .1, shadow: [0, 1, .26] }); P.line(-6, -23, -12, -20.6, null, .14); P.begin().ball(-14.6, -18.1, 1.5, 2, .3).commit(CO, { edge: 1, bias: .06 });
    // arcade : un seul bourrelet têtu
    P.begin().poly(spline([[-16, -33], [-10, -34], [-4.6, -29], [0, -30.4], [7, -34.8], [9, -31.4], [3.4, -27.8], [-3.6, -25], [-9.4, -29.6], [-15.8, -30]], true, 2), { bevel: 2 }).commit(EC, { bias: .12, shadow: [0, 1, .3] });
    P.use(null);
    // la hache, mordue dans la coupe : le fer dépasse, le manche part vers l'arrière
    { const [x, y] = at(6.4, -40.6); P.use(xf(x, y, p.lean - .62 + p.hache));
      P.begin().limb(-1, 0, 1.3, 19, 0, 1.1).commit('wood', { bias: .16 }); P.begin().ball(19.6, .3, 1.9, 1.7).commit('wood', { bias: .24 }); P.begin().limb(14, -.2, 1.6, 16.4, -.2, 1.6).commit('scarf', { edge: 1 });
      P.begin().poly([[-3, -4.6], [3, -4.6], [2.4, -1], [5.4, 4.6], [-6, 4.6], [-2.6, -1]], { bevel: 1.5 }).commit('m1'); P.line(-2, -3.6, 2, -3.6, 'rust', .5); P.use(null); }
    // racines de devant
    racine(P, at(9, -3), R[3], .92, -.08, 1); racine(P, at(-9, -3), R[0], .98, .03, -1); racine(P, at(4.4, -1), R[2], .86, .02, 1); racine(P, at(-3.4, -1), R[1], .92, .06, -1);
    // le grand bras : une maîtresse branche qui finit en massue
    { const s = at(10.6, -28), h = p.hN, k = ik(s[0], s[1], h[0], h[1], 19, 20, p.coude), a = Math.atan2(k.ey - k.y, k.ex - k.x), b = Math.atan2(k.y - s[1], k.x - s[0]), c = Math.cos(a), q = Math.sin(a), W = (u, v) => [k.ex + u * c - v * q, k.ey + u * q + v * c];
      for (const [u, v, d, l, w] of [[2, -4, -1.1, 6, 3.6], [6, -2, -.4, 6.4, 3.8], [6, 2, .4, 6.4, 3.6], [1, 4, 1.2, 6, 3.4]]) { const o = W(u, v); P.begin().lock(o[0], o[1], Math.cos(a + d) * l, Math.sin(a + d) * l, w, .8).commit(EC, { bias: .06 }); }
      P.begin().lock(k.x, k.y, Math.cos(b - .3) * 9, Math.sin(b - .3) * 9, 4, .6).commit(EC, { bias: .04 });
      P.begin(1.6).limb(s[0], s[1], 5.6, k.x, k.y, 3.8).limb(k.x, k.y, 3.8, ...W(-5, 0), 3.2).limb(...W(-5, 0), 3.2, ...W(1, 0), 6).ball(...W(2.6, 0), 6.4, 6).commit(EC, { shadow: [-1, 1, .26], bias: .04 });
      const S = (u, v) => [lerp(s[0], k.x, u) - Math.sin(b) * v, lerp(s[1], k.y, u) + Math.cos(b) * v]; for (const v of [-1.4, 1.6]) { P.path([S(.05, v), S(.5, v + .6), S(.95, v)], null, -.22); P.path([W(-12, v * .8), W(-6, v * .6), W(0, v * 1.4), W(6, v)], null, -.22); } P.path([S(.1, -.4), S(.9, -.4)], null, .1); P.path([W(-11, -.2), W(3, -.2)], null, .12);
      const o = P.order; P.begin().poly(spline([[s[0] - 6, s[1] - 7], [s[0] + 5, s[1] - 7], S(.7, -5), S(.5, -.4), S(.36, -1.8), S(.2, 1), S(0, -.6), [s[0] - 6, s[1]]], true, 2), { bevel: 0 }).commit(MO, { only: [o], tex: (x, y) => (RIG.hash2(x | 0, y | 0) - .5) * .2 });
      chapeau(P, s[0] + .6, s[1] - 4, 5.4, g); chapeau(P, ...S(.5, -3), 7.4, g); chapeau(P, ...S(.86, -3), 4.6, g); }
    const e = at(1.2, -24);
    return { eye: at(-9, -24), mouth: at(-11, -10), nose: at(-14, -18.6), chest: at(0, -18), light: [e[0], e[1], '#58ebc4', 18, .5 * g] };
  }

  const R0 = [[-17, 0, 0], [-5.4, .4, 0], [7.4, .4, 0], [18, 0, 0], [-11, -2, 0], [13, -2, 0]];
  const S0 = { x: 0, y: 0, lean: -.04, R: R0, hN: [25, -10], hF: [-24, -42], jaw: .1, glow: 1, mou: 0, doigts: 0, hache: 0, coude: -1 }, HF = S0.hF, HN = S0.hN;
  const clip = (n, fps, o, pose) => Object.assign({ n, fps, pose: (t) => Object.assign({}, S0, pose(t)) }, o);
  const pas = (t, d) => R0.map((f, i) => { const q = ((t + [0, .5, 0, .5, .5, 0][i]) % 1 + 1) % 1, a = q < .6 ? [6 - q / .6 * 12, 0, 0] : [-6 + (q - .6) / .4 * 12, -Math.sin((q - .6) / .4 * PI) * 6.4, Math.sin((q - .6) / .4 * PI) * 3]; return [f[0] - a[0] * d, f[1] + a[1], a[2]]; });
  ACTORS.souche = {
    pen: [170, 130, 90, 112], light: [-.5, -.7, .55], rim: [1, -1], draw: souche,
    fight: { front: 24, hit: [14, 30], reach: 40, shadow: [60, 9, 1], chips: ['#a88866', '#544044'] },
    clips: {
      repos: clip(18, 11, { loop: true }, (t) => { const a = t * TAU, b = Math.sin(a); return { y: .5 + .6 * b, lean: -.04 + .025 * Math.sin(a - .5), hN: [HN[0] + Math.sin(a - 1), HN[1] + 1.2 * Math.sin(a - 1.2)], hF: [HF[0] - .6 * b, HF[1] + 1.8 * Math.sin(a - .9)], doigts: .2 * Math.sin(a * 2), jaw: .2 + .16 * Math.sin(a - .4), glow: .88 + .12 * Math.sin(a - .8) }; }),
      course: clip(14, 18, { loop: true }, (t) => { const a = t * TAU; return { R: pas(t, 1), x: -1 + Math.sin(a * 2) * .8, y: .2 - 1.6 * Math.abs(Math.sin(a + .5)), lean: -.12 + .11 * Math.sin(a), hN: [HN[0] - 2 + 7 * Math.sin(a - .7), HN[1] - 1 - 2 * Math.cos(a - .7)], hF: [HF[0] - 2, HF[1] - 3 + 4 * Math.sin(a - .9)], doigts: .3, jaw: .4, hache: .06 * Math.sin(a * 2 - 1) }; }),
      attaque: clip(24, 30, { hit: .4, next: 'repos' }, (t) => ({
        x: K(t, [[0, 0], [.26, 6, 'o'], [.4, -9, 'i2'], [.62, -8], [1, 0]]), y: K(t, [[0, .5], [.26, -1, 'o'], [.4, 3.6, 'i2'], [.5, 1.6, 'o'], [1, .5]]), lean: K(t, [[0, -.04], [.26, .26, 'o'], [.4, -.42, 'i2'], [.5, -.34, 'o'], [.64, -.36], [1, -.04]]),
        hN: K(t, [[0, HN], [.13, [38, -34]], [.26, [24, -76], 'o'], [.33, [-12, -72], 'i2'], [.4, [-37, -6], 'l'], [.46, [-38, -8], 'o'], [.64, [-37, -6]], [.82, [6, -14]], [1, HN]]), coude: t < .33 || t > .8 ? -1 : -.4,
        hF: K(t, [[0, HF], [.26, [-14, -52], 'o'], [.42, [-32, -28], 'i2'], [.64, [-32, -28]], [1, HF]]), doigts: K(t, [[0, 0], [.26, .5], [.5, 0], [1, 0]]), jaw: K(t, [[0, .1], [.26, .9, 'o'], [.36, 1.3], [.46, .2, 'i2'], [1, .1]]), glow: K(t, [[0, 1], [.26, 1.2], [.6, 1], [1, 1]]), hache: K(t, [[0, 0], [.3, .1], [.42, -.16, 'i2'], [.52, .16], [.62, -.06], [.72, 0]]),
        R: K(t, [[0, 0], [.2, 1, 'o'], [.38, 0, 'i2']]) > 0 ? R0.map((f, i) => (i === 0 || i === 4 ? [f[0] + K(t, [[0, 0], [.22, 3], [.38, -5, 'i2']]), f[1] - K(t, [[0, 0], [.24, 9, 'o'], [.38, 0, 'i2']]), K(t, [[0, 0], [.24, 4], [.38, 0]])] : f)) : R0.map((f, i) => (i === 0 || i === 4 ? [f[0] + K(t, [[.38, -5], [.7, -5], [1, 0]]), f[1], 0] : f)),
      })),
      touche: clip(9, 24, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.22, 4, 'o'], [1, 0]]), y: K(t, [[0, .5], [.22, 1.6, 'o'], [1, .5]]), lean: K(t, [[0, -.04], [.22, .2, 'o'], [.6, .04], [1, -.04]]), hN: K(t, [[0, HN], [.3, [34, -18], 'o'], [1, HN]]), hF: K(t, [[0, HF], [.26, [-20, -52], 'o'], [1, HF]]), doigts: .5 * (1 - t), jaw: K(t, [[0, .1], [.2, 1, 'o'], [1, .1]]), glow: K(t, [[0, 1], [.16, .3, 'o'], [.6, .6], [1, 1]]), hache: K(t, [[0, 0], [.2, .24, 'o'], [.5, -.14], [.8, .06], [1, 0]]) })),
      mort: clip(16, 19, { hold: true }, (t) => ({
        x: K(t, [[0, 0], [.24, 5, 'o'], [.66, 14, 'i2'], [1, 15]]), y: K(t, [[0, .5], [.24, -1, 'o'], [.66, -2, 'i2'], [.76, -5, 'o'], [.88, -2, 'i2'], [1, -2]]), lean: K(t, [[0, -.04], [.24, .24, 'o'], [.36, .16], [.66, -1.46, 'i2'], [.76, -1.32, 'o'], [.88, -1.46, 'i2'], [1, -1.46]]), mou: K(t, [[0, 0], [.34, 0], [.66, 1, 'i2'], [1, 1]]),
        hN: K(t, [[0, HN], [.24, [36, -42], 'o'], [.4, [24, -66]], [.68, [-32, -8], 'i2'], [1, [-34, -6]]]), coude: t < .4 ? -1 : -.5, hF: K(t, [[0, HF], [.24, [-20, -56], 'o'], [.66, [-38, -14], 'i2'], [1, [-40, -5]]]), doigts: K(t, [[0, 0], [.3, .6], [1, -.2]]), jaw: K(t, [[0, .1], [.24, 1.2, 'o'], [.7, .5], [1, .2]]), glow: K(t, [[0, 1], [.2, 1.1], [.6, .6], [1, .06]]), hache: K(t, [[0, 0], [.24, .2, 'o'], [.68, -.2, 'i2'], [.78, .16], [.9, 0]]),
      })),
    },
  };
});
