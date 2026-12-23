/* Écran Aventure, la chasse : le chemin et ses neuf étapes, l'affiche du boss, la technique, l'équipe, le butin de la zone.
   Le combat se montre tout seul dans la scène ; ici, on choisit où aller, quand frapper fort et quand pousser la porte. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, R = J.R, C = J.combat, NB = '\u00a0', doc = root.document;
  const lire = J.lire, puits = (z) => z >= D.zones.length, etat = () => (UI.etat.aventure = UI.etat.aventure || { memo: {}, debit: {} });
  const horloge = () => root.performance.now();

  // ================================================================== les pièces dessinées : losanges, porte, médaillon
  function dessiner() {
    if (!KIT || !KIT.Toile || !KIT.pose) return; const T = KIT.Toile, L = ['#24100c', '#4f2813', '#8a5219', '#c2851f', '#eab03a', '#ffd97a', '#fff5cf'], A = ['#07060a', '#111118', '#1c1d27', '#2b2d39', '#454957', '#6e7484', '#a6adbb', '#e0e5ec'], F = ['#8c1a1c', '#cf3a1a', '#f56a1c', '#ff9c2e', '#ffcd55', '#fff0b0'];
    const losange = (n, f) => { const t = new T(n, n), c = (n - 1) / 2; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x - c, v = y - c, d = Math.abs(u) + Math.abs(v); if (d <= c + 0.5) t.px(x, y, d > c - 0.5 ? '#07060a' : f(u, v, c - d)); } return t; };
    const facette = (u, v, P) => P[v < 0 ? (u < 0 ? 5 : 4) : u < 0 ? 3 : 2];                      // quatre pans, la lumière vient d'en haut à gauche
    KIT.pose('av-faite', losange(14, (u, v, b) => (b < 2.6 ? facette(u, v, L) : v < 0 && u < 0 ? L[6] : facette(u, v, L.slice(1).concat(L[6])))));
    KIT.pose('av-avenir', losange(14, (u, v, b) => (b < 1.6 ? (v < 0 ? A[3] : A[5]) : v < -1 ? A[0] : A[1])));
    KIT.pose('av-creuset', losange(18, (u, v, b) => (b < 2.6 ? facette(u, v, L) : '#2a060c')));    // l'étape en cours : un creuset qui se remplit, vague après vague
    KIT.pose('av-fonte', losange(18, (u, v, b) => (b < 2.6 ? null : F[b < 3.6 ? 1 : b < 5 ? 2 : b < 6.6 ? 3 : b < 8 ? 4 : 5])));
    const porte = (ouverte) => { // une arche de pierre ; fermée : une herse. ouverte : une lueur rouge
      const N = 28, t = new T(N, N), c = 13.5, dans = (x, y, r) => (y >= 13 ? Math.abs(x - c) <= r : Math.hypot(x - c, y - 13) <= r);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        if (!dans(x, y, 13.3)) continue; if (!dans(x, y, 12.3) || y === N - 1) { t.px(x, y, '#07060a'); continue; }
        if (!dans(x, y, 8.6)) { const a = y >= 13 ? Math.floor(y / 5) : Math.floor((Math.atan2(y - 13, x - c) + 3.2) / 0.52), joint = y >= 13 ? y % 5 === 0 : ((Math.atan2(y - 13, x - c) + 3.2) / 0.52) % 1 < 0.14; const P = ouverte ? L : A.slice(1); t.px(x, y, joint ? P[0] : !dans(x, y, 11.3) ? (x < c + 4 && y < 16 ? P[5] : P[2]) : !dans(x, y, 9.6) ? P[2] : a % 2 ? P[3] : P[4]); continue; }
        if (!dans(x, y, 7.7)) { t.px(x, y, '#07060a'); continue; }
        if (ouverte) t.px(x, y, ['#1c040a', '#3a0810', '#5e0e14', '#8c1a1c', '#cf3a1a'][Math.min(4, Math.max(0, Math.floor((y - 7) / 4.6 + ((x + y) % 2) * 0.5)))]); else t.px(x, y, x % 4 === 1 ? A[4] : x % 4 === 2 ? A[2] : y === 12 || y === 20 ? A[3] : '#050408');
      } return t;
    };
    KIT.pose('av-porte', porte(false)); KIT.pose('av-porte-ouverte', porte(true));
    const anneau = (P) => { const N = 32, t = new T(N, N), c = 15.5; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x - c, v = y - c, d = Math.hypot(u, v), l = (-u * 0.6 - v * 0.9) / (d || 1); if (d > 15.9 || d < 10.9) continue; t.px(x, y, d > 14.9 || d < 11.8 ? '#07060a' : d > 13.9 ? P[l > 0.3 ? 6 : l > -0.4 ? 4 : 2] : d < 12.8 ? P[l > 0.3 ? 2 : l > -0.4 ? 3 : 5] : P[l > 0.6 ? 5 : l > -0.2 ? 4 : 3]); }
      for (const [x, y] of [[15, 2], [2, 15], [28, 15], [15, 28]]) t.rect(x, y, 2, 2, P[6]).px(x + 1, y + 1, P[1]); return t; };
    KIT.pose('av-anneau', anneau(L)); KIT.pose('av-anneau-vif', anneau(['#8c1a1c', '#cf3a1a', '#f56a1c', '#ff9c2e', '#ffcd55', '#ffe08a', '#fff0b0']));
  }

  // ================================================================== ce qui coûte cher, gardé en mémoire et calculé hors du rendu
  const signe = (s, z) => { const st = J.stats(s); return [Math.round(st.puissance * 100), st.famille, s.equipe.join(), lire(s.chasse.boss, z) > 0, lire(s.chasse.cicatrices, z).toFixed(3), s.oeuvre.niveau, s.classe, s.dette.etabli, Object.keys(s.plans).length].join('|'); };
  const attente = {}; const plusTard = (cle, f) => { if (attente[cle]) return; attente[cle] = root.setTimeout(() => { attente[cle] = 0; try { f(UI.s); } finally { UI.rendre(); } }, 30); };
  /* « prêt à » et conseils. Rend le dernier résultat connu (ou null) et n'en demande un autre que si quelque chose a changé, au plus toutes les 5 s. */
  function verdict(s, z) {
    const m = etat().memo, v = m[z], cle = signe(s, z); if (v && (v.cle === cle || horloge() - v.t < 5000)) return v;
    plusTard('pret', (p) => { const c = J.conseils(p, z, 2); etat().memo[z] = { cle: signe(p, z), t: horloge(), pret: c.base, liste: c.liste, faible: c.liste.length || c.base >= 1 ? null : faible(p, z) }; }); return v || null;
  }
  /* aucun conseil ne suffit à lui seul : on propose alors la pièce la plus en retard */
  function faible(s, z) { const st = J.stats(s); let r = null; for (const slot of D.ordre) { const o = st.eq[slot], famille = slot === 'arme' ? st.famille : undefined; let t = z; while (t > 0 && !J.forge.connu(s, slot, famille, t)) t--; if (!J.forge.connu(s, slot, famille, t)) continue; const n = o ? o.t + o.q * 0.1 : -1; if (n < t + 0.3 && (!r || n < r.n)) r = { n, plan: { slot, famille, t } }; } return r && r.plan; }
  /* or et composants par minute, mesurés en rejouant 40 s de chasse dans une copie */
  function debit(s) {
    const q = s.chasse, d = etat().debit, cle = `${q.zone}:${q.etape}:${Math.round(J.stats(s).puissance)}:${s.equipe.join()}`; if (d.cle === cle || (d.t && horloge() - d.t < 8000 && d.zone === q.zone)) return d.or == null ? null : d;
    if (d.zone !== q.zone) { d.or = null; d.zone = q.zone; } plusTard('debit', (p) => { const r = C.mesurer(p, 40); Object.assign(d, { cle, t: horloge(), zone: r.zone, or: r.or * 60, comp: r.composants * 60 }); }); return d.or == null ? null : d;
  }

  // ================================================================== 1. la zone
  const fleche = (sens, z, off) => `<button class="k-btn k-btn--carre av-fleche" data-k="${sens}" data-act="zone" data-z="${z}"${off ? ' disabled' : ''} aria-label="${sens === 'gauche' ? 'Zone précédente' : 'Zone suivante'}">${UI.ico(sens, 24)}</button>`;
  function sousZone(s, z) {
    const q = s.chasse, a = etat(), b = q.bloque;
    if (a.repli && horloge() - a.repli < 7000) return `<small class="t-or">Ilan recule d’un pas. Il y retourne.</small>`;
    if (b && b.zone === z && b.t > 0 && b.etape > q.etape) return `<small class="t-or">L’étape ${b.etape} résiste. Il s’endurcit ici.</small>`;
    const d = s.chasse.ouverte ? debit(s) : null; return d && d.or > 0 ? `<small class="av-debit"><span>${UI.ico('or', 16)}${UI.n(d.or)}</span>${d.comp >= 0.5 ? `<span>${UI.ico(UI.icoMatiere('composant', z), 16)}${UI.n(d.comp)}</span>` : ''}<span class="t-2">par minute</span></small>` : `<small>Étape ${q.etape}${NB}sur${NB}9</small>`;
  }
  function zoneTete(s, z) {
    const max = s.chasse.zoneMax, nom = `<h2 class="k-titre">${UI.txt(J.zone(z).nom)}</h2>${sousZone(s, z)}`; if (!max) return `<header class="av-zone av-zone--seule"><div class="av-nom">${nom}</div></header>`;
    return `<header class="av-zone">${fleche('gauche', z - 1, z <= 0)}<button class="av-nom" data-act="carte" aria-label="${UI.txt(J.zone(z).nom)} : ouvrir la carte">${nom}</button>${fleche('droite', z + 1, z >= max)}</header>`;
  }

  // ================================================================== 2. le chemin
  function chemin(s, z) {
    const q = s.chasse, som = Math.max(1, lire(q.sommet, z)), c = s._c, vague = c && c.mode === 'chasse' && c.zone === z ? c.vague : 0, ouverte = C.porteOuverte(s, z), battu = lire(q.boss, z) > 0;
    const pas = Array.from({ length: 9 }, (_, i) => { const e = i + 1, ici = e === q.etape, faite = e < som || som >= 10; return `<li class="${ici ? 'is-ici' : faite ? 'is-faite' : 'is-avenir'}"><button data-act="etape" data-e="${e}"${e > som ? ' disabled' : ''}${ici ? ' aria-current="step"' : ''} aria-label="Étape ${e}${ici ? ', en cours' : ''}"><i${ici ? ` style="--v:${(0.56 + 0.44 * (vague / Math.max(1, R.ennemis.vagues - 1))).toFixed(2)}"` : ''}></i>${ici && q.fixe ? UI.ico('verrou', 16) : ''}</button></li>`; }).join('');
    return `<ol class="av-chemin" style="--v:${(Math.min(9, som) - 1) / 9 + (som >= 10 ? 1 / 9 : 0)}">${pas}<li class="av-porte${ouverte ? ' is-ouverte' : ''}"><button data-act="porte"${ouverte ? '' : ' data-ferme="1"'} aria-label="${ouverte ? 'La porte du boss est ouverte' : 'La porte du boss, fermée'}">${ouverte ? UI.ico('boss-' + J.zone(z).boss, 32) : ''}${battu ? UI.ico('coche', 16, 'av-battu') : ''}</button></li></ol>`;
  }

  // ================================================================== 3. la vie d'Ilan, ses consignes, sa technique
  const vie = () => `<div class="av-vie">${UI.ico('pv', 24)}<span class="k-jauge k-jauge--pv av-pv" data-fige role="img" aria-label="Vie d’Ilan"><span class="k-jauge__plein"><i style="--v:1"></i></span><b></b></span></div>`;
  const consignes = (s, tech) => (!tech && s.chasse.etape >= 9 ? '' : `<div class="av-consignes">${s.chasse.etape >= 9 ? '' : UI.bascule(s.chasse.fixe ? 'Il reste ici' : 'Il avance seul', !s.chasse.fixe, { act: 'avancer', cls: 'av-bascule' })}${tech ? UI.bascule(s.options.techniqueAuto ? 'Technique seule' : 'Technique à la main', s.options.techniqueAuto, { act: 'auto', cls: 'av-bascule' }) : ''}</div>`);
  const armee = (s) => J.stats(s).qArme >= 2;                                                    // une technique demande une arme Épique
  const pleine = (s) => { const c = s._c; return !!c && c.h.ferveur >= R.ferveur.max; };
  function medaillon(s) { const st = J.stats(s), a = st.eq.arme; return `<span class="av-rond"><span class="av-chaleur" data-fige><i></i></span>${UI.icoPlan({ slot: 'arme', famille: st.famille, t: Math.min(9, a ? a.t : 0) }, 32)}</span>`; }

  // ================================================================== 4. la porte du boss
  const MOTS = [[0.45, 'Trop fort', 'sang'], [0.7, 'Risqué', 'braise'], [1, 'Jouable', 'or'], [Infinity, 'Prêt', 'vert']], mot = (p) => MOTS.find((m) => p < m[0]);
  const DEFI = { sang: 'trop fort', braise: 'risqué', or: 'jouable' }, prets = (p) => `${Math.min(100, Math.floor(p * 100))}${NB}%`;
  function ombre(s, z) {
    const n = 10 - Math.max(1, lire(s.chasse.sommet, z));
    return `<section class="k-plaque k-plaque--tole av-ombre" data-k="ombre${z}"><span class="av-cache">${UI.ico('boss-' + J.zone(z).boss, 48)}</span><div><b>Quelque chose attend</b><small>Encore ${n}${NB}étape${n > 1 ? 's' : ''} avant la porte</small></div></section>`;
  }
  function conseil(c, base) {
    const g = c.pret - base, plus = `<b class="t-vert">+${Math.max(1, Math.round(g * 100))}${NB}%</b>`, forger = c.type === 'forger', o = forger ? null : UI.s.objets.find((x) => x.id === c.objet); if (!forger && !o) return '';
    return `<button class="k-btn av-conseil" data-k="${c.type}${forger ? J.cle(c.plan.slot, c.plan.famille, c.plan.t) : c.objet}" data-act="conseil" ${forger ? `data-plan="${UI.esc(JSON.stringify(c.plan))}"` : `data-id="${c.objet}"`}>${forger ? UI.icoPlan(c.plan, 32) : UI.icoObjet(o, 32)}<span>${forger ? UI.nomPlan(c.plan) : UI.nomObjet(o)}<small>${forger ? `À forger${c.q ? `, <em class="r-${c.q}">${UI.txt(D.qualites[c.q].nom)}</em> ou mieux` : ''}` : `À renforcer : +${o.plus} → +${c.plus}`}</small></span>${c.pret == null ? '' : plus}</button>`;
  }
  function prime(s, z, battu) { // ce que rapporte la victoire
    const n = R.butin.noyaux + (battu ? 0 : 1), or = battu ? C.orParTete(s, z, 9) * 12 : Math.max(R.boss.prime[0] * Math.pow(R.boss.prime[1], z), J.atelier.revenu(s) * R.boss.prime[2]);
    return `<p class="av-prime"><b>Prime</b><span>${UI.ico('or', 24)}${UI.n(or)}</span><span>${UI.ico(UI.icoMatiere('noyau', z), 24)}${n}</span>${s.plans['arme' + (z + 1)] ? '' : `<span class="av-secret">${UI.icoPlan({ slot: 'arme', famille: 'lame', t: Math.min(9, z + 1) }, 24)}${UI.txt(J.metal(z + 1).nom)}</span>`}</p>`;
  }
  function affiche(s, z) {
    const id = J.zone(z).boss, b = D.boss[id], fam = J.stats(s).famille, battu = lire(s.chasse.boss, z), cic = lire(s.chasse.cicatrices, z), v = verdict(s, z), p = v ? v.pret : null, m = p == null ? null : mot(p), f = b.faille && D.familles[b.faille];
    const faille = b.faille === 'change' ? `${UI.ico('garde', 24)}<span>Sa faille change sans cesse</span>` : f ? `${UI.icoPlan({ slot: 'arme', famille: b.faille, t: Math.min(9, z) }, 24)}<span>Craint ${{ lame: 'l’épée', masse: 'le marteau', jumelles: 'les dagues', lance: 'la lance' }[b.faille]}</span>${b.faille === fam ? UI.ico('coche', 16) : ''}` : `${UI.ico('garde', 24)}<span>Aucune faille connue</span>`;
    const oeuvre = b.oeuvre && !puits(z) && !s.oeuvre.niveau && J.acces(s).orvane, liste = oeuvre ? `<button class="k-btn av-conseil" data-k="oeuvre" data-act="aller" data-lieu="forge" data-section="orvane">${UI.ico('oeuvre', 32)}<span>L’Œuvre d’Orvane<small>Sans elle, rien ne l’atteint</small></span></button>` : !v || p >= 1 ? '' : v.liste.length ? v.liste.map((c) => conseil(c, p)).join('') : v.faible ? conseil({ type: 'forger', plan: v.faible }, 0) : '';
    return `<section class="k-papier av-affiche" data-k="affiche${z}"><div class="av-haut"><span class="av-portrait">${UI.ico('boss-' + id, 96)}</span><div><h2>${UI.txt(b.nom)}</h2>
      <div class="av-pret"><b>${p == null ? 'Prêt…' : `Prêt à ${prets(p)}`}</b>${m ? `<span class="av-mot av-mot--${m[2]}" data-k="${m[1]}">${m[1]}</span>` : ''}</div>
      <span class="k-jauge av-jauge av-jauge--${m ? m[2] : 'sang'}"><span class="k-jauge__plein"><i style="--v:${Math.min(1, p || 0).toFixed(3)}"></i></span><s style="left:45%"></s><s style="left:70%"></s></span></div></div>
      <p class="av-titre">${UI.txt(b.titre)}</p><p class="av-faille${b.faille === fam ? ' is-bonne' : ''}">${faille}</p>
      ${cic > 0.004 ? `<p class="av-cicatrice">${UI.ico('crane', 16)}<span>Cicatrice : ${UI.pct(cic)} de sa vie ne reviendra pas.</span></p>` : ''}
      ${liste ? `<div class="av-conseils">${liste}</div>` : ''}<p class="av-signature">${UI.txt(b.signature)}</p>${prime(s, z, battu)}</section>`;
  }

  // ================================================================== 5. l'équipe
  const ROLES = { bouclier: 'Bouclier', seisme: 'Séisme', embuscade: 'Embuscade', soin: 'Soin', mecenat: 'Mécénat', rune: 'Rune' };
  function equipe(s) {
    const a = J.acces(s); if (!a.compagnie && !(a.guilde && J.guilde.nb(s)) && !s.equipe.length) return ''; const n = J.equipe.max(s), places = Array.from({ length: n }, (_, i) => s.equipe[i]);
    return `<div class="av-equipe${n > 2 ? ' is-trois' : ''}">${places.map((id, i) => { if (!id) return `<button class="k-plaque k-plaque--tole av-ami av-ami--vide" data-k="vide${i}" data-act="compagnie"><span class="av-place">${UI.ico('nav-heros', 48)}</span><span><b>Place libre</b><small>Choisir</small></span></button>`; const p = J.guilde.personne(s, id);
      return `<button class="k-plaque k-plaque--tole av-ami" data-k="${id}" data-act="compagnie" aria-label="${UI.txt(p.nom)}. ${UI.txt(p.texte)}">${J.guilde.est(s, id) ? UI.recrue(id, 64, { s, niv: J.guilde.niveauMembre(s, id) }) : UI.visage(id, 'neutre', 64, 'k-portrait--s')}<span><b>${n > 2 && UI.petitNom(id) ? UI.petitNom(id) : UI.txt(p.court)}</b><small>${UI.ico('role-' + p.role, 24)}${ROLES[p.role] || ''}</small></span><span class="k-jauge k-jauge--s av-role" data-fige data-id="${id}"><span class="k-jauge__plein"><i style="--v:0"></i></span></span></button>`; }).join('')}</div>`;
  }

  // ================================================================== 6. le butin de la zone
  /* tout ce que la zone peut apprendre : [plan, appris, par qui] */
  function lecons(s, z) {
    const l = ['armure', 'casque', 'anneau'].map((k) => [{ slot: k, t: z }, !!s.plans[k + z], 0]); if (z === 1) l.push([{ slot: 'arme', famille: 'jumelles', t: z }, !!s.familles.jumelles, 0]); if (z === 2) l.push([{ slot: 'arme', famille: 'lance', t: z }, !!s.familles.lance, 0]);
    if (z === 0) l.push([{ slot: 'arme', famille: 'masse', t: z }, !!s.familles.masse, 1]); l.push([{ slot: 'arme', famille: 'lame', t: z + 1 }, !!s.plans['arme' + (z + 1)], 1]); return l;
  }
  function butin(s, z) {
    const g = J.zone(z), n = lire(s.composants, z), k = lire(s.noyaux, z), l = lecons(s, z), reste = l.filter((x) => !x[1]), nom = (o, q) => UI.txt(q > 1 ? o.pluriel : o.nom);
    return `<section class="k-plaque k-plaque--tole av-butin" data-k="butin${z}"><p class="k-petit">${UI.txt(g.texte)}</p><ul class="av-poche"><li>${UI.ico(UI.icoMatiere('composant', z), 32)}<b>${UI.n(n)}</b><small>${nom(g.composant, n)}</small></li><li>${UI.ico(UI.icoMatiere('noyau', z), 32)}<b>${UI.n(k)}</b><small>${nom(g.noyau, k)}</small></li></ul>
      ${reste.length ? `<h3 class="k-tete">Plans à arracher ici<span class="k-petit">${l.length - reste.length}/${l.length}</span></h3><ul class="av-plans">${l.map(([p, ok, boss]) => `<li class="${ok ? 'is-su' : ''}" aria-label="${ok ? UI.nomPlan(p) : boss ? 'Plan inconnu, gardé par le boss' : 'Plan inconnu, gardé par les monstres'}">${UI.icoPlan(Object.assign({}, p, { t: Math.min(9, p.t) }), 48)}${ok ? UI.ico('coche', 16) : boss ? UI.ico('crane', 16) : ''}</li>`).join('')}</ul>` : ''}
      ${C.tenue(s, z) ? `<p class="av-tenue">${UI.ico('sceau', 24)}<span>Avant-poste équipé : ${UI.pct(R.avantPoste.bonus)} de composants en plus</span></p>` : ''}</section>`;
  }

  // ================================================================== la carte : toutes les zones ouvertes, d'un seul coup d'œil
  UI.feuille('carte', { titre: 'La carte', rendre(s) {
    const q = s.chasse, l = []; for (let z = q.zoneMax; z >= 0; z--) { const g = J.zone(z), n = lire(q.boss, z), som = Math.max(1, lire(q.sommet, z)); l.push(`<button class="k-rangee av-lieu" data-k="z${z}" data-act="partir" data-z="${z}"${z === q.zone ? ' aria-current="true"' : ''}>${UI.ico('zone-' + g.id, 32)}<span>${UI.txt(g.nom)}<small>${n ? `${UI.txt(D.boss[g.boss].nom)} : vaincu${D.boss[g.boss].g === 'f' ? 'e' : ''}` : som >= 10 ? 'La porte est ouverte' : `Étape ${som} sur 9`}</small></span>${z === q.zone ? '<b class="t-or">Ici</b>' : n ? UI.ico('coche', 16) : ''}</button>`); }
    return `${UI.enTete('La carte')}<div>${l.join('')}</div>`;
  }, actions: { partir(d, el) { if (UI.tente(C.aller(UI.s, +d.z, null, false), el)) { UI.fermer(); hautDePage(); } } } });

  // ================================================================== l'écran
  const panneau = () => UI.app && UI.app.querySelector('.k-panneau'), hautDePage = () => { const p = panneau(); if (p) p.scrollTop = 0; };
  const versAffiche = () => root.setTimeout(() => { const p = panneau(), a = p && p.querySelector('.av-affiche, .av-ombre'); if (a) p.scrollTop = Math.max(0, a.offsetTop - p.offsetTop - 4); }, 60);
  /* tout premiers pas : rien que la scène, un conseil et le chemin */
  const premier = (s) => !s.chasse.zoneMax && lire(s.chasse.sommet, 0) <= 1 && s.vie < 2;
  const defier = (el) => { const z = UI.s.chasse.zone; if (UI.defier) UI.defier(z, el); else UI.tente(C.defier(UI.s, z), el); };
  UI.ecran('aventure', {
    musique: 'route', part: 0.36, petit: 160, continu: true,
    scene: () => ({ nom: 'aventure', params: {} }),
    rendre(s) {
      const z = s.chasse.zone, tech = armee(s), ouverte = C.porteOuverte(s, z), battu = lire(s.chasse.boss, z) > 0, debut = premier(s);
      const aide = UI.aide('chasse') || (tech ? UI.aide('technique') : '') || (J.acces(s).compagnie ? UI.aide('equipe') : '') || (puits(z) ? UI.aide('puits') : ''), table = `<section class="k-plaque k-plaque--tole av-table" data-k="table">${chemin(s, z)}${s.chasse.ouverte ? vie() : ''}</section>`;
      if (debut) return zoneTete(s, z) + table + aide; const porte = ouverte ? affiche(s, z) : ombre(s, z), c = consignes(s, tech);
      return zoneTete(s, z) + table + (ouverte && !battu ? porte + aide + c + equipe(s) : aide + c + equipe(s) + (ouverte ? '' : porte)) + UI.ombres.plaque(s) + butin(s, z) + (battu && ouverte ? porte : '');
    },
    quai(s) {
      const z = s.chasse.zone, tech = armee(s), ouverte = C.porteOuverte(s, z), prete = tech && pleine(s), st = J.stats(s), t = D.familles[st.famille].technique; if (!tech && !ouverte) return '';
      const rond = (plein) => `<button class="av-tech${prete ? ' is-prete' : ''}${plein ? ' av-tech--large' : ''}" data-k="tech" data-act="technique" data-muet aria-label="${UI.txt(t.nom)}${prete ? ', prête' : ', la ferveur monte'}">${medaillon(s)}${plein ? `<span class="av-tech__t"><b>${UI.txt(t.nom)}</b><small>${prete ? (etat().lance ? 'Au prochain ennemi.' : 'Prête. Touche.') : UI.txt(t.texte)}</small></span>` : ''}</button>`;
      if (!ouverte) return rond(true); const v = etat().memo[z], n = lire(s.chasse.boss, z);
      return `<div class="av-quai">${tech ? rond(false) : ''}${UI.btn(n ? 'REVANCHE' : 'DÉFIER', { act: 'defier', cls: 'k-btn--chaud k-btn--forge k-btn--large av-defi', sous: !v ? 'On t’attend' : v.pret >= 1 ? 'Tu es prêt' : `Prêt à ${prets(v.pret)}, ${DEFI[mot(v.pret)[2]]}`, aria: `Défier ${D.boss[J.zone(z).boss].nom}${v ? `, prêt à ${Math.min(100, Math.floor(v.pret * 100))} %` : ''}` })}</div>`;
    },
    actions: {
      zone(d, el) { if (UI.tente(C.aller(UI.s, +d.z, null, false), el)) hautDePage(); },
      carte() { UI.ouvrir('carte'); },
      etape(d, el) { const s = UI.s, q = s.chasse, e = +d.e; if (e === q.etape) { C.fixer(s, !q.fixe); return; } UI.tente(C.aller(s, q.zone, e, e < Math.min(9, lire(q.sommet, q.zone))), el); },
      porte(d, el) { if (d.ferme) { KIT.choc(el); UI.avis(UI.texte('raisons.porte'), 'cadenas'); } else versAffiche(); },
      avancer() { C.fixer(UI.s, !UI.s.chasse.fixe); },
      auto() { C.techniqueAuto(UI.s, !UI.s.options.techniqueAuto); },
      technique(d, el) { if (!pleine(UI.s)) { KIT.choc(el); return; } const c = UI.s._c; KIT.etincelles(el, { n: 20 }); UI.vibre(30); if (c.phase === 'combat') UI.tente(C.technique(UI.s), el); else etat().lance = horloge(); },
      defier(d, el) { defier(el); },
      conseil(d) { if (d.id) UI.ouvrir('renforcer', { id: +d.id }) || UI.ouvrir('fiche', { id: +d.id }); else UI.aller('forge', 'enclume', { plan: JSON.parse(d.plan) }); },
      relever(d, el) { UI.ombres.relever(d, el); },
      trouve() { const l = etat().plans, x = l && l.shift(); if (x) UI.aller('forge', 'enclume', { plan: x.plan }); },
      compagnie() { const a = J.acces(UI.s); if (J.guilde.fondee(UI.s)) UI.ouvrir('compagnons', {}); else if (a.guilde) UI.aller('guilde', 'salle'); else if (a.compagnie) UI.aller('cite', 'compagnie'); },
    },
    /* un doigt sur la scène : une étincelle, sur le monstre touché ou sur le premier debout */
    toucher(id, ev, s) { const m = /^ennemi:(\d+)$/.exec(id || ''), r = C.etincelle(s, m ? +m[1] : undefined); if (r.ok && ev) UI.vibre(8); },
    /* un plan arraché à un monstre : il se montre là où le butin tombe, et mène à l'enclume */
    sur() {
      const l = etat().plans || [], x = l[0], o = UI.ombres.carte(UI.s); if (!x) return o; if (horloge() - x.t > 5000) { l.shift(); if (l[0]) l[0].t = horloge(); return o; }
      return `${o}<button class="k-papier av-trouve" data-k="plan${J.cle(x.plan.slot, x.plan.famille, x.plan.t)}" data-act="trouve">${UI.icoPlan(x.plan, 48)}<span><small>Plan trouvé</small><b>${UI.nomPlan(x.plan)}</b></span></button>`;
    },
    evenement(e, s) {
      if (e.type === 'recette' && e.plan) { const m = /^(\D+)(\d+)$/.exec(e.plan), l = (etat().plans = etat().plans || []); if (m && m[1] !== 'arme') l.push({ t: horloge(), plan: { slot: m[1], t: +m[2] } }); }
      if (e.type === 'repli') etat().repli = horloge(); else if (e.type === 'etape') { etat().repli = 0; const el = UI.app.querySelector('.av-chemin .is-ici button'); if (el && !UI.calme()) KIT.etincelles(el, { n: 8 }); }
      else if (e.type === 'recette') { const el = UI.app.querySelector('.av-plans'); if (el) KIT.etincelles(el, { n: 14 }); }
    },
    entrer(s, o) {
      const g = o.guide, z = o.zone != null ? o.zone : g && ['boss', 'preparer', 'front'].includes(g.id) ? g.zone : g && g.id === 'manque' ? g.manque.i : null; etat().repli = 0;
      if (z != null && z !== s.chasse.zone && z <= s.chasse.zoneMax) C.aller(s, z, null, false); if (g && g.id === 'preparer') versAffiche();
    },
  });

  // ================================================================== les jauges qui bougent : dix fois par seconde, seulement quand on les voit
  const met = (i, v) => { if (!i) return; v = v.toFixed(2); if (i._v !== v) { i._v = v; i.style.setProperty('--v', v); } };
  root.setInterval(() => {
    const s = UI.s, a = UI.app; if (!s || !a || UI.etat.lieu !== 'aventure' || UI.etat.mode || doc.hidden) return; const c = s._c; if (!c || c.mode !== 'chasse') return;
    const e = etat(); if (e.lance) { if (c.phase === 'combat' && pleine(s)) { e.lance = 0; C.technique(s); UI.rendre(); } else if (horloge() - e.lance > 5000 || !pleine(s)) e.lance = 0; } // demandée en chemin : elle part dès que l'ennemi est là
    const pv = a.querySelector('.av-pv'); if (pv) { const x = Math.min(c.h.max, Math.max(0, c.h.pv)), t = `${UI.n(x > 0 ? Math.max(1, x) : 0)} / ${UI.n(c.h.max)}`, b = pv.lastElementChild; met(pv.querySelector('i'), x / c.h.max); if (b.textContent !== t) b.textContent = t; pv.classList.toggle('is-bas', x < 0.3 * c.h.max); }
    const f = a.querySelector('.av-chaleur > i'); if (f) met(f, Math.min(1, c.h.ferveur / R.ferveur.max));
    a.querySelectorAll('.av-role').forEach((e) => { const m = c.amis.find((x) => x.id === e.dataset.id); met(e.querySelector('i'), m ? 1 - Math.max(0, Math.min(1, m.role / J.guilde.personne(UI.s, m.id).cadence)) : 0); });
  }, 100);
  dessiner();
})(typeof window !== 'undefined' ? window : globalThis);
