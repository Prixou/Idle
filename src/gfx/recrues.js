/* recrues.js : le socle des recrues de la guilde. Une ESPÈCE = une fonction de dessin (corps, visage, équipement) inscrite par
   RC.espece(id, { … }). Une RECRUE = une espèce + cinq teintes + des choix + un ou deux accessoires. Tout le reste est commun :
   matières, regards, bouches, arme tenue, casque, plaques d'armure, gestes. Mode d'emploi : docs/GUILDE-DESSIN.md.
   Une recrue regarde vers la DROITE, comme les gens. Origine au sol, entre les pieds ; y négatif vers le haut. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, hex, lerp, clamp, xf, mul, ap, ik, chain, spline, BY, SOFTMETAL, METALS, GLOWS, GEMMES, ARMES, ARMURES } = RIG, { K, ACTORS } = RIG.CLIPS;
  const PI = Math.PI, TAU = PI * 2, { sin, cos, min, max, abs, hypot, atan2 } = Math;

  /* ================= TEINTES =================
     Une teinte = le trait, puis six tons du plus sombre au plus clair ; la couleur tourne (ombres froides, lumières chaudes ou l'inverse).
     Toute matière commune (hRoux, m3, ruPierre, wood, scarf…) peut aussi servir de teinte. */
  const TEINTES = {
    // végétal
    mousse: '#0d1a14 #1a3324 #2c5231 #48773b #74a04a #a9c866 #e2eea0', feuille: '#0a2018 #12402c #1c6440 #35924c #68bd56 #aade72 #ecfaba', olive: '#191a0c #2f3116 #4e4f1f #76742c #a39e45 #cfc76c #f3efb0',
    poison: '#141e06 #28400a #427010 #68a41a #9ad434 #ccf46c #f8ffc4', jade: '#06241a #0d4632 #167050 #2a9c70 #5cc694 #a2e6bc #e8fce6', ecorce: '#170d10 #2e1c1e #4c322a #6e4e38 #947250 #ba9a72 #e2c8a0',
    // eau, ciel, froid
    turquoise: '#062426 #0c4646 #12706a #20a08c #4ccca8 #98ecc8 #e6fff0', petrole: '#061820 #0c303c #144e5c #22747e #46a09e #86ccc0 #d6f4e4', ocean: '#06182c #0c2f50 #125078 #1d7ba0 #3dabc0 #84d8d8 #dcfaf0',
    ciel: '#152a50 #264a80 #3a74b4 #5c9fd8 #8ac6ee #bfe6fa #f4fdff', roi: '#080c38 #101a64 #1c3098 #3054ca #5484ec #90b8fa #dcf0ff', minuit: '#070618 #110f30 #1e1c50 #343278 #5450a4 #807cd0 #bcbaf2',
    glace: '#10305a #1f5c90 #3c90c4 #6cc2e6 #a4e4f6 #d4f8fc #ffffff', neige: '#2a3450 #52648a #8098ba #acc4dc #d2e4f2 #eef8fc #ffffff', brume: '#0c2a5a #143c78 #2460a4 #3e8cca #6cbce6 #aae4f8 #effdff',
    // violets, roses
    violette: '#1c0a30 #351456 #572280 #8038aa #ac5cce #d48ee8 #f8ccfa', lavande: '#221c44 #443a76 #6c60a4 #9890cc #c0baea #e0dcfa #fbfaff', prune: '#22081e #421036 #6c1c50 #9a306a #c65484 #e888a0 #fcc8c8', rose: '#3c1230 #6e2450 #a63e70 #d86890 #f29ab0 #fcc6cc #fff0ea',
    // rouges, orangés, jaunes
    vin: '#1e0410 #3c0a1e #62122c #8e2240 #b84258 #de7a80 #f8bcb4', rouge: '#2c0612 #560c1a #8a1520 #c22a28 #e8553c #f98e62 #ffd0a0', corail: '#3a0e14 #701c20 #aa3228 #dc5a3a #f58a5a #fcbc88 #fff0cc', brique: '#260c10 #481a1a #733024 #a04c30 #c87248 #e6a070 #fad4a6',
    argile: '#2c1210 #582822 #8a4634 #b66c4c #d8986e #f0c49a #fcead0', citrouille: '#34100a #64200c #9c3c0e #d46614 #f4942c #fcc45c #fff0a8', miel: '#301604 #5e300a #945612 #c8861e #ecb63c #fadc70 #fff8c0', citron: '#3a2c06 #6c560e #a88c16 #dcc02c #f6e456 #fff596 #ffffe0', lave: '#2a0408 #5a0a0c #9c1a0c #dc4210 #fa8420 #ffc84c #fff6b0',
    // poils, cuirs, terres
    chataigne: '#1e0a0c #3e1616 #682820 #94442c #be6a40 #e09a62 #f8cc94', cuir: '#1c0d0e #3a1c1a #5e3226 #865034 #ac7448 #d09e6a #f0cc9a', sable: '#2c1c18 #54382e #826046 #ae8c62 #d4b886 #eedcaa #fff8da', creme: '#33242a #624a48 #96786a #c4a890 #e4d0b4 #f8ecd4 #ffffff', os: '#2a2230 #524652 #847478 #b4a89c #d8d0bc #f2ecd6 #ffffff',
    // gris qui ne sont pas gris
    encre: '#05040c #0e0c1a #1b182c #2d2a44 #484566 #6c6a90 #a2a2c2', charbon: '#060508 #100e14 #1e1a22 #302a32 #48404a #685e66 #988e90', ardoise: '#10131e #212838 #364256 #526278 #788a9e #a6b6c4 #dce6ec', souris: '#16131c #2c2836 #484456 #6a667c #928ea6 #bcb8ca #e8e6ee', granit: '#1a1620 #342c3c #544a58 #7c7078 #a49a98 #cac2b8 #f0ead8', cendre: '#18141e #30293a #4c4456 #706878 #98929e #c2bec4 #ecebea', fumee: '#1c1a2a #363448 #56546c #7c7c94 #a8a8ba #d0d0da #f6f6f8',
    // lueurs (cinquième teinte)
    braise: '#5a1008 #a81c08 #e04410 #fa7c1c #ffb43c #ffe07c #ffffe0', feuOr: '#6a3a08 #a86410 #dc9420 #fac440 #ffe480 #fff8c8 #ffffff', feuBleu: '#14207c #2038c0 #2c70ec #48acfc #88dcff #ccf8ff #ffffff', feuVert: '#0a4420 #107a30 #20b048 #58dc60 #a0f888 #dcffc0 #ffffff', feuRose: '#6a0c50 #a81878 #dc3c9c #f874bc #ffacd8 #ffdcec #ffffff', feuViolet: '#30107c #5020b8 #7c40e4 #a878fa #d0b0ff #ecdcff #ffffff', feuGlace: '#0c4c74 #1480a8 #28b8d0 #60e4e4 #a8fcf0 #e0fffa #ffffff', lune: '#3a3c70 #6468a8 #989cd8 #c4c8f4 #e4e8ff #f8faff #ffffff',
  };
  const VUES = new Map();
  function teinte(nom) { // → { n, ramp, line, lit }, comme une matière
    let v = VUES.get(nom); if (v) return v; const s = TEINTES[nom];
    if (s) { const [l, ...r] = s.split(' ').map(hex); v = { n: r.length, ramp: r, line: l, lit: l.map((c, i) => lerp(c, r[1][i], .55)) }; } else { const m = BY[nom]; if (!m) throw new Error('teinte inconnue : ' + nom); v = { n: m.n, ramp: m.ramp, line: m.line, lit: m.lit }; }
    VUES.set(nom, v); return v;
  }

  /* ================= MATIÈRES =================
     Quatre teintes A B C D, trois finitions chacune : mate (A), luisante (Al), métallique (Am). Une cinquième teinte, G, brille.
     Ces matières n'ont pas de couleur à elles : le crayon lit celles de la recrue (voir RIG.palette et draw dans crayon.js). */
  const LETTRES = ['A', 'B', 'C', 'D'], GRIS = ['#303038', '#50505a', '#74747e', '#9a9aa2', '#c4c4ca', '#f0f0f4'];
  for (const s of LETTRES) { mat(s, '#18181e', GRIS, { amb: .2, dif: .64 }); mat(s + 'l', '#18181e', GRIS, { amb: .16, dif: .62, spec: .5, pow: 13 }); mat(s + 'm', '#18181e', GRIS, { curve: SOFTMETAL }); }
  mat('G', '#303038', GRIS, { emit: true });
  const PALS = new Map(), NORME = 'souris|creme|cuir|gold|braise';
  /* cle : cinq teintes séparées par des barres ; rend un tableau numéro de matière → couleurs. Les teintes manquantes prennent celles de NORME */
  RIG.palette = (cle) => { let p = PALS.get(cle); if (p) return p; p = []; const n = NORME.split('|'), c = cle.split('|'); for (let i = 0; i < 5; i++) { const v = teinte(c[i] || n[i]); if (i < 4) for (const f of ['', 'l', 'm']) p[BY[LETTRES[i] + f].id] = v; else p[BY.G.id] = Object.assign({ emit: true }, v); } if (PALS.size > 600) PALS.clear(); PALS.set(cle, p); return p; };

  /* ================= OUTILS DE DESSIN ================= */
  /* exécute f dans un repère posé sur le repère en cours ; dedans, P.use(null) revient à ce repère. S'emboîte autant qu'on veut */
  function dans(P, T, f) { const B = P.B, T0 = P.T; P.B = mul(P.T, T); P.T = P.B; f(P); P.B = B; P.T = T0; }
  const gros = (P) => P.echelle() > 1.6, doubler = (r) => r.flatMap((l) => { const d = l.replace(/./g, '$&$&'); return [d, d]; });
  /* motif posé pixel par pixel ; à grande échelle chaque pixel double. cle : lettre → [matière, ton] ; { ...ENCRE, … } pour compléter */
  const ENCRE = { k: ['ink', .1], b: ['ink', .4], w: ['eyewhite', .9], v: ['eyewhite', .3], m: ['maw', .5], n: ['maw', .1], t: ['maw', .9], f: ['fang', .95], o: ['gold', .8], g: ['G', .6], h: ['G', .95], a: ['A', .5], c: ['A', .8] };
  const poser = (P, r, x, y, cle) => P.stamp(P.fin ? RIG.agrandir(r, RIG.facteur(P)) : gros(P) ? doubler(r) : r, x, y, cle || ENCRE);
  const nette = (P, t = '') => (P.echelle() > 1.6 ? t : ''); // pour réserver un détail au grand format : if (RC.gros(P)) …

  /* --- regards : [œil proche, œil lointain] ; l'état change le dessin, le style garde le caractère ---
     yeux(P, style, x, y, etat, { e: écart de l'œil lointain (0 : un seul œil), c: couleur de l'iris [matière, ton], s: sourcils [matière, ton] }) ; x, y : centre de l'œil proche */
  const OEIL = {
    rond: [['.ww.', 'wwik', 'wwkk', '.ww.'], ['ww', 'ik', 'kk', 'ww']], grand: [['kkk', 'wik', 'vkk'], ['kk', 'ik', 'kk']], point: [['ck', 'kk'], ['k', 'k']], perle: [['.kk.', 'kwkk', 'kkkk', '.kk.'], ['kk', 'wk', 'kk', 'kk']], lourd: [['pppp', 'kkkk', 'wwik'], ['pp', 'kk', 'ik']],
    fente: [['.ii.', 'iiki', 'iiki', '.ii.'], ['ii', 'ki', 'ki', 'ii']], lueur: [['gg.', 'ghh', '.gg'], ['g.', 'hh', 'gg']], braise: [['.g.', 'ghg', '.g.'], ['g', 'h', 'g']], vide: [['.kk.', 'kkgk', 'kghg', '.kgk'], ['kk', 'gk', 'hg', 'kk']], croix: [['k.k', '.k.', 'k.k'], ['k.k', '.k.', 'k.k']], bouton: [['.ii.', 'ikii', 'iiki', '.ii.'], ['ii', 'ki', 'ik', 'ii']],
    cyclope: [['..wwww..', '.wwwwww.', 'wwwiiiww', 'wwwikkiw', 'wwwikkiw', '.wwiiiw.', '..wwww..'], null], facette: [['.kbk.', 'kwbkk', 'kbkkk', 'kkkkk', '.kkk.'], ['kbk', 'wkk', 'kkk', '.k.']], etoile: [['..w..', 'wwwww', '.wkw.', '.w.w.'], ['.w.', 'www', 'w.w']], trait: [['kkk'], ['kk']],
  };
  const PAUPIERES = { blink: [['kkk'], ['kk']], closed: [['k..k', '.kk.'], ['k.', '.k']], happy: [['.kk.', 'k..k'], ['kk', '.k']], hurt: [['kk.', '.kk', 'kk.'], ['.k', 'k.', '.k']] };
  const cadre = (r) => [r.reduce((m, l) => max(m, l.length), 0) / 2, r.length / 2];
  function yeux(P, style, x, y, etat = 'open', o = {}) {
    const e = o.e == null ? 5 : o.e, cle = Object.assign({}, ENCRE, { i: o.c || ['iris', .6], p: o.p || ['A', .3] }, style === 'cyclope' || style === 'fente' || style === 'bouton' ? { i: o.c || ['gold', .75] } : null), brille = style === 'lueur' || style === 'braise' || style === 'vide';
    if (P.fin && (RIG.aOeil(style) || !OEIL[style])) { // image fine : un vrai œil, avec sa paupière
      const c = { etat, c: o.c || (style === 'cyclope' || style === 'fente' || style === 'bouton' ? ['gold', .75] : null), p: o.p, s: o.s, k: o.k }, S = RIG.aOeil(style) ? style : 'rond'; RIG.oeil(P, S, x, y, c); if (e && style !== 'cyclope') RIG.oeil(P, S, x + e, y, Object.assign({ loin: true }, c)); return cadre((OEIL[style] || OEIL.rond)[0])[0];
    }
    if (!brille && style !== 'croix' && style !== 'etoile') { RIG.oeilNoir(P, style, x, y, { etat, e, c: o.c || (cle.i), k: o.k }); return 2; }
    let S = OEIL[style] || OEIL.rond; const f = PAUPIERES[etat]; if (f) { S = f; if (brille) cle.k = ['G', .7]; }
    const met = (r, cx) => { if (!r) return; const [w, h] = cadre(r), z = gros(P) ? 1 : 0; poser(P, r, cx - w - z * .01, y - h, cle); };
    met(S[0], x); if (e && S[1]) met(S[1], x + e); const [w, h] = cadre(S[0]), sc = { k: o.s || ['ink', .1] };
    if (etat === 'angry') { poser(P, ['kk..', '.kkk'], x - 2, y - h - 1.6, sc); if (e && S[1]) poser(P, ['..k', 'kk.'], x + e - 1.4, y - h - 1.6, sc); }
    else if (etat === 'sad') { poser(P, ['..kk', 'kk..'], x - 2, y - h - 2.4, sc); if (e && S[1]) poser(P, ['k.', '.k'], x + e - 1, y - h - 2.4, sc); }
    else if (etat === 'wide') { poser(P, ['.kk.'], x - 2, y - h - 3, sc); if (e && S[1]) poser(P, ['kk'], x + e - 1, y - h - 3, sc); }
    else if (o.s && !f) { poser(P, ['kkk'], x - 1.6, y - h - 2, sc); if (e && S[1]) poser(P, ['kk'], x + e - 1, y - h - 2, sc); }
    return w;
  }
  /* --- bouches : x, y au centre ; etat : '' (repos), yell, grin, sad, talk --- */
  const BOUCHE = {
    trait: { '': ['kkk'], yell: ['kkk', 'mtm', '.k.'], grin: ['...k', 'kkk.'], sad: ['.kk.', 'k..k'], talk: ['kkk', '.m.'] }, sourire: { '': ['kkkk'], yell: ['kkkk', 'fnnf', 'nmmn', '.kk.'], grin: ['kfkf', '.kk.'], sad: ['.kk.', 'k..k'], talk: ['kkkk', '.mm.'] },
    crocs: { '': ['kkkkk', 'f...f'], yell: ['fkkkf', 'nmmmn', 'ftttf', '.kkk.'], grin: ['k...k', 'fkkkf'], sad: ['.kkk.', 'k...k'], talk: ['fkkkf', '.mmm.'] }, dents: { '': ['kwkwk'], yell: ['wkwkw', 'nmmmn', 'wkwkw'], grin: ['k...k', 'wkwkw'], sad: ['.kkk.', 'kw.wk'], talk: ['wkwkw', '.mmm.'] },
    large: { '': ['kkkkkkkk', '.f.f..f.'], yell: ['kkkkkkkk', 'nmmttmmn', '.kkkkkk.'], grin: ['kfkffkfk', '.kkkkkk.'], sad: ['.kkkkkk.', 'k......k'], talk: ['kkkkkkkk', '.nmmmmn.'] }, cousue: { '': ['k.k.k.k', 'kkkkkkk', 'k.k.k.k'], yell: ['kkkkk', 'nmmmn', 'kkkkk'], grin: ['k.k.k.k', 'kkkkkkk', '.k.k.k.'] },
  };
  function bouche(P, style, x, y, etat = '', cle) { if (P.fin) return RIG.levres(P, RIG.aLevres(style) ? style : 'trait', x, y, etat, cle); const B = BOUCHE[style] || BOUCHE.trait, r = B[etat] || B[''], [w, h] = cadre(r); poser(P, r, x - w, y - h, cle ? Object.assign({}, ENCRE, cle) : ENCRE); }

  /* --- grains ---
     ce dont sont faites les teintes A B C D d'une espèce (ou d'une tête), quand l'image est fine : voir RIG.GRAIN. « - » : lisse */
  const GRAINS = {}, grains = (s) => { const g = {}; s.split(' ').forEach((n, i) => { if (n === '-') return; const l = LETTRES[i]; g[l] = n; if (n === 'poil' || n === 'plume' || n === 'ecaille' || n === 'bois' || n === 'pierre') g[l + 'l'] = n; }); for (const l of LETTRES) g[l + 'm'] = 'metal'; return g; };
  const LISTE = {
    'poil poil tissu peau': 'canide cornu gros rongeur louveteau trois-souris souris-dents chimere cerbere sphinge sauvage roi-singe araignee araignee-conteuse', 'poil poil poil peau': 'voltige', 'peau tissu tissu poil': 'centaure pegase', 'plume plume tissu -': 'oiseau', 'ecaille cuir tissu -': 'dragonneau serpent vieux-dragon', 'ecaille cuir - -': 'tortue', '- poil tissu -': 'insecte',
    'pierre pierre tissu pierre': 'golem colosse-kit planton', 'bois feuillage tissu bois': 'arbre', 'peau peau tissu cuir': 'champignon pieuvre escargot baleine main-geant astre lune-assise courge pot bernard', 'lin tissu tissu bois': 'epouvantail', 'bois tissu tissu cuir': 'coffre trone comtoise marionnette cheval-manege', 'metal bois tissu cuir': 'outil automate armure-vide flamme', 'tissu tissu tissu cuir': 'vetement fantome petite-ombre peche', 'lin lin tissu cuir': 'dette',
  };
  for (const s in LISTE) for (const e of LISTE[s].split(' ')) GRAINS[e] = grains(s);
  const MUES = { plume: 'hibou corbeau coq canard autruche paon pelican manchot rapace heron perroquet pigeon horus', ecaille: 'lezard crocodile tortue dragon cameleon poisson', peau: 'grenouille marteau axolotl elephant rhinoceros talos', lisse: '' }, MUE = {}; for (const m in MUES) for (const t of MUES[m].split(' ')) if (t) MUE[t] = grains(m + ' ' + m + ' tissu -');
  const POIL = grains('poil poil tissu peau'), mue = (t) => MUE[t] || POIL;

  /* --- membres --- */
  /* les galbes d'un membre à l'échelle fine : [[t, dos, face], …], à multiplier par le rayon */
  const GALBE = { haut: [[0, 1.2, 1.16], [.3, 1.34, 1.22], [.75, 1.04, 1.02], [1, 1.04, 1]], bas: [[0, 1.04, 1], [.28, 1.22, 1.06], [.7, .92, .86], [1, .8, .82]], cuisse: [[0, 1.4, 1.4], [.3, 1.5, 1.34], [.8, 1.06, 1.06], [1, 1.02, 1.08]], mollet: [[0, 1, 1.06], [.26, 1.24, 1], [.7, .86, .82], [1, .76, .8]] };
  /* bras ou patte à deux segments, de l'épaule s à la main h ; o : { sens, main (rayon, 0 : aucune), mm (matière de la main), bias, l (longueur d'un segment), edge } */
  function bras(P, m, s, h, r = 2, o = {}) {
    const d = hypot(h[0] - s[0], h[1] - s[1]), l = max(d * .54, o.l || 0), k = ik(s[0], s[1], h[0], h[1], l, l, o.sens || 1), bias = o.bias || 0;
    if (P.fin) { P.begin(1).membre(s[0], s[1], k.x, k.y, GALBE.haut, r).membre(k.x, k.y, h[0], h[1], GALBE.bas, r).commit(m, { bias, edge: o.edge, shadow: [1, 1, .16] }); const id = [P.order]; P.sillon([[k.x - r * .7, k.y - r * .3], [k.x + r * .5, k.y + r * .4]], r * .3, .1, id);
      const q = o.main == null ? r * 1.3 : o.main; if (q) { const a = atan2(h[1] - k.y, h[0] - k.x), c = cos(a), z = sin(a); P.begin(.5).ball(h[0], h[1], q, q * .94, a).ball(h[0] + c * q * .5 - z * q * .3, h[1] + z * q * .5 + c * q * .3, q * .62).commit(o.mm || m, { bias: bias + .04, edge: 1 }); const im = [P.order]; if (q > 1.6) for (const d of [-.36, .06, .48]) P.sillon([[h[0] + c * q * .15 - z * q * d, h[1] + z * q * .15 + c * q * d], [h[0] + c * q * 1.05 - z * q * d, h[1] + z * q * 1.05 + c * q * d]], .3, .2, im); } return k; }
    P.begin(.8).limb(s[0], s[1], r * 1.12, k.x, k.y, r).limb(k.x, k.y, r, h[0], h[1], r * .92).commit(m, { bias, edge: o.edge, shadow: [1, 1, .16] }); const q = o.main == null ? r * 1.3 : o.main; if (q) P.begin().ball(h[0], h[1], q).commit(o.mm || m, { bias: bias + .04 }); return k;
  }
  /* le pied i sur nb pendant la marche : [avance, levée], à ajouter à sa place de repos */
  function pas(p, i, nb = 2, ampl = 5, haut = 3) { const u = ((p.m + i / nb) % 1 + 1) % 1, dx = u < .6 ? ampl - 2 * ampl * u / .6 : -ampl + 2 * ampl * (u - .6) / .4, dy = u < .6 ? 0 : -haut * sin((u - .6) / .4 * PI); return [dx * p.ma, dy * p.ma]; }
  /* une jambe : hanche h, pied au repos f (au sol), longueurs l1 l2 ; o : { sens, pied: [longueur, hauteur], mp, bias } */
  function jambe(P, m, h, f, l1, l2, r = 2.2, o = {}) {
    const [L, H] = o.pied || [5, 3], k = ik(h[0], h[1], f[0], f[1] - H, l1, l2, o.sens == null ? -1 : o.sens), b = o.bias || 0; if (P.fin) P.begin(1).membre(h[0], h[1], k.x, k.y, GALBE.cuisse, r * .92).membre(k.x, k.y, k.ex, k.ey, GALBE.mollet, r).commit(m, { bias: b }); else P.begin(.8).limb(h[0], h[1], r * 1.15, k.x, k.y, r).limb(k.x, k.y, r, k.ex, k.ey, r * .9).commit(m, { bias: b });
    if (L) P.begin(.6).poly(spline([[k.ex - L * .42, k.ey - .6], [k.ex + L * .1, k.ey - 1], [k.ex + L * .62, k.ey + H * .5], [k.ex + L * .62, k.ey + H], [k.ex - L * .46, k.ey + H]], true, 3), { bevel: 1.6, curve: .4 }).commit(o.mp || m, { bias: b }); if (P.fin && L && H > 1.6) { const id = [P.order]; P.sillon([[k.ex - L * .44, k.ey + H - .5], [k.ex + L * .6, k.ey + H - .5]], .45, .2, id); P.sillon([[k.ex + L * .22, k.ey + H * .2], [k.ex + L * .34, k.ey + H * .7]], .35, .14, id); } return k;
  }

  /* ================= L'ÉQUIPEMENT ================= */
  const genre = (g) => (g && g.arme >= 0 ? g.famille || 'lame' : 'nu');
  /* l'arme tenue : main en (x, y), angle a, dans le repère en cours. o : { k: taille, seconde: [x, y, a] pour les jumelles } */
  function arme(P, g, x, y, a, o = {}) {
    if (!(g.arme >= 0)) return; const k = o.k || 1, f = g.famille || 'lame'; if (f === 'jumelles' && o.seconde) dans(P, xf(o.seconde[0], o.seconde[1], o.seconde[2], k), () => RIG.armer(P, g, null, 1)); dans(P, xf(x, y, a, k), () => RIG.armer(P, g, null));
  }
  /* le casque sur une tête de centre (x, y) et de rayon r, inclinée de a : l'accessoire de tête reste, le métal s'y ajoute à la manière de la personne (ports.js).
     Rend vrai si un vrai casque cache tout (quelqu'un sans manière). port : la pièce de métal seule, pour les têtes qui posent leur accessoire ailleurs.
     Une personne qui a sa manière est dessinée avec g.casque = −1 (rien ne lui cache la tête) et g.cq = le métal de sa coiffe. */
  const port = (P, g, p, x, y, r, a = 0) => { if (g.cq >= 0) dans(P, mul(xf(x, y, a, r / 6.4), xf(-.6, 8.4)), () => RIG.poserPort(P, 'tete', g, g.cq, p.v, p)); else if (g.casque >= 0) coiffe(P, g, p, x, y, r, a); };
  const nuTete = (g) => (g.cq == null && RIG.maniere(g) ? Object.assign({}, g, { casque: -1, cq: g.casque }) : g);
  function coiffe(P, g, p, x, y, r, a = 0) { if (g.cq >= 0) { acc(P, g, p, 'tete', x + sin(a) * r, y - cos(a) * r, a, r / 6.4); port(P, g, p, x, y, r, a); return false; } if (g.casque >= 0) { dans(P, mul(xf(x, y, a, r / 6.4), xf(-.6, 8.4)), () => ARMURES.casque(P, g.casque, null)); return true; } acc(P, g, p, 'tete', x + sin(a) * r, y - cos(a) * r, a, r / 6.4); return false; }
  const rang = (g) => (g.armure >= 0 ? ARMURES.FORME[g.armure] : -1), metal = (g) => (g.armure >= 0 ? METALS[g.armure] : null);
  /* une plaque d'armure ; ne fait rien sans armure. o : { lisse, bv, cv, bias, filet: [[x, y], …] gravé qui luit dès le mithril, sh, only } */
  function plaque(P, g, pts, o = {}) {
    if (!(g.armure >= 0)) return 0; const id = P.begin().poly(o.lisse === false ? pts : spline(pts, true, 3), { bevel: o.bv || 2.4, curve: o.cv == null ? .6 : o.cv }).commit(METALS[g.armure], { shadow: o.sh || [0, 1, .22], bias: o.bias || 0, only: o.only, edge: o.edge });
    if (o.filet) P.path(o.filet, rang(g) >= 3 ? GLOWS[g.armure] : METALS[g.armure], rang(g) >= 3 ? .55 : .12); return id;
  }
  /* l'ornement qui dit le métal, à poser sur une plaque ou une épaule : rivet, clous, plumet, aile, épines, étoile. a : direction où il pointe (0 : vers le haut) */
  function ornement(P, g, x, y, a = 0, k = 1) {
    if (!(g.armure >= 0)) return; const m = METALS[g.armure], q = GLOWS[g.armure], M = RIG.maniere(g), f = M ? -1 : rang(g); if (M) { if (M.epaule && M.epaule !== 'bande') dans(P, xf(x, y, a, k * .72), () => RIG.poserPort(P, 'epaule', g, g.armure, 0, null)); return; } // son épaule à lui
    dans(P, xf(x, y, a, k), () => {
      if (f === 0) P.begin().ball(0, 0, 1.4).commit(m, { edge: 1 }); else if (f === 1) { P.dot(-2, 0, m, .95); P.dot(0, -.6, m, .95); P.dot(2, 0, m, .95); } else if (f === 2) { P.begin().lock(0, 0, -4, -7, 3, -1.6).commit('cloth'); P.begin().ball(0, 0, 1.3).commit('gold', { edge: 1 }); }
      else if (f === 3) for (const [X, Y, w] of [[-7, -3, 3], [-5.6, -6, 3], [-2.6, -8, 3]]) P.begin().lock(0, 0, X, Y, w, -1).commit(m, { bias: .06 }); else if (f === 4) for (const [X, Y] of [[-6, -4], [-1.4, -8.4], [3.6, -5]]) P.begin().poly([[X * .2 - 1.6, 0], [X, Y], [X * .2 + 1.6, 0]], { bevel: 1.2 }).commit(m, { bias: .06 });
      else { P.begin().poly([[0, -6.4], [1.1, -1.6], [4.4, 0], [1.1, 1.4], [0, 5], [-1.1, 1.4], [-4.4, 0], [-1.1, -1.6]], { bevel: 1 }).commit(m); P.dot(0, 0, q, .95); }
    });
  }

  /* ================= ACCESSOIRES =================
     ACC[nom] = { ou, f(P, p, g) } : dessiné dans son repère, à la taille d'une tête de rayon 6,4. L'espèce dit où il va.
     ou : tete (origine au sommet du crâne), visage (entre les yeux), cou (milieu du cou), dos (entre les épaules), main (paume libre, vers le haut), sol (posé à côté), autour (centre du corps) */
  const ACC = {};
  const accessoire = (nom, ou, f) => { if (ACC[nom]) throw new Error('accessoire déjà défini : ' + nom); ACC[nom] = { ou, f }; };
  function acc(P, g, p, ou, x, y, a = 0, k = 1) { let n = 0; for (const nom of (g.look && g.look.a) || []) { const A = ACC[nom]; if (A && A.ou === ou) { dans(P, xf(x, y, a, k), () => A.f(P, p, g)); n++; } } return n; }
  const porte = (g, ou) => ((g.look && g.look.a) || []).some((n) => ACC[n] && ACC[n].ou === ou);

  /* ================= GESTES =================
     La pose p que reçoit une espèce :
       x, y     déplacement du corps (y négatif : il monte) ; s : étirement en hauteur (garder le volume : largeur / √s) ; lean : inclinaison
       m, ma    phase (0 à 1) et ampleur (0 à 1) de la marche, pour RC.pas ; ph : phase continue de ce qui flotte (0 à 1, en boucle)
       hx, hy   déplacement de la main de l'arme depuis sa place de repos ; wa : angle de l'arme (0 : vers l'avant, −1,57 : vers le haut)
       h2x, h2y, wb   la même chose pour l'autre main
       tx, ty, tilt   déplacement et inclinaison de la tête ; v : vitesse ressentie par ce qui traîne derrière (−1 à 1, positif : tiré vers l'arrière)
       oeil     open, blink, angry, happy, closed, wide, hurt, sad ; bouche : '', yell, grin, sad, talk ; fx : 0 à 1, effort ou magie en cours ; dort : il dort */
  const BASE = { x: 0, y: 0, s: 1, lean: 0, m: 0, ma: 0, ph: 0, hx: 0, hy: 0, wa: 0, h2x: 0, h2y: 0, wb: 0, tx: 0, ty: 0, tilt: 0, v: 0, oeil: 'open', bouche: '', fx: 0 };
  const GARDE = { nu: 0, lame: -1.02, masse: -1.25, jumelles: -.55, lance: -.2 }, GARDE2 = -.9;
  /* élan, impact, retour : [main x, main y, angle de l'arme] avant et à l'impact */
  const COUPS = {
    nu: [[[-5, -3, 0], [9, -1, 0]], [[-6, 2, 0], [9, -4, 0]]], lame: [[[-6, -9, -2.5], [7, 2, .42]], [[-7, 3, 1.15], [7, -6, -.72]]], masse: [[[-5, -11, -2.95], [8, 3, .5]], [[-7, -5, -2.5], [9, 0, .12]]], jumelles: [[[-6, -5, -1.7], [8, 0, .28]], [[-4, 3, .9], [9, -4, -.5]]], lance: [[[-9, 1, -.12], [11, 0, -.02]], [[-8, -5, .16], [11, 2, .16]]],
  };
  const boucle = (n, fps, f, o) => Object.assign({ n, fps, loop: true, pose: (t, g) => Object.assign({}, BASE, { wa: GARDE[genre(g)], wb: GARDE2, ph: t }, f(t, g)) }, o);
  /* sa façon de se tenir, ajoutée à la pose tant qu'il ne frappe pas */
  const tient = (p, g) => { const A = RIG.attitude(g), b = A && A.bete; if (!b || p.dort || p.fx > 0 || p.oeil === 'hurt') return p; p.lean += b.lean || 0; p.tilt += b.tilt || 0; if (b.wa && g.arme >= 0) p.wa += b.wa * .7; return p; };
  const cligne = (t, a = .86) => (t > a && t < a + .09 ? 'blink' : 'open');
  function coup(i, o) { // i : 0 ou 1, le premier ou le second coup
    const h = .4, H = .56; return Object.assign({ n: 20, fps: 28, hit: h, next: 'repos', pose(t, g) {
      const k = genre(g), [a, b] = COUPS[k][i], r = GARDE[k], q = (j, z) => K(t, [[0, z], [.24, a[j], 'o'], [h, b[j], 'i2'], [H, b[j] * (j === 2 ? 1.12 : .8), 'o'], [1, z]]), f = o.fort || 1;
      return Object.assign({}, BASE, { ph: (t * 1.4) % 1, hx: q(0, 0), hy: q(1, 0), wa: q(2, r), h2x: K(t, [[0, 0], [.24, 3, 'o'], [h, -4, 'i2'], [H + .08, 8, 'i2'], [1, 0]]), h2y: K(t, [[0, 0], [.24, -4, 'o'], [H + .06, 1, 'i2'], [1, 0]]), wb: K(t, [[0, GARDE2], [.3, -1.9, 'o'], [H + .06, .3, 'i2'], [1, GARDE2]]),
        x: K(t, [[0, 0], [.24, -4 * f, 'o'], [h, 6 * f, 'i2'], [.64, 5 * f], [1, 0]]), y: i ? K(t, [[0, 0], [.24, 1], [h, -3, 'i2'], [.7, 0], [1, 0]]) : 0, lean: K(t, [[0, 0], [.24, -.17, 'o'], [h, .24, 'i2'], [.64, .16], [1, 0]]), s: K(t, [[0, 1], [.24, 1.07, 'o'], [h, .92, 'i2'], [.6, .98], [1, 1]]),
        tx: K(t, [[0, 0], [.24, -1], [h, 1.6, 'i2'], [1, 0]]), v: K(t, [[0, 0], [.24, -.6, 'o'], [h, 1, 'i2'], [.7, -.3], [1, 0]]), oeil: 'angry', bouche: t > .22 && t < .66 ? 'yell' : '', fx: K(t, [[0, 0], [h, 1, 'i2'], [1, 0]]) });
    } });
  }
  /* allure : pas (marche), saut (rebondit), flotte (plane et ondule), vole (bat des ailes), rampe (glisse et se tasse) */
  function gestes(allure = 'pas', o = {}) {
    const vol = allure === 'flotte' || allure === 'vole', haut = o.haut || (vol ? 3 : 9);
    const repos = (t) => { const b = sin(t * TAU), q = sin(t * TAU - .8); return vol ? { y: -haut * .5 * (1 + b) * .8, s: 1 + .015 * q, lean: .02 * q, hy: .8 * q, h2y: .8 * sin(t * TAU - 1.4), ty: .4 * q, v: .1 * b, oeil: cligne(t) } : { s: 1 + .028 * b, hy: -.7 * q, h2y: -.7 * sin(t * TAU - 1.2), ty: -.5 * q, tilt: .02 * q, v: .06 * b, oeil: cligne(t) }; };
    const avance = (f) => (t) => { // f : 1 la course, .55 la marche
      const w = t * TAU; if (allure === 'saut') { const u = sin(t * PI); return { y: -haut * f * u * u, s: K(t, [[0, .82], [.2, 1.14, 'o'], [.7, 1.05], [1, .82, 'i']]), lean: .1 * f, m: t, ma: 1, v: .7 * f, hy: 1.6 * cos(w), tx: 1, oeil: f === 1 ? 'angry' : 'open' }; }
      if (vol) return { y: -haut * (1 + .5 * sin(w)), lean: .2 * f, m: t, ma: 1, v: f, hy: sin(w - 1), tx: 1.4 * f, oeil: f === 1 ? 'angry' : 'open' }; if (allure === 'rampe') return { s: 1 - .05 * f * sin(w), x: 1.4 * f * sin(w), lean: .03, m: t, ma: 1, v: .6 * f, hy: sin(w - 1), tx: 1.4 * f, oeil: f === 1 ? 'angry' : 'open' };
      return { y: -1.7 * f * abs(sin(w)), lean: .13 * f, m: t, ma: f === 1 ? 1 : .62, v: .8 * f, s: 1 + .03 * cos(2 * w), hx: 1.2 * f * sin(w), hy: .8 * cos(2 * w), h2x: -1.6 * f * sin(w), tx: 1.2 * f, ty: .6 * cos(2 * w - .6), oeil: f === 1 ? 'angry' : 'open' };
    };
    const sommeil = (t) => { const b = sin(t * TAU); return { s: .93 + .03 * b, y: vol ? -2 - b : 0, hy: 3, hx: -1, h2y: 3, wa: .3, wb: .45, ty: 2 - .5 * b, tilt: .14, oeil: 'closed', dort: true, v: 0 }; };
    return {
      repos: boucle(16, 9, repos), course: boucle(12, allure === 'saut' ? 18 : 16, avance(1), { vitesse: 105 }), marche: boucle(16, allure === 'saut' ? 16 : 14, avance(.55), { vitesse: 24 }), coup1: coup(0, o), coup2: coup(1, o),
      technique: { n: 30, fps: 26, hit: .5, next: 'repos', pose(t, g) { const r = GARDE[genre(g)]; return Object.assign({}, BASE, { ph: (t * 2) % 1, y: K(t, [[0, 0], [.18, 2, 'o'], [.44, -9, 'o'], [.5, -9], [.6, 1.5, 'i2'], [1, 0]]), s: K(t, [[0, 1], [.18, .86, 'o'], [.36, 1.14, 'o'], [.5, 1.06], [.6, .88, 'i2'], [1, 1]]), hx: K(t, [[0, 0], [.4, 2, 'o'], [.5, 7, 'i2'], [1, 0]]), hy: K(t, [[0, 0], [.4, -11, 'o'], [.5, -9], [.62, 1, 'i2'], [1, 0]]), wa: K(t, [[0, r], [.4, -1.57, 'o'], [.5, -1.45], [.62, .2, 'i2'], [1, r]]), h2y: K(t, [[0, 0], [.4, -9, 'o'], [1, 0]]), wb: K(t, [[0, GARDE2], [.4, -1.6], [1, GARDE2]]), lean: K(t, [[0, 0], [.4, -.08], [.6, .12, 'i2'], [1, 0]]), oeil: t < .5 ? 'closed' : 'angry', bouche: t > .44 && t < .8 ? 'yell' : '', fx: K(t, [[0, 0], [.44, 1, 'o'], [.6, 1], [1, 0]]) }); } },
      touche: { n: 8, fps: 24, next: 'repos', pose: (t, g) => Object.assign({}, BASE, { wa: GARDE[genre(g)], wb: GARDE2, x: K(t, [[0, 0], [.3, -6, 'o'], [1, 0]]), lean: K(t, [[0, 0], [.3, -.22, 'o'], [1, 0]]), s: K(t, [[0, 1], [.3, .88, 'o'], [1, 1]]), hy: 2, tx: -1, v: -.8, oeil: 'hurt', bouche: 'yell' }) },
      joie: boucle(14, 16, (t) => { const u = sin(t * PI); return { y: -8 * u * u, s: K(t, [[0, .86], [.24, 1.12, 'o'], [.76, 1.06], [1, .86, 'i']]), hy: -9 + sin(t * TAU), wa: -1.5 + .2 * sin(t * TAU), h2y: -8, wb: -1.6, v: .3 * cos(t * PI), m: t, ma: .3, oeil: 'happy', bouche: 'grin' }; }),
      dort: boucle(20, 7, sommeil), parle: boucle(16, 10, (t) => Object.assign(repos(t), { bouche: ['talk', '', 'talk', 'talk', '', 'talk', '', ''][Math.floor(t * 8)], h2y: -3 + 2 * sin(t * TAU), h2x: 2, tilt: .04 * sin(t * TAU * 2) })),
    };
  }

  /* ================= INSCRIRE UNE ESPÈCE =================
     RC.espece(id, { pen: [largeur, hauteur, origine x, y], allure, haut, fort, clips: { … gestes à part }, fight: { … }, dessin(P, p, g, o) })
     g : la tenue { look: { e, p, o, a }, famille, arme, armure, casque, k } ; o : les choix de la recrue (look.o). dessin rend { head, hand, mouth, eye, chest, light } */
  const NU = { look: { o: {}, a: [] }, arme: -1, armure: -1, casque: -1 };
  function espece(id, d) {
    ACTORS['r-' + id] = { recrue: true, pen: d.pen || [150, 120, 64, 104], light: [.5, -.7, .55], rim: [-1, -1], fight: Object.assign({ front: 9, hit: [2, 20], reach: 26, shadow: [30, 6, 0], chips: ['#d8dce8', '#6a7088'] }, d.fight), clips: Object.assign(gestes(d.allure, d), d.clips),
      draw(P, p, g) { g = nuTete(g && g.look ? g : NU); P.grains = GRAINS[id] || null; const F = this.fight; acc(P, g, p, 'sol', -F.shadow[0] * .5 - 7, 0); P.use(null); tient(p, g); const r = d.dessin(P, p, g, g.look.o || {}) || {}; P.use(null); const c = r.chest || [0, -F.hit[1]]; acc(P, g, p, 'autour', c[0], c[1]); P.use(null); if (r.hand) r.wa = r.wa == null ? p.wa : r.wa; r.len = g.arme >= 0 ? RIG.ficheArme(g).L * (r.k || 1) : 10; return r; } };
  }

  /* ================= LES GENS À TÊTE D'AUTRE CHOSE =================
     Espèce « gens » : l'acteur « humain » (tous ses gestes, toutes les armures) avec une autre tête, une peau et des habits aux teintes de la recrue.
     look.o = { corps: normal|mince|fort|nain, age: jeune|vieux, tete: nom dans TETES, tenue: cuir|garde|robe|bure|noble|haillons|cape, queue, ailes, … choix propres à la tête }
     A : la peau ou le poil ; B : le ventre, le museau ; C : les habits ; D : le détail ; G : la lueur. Sans « tete », c'est un humain (coiffure, barbe…). */
  const TETES = {}, QUEUES = {}, AILES = {}, inscrire = (T, quoi) => (nom, d) => { if (T[nom]) throw new Error(quoi + ' déjà définie : ' + nom); T[nom] = d; };
  /* la pose d'un humain, dite avec les mots des recrues */
  const poseDe = (p) => { const S = p.scarf || { ph: 0 }; return { x: 0, y: 0, s: 1, m: 0, ma: 0, ph: ((S.ph / TAU) % 1 + 1) % 1, v: clamp(max(p.wind || 0, (p.sway || 0) * .7), -1, 1.2), oeil: p.eye || 'open', bouche: p.mouth || '', fx: 0, tilt: p.tilt || 0, lean: p.lean || 0 }; };
  /* repère de la tête : origine au menton, crâne centré en (.8, −8.6) de rayon 6, regard vers +x. d = { f(P, p, g, o), nuque(P, p, g, o), casque: [x, y, rayon, angle] } */
  function tete(P, T, p, g, nuque) {
    g = nuTete(g); const d = TETES[g.allure.tete]; if (!d) throw new Error('tête inconnue : ' + g.allure.tete); const q = poseDe(p), o = g.allure, G0 = P.grains; P.grains = mue(o.tete);
    dans(P, T, () => { if (nuque) { if (d.nuque) d.nuque(P, q, g, o); return; } d.f(P, q, g, o); const c = d.casque || [.4, -9, 6.4, 0]; P.use(null); const v = d.oeil || [2.6, -7]; acc(P, g, q, 'visage', v[0], v[1], 0, 1); if (c[2]) coiffe(P, g, q, c[0], c[1], c[2], c[3] || 0); }); P.grains = G0; P.use(null);
  }
  /* queue et ailes, derrière le corps ; TT : repère du torse (bassin en bas, cou vers y = −17) */
  function derriere(P, q, g, al, TT, c) { const G0 = P.grains; if (al.tete) P.grains = mue(al.tete); acc(P, g, q, 'sol', -20, 0); P.use(null); const S = QUEUES[al.queue], W = AILES[al.ailes]; if (W) dans(P, mul(TT, xf(-3, -14, 0, 1 / (c.sx || 1))), () => W(P, q, g, al)); if (S) dans(P, mul(TT, xf(-4, -1, 0)), () => S(P, q, g, al)); dans(P, mul(TT, xf(-3.4, -12.6, 0)), () => acc(P, g, q, 'dos', 0, 0, 0, 1)); P.grains = G0; P.use(null); P.derriere = P.order; }

  /* ================= D'UNE FICHE À UNE TENUE =================
     r : une fiche de src/data/recrues-*.js ; eq : { arme, famille, armure, casque } en numéros de métal (−1 : rien). Rend ce qu'attendent les gestes et Acteur. */
  const kind = (r) => (r.e === 'gens' ? 'humain' : r.e === 'image' ? 'r-image-' + r.o.img : 'r-' + r.e);
  function tenue(r, eq = {}, k) {
    const g = { id: r.id, look: { e: r.e, o: r.o || {}, a: r.a || [] }, pal: r.p, patine: r.r === 5 ? .55 : r.r === 4 && r.au ? .3 : undefined, aura: r.au, famille: eq.famille || r.fam, arme: eq.arme == null ? -1 : eq.arme, armure: eq.armure == null ? -1 : eq.armure, casque: eq.casque == null ? -1 : eq.casque, k: (k || 1) * (r.k || 1), m: r.m };
    if (eq.arme2 != null) { g.arme2 = eq.arme2; g.famille2 = eq.famille2 || g.famille; } // un corps à deux armes
    if (r.brut) { g.allure = r.o; g.pal = undefined; if (!r.a) g.look = undefined; } // quelqu'un que le jeu connaissait déjà : son allure telle quelle
    else if (r.e === 'gens') g.allure = Object.assign({ corps: 'normal', peau: 'A', teinte: 'B', couleur: 'C', coiffure: 'rase', tenue: 'cuir' }, r.o); return g;
  }

  /* ================= L'IMAGE FIXE =================
     RIG.JOBS.recrue(kind, tenue, L, H, { geste, i, k, portrait }) : la recrue entière, les pieds en bas, réduite s'il le faut pour tenir dans L × H.
     portrait : jamais réduite ni grossie, un pixel reste un pixel ; si elle dépasse, on cadre sur la tête */
  RIG.JOBS.recrue = (kind, g, L, H, o = {}) => {
    const n = o.geste || 'repos', i = o.i || 0, sans = Object.assign({}, g, { aura: undefined }), une = (q, k) => RIG.CLIPS.cel(kind, n, Object.assign({}, q, { k }), i), arme = g.arme >= 0 || g.arme2 >= 0, k0 = o.k || g.k || 1, aura = g.aura; g = sans; let k = k0, f = une(g, k), x, y; // on le place sans son aura, puis on le peint avec
    if (o.portrait) {
      const c = arme ? une(Object.assign({}, g, { arme: -1, arme2: -1 }), k) : f, tete = c.meta && c.meta.head; x = Math.round((L - c.w) / 2) + c.ax; y = H - c.h + c.ay;
      if (c.w > L) { let s = 0, m = 0; for (let v = 0; v < c.h * .5; v++) for (let u = 0; u < c.w; u++) if (c.mat[v * c.w + u]) { s += u; m++; } x = Math.round(L / 2 - (tete ? tete[0] + 1 : s / m - c.ax)); }
      if (c.h > H) { let h = c.ay; if (tete) h = min(h, 13 - tete[1]); y = h + (H > 40 ? 3 : 1); }
    } else {
      const tient = () => min(L / f.w, H / f.h); if (tient() < 1) { k = max(.5, Math.floor(k0 * tient() * 20) / 20); f = une(g, k); for (let e = 0; e < 3 && tient() < 1 && k > .45; e++) { k -= .05; f = une(g, k); } } x = Math.round((L - f.w) / 2) + f.ax; y = H - f.h + f.ay;
    }
    if (aura && !o.sobre && f.rgb) f = RIG.sublimer(f, aura, n, 0, k); const px = new Uint32Array(L * H); RIG.draw(px, L, H, f, x, y, { rim: [190, 215, 240], rimK: .3 }); return { w: L, h: H, px };
  };

  /* l'ombre relevée d'un monstre, pour l'interface : entière, noire, bordée de bleu ; o.vide : pas encore relevée, une simple tache */
  RIG.JOBS.ombreDe = (kind, L, H, o = {}) => {
    if (!RIG.CLIPS.ACTORS[kind]) kind = 'loup'; let k = 1, f = RIG.CLIPS.cel(kind, 'repos', { k }, 0); const tient = () => min((L - 2) / f.w, (H - 2) / f.h); if (tient() < 1) { k = Math.floor(tient() * 20) / 20; f = RIG.CLIPS.cel(kind, 'repos', { k }, 0); while (tient() < 1 && k > .15) { k -= .05; f = RIG.CLIPS.cel(kind, 'repos', { k }, 0); } }
    const px = new Uint32Array(L * H), x = Math.round((L - f.w) / 2) + f.ax, y = H - f.h + f.ay - 1, bord = { flash: 1, flashC: o.vide ? [48, 50, 70] : [92, 124, 255] }; for (const [i, j] of [[-1, 0], [1, 0], [0, -1]]) RIG.draw(px, L, H, f, x + i, y + j, bord);
    RIG.draw(px, L, H, f, x, y, o.vide ? { flash: 1, flashC: [20, 20, 30] } : { tint: [.17, .17, .36], rim: [96, 136, 255], rimK: .8 }); return { w: L, h: H, px };
  };

  /* la place que prend son corps au repos, sans arme : largeur, hauteur, origine */
  RIG.JOBS.tailleRecrue = (kind, g) => { const f = RIG.CLIPS.cel(kind, 'repos', Object.assign({}, g, { arme: -1, arme2: -1, aura: undefined }), 0); return [f.w, f.h, f.ax, f.ay]; };

  root.RIG.RC = { GRAINS, grains, GALBE, TEINTES, teinte, dans, gros, poser, ENCRE, yeux, OEIL, bouche, BOUCHE, bras, pas, jambe, arme, coiffe, port, plaque, ornement, rang, metal, ACC, accessoire, acc, porte, BASE, GARDE, COUPS, boucle, cligne, coup, gestes, espece, genre, nette, TETES, QUEUES, AILES, teteDe: inscrire(TETES, 'tête'), queueDe: inscrire(QUEUES, 'queue'), ailesDe: inscrire(AILES, 'ailes'), tete, poseDe, derriere, kind, tenue };
});
