/* poses.js : images clés et cuisson des gestes. Un geste = { n, fps, loop, pose(t, tenue) } avec t de 0 à 1 : tout est
   continu, on choisit seulement combien d'images on fige. Les images sont cuites à la demande, puis gardées.
   Chaque personnage ou monstre s'inscrit lui-même dans ACTORS (voir docs/DESSIN.md). */
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Pen, lerp } = RIG, PI = Math.PI;

  const EASE = { l: (t) => t, io: (t) => t * t * (3 - 2 * t), i: (t) => t * t * t, i2: (t) => t * t, o: (t) => 1 - Math.pow(1 - t, 3), b: (t) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); } };
  /* K(t, [[t0, v0], [t1, v1, 'ease'], …]) : v nombre ou tableau */
  function K(t, k) {
    if (t <= k[0][0]) return k[0][1];
    for (let i = 1; i < k.length; i++) if (t <= k[i][0]) { const a = k[i - 1], b = k[i], u = EASE[b[2] || 'io']((t - a[0]) / (b[0] - a[0])); return typeof a[1] === 'number' ? lerp(a[1], b[1], u) : a[1].map((v, j) => lerp(v, b[1][j], u)); }
    return k[k.length - 1][1];
  }

  const ACTORS = {};
  const STORE = new Map(), gk = (g) => (g ? [g.id, g.famille, g.arme, g.armure, g.casque, g.k || 1].join('.') + (g.arme2 >= 0 ? '.' + g.famille2 + g.arme2 : '') + (g.emb ? '.' + g.emb : '') + (g.nu ? '.nu' : '') + (g.sobre ? '.sobre' : '') : ''), tagOf = (kind, g) => kind + '|' + gk(g);
  /* un geste peut avoir une version par famille d'arme (variantes) : passer la tenue pour connaître sa vraie durée et son impact */
  function clipOf(kind, name, g) { const C = ACTORS[kind].clips[name]; return (C && C.variantes && g && g.arme >= 0 && C.variantes[g.famille]) || C; }
  /* une image : pose, dessin, finitions. Fonction pure, donc confiée à l'arrière-plan.
     tenue.k : grossissement (élite 1.25, grand Ilan de l'écran Héros 2) ; le trait reste d'un pixel. */
  function cel(kind, name, g, i) {
    const A = ACTORS[kind], C = clipOf(kind, name, g), k = (g && g.k) || 1, t = C.loop ? i / C.n : i / (C.n - 1); if (A.cuire) { const f = A.cuire(name, t, C.pose(t, g), k); return g && g.aura ? RIG.sublimer(f, g.aura, name, C.loop ? t : t * .99, k) : f; } // une recrue en image : recrues-image.js
    const c = '_P' + k, P = A[c] || (A[c] = new Pen(...A.pen.map((v) => Math.ceil(v * k)))); P.fin = k >= 1.5; P.derriere = 0; P.taille = null; P.clear().light(...A.light); P.base(RIG.xf(0, 0, 0, k)); P.taille = k === 1 ? null : RIG.xf(0, 0, 0, k); // un dessin qui pose lui-même son repère garde la taille demandée
    const m = A.draw(P, C.pose(t, g), g) || {}, meta = {}; for (const n in m) meta[n] = Array.isArray(m[n]) ? m[n].map((v, j) => (j < 2 ? v * k : v)) : m[n];
    if (g && g.sobre && P.derriere && !/^(technique|role)$/.test(name)) for (let i = 0; i < P.ord.length; i++) if (P.mat[i] && P.ord[i] <= P.derriere) { P.mat[i] = 0; P.flag[i] = 0; P.ord[i] = 0; } // en combat, ce qui se tient derrière un Légendaire ne se montre que lorsqu'il agit
    if (P.fin) P.ombres(); P.penombre(); P.finish({ rim: A.rim }); const f = P.frame(g && g.pal ? { meta, pal: g.pal } : { meta }); const q = g && g.patine && RIG.patiner ? RIG.patiner(f, P, k, g.patine) : f; return g && g.aura && q.rgb ? RIG.sublimer(q, g.aura, name, C.loop ? t : t * .99, k) : q;
  }
  RIG.JOBS.cel = cel;
  /* quatre cents personnages ne tiennent pas tous en mémoire : au-delà de PLEIN bandes, on oublie celles qu'on n'a pas regardées depuis longtemps (jamais une bande en cours de dessin) */
  const PLEIN = 420; let tour = 0; function menage() { const l = [...STORE.entries()].filter((x) => tour - x[1].u > 4000 && !x[1].ask.some(Boolean)).sort((a, b) => a[1].u - b[1].u); for (let i = 0; i < l.length && STORE.size > PLEIN * .75; i++) STORE.delete(l[i][0]); }
  function strip(kind, name, g) { const k = name + '|' + tagOf(kind, g); let s = STORE.get(k); if (s) s.u = ++tour; else { if (STORE.size > PLEIN && tour % 50 === 0) menage(); tour++; s = { fr: new Array(clipOf(kind, name, g).n), ask: [], n: 0, u: tour }; STORE.set(k, s); } return s; }
  function want(kind, name, g, i, front) { const s = strip(kind, name, g); if (s.fr[i]) return; if (s.ask[i]) { RIG.hurry(s.ask[i], !front); return; } s.ask[i] = 1; s.ask[i] = RIG.ask('cel', [kind, name, g, i], (f) => { if (!s.fr[i]) s.n++; s.fr[i] = f; s.ask[i] = 0; }, { front, tag: tagOf(kind, g), off: () => { s.ask[i] = 0; } }) || 0; }
  function plan(kind, names, g) { for (const n of names) for (let i = 0; i < clipOf(kind, n, g).n; i++) want(kind, n, g, i); }
  const bake = (kind, name, g, i) => { const s = strip(kind, name, g); if (!s.fr[i]) { s.fr[i] = cel(kind, name, g, i); s.n++; } return s.fr[i]; };
  /* l'image i, ou à défaut sa plus proche voisine déjà prête : l'animation ne bloque jamais le jeu */
  function get(kind, name, g, i) { const s = strip(kind, name, g); if (s.fr[i]) return s.fr[i]; if (RIG.SYNC) return bake(kind, name, g, i); want(kind, name, g, i, true); if (!s.n) return null; for (let d = 1; d < s.fr.length; d++) { const f = s.fr[i - d] || s.fr[i + d]; if (f) return f; } return null; }
  const has = (kind, name, g, i) => !!strip(kind, name, g).fr[i]; // l'image exacte est-elle là ?
  const ready = (kind, name, g) => RIG.SYNC || strip(kind, name, g).n > 3;
  function forget(kind, keep) { const no = (t) => t.startsWith(kind + '|') && !t.endsWith('|' + keep); for (const k of [...STORE.keys()]) if (no(k.slice(k.indexOf('|') + 1))) STORE.delete(k); RIG.drop(no); }
  RIG.CLIPS = { K, EASE, ACTORS, clipOf, cel, bake, get, has, want, plan, ready, forget, gk, STORE };
});
