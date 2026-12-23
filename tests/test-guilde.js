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
  assert(D.recrues.length >= 400, D.recrues.length + ' recrues'); eq(new Set(D.recrues.map((r) => r.id)).size, D.recrues.length); eq(new Set(D.recrues.map((r) => r.nom)).size, D.recrues.length, 'deux fois le même nom'); assert(D.recrues.filter((r) => r.v).length >= 100, 'des voies spéciales'); assert(D.recrues.filter((r) => r.e !== 'gens').length > D.recrues.length * 0.7, 'surtout pas des humains');
  for (const id of G.premiers) { const r = D.recrue[id]; assert(r && !r.v && !r.z, id + ' doit pouvoir venir le premier'); }
});
essai('héros des mythes : tous Légendaires, un trait chacun que personne d’autre n’a, et la première place dans la file', () => {
  const H = D.recrues.filter((r) => r.mythe), signes = Object.keys(G.traits).filter((k) => G.traits[k].signe), porteurs = {}; assert(H.length >= 24 && new Set(H.map((r) => r.mythe)).size >= 16); for (const r of H) assert(r.g === 'mythes' && r.r === 4 && r.v, r.id);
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
  const r = new Robot(2); r.session(60); const n = U.nb(r.s); assert(n >= 3 && n <= 12, `${n} membres à une heure`); for (let k = 0; k < 3; k++) { r.absence(5.5 * 3600); r.session(8); } const m = U.nb(r.s); assert(m >= 10 && m <= 32, `${m} membres au premier soir`);
});
console.log(`${ok} contrôles réussis${process.exitCode ? ', des échecs ci-dessus' : ''}.`);
