/* icones-guilde.js : les icônes de la guilde, ajoutées à la table des signes (icones-signes.js) : mêmes verbes, mêmes règles.
   À partir de 16 pixels de dessin, sculptées dans une boîte de ±16 (I) ; à 12 et 8 pixels, posées à la main (POSE, en bas).
   nav-guilde guilde · mission-<les dix types> · membre equipe silhouette · porte registre · envie repos route rencontre · enigme indice · force vecu chez-lui chances */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { spline } = RIG, { I, POSE, outils: O } = RIG.SIGNES, { at, f, S, F, B, L, D, T, E, A, deux, R, branches, ech, COEUR } = O, PI = Math.PI, TAU = PI * 2, P = () => O.P, gd = () => O.gd;

  /* ---------- morceaux qui reviennent ---------- */
  const plis = (pas, force = .1) => (x) => { const u = Math.sin((x - O.n / 2) / O.k * pas + .8); return u > .55 ? force : u < -.5 ? -force * 1.3 : 0; };
  const MARTEAU = [[-8, -7.4], [3, -7.4], [8.4, -5], [8.4, -3.4], [3, -.6], [-8, -.6]];
  function gonfalon(x, y, s, m = 'hVert', haut = 0) { // la bannière de la guilde : verte, galon d'or, un marteau
    at(x, y, 0, s); f(m, [[-10, -12.4], [10, -12.4], [10, 14.4], [0, 8.8], [-10, 14.4]], { bevel: 1.4, bias: -.02, tex: plis(.62 / s) }); if (gd()) T([[-8.2, -10], [-8.2, 10.4], [0, 5.8], [8.2, 10.4], [8.2, -10]], 'gold', .55);
    L('wood', -12.6, -12.8, 1.6, 12.6, -12.8, 1.6, { bias: .24, shadow: [0, 1, .3] }); deux((d) => B('gold', d * 13.4, -12.8, 2, 2)); at(x + .2 * s, y - (1.4 + haut) * s, 0, s * (haut ? .72 : .8)); L('gold', 0, -3, 1.6, 0, 7.4, 1.6, { bias: .04 }); f('gold', MARTEAU, { bevel: 1.8, bias: .06 }); at();
  }
  function chope(x, y, s) { // du bois cerclé, de la mousse qui déborde
    at(x, y, 0, s); P().begin(.5).limb(6, -1.4, 1.9, 12, -.6, 1.9).limb(12, -.6, 1.9, 12, 6, 1.9).limb(12, 6, 1.9, 6, 8, 1.9).commit('hHale', { bias: .06 }); f('hHale', [[-8.6, -5], [8.6, -5], [7.6, 11], [-7.6, 11]], { bevel: 2.4, curve: .36, bias: .06 });
    for (const i of gd() ? [-3.8, 1, 5] : [0]) T([[i * 1.04, -2], [i, 9.4]], 'hHale', .22); f('iron', R(-8.6, 6.4, 17, 2.8), { bevel: .9, bias: .3, edge: 1 });
    P().begin(1).ball(-5.6, -6.4, 4).ball(.4, -7.8, 4.4).ball(6, -6.4, 3.8).ball(-6.2, -2.6, 2.4).limb(3.6, -4.6, 2, 3.6, -.8, 1.8).commit('fang', { shadow: [0, 1, .3], bias: -.04 }); at();
  }
  function roue(x, y, r, m = 'wood') { B(m, x, y, r, r, { bias: .04 }); P().begin().ball(x, y, r * .62).commit('ink', { edge: 0 }); T([[x - r * .7, y], [x + r * .7, y]], m, .6); T([[x, y - r * .7], [x, y + r * .7]], m, .6); if (gd()) for (const a of [PI / 4, PI * .75]) T([[x - Math.cos(a) * r * .6, y - Math.sin(a) * r * .6], [x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6]], m, .42); D(x, y, 'gold', .85); }
  const buste = (m, x, y, s, o = {}) => { at(x, y, 0, s); S(m, [[-9, 14], [-8.4, 7], [-4, 3.6], [4, 3.6], [8.4, 7], [9, 14]], Object.assign({ bevel: 2.6, curve: .3 }, o)); };
  const oeil = (x, y, h = 2.6) => { L('ink', x, y - h / 2, .9, x, y + h / 2, .9, { edge: 0 }); if (gd()) D(x - .5, y - h / 2, 'fang', .9); };

  /* ================= l'onglet et la guilde ================= */
  I['nav-guilde'] = () => { gonfalon(-3.6, -.4, .96, 'hVert', 1.8); chope(5.8, 7.8, .72); if (gd()) { E(14.6, -4, 'g5', .5); E(12.6, -8, 'g5', .8); } };
  I.guilde = () => gonfalon(0, -.4, 1.02);

  /* ================= les dix expéditions ================= */
  I['mission-recolte'] = () => { // un panier plein à ras bord
    P().begin(.4); const arc = []; for (let i = 0; i <= 8; i++) { const a = PI + i * PI / 8; arc.push([Math.cos(a) * 9.6, 1 + Math.sin(a) * 14]); } for (let i = 0; i < 8; i++) P().limb(...arc[i], 1.6, ...arc[i + 1], 1.6); P().commit('leather', { bias: .12 });
    for (const [x, y, a] of [[-6.6, -3, -.7], [-1.6, -6.4, -.2], [4, -6, .3], [8, -2, .8]]) { at(x, y, a); S('iVert', [[0, 5], [-3.4, 0], [0, -6.4], [3.4, 0]], { bevel: 1.6, bias: -.08 }); T([[0, 3], [0, -4]], 'iVert', .16); at(); } for (const [x, y] of [[-3.6, -1], [2, -1.6], [6, .4]]) { B('cire', x, y, 2.6); if (gd()) D(x - .8, y - 1, 'cire', .99); }
    f('iGres', [[-13, 1.4], [13, 1.4], [9.4, 13.4], [-9.4, 13.4]], { bevel: 2, bias: -.1, tex: (x, y) => ((Math.floor((x - O.n / 2) / O.k / 2.8 + 20) + Math.floor((y - O.n / 2) / O.k / 2.7 + 20)) & 1 ? .13 : -.13) }); L('iGres', -13, 1.6, 1.8, 13, 1.6, 1.8, { bias: .12 }); };
  I['mission-filon'] = () => { // un wagonnet, et le filon dedans
    for (const [x, y, r, m] of [[-7, -5, 5, 'stone'], [6.6, -4.6, 5.4, 'stone'], [0, -8.4, 5.6, 'stone']]) B(m, x, y, r, r * .9, { bias: .04 }); for (const [x, y, r] of [[-3.4, -5.6, 3], [3.4, -10, 2.4], [8.4, -7, 2.4], [-8.6, -8, 2], [3, -4.4, 2.6]]) { B('gold', x, y, r, r * .9); D(x - r * .4, y - r * .4, 'gold', .99); }
    f('iron', [[-13.6, -3], [13.6, -3], [10, 8], [-10, 8]], { bevel: 2, bias: .14 }); f('iron', R(-14, -4, 28, 3), { bevel: 1, bias: .24 }); if (gd()) for (const x of [-9, 0, 9]) D(x, 3.4, 'iron', .97); L('wood', -9, 8.6, 1, 9, 8.6, 1); for (const x of [-7, 7]) { B('iron', x, 10.6, 3.9, 3.9, { bias: .06 }); P().begin().ball(x, 10.6, 1.6).commit('ink', { edge: 0 }); D(x, 10.6, 'iron', .9); } if (gd()) E(9, -11, 'g5', .9); };
  I['mission-escorte'] = () => { // un chariot bâché
    S('hToile', [[-12.6, 3], [-13.4, -6], [-9, -11.4], [0, -13], [9, -11.4], [13.4, -6], [12.6, 3]], { bevel: 3.4, curve: .34, bias: .1 }); for (const x of gd() ? [-6.6, -.6, 5.4] : [-4, 3]) T([[x * 1.02, 2], [x * 1.1, -7], [x * .9, -11]], 'hToile', .34); S('ink', [[7.4, 2.6], [7.4, -5], [9.6, -8], [12, -5], [11.6, 2.6]], { bevel: 0, edge: 1 });
    f('wood', [[-14.4, 1.4], [14.4, 1.4], [12.4, 7.4], [-12.4, 7.4]], { bevel: 1.4, bias: .14 }); T([[-13, 4.4], [13, 4.4]], 'wood', .24); roue(-7.4, 9.4, 5.2); roue(7.4, 9.4, 5.2); };
  I['mission-noyaux'] = () => { // un arc bandé, une flèche, et ce qu'elle vise
    B('j4', 8.6, 0, 7, 7); P().begin().ball(9.4, .8, 4).commit('j4', { edge: 0, bias: .2 }); D(6.6, -3, 'j4', .99); if (gd()) T([[12, -4], [10.6, -1], [12.4, 2]], 'j4', .1); T([[-9, -13], [-12, 0], [-9, 13]], 'fang', .7); P().begin(.6); const p = [[-9, -13.4], [-4, -10.6], [-.6, -5.6], [.6, 0], [-.6, 5.6], [-4, 10.6], [-9, 13.4]]; for (let i = 0; i < 6; i++) P().limb(...p[i], i === 0 ? 1 : 1.6, ...p[i + 1], i === 5 ? 1 : 1.6); P().commit('wood', { bias: .2 }); L('leather', .5, -2.6, 2, .5, 2.6, 2);
    L('hHale', -13, 0, .8, 5, 0, .8, { bias: .2 }); f('m1', [[3.4, -3.4], [9.4, 0], [3.4, 3.4]], { bevel: 1, bias: .1 }); f('scarf', [[-14.6, -3], [-11, -3], [-9, 0], [-11, 3], [-14.6, 3], [-12.6, 0]], { bevel: .8, bias: .1 }); E(8, -12, 'g4', .6); E(14.6, 9, 'g4', .5); };
  I['mission-fouille'] = () => { // une pelle dans un tas de terre, et ça brille
    S('leather', [[-15, 14], [-13, 9], [-6, 6.6], [2, 7], [9, 8.4], [15, 14]], { bevel: 2.4, bias: -.14 }); at(-5.4, 2.4, .5); L('wood', 0, -5, 1.6, 0, -15, 1.6, { bias: .2 }); P().begin(.4).limb(-3.6, -19, 1.5, 3.6, -19, 1.5).limb(-3.6, -19, 1.5, 0, -14.6, 1.5).limb(3.6, -19, 1.5, 0, -14.6, 1.5).commit('leather', { bias: .16 }); f('m1', [[-5.6, -6], [5.6, -6], [5.8, 3], [3, 8], [0, 10], [-3, 8], [-5.8, 3]], { bevel: 2, bias: -.04 }); T([[0, -5], [0, 2]], 'm1', .3); at();
    S('leather', [[-14.6, 14.4], [-11.4, 10.4], [-5, 9.6], [2, 10], [8, 9.6], [13.6, 14.4]], { bevel: 2, bias: .06, tex: (x, y) => (RIG.hash2(x, y) > .86 ? .16 : 0) }); B('gold', 8.6, 7.4, 3.2, 3.2); D(7.8, 6.2, 'gold', .99); E(8.6, -.6, 'g5', .95); E(8.6, 1, 'g5', .7); E(8.6, -2.2, 'g5', .7); E(7, -.6, 'g5', .7); E(10.4, -.6, 'g5', .7); };
  I['mission-sauvetage'] = () => { // une bouée et sa corde
    P().begin(1); for (let i = 0; i < 14; i++) { const a = i * TAU / 14, b = (i + 1) * TAU / 14; P().limb(Math.cos(a) * 9.6, Math.sin(a) * 9.6, 4.3, Math.cos(b) * 9.6, Math.sin(b) * 9.6, 4.3); } const id = P().commit('fang', { bias: -.06 }); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; P().begin().poly([[Math.cos(a - .36) * 4, Math.sin(a - .36) * 4], [Math.cos(a - .36) * 15, Math.sin(a - .36) * 15], [Math.cos(a + .36) * 15, Math.sin(a + .36) * 15], [Math.cos(a + .36) * 4, Math.sin(a + .36) * 4]], { bevel: 0 }).commit('cire', { only: [id] }); }
    if (gd()) for (let i = 0; i < 4; i++) { const a = i * PI / 2; T([[Math.cos(a - .5) * 13.8, Math.sin(a - .5) * 13.8], [Math.cos(a) * 15.2, Math.sin(a) * 15.2], [Math.cos(a + .5) * 13.8, Math.sin(a + .5) * 13.8]], 'hHale', .72); } };
  I['mission-contrebande'] = () => { // un croissant de lune, un loup de velours
    const c = []; for (let i = 0; i <= 10; i++) { const a = PI * .36 + i * PI * .128; c.push([2 + Math.cos(a) * 9.4, -5 + Math.sin(a) * 9.4]); } for (let i = 10; i >= 0; i--) { const a = PI * .36 + i * PI * .128; c.push([5.6 + Math.cos(a) * 7.4, -6.4 + Math.sin(a) * 7.4]); } f('m5', c, { bevel: 1.6, bias: .04 });
    S('m4', [[-15, .4], [-9, -1], [0, 1.4], [9, -1], [15, .4], [13.4, 8], [8, 11.6], [3, 10.4], [0, 6.8], [-3, 10.4], [-8, 11.6], [-13.4, 8]], { bevel: 2, bias: -.04, shadow: [0, -1, .3] }); deux((d) => { S('ink', [[d * 2.6, 5.6], [d * 5, 2.6], [d * 10.4, 2.8], [d * 9.6, 6.6], [d * 5.6, 8]], { bevel: 0, edge: 0 }); if (gd()) { T([[d * 3, 3.4], [d * 6, 1.6], [d * 10.6, 1.8]], 'gold', .7); D(d * 7, 5, 'eyewhite', .9); } }); if (gd()) { E(11, -11, 'g2', .8); E(-10, -8, 'g2', .6); E(13, -5, 'g2', .4); } };
  I['mission-reconnaissance'] = () => { // une longue-vue tirée
    at(0, 0, -PI / 4); f('gold', R(-17.4, -3.4, 4.4, 6.8), { bevel: 1.4 }); f('leather', R(-13.4, -3, 8, 6), { bevel: 2, bias: .12 }); f('gold', R(-6, -4.4, 3, 8.8), { bevel: 1.2 }); f('leather', R(-3.2, -4, 9, 8), { bevel: 2.4, bias: .12 }); f('gold', [[5.4, -5], [8, -5.6], [15, -6.6], [15, 6.6], [8, 5.6], [5.4, 5]], { bevel: 2.4 }); B('j2', 15, 0, 1.9, 6, {}); D(15, -3, 'j2', .99); at(); if (gd()) { E(14, -14.6, 'g1', .9); E(14, -12.8, 'g1', .7); E(12.4, -14.6, 'g1', .7); } };
  I['mission-siege'] = () => { // une catapulte, chargée d'une boule de feu
    for (const x of [-8.4, 7.6]) roue(x, 10.6, 4.4, 'wood'); L('wood', 6.4, 7, 1.8, 3, -4, 1.6, { bias: .04 }); L('wood', -1, 7, 1.8, 3, -4, 1.6, { bias: .12 }); at(3, -2.4, PI * .215); L('hHale', 10, 0, 1.8, -13, 0, 1.6, { bias: .06 }); S('leather', [[-19.6, .4], [-12, .4], [-13, 4.4], [-18.4, 4.4]], { bevel: 1.4, bias: .14 }); at(); f('iron', R(.8, -4.8, 4.4, 4.4), { bevel: 1.4, bias: .24 });
    f('wood', R(-13.4, 5, 25, 4), { bevel: 1.4, bias: .16 }); if (gd()) for (const x of [-10, -1, 8]) D(x, 7, 'iron', .95); const b = (r, dx, dy, g) => P().begin(.5).ball(-9.4 + dx, -10.6 + dy, r).lock(-9.4 + dx, -10.6 + dy - r * .4, r * 1.5, -r * 1.3, r * 1.5, -r * .5).commit('hot', { glow: g, edge: g < .4 ? 2 : 0 }); b(4.4, 0, 0, .3); b(3.1, -.3, .4, .56); b(1.7, -.6, .8, .9); };
  I['mission-titan'] = () => { // quelque chose d'immense devant la lune rouge ; en bas, un village
    B('scarf', 0, -1.6, 14, 13.4, { bias: .12 }); P().begin().ball(-2.4, -4, 10, 9.4).commit('scarf', { edge: 0, bias: .22 }); S('iNoir', [[-5.6, -2.4], [-9.6, -5.4], [-11.6, -13.6], [-7.4, -9.4], [-3.4, -7.8], [0, -8.6], [3.4, -7.8], [7.4, -9.4], [11.6, -13.6], [9.6, -5.4], [5.6, -2.4], [6, 1.6], [11, 3.4], [14.6, 9], [14.6, 14], [-14.6, 14], [-14.6, 9], [-11, 3.4], [-6, 1.6]], { bevel: 2, bias: -.16 }); deux((d) => f('hot', [[d * 1.2, -1.6], [d * 5, -4], [d * 4.6, -.8], [d * 2, .2]], { bevel: 0, glow: .74, edge: 0 }));
    S('iMousse', [[-15, 15], [-13, 11.4], [-6, 10.6], [0, 11.6], [7, 10.4], [13, 11.4], [15, 15]], { bevel: 1.4, bias: -.04 }); for (const [x, h] of [[-12, 4.4], [-8.4, 3.4], [6.4, 3.6], [12, 4.6]]) f('iMousse', [[x, 12.4 - h], [x + 2, 12.8], [x - 2, 12.8]], { bevel: .6, bias: .16 }); if (gd()) for (const x of [-3, 1]) { f('brick', [[x - 1.6, 12.6], [x - 1.6, 10], [x, 8.4], [x + 1.6, 10], [x + 1.6, 12.6]], { bevel: .6, bias: .1 }); D(x, 11, 'hot', .85); } else { D(-2, 11.4, 'hot', .8); D(2, 11.4, 'hot', .8); } };

  /* ================= les gens ================= */
  I.membre = () => { // quelqu'un, mais pas forcément un humain
    buste('vBure', 0, 0, 1); S('hPale', [[-7, -3], [7, -3], [7.6, 4], [4, 7.6], [-4, 7.6], [-7.6, 4]], { bevel: 2.4, curve: .3, shadow: [0, 1, .3] }); deux((d) => oeil(d * 3.4, 2)); T([[-1, 5], [1, 5]], 'hPale', .16); if (gd()) deux((d) => D(d * 5.6, 4, 'scar', .8));
    S('cire', [[-14, -1.6], [-12.6, -8], [-6, -13.6], [2, -14.4], [9.6, -11.4], [14, -4], [13.4, -1], [6, -2.6], [-6, -2.6]], { bevel: 3.4, curve: .3, shadow: [0, 1, .3] }); for (const [x, y, r] of [[-6.4, -7.4, 2.6], [2.6, -10.4, 2.2], [8.4, -5.4, 2.4]]) P().begin().ball(x, y, r, r * .84).commit('fang', { edge: 1, bias: -.06 }); };
  I.equipe = () => { // trois amis qui ne se ressemblent pas
    buste('stone', 0, -4.4, .86, { bias: .02 }); at(0, -5, 0, .9); f('stone', [[-7, -10], [5.4, -10.6], [7, -1], [5, 1.6], [-6, 1.6], [-7.4, -2]], { bevel: 2.4, bias: .1 }); deux((d) => { f('g3', R(d * 3.2 - 1.3, -5.4, 2.6, 2.4), { bevel: 0, glow: .6, edge: 1 }); }); if (gd()) T([[2, -10], [3.4, -8], [2.4, -7]], 'stone', .12); at();
    buste('hVert', -8.2, 1.4, .74); at(-8.2, 2.6, 0, .74); B('hVert', -4.8, -7, 3.4); B('hVert', 4.8, -7, 3.4); S('hVert', [[-9, -3], [-6, -6.4], [6, -6.4], [9, -3], [7.4, 3], [-7.4, 3]], { bevel: 2.6, curve: .3 }); deux((d) => { if (gd()) B('eyewhite', d * 4.8, -7.4, 1.9, 1.9, { edge: 0 }); else D(d * 4.8, -9, 'eyewhite', .9); D(d * 4.8, -6.8, 'ink', .1); }); T([[-5, -.6], [0, .6], [5, -.6]], 'hVert', .12); at();
    buste('cloth', 8.4, 2, .72); at(8.4, 2, 0, .78); B('ink', 0, -.6, 5.4, 4.4); deux((d) => { D(d * 2.4, -.8, 'g5', .7); if (gd()) D(d * 2.4, .4, 'g5', .4); }); S('cloth', [[-9.6, -2], [-4.4, -5], [-1.6, -11], [3.4, -16.4], [2.6, -10], [4.6, -5], [9.6, -2], [0, -3.4]], { bevel: 1.8, bias: .1, shadow: [0, 1, .3] }); if (gd()) T([[-4, -5.4], [4, -5.4]], 'gold', .7); at(); };
  I.silhouette = () => { buste('ash', 0, 0, 1.24, { bias: -.16 }); at(); B('ash', 0, -5.6, 7.6, 8.2, { bias: -.12 }); T([[-2.4, -8], [-1.4, -9.6], [1.4, -9.6], [2.6, -8], [2, -6], [0, -4.4], [0, -2.8]], 'ashlight', .8); if (gd()) T([[-1.4, -8.6], [1.4, -8.6], [1.4, -6.6]], 'ashlight', .6); B('ashlight', 0, .6, gd() ? 1 : .8, gd() ? 1 : .8, { edge: 0 }); };

  /* ================= la Salle, le Registre ================= */
  I.porte = () => { // entrouverte, et il fait chaud derrière
    S('stone', [[-12.6, 14.6], [-12.6, -4], [-9, -11.6], [0, -14.6], [9, -11.6], [12.6, -4], [12.6, 14.6]], { bevel: 2.4, bias: .08 }); if (gd()) for (const [a, b] of [[[-12, 3], [-9.6, 3]], [[9.6, 5], [12, 5]], [[-9, -9.4], [-7, -7.6]], [[7, -7.6], [9, -9.4]], [[0, -14], [0, -11.6]]]) T([a, b], 'stone', .16);
    S('hot', [[-9, 14.6], [-9, -3], [-6, -9], [0, -11.4], [6, -9], [9, -3], [9, 14.6]], { bevel: 0, glow: .5 }); P().begin().poly([[-9, 15], [-9, -2], [-7, -7], [-4, -7], [-4, 15]], { bevel: 0 }).commit('hot', { edge: 0, glow: .82 }); f('wood', [[-3.4, 15.4], [-3.4, -9.4], [0, -11.4], [6, -9], [9, -3], [9, 14.6]], { bevel: 1.4, bias: .1 }); for (const x of gd() ? [1, 5] : [2.6]) T([[x, -9], [x, 13.4]], 'wood', .2);
    for (const y of [-4, 9]) f('iron', R(-1, y, 10, 2.2), { bevel: .8, bias: .14, edge: 1 }); P().begin(.3); for (let i = 0; i < 8; i++) { const a = i * TAU / 8, b = a + TAU / 8; P().limb(.2 + Math.cos(a) * 2, 3 + Math.sin(a) * 2, .7, .2 + Math.cos(b) * 2, 3 + Math.sin(b) * 2, .7); } P().commit('gold', { edge: 1 }); };
  I.registre = () => { // le grand livre ouvert : un portrait, des lignes, une plume
    f('m4', [[-15, -8.4], [15, -8.4], [15, 12], [-15, 12]], { bevel: 1.4, bias: -.04 }); deux((d) => S('iPapier', [[0, -7.6], [d * 5, -10.6], [d * 13, -9.4], [d * 13, 8.6], [d * 5, 7.8], [0, 10.4]], { bevel: 1.6, bias: d > 0 ? .06 : -.02 })); T([[0, -7], [0, 9.6]], 'iPapier', .1);
    f('cire', R(-10.6, -6.6, 7, 7), { bevel: 0, edge: 1 }); P().begin().ball(-7.1, -4, 1.8).commit('hPale', { edge: 0 }); P().begin().ball(-7.1, .6, 3, 2.4).commit('hVert', { edge: 0 }); for (const y of gd() ? [3, 5.6] : [4]) T([[-10.6, y], [-3.6, y + .4]], 'iPapier', .16); for (const y of gd() ? [-6, -3.2, -.4, 2.4, 5.2] : [-5, -1, 3]) T([[3.4, y + .4], [y === 2.4 || y === 3 ? 7 : 10.6, y]], 'iPapier', .16);
    at(9.4, -2.4, .62); S('fang', [[0, -13], [3.2, -8], [3, -1], [.6, 5], [-1.8, -1], [-2.6, -8]], { bevel: 1.4, bias: -.06 }); L('hHale', 0, -11, .5, 0, 9.6, .5, { edge: 0, bias: -.1 }); at(); };

  /* ================= ce que vit un membre ================= */
  I.envie = () => { // une bulle de pensée, une étoile dedans
    P().begin(1.4).ball(-6.6, -4, 6.4).ball(-1, -8, 6.6).ball(6.6, -6, 6.6).ball(7, 0, 5.6).ball(-1, 0, 7).commit('fang', { bias: -.04 }); B('fang', -7.6, 9, 2.9, 2.6); B('fang', -12, 13, 1.7, 1.6); f('gold', branches(6.4, 2.7, 5, .4, -3.2), { bevel: 1.5, bias: .06 }); if (gd()) D(-.6, -5, 'gold', .99); };
  I.repos = () => { // Zz
    const z = (x, y, s, b) => { at(x, y, 0, s); f('j2', [[-7, -8], [7, -8], [7, -4.4], [-1.2, 4.4], [7.4, 4.4], [7.4, 8], [-7.4, 8], [-7.4, 4.4], [1, -4.4], [-7, -4.4]], { bevel: 1.5, bias: b }); at(); }; z(-5.4, 5.4, 1.06, -.12); z(8, -8.6, .62, .02); if (gd()) { E(-9, -9, 'g2', .8); E(-3, -13, 'g2', .5); } };
  I.route = () => { // le poteau des quatre chemins ; deux suffisent
    f('iMousse', [[-13, 14.6], [-9, 11], [-3, 11.6], [3, 10.8], [10, 11.6], [13, 14.6]], { bevel: 1.4, bias: .16 }); L('wood', 0, -13.6, 1.8, 0, 13, 2, { bias: .1 }); f('iGres', [[-10, -11.4], [8.4, -11.4], [14, -7.6], [8.4, -3.8], [-10, -3.8]], { bevel: 1.5, bias: .02, shadow: [0, 1, .3] }); f('iGres', [[10, -1.6], [-8.4, -1.6], [-14, 2.2], [-8.4, 6], [10, 6]], { bevel: 1.5, bias: -.1, shadow: [0, 1, .3] });
    if (gd()) { T([[-7, -8.4], [5, -8.4]], 'iGres', .2); T([[-7, 2.6], [3, 2.6]], 'iGres', .16); T([[-6, -6], [0, -6]], 'iGres', .3); D(-8, -9.6, 'iron', .95); D(8, .4, 'iron', .95); for (const x of [-9, -5, 6, 9]) T([[x, 12], [x + 1, 9.4]], 'iMousse', .8); } else { T([[-6, -7.6], [4, -7.6]], 'iGres', .2); T([[-5, 2.2], [5, 2.2]], 'iGres', .16); } };
  I.rencontre = () => { // une main qui fait signe
    at(0, 0, .16); f('cloth', [[-6, 9], [6, 9], [7, 15], [-7, 15]], { bevel: 1.8, bias: .1 }); for (const [x, y, l, a] of [[-5, -2.4, 8.4, -.24], [-1.7, -3.4, 10.4, -.07], [1.9, -3.4, 10, .08], [5.2, -2, 7.6, .26]]) { const c = Math.sin(a), s = -Math.cos(a); L('skin', x, y + 3, 1.9, x + c * l, y + s * l, 1.65); } L('skin', -5, 5, 2.2, -11.4, -1.4, 1.8); S('skin', [[-6.8, -1], [6.8, -1], [6.6, 6], [4, 10], [-4, 10], [-6.8, 6]], { bevel: 2.4, curve: .3, edge: 1 }); if (gd()) T([[-3, 5], [0, 6.4], [4, 5]], 'skin', .36); at();
    for (const [x, y] of [[-13, -9], [-14.6, -6], [13.4, -10.6], [14.8, -7.4]]) E(x, y, 'g5', .7); };

  /* ================= savoir, pouvoir ================= */
  I.enigme = () => { B('gold', 0, 0, 14.4); B('m4', 0, 0, 11.8, 11.8, { bias: -.06 }); P().begin(.5); const p = [[-4.6, -4], [-3.4, -7.4], [0, -8.6], [3.8, -7.2], [4.8, -3.6], [2.8, -.6], [.2, 1.6], [0, 3.8]]; for (let i = 0; i < 7; i++) P().limb(...p[i], 1.8, ...p[i + 1], 1.8); P().commit('gold', { bias: .12 }); B('gold', 0, 8, 2, 2, { bias: .12 }); if (gd()) { D(-2.6, -8, 'gold', .99); D(-10, -10, 'gold', .99); } };
  I.indice = () => { // une loupe
    at(-3.4, -3.4, PI / 4); L('wood', 11, 0, 2.2, 21, 0, 2.6, { bias: .14 }); f('gold', R(9.6, -2.6, 3.4, 5.2), { bevel: 1.2 }); at(); B('gold', -3.4, -3.4, 11); P().begin().ball(-3.4, -3.4, 7.9).commit('water', { bias: .06 }); P().begin().ball(-1.6, -1.6, 5.4).commit('water', { edge: 0, bias: .2 }); T([[-8.4, -4], [-7.4, -7], [-4.6, -8.6]], 'water', .99); if (gd()) T([[-7.4, -4], [-6, -6.6], [-4, -7.6]], 'water', .99); };
  I.force = () => { // un gantelet, poing fermé
    f('scarf', [[-6, 8], [6, 8], [9, 15], [-9, 15]], { bevel: 1.4 }); f('m1', [[-6.6, 5], [6.6, 5], [9, 12], [-9, 12]], { bevel: 2, bias: -.06 }); f('gold', R(-9.4, 10.6, 18.8, 2.4), { bevel: 1 }); S('m1', [[-9, -7], [8, -8], [10, -1], [7.4, 6.4], [-6.6, 6.4], [-9.6, 0]], { bevel: 2.6, bias: -.1 }); for (let i = 0; i < 4; i++) { const x = -7.2 + i * 4.7; S('m1', [[x - 2.4, -6], [x - 1.8, -12 - (i === 1 || i === 2 ? 1.4 : 0)], [x + 1.8, -12 - (i === 1 || i === 2 ? 1.4 : 0)], [x + 2.4, -6], [x + 2, -2.4], [x - 2, -2.4]], { bevel: 1.6, bias: .06 }); if (gd()) T([[x - 1.2, -7.4], [x + 1.4, -7.4]], 'm1', .12); }
    S('m1', [[-10.6, -1.4], [-7, -3.4], [2.6, -1.8], [4, 1], [2, 3], [-6, 3.4], [-10, 2.4]], { bevel: 1.8, bias: .08, shadow: [0, 1, .3] }); if (gd()) T([[-3, -2], [-2.6, 2.4]], 'm1', .14); };
  I.vecu = () => { // un bouclier qui en a vu : une entaille, une pièce cousue, une flèche restée plantée
    const c = []; for (let i = 0; i < 26; i++) { const a = -PI * .3 + i * TAU / 26, r = i === 0 ? 7.6 : i === 1 ? 11.4 : i === 25 ? 12 : 12.6; c.push([1.6 + Math.cos(a) * r, 1.6 + Math.sin(a) * r]); } f('iron', c, { bevel: 2.2, bias: .2 }); f('wood', c.map(([x, y]) => [1.6 + (x - 1.6) * .8, 1.6 + (y - 1.6) * .8]), { bevel: 1, bias: .16 }); for (const x of gd() ? [-4, 1.4, 6.6] : [-1.4, 5]) T([[x, -6.6], [x, 9.6]], 'wood', .2);
    f('hToile', [[2.6, 3.4], [9, 2.4], [9.6, 8], [3.6, 9]], { bevel: .8, bias: .1, edge: 1 }); if (gd()) for (const [x, y] of [[2.6, 5], [3, 7.6], [9.6, 4], [9.8, 6.6], [5, 2.4], [7, 9.4]]) D(x, y, 'ink', .3); T([[8.4, -5.6], [4.6, -1.6], [5, .4]], 'ink', .1); L('hHale', -12.4, -12.4, 1, -2, -2, 1, { bias: .2, shadow: [1, 1, .3] }); deux((d) => f('scarf', d > 0 ? [[-12, -13], [-8, -14.6], [-5.4, -11.8], [-9, -9.6]] : [[-13, -12], [-14.6, -8], [-11.8, -5.4], [-9.6, -9]], { bevel: .9, bias: d > 0 ? .1 : -.06 })); };
  I['chez-lui'] = () => { // la maison, la cheminée, et le cœur qui en sort
    f('brick', R(5, -11, 4.6, 8), { bevel: 1, bias: .08 }); f('hToile', R(-10, -1, 20, 15), { bevel: 1.8, bias: .12 }); f('cire', [[-14.6, .6], [0, -12.4], [14.6, .6], [11.8, 3], [0, -7.4], [-11.8, 3]], { bevel: 1.6, bias: .04, shadow: [0, 1, .3] }); S('cire', [[0, -11.6], [11.4, -1], [0, -6.6], [-11.4, -1]], { bevel: 0, edge: 0, bias: -.04 }); S('wood', [[1.4, 14], [1.4, 6], [4.4, 3], [7.4, 6], [7.4, 14]], { bevel: 1.2, bias: .1 }); D(6, 9, 'gold', .9); f('hot', R(-7.4, 5, 5.6, 5), { bevel: 0, glow: .66 }); T([[-4.6, 5], [-4.6, 9.4]], 'wood', .2); if (gd()) T([[-7.4, 7.4], [-2.4, 7.4]], 'wood', .2);
    at(-9, -10.6, -.1, .36); S('cire', COEUR, { bevel: 3, bias: .1 }); at(); };
  I.chances = () => { // un dé, sur trois faces
    const p = [[0, -14], [13, -8], [0, -1.6], [-13, -8]]; F('fang', p, -.1, -.5, { edge: 2, bias: .04 }); F('fang', [[-13, -8], [0, -1.6], [0, 14.4], [-12.4, 7.6]], -.55, .2, { bias: -.1 }); F('fang', [[0, -1.6], [13, -8], [12.4, 7.6], [0, 14.4]], .7, .4, { bias: -.02 }); T([[0, -1], [0, 13.4]], 'fang', .4); const pip = (x, y, a, b, m = 'ink') => P().begin().ball(x, y, a, b).commit(m, { edge: 0 }); pip(0, -7.8, 2.8, 1.6, 'cire');
    for (const [x, y] of [[-9.4, -2.8], [-3.4, 8]]) pip(x, y, 1.5, 2); pip(-6.4, 2.6, 1.5, 2); for (const [x, y] of [[3.4, 2], [9.4, -1.2], [3.4, 9.4], [9.4, 6]]) pip(x, y, 1.5, 2); };

  /* ================= à 12 puis à 8 pixels : posées à la main =================
     0-5 : première matière, du sombre au clair ; a-f : la deuxième ; u-z : la troisième ; A-F : la quatrième, en étincelles ; # encre ; * blanc */
  POSE('nav-guilde', 'hVert gold hHale', `
ezzzzzze...
.344433....
.3ddd32....
.34d332....
.34d3.**...
.34d3****..
.344*****..
.344yxyxzz.
.3.3yxyx.y.
....yxywyx.
....dcdc...`, `
ezzze..
.3433..
.3d3**.
.3****.
.34yxyz
.3.yxyy
...dcd.`);
  POSE('guilde', 'hVert gold wood', `
ezzzzzzzzze
.344444332.
.34eeed332.
.3eeeeedc2.
.344ed4332.
.344ed4332.
.344ed3332.
.344dc3332.
.344444332.
.344..3322.
.34.....22.`, `
ezzzzze
.34433.
.3eed2.
.34d32.
.34d32.
.34.32.
.3...2.`);
  POSE('mission-recolte', 'iGres leather iVert cire', `
....ddd....
..dd...cc..
.d..z.yz.c.
.d.yzyzyyc.
.zzyDzyDyy.
45454544433
.343434342.
.434343432.
.343434322.
..3333222..`, `
..ddd..
.d...c.
.zyzyy.
zDyzDyy
4545443
.34343.
.33322.`);
  POSE('mission-filon', 'iron gold stone', `
....yd.....
..xyeeyx...
.xfeyxyeyx.
xyxedxyfexw
45555555443
.344444433.
.353444532.
..33333322.
.444...443.
.4#3...4#3.
.332...332.`, `
..ye...
.xfeyx.
yxeyxew
4555543
.34432.
.44.44.
.32.32.`);
  POSE('mission-escorte', 'hToile wood gold', `
..5554443..
.554544343.
55454434332
55454434##2
55454433##2
fffffeeeeee
.eeeeddddd.
.eee...eee.
.eye...eyd.
.ddd...ddd.`, `
.55443.
5545433
55454#2
ffeeeed
.dddcc.
.ee.ee.
.dc.dc.`);
  POSE('mission-noyaux', 'wood hHale j4 m1', `
.44........
.*.43......
.*..43.....
.*...3.zzy.
.*...3zyzyx
eeffffffyyx
.*...3zyyxx
.*...2.yxx.
.*..33.....
.*.33......
.33........`, `
.44....
.*.4...
.*.3zy.
eeeeeyx
.*.3yx.
.*.3...
.33....`);
  POSE('mission-fouille', 'iron wood leather gold', `
.......ffe.
.......e.d.
.......eec.
......fe...
.....fe....
..44fe..D..
.4545..DFD.
.5444...D..
.4443xyyxx.
yyxxyyxxyxw
yxxyxxxxxww`, `
....fee
....ede
..4fe..
.454.D.
.443yx.
yyxxyxw
yxxxxww`);
  POSE('mission-sauvetage', 'cire fang', `
...44fff...
.4444fffe3.
.444ffee33.
444.....333
fff.....eee
fff.....eee
fff.....eee
333.....222
.33eedd222.
.3eeeddd22.
...eddd2...`, `
.44ff3.
444f333
ff...ee
ff...ee
ff...ee
333e222
.33ed2.`);
  POSE('mission-contrebande', 'm4 gold', `
.....fee...
....fe.....
...fe......
...fe......
...ffe..e..
33..feee.22
34443.33332
3444444332.
3##4343##22
33##333##2.
.3333.3222.
..33...22..`, `
..fe...
.fe....
.fee.d.
3.eed.2
3443332
3##4##2
.33.22.`);
  POSE('mission-reconnaissance', 'gold leather j2', `
.......55..
......5zz4.
.....45yzz4
....e445yz4
...eed4453.
..feedd43..
..5eddc....
.454dc.....
554cc......
443........
.3.........`, `
....55.
...5zz4
..e4yz4
.fed443
5edd3..
453....
.3.....`);
  POSE('mission-siege', 'wood iron hot', `
.xy........
xyzy.......
xzzx4......
.xx.44.....
.....44.f..
......44f..
......ee43.
.5555555544
.4444444433
.3#3...3#3.
.332...332.`, `
yz.....
xy4....
...4.f.
....4e.
5555554
4444443
.33.33.`);
  POSE('mission-titan', 'iNoir scarf iMousse hot', `
3..fffff..2
33.fffee.22
f33ffeee22e
ff3333322ee
f333333222e
fe3D33D22ee
fe3333322ee
.33333322.
33333332222
z3y33z3y2z2
yyDyyyyDyxx`, `
3.fff.2
33ffe22
f33322e
f3D3D2e
e33322e
3333222
yzyyzyx`);
  POSE('membre', 'cire hPale vBure', `
...44443...
.4**44433..
44**44**33.
444444**332
44*44444322
.3333333222
..ff#ee#d..
..ff#ee#d..
..feeeedd..
.zyyyyyyxx.
zyyyyyyyxxx`, `
.4443..
4**4433
44444*2
3333322
.f#e#d.
.feedd.
zyyyyxx`);
  POSE('equipe', 'hVert stone cloth g5', `
...eeedd...
...eDdDc.z.
...eedcc.z.
.....dc.zy.
.*.*ddczyy.
4#4#3dzyyyx
44443c#D#D#
4##32c.###.
.333..zyyx.
44433.yyyxx`, `
..eed..
..DdD.y
*.*dc.y
4#4#zyy
4443#D#
.33.###
4433yyx`);
  POSE('silhouette', 'ash ashlight', `
...33332...
..3333332..
..33fff22..
..3f33f22..
..3333f22..
..333f222..
...33f22...
..3333222..
.3333f2222.
33333222222
33333222222`, `
..332..
.33322.
.33322.
.33222.
..322..
.33322.
3333222`);
  POSE('porte', 'stone wood hot gold', `
...44443...
.444ddd333.
.4zeeedcc3.
44zeededc33
4yzfefedc32
3yzeededc32
4yzeededc33
4yzDeeddc32
3yzeededc32
4yzfefedc33
455eededc22`, `
..4433.
.4zddc3
4yzeed3
4yzeed2
4yzDed2
4yzeed3
455eed2`);
  POSE('registre', 'iPapier m4 cire hVert', `
.4555.5554.
e5555355555
e5zz5311115
e5yy5355555
e5yy5311155
e5555355555
e5111311115
e5555355555
e4444244444
eeeeedddddd
.....d.....`, `
.55.55.
e55355d
ezz311d
eyy355d
e55311d
e44244d
.eeddd.`);
  POSE('envie', 'fang gold', `
..444.443..
.444444443.
44444f44443
444ffeed443
4444feed443
.444e.dd43.
.444444443.
..344..33..
.44........
.43........
3..........`, `
.44443.
444f443
44feed3
444ed43
.33433.
.4.....
3......`);
  POSE('repos', 'j2', `
......55544
........43.
.......43..
......44433
5555554....
4444444....
...443.....
..443......
.443.......
4444443....
3333332....`, `
....554
.....4.
....443
5554...
..44...
.44....
4433...`);
  POSE('route', 'wood iGres iMousse', `
....43.....
.eeeeeeee..
.ebbbbbeee.
.eeeeeeeeee
.dddddddd..
....43.....
..eeeeeeed.
dddbbbbbdd.
..cccccccc.
.z..43..z..
zyzyyyyzyyx`, `
..43...
.eeeee.
.ebbeee
.ddddd.
ddbbdd.
..43...
zyyyzyx`);
  POSE('rencontre', 'skin cloth gold gold', `
D...4.44..D
.D.44.44.D.
...44.44.4.
.4.44.44.4.
.4.44444.4.
.444444444.
..44444443.
..34444433.
...444333..
...eeedd...
...eeddd...`, `
..4.4..
4.4.4.4
4.444.4
4444443
.44433.
..433..
..edd..`);
  POSE('enigme', 'm4 gold', `
...eeeee...
.eee222edd.
.e22fee2dd.
ee2fe2ed2dd
e22221ed1dc
e2221ed11dc
e221ed111cc
dd2111111cc
.d11ed11cc.
.ddd11ccc..
...ddccc...`, `
.dfed.
fe..ed
....ed
..eed.
..ed..
......
..ed..`);
  POSE('indice', 'gold water wood', `
..5554.....
.5effd4....
5effeed3...
5efeeec3...
5eeeedc3...
4deedcd3...
.4dccd3....
..3333z....
.......zy..
........yx.
.........x.`, `
.554...
5fed4..
5eed3..
4edd3..
.433z..
....zy.
.....yx`);
  POSE('force', 'm1 gold scarf', `
...54.54...
.5454.5454.
.535353534.
.535353433.
.434343433.
5544443433.
4443333332.
.333333322.
..3333322..
.eeeeeeedd.
.zzyyyyyxx.`, `
.54543.
5353434
4343433
5544332
.33322.
.eeedd.
zyyyyxx`);
  POSE('vecu', 'wood iron scarf hHale', `
zy..ee.....
yxz.edd.d..
.zyeddd.c..
...z444.3c.
.eed4z4#3dc
.ed44#433dc
.ed444#43dc
.dd44*#33cc
..d44**3cc.
..ddd33cc..
....ccc....`, `
zy.....
yzeed.c
.ez44#c
.d4z3dc
.d44#3c
.dd33cc
..dccc.`);
  POSE('chez-lui', 'cire hToile wood hot', `
4.4....dd..
444..4.dc..
.4..444dc..
...44443c..
..4444433..
.444433333.
44333333333
.feeeeeedd.
.fDEefzyed.
.fDEefyxed.
.feeefyxdd.`, `
4.4..d.
.4.4.d.
..4443.
.444333
44fee33
.fDeze.
.fDeyd.`);
  POSE('chances', 'fang cire', `
....444....
..4445444..
44444d44444
33344444222
33334442222
3#333222#22
33333222222
333#32#2222
33333222#22
..333222...
....32.....`, `
.44443.
4#444#3
4444443
444#433
4444433
3#333#2
.33332.`);
});
