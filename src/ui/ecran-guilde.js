/* Interface, la Guilde : fondation, Salle, Membres, Registre. La section Expéditions vient de ecran-missions.js (UI.missions).
   Feuilles : membre { id, liste }, membre-piece { id, i }, enigme { id }. UI.partage.guilde = { section, choisi, parle }. Contrat : docs/GUILDE-ECRANS.md. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, G = J.guilde, DG = D.guilde, NB = '\u00a0';
  const heure = () => root.performance.now(), pl = (n, mot, plur) => `${UI.n(n)}${NB}${n > 1 ? plur || mot + 's' : mot}`, borne = (x, a, b) => Math.max(a, Math.min(b, x));
  const etat = () => UI.etat.guilde || (UI.etat.guilde = { porte: null, objets: {}, filtre: 'tous', role: '', tri: 'force', page: 0, cherche: '', groupe: null, naissance: null, bulle: null, allumes: {} });
  const partage = () => UI.partage.guilde || (UI.partage.guilde = { section: 'salle', choisi: null, parle: null });
  let cache = {}, cacheS = null;
  const garde = (cle, ms, f) => { if (cacheS !== UI.s) { cache = {}; cacheS = UI.s; } const c = cache[cle], t = heure(); if (c && t - c.t < ms) return c.v; const v = f(); cache[cle] = { t, v }; return v; }, vider = () => { cache = {}; };

  // ================================================================== les gens : ce que tous les écrans de la guilde partagent
  const rec = (id) => D.recrue[id], elle = (id) => !!rec(id).f, rarete = (id) => { const r = DG.raretes[rec(id).r]; return UI.txt(elle(id) ? r.f : r.nom); };
  const ETATS = { libre: ['', 'Libre'], equipe: ['duel', 'Avec Ilan'], voyage: ['route', 'En route'], repos: ['repos', 'Se repose'] };
  const statut = (s, id) => { const e = G.etat(s, id); return typeof e === 'string' ? { e, reste: 0 } : { e: e.etat || e.e || 'libre', reste: e.reste || 0 }; };
  UI.ton = (r) => (r === 5 ? 6 : r); // la couleur d'une rareté de recrue : celle des qualités, sauf les Divins, qui ont la leur (la 5 est aux pièces Mythiques)
  UI.nomRecrue = (id) => (rec(id) ? UI.txt(rec(id).nom) : '');
  /* le petit nom, quand la place manque : « Pamphile » pour le Soldat Pamphile, « Anatole » pour Anatole Névé */
  UI.petitNom = (id) => { const r = rec(id); if (!r) return ''; if (D.clients[id]) return UI.txt(D.clients[id].court); if (r.court) return UI.txt(r.court); return UI.txt(J.noms.court(id) || J.noms.petit(r.nom)); };
  /* « Gustave », « Gustave et Navet », « Gustave et 2 autres » */
  UI.nomsRecrues = (ids) => (!ids.length ? '' : ids.length < 3 ? ids.map(UI.nomRecrue).join(' et ') : `${UI.nomRecrue(ids[0])} et ${ids.length - 1} autres`);
  UI.roleRecrue = (id, px = 24) => UI.ico('role-' + rec(id).role, px);
  /* une case de recrue. o : s (montre ce qu'il porte), act, d, niv, et, etat, mieux, envie, ombre, choisi, nom, cls, k */
  UI.recrue = (id, px = 64, o = {}) => {
    const r = rec(id); if (!r) return ''; const tag = o.act ? 'button' : 'span', d = Object.assign(o.act ? { act: o.act, id } : {}, o.d);
    return `<${tag} class="gu-tete k-case ${o.cls || ''}${o.ombre ? ' is-ombre' : ''}" data-r="${o.gris ? 0 : UI.ton(r.r)}" data-k="${o.k || 'r' + id}" style="--c:${px}px"${Object.keys(d).map((k) => ` data-${k}="${UI.esc(d[k])}"`).join('')}${o.choisi == null ? '' : ` aria-pressed="${!!o.choisi}"`} aria-label="${o.ombre && !o.nom ? 'Silhouette' : UI.txt(r.nom)}${o.niv ? ', niveau ' + o.niv : ''}">
      ${root.Recrues ? root.Recrues.img(id, px - 8, { s: o.s, arme: px >= 76 }) : ''}${o.niv ? `<b class="gu-niv">${o.niv}</b>` : ''}${o.et ? `<i class="gu-et" aria-hidden="true">${UI.ico('etoile', 16).repeat(o.et)}</i>` : ''}${o.etat ? `<i class="gu-etat">${UI.ico(o.etat, 16)}</i>` : ''}${o.mieux ? `<i class="j-mieux">${UI.ico('hausse', 16)}</i>` : ''}${o.envie ? `<i class="gu-reve">${UI.ico('envie', 16)}</i>` : ''}${o.marque || ''}</${tag}>`;
  };
  UI.caseMembre = (s, id, px, o = {}) => { const st = statut(s, id); return UI.recrue(id, px, Object.assign({ s, niv: G.niveauMembre(s, id), et: s.guilde.membres[id].et, etat: ETATS[st.e][0] }, o)); };
  UI.mythe = (id) => (rec(id).mythe ? `<span class="gu-mythe">${rec(id).g === 'ombres' ? '' : 'Mythologie '}${UI.txt(rec(id).mythe)}</span>` : ''); // les Héros des mythes portent le nom de la leur
  UI.traits = (s, id) => (s && G.est(s, id) ? G.traits(s, id) : rec(id).t || []).map((t) => DG.traits[t] && [t, DG.traits[t]]).filter(Boolean);
  const bienfait = (id, et) => { const t = G.direBienfait(id, et || 0); return t ? `<section class="gu-bienfait" data-k="bienfait">${UI.ico('gemme-6', 32)}<div><b>Bienfait pour toute la forge</b><span>${UI.txt(t[0].toUpperCase() + t.slice(1))}, tant qu’${rec(id).f ? 'elle' : 'il'} est des vôtres.${(et || 0) < 3 ? ' Plus fort à chaque étoile.' : ''}</span></div></section>` : ''; };
  UI.bienfait = bienfait;
  const ligneTraits = (l) => (l.length ? `<ul class="gu-traits">${l.map(([k, t]) => `<li data-k="${k}"><b>${UI.txt(t.nom)}</b><span>${UI.txt(t.texte)}</span></li>`).join('')}</ul>` : '');
  /* le parchemin d'un prix, d'une envie : « une masse de fer, Rare ou mieux » */
  const unPlan = (p) => { const n = J.nomPlan(p.slot, p.famille, p.t), nom = n.complet.charAt(0).toLowerCase() + n.complet.slice(1); return `${UI.un(n.g, n.p)} ${UI.txt(nom)}`; }, qualiteMin = (q) => (q ? `${UI.ico('gemme-' + q, 16)}${UI.txt(D.qualites[q].nom)}${q < 5 ? ' ou mieux' : ''}` : 'Toute qualité');
  UI.unPlan = unPlan;
  const objet = (s, x) => (x && typeof x === 'object' ? x : J.objet(s, x));

  /* le meilleur du sac pour chaque emplacement : dit d'un coup d'œil qui pourrait être mieux équipé */
  const reserve = (s) => garde('reserve', 1200, () => { const b = {}, pris = new Set(); for (const c of s.commandes) { const l = J.commandes.candidats(s, c); if (l.length) pris.add(l[0]); } for (const o of s.objets) if (J.libre(s, o) && o.q < 4 && !o.nom && !pris.has(o)) { const v = G.statMembre(s, o); if ((!b[o.slot] || v > b[o.slot]) && !J.mieux(s, o)) b[o.slot] = v; } return b; }); // ce que « au mieux » accepte de donner : ni les Œuvres, ni ce qu'une commande attend, ni ce qui irait mieux à Ilan
  const aMieux = (s, id) => { const b = reserve(s), p = G.places(id), l = G.pieces(s, id); return p.some((slot, i) => b[slot] > (l[i] ? G.statMembre(s, l[i]) : 0) * 1.01 + 0.01); };
  UI.membreMieux = aMieux; UI.statutMembre = statut; UI.viderGuilde = () => vider();
  UI.mieuxMembre = (s, id) => { const b = reserve(s), l = G.pieces(s, id); return G.places(id).map((slot, i) => b[slot] > (l[i] ? G.statMembre(s, l[i]) : 0) * 1.01 + 0.01); }; // emplacement par emplacement
  const nMieux = (s) => garde('nMieux', 1200, () => G.liste(s).filter((id) => statut(s, id).e !== 'voyage' && aMieux(s, id)).length); UI.nMieuxMembres = nMieux;
  /* à qui cette pièce irait le mieux : [{ id, i, gain, reve }], les envies d'abord. Personne n'en a l'usage : liste vide. */
  UI.pourQui = (s, o, max = 3) => (!o || !G.fondee(s) || !J.objet(s, o.id) || !J.libre(s, o) ? [] : garde(`qui${o.id}+${o.plus}|${o.q}|${G.nb(s)}|${s.objets.length}`, 2500, () => {
    const l = []; for (const id of G.liste(s)) { if (statut(s, id).e === 'voyage') continue; const f = G.force(s, id), v = s.guilde.membres[id].env, reve = !!v && v.slot === o.slot && (v.slot !== 'arme' || v.famille === o.famille) && o.t >= v.t && o.q >= v.q; let b = null; G.places(id).forEach((slot, i) => { if (slot !== o.slot) return; const gain = G.forceSi(s, id, i, o) - f; if (!b || gain > b.gain) b = { id, i, gain, reve }; }); if (b && (b.gain > Math.max(1, f * 0.01) || b.reve)) l.push(b); }
    return l.sort((a, b) => b.reve - a.reve || b.gain - a.gain);
  }).slice(0, max));
  const envies = (s) => garde('envies', 900, () => G.liste(s).map((id) => ({ id, v: G.envie(s, id) })).filter((x) => x.v));
  /* la pièce du sac qui comblerait une envie, la plus modeste d'abord */
  const pourEnvie = (s, id, v) => { const i = G.places(id).indexOf(v.slot); if (i < 0) return null; const l = G.candidats(s, id, i).map((o) => objet(s, o)).filter((o) => o && o.slot === v.slot && (v.slot !== 'arme' || !v.famille || o.famille === v.famille) && o.t >= v.t && o.q >= v.q); return l.length ? { i, o: l[l.length - 1] } : null; };

  // ================================================================== avant la fondation
  const NOMS = () => DG.noms, hasard = (n) => (Math.random() * n) | 0, B = () => DG.blason, dit = (l, i, d) => (l && l[i] ? UI.txt(l[i]) : d), BL = () => (root.RIG && root.RIG.BLASON) || {};
  const naissance = () => { const e = etat(); if (!e.naissance) e.naissance = { nom: NOMS()[hasard(NOMS().length)], b: autreBlason() }; return e.naissance; };
  /* au hasard, mais lisible de loin : le motif tranche toujours sur le fond */
  const clarte = (c) => { const h = /#([0-9a-f]{6})/i.exec(Array.isArray(c) ? c.join() : (c && c.hex) || c || ''), v = h ? parseInt(h[1], 16) : 0; return 0.3 * (v >> 16) + 0.59 * ((v >> 8) & 255) + 0.11 * (v & 255); };
  function autreBlason() { const b = B(), n = b.couleurs.length; let c = 0, m = 0, k = 0; do { c = hasard(n); m = hasard(n); } while (k++ < 60 && Math.abs(clarte(b.couleurs[c]) - clarte(b.couleurs[m])) < 85); return [hasard(b.formes), hasard(b.motifs), c, m]; }
  const blason = (b, px, cls) => (root.Icones && root.Icones.blason ? root.Icones.blason(b, px, cls) : UI.ico('guilde', px, cls)); UI.blason = blason;
  function choixBlason(b) {
    const m = B(), i = etat().teinte === 3 ? 3 : 2, tour = (k, nom, l) => `<div class="gu-tour"><button class="k-btn k-btn--carre" data-act="blason" data-i="${k}" data-pas="-1" aria-label="${nom} : précédent">${UI.ico('gauche', 24)}</button><span>${dit(l, b[k], nom)}</span><button class="k-btn k-btn--carre" data-act="blason" data-i="${k}" data-pas="1" aria-label="${nom} : suivant">${UI.ico('droite', 24)}</button></div>`;
    const puce = (k, nom) => `<button class="k-puce" data-act="quelle-teinte" data-i="${k}" aria-pressed="${i === k}"><i class="gu-goutte" style="--t:${m.couleurs[b[k]]}"></i>${nom}</button>`;
    return `<div class="gu-ecu"><button class="gu-ecu__img" data-act="de-blason" aria-label="Un autre blason, au hasard">${blason(b, 96)}<i>${UI.ico('tri', 16)}</i></button><div class="gu-ecu__tours">${tour(0, 'Forme', BL().nomsFormes)}${tour(1, 'Motif', BL().nomsMotifs)}</div></div>
      <div class="k-puces">${puce(2, 'Fond')}${puce(3, 'Motif')}</div><div class="gu-teintes" role="group" aria-label="Couleur">${m.couleurs.map((c, k) => `<button data-act="teinte" data-i="${i}" data-c="${k}" aria-pressed="${b[i] === k}" aria-label="${UI.txt(m.noms[k])}" style="--t:${c}"></button>`).join('')}</div>`;
  }
  const actionsBlason = (b) => ({
    blason(d) { const i = +d.i, n = i ? B().motifs : B().formes; b()[i] = (b()[i] + +d.pas + n) % n; }, 'quelle-teinte'(d) { etat().teinte = +d.i; },
    teinte(d) { const x = b(), i = +d.i, c = +d.c, j = i === 2 ? 3 : 2; if (x[j] === c) x[j] = x[i]; x[i] = c; }, 'de-blason'() { const n = autreBlason(), x = b(); for (let i = 0; i < 4; i++) x[i] = n[i]; },
  }); // les deux couleurs restent différentes : en choisir une déjà prise les échange
  function fondation(s) {
    const n = naissance();
    return `<section class="k-papier gu-fonder" data-k="fonder"><p>Ce qui se grave sur l’enclume noire ne s’oublie pas. Il lui faut un premier nom : celui de la guilde.</p>
      <div class="gu-nom"><label class="k-champ"><span>Son nom</span><input type="text" maxlength="24" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" data-saisie="nommer" value="${UI.esc(n.nom)}"></label><button class="k-btn k-btn--carre" data-act="de-nom" aria-label="Une autre idée">${UI.ico('tri', 24)}</button></div>
      <h3 class="gu-sous">Son blason</h3>${choixBlason(n.b)}</section>`;
  }

  // ================================================================== la Salle : la porte
  const candidats = (s) => G.porte(s) || [], choisi = (l) => l.find((c) => c.id === etat().porte) || l[0] || null;
  const planPrix = (p) => ({ slot: p.slot, famille: p.slot === 'arme' ? p.famille || 'lame' : undefined, t: p.m || 0 });
  const donnables = (s, c) => (c.objets || []).map((x) => objet(s, x)).filter(Boolean).sort((a, b) => J.prix(s, a) - J.prix(s, b));
  const donne = (s, c) => { const l = donnables(s, c); return l.find((o) => o.id === etat().objets[c.id]) || l[0] || null; };
  const manque = (s, plan) => garde('m' + J.cle(s, plan.slot, plan.famille, plan.t), 900, () => { const m = J.forge.manque(s, { slot: plan.slot, famille: plan.famille, t: plan.t, cat: null }); return (m && m[0]) || null; });
  /* le bouton qui fait avancer vers une pièce à forger : forger, sinon ce qui manque */
  const versPlan = (s, plan, d, sous) => { const m = manque(s, plan); return m ? UI.btn(m.type === 'minerai' ? 'Miner' : 'Chasser', { act: 'chercher', d: { type: m.type, i: m.i }, sous }) : UI.btn('Forger', { act: 'forger', d: Object.assign({ slot: plan.slot, famille: plan.famille, t: plan.t }, d), sous }); };
  UI.versPlan = versPlan;
  function prixHTML(s, c) {
    const p = c.prix || { t: 'rien' }; if (p.t === 'rien') return `<div class="gu-prix"><span class="gu-prix__q"><b>Ne demande rien.</b><small>${c.via === 'voie' ? 'Il fallait seulement le mériter.' : 'Juste une chaise.'}</small></span></div>`;
    if (p.t !== 'piece') { const type = p.t === 'composants' ? 'composant' : p.t, a = p.t === 'composants' ? s.composants[p.z || 0] || 0 : s[p.t] || 0; return `<div class="gu-prix">${UI.ico(type === 'composant' ? UI.icoMatiere('composant', p.z || 0) : type, 48)}<span class="gu-prix__q"><b>${UI.n(p.n)} ${type === 'or' ? 'or' : type === 'eclats' ? 'éclats' : UI.txt(UI.nomMatiere('composant', p.z || 0)).toLowerCase()}</b><small class="${a < p.n ? 'gu-rouge' : ''}">Tu en as ${UI.n(a)}</small></span></div>`; }
    const pl_ = planPrix(p), o = donne(s, c), l = donnables(s, c);
    return `<div class="gu-prix">${o ? UI.icoObjet(o, 48) : UI.icoPlan(pl_, 48)}<span class="gu-prix__q"><b>${UI.maj(unPlan(pl_))}</b><small>${qualiteMin(p.q || 0)}</small>${o ? `<small>Tu donnes : ${UI.txt(UI.genreQ(o))}${o.plus ? ` +${o.plus}` : ''}${l.length > 1 ? ` <button class="gu-lien" data-act="autre-don" data-id="${c.id}">changer</button>` : ''}</small>` : ''}</span></div>`;
  }
  function agir(s, c) {
    if (c.peut) return UI.btn('Recruter', { act: 'recruter', d: { id: c.id }, cls: 'k-btn--chaud' }); const p = c.prix || {};
    if (p.t === 'piece') return versPlan(s, planPrix(p), {}, 'pour ' + UI.petitNom(c.id));
    if (p.t === 'composants') return UI.btn('Chasser', { act: 'chercher', d: { type: 'composant', i: p.z || 0 } }); return UI.btn('Recruter', { off: true, sous: p.t === 'or' ? 'il manque de l’or' : 'il manque des éclats' });
  }
  function porte(s) {
    const l = candidats(s), c = choisi(l), t = G.prochainCandidat(s);
    if (!c) return `<section class="k-plaque k-plaque--clous gu-vide" data-k="porte">${UI.ico('porte', 48)}<div><b>La porte est ouverte. Personne.</b><small>${t == null ? 'Tout le monde est déjà passé.' : `Prochain visiteur dans ${UI.duree(t)}`}</small></div></section>`;
    const r = rec(c.id), tr = UI.traits(null, c.id)[0];
    return `${l.length > 1 ? `<div class="gu-file" data-k="file">${l.map((x) => UI.recrue(x.id, 56, { act: 'choisir', choisi: x.id === c.id, k: 'f' + x.id, marque: x.peut ? `<i class="gu-ok">${UI.ico('coche', 16)}</i>` : '' })).join('')}</div>` : ''}
      <article class="k-papier gu-candidat" data-k="c${c.id}" data-r="${UI.ton(r.r)}">${c.via === 'voie' ? '<span class="k-cachet" aria-hidden="true"></span>' : `<button class="gu-refus" data-act="econduire" data-id="${c.id}" aria-label="Pas maintenant">${UI.ico('fermer', 16)}</button>`}
        <span class="gu-candidat__img">${root.Recrues ? root.Recrues.img(c.id, 112) : ''}</span>
        <div class="gu-candidat__qui"><h3>${UI.txt(r.nom)}</h3><small>${UI.txt(r.titre)}</small><span class="k-banniere gu-rar" data-r="${UI.ton(r.r)}">${rarete(c.id)}</span>${UI.mythe(c.id)}</div>
        <q>${UI.txt(r.dit)}</q>
        <ul class="gu-signes"><li>${UI.roleRecrue(c.id, 24)}<span>${UI.txt(DG.roles[r.role].nom)}</span></li><li>${UI.ico(`${r.fam}-0`, 24)}<span>${UI.txt(D.familles[r.fam].nom)}</span></li>${tr ? `<li class="gu-signes__t"><b>${UI.txt(tr[1].nom)}</b> ${UI.txt(tr[1].texte)}</li>` : ''}</ul>
        <div class="gu-candidat__bas">${prixHTML(s, c)}<div class="gu-candidat__agir">${agir(s, c)}</div></div></article>`;
  }
  /* ce dont rêvent les membres */
  function reves(s) {
    const l = envies(s); if (!l.length) return '';
    return `<section class="k-plaque k-plaque--clous gu-reves" data-k="reves"><h2 class="gu-titre"><span>Envies</span><small>${l.length > 1 ? 'une étoile chacune' : 'une étoile à la clé'}</small></h2>${l.slice(0, 4).map(({ id, v }) => { const x = pourEnvie(s, id, v), loin = statut(s, id).e === 'voyage';
      return `<div class="gu-reve-l" data-k="e${id}">${UI.recrue(id, 56, { s, act: 'membre' })}<div><b>${UI.txt(rec(id).nom)}</b><small>rêve d${/^[aeiouéu]/.test(unPlan(v)) ? '’' : 'e '}${unPlan(v)}</small><small class="gu-q">${qualiteMin(v.q)}</small></div>${x ? UI.btn('Offrir', { act: 'offrir', d: { id, i: x.i, o: x.o.id }, cls: loin ? '' : 'k-btn--chaud', off: loin, sous: loin ? 'en route' : '' }) : versPlan(s, v, { pour: id }, '')}</div>`; }).join('')}${l.length > 4 ? `<button class="gu-lien gu-lien--l" data-act="voir-envies">et ${l.length - 4} autres</button>` : ''}</section>`;
  }
  function maison(s) {
    const a = G.avance(s);
    return `<section class="k-plaque k-plaque--rivets gu-maison" data-k="maison">${blason(s.guilde.blason, 64)}<div><h2>${UI.txt(s.guilde.nom)}</h2><p><b>Niveau ${a.niv}</b> · ${pl(G.nb(s), 'membre')}</p>${UI.jauge(a.part, 'k-jauge--s')}${a.gain ? `<small>Au niveau ${a.niv + 1} : ${UI.txt(a.gain)}</small>` : ''}</div><button class="k-btn k-btn--nu" data-act="renommer-guilde" aria-label="Changer le nom et le blason">${UI.ico('renommer', 24)}</button></section>`;
  }
  const salle = (s) => porte(s) + UI.aide('guilde') + UI.ombres.plaque(s) + reves(s) + maison(s);

  // ================================================================== Membres
  const TRIS = { force: 'Force', niveau: 'Niveau', rarete: 'Rareté', recent: 'Récents' }, ROLES = Object.keys(DG.roles), PAR_PAGE = 24, simple = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  function choix(s) {
    const e = etat(), cle = ['l', e.filtre, e.role, e.tri, e.cherche, G.nb(s)].join('|');
    return garde(cle, 900, () => {
      let l = G.liste(s).map((id, i) => ({ id, i, f: G.force(s, id), n: G.niveauMembre(s, id), st: statut(s, id).e })); const q = simple(e.cherche.trim());
      if (e.filtre === 'libres') l = l.filter((x) => x.st === 'libre' || x.st === 'equipe'); else if (e.filtre === 'equiper') l = l.filter((x) => x.st !== 'voyage' && aMieux(s, x.id)); else if (e.filtre === 'envies') { const v = new Set(envies(s).map((x) => x.id)); l = l.filter((x) => v.has(x.id)); }
      if (e.role) l = l.filter((x) => rec(x.id).role === e.role); if (q) l = l.filter((x) => simple(rec(x.id).nom + ' ' + rec(x.id).titre + ' ' + ((D.especes[rec(x.id).e] || {}).nom || '') + ' ' + (rec(x.id).mythe || '')).includes(q));
      const par = { force: (a, b) => b.f - a.f, niveau: (a, b) => b.n - a.n || b.f - a.f, rarete: (a, b) => rec(b.id).r - rec(a.id).r || b.f - a.f, recent: (a, b) => b.i - a.i }[e.tri]; return l.sort(par);
    });
  }
  function membres(s) {
    const e = etat(), l = choix(s), pages = Math.max(1, Math.ceil(l.length / PAR_PAGE)), p = (e.page = borne(e.page, 0, pages - 1)), vus = l.slice(p * PAR_PAGE, (p + 1) * PAR_PAGE), rv = new Set(envies(s).map((x) => x.id)), nM = nMieux(s), nb = G.nb(s);
    const puce = (id, nom, n) => `<button class="k-puce" data-act="filtre" data-f="${id}" aria-pressed="${e.filtre === id}">${nom}${n ? `<em class="k-pastille k-pastille--or">${n}</em>` : ''}</button>`;
    return `${UI.aide('membre')}<div class="k-puces gu-filtres" data-k="filtres">${puce('tous', 'Tous')}${puce('libres', 'Libres')}${puce('equiper', 'À équiper', nM)}${puce('envies', 'Envies', rv.size)}</div>
      <div class="gu-outils" data-k="outils"><div class="gu-roles" role="group" aria-label="Rôle">${ROLES.map((r) => `<button data-act="role" data-r="${r}" aria-pressed="${e.role === r}" aria-label="${UI.txt(DG.roles[r].nom)}">${UI.ico('role-' + r, 24)}</button>`).join('')}</div><button class="gu-tri" data-act="tri">${UI.ico('tri', 16)}<span>${TRIS[e.tri]}</span></button></div>
      ${nb > 30 ? `<label class="k-champ gu-cherche" data-k="cherche"><input type="search" placeholder="Un nom, une espèce…" autocomplete="off" spellcheck="false" data-saisie="cherche" value="${UI.esc(e.cherche)}" aria-label="Chercher un membre"></label>` : ''}
      ${vus.length ? `<div class="gu-grille" data-k="grille">${vus.map((x) => `<div class="gu-cel${e.allumes[x.id] > heure() ? ' is-neuf' : ''}" data-k="${x.id}">${UI.caseMembre(s, x.id, 80, { act: 'membre', mieux: x.st !== 'voyage' && aMieux(s, x.id), envie: rv.has(x.id) })}<small>${UI.n(x.f)}</small></div>`).join('')}</div>` : UI.vide('membre', e.filtre === 'tous' && !q0(e) ? 'Personne encore. La porte est par là.' : 'Personne ne répond à cette description.')}
      ${pages > 1 ? `<div class="gu-pages" data-k="pages"><button class="k-btn k-btn--carre" data-act="page" data-pas="-1" aria-label="Page précédente"${p ? '' : ' disabled'}>${UI.ico('gauche', 24)}</button><b>${p + 1}${NB}/${NB}${pages}</b><button class="k-btn k-btn--carre" data-act="page" data-pas="1" aria-label="Page suivante"${p < pages - 1 ? '' : ' disabled'}>${UI.ico('droite', 24)}</button></div>` : ''}`;
  }
  const q0 = (e) => e.role || e.cherche;

  // ================================================================== la fiche d'un membre
  let roule = { id: null, but: 0, vu: 0, on: false };
  function forceRoule(id, n) { // la force roule jusqu'à sa valeur
    if (roule.id !== id) { roule = { id, but: n, vu: n, on: false }; return; } if (roule.but === n) return; roule.but = n; if (roule.on) return; roule.on = true;
    root.requestAnimationFrame(function pas() { const d = roule.but - roule.vu; roule.vu = UI.calme() || Math.abs(d) < 1 ? roule.but : roule.vu + d * 0.16; const el = UI.app.querySelector('.gu-force b'); if (el) el.textContent = UI.n(Math.round(roule.vu)); if (roule.vu !== roule.but) root.requestAnimationFrame(pas); else roule.on = false; });
  }
  const vivants = {}; // l'image animée de la feuille : posée après le rendu
  function animer(id, s, o) { root.requestAnimationFrame(() => { const el = UI.app && UI.app.querySelector(`.gu-vivant[data-id="${id}"]`); if (el && root.Recrues) vivants[id] = root.Recrues.vivant(el, id, Object.assign({ s, fond: true }, o)); }); }
  UI.animer = animer;
  const GESTES = ['joie', 'parle', 'coup1', 'joie', 'technique', 'coup2'];
  function places(s, id) {
    const l = G.pieces(s, id); return `<div class="gu-places">${G.places(id).map((slot, i) => { const o = l[i], b = reserve(s)[slot] || 0, mieux = b > (o ? G.statMembre(s, o) : 0) * 1.01 + 0.01, nom = D.emplacements[slot].nom;
      return `<button class="k-case${o ? '' : ' k-case--vide'}" data-act="place" data-i="${i}" data-k="p${i}"${o ? ` data-r="${o.q}"` : ''} aria-label="${UI.txt(nom)} : ${o ? UI.nomObjet(o) : 'rien'}">${o ? UI.icoObjet(o, 48) : UI.ico((slot === 'arme' ? rec(id).fam : slot) + '-0', 48)}${o && o.plus ? `<span class="k-case__n">+${o.plus}</span>` : ''}${o && G.endormie(s, o) ? `<span class="gu-dort">${UI.ico('repos', 16)}</span>` : ''}${mieux ? `<span class="j-mieux">${UI.ico('hausse', 16)}</span>` : ''}</button>`; }).join('')}</div>`;
  }
  function envieHTML(s, id) {
    const v = G.envie(s, id), m = s.guilde.membres[id], seuil = [3, 6, 12][m.et]; if (v) { const x = pourEnvie(s, id, v); return `<div class="gu-envie" data-k="envie">${UI.icoPlan({ slot: v.slot, famille: v.famille, t: v.t }, 48)}<div><b>Rêve d${/^[aeiouéu]/.test(unPlan(v)) ? '’' : 'e '}${unPlan(v)}</b><small>${qualiteMin(v.q)}</small></div>${x ? UI.btn('Offrir', { act: 'offrir', d: { id, i: x.i, o: x.o.id }, cls: 'k-btn--chaud' }) : versPlan(s, v, { pour: id }, '')}</div>`; }
    if (m.et >= 3) return `<p class="gu-note" data-k="envie">${UI.ico('etoile', 16)}<span>Trois étoiles. ${elle(id) ? 'Elle' : 'Il'} n’a plus besoin de rien. Presque.</span></p>`; const r = Math.max(0, seuil - (m.prog || 0));
    return `<p class="gu-note" data-k="envie">${UI.ico('envie', 16)}<span>Encore ${pl(r, 'expédition réussie', 'expéditions réussies')} avant sa prochaine envie.</span></p>`;
  }
  UI.envieMembre = envieHTML;
  const haute = () => { const f = UI.etat.feuilles[UI.etat.feuilles.length - 1]; return f ? f.params : {}; };
  const voisins = (p) => { const l = (p.liste && p.liste.length ? p.liste : [p.id]).filter((id) => G.est(UI.s, id)), i = l.indexOf(p.id); return [l[(i - 1 + l.length) % l.length], l[(i + 1) % l.length], l.length]; };
  UI.feuille('membre', {
    titre: 'Membre', cls: 'gu-feuille',
    entrer(s, p) { partage().choisi = p.id; }, sortir() { partage().choisi = null; },
    rendre(s, p) {
      const id = p.id, r = rec(id); if (!r || !G.est(s, id)) return UI.vide('membre', 'Parti faire un tour.'); const x = G.xpMembre(s, id), st = statut(s, id), m = s.guilde.membres[id], [av, ap, n] = voisins(p), f = G.force(s, id); forceRoule(id, f); animer(id, s); partage().choisi = id;
      const jours = Math.max(1, Math.round((s.vu - m.d) / 864e5) + 1);
      return `<div class="gu-fiche"><section class="gu-scene${r.r > 3 ? ' is-noble' : ''}" data-r="${UI.ton(r.r)}" data-k="s"><div class="gu-vivant" data-fige data-id="${id}" data-k="v${id}" data-act="reagir"></div>${n > 1 ? `<button class="gu-fleche gu-fleche--g" data-act="voisin" data-id="${av}" aria-label="Précédent">${UI.ico('gauche', 24)}</button><button class="gu-fleche gu-fleche--d" data-act="voisin" data-id="${ap}" aria-label="Suivant">${UI.ico('droite', 24)}</button>` : ''}
          <span class="k-banniere gu-rar" data-r="${UI.ton(r.r)}">${rarete(id)}</span><span class="gu-etoiles">${UI.rang(m.et, 3)}</span>${UI.croix()}</section>
        <header class="gu-qui" data-k="q"><h2><button class="gu-nommer" data-act="nommer" aria-label="Changer son nom : ${UI.txt(r.nom)}"><span>${UI.txt(r.nom)}</span>${UI.ico('renommer', 24)}</button></h2><small>${UI.txt(r.titre)}</small>${UI.mythe(id)}<q>${UI.txt(p.mot || r.dit)}</q></header>
        <section class="k-plaque k-plaque--rivets gu-bilan" data-k="b"><div class="gu-force"><small>Force</small><b data-fige>${UI.n(f)}</b></div><div class="gu-bilan__r"><span>${UI.roleRecrue(id, 24)}${UI.txt(DG.roles[r.role].nom)}</span><span>${UI.ico('chez-lui', 24)}${UI.txt(J.zone(r.z).nom)}</span><span class="gu-xp"><b>Niveau ${x.niv}</b>${x.niv >= x.max ? '<small>au plus haut</small>' : UI.jauge((x.xp - x.de) / Math.max(1, x.a - x.de), 'k-jauge--s')}</span></div>${st.e === 'libre' ? '' : `<p class="gu-note gu-note--b">${UI.ico(ETATS[st.e][0], 16)}<span>${ETATS[st.e][1]}${st.reste ? ` · encore ${UI.duree(st.reste)}` : ''}</span></p>`}</section>
        ${bienfait(id, m.et)}${places(s, id)}${envieHTML(s, id)}${ligneTraits(UI.traits(s, id))}${m.copies ? `<p class="gu-note" data-k="grave">${UI.ico('appel', 16)}<span>Nom regravé ${m.copies > 1 ? `${m.copies} fois` : 'une fois'} : <b>+${Math.round(m.copies * D.appel.grave.force * 100)}${NB}%</b> de force.</span></p>` : ''}<p class="gu-note" data-k="depuis">${UI.ico('registre', 16)}<span>Avec nous depuis ${jours > 1 ? pl(jours, 'jour') : 'aujourd’hui'} · ${pl(m.n || 0, 'expédition')}</span></p></div>`;
    },
    pied(s, p) {
      const id = p.id; if (!G.est(s, id)) return ''; const st = statut(s, id), duo = s.equipe.includes(id), max = G.effets(s).compagnons || 2, route = st.e === 'voyage', plein = !duo && s.equipe.length >= max, sort = plein ? s.equipe[0] : null;
      return UI.btn('Équiper au mieux', { act: 'mieux', cls: 'k-btn--chaud', off: route || !aMieux(s, id), sous: route ? 'en route' : aMieux(s, id) ? '' : 'rien de mieux' }) + UI.btn(duo ? 'Laisser souffler' : 'Avec Ilan', { act: 'duo', ico: 'duel', off: route, sous: plein ? `à la place de ${UI.nomRecrue(sort).split(' ')[0]}` : '' });
    },
    actions: {
      voisin(d) { const p = haute(); p.id = d.id; p.mot = null; UI.rendre(); }, reagir() { const p = haute(), v = vivants[p.id], g = GESTES[(p.g = (p.g || 0) + 1) % GESTES.length]; if (v) v.play(g); p.mot = p.g % 2 ? rec(p.id).merci : rec(p.id).dit; },
      place(d) { UI.ouvrir('membre-piece', { id: haute().id, i: +d.i }); }, nommer() { UI.ouvrir('nom', { id: haute().id }); },
      mieux(d, el) { const p = haute(), av = G.force(UI.s, p.id), r = G.auMieux(UI.s, p.id); if (UI.tente(r || { ok: true }, el, 'equiper')) { vider(); KIT.etincelles(el); const ap = G.force(UI.s, p.id); if (vivants[p.id]) vivants[p.id].play('joie'); if (ap > av) UI.avis(`<b>${UI.nomRecrue(p.id)}</b> : force +${UI.n(ap - av)}`, 'force'); } },
      duo(d, el) { const s = UI.s, id = haute().id, max = G.effets(s).compagnons || 2; if (!s.equipe.includes(id) && s.equipe.length >= max) J.equipe.basculer(s, s.equipe[0]); if (UI.tente(J.equipe.basculer(s, id), el, 'equiper')) vider(); },
    },
  });
  UI.feuille('membre-piece', {
    titre: 'Lui donner', cls: 'gu-feuille',
    rendre(s, p) {
      const id = p.id, slot = G.places(id)[p.i], o = G.pieces(s, id)[p.i], f = G.force(s, id), l = garde(`c${id}${p.i}${s.objets.length}${o ? o.id : ''}`, 1500, () => G.candidats(s, id, p.i).map((x) => objet(s, x)).filter(Boolean).slice(0, 24).map((x) => ({ x, d: G.forceSi(s, id, p.i, x) - f })));
      const ligne = (x, d, act) => `<button class="gu-piece" data-k="o${x.id}" data-act="${act}" data-o="${x.id}"${act ? '' : ' disabled'}><span class="k-case" data-r="${x.q}">${UI.icoObjet(x, 48)}${x.plus ? `<span class="k-case__n">+${x.plus}</span>` : ''}</span><span><b>${UI.nomObjet(x)}</b><small>${UI.txt(UI.genreQ(x))}${x.vecu ? ` · vécu ${x.vecu}${NB}%` : ''}${G.endormie(s, x) ? ' · endormie' : ''}</small></span>${d == null ? '<em>porté</em>' : UI.ecart(Math.round(d))}</button>`;
      return `${UI.enTete(UI.txt(D.emplacements[slot].nom))}<div class="gu-choix"><p class="gu-note">${UI.recrue(id, 48, { s })}<span><b>${UI.nomRecrue(id)}</b><br>Force ${UI.n(f)}</span></p>${o ? ligne(o, null, '') : ''}${l.length ? l.map(({ x, d }) => ligne(x, d, 'donner')).join('') : UI.vide('sac', o ? 'Rien d’autre dans le sac.' : 'Rien dans le sac pour cette place.')}</div>`;
    },
    pied(s, p) { const o = G.pieces(s, p.id)[p.i]; return versPlan(s, G.planPour(s, p.id, p.i), { pour: p.id }, `pour ${elle(p.id) ? 'elle' : 'lui'}`) + UI.btn('Retirer', { act: 'retirer', off: !o }); },
    actions: {
      donner(d, el) { const p = haute(); if (UI.tente(G.equiper(UI.s, p.id, p.i, +d.o), el, 'equiper')) { vider(); UI.fermer(); if (vivants[p.id]) vivants[p.id].play('joie'); } },
      retirer(d, el) { const p = haute(); if (UI.tente(G.retirer(UI.s, p.id, p.i), el, 'equiper')) { vider(); UI.fermer(); } },
    },
  });

  // ================================================================== Registre
  const HEROS = ['mythes', 'grece', 'pantheons', 'titans', 'olympe', 'ombres'], cases = (l, une) => { // les héros se rangent par mythologie, les autres à la file
    if (!l.length || new Set(l.map((x) => rec(x.id).mythe)).size < 2) return `<div class="gu-cases">${l.map(une).join('')}</div>`; const M = new Map(); for (const x of l) { const m = rec(x.id).mythe; if (!M.has(m)) M.set(m, []); M.get(m).push(x); }
    return `<div class="gu-mythes">${[...M].map(([m, k]) => `<div><small>${UI.txt(m[0].toUpperCase() + m.slice(1))}</small><div>${k.map(une).join('')}</div></div>`).join('')}</div>`;
  };
  function registre(s) {
    const e = etat(), l = garde('registre', 1500, () => G.registre(s).sort((a, b) => HEROS.indexOf(b.id) - HEROS.indexOf(a.id))), n = G.nb(s), tot = D.recrues.length, rang = G.rang(s), but = rang.suivant ? rang.suivant.n : tot, k = s.guilde.faits.rang || 0, de = k ? DG.rangs[k - 1].n : 0;
    return `${UI.aide('registre') || UI.aide('mythes')}<section class="k-plaque k-plaque--rivets gu-total" data-k="total"><b>${UI.n(n)}<small>${NB}/${NB}${UI.n(tot)}</small></b><div>${rang.nom ? `<em>${UI.txt(rang.nom)}</em>` : ''}${UI.jauge((n - de) / Math.max(1, but - de))}<small>${rang.suivant ? `À ${but} noms : ${UI.txt(rang.suivant.nom)}` : 'Tous. Tu les as tous gravés.'}</small></div></section>
      ${l.map((g) => { const on = e.groupe === g.id, plein = g.membres >= g.total; return `<section class="gu-groupe${on ? ' is-ouvert' : ''}${plein ? ' is-plein' : ''}" data-k="g${g.id}"><button class="gu-groupe__t" data-act="groupe" data-id="${g.id}" aria-expanded="${on}"><b>${UI.txt(g.nom)}</b><span>${g.membres}${NB}/${NB}${g.total}</span>${UI.jauge(g.membres / Math.max(1, g.total), 'k-jauge--s')}<small>${plein ? 'Complet : +8 % de force pour eux' : g.membres * 2 >= g.total ? 'À moitié : +3 % de force pour eux' : `Encore ${Math.ceil(g.total / 2) - g.membres} pour les rendre plus forts`}</small></button>
        ${on ? cases(g.liste, ({ id, etat: x }) => (x === 'membre' ? UI.recrue(id, 60, { act: 'membre', k: 'g' + id }) : UI.recrue(id, 60, { act: 'silhouette', d: { etat: x }, k: 'g' + id, ombre: 1, gris: x === 'inconnu', nom: x === 'vu' || x === 'porte', marque: J.quetes.ouverte(s, id) ? `<i class="gu-etat">${UI.ico('parchemin', 16)}</i>` : x === 'enigme' ? '<i class="gu-quoi">?</i>' : x === 'porte' ? `<i class="gu-etat">${UI.ico('porte', 16)}</i>` : '' }))) : ''}</section>`; }).join('')}`;
  }
  UI.feuille('enigme', {
    titre: 'Une silhouette', cls: 'gu-feuille',
    rendre(s, p) {
      const r = rec(p.id), l = G.conditions(p.id, s) || [], su = s.guilde.indices[p.id], vu = p.etat === 'vu' || p.etat === 'porte'; animer(p.id, null);
      return `<div class="gu-fiche"><section class="gu-scene${vu ? '' : ' is-ombre'}${r.r > 3 ? ' is-noble' : ''}" data-r="${UI.ton(r.r)}" data-k="s"><div class="gu-vivant" data-fige data-id="${p.id}" data-k="v${p.id}"></div><span class="k-banniere gu-rar" data-r="${UI.ton(r.r)}">${rarete(p.id)}</span>${UI.croix()}</section>
        ${vu ? `<header class="gu-qui"><h2>${UI.txt(r.nom)}</h2><small>${UI.txt(r.titre)}</small>${UI.mythe(p.id)}<q>${UI.txt(r.dit)}</q></header>` : r.mythe ? `<header class="gu-qui">${UI.mythe(p.id)}</header>` : ''}
        ${r.v ? `<blockquote class="k-papier gu-enigme">${UI.txt(r.v.enigme)}</blockquote>${su ? `<ul class="gu-conditions">${l.map((c, i) => `<li class="${c.ok ? 'is-ok' : ''}" data-k="${i}">${UI.ico(c.ok ? 'coche' : 'croix', 16)}<span>${UI.txt(c.texte)}</span>${c.but > 1 ? `<b>${UI.n(Math.min(c.n, c.but))}${NB}/${NB}${UI.n(c.but)}</b>${UI.jauge(c.n / c.but, 'k-jauge--s')}` : ''}</li>`).join('')}</ul>` : `<p class="gu-note"><span>${J.quetes.pretes(s).includes(p.id) ? 'C’est fait. Sa quête n’attend que toi.' : J.quetes.demande(p.id) ? 'Le jour où ce sera vrai, sa quête s’ouvrira.' : `${r.f ? 'Elle viendra d’elle-même' : 'Il viendra de lui-même'}, le jour où ce sera vrai.`}</span></p>`}`
          : `<p class="gu-note">${UI.ico(p.etat === 'porte' ? 'porte' : 'route', 24)}<span>${p.etat === 'porte' ? 'Il attend à ta porte.' : vu ? 'Déjà venu. Il reviendra quand la file sera courte.' : r.z > s.chasse.zoneMax ? `Il vit quelque part vers ${UI.txt(J.zone(r.z).nom)}. Tu n’y es pas encore.` : `Il passera à la porte un jour, te suivra au retour d’une expédition${ouvre(s) ? ', ou répondra à l’Appel' : ''}.`}</span></p>`}${r.mythe && ouvre(s) ? `<p class="gu-note">${UI.ico('appel', 24)}<span>${J.quetes.demande(p.id) ? 'L’Appel peut aussi ouvrir sa quête' : `${r.f ? 'Elle' : 'Il'} répond aussi à l’Appel`}${J.appel.bannieres(s).some((b) => b.heros.includes(p.id)) ? ', et cette semaine plus volontiers' : ', un jour de chance'}.</span></p>` : ''}</div>`;
    },
    pied(s, p) { const r = rec(p.id); if (J.quetes.pretes(s).includes(p.id)) return UI.btn('Ouvrir sa quête', { act: 'qu-ouvrir', d: { id: p.id }, cls: 'k-btn--chaud k-btn--large' }); if (!r.v || s.guilde.indices[p.id]) return p.etat === 'porte' ? UI.btn('Aller à la porte', { act: 'a-la-porte', cls: 'k-btn--chaud k-btn--large' }) : ''; const n = G.prixIndice(s, p.id); return UI.btn('Demander un indice', { act: 'indice', cls: 'k-btn--large', off: s.eclats < n, sous: `${UI.n(n)} éclats` + (s.eclats < n ? ` · tu en as ${UI.n(s.eclats)}` : '') }); },
    actions: { indice(d, el) { if (UI.tente(G.acheterIndice(UI.s, haute().id), el, 'quete')) KIT.etincelles(el); }, 'a-la-porte'() { etat().porte = haute().id; UI.aller('guilde', 'salle'); } },
  });

  // ================================================================== l'arrivée : deux coups à la porte, une silhouette, un nom de plus
  const POS = (n) => `${n}${n === 1 ? 'er' : 'e'}`;
  UI.arrivee = (id, via) => new Promise((ok) => {
    const s = UI.s, r = rec(id); if (!r || !UI.app) return ok(); const n = Math.max(1, G.liste(s).indexOf(id) + 1), beau = r.r >= 3, k = UI.calme() ? 0.2 : beau ? 1.55 : 1, mins = []; let fini = false, clos = false;
    const m = UI.cree(`<div class="k-modale gu-arrivee" data-r="${UI.ton(r.r)}"><div class="gu-seuil"><i class="gu-jour"></i><i class="gu-battant gu-battant--g"></i><i class="gu-battant gu-battant--d"></i><span class="k-rayons"></span><div class="gu-lui"></div><i class="gu-eclat"></i></div>
      <div class="gu-nouveau"><span class="k-banniere gu-rar" data-r="${UI.ton(r.r)}">${rarete(id)}</span><h2 class="gu-grave"><span>${UI.txt(r.nom)}</span></h2><small>${UI.txt(r.titre)}</small>${UI.mythe(id)}<q>${UI.txt(r.dit)}</q><small class="gu-rang">${POS(n)} nom sur l’enclume noire</small>
      <footer>${aMieux(s, id) ? '<button class="k-btn" data-r="e"><span>L’équiper</span></button>' : ''}<button class="k-btn k-btn--chaud" data-r="b"><span>Bienvenue</span></button></footer></div></div>`);
    UI.app.append(m); const v = root.Recrues && root.Recrues.vivant(m.querySelector('.gu-lui'), id, { s, y: 8, fond: true });
    const plan = [[60, () => UI.son('frappe', { pitch: 0.55, vol: 0.5 })], [330, () => UI.son('frappe', { pitch: 0.5, vol: 0.6 })], [680, () => { m.classList.add('a-ouvert'); UI.son('trempe', { vol: 0.25 }); }], [beau ? 1000 : 940, () => m.classList.add('a-avance')], [1500, () => { m.classList.add('a-revele'); UI.son(r.r === 5 ? 'divin' : 'q' + Math.min(5, r.r + 1)); UI.vibre(beau ? 60 : 25); if (v) v.play('joie'); }], [1900, finir]];
    function finir() { if (fini) return; fini = true; mins.forEach(clearTimeout); m.classList.add('a-ouvert', 'a-avance', 'a-revele', 'a-dit'); setTimeout(() => UI.son('etoile', { vol: 0.5 }), 500 * k); }
    for (const [t, f] of plan) mins.push(setTimeout(f, t * k)); const nee = heure();
    m.addEventListener('click', (e) => { const b = e.target.closest('button[data-r]'); if (!fini) { if (heure() - nee > 250) finir(); return; } if (!b || clos) return; clos = true; UI.son('clic'); if (v) v.stop(); m.classList.add('sort'); setTimeout(() => { m.remove(); ok(); if (b.dataset.r === 'e' && G.est(UI.s, id)) { G.auMieux(UI.s, id); vider(); UI.son('equiper'); UI.ouvrir('membre', { id }); } }, 170); });
  });

  // ================================================================== l'écran
  const MIEUX = { salle: 0.36, appel: 0.36, quetes: 0.24, membres: 0.24, registre: 0.2, expeditions: 0.3 };
  const missions = () => UI.missions || {}, appel = () => UI.appel || {}, ouvre = (s) => !!appel().ouvert && appel().ouvert(s);
  function sections(s) { if (!G.fondee(s)) return [['salle', 'Salle']]; const p = J.missions && J.missions.rentres ? J.missions.rentres(s).length : 0; return [['salle', 'Salle', candidats(s).filter((c) => c.peut).length], ...(ouvre(s) ? [['appel', 'Appel', appel().pastille(s)]] : []), ...(ouvre(s) || J.quetes.nb(s) || s.guilde.faits.legendes ? [['quetes', 'Quêtes', UI.quetes.pastille(s)]] : []), ['membres', 'Membres', 0], ['expeditions', 'Expéditions', p], ['registre', 'Registre', 0]]; }
  function quaiSalle(s) {
    const c = candidats(s), x = choisi(c), pr = x && x.peut ? x : c.find((y) => y.peut), rap = J.missions.rentres ? J.missions.rentres(s).length : 0;
    if (pr) return UI.btn(`Recruter ${UI.txt(rec(pr.id).nom)}`, { act: 'recruter', d: { id: pr.id }, cls: 'k-btn--chaud k-btn--large' }); if (rap) return UI.btn(rap > 1 ? `Lire les ${rap} rapports` : 'Lire le rapport', { act: 'aux-rapports', cls: 'k-btn--chaud k-btn--large' });
    const libres = G.libres(s).length, pl_ = J.missions.places ? J.missions.places(s) : null, reste = pl_ == null ? 1 : typeof pl_ === 'number' ? pl_ - (J.missions.encours ? J.missions.encours(s).length : 0) : pl_.libres; return libres && reste > 0 ? UI.btn('Envoyer une équipe', { act: 'aux-missions', cls: 'k-btn--chaud k-btn--large' }) : '';
  }
  const nettoyer = () => { const s = UI.s, e = etat(); if (e.bulle && heure() - e.bulle.t > 3600) { e.bulle = null; partage().parle = null; } return s; };
  UI.ecran('guilde', {
    sections, musique: 'forge', get part() { return MIEUX[UI.section()] || 0.36; }, get petit() { return UI.section() === 'salle' || UI.section() === 'appel' ? (root.innerWidth <= 420 && sections(UI.s).length > 5 ? 104 : 150) : 96; }, // six onglets y tiennent sur deux rangs
    scene(s, sec) { partage().section = sec; return sec === 'expeditions' && missions().scene ? missions().scene(s) : sec === 'appel' && ouvre(s) ? appel().scene(s) : { nom: 'guilde', params: {} }; },
    rendre(s, sec) { nettoyer(); if (!G.fondee(s)) return fondation(s); if (sec === 'appel' && ouvre(s)) return appel().rendre(s); if (sec === 'quetes') return UI.quetes.rendre(s); return sec === 'membres' ? membres(s) : sec === 'registre' ? registre(s) : sec === 'expeditions' ? (missions().rendre ? missions().rendre(s) : UI.vide('expedition', 'Les cartes arrivent.')) : salle(s); },
    quai(s, sec) {
      if (!G.fondee(s)) return UI.btn('Graver le nom', { act: 'fonder', maintien: 900, cls: 'k-btn--chaud k-btn--large', off: !G.nomPropre(naissance().nom), sous: 'garde le doigt dessus' });
      if (sec === 'appel' && ouvre(s)) return appel().quai(s); if (sec === 'expeditions') return missions().quai ? missions().quai(s) : ''; if (sec === 'registre' || sec === 'quetes') return ''; if (sec === 'salle') return quaiSalle(s); const n = nMieux(s);
      return G.nb(s) ? UI.btn('Tout équiper au mieux', { act: 'tout-mieux', cls: n ? 'k-btn--chaud k-btn--large' : 'k-btn--large', off: !n, sous: n ? `${pl(n, 'membre')} y gagneraient` : 'rien de mieux dans le sac' }) : '';
    },
    sur(s, sec) {
      if (sec === 'expeditions') return missions().sur ? missions().sur(s) : ''; if (sec === 'appel') return ouvre(s) ? appel().sur(s) : ''; const b = etat().bulle; if (!b || !UI.vue || !UI.vue.courante || !UI.vue.courante.reperes) return ''; const q = UI.vue.courante.reperes()[b.cle]; if (!q) return ''; const u = UI.vue.st.u, W = UI.app.querySelector('.k-scene').clientWidth, x = q[0] * u;
      return `<p class="k-bulle gu-bulle" data-k="b${Math.round(b.t)}" style="left:${Math.round(borne(x, 120, W - 120))}px;top:${Math.round(Math.max(50, q[1] * u))}px">${b.texte}</p>`;
    },
    entrer(s, o) { const g = o.guide; if (g) o = Object.assign({}, o, g.id === 'recruter' ? { candidat: g.qui } : g.id === 'equiper' ? { filtre: 'equiper' } : g.id === 'equipe' ? { filtre: 'libres' } : null); if (o.candidat) etat().porte = o.candidat; if (o.filtre) { etat().filtre = o.filtre; etat().role = ''; etat().page = 0; } if (o.groupe) etat().groupe = o.groupe; vider(); if (missions().entrer && UI.section() === 'expeditions') missions().entrer(s, o); if (appel().entrer && UI.section() === 'appel') appel().entrer(s, o); if (UI.section() === 'quetes') UI.quetes.entrer(s, o); if (o.membre) UI.ouvrir('membre', { id: o.membre }); const vise = g && { envoyer: '[data-k=tableau]', rapport: '[data-k=rapports]' }[g.id]; if (vise) setTimeout(() => { const x = UI.app.querySelector('.k-panneau ' + vise); if (x) x.scrollIntoView({ block: 'start' }); }, 60); },
    toucher(id, ev, s) {
      if (UI.section() === 'expeditions') { if (missions().toucher) missions().toucher(id, ev, s); return; } if (UI.section() === 'appel') { if (appel().toucher) appel().toucher(id, ev, s); return; } if (!id || !G.fondee(s)) return; const e = etat();
      if (id.startsWith('membre:')) { const q = id.slice(7); if (e.bulle && e.bulle.cle === id && heure() - e.bulle.t < 3600) { e.bulle = null; UI.ouvrir('membre', { id: q, liste: choix(s).map((x) => x.id) }); return; } const st = statut(s, q), mot = st.e === 'repos' ? `Encore ${UI.duree(st.reste)}. S’il te plaît.` : Math.random() < 0.5 ? rec(q).dit : rec(q).merci; e.bulle = { cle: id, t: heure(), texte: `<b>${UI.nomRecrue(q)}</b> ${UI.txt(mot)}` }; partage().parle = q; UI.son('clic'); return; }
      if (id === 'candidat') { const c = candidats(s)[0]; if (c) { e.porte = c.id; e.bulle = { cle: id, t: heure(), texte: `<b>${UI.nomRecrue(c.id)}</b> ${UI.txt(rec(c.id).dit)}` }; } return; }
      if (DG.gestes.includes(id)) { G.geste(s, id); UI.son(id === 'enclume' ? 'frappe' : id === 'porte' ? 'pioche' : 'clic', { vol: 0.4 }); }
    },
    evenement(e, s) { if (/^guilde:/.test(e.type) || e.type === 'porter' || e.type === 'vente') vider(); if (missions().evenement) missions().evenement(e, s); },
    actions: Object.assign(actionsBlason(() => naissance().b), appel().actions, {
      nommer(d) { naissance().nom = d.valeur; }, 'de-nom'() { const n = naissance(), l = NOMS(); let x = n.nom; while (x === n.nom && l.length > 1) x = l[hasard(l.length)]; n.nom = x; const i = UI.app.querySelector('.gu-nom input'); if (i) i.value = x; },
      fonder(d, el) { const s = UI.s, n = naissance(); if (UI.tente(G.fonder(s, G.nomPropre(n.nom), n.b.slice()), el, 'q3')) { UI.vibre(40); vider(); etat().naissance = null; } },
      'renommer-guilde'() { UI.ouvrir('guilde-nom', { nom: UI.s.guilde.nom, b: UI.s.guilde.blason.slice() }); },
      choisir(d) { etat().porte = d.id; }, 'autre-don'(d) { const s = UI.s, c = candidats(s).find((x) => x.id === d.id); if (!c) return; const l = donnables(s, c), i = l.indexOf(donne(s, c)); etat().objets[c.id] = l[(i + 1) % l.length].id; },
      async recruter(d, el) {
        const s = UI.s, c = candidats(s).find((x) => x.id === d.id); if (!c) return; const o = c.prix && c.prix.t === 'piece' ? donne(s, c) : null;
        if (o && o.q >= 4 && !(await UI.demander({ titre: `La donner à ${UI.nomRecrue(c.id)} ?`, texte: `${UI.nomObjet(o)}, ${UI.txt(UI.genreQ(o))}. Tu pourras la reprendre un jour. Ça se verra.`, oui: 'Donner', non: 'Garder' }))) return;
        if (UI.tente(G.recruter(s, c.id, o ? o.id : undefined), el)) { etat().porte = null; vider(); }
      },
      econduire(d, el) { if (UI.tente(G.econduire(UI.s, d.id), el)) { UI.avis(`${UI.nomRecrue(d.id)} reviendra un autre jour.`, 'porte'); etat().porte = null; vider(); } },
      forger(d) { const plan = { slot: d.slot, famille: d.famille || undefined, t: +d.t }; UI.fermerTout(); UI.aller('forge', 'enclume', { plan }); },
      chercher(d) { const s = UI.s, i = +d.i; UI.fermerTout(); if (d.type === 'minerai' && J.acces(s).mine) UI.aller('mine', null, { t: i }); else if (d.type === 'minerai') UI.aller('forge', 'enclume'); else UI.aller('aventure', null, { zone: i }); },
      offrir(d, el) { const s = UI.s; if (UI.tente(G.equiper(s, d.id, +d.i, +d.o), el, 'equiper')) { vider(); KIT.etincelles(el); } },
      membre(d) { UI.ouvrir('membre', { id: d.id, liste: UI.section() === 'membres' ? choix(UI.s).map((x) => x.id) : null }); }, 'voir-envies'() { UI.aller('guilde', 'membres', { filtre: 'envies' }); },
      filtre(d) { const e = etat(); e.filtre = d.f; e.page = 0; }, role(d) { const e = etat(); e.role = e.role === d.r ? '' : d.r; e.page = 0; }, tri() { const e = etat(), k = Object.keys(TRIS); e.tri = k[(k.indexOf(e.tri) + 1) % k.length]; e.page = 0; }, cherche(d) { const e = etat(); e.cherche = d.valeur; e.page = 0; UI.rendre(); }, page(d) { etat().page += +d.pas; const p = UI.app.querySelector('.k-panneau'); if (p) p.scrollTop = 0; },
      'tout-mieux'(d, el) { const s = UI.s, av = G.liste(s).reduce((n, id) => n + G.force(s, id), 0), r = G.toutAuMieux(s); vider(); if (!r || !r.n) return; UI.son('equiper'); KIT.etincelles(el, { n: 20 }); const ap = G.liste(s).reduce((n, id) => n + G.force(s, id), 0); (r.change || []).forEach((id, i) => { etat().allumes[id] = heure() + 1200 + i * 90; }); UI.avis(`${pl(r.n, 'pièce')} mieux ${r.n > 1 ? 'placées' : 'placée'} : force <b>+${UI.n(Math.max(0, ap - av))}</b>`, 'force'); },
      groupe(d) { const e = etat(); e.groupe = e.groupe === d.id ? null : d.id; UI.son('onglet', { vol: 0.4 }); }, silhouette(d) { if (J.quetes.ouverte(UI.s, d.id)) return UI.actions.quete(d); if (d.etat === 'porte') { etat().porte = d.id; } UI.ouvrir('enigme', { id: d.id, etat: d.etat }); },
      'aux-rapports'() { UI.aller('guilde', 'expeditions', { lire: 1 }); }, 'aux-missions'() { UI.aller('guilde', 'expeditions'); },
    }),
  });
  UI.feuille('guilde-nom', {
    titre: 'La guilde', cls: 'gu-feuille',
    rendre(s, p) { return `${UI.enTete('La guilde')}<div class="gu-fonder"><div class="gu-nom"><label class="k-champ"><span>Son nom</span><input type="text" maxlength="24" autocomplete="off" spellcheck="false" enterkeyhint="done" data-saisie="n" value="${UI.esc(p.nom)}"></label></div>${choixBlason(p.b)}</div>`; },
    pied(s, p) { return UI.btn('Garder', { act: 'garder-nom', cls: 'k-btn--chaud', off: !G.nomPropre(p.nom) }); },
    actions: Object.assign(actionsBlason(() => haute().b), {
      n(d) { haute().nom = d.valeur; },
      'garder-nom'(d, el) { const p = haute(); if (UI.tente(G.renommer(UI.s, G.nomPropre(p.nom), p.b), el, 'reussite')) UI.fermer(); },
    }),
  });
  /* qui se bat à côté d'Ilan : depuis l'Aventure, sans quitter la chasse */
  UI.feuille('compagnons', {
    titre: 'Avec Ilan', cls: 'gu-feuille',
    rendre(s, p) {
      const max = J.equipe.max(s), l = garde('compagnons' + s.equipe.join() + G.nb(s), 1500, () => G.liste(s).filter((id) => statut(s, id).e !== 'voyage').map((id) => ({ id, a: G.bataille(s, id).atk })).sort((x, y) => y.a - x.a)), vus = l.filter((x) => s.equipe.includes(x.id)).concat(l.filter((x) => !s.equipe.includes(x.id)).slice(0, p.tous ? 60 : 8));
      return `${UI.enTete('Avec Ilan')}<p class="gu-note">${UI.ico('duel', 24)}<span>${s.equipe.length}${NB}/${NB}${max}. Ils frappent avec leur propre arme, et font ce qu’ils savent faire.</span></p><div class="gu-choix">${vus.map((x) => { const q = G.personne(s, x.id), on = s.equipe.includes(x.id); return `<button class="gu-piece gu-compagnon" data-act="avec" data-id="${x.id}" data-k="${x.id}" aria-pressed="${on}">${UI.recrue(x.id, 64, { s, niv: G.niveauMembre(s, x.id) })}<span><b>${UI.txt(q.nom)}</b><small>${UI.ico('role-' + q.role, 16)} ${UI.txt(q.texte)}</small></span><span class="k-ecart">${UI.ico('atk', 16)}${UI.n(Math.round(x.a))}</span></button>`; }).join('')}${!p.tous && l.length > vus.length ? '<button class="gu-lien gu-lien--l" data-act="tous">Voir tout le monde</button>' : ''}</div>`;
    },
    actions: { avec(d, el) { if (UI.tente(J.equipe.basculer(UI.s, d.id), el, 'equiper')) vider(); }, tous() { haute().tous = 1; } },
  });
  // les actions des écrans marchent aussi depuis une feuille ouverte ailleurs (une envie, une fiche)
  for (const k of ['forger', 'chercher', 'offrir']) for (const f of ['membre', 'membre-piece']) { const a = UI.feuilles[f].actions; if (!a[k]) a[k] = (d, el) => UI.ecrans.guilde.actions[k](d, el); }
  UI.actions['donner-a'] = async (d, el) => { // depuis la fiche d'une pièce
    const s = UI.s, o = J.objet(s, +d.o); if (!o) return; if ((o.q >= 4 || o.nom) && !(await UI.demander({ titre: `La donner à ${UI.nomRecrue(d.id)} ?`, texte: `${UI.nomObjet(o)}, ${UI.txt(UI.genreQ(o))}. Tu pourras la reprendre quand tu voudras.`, oui: 'Donner', non: 'Garder' }))) return;
    if (UI.tente(G.equiper(s, d.id, +d.i, o.id), el, 'equiper')) { vider(); UI.fermer(); UI.ouvrir('membre', { id: d.id }); }
  };
  UI.actions.membre = UI.actions.membre || ((d) => UI.ouvrir('membre', { id: d.id }));

  // ================================================================== les nouvelles de la guilde, où que l'on soit
  UI.ecouter((e, s) => {
    if (e.type === 'guilde:recrue' && e.via === 'appel') vider(); // l'Appel a montré ses cartes lui-même
    else if (e.type === 'guilde:recrue') { if (e.id === etat().direct) { etat().direct = null; UI.arrivee(e.id, e.via); } else if (e.via !== 'client') UI.moment(() => UI.arrivee(e.id, e.via)); else UI.noter({ p: 6, msg: 'Un nom de plus.', petit: 'membre', img: root.Recrues ? root.Recrues.img(e.id, 112, { s }) : '', nom: rec(e.id).nom, sous: rec(e.id).dit }); }
    else if (e.type === 'guilde:niveau') UI.noter({ p: 7, msg: 'La guilde grandit.', petit: 'nav-guilde', img: blason(s.guilde.blason, 96), nom: `Niveau ${e.niv}`, sous: DG.niveaux[e.niv - 1].gain, val: `<small>Force</small>+2${NB}%` });
    else if (e.type === 'guilde:etoile') UI.noter({ p: 6, msg: 'Une envie exaucée.', petit: 'etoile', img: root.Recrues ? root.Recrues.img(e.id, 112, { s }) : '', nom: rec(e.id).nom, sous: rec(e.id).merci, val: UI.rang(e.et, 3), lignes: [['etoile', 'Étoiles', UI.rang(e.et, 3)], ['force', 'Force', UI.n(G.force(s, e.id))]].concat(e.trait ? [['membre', 'Nouveau trait', UI.txt(DG.traits[e.trait].nom)]] : []) });
    else if (e.type === 'guilde:groupe') { const g = D.groupes.find((x) => x.id === e.id); if (g) UI.noter({ p: 7, msg: e.palier > 1 ? 'Un groupe au complet.' : 'La moitié d’un groupe.', petit: 'registre', nom: g.nom, sous: e.palier > 1 ? 'Ils sont tous là. Le bruit est considérable.' : 'Ils se connaissaient déjà. Ils ne l’avaient pas dit.', val: `+${Math.round(DG.groupe.force[e.palier] * 100)}${NB}%`, lignes: [['force', 'Leur force', `+${Math.round(DG.groupe.force[e.palier] * 100)}${NB}%`], ['eclats', 'Éclats', '+' + UI.n(DG.groupe.eclats[e.palier])]] }); }
    else if (e.type === 'guilde:registre') UI.noter({ p: 8, msg: 'L’enclume noire se remplit.', petit: 'registre', nom: G.rang(s).nom || 'Le Registre', sous: `${UI.n(e.n)} noms gravés, et toujours la même enclume.` });
    else if (e.type === 'guilde:siege') UI.noter({ p: 9, msg: 'Un siège gagné.', petit: 'mission-siege', img: blason(s.guilde.blason, 96), nom: J.zone(e.z).nom, sous: 'Ta bannière y flotte. Elle est un peu de travers.', val: `+10${NB}%`, lignes: [['composant-' + Math.min(6, e.z), 'Matières de ce coin', `+10${NB}%`]] });
    else if (e.type === 'guilde:candidat' && e.via === 'voie') UI.avis(`<b>${UI.nomRecrue(e.id)}</b> est à la porte. ${elle(e.id) ? 'Elle est venue' : 'Il est venu'} tout exprès.`, 'porte');
    else if (e.type === 'guilde:envie') UI.avis(`<b>${UI.nomRecrue(e.id)}</b> rêve d’une pièce.`, 'envie');
    else if (e.type === 'guilde:retour' && UI.etat.lieu !== 'guilde') UI.avis('Une équipe est rentrée. Elle a des choses à raconter.', 'route');
  });
})(typeof window !== 'undefined' ? window : globalThis);
