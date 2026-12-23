/* acteurs.js : ce que toutes les scènes partagent. Acteur : quelqu'un qui joue des gestes. Monde : un décor en parallaxe.
   Scene : la base (temps, secousse, arrêt sur image, ralenti, éclair, lumières brèves, voile). */
(function (root) {
  'use strict';
  const RIG = root.RIG, { CLIPS, ZONES, FX, c32, clamp, toCanvas, hex, glow } = RIG, { K } = CLIPS;

  /* ---------- petits objets de butin, dessinés à la main ---------- */
  function icon(rows, key) { const w = rows[0].length, s = { w: w + 2, h: rows.length + 2, px: new Uint32Array((w + 2) * (rows.length + 2)) }; rows.forEach((r, y) => [...r].forEach((ch, x) => { if (key[ch]) s.px[(y + 1) * s.w + x + 1] = c32(key[ch]); })); const o = s.px.slice(); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!o[y * s.w + x]) { const n = (x > 0 && o[y * s.w + x - 1]) || (x < s.w - 1 && o[y * s.w + x + 1]) || (y > 0 && o[(y - 1) * s.w + x]) || (y < s.h - 1 && o[(y + 1) * s.w + x]); if (n) s.px[y * s.w + x] = c32(key.k); } return s; }
  const LOOT = {
    or: icon(['.aab.', 'abbac', 'abcac', 'abbbc', '.bcc.'], { a: '#fff0a0', b: '#ffc83c', c: '#c07a1c', k: '#3a1a10' }),
    // composants, dans l'ordre des zones : gelée, croc, membrane, éclat runique, plaque maudite, écaille, larme de nuit
    c0: icon(['..a..', '.abb.', 'abbbc', 'abbcc', '.bcc.'], { a: '#eafff4', b: '#69d9b3', c: '#17706e', k: '#06222e' }),
    c1: icon(['aa...', 'bab..', '.bab.', '..bab', '..bba', '...b.'], { a: '#fffbe8', b: '#c9c2b4', k: '#2a2236' }),
    c2: icon(['a...b', 'ab.bc', 'abbbc', '.bcc.', '..c..'], { a: '#e8b0c8', b: '#a85a86', c: '#5a2a54', k: '#1c0a20' }),
    c3: icon(['..a..', '.abb.', 'abdbc', '.bdc.', '.bcc.', '..c..'], { a: '#e8f2ff', b: '#8a94b4', c: '#4a5272', d: '#58ebff', k: '#141626' }),
    c4: icon(['aaaab', 'abbbc', 'abdbc', '.bbc.', '..c..'], { a: '#8a86a8', b: '#4a4664', c: '#2a2740', d: '#b06bff', k: '#0c0a16' }),
    c5: icon(['.aab.', 'abbbc', 'abbcc', '.bcc.', '..c..'], { a: '#ffe8a8', b: '#ff9a3c', c: '#b0401c', k: '#3a0c10' }),
    c6: icon(['..a..', '..a..', '.abb.', 'abbbc', 'abbcc', '.bcc.'], { a: '#e8f6ff', b: '#6a7ae0', c: '#2c2a7c', k: '#0a0a24' }),
    noyau: icon(['.aa.bb.', 'aabbbcc', 'abbdbcc', '.bbbcc.', '..bcc..', '...c...'], { a: '#ffd0b0', b: '#ff5a48', c: '#a8182c', d: '#fff4d8', k: '#2a0612' }),
  };
  for (const A of Object.values(CLIPS.ACTORS)) for (const k in (A.fight || {}).sprites || {}) LOOT[k] = icon(...A.fight.sprites[k]);

  const NONE = { w: 0, h: 0, ax: 0, ay: 0, mat: [], meta: { mouth: [0, 0], eye: [0, 0], chest: [0, 0], nose: [0, 0] } }; // rien n'est encore dessiné

  /* ---------- un personnage ou un monstre ---------- */
  class Acteur {
    constructor(kind, x, y, tenue) { Object.assign(this, { kind, tenue: tenue || null, x, y, t: 0, clip: 'repos', speed: 1, flash: 0, ko: 0, dash: 0, dissolve: 0, hidden: false, flip: false }); }
    /* o : speed ; hit : appelé à l'instant de l'impact ; reach : avance (px) pendant le coup ; fin : appelé à la fin */
    play(clip, o = {}) { const C = CLIPS.clipOf(this.kind, clip, this.tenue); if (!C) return this; this.clip = clip; this.C = C; this.t = o.t || 0; this.speed = o.speed || 1; this.onHit = o.hit; this.onEnd = o.fin; this.reach = o.reach || 0; this.done = false; return this; }
    /* joue un coup dont l'impact tombe dans « dans » secondes */
    coup(clip, dans, o = {}) { const C = CLIPS.clipOf(this.kind, clip, this.tenue); if (!C) return this; const h = (C.hit || .4) * C.n / C.fps; return this.play(clip, Object.assign({ speed: clamp(h / Math.max(.05, dans), .5, 3.4) }, o)); }
    get frame() { const C = this.C || CLIPS.clipOf(this.kind, this.clip, this.tenue), i = C.loop ? Math.floor(this.t * C.n) % C.n : Math.min(C.n - 1, Math.floor(this.t * C.n)); return (this.last = CLIPS.get(this.kind, this.clip, this.tenue, i) || this.last || NONE); }
    get dur() { return this.C.n / this.C.fps; }
    get fiche() { return CLIPS.ACTORS[this.kind].fight || {}; }
    update(dt) {
      if (!this.C) this.play(this.clip); const C = this.C, p = this.t; this.t += dt * this.speed / this.dur;
      if (this.onHit && p < C.hit && this.t >= C.hit) { const f = this.onHit; if (!C.loop) this.onHit = null; f(); }
      if (C.loop) this.t %= 1; else if (this.t >= 1) { const f = this.onEnd; this.onEnd = null; this.done = true; if (C.next) { this.play(C.next); this.done = true; } else this.t = .9999; if (f) f(); }
      this.dash = this.reach ? this.reach * K(clamp(this.t, 0, 1), this.path || C.path || Acteur.PATH) : 0; if (this.clip === 'repos') { this.reach = 0; this.dash = 0; }
      this.flash = Math.max(0, this.flash - dt * 9); this.ko *= Math.exp(-dt * 9); if (Math.abs(this.ko) < .2) this.ko = 0;
    }
    get sx() { return this.x + this.dash + this.ko; }
    get hop() { return this.reach && this.t > .66 && this.t < .95 ? -Math.sin((this.t - .66) / .29 * Math.PI) * 5 : 0; }
    /* point nommé du dernier dessin (eye, mouth, chest, light…) en coordonnées de scène */
    point(nom) { const m = this.frame.meta, q = m && m[nom]; return q ? [this.sx + (this.flip ? -q[0] : q[0]), this.y + this.hop + q[1]] : [this.sx, this.y - 24]; }
    dessine(px, W, H, o = {}, dx = 0, dy = 0) { if (!this.hidden) RIG.draw(px, W, H, this.frame, this.sx + dx, this.y + this.hop + dy, Object.assign({ flip: this.flip, dissolve: this.dissolve }, o)); }
    /* fait cuire ces gestes d'avance, en arrière-plan */
    prepare(gestes) { CLIPS.plan(this.kind, gestes.filter((g) => CLIPS.clipOf(this.kind, g)), this.tenue); return this; }
  }
  Acteur.PATH = [[0, 0], [.24, -.08, 'o'], [.375, 1, 'i2'], [.65, 1.02], [.94, 0], [1, 0]];

  /* ---------- le décor d'une zone, monté quand toutes ses pièces sont prêtes ---------- */
  const MONDES = new Map();
  class Monde {
    constructor(W, H, zone, humeur, moon, c) { const M = (this.M = ZONES[zone].moods[humeur]); this.W = W; this.H = H; this.moon = moon; this.vig = c.vig; this.foot = c.foot; Object.assign(this, ZONES[zone].compose(c, { W, H, M, moon })); }
    couche(st, l, cam, t, dy) { if (typeof l === 'function') l(st, cam, t, dy); else st.tile(l.c, (l.x || 0) - cam * (l.k || 0) + (l.v ? t * l.v : 0), (l.y || 0) + (l.still ? 0 : dy)); }
    fond(st, cam, t, dy = 0) { for (const l of this.back) this.couche(st, l, cam, t, dy); if (dy < 0) { st.ctx.fillStyle = this.base; st.ctx.fillRect(0, st.H + dy, st.W, -dy); } st.ctx.drawImage(this.vig, 0, 0); }
    devant(st, cam, t, dy = 0) { for (const l of this.front) this.couche(st, l, cam, t, dy); st.ctx.drawImage(this.foot, 0, 0); }
  }
  /* cb(monde) quand il est prêt ; l'astre suit la hauteur de l'écran */
  function monde(W, H, zone, humeur, cb) {
    const Z = ZONES[zone]; if (!Z) return; const dy = H - 150, moon = Z.astre(W, Math.round(dy < 0 ? dy * .62 : dy * .3), humeur === 'boss'), key = [W, H, zone, humeur].join(), deja = MONDES.get(key); if (deja) return cb(deja);
    const noms = Object.keys(Z.parts), c = {}; let n = noms.length;
    for (const p of noms) RIG.ask('zone', [zone, p, humeur, { W, H, moon }], (s) => { c[p] = toCanvas(s); if (--n) return; const w = new Monde(W, H, zone, humeur, moon, c); if (MONDES.size > 4) MONDES.delete(MONDES.keys().next().value); MONDES.set(key, w); cb(w); });
  }

  /* ---------- la base d'une scène ---------- */
  class Scene {
    constructor(vue, params) { this.vue = vue; this.st = vue.st; this.params = params || {}; this.fx = new FX(); this.t = 0; this.cam = 0; this.shake = 0; this.stop = 0; this.slow = 0; this.white = 0; this.whiteC = '#fff2d0'; this.lights = []; this.veil = RIG.SYNC ? 0 : 1; }
    get s() { return this.vue.s; }              // la partie (à lire, jamais à modifier)
    get p() { return this.vue.partage; }        // ce que l'interface raconte à la scène
    get W() { return this.st.W; }
    get H() { return this.st.H; }
    get calme() { return RIG.reduced(); }
    get pret() { return true; }                 // faux : on montre les trois braises
    entrer() {} sortir() {} taille() {} evenement() {} avancer() {} dessiner() {}
    toucher() { return null; }                  // (x, y) en pixels de scène → identifiant touché, ou null

    secouer(a) { if (!this.calme) this.shake = Math.max(this.shake, a); }
    arret(s) { this.stop = Math.max(this.stop, s); }
    ralenti(s) { this.slow = Math.max(this.slow, s); }
    eclair(a, col) { if (!this.calme) { this.white = Math.max(this.white, a); this.whiteC = col || '#fff2d0'; } }
    lueur(x, y, col, i = 1, r = 40, vie = .25) { this.lights.push({ x, y, z: 14, r, c: hex(col), i, i0: i, vie, t: 0, col }); }
    get dx() { return this.shake ? Math.round(Math.sin(this.t * 91) * this.shake) : 0; }
    get dy() { return this.shake ? Math.round(Math.cos(this.t * 77) * this.shake * .7) : 0; }

    /* appelé par la vue : gère le temps (arrêt sur image, ralenti), puis avancer(dt) */
    tic(dt) {
      this.t += dt; if (!this.pret) return; if (this.veil > 0) this.veil = Math.max(0, this.veil - dt * 3.4);
      this.shake *= Math.exp(-dt * 9); if (this.shake < .3) this.shake = 0; this.white = Math.max(0, this.white - dt * 4);
      for (const l of this.lights) { l.t += dt; l.i = l.i0 * Math.max(0, 1 - l.t / l.vie); } if (this.lights.length) this.lights = this.lights.filter((l) => l.t < l.vie);
      if (this.stop > 0) { this.stop -= dt; this.fx.update(dt * .25); this.avancer(0, dt); return; }
      let k = 1; if (this.slow > 0) { this.slow -= dt; k = .4; } this.avancer(dt * k, dt); this.fx.update(dt * k);
    }
    /* appelé par la vue : le dessin de la scène, puis l'éclair et le voile par-dessus */
    peindre() {
      const { ctx, W, H } = this.st; if (!this.pret) return RIG.waiting(ctx, W, H, this.t); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; this.dessiner(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      if (this.white > 0) { ctx.globalAlpha = Math.min(1, this.white) * .8; ctx.fillStyle = this.whiteC; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; } if (this.veil > 0) RIG.veil(ctx, W, H, this.veil);
    }
    /* halos des lumières brèves, en additif */
    halos(dx = 0, dy = 0) { const { ctx } = this.st; ctx.globalCompositeOperation = 'lighter'; for (const l of this.lights) if (l.i > .15) { const r = l.r > 40 ? 30 : 20; ctx.globalAlpha = Math.min(1, l.i) * .55; ctx.drawImage(glow(r, l.col, .5), Math.round(l.x + dx) - r, Math.round(l.y + dy) - r); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }

  /* tenue d'un personnage : { id, allure, famille, arme, armure, casque } ; −1 = rien */
  const D = () => root.DATA, tenue = (id, o) => { const r = D().rivaux.find((x) => x.id === id); const q = Object.assign({ id, allure: (r && r.allure) || D().allures[id] || D().allures.ilan, famille: 'lame', arme: -1, armure: -1, casque: -1 }, r ? { famille: r.famille, arme: r.metal } : null, o); for (const k of ['arme', 'armure', 'casque']) q[k] = Math.min(9, q[k]); return q; }; // dix métaux dessinés ; au-delà, dans le Puits, on garde le dernier
  const tenueIlan = (s, essai) => { const o = (k) => (essai && essai.slot === k ? essai : s && s.porte[k] ? s.objets.find((x) => x.id === s.porte[k]) : null), a = o('arme'), b = o('armure'), c = o('casque'), t = tenue('ilan', { famille: (a && a.famille) || 'lame', arme: a ? a.t : -1, armure: b ? b.t : -1, casque: c ? c.t : -1 }); if (a && a.emb) t.emb = a.emb; return t; }; // essai : une pièce qu'on imagine portée ; emb : l'arme emblématique qu'il tient
  /* un membre de la guilde, avec ce qu'il porte vraiment (J.guilde.tenue) : new Acteur(RIG.genreMembre(id), x, y, RIG.tenueMembre(s, id, k)). Un corps que personne n'a encore dessiné devient un passant. */
  const deNuit = (id) => (typeof id === 'string' && id.startsWith('ombre:') ? id.slice(6) : ''); // « ombre:loup » : l'ombre relevée d'un monstre (J.ombres), qui se bat avec nous
  const tenueNuit = (k) => { const g = !!D().boss[k]; return { id: 'nuit', ombre: k, arme: -1, armure: -1, casque: -1, k: g ? D().ombres.taille : 1 }; };
  const genreMembre = (id) => { const n = deNuit(id); if (n) return CLIPS.ACTORS[n] ? n : 'loup'; const r = D().recrue && D().recrue[id], k = r && RIG.RC ? RIG.RC.kind(r) : 'humain'; return CLIPS.ACTORS[k] ? k : 'humain'; };
  const tenueMembre = (s, id, k) => {
    const n = deNuit(id); if (n) return tenueNuit(n);
    const r = D().recrue && D().recrue[id], g = root.Jeu.guilde.tenue(s, id), e = { famille: g.famille }; for (const c of ['arme', 'armure', 'casque']) e[c] = Math.min(9, g[c]); if (g.emb) e.emb = g.emb; if (g.arme2 >= 0) { e.arme2 = Math.min(9, g.arme2); e.famille2 = g.famille2; }
    if (r && RIG.RC && (r.e === 'gens' || genreMembre(id) !== 'humain')) return RIG.RC.tenue(r, e, k); const t = tenue(id, e); if (k) t.k = k; return t;
  };
  /* en scène (chasse, salle, cité, voyage) : à une taille qui laisse voir les autres, et sans ce qui se tient derrière lui, sauf quand il agit. Les fiches et les cartes montrent tout */
  const enScene = (t, id) => { const r = D().recrue && D().recrue[id]; if (r && r.r >= 4) { t.sobre = 1; const k = (RIG.TAILLES || {})[id]; if (k) t.k = (t.k || 1) * k; } return t; };
  const tenueAmi = (s, id) => { const U = root.Jeu.guilde; if (!D().clients[id] || U.est(s, id)) return enScene(tenueMembre(s, id), id); const g = U.tenue(s, id); return tenue(id, { famille: g.famille, arme: Math.max(0, g.arme), armure: g.armure }); }; // un client qui n'est pas de la guilde vient au moins avec une arme de cuivre

  /* celui que l'on affronte pour sa quête : sa propre allure, une arme de la force du duel, et la pièce qu'on lui a forgée. Un Divin est plus grand que nature. */
  const COLOSSES = new Set(['gaia', 'ocean', 'atlas', 'hyperion', 'cronos', 'rhea', 'loki', 'quetzalcoatl', 'ra']); // déjà immenses : les agrandir encore cacherait leur tête derrière la jauge
  const tenueLegende = (s, id) => {
    const r = D().recrue[id], q = s && s.guilde.quetes[id], z = Math.min(9, q ? q.z : 5), p = q && q.p, e = { famille: r.fam, arme: z }, k = r.r === 5 ? (COLOSSES.has(id) ? 1.05 : 1.25) : 1; if (p) { e[p.slot] = Math.min(9, p.t); if (p.slot === 'arme') e.famille = p.famille; }
    if (r && RIG.RC && (r.e === 'gens' || genreMembre(id) !== 'humain')) return RIG.RC.tenue(r, e, k); const t = tenue(id, e); t.k = k; return t;
  };

  RIG.SCENES = {};
  Object.assign(RIG, { Acteur, Monde, monde, Scene, LOOT, spriteLettres: icon, tenue, tenueIlan, tenueAmi, tenueMembre, enScene, tenueLegende, genreMembre, tenueNuit });
})(window);
