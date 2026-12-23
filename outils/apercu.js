/* Aperçus sans navigateur.
   node outils/apercu.js geste sortie.png <acteur> <geste,geste…> [zoom=4] [pas=1] [colonnes=8] [tenue]
        tenue d'un humain : id:famille:arme:armure:casque[:k], par exemple maera:lame:3:2:-1 ou ilan:masse:0:-1:-1:2
        (k : grossissement). Pour un monstre, tenue = k, par exemple 1.25 pour une élite.
   node outils/apercu.js poses sortie.png <acteur,acteur…> <geste> [t=0.5] [zoom=4]      une image de chacun, côte à côte
   node outils/apercu.js icones sortie.png [zoom=4] [taille=32]                           tous les objets, tous les métaux
   node outils/apercu.js zone sortie.png <zone> <humeur> [L=195] [H=118] [caméra=0] [zoom=4] [acteurs]
        le décor complet, avec du monde dedans : ilan:lame:1:1:1@46,loup@118,loup:attaque:.4@150   (@ : position en x)
   node outils/apercu.js surface sortie.png <zone> <humeur> <pièce> [zoom=2] [L=195] [H=150]
   node outils/apercu.js recrues sortie.png <qui> [geste=repos] [t=.3] [zoom=3] [métal=1] [colonnes=8]
        qui : un groupe, « tout », des id séparés par des virgules, ou un fichier .json : [{ "e": "escargot", "p": "…", "o": {…}, "a": […], "fam": "lance" }, …]
        métal : −1 rien, 0 à 9, « mixte » (chacun le sien) ou arme:armure:casque, par exemple 3:2:-1. L'ordre des cases s'affiche dans la console.
   node outils/apercu.js mouvements sortie.png <id ou fichier.json> [zoom=2] [métal=1] [gestes]     tous les gestes d'une recrue, huit instants par ligne
   node outils/apercu.js tache sortie.png <JOB> <arguments JSON> [zoom=4]                 n'importe quelle tâche de RIG.JOBS */
'use strict';
const { charge, donnees, png, zone } = require('./dessin.js'); const RIG = charge(), DATA = donnees(), C = RIG.CLIPS;
const [, , quoi, sortie, ...a] = process.argv;
const fond = (n, c = 0xff3a2a22) => new Uint32Array(n).fill(c);
function tenue(t) { const [id, famille, arme, armure, casque, k] = (t || 'ilan:lame:1:1:-1').split(':'); const r = DATA.rivaux.find((x) => x.id === id); return { id, allure: DATA.allures[id] || (r && r.allure) || DATA.allures.ilan, famille: famille || 'lame', arme: +(arme == null ? -1 : arme), armure: +(armure == null ? -1 : armure), casque: +(casque == null ? -1 : casque), k: +(k || 1) }; }
function planche(fr, z, nc, info) {
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0; for (const f of fr) { x0 = Math.max(x0, f.ax); x1 = Math.max(x1, f.w - f.ax); y0 = Math.max(y0, f.ay); y1 = Math.max(y1, f.h - f.ay); }
  const cw = x0 + x1 + 4, ch = y0 + y1 + 4; nc = Math.min(nc, fr.length); const nr = Math.ceil(fr.length / nc), W = cw * nc, H = ch * nr, buf = fond(W * H);
  fr.forEach((f, i) => { const X = (i % nc) * cw + x0 + 2, Y = ((i / nc) | 0) * ch + y0 + 2; for (let x = 0; x < cw; x++) buf[Math.min(H - 1, Y) * W + (i % nc) * cw + x] = 0xff50403a; RIG.draw(buf, W, H, f, X, Y, { rim: [150, 200, 235], rimK: .45 }); });
  png(sortie, W, H, buf, z); console.log(`${fr.length} images, ${W * z} × ${H * z}, case ${cw} × ${ch}${info || ''}`);
}
if (quoi === 'geste') {
  const [kind, gestes, z = 4, pas = 1, col = 8, t] = a, g = kind === 'humain' ? tenue(t) : t ? { k: +t } : null, fr = [], t0 = Date.now();
  for (const c of gestes.split(',')) { if (!C.clipOf(kind, c)) { console.error('geste absent :', c, '— présents :', Object.keys(C.ACTORS[kind].clips).join(', ')); process.exit(1); } for (let i = 0; i < C.clipOf(kind, c, g).n; i += +pas) fr.push(C.bake(kind, c, g, i)); }
  const pen = C.ACTORS[kind].pen.map((v) => v * ((g && g.k) || 1)), coupe = fr.some((f) => f.ax >= pen[2] - 1 || f.w - f.ax >= pen[0] - pen[2] - 1 || f.ay >= pen[3] - 1 || f.h - f.ay >= pen[1] - pen[3]);
  planche(fr, +z, +col, `, ${((Date.now() - t0) / fr.length).toFixed(1)} ms par image${coupe ? ' — ATTENTION : le dessin touche le bord du tampon (pen)' : ''}`);
} else if (quoi === 'poses') {
  const [kinds, geste, t = .5, z = 4] = a; planche(kinds.split(',').map((k) => { const c = C.clipOf(k.includes(':') ? 'humain' : k, geste); return C.bake(k.includes(':') ? 'humain' : k, geste, k.includes(':') ? tenue(k) : null, Math.min(c.n - 1, Math.floor(+t * c.n))); }), +z, 8);
} else if (quoi === 'icones') {
  const z = +(a[0] || 4), n = +(a[1] || 32), K = ['lame', 'masse', 'jumelles', 'lance', 'armure', 'casque', 'anneau'], c = n + 4, W = c * 10, H = c * K.length, buf = fond(W * H, 0xff3a2420);
  K.forEach((k, j) => { for (let t = 0; t < 10; t++) RIG.draw(buf, W, H, RIG.ITEMS.item(k, t, n), t * c + c / 2, j * c + c / 2, {}); }); png(sortie, W, H, buf, z); console.log(W * z, '×', H * z);
} else if (quoi === 'zone') {
  const [nom, hum, L = 195, H = 118, cam = 0, z = 4, gens = ''] = a, st = zone(RIG, nom, hum, +L, +H, +cam, 1.3, (st, M) => {
    for (const q of gens.split(',').filter(Boolean)) { const [qui, x] = q.split('@'), p = qui.split(':'), h = !C.ACTORS[p[0]], k = h ? 'humain' : p[0], g = h ? tenue(qui) : null, cl = (!h && p[1]) || 'repos', n = C.clipOf(k, cl).n; RIG.draw(st.px, st.W, st.H, C.bake(k, cl, g, Math.min(n - 1, Math.floor(+(p[2] && !h ? p[2] : .3) * n))), +x, st.H - 20, { rim: M.light, rimK: .45 }); }
  }); png(sortie, st.W, st.H, st.px, +z); console.log(st.W * z, '×', st.H * z);
} else if (quoi === 'surface') {
  const [zone, hum, piece, z = 2, L = 195, H = 150] = a, Z = RIG.ZONES[zone], s = Z.parts[piece](Z.moods[hum], { W: +L, H: +H, moon: Z.astre(+L, Math.round((H - 150) * .3), hum === 'boss') }); const px = s.px.slice(); for (let i = 0; i < px.length; i++) if (!(px[i] >>> 24)) px[i] = 0xff503050; png(sortie, s.w, s.h, px, +z); console.log(s.w, '×', s.h);
} else if (quoi === 'recrues' || quoi === 'mouvements') {
  const RC = RIG.RC, [qui, ...b] = a, L = (/\.json$/.test(qui) ? JSON.parse(require('fs').readFileSync(qui, 'utf8')) : qui === 'tout' ? DATA.recrues : DATA.groupes.some((g) => g.id === qui) ? DATA.recrues.filter((r) => r.g === qui) : qui.split(',').map((i) => DATA.recrue[i] || (console.error('recrue inconnue : ' + i), null)).filter(Boolean)).map((r, i) => Object.assign({ id: 'essai' + i, fam: 'lame' }, r));
  const eq = (m, r, i) => { const pl = (DATA.especes[r.e] || {}).places || DATA.ordre, [x, y, z] = m === 'mixte' ? [i % 10, (i * 3 + 1) % 10, i % 3 ? -1 : (i * 7) % 10] : m.includes(':') ? m.split(':').map(Number) : [+m, +m, -1]; return { arme: x, arme2: pl.filter((q) => q === 'arme').length > 1 ? x : undefined, armure: pl.includes('armure') ? y : -1, casque: pl.includes('casque') ? z : -1 }; };
  const touche = (r, f, g) => { const pen = C.ACTORS[RC.kind(r)].pen.map((v) => v * g.k); return f.ax >= pen[2] - 1 || f.w - f.ax >= pen[0] - pen[2] - 1 || f.ay >= pen[3] - 1 || f.h - f.ay >= pen[1] - pen[3] - 1; }, t0 = Date.now();
  if (quoi === 'recrues') { const [geste = 'repos', t = .3, z = 3, m = '1', col = 8] = b, bord = [], fr = L.map((r, i) => { const g = RC.tenue(r, eq(m, r, i)), k = RC.kind(r), c = C.clipOf(k, geste, g), f = C.cel(k, geste, g, Math.min(c.n - 1, Math.floor(+t * c.n))); if (touche(r, f, g)) bord.push(r.id); return f; }); planche(fr, +z, +col, `, ${((Date.now() - t0) / fr.length).toFixed(1)} ms par image${bord.length ? ' — ATTENTION, touche le bord du tampon : ' + bord.join(', ') : ''}`); for (let i = 0; i < L.length; i += +col) console.log(L.slice(i, i + +col).map((r) => r.nom ? `${r.nom} (${r.id})` : r.id).join(' | ')); }
  else { const [z = 2, m = '1', gs = 'repos,course,marche,coup1,coup2,technique,joie,touche,parle,dort'] = b, r = L[0], g = RC.tenue(r, eq(m, r, 0)), k = RC.kind(r), fr = []; let bord = ''; for (const n of gs.split(',')) { const c = C.clipOf(k, n, g); if (!c) { console.log('geste absent : ' + n); continue; } for (let j = 0; j < 8; j++) { const f = C.cel(k, n, g, Math.min(c.n - 1, Math.floor(j / 8 * c.n))); if (touche(r, f, g)) bord = ' — ATTENTION, touche le bord du tampon : ' + n; fr.push(f); } } planche(fr, +z, 8, `, ${((Date.now() - t0) / fr.length).toFixed(1)} ms par image${bord}`); }
} else if (quoi === 'tache') {
  const [job, args, z = 4] = a, r = RIG.JOBS[job](...JSON.parse(args)), s = r.mat ? RIG.flatten(r) : r, px = s.px.slice(); for (let i = 0; i < px.length; i++) if (!(px[i] >>> 24)) px[i] = 0xff3a2420; png(sortie, s.w, s.h, px, +z); console.log(s.w, '×', s.h);
} else console.log(require('fs').readFileSync(__filename, 'utf8').split('*/')[0]);
