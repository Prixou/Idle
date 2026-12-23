/* manieres.js : la manière de chacun. Sept mots séparés par des espaces, « - » pour rien (src/data/manieres.js en donne une à chaque personne) :
     forme de l'arme (formes.js) | coiffe | épaule | torse | pans (ports.js) | attitude (ci-dessous) | carrure (mots joints par « + »)
   Sans manière, on porte l'équipement tel qu'il sort de la forge : c'est le cas d'Ilan.
   L'attitude dit comment on se tient, l'arme en main (garde) ou en ville (port), et comment on respire (vie). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { ARMES, FORMES } = RIG, { sin, min } = Math, TAU = Math.PI * 2;

  /* ================= LIRE ================= */
  const LUES = new Map(), hache = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h ^ (h >>> 15)) >>> 0; };
  function maniere(g) {
    const s = g && (g.m || (g.allure && g.allure.m)); if (!s) return null; let M = LUES.get(s); if (M) return M;
    const [forme, tete, epaule, torse, pans, att, gab] = s.split(' ').map((v) => (v === '-' ? '' : v)); M = { forme, tete, epaule, torse, pans, att: att || '', gab: gab || '', cle: s }; LUES.set(s, M); return M;
  }
  /* la forme de son arme ; si on lui donne une arme d'une autre famille que la sienne, une forme sobre, toujours la même pour lui */
  const SOBRES = { lame: ['xiphos', 'khopesh', 'katana', 'rapiere', 'cimeterre', 'claymore', 'harpe', 'flamberge'], masse: ['massue', 'hache', 'bipenne', 'fleau', 'etoile', 'enclume', 'ailettes'], jumelles: ['sai', 'hachettes', 'croissants', 'kunai', 'faucilles', 'stylets', 'crochets'], lance: ['trident', 'hallebarde', 'harpon', 'lune', 'feuille', 'glaive', 'fourche'] };
  function formeDe(g, seconde) { const M = maniere(g); if (!M) return ''; const f = (seconde && g.famille2) || g.famille || 'lame'; if (FORMES[f][M.forme]) return M.forme; const L = SOBRES[f]; return L[hache(g.id + f) % L.length]; }
  const etoffeDe = (g) => (g.pal ? 'C' : (RIG.HUMAIN && RIG.HUMAIN.tissu(g)) || 'leather');
  /* dessiner l'arme de quelqu'un, connaître sa longueur : toujours passer par ici */
  const armer = (P, g, T, seconde) => { const f = (seconde && g.famille2) || g.famille || 'lame', t = seconde && g.arme2 != null ? g.arme2 : g.arme, n = formeDe(g, seconde); ARMES.dessin(P, f, t, T, n ? { forme: n, etoffe: etoffeDe(g) } : null); };
  const ficheArme = (g, seconde) => ARMES.fiche((seconde && g.famille2) || g.famille || 'lame', seconde && g.arme2 != null ? g.arme2 : g.arme, formeDe(g, seconde));

  /* ================= CARRURES ================= des coefficients sur les mesures du corps (CORPS dans humain.js) */
  const CARRURES = {
    grand: { h: 1.08, b: 1.05 }, geant: { h: 1.13, b: 1.09, sx: 1.08, g: 1.08 }, petit: { h: .9, b: .94, sy: .95 }, large: { sx: 1.13, g: 1.14, gj: 1.1 }, colosse: { sx: 1.2, g: 1.24, gj: 1.16, h: 1.04 }, sec: { sx: .92, g: .86, gj: .9 }, fin: { sx: .9, g: .82, gj: .84, h: 1.03 }, trapu: { h: .92, sx: 1.12, g: 1.12, gj: 1.14 }, jambes: { h: 1.07, sy: .95 }, buste: { h: .95, sy: 1.07, sx: 1.05 },
  };
  function carrure(c, gab) { // c : les mesures, modifiées sur place
    for (const mot of gab.split('+')) { const q = CARRURES[mot]; if (!q) continue; const h = q.h || 1, b = q.b || 1; c.hanche *= h; c.l = c.l.map((v) => v * h); c.b = c.b.map((v) => v * b); c.r *= b; c.sx *= q.sx || 1; c.sy *= q.sy || 1; c.g *= q.g || 1; c.gj *= q.gj || 1; }
    return c;
  }

  /* ================= ATTITUDES =================
     garde(f), port(f) : ce qui change dans la pose de départ ; f = { fam, L, two }. Mêmes voies que dans gestes.js.
     vie(p, t, k) : ce que le souffle ajoute au repos ; bete : les mêmes intentions pour un corps qui n'est pas humain { lean, tilt, wa } */
  const HANCHE = [8.6, -22.6], pied = (r, l) => ({ fR: [r, 0, 0], fL: [l, 0, 0] }), par = (f, o) => o[f.fam] || o.lame;
  const ATTITUDES = {
    // le chef : l'arme plantée devant lui, les deux mains dessus
    fier: { garde: (f) => Object.assign({ y: .2, lean: -.05, tilt: -.07, twist: -.1, prise: 0, eye: 'angry' }, pied(-5.6, 6.8), par(f, { lance: { hR: [12, -29], wa: -1.54, hL: HANCHE }, jumelles: { hR: [-4.6, -21], wa: 2, hL: HANCHE, wb: 2.5 }, lame: { hR: [12, 1 - min(f.L, 33)], wa: 1.55, hL: [12.6, -.8 - min(f.L, 33)] } })), port: () => ({ lean: -.05, tilt: -.05, hL: HANCHE }), bete: { lean: -.05, tilt: -.06 } },
    // le désinvolte : l'arme sur l'épaule, une main sur la hanche
    epaule: { garde: (f) => Object.assign({ y: .8, lean: -.03, twist: -.2, tilt: -.02, prise: 0, behind: true, hL: HANCHE, eye: 'open' }, pied(-5, 8.4), par(f, { lance: { hR: [4.4, -32], wa: -2.62 }, jumelles: { hR: [-4, -20], wa: 2.3, behind: false, wb: 2.4 }, masse: { hR: [3.4, -31], wa: -2.36 }, lame: { hR: [4, -30.6], wa: -2.3 } })), port: () => ({ lean: -.03, hL: HANCHE, fR: [-5, 0, 0], fL: [6.6, 0, 0] }), bete: { lean: -.03, tilt: -.03, wa: -.5 } },
    // le bretteur : de profil, le bras tendu, l'autre en arrière
    escrime: { garde: (f) => Object.assign({ y: 2.6, lean: .05, twist: .7, tilt: -.03, prise: 0, hL: [-9.6, -39] }, pied(-9.4, 9.6), par(f, { lance: { hR: [12, -30], wa: -.1 }, jumelles: { hR: [16, -33], wa: -.16, wb: -2.3 }, masse: { hR: [14, -31], wa: -.6 }, lame: { hR: [16, -33], wa: -.18 } })), port: () => ({ lean: 0, tilt: -.05, hL: [-4.4, -25] }), bete: { lean: .02, wa: .5 } },
    // le chasseur : l'arme traîne derrière lui, l'autre main cherche la proie
    basse: { garde: (f) => Object.assign({ y: 4.6, lean: .32, tilt: -.16, twist: -.5, prise: 0, hL: [14, -29] }, pied(-10.6, 9), par(f, { lance: { hR: [-6.4, -24], wa: 2.92 }, jumelles: { hR: [-9, -24], wa: 3, hL: [14, -26], wb: -.5 }, masse: { hR: [-7.6, -22], wa: 2.62 }, lame: { hR: [-8, -23], wa: 2.74 } })), port: () => ({ lean: .1, tilt: -.03, eye: 'open' }), bete: { lean: .08, tilt: -.04, wa: .4 } },
    // le téméraire : l'arme au-dessus de la tête
    haute: { garde: (f) => Object.assign({ y: 1.6, lean: .08, twist: -.6, tilt: -.05, behind: true }, pied(-8.4, 8.6), par(f, { lance: { hR: [-1, -46], wa: .1, hL: [14, -41], prise: 0 }, jumelles: { hR: [-2, -47], wa: -.5, hL: [15, -28], wb: -.7 }, masse: { hR: [-1, -45], wa: -2.1 }, lame: { hR: [0, -46], wa: -2.4, hL: [14, -36] } })), port: () => ({ lean: .02, tilt: -.06, hL: HANCHE }), bete: { tilt: -.05, wa: -.5 } },
    // la brute : penchée, les bras ouverts, l'arme racle le sol
    brute: { garde: (f) => Object.assign({ y: 5, lean: .4, tilt: -.2, twist: -.2, prise: 0, hL: [16, -24], mouth: 'grin' }, pied(-10.6, 10.4), par(f, { lance: { hR: [8.4, -23], wa: .14 }, jumelles: { hR: [-9, -24], wa: 1.9, wb: .5 }, masse: { hR: [-8, -21], wa: 2.1 }, lame: { hR: [-8, -21.6], wa: 2.2 } })), port: () => ({ y: 1.6, lean: .18, tilt: -.08, hR: [-5.6, -21], hL: [11, -21], fR: [-6.4, 0, 0], fL: [6.4, 0, 0] }), vie: (p, t, k) => { p.y += .5 * k; p.lean += .015 * k; }, bete: { lean: .1, tilt: -.04, wa: .7 } },
    // le rempart : campé sur ses jambes, l'arme dressée entre lui et le danger
    mur: { garde: (f) => Object.assign({ y: 4, lean: .05, twist: -.4, tilt: .06 }, pied(-9.6, 9), par(f, { lance: { hR: [8.6, -25], wa: -.98 }, jumelles: { hR: [12, -28], wa: -1.1, hL: [15, -36], wb: -1.7 }, masse: { hR: [11.4, -28], wa: -1.2 }, lame: { hR: [12, -29], wa: -1.46, hL: [15, -34] } })), port: () => ({ y: .8, fR: [-6, 0, 0], fL: [6, 0, 0], tilt: .04 }), bete: { lean: -.02, tilt: .03, wa: -.35 } },
    // le sage : l'arme basse, une main derrière le dos
    calme: { garde: (f) => Object.assign({ y: 0, lean: -.02, twist: .2, prise: 0, hL: [-4.6, -24], eye: 'open' }, pied(-4.4, 4.6), par(f, { lance: { hR: [11, -27], wa: -1.52 }, jumelles: { hR: [-3.6, -20], wa: 1.9, wb: 2.8 }, lame: { hR: [6.4, -20.6], wa: .74 } })), port: () => ({ lean: -.02, hL: [-4.6, -24], fR: [-4, 0, 0], fL: [3.4, 0, 0] }), vie: (p, t, k) => { p.y -= .2 * k; }, bete: { wa: .7 } },
    // le renfrogné : bras croisés, l'arme calée contre l'épaule
    croise: { garde: (f) => Object.assign({ y: .2, lean: -.05, tilt: .03, prise: 0, farFront: false }, pied(-5.4, 5.4), par(f, { lance: { dos: [-1, -6, -2.1] }, jumelles: { hR: [9.6, -31], wa: -2.3, hL: [4, -30], wb: -.86, farFront: true }, lame: { dos: [3, -3, -2.2] } }), f.fam === 'jumelles' ? null : { hR: [9.4, -29.6], wa: -.5, hL: [1.6, -27.6], wb: -.4 }), port: (f) => ({ dos: f.fam === 'jumelles' ? undefined : f.fam === 'lance' ? [-1, -6, -2.1] : [3, -3, -2.2], lean: -.05, tilt: .03, hR: [8.6, -29.4], hL: [2.6, -28.4], fR: [-5, 0, 0], fL: [5, 0, 0], eye: 'las' }), bete: { lean: -.04, tilt: .04, wa: -.3 } },
    // le mage : une main levée, paume ouverte
    mage: { garde: (f) => Object.assign({ y: .6, lean: .02, tilt: -.08, twist: -.3, prise: 0, hL: [13, -47], farFront: true, eye: 'open' }, pied(-6, 6), par(f, { lance: { hR: [-5, -28], wa: -1.46 }, jumelles: { hR: [-6, -23], wa: 2.5, wb: -1.4 }, lame: { hR: [-6, -23], wa: 2.5 } })), port: () => ({ tilt: -.05, hL: [11, -32], lean: .02 }), vie: (p, t) => { p.hL = [p.hL[0] + .6 * sin(t * TAU), p.hL[1] + .9 * sin(t * TAU - 1)]; }, bete: { tilt: -.07, wa: -.35 } },
    // le dévot : l'arme droite devant le visage, les yeux clos
    priere: { garde: (f) => Object.assign({ y: .4, lean: .06, tilt: .16, prise: 0, eye: 'closed' }, pied(-3.8, 4), par(f, { lance: { hR: [9.6, -31], wa: -1.54, hL: [10, -27] }, jumelles: { hR: [9.6, -31], wa: -1.3, hL: [10.6, -30], wb: -1.8 }, lame: { hR: [9.6, -29], wa: -1.54, hL: [10, -26] } })), port: () => ({ lean: .06, tilt: .12, hR: [9, -28], hL: [10, -27], wa: -1.5, behind: false, eye: 'closed', fR: [-3.6, 0, 0], fL: [3.6, 0, 0] }), bete: { tilt: .08, wa: -.4 } },
    // le félin : presque à terre, prêt à bondir
    felin: { garde: (f) => Object.assign({ y: 8.4, lean: .64, tilt: -.4, twist: -.4, prise: 0, hL: [15, -14] }, pied(-12.6, 9.6), par(f, { lance: { hR: [2, -24], wa: -.06 }, jumelles: { hR: [-9, -29], wa: 3.3, wb: -.3 }, masse: { hR: [-6, -31], wa: -2.7, behind: true }, lame: { hR: [-9, -29], wa: 3.3 } })), port: () => ({ y: 2.4, lean: .2, tilt: -.12, fR: [-6.6, 0, 0], fL: [5, 0, 0] }), bete: { lean: .1, tilt: -.06, wa: .2 } },
    // le provocateur : l'arme pointée droit sur l'adversaire, le menton haut
    defi: { garde: (f) => Object.assign({ y: .4, lean: -.08, tilt: -.12, twist: .5, prise: 0, hL: HANCHE }, pied(-6, 7.4), par(f, { lance: { hR: [14, -37], wa: -.2 }, jumelles: { hR: [17, -39], wa: -.2, wb: 2.4 }, masse: { hR: [15, -38], wa: -.42 }, lame: { hR: [17, -39], wa: -.24 } })), port: () => ({ lean: -.07, tilt: -.1, hL: HANCHE }), bete: { lean: -.06, tilt: -.08, wa: .5 } },
    // le revers : la lame couchée le long de l'avant-bras
    revers: { garde: (f) => Object.assign({ y: 3.2, lean: .22, twist: .4, tilt: -.08, prise: 0, hL: [14, -27] }, pied(-9, 8.6), par(f, { lance: { hR: [9, -34], wa: 2.72, behind: true }, jumelles: { hR: [10, -35], wa: 2.7, wb: 2.5 }, masse: { hR: [10, -33], wa: 2.5 }, lame: { hR: [11, -35], wa: 2.66 } })), port: () => ({ lean: .08 }), bete: { lean: .05, wa: .9 } },
    // le nerveux : jamais immobile
    nerveux: { garde: () => Object.assign({ y: 3, lean: .24, tilt: -.06, hL: [14, -37] }, pied(-8, 7.4)), port: () => ({ y: 1, lean: .1, hL: [9, -30], fR: [-4, 0, 0], fL: [5, 0, 0] }), vie: (p, t) => { const b = sin(t * TAU * 2); p.y += .9 * b; p.hL = [p.hL[0], p.hL[1] + .7 * b]; }, bete: { lean: .04 } },
    // le las : tout pend, même l'arme
    las: { garde: (f) => Object.assign({ y: 1.8, lean: .22, tilt: .14, head: [.8, 1], prise: 0, hL: [9.4, -20], eye: 'open' }, pied(-5, 5.6), par(f, { lance: { hR: [11.6, -25], wa: -1.36 }, jumelles: { hR: [1, -19.6], wa: 1.7, wb: 1.4 }, lame: { hR: [4.6, -19.6], wa: .92 } })), port: () => ({ y: 1.2, lean: .18, tilt: .12, hL: [9, -20] }), vie: (p, t, k) => { p.y += .3 * k; }, bete: { lean: .05, tilt: .08, wa: .5 } },
    // le bon vivant : campé, ventre en avant, large sourire
    jovial: { garde: (f) => Object.assign({ y: .8, lean: -.08, tilt: -.05, prise: 0, hL: [15, -36], eye: 'happy', mouth: 'grin' }, pied(-7, 7), par(f, { lance: { hR: [-5, -27], wa: -1.42 }, jumelles: { hR: [-6, -24], wa: -2.2, wb: -1.2 }, lame: { hR: [2.6, -31], wa: -2.4, behind: true } })), port: () => ({ lean: -.08, tilt: -.04, hL: HANCHE, eye: 'open' }), vie: (p, t, k) => { p.y += .4 * k; p.lean -= .014 * k; }, bete: { lean: -.05, tilt: -.03, wa: -.4 } },
  };
  const attitude = (g) => { const M = maniere(g); return (M && ATTITUDES[M.att]) || null; };

  /* poser une pièce de ports.js dans le repère en cours ; t : le métal */
  function poserPort(P, ou, g, t, vent, p) {
    const M = maniere(g), f = M && t >= 0 && RIG.PORTS[ou][M[ou]]; if (!f) return false; const o = g.look && g.look.o;
    f(P, RIG.METALS[t], RIG.GLOWS[t], RIG.ARMURES.FORME[t], { c: etoffeDe(g), f: g.pal ? 'B' : undefined, w: vent || 0, ph: (p && (p.scarf ? p.scarf.ph : (p.ph || 0) * TAU)) || 0, o }); return true;
  }

  Object.assign(RIG, { poserPort, maniere, formeDe, armer, ficheArme, carrure, attitude, MANIERES: { ATTITUDES, CARRURES, SOBRES, hache } });
});
