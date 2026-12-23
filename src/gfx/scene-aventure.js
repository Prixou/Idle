/* scene-aventure.js : la chasse, les boss, les duels. La scène SUIT le moteur (src/engine/combat.js) : elle lit s._c et ses
   événements, et ne décide de rien. Chaque élan annoncé devient un geste dont l'impact est tenu à l'heure du combat, même si un
   arrêt sur image ou un ralenti l'a retardé entre-temps. */
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, Acteur, SCENES, CLIPS, ZONES, LOOT, TRAIL, FIRE, clamp, lerp, rnd, hex, glow, toCanvas, court } = RIG, { ACTORS } = CLIPS, TAU = Math.PI * 2;
  const fonte = (t) => 1 - Math.exp(-t); // part d'un rattrapage exponentiel

  /* ---------- couleurs des signes : du cœur au bord ---------- */
  const OR = ['#ffffff', '#fff0a0', '#ffbe36', '#c2601c', '#3a1408'], SANG = ['#ff8a80', '#d82a44', '#8a1230'], FOUDRE = ['#ffffff', '#bfe8ff', '#5a9cff', '#2a3c9c'], EPINE = ['#f2ffd0', '#a8d468', '#4c7c3c', '#1c3422'], SOIN = ['#eaffd8', '#8cf08a', '#3aa86a'],
    BLESSE = ['#ffffff', '#ffc0b0', '#d83a48', '#5a1230'], NOIR = ['#e8c8ff', '#9a5ae0', '#4a2488', '#1c0c34'], BLEU = ['#ffffff', '#c8f0ff', '#5ab0f0', '#24509c'], GARDE = ['#ffffff', '#ffe9b0', '#d89a48', '#6a3a28'], GLU = ['#eaffb0', '#8ed060', '#3c7a4a'];
  /* les anneaux de parade : clair, moyen, sombre, trait. Un genre = une couleur ET une forme. */
  const ANNEAU = { normal: ['#fffbe0', '#ffd84a', '#e0902c', '#2a1008'], lourd: ['#fff4d8', '#ffb83c', '#c8601c', '#2a0c08'], sombre: ['#e4d4ff', '#a87cf0', '#5c38a8', '#0c0620'], feinte: ['#ffb8a8', '#f0384a', '#98142e', '#1c0410'], cible: ['#ffffff', '#f4e4c0', '#b89868', '#1a0c10'] };
  const ROLE = { bouclier: BLEU, soin: SOIN, seisme: ['#fff4d8', '#e0b070', '#9a6438', '#3a2018'], embuscade: NOIR, mecenat: OR, rune: ['#f4ffff', '#8ff4ff', '#36a8d8', '#1c3c7c'] };
  /* les ombres relevées : noires, bordées de bleu froid ; seuls leurs yeux gardent leur couleur */
  const NUIT = ['#c4d4ff', '#8fb4ff', '#4a5cf0', '#241c78'], NUIT_BORD = [[92, 124, 255], [66, 84, 224]], NUIT_TEINTE = [.17, .17, .36], NUIT_REFLET = [96, 136, 255];
  const HUMAIN = { front: 9, hit: [2, 27], reach: 26, shadow: [34, 7, 0], chips: ['#c8d0e0', '#6a7088'], cri: [-10, -40] };

  const droite = (kind) => kind === 'humain' || !!ACTORS[kind].recrue; // les gens et les recrues de la guilde regardent à droite ; les monstres, à gauche
  /* comment une recrue se déplace, lu dans ses propres gestes : elle vole, saute, rampe ou marche. L'assaut en dépend. */
  const ALLURES = new Map();
  function allureDe(kind, tenue) { let v = ALLURES.get(kind); if (v == null) { const C = ACTORS[kind].clips, y = (g, t) => C[g].pose(t, tenue).y || 0; v = !ACTORS[kind].recrue ? '' : y('repos', .25) < -1 ? 'vole' : y('course', .5) < -5 ? 'saute' : !y('course', .25) ? 'rampe' : 'pas'; ALLURES.set(kind, v); } return v; }

  /* la place que prend un corps, humain ou pas : largeur au sol, hauteur du sommet de la tête, allure ('' pour les humains). Pour les ombres, les bulles, les rangs */
  RIG.large = (a) => Math.max(14, a.kind === 'humain' ? 26 : a.fiche.shadow[0]) * ((a.tenue && a.tenue.k) || 1);
  RIG.haut = (a) => { const k = (a.tenue && a.tenue.k) || 1, l = a.tenue && a.tenue.allure; if (a.kind === 'humain') return (l && l.corps === 'nain' ? 44 : 53) * k; const m = a.frame.meta; if (m && m.head && (a.clip === 'repos' || !a.sommet)) a.sommet = Math.max(18, 9 * k - m.head[1]); return a.sommet || 44 * k; };
  RIG.allure = (a) => allureDe(a.kind, a.tenue);

  /* ---------- quelqu'un qui se bat : un Acteur dont les coups tombent à l'heure ---------- */
  const CHEMIN = new Map(); // avance du corps pendant un geste, calée sur son impact
  function chemin(kind, clip, C, famille) { if (droite(kind) && C.path) return C.path; const k = kind + clip + (famille || ''); let p = CHEMIN.get(k); if (!p) { const h = C.hit || .4; p = h < .3 ? [[0, 0], [h, 1, 'i2'], [h + .34, 1], [.96, 0], [1, 0]] : [[0, 0], [h * .62, -.09, 'o'], [h * .96, 1, 'i2'], [Math.min(.8, h + .24), 1.02], [.96, 0], [1, 0]]; CHEMIN.set(k, p); } return p; }
  class Combattant extends Acteur {
    constructor(kind, x, y, tenue) { super(kind, x, y, tenue); this.nuit = !!(tenue && tenue.ombre); if (this.nuit) this.flip = true; this.but = 0; this.tenir = 0; this.s = { t: 0, d: 0, x0: 0, y0: 0, x1: 0, y1: 0, h: 0 }; this.mortT = -1; this.vu = 1; this.retard = 1; this.place = x; this.allure = allureDe(kind, tenue); }
    get f() { return ACTORS[this.kind].fight || HUMAIN; }
    get k() { return (this.tenue && this.tenue.k) || 1; }
    a(g) { return !!this.geste(g); }
    get gens() { return droite(this.kind) && !this.nuit; } // il se bat comme quelqu'un : garde, coup1, genou ; les monstres ont leurs gestes à eux
    /* un monstre n'a pas les gestes d'un compagnon : son ombre attaque, trotte et rugit à la place */
    dit(g) { if (!this.nuit || CLIPS.clipOf(this.kind, g, this.tenue)) return g; return g === 'course' ? 'marche' : g === 'joie' ? 'rugit' : /^(coup\d|technique|role)$/.test(g) ? 'attaque' : g; }
    get trotte() { return this.clip === this.dit('course'); }
    geste(g) { return CLIPS.clipOf(this.kind, this.dit(g), this.tenue); } // le même geste change avec l'arme tenue : durée, impact, traînée
    get armeT() { return this.geste('coup1').hit * .64; } // en duel : l'arme levée, juste avant de partir
    play(g, o) { g = this.dit(g); this.but = 0; this.tenir = 0; return super.play(g, o); }
    /* le geste g, dont l'impact tombera à l'heure « quand » du combat */
    viser(g, quand, reach = 0, depart = 0) { const C = this.geste(g); if (!C) return false; this.path = chemin(this.kind, g, C, this.tenue && this.tenue.famille); this.play(g, { reach, t: depart }); this.but = quand; return true; }
    /* l'impact est là : on est sur l'image du coup, quoi qu'il arrive */
    impact() { if (this.but && this.t < this.C.hit) this.t = this.C.hit + .001; if (this.but) { this.but = 0; this.speed = 1; } }
    sauter(x, y, d, h) { const s = this.s; s.t = 0; s.d = d; s.x0 = this.x; s.y0 = this.y; s.x1 = x; s.y1 = y; s.h = h; }
    avancer(dt, reel, now) {
      if (this.but && dt > 0) { const h = this.C.hit || .4, r = this.but - now; if (this.t >= h) { this.but = 0; this.speed = 1; } else if (r < .012) { this.t = h; this.but = 0; this.speed = 1; } else this.speed = clamp((h - this.t) * this.dur / r, .2, 7); }
      this.update(dt); if (this.tenir && this.t > this.tenir) { this.t = this.tenir; }
      if (!dt) this.flash = Math.max(0, this.flash - reel * 7);
      const s = this.s; if (s.d) { s.t += dt; const u = Math.min(1, s.t / s.d); this.x = lerp(s.x0, s.x1, u); this.y = lerp(s.y0, s.y1, u) - s.h * 4 * u * (1 - u); if (u >= 1) s.d = 0; }
    }
    /* là où il reçoit les coups, là où finit son corps */
    get cx() { return this.sx + (droite(this.kind) ? 1 : -1) * (this.flip ? -1 : 1) * this.f.hit[0] * this.k; }
    get cy() { return this.y - this.f.hit[1] * this.k; }
    get bord() { return this.x - this.f.front * this.k; }
    /* à l'assaut, chacun quitte le sol à sa façon : qui vole plonge, qui saute bondit, qui rampe reste collé par terre */
    get hop() {
      const v = this.allure; if (!v || v === 'pas') return super.hop; if (v === 'rampe' || !this.reach || this.clip === 'repos') return 0;
      const h = (this.C && this.C.hit) || .4, a = clamp((this.t - h * .62) / (h * .34), 0, 1), r = clamp((this.t - .68) / .28, 0, 1), g = Math.min(1, this.reach / 44); return -(Math.sin(a * Math.PI) * (v === 'vole' ? 15 : 22) + Math.sin(r * Math.PI) * (v === 'vole' ? 7 : 12)) * g;
    }
    /* jusqu'où porte son coup : un bras et une lame ; pour les autres corps, l'endroit où est vraiment l'arme à l'impact */
    allonge(g) {
      if (this.nuit) return this.f.front * this.k * .9; const k = this.k, L = RIG.ficheArme(this.tenue).L || 20; if (this.kind === 'humain') return (17 + L * .8) * k;
      const C = this.geste(g), i = Math.min(C.n - 1, Math.floor((C.hit || .4) * C.n)), m = RIG.SYNC || CLIPS.has(this.kind, g, this.tenue, i) ? CLIPS.get(this.kind, g, this.tenue, i).meta : null, q = m && (m.hand || m.mouth); if (!q) return (12 + L * .7) * k;
      return Math.max(8, q[0] + (this.tenue.arme >= 0 ? Math.cos(m.wa || 0) * (m.len || L) * .8 : 5) * k);
    }
  }

  /* chemin de la lame pour chaque geste, échantillonné une fois : traînées et lueurs n'ont plus rien à calculer */
  const LAMES = new Map(), NL = 48;
  /* pour un corps qui n'est pas humain, le chemin se lit dans ses images (main, angle, longueur) ; null tant qu'elles ne sont pas toutes peintes */
  function lameAutre(a) {
    const n = a.C.n, k = a.k, nu = !(a.tenue.arme >= 0), M = [], l = []; for (let i = 0; i < n; i++) { if (!RIG.SYNC && !CLIPS.has(a.kind, a.clip, a.tenue, i)) return null; M.push(CLIPS.get(a.kind, a.clip, a.tenue, i).meta || {}); }
    for (let i = 0; i <= NL; i++) { const u = i / NL * (n - 1), j = Math.min(n - 2, u | 0), v = u - j, A = M[j], B = M[j + 1], p = A.hand || A.mouth || A.chest || [0, -20], q = B.hand || B.mouth || B.chest || p, x = lerp(p[0], q[0], v), y = lerp(p[1], q[1], v), w = lerp(A.wa || 0, B.wa || 0, v), L = (A.len || 12) * k, c = Math.cos(w), t = Math.sin(w); l.push(nu ? [x + 4 * k, y - 6 * k, x + 4 * k, y + 5 * k] : [x + c * L * .3, y + t * L * .3, x + c * L, y + t * L]); }
    return l;
  }
  function lameDe(a, seconde) { const k = (seconde ? '2' : '') + a.kind + a.clip + '|' + CLIPS.gk(a.tenue); let l = LAMES.get(k); if (!l) { if (a.kind !== 'humain') { l = lameAutre(a); if (!l) return null; } else { l = []; for (let i = 0; i <= NL; i++) l.push(CLIPS.bladeAt(a.clip, i / NL, a.tenue, seconde).map((v) => v * a.k)); } if (LAMES.size > 90) LAMES.clear(); LAMES.set(k, l); } return l; }
  /* quand la traînée paraît : le geste le dit, sinon elle suit l'impact */
  const sillage = (a) => { const C = a.C; return a.nuit ? null : !C || a.kind === 'humain' ? C && C.trail : !C.hit || C.loop ? null : a.clip === 'technique' || a.clip === 'role' ? [C.hit - .02, C.hit + .14] : [C.hit * .68, C.hit + .1]; };
  const OMBRES = new Map(); function ombre(w, h) { const k = w * 100 + h; let c = OMBRES.get(k); if (!c) OMBRES.set(k, (c = toCanvas(RIG.DECOR.blobShadow(w, h)))); return c; }
  const TR = Array.from({ length: 15 }, () => [0, 0, 0, 0]);

  SCENES.aventure = class extends Scene {
    entrer() {
      this.A = this.B = null; this.cleA = this.cleB = ''; this.c = this.cE = this.boss = null; this.big = false; this.ennemis = []; this.amis = []; this.morts = []; this.noir = 0; this.sombre = 0; this.rouge = 0; this.air = new RIG.Air(); this.rangs = []; this.recul = 0; this.L = []; this.LP = []; this.o = {}; this.lh = { x: 0, y: 0, z: 12, r: 24, c: null, i: 0 }; this.lf = { x: 0, y: 0, z: 11, r: 30, c: null, i: 1, gain: .16 }; this.li = { x: 0, y: 0, z: 14, r: 40, c: [255, 150, 60], i: 0 };
      this.doigt = 0; this.combo = 0; this.img = 0; this.dernier = 0; this.bouclier = 0; this.ombreB = 0; this.fant = []; this.fl = { a: 0, col: '#fff', x: 0, y: 0, l: 0 }; this.pos = []; this.nn = 0; this.lignes = 0; this.focus = 0;
      this.heros = new Combattant('humain', 46, 0, RIG.tenueIlan(this.s)); this.gk = CLIPS.gk(this.heros.tenue); this.taille();
    }
    get pret() { return !!this.A; }
    /* en boss : tout ce qu'il faut pour l'entrée est-il peint ? (l'interface retient le combat jusque-là) */
    get prete() { const b = this.boss, g = b && (b.a('marche') ? 'marche' : 'course'); return !!(this.A && this.B && this.big && b && CLIPS.ready(b.kind, g, b.tenue) && CLIPS.ready(b.kind, 'repos', b.tenue)); }
    get GY() { return this.H - 20; }
    get metal() { return Math.max(0, this.heros.tenue.arme); }
    get cols() { return TRAIL[this.metal]; }
    get now() { return root.Jeu.combat.instant(this.s); }
    get HX() { return this.c && this.c.mode === 'duel' ? Math.round(this.W * .27) : Math.round(this.big ? clamp((this.recul || 0) + 6, this.W * .19, this.W * .23) : clamp((this.recul || 0) + 16, this.W * .235 + this.amis.length * 6, this.W * .42)); }
    genre(k, boss) { return ACTORS[k] ? k : boss ? 'balafre' : 'loup'; } // un monstre pas encore dessiné est remplacé

    /* ---------- le lieu ---------- */
    taille() {
      const { W, H } = this; this.decor(); this.heros.y = this.GY; for (const a of [...this.amis, ...this.ennemis, ...this.morts]) a.y = this.GY - (a.fond || 0); if (this.boss) { this.boss.y = this.GY; this.boss.x = this.boss.place = this.BX; } this.heros.x = this.HX;
      const s = { w: W, h: H, px: new Uint32Array(W * H) }; // le bord de l'écran qui rougit, en trame
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const d = Math.max(Math.abs(x + .5 - W / 2) / (W / 2) - .8, Math.abs(y + .5 - H / 2) / (H / 2) - .84, 0) / .2, q = Math.floor(d * 4 + RIG.bayer(x, y)) / 4; if (q > 0) s.px[y * W + x] = ((Math.min(220, q * 210) << 24) | 0x2a14b0) >>> 0; } this.bord = toCanvas(s);
    }
    get BX() { return this.c && this.c.mode === 'duel' ? this.W - Math.round(this.W * .3) : this.W - 58; }
    decor() {
      const c = this.s._c || { zone: this.s.chasse.zone }, z = root.Jeu.zone(c.decor == null ? c.zone : c.decor), t = z.theme || z.id, nom = ZONES[t] ? t : 'bois', { W, H } = this, cle = [nom, W, H].join(); this.iz = c.zone;
      if (cle !== this.cleA) { this.cleA = cle; this.cleB = ''; this.B = null; RIG.monde(W, H, nom, 'calme', (m) => { if (this.cleA !== cle) return; if (this.A && this.nomA !== nom) this.veil = 1; this.A = m; this.nomA = nom; }); }
      if ((this.big || (this.s.chasse.sommet[c.zone] || 0) >= 10) && this.cleB !== cle) { // la porte est ouverte : son décor est peint d'avance
        this.cleB = cle; RIG.monde(W, H, nom, 'boss', (m) => { if (this.cleA !== cle) return; this.B = m; if (this.acte === 9 && this.big) this.veil = .7; }); }
    }
    get monde() { return (this.ombreB && this.B) || this.A; }

    /* ---------- mise en place ---------- */
    monter(c) { // le moteur a commencé un autre combat
      const h = this.heros, premier = !this.c, big = c.mode !== 'chasse', avant = this.big; this.c = c; this.cE = null; this.big = big; this.ch = null; this.iF = this.iI = 0; this.fini = 0; this.lames = null; this.ombreB = 0; this.apres = 0; this.repli = 0; this.fant.length = 0; this.cri = 0; this.acte = 0; this.sombre = 0; this.lignes = 0;
      if (!premier) { this.veil = 1; this.morts.length = 0; this.fx.p.length = 0; this.fx.n.length = 0; } this.boss = null; this.ennemis = []; this.amis = []; this.rassembler(c, true);
      this.decor(); h.flip = false; h.hidden = false; h.s.d = 0; h.play('repos'); h.y = this.GY; h.x = premier || big ? this.HX : -22; for (const a of this.amis) a.x = this.placeAmi(a.i);
      h.prepare(['repos', 'course', 'coup1', 'coup2', 'coup3', 'touche']); if (big) h.prepare(['garde', 'parade', 'technique', 'genou', 'joie', 'marche']); else for (const k of root.Jeu.zone(c.zone).mobs) new Combattant(this.genre(k), 0, 0).prepare(['course', 'repos', 'attaque', 'touche', 'mort']);
      if (!big && (this.s.chasse.sommet[c.zone] || 0) >= 10) new Combattant(this.genre(root.Jeu.zone(c.zone).boss, true), 0, 0).prepare(['marche', 'rugit', 'repos']);
      if (big) { const duel = c.mode === 'duel', l = duel && c.rival.legende, b = (this.boss = new Combattant(l ? RIG.genreMembre(c.boss.id) : duel ? 'humain' : this.genre(c.boss.id, true), this.BX, this.GY, l ? RIG.tenueLegende(this.s, c.boss.id) : duel ? RIG.tenue(c.boss.id) : null)); b.flip = duel; b.boss = true; b.hidden = c.phase === 'entree'; b.place = this.BX; b.prepare(duel ? ['course', 'marche', 'repos', 'garde', 'coup1', 'coup2', 'touche', 'technique', 'genou'] : ['marche', 'rugit', 'repos', 'leve', 'tenu', 'frappe', 'frappe2', 'attaque', 'touche', 'rompt', 'aterre', 'releve', 'mort']); }
    }
    placeAmi(i) { return this.HX - (this.rangs[i] || 0); }
    /* derrière Ilan, l'un après l'autre : le plus petit devant, tout près de lui, le plus gros au fond ; un corps large prend sa place */
    ranger() {
      const large = (a) => Math.max(13, a.f.shadow[0] * a.k * .42), l = this.amis.map((a, i) => ({ a, v: large(a), i })).sort((p, q) => (Math.abs(p.v - q.v) > 2 ? p.v - q.v : p.i - q.i)), n = l.length > 2 ? .72 : .86; let d = 7;
      l.forEach((e, i) => { d += i ? (l[i - 1].v + e.v) * n : e.v; this.rangs[i] = d * (this.big ? .82 : 1); e.a.i = i; e.a.fond = [0, 5, 9, 13][i]; e.a.y = this.GY - e.a.fond; }); this.recul = l.length ? this.rangs[l.length - 1] : 0; this.amis = l.map((e) => e.a).reverse(); // du fond vers l'avant : l'ordre du dessin
    }
    /* ceux qui se battent avec Ilan, chacun avec son corps à lui ; en cours de combat, un nouveau venu arrive en courant, celui qui part laisse un nuage */
    rassembler(c, tous) {
      const avant = this.amis; this.cA = c.amis; this.amis = c.amis.slice(0, 4).map((a, i) => {
        let x = avant.find((q) => q.id === a.id); if (!x) { x = new Combattant(RIG.genreMembre(a.id), -34, 0, RIG.tenueAmi(this.s, a.id)); x.id = a.id; x.ph = i; x.gk = CLIPS.gk(x.tenue); x.prepare(['repos', 'course', 'coup1', 'coup2']); if (this.big) x.prepare(['joie', x.a('role') ? 'role' : 'technique']); }
        return x; }); this.ranger();
      for (const x of avant) if (!this.amis.includes(x)) { this.poussiere(x.x, 12, { w: 12, r: 1.3 }); this.oublier(x, x.gk); } if (!tous) for (const a of this.amis) if (!avant.includes(a)) a.play('course');
    }
    oublier(a, gk) { const v = a.kind + '|' + gk; for (const q of [...CLIPS.STORE.keys()]) if (q.endsWith(v)) CLIPS.STORE.delete(q); RIG.drop((q) => q === v); } // les images d'une tenue qu'il ne porte plus
    vague(c) { // une nouvelle vague arrive en courant
      for (const a of this.ennemis) if (!a.hidden && a.mortT >= 0) this.morts.push(a); this.cE = c.e; if (this.big) { this.boss.m = c.e[0]; this.boss.i = 0; return; }
      const n = c.e.length; this.ennemis = c.e.map((m, i) => { const g = this.genre(m.k), a = new Combattant(g, this.W + 40 + i * 34, this.GY, m.elite ? { k: 1.25 } : null); a.m = m; a.i = i; a.fond = n > 1 && i % 2 ? 5 : 0; a.y -= a.fond; a.vu = a.retard = m.pv / m.max; a.sort = c.phase === 'marche' && !m.elite && (i + c.vague) % 2 === 1 && a.a('apparait'); if (a.sort) { a.hidden = true; a.prepare(['apparait']); } else if (c.phase === 'marche') a.play('course'); else { a.x = this.poste(i, n, a); a.play('repos'); } a.t = rnd(.9); a.prepare(['course', 'repos', 'attaque', 'touche', 'mort']); return a; });
    }
    poste(r, n, a) { const W = this.W, x = n === 1 ? .735 : n === 2 ? [.655, .88][r] : [.62, .79, .955][Math.min(2, r)]; return Math.max(Math.round(W * x), this.HX + 38 + a.f.front * a.k) + (a.m.elite ? 6 : 0); }
    get duree() { return this.c.t - Math.max(0, this.now - this.c.horloge); } // ce qui reste de la phase, au plus fin

    /* ---------- le temps ---------- */
    avancer(dt, reel) {
      const s = this.s, c = root.Jeu.combat.etat(s), h = this.heros; this.img++; if (this.img % 12 === 1) this.habits(); if (!c) { h.avancer(dt, reel, 0); return; }
      if (c !== this.c) this.monter(c); if (c.amis !== this.cA) this.rassembler(c); if (c.e !== this.cE) this.vague(c); this.decor(); const now = this.now, t = this.duree; let dc = 0;
      if (c.phase === 'marche') { // Ilan repart, le lieu défile, les suivants arrivent
        const v = 96 * clamp(Math.min((1.12 - t) / .14, (t - .04) / .26), 0, 1); dc = v * dt; if (t > .16) { if (h.clip !== 'course' && !(h.clip.startsWith('coup') && h.t < .7)) h.play('course'); } else if (h.clip === 'course') h.play('repos');
        h.x += (this.HX + (t > .3 ? 7 : 0) - h.x) * fonte(dt * 5); if (h.clip === 'course' && this.img % 9 === 0) this.poussiere(h.x - 6, 2);
        const n = this.ennemis.length; for (const a of this.ennemis) { const x1 = this.poste(a.i, n, a); if (a.sort) { if (a.hidden && t < .5 - a.i * .06) { a.hidden = false; a.x = x1 + 24; a.play('apparait'); this.poussiere(a.x, 10, { w: 14 }); this.secouer(1.5); } else a.x -= dc; continue; } const u = clamp((1.02 - t + .02) / (.82 + a.i * .09), 0, 1); a.x = lerp(this.W + 40 + a.i * 34, x1, 1 - (1 - u) ** 1.7); if (u >= 1 && a.clip === 'course') { a.play('repos'); this.poussiere(a.x - 6, 4); } else if (a.clip === 'course' && (this.img + a.i * 3) % 8 === 0) this.poussiere(a.x + 10, 1); }
      } else if (c.phase !== 'repli' && c.phase !== 'fini') {
        if (h.clip === 'course') h.play('repos'); if (!h.s.d && !this.lames) h.x += (this.HX - h.x) * fonte(dt * 7);
        if (!this.big) { let r = 0, n = 0; for (const a of this.ennemis) if (a.mortT < 0) n++; for (const a of this.ennemis) if (a.mortT < 0) { if (a.hidden) { a.hidden = false; a.x = this.poste(r, n, a); } if (a.clip === 'course') a.play('repos'); const x = this.poste(Math.min(r, n - 1), n, a); r++; a.x += (x - a.x) * fonte(dt * 4); } }
      }
      if (dc) { this.cam += dc; for (const a of this.morts) a.x -= dc; for (const q of this.fx.p) if (!q.to || !(q.t > q.delay)) { q.x -= dc; } }
      if (c.phase === 'repli') this.reculer(dt, t); if (this.big) this.grand(c, dt, reel, now, t);
      const fuit = c.phase === 'fini' && this.fini && this.fuite; for (const a of this.amis) { if (fuit) { a.flip = !a.nuit; if (!a.trotte) a.play('course'); } else if (c.phase === 'marche' && t > .16) { if (!a.trotte) a.play('course', { t: a.i * .3 }); } else if (a.trotte && c.phase !== 'repli' && a.x > this.placeAmi(a.i) - 9) a.play('repos'); a.x += (this.placeAmi(a.i) - (this.repli ? 30 : fuit ? 110 : 0) - a.x) * fonte(dt * 4); a.avancer(dt, reel, now); if (a.allure === 'rampe' && a.reach > 14 && a.but && this.img % 3 === 0) this.poussiere(a.sx - 10, 1); }
      if (this.tiree) this.hisser(reel); for (const a of this.amis) if (a.nuit) { const l = this.tiree, la = !!l && l.ok && a.id === 'ombre:' + l.k; if (a.hidden && !la) a.x = Math.round(this.W * .52); a.hidden = la; this.brume(a, dt); } // celle qui vient de se relever rejoint sa place en courant
      h.avancer(dt, reel, now); if (this.boss) this.boss.avancer(dt, reel, now);
      for (const a of this.ennemis) this.vivre(a, dt, reel, now); let w = 0; for (const a of this.morts) { this.vivre(a, dt, reel, now); if (!a.hidden) this.morts[w++] = a; } this.morts.length = w;
      this.bouclier = Math.max(0, c.h.bouclier || 0); this.rouge = Math.max(0, this.rouge - reel * 1.7); this.sombre += ((this.repli ? .5 : 0) - this.sombre) * fonte(reel * 3); if (this.lignes > 0) this.lignes -= reel; this.fl.a = Math.max(0, this.fl.a - reel * 4.5); this.focus += ((this.ch || this.lames ? 1 : 0) - this.focus) * fonte(reel * 6); if (dt < reel) for (const q of this.fx.n) if (!(q.wait > 0)) q.t += reel - (dt || reel * .25); // les chiffres vivent en temps réel
     
      const M = this.monde.M; this.air.regler(M, this.W, this.H); this.air.bouger(dt, dc); for (const f of this.fant) f.t += reel; while (this.fant.length && this.fant[0].t > .2) this.fant.shift();
      if (this.apres > 0 && (this.apres -= dt) <= 0) h.sauter(this.lames ? this.HR : this.HX, this.GY, .2, 9);
    }
    /* une ombre fume un peu, tout le temps */
    brume(a, dt) { if (a.hidden || this.calme || Math.random() > dt * 9) return; const q = a.frame; if (q.w) this.fx.flamme(a.sx + rnd(-.32, .32) * q.w, a.y - rnd(.15, .9) * q.h, { cols: NUIT, vy: rnd(-26, -10), life: rnd(.3, .6), r: rnd(1.2, 2.6) }); }
    /* relever une ombre : le sol devient noir, elle monte en frémissant ; réussi, elle se redresse et passe de notre côté ; raté, elle retombe */
    sur_ombre_levee(e) { this.surgir(e, 1); }
    sur_ombre_rate(e) { this.surgir(e, 0); }
    surgir(e, ok) {
      if (this.big) return; const k = this.genre(e.k, !!root.DATA.boss[e.k]), a = new Combattant(k, Math.round(this.W * .52), this.GY, RIG.tenueNuit(e.k)); a.flip = false; a.prepare(['repos', a.dit('joie'), 'attaque', a.dit('course')]);
      this.tiree = { a, k: e.k, t: 0, ok, h: Math.max(24, this.hauteur(a)), grand: !!root.DATA.boss[e.k], cri: 0 }; this.poussiere(a.x, 14, { w: 22, r: 1.4 }); this.fx.ring(a.x, this.GY, 40, NUIT, { sq: .22, life: .55 }); this.fx.fissure(a.x + 4, this.GY, 34, NUIT, { life: 1.4 }); this.fx.fissure(a.x - 4, this.GY, -34, NUIT, { life: 1.4 }); if (e.neuve || root.DATA.boss[e.k]) this.choc(.5, '#4a5cf0', a.x, this.GY - 20, 16);
    }
    hisser(dt) {
      const l = this.tiree, a = l.a, t = (l.t += dt), M = l.grand ? 1.15 : .8; let u; if (l.ok) u = clamp(t / M, 0, 1) ** .8; else u = t < .5 ? Math.sin(t / .5 * 1.57) * .42 : .42 * (1 - clamp((t - .62) / .35, 0, 1) ** 2);
      l.sous = Math.round(l.h * (1 - u)); a.y = this.GY + l.sous; a.x = Math.round(this.W * .52) + (u < 1 && !this.calme ? (Math.floor(t * 30) & 1) : 0); a.avancer(dt, dt, 0); this.lueur(a.x, this.GY - 12, '#5a78ff', l.ok ? 1.5 : .8, 54, .12);
      if (u < 1 || t < M + .3) for (let i = 0; i < (this.calme ? 1 : 3); i++) this.fx.flamme(a.x + rnd(-24, 24), this.GY - rnd(2, 6 + (l.h - l.sous) * .9), { cols: NUIT, vy: rnd(-80, -26), life: rnd(.3, .7), r: rnd(1.6, 3.8) });
      if (l.ok && u >= 1 && !l.cri) { l.cri = 1; if (a.a('joie')) a.play('joie', { fin: () => a.play('repos') }); else a.play('attaque', { fin: () => a.play('repos') }); this.secouer(l.grand ? 6 : 3); this.fx.ring(a.x, this.GY - l.h * .5, l.grand ? 72 : 44, NUIT, { life: .5 }); this.fx.sparks(a.x, this.GY - 8, 18, NUIT, { v1: 150, floor: this.GY }); }
      if (l.ok && t > M + 1.1) { a.flip = true; if (!this.amis.some((x) => x.id === 'ombre:' + l.k)) a.dissolve = clamp((t - M - 1.1) / .5, 0, 1); } if (t > (l.ok ? M + (a.dissolve ? 1.6 : 1.15) : 1.1)) this.tiree = null;
    }
    /* un monstre : ses maux, sa barre, sa fin */
    vivre(a, dt, reel, now) {
      if (a.hidden) return; a.avancer(dt, reel, now); const m = a.m; a.vu = Math.max(0, m.pv / m.max); a.retard += (a.vu - a.retard) * fonte(reel * 5); this.maux(a, m, dt);
      if (a.mortT >= 0) { a.mortT += dt; const u = (a.mortT - .26) / .62; if (u > 0) { a.dissolve = Math.min(1, u); this.cendres(a, u, a.m.elite ? 4 : 2); } if (u >= 1) a.hidden = true; }
    }
    maux(a, m, dt) { // saignement, brûlure : on voit qu'il souffre entre deux coups
      if (m.pv <= 0 || !dt) return; if (m.saigneT > 0 && Math.random() < dt * 9) this.fx.gouttes(a.cx + rnd(-7, 7), a.cy + rnd(-6, 6), 1, SANG, this.GY + 1);
      if (m.feuT > 0 && Math.random() < dt * 34) this.fx.flamme(a.cx + rnd(-10, 14) * a.k, a.cy + rnd(-12, 14)); if (m.elite && Math.random() < dt * 7) this.fx.ember(a.sx + rnd(-16, 20), this.GY - rnd(30));
    }
    cendres(a, u, n) { const q = a.frame; if (!q.w) return; for (let i = 0; i < n * 8; i++) { const x = (Math.random() * q.w) | 0, y = (Math.random() * q.h) | 0; if (!q.mat[y * q.w + x]) continue; const v = RIG.hash2(x * 3 + 7, y * 5 + 3) * .55 + (1 - y / q.h) * .45; if (Math.abs(v - u * 1.12) < .1) { this.fx.ember(a.sx - q.ax + x, a.y - q.ay + y, { big: Math.random() < .3 }); if (--n <= 0) break; } } }
    poussiere(x, n, o) { this.fx.dust(x, this.GY + 1, n, this.monde.M.dust, o); }
    habits() { // il porte autre chose : ça se voit tout de suite
      for (const a of this.amis) { const n = RIG.tenueAmi(this.s, a.id), v = CLIPS.gk(n); if (v === a.gk) continue; const u = a.gk; a.tenue = n; a.last = null; a.haut = 0; a.gk = v; a.prepare(['repos', 'course', 'coup1', 'coup2']); this.oublier(a, u); const C = TRAIL[Math.max(0, n.arme)]; this.fx.star(a.sx, a.cy, 16, C, { life: .2 }); this.fx.sparks(a.sx, a.cy, 9, C, { v1: 90 }); }
      const h = this.heros, t = RIG.tenueIlan(this.s), k = CLIPS.gk(t); if (k === this.gk) return; const vieux = this.gk; h.tenue = t; h.last = null; this.gk = k; h.prepare(['repos', 'course', 'coup1', 'coup2', 'coup3', 'touche', 'garde', 'parade', 'technique']); this.oublier(h, vieux);
      this.fx.star(h.sx, h.y - 28, 22, this.cols, { life: .22 }); this.fx.ring(h.sx, h.y - 26, 34, this.cols, { life: .4 }); this.fx.sparks(h.sx, h.y - 28, 16, this.cols, { v1: 120 }); this.lueur(h.sx, h.y - 28, this.cols[1], 1.4, 44, .35);
    }
    reculer(dt, t) { // il recule en boitillant
      const h = this.heros; if (!this.repli) { this.repli = 1; h.flip = true; if (h.a('marche')) h.play('marche'); else h.play('course', { speed: .5 }); } const pas = Math.sin((1.8 - t) * 8.4); h.x -= dt * (9 + Math.max(0, pas) * 34); h.y = this.GY + (pas < -.4 ? 1 : 0); if (this.img % 16 === 0) this.poussiere(h.x + 4, 1); if (t < .28) this.veil = Math.max(this.veil, 1 - t / .28);
    }

    /* ---------- boss et duels ---------- */
    grand(c, dt, reel, now, t) {
      const b = this.boss, h = this.heros;
      if (c.phase === 'entree') return this.entree(c, 2.4 - t, dt);
      if (b.hidden) { b.hidden = false; b.x = b.place; } if (this.acte !== 9 && c.phase === 'combat') { this.acte = 9; this.ombreB = 1; if (h.clip === 'garde') h.play('repos'); b.x = b.place; }
      this.noir = Math.max(0, this.noir - reel * 2.5); if (c.phase === 'fini') return this.fin(c, dt, t); if (c.phase !== 'combat') return;
      if (b.clip === 'marche' || (b.clip === 'course')) b.play('repos'); this.maux(b, c.e[0], dt); if (c.boss.rage > 0 && Math.random() < dt * 14) this.fx.ember(b.sx + rnd(-46, 40), this.GY - rnd(70), { big: true });
      if (!b.gens && b.clip === 'repos' && Math.random() < dt * 6) { const m = b.point('mouth'); this.fx.add({ k: 'dust', x: m[0] - 2, y: m[1] + 2, vx: rnd(-26, -12), vy: rnd(-12, -4), d: 1, life: rnd(.4, .9), r: rnd(.8, 1.7), s: rnd(99), cols: this.monde.M.dust }); } // souffle
      const l = c.boss.lames; if (l !== this.lames) { this.lames = l; this.pos.length = 0; if (!l) { h.sauter(this.HX, this.GY, .3, 14); this.apres = 0; } }
      const ch = c.boss.charge; if (ch !== this.ch) { this.ch = ch; this.iF = this.iI = 0; if (ch) this.lever(ch, now); } if (ch) this.charge(ch, now);
    }
    /* il annonce : silhouette dressée, tenue jusqu'à l'instant de frapper */
    frappeDe(i) { const b = this.boss; return b.gens ? (i % 2 ? 'coup2' : 'coup1') : i % 2 && b.a('frappe2') ? 'frappe2' : b.a('frappe') ? 'frappe' : 'attaque'; }
    avance(i) { const b = this.boss, C = b.geste(this.frappeDe(i)); return C ? (C.hit - (b.gens ? b.armeT : 0)) * C.n / C.fps : .12; } // temps entre le départ du coup et son impact
    get elanBoss() { const b = this.boss, d = b.bord - (this.heros.x + 14); return b.gens ? -Math.max(4, b.x - this.heros.x - Math.max(30, b.f.front * b.k + 16)) : -clamp(Math.max(d, b.x - this.heros.x - b.f.reach), 4, 70); }
    lever(ch, now) {
      const b = this.boss, r = ch.temps[0].a - this.avance(0) - now; if (b.gens) { const C = b.geste('coup1'); b.play('coup1', { speed: b.armeT * C.n / C.fps / Math.max(.12, Math.min(.45, r * .5)) }); b.tenir = b.armeT; } else if (b.a('leve')) { const C = CLIPS.clipOf(b.kind, 'leve'), d = C.n / C.fps; b.play('leve', { speed: Math.max(1, d / Math.max(.2, r * .7)) }); }
      this.lueur(b.point('eye')[0], b.point('eye')[1], '#ff5040', 1.2, 40, .5); this.fx.ring(this.PX, this.PY, 30, ANNEAU.cible, { life: .3 });
    }
    get PX() { return this.HX + 11; } get PY() { return this.GY - 30; } // là où l'anneau se referme : l'arme d'Ilan
    charge(ch, now) {
      const b = this.boss, T = ch.temps, i = this.iF;
      if (i < T.length && now >= T[i].a - this.avance(i)) { this.iF++; const g = this.frappeDe(i);
        if (T[i].genre === 'feinte') { if (b.gens) { b.play('coup1', { t: b.armeT * .8, speed: .7 }); b.tenir = b.armeT * 1.2; } else if (b.a('leve')) b.play('leve', { t: .55 }); b.ko = -14; } // il fait semblant
        else if (b.a(g)) b.viser(g, T[i].a, this.elanBoss, b.gens ? b.armeT : 0); }
      const j = this.iI; if (j < T.length && now >= T[j].a) { this.iI++; this.fracas(T[j], b); }
    }
    /* sa frappe s'écrase, à l'instant exact où l'anneau touche sa cible */
    fracas(x, b) {
      b.impact(); const X = this.PX + 6, l = x.genre === 'lourd'; if (x.genre === 'feinte') { if (x.note !== -1) this.fx.verre(this.PX, this.PY, 9, ANNEAU.feinte, { r: 25, v1: 60, gros: 3, floor: this.GY }); return; }
      if (x.note > 0) return; this.poussiere(X, l ? 22 : 13, { w: l ? 24 : 15, s: l ? 2.4 : 1.8, r: l ? 1.6 : 1.2 }); this.fx.ring(X, this.GY + 1, l ? 62 : 42, x.genre === 'sombre' ? NOIR : BLESSE, { sq: .2, life: .4 }); if (l) this.fx.fissure(X + 24, this.GY, -58, this.monde.M.dust.concat(['#ffb060', '#6a3020']).reverse()); this.secouer(l ? 7 : 4); if (x.note === null) this.arret(.07);
    }
    entree(c, u, dt) { // le noir, les yeux, il entre, il rugit
      const b = this.boss, h = this.heros, duel = c.mode === 'duel', W = this.W; b.hidden = u < .42; this.lignes = .2;
      if (u < .3) this.noir = Math.min(1, u / .24); else { if (!this.ombreB) this.ombreB = 1; this.noir = u < 1.2 ? 1 - .32 * (u - .3) / .9 : Math.max(0, .68 - (u - 1.2) * 1.5); }
      if (!this.B && u < 1.5) this.noir = Math.max(this.noir, .92); const pas = Math.floor(u / .3); // le décor sèche encore : on reste dans le noir
      if (pas !== this.acte && u < 1.3 && !duel) { this.acte = pas; this.secouer(1.6 + pas * .7); this.poussiere(rnd(W), 3, { w: 40 }); if (!b.hidden) this.poussiere(b.x - 20, 8, { w: 16, r: 1.3 }); } if (pas === 1 && h.clip === 'repos' && !duel) h.play('garde');
      if (u >= .42 && u < 1.3) { const g = b.a('marche') ? 'marche' : b.a('course') ? 'course' : 'repos'; if (b.clip !== g) b.play(g, { speed: 1.5 }); b.x = lerp(W + (duel ? 24 : 46), b.place, 1 - (1 - (u - .42) / .88) ** 1.6); }
      else if (u >= 1.3 && !this.cri) { b.x = b.place; this.cri = 1; const quand = c.horloge + this.duree - .62 + (this.now - c.horloge); if (duel) { b.play('garde'); h.play('garde'); } else if (b.a('rugit')) { if (b.C && CLIPS.clipOf(b.kind, 'rugit').hit) b.viser('rugit', quand); else b.play('rugit', { speed: 1.5 }); } else b.play('repos'); }
      if (u >= 1.78 && this.cri === 1) { this.cri = 2; if (duel) { for (const [a, C] of [[h, this.cols], [b, TRAIL[Math.max(0, b.tenue.arme)]]]) { const x = a.sx + (a.flip ? -12 : 12); this.fx.star(x, a.y - 40, 15, C, { life: .24 }); this.lueur(x, a.y - 40, C[1], 1.4, 44, .3); this.poussiere(a.sx, 7, { w: 10 }); } this.secouer(2.5); }
        else { const m = b.f.cri || [-b.f.front, -66], x = b.sx + m[0], y = b.y + m[1]; this.secouer(8); this.eclair(.45, '#ffd8c0'); for (let i = 0; i < 6; i++) this.fx.ring(x + 8, y, 92 + (i % 3) * 14, ['#fff0dc', '#ffb088', '#d0505a', '#6a2448'], { life: .55, wait: i * .1, arc: .95 + (i % 2) * .12, dir: Math.PI * .97, th: .06 }); this.poussiere(x - 20, 18, { w: 40, s: 2.2, r: 1.5, vx: -60 }); this.lueur(x, y, '#ff9070', 1, 60, .5); h.sauter(this.HX - 7, this.GY, .24, 3); h.play('garde'); } }
      if (this.cri === 2 && u < 2.3 && !duel) { this.secouer(3); const m = b.f.cri || [-b.f.front, -66]; this.fx.add({ k: 'spark', x: b.sx + m[0], y: b.y + m[1] + rnd(-5, 5), vx: rnd(-240, -120), vy: rnd(-50, 60), life: .34, cols: ['#ffe0c8', '#c07070', '#5a2a48'] }); if (dt) this.poussiere(this.HX - 8, 1, { vx: -50 }); }
    }
    fin(c, dt, t) { // victoire ou défaite
      const b = this.boss, h = this.heros, gagne = c.issue === 'victoire', duel = c.mode === 'duel', u = (duel && gagne ? 1.6 : gagne ? 2.6 : 2) - t;
      if (gagne) {
        if (!this.fini) { this.fini = 1; this.lames = this.ch = null; this.apres = .3; }
        if (this.fini === 1 && u > (duel ? .7 : 1.3)) { this.fini = 2; if (h.a('joie')) h.play('joie'); for (const a of this.amis) if (a.a('joie')) a.play('joie', { t: a.C && a.C.loop ? a.i * .28 : 0 }); if (!duel) { this.pluie(b, c); this.secouer(5); this.poussiere(b.x, 22, { w: 50, s: 2, r: 1.6 }); } }
        if (!duel && u > 1.4) { const v = clamp((u - 1.4) / .9, 0, 1); b.dissolve = v; if (dt) this.cendres(b, v, 5); if (v >= 1) b.hidden = true; }
        if (t < .3) this.veil = Math.max(this.veil, 1 - t / .3); return;
      }
      if (!this.fini) { this.fini = 1; if (this.fuite) { h.flip = true; h.play('course'); } else if (h.a('genou')) h.play('genou'); else h.play('touche'); }
      if (this.fuite) h.x -= dt * 70; else if (u > .75 && !duel) { if (this.fini === 1) { this.fini = 2; b.flip = true; b.play(b.a('marche') ? 'marche' : 'repos'); } if (b.x < this.W + 70) b.x += dt * 30; if (b.x < this.W + 40 && this.img % 30 === 0) { this.secouer(1.5); this.poussiere(b.x, 4, { w: 14 }); } } else if (u > .75 && this.fini === 1) { this.fini = 2; b.play(b.a('joie') ? 'joie' : 'repos'); }
      this.sombre += (.55 - this.sombre) * fonte(dt * 6); if (t < .4) this.veil = Math.max(this.veil, 1 - t / .4);
    }
    pluie(b, c) { // la récompense retombe de partout
      const z = Math.min(6, c.zone), l = []; for (let i = 0; i < 16; i++) l.push(LOOT.or); for (let i = 0; i < 6; i++) l.push(LOOT['c' + z]); l.push(LOOT.noyau, LOOT.noyau);
      l.forEach((q, i) => this.tomber(b.x - 14 + rnd(-30, 34), this.GY - 34 - rnd(30), q, { vx: rnd(-105, 30), vy: rnd(-230, -110), delay: .55 + i * .018, wait: i * .008 }));
    }
    tomber(x, y, spr, o) { this.fx.loot(x, y, spr, Object.assign({ floor: this.GY - 2 + rnd(5), delay: .42 + rnd(.12), to: () => [this.heros.sx, this.heros.y - 24], got: (q) => this.fx.sparks(q.x, q.y, 4, OR, { v1: 60, g: 60 }) }, o)); }

    /* ---------- ce que raconte le moteur ---------- */
    evenement(e) {
      const c = this.s._c; if (!this.A || !c) return; if (c !== this.c) this.monter(c); if (c.e !== this.cE) this.vague(c); const f = this['sur_' + e.type.replace(':', '_')]; if (f) f.call(this, e);
    }
    ennemi(i) { return this.big ? this.boss : this.ennemis[i]; }
    ami(id) { return this.amis.find((a) => a.id === id); }
    devantE() { for (const a of this.ennemis) if (a.mortT < 0) return a; return this.boss || this.ennemis[0]; }
    portee(a, but, g = 'coup1') { return Math.max(5, but.bord - a.x - a.allonge(g)); }
    sur_elan(e) {
      const quand = this.now + Math.max(.02, Math.ceil(e.dans / .05 - 1e-6) * .05 - (this.s._reste || 0)), h = this.heros;
      if (e.qui === 'heros') {
        const b = this.devantE(); if (!b || h.s.d) return; this.combo++; const g = 'coup' + (1 + this.combo % 3), depuis = h.clip.startsWith('coup') && h.t < .9 ? .08 : 0;
        if (this.lames) { if (this.apres <= 0) h.viser(h.a(g) ? g : 'coup1', quand, 0, depuis); return; }
        if (this.ch) { for (const x of this.ch.temps) if (x.note === null && Math.abs(x.a - quand) < .34) return; h.viser(h.a(g) ? g : 'coup1', quand, 4, depuis); return; } // pendant une charge, il frappe de loin
        h.viser(h.a(g) ? g : 'coup1', quand, this.portee(h, b), depuis);
      } else if (typeof e.qui === 'number') { const a = this.ennemi(e.qui); if (!a || a.mortT >= 0) return; if (this.big) { if (a.gens) a.viser(this.combo & 1 ? 'coup2' : 'coup1', quand, this.elanBoss); else a.viser('attaque', quand, this.elanBoss); } else a.viser('attaque', quand, -Math.max(6, a.x - h.x - a.f.reach * a.k)); }
      else { const a = this.ami(e.qui), b = this.devantE(); if (a && b) { a.ph++; const g = a.ph & 1 ? 'coup1' : 'coup2'; a.viser(g, quand, this.portee(a, b, g) * (this.ch ? .3 : 1)); } }
    }
    sur_touche(e) {
      const a = this.ennemi(e.cible), h = this.heros, fx = this.fx; if (!a || a.hidden) return; const g = e.genre, x = a.cx, y = a.cy, k = this.big ? .3 : 1, F = a.f.chips, dir = e.qui === 'heros' ? h : this.ami(e.qui), txt = court(e.degats), C = this.cols, n3 = (this.nn = (this.nn + 1) % 3), haut = this.big ? Math.max(34, a.y - Math.min(96, this.hauteur(a) * .86)) - n3 * 11 : y - 20;
      if (g === 'etincelle') { const dep = this.doigt || x; this.doigt = 0; fx.jet(dep, this.H + 2, [x, y], OR, { life: .13, haut: 0, got: () => { a.flash = .5; fx.star(x, y, 9, FIRE, { life: .12 }); fx.sparks(x, y, 7, FIRE, { v1: 110, floor: this.GY }); fx.num(x + rnd(-8, 8), y - 14, txt, 'braise'); this.lueur(x, y, '#ffb040', .8, 30, .14); } }); if (e.mort) this.mourir(a, false); return; }
      if (g === 'sang' || g === 'feu') { fx.num(x + rnd(-10, 12), y - 8, txt, g); if (g === 'sang') fx.gouttes(x, y, 4, SANG, this.GY + 1); if (e.mort) this.mourir(a, false); return; }
      if (dir && (g === 'coup' || g === 'role')) dir.impact(); a.flash = g === 'zone' ? .45 : 1; a.fort = e.crit || g === 'technique' || g === 'signature' || g === 'riposte' || g === 'faille';
      const nx = this.big ? Math.max(x + 6, this.W * .6) + n3 * 11 : x + n3 * 7 - 7;
      if (g === 'coup' && e.qui === 'heros') {
        const ecart = this.now - this.dernier; this.dernier = this.now; const st = e.crit ? .08 : h.tenue.famille === 'masse' ? .065 : .04; this.arret(Math.min(st, ecart * .13)); a.ko = (e.crit ? 12 : 7) * k;
        if (this.ch) fx.onde(h.sx + 22, h.y - 26, (x - h.sx - 26) / .12, 13, C, { life: .14 });
        fx.star(x, y, e.crit ? 25 : 16, C); fx.sparks(x, y, e.crit ? 22 : 11, C, { a: h.clip === 'coup2' ? -1.2 : -.3, spread: 1.5, v1: e.crit ? 230 : 165, life: .5, floor: this.GY + 2 }); this.eclats(x, y, e.crit ? 9 : 5, F);
        if (e.crit) { fx.ring(x, y, 30, C); fx.entaille(x, y, h.clip === 'coup2' ? -.9 : .8, 62, C, { w: 5 }); this.choc(.5, C[2], x, y, 14); } this.chiffre(nx, haut, txt + (e.crit ? '!' : ''), e.crit ? 'crit' : this.lames ? 'petit' : 'hit'); this.lueur(x, y, C[1], e.crit ? 2 : 1.2, 44, .2); this.secouer(e.crit ? 4.5 : h.tenue.famille === 'masse' ? 3 : 1.8);
      } else if (g === 'coup') { fx.star(x, y - 4, 10, dir ? TRAIL[Math.max(0, dir.tenue.arme)] : C, { life: .12 }); this.eclats(x, y, 3, F); if (dir && dir.kind !== 'humain') this.empreinte(dir, x, y); a.ko = 4 * k; fx.num(nx + 6, y - 12, txt, 'ami'); }
      else if (g === 'zone') { fx.entaille(x, y, -.12, 40, C, { w: 3 }); this.eclats(x, y, 3, F); a.ko = 5; fx.num(nx, y - 12, txt, 'petit'); }
      else if (g === 'technique') { const i = (this.salve = (this.salve || 0) + 1); if (this.big && i === 1) this.menage(); this.compter(a, i, this.big ? Math.max(x, this.W * .76) : x, this.big ? Math.max(72, haut) : haut, e); this.eclats(x, y, 5, F); a.ko = 16 * k; if (this.heros.tenue.famille === 'jumelles') fx.entaille(x + rnd(-10, 10), y + rnd(-12, 8), rnd(TAU), 54, C, { wait: (i - 1) * .045, w: 4 }); else fx.star(x, y, 24, C); }
      else if (g === 'foudre') { fx.foudre(x, y, FOUDRE); fx.sparks(x, this.GY, 12, FOUDRE, { v1: 150, floor: this.GY }); this.lueur(x, y, '#8cc8ff', 2.2, 60, .22); fx.num(nx, haut - 6, txt, 'bien'); a.ko = 5 * k; }
      else if (g === 'signature') { const K = this.sgC || C; fx.star(x, y, 26, K); this.eclats(x, y, 6, F); a.ko = 14 * k; this.chiffre(nx, haut, txt + (e.crit ? '!' : ''), 'crit'); }
      else if (g === 'aube') { fx.colonne(x, this.GY + 1, 12, OR); fx.ring(x, this.GY, 34, OR, { sq: .24 }); this.lueur(x, y, '#ffe08a', 2.2, 60, .4); fx.num(nx, haut - 6, txt, 'parfait'); }
      else if (g === 'epines') { for (let i = 0; i < 5; i++) fx.entaille(lerp(h.sx + 10, x, i / 5), this.GY - 14 - Math.sin(i / 5 * 3.14) * 12 + rnd(-3, 3), rnd(-.4, .2), 16, EPINE, { wait: i * .018, w: 3, life: .16 }); fx.num(nx, y - 10, txt, 'petit'); }
      else if (g === 'riposte') { fx.entaille(x, y, -.7, 86, C, { w: 7, life: .26 }); fx.star(x, y, 20, C); this.eclats(x, y, 8, F); this.chiffre(nx, haut, txt, 'crit'); }
      else if (g === 'faille') { this.eclats(x, y, 10, F); this.chiffre(nx, haut - 8, txt + (e.crit ? '!' : ''), 'crit'); }
      else if (g === 'role') { const r = this.roleC || BLEU; fx.star(x, y, 17, r); fx.num(nx, haut, txt, 'bien'); this.eclats(x, y, 5, F); a.ko = 9 * k; }
      if (e.mort) return this.mourir(a, e.crit); const libre = a.clip === 'repos' || a.clip === 'touche'; if (libre && (!this.big || e.crit || g === 'technique' || g === 'riposte') && a.a('touche') && !this.lames && !this.ch) a.play('touche');
    }
    /* un corps qui n'est pas humain laisse un peu du sien là où il frappe : feuilles, étincelles, flocons, cailloux ; un lourd fait trembler le sol */
    empreinte(a, x, y) { const F = a.f.chips; for (let i = 0; i < 3; i++) this.fx.add({ k: 'leaf', x: x - 6, y, vx: rnd(-46, 34), vy: rnd(-86, -24), life: rnd(.4, .8), s: rnd(TAU), c: F[i & 1], c2: F[1 - (i & 1)] }); if (a.f.shadow[0] * a.k >= 42) { this.poussiere(a.sx + a.f.front * a.k, 6, { w: 10, s: 1.5 }); if (!this.big) this.secouer(1.6); } }
    eclats(x, y, n, F) { for (let i = 0; i < n; i++) this.fx.add({ k: 'leaf', x, y, vx: rnd(10, 70), vy: rnd(-50, 10), life: rnd(.4, .9), s: rnd(TAU), c: F[0], c2: F[1] }); }
    mourir(a, fort) { if (a.mortT >= 0 || this.big) return; a.mortT = 0; a.flash = 1; a.ko = fort ? 20 : 12; if (a.a('mort')) a.play('mort', { speed: 1.25 }); this.fx.ring(a.cx, a.cy, 26, this.cols, { life: .32 }); this.poussiere(a.x, 6, { w: 14 }); if (fort) this.ralenti(.16); }
    sur_blesse(e) {
      const h = this.heros, b = this.ennemi(e.de), gros = e.genre === 'charge', p = e.degats / this.c.h.max, fort = gros || p > .09, x = h.sx + 7, y = h.y - 28; if (b) b.impact(); h.flash = fort ? 1 : .7; h.ko = gros ? -20 : fort ? -9 : -4;
      this.fx.num(h.sx + (fort ? 0 : rnd(-8, 8)), h.y - 54, '-' + court(e.degats), fort ? 'hurt' : 'degat'); this.fx.add({ k: 'star', x, y, r: gros ? 26 : 12, a: .3, life: .14, cols: BLESSE }); this.fx.sparks(x, y, gros ? 18 : 6, BLESSE, { a: -2.4, spread: 1, v1: gros ? 220 : 130 }); this.lueur(x, y, '#ff6a50', gros ? 2 : .9, gros ? 60 : 30, .18);
      if (gros) { if (h.a('touche')) h.play('touche', { speed: .7 }); this.rouge = 1; this.secouer(9); this.arret(.08); this.poussiere(h.sx - 4, 14, { w: 14, s: 2, vx: -40 }); } else { if (!h.but && (h.clip === 'repos' || h.clip === 'touche') && fort) h.play('touche'); if (this.big) this.secouer(2.5); if (this.c.h.pv < .3 * this.c.h.max) this.rouge = Math.max(this.rouge, .55); }
    }
    sur_bloque(e) { const h = this.heros, x = h.sx + 12, y = h.y - 28, b = this.ennemi(e.de); if (b) b.impact(); this.fx.ring(x, y, 20, BLEU, { arc: 1.2, dir: 0, life: .3, th: .14 }); this.fx.sparks(x, y, 9, BLEU, { v1: 130 }); this.lueur(x, y, '#8cc8ff', 1.2, 40, .2); }
    sur_soin(e) { const h = this.heros, m = this.c.h.max; if (e.n < m * .015) return; for (let i = 0; i < 9; i++) this.fx.plus(h.sx + rnd(-12, 12), h.y - rnd(8, 40), SOIN, { wait: rnd(.25) }); this.fx.num(h.sx, h.y - 50, '+' + court(e.n), e.n > m * .08 ? 'heal' : 'pousse'); this.lueur(h.sx, h.y - 26, '#8cf08a', .9, 44, .4); }
    sur_embrase(e) { const a = this.ennemi(e.cible); if (!a) return; for (let i = 0; i < 14; i++) this.fx.flamme(a.cx + rnd(-12, 12), a.cy + rnd(-10, 14), { vy: rnd(-60, -20), life: rnd(.3, .6), r: rnd(2, 4) }); this.lueur(a.cx, a.cy, '#ff7a24', 1.6, 50, .35); }
    sur_foudre() { this.choc(.8, '#5a9cff', 0, 0); this.secouer(4); }
    sur_aube() { this.choc(.7, '#e0a040', 0, 0); }
    sur_englue() { const h = this.heros; this.fx.gouttes(h.sx, h.y - 20, 16, GLU, this.GY + 1); }
    sur_phenix() { const h = this.heros; this.choc(1.1, '#ff8a30', h.sx, h.y - 26, 24); this.secouer(5); this.ralenti(.5); this.fx.colonne(h.sx, this.GY + 1, 13, FIRE, { life: .6 }); this.fx.ring(h.sx, h.y - 26, 70, FIRE, { life: .7 }); for (let i = 0; i < 34; i++) this.fx.flamme(h.sx + rnd(-22, 22), h.y - rnd(46), { vy: rnd(-90, -30), life: rnd(.4, .9), r: rnd(2, 5) }); this.lueur(h.sx, h.y - 26, '#ffb040', 2.4, 70, .8); h.play(h.a('joie') ? 'joie' : 'repos'); }
    /* la technique : un grand signe par famille */
    sur_technique(e) {
      const h = this.heros, b = this.devantE(), fx = this.fx, C = this.cols, y = h.y - 26; if (!b) return; this.salve = 0; const x = b.cx; const T = h.geste('technique'), g = T ? 'technique' : 'coup1', K = T || h.geste('coup1'); if (!this.lames) { h.viser(g, this.now + .01, this.portee(h, b), Math.max(0, K.hit - .05)); }
      this.choc(1, C[2], x, y, 26); this.arret(.09); this.lueur(x, y, C[1], 2.4, 70, .4);
      if (e.famille === 'masse') { fx.fissure(h.sx + 24, this.GY, this.W - h.sx, [C[0], C[1], C[2], C[3]], { life: .8 }); fx.ring(x, this.GY, 74, C, { sq: .22, life: .5 }); this.poussiere(x, 26, { w: 40, s: 2.6, r: 1.8 }); fx.verre(x, this.GY - 4, 14, this.monde.M.dust.concat(['#2a1c2c']), { v1: 170, floor: this.GY }); this.secouer(9); }
      else if (e.famille === 'jumelles') { this.secouer(5); this.ralenti(.2); for (let i = 0; i < 4; i++) this.fantome(h, i * 8, 0); }
      else if (e.famille === 'lance') { const L = this.W * 1.5; fx.entaille(h.sx + 50, y, 0, L, C, { w: 9, life: .34 }); fx.entaille(h.sx + 60, y - 5, .02, L * .7, C, { w: 3, life: .3, wait: .05 }); fx.entaille(h.sx + 60, y + 6, -.02, L * .7, C, { w: 3, life: .3, wait: .08 }); fx.ring(x, y, 40, C, { life: .35 }); this.secouer(6); }
      else { for (let i = 0; i < 3; i++) fx.ring(h.sx + 4, y + 2, 86 - i * 12, i ? FIRE : C, { arc: 1.25, dir: -.12 + i * .06, life: .4, th: .2 - i * .04, wait: i * .03 }); for (let i = 0; i < 26; i++) { const a = rnd(-1.2, .5), r = rnd(50, 88); fx.flamme(h.sx + Math.cos(a) * r, y + Math.sin(a) * r, { wait: rnd(.16), life: rnd(.3, .6), r: rnd(2, 4) }); } this.secouer(6); }
    }
    sur_role(e) {
      const a = this.ami(e.qui), h = this.heros, fx = this.fx, b = this.devantE(); if (!a) return; const C = (this.roleC = ROLE[e.role] || BLEU), x = a.sx, y = a.cy - 1, g = a.a('role') ? 'role' : 'technique'; if (a.a(g) && !a.but) a.play(g); fx.star(x, y - 14, 11, C, { life: .2 }); if (!this.ch) fx.ring(x, y, 22, C, { life: .35 }); this.lueur(x, y, C[1], 1.2, 40, .4);
      if (e.role === 'bouclier') { if (!this.ch) fx.ring(h.sx + 2, h.y - 26, 36, BLEU, { life: .4, th: .2 }); } else if (e.role === 'soin') { for (let i = 0; i < 12; i++) fx.plus(lerp(x, h.sx, rnd()) + rnd(-8, 8), h.y - rnd(6, 34), SOIN, { wait: rnd(.3) }); }
      else if (e.role === 'seisme' && b) { fx.fissure(h.sx + 20, this.GY, this.W - h.sx - 20, C, { life: .7 }); this.poussiere(b.x, 16, { w: 34, s: 2 }); this.secouer(6); }
      else if (e.role === 'embuscade' && b) { let t = b; for (const q of this.ennemis) if (q.mortT < 0 && q.m.pv < t.m.pv) t = q; this.fantome(a, t.x + 16 - a.sx, .16); fx.entaille(t.cx + 6, t.cy, 2.4, 60, C, { wait: .02 }); fx.entaille(t.cx + 6, t.cy, .7, 60, C, { wait: .07 }); this.poussiere(t.x + 16, 6); }
      else if (e.role === 'mecenat' && b) { fx.entaille(b.cx - 10, b.cy, .02, 120, C, { w: 4 }); for (let i = 0; i < 5; i++) this.tomber(b.cx, b.cy, LOOT.or, { wait: i * .03 }); }
      else if (e.role === 'rune') for (const q of this.big ? [b] : this.ennemis) if (q.mortT < 0) { fx.colonne(q.x, this.GY, 7, C); fx.ring(q.x, this.GY, 26, C, { sq: .28 }); }
    }
    sur_butin(e) { const a = this.ennemis[e.cible]; if (!a) return; const x = a.x - 4, y = this.GY - 16, z = Math.min(6, this.c.zone), n = a.m.elite ? 7 : 2; for (let i = 0; i < n; i++) this.tomber(x + rnd(-6, 6), y, LOOT.or, { wait: i * .025 }); for (let i = Math.min(6, e.composants); i > 0; i--) this.tomber(x + rnd(-6, 6), y, LOOT['c' + z], { wait: i * .04, delay: .55 }); }
    sur_recette() { const h = this.heros; this.fx.ring(h.sx, h.y - 26, 46, BLEU, { life: .6 }); for (let i = 0; i < 12; i++) this.fx.ember(h.sx + rnd(-16, 16), h.y - rnd(30), { cols: BLEU, big: true }); this.lueur(h.sx, h.y - 30, '#8cd8ff', 1.4, 60, .6); }
    sur_etape() { const h = this.heros; this.fx.ring(h.sx, this.GY, 90, OR, { sq: .2, life: .6 }); this.fx.colonne(h.sx, this.GY + 1, 5, OR, { life: .4 }); for (let i = 0; i < 14; i++) this.fx.ember(h.sx + rnd(-30, 40), this.GY - rnd(20), { big: true, vy: rnd(-60, -20) }); this.lueur(h.sx, h.y - 20, '#ffe08a', 1.6, 70, .5); }
    sur_porte() { this.secouer(5); this.eclair(.25, '#ff8060'); this.poussiere(this.W - 30, 20, { w: 40, s: 2 }); }
    sur_repli() { const h = this.heros; if (h.a('touche')) h.play('touche'); this.rouge = 1; this.secouer(5); this.fx.gouttes(h.sx, h.y - 26, 8, SANG, this.GY + 1); }
    sur_boss_fin(e) { this.fuite = e.fuite; const b = this.boss; if (!b) return; if (e.gagne) { this.arret(.12); this.ralenti(.45); this.eclair(.35); this.choc(1.3, '#ffd070', b.cx, b.cy, 34); b.flash = 1; if (b.a('mort') && !b.gens) { const C = CLIPS.clipOf(b.kind, 'mort'); b.play('mort', { speed: C.n / C.fps / 1.02 }); } else if (b.a('chute')) b.play('chute', { speed: 1.4 }); else if (b.a('genou')) b.play('genou'); this.fx.star(b.cx, b.cy, 38, OR, { life: .24 }); this.fx.ring(b.cx, b.cy, 96, OR, { life: .7 }); this.eclats(b.cx, b.cy, 20, b.f.chips); this.secouer(8); this.lueur(b.cx, b.cy, '#fff0a0', 2.6, 80, .5); } else { this.rouge = 1; this.secouer(4); if (!e.fuite) this.ralenti(.35); } }
    sur_duel_fin(e) { this.sur_boss_fin(e); }
    /* une légende se relève : un genou à terre, puis une colonne de lumière */
    sur_legende_releve() { const b = this.boss; if (!b) return; this.ch = null; this.arret(.14); this.ralenti(.7); this.eclair(.45, '#ffe9b0'); b.play(b.a('releve') ? 'releve' : 'garde'); b.flash = 1; this.choc(1.3, '#ffd080', b.cx, b.cy, 34); this.fx.colonne(b.x, this.GY + 1, 15, OR, { life: .8 }); this.fx.ring(b.cx, b.cy, 90, OR, { life: .7 }); this.poussiere(b.x, 18, { w: 40, s: 2 }); this.secouer(7); this.mot('SE RELÈVE', 'hurt', 28, this.W * .5, this.GY - 118); }
    sur_legende_soif() { const b = this.boss; if (b) for (let i = 0; i < 9; i++) this.fx.plus(b.cx + rnd(-14, 14), b.y - rnd(6, 40), SOIN, { wait: rnd(.25) }); }
    sur_parade(e) {
      const ch = this.ch || { temps: [] }, x = ch.temps[e.i] || { genre: 'normal' }, h = this.heros, b = this.boss, fx = this.fx, X = this.PX + 5, Y = this.PY; if (!b) return; const n = e.note, haut = h.y - 62, C = ANNEAU[x.genre];
      if (n === -1) { fx.verre(this.PX, this.PY, 16, ANNEAU.feinte, { r: 26, v1: 90, gros: 4, floor: this.GY }); this.mot('FEINTE', 'hurt', 28, h.sx + 30, haut - 16); h.play(h.a('parade') ? 'parade' : 'garde'); this.secouer(2); return; }
      if (n === 0) { if (!e.auto) this.mot('RATÉ', 'rate', 14, h.sx + 14, haut - 16); return; }
      b.impact(); if (this.iF <= e.i) this.iF = e.i + 1; const g = h.a('parade') ? 'parade' : 'garde', K = h.geste(g); h.play(g, { t: K.hit ? K.hit : 0 }); if (n === 1) { fx.star(X, Y, 18, BLEU); fx.ring(X, Y, 34, BLEU, { life: .35 }); fx.sparks(X, Y, 16, BLEU, { a: Math.PI, spread: 1.2, v1: 170 }); this.mot('PARÉ', 'bien', e.auto ? 14 : 28, h.sx + 22, haut - 16); this.arret(.05); this.secouer(3.5); h.ko = -8; this.lueur(X, Y, '#a8dcff', 1.6, 50, .25); return; }
      this.arret(.09); this.eclair(.24, '#fff4c8'); this.choc(1.2, '#ffc050', X, Y, 30); this.secouer(6); b.ko = 22; b.flash = 1; b.fort = true; b.play('touche'); fx.star(X, Y, 32, OR, { life: .24 }); fx.ring(X, Y, 78, OR, { life: .5, th: .1 }); fx.ring(X, Y, 46, C, { life: .4 }); fx.sparks(X, Y, 34, OR, { a: -.4, spread: 1.7, v0: 80, v1: 280, life: .7, floor: this.GY + 1 }); this.poussiere(b.bord + 10, 12, { w: 16, s: 1.8, vx: 40 }); this.mot('PARFAIT', 'parfait', 28, h.sx + 28, haut - 18); this.lueur(X, Y, '#fff0a0', 2.6, 80, .4);
    }
    sur_garde() { const b = this.boss; if (b && Math.random() < .35) this.fx.verre(b.cx - 6, b.cy, 2, GARDE, { v1: 90, gros: 3, floor: this.GY }); }
    sur_rupture() { // sa garde vole en éclats
      const b = this.boss, h = this.heros; if (!b) return; this.ch = null; this.arret(.14); this.ralenti(.55); this.eclair(.4, '#fff4d0'); this.choc(1.4, '#ffd080', b.cx, b.cy, 36); this.secouer(10); b.flash = 1; b.fort = true; b.play(b.a('rompt') ? 'rompt' : b.a('genou') ? 'genou' : 'touche'); this.fx.verre(b.cx, b.cy, 40, GARDE, { r: 18, v0: 70, v1: 270, gros: 5.5, floor: this.GY + 1 }); this.fx.ring(b.cx, b.cy, 110, GARDE, { life: .6, th: .1 }); this.fx.ring(b.cx, b.cy, 60, OR, { life: .5 }); this.fx.star(b.cx, b.cy, 42, OR, { life: .26 }); this.lueur(b.cx, b.cy, '#ffe9b0', 2.6, 80, .5);
      this.poussiere(b.x, 20, { w: 44, s: 2, r: 1.5 }); this.menage(); this.mot('BRISÉ', 'parfait', 28, this.W * .34, this.GY - 122); this.HR = Math.max(this.HX + 6, b.bord - 12); h.play('repos'); h.sauter(this.HR, this.GY, .42, 16); this.apres = 0;
    }
    ouLame(l, i) { // sur son corps à terre : on part de l'endroit tiré au sort et on glisse vers la poitrine jusqu'à toucher la chair
      if (this.pos[i]) return this.pos[i]; const b = this.boss, h = b.gens, g = h ? 'genou' : 'aterre', f = (b.a(g) && CLIPS.get(b.kind, g, b.tenue, 0)) || b.frame, m = f.meta.chest || [0, -24], w = h ? 11 : b.f.front * .6, s = b.flip ? -1 : 1; let x = 0, y = 0;
      for (let u = 0; u <= 1; u += .1) { const v = 1 - u; x = m[0] + ((l.x - .5) * 2 * w - (h ? 0 : 8)) * v; y = Math.min(-12, m[1] + (l.y - .5) * (h ? 30 : 56) * v); const X = Math.round(x) + f.ax, Y = Math.round(y) + f.ay; if (X >= 0 && X < f.w && Y >= 6 && Y < f.h && f.mat[Y * f.w + X] && f.mat[(Y - 6) * f.w + X]) break; }
      return (this.pos[i] = [clamp(b.x + s * x, 60, this.W - 14), this.GY + y]);
    }
    sur_faille(e) { // un coup dans la fêlure
      const l = this.c.boss.lames && this.c.boss.lames[e.i], h = this.heros, fx = this.fx, b = this.boss; if (!l || !e.note) return; const P = this.ouLame(l, e.i), x = P[0], y = P[1], p = e.note === 2, C = p ? OR : this.cols, a = (e.i & 1 ? -1 : 1) * (.55 + .25 * (e.i % 3)), g = ['coup1', 'coup2', 'coup3', 'coup2', 'coup1'][e.i % 5], K = h.geste(g), der = e.i === 4;
      const x0 = h.x, y0 = h.y; h.s.d = 0; h.x = x - 24; h.y = Math.min(this.GY, y + 24); h.play(g, { t: K.hit - .02 }); h.y > this.GY - 3 && (h.y = this.GY); for (let i = 1; i < 5; i++) this.fantome(h, (x0 - h.x) * i / 5, .02 * (5 - i), (y0 - h.y) * i / 5); this.apres = der ? .34 : .17;
      fx.entaille(x, y, a, p ? 128 : 84, C, { w: p ? 9 : 6, life: .28 }); if (p) fx.entaille(x, y, a + 1.5, 70, C, { w: 4, wait: .05 }); fx.star(x, y, p ? 32 : 20, C, { life: .2 }); fx.sparks(x, y, p ? 30 : 14, C, { v1: 260, life: .6, floor: this.GY + 1 }); fx.verre(x, y, p ? 10 : 5, OR, { v1: 160, gros: 4, floor: this.GY }); this.eclats(x, y, 7, b.f.chips); this.lueur(x, y, C[1], 2.4, 60, .25); this.secouer(der ? 9 : p ? 6 : 3.5); this.arret(der ? .13 : p ? .08 : .05); b.flash = 1; b.ko = 5; if (p) { if (der) this.eclair(.3, '#fff4c8'); this.choc(der ? 1.2 : .8, '#ffc050', x, y, der ? 34 : 18); } if (der) fx.ring(x, y, 100, OR, { life: .6 });
    }
    sur_rupture_fin() { const b = this.boss; if (!b) return; this.lames = null; this.heros.sauter(this.HX, this.GY, .34, 16); b.play(b.a('releve') ? 'releve' : 'repos'); this.fx.ring(b.cx, b.cy, 54, GARDE, { life: .5 }); this.secouer(3); this.poussiere(b.x, 10, { w: 34 }); }
    fantome(a, dx, t, dy = 0) { if (this.fant.length < 10) this.fant.push({ f: a.frame, x: a.sx + dx, y: a.y + dy, t, flip: a.flip }); }

    /* ---------- le dessin ---------- */
    dessiner() {
      const st = this.st, { ctx, px, W, H } = st, m = this.monde, M = m.M, t = this.t, ox = this.dx, oy = this.dy, h = this.heros, b = this.boss, cam = this.cam - ox, fx = this.fx, c = this.c; if (!c) { m.fond(st, cam, t, oy); return; }
      const dh = H - m.H; if (dh) { ctx.fillStyle = m.base; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(0, dh); } m.fond(st, cam, t, oy); if (dh) ctx.restore();
      if (!this.big) this.porte(ctx, cam, oy, M); if (this.noir > 0) RIG.veil(ctx, W, H, this.noir * .97, M.shade); if (this.big && b.hidden && c.phase === 'entree') this.regard(ctx, W, oy);
      if (this.focus > .02 && this.big) RIG.veil(ctx, W, H, this.focus * .42, M.shade); if (this.fl.a > .04) this.eclairer(ctx, W, H);
      // ombres
      for (const a of this.morts) this.ombrer(ctx, a, ox, oy); for (const a of this.ennemis) this.ombrer(ctx, a, ox, oy); for (const a of this.amis) this.ombrer(ctx, a, ox, oy); if (b) this.ombrer(ctx, b, ox, oy); this.ombrer(ctx, h, ox, oy); ctx.globalAlpha = 1;
      // lumières qui éclairent les corps
      const L = this.L; L.length = 0; for (const l of this.lights) L.push(l); const lame = h.clip !== 'genou' && this.metal >= 3 && !h.tenue.nu, lh = this.lh; if (lame) { const p = this.pointe(h, 0); lh.x = p[0]; lh.y = p[1]; lh.c = hex(this.cols[1]); lh.i = .5 + .12 * Math.sin(t * 7); L.push(lh); }
      let feu = null, porteur = null; for (const a of this.ennemis) if (!a.hidden && a.dissolve < .6 && a.frame.meta.light) { porteur = a; feu = a.frame.meta.light; break; } if (b && !b.hidden && b.dissolve < .6 && b.frame.meta && b.frame.meta.light) { porteur = b; feu = b.frame.meta.light; }
      if (feu) { const l = this.lf; l.x = porteur.sx + feu[0] - 9; l.y = porteur.y + feu[1]; l.r = feu[3]; l.c = hex(feu[2]); l.i = feu[4] * .7; L.push(l); }
      for (const a of this.amis) { const q = !a.hidden && a.frame.meta && a.frame.meta.light, l = a.lum || (a.lum = { x: 0, y: 0, z: 11, r: 30, c: null, i: 0, gain: .16 }); l.i = 0; if (!q) continue; l.x = a.sx + (a.flip ? -q[0] : q[0]); l.y = a.y + a.hop + q[1]; l.r = q[3]; l.c = hex(q[2]); l.col = q[2]; l.i = q[4] * .7; L.push(l); } // une lanterne, une flamme, un ver luisant : le compagnon éclaire les autres
      const li = this.li; li.i = 0; for (const a of this.ennemis) if (!a.hidden && a.m.feuT > 0) { li.x = a.cx; li.y = a.cy; li.i = .8 + .3 * Math.sin(t * 23); } if (li.i) L.push(li);
      const o = this.o; o.lights = L; o.rim = M.light; o.rimK = .46; o.clipY = H; o.tint = null; o.amb = 0;
      st.clear(); this.air.dessiner(px, W, H, ox, oy);
      for (const f of this.fant) { if (f.t < 0) continue; o.flash = 1; o.flashC = hex(this.cols[f.t < .08 ? 1 : 2]); o.dissolve = .25 + f.t * 2.6; o.dissolveC = o.flashC; o.flip = f.flip; RIG.draw(px, W, H, f.f, f.x + ox, f.y + oy, o); }
      for (const a of this.morts) this.poser(a, o, ox, oy); for (const a of this.amis) if (a.fond) this.poser(a, o, ox, oy); for (const a of this.ennemis) if (a.fond) this.poser(a, o, ox, oy); for (const a of this.ennemis) if (!a.fond) this.poser(a, o, ox, oy); if (b) this.poser(b, o, ox, oy); for (const a of this.amis) if (!a.fond) this.poser(a, o, ox, oy); this.poser(h, o, ox, oy);
      if (this.tiree) { o.clipY = this.GY + oy + 1; this.poser(this.tiree.a, o, ox, oy); o.clipY = H; }
      for (const a of this.amis) this.trainee(a, ox, oy); if (b && b.gens) this.trainee(b, ox, oy); this.trainee(h, ox, oy); fx.leafC = M.litter; if (this.bouclier) this.dome(px, W, H, h, ox, oy); fx.draw(px, W, H, ox, oy); st.flush();
      // additif
      this.air.halos(st, ox, oy); ctx.globalCompositeOperation = 'lighter'; if (lame) ctx.drawImage(glow(15, this.cols[1], .34), Math.round(lh.x) - 15 + ox, Math.round(lh.y) - 15 + oy); if (feu && feu[4] > .1) { ctx.globalAlpha = Math.min(1, feu[4]); ctx.drawImage(glow(26, feu[2], .3), Math.round(porteur.sx + feu[0]) - 26 + ox, Math.round(porteur.y + feu[1]) - 26 + oy); ctx.globalAlpha = 1; }
      for (const a of this.amis) if (a.lum && a.lum.i > .1) { const l = a.lum, r = l.r > 30 ? 24 : 16; ctx.globalAlpha = Math.min(1, l.i * 1.3); ctx.drawImage(glow(r, l.col, .3), Math.round(l.x) - r + ox, Math.round(l.y) - r + oy); ctx.globalAlpha = 1; }
      if (b && !b.gens && !b.hidden && b.dissolve < .4) { const e = b.point('eye'); ctx.drawImage(glow(8, '#ff3020', .55), Math.round(e[0]) - 8 + ox, Math.round(e[1]) - 8 + oy); } if (li.i) { ctx.globalAlpha = Math.min(1, li.i); ctx.drawImage(glow(24, '#ff7a24', .3), Math.round(li.x) - 24 + ox, Math.round(li.y) - 24 + oy); ctx.globalAlpha = 1; } this.halos(ox, oy);
      if (dh) { ctx.save(); ctx.translate(0, dh); } m.devant(st, cam, t, oy); if (dh) ctx.restore(); if (this.sombre > .02) RIG.veil(ctx, W, H, this.sombre, M.shade); if (this.rouge > .05) { ctx.globalAlpha = Math.ceil(this.rouge * 5) / 5; ctx.drawImage(this.bord, 0, 0); ctx.globalAlpha = 1; }
      // au-dessus de tout : barres, anneaux, fêlures, éclats, chiffres
      st.clear(); if (!this.big) { for (const a of this.ennemis) if (a.mortT < 0 && a.vu < .999) this.barre(px, W, H, a.sx - a.f.front * .2 * a.k, a.y - this.hauteur(a) - 6, a.m.elite ? 30 : 22, a.vu, a.retard, a.m.elite ? 0xff48b4ff : 0xff4848e8, ox, oy); const v = c.h.pv / c.h.max; this.hv = this.hv == null ? v : this.hv + (v - this.hv) * .08; if (v < .985 && !this.repli) this.barre(px, W, H, h.sx, h.y - 62, 24, v, Math.max(v, this.hv), v < .3 ? 0xff4a7aff : 0xff6cdc7c, ox, oy); }
      fx.stars(px, W, H, ox, oy); if (this.big) this.anneaux(px, W, H, c, ox, oy); fx.numbers(px, W, H, ox, oy); st.flush();
      if (this.lignes > 0) { const e = Math.round(9 * Math.min(1, this.lignes * 6)); ctx.fillStyle = '#05040a'; ctx.fillRect(0, 0, W, e); ctx.fillRect(0, H - e, W, e); }
    }
    hauteur(a) { if (!a.haut) { const f = CLIPS.get(a.kind, 'repos', a.tenue, 0); a.haut = f && f.ay ? f.ay : 0; } return a.haut || 40; }
    pointe(a, i) { const l = lameDe(a)[clamp(Math.round(a.t * NL), 0, NL)], s = a.flip ? -1 : 1, T = TR[i]; T[0] = a.sx + s * (l[0] + l[2]) / 2; T[1] = a.y + a.hop + (l[1] + l[3]) / 2; return T; }
    ombrer(ctx, a, ox, oy) { if (a.hidden) return; const F = a.f.shadow || HUMAIN.shadow, vol = a.f.vole || a.allure === 'vole' ? .8 : 1, haut = a.reach ? -a.hop : 0, air = clamp((this.GY - (a.fond || 0) - a.y + haut) / 50, 0, .5), c = ombre(Math.round(F[0] * a.k * vol * (1 - air)), F[1]); ctx.globalAlpha = .8 * (1 - a.dissolve) * (a.boss && this.noir > .5 ? .2 : 1); ctx.drawImage(c, Math.round(a.sx - c.width / 2 + (F[2] || 0) * (a.flip ? -1 : 1) + ox), this.GY - (a.fond || 0) - (c.height >> 1) + oy); }
    poser(a, o, ox, oy) {
      if (a.hidden) return; const { px } = this.st, { W, H } = this, x = a.sx + ox, y = a.y + a.hop + oy, f = a.frame; const P = this.LP; P.length = 0; for (const l of this.L) if (Math.abs(l.x - x) < l.r * 2 + f.w * .5 && l.i > .1) P.push(l); o.lights = P; // seulement ce qui l'éclaire vraiment
      o.flip = a.flip; o.dissolve = a.dissolve; o.dissolveC = [255, 176, 70]; o.tint = null;
      if (a.m && a.m.elite) { o.flash = 1; o.flashC = this.img % 40 < 20 ? [255, 176, 64] : [255, 122, 48]; const l = o.lights; o.lights = null; RIG.draw(px, W, H, f, x - 1, y, o); RIG.draw(px, W, H, f, x + 1, y, o); RIG.draw(px, W, H, f, x, y - 1, o); o.lights = l; } // liseré de braise
      if (a.nuit) { // noire, un liseré froid tout autour, un reflet bleu là où la lumière la touche
        const l = o.lights, rim = o.rim; o.lights = null; o.flash = 1; o.flashC = NUIT_BORD[this.img % 36 < 18 ? 0 : 1]; RIG.draw(px, W, H, f, x - 1, y, o); RIG.draw(px, W, H, f, x + 1, y, o); RIG.draw(px, W, H, f, x, y - 1, o); o.flash = Math.min(.5, a.flash * .5); o.tint = NUIT_TEINTE; o.rim = NUIT_REFLET; o.rimK = .8; RIG.draw(px, W, H, f, x, y, o); o.lights = l; o.rim = rim; o.rimK = .46; o.tint = null; return;
      }
      const allie = !a.boss && droite(a.kind); o.flash = this.calme ? a.flash * .3 : Math.min(a.boss ? (a.fort ? .46 : .22) : allie ? .6 : .58, a.flash * (allie ? .85 : 1.1)); o.flashC = allie ? [255, 120, 100] : [255, 255, 255]; if (a.boss && this.noir > .1) { const v = 1 - this.noir * .92; o.tint = this.tb || (this.tb = [1, 1, 1]); o.tint[0] = v; o.tint[1] = v * .9; o.tint[2] = v; o.rimK = .46 + this.noir * .4; } else o.rimK = .46; if (allie && a !== this.heros) { const v = this.big ? .74 - .24 * this.focus : .9 - .02 * (a.fond || 0); o.tint = this.ta || (this.ta = [1, 1, 1]); o.tint[0] = v; o.tint[1] = v; o.tint[2] = Math.min(1, v * 1.2); } RIG.draw(px, W, H, f, x, y, o); o.tint = null;
    }
    trainee(a, ox, oy) {
      const tr = sillage(a); if (!tr || a.hidden || a.t < tr[0] || a.t > tr[1] + .14 || a.tenue.arme < -1) return; const u1 = Math.min(a.t, tr[1]), u0 = Math.max(tr[0], a.t - .14); if (u1 - u0 < .012) return; const s = a.flip ? -1 : 1, X = a.sx + ox, Y = a.y + a.hop + oy;
      for (let m = a.kind === 'humain' && a.tenue.famille === 'jumelles' && a.tenue.arme >= 0 ? 1 : 0; m >= 0; m--) { const l = lameDe(a, m === 1); if (!l) return; for (let i = 0; i < 15; i++) { const u = lerp(u0, u1, i / 14) * NL, k = Math.min(NL - 1, u | 0), v = u - k, A = l[k], B = l[k + 1], T = TR[i]; T[0] = X + s * lerp(A[0], B[0], v); T[1] = Y + lerp(A[1], B[1], v); T[2] = X + s * lerp(A[2], B[2], v); T[3] = Y + lerp(A[3], B[3], v); } this.fx.trail(this.st.px, this.W, this.H, TR, Math.max(0, a.tenue.arme)); }
    }
    dome(px, W, H, h, ox, oy) { const p = this.bouclier < .6 ? (this.img & 4 ? .3 : .6) : .8; for (let i = 0; i < 40; i++) { const a = Math.PI * (1 + i / 39); if (RIG.bayer(i + (this.img >> 2), i >> 1) > p) continue; const x = h.sx + ox + Math.cos(a) * 24, y = h.y + oy + Math.sin(a) * 56; RIG.plot(px, W, H, x, y, i % 7 ? 0xfff0b05a : 0xffffffff); RIG.plot(px, W, H, x + (i < 20 ? 1 : -1), y + 1, 0xff9c5024); } }
    barre(px, W, H, x, y, w, v, r, c, ox, oy) { x = Math.round(clamp(x - w / 2 + ox, 1, W - w - 1)); y = Math.round(Math.max(2, y + oy)); const a = Math.max(v > 0 ? 1 : 0, Math.round((w - 2) * v)), b = Math.round((w - 2) * clamp(r, 0, 1)); for (let j = 0; j < 4; j++) for (let i = 0; i < w; i++) { const e = j === 0 || j === 3 || i === 0 || i === w - 1; if (e && (j === 0 || j === 3) && (i === 0 || i === w - 1)) continue; RIG.plot(px, W, H, x + i, y + j, e ? 0xff1a0a14 : i - 1 < a ? c : i - 1 < b ? 0xffd8f0ff : 0xff3a2034); } }
    /* une ombre et deux yeux au fond du bois : la porte du boss est ouverte */
    porte(ctx, cam, oy, M) {
      const s = this.s, c = this.c, z = c.zone; if ((s.chasse.sommet[z] || 0) < 10 || (s.chasse.boss[z] || 0) > 0) return; const k = this.genre(root.Jeu.zone(z).boss, true), f = CLIPS.get(k, 'repos', { k: .62 }, 0); if (!f || !f.w) return;
      if (this.silF !== f) { this.silF = f; const n = RIG.flatten(f, { flash: 1, flashC: hex(M.shade) }); this.sil = toCanvas(n); } const x = Math.round(this.W * .8 - ((cam * .06) % 16)), y = this.GY - 13 + oy, e = f.meta.eye || [0, -30], X = x + Math.round(e[0]), Y = y + Math.round(e[1]);
      ctx.globalAlpha = .62; ctx.drawImage(this.sil, x - f.ax, y - f.ay); ctx.globalAlpha = 1; if ((this.t * .37) % 1 > .96) return; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow(9, '#ff2a1c', .5), X - 9, Y - 9); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#ff5a40'; ctx.fillRect(X - 2, Y, 2, 1); ctx.fillRect(X + 2, Y, 2, 1); ctx.fillStyle = '#ffe0a0'; ctx.fillRect(X - 1, Y, 1, 1); ctx.fillRect(X + 2, Y, 1, 1);
    }
    regard(ctx, W, oy) { const X = W - 30, Y = this.GY - 70 + oy; if (this.noir < .7) return; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(glow(10, '#ff2a1c', .5), X - 8, Y - 9); ctx.drawImage(glow(10, '#ff2a1c', .5), X + 6, Y - 9); ctx.globalCompositeOperation = 'source-over'; for (const [x, y, w, c] of REGARD) { ctx.fillStyle = c; ctx.fillRect(X + x, Y + y, w, 1); } }
    /* les anneaux à parer, et les fêlures de la rupture */
    anneaux(px, W, H, c, ox, oy) {
      const now = this.now, X = this.PX + ox, Y = this.PY + oy, ch = c.boss.charge;
      if (ch && c.phase === 'combat') { let cible = false;
        for (let i = ch.temps.length - 1; i >= 0; i--) { const x = ch.temps[i], d = x.a - now, lourd = x.genre === 'lourd', vole = Math.min(lourd ? 1.5 : 1.05, x.a - ch.depuis); if (x.note !== null || d > vole || d < -.17) continue; const C = ANNEAU[x.genre] || ANNEAU.normal, u = d / vole, r = 26 + Math.max(0, d) * (lourd ? 44 : 62) + (d < 0 ? d * 20 : 0);
          if (!cible) { cible = true; RIG.anneau(px, W, H, X, Y, 26, 1, ANNEAU.cible, x.genre === 'feinte' ? 8 : 0, 1, 0); }
          let plein = d < 0 ? 1 + d * 5 : Math.min(1, (1 - u) * 7 + .2); if (x.genre === 'sombre') plein = Math.min(plein, clamp((u - .42) * 6, 0, 1)); if (plein > 0) RIG.anneau(px, W, H, X, Y, r, lourd ? 6 : i ? 3 : 4, C, x.genre === 'feinte' ? 9 : 0, plein, x.genre === 'feinte' ? this.t * 1.4 : 0);
          if (lourd && plein > 0) this.dents(px, W, H, X, Y, r, C, plein); if (Math.abs(d) < .06 && x.genre !== 'feinte' && x.genre !== 'sombre') RIG.anneau(px, W, H, X, Y, 26, lourd ? 7 : 5, BLANC); } }
      const l = c.boss.lames, b = this.boss; if (!l || c.phase !== 'combat') return;
      for (let i = 0; i < l.length; i++) { const q = l[i], d = q.a - now; if (d > .78) continue; const P = this.ouLame(q, i), x = P[0] + b.ko + ox, y = P[1] + oy;
        if (q.note === 0) RIG.felure(px, W, H, x, y, i, 34, .8, ETEINT); else if (q.note) { RIG.felure(px, W, H, x, y, i, 46, 1, OR, 1.6 + .5 * Math.sin(this.t * 9 + i)); if (this.img % 7 === i) this.fx.ember(x, y, { big: true }); } else { RIG.felure(px, W, H, x, y, i, 46, clamp(1 - d / .78, .2, 1), OR, d < .1 ? 2.6 : 1.7); RIG.anneau(px, W, H, x, y, 11 + Math.max(0, d) * 40, 3, d < .07 ? BLANC : ANNEAU.normal, 0, Math.min(1, (.78 - d) * 8)); } }
    }
    /* le lourd : un second cercle, et quatre coins de fer tournés vers la cible */
    dents(px, W, H, X, Y, r, C, plein) {
      RIG.anneau(px, W, H, X, Y, r + 5, 2, C, 0, plein, 0); if (plein < .6) return; const c = this.cd || (this.cd = C.map((q) => { const v = hex(q); return ((255 << 24) | (v[2] << 16) | (v[1] << 8) | v[0]) >>> 0; }));
      for (let q = 0; q < 4; q++) { const a = Math.PI * (.25 + q * .5), ca = Math.cos(a), sa = Math.sin(a); for (let k = -3; k <= 14; k++) { const l = Math.min(7, (14 - k) * .55); for (let j = -Math.ceil(l) - 1; j <= Math.ceil(l) + 1; j++) { const b = Math.abs(j) > l || k === -3; RIG.plot(px, W, H, Math.round(X + ca * (r + 7 - k) - sa * j), Math.round(Y + sa * (r + 7 - k) + ca * j), b ? c[3] : k < 2 ? c[0] : j < 0 ? c[1] : c[2]); } } }
    }
    /* éclair derrière les corps : ils restent nets, découpés sur la lumière. lignes : traits de vitesse vers (x, y) */
    choc(a, col, x, y, lignes) { if (this.calme) { a *= .3; lignes = 0; } if (a < this.fl.a) return; const f = this.fl; f.a = a; f.col = col; f.x = x; f.y = y; f.l = lignes || 0; }
    eclairer(ctx, W, H) {
      const f = this.fl; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = f.col; ctx.globalAlpha = Math.ceil(Math.min(1, f.a) * 5) / 5 * .5; ctx.fillRect(0, 0, W, H);
      if (f.l) { ctx.globalAlpha = Math.min(1, f.a * 1.3) * .75; ctx.beginPath(); const R = W + H, s = (this.t * 20) | 0; for (let i = 0; i < f.l; i++) { const a = (i + RIG.hash2(i, s)) / f.l * TAU, e = .012 + RIG.hash2(i + 9, s) * .03, r0 = 46 + RIG.hash2(i + 31, s) * 50; ctx.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); ctx.lineTo(f.x + Math.cos(a - e) * R, f.y + Math.sin(a - e) * R); ctx.lineTo(f.x + Math.cos(a + e) * R, f.y + Math.sin(a + e) * R); } ctx.fill(); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    /* un gros chiffre chasse ceux qui traînent */
    chiffre(x, y, txt, genre) { y = Math.max(this.big ? 72 : 30, y); if (this.big && genre !== 'petit') { if (genre === 'crit') x = Math.max(x, this.W * .76); this.menage(); } this.fx.num(x, y, txt, genre); }
    /* la technique : un gros chiffre devant, un petit sur les suivants ; une rafale sur le même ennemi s'additionne à vue d'œil */
    compter(a, i, x, y, e) {
      const u = this.somme; if (i > 1 && u && u.a === a) { u.l.push(u.l[u.l.length - 1] + e.degats); u.q.vie = .95 + u.l.length * .05; return; }
      const l = [e.degats], fin = e.crit ? '!' : '', q = { x, y: this.big ? y : i > 1 ? y + (i % 2 ? 0 : 7) : Math.max(16, y - 12), kind: i > 1 ? 'hit' : 'crit', t: 0, wait: 0, vie: .95, get txt() { return court(l[Math.min(l.length - 1, (this.t / .05) | 0)]) + fin; } }; this.fx.n.push(q); if (i === 1) this.somme = { a, l, q };
    }
    menage() { const N = this.fx.n; let w = 0; for (const q of N) if (q.s || q.wait > 0) N[w++] = q; N.length = w; }
    /* un seul mot à la fois ; les chiffres restent du côté du boss */
    mot(txt, genre, corps, x, y) { const N = this.fx.n; let w = 0; for (const q of N) if (!q.s) N[w++] = q; N.length = w; this.fx.mot(clamp(x, 30, this.W - 30), Math.max(20, y), txt, genre, corps); }
    /* ---------- le doigt ---------- */
    toucher(x, y) { this.doigt = clamp(x, 4, this.W - 4); if (this.big || !this.c) return null; let r = null, m = 1e9; for (const a of this.ennemis) { if (a.mortT >= 0 || a.hidden) continue; const cx = a.sx - 2, d = Math.abs(x - cx), l = Math.max(17, a.f.front * a.k + 7); if (d > l || y < a.y - Math.max(34, this.hauteur(a) + 10)) continue; if (d < m) { m = d; r = a.i; } } return r == null ? null : 'ennemi:' + r; }
  };
  const BLANC = ['#ffffff', '#ffffff', '#fff6d0', '#5a2a10'], ETEINT = ['#5a3a48', '#38202e', '#160a14'];
  const REGARD = [[0, 0, 2, '#ff3b30'], [1, 1, 4, '#ff3b30'], [2, 2, 4, '#c01a24'], [2, 1, 2, '#ffd0a0'], [17, 0, 2, '#ff3b30'], [14, 1, 4, '#ff3b30'], [13, 2, 4, '#c01a24'], [15, 1, 2, '#ffd0a0']];
})(window);
