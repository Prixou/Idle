/* La Forge, accueil du jeu : l'enclume (choisir quoi forger), l'atelier des apprentis, l'Œuvre d'Orvane.
   Feuilles : catalyseur, consigne, renaitre. Le geste de forge lui-même est dans mode-frappe.js. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, R = D.regles, F = J.forge, NB = '\u00a0';
  const A = J.atelier, L = J.lignee, T = D.textes, Q = D.qualites;

  // ================================================================== ce que l'écran retient
  const E = () => UI.etat.forge || (UI.etat.forge = { plan: null, commande: null, q: 1, lot: 1, noeud: null, repere: null, brise: null });
  const memo = {}; // ce qui coûte un peu : gardé une demi-seconde, ou jusqu'à ce que la clé change
  const garde = (nom, cle, f) => { const m = memo[nom], t = performance.now(); if (m && m.cle === cle && t - m.t < 500) return m.v; const v = f(); memo[nom] = { cle, t, v }; return v; };
  const cleS = (s) => D.ordre.map((k) => { const o = J.objet(s, s.porte[k]); return o ? o.id + '+' + o.plus : '-'; }).join() + s.classe + J.niveau(s) + s.vie;

  // ================================================================== petits mots
  const bas = (t) => t.charAt(0).toLowerCase() + t.slice(1);
  const nomBoss = (z) => { const b = D.boss[J.zone(z).boss]; return b ? b.nom.replace(/^(Le|La|Les) /, (m) => m.toLowerCase()) : 'le gardien'; };
  const ferme = (s, t) => t > s.chasse.zoneMax;                                                    // le métal est derrière un boss
  const familles = (s) => D.ordreFamilles.filter((f) => s.familles[f]);
  const slots = (s) => D.ordre.filter((k) => { for (let t = 0; t <= s.chasse.zoneMax; t++) if (s.plans[k + t]) return true; return false; });
  const forme = (p) => (p.slot === 'arme' ? p.famille : p.slot);
  const nu = (s) => !s.forges && !(s.enclume && s.enclume.phase !== 'fini');                       // avant la toute première pièce
  const dagueLibre = (s) => (!s.histoire.faits.depart && !s.porte.arme ? s.objets.find((o) => o.slot === 'arme') : null); // forgée, pas encore en main

  /* le plan choisi, toujours possible à montrer */
  function plan(s) {
    const e = E(); let p = e.plan;
    if (!p) { const g = J.dette.reste(s) && !enCours(s) && UI.guide(), d = (g && g.plan) || s.dernierPlan || { slot: 'arme', famille: 'lame', t: 0 }; let t = Math.min(d.t, s.chasse.zoneMax); while (t > 0 && !s.plans[d.slot + t]) t--; p = e.plan = { slot: d.slot, famille: d.famille, t, cat: null, ardent: false }; }
    if (p.slot === 'arme' && !s.familles[p.famille]) p.famille = familles(s)[0] || 'lame'; if (p.cat === undefined) p.cat = null;
    if (p.cat != null && (!s.classe || !D.runes[D.catalyseurs[p.cat]].sur.includes(p.slot))) p.cat = null; if (p.ardent && s.ardents < 1) p.ardent = false;
    return p;
  }
  const maCommande = (s) => { const c = E().commande; if (c == null) return null; const id = typeof c === 'object' ? c.id : +c; return s.commandes.find((x) => x.id === id) || null; };
  const enCours = (s) => (s.enclume && s.enclume.phase !== 'fini' ? s.enclume : null);

  // ================================================================== choisir une pièce : le râtelier et les lingots (aussi dans la consigne)
  function ratelier(s, p, act) {
    const l = []; for (const k of slots(s)) if (k === 'arme') for (const f of familles(s)) l.push({ slot: k, famille: f }); else l.push({ slot: k }); if (l.length < 2) return '';
    const large = l.length < 5;
    return `<div class="fo-ratelier${large ? ' is-large' : ''}" role="group" aria-label="Pièce à forger">${l.map((x) => { const nom = x.famille ? D.familles[x.famille].nom : D.emplacements[x.slot].nom; return `<button class="k-option" data-k="${forme(x)}" data-act="${act}" data-slot="${x.slot}"${x.famille ? ` data-famille="${x.famille}"` : ''} aria-pressed="${forme(x) === forme(p)}" aria-label="${nom}">${UI.icoPlan({ slot: x.slot, famille: x.famille, t: p.t }, 48)}${large ? `<span>${nom}</span>` : ''}</button>`; }).join('')}</div>`;
  }
  function lingots(s, p, act, futur) {
    const n = s.chasse.zoneMax + 1 + (futur ? 1 : 0); if (n < 2) return ''; const tout = n <= 4, debutL = n > 7 && !E().tous && p.t > n - 7 ? n - 6 : 0, col = debutL || n <= 7 ? 0 : 6, l = [], w = []; // au Puits, les vieux métaux se rangent derrière un bouton
    if (debutL) { l.push(`<button class="k-metal fo-tous" data-k="tous" data-act="tous" aria-label="Voir les ${debutL} premiers métaux">${UI.ico('gauche', 24)}</button>`); w.push('1fr'); }
    for (let t = debutL; t < n; t++) {
      w.push(t === p.t && !tout ? '2.4fr' : '1fr');
      const m = J.metal(t), clos = ferme(s, t), su = !clos && s.plans[p.slot + t], choisi = p.t === t;
      l.push(`<button class="k-metal k-metal--${D.metaux[Math.min(t, 9)].id}${clos ? ' is-clos' : su ? '' : ' is-inconnu'}" data-k="m${t}" data-act="${act}" data-t="${t}" aria-pressed="${choisi}" aria-label="${UI.txt(m.nom)}${clos ? ', fermé' : ''}">${clos ? UI.ico('cadenas', 24) : ''}${tout || (choisi && !col) ? `<span>${UI.txt(m.nom)}</span>` : clos ? '' : UI.ico('minerai-' + Math.min(t, 9), 24)}</button>`);
    }
    return `<div class="fo-metaux" role="group" aria-label="Métal" style="grid-template-columns:${col ? `repeat(${col},minmax(0,1fr))` : w.map((x) => `minmax(0,${x})`).join(' ')}">${l.join('')}</div>`;
  }

  // ================================================================== ENCLUME
  /* --- tout au début : du cuivre par terre, un doigt, six logements à remplir */
  function debut(s) {
    const b = F.cout('arme', 0).minerai, a = Math.min(b, Math.floor(J.lire(s.minerai, 0))), plein = a >= b, n = E().coups || 0;
    return `<section class="k-plaque k-plaque--rivets fo-debut is-haut">
      ${plein ? `<div class="fo-tas is-plein" data-k="plein"><span class="k-rayons"></span>${UI.icoPlan({ slot: 'arme', famille: 'lame', t: 0 }, 96)}</div>` : `<button class="fo-tas" data-k="tas" data-tenir="piocher" data-i="0" data-muet aria-label="Ramasser du cuivre"><span class="fo-bond" data-k="b${n % 2}">${UI.ico('minerai-0', 64)}${UI.ico('minerai-0', 96)}${UI.ico('minerai-0', 64)}</span></button>`}
      <div class="fo-debut__txt"><ol class="fo-logements" aria-label="${a} cuivres sur ${b}">${Array.from({ length: b }, (_, i) => `<li data-k="${i < a ? 'p' : 'v'}${i}" class="${i < a ? 'is-plein' : ''}">${i < a ? UI.ico('minerai-0', 32) : ''}</li>`).join('')}</ol>
      <p>${plein ? 'Six morceaux. Le compte est bon.' : UI.texte('aide.cuivre')}</p></div></section>`;
  }

  /* --- ce qui attend */
  function cartes(s) {
    let h = ''; const c = maCommande(s);
    if (c) { const cl = D.clients[c.client], r = c.rune && D.runes[c.rune]; h += `<div class="k-papier fo-carte" data-k="cmd${c.id}">${UI.visage(c.client, 'neutre', 48)}<div><b>Pour ${UI.txt(cl.court)}</b><p>${UI.nomPlan(c)}, <span class="fo-q">${UI.txt(Q[c.q].nom)}${c.q < 5 ? ' ou mieux' : ''}</span>${r ? ` · rune ${UI.txt(r.nom)}` : ''}</p></div><button class="k-btn k-btn--nu" data-act="oublier" aria-label="Oublier la commande">${UI.ico('fermer', 24)}</button></div>`; }
    const v = s.visite && s.visite.file[0], tv = v && T.visites && T.visites[v];
    if (tv) h += `<button class="k-papier fo-carte" data-k="v${v}" data-act="visite">${UI.visiteur(v)}<div><b>${UI.txt(tv.nom)}</b><p>On frappe à la porte.</p></div>${UI.ico('droite', 24)}</button>`;
    s.exceptions.forEach((x, i) => { h += `<button class="k-plaque k-plaque--tole fo-carte fo-exception${E().repere === 'exception' ? ' is-repere' : ''}" data-k="x${i}${forme(x)}${x.t}" data-act="exception" data-i="${i}"><span class="k-case" data-r="2">${UI.icoPlan(x, 48)}</span><div><b class="r-2">${UI.nomPlan(x)}</b><p>Un apprenti n’ose pas la finir.</p></div><span class="fo-appel">Finir${UI.ico('marteau', 24)}</span></button>`; });
    return h;
  }

  /* --- la dette : trois scellés de cire */
  const SCELLES = [['etabli', 'Renfort'], ['comptoir', 'Clients'], ['atelier', 'Mine']];
  function dette(s) {
    const e = E(), reste = J.dette.reste(s), frais = e.brise && performance.now() - e.brise.t < 1600 ? e.brise.k : null; if (!reste && !frais) return '';
    return `<section class="k-papier fo-dette${e.repere === 'scelle' ? ' is-repere' : ''}" data-k="dette"><header><b>${reste ? 'La dette' : 'Dette éteinte'}</b><span>${reste ? `reste ${UI.n(reste)} or` : 'Gaspard en perd ses mots'}</span></header><div class="fo-scelles">${SCELLES.map(([k, nom]) => {
      const paye = s.dette[k], prix = R.dette[k], pret = !paye && s.or >= prix;
      return paye ? `<div class="fo-scelle is-paye${frais === k ? ' is-neuf' : ''}" data-k="p${k}"><span class="fo-cire"><span class="k-cachet is-brise${frais === k ? ' is-frais' : ''}"></span>${frais === k ? `<span class="fo-eclats">${'<i></i>'.repeat(12)}</span>` : ''}</span><span><b>Payé</b><small>${nom}</small></span></div>`
        : `<button class="fo-scelle${pret ? ' is-pret' : ''}" data-k="s${k}" data-act="sceau" data-id="${k}" data-muet${pret ? '' : ' aria-disabled="true"'} aria-label="Scellé ${nom}, ${prix} or"><span class="fo-cire"><span class="k-cachet"></span></span><span><b>${UI.ico('or', 16)}${prix}</b><small>${nom}</small></span>${pret ? '' : `<i class="fo-part" style="--v:${Math.min(1, s.or / prix).toFixed(2)}"></i>`}</button>`;
    }).join('')}</div></section>`;
  }

  /* --- la fiche du plan : ce que c'est, ce qu'on en sait, ce que ça vaudrait */
  function fiche(s, p) {
    const e = E(), clos = ferme(s, p.t), su = !clos && F.connu(s, p.slot, p.famille, p.t), nom = UI.nomPlan(p), cle = J.cle(p.slot, p.famille, p.t), et = J.etoiles(s, cle), n = s.maitrise[cle] || 0, a = et ? R.maitrise[et - 1] : 0, b = R.maitrise[et];
    const q = s.classe ? Math.max(1, e.q) : 1, r = garde('essai', cle + q + cleS(s), () => F.essai(s, p, q)), st = D.emplacements[p.slot].stat, an = J.objet(s, s.porte[p.slot]), vaut = J.stat(s, Object.assign({}, r.objet, { plus: r.apercu.plus })), ec = Math.round(vaut - (an ? J.stat(s, an) : 0)); // comme sur sa fiche : renfort transmis compris
    return `<div class="fo-fiche" data-k="${cle}"><span class="k-case fo-piece${su ? '' : ' is-ombre'}" data-r="${su ? q : 0}">${UI.icoPlan(p, 64)}${su ? '' : `<span class="fo-verrou">${UI.ico(clos ? 'cadenas' : 'parchemin', 24)}</span>`}</span><div>
      <h2 class="${nom.length > 17 ? 'k-nombre' : 'k-titre'}">${nom}</h2>
      <p class="fo-valeur"><span class="r-${q}">${UI.txt(Q[q].nom)}</span>${UI.ico(st, 24)}<b class="k-nombre">${UI.n(vaut)}</b>${ec ? UI.ecart(ec) : '<small>comme la tienne</small>'}</p>
      ${su ? `<p class="fo-maitrise" aria-label="Maîtrise, ${et} étoiles">${UI.rang(et, R.maitrise.length)}${b ? `${UI.jauge((n - a) / (b - a), 'k-jauge--s k-jauge--etoile')}<small>${UI.n(n)}/${UI.n(b)}</small>` : '<small class="t-or">Par cœur</small>'}</p>` : ''}</div></div>`;
  }

  /* --- l'échelle des qualités : toucher une gemme montre ce que vaudrait la pièce à ce cran */
  function echelle(s, p) {
    const c = F.echelle(s, p, 0.85), e = E(), vu = s.classe ? Math.max(1, e.q) : 1, der = s.classe ? 5 : 1;
    return `<ol class="k-echelle fo-echelle" data-k="echelle" aria-label="Chance de passer chaque qualité">${Q.map((x, i) => { const clos = i > der; return `<li class="q-${i}${clos ? ' is-fermee' : ''}${i === vu && s.classe ? ' is-vue' : ''}">${clos ? `<span class="fo-cad">${UI.ico('cadenas', 16)}</span>` : i && s.classe ? `<button data-act="cran" data-q="${i}" aria-pressed="${i === vu}" aria-label="Voir en ${UI.txt(x.nom)}"></button>` : ''}${i < 5 ? `<b class="${i + 1 > der ? '' : 'r-' + (i + 1)}">${i + 1 > der ? '' : UI.pct(c[i], c[i] < 0.1 ? 1 : 0)}</b>` : ''}</li>`; }).join('')}</ol>`;
  }

  /* --- le fer à cheval. Avant l'Éveil : une fêlure, et personne n'explique */
  const FELURE = (() => { let x = 0, y = 10, d = 'M0 10', g = 7; const h = () => (g = (g * 73 + 41) % 101) / 101; while (x < 360) { const w = 2 * (1 + Math.floor(h() * 5)), v = 2 * (Math.floor(h() * 7) - 3); x += w; y = Math.max(2, Math.min(18, y + v)); d += `H${x}V${y}`; if (h() > 0.8) d += `m0 0V${Math.max(0, y - 6)}M${x} ${y}`; } return d; })();
  function guigne(s) {
    if (!s.classe) return J.lire(s.chasse.boss, 1) > 0 ? `<div class="fo-guigne is-muette" data-k="fer" aria-hidden="true">${UI.ico('guigne', 32)}<span class="fo-felure"><span style="width:${Math.round(Math.max(8, s.guigne))}%"><svg width="360" height="20" viewBox="0 0 360 20" shape-rendering="crispEdges"><path d="${FELURE}" stroke="#050408" stroke-width="4" fill="none"/><path d="${FELURE}" stroke="#f56a1c" stroke-width="2" fill="none"/></svg></span></span></div>` : '';
    return `<div class="fo-guigne" data-k="fer" role="img" aria-label="Guigne ${Math.round(s.guigne)} sur 100, ${s.coups} coups du sort sur ${R.coupsMax}">${UI.ico('guigne', 32)}<span>Guigne</span>${UI.jauge(s.guigne / R.guigne.max, 'k-jauge--etoile', `${Math.round(s.guigne)}`)}<span class="fo-coups">${Array.from({ length: R.coupsMax }, (_, i) => `<i class="${i < s.coups ? 'is-la' : ''}">${UI.ico('coupdusort', 24)}</i>`).join('')}</span></div>`;
  }

  function enclume(s) {
    if (nu(s)) return debut(s); const p = plan(s), d = dagueLibre(s);
    if (d) return `<section class="k-plaque k-plaque--rivets fo-debut">${UI.vitrine(d, 96)}<div class="fo-debut__txt"><h2 class="k-titre">${UI.nomObjet(d)}</h2><p>Ta première pièce. Elle ne servira à rien posée là.</p></div></section>${dette(s)}`;
    const ai = !court() && aideDe(s); return `${ai ? UI.aide(ai) : ''}${cartes(s)}${dette(s)}<section class="k-plaque fo-plan${E().repere === 'forger' ? ' is-repere' : ''}" data-k="plan">${ratelier(s, p, 'piece')}${lingots(s, p, 'metal', J.dette.reste(s) === 0)}${fiche(s, p)}${s.forges >= 3 && !ferme(s, p.t) && s.plans[p.slot + p.t] ? echelle(s, p) : ''}${guigne(s)}</section>`;
  }
  const court = () => root.innerHeight < 700; // écran court : le conseil se pose sur la scène, et la fiche de la pièce reste sous les yeux
  /* le conseil du moment : un seul à la fois, et jamais avant qu'il serve */
  function aideDe(s) {
    const vu = (id) => UI.reglages.vus['aide-' + id];
    if (s.exceptions.length && !vu('exception')) return 'exception'; if (s.or >= R.dette.etabli && J.dette.reste(s) === 500 && !vu('scelle')) return 'scelle';
    if (s.classe && s.coups > 0 && !vu('sort')) return 'sort'; if (s.classe && s.ardents >= 1 && !vu('ardent')) return 'ardent'; if (s.classe && F.peutSerie(s, plan(s)) && !vu('serie')) return 'serie'; return null;
  }

  // ------------------------------------------------------------------ le quai : le coût, puis FORGER
  const BRAISES = Array.from({ length: 9 }, (_, i) => `<i style="--x:${(i * 37 + 9) % 97}%;--d:${2 + (i % 4) * 0.7}s;--r:-${(i * 0.9).toFixed(1)}s;--h:80px;--c:${['#ffcd55', '#ff9c2e', '#f56a1c'][i % 3]}"></i>`).join('');
  const braises = `<div class="k-braises fo-braises" data-k="braises">${BRAISES}</div>`;
  /* combien de pièces la réserve permet */
  const permis = (s, p) => { const c = F.cout(p.slot, p.t); let n = Math.floor(J.lire(s.minerai, p.t) / c.minerai); if (c.composants) n = Math.min(n, Math.floor(J.lire(s.composants, p.t - 1) / c.composants)); if (c.noyaux) n = Math.min(n, Math.floor(J.lire(s.noyaux, p.t - 1) / c.noyaux)); return Math.min(n, R.sac - s.objets.length); };
  function cout(s, p, n) {
    const c = F.cout(p.slot, p.t), l = [], cat = n === 1 && p.cat != null ? p.cat : null, i = p.t - 1, y = (type, z, a, b, o) => l.push(UI.besoin(type, z, Math.floor(a), b, a >= b ? {} : o));
    y('minerai', p.t, J.lire(s.minerai, p.t), c.minerai * n, { tenir: 'piocher', manque: 'Pioche', d: { muet: '' } });
    if (c.composants) y('composants', i, J.lire(s.composants, i), c.composants * n + (cat === i ? D.catalyseurCout : 0), { act: 'chercher', manque: 'À la chasse' });
    if (c.noyaux) y('noyaux', i, J.lire(s.noyaux, i), c.noyaux * n, { act: 'chercher', manque: 'Chez le boss' });
    if (cat != null && !(c.composants && cat === i)) y('composants', cat, J.lire(s.composants, cat), D.catalyseurCout, { act: 'chercher', manque: 'À la chasse' });
    return `<ul class="k-besoins fo-cout${l.length > 3 ? ' is-serre' : ''}" data-k="cout" aria-label="Coût">${l.join('')}</ul>`;
  }
  const chaud = (texte, act, o = {}) => UI.btn(texte, Object.assign({ act, cls: 'k-btn--chaud k-btn--forge k-suite' }, o, { d: Object.assign({ muet: '' }, o.d) }));
  function quaiEnclume(s) {
    const x = enCours(s); if (x) return `${braises}<p class="fo-raison" data-k="r">${UI.icoPlan(x, 32)}<span>${UI.nomPlan(x)} attend sur l’enclume.</span></p><div class="k-ligne" data-k="l">${chaud('REPRENDRE', 'reprendre')}</div>`;
    if (nu(s)) return J.lire(s.minerai, 0) >= F.cout('arme', 0).minerai ? `${braises}<div class="k-ligne" data-k="l">${chaud('FORGER', 'forger')}</div>` : '';
    const d = dagueLibre(s); if (d) return `${braises}<div class="k-ligne" data-k="l">${chaud('PRENDRE EN MAIN', 'porter', { d: { id: d.id }, cls: 'k-btn--chaud k-btn--forge k-suite fo-long' })}</div>`;
    const p = plan(s);
    if (ferme(s, p.t)) return `<p class="fo-raison" data-k="r">${UI.ico('cadenas', 24)}<span>${UI.maj(nomBoss(p.t - 1))} barre le chemin.</span></p><div class="k-ligne" data-k="l">${UI.btn('Aller le voir', { act: 'chasser', d: { z: p.t - 1 }, cls: 'k-btn--large', ico: 'nav-aventure' })}</div>`;
    if (!F.connu(s, p.slot, p.famille, p.t)) return `<p class="fo-raison" data-k="r">${UI.ico('parchemin', 24)}<span>${UI.texte('raisons.plan')}</span></p><div class="k-ligne" data-k="l">${UI.btn('Chercher le plan', { act: 'chasser', d: { z: p.t }, cls: 'k-btn--large', ico: 'nav-aventure' })}</div>`;
    const e = E(), serie = F.peutSerie(s, p); if (!serie) e.lot = 1; const lot = e.lot, plein = s.objets.length >= R.sac, max = permis(s, p), n = lot > 1 ? Math.max(1, Math.min(lot, max)) : 1, off = plein || F.manque(s, lot > 1 ? { slot: p.slot, famille: p.famille, t: p.t, cat: null } : p).length > 0;
    const c = s.classe, m = c ? J.ardents.max(s) : 0;
    const ml = off && !plein ? F.manque(s, lot > 1 ? { slot: p.slot, famille: p.famille, t: p.t, cat: null } : p) : [], pioche = ml.length === 1 && ml[0].type === 'minerai', seul = pioche && F.cout(p.slot, p.t).composants + F.cout(p.slot, p.t).noyaux === 0 && p.cat == null; // il ne manque que du minerai : le grand bouton devient la pioche
    return `${off ? '' : braises}${plein ? `<p class="fo-raison" data-k="r">${UI.ico('sac', 24)}<span>${UI.texte('raisons.sac')}</span>${UI.btn('Trier', { act: 'trier', cls: 'k-btn--petit' })}</p>` : seul ? '' : cout(s, p, off ? lot : n)}<div class="k-ligne fo-frappe" data-k="l">
      ${c ? `<button class="k-socle fo-socle${p.cat != null ? ' is-choisi' : ''}" data-k="cat" data-act="catalyseur"${lot > 1 ? ' disabled' : ''} aria-label="Catalyseur : ${p.cat != null ? 'rune ' + UI.txt(D.runes[D.catalyseurs[p.cat]].nom) : 'aucun'}">${UI.ico(p.cat != null ? 'rune-' + D.catalyseurs[p.cat] : 'catalyseur', 32)}<span>Rune</span></button>
      <button class="k-socle fo-socle${p.ardent ? ' is-allume' : ''}" data-k="ard" data-act="ardent" role="switch" aria-checked="${!!p.ardent}"${s.ardents < 1 || lot > 1 ? ' disabled' : ''} aria-label="Lingot ardent, ${s.ardents} sur ${m}">${UI.ico(s.ardents ? 'ardent-' + Math.min(p.t, 9) : 'ardents', 32)}${s.ardents ? `<em>${s.ardents}</em>` : ''}<span>${s.ardents ? 'Ardent' : UI.duree(J.ardents.delai(s) - s.ardentT)}</span></button>` : ''}
      ${pioche ? UI.btn('PIOCHER', { tenir: 'piocher', d: { i: p.t, muet: '', k: 'pio' }, ico: 'minerai-' + Math.min(p.t, 9), icoT: 32, cls: 'k-btn--forge k-suite fo-pioche', sous: seul ? `${UI.n(Math.floor(ml[0].a))} sur ${UI.n(ml[0].besoin)} : garde le doigt` : 'garde le doigt' }) : UI.btn(lot > 1 ? `SÉRIE${NB}×${off ? lot : n}` : 'FORGER', { act: 'forger', d: { muet: '' }, off, cls: `k-btn--chaud k-btn--forge k-suite${lot > 1 ? ' fo-long' : ''}` })}
      ${serie ? `<button class="k-btn k-btn--pile fo-lot" data-k="lot" data-act="lot" aria-label="Forger en série : ${lot} à la fois"><span>×${lot}<small>Série</small></span></button>` : ''}</div>`;
  }

  // ================================================================== ATELIER
  const consigne = (s, b) => (b.poste !== undefined ? UI.txt(J.zone(b.poste).nom) : b.plan && b.plan.slot ? 'Plan imposé' : 'Au mieux');
  function atelier(s) {
    const plan = A.repartir(s), rev = A.revenu(s), repere = E().repere, sec = Math.max(0, s.vogue || 0);
    const lignes = s.etablis.map((b, i) => {
      const x = plan.find((y) => y.i === i), c = A.cout(s, i), off = s.or < c, faim = x && x.f < 0.98, vite = x && x.d < 0.7;
      return `<div class="fo-etabli${repere === 'ameliorer' && E().i === i ? ' is-repere' : ''}" data-k="e${i}"><button class="k-case fo-tache" data-act="consigne" data-i="${i}" data-r="${b.poste !== undefined ? 1 : 0}" aria-label="Consigne de l’établi ${i + 1}">${x ? UI.icoPlan(x.p, 48) : UI.ico('minerai-0', 48)}<span class="fo-niv">${b.niv}</span></button>
        <div><b>${x ? UI.nomPlan(x.p) : 'Il attend du minerai'}</b>${UI.jauge(x ? (vite ? 1 : b.av % 1) : 0, `k-jauge--s${vite ? ' is-vite' : ''}`)}<small class="${faim ? 't-rouge' : ''}">${faim ? `Manque ${UI.txt(J.metal(x.p.t).de)}` : consigne(s, b)}</small></div>
        <b class="fo-gain">${x ? (x.poste === undefined ? `+${UI.dec(x.g) === '0' || x.g < 10 ? UI.dec(x.g) : UI.n(x.g)}<small>or/s</small>` : `${x.d < 1 ? UI.dec(1 / x.d) : UI.dec(60 / x.d)}<small>${x.d < 1 ? 'par s' : 'par min'}</small>`) : ''}</b>
        ${UI.btn(`${UI.ico('hausse', 16)}`, { tenir: 'ameliorer', d: { i, muet: '' }, off, cls: 'fo-plus', sous: UI.n(c), aria: `Améliorer l’établi ${i + 1}, ${UI.n(c)} or` })}</div>`;
    }).join('');
    return `${UI.aide(s.vie > 1 || !J.acces(s).postes ? 'atelier' : UI.reglages.vus['aide-atelier'] ? 'poste' : 'atelier')}<section class="k-plaque k-plaque--clous fo-revenu" data-k="rev">${UI.ico('or', 48)}<div><b class="k-grand">${rev < 10 ? UI.dec(rev) : UI.n(rev)}</b><span>or par seconde</span></div>${sec ? `<span class="fo-vogue">${UI.ico('renom', 24)}<span>En vogue<small>×${UI.dec(R.commandes.vogueMult)} · ${UI.duree(sec)}</small></span></span>` : ''}</section>
      <section class="k-plaque fo-etablis" data-k="et">${lignes || UI.vide('marteau', 'Pas encore d’établi.')}${s.etablis.length >= A.max(s) ? `<p class="k-petit fo-mot" data-k="max">${s.chasse.zoneMax < 3 ? 'Un boss de plus, un établi de plus.' : 'La forge est pleine. Même le chat le dit.'}</p>` : ''}</section>${postes(s, plan)}`;
  }
  function postes(s, plan) {
    if (!J.acces(s).postes) return ''; let h = '';
    for (let z = s.chasse.zoneMax - 1; z >= 0; z--) {
      const tenu = J.combat.tenue(s, z), a = J.lire(s.avantPostes, z), b = J.combat.besoinPoste(z), i = s.etablis.findIndex((x) => x.poste === z), zo = J.zone(z); if (tenu && s.chasse.zoneMax > 6 && z < s.chasse.zoneMax - 6) continue;
      h += `<div class="fo-poste${tenu ? ' is-tenu' : ''}" data-k="z${z}">${UI.ico('zone-' + (zo.id || 'puits'), 32)}<div><b>${UI.txt(zo.nom)}</b>${tenu ? '<small class="t-vert">Tenu : +10 % de composants</small>' : UI.jauge(a / b, 'k-jauge--s') + `<small>${UI.n(a)}/${UI.n(b)} pièces ${UI.txt(J.metal(z).de)}</small>`}</div>${tenu ? UI.ico('coche', 32) : UI.btn(i >= 0 ? 'Rappeler' : 'Équiper', { act: 'poste', d: { z }, cls: 'k-btn--petit' })}</div>`;
    }
    return h ? `<section class="k-plaque k-plaque--tole fo-postes" data-k="postes"><h2 class="k-nombre">Avant-postes</h2>${h}</section>` : '';
  }
  function quaiAtelier(s) {
    if (s.etablis.length >= A.max(s)) return ''; const c = s.etablis.length ? A.coutEtabli(s) : 0, off = s.or < c;
    return `${off ? `<p class="fo-raison" data-k="r">${UI.ico('or', 24)}<span>${UI.raison({ raison: 'or', manque: c - s.or })}</span></p>` : braises}<div class="k-ligne" data-k="l">${UI.btn('Ouvrir un établi', { act: 'ouvrirEtabli', off, d: { muet: '' }, cls: 'k-btn--chaud k-suite', sous: c ? `${UI.n(c)} or` : '' })}</div>`;
  }

  // ================================================================== ORVANE
  /* l'arbre des braises : une constellation accrochée à l'Œuvre. x, y au centre de chaque étoile, sur 320 × 316 */
  const CIEL = { poigne: [160, 30, null, 'atk'], oeil: [62, 74, 'poigne', 'marteau'], negoce: [258, 74, 'poigne', 'or'], cadence: [160, 124, 'poigne', 'vitesse'], flamme: [40, 170, 'oeil', 'flamme'], veine: [280, 170, 'negoce', 'minerai-3'], heritage: [66, 262, 'flamme', 'lame-5'], etabli: [160, 220, 'cadence', 'serie'], veille: [254, 262, 'veine', 'sablier'] };
  const LIENS = Object.keys(CIEL).filter((k) => CIEL[k][2]).map((k) => { const [x, y, d] = CIEL[k], [X, Y] = CIEL[d], n = Math.hypot(x - X, y - Y), c = []; for (let i = 28; i < n - 26; i += 6) c.push([2 * Math.round((X + ((x - X) * i) / n) / 2), 2 * Math.round((Y + ((y - Y) * i) / n) / 2)]); return [k, d, c.map(([a, b]) => `M${a} ${b}h2v2h-2z`).join(''), c.map(([a, b]) => `M${a - 2} ${b}h6v2h-6zM${a} ${b - 2}h2v6h-2z`).join('')]; });
  function constellation(s) {
    const e = E();
    return `<section class="fo-ciel" data-k="ciel" aria-label="Arbre des braises"><svg width="320" height="316" viewBox="0 0 320 316" shape-rendering="crispEdges" aria-hidden="true">${LIENS.map(([k, d, fin, gros]) => { const on = J.arb(s, k) && J.arb(s, d); return `<path d="${on ? gros : fin}" fill="${on ? '#f56a1c' : '#5b4a48'}"/>${on ? `<path d="${fin}" fill="#fff0b0"/>` : ''}`; }).join('')}</svg>${Object.keys(CIEL).map((k) => {
      const [x, y, , ico] = CIEL[k], a = D.arbre[k], n = J.arb(s, k), plein = n >= a.max, peut = !plein && s.braises >= L.coutArbre(s, k);
      return `<button class="fo-etoile${n ? ' is-la' : ''}${peut ? ' is-prete' : ''}" data-k="${k}" data-act="noeud" data-id="${k}" style="left:${x - 26}px;top:${y - 26}px" aria-pressed="${e.noeud === k}" aria-label="${UI.txt(a.nom)}, niveau ${n}">${UI.ico(ico, 32)}${n ? `<em>${plein && a.max === 1 ? UI.ico('coche', 16) : n}</em>` : ''}<span>${UI.txt(a.nom)}</span></button>`;
    }).join('')}</section>`;
  }
  const souffle = (s) => D.ordreArbre.some((k) => J.arb(s, k) < D.arbre[k].max && s.braises >= L.coutArbre(s, k)); // assez de braises pour une étoile
  function orvane(s) {
    const o = s.oeuvre, b = J.oeuvreBesoin(s), m = J.oeuvreMult(s), v = o.verse.slice(-3);
    return `${UI.aide('orvane')}<section class="k-plaque k-plaque--clous fo-oeuvre" data-k="oeuvre"><span class="fo-coeur"><span class="k-rayons"></span>${UI.ico('oeuvre', 96)}</span><div><h2 class="k-nombre">L’Œuvre inachevée</h2><div class="fo-force"><b class="k-grand">×${m < 1000 ? UI.dec(m, m < 10 ? 2 : 1) : UI.n(m)}</b><small>ta force</small>${v.length ? `<span class="fo-verse" role="img" aria-label="${o.verse.length} pièces versées">${o.verse.length > 3 ? `<small>+${o.verse.length - 3}</small>` : ''}${v.map((x, i) => `<span class="k-case" data-r="${x.q}" data-k="v${i}">${UI.icoPlan(x, 32)}</span>`).join('')}</span>` : ''}</div>${UI.jauge(o.points / b, 'k-jauge--etoile', `${UI.n(o.points)}/${UI.n(b)}`)}</div></section>
      <div class="fo-braisier" data-k="br">${UI.ico('braises', 32)}<b class="k-nombre">${UI.n(s.braises)}</b><span>${s.braises < 2 ? 'braise' : 'braises'} à souffler sur une étoile</span></div>${constellation(s)}`;
  }
  function quaiOrvane(s) {
    const k = E().noeud, a = k && D.arbre[k];
    if (a) { const n = J.arb(s, k), plein = n >= a.max, c = L.coutArbre(s, k), off = plein || s.braises < c; return `<div class="fo-detail" data-k="d${k}">${UI.ico(CIEL[k][3], 32)}<div><b>${UI.txt(a.nom)}${n ? ` <small>niveau ${n}</small>` : ''}</b><p>${UI.txt(a.texte)}</p></div><button class="k-btn k-btn--nu" data-act="noeud" data-id="${k}" aria-label="Fermer">${UI.ico('fermer', 24)}</button></div><div class="k-ligne" data-k="l">${UI.btn(plein ? 'Au plus haut' : 'Souffler', { act: 'souffler', d: { id: k, muet: '' }, off, cls: 'k-btn--chaud k-suite', sous: plein ? '' : `${UI.n(c)} braises${off ? `, il en manque ${UI.n(c - s.braises)}` : ''}` })}</div>`; }
    if (!L.ouverte(s)) return `<p class="fo-raison" data-k="r">${UI.ico('cadenas', 24)}<span>Bats encore le Colosse fendu : le feu d’Orvane se rouvrira.</span></p>`;
    const g = garde('gains', cleS(s) + s.chasse.zoneMax, () => L.gains(s));
    const tot = s.vie > 1 && s.chasse.zoneMax <= (s.chasse.depart || 0); // rien de neuf depuis le dernier matin : on peut, mais on ne le conseille pas
    return `${tot ? `<p class="fo-raison" data-k="r">${UI.ico('braises', 24)}<span>${souffle(s) ? 'D’abord, souffle tes braises sur une étoile.' : `Trop tôt. Bats un gardien de plus : +${R.lignee.braiseBoss} braises.`}</span></p>` : braises}<div class="k-ligne" data-k="l">${UI.btn('Rendre au feu', { act: 'renaitre', cls: `${tot ? '' : 'k-btn--chaud '}k-suite`, sous: `${g.objet ? `Œuvre +${UI.n(g.oeuvre)} · ` : ''}${UI.n(g.braises)} braises` })}</div>`;
  }

  // ================================================================== gestes
  const repere = (nom, i) => { const e = E(); e.repere = nom; e.i = i; clearTimeout(repere.t); repere.t = setTimeout(() => { e.repere = null; UI.rendre(); }, 2600); };
  const montre = (sel) => setTimeout(() => { const x = UI.app && UI.app.querySelector('.k-panneau ' + sel); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'nearest' }); }, 30);
  const gerbe = (sel, o) => { const x = UI.app && UI.app.querySelector(sel); if (x) KIT.etincelles(x, o); };
  const CUIVRE = ['#ffd9a0', '#e88a4a', '#a8502a', '#5cb08a'], CIRE = ['#ff8a7a', '#d8323a', '#8e1a2a', '#5a0f1e'];
  function payer(k, el) {
    const s = UI.s, avant = s.or; if (!UI.tente(J.dette.payer(s, k), el, 'brise')) return; E().brise = { k, t: performance.now() }; /* la cire vole, l’histoire attend */ UI.vibre(40); UI.moment(() => new Promise((ok) => setTimeout(ok, UI.calme() ? 200 : 1100))); const c = (el && el.querySelector('.k-cachet')) || (UI.app && UI.app.querySelector('.fo-dette')); if (c) KIT.etincelles(c, { n: 26, couleurs: CIRE }); setTimeout(UI.rendre, 1650); return avant;
  }
  const chasser = (s, z, boss) => { z = Math.max(0, Math.min(z, s.chasse.zoneMax)); if (!J.combat.serieux(s)) J.combat.aller(s, z, Math.max(1, Math.min(boss ? 10 : 9, J.lire(s.chasse.sommet, z) || 1)), true); UI.aller('aventure'); };

  UI.ecran('forge', {
    musique: 'forge', part: 0.28,
    sections(s) { const a = J.acces(s), l = [['enclume', 'Enclume', s.exceptions.length]]; if (a.atelier) l.push(['atelier', 'Atelier', 0]); if (a.orvane) l.push(['orvane', 'Orvane', souffle(s) ? 1 : 0]); return l; },
    scene: () => ({ nom: 'forge', params: {} }),
    rendre: (s, sec) => (sec === 'atelier' ? atelier(s) : sec === 'orvane' ? orvane(s) : enclume(s)),
    sur(s, sec) { const ai = sec === 'enclume' && court() && !nu(s) && !dagueLibre(s) && aideDe(s); return ai ? `<div class="fo-conseil" data-k="c-${ai}">${UI.aide(ai)}</div>` : ''; },
    quai: (s, sec) => (sec === 'atelier' ? quaiAtelier(s) : sec === 'orvane' ? quaiOrvane(s) : quaiEnclume(s)),
    entrer(s, o) {
      const e = E(), g = o.guide; if (o.plan) { e.plan = { slot: o.plan.slot, famille: o.plan.famille || (o.plan.slot === 'arme' ? 'lame' : undefined), t: o.plan.t, cat: o.plan.cat == null ? null : o.plan.cat, ardent: !!o.plan.ardent }; e.lot = 1; e.commande = null; }
      if (o.commande != null) { e.commande = o.commande; const c = maCommande(s); if (c && !o.plan) e.plan = { slot: c.slot, famille: c.famille, t: c.t, cat: null, ardent: false }; if (c && c.rune && s.classe) { const z = D.catalyseurs.indexOf(c.rune); if (z >= 0 && e.plan.cat == null && J.lire(s.composants, z) >= D.catalyseurCout) e.plan.cat = z; } }
      if (o.souffler) setTimeout(() => { const x = UI.app && UI.app.querySelector('.fo-braisier'); if (x) x.scrollIntoView({ block: 'start' }); }, 60); // au matin : les étoiles sous les yeux
      if (!g) return; if (['ardent', 'oeuvre', 'destin'].includes(g.id) && e.plan && s.ardents >= 1) e.plan.ardent = true;
      const r = { scelle: ['scelle', '.fo-dette'], exception: ['exception', '.fo-exception'], 'premiere-piece': ['forger', '.fo-plan'], forger: ['forger', '.fo-plan'], ardent: ['forger', '.fo-plan'], oeuvre: ['forger', '.fo-plan'], destin: ['forger', '.fo-plan'], eveil: ['forger', '.fo-plan'], commande: ['forger', '.fo-carte'], candidat: ['forger', '.fo-plan'], envie: ['forger', '.fo-plan'], quete: ['forger', '.fo-plan'], manque: ['forger', '.fo-plan'], vendre: ['forger', '.fo-plan'], poste: ['poste', `.fo-poste[data-k=z${g.zone}]`], ameliorer: ['ameliorer', `[data-k=e${g.i}]`] }[g.id]; if (r) { repere(r[0], g.i); montre(r[1]); }
    },
    toucher(id, ev, s) {
      if (!id) return; const [k, v] = String(id).split(':'), a = J.acces(s);
      if (k === 'visite') { if (s.visite.file.length) UI.ouvrir('visite', { id: s.visite.file[0] }); } else if (k === 'commande') { if (a.comptoir) UI.aller('cite', 'comptoir'); }
      else if (k === 'etabli' || k === 'suie') { if (a.atelier) { UI.aller('forge', 'atelier'); if (v != null) { repere('ameliorer', +v); montre(`[data-k=e${v}]`); } } } else if (k === 'orvane') { if (a.orvane) UI.aller('forge', 'orvane'); }
      else if (k === 'scelle') { UI.aller('forge', 'enclume'); montre('.fo-dette'); if (s.dette[v] === false && s.or >= R.dette[v]) payer(v, null); else repere('scelle'); } else if (k === 'gaspard') { if (J.dette.reste(s)) { UI.aller('forge', 'enclume'); repere('scelle'); montre('.fo-dette'); } }
      else if (k === 'ilan') { if (a.heros) UI.aller('heros', 'equipement'); } else if (k === 'foyer') { UI.aller('forge', 'enclume'); if (a.ardents && s.ardents >= 1 && !enCours(s)) { const p = plan(s); p.ardent = !p.ardent; UI.son('soufflet'); } else UI.son('soufflet', { vol: 0.5 }); }
      else if (k === 'enclume') { UI.aller('forge', 'enclume'); if (enCours(s)) UI.entrer('frappe', { reprise: true }); else if (!nu(s)) { repere('forger'); montre('.fo-plan'); UI.son('frappe', { vol: 0.4 }); } }
    },
    evenement(e, s) { if (e.type === 'renaissance') { delete UI.etat.forge; } else if (e.type === 'forge:fini' && J.dette.reste(s) && E().commande == null) E().plan = null; /* les premières pièces : l'enclume propose d'elle-même celle du fil rouge */  else if (e.type === 'piece' && UI.section() === 'atelier' && e.or && !e.poste) { const x = UI.app.querySelector(`[data-k=e${e.i}] .fo-gain`), t = performance.now(); if (x && t - (memo.gain || 0) > 700) { memo.gain = t; KIT.etincelles(x, { n: 4 }); } } },
    actions: {
      piece(d) { const p = plan(UI.s), e = E(); p.slot = d.slot; p.famille = d.slot === 'arme' ? d.famille : undefined; e.lot = 1; const s = UI.s; if (!ferme(s, p.t) && !s.plans[p.slot + p.t]) { let t = p.t; while (t > 0 && !s.plans[p.slot + t]) t--; if (s.plans[p.slot + t] && !maCommande(s)) p.t = t; } },
      metal(d) { plan(UI.s).t = +d.t; E().lot = 1; E().tous = false; }, tous() { E().tous = true; },
      cran(d) { E().q = +d.q; },
      piocher(d) { const s = UI.s, r = J.mine.piocher(s, +d.i), e = E(); if (!r.ok) return; e.coups = (e.coups || 0) + 1; UI.son('pioche', { vol: 0.6, pitch: 0.9 + (e.coups % 5) * 0.06 }); UI.vibre(8); gerbe(nu(s) ? '.fo-tas' : '.fo-pioche .ico, .fo-cout li:first-child', { n: 5, couleurs: +d.i ? undefined : CUIVRE }); if (nu(s) && J.lire(s.minerai, 0) >= F.cout('arme', 0).minerai) UI.son('filon'); },
      forger(d, el) { const s = UI.s, e = E(), p = plan(s), c = maCommande(s); if (e.lot > 1 && F.peutSerie(s, p)) { if (UI.serie) UI.serie({ slot: p.slot, famille: p.famille, t: p.t, cat: null }, Math.min(e.lot, Math.max(1, permis(s, p))), el); return; } if (UI.forger) UI.forger(Object.assign({}, p), el, c ? c.id : undefined); },
      reprendre() { UI.entrer('frappe', { reprise: true }); },
      porter(d, el) { if (UI.tente(J.porter(UI.s, +d.id), el, 'equiper')) UI.vibre(20); },
      lot() { const e = E(), l = [1, 5, 10, 25]; e.lot = l[(l.indexOf(e.lot) + 1) % 4]; },
      ardent() { const p = plan(UI.s); p.ardent = !p.ardent; UI.son('soufflet'); if (p.ardent) setTimeout(() => gerbe('.fo-socle.is-allume', { n: 12 }), 30); },
      catalyseur() { UI.ouvrir('catalyseur'); },
      chercher(d) { const s = UI.s; chasser(s, +d.i, d.type === 'noyaux'); },
      chasser(d) { chasser(UI.s, +d.z, true); },
      trier() { UI.ouvrir('tri') || UI.aller('heros', 'sac'); },
      visite() { UI.ouvrir('visite', { id: UI.s.visite.file[0] }); },
      exception(d, el) { if (UI.finir) UI.finir(+d.i, el); },
      oublier() { E().commande = null; },
      sceau(d, el) { payer(d.id, el); },
      ameliorer(d, el) { const s = UI.s, i = +d.i; if (s.or < A.cout(s, i)) { if (el) UI.tente(A.ameliorer(s, i), el); return; } A.ameliorer(s, i); UI.son('piece', { pitch: 1 + (s.etablis[i].niv % 8) * 0.04 }); gerbe(`[data-k=e${i}] .fo-niv`, { n: 5 }); },
      consigne(d) { UI.ouvrir('consigne', { i: +d.i }); },
      poste(d) { const s = UI.s, z = +d.z, i = s.etablis.findIndex((b) => b.poste === z); if (i >= 0) { A.affecter(s, i, null); return; } let m = -1, g = Infinity; for (const x of A.repartir(s)) if (x.poste === undefined && x.g < g) { g = x.g; m = x.i; } if (m < 0) m = 0; A.affecter(s, m, { poste: z }); UI.son('clochette'); gerbe(`[data-k=e${m}] .fo-tache`, { n: 10 }); },
      ouvrirEtabli(d, el) { if (UI.tente(A.ouvrirEtabli(UI.s), el, 'reussite')) { KIT.etincelles(el, { n: 24 }); montre(`[data-k=e${UI.s.etablis.length - 1}]`); } },
      noeud(d) { const e = E(); e.noeud = e.noeud === d.id ? null : d.id; },
      souffler(d, el) { if (UI.tente(L.acheter(UI.s, d.id), el, 'etoile')) { UI.vibre(20); gerbe(`.fo-etoile[data-k=${d.id}]`, { n: 24 }); } },
      renaitre() { UI.ouvrir('renaitre'); },
    },
  });

  // ================================================================== feuilles
  UI.feuille('catalyseur', {
    titre: 'Choisir une rune', cls: 'fo-feuille',
    rendre(s) {
      const p = plan(s), l = F.catalyseursPour(p.slot).filter((c) => c.zone <= s.chasse.zoneMax);
      return `${UI.enTete('Choisir une rune')}${UI.aide('catalyseur')}<div class="fo-liste">${l.map((c) => { const r = D.runes[c.rune], a = Math.floor(J.lire(s.composants, c.zone)), b = D.catalyseurCout, ok = a >= b, on = p.cat === c.zone; return `<button class="k-rangee fo-rune${on ? ' is-choisi' : ''}" data-k="${c.rune}" data-act="${ok || on ? 'rune' : 'chercher'}" data-i="${c.zone}" data-type="composants" aria-pressed="${on}">${UI.ico('rune-' + c.rune, 32)}<span><b>${UI.txt(r.nom)}</b><small>${UI.texteRune({ id: c.rune, rang: 1 })}</small></span><span class="fo-prix ${ok ? 't-vert' : 't-rouge'}">${UI.ico('composant-' + Math.min(c.zone, 6), 24)}<b class="k-nombre">${UI.n(a)}/${b}</b>${ok ? '' : '<small>À la chasse</small>'}</span></button>`; }).join('') || UI.vide('catalyseur', UI.texte('raisons.catalyseur'))}</div>`;
    },
    pied(s) { return plan(s).cat != null ? UI.btn('Sans rune choisie', { act: 'rune', d: { i: '' }, cls: 'k-btn--large' }) : ''; },
    actions: { rune(d) { const p = plan(UI.s), z = d.i === '' ? null : +d.i; p.cat = p.cat === z ? null : z; if (p.cat != null) UI.son('clochette'); UI.fermer(); } },
  });

  UI.feuille('consigne', {
    titre: 'Consigne de l’établi', cls: 'fo-feuille',
    entrer(s, f) { const b = s.etablis[f.i], x = A.repartir(s).find((y) => y.i === f.i); f.mode = b.poste !== undefined ? 'poste' : b.plan && b.plan.slot ? 'plan' : 'mieux'; f.p = Object.assign({ slot: 'arme', famille: 'lame', t: 0 }, (b.plan && b.plan.slot && b.plan) || (x && x.p)); },
    rendre(s, f) {
      const b = s.etablis[f.i]; if (!b) return ''; const x = A.repartir(s).find((y) => y.i === f.i), p = f.p; let h = `${UI.enTete('Consigne de l’établi')}<div class="k-puces" role="group">${[['mieux', 'Au mieux'], ['plan', 'Un plan']].concat(J.acces(s).postes ? [['poste', 'Un avant-poste']] : []).map(([k, n]) => `<button class="k-puce" data-k="${k}" data-act="mode" data-m="${k}" aria-pressed="${f.mode === k}">${n}</button>`).join('')}</div>`;
      if (f.mode === 'mieux') h += `<div class="fo-choix">${x ? UI.icoPlan(x.p, 64) : UI.ico('marteau', 64)}<div><b>Il choisit ce qui rapporte le plus.</b><p class="k-petit">${x ? `En ce moment : ${bas(UI.nomPlan(x.p))}.` : 'En ce moment : rien, faute de minerai.'}</p></div></div>`;
      else if (f.mode === 'plan') { const su = F.connu(s, p.slot, p.famille, p.t) && !ferme(s, p.t), d = A.duree(s, b, p); h += `<div class="k-plaque fo-plan">${ratelier(s, p, 'piece')}${lingots(s, p, 'metal')}<div class="fo-choix">${UI.icoPlan(p, 64)}<div><b>${UI.nomPlan(p)}</b><p class="k-petit">${su ? `${UI.n(A.prix(s, p))} or, ${d < 1 ? `${UI.dec(1 / d)} par seconde` : `une toutes les ${UI.duree(d)}`}` : UI.texte('raisons.plan')}</p></div></div></div>`; }
      else { let l = ''; for (let z = s.chasse.zoneMax - 1; z >= 0; z--) if (!J.combat.tenue(s, z)) { const a = J.lire(s.avantPostes, z), q = J.combat.besoinPoste(z), on = b.poste === z; l += `<button class="k-rangee fo-rune${on ? ' is-choisi' : ''}" data-k="z${z}" data-act="tenirPoste" data-z="${z}" aria-pressed="${on}">${UI.ico('zone-' + (J.zone(z).id || 'puits'), 32)}<span><b>${UI.txt(J.zone(z).nom)}</b><small>+10${NB}% de composants, pour toujours</small></span><span class="fo-prix"><b class="k-nombre">${UI.n(a)}/${UI.n(q)}</b></span></button>`; } h += `<div class="fo-liste">${l || UI.vide('coche', 'Tous les avant-postes sont équipés.')}</div>`; }
      return h;
    },
    pied(s, f) { if (f.mode !== 'plan') return ''; const b = s.etablis[f.i], p = f.p, su = F.connu(s, p.slot, p.famille, p.t) && !ferme(s, p.t), deja = b && b.plan && b.plan.slot === p.slot && b.plan.famille === p.famille && b.plan.t === p.t; return UI.btn(deja ? 'C’est sa consigne' : 'Lui confier ce plan', { act: 'confier', off: !su || deja, cls: 'k-btn--chaud k-btn--large' }); },
    actions: {
      tous() { E().tous = true; },
      mode(d) { const f = d.m, t = UI.etat.feuilles[UI.etat.feuilles.length - 1].params; t.mode = f; if (f === 'mieux') A.affecter(UI.s, t.i, null); },
      piece(d) { const f = UI.etat.feuilles[UI.etat.feuilles.length - 1].params; f.p = { slot: d.slot, famille: d.slot === 'arme' ? d.famille : undefined, t: f.p.t }; }, metal(d) { const f = UI.etat.feuilles[UI.etat.feuilles.length - 1].params; f.p = Object.assign({}, f.p, { t: +d.t }); },
      confier(d, el) { const f = UI.etat.feuilles[UI.etat.feuilles.length - 1].params; if (UI.tente(A.affecter(UI.s, f.i, { slot: f.p.slot, famille: f.p.famille, t: f.p.t }), el, 'clochette')) UI.fermer(); },
      tenirPoste(d, el) { const f = UI.etat.feuilles[UI.etat.feuilles.length - 1].params; if (UI.tente(A.affecter(UI.s, f.i, { poste: +d.z }), el, 'clochette')) UI.fermer(); },
    },
  });

  const PERDS = [['or', 'Or et minerai'], ['sac', 'Pièces et sac'], ['nav-mine', 'Mineurs'], ['nav-forge', 'Établis'], ['bat-fourneau', 'Chantiers'], ['commande', 'Commandes']];
  const GARDES = [['parchemin', 'Plans et familles'], ['etoile', 'Étoiles, niveau'], ['eclats', 'Éclats, lingots'], ['renom', 'Titres et rang'], ['coeur', 'Amis et confiance'], ['flamme', 'Œuvre et étoiles']];
  UI.feuille('renaitre', {
    titre: 'Rendre au feu', cls: 'fo-feuille',
    rendre(s) {
      const g = garde('gains', cleS(s) + s.chasse.zoneMax, () => L.gains(s)), o = { points: s.oeuvre.points + g.oeuvre, niveau: s.oeuvre.niveau }; while (o.points >= J.oeuvreBesoin({ oeuvre: o })) { o.points -= J.oeuvreBesoin({ oeuvre: o }); o.niveau++; }
      let z = 0; while (J.combat.tenue(s, z) && z < s.chasse.zoneMax - 1) z++; const liste = (l) => `<ul>${l.map(([i, t]) => `<li>${UI.ico(i, 24)}<span>${UI.txt(t)}</span></li>`).join('')}</ul>`;
      return `<section class="fo-verser">${g.objet ? UI.vitrine(g.objet, 64) : UI.ico('oeuvre', 64)}<div><b class="${g.objet ? 'r-' + g.objet.q : ''}">${g.objet ? UI.nomObjet(g.objet) : 'Aucune pièce portée'}</b><p>${g.objet ? 'Versée dans l’Œuvre d’Orvane.' : 'L’Œuvre restera sur sa faim.'}</p></div>${UI.croix()}</section>
        <section class="k-plaque k-plaque--tole fo-gagnes"><h3>Tu gagnes</h3><p>${UI.ico('oeuvre', 32)}<span>Force</span><b>×${UI.dec(J.oeuvreMult(s), 2)}${UI.ico('droite', 16)}<em class="t-vert">×${UI.dec(J.oeuvreMult({ oeuvre: o }), 2)}</em></b></p><p>${UI.ico('braises', 32)}<span>Braises</span><b class="t-vert">+${UI.n(g.braises)}</b></p>${z ? `<p>${UI.ico('zone-' + J.zone(z).id, 32)}<span>Départ</span><b>${UI.txt(J.zone(z).nom)}</b></p>` : ''}</section>
        <div class="fo-balance"><section class="is-perdu"><h3>Tu perds</h3>${liste(PERDS)}</section><section><h3>Tu gardes</h3>${liste(GARDES)}</section></div>`;
    },
    pied(s) { const c = J.combat.serieux(s); return `${UI.btn('Tout rendre au feu', { act: 'renaitre', maintien: 2000, off: c, cls: 'k-btn--danger k-btn--maintien k-btn--large', sous: c ? UI.texte('raisons.combat') : 'Garde le doigt deux secondes' })}`; },
    actions: { renaitre(d, el) { const s = UI.s; if (!L.ouverte(s) || J.combat.serieux(s)) { UI.tente({ ok: false, raison: L.ouverte(s) ? 'combat' : 'ferme' }, el); return; } UI.fermerTout(); if (UI.renaitre) UI.renaitre({ gains: L.gains(s) }); else UI.tente(L.renaitre(s, Date.now()), null, 'renaissance'); } },
  });
})(typeof window !== 'undefined' ? window : globalThis);
