/* Moteur, sauvegarde : écrire, relire, convertir une partie de la première version, code à copier-coller. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, F = J.forge;
  const nb = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d || 0);
  const tab = (x, n) => { const l = (Array.isArray(x) ? x : []).map((v) => Math.max(0, nb(v))); while (l.length < n) l.push(0); return l; };

  const propre = (x) => String(x).replace(/[<>&"'`]/g, (c) => (c === "'" ? '\u2019' : '')).slice(0, 24).trim(); // les seuls textes libres d'une partie
  J.ecrire = (s) => JSON.stringify(s, (k, v) => (k[0] === '_' ? undefined : v));

  /* Complète une partie avec les champs qui manquent (ajoutés depuis) et répare ce qui serait abîmé : chaque champ garde la nature qu'il a dans une partie neuve. */
  const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x), LIBRES = ['bonus', 'dernierPlan', 'emblemes'];
  function complete(s, m) {
    for (const k in m) {
      const a = s[k], b = m[k]; if (a === undefined || a === null) { if (b !== null) s[k] = b; }
      else if (objet(b)) { if (!objet(a)) s[k] = b; else if (!LIBRES.includes(k)) complete(a, b); }
      else if (Array.isArray(b) ? !Array.isArray(a) : typeof b === 'number' && (typeof a !== 'number' || !isFinite(a))) s[k] = b;
    } return s;
  }
  /* une pièce saine, ou rien */
  function piece(o) {
    if (!objet(o) || !D.emplacements[o.slot] || !(o.q >= 0 && o.q <= 5) || !(typeof o.t === 'number' && o.t >= 0)) return null; o.t = Math.floor(o.t); o.q = Math.floor(o.q); o.plus = Math.max(0, Math.floor(nb(o.plus))); o.vecu = J.borne(Math.floor(nb(o.vecu)), 0, D.guilde.membre.vecu); if (!o.vecu) delete o.vecu;
    o.runes = (Array.isArray(o.runes) ? o.runes : []).filter((r) => r && D.runes[r.id]).map((r) => ({ id: r.id, rang: J.borne(Math.floor(nb(r.rang, 1)), 1, D.runes[r.id].v.length) })); if (o.slot === 'arme' && !D.familles[o.famille]) o.famille = 'lame'; if (o.don && !D.dons[o.don]) delete o.don; if (o.nom !== undefined) { o.nom = propre(o.nom); if (!o.nom) delete o.nom; }
    if (o.chronique) o.chronique = (Array.isArray(o.chronique) ? o.chronique : []).filter(objet).map((c) => ({ c: propre(c.c), z: nb(c.z), jour: nb(c.jour, 1), vie: nb(c.vie, 1) })); return J.creuset.soigner(J.soignerPiece(o));
  }
  /* les expéditions d'avant la guilde rentrent d'un coup, avec tout ce qu'elles devaient rapporter */
  function rentrer(s) {
    for (const e of Array.isArray(s.expeditions) ? s.expeditions : []) {
      if (!objet(e) || !objet(s.clients[e.qui])) continue; const z = J.borne(Math.floor(nb(e.zone)), 0, s.chasse.zoneMax), h = J.borne(nb(e.duree), 0, 43200) / 3600, a = s.clients[e.qui].arme, r = J.borne(a ? J.stat(s, a) / (J.base('arme', z) * 1.4) : 0, 0.4, 1.6) * (1 + 0.15 * J.bat(s, 'auberge')) * (1 + 0.05 * J.cran(s, e.qui));
      J.ajoute(s.composants, z, Math.round(60 * h * r * Math.pow(0.93, h))); J.ajoute(s.minerai, z + 1, Math.round(40 * h * r * (1 + z))); J.ajoute(s.noyaux, z, Math.floor(0.35 * h * r + J.h())); s.eclats += Math.round((z + 1) * h * r * 1.5); s.compteurs.expeditions++;
    } delete s.expeditions;
  }
  /* une partie d'avant les attributs et les gemmes : chaque gardien déjà battu a laissé de quoi rattraper le retard */
  function ancienne(s) {
    const z = Math.max(s.chasse.zoneMax, nb(s.chasse.record)); for (const k of D.ordreEnsembles) if (D.ensembles[k].zone < z || J.lire(s.chasse.boss, D.ensembles[k].zone)) s.guilde.faits['ens-' + k] = 1;
    if (s.classe) J.graine(1 + (s.cree % 1e9), () => { for (let i = 0; i < Math.min(z, 12); i++) for (let n = 0; n < R.gemmes.reprise; n++) s.gemmes[J.parmi(D.ordreGemmes)][Math.min(2, Math.floor(i / 3))]++; });
  }
  J.relire = (txt, maintenant) => { // texte -> partie jouable, ou null si illisible
    let b; try { b = typeof txt === 'string' ? JSON.parse(txt) : txt; } catch (e) { return null; } if (!b || typeof b !== 'object') return null;
    if (b.v === 1) return J.convertirV1(b, maintenant); if (b.v !== 2) return null; const avant = !objet(b.guilde), rythme = !(objet(b.options) && b.options.sort !== undefined), parure = !objet(b.gemmes); // une partie d'avant la guilde ; d'avant la forge en un clic
    const s = complete(b, J.nouvelle(maintenant)); for (const k of ['minerai', 'composants', 'noyaux', 'mineurs']) s[k] = tab(s[k], 6);
    s.objets = s.objets.map(piece).filter(Boolean); s.etablis = s.etablis.filter(objet); for (const e of s.etablis) { e.niv = Math.max(1, Math.floor(nb(e.niv, 1))); e.av = nb(e.av); }
    const q = s.chasse, ent = (x, d, n) => Math.floor(J.borne(nb(x, d), d, n)); q.zoneMax = ent(q.zoneMax, 0, 999); q.zone = ent(q.zone, 0, q.zoneMax); q.sommet = tab(q.sommet, q.zoneMax + 1).map((x) => ent(x, 1, 10)); q.etape = ent(q.etape, 1, 10);
    for (const k of D.corps) { const o = J.objet(s, s.porte[k]); s.porte[k] = o && o.slot === k ? o.id : null; } for (const id in s.clients) if (!D.clients[id]) delete s.clients[id]; else if (!objet(s.clients[id])) s.clients[id] = { n: 0, arme: null, armure: null }; else s.clients[id].n = nb(s.clients[id].n); s.commandes = s.commandes.filter((c) => c && D.clients[c.client] && D.emplacements[c.slot] && (!c.rune || D.runes[c.rune]) && (c.slot !== 'arme' || D.familles[c.famille])); for (const c of s.commandes) { c.id = nb(c.id); c.t = nb(c.t); c.q = J.borne(nb(c.q), 0, 5); }
    s.visite.file = s.visite.file.filter((id) => J.visites.liste[id]); s.histoire.file = s.histoire.file.filter((id) => J.histoire.scenes.some((x) => x.id === id)); s.oeuvre.verse = (Array.isArray(s.oeuvre.verse) ? s.oeuvre.verse : []).filter((x) => x && D.emplacements[x.slot]).map((x) => ({ nom: propre(x.nom), q: J.borne(nb(x.q), 0, 5), t: nb(x.t), slot: x.slot, famille: D.familles[x.famille] ? x.famille : undefined, v: nb(x.v) }));
    for (const id in s.clients) for (const k of ['arme', 'armure']) s.clients[id][k] = piece(s.clients[id][k]); for (const k in s.compteurs) s.compteurs[k] = nb(s.compteurs[k]);
    s.gemmes = Object.assign(J.gemmes.neuves(), Object.fromEntries(D.ordreGemmes.map((id) => [id, tab(s.gemmes[id], R.gemmes.valeur.length).slice(0, R.gemmes.valeur.length).map(Math.floor)])));
    if (parure) ancienne(s); if (s.expeditions) rentrer(s); if (avant) J.guilde.reprendre(s); if (rythme) J.quetes.convertir(s); J.guilde.relire(s, piece); if (J.noms) J.noms.relire(s); J.creuset.relire(s); J.contrats.relire(s); J.auto.relire(s, piece);
    const e = s.enclume; if (objet(e) && e.phase === 'choix') { e.phase = 'trempe'; e.q = J.borne(Math.floor(nb(e.q)), 0, 5); } if (rythme && objet(e) && e.phase === 'frappe') e.notes = []; if (e && (!D.emplacements[e.slot] || (e.slot === 'arme' && !D.familles[e.famille]) || !['frappe', 'trempe', 'don', 'fini'].includes(e.phase) || !Array.isArray(e.notes))) s.enclume = null;
    const gr = s.grave, go = gr && J.objet(s, gr.id); if (gr && !(go && go.runes[gr.i] && objet(gr.rune) && D.runes[gr.rune.id])) s.grave = null; else if (gr) gr.rune = { id: gr.rune.id, rang: J.borne(Math.floor(nb(gr.rune.rang, 1)), 1, D.runes[gr.rune.id].v.length) };
    return s;
  };

  /* Première version : on garde tout ce que le joueur a gagné, à la valeur des nouvelles règles. */
  J.convertirV1 = (a, maintenant) => {
    const s = J.nouvelle(maintenant || nb(a.lastSeen)); s.vu = nb(a.lastSeen, s.vu) || s.vu; const zm = J.borne(nb(a.maxZone), 0, 5), ch = nb(a.chapter), bosses = tab(a.bosses, 6);
    s.minerai = tab(a.ores, 6).map((n, t) => Math.min(n, 60 * D.emplacements.armure.minerai * (1 + 2 * t))); s.composants = tab(a.parts, 6).map((n) => Math.min(n, 400)); s.noyaux = tab(a.cores, 6).map((n) => Math.min(n, 30)); s.mineurs = tab(a.miners, 6);
    for (const r of a.recipes || []) if (/^(arme|armure|casque|anneau)[0-5]$/.test(r)) s.plans[r] = 1; if (bosses[0]) s.familles.masse = 1; if (bosses[1]) s.familles.jumelles = 1; if (bosses[2]) s.familles.lance = 1;
    s.classe = ch >= 4; s.xp = nb(a.smithXp); s.forges = nb(a.forged); s.livraisons = nb(a.ordersDone); s.renom = nb(a.reputation);
    for (const it of a.items || []) { if (!it || !D.emplacements[it.slot]) continue; const q = J.borne(nb(it.q), 0, 5), t = J.borne(nb(it.tier), 0, 5); const o = { id: nb(it.id), slot: it.slot, t, q, plus: J.borne(nb(it.plus), 0, 10), runes: F.runes(it.slot, q, null), attr: J.tirerAttributs(q, null), gemmes: [], echecs: 0, neuf: false, jour: 1 }; if (it.slot === 'arme') o.famille = 'lame'; if (q >= 4) { o.nom = F.nomNeuf(s, o.slot); o.don = J.parmi(Object.keys(D.dons).filter((k) => D.dons[k].sur.includes(o.slot))); o.baptiser = true; } s.objets.push(o); J.ajoute(s.parQualite, q, 1); s.livre[J.cle(o.slot, o.famille, t) + ':' + q] = 1; s.maitrise[J.cle(o.slot, o.famille, t)] = (s.maitrise[J.cle(o.slot, o.famille, t)] || 0) + 10; }
    s.prochain = Math.max(nb(a.nextId, 1), 1 + s.objets.reduce((m, o) => Math.max(m, o.id), 0)); for (const k of D.ordre) { const id = a.equip && a.equip[k]; if (id && J.objet(s, id)) s.porte[k] = id; }
    if (nb(a.bestQuality) && !s.parQualite[a.bestQuality]) s.parQualite[J.borne(a.bestQuality, 0, 5)] = 1; for (const k of ['fourneau', 'galerie', 'comptoir', 'garnison']) if (a.buildings && a.buildings[k]) s.batiments[k] = nb(a.buildings[k]);
    // l'or valait autrement : on le compte en pièces vendues, puis on le remet au nouveau prix
    const ventes = nb(a.gold) / Math.max(1, 3 * Math.pow(3, zm)); s.or = Math.round(Math.min(ventes, 400) * J.prixPlan(s, 'arme', 'lame', zm) * 0.5);
    if (a.debtPaid) { s.dette = { etabli: true, comptoir: true, atelier: true }; while (s.etablis.length < 1 + Math.min(2, zm)) s.etablis.push({ niv: 1 + 2 * zm, plan: null, av: 0 }); if (!s.mineurs[0]) s.mineurs[0] = 1; }
    const lv = s.livraisons, ids = D.ordreClients.filter((id) => lv >= D.arriveeClients[id]); if (a.debtPaid || lv) ids.forEach((id, i) => { s.clients[id] = { n: Math.floor(lv / ids.length) + (i < lv % ids.length ? 1 : 0), arme: null, armure: null }; });
    const q = s.chasse; q.ouverte = !!s.porte.arme || zm > 0 || s.forges > 1; q.zoneMax = zm; q.zone = J.borne(nb(a.zone), 0, zm); for (let z = 0; z <= zm; z++) { q.sommet[z] = bosses[z] ? 10 : J.borne(nb((a.maxStage || [])[z], 1), 1, 10); q.boss[z] = bosses[z] || 0; } if (bosses[5]) { q.zoneMax = 6; q.sommet[6] = 1; s.oeuvre.niveau = 1; } q.etape = J.borne(nb(a.stage, 1), 1, Math.min(9, q.sommet[q.zone])); s.compteurs.tues = q.boss.reduce((x, y) => x + y, 0) * 80;
    if (s.classe) s.ardents = R.ardents.max; if (s.forges || s.objets.length) s.histoire.v1 = true; // l'histoire déjà vécue ne se rejoue pas
    if (s.histoire.v1) { for (let i = 0; i < 3; i++) for (const x of J.histoire.scenes) if (!s.histoire.faits[x.id] && !x.guilde && x.id !== 'lignee' && x.id !== 'sidrael-1' && !(x.client && x.cran > 1) && x.si(s)) s.histoire.faits[x.id] = 1; for (const k of ['intro', 'saisie', 'depart']) if (q.ouverte) s.histoire.faits[k] = 1; if (s.histoire.faits['boss-1']) s.histoire.faits.rang = 1; for (const o of J.histoire.objectifs) { if (o.a(s) >= o.b) s.histoire.faits['but:' + o.id] = 1; else break; } }
    J.guilde.reprendre(s); const ev = s._ev; s._ev = []; J.touche(s); J.titres.verifier(s); s._ev = []; void ev; return s;
  };

  // ------------------------------------------------------------------ code de sauvegarde : du texte, à coller où l'on veut
  const vers64 = (t) => (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(t))) : Buffer.from(t, 'utf8').toString('base64'));
  const de64 = (t) => (typeof atob === 'function' ? decodeURIComponent(escape(atob(t))) : Buffer.from(t, 'base64').toString('utf8'));
  const somme = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  J.code = (s) => { const c = vers64(J.ecrire(s)); return `ENCLUME2.${somme(c)}.${c}`; };
  J.decode = (txt, maintenant) => { const m = /ENCLUME2\.([0-9a-z]+)\.([A-Za-z0-9+/=\s]+)/.exec(String(txt)); if (!m) return null; const c = m[2].replace(/\s+/g, ''); if (somme(c) !== m[1]) return null; try { return J.relire(de64(c), maintenant); } catch (e) { return null; } };
})(typeof window !== 'undefined' ? window : globalThis);
