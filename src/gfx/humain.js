/* humain.js : les gens. Un squelette d'une dizaine de points, des vêtements en polygones, l'équipement par-dessus.
   humain(P, pose, tenue) ; tenue = { id, allure, famille, arme, armure, casque } (−1 = rien).
   allure (docs/DESSIN.md, section 7) suffit à dessiner n'importe qui : corps, peau, coiffure, teinte, barbe, tenue, couleur, accessoire. */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { mat, xf, mul, ap, ik, chain, spline, clamp, lerp, rng, noise, scaleOf, METALS, GLOWS, ARMES, ARMURES, PORTS, BY, EMIT, LINE } = RIG, PI = Math.PI;

  /* ================= MATIÈRES ================= */
  const PEAU = { amb: .34, dif: .56, wrap: .35 }, POIL = { amb: .16, dif: .66 }, DRAP = { amb: .2, dif: .62 };
  mat('hPale', '#40202e', ['#744050', '#b3707a', '#e0a69c', '#f8d2c0', '#fff0e2', '#ffffff'], PEAU);
  mat('hHale', '#260f18', ['#4a2026', '#75382f', '#a25a3e', '#c98254', '#e8ae7c', '#fbdab0'], PEAU);
  mat('hBrun', '#160a14', ['#2c141f', '#4a2429', '#6d3a34', '#935642', '#bd7f5c', '#e6b48a'], PEAU);
  mat('hJais', '#07060f', ['#0f0d1b', '#1b1a30', '#2b2c4b', '#454a70', '#707aa2', '#a9b6d4'], POIL);
  mat('hRoux', '#2c0c10', ['#4e1716', '#83291a', '#b8451f', '#e26c2c', '#f99b4a', '#ffcd84'], POIL);
  mat('hBlond', '#3a1c14', ['#6a3a1e', '#a0682a', '#d09a3c', '#efc65c', '#fde592', '#fff8d2'], POIL);
  mat('hArgent', '#1a1b30', ['#30344e', '#535a78', '#808aa4', '#aeb8ca', '#d8e0ea', '#ffffff'], POIL);
  mat('hBlanc', '#322c48', ['#615c7c', '#938fac', '#c0bed0', '#e4e2e8', '#faf8f4', '#ffffff'], { amb: .26, dif: .62 });
  mat('hAzur', '#0c1238', ['#152162', '#21419a', '#3472cc', '#5ba8ee', '#98d6fc', '#dcf8ff'], POIL);
  mat('hMousse', '#0a1e1c', ['#123830', '#1e5a40', '#378450', '#65b05e', '#a4d878', '#e0f6ac'], POIL);
  mat('hPivoine', '#3c0c2e', ['#6a1a4c', '#a8306c', '#dc5488', '#f884a4', '#ffb6c2', '#ffe4e4'], POIL);
  mat('hNoir', '#07050f', ['#100d1c', '#1d182f', '#2e2845', '#474064', '#6c658c', '#a09cba'], DRAP);
  mat('hOcre', '#321408', ['#5c2a10', '#8e4c16', '#c07a22', '#e4a83a', '#f8d06a', '#fff0b0'], DRAP);
  mat('hViolet', '#180830', ['#2c1250', '#4a2078', '#7034a2', '#9a56c6', '#c688e2', '#eec4f8'], DRAP);
  mat('hVert', '#08201c', ['#0f3630', '#1a5642', '#2f7a50', '#58a062', '#92c87c', '#d2eca8'], DRAP);
  mat('hRose', '#360c2a', ['#601a46', '#983066', '#cc5284', '#ee80a0', '#ffb2bc', '#ffe0dc'], DRAP);
  mat('hBure', '#1c0f14', ['#36202a', '#573a38', '#7c5a4a', '#a37e60', '#c8a680', '#ead0a8'], DRAP);
  mat('hToile', '#241a24', ['#43343c', '#6c5852', '#968068', '#bca786', '#ddcca6', '#f6ecca'], DRAP);
  mat('hChausse', '#140c16', ['#251827', '#3d2a34', '#5a4144', '#7c5f56', '#a4846c', '#ccb08e'], DRAP);
  mat('hFonce', '#120a10', ['#22141a', '#3c2226', '#5a342e', '#7c4c38', '#a46e4a', '#d09c68'], { amb: .18, dif: .58, spec: .16, pow: 10 });
  mat('hSpectre', '#123a78', ['#0c2456', '#174488', '#2a74bc', '#4aaee4', '#8ce2fa', '#dcfcff'], { emit: true });

  const CARNATION = ['hPale', 'skin', 'hHale', 'hBrun'], TISSU = { rouge: 'scarf', bleu: 'cloth', noir: 'hNoir', or: 'hOcre', violet: 'hViolet', vert: 'hVert', rose: 'hRose' };
  const CHEVEU = { noir: 'hJais', chatain: 'hair', roux: 'hRoux', blond: 'hBlond', argent: 'hArgent', blanc: 'hBlanc', bleu: 'hAzur', vert: 'hMousse', rose: 'hPivoine' };
  const IRIS = { noir: ['leather', .5], roux: ['hVert', .6], blond: ['cloth', .7], argent: ['m1', .5], blanc: ['m2', .45], bleu: ['j4', .55], vert: ['hOcre', .75], rose: ['hVert', .7], chatain: ['iris', .4] };

  /* ================= QUI EST-CE ? ================= */
  const ILAN = { corps: 'normal', peau: 1, coiffure: 'epi', teinte: 'chatain', tenue: 'forgeron', couleur: 'rouge', accessoire: 'echarpe' };
  const FEMMES = ['suie', 'maera', 'ysolde', 'nim', 'pioche', 'selene', 'mimosa', 'corbeau', 'lune'];
  // le regard de chacun quand il ne crie pas : Aubin prie, Ysolde s'ennuie, Maëra est fatiguée
  const REGARD = { aubin: 'closed', ysolde: 'las', gaspard: 'las', maera: 'las', suie: 'open', oswin: 'open', mimosa: 'open', navet: 'open', kaiser: 'las' };
  /* Des adultes : six têtes et demie de haut, soixante unités du talon au sommet du crâne.
     hanche : hauteur du bassin ; l, b : jambes et bras ; sx, sy : torse ; g, gj : épaisseur des bras, des jambes ; r : portée des mains ; ec : écart des pieds ; av : les mains s'écartent du ventre */
  const CORPS = {
    normal: { hanche: 30.4, l: [14.3, 13.4], b: [10.6, 9.8], sx: 1.08, sy: 1.15, g: 1, gj: 1, r: 1.2, ec: 1.2, av: .8, ay: 0, tete: .7 },
    mince: { hanche: 30.8, l: [14.6, 13.6], b: [10.6, 9.8], sx: .95, sy: 1.13, g: .84, gj: .88, r: 1.19, ec: 1.06, av: .2, ay: 0, tete: .68 },
    fort: { hanche: 30.8, l: [14.6, 13.6], b: [11.6, 10.6], sx: 1.36, sy: 1.24, g: 1.3, gj: 1.2, r: 1.3, ec: 1.4, av: 2.4, ay: 1.6, tete: .72 },
    nain: { hanche: 17.4, l: [8.4, 7.8], b: [8.8, 8.2], sx: 1.44, sy: 1, g: 1.26, gj: 1.26, r: 1.04, ec: 1.16, av: 3.6, ay: 3, tete: .84 },
  };
  const FICHES = new Map();
  function fiche(al, id, gab) { // tout ce qui découle d'une allure (et de la manière gab), calculé une fois
    const cle = id + JSON.stringify(al) + (gab || ''); let F = FICHES.get(cle); if (F) return F;
    const c = Object.assign({}, CORPS[al.corps] || CORPS.normal), fem = al.g ? al.g === 'f' : FEMMES.includes(id), jeune = al.age === 'jeune', vieux = al.age === 'vieux';
    if (jeune) { const k = .82; c.hanche *= k; c.l = c.l.map((v) => v * k); c.b = c.b.map((v) => v * .84); c.sy *= .84; c.sx *= .9; c.r *= .86; c.ec *= .88; c.tete *= 1.04; }
    if (vieux) { c.hanche *= .96; c.ay = (c.ay || 0) + 2.6; c.av += 1; }
    { const m = RIG.maniere({ allure: al, m: gab }); if (m && m.gab) RIG.carrure(c, m.gab); } // sa carrure à lui
    if (al.spectre) { c.hanche *= 1.1; c.l = c.l.map((v) => v * 1.1); c.b = c.b.map((v) => v * 1.1); c.sx = 1.5; c.sy = 1.36; c.r = 1.34; c.tete = .8; c.ay = 0; }
    F = { al, id, c, fem, jeune, vieux, ombre: al.coiffure === 'capuche' && al.tenue === 'cape', fort: al.corps === 'fort', nain: al.corps === 'nain', peau: BY[al.peau] ? al.peau : CARNATION[Math.min(CARNATION.length - 1, al.peau || 0)], poil: CHEVEU[al.teinte] || (BY[al.teinte] ? al.teinte : 'hair'), tissu: TISSU[al.couleur] || (BY[al.couleur] ? al.couleur : 'cloth'), iris: IRIS[al.teinte] || IRIS.chatain,
      grand: fem || jeune || al.coiffure === 'epi' || id === 'navet', ilan: al.coiffure === 'epi' && al.tenue === 'forgeron', regard: REGARD[id], porte: al.accessoire || '' };
    const [i, v] = F.iris; F.oeil = { k: ['ink', .1], b: ['ink', .4], w: ['eyewhite', .9], v: ['eyewhite', .2], i: F.ilan ? ['iris', .4] : [i, v], l: F.ilan ? ['iris', .9] : [i, Math.min(.92, v + .3)], d: F.ilan ? ['iris', .1] : ['ink', .1], e: [F.peau, .34], h: ['hot', .34], H: ['hot', .74], r: ['eyeR', .3], R: ['eyeR', .6] };
    F.cil = { k: [F.poil, al.teinte === 'blanc' || al.teinte === 'argent' ? .2 : .04] };
    F.levre = { k: fem && !jeune ? (id === 'ysolde' || id === 'corbeau' ? ['scarf', .4] : ['scar', .42]) : [F.peau, .04], m: ['maw', .5], t: ['maw', .9], n: ['maw', .1], w: ['eyewhite', .9] };
    F.habit = Object.assign(habit(F), al.habit); FICHES.set(cle, F); return F; // al.habit : ce que cette tenue-là a de particulier (jambe, botte, manche…)
  }

  /* ================= TÊTE =================
     repère : origine = menton/cou, y vers le haut négatif, regard vers +x */
  function head(P, T, o, gear) {
    if (gear.allure && gear.allure.tete) return RIG.RC.tete(P, T, o, gear, false); // une tête d'animal ou d'objet : recrues-tetes.js
    const F = fiche(gear.allure || ILAN, gear.id, gear.m), man = RIG.maniere(gear), h0 = gear.casque == null ? -1 : gear.casque, h = man ? -1 : h0, V = ARMURES.couvre(h), w = o.wind || 0, co = F.al.coiffure, M = F.peau, C = F.poil, tout = V.cheveux === 'tout', chauve = co === 'rase' || co === 'crete' || co === 'tresse';
    { const k = scaleOf(P.B); T = T.slice(); T[4] = Math.round(T[4] * k) / k; T[5] = Math.round(T[5] * k) / k; } P.use(T).begin(1.2); // la tête se pose au pixel : le visage ne tremble pas
    if (chauve) P.ball(-2, -9, 5.4, 5.8).ball(-2.8, -5.4, 3.4, 3.4).commit(M, { bias: -.08 });
    else {
      P.ball(-2.2, -9, 5.8, 6).ball(-3.4, -5.4, 3.6, 3.6);
      if (F.ilan && tout) P.lock(-5, -7.4, -4.6 - w, 2.4, 4, .8).lock(-4.6, -4.6, -3 - w, 3.4, 3.4, .5);
      P.commit(C, { bias: -.14 });
    }
    // crâne, front, pommettes, mâchoire
    const u = P.echelle(), lourdM = F.fort || F.nain, dou = F.fem || F.jeune;
    P.begin(1.1 * u).ball(.1, -9.5, 6, 5.7).poly(spline(lourdM ? [[4.4, -14], [6.5, -11.4], [6.9, -9.8], [6.2, -8.6], [6.9, -6.6], [6.7, -4], [6.4, -1.6], [5.2, .4], [1.8, .9], [-1.6, -.8], [-3, -4], [-3, -9]] : dou ? [[4.2, -14], [6.2, -11.6], [6.4, -9.8], [5.9, -8.4], [6.3, -6.6], [5.9, -4.2], [5.1, -1.8], [4, .1], [2.2, .3], [-.4, -1.4], [-2.6, -4.6], [-3, -9]] : [[4.4, -14], [6.4, -11.6], [6.7, -9.8], [6, -8.6], [6.5, -6.7], [6.2, -4.2], [5.8, -1.9], [4.7, .3], [2.2, .7], [-.8, -1], [-2.8, -4.4], [-3, -9]], true, 4), { bevel: 3, curve: .55 }).commit(M, { edge: 1 });
    const cr = [P.order], V2 = (l, n) => P.voile(l, n, cr), gros = !fin(P); if (!gros) {
    V2(spline([[-.4, -9.4], [2, -10], [4, -9.2], [3.6, -7.2], [1, -6.6], [-.4, -7.6]], true, 3), -.13); V2([[4.7, -9.4], [6.6, -9.8], [6.2, -7.4], [4.8, -7.2]], -.11); // les orbites
    V2(dou ? [[-2.2, -5.4], [1.4, -4.2], [1.6, -1.2], [-.6, -2]] : [[-2.4, -6], [2, -4.7], [2.2, -1.6], [1, .2], [-1.4, -1.8]], dou ? -.06 : -.12); // le creux de la joue
    P.bosse(1.4, -5.8, 2.4, 1.6, dou ? .1 : .16, cr); if (!dou) V2([[-2, -3.2], [.6, -.6], [2.6, .8], [2, 1.2], [-1.4, -.6]], -.1); // pommette, dessous de la mâchoire
    // nez : le caractère d'un profil
    const nez = F.vieux || F.nain ? [[4.5, -9], [6.2, -8.8], [7.6, -6.8], [8.8, -4.8], [7.8, -3.9], [5, -4]] : F.id === 'gaspard' ? [[4.6, -9], [6.4, -8.8], [8, -6.4], [8.5, -4.4], [7, -4.1], [5, -4.4]] : F.fort ? [[4.4, -8.8], [6.2, -8.6], [7.4, -6.6], [8.2, -4.7], [7.2, -3.9], [4.6, -4]] : dou ? [[4.7, -8.6], [5.9, -8.4], [7.3, -5.2], [6.7, -4.5], [5.1, -4.6]] : [[4.6, -9], [6.1, -8.8], [7.1, -6.8], [7.8, -4.9], [6.9, -4.2], [4.9, -4.3]];
    P.begin().poly(nez, { bevel: 1.1 }).commit(M, { edge: 0, bias: .05 }); const nz = [P.order]; P.voile([[4.6, -4.9], [7.6, -4.9], [7.2, -3.9], [4.8, -3.8]], -.2, nz); P.voile([[4.3, -8.4], [5, -8.4], [5.7, -5], [4.5, -4.4]], -.12, nz); if (F.nain || F.fort) P.voile([[6.4, -6], [8.4, -5.6], [8.2, -4.6], [6.6, -4.8]], -.08, nz);
    }
    if (!chauve || co === 'rase') { P.begin().ball(-2.7, -7, F.vieux ? 1.6 : 1.3, F.vieux ? 2.5 : 2.1, -.15).commit(M, { edge: 2, bias: -.02 }); P.sillon([[-3, -8], [-2.2, -7], [-2.7, -5.8]], .5, .24, [P.order]); } // oreille
    const e = regard(o, F); if (gros) masque(P, o, F, e); else visage(P, o, F, e);
    if (tout) (COIFFES[co] || COIFFES.court)(P, o, F, w); else if (!chauve) meches(P, F, V.cheveux, w);
    if (F.al.barbe && !(V.visage && F.al.barbe !== 'longue')) barbe(P, o, F);
    if (!V.visage && !(F.ombre && tout)) { if (!gros) { sourcils(P, F, e); bouche(P, o, F); } }
    if (h >= 0) ARMURES.casque(P, h, T); else parure(P, o, F);
    if (man && h0 >= 0) { P.use(T); RIG.poserPort(P, 'tete', gear, h0, w, o); } // sa coiffe à lui : le visage et les cheveux restent visibles
    P.use(null);
  }

  /* --- visage : pixels posés à la main ; un second jeu, plus fin, pour le grand format (k = 2) --- */
  /* petit format (moins de 2,3 pixels par unité) : des motifs ; au-delà : des formes. Le motif reste droit et ne tremble jamais. */
  const doubler = (r) => r.flatMap((l) => { const d = l.replace(/./g, '$&$&'); return [d, d]; }), fin = (P) => P.echelle() >= 2.3;
  const pose = (P, r, x, y, cle) => P.stamp(P.echelle() > 3 ? doubler(r) : r, x, y, cle);
  // [œil proche, œil lointain] ; k paupière, w blanc, v blanc dans l'ombre, d pupille, i iris, l reflet, e pli de peau
  /* Le visage à l'échelle du jeu : sept pixels de large, posés un par un. L'arcade fait de l'ombre, le regard y brille à peine, les joues sont creuses.
     0 à 5 : la peau du plus sombre au plus clair ; s sourcil ; w blanc de l'œil, i iris ; m bouche, l lèvre ; un point laisse ce qu'il y a dessous */
  const MASQUES = {
    homme: ['.344443', '.2ss1ss', '.1wi1i.', '2310142', '.320035', '.21mm1.', '.12331.', '..011..'], femme: ['.444444', '.3s42s3', '.2wi1i.', '3431143', '.443243', '.32ll2.', '.23432.', '...11..'],
    vieux: ['.434343', '.2ss1ss', '.0wi0i.', '2210032', '.231045', '.20mm02', '.11221.', '..000..'], jeune: ['.444444', '.3ss2ss', '.2wi1i.', '3432143', '.443243', '.33mm2.', '.23432.', '...11..'],
  };
  const REGARDS = { blink: ['.2ss1ss', '.10010.'], hurt: ['.2s121s', '.0ss0s.'], angry: ['.22s1s2', '.1si0i.'], sad: ['.3s13s2', '.1wi1i.'], wide: ['.ss31ss', '.wi1wi.'], las: ['.2ss1ss', '.101010'] }; REGARDS.closed = REGARDS.happy = REGARDS.blink;
  const BOUCHES = { yell: ['2mm2..', 'mmmm..', '1221..'], talk: ['1mm1..'], grin: ['m11m..'], sad: ['.mm1..'] };
  /* les mêmes, dix pixels de large, pour les têtes un peu plus grandes (sphinge, fileuse, géants) ; k : encre */
  const GRANDS = {
    homme: ['..344443..', '.234444433', '.1sss21sss', '.111110011', '.1kwi00wi.', '..22210344', '.332321444', '..43210025', '..332111..', '..21mmm1..', '..1233321.', '...01110..'], femme: ['..444444..', '.344444444', '.3sss32sss', '.222221122', '.2kwi1kwi.', '..33310344', '.443321444', '..44432134', '..343322..', '..32lll2..', '..234432..', '...1111...'],
    vieux: ['..424243..', '.234343433', '.1sss21sss', '.011110001', '.0kwi00wi.', '..21100344', '.132211444', '..42210025', '..231011..', '..20mmm0..', '..1122211.', '...00100..'],
  }; GRANDS.jeune = GRANDS.femme.map((l) => l.replace(/l/g, 'm'));
  const REGARDS2 = { blink: ['.1sss21sss', '.222221122', '.1kkk0kkk.'], hurt: ['.2ss311ss2', '.11ss0ss11', '.1kkk0kk1.'], angry: ['.2ss3113ss', '.11sss0ss1', '.1kwi00wi.'], sad: ['.22ss1ss22', '.1ss2112ss', '.1kwi00wi.'], wide: ['.sss33sss.', '.2kkk1kkk.', '.1wiw0wiw.'], las: ['.1sss21sss', '.111110011', '.1kkk0kkk.'] }; REGARDS2.closed = REGARDS2.happy = REGARDS2.blink;
  const BOUCHES2 = { yell: ['mmmm', 'mllm', '1mm1'], talk: ['mmmm', '1mm1'], grin: ['mwwm'], sad: ['1mm1'] };
  function masque(P, o, F, e) {
    const z = P.echelle(), gd = z >= .88 && (z < 1.3 || z > 1.75), n = max(1, Math.round(z / (gd ? 1 : .7))), M = F.peau, V = (gd ? GRANDS : MASQUES)[F.vieux ? 'vieux' : F.jeune ? 'jeune' : F.fem ? 'femme' : 'homme'].slice(), g = P.echelle(), clair = F.al.teinte === 'blanc' || F.al.teinte === 'argent' || F.al.teinte === 'blond';
    const [im, it] = F.iris, K = { k: ['ink', .1], s: [F.poil, clair ? .36 : .06], w: ['eyewhite', .2], i: F.ilan ? ['hot', .6] : [im, Math.min(.95, it + .34)], m: [M, .02], l: [F.id === 'ysolde' ? 'scarf' : 'scar', .3] }; for (let i = 0; i < 6; i++) K[i] = [M, i / 6 + .02];
    if (F.al.spectre) { K.w = ['ink', .1]; K.i = ['hot', .74]; K.s = [M, .1]; }
    if (gd) { const r = REGARDS2[e], b = BOUCHES2[o.mouth]; if (r) for (let i = 0; i < 3; i++) V[2 + i] = r[i]; if (b) b.forEach((l, i) => { V[9 + i] = V[9 + i].slice(0, 4) + l + V[9 + i].slice(8); }); }
    else if (REGARDS[e]) { V[1] = REGARDS[e][0]; V[2] = REGARDS[e][1]; } const b = !gd && BOUCHES[o.mouth]; if (b) b.forEach((l, i) => { V[5 + i] = V[5 + i].slice(0, 2) + l.slice(0, 4) + V[5 + i].slice(6); });
    if (F.id === 'maera' && !gd) { V[3] = V[3].slice(0, 2) + '1' + V[3].slice(3); V[4] = V[4].slice(0, 2) + '1' + V[4].slice(3); } P.stamp(RIG.agrandir(V, n), (gd ? -1.3 : -.9) / g * n, (gd ? -10 : -6.9) / g * n, K);
    if (F.ilan || F.id === 'suie') P.dot(.6, -4, M, .14); if (F.id === 'braskor' || F.id === 'nim') { const m = F.id === 'nim' ? 'hMousse' : 'scarf'; P.path([[-.4, -5.2], [2.4, -4.6]], m, .4); } if (F.id === 'lune') P.dot(4, -11.6, 'j4', .8);
  }
  const YEUX = {
    grand: [['.kkk', 'kwdk', '.vie'], ['kk', 'dw', 'ie']], etroit: [['kkkk', 'ewdk', '.ee.'], ['kk', 'dv', 'e.']], las: [['.ee.', 'kkkk', 'evde'], ['ee', 'kk', 'de']],
    blink: [['....', 'ekkk', '.ee.'], ['..', 'kk', 'e.']], hurt: [['ke..', '.kkk', 'ee..'], ['.k', 'k.', '.e']], closed: [['....', 'k..k', '.kk.'], ['..', '.k', 'k.']],
    happy: [['....', '.kkk', 'k..e'], ['..', 'kk', 'e.']], wide: [['kkkk', 'wwdw', 'ewwe'], ['kk', 'dw', 'we']], sad: [['..kk', 'kwde', '.ee.'], ['k.', 'dk', 'e.']],
  };
  const OUVRE = { grand: 1.15, etroit: .8, las: .55, wide: 1.5, sad: .8 };
  /* un œil en formes : le globe dans l'ombre de la paupière, l'iris, la pupille, un reflet, des cils */
  function oeil(P, cx, cy, l, h, F, e, loin) {
    const u = P.echelle(), M = F.peau, K = F.oeil, px = 1 / u, dx = loin ? .1 : .25; if (e === 'blink' || e === 'closed' || e === 'happy') { const c = e === 'happy' ? -.5 : .35; P.path([[cx - l, cy], [cx, cy + c], [cx + l, cy]], 'ink', .1); P.path([[cx - l * .7, cy + px + .05], [cx, cy + c + px], [cx + l * .7, cy + px + .05]], 'ink', .4); P.path([[cx - l, cy - 1], [cx, cy - 1.2], [cx + l, cy - .9]], M, .22); return; }
    if (e === 'hurt') { P.path([[cx - l, cy - .7], [cx + l * .6, cy], [cx - l, cy + .7]], 'ink', .1); P.path([[cx - l, cy - .7 + px], [cx + l * .4, cy + px]], 'ink', .3); return; }
    const pente = e === 'angry' ? .3 : e === 'sad' ? -.35 : 0, a = [[cx - l, cy + .15 - pente * .3], [cx - l * .4, cy - h * .9], [cx + l * .4, cy - h * .8 + pente * .5], [cx + l, cy + .1 + pente * .3], [cx + l * .3, cy + h * .7], [cx - l * .5, cy + h * .65]];
    P.begin().poly(spline(a, true, 4), { bevel: 0 }).commit('eyewhite', { edge: 0, bias: -.5 }); const id = [P.order], ir = h * .98; P.begin().ball(cx + dx, cy - .08, ir * .92, ir * 1.02).commit(K.i[0], { edge: 0, only: id, bias: K.i[1] - .75 }); P.begin().ball(cx + dx, cy + ir * .5, ir * .6, ir * .34).shade(.26, id); P.begin().ball(cx + dx, cy - .1, max(ir * .42, px * .7), max(ir * .46, px * .7)).commit('ink', { edge: 0, only: id, bias: -.6 }); P.begin().poly([[cx - l, cy - h - .4], [cx + l, cy - h - .4], [cx + l, cy - h * .28], [cx - l, cy - h * .28]], { bevel: 0 }).shade(-.22, id); P.dot(cx + dx + ir * .35, cy - h * .32, 'eyewhite', .95);
    const hl = [a[0], a[1], a[2], a[3]]; P.path(spline(hl, false, 4), 'ink', .1); if (u > 3) P.path(spline(hl.map(([x, y]) => [x, y - px]), false, 4), 'ink', .1); if (F.fem && !loin) P.line(a[0][0], a[0][1], a[0][0] - .8, a[0][1] - .5, 'ink', .1); P.path([a[5], a[4]], M, .16); P.path(spline([[cx - l * .9, cy - h - .5], [cx, cy - h - .95], [cx + l, cy - h - .35 + pente]], false, 3), M, .2);
  }
  function regard(o, F) { let e = o.eye || 'open'; if (F.regard && o.mouth !== 'yell' && (e === 'angry' || (e === 'open' && F.regard === 'las'))) e = F.regard; return e; }
  const { max } = Math;
  function visage(P, o, F, e) {
    const M = F.peau, gd = fin(P), n = YEUX[e] ? e : F.grand ? 'grand' : 'etroit';
    if (F.al.spectre) { // des braises au fond des orbites
      P.begin().ball(1.8, -7.8, 2, 1.7).ball(5.6, -7.8, 1.2, 1.6).shade(-.4); if (e === 'blink' || e === 'closed') P.path([[.8, -7.6], [2.8, -7.6]], 'hot', .4); else for (const [x, r] of [[1.9, 1.05], [5.5, .75]]) { P.begin().ball(x, -7.8, r, r * (e === 'wide' ? 1.2 : .8)).commit('hot', { edge: 0, glow: .36 }); P.dot(x, -8, 'hot', .8); }
    } else if (gd) { const h = OUVRE[n] || .9, q = e === 'angry' || e === 'sad' || !YEUX[e] ? e : e; oeil(P, 1.75, -7.7, 1.35, h, F, q, false); oeil(P, 5.45, -7.75, .8, h * .95, F, q, true); }
    else { const Y = YEUX[n]; P.stamp(Y[0], .7, -8.6, F.oeil); P.stamp(Y[1], 5.1, -8.6, F.oeil); }
    if ((F.ilan || F.id === 'suie') && o.soot !== false) { P.sillon([[-1.4, -4], [.8, -3.4]], .7, .16); if (F.id === 'suie') P.sillon([[1.6, -3.4], [3, -2.6]], .8, .2); } // traces de suie
    if (F.vieux && !F.al.spectre) { P.sillon([[2.6, -5], [2.2, -3], [2.8, -2]], .4, .16); P.sillon([[-.8, -7.4], [-1.6, -6.8]], .4, .16); P.sillon([[-.6, -6.6], [-1.4, -5.8]], .4, .14); for (const y of [-11.4, -12.6]) P.sillon([[1.4, y], [5.6, y + .1]], .4, .14); }
    if (F.id === 'maera') { P.path([[3.6, -11], [2.8, -8.8]], 'scar', .4); P.path([[2.2, -6.4], [1.6, -3.6]], 'scar', .45); P.path([[2.6, -6.4], [2, -3.6]], M, .8); } // la balafre de la porte Nord
    if (F.id === 'pioche') for (const [x, y] of [[.6, -5.6], [1.8, -5.2], [2.8, -5.7], [6, -5.8]]) P.dot(x, y, M, .3);
    if (F.id === 'braskor' || F.id === 'nim') { const m = F.id === 'nim' ? 'hMousse' : 'scarf'; P.sillon([[.2, -5.4], [2.8, -5.2]], .5, 0); P.path([[-.2, -5.4], [2.8, -5]], m, .6); if (F.id === 'braskor') P.path([[-.2, -4.2], [2.2, -3.8]], m, .5); }
    if (F.id === 'lune') P.dot(4, -11.6, 'j4', .8);
  }
  function sourcils(P, F, e) {
    if (F.al.spectre) return; const m = F.poil, t = F.al.teinte === 'blanc' || F.al.teinte === 'argent' || F.al.teinte === 'blond' ? .3 : .06, gd = fin(P), gros = F.nain || F.vieux || F.fort || F.id === 'braskor', dy = e === 'wide' ? -1 : e === 'las' ? .1 : 0, p = e === 'angry' ? .7 : e === 'sad' || e === 'hurt' ? -.8 : .1;
    const A = [[-.4, -9.5 + dy - p * .5], [1.4, -10.1 + dy - p * .1], [3.4, -9.6 + dy + p * .7]], B = [[4.9, -9.6 + dy + p * .6], [6.2, -10 + dy - p * .3]]; if (!gd) { P.path(A, m, t); if (gros || !F.fem) P.path(A.slice(1).map(([x, y]) => [x, y + .62]), m, t + .06); P.path(B, m, t); return; }
    const ep = gros ? .75 : F.fem ? .36 : .55; for (const [L, e2] of [[A, ep], [B, ep * .85]]) { P.begin(); for (let i = 1; i < L.length; i++) P.limb(L[i - 1][0], L[i - 1][1], e2 * (i === 1 ? .55 : 1), L[i][0], L[i][1], e2); P.commit(m, { edge: 0, bias: t < .2 ? -.3 : -.12 }); }
  }
  function bouche(P, o, F) {
    const M = F.peau, b = o.mouth, x0 = 3, x1 = 6.1, y = -2.95, gd = fin(P), px = 1 / P.echelle(), fl = F.fem && !F.jeune, L = F.levre.k; if (F.al.barbe === 'longue' && (!b || b === 'sad')) return;
    if (b === 'yell' || b === 'talk') { const h = b === 'yell' ? 1.7 : .8; P.begin().poly(spline([[x0 + .3, y - .3], [x1 - .3, y - .4], [x1 - .2, y + h * .5], [4.9, y + h], [x0 + .7, y + h * .7]], true, 3), { bevel: 0 }).commit('maw', { edge: 0, bias: -.36 }); if (b === 'yell') { P.path([[x0 + .7, y - .1], [x1 - .5, y - .2]], 'eyewhite', .3); if (gd) P.path([[x0 + .9, y + h - .3], [5, y + h - .2]], 'maw', .8); } P.path([[x0 + .2, y - .4 - px * .3], [x1 - .2, y - .5 - px * .3]], M, .08); P.path([[x0 + 1, y + h + px], [5.2, y + h + px]], M, .26); return; }
    const c = b === 'grin' ? -.55 : b === 'sad' ? .5 : 0; P.path([[x0, y + c], [4.4, y + (c < 0 ? .25 : 0)], [x1, y + c * .7]], ...(fl ? [L[0], .1] : [M, .06])); if (b === 'grin' && gd) P.path([[x0 + .6, y + .1], [x1 - .6, y + .1]], 'eyewhite', .6);
    if (gd) { P.path([[3.6, y - px], [4.8, y - px * 1.6], [5.7, y - px]], fl ? L[0] : M, fl ? .35 : .24); P.path([[3.8, y + px], [5.4, y + px]], fl ? L[0] : M, fl ? .7 : .62); } else if (fl) P.path([[3.8, y + px * 1.05], [5.2, y + px * 1.05]], L[0], .62);
    P.path([[3.8, y + max(1, px * 2)], [5.2, y + max(1, px * 2)]], M, .28); // l'ombre sous la lèvre
  }

  /* --- coiffures --- */
  function meches(P, F, h, w) { // sous un casque : quelques mèches, ou des boucles qui débordent
    if (F.al.coiffure === 'boucles') { for (const [x, y, q] of [[-6.4, -2.6, 3.2], [-3.4, -.8, 2.8], [-8, -5.8, 2.8]]) { P.begin().ball(x - w * .4, y, q).commit(F.poil, { edge: 1, shadow: [0, 1, .16] }); P.path([[x - q * .5, y], [x, y - q * .5]], F.poil, .84); } return; }
    P.begin().lock(-3.6, -5, -2.4 - w * .5, 4, 3.2, .6).commit(F.poil, { edge: 1 }); if (h === 'meches' && F.al.coiffure !== 'voile') P.begin().lock(1, -11, 2.6, 3, 2.8, .5).commit(F.poil, { edge: 1 });
  }
  const L1 = (P, m, L, o) => { for (const l of L) P.begin().lock(...l).commit(m, o); };
  const calotte = (P, m, pts, o) => P.begin(.6).poly(spline(pts, true, 4), { bevel: 3.4, curve: .5 }).commit(m, Object.assign({ edge: 1, shadow: [1, 1, .2] }, o));
  const TEMPLE = [[-4.8, -4.4], [-7, -8.4], [-5.8, -13], [-1.4, -15.6], [3.8, -15], [7, -12.4], [7.4, -10.4]]; // le tour du crâne, de la nuque au front
  const COIFFES = {
    epi(P, o, F, w) { // Ilan
      const m = F.poil; L1(P, m, [[-3.6, -11.4, -6 - w, -1.4, 5, -1], [-2.4, -12.8, -4 - w, -4.6, 4.8, -.8], [.6, -13.4, -1.4 - w, -5.4, 4.4, -1]], { edge: 2, bias: -.02 });
      calotte(P, m, [[-4.8, -4.4], [-7, -8.4], [-5.8, -13], [-1.4, -15.8], [3.8, -15.2], [7, -12.4], [7.6, -9.8], [4.4, -11], [.8, -10.2], [-2, -9.2], [-2.4, -6.2]]);
      P.begin().lock(3, -14.4, 3.4 - w, -3.8, 2.6, .9).commit(m, { edge: 0, bias: .06 });
      L1(P, m, [[-1, -13, -2, 6, 3.8, .8], [2.2, -13.2, .8, 5.6, 3.8, .7], [5, -12.8, 2.2, 4.6, 3.4, .5]], { edge: 1, bias: .04, shadow: [0, 1, .18] });
      P.path([[-4.8, -11.4], [-3.4, -13.4], [-1, -14.4]], m, .8); P.path([[1.6, -13.6], [3.4, -13.4]], m, .8); P.dot(-5.4, -9.6, m, .68); P.dot(5.4, -12, m, .8);
    },
    plaque(P, o, F) { // gominé, raie nette, favoris
      const m = F.poil; calotte(P, m, [...TEMPLE, [5, -12.2], [1.4, -12.4], [-1.6, -9.6], [-1.2, -4.6], [-2.6, -4]]); P.path([[5.4, -13.4], [.4, -13.6], [-4, -10.6], [-5.4, -6.6]], m, .82); P.path([[4.4, -12.6], [0, -12.4], [-3, -8.6]], m, .2);
    },
    boucles(P, o, F, w) { // une masse de boucles
      const m = F.poil, B = [[-6.4, -4.4, 3.2], [-8 - w * .3, -8, 3.6], [-6.8, -12, 3.8], [-3, -15.2, 3.8], [1.4, -16.2, 3.6], [5.4, -14.6, 3.2], [-3.6, -10, 3.4], [.2, -12.8, 3], [3.6, -12.6, 2.6], [6.8, -12, 2.2], [-2.8, -6.8, 2.4]];
      B.forEach(([x, y, r], i) => { P.begin().ball(x, y, r, r * .94).commit(m, { edge: i > 5 ? 1 : 2, bias: i > 5 ? .06 : -.02, shadow: [0, 1, .16] }); P.path([[x - r * .5, y - r * .1], [x - r * .1, y - r * .55], [x + r * .4, y - r * .3]], m, .84); });
      if (F.id === 'mimosa') for (const [x, y] of [[-6.6, -13.4], [-2.6, -9.6], [2.6, -16.4]]) { P.begin().ball(x, y, 1.7).commit('gold', { edge: 1 }); P.dot(x - .4, y - .4, 'gold', .98); }
    },
    court(P, o, F, w) {
      const m = F.poil, t = F.al.tenue;
      if (t === 'haillons') { // coupe au bol
        P.begin(.6).poly(spline([[-6.4, -6.2], [-7.4, -10], [-5.4, -14.4], [0, -16.6], [5.6, -15], [8, -11]], false, 4).concat([[8, -9.2], [-1.4, -8.6], [-2.4, -5.6], [-6.2, -5]]), { bevel: 4, curve: .6 }).commit(m, { edge: 1, shadow: [0, 1, .24] });
        for (const x of [-4.4, -.6, 2.4, 5.4]) P.line(x + .4, -13, x, -9.4, m, .3); P.path([[-5, -12.4], [-2, -14.6], [3, -14.6]], m, .86); P.begin().lock(1, -15.8, -2.4, -3.6, 2, -.8).commit(m, { edge: 1 }); return;
      }
      if (t === 'noble') { // banane laquée
        calotte(P, m, [[-3.4, -4.6], [-6.4, -8.4], [-5.8, -13], [-1.4, -15.6], [4, -15], [6.8, -12.6], [4, -12], [-.6, -10.6], [-1.6, -6]]); P.begin().lock(-3, -14.4, 13.4, -3.4, 6.6, 3.4).commit(m, { bias: .06 }); P.begin().lock(-1, -13, 9.6, -1.4, 4.4, 2.2).commit(m, { edge: 1, bias: .12 });
        L1(P, m, [[-3.6, -13, -5 - w, -2.6, 4, -1], [-4.4, -10, -4.4 - w, .6, 3.6, -.6]], { edge: 1 }); P.path([[-1, -16.6], [4, -17.6], [8, -16.4]], m, .92); return;
      }
      // mi-court, une mèche balayée
      calotte(P, m, [[-3, -2.6], [-6.6, -3], [-7.6, -8.4], [-6, -13.4], [-1.4, -16], [4, -15.4], [7.2, -12.6], [7.2, -10], [3.6, -11.6], [-.6, -10], [-1.8, -6.4]]);
      L1(P, m, [[-5.4, -6, -2.6 - w, 4.6, 3.6, .8], [-3.4, -4.6, -.6 - w * .6, 3.8, 3, .6]], { edge: 1, bias: -.04 }); L1(P, m, [[1.4, -14.4, 6.4, 4.6, 4, -1.4], [-.6, -13.6, -1.2, 6.4, 3.4, .9]], { edge: 1, bias: .06, shadow: [0, 1, .18] }); P.path([[-5.4, -10.6], [-3.6, -13.4], [0, -14.6]], m, .86);
    },
    rase(P, o, F) {
      const m = F.poil, b = F.al.tenue === 'bure';
      if (b) { // tonsure
        P.begin(.6).poly(spline([[-3, -3.6], [-6.8, -4.6], [-8, -8.6], [-7, -11], [-2, -10.8], [6.8, -11.8], [7.2, -9.6], [1.4, -9.4], [-1.4, -7.8], [-1.8, -5]], true, 4), { bevel: 2 }).commit(m, { edge: 2, bias: -.12 }); P.begin().ball(.6, -12.8, 3.4, 1.6).shade(.12); for (const x of [-5.4, -3, -.4, 2.6, 5]) P.line(x, -10.6, x - .4, -9, m, .26);
      } else if (F.vieux || F.nain) { P.begin().lock(-2.4, -8.6, -5.6, 2.4, 4.4, .8).commit(m, { edge: 1 }); P.begin().lock(-2.6, -6.2, -4.4, 3.4, 3.6, .6).commit(m, { edge: 1 }); } // couronne en bataille
      else P.begin().poly(spline([[-2, -5], [-7, -6], [-7, -12], [-1, -15], [6, -13], [2, -11], [-1.4, -9]], true, 4), { bevel: 0 }).shade(-.16);
      P.path([[-1.6, -13.8], [1.6, -13.9]], F.peau, .96); P.dot(3.2, -13.2, F.peau, .92);
    },
    chignon(P, o, F, w) {
      const m = F.poil; P.begin().ball(-6, -14.6, 4.4, 4).commit(m); P.path([[-9, -14.4], [-7, -17.2], [-4, -16.6]], m, .84); P.path([[-8, -12.8], [-6, -15], [-3.4, -13.8]], m, .2);
      calotte(P, m, [[-2.4, -5.4], [-6, -7.4], [-7.2, -11], [-4.6, -14.6], [0, -16.2], [4.6, -15.4], [7.4, -12.4], [7, -10.4], [3.6, -12.4], [-.4, -10.4], [-1.6, -7]]); P.path([[-5.4, -10.6], [-2.6, -13.6], [2, -14.6]], m, .86); P.path([[-3.4, -9.4], [-.6, -12], [3, -13.6]], m, .24);
      P.begin().lock(-1.6, -8, -1.4 - w * .5, 7.4, 2.4, 1.6).commit(m, { edge: 1, bias: .06 }); P.begin().lock(6, -12.4, 1.6, 5, 2, -1).commit(m, { edge: 1, bias: .06 }); // anglaises
      P.line(-9.6, -18.4, -3.4, -12, 'gold', .8); P.begin().ball(-9.6, -18.4, 1.3).commit('j4', { edge: 1 });
    },
    long(P, o, F, w) {
      const m = F.poil; if (F.vieux) { // le crâne a gagné
        P.begin(.8).poly(spline([[-1.6, -9.6], [-3, -12.6], [-6.4, -12], [-8, -7], [-8.4, -1], [-6, 3], [-3.2, 0], [-2.2, -5]], true, 4), { bevel: 3 }).commit(m, { edge: 1, shadow: [1, 0, .14] }); P.path([[-6.4, -9], [-6.8, -3], [-5.6, 1]], m, .28); P.path([[-4.4, -11], [-5, -4]], m, .9); P.path([[-.8, -13.8], [2.4, -13.9]], F.peau, .96); return;
      }
      if (F.al.spectre) { L1(P, m, [[-3, -12, -9 - w, -4 + 1.6 * Math.sin((o.scarf || 0).ph || 0), 6, -2.6], [-1, -13.4, -7 - w, -7, 5, -2], [2, -13.6, -4 - w, -7.6, 4.4, -2]], { edge: 1 }); calotte(P, m, [...TEMPLE, [4, -12.4], [0, -11], [-2.2, -7]]); return; }
      calotte(P, m, [[-3, -2], [-7.4, -2.4], [-7.8, -8.4], [-6, -13.6], [-1.4, -16], [3.8, -15.6], [7.2, -12.6], [7.4, -9.8], [4.6, -12.4], [.6, -11], [-1.6, -7]]); P.path([[-5.8, -9.4], [-4, -13.2], [0, -14.8]], m, .86); P.path([[-4, -5], [-3.4, -10], [0, -12.8]], m, .24);
      if (F.fem) { for (const x of [-.4, 1.6, 3.6, 5.6]) P.begin().lock(x, -13.4, x * .1 - .4, 5, 2.8, .3).commit(m, { edge: 1, bias: .05 }); P.begin().lock(-1.8, -9, -.4 - w * .4, 11, 3, .8).commit(m, { edge: 1, bias: .08 }); if (F.id === 'selene') { P.path([[-3.4, -14], [1, -12.6], [6.6, -12.8]], 'm2', .8); P.begin().ball(4, -13, 1.4).commit('j2', { edge: 1 }); } }
      else { P.begin().lock(1.6, -14.8, -3.2 - w * .4, 13.6, 3.4, 1.6).commit(m, { edge: 1, bias: .08 }); P.begin().lock(3.6, -14.8, 3.6 - w * .3, 11.6, 2.6, -2).commit(m, { edge: 1, bias: .06 }); }
    },
    capuche(P, o, F, w) {
      const m = F.tissu, s = F.ombre; if (!s) { P.begin().lock(1, -12.6, -1.6, 6, 3.4, .8).commit(F.poil, { edge: 1, bias: .06 }); P.begin().lock(4, -13, 2, 5, 3, .4).commit(F.poil, { edge: 1, bias: .06 }); }
      P.begin(.6).poly(spline([[-1.6, .8], [-6.8, 1], [-9, -5], [-8.4, -11], [-10.4 - w, -14.6], [-4.6, -17.6], [2, -17.8], [7.4, -14.6], [8.6, -10.4], [6, -12], [2, -12], [-.8, -8.6], [-1.4, -3]], true, 4), { bevel: 3.6, curve: .4 }).commit(m, { shadow: [1, 1, .3] });
      P.path([[-6.4, -2], [-7, -8], [-5, -13], [-1, -15.6]], m, .74); P.path([[-4, -1], [-4.6, -7], [-2.6, -11.6]], m, .2); P.path([[-.4, -8.4], [2.2, -11.4], [6, -11.4]], m, .1);
      if (s) { P.begin().poly([[-1.2, -11], [8, -11.6], [8, -1], [-1.2, -1]], { bevel: 0 }).shade(-.56); if (o.eye !== 'blink') { pose(P, ['kkk', 'krR'], -.2, -7.4, F.oeil); pose(P, ['kk', 'Rk'], 5, -7.4, F.oeil); } P.begin().poly(spline([[0, -4.4], [4, -3.6], [7.4, -4.6], [6.6, 0], [3, 1], [-.4, -.4]], true, 3), { bevel: 1.6 }).commit('hNoir', { edge: 1, bias: .06 }); P.path([[1, -2.6], [4, -2], [6.4, -2.8]], 'hNoir', .66); } // le visage dans l'ombre, un masque
      else P.begin().lock(-2, -4.6, -.4 - w * .4, 6.4, 2.6, .6).commit(F.poil, { edge: 1 });
    },
    queue(P, o, F, w) {
      const m = F.poil; calotte(P, m, [[-3, -4.6], [-6.6, -7], [-7.2, -11.4], [-4.4, -14.8], [0, -15.8], [4.6, -14.8], [7.4, -12], [7.2, -10], [4, -12], [.4, -10.8], [-1.6, -7]]); P.path([[-6, -10.6], [-3.4, -13.4], [1, -14.4]], m, .86); P.path([[-5, -9.6], [-1, -12.4], [3, -13]], m, .24);
      P.begin().ball(-6.6, -12.6, 1.8).commit(F.tissu, { edge: 1 }); L1(P, m, [[2.6, -13.6, -2.2, 5.4, 3.2, .8], [5, -13.4, 2.4, 4.6, 2.8, .4]], { edge: 1, bias: .06, shadow: [0, 1, .16] }); P.begin().lock(-1.8, -8, -.8 - w * .4, 6, 2, .8).commit(m, { edge: 1 });
    },
    crete(P, o, F, w) {
      const m = F.poil; P.begin().poly(spline([[-2, -5], [-7, -6], [-7, -12], [-1, -14.4], [6, -12.6], [2, -10.6], [-1.4, -9]], true, 4), { bevel: 0 }).shade(-.18);
      L1(P, m, [[-5.4, -7, -6.4 - w, 1, 5, -1], [-5.6, -10, -6.6 - w, -3, 5.4, -1], [-4, -12.6, -5 - w, -6.4, 5.6, -1], [-1, -13.8, -2.6 - w, -8.6, 5.6, -1], [2.2, -13.6, .2 - w, -8, 5.4, -1], [4.8, -12.4, 3 - w, -5.4, 4.6, -.8]], { edge: 1, bias: .02 });
      P.begin().limb(-5.4, -8, 1.8, -1, -13.2, 2).limb(-1, -13.2, 2, 5.6, -12.2, 1.4).commit(m, { edge: 0, bias: -.1 }); P.dot(-2.4, -3.6, 'gold', .9);
    },
    tresse(P, o, F) { // nattes plaquées
      const m = F.poil; calotte(P, m, [...TEMPLE, [4, -11.6], [.6, -10.8], [-1.8, -7.6], [-2.6, -4.4]]); for (const a of [[[5.6, -12.4], [0, -13.2], [-5, -9]], [[6.4, -13.6], [0, -15], [-6, -11]], [[2.4, -11.4], [-1.4, -10.6], [-4.6, -6.4]]]) { P.path(a, F.peau, .28); } P.path([[4, -13.8], [-1, -14.4], [-5, -11.4]], m, .7);
      P.begin().ball(-6.4, -8.6, 1.6).commit('gold', { edge: 1 }); P.dot(-2.4, -3.4, 'gold', .95);
    },
    voile(P, o, F, w) { // voile, bandeau blanc, une plume au front
      const m = F.tissu; P.begin().poly(spline([[-2.4, -7], [-1.6, -11.8], [2.6, -13.4], [7.6, -12], [7.4, -9.8], [3, -10.6], [.4, -9.6], [-.4, -6]], true, 4), { bevel: 1.4 }).commit('hBlanc', { edge: 1, shadow: [0, 1, .18] });
      P.begin(.6).poly(spline([[-.6, 2], [-7, 3], [-9.6, -3], [-8.6, -10], [-6, -15.4], [0, -18], [5.8, -16], [8.2, -12], [3, -13.2], [-1.2, -11.2], [-2, -6], [-1.4, -2]], true, 4), { bevel: 3.4, curve: .4 }).commit(m, { shadow: [1, 1, .26] }); P.path([[-7, 0], [-7.6, -7], [-5.2, -13], [-.4, -16]], m, .76); P.path([[-4.4, 0], [-4.8, -7], [-2.4, -12]], m, .2);
      L1(P, m, [[-4, -15.6, -6 - w, -3.4, 3, -.8], [-5.6, -13, -6 - w, -.6, 3, -.6], [-2, -16.6, -4.4 - w, -5.4, 2.8, -.8]], { edge: 1, bias: .1 });
    },
  };
  /* --- barbes --- */
  function barbe(P, o, F) {
    const m = F.poil, b = F.al.barbe, ph = (o.scarf || 0).ph || 0, w = (o.wind || 0) * 1.6, s = Math.sin(ph - 1) * .9;
    if (b === 'moustache') { // cirée, les pointes en l'air
      P.path([[2, -3.4], [7.4, -3.4]], m, .2); P.path([[2.6, -2.6], [7, -2.6]], m, .06); P.path([[2, -3.4], [.6, -3.6], [.2, -4.6]], m, .06); P.path([[7.4, -3.4], [9, -4], [9.4, -5]], m, .06); P.dot(4.8, -1.4, m, .3); return;
    }
    if (b === 'courte') {
      P.begin(.8).poly(spline([[-2.6, -7], [-3.2, -3], [-.6, .6], [4, 1.8], [7, -.4], [6.8, -3], [3.6, -4], [1.2, -3.2], [-.6, -5.4]], true, 4), { bevel: 2.4 }).commit(m, { edge: 1, bias: -.02 }); for (const [x, y] of [[-1.4, -3], [1, -1], [3.6, .4], [5.6, -1]]) P.dot(x, y, m, .74); return;
    }
    if (F.al.spectre) { // une fumée : longues mèches qui montent et se tordent
      const y = [0, 1, 2, 3, 4].map((i) => Math.sin(ph - i * 1.1) * 2.4);
      L1(P, m, [[-1.6, -4, -9 - w, 7 + y[0], 5, 2.6], [0, -2.6, -8 - w, 13 + y[1], 6, 3], [2.2, -2, -4 - w, 17 + y[2], 6.4, 3], [4.4, -2, 1 - w, 15 + y[3], 5.6, -2.6], [5.6, -2.8, 4 - w, 9 + y[4], 4.4, -2.4]], { edge: 1 });
      P.begin(1).ball(2.6, -1.4, 4.6, 2.8).lock(3, -4, -5.4, 1.6, 2.8, .8).lock(4, -4, 4.4, 1.6, 2.4, -.8).commit(m, { edge: 1, bias: .06 }); return;
    }
    const n = F.nain, L = n ? 15 : F.vieux && !F.fort ? 17 : 14, W = n ? 1.35 : F.fort ? 1.3 : 1;
    P.begin(1).poly(spline([[-2.8, -7], [-4.2 * W, -2], [-3.4 * W - w * .5, L * .4], [-.4 - w + s * .6, L * .8], [2 - w + s, L], [4.6 - w * .8 + s * .5, L * .74], [6.4 * W * .9, L * .3], [7.2, -2.6], [3.8, -4.2], [1, -3.4], [-.8, -5.4]], true, 4), { bevel: 3.2, curve: .4 }).commit(m, { shadow: [0, 1, .22] });
    P.path([[-1.6, -2], [-1.4 - w * .4, L * .34], [.8 - w + s, L * .76]], m, .26); P.path([[2.4, -.4], [2.2 - w * .4, L * .4], [2 - w + s, L * .8]], m, .24); P.path([[5, -1], [4.8, L * .24], [3.8 - w * .6 + s, L * .6]], m, .3); P.path([[.4, .6], [.2, L * .3]], m, .9); P.path([[3.8, 0], [3.6, L * .3]], m, .9);
    P.begin().lock(4.4, -4, -5.8, 1.8, 2.8, .8).commit(m, { edge: 1, bias: .1 }); P.begin().lock(4.6, -4, 4.6, 1.4, 2.4, -.8).commit(m, { edge: 1, bias: .1 }); // moustache par-dessus
    if (n) { for (const [x, y] of [[-1.6, L * .5], [4.4, L * .46]]) P.begin().ball(x - w * .5, y, 1.5).commit('gold', { edge: 1 }); P.begin().ball(1.8 - w * .9 + s, L * .82, 1.7).commit('gold', { edge: 1 }); }
  }
  /* --- ce qu'on porte sur la tête --- */
  function parure(P, o, F) {
    const a = F.porte;
    if (a === 'chapeau') { // haut-de-forme d'huissier et lorgnon
      P.begin().poly(spline([[-6, -12.6], [-6, -18], [-7, -25.4], [-1, -26.8], [5.8, -26.6], [5.4, -19], [6.2, -13.6]], true, 4), { bevel: 3, curve: .7 }).commit('hNoir', { shadow: [0, 1, .2] }); P.path([[-3.6, -24.6], [-3, -17.6]], 'hNoir', .8); P.path([[-2.6, -24.8], [-2, -17.6]], 'hNoir', .62);
      P.begin().poly([[-6.4, -16.8], [5.8, -17.6], [6.2, -14], [-6.4, -13]], { bevel: 1 }).commit('scarf', { bias: -.12, edge: 1 }); P.begin().poly([[1, -18], [4.4, -18.2], [4.4, -14.6], [2.7, -13.2], [1, -14.4]], { bevel: 1 }).commit('gold', { edge: 1 });
      P.begin().limb(-9, -12, 1.3, 9.8, -13.2, 1.3).commit('hNoir', { shadow: [0, 2, .24], bias: .06 }); P.path([[-9, -12.8], [-2, -13], [9, -14]], 'hNoir', .72);
      const fin = P.echelle() > 1.6; P.stamp(fin ? ['..ggggg..', '.g.....g.', 'g.......g', 'g.......g', 'g.......g', 'g.......g', '.g.....g.', '..ggggg..'] : ['.ggg.', 'g...g', 'g...g', 'g...g', '.ggg.'], -1.2, -8.2, { g: ['gold', .8] }); P.path([[1, -3.4], [-.6, -1], [-1.6, 3]], 'gold', .5); // le lorgnon et sa chaîne
    } else if (a === 'lunettes') { // grosses lunettes de forge, relevées sur le front
      P.path([[-7.4, -9.2], [-3, -11.4], [7, -12]], 'hFonce', .3); P.path([[-7.4, -10.2], [-3, -12.4], [7, -13]], 'hFonce', .6);
      for (const [x, r] of [[5.8, 2.4], [.8, 3.1]]) { P.begin().ball(x, -12.2, r, r).commit('gold', { bias: -.04, shadow: [0, 1, .26] }); P.begin().ball(x, -12.2, r - 1.1, r - 1.1).commit('j5', { edge: 0, bias: .1 }); P.dot(x - 1, -13, 'eyewhite', .9); }
    } else if (a === 'bandeau') {
      const ph = (o.scarf || 0).ph || 0; if (F.al.coiffure !== 'capuche') for (const d of [0, 1]) P.begin().lock(-6.4, -9.6, -8, 1 + d * 3 + Math.sin(ph + d) * 1.6, 2.4, 1).commit('hOcre', { bias: -d * .12 });
      P.begin().poly(spline([[-1.4, -10], [2.4, -11.6], [7.6, -11.2], [7.6, -9], [2.4, -9.2], [-1, -7.8]], true, 3), { bevel: 1 }).commit('hOcre', { edge: 1, shadow: [0, 1, .2] }); P.dot(4.8, -10.4, 'g3', .8); P.dot(4.8, -9.8, 'g3', .5);
    }
    if (F.id === 'oswin') { P.begin().lock(-2.8, -7, -8, -8.4, 3, -1.6).commit('hAzur', { edge: 1, bias: .08 }); P.line(-2.8, -6.8, -9.4, -14, 'hBlanc', .8); } // la plume derrière l'oreille
  }
  /* ce qui tombe dans le dos : cheveux longs, natte, queue, voile. À dessiner avant le torse */
  function nuque(P, T, o, gear) {
    if (gear.allure && gear.allure.tete) return RIG.RC.tete(P, T, o, gear, true);
    const F = fiche(gear.allure || ILAN, gear.id), co = F.al.coiffure, W = o.scarf || { ph: 0 }, w = o.wind || 0, s = Math.max(-.6, o.sway || 0), couche = clamp((Math.abs(o.lean || 0) - .8) / .5, 0, 1), ang = lerp(PI * .56 + s * .5 + w * .2, PI * 1.02, couche), m = F.poil; // à terre ou en plein bond, les cheveux filent derrière
    if (co === 'long') { const a = ap(T, -4.6, -8), l = F.al.spectre ? 24 : F.vieux ? 15 : 23; for (const [d, g, r] of [[.34, -.16, 3.2], [0, -.04, 4]]) ruban(P, a[0], a[1], { ang: ang + d + (F.al.spectre ? .5 : 0), bend: F.al.spectre ? .6 : .2, amp: F.al.spectre ? .6 : .22, ph: W.ph - d * 3, len: l * (1 - d * .4), w: r, k: 3 }, m, g); }
    else if (co === 'queue') { const a = ap(T, -7, -12); ruban(P, a[0], a[1], { ang: ang + .5, bend: -.5, amp: .3, ph: W.ph, len: 19, w: 3, k: 3 }, m, -.04); }
    else if (co === 'voile') { const a = ap(T, -5, -4); ruban(P, a[0], a[1], { ang: ang + .1, bend: .24, amp: .2, ph: W.ph, len: 20, w: 5, k: 3 }, F.tissu, -.06); }
    else if (co === 'tresse') { const a = ap(T, -6.4, -7.6), c = chain(a[0], a[1], ang + .14, 21, 7, -.2, .24, W.ph, 3); P.use(null); c.forEach(([x, y], i) => { if (i < 7) P.begin().ball(x + (i & 1 ? .8 : -.8), y, 2.6 - i * .16, 2.2).commit(m, { edge: 1, bias: i & 1 ? .04 : -.06 }); }); for (const i of [3, 6]) P.begin().ball(c[i][0], c[i][1], 1.9, 1.4).commit('gold', { edge: 1 }); P.begin().lock(c[7][0], c[7][1] - 1.4, .4, 4.4, 2.8, .4).commit(m, { edge: 1 }); }
    if (F.porte === 'bandeau') { const a = ap(T, -7.4, -9); for (const d of [0, 1]) ribbon(P, a[0], a[1] + d, { ang: ang + .9 - d * .4, bend: -.2, amp: .4, ph: W.ph - d, len: 15 - d * 4, w: 1.3 }, 'hOcre', -d * .14, 5); }
  }

  /* ================= CORPS ================= */
  const CUISSE = [[0, 3.9, 3.4], [.25, 3.9, 3.7], [.6, 3, 3.2], [.9, 2.35, 2.6], [1, 2.3, 2.5]], MOLLET = [[0, 2.3, 2.45], [.1, 2.5, 2.35], [.32, 3.1, 2.1], [.6, 2.35, 1.8], [.88, 1.5, 1.45], [1, 1.45, 1.45]], TIGE = [[0, 3, 2.4], [.35, 2.9, 2.2], [.7, 2.1, 1.95], [1, 1.95, 1.95]];
  const BICEPS = [[0, 2.7, 2.5], [.3, 2.5, 2.85], [.7, 1.95, 2.2], [1, 1.9, 1.9]], AVANT = [[0, 1.95, 2], [.22, 2.35, 2.25], [.6, 1.75, 1.7], [1, 1.25, 1.2]], MANCHE = [[0, 3.1, 2.9], [.35, 2.9, 3], [.8, 2.5, 2.6], [1, 2.4, 2.4]], MANCHETTE = [[0, 2.35, 2.35], [.3, 2.55, 2.5], [1, 1.75, 1.7]], CLOCHE = [[0, 2.3, 2.4], [.5, 2.6, 3], [1, 2.9, 4.4]];
  const long = (P, a, b, t, d = 0) => { const x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y) || 1; return [a[0] + x * t - y / L * d, a[1] + y * t + x / L * d]; }; // un point le long d'un membre, décalé vers le dos
  function jambe(P, hx, hy, f, bias, t, E, c) {
    const k = ik(hx, hy, f[0], f[1] - 3, c.l[0], c.l[1], -1), a = Math.atan2(k.y - k.ey, k.x - k.ex), cs = Math.cos(a), s = Math.sin(a), g = c.gj, bo = E.botte || 'boots', u = P.echelle(), H = [hx, hy], G = [k.x, k.y], C = [k.ex, k.ey], nu = E.jambe === E.peau, m = E.jambe || 'pants', ch = nu ? 1 : 1.08;
    P.use(null).begin(.9 * u).membre(...H, ...G, CUISSE, g * ch).membre(...G, ...C, MOLLET, g * ch).commit(m, { bias }); const id = [P.order];
    if (nu) { P.bosse(...long(P, H, G, .98, -.5 * g), 1.9 * g, 1.7 * g, .2, id); P.sillon([long(P, H, G, .5, -.6 * g), long(P, H, G, .86, -.4 * g)], .6, .1, id); P.pli([long(P, G, C, .14, -.6 * g), long(P, G, C, .8, -.6 * g)], 1.1, .16, id); }
    else { P.pli([long(P, H, G, .1, 3 * g), long(P, H, G, .3, -2.4 * g)], 1.7, .24, id); P.pli([long(P, H, G, .82, 2.2 * g), long(P, H, G, .92, -2 * g)], 1.3, .22, id); P.pli([long(P, H, G, 1, 2.4 * g), long(P, G, C, .12, -1.6 * g)], 1.3, .2, id); P.pli([long(P, G, C, .3, 2.8 * g), long(P, G, C, .24, -1.6 * g)], 1, .14, id); P.pli([long(P, H, G, .34, -.4 * g), long(P, H, G, .76, .4 * g)], 1.6, .14, id); }
    const h = E.bas ? 0 : E.tige || .62, haut = [k.ex + cs * c.l[1] * h, k.ey + s * c.l[1] * h], n3 = 3; // la botte : une tige ajustée, un cou-de-pied, une semelle et son talon
    const PT = xf(k.ex, k.ey, f[2] || 0, Math.sqrt(g)), sem = E.bas ? .5 : .75;
    if (E.lacets && !E.bottes) { // sandales : le pied nu, des lanières jusqu'au mollet
      P.use(PT).begin(.4 * u).poly(spline([[-2, -1.4], [.8, -1.6], [2.6, .2], [5.2, 1.3], [6.4, 1.9], [6.4, 2.6], [-2, 2.6]], true, 4), { bevel: 1.4 }).commit(E.peau, { bias }); P.begin().poly([[-2.5, 2.2], [6.8, 2.2], [6.6, n3], [-2.5, n3]], { bevel: .5 }).commit(bo, { bias }); for (const x of [-1, 1.4, 3.6]) P.path([[x, 2.4], [x + .4, x < 0 ? -1.4 : .2 + x * .24]], bo, .5); P.use(null);
      if (t < 0) for (const v of [.1, .24, .38, .52]) { P.path([long(P, C, G, v, -1.7 * g), long(P, C, G, v + .09, 1.9 * g)], bo, .55); P.path([long(P, C, G, v, 1.7 * g), long(P, C, G, v + .09, -1.9 * g)], bo, .3); }
    } else {
      P.begin(.7 * u); if (h) P.membre(...haut, k.ex, k.ey + .6, TIGE, g); P.use(PT).poly(spline([[-2.3, -2.2], [1.7, -2.4], [2.5, -.9], [4.3, -.2], [5.7, .5], [6.4, 1.5], [6.3, n3 - sem], [-2.4, n3 - sem]], true, 4), { bevel: 1.7, curve: .2 }).commit(bo, { bias }); const ib = [P.order];
      P.begin().poly([[-2.7, n3 - sem - .1], [6.5, n3 - sem - .1], [6.3, n3], [1.4, n3], [1, n3 - .3], [-.4, n3 - .3], [-.7, n3], [-2.6, n3]], { bevel: 0 }).commit(bo === F_PIED ? 'hFonce' : 'dark', { bias: bias - .1, edge: 0, grain: false });
      P.pli([[-1.8, -1.2], [2.2, -1.6]], .8, .26, ib); P.pli([[-1.6, .1], [2.6, -.6]], .7, .2, ib); P.sillon([[3.4, .4], [2.6, 2]], .4, .14, ib); if (E.bas === 'boucle') { P.begin().poly([[2, -1], [3.6, -.6], [3.6, .8], [2, .4]], { bevel: .4 }).commit('gold', { edge: 1 }); } P.use(null);
      if (h) { P.pli([long(P, haut, C, .5, 2 * g), long(P, haut, C, .6, -1.8 * g)], .9, .16, ib); const q = long(P, haut, C, .02), w = long(P, haut, C, .16); P.begin().membre(...q, ...w, [[0, 3.25, 2.75], [1, 3.05, 2.5]], g).commit(bo, { bias: bias + .1, edge: 1 }); P.path([long(P, haut, C, .16, 2.9 * g), long(P, haut, C, .19, -2.4 * g)], bo, .1); if (!nu && t < 0) { P.path([long(P, haut, C, .74, 2 * g), long(P, haut, C, .74, -1.8 * g)], bo, .12); P.begin().ball(...long(P, haut, C, .74, -1), .75).commit('gold', { edge: 1, bias: -.12 }); } }
    }
    P.use(null); if (t >= 0) ARMURES.jambiere(P, t, k, a, f, bias, { H, G, C, g }); else if (E.genou) { P.begin().ball(k.x + .5, k.y, 2.5 * g, 2.3 * g).commit(E.genou, { bias, shadow: [0, 1, .16] }); P.dot(k.x + .7, k.y - .4, E.genou, .97); } return k;
  }
  const F_PIED = 'hChausse'; // pied bandé des pauvres et des moines : semelle de corde
  function bras(P, sx, sy, h, bend, bias, t, E, c) {
    const k = ik(sx, sy, h[0], h[1], c.b[0], c.b[1], bend), fa = Math.atan2(k.ey - k.y, k.ex - k.x), sl = E.manche || 'shirt', mb = bias + (E.bias || 0), g = c.g, u = P.echelle(), S = [sx, sy], K = [k.x, k.y], M = [k.ex, k.ey], gr = E.tex ? 'maille' : undefined, peau = E.peau || 'skin', s = bend < 0 ? -1 : 1;
    const lg = E.long, vers = (o) => Object.assign({ bias: mb, grain: gr }, o); P.use(null);
    if (E.nu || !lg) { P.begin(.6 * u).membre(...K, ...M, AVANT, g).commit(peau, { bias }); const q = [P.order]; P.pli([long(P, K, M, .08, .3), long(P, K, M, .7, .2)], 1.2, .16, q); }
    if (lg) { P.begin(.5 * u).membre(...K, ...(E.ample ? long(P, K, M, .86) : M), E.ample ? CLOCHE : MANCHETTE, g).commit(sl, vers()); const q = [P.order]; if (E.ample) { P.pli([long(P, K, M, .1, 0), long(P, K, M, .84, -2.6 * g)], 1.5, .26, q); P.pli([long(P, K, M, .2, 1), long(P, K, M, .84, .2)], 1.1, .18, q); P.path([long(P, K, M, .86, 2.7 * g), long(P, K, M, .88, -4.1 * g)], E.lisere || sl, E.lisere ? .7 : .75); } else if (!gr) { P.pli([long(P, K, M, .3, 2), long(P, K, M, .42, -2)], .9, .2, q); P.pli([long(P, K, M, .62, 1.7), long(P, K, M, .72, -1.7)], .8, .16, q); } }
    if (E.nu) { P.begin(.8 * u).membre(...S, ...K, BICEPS, g * 1.06).ball(sx, sy + .3, 3.1 * g, 3 * g).commit(peau, { bias }); const q = [P.order]; P.bosse(...long(P, S, K, .1), 3 * g, 3 * g, .2, q); P.sillon([long(P, S, K, .3, 2 * g), long(P, S, K, .36, 0), long(P, S, K, .3, -2 * g)], .6, .14, q); P.bosse(...long(P, S, K, .56, -.8 * g), 2 * g, 2.8 * g, .2, q); P.sillon([long(P, S, K, .4, .9 * g), long(P, S, K, .9, .5 * g)], .5, .12, q); if (E.brassiere) P.begin().membre(...long(P, S, K, .54), ...long(P, S, K, .6), [[0, 2.35, 2.5], [1, 2.2, 2.3]], g * 1.04).commit(E.brassiere, { edge: 1, bias }); }
    else {
      const b = E.bouffe || 1; P.begin(.8 * u).membre(...S, ...(lg ? K : long(P, S, K, .9)), MANCHE, g * b).ball(sx + .2, sy + .5, 3.1 * g * b, 3.4 * g * b).commit(sl, vers()); const q = [P.order];
      if (!gr) { P.pli([long(P, S, K, .02, 2.4 * g), long(P, S, K, .4, -2.2 * g)], 1.4, .24, q); P.pli([long(P, S, K, .3, 2.6 * g), long(P, S, K, .62, -2 * g)], 1.2, .2, q); P.pli([long(P, S, K, .74, 2.4 * g), long(P, S, K, .9, -2.2 * g)], 1, .22, q); }
      if (!lg) P.begin().membre(...long(P, S, K, .84), ...long(P, S, K, .98), [[0, 2.8, 2.9], [1, 2.7, 2.7]], g).commit(sl, { bias: mb + .08, edge: 1, grain: gr }); // revers de manche
    }
    const T = xf(k.ex, k.ey, fa, g); if ((t < 0 || !ARMURES.brassard(P, t, T, bias, { K, M, g, long: Math.hypot(k.ex - k.x, k.ey - k.y) / g })) && E.poignet !== '') { P.use(T).begin().poly([[-4.6, -2.2], [-.9, -1.7], [-.9, 1.7], [-4.6, 2.2]], { bevel: 1.2, curve: .4 }).commit(E.poignet || 'glove', { bias: bias + .02 }); for (const x of [-3.7, -1.9]) P.line(x, -2, x, 1.9, E.poignet || 'glove', .14); }
    P.use(null); return { k, fa };
  }
  /* la main serrée sur un manche : le dos de la main, quatre doigts repliés, le pouce par-dessus */
  function poing(P, x, y, a, bias, t, E, c) {
    const m = (t >= 0 && ARMURES.gantelet(t)) || E.main || 'glove', q = Math.sqrt(c.g) * .98, u = P.echelle();
    P.use(xf(x, y, a, q)).begin(.4 * u).poly(spline([[-2.4, -1.9], [.4, -2.3], [2.2, -1.6], [2.3, 1.2], [1.2, 2.2], [-1.8, 2.1], [-2.7, .6]], true, 4), { bevel: 1.6, curve: .5 }).commit(m, { bias }); const id = [P.order];
    for (const [X, d] of [[-1.35, 0], [-.15, .1], [1, 0]]) P.sillon([[X, .1 + d], [X + .1, 2.1]], .3, .24, id); P.sillon([[-2, -.1], [2, -.3]], .35, .12, id);
    P.begin(.3 * u).limb(-1.2, -1.3, .9, 1.4, -.9, .72).commit(m, { bias: bias + .05, edge: 1 }); if (u > 3.5 && m === E.peau) P.dot(1.7, -1, m, .92); P.use(null);
  }

  /* ruban souple : écharpe, bannières, cheveux… w : { ang, bend, amp, ph, k, len, w } ; bout en queue d'aronde, ou en pointe (ruban) */
  function ribbon(P, x, y, w, name, bias, n = 7) { return bande(P, x, y, w, name, bias, n, false); }
  function ruban(P, x, y, w, name, bias) { return bande(P, x, y, w, name, bias, 6, true); }
  function bande(P, x, y, w, name, bias, n, pointe) {
    const c = chain(x, y, w.ang, w.len, n, w.bend, w.amp, w.ph, w.k || 4.4), A = [], B = [];
    for (let i = 0; i <= n; i++) { const t = i / n, r = w.w * (pointe ? .8 + .5 * Math.sin(t * 2.4) - t * t * .5 : .55 + .55 * Math.sin(.3 + t * 2.1)), s = Math.sin(c[i][2]), k = Math.cos(c[i][2]); A.push([c[i][0] + s * r, c[i][1] - k * r]); B.unshift([c[i][0] - s * r, c[i][1] + k * r]); }
    const e = c[n], ca = Math.cos(e[2]), sa = Math.sin(e[2]), r = w.w * .9;
    const end = pointe ? [[e[0] + ca * w.w * 1.6, e[1] + sa * w.w * 1.6]] : [[e[0] + ca * 3.6 + sa * r, e[1] + sa * 3.6 - ca * r], [e[0] + ca * .2, e[1] + sa * .2], [e[0] + ca * 2.6 - sa * r, e[1] + sa * 2.6 + ca * r]];
    P.use(null).begin().poly(spline(A, false, 3).concat(end, spline(B, false, 3)), { bevel: pointe ? w.w * .8 : 1.8 }).commit(name, { bias });
    if (pointe) { for (const [u, k] of [[-.42, -.16], [.4, -.14], [0, .14]]) P.path(c.slice(1).map((q) => [q[0] + Math.sin(q[2]) * w.w * u, q[1] - Math.cos(q[2]) * w.w * u]), null, k, { on: true }); return c; }
    for (let i = 1; i < n; i++) { // plis : le ton suit la courbure du tissu
      const d = c[i + 1][2] - c[i - 1][2], q = clamp(-d * .9, -.24, .24); if (Math.abs(q) < .06) continue;
      P.begin().limb(c[i][0], c[i][1], w.w, c[i + 1][0], c[i + 1][1], w.w).shade(q, [P.order]);
    }
    return c;
  }

  /* ================= HABITS =================
     E : manche, long (avant-bras couvert), ample, nu, poignet, main, jambe, botte, bas (chaussure basse) ; torse, jupe, col : ce qui se dessine */
  const al_nu = (F) => !!F.al.nu;
  function habit(F) {
    const m = F.tissu, k = F.al.tenue, E = { peau: F.peau, main: 'glove', genre: k };
    if (k === 'forgeron') return Object.assign(E, { manche: F.ilan ? 'shirt' : m });
    if (k === 'noble') return Object.assign(E, F.fem ? { manche: m, long: true, bouffe: 1.3, poignet: 'shirt', main: 'shirt', jambe: m, botte: 'boots', bas: 'x', longue: 1 } : { manche: F.al.couleur === 'or' ? 'shirt' : m, long: true, poignet: 'shirt', main: F.al.couleur === 'or' ? 'gold' : 'hBlanc', jambe: F.al.couleur === 'or' ? 'hNoir' : 'hChausse', botte: 'dark', bas: F.al.couleur === 'or' ? '' : 'boucle' });
    if (k === 'garde') return Object.assign(E, { manche: 'iron', long: true, tex: ARMURES.etoffe(1).tex, poignet: 'hFonce', main: 'hFonce', jambe: 'hChausse', botte: 'hFonce' });
    if (k === 'bure') return Object.assign(E, { manche: 'hBure', long: true, ample: true, poignet: '', main: F.peau, jambe: F.peau, botte: F_PIED, bas: 'x', longue: .84 });
    if (k === 'cuir') return Object.assign(E, F.fort ? { manche: 'leather', nu: true, torseNu: !F.fem, brassiere: 'gold', poignet: 'hFonce', main: F.peau, jambe: 'hChausse', botte: 'hFonce' } : { manche: m, poignet: 'hFonce', main: F.nain || F.id === 'pioche' ? F.peau : 'hFonce', long: !F.nain && F.id !== 'pioche', jambe: 'hChausse', botte: 'hFonce' });
    if (k === 'robe') return Object.assign(E, { manche: m, long: true, ample: true, poignet: '', main: F.peau, jambe: m, botte: 'boots', bas: 'x', longue: 1 });
    if (k === 'tunique') return Object.assign(E, { manche: al_nu(F) ? F.peau : m, nu: al_nu(F), torseNu: F.al.nu === 'torse', poignet: F.al.lisere || 'gold', main: F.peau, jambe: F.peau, botte: 'hFonce', bas: 'x', lacets: 1 }); // l'habit des vieux récits : un drapé, une ceinture, des sandales. nu : 'bras' ou 'torse' ; lisere : sa bordure
    if (k === 'cape') return Object.assign(E, { manche: 'dark', long: true, poignet: 'hFonce', main: 'dark', jambe: 'dark', botte: 'hNoir' });
    return Object.assign(E, { manche: 'hToile', poignet: 'hBure', main: F.peau, jambe: 'hChausse', botte: 'hBure', bas: 'x' });
  }
  const TORSE = [[-6, -14.8], [-3.6, -17.2], [-1.4, -18.2], [2.8, -18.2], [5, -17], [7, -14], [6.7, -10], [5.2, -4.6], [4.8, 1.4], [-4.7, 1.4], [-4.4, -4], [-6, -9.6]];
  const TAILLE = [[-5.4, -15], [-2.8, -17.8], [3.6, -17.8], [6, -15], [7.4, -11.6], [5.4, -7.6], [4, -3.6], [5.2, 1.4], [-5.2, 1.4], [-3.8, -4], [-5, -9]]; // femme
  const V = (P, L, m, t) => { for (const l of L) P.path(l, m, t); };

  /* torse nu : pectoraux, sternum, côtes, ventre dessiné sans excès */
  function muscles(P, F, id) {
    const n = F.fort ? 1.2 : F.vieux ? .7 : 1; P.bosse(-.6, -12.6, 3, 2.5, .2 * n, id); P.bosse(4.6, -12.5, 2.4, 2.4, .2 * n, id); P.sillon([[-3.4, -11.2], [-.8, -10], [1.8, -10.7], [4.4, -10.1], [6.4, -11]], .55, .22 * n, id); P.sillon([[1.9, -15.2], [2, -10.6], [1.9, -1]], .5, .18 * n, id);
    for (const y of [-7.6, -5, -2.4]) P.sillon([[-.4, y], [1.9, y + .4], [4.2, y]], .42, .13 * n, id); P.sillon([[-4.6, -8.6], [-2.8, -7.4]], .45, .13 * n, id); P.sillon([[-4.2, -6.4], [-2.4, -5.4]], .45, .12 * n, id); P.sillon([[-2.6, -16.4], [1.6, -15.6], [5, -16.4]], .5, .14 * n, id); P.sillon([[-2.6, -4], [-1.2, 1]], .5, .12 * n, id);
  }
  function torse(P, TT, F, E, lourd) {
    const m = F.tissu, k = E.genre, base = { forgeron: E.manche || 'shirt', noble: F.al.couleur === 'or' ? 'shirt' : m, garde: E.tex ? E.manche : 'iron', bure: 'hBure', cuir: E.torseNu ? F.peau : m, robe: m, cape: 'dark', haillons: 'hToile', tunique: E.torseNu ? F.peau : m }[k];
    P.use(TT).begin(F.fort || F.nain ? 2 : 0).poly(spline(F.fem ? TAILLE : TORSE, true, 3), { bevel: 4.8, curve: .75 }); if (!lourd && (F.al.corps === 'fort' && k !== 'cuir' && k !== 'garde' || F.nain)) P.ball(1.6, -4.6, 5.6, 6); // le ventre
    P.commit(k === 'garde' && lourd ? m : base, { shadow: [0, 2, .2], grain: E.tex ? 'maille' : undefined, bias: E.bias || 0 }); if (lourd) return; const id = [P.order];
    if (E.torseNu) muscles(P, F, id); else if (!E.tex) { P.pli([[-4.6, -14], [-2.6, -9], [-3.4, -3]], 1.3, .2, id); P.pli([[5.8, -13], [3.4, -8.6], [4, -3]], 1.3, .2, id); P.pli([[-4.4, -2.4], [0, -3.6], [4.4, -2.2]], 1.1, .18, id); P.pli([[-4.2, .4], [.6, -.8], [4.4, .6]], .9, .16, id); if (F.fem) { P.bosse(3.6, -11.4, 3, 2.7, .2, id); P.sillon([[.6, -9.4], [3, -8.4], [6, -8.9]], .7, .12, id); } else P.bosse(2.4, -12.4, 4.6, 3.2, .12, id); }
    if (k === 'forgeron' && !E.tex) { // bavette du tablier
      P.begin().poly([[-1, -13.4], [5.6, -13.4], [6, -6], [5.2, .5], [-3.8, .5], [-3, -6]], { bevel: 1.6, curve: .6 }).commit('leather', { shadow: [-1, 1, .14] });
      P.line(-.8, -13.4, -3.2, -17, 'leather', .4); P.line(5.4, -13.4, 4.2, -17, 'leather', .5); const ta = [P.order - 0]; P.sillon([[-.4, -9.6], [2.6, -9], [5.4, -9.6]], .5, .18); P.pli([[-1.4, -7], [1.6, -3.6], [1, .4]], 1.2, .18); P.pli([[4.8, -7.4], [3.4, -3.4], [4, .4]], 1.1, .16); P.path([[-.5, -12.8], [5.1, -12.8]], 'leather', .72); for (const x of [-.2, 4.8]) { P.begin().ball(x, -12, .62).commit('gold', { edge: 1, bias: -.1 }); }
    } else if (k === 'noble' && F.fem) { // corset lacé, décolleté clair
      P.begin().poly(spline([[-1, -17.6], [3.8, -17.8], [6.8, -13.6], [4.4, -12.4], [1, -13.4]], true, 3), { bevel: 1 }).commit(F.peau, { edge: 0 }); P.begin().poly([[1.6, -12.4], [6.4, -12], [4.8, -3], [3.4, .6], [1.6, -3]], { bevel: 1.2 }).commit('hBlanc', { edge: 1, bias: -.08 }); V(P, [[[2, -10], [5.6, -9.6]], [[2, -7.4], [5, -7.2]], [[2.2, -4.8], [4.4, -4.8]]], 'gold', .7); P.path([[-3.6, -16], [1, -12.8], [6.6, -12.4]], 'gold', .75);
    } else if (k === 'noble') { // habit à revers, gilet, jabot
      const g = F.al.couleur === 'or'; P.begin().poly([[1.4, -16], [5.8, -15], [6, -8], [4.8, 1], [2, 1], [1, -8]], { bevel: 1 }).commit(g ? 'hNoir' : 'm1', { edge: 1, bias: g ? 0 : -.3 }); for (const y of [-10.4, -7.4, -4.4]) P.dot(3.6, y, 'gold', .85);
      P.begin().poly([[-2.4, -17.4], [2, -16.8], [1.6, -8.4], [-.6, -12]], { bevel: 1 }).commit(g ? 'gold' : m, { bias: .08, edge: 1 }); P.path([[1, -8], [1.6, 1]], 'gold', g ? .8 : .5); if (!g) P.path([[3.6, -5], [2, -3.4], [0, -4.6]], 'gold', .8); // chaîne de montre
    } else if (k === 'garde') { // tabard et baudrier
      P.begin().poly([[-3, -16.4], [4.6, -16.6], [6.2, -10], [5.2, 1], [-4, 1], [-3.8, -9]], { bevel: 1.8, curve: .6 }).commit(m, { shadow: [-1, 1, .16] }); P.path([[-2.8, -15.6], [-3.4, -9], [-3.6, .4]], 'hBlanc', .5);
      P.begin().poly([[2.4, -12.4], [4.6, -9], [2.4, -5], [.4, -9]], { bevel: 1 }).commit(F.al.couleur === 'or' ? 'iron' : 'hBlanc', { edge: 1, bias: -.06 }); P.dot(2.4, -9, m, .3); P.line(-3.4, -15, 5, -3, 'hFonce', .5); P.line(-3.4, -14, 4.4, -2.6, 'hFonce', .25);
    } else if (k === 'bure') { // scapulaire de couleur, corde, chapelet
      P.begin().poly([[-.4, -16.6], [5, -16.4], [7.2, -7], [6, 1.2], [-1.2, 1.2], [-1.4, -7]], { bevel: 1.6, curve: .7 }).commit(m, { edge: 1, shadow: [-1, 1, .14] }); P.path([[-2, -15.4], [-1, -9.6], [2.6, -6.6], [5.4, -9.6], [5.4, -15]], 'hFonce', .5); for (const [x, y] of [[-1.4, -11], [.4, -8], [4.4, -8]]) P.dot(x, y, 'hFonce', .9); P.begin().poly([[2, -6.8], [3.4, -6.8], [3.4, -2.6], [2, -2.6]], { bevel: .4 }).commit('wood', { edge: 1, bias: .2 }); P.line(1, -5.4, 4.2, -5.4, 'wood', .75);
    } else if (k === 'cuir') { // justaucorps lacé
      if (E.torseNu) { P.begin().poly([[-5.4, -12.6], [6.8, -5.4], [6.4, -1.8], [-5.4, -8.8]], { bevel: 1.2 }).commit('hFonce', { edge: 2 }); P.begin().ball(2, -6.4, 1.8).commit('gold', { edge: 1 }); }
      else {
        P.begin().poly(spline([[-5, -13], [-2.4, -16.6], [.8, -15], [2.8, -11], [4.6, -15.4], [6.6, -12], [5.8, -7], [4.8, .8], [-4.8, .8], [-4.6, -6]], true, 3), { bevel: 2.4, curve: .6 }).commit('leather', { shadow: [0, 1, .16] }); V(P, [[[2, -10.4], [4, -8.6]], [[2, -8], [4, -6.2]], [[2, -5.6], [4, -3.8]]], 'hToile', .85); P.path([[2.8, -11], [2.9, .4]], 'leather', .1);
        if (F.nain) { for (const [x, y] of [[-3, -9], [-3, -5], [5.4, -8]]) P.dot(x, y, 'gold', .85); } else { P.line(-4.4, -13.6, 5, -4.6, 'hFonce', .4); P.line(-4.4, -12.6, 5, -3.6, 'hFonce', .2); P.dot(.4, -8.8, 'gold', .9); }
      }
    } else if (k === 'robe') { // galon, broderies
      P.path([[1.4, -16.6], [2.8, -10], [2.6, .6]], F.al.couleur === 'noir' ? 'hBlanc' : F.vieux ? 'gold' : 'hBlanc', .7); P.path([[2.4, -16.6], [3.8, -10], [3.6, .6]], F.al.couleur === 'noir' ? 'hBlanc' : F.vieux ? 'gold' : 'm2', .5);
      if (F.vieux) { P.begin().poly([[-2.6, -17], [.4, -17], [.8, 1], [-2.4, 1]], { bevel: 1 }).commit('hBlanc', { edge: 1, bias: -.06 }); for (const y of [-12, -8, -4]) P.dot(-1, y, 'gold', .7); } else if (F.id === 'selene') { P.begin().ball(2.4, -11, 1.8).commit('m2', { edge: 1 }); P.dot(3, -11.4, m, .1); P.dot(3, -10.6, m, .1); }
    } else if (k === 'tunique') { // drapé, une fibule à l'épaule
      const l = F.al.lisere || 'gold'; if (E.torseNu) { if (F.al.drape !== false) { P.begin().poly(spline([[-5.6, -15], [-1.4, -17.4], [2.6, -9], [5.6, -2], [4.8, 1], [-1, .6], [-4, -6]], true, 3), { bevel: 2, curve: .5 }).commit(m, { edge: 2, shadow: [1, 0, .16] }); const dr = [P.order]; for (const [a, b] of [[-4.4, -2.4], [-2.8, .6], [-1.2, 3.4]]) P.pli([[a, -14], [(a + b) / 2 - .6, -7], [b, 0]], 1.3, .26, dr); P.path([[-1.4, -17], [2.6, -9], [5.4, -2]], l, .75); } }
      else { for (const L of [[[-4, -15], [-2.6, -8], [-3, 0]], [[-1.6, -14.6], [.6, -8], [-.4, 0]], [[1.8, -13.8], [2.6, -7], [2, 0]], [[4.8, -14], [4.6, -7], [4.4, 0]]]) P.pli(L, 1.5, .26, id); P.pli([[-3.6, -13], [1.2, -11.4], [5.8, -13.4]], 1.3, .16, id); const u = P.echelle(); P.path([[-3, -17], [1.4, -14.4], [5.2, -16.8]], l, .7); P.path([[-3, -17 + 1 / u], [1.4, -14.4 + 1 / u], [5.2, -16.8 + 1 / u]], l, .4); }
      if (F.al.drape !== false) { P.begin().ball(-2.6, -15.6, 1.4).commit(l, { edge: 1 }); }
    } else if (k === 'cape') { V(P, [[[-3.4, -14], [1.4, -8], [5.4, -12]], [[-3.6, -11], [1.4, -5], [5, -8.4]]], 'm1', .5); P.begin().ball(1.4, -8, 1.3).commit(F.al.couleur === 'noir' ? 'm1' : 'gold', { edge: 1 }); }
    else { // haillons : pièces cousues, accroc
      P.begin().poly([[-3.6, -8], [.6, -8.6], [1, -4.4], [-3.4, -4]], { bevel: .6 }).commit(m, { edge: 1 }); for (const [x, y] of [[-4, -7], [-1.6, -9], [1.2, -6.6], [-1.4, -3.8]]) P.dot(x, y, 'hToile', .95); P.begin().poly([[2.4, -17.6], [6, -15.6], [3.6, -10.8]], { bevel: 0 }).commit(F.peau, { edge: 1, bias: -.06 }); P.line(4.6, -8, 5.4, -4, 'hToile', .2); P.line(-4, -14, -3, -10.6, 'hToile', .25);
    }
  }
  /* sous la ceinture : basques, pans et tabards suivent le mouvement avec retard. lourd : une armure les recouvre en partie */
  function basques(P, TT, F, E, p, lourd) {
    const m = F.tissu, k = E.genre, s = p.sway || 0, q = (x, y) => [x - s * y * .42, y], w = lourd ? 3 : 0, pan = (L, mt, o) => P.begin().poly(L.map((v) => q(v[0], v[1])), { bevel: 1.8, curve: .5 }).commit(mt, Object.assign({ shadow: [0, 1, .24] }, o)), pli = (L, mt, t) => { const Q = L.map((v) => q(v[0], v[1])); if (P.fin && mt !== 'gold' && mt !== 'hBlanc' && (t < .35 || t > .8)) P.pli(Q, 1.5, t < .35 ? .26 : -.2); else P.path(Q, mt, t); };
    P.use(TT);
    if (k === 'forgeron' || (lourd && E.longue)) {
      const mt = k === 'forgeron' ? 'leather' : k === 'bure' ? 'hOcre' : m; pan([[-5.2 + w, -.4], [5.4 - w * .4, -.4], [6.8 - w * .7, 5.6], [5.6 - w * .6, 9], [1, 9.8], [-5.2 + w, 8.6], [-6 + w, 5]], mt); pli([[1.4, 2], [1.8, 5.6], [1.2, 8.6]], mt, .22);
      if (!lourd) { pli([[-2.8, 2.6], [-3.4, 7]], mt, .3); pli([[3.8, 2.6], [4.6, 7]], mt, .66); pli([[-4.8, 7.4], [1, 8.6], [5.2, 7.8]], mt, .78); } else pli([[-1.6, 7.6], [1, 8.6], [4, 8]], 'gold', .7);
    } else if (k === 'noble') { // les basques de l'habit, longues derrière
      const mt = F.al.couleur === 'or' ? 'shirt' : m; pan([[-5.4 + w * .6, -.6], [2, -.6], [2.4, 5], [.4, 9.6], [-4.6, 14.6], [-7.6, 13.4], [-6.6, 5]], mt); pli([[-2.6, 2], [-4.4, 12]], mt, .22); pli([[1.4, .6], [1.6, 5], [-.2, 9], [-4.8, 13.8]], 'gold', .7); if (!lourd) pan([[3.6, -.6], [5.6, -.6], [6.6, 4.4], [5, 6]], mt, { bias: -.06 });
    } else if (k === 'garde') { pan([[-5.2 + w, -.4], [5.4 - w * .4, -.4], [6.6 - w * .6, 9], [4, 7.6], [1.2, 10.4], [-1.6, 8], [-5 + w * .8, 9.6], [-5.8 + w, 4]], m); pli([[1.2, 1.6], [1.4, 9]], m, .22); pli([[-3, 2], [-3.4, 7.4]], m, .3); pli([[-4.6 + w, 8.6], [-1.6, 7], [1.2, 9.4], [4, 6.6], [6 - w * .6, 8]], 'hBlanc', .55); }
    else if (k === 'cuir') { const mt = F.fort ? 'leather' : m; pan([[-5.4 + w, -.4], [5.6 - w * .4, -.4], [6.8 - w * .7, 5], [3, 6.4], [-1, 5.4], [-6 + w, 7]], mt); pli([[1.6, 1.6], [2, 5.4]], mt, .24); pli([[-2.6, 2], [-3.2, 5.4]], mt, .26); if (F.fort) { pan([[.6, -.4], [4.4, -.4], [5, 8], [3.4, 11], [1.6, 9.4]], m, { edge: 2 }); pli([[2.6, 1], [3, 9]], m, .24); } }
    else if (k === 'tunique') { // plissée jusqu'aux genoux, un liseré en bas
      const l = F.al.lisere || 'gold', h = lourd ? 8.4 : F.al.courte ? 8 : 11; pan([[-5.4 + w, -.4], [5.4 - w * .4, -.4], [7.2 - w * .7, h * .7], [6.4 - w * .6, h - .6], [3, h + .6], [0, h], [-3.4, h + .8], [-6.8 + w, h - .4], [-6.6 + w, h * .5]], m);
      for (const [a, b, t] of [[-3.6, -4.8, .22], [-1.6, -2, .82], [.6, .8, .2], [2.8, 3.8, .84], [4.4, 5.4, .24]]) if (!lourd || a > -3) pli([[a, 1], [b, h - 1]], m, t); pli([[-6.4 + w, h - 1.4], [-3.4, h - .4], [0, h - 1.2], [3, h - .6], [6.2 - w * .6, h - 1.8]], l, .8); if (F.al.frange) for (let x = -5 + w; x < 6 - w * .6; x += 2) pli([[x, h], [x * 1.04, h + 2.4]], l, x & 2 ? .6 : .9);
    }
    else if (k === 'cape') { pan([[-5.2 + w, -.4], [5.4 - w * .4, -.4], [6 - w * .6, 6], [3.6, 9.4], [2, 4.4], [-1, 5], [-4.4 + w * .6, 11], [-6 + w, 5]], lourd ? m : 'dark', { bias: .03 }); pli([[-3.4, 2], [-4, 9]], lourd ? m : 'dark', .6); }
    else if (k === 'haillons') { pan([[-5.4 + w, -.4], [5.4 - w * .4, -.4], [6.6 - w * .6, 6], [4.4, 5], [3.6, 9], [1.4, 5.6], [-.8, 8.6], [-3, 5.6], [-5.2 + w * .8, 8.4], [-6.2 + w, 4]], 'hToile'); pli([[1.6, 1.4], [1.6, 5]], 'hToile', .24); pli([[-3, 1.4], [-3.2, 5]], 'hToile', .28); if (!lourd) pan([[2.4, 2.4], [5, 2.6], [5, 5], [2.6, 5]], m, { edge: 1, shadow: null }); }
  }
  /* jupe longue : elle prend la place des jambes, s'ouvre avec le pas et traîne d'un temps */
  function longue(P, TT, F, E, p, fR, fL, k1, k2, lourd) {
    const m = E.genre === 'bure' ? 'hBure' : F.tissu, s = p.sway || 0, ph = (p.scarf || 0).ph || 0, a = ap(TT, -5.2, -1.4), b = ap(TT, 5.2, -1.4), cx = (a[0] + b[0]) / 2, bas = Math.min(0, Math.max(fR[1], fL[1])) - E.longue - (1 - E.longue) * 38, ampleur = E.genre === 'noble' ? 3.4 : E.genre === 'bure' ? 1.6 : 2;
    const x0 = Math.max(cx - 19, Math.min(fR[0], fL[0]) - 3.4 - ampleur - Math.max(0, s) * 6), x1 = Math.min(cx + 18, Math.max(fR[0], fL[0]) + 5.4 + ampleur * .6 - s * 2), kx0 = Math.min(k1.x, k2.x, a[0]) - 2.6 - ampleur * .5, kx1 = Math.max(k1.x, k2.x, b[0]) + 2.4, ky = (k1.y + k2.y) / 2, on = (i) => Math.sin(ph + i * 1.7) * .7;
    P.use(null).begin().poly(spline([a, [kx0, lerp(a[1], ky, .8)], [x0, bas + on(0) - Math.max(0, s) * 2], [lerp(x0, x1, .3), bas + 1 + on(1)], [lerp(x0, x1, .62), bas + .6 + on(2)], [x1, bas + on(3)], [kx1, ky], b], true, 4), { bevel: 4, curve: .7 }).commit(m, { shadow: [0, 1, .2], bias: lourd ? -.12 : 0 }); const jp = P.order;
    for (const [u, t] of [[.16, -.12], [.3, .1], [.44, -.17], [.6, .08], [.74, -.14], [.88, .08]]) P.pli([[lerp(a[0], b[0], u), a[1] + 3], [lerp(kx0, kx1, u), ky], [lerp(x0, x1, u), bas - .4]], 1.6, t < 0 ? .3 : -.2, [jp], 3);
    const g = E.genre === 'noble' ? ['gold', .7] : F.al.couleur === 'noir' ? ['hBlanc', .5] : F.vieux ? ['gold', .65] : E.genre === 'bure' ? null : ['m2', .7]; if (g) P.path([[x0 + 1.4, bas - 1.6 + on(0)], [lerp(x0, x1, .3), bas - .8 + on(1)], [lerp(x0, x1, .62), bas - 1 + on(2)], [x1 - 1.2, bas - 1.8 + on(3)]], g[0], g[1], { on: true });
    if (lourd) return;
    if (E.genre === 'noble') { P.begin().poly(spline([[lerp(a[0], b[0], .62), a[1]], [lerp(kx0, kx1, .6), ky], [lerp(x0, x1, .56), bas - 2], [lerp(x0, x1, .8), bas - 2.4], [lerp(kx0, kx1, .9), ky], [b[0] - .4, b[1]]], true, 3), { bevel: 1.4 }).commit('hBlanc', { edge: 1, bias: -.1 }); for (const u of [.3, .55, .8]) P.dot(lerp(b[0] - 1, x1 - 4, u), lerp(b[1], bas, u), 'gold', .75); }
    else if (E.genre === 'bure') { const c = ap(TT, 2.6, 0); P.begin().poly([[c[0] - 3.4, c[1]], [c[0] + 3, c[1]], [lerp(x0, x1, .86), bas - 4], [lerp(x0, x1, .5), bas - 4]], { bevel: 1.4, curve: .4 }).commit(F.tissu, { edge: 1 }); }
    else if (F.id === 'selene') for (const [u, v] of [[.2, .7], [.42, .86], [.36, .5], [.7, .74], [.84, .9]]) P.dot(lerp(lerp(a[0], b[0], u), lerp(x0, x1, u), v), lerp(a[1], bas, v), 'hAzur', .95); // une robe de nuit étoilée
  }
  function cape(P, a, b, p, m, L, F) { // a, b : attaches aux épaules. Elle s'ouvre vers l'arrière et suit le souffle, avec retard
    const ph = (p.scarf || 0).ph || 0, s = p.sway || 0, N = 6, A = [], B = [], bas = [], wv = (t, k) => Math.sin(ph - t * 3.2 + k) * 2.2 * t, dechire = F.al.tenue === 'cape';
    for (let i = 0; i <= N; i++) { const t = i / N, lift = Math.max(0, s) * t * 9; A.push([a[0] - 2.4 - Math.pow(t, .7) * 13 - s * t * 13 + wv(t, 0), a[1] + t * L - lift]); B.unshift([b[0] - t * 5 - s * t * 9 + wv(t, .6) * .6, b[1] + t * (L + 1) - lift]); }
    const e = A[N], f = B[0], M = 6; for (let i = 1; i < M; i++) { const t = i / M; bas.push([lerp(e[0], f[0], t), lerp(e[1], f[1], t) + (dechire ? (i & 1 ? -3.6 : 2) : Math.sin(ph + i * 1.6) * .8 + .6)]); }
    P.use(null).begin().poly(A.concat(bas, B), { bevel: 3, curve: .3 }).commit(m, { bias: -.02 }); const cp = [P.order];
    for (const [u, k] of [[.12, -.2], [.28, .3], [.46, .26], [.64, .3], [.82, .24]]) { const l = []; for (let i = 0; i <= N; i++) l.push([lerp(A[i][0], B[N - i][0], u) + Math.sin(ph * .5 + u * 9 + i * .7) * .5, lerp(A[i][1], B[N - i][1], u)]); P.pli(l, 1, k, cp, 2.8); }
    if (!dechire) P.path([A[N], ...bas, B[0]].map((q) => [q[0] + .4, q[1] - 1.6]), F.al.couleur === 'or' ? 'scarf' : 'hBlanc', .6, { on: true });
  }
  /* le cou : écharpe d'Ilan, jabot, guimpe, capuchon rabattu, col… */
  function col(P, T, F, E, t) {
    const k = E.genre, m = F.tissu, tour = (mt, o, e = 0) => P.begin(1).poly(spline([[-6 - e, .4], [-5 - e, -3], [0, -1.6], [5.6 + e, -2.6], [6.6 + e, .8], [3.6, 3.6 + e], [-2.8, 3.4 + e]], true, 4), { bevel: 2.8, curve: .3 }).commit(mt, Object.assign({ shadow: [0, 1, .22] }, o)); P.use(T);
    if (F.porte === 'echarpe') {
      P.begin(1).poly(spline([[-6, .2], [-5, -3], [0, -1.6], [5.6, -2.6], [6.6, .8], [3.6, 3.6], [-2.8, 3.4]], true, 4), { bevel: 2.8, curve: .3 }).commit('scarf', { shadow: [0, 1, .22] }); const e = [P.order];
      P.pli([[-5.4, -1.6], [-1, .4], [2.4, .2], [6, -1.2]], 1.1, .34, e); P.pli([[-4.8, 1.2], [0, 2.6], [4.8, 1.2]], 1, .3, e); P.sillon([[-5, -.6], [-1, 1], [2.4, .9], [6, -.4]], .5, .24, e); P.sillon([[-2, 1.6], [.8, 3.4]], .45, .18, e);
    } else if (F.porte === 'cape' || k === 'cape') { // col de cape, agrafe
      const h = k === 'cape', f = k === 'noble'; tour(f ? 'hBlanc' : m, { bias: .06 }, F.c.sx > 1 ? 1 : .6); if (h) P.begin().lock(-3, 2.4, -4.4, -8.4, 5, 1).commit(m, { edge: 1, bias: -.06 }); if (f) for (const [x, y] of [[-4, 0], [-1, 1.6], [2.4, .6], [4.8, 1.4], [.6, 3]]) P.dot(x, y, 'ink', .1); else P.path([[-4.6, -.6], [0, 1.4], [5.4, .2]], m, .8); P.begin().ball(4.2, 1.8, 1.6).commit(k === 'garde' ? 'm1' : 'gold', { edge: 1 });
    } else if (k === 'noble' && !F.fem) { P.begin().limb(-3, -.4, 1.5, 4.8, 0, 1.5).commit(F.al.couleur === 'noir' ? 'scarf' : 'hBlanc', { edge: 2, bias: -.06 }); P.begin().poly(spline([[1.6, 1], [5.6, 1], [6.6, 4.6], [4.4, 7], [2, 4.4]], true, 4), { bevel: 1.4 }).commit('hBlanc', { shadow: [0, 1, .2] }); P.path([[2.6, 3.4], [5.8, 3]], 'hBlanc', .3); P.begin().poly([[-5.4, 2.4], [-5, -3.4], [-1.6, -.8], [1.6, 5]], { bevel: 1 }).commit(F.al.couleur === 'or' ? 'gold' : m, { edge: 1, bias: .1 }); }
    else if (k === 'bure' || (k === 'cuir' && F.al.coiffure === 'capuche') || (F.al.coiffure === 'capuche' && t >= 0)) { tour(k === 'bure' ? 'hBure' : m, {}, 1); P.path([[-5.4, 0], [0, 1.8], [6, .4]], k === 'bure' ? 'hBure' : m, .2); P.path([[-4, -2], [0, -.2], [5, -1.4]], k === 'bure' ? 'hBure' : m, .8); }
    else if (F.al.coiffure === 'voile') { tour('hBlanc', { bias: -.06 }, .4); P.path([[-3, .8], [1, 2.6], [5, 1]], 'hBlanc', .3); }
    else if (k === 'garde') { P.begin().limb(-4, .4, 1.8, 5, .2, 1.8).commit('iron', { bias: .04, shadow: [0, 1, .2] }); P.path([[-4, -.6], [5, -.8]], 'iron', .8); }
    else if (k === 'forgeron' || (k === 'cuir' && !E.torseNu)) { const fo = k === 'forgeron' ? m : F.al.couleur === 'or' ? 'cloth' : 'hOcre'; P.begin().poly(spline([[-4.6, 1], [-4, -2.4], [.6, -1], [4.8, -2], [6, 1.6], [3, 4.6], [-1, 3]], true, 3), { bevel: 1.6 }).commit(fo, { shadow: [0, 1, .2], edge: 1 }); P.path([[-3, .6], [1, 1.6], [4.6, .6]], fo, .22); } // foulard
    else if (k === 'robe') { P.begin().limb(-3.6, .6, 1.5, 4.8, .2, 1.5).commit(F.vieux ? 'hBlanc' : 'm2', { shadow: [0, 1, .2], edge: 1 }); }
    if (F.porte === 'collier') { P.path([[-1.6, .4], [.4, 2.8], [3, 4], [5, 1.4]], 'gold', .9); P.begin().ball(3, 5.4, 1.7).commit('j3', { edge: 1 }); P.dot(2.4, 4.8, 'eyewhite', .9); }
    if (F.id === 'braskor') for (const [x, y] of [[-2.4, 1.4], [0, 2.8], [2.6, 3.2], [5, 1.8]]) P.begin().lock(x, y - .8, .4, 3.6, 2, .2).commit('fang', { edge: 1 }); // des crocs en collier
    P.use(null);
  }
  function ceinture(P, TT, F, E, t, lourd) {
    P.use(TT); if (E.genre === 'bure' || E.genre === 'haillons') { P.begin(.4).limb(-4.7, -.8, .8, 0, .2, .85).limb(0, .2, .85, 5, -.4, .8).commit('hToile', { shadow: [0, 1, .2] }); for (const x of [-4, -2, 0, 2, 4]) P.dot(x, -.4, 'hToile', .3); P.path([[3, .6], [3.6, 4], [3.2, 7.4]], 'hToile', .8); P.dot(3.2, 8, 'hToile', .5); return P.use(null); }
    P.begin().poly(spline([[-4.9, -1.9], [0, -1.2], [5, -1.6], [5.1, .8], [0, 1.3], [-4.9, .6]], true, 3), { bevel: 1, curve: .5 }).commit(E.genre === 'noble' ? (F.al.couleur === 'noir' ? 'hNoir' : 'gold') : E.genre === 'robe' ? (F.vieux ? 'hFonce' : 'm2') : E.genre === 'tunique' ? F.al.ceinture || 'hFonce' : 'boots', { bias: .06, shadow: [0, 1, .16] });
    if (E.genre !== 'noble' || lourd) { P.begin().poly([[1.6, -1.9], [4.4, -1.9], [4.4, 1.4], [1.6, 1.4]], { bevel: .7 }).commit(lourd ? METALS[t] : 'gold', { edge: 1 }); P.begin().poly([[2.4, -1], [3.7, -1], [3.7, .5], [2.4, .5]], { bevel: 0 }).shade(-.5, [P.order - 1]); P.line(3, -1, 3, .5, 'gold', .8); }
    if (E.genre === 'cuir' && !lourd) { P.begin().poly(spline([[-5.6, .4], [-1.8, .6], [-1.4, 4.6], [-5.8, 4.4]], true, 3), { bevel: 1.4 }).commit('hFonce', { shadow: [0, 1, .2] }); P.path([[-5.2, 1.8], [-2, 2]], 'hFonce', .8); P.dot(-3.6, 2.6, 'gold', .9); } // bourse
    P.use(null);
  }
  function livre(P, TT, p) { // le registre d'Oswin, pendu à une chaîne
    const s = (p.sway || 0) * .5; P.use(mul(TT, xf(-4.6, .8, .12 + s))); P.path([[0, 0], [0, 3]], 'gold', .7);
    P.begin().poly([[-3.4, 2.4], [3, 2.4], [3, 10.6], [-3.4, 10.6]], { bevel: 1.2 }).commit('scarf', { bias: -.12, shadow: [0, 1, .24] }); P.line(3, 3.4, 3, 9.8, 'hBlanc', .7); P.line(-2.6, 3, -2.6, 10, 'scarf', .12); for (const [x, y] of [[2, 3], [2, 9.6], [-2, 3], [-2, 9.6]]) P.dot(x, y, 'gold', .85); P.begin().ball(.2, 6.6, 1.3).commit('gold', { edge: 1 }); P.use(null);
  }
  function marteauCeinture(P, TT) {
    P.use(mul(TT, xf(-5, 1.4, 1.35))).begin().limb(0, 0, 1, 8.4, 0, 1).commit('wood');
    P.begin().poly([[-1.6, -3], [1.8, -3], [1.8, 3], [-1.6, 3]], { bevel: 1.1 }).commit('iron');
  }

  /* ================= LE TOUT ================= */
  /* Les gestes donnent mains et pieds pour le corps normal. Tout se rapporte au milieu de la poitrine : les deux mains restent
     sur le manche, le geste garde son ampleur, et rien ne change pour Ilan. */
  function adapte(p, F) {
    const c = F.c; if (c === undefined) return p;
    const q = Object.assign({}, p), j = c.hanche / 22.4, plus = F.vieux ? .16 : 0, sx = Math.sin(p.lean), cx = Math.cos(p.lean), X0 = p.x + sx * 13, Y0 = -22.4 + p.y - cx * 13, l = p.lean + plus;
    const X1 = p.x + Math.sin(l) * 13 * c.sy + c.av, Y1 = -c.hanche + p.y * j - Math.cos(l) * 13 * c.sy, ay = c.ay || 0, m = (h) => h && [X1 + (h[0] - X0) * c.r, Y1 + (h[1] - Y0) * c.r + ay * clamp(-h[1] / 16 - .6, 0, 1)], f = (v) => [v[0] * c.ec, v[1] * j, v[2]];
    q.y = p.y * j; q.lean = l; q.hR = m(p.hR); q.hL = m(p.hL); q.fR = f(p.fR); q.fL = f(p.fL); if (plus) { q.head = [p.head[0] + 1.6, p.head[1] + 1.4]; q.tilt = p.tilt - .02; }
    return q;
  }
  function humain(P, p0, tenue) {
    const F = fiche(tenue.allure || ILAN, tenue.id, tenue.m), c = F.c, p = adapte(p0, F), man = RIG.maniere(tenue), tm = man ? tenue.armure : -1, plates = man && man.torse === 'plates', t = man && !plates ? -1 : tenue.armure, S = t < 0 ? null : ARMURES.etoffe(t), lourd = !!S && (S.jambe || ARMURES.FORME[t] >= 2), AF = RIG.ficheArme(tenue);
    const E = Object.assign({}, F.habit); if (S) { if (S.manche && (F.ilan || S.tex)) { E.manche = S.manche; E.nu = E.ample = false; } if (S.tex) { E.tex = S.tex; E.bias = S.bias; } else if (lourd) { E.tex = null; if (E.genre === 'garde') E.manche = F.tissu; } if (S.jambe && F.ilan) E.jambe = S.jambe; E.ample = E.ample && !lourd; if (lourd) E.main = 'glove'; }
    if (tm >= 0) { if (E.poignet !== '') E.poignet = METALS[tm]; if (ARMURES.FORME[tm] >= 2 && !E.longue) E.genou = METALS[tm]; } // à sa manière : le métal borde les poignets, puis coiffe les genoux
    const port = (ou, T, k) => { P.use(T); RIG.poserPort(P, ou, tenue, tm, p.wind, p); P.use(null); }, PAIRE = /^(ronde|lames|pointes|sode|cristaux|crane|pennes|feuilles)$/;
    const px = p.x, py = -c.hanche + p.y, TT = mul(xf(px, py, p.lean), [c.sx, 0, 0, c.sy, 0, 0]), at = (x, y) => ap(TT, x, y);
    const shN = at(-3.6 + p.twist * 2.6, -14.8), shF = at(4.2 - p.twist * 2.6, -15.2), neck = at(.8, -17.4);
    const HT = xf(neck[0] + p.head[0], neck[1] + p.head[1], p.lean * .3 + p.tilt, c.tete), hN = p.hR, hF = p.hL, W = p.scarf;

    if (F.porte === 'cape' || E.genre === 'cape') { const a = at(-3.8, -16), b = at(3, -16); cape(P, a, b, p, F.tissu, Math.max(10, -a[1] - 5), F); } else if (t >= 0) { // la cape d'armure est taillée pour un corps normal : on la raccourcit pour les petits
      const a = at(-3.4, -15.6), f = Math.min(1.36, (-a[1] - 4) / 33), B = P.B; P.B = mul(B, [1, 0, 0, f, 0, a[1] * (1 - f)]); ARMURES.cape(P, t, a, at(3, -15.6), p); P.B = B; P.use(null);
    }
    if (W && F.porte === 'echarpe') { const sk = at(-2.4, -17.2); ribbon(P, sk[0], sk[1] + .6, { ang: W.ang - .42, bend: W.bend, amp: W.amp, ph: W.ph + .9, len: W.len * .62, w: 1.9 }, 'scarf', -.22, 5); ribbon(P, sk[0], sk[1], { ang: W.ang, bend: W.bend, amp: W.amp, ph: W.ph, len: W.len, w: 2.1 }, 'scarf', -.06); }
    const RC = tenue.look && RIG.RC, q = RC && RC.poseDe(p), cou = xf(neck[0], neck[1] + 1.4, p.lean * .6, c.g); if (RC) RC.derriere(P, q, tenue, F.al, TT, c);
    const dos = p.dos && tenue.arme >= 0 && !p.tool; if (dos) { P.use(null); RIG.armer(P, tenue, mul(xf(...at(p.dos[0], p.dos[1])), xf(0, 0, p.dos[2] + p.lean)), 0, p); } // les mains libres, l'arme dans le dos
    nuque(P, HT, p, tenue);
    const loin = () => { // le bras du fond, et ce qu'il tient
      if (AF.paire && tenue.arme >= 0 && !p.tool) RIG.armer(P, tenue, xf(hF[0], hF[1], p.wb == null ? p.wa : p.wb), tenue.emb ? 1 : 0, p);
      const a = bras(P, shF[0], shF[1], hF, p.bL == null ? 1 : p.bL, -.14, t, E, c); if (tm >= 0 && PAIRE.test(man.epaule)) port('epaule', xf(shF[0] + .6, shF[1] + .2, p.lean * .7, Math.sqrt(c.g) * .86)); if (p.farTool) p.farTool(P, xf(hF[0], hF[1], p.fa == null ? a.fa : p.fa), p); poing(P, hF[0], hF[1], p.fa == null ? a.fa : p.fa, -.1, t, E, c); if (RC && !p.farTool && !(AF.paire && tenue.arme >= 0)) RC.acc(P, tenue, q, 'main', hF[0], hF[1], 0, .9);
    };
    if (!p.farFront) loin();
    const jambes = () => [jambe(P, px + 2.6 * c.sx, py + .6, p.fL, -.14, t, E, c), jambe(P, px - 1.8 * c.sx, py + 1, p.fR, 0, t, E, c)];
    if (E.longue) { const k = (h, f) => ik(h, py + 1, f[0], f[1] - 3, c.l[0], c.l[1], -1), k1 = k(px + 2.6 * c.sx, p.fL), k2 = k(px - 1.8 * c.sx, p.fR); if (!lourd) jambes(); longue(P, TT, F, E, p, p.fR, p.fL, k1, k2, lourd); if (lourd) jambes(); } else if (F.al.spectre) volutes(P, TT, p); else jambes();

    torse(P, TT, F, E, lourd);
    if (t >= 0) { ARMURES.plastron(P, t, TT, p); ARMURES.tassettes(P, t, TT, p); } else if (tm >= 0) port('torse', TT);
    basques(P, TT, F, E, p, lourd); ceinture(P, TT, F, E, t, lourd); if (tm >= 0 && !plates) port('pans', TT);
    if (E.genre === 'forgeron' && !(S && S.jambe) && !p.noHammer && !F.al.spectre) marteauCeinture(P, TT);
    if (F.porte === 'livre') livre(P, TT, p);
    P.use(null);
    if (p.farFront) loin();

    const pres = () => { // le bras de devant, l'arme, l'épaulière
      const T = xf(hN[0], hN[1], p.wa); if (tenue.arme >= 0 && !p.tool && !dos) RIG.armer(P, tenue, T, 0, p);
      const a = bras(P, shN[0], shN[1], hN, p.bR == null ? 1 : p.bR, .02, t, E, c);
      const ang = p.lean + (Math.atan2(a.k.y - shN[1], a.k.x - shN[0]) - PI / 2) * .5; if (tm >= 0) port('epaule', xf(shN[0], shN[1], ang, Math.sqrt(c.g))); else if (t >= 0) ARMURES.epauliere(P, t, shN, ang);
      else if (E.genre === 'garde') { P.use(xf(shN[0], shN[1], p.lean * .6, c.g)).begin().ball(-.4, -.4, 4.2, 3.6).commit('m1', { shadow: [1, 1, .2], bias: -.1 }); P.path([[-3.6, 1], [0, 2], [3, 1]], 'm1', .1); P.use(null); }
      if (F.id === 'corbeau') { P.use(xf(shN[0], shN[1], p.lean)); L1(P, F.tissu, [[1, -2.4, -9, 5, 4, -1], [1.6, -2, -6, 7.4, 4, -.8], [2.4, -2, -1.6, 8, 4, -.4]], { edge: 1, bias: .1 }); P.use(null); } // un mantelet de plumes
      if (p.tool) p.tool(P, T, p); poing(P, hN[0], hN[1], p.wa, .06, t, E, c);
    };
    if (p.behind) pres();
    P.begin().limb(neck[0], neck[1] + 1, 2.6 * Math.sqrt(c.g), HT[4], HT[5] - 2, 2.5 * Math.sqrt(c.g)).commit(F.peau, { bias: -.22, edge: 1 });
    const NT = xf(neck[0], neck[1] + .5, p.lean * .6, Math.sqrt(c.sx) * .84), dessous = F.al.barbe === 'longue' || E.genre === 'garde' && !F.porte || E.genre === 'bure';
    if (dessous) col(P, NT, F, E, t); head(P, HT, p, tenue); if (!dessous) col(P, NT, F, E, t); if (RC) RC.acc(P, tenue, q, 'cou', cou[4], cou[5], p.lean * .6, Math.sqrt(c.g));
    if (!p.behind) pres();
    P.use(null);
    const r = { hand: hN, wa: p.wa, len: AF.L, head: [HT[4], HT[5] - 8 * c.tete], mouth: ap(HT, 6, -3), chest: at(1, -10), root: [px, py] };
    if (RC) { RC.acc(P, tenue, q, 'autour', r.chest[0], r.chest[1] - 4); P.use(null); }
    if (F.al.spectre) { spectre(P, p); r.light = [px, py - 10, '#5cc8ff', 46, .5]; }
    return r;
  }

  /* sa traîne : cinq volutes qui partent des hanches et s'enroulent, chacune en retard sur l'autre */
  function volutes(P, TT, p) {
    const ph = (p.scarf || 0).ph || 0, s = Math.max(-.5, p.sway || 0), a = ap(TT, 0, 0), sol = -a[1];
    for (const [d, l, w, g, k] of [[5, .76, 3, -.1, -1.5], [-4.6, .9, 3.6, -.06, 1.5], [2.8, 1.02, 5, 0, -1], [-1.4, 1.14, 6.4, .04, 1.3]]) ruban(P, a[0] + d, a[1], { ang: PI * .56 + s * .6 - k * .42, bend: k + .4 * Math.sin(ph + d), amp: .4, ph: ph + d, len: sol * l, w, k: 3.6 }, 'hNoir', g);
    for (let i = 0; i < 5; i++) { const u = (ph / (2 * PI) + i * .37) % 1, x = a[0] - 6 + i * 3.4 - s * 10 * u + Math.sin(u * 7 + i) * 3, y = -2 - (1 - u) * 13; P.use(null).begin().ball(x, y, 1.7 - u * 1.1).commit('hBlanc', { edge: 0 }); }
  }
  /* Orvane : tout ce qui vient d'être dessiné devient une lueur bleue, claire sur les bords et dans le poil, creuse au milieu ; le bas s'effiloche */
  function spectre(P, p) {
    const ph = (p.scarf || 0).ph || 0, S = BY.hSpectre.id, H = BY.hot.id, B = BY.hBlanc.id, k = P.B[0], { w, h, ox, oy, mat: M, tone: T, flag: G } = P;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!M[i] || M[i] === H) continue; const Y = (y - oy) / k, X = (x - ox) / k, bas = clamp((Y + 20) / 20, 0, 1);
      if (bas > 0 && noise(X * .2 + Math.sin(Y * .3 + ph) * .4 + 40, Y * .1 + 20) < bas * .62 - .06) { M[i] = 0; G[i] = 0; }
    }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, m = M[i]; if (!m || m === H) continue; const bas = clamp(((y - oy) / k + 26) / 26, 0, 1), bord = !M[i - 1] || !M[i + 1] || !M[i - w] || !M[i + w], trait = G[i] & LINE;
      T[i] = trait ? (m === B ? .34 : .06) : clamp(m === B ? .34 + T[i] * .68 : .04 + T[i] * .5 + (bord ? .34 : 0) - bas * .1, .02, .98); G[i] = EMIT;
    }
    for (let i = w * h - 1; i >= 0; i--) if (M[i] && M[i] !== H) M[i] = S;
  }

  /* un passant tiré au sort : une allure complète, toujours la même pour une même graine */
  function passant(graine) {
    const r = rng(graine * 7919 + 13), au = (L) => L[(r() * L.length) | 0], f = r() < .5, corps = au(['mince', 'normal', 'normal', 'fort', f ? 'mince' : 'nain']), vieux = r() < .2;
    const tenue = au(['cuir', 'cuir', 'haillons', 'bure', f ? 'robe' : 'garde', r() < .4 ? 'noble' : 'cuir']), a = { corps, peau: (r() * 4) | 0, coiffure: au(f ? ['queue', 'chignon', 'long', 'boucles', 'court'] : ['court', 'rase', 'plaque', 'boucles', 'court', 'queue']), teinte: vieux ? au(['blanc', 'argent']) : au(['noir', 'chatain', 'roux', 'blond', 'noir', 'chatain']), tenue, couleur: au(['rouge', 'bleu', 'or', 'violet', 'vert', 'rose']), g: f ? 'f' : 'm' };
    if (vieux) a.age = 'vieux'; if (!f && r() < .5) a.barbe = au(['courte', 'longue', 'moustache']); if (r() < .2) a.accessoire = au(['bandeau', 'collier']); return a;
  }

  RIG.HUMAIN = { humain, head, nuque, ribbon, adapte: (p, tenue) => adapte(p, fiche(tenue.allure || ILAN, tenue.id, tenue.m)), tissu: (tenue) => fiche(tenue.allure || ILAN, tenue.id, tenue.m).tissu, passant };
});
