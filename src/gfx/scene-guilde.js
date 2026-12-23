/* scene-guilde.js : la Salle, l'écran où l'on revient. Le décor (salle.js) est cuit par heure et par niveau de feu ; ici vivent les gens :
   ils se chauffent, dorment, causent deux par deux, s'entraînent, admirent l'enclume, saluent celui qui frappe à la porte.
   L'interface dit qui elle regarde (partage.guilde = { choisi }) ; la caméra le suit. Repères et touchers : « membre:<id> », candidat, enclume, feu,
   banniere, porte, chaise, lustre. Paramètres d'essai : { salle: 0-3, heure: 22, pluie: 1, titans: 'loup.ver', vide: 1 }. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { SALLE: S, ROOM, RC, Scene, Acteur, SCENES, CLIPS, Surf, clamp, lerp, noise, hash2, c32, toCanvas, glow, rnd, plot, pxline, blitTo, spriteLettres } = RIG, TAU = Math.PI * 2, { FEU, FEN, CHAISE, NOIRE, LUSTRE, PORTE, BAN, NF } = S;
  const F = ['#ffffff', '#fff3b0', '#ffd04a', '#ff9428', '#e8481c', '#9c1e22', '#4a1020', '#240a14'].map((c) => c32(c)), HOT = RIG.FIRE, BLEU = RIG.BLEU, OR = ['#ffffff', '#fff0a0', '#ffc83c', '#c8741c'], NOM = ['#1c3c78', '#2f6cd0', '#58c8ff', '#bff4ff', '#ffffff'].map((c) => c32(c)), RIEN = [];

  /* ---------- ce que dit la partie ---------- */
  const D = () => root.DATA, JG = () => (root.Jeu && root.Jeu.guilde) || {}, G = (s) => (s && s.guilde) || null, fondee = (s) => !!(G(s) && G(s).fondee > 0);
  const fiche = (id) => (D().recrue || {})[id], genre = (id) => (RIG.genreMembre ? RIG.genreMembre(id) : fiche(id) ? RC.kind(fiche(id)) : ''), connu = (id) => !!fiche(id) && !!CLIPS.ACTORS[genre(id)];
  const tenue = (s, id) => { if (RIG.tenueMembre) return RIG.tenueMembre(s, id); const r = fiche(id), m = G(s) && G(s).membres[id]; return RC.tenue(r, m && JG().tenue ? JG().tenue(s, id) : {}, 1); };
  const etape = (s) => { const n = (D().guilde || {}).niveaux, g = JG(); if (g.effets && n && n.length) return clamp((g.effets(s).salle || 0) - (n[0].salle || 0), 0, 3); const v = g.niveau ? g.niveau(s) : 1; return v >= 15 ? 3 : v >= 10 ? 2 : v >= 5 ? 1 : 0; };
  /* les Titans abattus : faits['trophee-<id>'] */
  const titans = (s) => { const f = G(s).faits || {}; return ((D().guilde || {}).titans || []).map((t) => t.id).filter((id) => f['trophee-' + id] > 0).join('.'); };
  /* le râtelier : les plus belles armes de la guilde, une par famille d'abord ; plus elle a de monde, plus il se remplit */
  function ratelier(s) {
    const l = [], g = G(s); for (const id in g.membres) for (const o of g.membres[id].e || RIEN) if (o && o.slot === 'arme') l.push([o.famille || 'lame', Math.min(9, o.t), o.t * 10 + o.q]); l.sort((a, b) => b[2] - a[2]); const n = Math.min(7, l.length, 1 + (Object.keys(g.membres).length >> 2)), k = {}, r = [], reste = [];
    for (const x of l) { const c = x[0] + (k[x[0]] || 0); if ((k[x[0]] = (k[x[0]] || 0) + 1) < 3 && c) r.push(x); else reste.push(x); } const q = r.concat(reste).slice(0, n).map((x) => [x[0], x[1]]); return [1, 4, 0, 3, 6, 2, 5].filter((i) => i < q.length).map((i) => q[i]); // les plus belles au milieu
  }

  /* ---------- petits dessins faits main ---------- */
  const PO = { a: '#fffaf0', b: '#e4d4c4', c: '#a88c84', r: '#e8483c', o: '#f0a030', k: '#241820', y: '#ffd84a' }, SO = { a: '#b0a4a4', b: '#847a84', y: '#120e1a', p: '#e8a0a0', k: '#1a1420' };
  const POULE = {
    la: [['......r....', '.....rar...', '.....aka...', 'a....aaao..', 'ab..aaar...', 'abbaaaaa...', '.abbbbaa...', '.aabbbaa...', '..aaaaa....', '...o.o.....', '...oo.oo...'], ['......r....', '.....rar...', '.....aka...', '.a...aaao..', 'ab..aaar...', 'abbaaaaa...', '.abbbbaa...', '.aabbbaa...', '..aaaaa....', '...o.o.....', '...oo.oo...']],
    picore: [['...........', '...........', 'a..........', 'ab..aa.....', 'abbaaaaa...', '.abbbbaaar.', '.aabbbaaka.', '..aaaaa.aao', '...o.o...r.', '...oo.oo...'], ['...........', '...........', 'a..........', 'ab..aa.....', 'abbaaaaa...', '.abbbbaaa..', '.aabbbaaar.', '..aaaaa.ka.', '...o.o..aao', '...oo.oo...']],
    court: [['......r....', '.....rar...', '.....aka...', 'a....aaao..', 'ab..aaar...', 'abbaaaaa...', '.abbbbaa...', '.aabbbaa...', '..aaaaa....', '..o...o....', '.oo...oo...'], ['......r....', '.....rar...', '.....aka...', 'a....aaao..', 'ab..aaar...', 'abbaaaaa...', '.abbbbaa...', '.aabbbaa...', '..aaaaa....', '....oo.....', '...oooo....']],
    dort: [['...........', '...........', '...........', '...........', '..aa.r.....', 'aabbaaa....', 'abbbbkaao..', 'aabbbaaa...', '.aaaaaa....'], ['...........', '...........', '...........', '...........', '...........', 'aabba.r....', 'abbbbaaa...', 'aabbbkaao..', '.aaaaaaa...']],
  };
  for (const k in POULE) POULE[k] = POULE[k].map((r) => spriteLettres(r, PO));
  const COURONNE = spriteLettres(['y.y.y', 'yyyyy'], PO), SOURIS = [['....bb.', 'a..bbyb', '.abbbbp', '..b..b.'], ['....bb.', '...bbyb', 'aabbbbp', '...bb..']].map((r) => spriteLettres(r, SO));
  /* les pensées : une image dans une bulle ronde. Personne ne lit, tout le monde comprend */
  const PC = { a: '#ffffff', b: '#f2ecdf', k: '#2a2036', r: '#e8443c', R: '#a01c30', y: '#ffc83c', Y: '#b86a1c', g: '#8a94b0', G: '#4a5272', w: '#8a5030', v: '#4c9a50', c: '#58c8ff' };
  const PICTOS = {
    coeur: ['.......', '.rr.rr.', 'rrrrrrr', 'rrrrrrR', '.rrrrR.', '..rrR..', '...R...'], lame: ['.....gg', '....ggG', '...ggG.', 'w.ggG..', '.wgG...', '.yw....', 'y..w...'], piece: ['..yyy..', '.yaayY.', '.yayyY.', '.yyyyY.', '.yyyYY.', '..YYY..', '.......'], chope: ['.aaaa..', 'aaaaaa.', '.yyyyaa', '.yYyY.a', '.yYyYaa', '.yyyy..', '.......'],
    marteau: ['.gggg..', 'ggggGG.', '.GGGG..', '...w...', '...w...', '...w...', '...w...'], ah: ['...r...', '...r...', '...r...', '...r...', '...R...', '.......', '...r...'], quoi: ['..rrr..', '.r...r.', '.....r.', '...rr..', '...R...', '.......', '...r...'], note: ['....kk.', '....k.k', '....k..', '....k..', '.kkkk..', '.kkkk..', '..kk...'], poisson: ['.......', '..ccc.c', '.cakccc', '.cccccc', '..ccc.c', '.......', '.......'], fleur: ['..rr...', '.ryyr..', '..rr...', '...v...', '.v.v.v.', '..vvv..', '...v...'], points: ['.......', '.......', '.......', 'kk.k.k.', '.......', '.......', '.......'],
    carte: ['bYYbYYb', 'bbbbvbb', 'bvbbbvb', 'bbrbrbb', 'bbbrbbb', 'bbrbrbb', '.......'], os: ['aa...aa', 'aaa.aaa', '.aaaaa.', '..aaa..', '.aaaaa.', 'aaa.aaa', 'aa...aa'], etoile: ['...y...', '...y...', '..yay..', 'yyaaayy', '..yay..', '...y...', '...y...'],
  }, BULLES = {}, CAUSERIE = ['lame', 'piece', 'chope', 'marteau', 'note', 'poisson', 'fleur', 'carte', 'points', 'coeur', 'quoi', 'ah'];
  function bulle(nom) { // onze sur onze, la pointe en bas
    if (BULLES[nom]) return BULLES[nom]; const w = 13, h = 15, s = { w, h, px: new Uint32Array(w * h) }, set = (x, y, c) => { s.px[y * w + x] = c; }, k = c32(PC.k), b = c32('#fffdf4'); for (let y = 0; y < 12; y++) for (let x = 0; x < w; x++) { const c = (x < 2 || x > 10 ? 1 : 0) + (y < 2 || y > 9 ? 1 : 0), coin = (x === 0 || x === 12) && (y === 0 || y === 11) || ((x === 1 || x === 11) && (y === 0 || y === 11)) || ((x === 0 || x === 12) && (y === 1 || y === 10)); if (coin) continue; set(x, y, x === 0 || x === 12 || y === 0 || y === 11 || (c === 2 && (x === 1 || x === 11) && (y === 1 || y === 10)) ? k : b); }
    for (const [x, y, c] of [[5, 11, b], [6, 11, b], [7, 11, k], [4, 11, k], [4, 12, k], [5, 12, b], [6, 12, k], [4, 13, k], [5, 13, k]]) set(x, y, c); PICTOS[nom].forEach((r, y) => [...r].forEach((q, x) => { if (PC[q]) set(x + 3, y + 2 + (nom === 'points' ? 1 : 0), c32(PC[q])); })); return (BULLES[nom] = s);
  }
  const ZED = spriteLettres(['aaaa', '..a.', '.a..', 'aaaa'], { a: '#dff2ff', k: '#24305c' }), zed = spriteLettres(['aaa', '.a.', 'aaa'], { a: '#a8c8f0', k: '#24305c' }), CHOIX = spriteLettres(['aaaaa', '.aba.', '..b..'], { a: '#fff0a0', b: '#ffc83c', k: '#4a2410' });

  /* ---------- ce que l'atelier a cuit, gardé d'une visite à l'autre ---------- */
  const DECORS = new Map(), DEHORS = new Map(), OBJ = new Map(), LUMIERES = new Map(); let OMBRE = null;
  const cuire = (carte, max, k, f) => { let e = carte.get(k); if (!e) { if (carte.size >= max) carte.delete(carte.keys().next().value); carte.set(k, (e = f())); } return e; };
  const objet = (nom, a, b) => cuire(OBJ, 80, nom + a + ',' + (b || 0), () => { const o = { f: null }; RIG.ask('lieu-objet', [nom, a, b || 0], (f) => { o.f = f; }); return o; }).f;
  const toile = (nom, b, e) => cuire(OBJ, 80, 'toile' + nom + (nom < 0 ? b.join() + ',' + e : ''), () => { const o = { f: null }; RIG.ask('lieu-banniere', [nom, b, e], (f) => { o.f = f; }); return o; }).f;
  /* un faisceau en trois paliers : un quadrilatère [y0, y1, a0, b0, a1, b1], et ses grains */
  function faisceau(k, col, q, fort) { return cuire(LUMIERES, 12, k + col, () => { const s = new Surf(S.W, S.H + S.UP, false), c = c32(col) & 0xffffff, [y0, y1, a0, b0, a1, b1] = q; for (let y = y0; y < y1; y++) { const t = (y - y0) / (y1 - y0), a = lerp(a0, a1, t), b = lerp(b0, b1, t); for (let x = Math.max(0, Math.floor(a)); x < b && x < S.W; x++) { const u = (x - a) / (b - a), v = Math.min(1, Math.min(u, 1 - u) * 3.8) * (Math.abs(u - .5) < .035 ? .45 : 1) * (1 - t * .35), n = v > .7 ? 3 : v > .38 ? 2 : v > .12 ? 1 : 0; if (n) s.px[(y + S.UP) * S.W + x] = ((n * fort) << 24 | c) >>> 0; } } return toCanvas(s); }); }
  const RAIS = { nuit: ['#5f8cff', 12], aube: ['#ffa8a0', 15], jour: ['#fff0c8', 15], soir: ['#ff9a50', 17], pluie: ['#90b0d0', 8] }, RAYON = { nuit: ['#8cb4ff', 26], aube: ['#ffc0b0', 28], jour: ['#fff2cc', 30], soir: ['#ffa860', 30], pluie: ['#a8c4dc', 22] }, ROUTE = { nuit: '#5a86e8', aube: '#e89888', jour: '#e8dcb0', soir: '#f08848', pluie: '#7890a8' };

  /* ---------- où l'on se tient ---------- */
  /* f : 1 s'il regarde à gauche ; g : ce qu'on y fait ; duo : avec qui l'on cause */
  function places(e) {
    const g = NOIRE.x - S.DEMI[e] - 15, d = NOIRE.x + S.DEMI[e] + 15; return [
      { x: 86, y: 129, f: 1, g: 'lit' }, { x: 58, y: 138, f: 0, g: 'lit' }, { x: g, y: 138, f: 0, g: 'enclume', duo: 3 }, { x: g - 26, y: 134, f: 0, g: 'cause', duo: 2 }, { x: d, y: 139, f: 1, g: 'enclume' }, { x: 148, y: 117, f: 0, g: 'enclume', duo: 6 }, { x: 180, y: 117, f: 1, g: 'enclume', duo: 5 },
      { x: 213, y: 121, f: 0, g: 'joute' }, { x: 299, y: 137, f: 0, g: 'cause', duo: 9 }, { x: 325, y: 136, f: 1, g: 'cause', duo: 8 }, { x: 250, y: 137, f: 0, g: 'porte' }, { x: 98, y: 119, f: 0, g: 'fenetre' },
    ];
  }
  const MANNEQUIN = { x: 240, y: 121 }, ORDRE = [5, 7, 2, 4, 3, 10, 8, 9, 6, 11], PORTES = [18, 13, 8, 3];

  /* ---------- quelqu'un ---------- */
  class Gens {
    constructor(sc, id, x, y) { this.sc = sc; this.id = id; this.cle = 'membre:' + id; this.kind = genre(id); this.a = new Acteur(this.kind, x, y, tenue(sc.s, id)); this.chemin = []; this.i = 0; this.vite = 0; this.p = -1; this.t = rnd(1, 4); this.emo = null; this.emoT = 0; this.fin = null; this.part = false; this.somme = false; this.pas = rnd(TAU); this.a.t = rnd(); this.h = 0; this.choc = 0; this.a.prepare(['repos', 'marche', 'parle', 'joie', 'touche']); }
    sait(g) { return !!CLIPS.clipOf(this.kind, g, this.a.tenue); }
    /* le premier geste qu'il connaît */
    joue(l, o) { for (const g of l) if (this.sait(g)) { this.a.play(g, o); return g; } this.a.play('repos', o); return 'repos'; }
    pense(nom, d = 2.2) { this.emo = nom; this.emoT = d; }
    get haut() { const f = this.a.frame; if (f.w && this.a.clip === 'repos') this.h = f.meta && f.meta.head ? Math.max(20, 12 - f.meta.head[1]) : f.ay / (f.F || 1); return this.h || 40; }
    get bouge() { return this.i < this.chemin.length; }
    va(pts, vite, fin) { this.chemin = pts; this.i = 0; this.vite = vite || 0; this.fin = fin || null; this.somme = false; const g = this.joue(vite ? ['course', 'marche'] : ['marche']); this.v = g === 'course' ? 92 : 24; this.a.t = rnd(); }
    marche(dt) {
      const a = this.a, q = this.chemin[this.i], dx = q[0] - a.x, dy = q[1] - a.y, d = Math.hypot(dx, dy * 1.6), l = this.v * dt; if (Math.abs(dx) > 1.5) a.flip = dx < 0; if (d <= l) { a.x = q[0]; a.y = q[1]; this.i++; if (this.i >= this.chemin.length) { const f = this.fin; this.fin = null; a.play('repos'); if (f) f(); } } else { a.x += dx / d * l; a.y += dy / d * l; }
    }
  }

  /* la Salle en fond de scène, pour les récits : le mur à mi-feu, et ce qui se voit dehors. cb(image, étape) quand c'est peint */
  const FOND = new Map();
  RIG.fondSalle = (s, heure, cb) => {
    const f = fondee(s), e = f ? etape(s) : 0, c = f ? { e, t: titans(s), r: ratelier(s) } : { e: 0, n: 1 }, k = S.cle(c) + heure, deja = FOND.get(k); objet('enclume', e); if (deja) return cb(deja, e); let mur = null, ciel = null;
    const fini = () => { if (!mur || !ciel) return; const x = root.document.createElement('canvas'); x.width = mur.width; x.height = mur.height; const g = x.getContext('2d'); g.drawImage(ciel, 0, 0); g.drawImage(mur, 0, 0); if (FOND.size > 1) FOND.clear(); FOND.set(k, x); cb(x, e); };
    RIG.ask('lieu-salle', [c, heure, f ? 2 : 0], (x) => { mur = toCanvas(x); fini(); }, { front: true }); RIG.ask('lieu-dehors', [heure], (x) => { ciel = toCanvas(x); fini(); }, { front: true });
  };
  RIG.enclumeSalle = (e) => objet('enclume', e);

  SCENES.guilde = class extends Scene {
    entrer() {
      const s = this.s; this.gens = []; this.cand = null; this.cand2 = null; this.ilan = null; this.porte = 0; this.fl = .5; this.feu = .8; this.flash = 0; this.tinte = -1; this.neuf = 0; this.lu = { a: 0, v: 0 }; this.chaise = 0; this.vent = 0; this.poule = { x: 150, y: 141, t: 3, etat: 'la', flip: false }; this.souris = { t: rnd(6, 14), x: 0, u: 0 }; this.goutte = 0; this.rond = 0; this.mue = null; this.pas = 0; this.halte = rnd(7, 11); this.escale = 0; this.arrivee = 0; this.fete = 0; this.motes = Array.from({ length: 22 }, () => ({ u: rnd(), v: rnd(), s: rnd(99) })); this.ordre = []; this.rep = {}; this.toucheT = 0;
      this.L = [{ x: 0, y: 0, z: 24, r: 62, c: S.CHAUD, i: 1, gain: .4 }, { x: 0, y: 0, z: 26, r: 48, c: S.BOUGIE, i: .7, gain: .3 }, { x: 0, y: 0, z: 18, r: 42, c: [90, 190, 255], i: 0, gain: .4 }]; this.O = { lights: this.L, amb: -.08, tint: [1, 1, 1], rim: [130, 175, 255], rimK: .5, flash: 0 }; this.OC = { amb: -.26, tint: [.7, .72, 1], rim: [150, 190, 255], rimK: 1 }; this.OD = { amb: -.4, tint: [.55, .58, .9], rim: [150, 190, 255], rimK: .8 }; // OC : le candidat, de dos à la lumière
      this.dummy = CLIPS.ACTORS.mannequin ? new Acteur('mannequin', MANNEQUIN.x, MANNEQUIN.y, null) : null; if (this.dummy) this.dummy.flip = true; this.regle(true); this.taille(); this.peupler(); this.vx = this.vise(); this.cadre();
    }
    get pret() { return !!(this.e && (this.e.n || this.vieux) && DEHORS.get(this.heure) && (RIG.SYNC || this.t > 1.6 || this.mur1)); }
    get mur1() { for (const m of this.gens) if (!CLIPS.ready(m.kind, m.a.clip, m.a.tenue)) return false; return !!objet('enclume', this.etape); } // tout le monde est dessiné (ou l'on n'attend plus)

    /* ---- l'état des lieux ---- */
    regle(debut) {
      const s = this.s, P = this.params, f = P.vide ? false : fondee(s), p = P.heure != null ? { heure: P.heure, pluie: P.pluie } : P.pluie ? { pluie: 1 } : this.p, heure = RIG.Atelier.heure(p), e = f ? (P.salle != null ? +P.salle : etape(s)) : 0; if (!debut && f && !this.fondee) this.allume();
      this.fondee = f; this.c = f ? { e, t: P.titans != null ? P.titans : titans(s), r: this.arsenal || (this.arsenal = ratelier(s)) } : { e: 0, n: 1 }; const k = S.cle(this.c) + heure; if (k === this.k) return; const avant = this.etape; this.k = k; this.heure = heure; this.etape = e; this.D = ROOM.HEURES[heure];
      const E = cuire(DECORS, 3, k, () => { const d = { img: [], n: 0 }, l = f ? [3, 2, 4, 1, 0] : [0]; for (const i of l) RIG.ask('lieu-salle', [this.c, heure, i], (x) => { d.img[i] = toCanvas(x); d.n++; }, { front: i === l[0] }); return d; }); if (this.e && this.e.n) this.vieux = this.e; this.e = E;
      if (!DEHORS.has(heure)) RIG.ask('lieu-dehors', [heure], (x) => DEHORS.set(heure, toCanvas(x)), { front: true }); if (avant !== e || debut) { this.places = places(e); for (const n of ['enclume', 'chaise', 'tabouret', 'couche', 'seau']) objet(n, e); objet('lustre', e, 0); objet('battant', e, 18); if (!debut) for (const m of this.gens) { m.p = -1; m.t = rnd(.4, 2); } }
      const O = this.O, jour = heure === 'jour'; O.rim = this.D.c; O.amb = jour ? .02 : heure === 'aube' || heure === 'soir' ? -.03 : -.05; for (let i = 0; i < 3; i++) O.tint[i] = lerp(this.D.tint[i], 1, .6); if (!f) { O.amb = -.16; O.rim = heure === 'nuit' ? [150, 190, 255] : heure === 'soir' ? [255, 180, 110] : [255, 240, 205]; } this.OC.rim = this.OD.rim = heure === 'nuit' ? [140, 180, 255] : heure === 'soir' ? [255, 170, 90] : heure === 'pluie' ? [170, 200, 225] : [255, 244, 214]; this.OC.amb = jour ? -.16 : -.22;
    }
    taille() { const k = this.W + ',' + this.H; if (this.vk !== k) { this.vk = k; this.vig = toCanvas(RIG.DECOR.vignette(this.W, this.H, '#05030c', .72)); } if (this.vx != null) this.cadre(); }
    /* le bas de la salle au bas de l'écran ; sur un écran très bas, on coupe un peu de sol plutôt que des têtes */
    cadre() { const { W, H } = this; this.ox = Math.round(clamp(W / 2 - this.vx, W - S.W, 0)); this.oy = H - S.H + Math.round(clamp((128 - H) * .34, 0, 23)); }

    /* ---- qui est là ---- */
    enRoute() { const v = new Set(), g = G(this.s); for (const x of (g && g.encours) || RIEN) for (const id of x.qui || RIEN) v.add(id); return v; }
    peupler() {
      const s = this.s, g = G(s); if (!this.fondee) { const I = (this.ilan = new Acteur('humain', NOIRE.x - 45, 138, Object.assign(RIG.tenueIlan(s), { arme: -1, casque: -1 }))); I.prepare(['repos', 'reflechit', 'regard']); return; }
      const M = g.membres, route = this.enRoute(), l = Object.keys(M).filter((id) => connu(id) && !route.has(id)); this.nb = Object.keys(M).length; const choisi = this.choisi(), pris = [], met = (id) => { if (id && l.includes(id) && !pris.includes(id) && pris.length < 7) pris.push(id); };
      met(choisi); l.filter((id) => M[id].rep > 0).slice(0, 2).forEach(met); l.slice().sort((a, b) => M[b].d - M[a].d).slice(0, 2).forEach(met); (s.equipe || RIEN).forEach(met); const d = new Date(), h = d.getDate() * 24 + d.getHours() + (this.params.graine || 0); l.map((id, i) => [hash2(i * 7 + 3, h) + (fiche(id).r || 0) * .1, id]).sort((a, b) => b[0] - a[0]).forEach((x) => met(x[1])); // les plus rares se montrent un peu plus
      const libres = ORDRE.slice(); let lit = 0; for (const id of pris) { const m = new Gens(this, id, 0, 0), dort = M[id].rep > 0 && lit < 2; let k = dort ? lit++ : -1; if (k < 0) k = libres.shift(); const P = this.places[k]; m.a.x = P.x; m.a.y = P.y; this.pose(m, k); m.t = rnd(.5, 5); this.gens.push(m); } this.candidat(true);
    }
    choisi() { const p = this.p && this.p.guilde; return (p && p.choisi) || null; }
    trouve(id) { for (const m of this.gens) if (m.id === id && !m.part) return m; return null; }
    /* le premier de la file est dans l'embrasure ; on devine le suivant derrière lui */
    candidat(debut) {
      const g = G(this.s), l = (g && g.porte) || RIEN, a = l[0] && connu(l[0].id) ? l[0].id : null, b = l[1] && connu(l[1].id) ? l[1].id : null; if ((this.cand && this.cand.id) !== a) { this.cand = a ? this.guetteur(a, PORTE.x, 113) : null; if (this.cand && !debut) { this.cand.a.x = PORTE.x + 24; this.cand.va([[PORTE.x, 113]]); } }
      if ((this.cand2 && this.cand2.id) !== b) this.cand2 = b ? this.guetteur(b, PORTE.x + 12, 108) : null; if (debut) this.porte = a ? 3 : 0;
    }
    guetteur(id, x, y) { const m = new Gens(this, id, x, y); m.a.flip = true; m.t = rnd(.6, 1.6); return m; }

    /* ---- la vie ---- */
    libre(k) { for (const m of this.gens) if (m.p === k) return false; const P = this.places[k]; if (P.g === 'porte' && !this.cand) return false; return true; }
    /* il s'installe : la place dit quoi faire */
    pose(m, k) {
      m.p = k; const P = this.places[k], a = m.a; a.flip = !!P.f; m.somme = P.g === 'lit' && this.fatigue(m.id); if (m.somme) { m.joue(['dort', 'assis']); a.t = rnd(); m.t = rnd(20, 40); m.assis = a.C && a.C.assise; return; } m.assis = 0; m.t = rnd(2, 5); a.play('repos', { t: rnd() });
    }
    fatigue(id) { const m = G(this.s).membres[id]; return !!m && m.rep > 0; }
    /* il change de place, en contournant l'enclume : par derrière si l'on vient du fond, sinon par devant */
    envoie(m, k, vite, fin) {
      const P = this.places[k], a = m.a, g = NOIRE.x - S.DEMI[this.etape] - 12, d = NOIRE.x + S.DEMI[this.etape] + 12, pts = [], croise = (a.x < g + 4 && P.x > d - 4) || (a.x > d - 4 && P.x < g + 4) || (a.x > g && a.x < d) || (P.x > g && P.x < d); if (croise) { const fond = a.y + P.y < 252, y = fond ? 117 : 142; pts.push([clamp(a.x, a.x > NOIRE.x ? d : 0, a.x > NOIRE.x ? 400 : g), y]); if ((a.x < g + 4) !== (P.x < g + 4)) pts.push([P.x > NOIRE.x ? Math.min(P.x, d) : Math.max(P.x, g), y]); }
      pts.push([P.x, P.y]); m.p = k; m.assis = 0; m.va(pts, vite, () => { this.pose(m, k); if (fin) fin(); });
    }
    /* que faire maintenant ? */
    suite(m) {
      const P = this.places[m.p] || { g: '' }, a = m.a; if (m.somme) { if (this.fatigue(m.id)) { m.t = rnd(20, 40); return; } m.somme = false; m.assis = 0; m.joue(['joie', 'salue']); m.pense('ah'); m.t = 2.5; return; }
      if (P.g === 'lit' && !this.fatigue(m.id) && rnd() < .7 || m.p < 0 || rnd() < .24) { const l = ORDRE.filter((k) => this.libre(k)); if (l.length) { this.envoie(m, l[(rnd() * Math.min(4, l.length)) | 0]); return; } }
      const duo = P.duo == null ? null : this.gens.find((x) => x.p === P.duo && !x.bouge && !x.somme); if (duo && rnd() < .8) { m.joue(['parle']); m.pense(CAUSERIE[(rnd() * CAUSERIE.length) | 0], 2.4); m.t = rnd(2.6, 4); if (duo.a.clip === 'parle' || duo.a.clip === 'repos') duo.joue(['ecoute', 'repos']); duo.t = m.t + rnd(.3, .8); return; }
      if (P.g === 'joute') { const g = ['coup1', 'coup2', 'technique'][(rnd() * 2.6) | 0]; a.play(m.sait(g) ? g : 'coup1', { reach: 5, hit: () => this.frappe(m) }); m.t = (a.C ? a.dur : 1) + rnd(.5, 1.6); if (rnd() < .16) { m.t += 1.6; m.pense('lame'); } return; }
      if (P.g === 'enclume') { m.joue(rnd() < .5 ? ['ecoute', 'repos'] : rnd() < .4 ? ['reflechit', 'joie'] : ['repos']); if (rnd() < .4) m.pense(rnd() < .5 ? 'coeur' : 'marteau'); m.t = rnd(3, 6); return; }
      if (P.g === 'porte' && this.cand) { m.joue(rnd() < .5 ? ['salue', 'joie'] : ['parle']); if (rnd() < .5) m.pense(rnd() < .5 ? 'quoi' : 'note'); m.t = rnd(2.6, 4.4); return; }
      m.joue(rnd() < .3 ? ['parle'] : rnd() < .25 ? ['salue', 'joie'] : ['repos']); if (rnd() < .25) m.pense(CAUSERIE[(rnd() * CAUSERIE.length) | 0]); m.t = rnd(2.4, 5);
    }
    frappe(m) { const q = this.dummy; if (!q) return; q.play('touche', { fin: () => q.play('repos') }); const x = q.x - 9, y = q.y - 24 + rnd(-6, 6); this.fx.star(x, y, 8, OR); this.fx.sparks(x, y, 6, OR, { v0: 30, v1: 110, a: -.4, spread: 1 }); if (rnd() < .4) for (let i = 0; i < 5; i++) this.fx.add({ k: 'ember', x, y, vx: rnd(-10, 26), vy: rnd(-20, 10), life: rnd(.6, 1.2), s: rnd(TAU), cols: ['#fff0a0', '#d8a83c', '#8a5a1c'] }); }
    /* tout le monde saute de joie ; ceux qui dorment aussi */
    joie(sauf, d = 0) { this.fete = Math.max(this.fete, 1.8 + d); let i = 0; for (const m of this.gens) if (m !== sauf && !m.bouge && !m.part) { m.assis = 0; m.joue(['joie', 'salue']); m.a.t = -.12 * (i++ % 3); m.t = rnd(1.8, 2.8); if (rnd() < .6) m.pense(rnd() < .5 ? 'coeur' : 'etoile', 1.8); if (m.somme) m.t = 2.6; } }

    /* ---- la caméra : lente, elle va de l'un à l'autre ; elle suit celui que l'on regarde ---- */
    vise() {
      const m = this.arrivant && !this.arrivant.part ? this.arrivant : this.trouve(this.choisi()); if (!this.fondee) return NOIRE.x + 2; if (m) return m.a.x; const p = this.cand ? [222, 168, 236] : [156, 112, 196]; return p[this.calme ? 0 : this.escale % 3]; }
    camera(dt) { if ((this.halte -= dt) < 0) { this.halte = rnd(9, 14); this.escale++; } const c = this.vise(), suit = this.arrivant || this.trouve(this.choisi()), v = suit ? 70 : 9, d = c - this.vx; this.cv = lerp(this.cv || 0, clamp(d * (suit ? 2.4 : .5), -v, v), Math.min(1, dt * (suit ? 5 : 1.4))); this.vx += this.cv * dt; const m = this.W / 2; this.vx = clamp(this.vx, m, S.W - m); this.cadre(); }

    /* ---- ce que la partie raconte ---- */
    evenement(e) {
      const t = e.type || ''; if (!t.startsWith('guilde:')) return; const id = e.id, q = t.slice(7);
      if (q === 'fondee') this.regle(); else if (!this.fondee) return;
      else if (q === 'recrue') this.recrue(id);
      else if (q === 'candidat') { this.candidat(); for (const m of this.gens) if (!m.bouge && !m.somme && m.a.x > 170) { m.a.flip = m.a.x > PORTE.x; m.joue(['salue', 'surprise', 'touche']); m.pense('quoi', 1.6); m.t = rnd(2, 3); } }
      else if (q === 'econduit') this.candidat();
      else if (q === 'retour') this.retour((e.exp && e.exp.qui) || RIEN);
      else if (q === 'depart') this.depart((e.exp && e.exp.qui) || RIEN);
      else if (q === 'niveau') { this.or(70); this.joie(null, .6); this.eclair(.4, '#ffe08a'); this.fx.ring(NOIRE.x, NOIRE.y - 20, 90, OR, { sq: .5, life: .8 }); this.lueur(NOIRE.x, 90, '#ffd070', 1.2, 60, .8); this.regle(); }
      else if (q === 'etoile' || q === 'membre' || q === 'envie') { const m = this.trouve(id) || (q === 'etoile' ? this.venir(id) : null); if (m) { const y = m.a.y - m.haut * .6; if (q === 'etoile') { this.fx.star(m.a.x, y, 20, OR); this.fx.ring(m.a.x, y, 34, OR); this.fx.ring(m.a.x, m.a.y, 30, OR, { sq: .22, wait: .08 }); this.fx.sparks(m.a.x, y, 26, OR, { v0: 50, v1: 170, life: .8 }); this.eclair(.24, '#ffe08a'); this.lueur(m.a.x, y, '#ffd070', 1, 50, .7); m.pense('etoile', 3); } else { this.fx.ring(m.a.x, m.a.y, 22, OR, { sq: .24 }); for (let i = 0; i < 8; i++) this.fx.plus(m.a.x + rnd(-10, 10), y + rnd(-6, 12), OR); m.pense(q === 'envie' ? 'coeur' : 'etoile'); } if (!m.bouge && !m.somme) { m.joue(['joie', 'salue']); m.t = 2.2; } } }
      else if (q === 'siege') { this.leve = { z: e.z, t: 0 }; this.joie(null, .8); this.secouer(3); this.or(24); }
      else if (q === 'titan') { this.secouer(4); this.joie(); this.fx.ring(FEU.x, 44, 40, OR); }
    }
    or(n) { for (let i = 0; i < n; i++) this.fx.add({ k: 'ember', x: rnd(-this.ox, this.W - this.ox), y: rnd(-this.oy - 10, 70), vx: rnd(-6, 6), vy: rnd(14, 44), life: rnd(1, 2.6), s: rnd(TAU), cols: OR, big: rnd() < .4 }); }
    /* la guilde naît : le feu prend, la bannière tombe, l'or pleut */
    allume() { this.feu = 0; this.flash = 1; this.vent = 1; this.deroule = 0; this.eclair(.9, '#ffe9b0'); this.secouer(5); this.fx.ring(NOIRE.x, 100, 110, OR, { sq: .5, life: .9 }); this.fx.ring(FEU.x, FEU.y, 60, HOT); this.fx.sparks(FEU.x, FEU.y + 8, 40, HOT, { v0: 60, v1: 210, a: -1.2, spread: 1.1, life: 1 }); this.or(60); this.tinte = 0; const I = this.ilan; this.ilan = null; if (I) { this.hote = I; I.play('joie', { fin: () => { this.hote = null; } }); } this.k = ''; this.nb = Object.keys(G(this.s).membres).length; }
    /* il entre en courant, touche l'enclume : son nom s'y grave dans une gerbe d'étincelles */
    recrue(id) {
      this.nb = Object.keys(G(this.s).membres).length; if (!connu(id) || this.trouve(id)) return; const deja = this.cand && this.cand.id === id ? this.cand : null, m = deja || new Gens(this, id, PORTE.x, 113); if (deja) { this.cand = null; m.a.tenue = tenue(this.s, id); } this.cache = 1; if (this.gens.length > 6) this.sortirUn(m); this.gens.push(m); this.arrivant = m; this.porte = 3; m.p = 4; for (const x of this.gens) if (x !== m && x.p === 4) { x.p = -1; x.t = 0; }
      const P = this.places[4]; m.va([[PORTE.x, 124], [P.x + 16, 139], [P.x, 139]], 1, () => { m.a.flip = true; const pan = () => { this.cache = 0; this.neuf = 1; this.tinte = 0; const x = NOIRE.x + 12, y = NOIRE.y - S.SOCLES[this.etape] - 18; this.fx.star(x, y, 20, BLEU); this.fx.sparks(x, y, 44, BLEU, { v0: 60, v1: 210, life: .9 }); this.fx.sparks(x, y, 20, OR, { v0: 40, v1: 160, life: .7 }); this.fx.ring(x, y, 44, BLEU); this.fx.ring(NOIRE.x, NOIRE.y, 70, BLEU, { sq: .2, wait: .06 }); this.lueur(x, y, '#58c8ff', 1.4, 60, .9); this.eclair(.35, '#c8f0ff'); this.secouer(4); this.arret(.06); this.joie(m, .8); m.pense('coeur', 3); }; const g = m.joue(['coup1', 'technique'], { hit: pan, fin: () => { m.joue(['joie', 'salue']); m.t = 2.4; } }); if (g === 'repos') pan(); m.t = 4; this.libereT = 3.2; }); this.candidat();
    }
    /* quelqu'un laisse sa place : ni celui que l'on regarde, ni un dormeur */
    sortirUn(sauf) { const c = this.choisi(); let q = null; for (const m of this.gens) if (m !== sauf && m.id !== c && !m.somme && !m.part && (!q || m.p < 0 || (q.p >= 0 && m.a.x > q.a.x))) q = m; if (q) this.quitte(q); }
    quitte(m) { m.part = true; m.p = -1; const g = m.a.x < NOIRE.x, y = m.a.y + 119 < 252 ? 117 : 142; m.va(g ? [[NOIRE.x - S.DEMI[this.etape] - 14, y], [NOIRE.x + S.DEMI[this.etape] + 14, y], [PORTE.x, 118], [PORTE.x, 112]] : [[PORTE.x, 120], [PORTE.x, 112]], 0, () => { m.sorti = true; }); }
    venir(id, retard = 0) { if (!connu(id) || !G(this.s).membres[id]) return null; if (this.gens.length > 6) this.sortirUn(null); const m = new Gens(this, id, PORTE.x + retard * 10, 113), k = ORDRE.find((i) => this.libre(i)); this.gens.push(m); m.a.flip = true; this.ouvre = 2.4 + retard; if (k == null) { m.va([[PORTE.x - 20, 138]], 0, () => { m.t = 1; }); return m; } m.p = k; m.va([[PORTE.x, 113]], 0, () => this.envoie(m, k)); return m; }
    retour(l) { let n = 0; for (const id of l) if (connu(id) && !this.trouve(id) && n < 3) { const m = this.venir(id, n * .9); if (m) { m.pense(n ? 'note' : 'carte', 3); n++; } } for (const m of this.gens) if (!m.bouge && !m.somme) { m.a.flip = m.a.x > PORTE.x; m.joue(['salue', 'joie']); m.t = rnd(2, 3); } }
    depart(l) { for (const id of l) { const m = this.trouve(id); if (m && !m.part) { m.pense('carte'); this.quitte(m); } } }

    /* ---- le doigt ---- */
    toucher(x, y) {
      const X = x - this.ox, Y = y - this.oy; let q = null; for (const m of this.gens) { const a = m.a, h = Math.max(24, m.haut); if (Math.abs(X - a.x) < 13 && Y < a.y + 4 && Y > a.y - h - 5 && (!q || a.y > q.a.y)) q = m; } if (q) { this.reagit(q); return q.cle; }
      const dans = (cx, cy, w, h) => Math.abs(X - cx) <= Math.max(11, w) && Math.abs(Y - cy) <= Math.max(11, h); if (!this.fondee) { if (dans(NOIRE.x, 108, 26, 26)) { this.tinte = 0; this.sonne(); return 'enclume'; } if (this.ilan && dans(this.ilan.x, 110, 14, 30)) { this.ilan.play('regard'); return null; } return null; }
      if (this.cand && dans(this.cand.a.x, 86, 16, 30)) { const c = this.cand; c.joue(['salue', 'joie', 'touche']); c.t = 2.6; c.pense('coeur'); return 'candidat'; }
      if (dans(LUSTRE.x, LUSTRE.y - 6, 26, 15)) { this.lu.v += (X < LUSTRE.x ? 1 : -1) * 9; for (let i = 0; i < 6; i++) this.fx.add({ k: 'ember', x: LUSTRE.x + rnd(-20, 20), y: LUSTRE.y - 4, vx: rnd(-6, 6), vy: rnd(8, 30), life: rnd(.5, 1.1), s: rnd(TAU), cols: HOT }); return 'lustre'; }
      if (dans(NOIRE.x, NOIRE.y - S.SOCLES[this.etape] - 14, 26, 20) || dans(NOIRE.x, NOIRE.y - 6, S.DEMI[this.etape], 9)) { this.tinte = 0; this.sonne(); return 'enclume'; }
      if (dans(CHAISE.x, CHAISE.y - 18, 13, 22)) { this.chaise = 1; this.fx.dust(CHAISE.x, CHAISE.y - 16, 6, ['#b9b1be', '#5f5976'], { w: 8, s: .5 }); for (const m of this.gens) if (!m.bouge && !m.somme && Math.abs(m.a.x - CHAISE.x) < 90) { m.a.flip = m.a.x > CHAISE.x; m.joue(['surprise', 'touche']); m.pense('ah', 1.6); m.t = rnd(1.6, 2.4); } return 'chaise'; }
      if (dans(FEU.x, FEU.y - 2, 26, 24)) { this.flash = 1; this.fx.sparks(FEU.x, FEU.y + 6, 24, HOT, { a: -1.1, spread: .9, v0: 40, v1: 150, life: .9 }); this.lueur(FEU.x, FEU.y, '#ffa040', 1, 60, .5); return 'feu'; }
      if (dans(BAN.x, BAN.y + BAN.h / 2, BAN.w + 1, BAN.h / 2 + 2)) { this.vent = 1; return 'banniere'; }
      if (dans(PORTE.x, 84, 20, 32)) { this.toc = 1; this.ouvre = Math.max(this.ouvre || 0, 1.6); return 'porte'; } return null;
    }
    sonne() { const y = NOIRE.y - S.SOCLES[this.etape] - 26; this.fx.star(NOIRE.x + 3, y, 12, BLEU); this.fx.sparks(NOIRE.x + 3, y, 12, BLEU, { v0: 30, v1: 120, life: .6 }); this.fx.ring(NOIRE.x, NOIRE.y - 18, 34, BLEU, { sq: .7 }); this.lueur(NOIRE.x, y + 8, '#58c8ff', 1.1, 50, .7); }
    reagit(m) {
      const c = this.cand && Math.abs(m.a.x - PORTE.x) < 40; m.choc = 1; if (m.somme) { m.assis = 0; m.joue(['touche', 'surprise']); m.pense('ah', 1.4); m.t = 1.5; m.reveil = 1.5; return; } if (m.bouge) { m.halte = 1.3; m.garde = m.a.clip; }
      m.joue(rnd() < .42 ? ['salue', 'joie'] : rnd() < .6 ? ['joie', 'salue'] : ['surprise', 'touche']); m.pense(rnd() < .55 ? 'coeur' : c ? 'quoi' : 'ah', 1.8); m.t = 2.2; this.fx.ring(m.a.x, m.a.y, 16, OR, { sq: .24, life: .35 });
    }
    /* au-dessus des têtes, en pixels de scène : pour les bulles de l'interface */
    reperes() {
      const R = this.rep, set = (k, x, y) => { const q = R[k] || (R[k] = [0, 0]); q[0] = Math.round(x + this.ox); q[1] = Math.round(y + this.oy); }; for (const k in R) if (k.startsWith('membre:') && !this.trouve(k.slice(7))) delete R[k]; for (const m of this.gens) if (!m.part) set(m.cle, m.a.sx, m.a.y - m.haut - (m.assis ? 0 : 2)); if (this.cand) set('candidat', this.cand.a.x, 113 - this.cand.haut - 2); else delete R.candidat;
      set('enclume', NOIRE.x, NOIRE.y - S.SOCLES[this.etape] - 30); set('feu', FEU.x, 72); set('banniere', BAN.x, BAN.y + 20); set('porte', PORTE.x, PORTE.y0); set('chaise', CHAISE.x, CHAISE.y - 40); set('lustre', LUSTRE.x, LUSTRE.y - 12); return R;
    }

    /* ---- le temps qui passe ---- */
    avancer(dt) {
      const t = this.t, fx = this.fx; if ((this.pas -= dt) <= 0) { this.pas = .6; this.regle(); if (this.fondee) { this.suivre(); } } this.fl = clamp(.52 + (noise(t * 5.2, 3) - .5) * .8 + (noise(t * 13, 9) - .5) * .36 + this.flash * .2, 0, 1); this.flash = Math.max(0, this.flash - dt * 1.6); this.feu += ((this.fondee ? [.68, .82, .92, 1][this.etape] : 0) - this.feu) * Math.min(1, dt * 1.6);
      if (this.tinte >= 0 && (this.tinte += dt * 1.1) > 1.3) this.tinte = -1; this.neuf = Math.max(0, this.neuf - dt * .4); this.vent = Math.max(0, this.vent - dt * .5); this.chaise = Math.max(0, this.chaise - dt * 2); if (this.deroule != null && (this.deroule += dt * 1.3) >= 1) { this.deroule = null; } if (this.leve && (this.leve.t += dt * 1.2) > 1) this.leve = null; this.fete = Math.max(0, this.fete - dt); if (this.libereT > 0 && (this.libereT -= dt) <= 0) this.arrivant = null;
      const l = this.lu; l.v += (-l.a * 14 - l.v * .5) * dt + (this.calme ? 0 : Math.sin(t * .9) * dt * .7); l.a = clamp(l.a + l.v * dt, -4, 4); if (this.mue && (this.mue.t += dt * .8) >= 1.2) this.mue = null;
      if (!this.fondee) { this.camera(dt); this.seul(dt); this.pluie(dt); return; }
      for (let i = this.gens.length - 1; i >= 0; i--) { const m = this.gens[i]; m.a.update(dt); m.emoT -= dt; if (m.halte > 0) { m.halte -= dt; if (m.halte <= 0 && m.bouge) { m.a.play(m.vite ? 'course' : 'marche'); if (!m.sait('course') && m.vite) m.a.play('marche'); } } else if (m.bouge) m.marche(dt); else if (m.reveil > 0) { if ((m.reveil -= dt) <= 0) this.pose(m, m.p); } else if ((m.t -= dt) <= 0) this.suite(m); if (m.sorti) this.gens.splice(i, 1); }
      const c = this.cand; if (c) { c.a.update(dt); c.emoT -= dt; if (c.bouge) c.marche(dt); else { c.a.flip = true; if ((c.t -= dt) <= 0) { const k = rnd(); c.joue(k < .5 ? ['salue', 'joie'] : k < .7 ? ['parle'] : ['repos']); if (k < .3) c.pense(['ah', 'coeur', 'quoi', 'piece'][(rnd() * 4) | 0]); c.t = rnd(2.4, 4.4); } } } if (this.cand2) this.cand2.a.update(dt); if (this.hote) this.hote.update(dt); if (this.dummy) this.dummy.update(dt);
      if (this.ouvre > 0) this.ouvre -= dt; let ouvert = this.cand || this.ouvre > 0 ? 3 : 0; for (const m of this.gens) if (Math.abs(m.a.x - PORTE.x) < 26 && m.a.y < 122) ouvert = 3; this.porte += clamp(ouvert - this.porte, -dt * 4, dt * 6); if (this.toc > 0) this.toc -= dt * 2;
      this.releve(dt); this.betes(dt); this.pluie(dt); this.camera(dt); if (rnd() < dt * 7 * this.feu) fx.ember(FEU.x + rnd(-13, 13), FEU.y + rnd(-6, 8), { vx: rnd(-6, 9), vy: rnd(-46, -18), life: rnd(.7, 1.6) });
    }
    /* la partie a changé sans le dire : une tenue, un départ, un visage choisi */
    suivre() {
      const s = this.s, g = G(s); this.nb = Object.keys(g.membres).length; if (this.toucheT !== s._maj) this.toucheT = s._maj; if (!(this.arrivant)) this.candidat(); const c = this.choisi(); if (c && c !== this.vu) { this.vu = c; if (!this.trouve(c) && g.membres[c] && !this.enRoute().has(c)) this.venir(c); } else if (!c) this.vu = null;
      let k = 0; for (const m of this.gens) { if (!g.membres[m.id]) { m.sorti = true; continue; } const T = tenue(s, m.id), q = CLIPS.gk ? CLIPS.gk(T) : JSON.stringify(T); if (q !== m.tk) { if (m.tk) { m.a.tenue = T; this.fx.star(m.a.x, m.a.y - m.haut * .6, 12, OR); if (!m.bouge && !m.somme) { m.joue(['joie']); m.t = 2; } } m.tk = q; } if (m.somme) k++; else if (this.fatigue(m.id) && !m.bouge && k < 2 && m.p > 1 && this.libre(k)) { this.envoie(m, k); k++; } }
    }
    /* de temps en temps, l'un sort et un autre entre : la salle n'est jamais deux fois la même */
    releve(dt) { this.arrivee -= dt; if (this.arrivee > 0) return; const premier = this.arrivee < -1e3 || this.relais == null; this.relais = 1; this.arrivee = rnd(45, 80); if (premier) return; const g = G(this.s), route = this.enRoute(), l = Object.keys(g.membres).filter((id) => connu(id) && !route.has(id) && !this.trouve(id) && !(g.membres[id].rep > 0)); if (l.length) this.venir(l[(rnd() * l.length) | 0]); }
    seul(dt) { const I = this.ilan; if (!I) return; I.update(dt); if ((this.arrivee -= dt) < 0) { this.arrivee = rnd(5, 9); const l = ['reflechit', 'repos', 'regard', 'repos'], g = l[(rnd() * l.length) | 0]; I.play(CLIPS.clipOf('humain', g) ? g : 'repos'); } }
    pluie(dt) { if (this.etape) return; const v = this.heure === 'pluie' ? 3.2 : .8; this.rond = Math.max(0, this.rond - dt * 2.4); this.goutte += dt * v; if (this.goutte > 1 && !this.tombe) { this.goutte = 0; this.tombe = { y: -30 }; } const q = this.tombe; if (q) { q.y += dt * 190; if (q.y > S.SEAU[0][1] - 11) { this.tombe = null; this.rond = 1; for (let i = 0; i < 3; i++) this.fx.add({ k: 'goutte', x: S.SEAU[0][0], y: S.SEAU[0][1] - 12, vx: rnd(-22, 22), vy: rnd(-50, -20), g: 260, life: .4, cols: ['#e8f8ff', '#8ec8ec', '#3a6aa8'], floor: S.SEAU[0][1] + 1 }); } } }
    betes(dt) {
      const p = this.poule; p.t -= dt; if (p.etat === 'court') { p.x += (p.flip ? -1 : 1) * dt * 22; if (p.x < 70 || p.x > 330) p.flip = !p.flip; } if (p.t <= 0) { const k = rnd(), lit = this.gens.some((m) => m.p === 0); if (p.etat === 'dort' && k < .6) p.t = 8; else if (k < .4) { p.etat = 'court'; p.flip = rnd() < .5; p.t = rnd(1, 3.4); } else if (k < .75) { p.etat = 'picore'; p.t = rnd(1.6, 3.4); } else if (k < .85 && !lit && Math.abs(p.x - 100) < 60) { p.etat = 'dort'; p.x = 86; p.y = 128; p.t = rnd(12, 24); } else { p.etat = 'la'; p.t = rnd(1.4, 4); } if (p.etat !== 'dort') p.y = 141; }
      const m = this.souris; m.t -= dt; if (m.t < 0) { if (!m.va) { m.va = rnd() < .5 ? 1 : 2; m.u = 0; } m.u += dt * (m.va === 1 ? .4 : .34); if (m.u > 1) { m.va = 0; m.t = rnd(9, 22); } }
    }

    /* ================= LE DESSIN ================= */
    mur(f) { const e = this.e && this.e.n ? this.e : this.vieux; for (let d = 0; d < NF; d++) for (let s = -1; s < 2; s += 2) { const c = e.img[clamp(f + d * s, 0, NF - 1)]; if (c) return c; } return null; }
    dessiner() {
      const st = this.st, { ctx, W, H, px } = st, t = this.t, dx = this.dx, dy = this.dy, ox = this.ox + dx, oy = this.oy + dy, e = this.etape, O = this.O, L = this.L, f = this.fondee;
      const base = f ? this.feu : 0; L[0].x = FEU.x + 8 + ox; L[0].y = FEU.y - 2 + oy; L[0].i = base * (1.05 + this.fl * .6) + this.flash * .5; L[1].x = LUSTRE.x + ox; L[1].y = LUSTRE.y + 4 + oy; L[1].i = f ? .74 : 0; const b = this.tinte >= 0 ? Math.max(0, 1 - this.tinte) : 0; L[2].x = NOIRE.x + ox; L[2].y = NOIRE.y - 34 + oy; L[2].i = f ? .16 + b * 1.3 + Math.min(.2, this.nb * .001) : .9; if (!f) { L[2].c = O.rim; L[2].y = 40 + oy; L[2].x = 190 + ox; L[2].z = 34; L[2].r = 90; L[2].i = 1.2; }
      // dehors, par les trous du mur
      ctx.fillStyle = '#07050e'; ctx.fillRect(0, 0, W, H); const ciel = DEHORS.get(this.heure), par = Math.round((this.vx - S.W / 2) * .04); if (ciel) ctx.drawImage(ciel, ox + par, oy - S.UP); this.dehors(ctx, ox, oy, t);
      st.clear(); const ouvert = this.porte > .2; if (ouvert) { if (this.cand2) this.cand2.a.dessine(px, W, H, this.OD, ox, oy); if (this.cand) this.cand.a.dessine(px, W, H, this.OC, ox, oy); } this.battants(px, W, H, ox, oy); st.flush();
      // le mur, plus ou moins éclairé par le feu ; pendant la mue, le neuf gagne sur l'ancien
      const n = Math.round(clamp(base * (.7 + this.fl * .36) + this.flash * .3, 0, 1) * (NF - 1)), m = this.mur(n); if (this.vieux && this.e.n && this.vieux !== this.e && !this.mue && this.vieuxE !== e && this.vieuxE != null) this.mue = { de: this.vieux.img.find(Boolean), t: 0 }; if (this.e.n) this.vieuxE = e; if (this.mue && this.mue.de && !this.calme) this.transforme(ctx, m, ox, oy, W, H); else if (m) ctx.drawImage(m, ox, oy - S.UP);
      // la porte ouverte éclaire le sol
      ctx.globalCompositeOperation = 'lighter'; if (ouvert) { ctx.globalAlpha = this.porte / 3; ctx.drawImage(faisceau('porte', ROUTE[this.heure], [113, 148, 257, 291, 236, 300], this.heure === 'nuit' ? 26 : 34), ox, oy - S.UP); ctx.globalAlpha = 1; } if (f) { const R = RAIS[this.heure]; ctx.drawImage(faisceau('fenetre' + (e > 1), R[0], e > 1 ? [48, 140, 97, 127, 118, 178] : [56, 138, 99, 125, 116, 170], R[1]), ox, oy - S.UP); } else { const R = RAYON[this.heure]; ctx.drawImage(faisceau('grange', R[0], [-86, 146, 190, 206, 120, 212], R[1]), ox, oy - S.UP); } ctx.globalCompositeOperation = 'source-over'; if (ouvert && this.cand) this.ombre(ctx, this.cand.a, ox, oy);

      // sur le mur : le feu, les torches, les bannières, le lustre
      st.clear(); if (f) { this.flammes(px, W, H, ox, oy, base); this.torches(px, W, H, ox, oy, t); this.bannieres(px, W, H, ox, oy, t); this.lustre(px, W, H, ox, oy, t); } this.trou(px, W, H, ox, oy, t); st.flush();
      if (f) this.lueurs(ctx, ox, oy, t, base); this.pieds(ctx, ox, oy);

      // les gens et les choses, du fond vers nous
      st.clear(); if (f && this.nb) this.noms(px, W, H, ox, oy, t, false); this.tableau(px, W, H, ox, oy, t); if (this.tombe) { for (let i = 0; i < 4; i++) plot(px, W, H, S.SEAU[0][0] + ox, this.tombe.y - i + oy, i < 2 ? 0xfffff4e0 : 0xffe0b080); } this.fx.draw(px, W, H, ox, oy); this.fx.stars(px, W, H, ox, oy); this.fx.numbers(px, W, H, ox, oy); this.bulles(px, W, H, ox, oy, t); st.flush();
      if (!f || this.tinte >= 0 || this.nb > 20) { ctx.globalCompositeOperation = 'lighter'; const a = f ? Math.min(.24, this.nb * .0012) * (1 + .3 * Math.sin(t * 1.4)) + b * .7 : .12; this.halo(ctx, NOIRE.x + ox, NOIRE.y - 30 + oy, 44, '#3a90ff', a); ctx.globalCompositeOperation = 'source-over'; } this.halos(ox, oy); ctx.drawImage(this.vig, 0, 0);
    }
    halo(ctx, x, y, r, col, a) { if (a <= .02) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glow(r, col, .5), Math.round(x) - r, Math.round(y) - r); ctx.globalAlpha = 1; }
    dehors(ctx, ox, oy, t) {
      if (this.heure === 'nuit') { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 9; i++) if (Math.sin(t * 2.2 + i * 2.1) > .5) ctx.fillRect((i & 1 ? 100 + (i * 37) % 26 : 260 + (i * 29) % 30) + ox, 48 + (i * 13) % 26 + oy, 1, 1); } if (this.heure !== 'pluie') return; ctx.fillStyle = '#a8c8de'; for (let i = 0; i < 40; i++) { const y = 40 + (i * 41 + t * 210) % 76, x = i & 1 ? 94 + (i * 29) % 38 : 254 + (i * 23) % 40; ctx.fillRect(Math.round(x - y * .07) + ox, Math.round(y) + oy, 1, 4); }
    }
    battants(px, W, H, ox, oy) { const w = PORTES[Math.round(this.porte)], f = objet('battant', this.etape, w); if (!f) return; const O = this.OB || (this.OB = { lights: this.L, amb: -.1, tint: this.O.tint }), j = this.toc > 0 ? Math.round(Math.sin(this.t * 60)) : 0; O.amb = this.O.amb - .1; O.flip = false; RIG.draw(px, W, H, f, PORTE.x - PORTE.w + ox + j, PORTE.y1 + oy, O); O.flip = true; RIG.draw(px, W, H, f, PORTE.x + PORTE.w - 1 + ox + j, PORTE.y1 + oy, O); }
    /* l'ombre du candidat, couchée dans la lumière de la porte */
    ombre(ctx, a, ox, oy) { const st = this.st, { W, H, px } = st, f = RIG.masque(a.frame); if (!f.w) return; st.clear(); const c = c32('#04020c'); for (let y = 0; y < f.h; y++) { const d = f.ay - y; if (d < 0) continue; const Y = Math.round(114 + d * .46) + oy; if (Y >= H) continue; for (let x = 0; x < f.w; x++) if (f.mat[y * f.w + x]) plot(px, W, H, Math.round(a.x + (a.flip ? -1 : 1) * (x - f.ax) * (1 + d * .006) - d * .14) + ox, Y, c); } ctx.globalAlpha = .46; st.flush(); ctx.globalAlpha = 1; }
    /* la salle se transforme : l'or gagne, bloc après bloc, depuis l'enclume */
    transforme(ctx, m, ox, oy, W, H) {
      const q = this.mue, r = q.t * 300, Y0 = oy - S.UP; ctx.drawImage(q.de, ox, Y0); for (let y = Math.floor(-oy / 8) * 8; y < H - oy; y += 8) for (let x = Math.floor(-ox / 8) * 8; x < W - ox; x += 8) { const d = Math.hypot(x + 4 - NOIRE.x, (y + 4 - 100) * 1.3) + hash2(x, y) * 46; if (d > r || x < 0 || x + 8 > S.W || y + S.UP < 0 || y + 8 > S.H) continue; if (d > r - 16) { ctx.fillStyle = d > r - 6 ? '#fff6c8' : d > r - 11 ? '#ffc83c' : '#c8741c'; ctx.fillRect(x + ox, y + oy, 8, 8); } else ctx.drawImage(m, x, y + S.UP, 8, 8, x + ox, y + oy, 8, 8); } if (rnd() < .6) this.fx.ember(NOIRE.x + rnd(-1, 1) * r * .7, 100 + rnd(-40, 30), { cols: OR, big: true });
    }
    flammes(px, W, H, ox, oy, q0) {
      const t = this.t, h0 = (.8 + this.fl * .3) * (.34 + .78 * q0) + this.flash * .2, pente = 1.18 / (.32 + .68 * q0), bas = FEU.bas; for (let y = FEU.y - FEU.r; y < bas; y++) { const Y = y + oy; if (Y < 0 || Y >= H) continue; for (let x = FEU.x - FEU.r; x <= FEU.x + FEU.r; x++) { const X = x + ox; if (X < 0 || X >= W || !S.dansGueule(x + .5, y + .5)) continue; const u = (bas - y) / 37, d = (x - FEU.x) / 18, w = Math.sin(t * 3 + y * .12) * 1.6 * u, n = noise((x + w) * .15 + 7, y * .085 + t * 2.9) * .62 + noise((x - w) * .33 + 31, y * .19 + t * 4.6) * .38, v = h0 * 1.12 - u * pente + (n - .5) * 1.34 * (.3 + .7 * q0) - d * d * .5; let c = v > 1.02 ? 0 : v > .84 ? 1 : v > .64 ? 2 : v > .46 ? 3 : v > .3 ? 4 : v > .16 ? 5 : v > .02 ? 6 : 7; if (c === 7 && y < bas - 7) continue; if (y > bas - 7) { const g = noise(x * .3 + t * .9, 5) * .6 + this.fl * .4, k = noise(x * .42, y * .5 + 3); c = k > .56 ? (y < bas - 4 && q0 > .3 ? 4 : 7) : g > .62 ? 2 : g > .42 ? 3 : g > .26 ? 4 : 5; } px[Y * W + X] = F[c]; } }
    }
    torches(px, W, H, ox, oy, t) { const l = S.TORCHES[this.etape]; for (let i = 0; i < l.length; i++) this.flamme(px, W, H, l[i][0] + ox, l[i][1] - 4 + oy, 7, i, t); }
    /* une petite flamme : quatre couleurs, elle penche et respire */
    flamme(px, W, H, x, y, h, s, t) { const p = Math.sin(t * 7 + s * 2.3) * .8 + Math.sin(t * 11 + s) * .4, l = h * (.8 + .3 * noise(t * 6, s * 9)); for (let j = 0; j < l; j++) { const u = j / l, w = (u < .3 ? 1 + u * 3 : 2 * (1 - u)) * (h > 5 ? 1.2 : .7), c = x + p * u * (h > 5 ? 1.6 : .8); for (let i = Math.round(c - w); i <= c + w; i++) plot(px, W, H, i, Math.round(y - j), F[Math.abs(i - c) < w * .45 && u < .6 ? (u < .3 ? 0 : 1) : u < .7 ? 2 : 3]); } }
    bannieres(px, W, H, ox, oy, t) {
      const g = G(this.s), e = this.etape, u = this.deroule == null ? 1 : clamp(this.deroule, 0, 1), k = (g && g.blason) || [0, 0, 0, 2], o = this.vent * 2.4 + .7, q = toile(-1, k, e); pxline(px, W, H, BAN.x - 20 + ox, BAN.y - 1 + oy, BAN.x + 20 + ox, BAN.y - 1 + oy, c32(e > 1 ? '#c8902c' : '#5a3826')); pxline(px, W, H, BAN.x - 20 + ox, BAN.y + oy, BAN.x + 20 + ox, BAN.y + oy, c32(e > 1 ? '#7a4a1a' : '#331c1a')); for (const d of [-21, 20]) for (let i = 0; i < 4; i++) plot(px, W, H, BAN.x + d + (i & 1) + ox, BAN.y - 2 + (i >> 1) + oy, c32(e > 1 ? '#ffe08a' : '#8a5a38')); if (q) this.onde(px, W, H, q, BAN.x + ox, BAN.y + 1 + oy, o, 0, u, t);
      const l = (g && g.sieges) || RIEN; for (let z = 0; z < 6; z++) if (l[z]) { const c = toile(z, k, 0), P = S.SIEGES[z], v = this.leve && this.leve.z === z ? clamp(this.leve.t * 1.6, 0, 1) : 1; for (let i = -8; i < 8; i++) plot(px, W, H, P[0] + i + ox, P[1] - 1 + oy, i & 3 ? 0xff2c7ab4 : 0xff6ac8f0); if (c) this.onde(px, W, H, c, P[0] + ox, P[1] + oy, .5 + this.vent * .8, z * 1.7 + 2, v, t); }
    }
    /* l'étoffe ondule rangée par rangée ; un pli clair, un pli sombre la descendent */
    onde(px, W, H, q, X, Y, amp, ph, u, t) {
      const T = this.calme ? 0 : t, O = this.D.amb * .5 + (this.fondee ? .1 : 0), h = Math.round(q.h * u); const T0 = this.D.tint; for (let y = 0; y < h; y++) { const v = y / q.h, d = Math.round(Math.sin(T * 1.7 + ph - v * 3.4) * amp * v * 1.6), yy = Y - q.ay + y; if (yy < 0 || yy >= H) continue; for (let x = 0; x < q.w; x++) { const c = q.px[y * q.w + x]; if (!c) continue; const xx = X - q.ax + x + d; if (xx < 0 || xx >= W) continue; const w = Math.sin(x * .24 + v * 5 - T * 2.1 + ph) * (.4 + v), k = (w > .62 ? 1.1 : w < -.6 ? .74 : .92) + O; px[yy * W + xx] = (0xff000000 | Math.min(255, ((c >> 16) & 255) * k * lerp(T0[2], 1, .5)) << 16 | Math.min(255, ((c >> 8) & 255) * k * lerp(T0[1], 1, .5)) << 8 | Math.min(255, (c & 255) * k * lerp(T0[0], 1, .4))) >>> 0; } }
    }
    lustre(px, W, H, ox, oy, t) { const f = objet('lustre', this.etape, Math.round(this.lu.a)) || objet('lustre', this.etape, 0); if (!f) return; const O = this.OL || (this.OL = { lights: [{ x: 0, y: 0, z: 14, r: 34, c: S.BOUGIE, i: 1, gain: .34 }], amb: -.04 }); O.lights[0].x = LUSTRE.x + ox; O.lights[0].y = LUSTRE.y - 12 + oy; RIG.draw(px, W, H, f, LUSTRE.x + ox, 27 + oy, O); for (let i = 0; i < f.feux.length; i++) this.flamme(px, W, H, LUSTRE.x + f.feux[i][0] + ox, 27 + f.feux[i][1] + oy, 4, i + 9, t); }
    /* la souris : deux yeux dans le noir, puis elle traverse */
    trou(px, W, H, ox, oy, t) { const m = this.souris, X = 101 + ox, Y = 112 + oy; if (m.va === 1) { if (m.u > .1 && m.u < .9 && Math.sin(t * 3) > -.9) { plot(px, W, H, X - 1, Y - 4, 0xffa0f0ff); plot(px, W, H, X + 1, Y - 4, 0xffa0f0ff); } } }
    lueurs(ctx, ox, oy, t, q) {
      const D = this.D; ctx.globalCompositeOperation = 'lighter'; this.halo(ctx, FEU.x + ox, FEU.y - 2 + oy, 50, '#ff7a24', q * (.36 + this.fl * .3) + this.flash * .3); const j = this.heure === 'jour' ? .16 : .34; this.halo(ctx, LUSTRE.x + this.lu.a * -1.6 + ox, LUSTRE.y - 6 + oy, 40, '#ffb04c', j + this.fl * .05); const l = this.etape < 2 ? S.LANTERNES[this.etape] : S.TORCHES[this.etape]; for (let i = 0; i < l.length; i++) this.halo(ctx, l[i][0] + ox, l[i][1] - (this.etape < 2 ? 1 : 6) + oy, 16, '#ffa040', j * 1.2 + .12 * noise(t * 6, i * 7));
      ctx.fillStyle = `rgb(${D.c})`; for (let i = 0; i < 14; i++) { const m = this.motes[i], v = (m.v + t * .014) % 1, k = Math.sin(t * 1.2 + m.s) * .5 + .5; if (k < .3) continue; ctx.globalAlpha = k * .6; ctx.fillRect(Math.round(lerp(lerp(98, 116, v), lerp(126, 172, v), m.u + Math.sin(t * .4 + m.s) * .08)) + ox, Math.round(lerp(54, 136, v)) + oy, 1, 1); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    pied(ctx, x, y, w) { OMBRE = OMBRE || {}; const o = OMBRE[w] || (OMBRE[w] = toCanvas(RIG.DECOR.blobShadow(w, w > 60 ? 11 : w > 26 ? 7 : 5))); ctx.drawImage(o, Math.round(x - w / 2), Math.round(y) - (w > 60 ? 6 : 3)); }
    pieds(ctx, ox, oy) { ctx.globalAlpha = .6; for (const m of this.gens) if (!(m.a.y < 114)) { const s = m.a.fiche.shadow; this.pied(ctx, m.a.sx + (s && s[2] || 0) + ox, m.a.y + oy, s ? Math.round(clamp(s[0], 16, 40) / 2) * 2 : 28); } if (this.ilan) this.pied(ctx, this.ilan.x + ox, this.ilan.y + oy, 32); if (this.hote) this.pied(ctx, this.hote.x + ox, this.hote.y + oy, 32); if (this.dummy && this.fondee) this.pied(ctx, MANNEQUIN.x + ox, MANNEQUIN.y + oy, 24); this.pied(ctx, CHAISE.x + ox, CHAISE.y + oy, 24); this.pied(ctx, S.SEAU[this.etape][0] + ox, S.SEAU[this.etape][1] + oy, 18); this.pied(ctx, NOIRE.x + ox, NOIRE.y + 1 + oy, S.DEMI[this.etape] * 2 + 16); ctx.globalAlpha = 1; }

    /* tout ce qui a des pieds, trié par profondeur */
    tableau(px, W, H, ox, oy, t) {
      const l = this.ordre; l.length = 0; const e = this.etape, O = this.O, met = (y, k, m) => { const q = this.cases || (this.cases = []), c = q[l.length] || (q[l.length] = {}); c.y = y; c.k = k; c.m = m; l.push(c); }; met(CHAISE.y, 'chaise'); met(NOIRE.y, 'enclume'); met(S.SEAU[e][1], 'seau'); if (this.fondee) { if (this.dummy) met(MANNEQUIN.y, 'dummy'); met(this.poule.y, 'poule'); if (this.souris.va === 2) met(114, 'souris'); if (this.gens.some((m) => m.p === 0) || this.poule.etat === 'dort') met(127, 'couche'); } for (const m of this.gens) met(m.a.y, 'gens', m); if (this.ilan) met(this.ilan.y, 'ilan'); if (this.hote) met(this.hote.y, 'hote');
      for (let i = 1; i < l.length; i++) { const c = l[i]; let j = i - 1; while (j >= 0 && l[j].y > c.y) { l[j + 1] = l[j]; j--; } l[j + 1] = c; }
      for (const c of l) { O.flip = false; O.flash = 0; const y = c.y + oy; if (c.k === 'gens') { const m = c.m; if (m.assis) { const f = objet('tabouret', e); if (f) RIG.draw(px, W, H, f, m.a.x - (m.a.flip ? -2 : 2) + ox, y, O); } O.flash = m.choc > .5 ? .3 : 0; m.choc = Math.max(0, m.choc - .06); m.a.dessine(px, W, H, O, ox, oy); O.flash = 0; } else if (c.k === 'ilan') this.ilan.dessine(px, W, H, O, ox, oy); else if (c.k === 'hote') this.hote.dessine(px, W, H, O, ox, oy); else if (c.k === 'dummy') this.dummy.dessine(px, W, H, O, ox, oy); else if (c.k === 'poule') this.dessinePoule(px, W, H, ox, oy, t); else if (c.k === 'souris') { const m = this.souris, u = m.u; blitTo(px, W, H, SOURIS[(t * 9 & 1)], Math.round(101 + (u < .5 ? u * 2 : (1 - u) * 2) * 52) + ox, 110 + oy); } else { const P = c.k === 'chaise' ? CHAISE : c.k === 'enclume' ? NOIRE : c.k === 'couche' ? this.places[0] : null, f = objet(c.k, e), x = P ? P.x : S.SEAU[e][0], j = c.k === 'chaise' && this.chaise > 0 ? Math.round(Math.sin(this.chaise * 24) * this.chaise * 1.4) : 0; if (f) { if (c.k === 'enclume') O.flash = this.tinte >= 0 && this.tinte < .3 ? .5 * (1 - this.tinte / .3) : 0; O.flashC = NOIRF; RIG.draw(px, W, H, f, x + j + ox, y, O); O.flashC = null; O.flash = 0; if (c.k === 'enclume') { if (this.fondee) this.noms(px, W, H, ox, oy, t, true); else this.lueurSeule(px, W, H, ox, oy, t); } else if (c.k === 'seau' && this.rond > 0) { const r = Math.round((1 - this.rond) * 5) + 1; for (const s of [-1, 1]) plot(px, W, H, x + s * r + ox, y - 12, 0xfffff0d8); plot(px, W, H, x + ox, y - 12, 0xffffffff); } } } }
    }
    dessinePoule(px, W, H, ox, oy, t) { const p = this.poule, l = POULE[p.etat], f = l[p.etat === 'court' ? (t * 9 & 1) : p.etat === 'picore' ? (t * 5 & 1) : p.etat === 'la' ? (t % 1.7 < .14 ? 1 : 0) : (t * .8 & 1)], X = Math.round(p.x) - 6 + ox, Y = Math.round(p.y) - f.h + 1 + oy; for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) { const c = f.px[y * f.w + (p.flip ? f.w - 1 - x : x)]; if (c) plot(px, W, H, X + x, Y + y, c); } if (this.etape > 2 && p.etat !== 'dort' && p.etat !== 'picore') blitTo(px, W, H, COURONNE, X + (p.flip ? 2 : 4), Y - 2); }

    /* ---- les noms ---- une petite ligne par membre, sur l'enclume, puis son socle, puis le sol tout autour ; une vague les parcourt */
    gravures() {
      const e = this.etape, f = objet('enclume', e); if (!f) return null; if (this.gr && this.gr.e === e) return this.gr; const l = f.noms.l.map((q) => [NOIRE.x + q[0], NOIRE.y + q[1], q[2]]), n = l.length; for (let k = 0; k < 9; k++) { const a = S.DEMI[e] + 9 + k * 7, b = 6 + k * 1.25, m = Math.floor(Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) / 8.4); for (let i = 0; i < m; i++) { const w = i / m * TAU + k * .31, x = Math.round(NOIRE.x + Math.cos(w) * a), y = Math.round(NOIRE.y - 2 + Math.sin(w) * b); if (y < 149 && y > 113) l.push([x - 2, y, 3 + Math.floor(hash2(i, k + 40) * 3)]); } } return (this.gr = { e, l, n });
    }
    noms(px, W, H, ox, oy, t, haut) {
      const g = this.gravures(); if (!g) return; const n = Math.min(g.l.length, this.nb - (this.cache || 0)), v = this.tinte >= 0 ? this.tinte * (n + 24) : -99; for (let i = haut ? 0 : g.n, k = haut ? Math.min(n, g.n) : n; i < k; i++) { const q = g.l[i], p = Math.sin(t * 1.5 - i * .37) * .5 + .5, d = Math.abs(i - v); let c = haut ? 1 + p * 1.7 : p * 1.6; if (d < 7) c += (7 - d) * .5; if (i === n - 1 && this.neuf > 0) c = 4; c = clamp(c | 0, 0, 4); for (let j = 0; j < q[2]; j++) if (hash2(j + i * 9, 3) > .16) plot(px, W, H, q[0] + j + ox, q[1] + oy, NOM[j === ((t * 9 + i * 3) % 24 | 0) ? Math.min(4, c + 1) : c]); }
    }
    /* avant la guilde, un seul nom luit, celui d'avant */
    lueurSeule(px, W, H, ox, oy, t) { const g = this.gravures(); if (!g) return; const q = g.l[5], c = clamp((Math.sin(t * 1.1) * .5 + .5) * 3.4 | 0, 0, 3), v = this.tinte >= 0 ? 4 : c; for (let j = 0; j < 6; j++) if (j !== 3) plot(px, W, H, q[0] + j + ox, q[1] + oy, NOM[v]); for (const m of this.motes) { const u = (m.v + t * .02) % 1, k = Math.sin(t * 1.1 + m.s); if (k < -.2) continue; const y = lerp(-20, 140, u), a = lerp(180, 120, (y + 86) / 232), b = lerp(202, 212, (y + 86) / 232); plot(px, W, H, lerp(a, b, m.u + Math.sin(t * .4 + m.s) * .05) + ox, y + oy, k > .6 ? 0xffe8f8ff : 0xffa8c0d8); } }

    /* pensées, sommeil, et le petit repère au-dessus de celui que l'on regarde */
    bulles(px, W, H, ox, oy, t) {
      const choisi = this.choisi(); for (const m of this.gens) { const x = Math.round(m.a.sx) + ox, y = Math.round(m.a.y - m.haut) + oy; if (m.somme && m.a.clip !== 'touche') { for (let i = 0; i < 3; i++) { const u = (t * .42 + i / 3 + hash2(i, m.pas) * .1) % 1, s = u > .5 ? ZED : zed; if (u < .92) blitTo(px, W, H, s, x + 5 + Math.round(u * 9 + Math.sin(u * 7 + i) * 1.6), y + 6 - Math.round(u * 18)); } } if (m.id === choisi) { blitTo(px, W, H, CHOIX, x - 3, y - 8 - (Math.sin(t * 5) > 0 ? 1 : 0)); continue; } if (m.emoT > 0 && m.emo) this.poseBulle(px, W, H, m, x, y); }
      const c = this.cand; if (c && c.emoT > 0 && c.emo && this.porte > 2) this.poseBulle(px, W, H, c, Math.round(c.a.x) + ox, Math.round(113 - c.haut) + oy);
    }
    poseBulle(px, W, H, m, x, y) { const b = bulle(m.emo), k = m.emoT < .12 ? 3 : 0; blitTo(px, W, H, b, x - 1, Math.max(1, y - 15 + k)); }
    sortir() { this.gens.length = 0; }
  };
  const NOIRF = [150, 225, 255];
})(window);
