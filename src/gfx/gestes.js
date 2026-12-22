/* gestes.js : les gestes des humains, et la fiche ACTORS.humain. Les images clés sont en repère du corps :
   origine au sol entre les pieds, le personnage regarde vers la droite. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { HUMAIN, ARMES, CLIPS, lerp } = RIG, { K, ACTORS } = CLIPS, PI = Math.PI, TAU = PI * 2;

  /* tenue de repos de chaque arme : main, angle, main libre */
  const FAMILLES = { masse: { hR: [6, -24], wa: -1.05 }, jumelles: { hR: [9, -27], wa: -.5, hL: [12, -30] }, lance: { hR: [7, -25], wa: -.32 } };
  const garde = (g) => { if (g.arme < 0) return GUARD['-1']; if (g.famille && g.famille !== 'lame') return Object.assign({ two: ARMES.fiche(g.famille, g.arme).two }, FAMILLES[g.famille]); return GUARD[g.arme < 6 ? g.arme : [5, 2, 3, 5][g.arme - 6]]; };
  /* ---------- Ilan ---------- */
  // garde propre à chaque arme ; two : distance de la seconde main le long du manche
  const GUARD = { '-1': { hR: [8, -27], wa: -.4, hL: [11, -31] }, 0: { hR: [8, -26], wa: -.62, hL: [10, -32] }, 1: { hR: [7, -26], wa: -1, hL: [10, -31] }, 2: { hR: [8, -27], wa: -1.12, hL: [9, -32] }, 3: { hR: [7, -25], wa: -.98, hL: [10, -31] }, 4: { hR: [5, -22], wa: -1.24, two: 11 }, 5: { hR: [6, -24], wa: -.94, two: -5 } };
  const BASE = { x: 0, y: 0, lean: .12, twist: 0, head: [0, 0], tilt: 0, fR: [-7, 0, 0], fL: [6.4, 0, 0], sway: 0, wind: 0, eye: 'angry' };
  function grip(p, g, off) { // pose les deux mains sur le manche si l'arme le demande
    const s = garde(g); if (s.two) { p.hL = [p.hR[0] + Math.cos(p.wa) * s.two, p.hR[1] + Math.sin(p.wa) * s.two]; } else if (off) p.hL = off; else if (!p.hL) p.hL = s.hL; return p;
  }
  const scarf = (a, o) => Object.assign({ ang: PI * .9, bend: .34, amp: .46, ph: a, len: 22, k: 4.2 }, o);

  const MARTEAU = (P, T) => RIG.hammer(P, RIG.mul(T, RIG.xf(0, 0, 0, .95))), PINCES = (P, T) => RIG.tongs(P, T);

  const GESTES = {
    repos: { n: 18, fps: 11, loop: true, pose(t, g) { const s = garde(g), a = t * TAU, b = Math.sin(a), c = Math.sin(a - .7); return grip(Object.assign({}, BASE, { y: .5 + .5 * b, lean: .12 + .014 * b, head: [0, .4 * c], hR: [s.hR[0] + .3 * c, s.hR[1] + .9 * c], wa: s.wa + .035 * c, hL: s.hL && [s.hL[0], s.hL[1] + .8 * c], scarf: scarf(a), sway: .06 * Math.sin(a - 1), eye: t > .58 && t < .66 ? 'blink' : 'angry' }), g); } },
    course: { n: 10, fps: 17, loop: true, pose(t, g) {
      const a = t * TAU, f = (p) => { const c = Math.cos(p), s = Math.sin(p); return [1 + c * 10.5, -Math.max(0, s) * 8.4, s > 0 ? .5 * c + .35 * s : -.1 * c]; }, b = Math.abs(Math.sin(a + .5));
      const p = Object.assign({}, BASE, { x: 1, y: 1.6 - b * 3, lean: .34, tilt: -.1, fR: f(a), fL: f(a + PI), hR: [-8 + Math.cos(a) * 2, -23 + b], wa: 2.72 + Math.sin(a * 2) * .06, hL: [9 - Math.cos(a) * 9, -29 - Math.cos(a) * 2], bR: 1, scarf: scarf(a * 2, { ang: PI * 1.0, bend: .1, amp: .3, len: 25 }), sway: .75 + .2 * Math.sin(a * 2), wind: 2, twist: -Math.cos(a) * .8 });
      if (garde(g).two) { p.hR = [1, -23 + b]; p.wa = 2.5; } return grip(p, g, p.hL);
    } },
    /* taille : du ciel vers le sol */
    coup1: { n: 24, fps: 30, hit: .39, trail: [.3, .47], next: 'repos', pose(t, g) {
      const s = garde(g), G = [6.4, 0, 0];
      return grip(Object.assign({}, BASE, {
        x: K(t, [[0, 0], [.26, -3.4, 'o'], [.38, 6, 'i2'], [.6, 6.6, 'o'], [1, 0]]), y: K(t, [[0, .5], [.26, 1.8, 'o'], [.38, 4, 'i2'], [.62, 3.4], [1, .5]]),
        lean: K(t, [[0, .12], [.26, -.22, 'o'], [.39, .46, 'i2'], [.62, .5, 'o'], [1, .12]]), twist: K(t, [[0, 0], [.26, -1.1, 'o'], [.4, 1.1, 'i2'], [.62, 1], [1, 0]]), tilt: K(t, [[0, 0], [.26, .12], [.4, -.16], [.62, -.12], [1, 0]]),
        hR: K(t, [[0, s.hR], [.26, [-7, -47], 'o'], [.335, [7, -48], 'i2'], [.385, [19, -28], 'l'], [.44, [17, -19], 'o'], [.62, [16, -18], 'o'], [1, s.hR]]), wa: K(t, [[0, s.wa], [.26, -2.75, 'o'], [.335, -1.5, 'i2'], [.385, -.05, 'l'], [.44, .62, 'o'], [.62, .74, 'o'], [1, s.wa]]),
        fR: K(t, [[0, BASE.fR], [.26, [-8, 0, 0]], [.38, [-12, -.4, .4], 'i2'], [.64, [-12, -.4, .4]], [.84, [-9, -2, .2]], [1, BASE.fR]]), fL: K(t, [[0, G], [.22, [5, -3, -.25], 'o'], [.37, [15, 0, 0], 'i2'], [.66, [15, 0, 0]], [.86, [9, -2, 0]], [1, G]]),
        behind: t > .13 && t < .33, mouth: t > .27 && t < .62 ? 'yell' : '', wind: K(t, [[0, 0], [.36, 0], [.42, 2.4], [1, 0]]),
        scarf: scarf(t * TAU, { ang: K(t, [[0, PI * .9], [.26, PI * .78], [.42, PI * 1.1], [.64, PI * 1.0], [1, PI * .9]]), amp: .5, len: 24 }), sway: K(t, [[0, 0], [.26, -.35], [.42, .95], [.68, .5], [.86, -.12], [1, 0]]),
      }), g, s.hL && K(t, [[0, s.hL], [.26, [13, -36], 'o'], [.4, [-3, -25], 'i2'], [.62, [-4, -24]], [1, s.hL]]));
    } },
    /* revers : du sol vers le ciel */
    coup2: { n: 24, fps: 30, hit: .39, trail: [.3, .47], next: 'repos', pose(t, g) {
      const s = garde(g), G = [6.4, 0, 0];
      return grip(Object.assign({}, BASE, {
        x: K(t, [[0, 0], [.27, -4, 'o'], [.39, 6, 'i2'], [.6, 7, 'o'], [1, 0]]), y: K(t, [[0, .5], [.27, 4.6, 'o'], [.39, 1.6, 'i2'], [.5, -.6, 'o'], [.62, 0], [1, .5]]),
        lean: K(t, [[0, .12], [.27, .3, 'o'], [.39, .2, 'i2'], [.5, -.1, 'o'], [.62, -.08], [1, .12]]), twist: K(t, [[0, 0], [.27, -1.2, 'o'], [.41, 1.2, 'i2'], [.62, 1], [1, 0]]), tilt: K(t, [[0, 0], [.27, -.12], [.44, .14], [.62, .1], [1, 0]]),
        hR: K(t, [[0, s.hR], [.27, [-9, -20], 'o'], [.335, [5, -13], 'i2'], [.385, [19, -26], 'l'], [.44, [13, -45], 'o'], [.62, [10, -47], 'o'], [1, s.hR]]), wa: K(t, [[0, s.wa], [.27, 2.7, 'o'], [.335, 1.4, 'i2'], [.385, .05, 'l'], [.44, -1.15, 'o'], [.62, -1.7, 'o'], [1, s.wa]]),
        fR: K(t, [[0, BASE.fR], [.27, [-9, 0, 0]], [.4, [-11, -.4, .4], 'i2'], [.64, [-11, -.4, .4]], [.84, [-9, -2, .2]], [1, BASE.fR]]), fL: K(t, [[0, G], [.22, [5, -2, -.2], 'o'], [.37, [14, 0, 0], 'i2'], [.66, [14, 0, 0]], [.86, [9, -2, 0]], [1, G]]),
        mouth: t > .3 && t < .62 ? 'yell' : '', wind: K(t, [[0, 0], [.36, 0], [.42, 2.2], [1, 0]]),
        scarf: scarf(t * TAU, { ang: K(t, [[0, PI * .9], [.27, PI * .94], [.42, PI * 1.04], [.56, PI * .8], [1, PI * .9]]), amp: .54, len: 24 }), sway: K(t, [[0, 0], [.27, .3], [.42, .9], [.6, -.4], [.8, .1], [1, 0]]),
      }), g, s.hL && K(t, [[0, s.hL], [.27, [9, -28], 'o'], [.42, [-5, -31], 'i2'], [.62, [-5, -30]], [1, s.hL]]));
    } },
    /* estoc */
    coup3: { n: 22, fps: 30, hit: .4, trail: [.34, .46], next: 'repos', pose(t, g) {
      const s = garde(g), G = [6.4, 0, 0];
      return grip(Object.assign({}, BASE, {
        x: K(t, [[0, 0], [.28, -4.4, 'o'], [.39, 8, 'i2'], [.62, 9, 'o'], [1, 0]]), y: K(t, [[0, .5], [.28, 3, 'o'], [.39, 4.6, 'i2'], [.62, 4.2], [1, .5]]), lean: K(t, [[0, .12], [.28, -.1, 'o'], [.39, .5, 'i2'], [.62, .52], [1, .12]]), twist: K(t, [[0, 0], [.28, -1.3, 'o'], [.39, 1.3, 'i2'], [.62, 1.2], [1, 0]]),
        hR: K(t, [[0, s.hR], [.28, [-8, -31], 'o'], [.39, [24, -31], 'i2'], [.62, [23, -30]], [1, s.hR]]), wa: K(t, [[0, s.wa], [.24, -.08, 'o'], [.39, .03], [.62, .05], [1, s.wa]]),
        fR: K(t, [[0, BASE.fR], [.28, [-8, 0, 0]], [.39, [-13, -.4, .5], 'i2'], [.64, [-13, -.4, .5]], [.84, [-9, -2, .2]], [1, BASE.fR]]), fL: K(t, [[0, G], [.24, [4, -3, -.2], 'o'], [.38, [17, 0, 0], 'i2'], [.66, [17, 0, 0]], [.86, [9, -2, 0]], [1, G]]),
        mouth: t > .3 && t < .6 ? 'yell' : '', wind: K(t, [[0, 0], [.36, 0], [.42, 2.6], [1, 0]]), scarf: scarf(t * TAU, { ang: K(t, [[0, PI * .9], [.28, PI * .84], [.42, PI * 1.04], [.64, PI], [1, PI * .9]]), amp: .3, len: 25 }), sway: K(t, [[0, 0], [.28, -.3], [.42, 1], [.68, .5], [.86, -.1], [1, 0]]),
      }), g, s.hL && K(t, [[0, s.hL], [.28, [14, -32], 'o'], [.41, [-6, -29], 'i2'], [.62, [-6, -28]], [1, s.hL]]));
    } },
    touche: { n: 11, fps: 24, next: 'repos', pose(t, g) {
      const s = garde(g), h = [s.hR[0] - 5, s.hR[1] + 3];
      return grip(Object.assign({}, BASE, { x: K(t, [[0, 0], [.2, -5, 'o'], [.5, -4.4], [1, 0]]), y: K(t, [[0, .5], [.24, 2.6, 'o'], [1, .5]]), lean: K(t, [[0, .12], [.2, -.36, 'o'], [.5, -.2], [1, .12]]), tilt: K(t, [[0, 0], [.2, -.26, 'o'], [.6, -.08], [1, 0]]), hR: K(t, [[0, s.hR], [.22, h, 'o'], [.55, h], [1, s.hR]]), wa: K(t, [[0, s.wa], [.22, s.wa - .5, 'o'], [1, s.wa]]), fR: K(t, [[0, BASE.fR], [.24, [-11, 0, 0], 'o'], [.6, [-11, 0, 0]], [1, BASE.fR]]), fL: K(t, [[0, BASE.fL], [.2, [5, -3, -.5], 'o'], [.5, [5, 0, 0]], [1, BASE.fL]]), eye: t < .7 ? 'hurt' : 'angry', mouth: t < .6 ? 'yell' : '', scarf: scarf(t * TAU, { ang: K(t, [[0, PI * .9], [.24, PI * .6, 'o'], [1, PI * .9]]), amp: .6 }), sway: K(t, [[0, 0], [.2, -.9, 'o'], [.6, .3], [1, 0]]) }), g, s.hL && K(t, [[0, s.hL], [.22, [12, -39], 'o'], [1, s.hL]]));
    } },
    garde: { n: 14, fps: 14, loop: true, pose(t, g) { // se protège du hurlement
      const s = garde(g), a = t * TAU, q = Math.sin(a * 3) * .4; return grip(Object.assign({}, BASE, { x: -2.6, y: 3.4 + q * .4, lean: -.02, tilt: .16, fR: [-11, 0, 0], fL: [7, 0, 0], hR: [9 + q * .3, -31], wa: s.wa - .3, eye: 'hurt', scarf: scarf(a * 2, { ang: PI * 1.0, bend: .1, amp: .34, len: 25 }), sway: .7 + q * .3, wind: 2.4 }), g, s.hL && [12, -37 + q]);
    } },
    joie: { n: 20, fps: 14, next: 'repos', pose(t, g) {
      const s = garde(g), u = K(t, [[0, 0], [.3, 1, 'b'], [.8, 1], [1, 0]]), a = t * TAU; return grip(Object.assign({}, BASE, { y: .5 - u * .8 + Math.sin(a * 2) * .3, lean: .12 - .16 * u, tilt: -.1 * u, hR: [lerp(s.hR[0], 6, u), lerp(s.hR[1], -51, u)], wa: lerp(s.wa, -1.45, u), eye: u > .5 ? 'open' : 'angry', mouth: u > .5 ? 'grin' : '', scarf: scarf(a) }), g, s.hL && [lerp(s.hL[0], 5, u), lerp(s.hL[1], -24, u)]);
    } },
    /* à l'enclume : le marteau monte lentement, tombe d'un coup, rebondit */
    forge: { n: 30, fps: 25, loop: true, hit: .5, pose(t) {
      return Object.assign({}, BASE, { noHammer: true, tool: MARTEAU, farTool: PINCES, fa: .09, x: K(t, [[0, 0], [.36, -1.6], [.5, 1.8, 'i2'], [.62, 1.2], [1, 0]]), y: K(t, [[0, 1], [.38, .2], [.5, 3, 'i2'], [.62, 2], [1, 1]]), lean: K(t, [[0, .2], [.34, -.04], [.42, -.07], [.5, .36, 'i2'], [.62, .3], [1, .2]]), twist: K(t, [[0, 0], [.4, -1], [.5, .8, 'i2'], [.66, .5], [1, 0]]), tilt: K(t, [[0, 0], [.38, .1], [.5, -.02, 'i2'], [1, 0]]),
        hR: K(t, [[0, [16, -35]], [.15, [7, -45]], [.34, [-6, -52], 'o'], [.43, [-7, -52.4]], [.47, [8, -50], 'i2'], [.5, [15.4, -38.6], 'l'], [.56, [17, -43], 'o'], [.68, [17, -37]], [.8, [16.6, -36.4]], [1, [16, -35]]]), wa: K(t, [[0, -.72], [.15, -1.5], [.34, -2.6, 'o'], [.43, -2.72], [.47, -1, 'i2'], [.5, .1, 'l'], [.56, -.66, 'o'], [.68, -.36], [.8, -.6], [1, -.72]]),
        hL: K(t, [[0, [13, -31]], [.49, [12.6, -31.4]], [.52, [13, -29.8], 'l'], [.62, [13, -31]], [1, [13, -31]]]), eye: t > .47 && t < .58 ? 'blink' : 'angry', mouth: t > .42 && t < .58 ? 'grin' : '', scarf: scarf(t * TAU, { ang: K(t, [[0, PI * .8], [.4, PI * .68], [.54, PI * .96], [1, PI * .8]]), len: 19, amp: .4 }), sway: K(t, [[0, 0], [.42, -.3], [.54, .5], [.74, -.1], [1, 0]]) });
    } },
    /* il lève les yeux vers son œuvre, marteau au repos */
    fier: { n: 26, fps: 13, loop: true, pose(t) { const a = t * TAU, b = Math.sin(a); return Object.assign({}, BASE, { noHammer: true, tool: MARTEAU, y: .4 + .5 * b, lean: -.07, tilt: -.2, twist: -.4, hR: [12, -22 + b * .5], wa: 1.16 + b * .04, hL: [7, -25 + b * .4], fR: [-7, 0, 0], fL: [6, 0, 0], eye: t > .5 && t < .56 ? 'blink' : 'open', mouth: 'grin', scarf: scarf(a, { ang: PI * .84, len: 20 }) }); } },
  };

  ACTORS.humain = { clips: GESTES, pen: [172, 130, 82, 112], light: [.5, -.7, .55], rim: [-1, -1], draw: (P, p, g) => HUMAIN.humain(P, p, g) };
  /* extrémités de l'arme à l'instant t (traînée de lame) */
  CLIPS.bladeAt = function (name, t, g) { const p = GESTES[name].pose(t, g), L = ARMES.fiche(g.famille, g.arme).L, c = Math.cos(p.wa), s = Math.sin(p.wa); return [p.hR[0] + c * L * .3, p.hR[1] + s * L * .3, p.hR[0] + c * L, p.hR[1] + s * L]; };
  RIG.GESTES = GESTES;
});
