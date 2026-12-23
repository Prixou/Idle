/* Moteur, les ombres : un monstre abattu laisse parfois la sienne ; on la relève, elle rejoint l'armée. Nombres : DATA.ombres (src/data/recrues-ombres.js). Contrat : docs/GUILDE.md, section 13.
   s.guilde.ombres = { l: { espèce: combien de fois relevée }, file: [{ k, e }] (k : l'espèce ; e : essais déjà ratés), garde: l'espèce qui se bat avec Ilan ou '' }
   Aux côtés d'Ilan, une ombre porte l'identifiant « ombre:<espèce> » ; J.guilde.personne et J.combat.ami savent la lire. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, P = D.ombres, U = J.guilde, ev = J.ev, O = (J.ombres = {});
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus), etat = (s) => s.guilde.ombres, a = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  O.especes = []; for (const z of D.zones) { for (const k of z.mobs) if (!O.especes.includes(k)) O.especes.push(k); if (!O.especes.includes(z.boss)) O.especes.push(z.boss); } // dans l'ordre des zones
  O.gardien = (k) => a(D.boss, k); const sorte = (k) => (O.gardien(k) ? 'gardien' : 'mob'); O.fiche = (k) => (O.gardien(k) ? D.boss[k] : D.monstres[k]); O.nom = (k) => (O.fiche(k) || { nom: k }).nom;
  O.zone = (k) => D.zones.findIndex((z) => z.boss === k || z.mobs.includes(k));
  O.ouvert = (s) => U.fondee(s) && (U.nbGroupe(s, 'ombres') > 0 || Object.keys(etat(s).l).length > 0);
  O.combien = (s, k) => etat(s).l[k] || 0;
  O.grade = (s, k) => { const n = O.combien(s, k), t = sorte(k); let g = 0; while (g < P.grades.length && n >= P.grades[g][t]) g++; return g; }; // 0 : jamais relevée
  O.suivant = (s, k) => { const g = O.grade(s, k); return g < P.grades.length ? P.grades[g][sorte(k)] : 0; }; // combien il en faudra pour le prochain grade ; 0 : elle est au plus
  O.liste = (s) => O.especes.map((k) => ({ k, nom: O.nom(k), gardien: O.gardien(k), z: O.zone(k), n: O.combien(s, k), grade: O.grade(s, k), but: O.suivant(s, k) }));
  O.nb = (s) => O.especes.filter((k) => O.combien(s, k) > 0).length;
  O.bonus = (s) => { let v = 0; const l = etat(s).l; for (const k in l) v += P.force[sorte(k)] * O.grade(s, k); return v; }; // dégâts d'Ilan : lu par J.stats
  O.file = (s) => etat(s).file.map((x) => ({ k: x.k, reste: P.relever.essais - x.e, chance: O.chance(s, x.k) }));
  O.chance = (s, k) => Math.min(P.relever.max, P.relever[sorte(k)] + P.relever.membre * U.nbGroupe(s, 'ombres'));
  O.seules = (s) => U.liste(s).some((id) => U.traits(s, id).some((t) => (D.guilde.traits[t] || {}).ombres)); // quelqu'un les relève pour toi

  /* un monstre tombe : laisse-t-il quelque chose ? Rien dans les copies où l'on simule un combat, rien si elle est déjà au plus */
  O.tombe = (s, k, elite) => {
    if (s._muet || !O.ouvert(s) || !O.especes.includes(k) || !O.suivant(s, k)) return false; const e = etat(s); if (!O.gardien(k) && J.h() >= P.laisse[elite ? 'elite' : 'mob']) return false;
    if (O.seules(s)) { let ok = false; for (let i = 0; i < P.relever.essais && !ok; i++) ok = J.h() < O.chance(s, k); if (ok) lever(s, k, 1); return ok; }
    if (e.file.length >= P.file) { if (!O.gardien(k)) return false; const i = e.file.findIndex((x) => !O.gardien(x.k)); if (i < 0) return false; e.file.splice(i, 1); } // un gardien prend la place d'un petit
    e.file.push({ k, e: 0 }); ev(s, 'ombre:reste', { k }); return true;
  };
  /* pendant l'absence, l'équipe a chassé : de quoi remplir la file, pas davantage */
  O.absence = (s, z, tues) => { if (!O.ouvert(s)) return 0; const l = D.zones[z].mobs.filter((k) => O.suivant(s, k)); let n = 0; if (!l.length) return 0; const seules = O.seules(s); for (let i = 0; i < P.file && (i + 1) * 3 <= tues * P.laisse.mob; i++) { const k = J.parmi(l); if (seules) lever(s, k, 1); else if (etat(s).file.length < P.file) etat(s).file.push({ k, e: 0 }); else break; n++; } return n; };
  function lever(s, k, seule) {
    const e = etat(s), av = O.grade(s, k); e.l[k] = O.combien(s, k) + 1; s.compteurs.ombres = (s.compteurs.ombres || 0) + 1; const grade = O.grade(s, k); if (!e.garde) e.garde = k; if (grade > av) J.touche(s); if (e.garde === k) J.combat.rappeler(s);
    ev(s, 'ombre:levee', { k, n: e.l[k], grade, monte: grade > av, neuve: av === 0, seule: !!seule }); return { ok: true, levee: true, k, n: e.l[k], grade, monte: grade > av, neuve: av === 0 };
  }
  /* un essai sur l'ombre i de la file : { ok, levee, k, … } ou, si elle retombe, { ok, levee: false, k, reste } (reste 0 : elle s'est effacée) */
  O.relever = (s, i) => {
    const e = etat(s), x = e.file[i || 0]; if (!x) return non('rien'); if (!O.ouvert(s)) return non('ferme'); if (J.h() < O.chance(s, x.k)) { e.file.splice(i || 0, 1); return lever(s, x.k); }
    x.e++; const reste = P.relever.essais - x.e; if (reste <= 0) e.file.splice(i || 0, 1); ev(s, 'ombre:rate', { k: x.k, reste }); return { ok: true, levee: false, k: x.k, reste };
  };
  O.garder = (s, k) => { const e = etat(s); if (k && !O.combien(s, k)) return non('rien'); e.garde = e.garde === k ? '' : k || ''; J.touche(s); J.combat.rappeler(s); ev(s, 'ombre:garde', { k: e.garde }); return { ok: true, garde: e.garde }; };

  // ------------------------------------------------------------------ au combat
  O.idGarde = (s) => { const k = etat(s).garde; return k && O.combien(s, k) ? 'ombre:' + k : ''; };
  O.espece = (id) => (typeof id === 'string' && id.startsWith('ombre:') ? id.slice(6) : '');
  O.personne = (id) => { const k = O.espece(id), r = D.guilde.roles.embuscade; return { id, nom: O.nom(k), court: O.nom(k).replace(/^(Le|La|Les|L’)\s*/, ''), role: 'embuscade', cadence: r.cadence, texte: r.texte, famille: 'lame' }; };
  O.bataille = (s, id) => { const k = O.espece(id), g = Math.max(1, O.grade(s, k)), v = P.garde[sorte(k)]; return { atk: J.stats(s).atk * (v[0] + v[1] * (g - 1)), role: 'embuscade', cadence: D.guilde.roles.embuscade.cadence, famille: 'lame', k: 1 }; };

  O.relire = (s) => {
    const e = s.guilde.ombres, n = { l: {}, file: [], garde: '' }; if (e && typeof e === 'object') {
      if (e.l && typeof e.l === 'object') for (const k of O.especes) { const x = e.l[k]; if (a(e.l, k) && typeof x === 'number' && isFinite(x) && x >= 1) n.l[k] = Math.floor(Math.min(x, 1e6)); }
      if (Array.isArray(e.file)) n.file = e.file.filter((x) => x && O.especes.includes(x.k)).slice(0, P.file).map((x) => ({ k: x.k, e: Math.floor(J.borne(+x.e || 0, 0, P.relever.essais - 1)) })); if (n.l[e.garde]) n.garde = e.garde;
    } s.guilde.ombres = n;
  };
})(typeof window !== 'undefined' ? window : globalThis);
