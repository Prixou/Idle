/* Contrôles du moteur. Usage : node tests/test-moteur.js */
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert');
const { Robot, J } = require('./robot.js');
const { D, R, forge: F, combat: C } = J;
let ok = 0; const essai = (nom, f) => { try { f(); ok++; } catch (e) { console.log(`✗ ${nom}\n   ${e.stack.split('\n').slice(0, 4).join('\n   ')}`); process.exitCode = 1; } };
const proche = (a, b, e, m) => assert(Math.abs(a - b) <= e, `${m || ''} attendu ${b} ± ${e}, obtenu ${a}`);
const riche = (z) => { const s = J.nouvelle(0); s.classe = true; s.dette = { etabli: true, comptoir: true, atelier: true }; s.or = 1e12; s.eclats = 1e6; s.chasse.ouverte = true; s.chasse.zoneMax = z; s.chasse.sommet = Array(z + 1).fill(10); for (let t = 0; t <= z + 1; t++) { J.ajoute(s.minerai, t, 1e6); J.ajoute(s.composants, t, 1e6); J.ajoute(s.noyaux, t, 1e3); for (const k of D.ordre) s.plans[k + t] = 1; } for (const f of D.ordreFamilles) s.familles[f] = 1; return s; };
const habille = (s, t, q, plus) => { for (const k of D.ordre) { const o = F.creer(s, { slot: k, famille: 'lame', t, q, plus, runes: F.runes(k, q, null) }); s.objets.push(o); s.porte[k] = o.id; } J.touche(s); return s; };

essai('données : tout ce qui est cité existe', () => {
  for (const z of D.zones) { assert(D.boss[z.boss], z.boss); for (const m of z.mobs) assert(D.monstres[m], m); }
  for (const c of D.catalyseurs) assert(D.runes[c], c); for (const k in D.dons) for (const x of D.dons[k].sur) assert(D.emplacements[x], k);
  for (const id of D.ordreClients) { assert(D.clients[id] && D.allures[id], id); assert(D.familles[D.clients[id].famille], id); }
  for (const r of D.rivaux) { assert(D.familles[r.famille], r.id); assert(r.allure, r.id); } for (let i = 1; i < D.rivaux.length; i++) assert(D.rivaux[i].score > D.rivaux[i - 1].score, D.rivaux[i].id);
  for (const k in D.noms) assert.strictEqual(D.noms[k].length, 6, k); for (const k in D.noms) assert(D.chants[k], k);
});
essai('forge : coûts payés au début, reprise après une interruption', () => {
  J.semer(1); let s = J.nouvelle(0); assert.strictEqual(F.commencer(s, { slot: 'arme', famille: 'lame', t: 0 }).raison, 'materiaux'); s.minerai[0] = 6; assert(F.commencer(s, { slot: 'arme', famille: 'lame', t: 0 }).ok); assert.strictEqual(s.minerai[0], 0);
  F.frapper(s, 2); F.frapper(s, 1); s = J.relire(J.ecrire(s), 0); assert.strictEqual(s.enclume.notes.length, 2); while (s.enclume.phase === 'frappe') F.frapper(s, 2); assert.strictEqual(s.enclume.phase, 'choix'); const r = F.tremper(s); assert(r.ok && s.objets.length === 1); assert(F.ranger(s).ok && s.enclume === null);
});
essai('forge : sans la classe, jamais mieux que Rare et rien à perdre', () => {
  J.semer(2); const s = J.nouvelle(0); const n = [0, 0]; for (let i = 0; i < 400; i++) { s.minerai[0] = 6; F.commencer(s, { slot: 'arme', famille: 'lame', t: 0 }); while (s.enclume.phase === 'frappe') F.frapper(s, 1); while (s.enclume.phase === 'choix') { const q = s.enclume.q; const r = F.encore(s, 1); assert(!r.ok || r.q >= q); } F.tremper(s); n[s.objets[0].q]++; F.ranger(s); s.objets = []; } assert(n[1] > 180 && n[0] > 60, n.join());
});
essai('forge : répartition des qualités et prix du risque', () => {
  J.semer(3); const s = riche(2), n = [0, 0, 0, 0, 0, 0]; s.xp = 12 * 100; for (let i = 0; i < 3000; i++) { s.coups = 0; F.commencer(s, { slot: 'armure', t: 2 }); while (s.enclume.phase === 'frappe') F.frapper(s, J.h() < 0.6 ? 2 : 1); let g = 0; while (s.enclume.phase === 'choix' && g++ < 20) { if (s.enclume.q >= 3) break; F.encore(s, J.h() < 0.6 ? 2 : 1); } const r = F.tremper(s); n[r.objet.q]++; if (s.enclume.phase === 'don') F.choisirDon(s, s.enclume.dons[0]); F.ranger(s); s.objets = []; } const p = n.map((x) => x / 3000); assert(p[3] > 0.25 && p[3] < 0.6, 'Unique ' + p.join()); assert(p[0] < 0.2, 'Normal ' + p.join());
});
essai('forge : le coup du sort monte toujours, jamais au-delà de Légendaire', () => {
  J.semer(4); const s = riche(1); for (let i = 0; i < 200; i++) { s.coups = 3; F.commencer(s, { slot: 'anneau', t: 1, ardent: false }); while (s.enclume.phase === 'frappe') F.frapper(s, 2); while (s.enclume.phase === 'choix' && F.peutForcer(s)) { const q = s.enclume.q; const r = F.encore(s, 0, true); assert(r.reussi && r.q === q + 1 && r.q <= 4); } F.tremper(s); if (s.enclume.phase === 'don') F.choisirDon(s, s.enclume.dons[0]); F.ranger(s); s.objets = []; }
});
essai('porter transmet le renfort, sans duplication', () => {
  const s = riche(2); const a = F.creer(s, { slot: 'arme', famille: 'lame', t: 1, q: 1, plus: 7 }), b = F.creer(s, { slot: 'arme', famille: 'lame', t: 2, q: 2, plus: 0 }); s.objets.push(a, b); s.porte.arme = a.id; J.touche(s); const r = J.porter(s, b.id); assert.strictEqual(b.plus, 5); assert.strictEqual(a.plus, 0); assert.strictEqual(r.transmis, 5); J.porter(s, a.id); assert.strictEqual(a.plus, 5); assert.strictEqual(b.plus, 0);
});
essai('renfort : jamais sous le palier +5, protection respectée', () => {
  J.semer(5); const s = riche(1); const o = F.creer(s, { slot: 'arme', famille: 'lame', t: 0, q: 1, plus: 5 }); s.objets.push(o); for (let i = 0; i < 400; i++) { const av = o.plus; J.renfort.faire(s, o.id); assert(o.plus >= 5 && o.plus <= 10); if (av === 10) o.plus = 5; } o.plus = 7; o.echecs = 0; for (let i = 0; i < 40; i++) { const av = o.plus, r = J.renfort.faire(s, o.id, { protege: true }); if (r.ok) assert(o.plus >= av); }
});
essai('vente et fonte : jamais ce qui est porté ou verrouillé', () => {
  const s = habille(riche(1), 1, 2, 0), n = s.objets.length; const r = J.vendre(s, s.objets.map((o) => o.id)); assert.strictEqual(r.n, 0); assert.strictEqual(s.objets.length, n); const o = F.creer(s, { slot: 'arme', famille: 'lame', t: 1, q: 0 }); s.objets.push(o); J.verrouiller(s, o.id); assert.strictEqual(J.fondre(s, [o.id]).n, 0); J.verrouiller(s, o.id); assert.strictEqual(J.fondre(s, [o.id]).n, 1);
});
essai('vente et fonte : la dernière se reprend, une seule fois', () => {
  const s = riche(1); for (let i = 0; i < 3; i++) s.objets.push(F.creer(s, { slot: 'casque', t: 1, q: i })); const av = J.ecrire(s); J.vendre(s, s.objets.map((o) => o.id)); assert.strictEqual(s.objets.length, 0); assert(J.annuler(s).ok); assert.strictEqual(J.ecrire(s), av); assert(!J.annuler(s).ok); J.fondre(s, s.objets.map((o) => o.id)); assert(J.annuler(s).ok); assert.strictEqual(J.ecrire(s), av); J.vendre(s, [s.objets[0].id]); s.or = 0; assert(!J.annuler(s).ok, 'déjà dépensé');
});
essai('forge : l’échelle annoncée est celle qu’on joue', () => {
  J.semer(14); const s = riche(1), p = { slot: 'casque', t: 1 }, l = F.echelle(s, p, 1); assert.strictEqual(l.length, 5); assert(l[0] > l[1] && l[1] > l[2] && l[4] > 0); F.commencer(s, p); while (s.enclume.phase === 'frappe') F.frapper(s, 2); proche(F.chance(s, 1), l[s.enclume.q], 1e-9, 'chance'); const e = F.essai(s, p, 2); assert(e.stat > 0 && e.apercu.pv[1] > e.apercu.pv[0]); assert.strictEqual(F.echelle(J.nouvelle(0), p)[1], 0);
});
essai('toucher un monstre fait mal, sans dépasser sept coups par seconde', () => {
  J.semer(15); const s = habille(riche(1), 1, 2, 0); s.chasse.zone = 1; s.chasse.etape = 5; C.chasse(s); while (s._c.phase !== 'combat') J.avancer(s, 0.05); let n = 0; const t0 = s._c.horloge; for (let i = 0; i < 60 && s._c.phase === 'combat'; i++) { for (let k = 0; k < 5; k++) if (C.etincelle(s).ok) n++; J.avancer(s, 0.05); } const d = s._c.horloge - t0; assert(n >= 1 && n <= 1 + d / 0.14, `${n} étincelles en ${d.toFixed(2)} s`); proche(C.instant(s), s._c.horloge, 0.051);
});
essai('contre un boss, l’étincelle ne part qu’entre deux charges, et peut l’achever', () => {
  J.semer(17); const s = habille(riche(1), 1, 2, 0); s.chasse.zone = 0; s.chasse.sommet[0] = 10; C.defier(s, 0); C.direct = true; let dehors = 0, dedans = 0;
  for (let i = 0; i < 1200 && s._c.phase !== 'fini'; i++) { const b = s._c.boss, occupe = b.charge || b.rupture > 0, combat = s._c.phase === 'combat', r = C.etincelle(s, 0); if (combat && occupe) { assert(!r.ok, 'étincelle pendant une charge'); dedans++; } else if (r.ok) { dehors++; proche(r.degats, r.degats, 1); } J.avancer(s, 0.05); }
  assert(dehors > 3 && dedans > 3, `${dehors} dehors, ${dedans} dedans`);
  const t = habille(riche(1), 1, 2, 0); t.chasse.zone = 0; t.chasse.sommet[0] = 10; C.defier(t, 0); while (t._c.phase !== 'combat') J.avancer(t, 0.05); t._c.boss.charge = null; t._c.boss.rupture = 0; t._c.e[0].pv = 0.01; assert(C.etincelle(t, 0).ok); assert.strictEqual(t._c.issue, 'victoire'); assert.strictEqual(J.lire(t.chasse.boss, 0), 1); C.direct = false;
});
essai('une sauvegarde venue d’ailleurs ne peut rien glisser dans la page', () => {
  const r = new Robot(16); r.session(4); const s = JSON.parse(J.ecrire(r.s)); s.objets.push({ id: 9999, slot: 'arme', famille: 'lame', t: 0, q: 4, plus: 0, runes: [], nom: '<img src=x onerror="alert(1)">' }); s.commandes.push({ id: 1, client: 'intrus', slot: 'arme', t: 0, q: 0 }); s.visite.file = ['<b>']; s.histoire.file = ['inconnue']; s.oeuvre.verse = [{ nom: '<script>', slot: 'arme', q: 9, t: 0 }]; const t = J.relire(JSON.stringify(s), 0); assert(!/[<>]/.test(J.ecrire(t))); assert(t.commandes.every((c) => c.client !== 'intrus')); assert.strictEqual(t.visite.file.length + t.histoire.file.length, 0); assert.strictEqual(t.oeuvre.verse[0].q, 5);
});
essai('une sauvegarde abîmée se répare, ou se refuse, mais ne plante jamais', () => {
  const r = new Robot(16); r.session(6); const sain = J.ecrire(r.s), faux = [null, -1, 'x', {}, [], true, 99], voie = (o, c, l) => { if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 12)) { l.push([...c, k]); if (c.length < 3) voie(o[k], [...c, k], l); } return l; };
  for (const c of voie(JSON.parse(sain), [], [])) for (const m of faux) {
    const b = JSON.parse(sain); let o = b; for (const k of c.slice(0, -1)) o = o[k]; o[c[c.length - 1]] = m; const s = J.relire(JSON.stringify(b), 1); if (!s) continue;
    try { for (let i = 0; i < 3; i++) J.avancer(s, 0.25); J.absence(s, 300); J.guide(s); J.pastilles(s); assert(isFinite(J.puissance(s)) && isFinite(s.or) && isFinite(s.xp), 'un nombre perdu'); } catch (e) { assert(false, `${c.join('.')} = ${JSON.stringify(m)} : ${e.message}`); }
  }
});
essai('l’horloge du téléphone peut reculer', () => { const s = J.nouvelle(1e12); s.vu = 1e12 - 5 * 86400000; assert.strictEqual(J.jour(s), 1); });
essai('combat : un héros équipé avance, un héros nu recule', () => {
  J.semer(6); const s = habille(riche(1), 1, 1, 5); s.chasse.sommet = [10, 1]; s.chasse.zone = 1; s.chasse.etape = 1; for (let i = 0; i < 1200; i++) J.avancer(s, 0.25); assert(s.chasse.etape >= 5, 'étape ' + s.chasse.etape); assert(s.composants[1] > 1e6);
  const n = J.nouvelle(0); n.chasse = Object.assign(n.chasse, { ouverte: true, zoneMax: 3, zone: 3, etape: 5, sommet: [10, 10, 10, 6] }); for (let i = 0; i < 400; i++) J.avancer(n, 0.25); assert(n.chasse.etape < 5, 'étape ' + n.chasse.etape);
});
essai('boss : « prêt » annonce bien l\'issue sans parade', () => {
  for (const [z, q, p] of [[0, 1, 9], [2, 4, 8], [4, 5, 10]]) { const s = habille(riche(z), z, q, p); s.arbre.poigne = 6; J.touche(s); const v = C.pretBoss(s, z); C.direct = false; let g = 0; for (let i = 0; i < 6; i++) { J.semer(50 + i); s.chasse.zoneMax = z; s.chasse.boss = []; C.defier(s, z); for (let k = 0; k < 2000 && C.serieux(s); k++) J.avancer(s, 0.1); if (s._c.issue === 'victoire' || J.lire(s.chasse.boss, z)) g++; s._c = null; s.chasse.cicatrices = []; } assert(v >= 1.1 ? g >= 5 : v < 0.7 ? g <= 1 : true, `zone ${z} prêt ${v.toFixed(2)} gagnés ${g}/6`); }
});
essai('boss : la défaite laisse une cicatrice, la fuite aussi, sans tricher', () => {
  J.semer(8); const s = habille(riche(1), 0, 1, 2); s.chasse.sommet = [10, 10]; C.defier(s, 1); for (let k = 0; k < 3000 && C.serieux(s); k++) J.avancer(s, 0.1); assert(s.chasse.cicatrices[1] > 0 && s.chasse.cicatrices[1] <= R.boss.cicatrice[1]); assert.strictEqual(J.lire(s.chasse.boss, 1), 0);
});
essai('absence : plafonnée, sans perte, plus longue = plus rentable', () => {
  J.semer(9); const f = () => { const s = habille(riche(2), 2, 2, 5); s.or = 0; s.minerai = [0, 0, 0, 0]; s.composants = [0, 0, 0, 0]; s.mineurs = [4, 4, 4]; s.etablis = [{ niv: 5, plan: null, av: 0 }, { niv: 3, plan: null, av: 0 }]; s.chasse.zone = 1; return s; }; const a = J.absence(f(), 3600), b = J.absence(f(), 28800), c = J.absence(f(), 90000); assert(a.or > 0 && b.or > 4 * a.or); proche(c.or / b.or, 1, 0.25, 'plafond'); assert(c.plein && !b.plein); assert.strictEqual(J.absence(f(), 30), null);
});
essai('commandes : arrivent, se livrent, le client garde sa pièce', () => {
  J.semer(10); const s = habille(riche(1), 1, 1, 0); for (let i = 0; i < 100; i++) J.commandes.avancer(s, 30); assert(s.commandes.length >= 1); const c = s.commandes[0], o = F.creer(s, { slot: c.slot, famille: c.famille, t: c.t, q: 4, runes: c.rune ? [{ id: c.rune, rang: 1 }] : [] }); s.objets.push(o); const or = s.or, r = J.commandes.livrer(s, c.id, o.id); assert(r.ok && s.or > or && s.livraisons === 1); if (c.slot === 'arme' || c.slot === 'armure') assert.strictEqual(s.clients[c.client][c.slot].id, o.id); assert(!s.objets.includes(o));
});
essai('commandes : rien au-dessus de ce que la forge sait faire', () => {
  J.semer(18); for (const classe of [false, true]) { const s = riche(2); s.classe = classe; s.livraisons = 99; const vues = {}; for (const id of D.ordreClients) s.clients[id] = { n: 3, arme: F.creer(s, { slot: 'arme', famille: D.clients[id].famille, t: 2, q: classe ? 3 : 1 }), armure: F.creer(s, { slot: 'armure', t: 2, q: classe ? 3 : 1 }) }; // tous déjà bien servis : c'est là qu'ils en veulent trop
    for (let i = 0; i < 600; i++) { const c = J.commandes.creer(s); assert(c && c.q <= F.plafond(s), `qualité ${c && c.q} demandée, plafond ${F.plafond(s)}`); vues[c.q] = 1; } assert(vues[classe ? 4 : 1], 'le plafond n’est jamais atteint'); }
});
essai('renaissance : garde la mémoire, rend le reste', () => {
  J.semer(11); const s = habille(riche(5), 5, 4, 8); s.maitrise['lame5'] = 60; s.clients.maera = { n: 5, arme: null, armure: null }; s.avantPostes = [1e6, 1e6]; const g = J.lignee.gains(s); assert(g.oeuvre > 0 && g.braises > 0); const r = J.lignee.renaitre(s); assert(r.ok); assert.strictEqual(s.vie, 2); assert.strictEqual(s.objets.length, 0); assert.strictEqual(s.maitrise['lame5'], 60); assert.strictEqual(s.clients.maera.n, 5); assert.strictEqual(s.chasse.zone, 2); assert(s.composants[0] >= R.avantPoste.dot[0]); assert(J.puissance(s) > 0); J.avancer(s, 5);
});
essai('série : la vente d’office garde la pièce qu’un client attend', () => {
  J.semer(4); const s = habille(riche(2), 2, 3, 5); s.maitrise[J.cle('casque', undefined, 1)] = 50; s.options.venteAuto = 2; s.commandes = [{ id: 1, client: 'maera', slot: 'casque', t: 1, q: 1, rune: null }]; const r = F.serie(s, { slot: 'casque', t: 1 }, 10); assert.strictEqual(r.objets.length + r.vendus, 10); assert.strictEqual(r.objets.length, 1); assert(J.commandes.candidats(s, s.commandes[0]).length);
  s.commandes = []; assert.strictEqual(F.serie(s, { slot: 'casque', t: 1 }, 10).vendus, 10);
});
essai('fil rouge : sac plein, il fait trier avant de proposer une pièce ; les chantiers fermés ne se proposent pas', () => {
  const s = habille(riche(2), 2, 3, 5); s.histoire.faits.depart = s.histoire.faits.rang = 1; while (s.objets.length < R.sac) s.objets.push(F.creer(s, { slot: 'anneau', t: 0, q: 0 })); s.exceptions = [{ slot: 'arme', famille: 'lame', t: 2 }]; assert.strictEqual(J.guide(s).id, 'trier'); s.objets.pop(); assert.strictEqual(J.guide(s).id, 'exception');
  const d = habille(riche(0), 0, 1, 5); d.classe = false; d.histoire.faits.depart = d.histoire.faits.rang = 1; d.etablis.push({ niv: 1, plan: null, av: 0 }); for (let i = 0; i < 40; i++) { const g = J.guide(d); assert.notStrictEqual(g.id, 'batir'); d.joue += 100; }
});
essai('renaissance : les visiteurs qui attendaient ne prennent rien pour rien', () => {
  const s = habille(riche(4), 4, 2, 0); s.visite.file = ['colporteur', 'voyageur', 'chat']; assert(J.lignee.renaitre(s).ok); assert.strictEqual(s.chasse.zoneMax, 0); assert.deepStrictEqual(s.visite.file, ['chat']);
  s.visite.file = ['colporteur']; s.or = 1e6; assert.strictEqual(J.visites.repondre(s, 'colporteur', 0).effet.z, 0); assert.strictEqual(s.composants[0], 14); assert(!('-1' in s.composants));
});
essai('vente : le prix suit le Renom aussitôt, et ce qui est affiché est ce qui est payé', () => {
  const s = habille(riche(3), 3, 2, 0); s.renom = 99; const av = J.multVente(s); s.renom = 100; proche(J.multVente(s) / av, 1.01, 1e-9); s.etablis.push({ niv: 5, plan: null, av: 0 }); const o = F.creer(s, { slot: 'arme', famille: 'lame', t: 3, q: 4 }); s.objets.push(o); const p = J.prix(s, o); assert.strictEqual(J.vendre(s, [o.id]).or, p);
});
essai('sauvegarde : aller-retour exact, code vérifié, texte abîmé refusé', () => {
  const r = new Robot(12); r.session(6); const s = r.s, t = J.relire(J.ecrire(s), 0); assert.strictEqual(J.ecrire(t), J.ecrire(s)); const c = J.code(s); assert.strictEqual(J.ecrire(J.decode(`  ${c.slice(0, 80)}\n${c.slice(80)} `, 0)), J.ecrire(s)); assert.strictEqual(J.decode(c.slice(0, -9) + 'AAAA', 0), null); assert.strictEqual(J.relire('{"v":2', 0), null); assert.strictEqual(J.relire('n’importe quoi', 0), null); assert(!J.ecrire(s).includes('"_'));
});
essai('parties de la première version : reprises sans rien perdre', () => {
  const dir = path.join(__dirname, 'fixtures'); const l = fs.readdirSync(dir).filter((f) => f.startsWith('v1-')); assert(l.length >= 8); for (const f of l) { const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), s = J.relire(fs.readFileSync(path.join(dir, f), 'utf8'), 1e12); assert(s, f); assert.strictEqual(s.v, 2); assert.strictEqual(s.objets.length, a.items.length, f); assert.strictEqual(s.classe, a.chapter >= 4, f); assert(s.chasse.zoneMax >= a.maxZone, f); for (const k of D.ordre) assert.strictEqual(s.porte[k], a.equip[k] === undefined ? null : a.equip[k], f + ' ' + k); J.semer(1); for (let i = 0; i < 200; i++) J.avancer(s, 0.25); assert(isFinite(s.or) && isFinite(J.puissance(s)), f); J.guide(s); J.pastilles(s); J.conseils(s, s.chasse.zoneMax); }
});
essai('histoire : la première demi-heure se débloque dans le bon ordre', () => {
  const r = new Robot(13); r.session(25); const f = r.s.histoire.faits; for (const k of ['intro', 'saisie', 'depart', 'scelle-etabli', 'scelle-comptoir', 'scelle-atelier', 'dette', 'boss-1']) assert(f[k], k); assert(r.s.histoire.dague, 'la première dague est notée');
});
essai('le fil rouge propose toujours quelque chose de possible', () => {
  const vus = {}; for (const g of [21, 22]) { const r = new Robot(g); for (let k = 0; k < 6; k++) { r.session(4); for (let i = 0; i < 6; i++) { r.passe(3); const x = J.guide(r.s); assert(x && x.id && x.ou, 'guide'); vus[x.id] = 1; if (x.id === 'forger') assert(!F.manque(r.s, x.plan).length); } r.absence(3 * 3600); } } assert(Object.keys(vus).length >= 6, Object.keys(vus).join());
});
essai('le fil rouge varie : une envie boudée ou deux fois suivie laisse sa place', () => {
  for (const g of [21, 22, 23]) { const r = new Robot(g); r.session(20); for (let k = 0; k < 5; k++) { r.absence(4 * 3600); r.session(4); } const s = r.s, vus = []; r.absence(4 * 3600); s.exceptions = []; s.chasse.sommet[s.chasse.zoneMax] = 0; /* un boss jouable passe avant tout, et c'est voulu */ if (J.missions.rentres) for (const e of J.missions.rentres(s).slice()) J.missions.ouvrir(s, e.id); while (r.porteMieux()); for (const c of s.commandes.slice()) if (J.commandes.candidats(s, c).length) J.commandes.livrer(s, c.id);
    for (let i = 0; i < 8; i++) { const a = J.guide(s).id; assert.strictEqual(J.guide(s).id, a, 'il hésite'); vus.push(a); s.joue += 91; } assert(new Set(vus).size >= 3 && vus.every((x, i) => !i || x !== vus[i - 1]), `graine ${g} : ${vus.join(' ')}`); }
});
essai('rien ne devient infini ou négatif en une semaine', () => {
  const r = new Robot(31).jouer(3, 12, 3), s = r.s; const voir = (x, c) => { if (typeof x === 'number') assert(isFinite(x), c); else if (x && typeof x === 'object') for (const k in x) if (k[0] !== '_') voir(x[k], c + '.' + k); }; voir(s, 's'); assert(s.or >= 0); for (const k of ['minerai', 'composants', 'noyaux']) for (const n of s[k]) assert(n >= 0, k); assert(J.ecrire(s).length < 200000, 'sauvegarde trop lourde : ' + J.ecrire(s).length);
});
console.log(`${ok} contrôles réussis${process.exitCode ? ', des échecs ci-dessus' : ''}.`);
