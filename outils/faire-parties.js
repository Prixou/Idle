/* Fabrique outils/parties.js : des parties à différents moments du jeu, jouées par le joueur simulé, pour les aperçus et les essais. */
'use strict';
const fs = require('fs'), path = require('path'), { Robot } = require('../tests/robot.js'), J = require('../tests/moteur.js'), P = (() => { try { return require('./parties.js'); } catch (e) { return {}; } })();
const garde = (nom, s) => { P[nom] = J.ecrire(s); const c = s.chasse; console.log(nom.padEnd(10), 'vie', s.vie, '| zone', c.zone + 1, 'étape', c.etape, '| dette', J.dette.reste(s), '|', s.classe ? 'classe' : 'sans classe', '| niveau', J.niveau(s), '| objets', s.objets.length, '| or', Math.round(s.or), '|', (P[nom].length / 1024).toFixed(1), 'ko'); };
const jusque = (r, test, max = 90) => { for (let i = 0; i < max * 4 && !test(r.s); i++) r.session(.25); return r.s; };
P.neuve = J.ecrire(J.nouvelle(0));
const lot = process.argv[2] || 'tout', t0 = Date.now(); let r;
if (lot !== 'long' && lot !== 'guilde') {
  r = new Robot(3);
  garde('debut', jusque(r, (s) => s.forges >= 2, 5));
  garde('dette', jusque(r, (s) => J.dette.reste(s) <= 250 && s.dette.comptoir, 15));
  garde('zone2', jusque(r, (s) => s.chasse.zoneMax >= 1 && s.livraisons >= 2, 20));
  garde('classe', jusque(r, (s) => s.classe, 30));
  garde('zone4', jusque(r, (s) => s.chasse.zoneMax >= 3, 40));
}
if (lot !== 'court' && lot !== 'guilde') { r = new Robot(5); r.jouer(1, 20, 4); garde('jour2', r.s); r.jouer(2, 4, 4); garde('jour4', r.s); r.jouer(3, 4, 4); garde('jour7', r.s); }
/* La guilde à trois moments, bâtie sur les parties d'au-dessus avec le vrai moteur et les vraies fiches. « node outils/faire-parties.js guilde » ne refait que celles-là.
   guilde1 : fondée depuis vingt minutes, 4 membres, deux candidats à la porte ; guilde2 : niveau 8, 25 membres, deux équipes en route, un rapport à lire, deux au repos ;
   guilde3 : niveau 17, 150 membres, quatre sièges, deux Titans au mur et un troisième entamé. */
function guildes() {
  const U = J.guilde, M = J.missions, D = J.D, G = D.guilde, H = 3600, JOUR = 86400, vit = (s, sec) => { for (; sec > 0; sec--) J.avancer(s, 1); for (const e of J.evenements(s)) if (e.type === 'scene') J.histoire.lire(s, e.id); };
  const lire = (nom, graine) => { J.semer(graine); const s = J.relire(P[nom], 0); if (!s.vu) { s.cree = new Date(2026, 0, 5, 8).getTime(); s.vu = s.cree + 2 * JOUR * 1000; } s.chasse.ouverte = true; return s; };
  /* une pièce d'occasion : le métal et la qualité varient, la famille est la sienne presque toujours */
  const piece = (s, id, slot, bas, haut) => { const f = J.h() < .85 ? D.recrue[id].fam : J.parmi(D.ordreFamilles), o = J.forge.creer(s, { slot, famille: slot === 'arme' ? f : undefined, t: Math.max(0, Math.round(bas + (haut - bas) * J.h())), q: [0, 1, 1, 2, 2, 2, 3, 3, 4][Math.floor(J.h() * 9)], plus: Math.floor(J.h() * J.h() * 8) }); o.neuf = false; o.vecu = Math.floor(J.h() * 30); return o; };
  const habille = (s, id, bas, haut, plein) => { const m = s.guilde.membres[id]; U.places(id).forEach((slot, i) => { if (!m.e[i] && J.h() < (slot === 'arme' ? plein + .2 : plein)) m.e[i] = piece(s, id, slot, bas, haut); }); return m; };
  /* des gens de tous les coins et de toutes les espèces : le moins représenté d'abord */
  const recrute = (s, n, voies, o) => {
    const vu = {}, ici = new Set(U.liste(s)); for (const id of ici) vu[D.recrue[id].e] = 1; const l = D.recrues.filter((r) => !ici.has(r.id) && !D.clients[r.id] && r.z <= s.chasse.zoneMax && r.r <= o.rare && (!r.v || J.h() < voies)); let k = 0;
    while (U.nb(s) < n && l.length) { let b = 0, v = 1e9; for (let i = 0; i < l.length; i++) { const x = (vu[l[i].e] || 0) * 3 + (vu['g' + l[i].g] || 0) + l[i].r * .8 + J.h() * 5; if (x < v) { v = x; b = i; } } const r = l.splice(b, 1)[0]; vu[r.e] = (vu[r.e] || 0) + 1; vu['g' + r.g] = (vu['g' + r.g] || 0) + 1; U.admettre(s, r.id, r.v ? 'voie' : 'porte'); U.recruter(s, r.id); const m = habille(s, r.id, o.bas, o.haut, o.plein); m.xp = Math.round(U.seuil(Math.max(1, Math.round(o.niv * (.35 + .65 * J.h()))))); m.n = Math.floor(J.h() * o.n); k++; }
    U.liste(s).forEach((id, i, t) => { const m = s.guilde.membres[id]; m.d = Math.round(s.guilde.fondee + (s.vu - s.guilde.fondee) * Math.sqrt((i + 1) / (t.length + 1))); }); return k;
  };
  const reve = (s, id, et, t, q) => { const m = s.guilde.membres[id], slot = U.places(id)[Math.floor(J.h() * U.places(id).length)]; m.et = et; if (et < 3) m.env = { slot, famille: slot === 'arme' ? D.recrue[id].fam : undefined, t, q }; };
  const part = (s, n) => { let k = 0; for (const m of M.tableau(s)) { if (k >= n) break; const ids = M.conseil(s, m); if (ids.length && M.partir(s, m.id, ids).ok) k++; } return k; };
  let s;

  s = lire('zone4', 11); s.vu += 20 * 60 * 1000; U.fonder(s, 'Les Mains Noires', [0, 1, 0, 2]); s.guilde.fondee = s.vu - 20 * 60 * 1000; for (const c of s.guilde.porte.slice()) U.admettre(s, c.id); s.guilde.porte.forEach((c) => { c.prix = { t: 'rien' }; });
  for (const c of s.guilde.porte.slice()) U.recruter(s, c.id); recrute(s, 4, 0, { rare: 1, bas: 0, haut: 2, plein: .3, niv: 1, n: 0 }); U.liste(s).forEach((id, i) => { s.guilde.membres[id].d = s.guilde.fondee + i * 4 * 60 * 1000; }); U.toutAuMieux(s); vit(s, 3); U.hater(s, 1e6); vit(s, 3); U.hater(s, 1e6); vit(s, 3); s.guilde.porte = s.guilde.porte.slice(0, 2); garde('guilde1', s);

  s = lire('jour2', 12); s.vu += 1.4 * JOUR * 1000; U.fonder(s, 'La Dernière Chaise', [2, 3, 6, 11]); s.guilde.fondee = s.vu - 1.4 * JOUR * 1000; s.guilde.porte = []; for (const id of U.liste(s)) habille(s, id, 3, 5, .8); recrute(s, 25, .12, { rare: 3, bas: 1, haut: 5, plein: .72, niv: 14, n: 12 }); s.guilde.xp = 3900; s.guilde.sieges = [1, 1, 0, 0, 0, 0]; vit(s, 3);
  part(s, 1); { const e = s.guilde.encours[0]; if (e) { e.reste = 1; vit(s, 4); } } { const tous = U.libres(s), l = Array.from({ length: 13 }, (_, i) => tous[i % tous.length]); for (const [i, r] of [[2, .6], [7, 1.7]]) s.guilde.membres[l[i]].rep = r * H; reve(s, l[4], 0, 4, 2); reve(s, l[9], 1, 5, 2); s.guilde.membres[l[12]].et = 1; } part(s, 2); U.hater(s, 1e6); vit(s, 3); s.guilde.porte = s.guilde.porte.slice(0, 1); garde('guilde2', s);

  s = lire('jour7', 13); s.vu += 6 * JOUR * 1000; U.fonder(s, 'Le Marteau Têtu', [6, 5, 3, 1]); s.guilde.fondee = s.vu - 6 * JOUR * 1000; s.guilde.porte = []; for (const id of U.liste(s)) habille(s, id, 6, 8, 1); recrute(s, 150, .55, { rare: 4, bas: 3, haut: 8, plein: .86, niv: 38, n: 60 }); s.guilde.xp = 30000; s.guilde.sieges = [1, 1, 1, 1, 0, 0]; Object.assign(s.guilde.faits, { titans: 2, 'trophee-loup': 1, 'trophee-gelee': 1 }); vit(s, 3);
  U.liste(s).forEach((id, i) => { if (i % 9 === 4) reve(s, id, i % 4, 7, 3); else if (i % 7 === 2) s.guilde.membres[id].et = 1 + (i % 3); if (i % 40 === 17) s.guilde.membres[id].rep = (1 + i / 60) * H; }); part(s, 3); { const t = M.titan(s); if (t) { M.assaut(s, U.libres(s).slice(0, 5)); const g = s.guilde.titan; g.pv = Math.round(g.max * .62); g.paliers = 1; } } U.hater(s, 1e6); vit(s, 3); s.guilde.porte = s.guilde.porte.slice(0, 2); garde('guilde3', s);
  for (const n of ['guilde1', 'guilde2', 'guilde3']) { const x = J.relire(P[n], Date.now()), g = x && x.guilde; if (!g || !g.fondee) throw new Error(n + ' : illisible'); console.log(n, ':', U.nb(x), 'membres, niveau', U.niveau(x), '| porte', g.porte.map((c) => c.id + ' ' + c.prix.t).join(', '), '| en route', g.encours.map((e) => e.qui.length).join('+') || 0, '| rapports', g.rapports.length, '| repos', U.liste(x).filter((id) => g.membres[id].rep > 0).length, '| sièges', g.sieges.join(''), '| Titan', g.titan.id || '—', Math.round(g.titan.pv / (g.titan.max || 1) * 100) + ' %'); }
}
if (lot !== 'long') guildes();
console.log(((Date.now() - t0) / 1000).toFixed(1), 's');
fs.writeFileSync(path.join(__dirname, 'parties.js'), '/* Fabriqué par outils/faire-parties.js : ne pas modifier à la main. */\nvar PARTIES = ' + JSON.stringify(P, null, 1) + ';\nif (typeof module !== "undefined") module.exports = PARTIES;\n');
