/* Moteur, les noms des personnages : ceux que le joueur change (s.noms, dans sa partie) et ceux qui changent pour tout le monde (src/data/noms.js).
   Le nom vit dans les données (D.recrue, D.clients, D.rivaux) : tout le jeu l'y lit. Changer un nom l'écrit là, et dans les phrases des autres qui le citent.
   J.noms.appliquer(s)          pose les noms de cette partie (rend d'abord les premiers à tout le monde)
   J.noms.changer(s, id, nom)   un nouveau nom ; vide : son nom d'avant
   J.noms.lire(texte), J.noms.ecrire(noms)   la liste à copier et à coller : une ligne « identifiant = nom » par personnage */
(function (root) {
  'use strict';
  const J = root.Jeu, D = root.DATA, N = (J.noms = {}), non = (raison) => ({ ok: false, raison });
  const PREMIERS = {}, rival = (id) => D.rivaux.find((r) => r.id === id), a = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  for (const r of D.recrues) { const c = D.clients[r.id], v = rival(r.id); PREMIERS[r.id] = { nom: r.nom, court: r.court, c: c && [c.nom, c.court], v: v && v.nom }; }

  /* le petit nom, quand la place manque : « Pamphile » pour le Soldat Pamphile, « Anatole » pour Anatole Névé */
  const RANGS = /^(le|la|les|dame|maître|capitaine|vieux|vieil|vieille|soldat|frère|sœur|oncle|tante|madame|monsieur|mademoiselle|comtesse|comte|docteur|sire|mère|père|petit|petite|grand|grande|gros|grosse|dom|don|saint|sainte|baron|baronne|duc|duchesse|prince|princesse|reine|roi|sergent|caporal|colonel|général|amiral|juge|notaire|professeur|abbé|du|de|des|m\.|mme)$/i;
  N.petit = (nom) => { const l = nom.split(/\s+/); while (l.length > 1 && RANGS.test(l[0])) l.shift(); return l[0].replace(/[,;:]$/, ''); };
  const court = (nom) => (nom.length <= 10 ? nom : N.petit(nom));
  N.premier = (id) => (PREMIERS[id] ? PREMIERS[id].nom : '');                       // celui de sa fiche
  N.base = (id) => officiels()[id] || N.premier(id);                               // celui que tout le monde voit
  N.change = (id) => !!poses[id];

  // ------------------------------------------------------------------ la liste écrite
  N.lire = (texte) => {
    const o = {}; for (const ligne of String(texte || '').split(/\r?\n/)) { const m = /^\s*['"]?([\w-]+)['"]?\s*[=:]\s*(.+?)\s*$/.exec(ligne.replace(/\s{2,}#.*$/, '')); if (!m || !a(PREMIERS, m[1])) continue; const nom = J.guilde.nomPropre(m[2].replace(/,$/, '').replace(/^(['"])(.*)\1$/, '$2')); if (nom) o[m[1]] = nom; }
    return o;
  };
  N.ecrire = (noms) => D.recrues.filter((r) => a(noms, r.id)).map((r) => `${r.id} = ${noms[r.id]}`).join('\n');
  let lu = null, ecrit = null; function officiels() { if (ecrit !== D.nomsPersonnages) { ecrit = D.nomsPersonnages; lu = N.lire(D.nomsPersonnages); } return lu || {}; }
  /* tous les noms changés de cette partie : ceux de tout le monde, puis les siens */
  N.liste = (s) => { const o = Object.assign({}, officiels(), s && s.noms); for (const id in o) if (!a(PREMIERS, id) || o[id] === N.premier(id)) delete o[id]; return o; };

  // ------------------------------------------------------------------ les phrases qui citent quelqu'un
  const PHRASES = ['recrues', 'textes', 'voyages', 'appel', 'missions', 'clients', 'rivaux', 'zones', 'boss', 'ombres', 'guilde'], SAUF = new Set(['noms', 'blason', 'raretes']);
  let phrases = null, corpus = '';
  function recueillir() { // une seule fois, et seulement si un nom change
    if (phrases) return; phrases = []; const vus = new Set(), gens = new Set([...D.recrues, ...Object.values(D.clients), ...D.rivaux]);
    const marche = (o) => { if (!o || typeof o !== 'object' || vus.has(o)) return; vus.add(o); for (const k of Object.keys(o)) { const v = o[k]; if (typeof v === 'string') { if (/\s/.test(v) && !(gens.has(o) && (k === 'nom' || k === 'court'))) phrases.push({ o, k, t: v }); } else if (!(o === D.guilde && SAUF.has(k))) marche(v); } };
    for (const k of PHRASES) marche(D[k]); corpus = phrases.map((p) => p.t).join('\n');
  }
  const LETTRE = '[\\p{L}\\p{N}]', ech = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), voyelle = (t) => /^[aeiouyhàâäéèêëîïôöùûüœæ]/i.test(t);
  /* sous quels noms on parle de lui. Un nom qui est aussi un mot (Brume, Grenat) n'est pas reconnu en début de phrase, sauf pour les gens de l'histoire */
  function cites(id, nom) {
    const p = PREMIERS[id], l = new Map([[p.nom, nom]]), proche = !!(p.c || p.v || ['gaspard', 'suie', 'orvane'].includes(id)); if (p.c) { l.set(p.c[0], nom); l.set(p.c[1], court(nom)); }
    const petit = N.petit(p.nom); if (!l.has(petit) && (proche || RANGS.test(p.nom.split(/\s+/)[0])) && petit.length > 3 && !D.recrues.some((r) => r.id !== id && PREMIERS[r.id].nom === petit)) l.set(petit, court(nom));
    return [...l].map(([mot, par]) => ({ mot, par, commun: !proche && new RegExp(`(?<!${LETTRE})${ech(mot.toLowerCase())}s?(?!${LETTRE})`, 'u').test(corpus) }));
  }
  const DEBUT = /(^|[.!?…:»«\n—]\s*)$/;
  function reecrire(t, table, re) { // « d’Ulysse » devient « de Zeus », « de Zeus » devient « d’Ulysse »
    return t.replace(re, (tout, lien, mot, i) => { const x = table.get(mot); if (!x || (x.commun && DEBUT.test(t.slice(0, i) + (lien || '')))) return tout;
      if (lien && /['’]$/.test(lien)) { if (voyelle(x.par)) return lien + x.par; const n = lien.slice(0, -1); return (/^l$/i.test(n) ? '' : n + 'e ') + x.par; }
      if (lien && voyelle(x.par)) return lien.replace(/e\s+$/, '’') + x.par; return (lien || '') + x.par; });
  }

  // ------------------------------------------------------------------ poser
  let poses = {}, touches = [];
  function nommer(id, nom) { const p = PREMIERS[id], r = D.recrue[id], c = D.clients[id], v = rival(id), n = nom || p.nom; r.nom = n; if (p.court !== undefined) r.court = nom ? court(nom) : p.court; if (c) { c.nom = nom || p.c[0]; c.court = nom ? court(nom) : p.c[1]; } if (v) v.nom = nom || p.v; }
  N.appliquer = (s) => {
    const l = N.liste(s), ids = Object.keys(l); if (ids.length === Object.keys(poses).length && ids.every((id) => poses[id] === l[id])) return false;
    for (const id in poses) nommer(id); for (const p of touches) p.o[p.k] = p.t; touches = []; poses = l; if (!ids.length) return true;
    recueillir(); const table = new Map(); for (const id of ids) { nommer(id, l[id]); for (const x of cites(id, l[id])) table.set(x.mot, x); }
    const mots = [...table.keys()].sort((x, y) => y.length - x.length), re = new RegExp(`(?<!${LETTRE})((?:[dlnmstjc]|qu|jusqu|lorsqu|puisqu)['’]|(?:de|que|jusque|lorsque|puisque)\\s+)?(${mots.map(ech).join('|')})(?!${LETTRE})`, 'giu'), sur = new RegExp(mots.map(ech).join('|'));
    for (const p of phrases) if (sur.test(p.t)) { const t = reecrire(p.t, table, re); if (t !== p.t) { p.o[p.k] = t; touches.push(p); } }
    return true;
  };
  /* le petit nom de quelqu'un dont on a changé le nom, sinon rien */
  N.court = (id) => (poses[id] ? court(poses[id]) : '');
  N.changer = (s, id, nom) => { if (!a(PREMIERS, id)) return non('nom'); nom = J.guilde.nomPropre(nom); if (!nom || nom === N.base(id)) delete s.noms[id]; else s.noms[id] = nom; N.appliquer(s); return { ok: true, nom: D.recrue[id].nom }; };
  /* une liste collée : elle s'ajoute aux noms déjà changés. Rend combien de noms elle change */
  N.coller = (s, texte) => { const l = N.lire(texte), ids = Object.keys(l).filter((id) => l[id] !== D.recrue[id].nom); for (const id of Object.keys(l)) if (l[id] === N.base(id)) delete s.noms[id]; else s.noms[id] = l[id]; N.appliquer(s); return ids.length; };
  N.effacer = (s) => { s.noms = {}; N.appliquer(s); };
  /* une partie relue : seulement de vrais noms, de vraies personnes */
  N.relire = (s) => { const o = {}; for (const id in s.noms) if (a(PREMIERS, id) && typeof s.noms[id] === 'string') { const n = J.guilde.nomPropre(s.noms[id]); if (n) o[id] = n; } s.noms = o; };
  N.appliquer(null);
})(typeof globalThis !== 'undefined' ? globalThis : this);
