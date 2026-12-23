/* Contrôles de la guilde : fondation, porte, recrutement, équipement, envies, voies spéciales, sauvegarde. Usage : node tests/test-guilde.js [un mot du nom d'un contrôle] */
'use strict';
const assert = require('assert'), J = require('./moteur.js'), { Robot } = require('./robot.js'), { D, R, forge: F, guilde: U } = J, G = D.guilde, eq = assert.strictEqual;
let ok = 0; const filtre = process.argv[2], essai = (nom, f) => { if (filtre && !nom.includes(filtre)) return; try { f(); ok++; } catch (e) { console.log(`✗ ${nom}\n   ${e.stack.split('\n').slice(0, 5).join('\n   ')}`); process.exitCode = 1; } };
/* une partie arrivée à la zone z, guilde fondée */
function partie(z, o) {
  o = Object.assign({ fonder: true }, o); const s = J.nouvelle(new Date(2026, 11, 23, 14).getTime()); s.classe = z >= 3; s.dette = { etabli: true, comptoir: true, atelier: true }; s.or = 1e6; s.eclats = 1000; s.chasse.ouverte = true; s.chasse.zoneMax = z; s.chasse.sommet = Array(z + 1).fill(10);
  for (let i = 0; i <= z; i++) for (const k of D.ordre) s.plans[k + i] = 1; for (const f of D.ordreFamilles) s.familles[f] = 1; J.touche(s); if (o.fonder) assert(U.fonder(s, 'Les Essais', [1, 2, 3, 4]).ok); J.evenements(s); return s;
}
const piece = (s, x) => { const o = F.creer(s, Object.assign({ slot: 'arme', famille: 'lame', t: 0, q: 1, runes: [] }, x)); s.objets.push(o); return o; }, entre = (s, id) => { U.admettre(s, id); const r = U.recruter(s, id); assert(r.ok, id + ' : ' + JSON.stringify(r)); return id; };
const total = (s) => s.objets.length + U.portees(s).length + Object.values(s.porte).filter((id) => id != null && !s.objets.some((o) => o.id === id)).length, libre = (f) => D.recrues.find((r) => !r.v && !D.clients[r.id] && f(r));

essai('données : plus de quatre cents personnages, tous différents', () => {
  assert(D.recrues.length >= 400, D.recrues.length + ' recrues'); eq(new Set(D.recrues.map((r) => r.id)).size, D.recrues.length); eq(new Set(D.recrues.map((r) => r.nom)).size, D.recrues.length, 'deux fois le même nom'); assert(D.recrues.filter((r) => r.v).length >= 100, 'des voies spéciales'); assert(D.recrues.filter((r) => r.e !== 'gens').length > D.recrues.length * 0.65, 'surtout pas des humains');
  for (const id of G.premiers) { const r = D.recrue[id]; assert(r && !r.v && !r.z, id + ' doit pouvoir venir le premier'); }
});
essai('héros des mythes : Légendaires ou Uniques, un trait chacun que personne d’autre n’a, et la première place dans la file', () => {
  const H = D.recrues.filter((r) => r.mythe), signes = Object.keys(G.traits).filter((k) => G.traits[k].signe), porteurs = {}; assert(H.length >= 60 && new Set(H.map((r) => r.mythe)).size >= 16); for (const r of H) assert((r.g === 'grece' ? r.mythe === 'grecque' && r.r >= 3 : r.g === 'mythes' && r.r === 4) && r.v, r.id); assert(H.filter((r) => r.g === 'grece').length >= 40, 'la Grèce en force');
  for (const r of D.recrues) { for (const t of r.t) if (G.traits[t].signe) { assert(!porteurs[t], t); porteurs[t] = r.id; eq(r.t[0], t, r.id + ' : le trait montré à la porte'); } assert(!G.traits[U.traitOffert(r.id)].signe, r.id); } eq(Object.keys(porteurs).length, H.length); eq(signes.length, H.length);
  const s = partie(3); s.guilde.file = ['nali']; s.compteurs.jours = 60; s.vie = 5; s.compteurs.paradesParfaites = 100; s.compteurs.parfaits = 5000; U.verifier(s); const l = s.guilde.file, n = l.filter((id) => D.recrue[id].mythe).length; assert(n >= 3 && l.length > n, l.join()); assert(l.slice(0, n).every((id) => D.recrue[id].mythe), 'les héros passent devant : ' + l.join());
  const t = partie(3); entre(t, 'gilgamesh'); t.guilde.file = []; U.verifier(t); assert(t.guilde.file.includes('enkidou'), 'l’ami suit le roi'); for (const r of H) { const c = U.conditions(r.id, t); assert(c.length && c.every((x) => x.texte.length > 5 && !/undefined|NaN/.test(x.texte)), r.id); }
});
essai('fondation : pas trop tôt, une seule fois, avec un nom propre et deux visiteurs', () => {
  const t = partie(1, { fonder: false }); eq(U.fonder(t, 'Trop tôt', []).ok, false); const s = partie(2, { fonder: false }); eq(U.fonder(s, '  <> {} ', []).raison, 'nom'); const r = U.fonder(s, '<i>L\'Enclume</i>', [99, -1, 'x']); assert(r.ok && !/[<>']/.test(r.nom), r.nom); eq(U.fonder(s, 'Encore', []).raison, 'deja');
  assert(s.guilde.blason.every((n) => Number.isInteger(n) && n >= 0)); eq(U.porte(s).length, 2); eq(U.porte(s)[0].id, G.premiers[0]); assert(U.porte(s)[0].peut, 'le premier vient pour rien'); assert(!U.porte(s)[1].peut || U.porte(s)[1].prix.t !== 'rien');
});
essai('recruter : le prix est pris, la pièce reste sur le nouveau, et rien ne se perd', () => {
  const s = partie(2), c = U.porte(s)[0]; assert(U.recruter(s, c.id).ok); assert(U.est(s, c.id)); eq(U.recruter(s, c.id).raison, 'candidat'); const r = libre((x) => x.z <= 2 && !U.est(s, x.id)); s.guilde.porte = [{ id: r.id, via: 'porte', prix: { t: 'or', n: 500 } }]; s.or = 499; eq(U.recruter(s, r.id).ok, false); eq(s.or, 499); s.or = 700; assert(U.recruter(s, r.id).ok); eq(s.or, 200);
  const q = libre((x) => x.z <= 2 && !U.est(s, x.id) && U.pieces(s, x.id).length && D.recrue[x.id].fam === 'lame' && x.id !== r.id && U.convient(s, x.id, 0, { slot: 'arme' })); assert(q); { s.guilde.porte = [{ id: q.id, via: 'porte', prix: { t: 'piece', slot: 'arme', famille: 'lame', m: 0, q: 1 } }]; eq(U.recruter(s, q.id).raison, 'prix'); const o = piece(s), n = total(s), x = U.recruter(s, q.id); assert(x.ok); eq(x.objet.id, o.id); eq(total(s), n, 'la pièce existe toujours'); }
});
essai('équiper : une pièce n’est qu’à un endroit, et se reprend', () => {
  const s = partie(3), r = libre((x) => x.z <= 3 && U.convient(s, x.id, 0, { slot: 'arme' })); entre(s, r.id); const a = piece(s), b = piece(s, { t: 2, q: 3 }), n = total(s), av = U.force(s, r.id); assert(U.equiper(s, r.id, 0, a.id).ok); assert(!s.objets.includes(a)); eq(U.equiper(s, r.id, 0, a.id).ok, false, 'déjà portée'); assert(U.force(s, r.id) > av);
  assert(U.equiper(s, r.id, 0, b.id).ok); assert(s.objets.includes(a), 'l’ancienne revient au sac'); eq(total(s), n); assert(U.retirer(s, r.id, 0).ok); assert(s.objets.includes(b)); eq(total(s), n); eq(U.retirer(s, r.id, 0).raison, 'rien');
});
essai('tout au mieux : jamais plus faible, rien de perdu, et rien à refaire juste après', () => {
  J.semer(5); for (let g = 0; g < 6; g++) { const s = partie(4); for (const slot of D.ordre) s.porte[slot] = piece(s, { slot, t: 4, q: 5 }).id; J.touche(s); const l = D.recrues.filter((r) => !r.v && !D.clients[r.id] && r.z <= 4).slice(g * 9, g * 9 + 12).filter((r) => !U.est(s, r.id)); for (const r of l) entre(s, r.id); for (let i = 0; i < 30; i++) piece(s, { slot: J.parmi(D.ordre), famille: J.parmi(D.ordreFamilles), t: J.de(5), q: J.de(4) });
    const n = total(s), av = U.liste(s).reduce((x, id) => x + U.force(s, id), 0), r = U.toutAuMieux(s); assert(r.ok); eq(total(s), n); assert(U.liste(s).reduce((x, id) => x + U.force(s, id), 0) >= av); const ids = U.portees(s).map((o) => o.id); eq(new Set(ids).size, ids.length); eq(U.preneurs(s).length, 0, 'il restait à faire'); }
});
essai('voies spéciales : elles arrivent une par une, sans prix, et pas toutes à la fois', () => {
  const s = partie(6), v = D.recrues.filter((r) => r.v && !U.est(s, r.id)).slice(0, 20).map((r) => r.id); s.guilde.porte = []; s.guilde.file = v.slice(); s.guilde.porteT = 1e9; s.guilde.fileT = 0; s.vu += 3600e3; U.absence(s, 3600); eq(s.guilde.porte.filter((c) => c.via === 'voie').length, 1); s.vu += 40 * 3600e3; s.guilde.porteT = 1e9; U.absence(s, 40 * 3600); const n = s.guilde.porte.filter((c) => c.via === 'voie').length; assert(n >= 1 && n <= G.porte.voies, n + ' à la fois');
});
essai('conditions : chacune se lit, se compte et ne casse sur aucune partie', () => {
  for (const s of [partie(2), partie(6), J.nouvelle(0)]) for (const r of D.recrues) for (const c of U.conditions(r.id, s)) { assert(c && typeof c === 'object', r.id); assert(!/undefined|NaN|null/.test(JSON.stringify(c.texte || c.nom || '')), r.id + ' ' + JSON.stringify(c)); }
});
essai('sauvegarde : la guilde revient entière, et une guilde abîmée ne bloque pas la partie', () => {
  const s = new Robot(4).jouer(1, 45, 6).s; assert(U.nb(s) > 3, U.nb(s) + ' membres'); const t = J.relire(J.ecrire(s), 0); eq(J.ecrire(t), J.ecrire(s)); eq(U.nb(t), U.nb(s)); eq(J.puissance(t), J.puissance(s));
  const x = JSON.parse(J.ecrire(s)); for (const casse of [null, 7, [], { membres: 'x' }, { fondee: 1, membres: { inconnu: {}, [U.liste(s)[0]]: { e: 'x', xp: -5 } }, porte: [{}, null], file: 'x' }]) { x.guilde = casse; const y = J.relire(JSON.stringify(x), 0); assert(y, 'illisible : ' + JSON.stringify(casse)); J.avancer(y, 0.5); J.guide(y); J.pastilles(y); U.porte(y); U.registre(y); }
});
essai('un compagnon qui achève le dernier monstre ne frappe pas dans le vide', () => {
  const s = partie(3), l = ['embuscade', 'mecenat'].map((role) => libre((r) => r.role === role && r.z <= 3)).filter(Boolean); for (const r of l) { entre(s, r.id); piece(s, { t: 3, q: 4 }); } U.toutAuMieux(s); for (const r of l) if (!s.equipe.includes(r.id)) J.equipe.basculer(s, r.id); s.chasse.zone = 0; J.semer(9); for (let i = 0; i < 6000; i++) { for (const a of (s._c && s._c.amis) || []) if (i % 3 === 0) a.cd = a.role = 0; J.avancer(s, 0.1); J.evenements(s); }
});
essai('rythme : des visages nouveaux dès la première heure, et de quoi en chercher pendant des semaines', () => {
  for (const [appel, a, b, c, d] of [[false, 3, 12, 10, 32], [true, 12, 48, 34, 90]]) { const r = new Robot(2, { appel }); r.session(60); const n = U.nb(r.s); assert(n >= a && n <= b, `${n} membres à une heure`); for (let k = 0; k < 3; k++) { r.absence(5.5 * 3600); r.session(8); } const m = U.nb(r.s); assert(m >= c && m <= d, `${m} membres au premier soir`); assert(appel ? r.appels >= 20 && r.appels <= 80 : !r.appels, r.appels + ' appels le premier jour'); }
});
// ================================================================ l'Appel
const A = J.appel, P = D.appel, ouverte = (z) => { const s = partie(z); for (const r of D.recrues.filter((x) => !x.v && !D.clients[x.id] && !x.z).slice(0, P.membres)) if (!U.est(s, r.id)) entre(s, r.id); A.verifier(s); J.evenements(s); assert(A.ouvert(s), 'ouvert au troisième nom'); return s; };
essai('Appel : il s’ouvre tout seul, avec de quoi essayer, et ne se paie qu’en oboles', () => {
  const n = partie(3, { fonder: false }); eq(A.tirer(n, 'grece', 1).raison, 'ferme'); const s = ouverte(3), o = A.oboles(s); assert(o >= P.lot, o + ' oboles de bienvenue'); eq(A.tirer(s, 'grece', 1).tirages.length, 1); eq(A.oboles(s), o - 1 + J.evenements(s).reduce((n, e) => n + (e.type === 'appel:oboles' ? e.n : 0), 0)); s.guilde.appel.oboles = 9; const av = J.ecrire(s), r = A.tirer(s, 'grece', 10); eq(r.raison, 'oboles'); eq(r.manque, 1); eq(J.ecrire(s), av, 'un refus ne change rien');
  assert(!/euro|€|\$/i.test(JSON.stringify(P))); eq(P.chances.reduce((a, b) => a + b, 0), 100); assert(Math.abs(A.reelles().reduce((a, b) => a + b, 0) - 1) < 1e-9);
});
essai('Appel : bannières pleines, sans intrus, et chaque héros passe à l’honneur', () => {
  const vus = new Set(); for (const g in P.bannieres) for (const b of P.bannieres[g]) { assert(b.heros.length >= 5 && b.heros.length <= 8, b.id); eq(new Set(b.heros).size, b.heros.length); assert(b.heros.some((id) => D.recrue[id] && D.recrue[id].r === 4), b.id); for (const id of b.heros) { const r = D.recrue[id]; assert(r && r.mythe && (r.g === 'grece') === (g === 'grece'), b.id + ' : ' + id); vus.add(id); } }
  for (const id of A.heros()) assert(vus.has(id), id + ' n’est jamais à l’honneur'); const s = ouverte(2), sem = new Set(); for (let i = 0; i < P.bannieres.grece.length; i++) { const b = A.banniere(s, 'grece'); sem.add(b.id); assert(b.reste > 0 && b.reste <= 7 * 86400 + 3600); s.vu += 7 * 86400e3; assert(A.banniere(s, 'grece').nom === b.suivante, 'la suivante est celle annoncée'); } eq(sem.size, P.bannieres.grece.length);
});
essai('Appel : les chances sont celles qui sont écrites, et les garanties tiennent toujours', () => {
  J.semer(11); const s = ouverte(4), N = 40000, c = [0, 0, 0, 0, 0], v = [0, 0]; let u = 0, l = P.garantie.legendaire - P.garantie.premiere, rate = 0; s.guilde.appel.oboles = N; assert(A.compteurs(s).legendaire === P.garantie.premiere);
  for (let i = 0; i < N; i++) { const k = A.compteurs(s), x = A.tirer(s, i & 1 ? 'grece' : 'monde', 1).tirages[0]; eq(x.r, D.recrue[x.id].r); c[x.r]++; u++; l++; assert(u <= P.garantie.unique && l <= P.garantie.legendaire, `${u} ${l}`); if (k.unique === 1) assert(x.r >= 3); if (k.legendaire === 1) eq(x.r, 4); if (x.r >= 3) u = 0; if (x.r === 4) { l = 0; v[0]++; v[1] += x.vedette; if (rate) assert(x.vedette, 'après un autre, quelqu’un à l’honneur'); rate = !x.vedette; } }
  A.reelles().forEach((p, r) => assert(Math.abs(c[r] - N * p) < 4.5 * Math.sqrt(N * p * (1 - p)), `rareté ${r} : ${(c[r] / N * 100).toFixed(2)} % au lieu de ${(p * 100).toFixed(2)} %`)); assert(Math.abs(v[1] / v[0] - 2 / 3) < 0.05, 'deux Légendaires sur trois à l’honneur : ' + v);
  assert(U.liste(s).every((id) => D.recrue[id].mythe || !D.recrue[id].v || !s.guilde.membres[id].ap), 'les autres énigmes gardent leur secret'); eq(A.vivier(s).length, 5); assert(U.liste(s).every((id) => (s.guilde.membres[id].copies || 0) <= P.grave.max));
});
essai('Appel : un double rend plus fort, puis donne des lauriers ; cent lauriers, le héros que l’on veut', () => {
  J.semer(3); const s = ouverte(3); s.guilde.appel.lauriers = P.lauriers.prix * 9; const f = [], n = U.nb(s); for (let i = 0; i <= P.grave.max; i++) { const r = A.choisir(s, 'meduse'); assert(r.ok, r.raison); eq(r.tirages[0].copies, i); if (!i) { const o = piece(s, { famille: D.recrue.meduse.fam, t: 3, q: 4 }); assert(U.equiper(s, 'meduse', 0, o.id).ok); } f.push(U.force(s, 'meduse')); } eq(U.nb(s), n + 1); for (let i = 1; i < f.length; i++) assert(f[i] > f[i - 1]); assert(Math.abs(f[P.grave.max] / f[0] - (1 + P.grave.max * P.grave.force)) < 0.03, f.join());
  eq(A.choisir(s, 'meduse').raison, 'plein'); eq(A.choisir(s, U.liste(s).find((id) => !D.recrue[id].mythe)).raison, 'rien'); eq(A.lauriers(s), P.lauriers.prix * (9 - P.grave.max - 1)); s.guilde.appel.lauriers = 99; eq(A.choisir(s, 'persee').raison, 'lauriers'); assert(!U.est(s, 'persee'));
  for (const r of D.recrues) if (!U.est(s, r.id)) U.entrer(s, r.id, 'route', []); for (const id of U.liste(s)) s.guilde.membres[id].copies = P.grave.max; s.guilde.appel.oboles = 10; const av = A.lauriers(s), t = A.tirer(s, 'grece', 10).tirages; eq(A.lauriers(s) - av, 10 * P.lauriers.appel + t.reduce((x, y) => x + P.grave.lauriers[y.r], 0)); assert(t.every((x) => !x.neuf && x.lauriers));
});
essai('Appel : le cadeau du jour une fois par jour, l’échange trois fois, et une horloge reculée ne donne rien', () => {
  const s = ouverte(3), o = A.oboles(s); eq(A.jour(s), false); s.vu += 86400e3; assert(A.jour(s)); eq(A.oboles(s), o + P.gains.jour); s.vu -= 5 * 86400e3; eq(A.jour(s), false); s.vu += 5 * 86400e3; eq(A.jour(s), false); s.eclats = 1e6; const p = A.prixObole(s); for (let i = 0; i < P.echange.parJour; i++) assert(A.echanger(s).ok); eq(A.echanger(s).raison, 'demain'); eq(s.eclats, 1e6 - p * P.echange.parJour); s.vu -= 86400e3; eq(A.echanger(s).ok, false); s.vu += 2 * 86400e3; s.eclats = p - 1; eq(A.echanger(s).raison, 'eclats');
  const x = ouverte(3), a = A.oboles(x); A.exploit(x, 'boss', 1); eq(A.oboles(x), a, 'un boss déjà vaincu avant l’ouverture'); A.exploit(x, 'boss', 9); eq(A.oboles(x), a + P.gains.boss); A.exploit(x, 'boss', 9); eq(A.oboles(x), a + P.gains.boss, 'une seule fois, toutes vies confondues');
});
essai('Appel : tout revient de la sauvegarde, même abîmée, et une partie d’avant lui le reçoit', () => {
  J.semer(8); const s = ouverte(4); s.guilde.appel.oboles = 60; for (let i = 0; i < 6; i++) A.tirer(s, 'grece', 10); const t = J.relire(J.ecrire(s), 0); eq(J.ecrire(t), J.ecrire(s)); eq(t.guilde.appel.n, s.guilde.appel.n); const x = JSON.parse(J.ecrire(s)); for (const casse of [null, 7, [], { oboles: 'x', l: 999, u: -3, n: NaN }]) { x.guilde.appel = casse; const y = J.relire(JSON.stringify(x), 0); assert(y); J.avancer(y, 0.5); const c = A.compteurs(y); assert(c.unique >= 1 && c.unique <= P.garantie.unique && c.legendaire >= 1 && c.legendaire <= P.garantie.legendaire, JSON.stringify(c)); assert(Number.isFinite(A.oboles(y))); }
  delete x.guilde.appel; const y = J.relire(JSON.stringify(x), 0); for (let i = 0; i < 30; i++) J.avancer(y, 0.25); assert(A.ouvert(y) && A.oboles(y) >= P.lot, 'une ancienne guilde l’a tout de suite');
});
console.log(`${ok} contrôles réussis${process.exitCode ? ', des échecs ci-dessus' : ''}.`);
