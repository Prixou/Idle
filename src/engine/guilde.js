/* Moteur, guilde : la fondation, les membres, leur équipement, la porte, les voies spéciales, le Registre. Contrat : docs/GUILDE.md.
   Précisions utiles aux autres fichiers :
   · etat(s, id) rend { etat: 'libre' | 'equipe' | 'voyage' | 'repos', reste } (reste : secondes de voyage ou de repos) ; un compagnon d'Ilan est « equipe », même fatigué, et n'est donc pas dans libres(s).
   · effets(s).voyages ne compte pas l'Auberge ; effets(s).porte est le nombre de places à la porte, tout compris ; effets(s).force est un multiplicateur (1,08), déjà dans force().
   · force() contient les traits permanents (DATA.guilde.permanents : force, belles, complet, vide, guilde) et le bonus de groupe ; tous les autres traits dépendent du voyage et reviennent à J.missions, « hasard » et « revanche » compris.
   · former(s, id, xp) ajoute l'expérience telle quelle : les traits qui l'augmentent sont déjà comptés par J.missions, qui l'écrit dans le rapport.
   · rencontrer(s, bonus, z) tire lui-même au sort (15 % + bonus), puis quelqu'un, de préférence du coin z ; hater(s, secondes) rapproche le prochain candidat.
   · geste(s, nom) s'appelle à chaque toucher ; au bout de DATA.guilde.gesteFois, le geste est accompli.
   · personne(s, id) rend { id, nom, court, role, cadence, texte, famille } pour un membre comme pour un client qui n'est pas encore de la guilde ; sur(s, id, slot) rend la pièce qu'il porte. */
(function (root) {
  'use strict';
  const J = root.Jeu, D = J.D, R = J.R, G = D.guilde, M = G.membre, F = J.forge, ev = J.ev, U = (J.guilde = {});
  const non = (raison, plus) => Object.assign({ ok: false, raison }, plus), a = (o, k) => Object.prototype.hasOwnProperty.call(o, k), fiche = (s, id) => (a(s.guilde.membres, id) ? s.guilde.membres[id] : null);
  const semence = (t) => { let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0; };
  const NB = '\u00a0', fr = J.fr = (t) => t.replace(/'/g, '’').replace(/ ([:;!?%»])/g, NB + '$1').replace(/« /g, '«' + NB), nombre = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NB);

  // ------------------------------------------------------------------ qui est là
  const rec = (U.rec = (id) => (a(D.recrue, id) ? D.recrue[id] : null));
  const PLACES = {}, places = (U.places = (id) => { const r = rec(id), e = r && r.e; return PLACES[e] || (PLACES[e] = ((D.especes[e] || D.especes.gens).places)); });
  const POIDS = {}, poids = (id) => { const e = (rec(id) || {}).e; if (!POIDS[e]) { const l = places(id).map((k) => M.poids[k]), t = l.reduce((x, y) => x + y, 0); POIDS[e] = l.map((x) => x / t); } return POIDS[e]; };
  U.ouverte = (s) => s.guilde.fondee > 0 || s.chasse.zoneMax >= 2 || s.vie > 1;
  U.fondee = (s) => s.guilde.fondee > 0;
  U.est = (s, id) => a(s.guilde.membres, id);
  const oublie = (s) => { s.guilde._n = null; }, r_b = (id) => !!(rec(id) || {}).b; // à appeler quand la liste des membres change
  const compte = (s) => { // les effectifs, comptés une fois pour toutes entre deux arrivées
    const g = s.guilde; if (g._n) return g._n; const c = { liste: Object.keys(g.membres), g: {}, e: {}, role: {}, r: G.raretes.map(() => 0), b: {}, dieux: [] };
    for (const id of c.liste) { const r = rec(id); if (!r) continue; c.g[r.g] = (c.g[r.g] || 0) + 1; c.e[r.e] = (c.e[r.e] || 0) + 1; c.role[r.role] = (c.role[r.role] || 0) + 1; c.r[r.r]++; if (r.b) { c.dieux.push(id); c.b[r.b[0]] = (c.b[r.b[0]] || 0) + U.valeurBienfait(id, g.membres[id].et); } } return (g._n = c);
  };
  /* les bienfaits : ce qu'un Divin apporte à toute la forge du seul fait d'être là ; plus fort à chaque étoile */
  U.valeurBienfait = (id, et) => { const r = rec(id), t = r && r.b && G.bienfaits[r.b[0]]; if (!t) return 0; const v = r.b[1] * (1 + G.bienfaitEtoile * (et || 0)); return t.u ? Math.floor(v + 1e-9) : v; };
  U.bienfait = (s, type) => compte(s).b[type] || 0;
  const dire1 = (type, v) => { const t = G.bienfaits[type]; return fr(t.texte.replace('{v}', t.u === 'n' ? String(Math.floor(v + 1e-9)) : t.points ? `${String(Math.round(v * 1000) / 10).replace('.', ',')} points` : `${String(Math.round(v * 1000) / 10).replace('.', ',')} %`)); };
  U.direBienfait = (id, et) => { const r = rec(id); return r && r.b ? dire1(r.b[0], U.valeurBienfait(id, et)) : ''; };
  U.bienfaits = (s) => { const c = compte(s); return { dieux: c.dieux.slice(), liste: Object.keys(G.bienfaits).filter((k) => c.b[k]).map((k) => ({ type: k, nom: G.bienfaits[k].nom, v: c.b[k], texte: dire1(k, c.b[k]) })) }; };
  U.liste = (s) => compte(s).liste.slice(); // dans l'ordre d'arrivée
  U.nb = (s) => compte(s).liste.length; U.nbGroupe = (s, g) => compte(s).g[g] || 0;
  const route = (s, id) => s.guilde.encours.find((e) => e.qui.includes(id)), enRoute = (s) => { const pris = new Set(); for (const e of s.guilde.encours) for (const id of e.qui) pris.add(id); return pris; };
  U.etat = (s, id) => { const m = fiche(s, id), e = m && route(s, id); if (!m) return { etat: 'inconnu', reste: 0 }; if (e) return { etat: 'voyage', reste: Math.max(0, e.reste || 0) }; if (s.equipe.includes(id)) return { etat: 'equipe', reste: m.rep }; return m.rep > 0 ? { etat: 'repos', reste: m.rep } : { etat: 'libre', reste: 0 }; };
  U.libres = (s) => { const pris = enRoute(s); for (const id of s.equipe) pris.add(id); return compte(s).liste.filter((id) => !pris.has(id) && !(s.guilde.membres[id].rep > 0)); };
  U.porteur = (s, si) => { for (const id of compte(s).liste) if (s.guilde.membres[id].e.some((o) => o && si(o))) return id; return null; }; // qui a cette pièce sur le dos
  U.portees = (s) => { const l = []; for (const id of compte(s).liste) for (const o of s.guilde.membres[id].e) if (o) l.push(o); for (const id in s.guilde.quetes) if (s.guilde.quetes[id].p) l.push(s.guilde.quetes[id].p); return l; }; // toutes les pièces que la guilde a sur le dos
  U.personne = (s, id) => { if (J.ombres && J.ombres.espece(id)) return J.ombres.personne(id); const r = rec(id), c = D.clients[id], role = r ? r.role : c ? c.role : 'bouclier', arme = U.sur(s, id, 'arme'); return { id, nom: r ? r.nom : c ? c.nom : id, court: c ? c.court : r ? r.nom : id, role, cadence: G.roles[role].cadence, texte: G.roles[role].texte, famille: arme ? arme.famille : r ? r.fam : c ? c.famille : 'lame' }; };

  // ------------------------------------------------------------------ niveaux : la guilde
  const EFFETS = (() => { const e = { equipe: 0, voyages: 0, porte: G.porte.places, compagnons: 0, salle: 0 }; return G.niveaux.map((n, i) => { for (const k in e) e[k] += n[k] || 0; return Object.freeze(Object.assign({ force: 1 + G.niveauForce * i }, e)); }); })();
  U.xpNiveau = (n) => G.niveaux[J.borne(n, 1, G.niveaux.length) - 1].xp; // expérience totale pour atteindre ce niveau
  U.niveau = (s) => { const x = s.guilde.xp; let n = 1; while (n < G.niveaux.length && x >= G.niveaux[n].xp) n++; return n; };
  U.effets = (s) => EFFETS[U.niveau(s) - 1];
  U.avance = (s) => { const xp = s.guilde.xp, niv = U.niveau(s), fin = niv >= G.niveaux.length, de = U.xpNiveau(niv), b = fin ? de : U.xpNiveau(niv + 1); return { niv, xp: Math.floor(xp), de, a: b, part: fin ? 1 : (xp - de) / (b - de), gain: fin ? '' : G.niveaux[niv].gain }; }; // gain : ce qu'ouvre le niveau suivant
  U.gagner = (s, xp) => {
    if (!(xp > 0) || !U.fondee(s)) return 0; const av = U.niveau(s); s.guilde.xp += xp; const ap = U.niveau(s);
    for (let n = av + 1; n <= ap; n++) { ev(s, 'guilde:niveau', { niv: n }); J.appel.gagner(s, D.appel.gains.niveau, 'niveau'); } if (ap > av) J.touche(s); return ap - av;
  };

  // ------------------------------------------------------------------ niveaux : un membre
  const SEUILS = [0, 0]; for (let n = 2; n <= 80; n++) SEUILS[n] = Math.round(M.xp[0] * Math.pow(n - 1, M.xp[1]));
  const plafond = (id) => G.raretes[(rec(id) || { r: 0 }).r].niveau, niveauDe = (xp, max) => { let b = 1, h = max; while (b < h) { const m = (b + h + 1) >> 1; if (xp >= SEUILS[m]) b = m; else h = m - 1; } return b; };
  U.seuil = (n) => SEUILS[n]; // expérience totale d'un membre au niveau n
  U.niveauMembre = (s, id) => { const m = fiche(s, id); return m ? niveauDe(m.xp, plafond(id)) : 1; };
  U.xpMembre = (s, id) => { const m = fiche(s, id), max = plafond(id), niv = U.niveauMembre(s, id); return { niv, xp: m ? Math.floor(Math.min(m.xp, SEUILS[max])) : 0, de: SEUILS[niv], a: SEUILS[Math.min(max, niv + 1)], max }; }; // au dernier niveau, a vaut de
  U.former = (s, id, xp) => {
    const m = fiche(s, id); if (!m || !(xp > 0)) return 0; xp *= 1 + U.bienfait(s, 'xpMembres'); const av = U.niveauMembre(s, id); m.xp = Math.min(SEUILS[plafond(id)], m.xp + xp); const ap = U.niveauMembre(s, id);
    if (ap > av) { if (s.equipe.includes(id)) J.touche(s); ev(s, 'guilde:membre', { id, niv: ap }); } return ap - av;
  };

  // ------------------------------------------------------------------ traits, équipement, force
  const OFFERTS = {}; // le trait de la deuxième étoile ne dépend que de la personne
  U.traitOffert = (id) => { const r = rec(id); if (!r) return null; if (!OFFERTS[id]) OFFERTS[id] = J.graine(semence(id + '*'), () => J.parmi(Object.keys(G.traits).filter((k) => !r.t.includes(k) && !M.sansTrait.includes(k) && !G.traits[k].signe))); return OFFERTS[id]; };
  U.traits = (s, id) => { const r = rec(id), m = s && fiche(s, id); return !r ? [] : m && m.et >= 2 ? r.t.concat(U.traitOffert(id)) : r.t.slice(); };
  U.pieces = (s, id) => { const m = fiche(s, id); return m ? m.e.slice() : places(id).map(() => null); };
  U.sur = (s, id, slot, rang) => { // ce que quelqu'un porte à cet emplacement (rang 1 : la deuxième arme) : la seule réponse valable, membre ou client qui ne l'est pas encore
    const m = fiche(s, id); if (!m) { const c = a(s.clients, id) && s.clients[id]; return (c && !rang && c[slot]) || null; } const P = places(id); let n = rang || 0; for (let i = 0; i < P.length; i++) if (P[i] === slot && n-- === 0) return m.e[i]; return null;
  };
  U.endormie = (s, o) => !!o && o.t > s.chasse.zoneMax + M.metal;
  U.statMembre = (s, o) => { const t = s.chasse.zoneMax + M.metal, v = J.stat(s, o); return o.t > t ? (v * J.base(o.slot, t)) / J.base(o.slot, o.t) : v; }; // un métal trop en avance sur son temps dort encore
  const part = (s, o, id) => (o ? (U.statMembre(s, o) / J.base(o.slot, 0)) * (o.emb && id && D.emblemes[o.emb].de === id ? R.creuset.maitre : 1) : M.vide); // une arme emblématique reconnaît la main de son héros
  const habits = (s, id, l) => { const P = poids(id); let v = 0; for (let i = 0; i < P.length; i++) v += P[i] * part(s, l[i], id); return v; };
  const VIDES = {}, nu = (id) => { const e = (rec(id) || {}).e; return VIDES[e] || (VIDES[e] = Object.freeze(places(id).map(() => null))); };
  const permanents = (s, id, l) => {
    let k = 1; const m = fiche(s, id), r = rec(id); const un = (cle) => { const t = G.traits[cle]; if (!t) return; if (t.force) k += t.force; if (t.belles) for (const o of l) if (o && o.q >= 2) k += t.belles; if (t.vide || t.complet) { let v = 0; for (const o of l) if (!o) v++; if (t.vide) k += t.vide * v; if (t.complet && !v) k += t.complet; } if (t.guilde) k += t.guilde * Math.floor(U.nb(s) / 10); };
    for (const c of r.t) un(c); if (m && m.et >= 2) un(U.traitOffert(id)); return k;
  };
  const groupeForce = (s, id) => 1 + G.groupe.force[J.borne(s.guilde.groupes[rec(id).g] || 0, 0, 2)];
  /* tout ce qui multiplie l'équipement ; l : ses pièces (certains traits les regardent) */
  const carrure = (s, id, l) => { const m = fiche(s, id); return M.base * G.raretes[rec(id).r].nature * (1 + M.niveau * (U.niveauMembre(s, id) - 1)) * (1 + M.etoile * (m ? m.et : 0)) * permanents(s, id, l) * groupeForce(s, id) * U.effets(s).force * (1 + U.bienfait(s, 'guilde')) * (1 + D.appel.grave.force * (m ? m.copies || 0 : 0)); };
  const forceDe = (s, id, l) => carrure(s, id, l) * habits(s, id, l);
  U.force = (s, id) => { if (!rec(id)) return 0; const m = fiche(s, id); return Math.max(1, Math.round(forceDe(s, id, m ? m.e : nu(id)))); };
  U.forceSi = (s, id, i, piece) => { const l = U.pieces(s, id); l[i] = piece || null; return Math.max(1, Math.round(forceDe(s, id, l))); };
  U.tenue = (s, id) => { const n = (o) => (o ? o.t : -1), r = rec(id), c = D.clients[id], fam = r ? r.fam : c ? c.famille : 'lame', x = U.sur(s, id, 'arme'), y = U.sur(s, id, 'arme', 1); return { arme: n(x), famille: x ? x.famille : fam, armure: n(U.sur(s, id, 'armure')), casque: n(U.sur(s, id, 'casque')), arme2: n(y), famille2: y ? y.famille : fam, emb: x && x.emb ? x.emb : undefined }; };

  const libre = (s, o) => J.libre(s, o) && !(s.grave && s.grave.id === o.id), oeuvre = (o) => o.q >= 4 || !!o.nom; // une rune payée et pas encore choisie retient sa pièce
  U.convient = (s, id, i, o) => !!o && places(id)[i] === o.slot;
  const donnable = (s, o) => libre(s, o) || (!!o.emb && !o.verrou && s.porte.arme !== o.id); // une arme emblématique se confie, à la main seulement
  U.candidats = (s, id, i) => { const slot = places(id)[i]; return s.objets.filter((o) => o.slot === slot && donnable(s, o)).map((o) => ({ o, v: U.statMembre(s, o) })).sort((x, y) => y.v - x.v || y.o.q - x.o.q || x.o.id - y.o.id).map((x) => x.o); };
  /* met la pièce o (déjà retirée du sac) à la place i, rend l'ancienne au sac, exauce l'envie s'il y a lieu */
  function poser(s, id, i, o) { const m = fiche(s, id), ancien = m.e[i]; m.e[i] = o; o.neuf = false; if (ancien) s.objets.push(ancien); if (s.equipe.includes(id)) J.touche(s); s.guilde._eq = (s.guilde._eq || 0) + 1; return ancien; }
  const sort = (s, o) => { s.objets = s.objets.filter((x) => x !== o); return J.gemmes.rendre(s, o); }; // une gemme ne sert qu'à Ilan : elle reste chez lui
  U.equiper = (s, id, i, idObjet) => {
    const m = fiche(s, id); if (!m) return non('membre'); if (route(s, id)) return non('voyage'); const o = J.objet(s, idObjet); if (!o || !donnable(s, o)) return non('objet'); if (!U.convient(s, id, i, o)) return non('emplacement');
    const av = U.force(s, id), ancien = poser(s, id, i, sort(s, o)); ev(s, 'guilde:equiper', { id, i, objet: o, ancien }); const etoile = combler(s, id); return { ok: true, objet: o, ancien, force: [av, U.force(s, id)], etoile };
  };
  U.retirer = (s, id, i) => { const m = fiche(s, id); if (!m) return non('membre'); if (route(s, id)) return non('voyage'); const o = m.e[i]; if (!o) return non('rien'); if (J.sac.plein(s) && !o.emb) return non('sac'); m.e[i] = null; s.objets.push(o); if (s.equipe.includes(id)) J.touche(s); ev(s, 'guilde:equiper', { id, i, objet: null, ancien: o }); return { ok: true, objet: o }; };

  /* « Au mieux » : seulement les pièces libres du sac, sans toucher aux Œuvres, à ce qu'une commande attend ni à ce qui irait mieux à Ilan. Les envies d'abord ;
     puis, emplacement par emplacement, la meilleure pièce restante va à celui qu'elle renforce le plus ; celle qu'il laisse peut servir au suivant. Rend les gestes à faire, sans rien changer. */
  function repartir(s, ids) {
    const g = s.guilde, att = new Set(), pris = enRoute(s), gens = (ids || compte(s).liste).filter((id) => fiche(s, id) && !pris.has(id)), porte = {}, gestes = []; if (!gens.length) return gestes;
    for (const c of s.commandes) { const l = J.commandes.candidats(s, c); if (l.length) att.add(l[0]); } const ok = (o) => !o.verrou && !oeuvre(o) && !att.has(o) && !J.mieux(s, o);
    const sac = s.objets.filter((o) => libre(s, o) && ok(o)); if (!sac.length) return gestes;
    const sur = (id) => porte[id] || (porte[id] = g.membres[id].e.slice()), donner = (id, i, o) => { const e = sur(id), vieux = e[i]; e[i] = o; sac.splice(sac.indexOf(o), 1); gestes.push({ id, i, o }); if (!vieux || !ok(vieux)) return null; sac.push(vieux); return vieux; };
    for (const id of gens) {
      const v = g.membres[id].env, l = v ? sac.filter((x) => comble(v, x)).sort((x, y) => x.q - y.q || x.t - y.t || x.plus - y.plus) : []; if (!l.length) continue;
      const e = sur(id); let i = -1; places(id).forEach((k, j) => { if (k === v.slot && (i < 0 || part(s, e[j]) < part(s, e[i]))) i = j; }); if (i >= 0) donner(id, i, l[0]);
    }
    for (const slot of D.ordre) {
      const pile = sac.filter((o) => o.slot === slot).map((o) => ({ o, v: part(s, o) })), l = []; if (!pile.length) continue; let tours = 0;
      for (const id of gens) { const P = places(id), e = sur(id); let k = 0; for (let i = 0; i < P.length; i++) if (P[i] === slot) { k = k || carrure(s, id, e); l.push({ id, i, k: k * poids(id)[i], v: part(s, e[i]), fam: rec(id).fam }); } }
      while (pile.length && l.length && tours++ < 400) {
        let x = 0; for (let j = 1; j < pile.length; j++) if (pile[j].v > pile[x].v || (pile[j].v === pile[x].v && pile[j].o.q > pile[x].o.q)) x = j; const p = pile[x]; let best = null, gain = 1e-9;
        for (const q of l) if (p.v > q.v) { const y = q.k * (p.v - q.v) * (slot === 'arme' && p.o.famille === q.fam ? 1.02 : 1); if (y > gain) { gain = y; best = q; } } if (!best) break; // la meilleure ne tente personne : les autres non plus
        const e = sur(best.id), essai = e.slice(); essai[best.i] = p.o; if (forceDe(s, best.id, essai) <= forceDe(s, best.id, e) * 1.001) { l.splice(l.indexOf(best), 1); continue; } // il se porte mieux sans : un « sans façon »
        pile.splice(x, 1); const vieux = donner(best.id, best.i, p.o); best.v = p.v; if (vieux) pile.push({ o: vieux, v: part(s, vieux) });
      }
    }
    return gestes;
  }
  U.toutAuMieux = (s, ids) => {
    const gestes = repartir(s, ids), av = {}; let n = 0, etoiles = 0; if (!gestes.length) return non('mieux', { n: 0, change: [], etoiles: 0 });
    for (const x of gestes) { if (!av[x.id]) av[x.id] = s.guilde.membres[x.id].e.slice(); poser(s, x.id, x.i, sort(s, x.o)); if (combler(s, x.id)) etoiles++; }
    const change = Object.keys(av); for (const id of change) s.guilde.membres[id].e.forEach((o, i) => { if (o !== av[id][i]) n++; }); ev(s, 'guilde:equipes', { ids: change, n }); return { ok: true, n, change, etoiles };
  };
  U.preneurs = (s) => [...new Set(repartir(s).map((x) => x.id))]; // ceux que « au mieux » changerait
  /* pour la forge automatique. À qui cette pièce rendrait-elle le plus service ? Un rêve d'abord, puis le plus grand gain ; personne n'est dérangé en voyage, et l'on ne touche pas aux Œuvres */
  U.preneur = (s, o) => {
    if (!libre(s, o) || oeuvre(o)) return null; const pris = enRoute(s), l = []; let reve = null;
    for (const id of compte(s).liste) {
      if (pris.has(id)) continue; const m = s.guilde.membres[id], P = places(id), k = poids(id); let x = null; for (let i = 0; i < P.length; i++) { const a = m.e[i]; if (P[i] !== o.slot || (a && (a.verrou || oeuvre(a)))) continue; const w = part(s, a); if (!x || w < x.w) x = { id, i, w, k: k[i] }; } if (!x) continue;
      if (m.env && comble(m.env, o) && !reve) reve = x; const v = part(s, o, id); if (v > x.w * 1.001) l.push(Object.assign(x, { g: (v - x.w) * x.k * G.raretes[rec(id).r].nature * (1 + M.niveau * (U.niveauMembre(s, id) - 1)) }));
    }
    if (reve) return reve; l.sort((a, b) => b.g - a.g); return l.slice(0, 3).find((x) => U.forceSi(s, x.id, x.i, o) > U.force(s, x.id)) || null;
  };
  /* ce que la guilde attend le plus de la forge : la pièce de cette qualité qui rendrait le plus de monde plus fort, parmi celles que l'on peut faire (peut) */
  U.demande = (s, peut, q) => {
    const pris = enRoute(s), gens = compte(s).liste.filter((id) => !pris.has(id)); let best = null;
    for (const slot of D.ordre) {
      let p = null; for (let t = metalDe(s, slot); t >= Math.max(0, s.chasse.zoneMax - 1) && !p; t--) for (const f of slot === 'arme' ? D.ordreFamilles.filter((x) => s.familles[x]) : [undefined]) if (peut({ slot, famille: f, t, cat: null })) { p = { slot, famille: f, t, cat: null }; break; } if (!p) continue;
      const x = part(s, { slot, famille: p.famille, t: p.t, q, plus: 0, runes: [] }); let v = 0, qui = null, min = Infinity;
      for (const id of gens) { const e = s.guilde.membres[id].e, P = places(id), k = poids(id); for (let i = 0; i < P.length; i++) if (P[i] === slot && !(e[i] && (e[i].verrou || oeuvre(e[i])))) { const w = part(s, e[i]); if (x <= w * 1.05) continue; v += k[i] * Math.min(3, x / w - 1); if (w < min) { min = w; qui = id; } } }
      if (!qui || (best && v <= best.v)) continue; if (slot === 'arme') { const f = familleDe(s, rec(qui)); if (f !== p.famille && peut(Object.assign({}, p, { famille: f }))) p.famille = f; } best = { v, plan: p, id: qui };
    } return best;
  };
  U.auMieux = (s, id) => (!fiche(s, id) ? non('membre') : enRoute(s).has(id) ? non('voyage') : U.toutAuMieux(s, [id]));

  // ------------------------------------------------------------------ les envies
  const metalDe = (s, slot) => { let t = Math.min(s.chasse.zoneMax, 99); while (t >= 0 && !s.plans[slot + t]) t--; return t; }, familleDe = (s, r) => (s.familles[r.fam] ? r.fam : D.ordreFamilles.find((f) => s.familles[f]) || 'lame'); // −1 : aucun plan connu
  const comble = (v, o) => !!o && o.slot === v.slot && (v.slot !== 'arme' || o.famille === v.famille) && o.t >= v.t && o.q >= v.q;
  const accord = (q, n) => { const d = D.qualites[q], m = n.g === 'f' ? d.f : d.nom; return n.p ? (/al$/.test(m) ? m.slice(0, -1) + 'ux' : m + 's') : m; };
  const direPiece = (slot, famille, t, q) => { const n = J.nomPlan(slot, famille, t); return fr(`${n.p ? 'des' : n.g === 'f' ? 'une' : 'un'} ${n.nom.toLowerCase()} ${accord(q, n)} ${J.metal(t).de}`); };
  U.envie = (s, id) => { const m = fiche(s, id), v = m && m.env; return v ? { slot: v.slot, famille: v.famille, t: v.t, q: v.q, texte: direPiece(v.slot, v.famille, v.t, v.q) } : null; };
  U.planPour = (s, id, i) => { const slot = places(id)[i]; if (!slot) return null; const v = (fiche(s, id) || {}).env, r = rec(id), t = Math.max(0, metalDe(s, slot)); return v && v.slot === slot && F.connu(s, slot, v.famille, v.t) && v.t <= s.chasse.zoneMax ? { slot, famille: v.famille, t: v.t, cat: null } : { slot, famille: slot === 'arme' ? familleDe(s, r) : undefined, t, cat: null }; };
  function rever(s, id) { // il rêve d'une pièce précise, à la place la moins bien servie de son corps
    const m = fiche(s, id), r = rec(id), P = places(id), q = Math.min(F.plafond(s), s.classe ? M.reves[Math.min(2, m.et)] : M.reveDebut), l = [];
    P.forEach((slot, i) => { const t = metalDe(s, slot); if (t < 0) return; const v = { slot, famille: slot === 'arme' ? familleDe(s, r) : undefined, t, q }; l.push({ v, d: comble(v, m.e[i]) ? 9 : (part(s, m.e[i]) / part(s, { slot, famille: v.famille, t, q, plus: 0 })) * (slot === 'arme' ? 0.8 : 1) + 0.25 * J.h() }); });
    if (!l.length) return; l.sort((x, y) => x.d - y.d); m.env = l[0].v; m.prog = 0; ev(s, 'guilde:envie', { id }); combler(s, id);
  }
  function combler(s, id) { // vrai si une envie vient d'être exaucée
    const m = fiche(s, id), v = m && m.env; if (!v || !m.e.some((o) => comble(v, o))) return false; m.env = null; m.prog = 0; m.et = Math.min(3, m.et + 1); plus(s, 'voeux'); if (r_b(id)) oublie(s); if (s.equipe.includes(id) || r_b(id)) J.touche(s);
    ev(s, 'guilde:etoile', { id, et: m.et, trait: m.et === 2 ? U.traitOffert(id) : null }); U.gagner(s, G.xp.envie[m.et - 1]); return true;
  }

  U.reveur = (s, peut) => { for (const id of compte(s).liste) { const v = s.guilde.membres[id].env; if (v && F.connu(s, v.slot, v.famille, v.t)) { const plan = { slot: v.slot, famille: v.famille, t: v.t, cat: null }; if (!peut || peut(plan, v)) return { id, plan }; } } return null; }; // le premier dont on saurait exaucer l'envie aujourd'hui

  // ------------------------------------------------------------------ aux côtés d'Ilan
  U.plusFort = (s) => { const pris = enRoute(s); let b = null, f = 0; for (const id of compte(s).liste) { if (pris.has(id) || s.equipe.includes(id)) continue; const x = U.force(s, id); if (x > f) { f = x; b = id; } } return b; };
  U.compagnon = (s, id) => U.est(s, id) || J.cran(s, id) >= 2; // avant la guilde, un client à deux cœurs vient déjà se battre
  U.bataille = (s, id) => {
    const m = fiche(s, id), r = rec(id), p = U.personne(s, id), st = J.stats(s), d = G.duo, k = m ? 1 + d.rarete * r.r + (d.niveau * (U.niveauMembre(s, id) - 1)) / 59 : 1 + 0.05 * J.cran(s, id), x = U.sur(s, id, 'arme'), y = U.sur(s, id, 'arme', 1); let duo = 1; if (m) for (const c of U.traits(s, id)) duo += (G.traits[c] || {}).duo || 0;
    const v = m && !places(id).includes('arme') ? J.base('arme', 0) * habits(s, id, m.e) : (x ? U.statMembre(s, x) : 0) + (y ? 0.5 * U.statMembre(s, y) : 0); // un corps sans arme cogne avec tout ce qu'il porte
    return { atk: Math.max(d.min * st.atk, d.part * v * J.multStats(s) * k) * duo * (st.dons.etendard ? 1.6 : 1), role: p.role, cadence: p.cadence, famille: p.famille, k: m ? k : 1 + 0.1 * J.cran(s, id) }; // k : ampleur de son action de rôle
  };

  // ------------------------------------------------------------------ la porte : les prix
  const comptes = (n) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1)); return Math.max(1, Math.ceil(n / p) * p); }; // un prix rond
  function prixDe(s, r, via) { // jamais plus que ce que la forge sait faire aujourd'hui
    const k = r.r, P = G.prix, v = r.veut || (via === 'porte' ? 'arme' : 'rien'), z = s.chasse.zoneMax; if (v === 'rien') return { t: 'rien' };
    if (D.emplacements[v]) { const slot = [v, ...places(r.id)].find((x) => places(r.id).includes(x) && metalDe(s, x) >= 0); if (slot) return { t: 'piece', slot, famille: slot === 'arme' ? familleDe(s, r) : undefined, m: Math.max(0, metalDe(s, slot) - P.piece[k][0]), q: Math.min(F.plafond(s), P.piece[k][1]) }; }
    if (v === 'composants') return { t: 'composants', n: P.composants[k], z: Math.min(r.z, z) }; if (v === 'eclats') return { t: 'eclats', n: comptes((P.eclats[k] * (1 + z)) / 3) };
    return { t: 'or', n: comptes(Math.max(P.epees[k] * J.prixPlan(s, 'arme', 'lame', Math.max(0, metalDe(s, 'arme'))) * J.multVente(s), J.atelier.revenu(s) * P.or[k])) };
  }
  const payables = (s, p) => s.objets.filter((o) => o.slot === p.slot && (p.slot !== 'arme' || o.famille === p.famille) && o.t >= p.m && o.q >= p.q && libre(s, o)).sort((x, y) => oeuvre(x) - oeuvre(y) || x.q - y.q || x.t - y.t || x.plus - y.plus); // la moins précieuse d'abord
  const possede = (s, p) => (p.t === 'or' ? s.or : p.t === 'eclats' ? s.eclats : p.t === 'composants' ? J.lire(s.composants, p.z) : 0);
  U.textePrix = (p) => (p.t === 'piece' ? `${direPiece(p.slot, p.famille, p.m, p.q)} ou mieux` : p.t === 'or' ? `${nombre(p.n)} pièces d’or` : p.t === 'eclats' ? `${nombre(p.n)} éclats` : p.t === 'composants' ? fr(`${nombre(p.n)} ${J.zone(p.z).composant.pluriel}`) : 'rien du tout');
  U.porte = (s) => s.guilde.porte.map((c) => { const p = c.prix, objets = p.t === 'piece' ? payables(s, p) : []; return { id: c.id, prix: p, via: c.via, peut: p.t === 'rien' || (p.t === 'piece' ? objets.length > 0 : possede(s, p) >= p.n), objets }; });
  U.recruter = (s, id, idObjet) => {
    const g = s.guilde, c = g.porte.find((x) => x.id === id); if (!c) return non('candidat'); const p = c.prix; let o = null;
    if (p.t === 'piece') { const l = payables(s, p); o = idObjet === undefined || idObjet === null ? l[0] : l.find((x) => x.id === idObjet); if (!o) return non('prix'); if (oeuvre(o) && !idObjet) return non('oeuvre'); sort(s, o); }
    else if (p.t !== 'rien') { const x = possede(s, p); if (x < p.n) return non(p.t, { manque: Math.ceil(p.n - x) }); if (p.t === 'or') s.or -= p.n; else if (p.t === 'eclats') s.eclats -= p.n; else J.ajoute(s.composants, p.z, -p.n); }
    plus(s, 'recrues'); entrer(s, id, c.via, o ? [o] : []); return { ok: true, id, objet: o };
  };
  U.econduire = (s, id) => { const g = s.guilde, i = g.porte.findIndex((x) => x.id === id); if (i < 0) return non('candidat'); g.porte.splice(i, 1); g.econduits[id] = J.jour(s); plus(s, 'econduits'); ev(s, 'guilde:econduit', { id }); U.verifier(s); return { ok: true }; }; // le numéro du jour : une voie spéciale ne revient pas avant le lendemain

  /* quelqu'un entre dans la guilde, avec ce qu'il apporte */
  U.entrer = entrer;
  function entrer(s, id, via, pieces) {
    const g = s.guilde, r = rec(id), P = places(id), m = (g.membres[id] = { d: Math.max(1, s.vu), xp: 0, e: P.map(() => null), et: 0, env: null, prog: 0, rep: 0, n: 0, rate: 0, copies: 0, ap: 0 }); // copies : son nom regravé par l'Appel ; ap : il est venu par l'Appel
    for (const o of pieces) { if (!o) continue; const i = P.findIndex((k, j) => k === o.slot && !m.e[j]); if (i >= 0) { m.e[i] = o; o.neuf = false; } else s.objets.push(o); }
    g.porte = g.porte.filter((x) => x.id !== id); g.file = g.file.filter((x) => x !== id); delete g.econduits[id]; g.vus[id] = 1; oublie(s); if (s.equipe.includes(id) || r.b) J.touche(s);
    ev(s, 'guilde:recrue', { id, objet: pieces[0] || null, via }); U.gagner(s, G.xp.recrue[r.r]); paliers(s, r.g); g._v = 9; return m;
  }
  function paliers(s, gr) { // le Registre : un groupe à moitié, un groupe complet, puis le nombre de tous
    const g = s.guilde, c = compte(s), x = D.groupes.find((y) => y.id === gr), n = c.g[gr] || 0, p = !x ? 0 : n >= x.liste.length ? 2 : n * 2 >= x.liste.length ? 1 : 0;
    for (let k = (g.groupes[gr] || 0) + 1; k <= p; k++) { g.groupes[gr] = k; s.eclats += G.groupe.eclats[k]; J.touche(s); ev(s, 'guilde:groupe', { id: gr, palier: k }); U.gagner(s, G.xp.groupe[k - 1]); J.appel.gagner(s, D.appel.gains.groupe[k - 1], 'groupe'); }
    for (let k = g.faits.rang || 0; k < G.rangs.length; k++) { const y = G.rangs[k], but = y.n || D.recrues.length; if (c.liste.length < but) break; g.faits.rang = k + 1; s.eclats += y.eclats; ev(s, 'guilde:registre', { n: but }); U.gagner(s, y.xp); }
  }
  U.rang = (s) => { const k = s.guilde.faits.rang || 0, y = G.rangs[k]; return { nom: k ? G.rangs[k - 1].nom : '', suivant: y ? { nom: y.nom, n: y.n || D.recrues.length } : null }; };
  U.client = (s, id) => { // un client qui a deux cœurs entre avec ce qu'on lui a livré
    if (!U.fondee(s) || U.est(s, id) || !rec(id) || J.cran(s, id) < 2) return false; const c = s.clients[id], l = [c.arme, c.armure].filter(Boolean); c.arme = c.armure = null; entrer(s, id, 'client', l); return true;
  };
  /* ce qu'on lui livre, il le porte si c'est mieux, et rend l'ancienne pièce ; sinon il la garde au chaud, et la commande est payée quand même */
  U.recevoir = (s, id, o) => { const m = fiche(s, id); if (!m) return false; let b = -1, gain = 0; places(id).forEach((slot, i) => { if (slot !== o.slot) return; const x = U.forceSi(s, id, i, o) - U.force(s, id) + (m.env && comble(m.env, o) ? 1e9 : 0); if (x > gain) { gain = x; b = i; } }); if (b < 0) return false; poser(s, id, b, o); combler(s, id); return true; };

  // ------------------------------------------------------------------ la porte : qui vient, et quand
  const pleine = (s) => s.guilde.porte.length >= U.effets(s).porte, aLaPorte = (s, id) => s.guilde.porte.some((c) => c.id === id);
  const delai = (s) => { const l = G.porte.delais, n = s.guilde.faits.venus || 0; return 60 * (n < l.length ? l[n] : G.porte.fin) * (1 - G.porte.vite * (U.niveau(s) - 1)) / (1 + U.bienfait(s, 'porte')); };
  function vivier(s, coin, rare) { // ceux que rien n'amène en particulier : ni voie spéciale, ni client du comptoir ; les éconduits seulement s'il n'y a plus personne d'autre
    const g = s.guilde, z = s.chasse.zoneMax, c = compte(s), L = G.raretes.map(() => []), tard = []; let n = 0;
    for (const r of D.recrues) { if (r.v || r.z > z || r.r > (rare === undefined ? 9 : rare) || D.clients[r.id] || a(g.membres, r.id) || aLaPorte(s, r.id)) continue; if (g.econduits[r.id]) tard.push(r); else { L[r.r].push(r); n++; } }
    if (!n) { for (const r of tard) L[r.r].push(r); n = tard.length; } if (!n) return null; const niv = U.niveau(s) - 1, l = L[J.tirage(L.map((x, i) => (x.length ? G.porte.poids[i] * (1 + 0.04 * i * niv) : 0)))];
    return l[J.tirage(l.map((r) => (coin !== undefined && r.z === coin ? 4 : 1) / (1 + (c.e[r.e] || 0))))]; // l'espèce la moins représentée d'abord
  }
  function frapper(s, id, via, prix) { const g = s.guilde, r = rec(id); if (!r || U.est(s, id) || aLaPorte(s, id)) return false; g.porte.push({ id, prix: prix || prixDe(s, r, via), via }); g.vus[id] = 1; g.file = g.file.filter((x) => x !== id); ev(s, 'guilde:candidat', { id, via }); return true; }
  U.admettre = (s, id, via) => frapper(s, id, via || 'route', { t: 'rien' });
  U.rencontrer = (s, bonus, coin) => { if (!U.fondee(s) || J.h() >= Math.min(0.8, G.porte.route + (bonus || 0))) return null; const r = vivier(s, coin); return r && U.admettre(s, r.id, 'route') ? r.id : null; };
  U.prochainCandidat = (s) => { const g = s.guilde; if (!U.fondee(s) || pleine(s) || g._vide) return null; return Math.max(0, Math.ceil(g.porteT - (g._t || 0))); };
  U.hater = (s, secondes) => { s.guilde.porteT = Math.max(0, s.guilde.porteT - secondes); };
  function porter(s, d) { // d : temps écoulé ; le compteur s'arrête quand la porte est pleine
    const g = s.guilde; let t = d, tours = 0; while (t > 0 && !pleine(s) && tours++ < 40) { if (g.porteT > t) { g.porteT -= t; break; } t -= Math.max(0, g.porteT); const r = vivier(s); g._vide = !r; if (!r) { g.porteT = 600; break; } frapper(s, r.id, 'porte'); plus(s, 'venus'); g.porteT = delai(s); }
    t = d; tours = 0; const voies = () => g.porte.reduce((n, c) => n + (c.via === 'voie'), 0); // les voies spéciales accomplies arrivent une par une, et jamais plus de trois à attendre : personne ne veut quarante visiteurs au réveil. Les quêtes de légende s'ouvrent au même rythme, et le joueur peut en ouvrir une lui-même
    const Q = J.quetes, suivant = () => g.file.findIndex((id) => (Q.demande(id) ? Q.enigmes(s) < D.quetes.enigmes : voies() < G.porte.voies)); let i;
    while (g.file.length && g.fileT <= t && tours++ < 40 && (i = suivant()) >= 0) { t -= Math.max(0, g.fileT); g.fileT = G.porte.voie; const id = g.file.splice(i, 1)[0]; if (!(Q.demande(id) ? Q.ouvrir(s, id, 'enigme') : frapper(s, id, 'voie'))) g.fileT = 0; } g.fileT = Math.max(0, g.fileT - t);
  }

  // ------------------------------------------------------------------ la fondation
  U.nomPropre = (t) => [...sain(t)].slice(0, 24).join('').trim(); // signe par signe : une image coupée en deux rendrait la partie illisible
  const sain = (t) => String(t === undefined || t === null ? '' : t).replace(/[<>&"`{}\\]/g, '').replace(/'/g, '’').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').replace(/[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/g, '$1').replace(/\s+/g, ' ').trim();
  U.nomAuHasard = () => J.parmi(G.noms);
  U.blason = (b) => { const n = (i, max, d) => { const x = Array.isArray(b) ? b[i] : NaN; return Number.isInteger(x) && x >= 0 && x < max ? x : d; }, c = G.blason.couleurs.length; return [n(0, G.blason.formes, 0), n(1, G.blason.motifs, 0), n(2, c, 0), n(3, c, 1)]; };
  U.fonder = (s, nom, blason) => {
    const g = s.guilde; if (g.fondee) return non('deja'); if (!U.ouverte(s)) return non('ferme'); nom = U.nomPropre(nom); if (!nom) return non('nom'); g.fondee = Math.max(1, s.vu); g.nom = nom; g.blason = U.blason(blason); g.faits.vie = s.vie;
    ev(s, 'guilde:fondee', { nom }); U.gagner(s, G.xp.fondation); for (const id of D.ordreClients) U.client(s, id);
    const l = G.premiers.filter((id) => { const r = rec(id); return r && !r.v && r.z <= s.chasse.zoneMax && !U.est(s, id); }).slice(0, 2); for (let k = 0; k < 2; k++) { const id = l[k] || (vivier(s, undefined, 0) || vivier(s) || {}).id; if (id) frapper(s, id, 'porte', k ? undefined : { t: 'rien' }); } // le premier vient pour rien ; le second apprend au joueur ce qu'est un prix
    g.porteT = delai(s); g.fileT = 600; U.verifier(s); return { ok: true, nom }; // la première voie spéciale n'attend pas : dix minutes
  };
  U.renommer = (s, nom) => { nom = U.nomPropre(nom); if (!U.fondee(s)) return non('ferme'); if (!nom) return non('nom'); s.guilde.nom = nom; U.verifier(s); return { ok: true, nom }; };

  // ------------------------------------------------------------------ voies spéciales : une condition par clé de DATA.guilde.cles
  const fait = (s, k) => s.guilde.faits[k] || 0, plus = (s, k, n) => { const f = s.guilde.faits; f[k] = (f[k] || 0) + (n === undefined ? 1 : n); }, haut = (s, k, n) => { const f = s.guilde.faits; if (n > (f[k] || 0)) f[k] = n; }; U.fait = plus; U.record = haut; // compteurs libres : un total, un maximum
  const c = (s, k) => s.compteurs[k] || 0, somme = (l) => l.reduce((x, y) => x + (y || 0), 0), un = () => 1, tel = (n) => n, second = (x, n) => n, date = (s) => new Date(s.vu), memo = (s, k, f) => { const m = s.guilde._m; if (!m) return f(); if (m[k] === undefined) m[k] = f(); return m[k]; };
  const vaincu = (s, z) => J.lire(s.chasse.boss, z) > 0 || Math.max(s.chasse.zoneMax, s.chasse.record || 0) > z, sans = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const LIEU = ['à la Carrière abandonnée', 'au Bois des Crocs', 'dans les Galeries noyées', 'aux Ruines de Vaur', 'à la Forteresse noire', 'au Nid du Ver-Étoile', 'au fond du Puits'], DE = ['de la Carrière', 'du Bois des Crocs', 'des Galeries', 'de Vaur', 'de la Forteresse', 'du Nid', 'du Puits'], JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const TYPE = { recolte: ['une récolte', 'récoltes'], filon: ['un filon', 'filons'], escorte: ['une escorte', 'escortes'], noyaux: ['une chasse aux noyaux', 'chasses aux noyaux'], fouille: ['une fouille', 'fouilles'], sauvetage: ['un sauvetage', 'sauvetages'], contrebande: ['une contrebande', 'contrebandes'], reconnaissance: ['une reconnaissance', 'reconnaissances'], siege: ['un siège', 'sièges'], titan: ['un assaut contre un Fléau', 'assauts contre un Fléau'] };
  const SLOT = { arme: ['une arme', 'armes'], armure: ['une armure', 'armures'], casque: ['un casque', 'casques'], anneau: ['un anneau', 'anneaux'] }, GESTE = { enclume: 'l’enclume', feu: 'le feu', banniere: 'la bannière', porte: 'la porte', chaise: 'la chaise vide', lustre: 'le lustre' }, BAT = { fourneau: 'le Haut fourneau', comptoir: 'le Comptoir', galerie: 'la Galerie de mine', garnison: 'la Garnison', foyer: 'le Foyer', auberge: 'l’Auberge' };
  const des = (n, seul, plusieurs) => (n > 1 ? `${nombre(n)} ${plusieurs}` : seul), nomDe = (id) => (rec(id) || D.rivaux.find((r) => r.id === id) || { nom: id }).nom, et = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}` : l[0]), quand = (mj) => { const [m, j] = mj.split('-').map(Number); return `${j === 1 ? '1er' : j} ${MOIS[m - 1]}`; }, espece = (e) => ((D.especes[e] || {}).nom || e).toLowerCase(), QUAL = (q) => D.qualites[q].f, fam1 = (f) => (f === 'jumelles' ? 'des dagues' : `${f === 'masse' ? 'un' : 'une'} ${D.familles[f].nom.toLowerCase()}`);
  U.pleineLune = (ms) => { const T = 29.530588853, p = ((((ms - 947182440000) / 86400000) % T) + T) % T; return Math.abs(p - T / 2) <= 1; }; // depuis la nouvelle lune du 6 janvier 2000 à 18 h 14 (temps universel), à un jour près
  const K = (n, but, texte) => ({ n, but, texte }), ETAT = (f, texte) => K((s, ...x) => (f(s, ...x) ? 1 : 0), un, texte);
  U.CONDITIONS = {
    // la forge
    forge: K((s) => s.forges, tel, (n) => `Forger ${des(n, 'une pièce', 'pièces')}`),
    forgeFam: K((s, f) => c(s, 'f-' + f), second, (f, n) => `Forger ${des(n, fam1(f), D.familles[f].pluriel.toLowerCase())}`),
    forgeSlot: K((s, x) => c(s, 'f-' + x), second, (x, n) => `Forger ${des(n, SLOT[x][0], SLOT[x][1])}`),
    forgeQ: K((s, q) => { let v = 0; for (let k = q; k < 6; k++) v += J.lire(s.parQualite, k); return v; }, second, (q, n) => `Forger ${des(n, `une pièce ${QUAL(q)}`, `pièces ${QUAL(q)}s`)} ou mieux`),
    forgeMetal: K((s, t) => c(s, 'f-m' + t), second, (t, n) => `Forger ${des(n, 'une pièce', 'pièces')} ${J.metal(t).de}`),
    serieQ: K((s, q) => c(s, 'suite' + q), second, (q, n) => `Forger ${nombre(n)} pièces ${QUAL(q)}s d’affilée, ni mieux, ni moins bien`),
    belles: K((s, q) => c(s, 'belles' + q), second, (q, n) => `Forger ${nombre(n)} pièces ${QUAL(q)}s ou mieux d’affilée`),
    normales: K((s) => J.lire(s.parQualite, 0), tel, (n) => `Forger ${des(n, 'une pièce Normale', 'pièces Normales')}`),
    frappes: K((s) => c(s, 'frappes'), tel, (n) => `Donner ${des(n, 'un coup de marteau', 'coups de marteau')} à l’enclume`),
    plus: K((s) => memo(s, 'plus', () => s.objets.reduce((x, o) => Math.max(x, o.plus), 0)), tel, (n) => `Avoir, sur soi ou dans le sac, une pièce à +${n}`),
    renfortsRates: K((s) => c(s, 'renfortsRates'), tel, (n) => `Rater ${des(n, 'un renfort', 'renforts')}`),
    guigne: K((s) => Math.max(s.guigne, fait(s, 'guigne')), tel, (n) => `Avoir la Guigne à ${n}`),
    fondus: K((s) => c(s, 'fondus'), tel, (n) => `Fondre ${des(n, 'une pièce', 'pièces')}`),
    vendus: K((s) => c(s, 'vendus'), tel, (n) => `Vendre ${des(n, 'une pièce', 'pièces')} de sa main`),
    maitrise: K((s) => memo(s, 'maitrise', () => { let m = 0; for (const k in s.maitrise) if (s.maitrise[k] > m) m = s.maitrise[k]; let e = 0; while (e < R.maitrise.length && m >= R.maitrise[e]) e++; return e; }), tel, (n) => `Avoir un plan à ${des(n, 'une étoile', 'étoiles')}`),
    // la chasse
    tues: K((s) => c(s, 'tues'), tel, (n) => `Vaincre ${des(n, 'un monstre', 'monstres')}`),
    boss: ETAT(vaincu, (z) => `Vaincre le gardien ${DE[z]}`),
    exploits: K((s) => c(s, 'exploits'), tel, (n) => `Vaincre ${des(n, 'un boss', 'boss')} sans encaisser une seule charge`),
    defaites: K((s) => c(s, 'defaites'), tel, (n) => `Perdre ${des(n, 'un grand combat', 'grands combats')}`),
    parades: K((s) => c(s, 'paradesParfaites'), tel, (n) => `Réussir ${des(n, 'une parade parfaite', 'parades parfaites')}`),
    puits: K((s) => Math.max(0, Math.max(s.chasse.zoneMax, s.chasse.record || 0) - 5), tel, (n) => `Atteindre le palier ${n} du Puits`),
    duels: K((s) => c(s, 'duels'), tel, (n) => `Gagner ${des(n, 'un duel', 'duels')}`),
    duel: ETAT((s, r) => s.rang.vaincus[r], (r) => `Battre ${nomDe(r)} en duel`),
    sansRien: ETAT((s) => s.chasse.ouverte && D.corps.every((k) => !s.porte[k]), () => 'Ne plus rien porter du tout'),
    // la fortune
    pauvre: ETAT((s) => s.or < 10 || s.guilde._pauvre, () => 'Avoir moins de 10 pièces d’or'),
    riche: K((s) => { const r = memo(s, 'revenu', () => J.atelier.revenu(s)); return r > 0 ? s.or / (r * 3600) : 0; }, tel, (h) => `Avoir en caisse ${h} h de revenus de l’atelier`),
    livraisons: K((s) => s.livraisons, tel, (n) => `Livrer ${des(n, 'une commande', 'commandes')}`),
    coeurs: K((s, x) => J.cran(s, x), second, (x, n) => `Avoir ${des(n, 'un cœur', 'cœurs')} avec ${(D.clients[x] || { court: x }).court}`),
    eclats: K((s) => s.eclats, tel, (n) => `Avoir ${nombre(n)} éclats en réserve`),
    mineurs: K((s) => Math.max(c(s, 'mineurs'), somme(s.mineurs)), tel, (n) => `Embaucher ${des(n, 'un mineur', 'mineurs')}`),
    pioche: K((s) => c(s, 'pioche'), tel, (n) => `Donner ${des(n, 'un coup de pioche', 'coups de pioche')}`),
    batiment: K((s, b) => J.bat(s, b), second, (b, n) => `Avoir ${BAT[b]} au niveau ${n}`),
    renom: K((s) => s.renom, tel, (n) => `Avoir ${nombre(n)} de Renom`),
    vies: K((s) => s.vie, tel, (n) => `Commencer sa ${n}e vie`),
    titres: K((s) => J.nbTitres(s), tel, (n) => `Porter ${des(n, 'un titre', 'titres')}`),
    livre: K((s) => memo(s, 'livre', () => Object.keys(s.livre).length), tel, (n) => `Remplir ${des(n, 'une page', 'pages')} du Livre`),
    // la guilde
    niveau: K((s) => U.niveau(s), tel, (n) => `Mener la guilde au niveau ${n}`),
    membres: K((s) => U.nb(s), tel, (n) => `Compter ${des(n, 'un membre', 'membres')}`),
    groupe: K((s, x) => compte(s).g[x] || 0, second, (x, n) => `Compter ${des(n, 'un membre', 'membres')} du groupe « ${(D.groupes.find((y) => y.id === x) || { nom: x }).nom} »`),
    espece: K((s, x) => compte(s).e[x] || 0, second, (x, n) => `Compter dans la guilde ${nombre(n)} ${espece(x)}`),
    role: K((s, x) => compte(s).role[x] || 0, second, (x, n) => `Compter ${des(n, 'un membre', 'membres')} au rôle « ${G.roles[x].nom} »`),
    rarete: K((s, x) => compte(s).r[x] || 0, second, (x, n) => `Compter ${des(n, `un membre ${G.raretes[x].nom}`, `membres ${G.raretes[x].nom}s`)}`),
    avec: K((s, ...l) => l.reduce((n, id) => n + U.est(s, id), 0), (...l) => l.length, (...l) => `Avoir ${et(l.map(nomDe))} dans la guilde`),
    expe: K((s) => fait(s, 'expe'), tel, (n) => `Réussir ${des(n, 'une expédition', 'expéditions')}`),
    expeZone: K((s, z) => fait(s, 'expe-z' + z), second, (z, n) => `Réussir ${des(n, 'une expédition', 'expéditions')} ${LIEU[z]}`),
    expeType: K((s, t) => fait(s, 'expe-' + t), second, (t, n) => `Réussir ${des(n, TYPE[t][0], TYPE[t][1])}`),
    echecs: K((s) => fait(s, 'echecs'), tel, (n) => `Rater ${des(n, 'une expédition', 'expéditions')}`),
    trajet: K((s) => fait(s, 'trajet'), tel, (h) => `Réussir une expédition de ${h} h ou plus`),
    equipe: ETAT((s, ...l) => fait(s, 'equipe-' + l.join('+')), (...l) => `Réussir une expédition avec ${et(l.map(nomDe))}${l.length > 1 ? ' ensemble' : ''}`),
    equipeEspece: K((s, x) => fait(s, 'equipe-e-' + x), second, (x, n) => `Réussir une expédition avec ${nombre(n)} ${espece(x)}`),
    equipeRole: K((s, x) => fait(s, 'equipe-r-' + x), second, (x, n) => `Réussir une expédition avec ${des(n, 'un membre', 'membres')} au rôle « ${G.roles[x].nom} »`),
    seul: K((s) => fait(s, 'seul'), tel, (n) => `Réussir ${des(n, 'une expédition', 'expéditions')} en solitaire`),
    econduits: K((s) => fait(s, 'econduits'), tel, (n) => `Éconduire ${des(n, 'un candidat', 'candidats')}`),
    voeux: K((s) => fait(s, 'voeux'), tel, (n) => `Exaucer ${des(n, 'une envie', 'envies')}`),
    siege: ETAT((s, z) => s.guilde.sieges[z], (z) => `Gagner le siège ${DE[z]}`),
    sieges: K((s) => somme(s.guilde.sieges), tel, (n) => `Gagner ${des(n, 'un siège', 'sièges')}`),
    titans: K((s) => fait(s, 'titans'), tel, (n) => `Abattre ${des(n, 'un Fléau', 'Fléaux')}`),
    vecu: K((s) => fait(s, 'vecu'), tel, (n) => `Avoir une pièce à ${n} % de vécu`),
    bossAvec: ETAT((s, z, id) => fait(s, `boss-${z}-${id}`), (z, id) => `Vaincre le gardien ${DE[z]} avec ${nomDe(id)} aux côtés d’Ilan`),
    // le calendrier et les secrets
    heure: ETAT((s, x, y) => { const h = date(s).getHours(); return x <= y ? h >= x && h < y : h >= x || h < y; }, (x, y) => `Jouer entre ${x} h et ${y} h`),
    jour: ETAT((s, j) => date(s).getDay() === j, (j) => `Jouer un ${JOURS[j]}`),
    date: ETAT((s, x, y) => { const d = date(s), m = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; return x <= y ? m >= x && m <= y : m >= x || m <= y; }, (x, y) => (x === y ? `Jouer un ${quand(x)}` : `Jouer entre le ${quand(x)} et le ${quand(y)}`)),
    lune: ETAT((s) => U.pleineLune(s.vu), () => 'Jouer à la pleine lune'),
    treize: ETAT((s) => { const d = date(s); return d.getDay() === 5 && d.getDate() === 13; }, () => 'Jouer un vendredi 13'),
    absence: K((s) => fait(s, 'absence'), tel, (h) => `Revenir après ${h} h d’absence`),
    jours: K((s) => c(s, 'jours'), tel, (n) => `Jouer ${des(n, 'un jour', 'jours différents')}`),
    geste: K((s, x) => fait(s, 'geste-' + x), () => G.gesteFois, (x) => `Toucher ${GESTE[x] || x} de la Salle beaucoup trop souvent`),
    nomme: ETAT((s, x) => sans(s.guilde.nom).includes(sans(x)), (x) => `Avoir le mot « ${x} » dans le nom de la guilde`),
    appels: K((s) => s.guilde.appel.n, tel, (n) => `Faire ${nombre(n)} appels à l’enclume noire`),
    oboles: K((s) => s.guilde.appel.oboles, tel, (n) => `Avoir ${nombre(n)} oboles en poche, sans les dépenser`),
    ombres: K((s) => c(s, 'ombres'), tel, (n) => `Relever ${des(n, 'une ombre', 'ombres')}`),
    gardien: K((s, z) => J.lire(s.chasse.boss, z), second, (z, n) => `Vaincre ${n > 1 ? nombre(n) + ' fois ' : ''}le gardien ${DE[z]}`),
    gardiens: K((s) => somme(s.chasse.boss), tel, (n) => `Vaincre ${des(n, 'un gardien', 'gardiens')}`),
    etincelles: K((s) => c(s, 'etincelles'), tel, (n) => `Frapper ${nombre(n)} fois les monstres de ta main`),
    renforts: K((s) => c(s, 'renforts'), tel, (n) => `Tenter ${des(n, 'un renfort', 'renforts')}`),
    longs: K((s, h) => fait(s, 'longs-' + h), second, (h, n) => `Réussir ${des(n, 'une expédition', 'expéditions')} de ${h} h ou plus`),
    dormir: K((s) => fait(s, 'sommeil'), tel, (h) => `Laisser la forge dormir ${h} h en tout`),
    gestes: K((s, x) => fait(s, 'geste-' + x), second, (x, n) => `Toucher ${nombre(n)} fois ${GESTE[x] || x} de la Salle`),
    legendes: K((s) => fait(s, 'legendes'), tel, (n) => `Gagner ${des(n, 'une quête', 'quêtes')} de légende`),
    enigmes: K((s) => memo(s, 'enigmes', () => compte(s).liste.reduce((n, id) => n + (rec(id) && rec(id).v && !s.guilde.membres[id].ap ? 1 : 0), 0)), tel, (n) => `Résoudre ${nombre(n)} énigmes de la guilde`),
  };
  const remplie = (s, [cle, ...x]) => { const k = U.CONDITIONS[cle]; return !!k && k.n(s, ...x) >= k.but(...x); };
  U.conditions = (id, s) => { const r = rec(id), si = r && r.v ? r.v.si : r && D.clients[id] ? [['coeurs', id, 2]] : []; return si.map(([cle, ...x]) => { const k = U.CONDITIONS[cle]; if (!k) return { texte: '…', n: 0, but: 1, ok: false }; const but = k.but(...x), n = k.n(s, ...x); return { texte: fr(k.texte(...x)), n: Math.max(0, Math.min(but, Math.floor(n + 1e-9))), but, ok: n >= but }; }); };
  let SPECIALES = [], vues = -1; const speciales = () => { if (vues !== D.recrues.length) { vues = D.recrues.length; SPECIALES = D.recrues.filter((r) => r.v); } return SPECIALES; };
  U.verifier = (s) => { // qui a de quoi venir ? Rend le nombre de nouveaux dans la file. Un Légendaire ou un Divin n'ira pas jusqu'à la porte : son tour venu, sa quête s'ouvre (src/engine/quetes.js)
    const g = s.guilde; if (!g.fondee) return 0; J.quetes.suivre(s); g._m = {}; const neufs = [], j = J.jour(s);
    for (const r of speciales()) { const id = r.id; if (a(g.membres, id) || g.econduits[id] >= j || a(g.quetes, id)) continue; let ok = true; for (const x of r.v.si) if (!remplie(s, x)) { ok = false; break; } if (ok && !g.file.includes(id) && !aLaPorte(s, id)) neufs.push(id); }
    g._m = null; g._pauvre = false; const n = neufs.length; while (neufs.length) { const id = neufs.splice(J.de(neufs.length), 1)[0]; let i = g.file.length; if (rec(id).mythe) while (i > 0 && !(rec(g.file[i - 1]) || {}).mythe) i--; g.file.splice(i, 0, id); } return n; // une vieille partie en remplit beaucoup d'un coup : dans le désordre, on croise tout le monde ; mais les Héros des mythes passent devant
  };
  U.jourVu = (s) => { const d = date(s), n = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); if (s.compteurs.jourVu !== n) { s.compteurs.jourVu = n; s.compteurs.jours = (s.compteurs.jours || 0) + 1; } J.appel.jour(s); }; // les jours différents où l'on a joué
  U.prixIndice = (s, id) => G.indices[(rec(id) || { r: 0 }).r];
  U.acheterIndice = (s, id) => { const g = s.guilde, r = rec(id); if (!r || !r.v || U.est(s, id)) return non('rien'); if (g.indices[id]) return non('deja'); const p = U.prixIndice(s, id); if (s.eclats < p) return non('eclats', { manque: p - s.eclats }); s.eclats -= p; g.indices[id] = 1; ev(s, 'guilde:indice', { id }); return { ok: true, conditions: U.conditions(id, s) }; };
  U.geste = (s, nom) => { if (!G.gestes.includes(nom) || !U.fondee(s)) return non('rien'); const av = fait(s, 'geste-' + nom); plus(s, 'geste-' + nom); if (av + 1 === G.gesteFois) { ev(s, 'guilde:geste', { nom }); U.verifier(s); } return { ok: true, n: av + 1, but: G.gesteFois }; };

  // ------------------------------------------------------------------ le Registre
  U.etatRegistre = (s, id) => { const g = s.guilde, r = rec(id); return a(g.membres, id) ? 'membre' : aLaPorte(s, id) ? 'porte' : g.vus[id] || a(s.clients, id) ? 'vu' : r && r.v ? 'enigme' : 'inconnu'; };
  U.registre = (s) => { const n = compte(s); return D.groupes.map((x) => ({ id: x.id, nom: x.nom, total: x.liste.length, membres: n.g[x.id] || 0, palier: s.guilde.groupes[x.id] || 0, liste: x.liste.map((id) => ({ id, etat: U.etatRegistre(s, id) })) })); };

  // ------------------------------------------------------------------ au retour d'un voyage : à l'ouverture du rapport, après les gains
  let EQUIPES = [], lues = -1; const equipes = () => { if (lues !== D.recrues.length) { lues = D.recrues.length; EQUIPES = []; for (const r of speciales()) for (const x of r.v.si) if (x[0] === 'equipe') EQUIPES.push(x.slice(1)); } return EQUIPES; }; // les équipes que quelqu'un attend de voir ensemble
  U.finVoyage = (s, rapport) => {
    const g = s.guilde, m = rapport.m || {}, ids = (rapport.qui || []).filter((id) => fiche(s, id)), ok = rapport.issue !== 'echec', envies = []; s.compteurs.expeditions++; plus(s, 'rapports');
    for (const id of ids) {
      const x = g.membres[id]; x.rate = ok ? 0 : 1; if (!ok) continue; x.n++; let k = 1; for (const cle of U.traits(s, id)) k += (G.traits[cle] || {}).vecu || 0; for (const o of x.e) if (o) { o.vecu = Math.min(M.vecu, (o.vecu || 0) + k); haut(s, 'vecu', o.vecu); }
      if (!x.env && x.et < 3) { x.prog++; if (x.prog >= M.envies[x.et]) { rever(s, id); if (x.env) envies.push(id); } }
    }
    if (ok) {
      plus(s, 'expe'); if (fait(s, 'expe') % D.appel.gains.expeditions === 0) J.appel.gagner(s, D.appel.gains.expedition, 'expedition'); if (m.z !== undefined) plus(s, 'expe-z' + Math.min(6, m.z)); if (m.type) plus(s, 'expe-' + m.type); haut(s, 'trajet', Math.round((m.d || 0) / 360) / 10); for (const h of [4, 8, 12]) if (m.d >= h * 3600) plus(s, 'longs-' + h); if (ids.length === 1) plus(s, 'seul');
      const e = {}, r = {}; for (const id of ids) { const x = rec(id); e[x.e] = (e[x.e] || 0) + 1; r[x.role] = (r[x.role] || 0) + 1; } for (const k in e) haut(s, 'equipe-e-' + k, e[k]); for (const k in r) haut(s, 'equipe-r-' + k, r[k]); for (const l of equipes()) if (l.every((id) => ids.includes(id))) g.faits['equipe-' + l.join('+')] = 1;
    } else plus(s, 'echecs');
    U.verifier(s); return { envies };
  };

  // ------------------------------------------------------------------ le temps
  function tic(s, d) { const g = s.guilde; for (const id of compte(s).liste) { const m = g.membres[id]; if (m.rep > 0) m.rep = Math.max(0, m.rep - d); } porter(s, d); }
  U.avancer = (s, dt) => { // appelé à chaque image : ne travaille qu'une fois par seconde, et ne relit les conditions que toutes les deux secondes
    const g = s.guilde; if (!g.fondee) return; if (s.or < 10) g._pauvre = true; g._t = (g._t || 0) + dt; if (g._t < 1) return; const d = g._t; g._t = 0; tic(s, d); g._v = (g._v || 0) + d; if (g._v >= 2) { g._v = 0; J.appel.verifier(s); U.verifier(s); }
  };
  U.absence = (s, secondes) => { haut(s, 'absence', secondes / 3600); plus(s, 'sommeil', secondes / 3600); if (!U.fondee(s)) return; J.quetes.suivre(s, secondes); U.verifier(s); tic(s, secondes); }; // ceux dont la condition est « revenir après… » arrivent avec le retour

  // ------------------------------------------------------------------ sauvegarde : J.relire et J.convertirV1 passent par ici
  const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x), fini = (x, d, min, max) => J.borne(typeof x === 'number' && isFinite(x) ? x : d, min, max), ent = (x, d, min, max) => Math.floor(fini(x, d, min, max)), tri = (o, f) => { const r = {}; if (objet(o)) for (const k of Object.keys(o)) { const v = f(k, o[k]); if (v !== undefined) r[k] = v; } return r; };
  function prixSain(s, p) { // un prix qu'on peut vraiment payer aujourd'hui, sinon rien
    if (!objet(p)) return null; const z = s.chasse.zoneMax; if (p.t === 'rien') return { t: 'rien' }; if (p.t === 'piece') return D.emplacements[p.slot] && (p.slot !== 'arme' || s.familles[p.famille]) && p.m >= 0 && p.m <= z && p.q >= 0 && p.q <= F.plafond(s) && F.connu(s, p.slot, p.famille, p.m) ? { t: 'piece', slot: p.slot, famille: p.slot === 'arme' ? p.famille : undefined, m: Math.floor(p.m), q: Math.floor(p.q) } : null;
    return ['or', 'eclats', 'composants'].includes(p.t) && p.n > 0 && isFinite(p.n) ? (p.t === 'composants' ? { t: p.t, n: Math.ceil(p.n), z: ent(p.z, 0, 0, z) } : { t: p.t, n: Math.ceil(p.n) }) : null;
  }
  /* remet d'aplomb une guilde venue d'ailleurs : rien d'inconnu, rien d'absurde, et aucune pièce perdue ni en double. piece : le contrôle d'une pièce (sauvegarde.js) */
  U.relire = (s, piece) => {
    const neuve = J.nouvelle(s.cree).guilde, g = s.guilde, sac = s.objets, fondee = g.fondee > 0; for (const k of Object.keys(g)) if (!(k in neuve)) delete g[k];
    g.membres = tri(g.membres, (id, m) => {
      const l = objet(m) && Array.isArray(m.e) ? m.e.map((o) => piece(o)) : []; if (!rec(id) || !objet(m) || !fondee) { for (const o of l) if (o) sac.push(o); return undefined; } // un inconnu : ses pièces reviennent au sac
      const P = places(id), e = P.map(() => null), v = objet(m.env) ? m.env : null; l.forEach((o, i) => { if (!o) return; const j = P[i] === o.slot && !e[i] ? i : P.findIndex((k, n) => k === o.slot && !e[n]); if (j >= 0) e[j] = o; else sac.push(o); });
      return { d: fini(m.d, s.vu, 0, 1e15), xp: fini(m.xp, 0, 0, SEUILS[plafond(id)]), e, et: ent(m.et, 0, 0, 3), env: v && m.et < 3 && P.includes(v.slot) && (v.slot !== 'arme' || D.familles[v.famille]) ? { slot: v.slot, famille: v.slot === 'arme' ? v.famille : undefined, t: ent(v.t, 0, 0, 999), q: ent(v.q, 0, 0, 5) } : null, prog: ent(m.prog, 0, 0, 1e6), rep: fini(m.rep, 0, 0, M.reposMax), n: ent(m.n, 0, 0, 1e9), rate: m.rate ? 1 : 0, copies: ent(m.copies, 0, 0, D.appel.grave.max), ap: m.ap ? 1 : 0 };
    });
    g._n = null; for (const id in s.clients) if (a(g.membres, id)) for (const k of ['arme', 'armure']) if (s.clients[id][k]) { sac.push(s.clients[id][k]); s.clients[id][k] = null; }
    { // un numéro par pièce, où qu'elle soit
      const l = sac.concat(U.portees(s).filter((o) => o && typeof o === 'object')); for (const id in s.clients) for (const k of ['arme', 'armure']) if (s.clients[id][k]) l.push(s.clients[id][k]); const bon = (o) => typeof o.id === 'number' && isFinite(o.id) && o.id > 0, pris = new Set(); s.prochain = Math.max(ent(s.prochain, 1, 1, 1e12), 1 + l.reduce((n, o) => (bon(o) && o.id < 1e12 ? Math.max(n, Math.floor(o.id)) : n), 0)); for (const o of l) { if (!bon(o) || pris.has(o.id)) o.id = s.prochain++; pris.add(o.id); }
    }
    g.faits = tri(g.faits, (k, v) => (typeof v === 'number' && isFinite(v) && v >= 0 ? v : undefined)); if (!fondee) { s.guilde = Object.assign(neuve, { faits: g.faits }); s.equipe = equipiers(s); return; }
    g.fondee = fini(g.fondee, 1, 1, 1e15); g.nom = U.nomPropre(typeof g.nom === 'string' ? g.nom : '') || G.noms[0]; g.blason = U.blason(g.blason); g.xp = fini(g.xp, 0, 0, 1e9); if (g.faits.rang) g.faits.rang = ent(g.faits.rang, 0, 0, G.rangs.length); g.faits.vie = ent(g.faits.vie, 1, 1, s.vie);
    const deja = new Set(), neuf = (id) => typeof id === 'string' && !!rec(id) && !a(g.membres, id) && !deja.has(id) && !!deja.add(id), j = J.jour(s);
    g.porte = g.porte.filter((c) => objet(c) && neuf(c.id)).slice(0, 40).map((c) => { const via = ['porte', 'route', 'voie', 'sauvetage'].includes(c.via) ? c.via : 'porte'; return { id: c.id, prix: prixSain(s, c.prix) || prixDe(s, rec(c.id), via), via }; });
    g.file = g.file.filter((id) => neuf(id) && rec(id).v); g.porteT = fini(g.porteT, 0, 0, 60 * G.porte.fin); g.fileT = fini(g.fileT, 0, 0, G.porte.voie);
    g.econduits = tri(g.econduits, (id, v) => (rec(id) && !a(g.membres, id) ? ent(v, 1, 1, j) : undefined)); g.vus = tri(g.vus, (id) => (rec(id) ? 1 : undefined)); g.indices = tri(g.indices, (id) => (rec(id) ? 1 : undefined)); g.groupes = tri(g.groupes, (id, v) => (D.groupes.some((x) => x.id === id) ? ent(v, 0, 0, 2) : undefined));
    // les voyages : personne à deux endroits à la fois. Le détail des missions est contrôlé par J.missions.relire.
    const partis = new Set(); g.encours = g.encours.filter((e) => objet(e) && objet(e.m) && Array.isArray(e.qui)); for (const e of g.encours) { e.qui = e.qui.filter((id) => typeof id === 'string' && a(g.membres, id) && !partis.has(id) && !!partis.add(id)); e.reste = fini(e.reste, 0, 0, 1e6); } g.encours = g.encours.filter((e) => e.qui.length);
    g.rapports = g.rapports.filter((r) => objet(r) && objet(r.m) && Array.isArray(r.qui)); for (const r of g.rapports) r.qui = r.qui.filter((id) => typeof id === 'string' && a(g.membres, id)); g.tableau = g.tableau.filter(objet); g.tableauT = fini(g.tableauT, 0, 0, 1e6); g.prochain = ent(g.prochain, 1, 1, 1e12); g.sieges = Array.from({ length: Math.min(6, g.sieges.length) }, (_, z) => (g.sieges[z] ? 1 : 0));
    J.appel.relire(s); J.ombres.relire(s); J.quetes.relire(s, piece); g.titan.assauts = tri(g.titan.assauts, (id, v) => (a(g.membres, id) ? fini(v, 0, 0, 1e6) : undefined)); if (J.missions.reparer) J.missions.reparer(s); s.equipe = equipiers(s); for (const id of D.ordreClients) U.client(s, id);
  };
  const equipiers = (s) => { const pris = enRoute(s); return [...new Set(s.equipe)].filter((id) => typeof id === 'string' && (rec(id) || D.clients[id]) && J.equipe.peut(s, id) && !pris.has(id)).slice(0, J.equipe.max(s)); };
  /* une partie d'avant la guilde : ce qu'on y a déjà fait compte, à peu près (la maîtrise dit quels plans ont le plus servi) */
  U.reprendre = (s) => {
    const k = s.compteurs, tot = somme(Object.values(s.maitrise)); for (const cle in s.maitrise) { const x = /^([a-z]+)(\d+)$/.exec(cle), n = x ? Math.floor((s.forges * s.maitrise[cle]) / tot) : 0; if (n > 0) for (const y of [D.familles[x[1]] ? 'arme' : '', x[1], 'm' + x[2]]) if (y) k['f-' + y] = (k['f-' + y] || 0) + n; }
    k.mineurs = somme(s.mineurs); k.jours = Math.max(0, Math.min(J.jour(s), 1 + Math.floor(s.joue / 1800)) - 1); U.jourVu(s);
  };
  U.renaitre = (s) => { // la guilde se souvient ; ce que demandent ceux qui attendent redevient faisable
    const g = s.guilde; g._n = g._m = null; g._vide = false; for (const x of g.porte) if (x.prix.t !== 'rien') { const r = rec(x.id); if (r) x.prix = prixDe(s, r, x.via); } J.touche(s);
  };
})(typeof window !== 'undefined' ? window : globalThis);
