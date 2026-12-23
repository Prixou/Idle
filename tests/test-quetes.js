/* Contrôles des quêtes de légende : ouverture, épreuve, offrande, duel, doubles, absences, sauvegarde. Usage : node tests/test-quetes.js [un mot du nom d'un contrôle] */
'use strict';
const assert = require('assert'), J = require('./moteur.js'), { D, R, forge: F, guilde: U, quetes: Q, combat: C, appel: A } = J, DQ = D.quetes, eq = assert.strictEqual;
let ok = 0; const filtre = process.argv[2], essai = (nom, f) => { if (filtre && !nom.includes(filtre)) return; try { f(); ok++; } catch (e) { console.log(`✗ ${nom}\n   ${e.stack.split('\n').slice(0, 5).join('\n   ')}`); process.exitCode = 1; } };
const HEURE = (h, j) => new Date(2026, 11, 23 + (j || 0), h).getTime();
function partie(z, h) {
  const s = J.nouvelle(HEURE(h === undefined ? 14 : h)); s.vu = s.cree; s.classe = z >= 3; s.dette = { etabli: true, comptoir: true, atelier: true }; s.or = 1e6; s.eclats = 1000; s.chasse.ouverte = true; s.chasse.zoneMax = z; s.chasse.sommet = Array(z + 1).fill(10);
  for (let i = 0; i <= z; i++) for (const k of D.ordre) s.plans[k + i] = 1; for (const f of D.ordreFamilles) s.familles[f] = 1; J.touche(s); assert(U.fonder(s, 'Les Essais', [1, 2, 3, 4]).ok); s.guilde.file = []; s.guilde.fileT = 1e9; J.evenements(s); return s;
}
const appel = (z) => { const s = partie(z); s.guilde.xp = 1e6; for (const r of D.recrues.filter((x) => !x.v).slice(0, 12)) U.entrer(s, r.id, 'route', []); A.verifier(s); assert(A.ouvert(s), 'l’Appel est ouvert'); J.evenements(s); return s; };
const piece = (s, x) => { const o = F.creer(s, Object.assign({ slot: 'arme', famille: 'lame', t: 0, q: 1, runes: [] }, x)); s.objets.push(o); return o; };
const demandee = (s, id, plus) => { const p = Q.offrande(s, id); return piece(s, Object.assign({ slot: p.slot, famille: p.famille, t: p.t, q: p.q }, plus)); };
const types = (s) => J.evenements(s).map((e) => e.type);

essai('données : une quête pour chaque Légendaire et chaque Divin, complète, sans intrus', () => {
  const l = D.recrues.filter((r) => r.r >= 4 && !['orvane', 'azrel'].includes(r.id)).map((r) => r.id); eq(JSON.stringify(Object.keys(DQ.legendes).sort()), JSON.stringify(l.sort())); const s = partie(2), noms = new Set(), regles = new Set();
  for (const id of l) {
    const d = Q.def(id), r = D.recrue[id]; assert(d.n && !noms.has(d.n), id + ' : ' + d.n); noms.add(d.n); eq(d.dit.length, 3, id); assert(D.emplacements[d.piece[0]] && d.piece[1].length <= 18, id); assert(DQ.regles[d.regle], id); regles.add(d.regle); assert(!d.faille || D.familles[d.faille] || d.faille === 'change', id); assert(r.r === 4 || d.fin.length === 2, id + ' : ses derniers mots');
    const c = Q.conditions(s, id); assert(c.length >= 2 && c.length <= 3, id); for (const x of c) assert(x.texte && x.texte.length <= 90 && x.but > 0 && !/undefined|NaN/.test(x.texte), id + ' : ' + x.texte); const a = Q.adversaire(s, id); assert(a.coups.length >= 2 && a.coups.every((x) => x.nom && x.temps.length && x.genres.some((g) => g !== 'feinte') && x.mult > 0), id); assert(a.pv > 0 && a.atk > 0 && a.periode > 0, id);
  } assert(regles.size >= 12, 'des duels variés'); for (const id of ['orvane', 'azrel']) assert(!Q.demande(id));
});
essai('ouverture : l’Appel, une énigme ou des lauriers ouvrent la quête, et personne n’entre sans l’avoir finie', () => {
  J.semer(5); const s = appel(4); s.guilde.appel.oboles = 400; for (let i = 0; i < 40; i++) for (const x of A.tirer(s, 'grece', 10).tirages) { const r = D.recrue[x.id]; if (r.r < 4) { assert(!x.quete && U.est(s, x.id), x.id); continue; } assert(!U.est(s, x.id) && Q.ouverte(s, x.id) && (x.quete || x.lauriers), x.id); }
  assert(Q.nb(s) > 5); for (const id in s.guilde.quetes) { const q = s.guilde.quetes[id]; assert(q.g <= D.appel.grave.max && q.v === 'appel'); } const n = Q.liste(s); eq(n.length, Q.nb(s)); assert(!Q.ouvrir(s, n[0], 'appel'), 'une seule fois');
  const t = appel(3); t.guilde.appel.lauriers = D.appel.lauriers.prixDivin; const x = A.choisir(t, 'zeus'); assert(x.ok && x.tirages[0].quete); eq(Q.fiche(t, 'zeus').v, 'lauriers'); eq(A.lauriers(t), 0); assert(!U.est(t, 'zeus'));
});
essai('énigmes résolues : les quêtes s’ouvrent peu à peu, et le joueur peut en ouvrir une lui-même', () => {
  const s = partie(5); const l = D.recrues.filter((r) => Q.demande(r.id)).slice(0, 8).map((r) => r.id); s.guilde.file = l.slice(); s.guilde.fileT = 0; s.guilde.porteT = 1e9; for (let i = 0; i < 40; i++) J.absence(s, 14400); eq(Q.enigmes(s), DQ.enigmes); const reste = Q.pretes(s); assert(reste.length >= l.length - DQ.enigmes);
  const id = reste[0]; assert(Q.repondre(s, id).ok); eq(Q.fiche(s, id).v, 'enigme'); assert(!s.guilde.file.includes(id)); eq(Q.repondre(s, id).ok, false); eq(Q.repondre(s, 'zzz').ok, false); for (const x of l) assert(!U.est(s, x));
});
essai('épreuve : seul compte ce qui se fait depuis l’ouverture, avec la bonne arme et à la bonne heure', () => {
  const s = partie(3, 14); s.compteurs.tues = 5e5; Q.ouvrir(s, 'thor', 'appel'); Q.ouvrir(s, 'nyx', 'appel'); const c = (id, m) => Q.conditions(s, id).find((x) => x.texte.includes(m)); Q.suivre(s); eq(c('thor', 'monstres').n, 0); s.compteurs.tues += 100; Q.suivre(s); eq(c('thor', 'monstres').n, 0, 'sans marteau'); eq(c('thor', 'monstres').la, false);
  const o = piece(s, { famille: 'masse', t: 3, q: 3 }); s.porte.arme = o.id; J.touche(s); Q.suivre(s); s.compteurs.tues += 100; Q.suivre(s); eq(c('thor', 'monstres').n, 100); eq(c('thor', 'monstres').la, true); eq(c('nyx', 'monstres').n, 0, 'il fait jour'); s.vu = HEURE(2, 1); s.compteurs.tues += 50; Q.suivre(s); eq(c('nyx', 'monstres').n, 50); eq(c('thor', 'monstres').n, 150);
  const v = s.compteurs.tues; s.compteurs.tues = 0; Q.suivre(s); s.compteurs.tues = 30; Q.suivre(s); eq(c('nyx', 'monstres').n, 80, 'une renaissance n’efface rien'); s.compteurs.tues = v;
});
essai('épreuve : une absence compte à sa juste part', () => {
  const dort = (de, h) => { const s = partie(3, de); Q.ouvrir(s, 'nyx', 'appel'); s.vu += h * 3600e3; s.compteurs.tues += 8000; Q.suivre(s, h * 3600); return Q.conditions(s, 'nyx').find((x) => x.texte.includes('monstres')).n; }; // Nyx : de minuit à cinq heures
  const a = dort(22, 8); assert(Math.abs(a - 5000) < 200, 'cinq heures sur huit : ' + a); eq(dort(10, 4), 0); assert(Math.abs(dort(0, 4) - 8000) < 1); const b = dort(20, 30); assert(Math.abs(b - 4000) < 250, 'la chasse s’arrête après huit heures : ' + b);
});
essai('offrande : la bonne pièce, au bon métal, à la bonne qualité, et jamais une œuvre sans le dire', () => {
  const s = partie(4); Q.ouvrir(s, 'hephaistos', 'appel'); const q = Q.fiche(s, 'hephaistos'); eq(Q.offrir(s, 'hephaistos').raison, 'rien'); q.a = 1; const p = Q.offrande(s, 'hephaistos'); eq(Q.offrir(s, 'hephaistos').raison, 'prix'); demandee(s, 'hephaistos', { q: p.q - 1 }); if (p.t) demandee(s, 'hephaistos', { t: p.t - 1 }); eq(Q.pieces(s, 'hephaistos').length, 0);
  const o = demandee(s, 'hephaistos'); o.nom = 'Aurore'; eq(Q.offrir(s, 'hephaistos').raison, 'oeuvre'); const x = demandee(s, 'hephaistos', { t: p.t + 1 }); eq(Q.pieces(s, 'hephaistos')[0], x, 'la moins précieuse d’abord'); const n = s.objets.length; assert(Q.offrir(s, 'hephaistos').ok); eq(s.objets.length, n - 1); eq(x.nom, p.nom); eq(q.a, 2); assert(!s.objets.includes(x) && U.portees(s).some((y) => (y.o || y) === x), 'elle n’est pas perdue');
  const t = partie(2); t.chasse.zoneMax = 0; Q.ouvrir(t, 'zeus', 'appel'); assert(Q.offrande(t, 'zeus').q <= F.plafond(t), 'jamais une qualité que l’on ne sait pas forger');
});
/* un joueur qui pare bien : note 2 à chaque temps */
const joue = (s, max) => { C.direct = true; let t = 0; while (s._c && s._c.phase !== 'fini' && t < max) { J.avancer(s, 0.05); t += 0.05; const c = s._c, b = c && c.boss; if (b && b.charge) for (const x of b.charge.temps) if (!x.fait && x.genre !== 'feinte' && c.horloge >= x.a - 0.02) { C.parer(s); break; } if (b && b.rupture > 0 && C.lame) C.lame(s, 0); } C.direct = false; return s._c && s._c.issue; };
essai('duel : perdre laisse une trace, gagner fait entrer la légende avec sa pièce, ses regravures et les récompenses', () => {
  J.semer(2); const s = appel(4); Q.ouvrir(s, 'heracles', 'appel'); const q = Q.fiche(s, 'heracles'); eq(Q.defier(s, 'heracles').raison, 'rien'); q.a = 1; assert(Q.regraver(s, 'heracles')); assert(Q.regraver(s, 'heracles')); demandee(s, 'heracles'); assert(Q.offrir(s, 'heracles').ok); assert(Q.defier(s, 'heracles').ok); eq(s._c.mode, 'duel'); eq(s._c.amis.length, 0, 'seul'); assert(s._c.rival.legende);
  while (s._c.phase === 'entree') J.avancer(s, 0.1); s._c.e[0].pv *= 0.6; s._c.h.pv = 0.01; s._c.h.phenix = false; s._c.h.souffle = false; for (let i = 0; i < 400 && s._c.mode === 'duel' && s._c.phase !== 'fini'; i++) { s._c.h.pv = Math.min(s._c.h.pv, 0.01); J.avancer(s, 0.1); } eq(s._c.issue, 'defaite'); eq(q.n, 1); assert(q.k > 0 && q.k <= DQ.duel.trace[1]); assert(!U.est(s, 'heracles')); assert(Q.adversaire(s, 'heracles').cicatrice > q.k, 'la trace et les regravures');
  while (C.serieux(s)) J.avancer(s, 0.25); J.evenements(s); const ob = A.oboles(s), re = s.renom; assert(Q.defier(s, 'heracles').ok); while (s._c.phase === 'entree') J.avancer(s, 0.1); s._c.e[0].pv = 0.01; for (let i = 0; i < 200 && s._c.phase !== 'fini'; i++) J.avancer(s, 0.1); eq(s._c.issue, 'victoire'); const t = types(s); assert(t.includes('quete:gagnee') && t.includes('duel:fin'), t.join());
  assert(U.est(s, 'heracles') && !Q.ouverte(s, 'heracles')); eq(s.guilde.membres.heracles.copies, 2); assert(A.oboles(s) > ob && s.renom > re); eq(s.guilde.faits.legendes, 1); assert(U.portees(s).some((y) => (y.o || y).nom === D.quetes.legendes.heracles.piece[1]), 'il porte sa pièce');
});
essai('duel : les règles tiennent leurs promesses', () => {
  const lance = (id, z) => { const s = partie(z || 4); const o = piece(s, { t: z || 4, q: 4 }); s.porte.arme = o.id; J.touche(s); Q.ouvrir(s, id, 'appel'); Object.assign(Q.fiche(s, id), { a: 2, p: null }); assert(Q.defier(s, id).ok); while (s._c.phase === 'entree') J.avancer(s, 0.1); return s; }, avec = (r) => Object.keys(DQ.legendes).find((id) => DQ.legendes[id].regle === r);
  const s = lance(avec('releve')); s._c.e[0].pv = 0.01; for (let i = 0; i < 60 && !types(s).includes('legende:releve'); i++) J.avancer(s, 0.1); assert(s._c.phase !== 'fini' && s._c.e[0].pv > 1, 'se relève une fois'); s._c.e[0].pv = 0.01; for (let i = 0; i < 100 && s._c.phase !== 'fini'; i++) J.avancer(s, 0.1); eq(s._c.issue, 'victoire', 'et une seule');
  for (const k of Object.keys(DQ.regles)) { const id = avec(k); if (!id) continue; const t = lance(id); for (let i = 0; i < 300 && t._c && t._c.phase !== 'fini'; i++) { t._c.h.pv = t._c.h.max; J.avancer(t, 0.1); } assert(isFinite(t._c.e[0] ? t._c.e[0].pv : 0) && isFinite(t._c.h.pv), k); }
});
essai('duel : un combattant prêt l’emporte, un débutant non', () => {
  for (const id of ['heracles', 'zeus', 'cerbere', 'athena']) { const fort = (q, t, plus) => { const s = partie(4); for (const slot of D.ordre) { const f = slot === 'arme' ? 'lame' : undefined, o = piece(s, { slot, famille: f, t, q, plus }); s.porte[slot] = o.id; } J.touche(s); Q.ouvrir(s, id, 'appel'); Q.fiche(s, id).a = 2; return s; }; const bas = Q.pret(fort(1, 1, 0), id), haut = Q.pret(fort(5, 9, 10), id); assert(bas < 0.3 && haut > 0.95, `${id} : ${bas.toFixed(2)} ${haut.toFixed(2)}`); }
});
essai('sauvegarde : tout revient, une vieille partie aussi, et une partie abîmée ne perd pas de pièce', () => {
  const s = partie(4); for (const id of ['zeus', 'heracles', 'hera']) Q.ouvrir(s, id, 'appel'); s.compteurs.tues += 100; s.compteurs.frappes += 40; Q.suivre(s); Q.fiche(s, 'heracles').a = 1; demandee(s, 'heracles'); Q.offrir(s, 'heracles'); Object.assign(Q.fiche(s, 'heracles'), { k: 0.1, n: 2, g: 3 }); const t = J.relire(J.ecrire(s), s.vu); eq(JSON.stringify(t.guilde.quetes), JSON.stringify(s.guilde.quetes));
  const v = JSON.parse(J.ecrire(s)); delete v.guilde.quetes; v.guilde.file = ['zeus', 'persee']; const w = J.relire(JSON.stringify(v), s.vu); eq(Q.nb(w), 0); eq(Q.pretes(w).length, 2); U.verifier(w); assert(!U.est(w, 'zeus'));
  const x = JSON.parse(J.ecrire(s)); x.guilde.quetes.heracles.a = 0; x.guilde.quetes.zeus = { c: 'non', z: 'x', a: 99, k: 1e9, p: 4 }; x.guilde.quetes.nulne = { p: x.guilde.quetes.heracles.p }; x.guilde.quetes.__proto__x = 7; const y = J.relire(JSON.stringify(x), s.vu); assert(y.objets.some((o) => o.nom === DQ.legendes.heracles.piece[1]), 'la pièce revient au sac'); eq(Q.fiche(y, 'zeus').a, 1); assert(Q.fiche(y, 'zeus').k <= DQ.duel.trace[1]); assert(!('nulne' in y.guilde.quetes)); Q.suivre(y); Q.conditions(y, 'zeus').forEach((c) => assert(isFinite(c.n)));
  const m = partie(4); m.guilde.porte = []; U.entrer(m, 'zeus', 'appel', []); m.guilde.membres.zeus.copies = 2; const n = J.relire(J.ecrire(m), m.vu); assert(U.est(n, 'zeus') && n.guilde.membres.zeus.copies === 2, 'les légendes déjà obtenues restent'); assert(!Q.ouvrir(n, 'zeus', 'appel'));
});
essai('sauvegarde : une épreuve du temps du rythme garde la part déjà faite', () => {
  const s = partie(4); s.compteurs.frappes = 900; for (const id of ['athena', 'apollon', 'arachne']) Q.ouvrir(s, id, 'appel'); const v = JSON.parse(J.ecrire(s)); delete v.options.sort; v.guilde.quetes.athena.c[0] = [20, 0]; v.guilde.quetes.apollon.c[0] = [700, 5000]; v.guilde.quetes.arachne.a = 1;
  const w = J.relire(JSON.stringify(v), s.vu), a = Q.conditions(w, 'athena')[0], b = Q.conditions(w, 'apollon')[0]; assert(Math.abs(a.n - a.but / 2) <= 1, `${a.n}/${a.but}`); eq(b.n, b.but); eq(Q.fiche(w, 'arachne').a, 1); w.compteurs.frappes += 10; Q.suivre(w); eq(Q.conditions(w, 'apollon')[0].n, b.but);
  const x = J.relire(J.ecrire(w), s.vu); eq(JSON.stringify(x.guilde.quetes), JSON.stringify(w.guilde.quetes)); // une seule fois
});
essai('renaissance : les quêtes traversent le feu', () => {
  const s = partie(4); Q.ouvrir(s, 'zeus', 'appel'); Q.fiche(s, 'zeus').c[0][0] = 7; s.or = 1e12; s.orVie = 1e14; const L = J.ligne || J.renaissance; if (!L) { const k = Object.keys(J).find((x) => J[x] && J[x].renaitre); assert(k, 'où est la renaissance ?'); const r = J[k].renaitre(s, []); if (r && r.ok === false) { s.chasse.boss = Array(6).fill(3); J[k].renaitre(s, []); } } assert(Q.ouverte(s, 'zeus')); eq(Q.fiche(s, 'zeus').c[0][0], 7);
});
console.log(`${ok} contrôles réussis${process.exitCode ? ', des échecs ci-dessus' : ''}.`);
