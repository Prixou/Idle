/* Interface, coque : le cadre commun à tous les écrans, la boucle, la navigation, la sauvegarde.
   Les écrans, les modes plein écran et les feuilles se déclarent avec UI.ecran, UI.mode et UI.feuille (docs/CONTRATS.md, section 9). */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, doc = root.document, SON = root.SON;

  // ================================================================== mémoire du navigateur : elle peut refuser
  const CLE = 'enclume-save', SECOURS = 'enclume-secours', REGLAGES = 'enclume-reglages';
  const memoire = (UI.memoire = {
    lire(k) { try { return root.localStorage.getItem(k); } catch (e) { return null; } },
    ecrire(k, v) { for (const lest of ['enclume-images', 'kit-atelier', null]) try { root.localStorage.setItem(k, v); return true; } catch (e) { if (!lest) break; memoire.oublier(lest); } return false; }, // plus de place : les images se redessinent, la partie non
    oublier(k) { try { root.localStorage.removeItem(k); } catch (e) { /* tant pis */ } },
  });

  /* le jeu ouvert deux fois : le dernier onglet touché tient la plume. Les autres n'écrivent plus rien, même en se fermant. */
  const PLUME = 'enclume-onglet', MOI = Date.now().toString(36) + Math.random().toString(36).slice(2, 8), aMoi = () => { const q = memoire.lire(PLUME); return !q || q === MOI; }, tenirPlume = () => { if (!memoire.ecrire(PLUME, MOI)) memoire.oublier(PLUME); };

  // ================================================================== réglages du joueur, à part de la partie
  const lireReglages = () => { try { return JSON.parse(memoire.lire(REGLAGES)) || {}; } catch (e) { return {}; } };
  UI.reglages = Object.assign({ musique: 0.5, effets: 0.8, vibre: true, texte: 100, assiste: false, calme: null }, lireReglages()); UI.reglages.vus = UI.reglages.vus || {};
  UI.garderReglages = () => memoire.ecrire(REGLAGES, JSON.stringify(UI.reglages));
  UI.regler = (champ, v) => { UI.reglages[champ] = v; appliquer(); UI.garderReglages(); UI.rendre(); };
  UI.vu = (id) => { if (UI.reglages.vus[id]) return false; UI.reglages.vus[id] = 1; UI.garderReglages(); UI.rendre(); return true; };
  function appliquer() {
    const r = UI.reglages; if (SON) SON.setVolumes({ effets: r.effets, musique: r.musique }); J.combat.assiste = !!r.assiste; KIT.reduit = r.calme; if (vue) vue.reduire(r.calme); else if (root.RIG) root.RIG.calme = r.calme;
    if (app) { app.style.setProperty('--zoom', r.texte / 100); app.classList.toggle('k--calme', UI.calme()); }
  }

  // ================================================================== registre
  const ecrans = (UI.ecrans = {}), modes = (UI.modes = {}), feuilles = (UI.feuilles = {}), ecoutes = [];
  UI.ecran = (id, d) => { ecrans[id] = d; }; UI.mode = (id, d) => { modes[id] = d; }; UI.feuille = (id, d) => { feuilles[id] = d; };
  UI.ecouter = (f) => { ecoutes.push(f); };                                                      // f(événement, partie)
  UI.actions = {};                                                                               // actions communes à tous les écrans
  const E = (UI.etat = { lieu: 'forge', sections: {}, mode: null, feuilles: [] });               // où l'on est. Les écrans y rangent leurs choix sous leur propre nom.

  // ================================================================== la page
  let app = null, vue = null, sale = true, hScene = 0, prec = 0, tic = 0, sauve = 0, cadre = 0, mur = 0, ecrit = null; const Z = {};
  UI.s = null; UI.partage = {};
  UI.rendre = () => { sale = true; };
  const LIEUX = [['mine', 'Mine'], ['aventure', 'Aventure'], ['forge', 'Forge'], ['heros', 'Héros'], ['guilde', 'Guilde'], ['cite', 'Cité']];
  function batir(hote) {
    app = UI.app = UI.cree(`<div class="k k-app j-app" style="touch-action:manipulation;-webkit-touch-callout:none"><header class="k-haut"></header>
      <section class="k-scene"><div class="j-vue"></div><div class="j-sur" data-z="sur"></div><div class="j-fil" data-z="fil"></div><p class="k-canal" data-z="canal" hidden></p></section><div class="k-rail"></div>
      <div class="j-sections" data-z="sections"></div><main class="k-panneau" data-z="panneau"></main><div class="k-quai" data-z="quai"></div><div class="j-mode" data-z="mode"></div><nav class="k-nav" data-z="nav" aria-label="Lieux"></nav></div>`);
    hote.textContent = ''; hote.append(app); app.querySelectorAll('[data-z]').forEach((e) => { Z[e.dataset.z] = e; }); Z.haut = app.firstElementChild; Z.scene = app.querySelector('.k-scene');
    if (root.Vue) { vue = UI.vue = root.Vue.creer(app.querySelector('.j-vue'), { hauteur: 240, reduit: UI.reglages.calme }); UI.partage = vue.partage; }
    KIT.defile(Z.panneau); appliquer(); gestes(); if (root.ResizeObserver) new root.ResizeObserver(() => { mesurer(); if (vue) vue.taille(); }).observe(app); mesurer();
  }
  /* La scène : 31 % de l'écran, 60 % pour une frappe ou un boss, 120 px sur un très petit écran. */
  /* Grand écran : la scène à gauche, le lieu à droite, les lieux en colonne. Un téléphone couché n'est pas un grand écran. */
  const GRAND = root.matchMedia ? root.matchMedia('(min-width: 900px) and (min-height: 480px)') : { matches: false };
  UI.large = () => GRAND.matches;
  /* le bouton chaud d'un mode, pour la barre d'espace ; chaudT dit depuis quand il est là, qu'un dernier coup de marteau ne le presse pas tout seul */
  let chaudB = null, chaudT = 0; const chaud = () => { const b = [...Z.mode.querySelectorAll('.k-btn--chaud')].find((x) => x.offsetParent && !x.disabled) || null; if (b !== chaudB) { chaudB = b; chaudT = performance.now(); } return b; };
  UI.mesurer = () => mesurer(); // un mode qui veut changer la hauteur de sa scène en route
  /* Au début, un lieu a peu à dire et l'écran est grand : la scène prend la place vide. Décidé en arrivant ; ensuite elle ne fait que rendre ce qu'il faut. */
  const amples = {}, base = (e, H) => (H < 620 ? (e && e.petit) || 120 : Math.min(300, H * ((e && e.part) || 0.31))), hauteurLieu = (e, H) => base(e, H) + (H < 620 ? 0 : amples[Object.keys(ecrans).find((l) => ecrans[l] === e)] || 0); let arrive = true;
  function respirer(onglets) {
    const H = app.clientHeight, p = Z.panneau, d = p.lastElementChild, l = E.lieu; let v = 0;
    if (H >= 620 && !onglets && d && !UI.large()) { const r = p.getBoundingClientRect(), b0 = base(ecrans[l], H), libre = r.height + Z.scene.getBoundingClientRect().height - b0 - (d.getBoundingClientRect().bottom - r.top + p.scrollTop) - 16; v = Math.max(0, Math.floor(Math.min(libre, H * 0.52 - b0) / 32) * 32); }
    if (arrive || v < (amples[l] || 0)) amples[l] = v; arrive = false; mesurer(true);
  }
  let enPlace = false; // au tout premier affichage, l'écran titre est déjà à sa taille : rien ne grandit
  function mesurer(muet) { // muet : la vue prendra sa hauteur avec sa prochaine scène, au rendu qui suit
    const H = app.clientHeight || 700, m = E.mode; let h = m ? (m.def.hauteur ? m.def.hauteur(H, m.params) : H * 0.6) : hauteurLieu(ecrans[E.lieu], H); if (UI.large()) h = H - (!m ? 48 : m.nom === 'recit' ? 184 : 0); app.classList.toggle('j-large', UI.large()); h = Math.round(h / 2) * 2;
    if (h !== hScene) { Z.scene.style.transition = !enPlace || h < hScene ? 'none' : ''; hScene = h; Z.scene.style.height = h + 'px'; app.style.setProperty('--scene', h + 'px'); } if (vue && !muet) vue.hauteur(h);
  }

  // ================================================================== rendu : du texte HTML, comparé à ce qui est affiché
  const zone = (n, html) => { const z = Z[n]; if (!UI.poser(z, html || '')) return false; z.hidden = !html; return true; };
  const section = () => { const e = ecrans[E.lieu], l = e && e.sections ? e.sections(UI.s) : []; const v = E.sections[E.lieu]; return l.some((x) => x[0] === v) ? v : l.length ? l[0][0] : null; };
  UI.section = section;
  function haut(s) {
    const n = J.niveau(s), a = J.xpDuNiveau(n), b = J.xpDuNiveau(n + 1);
    return `<button class="k-niveau" data-act="niveau" aria-label="Niveau de forge ${n}"><b class="k-niveau__n">${n}</b><span class="k-niveau__l">Forge</span>${UI.jauge((s.xp - a) / (b - a), 'k-jauge--s')}</button>
      <div class="k-bourse" role="img" aria-label="Or">${UI.ico('or', 24)}<span data-fige class="j-or"></span></div>${s.eclats || s.classe ? `<div class="k-bourse k-bourse--poussiere" role="img" aria-label="Éclats">${UI.ico('eclats', 24)}<span>${UI.n(s.eclats)}</span></div>` : ''}
      <button class="k-btn k-btn--nu" data-act="reglages" aria-label="Réglages">${KIT.ico('reglages-laiton')}</button>`;
  }
  const NEUF = '<em class="k-pastille k-pastille--or j-neuf" aria-label="nouveau">!</em>';
  function nav(s, acces, p) {
    const l = LIEUX.filter(([id]) => acces[id] && ecrans[id]); if (l.length < 2) return '';
    return l.map(([id, nom], i) => `<button class="k-nav__b" data-touche="${i + 1}" data-k="${id}" data-act="aller" data-lieu="${id}"${id === E.lieu ? ' aria-current="page"' : ''}>${UI.ico('nav-' + id, 48)}<span>${nom}</span>${id === E.lieu ? '' : !UI.reglages.vus['lieu-' + id] ? NEUF : p[id] ? `<em class="k-pastille k-pastille--or" aria-label="${p[id]} à voir">${p[id]}</em>` : ''}</button>`).join('');
  }
  let guide = null, guideT = -1e9, cadreVu = '';
  UI.guide = () => { const t = cadre; if (!guide || t - guideT > 500 || t < guideT) { guide = J.guide(UI.s); guideT = t; } return guide; };
  function rendre() {
    sale = false; const s = UI.s; if (!s || !app) return; const m = E.mode, e = ecrans[E.lieu]; app.dataset.mode = m ? m.nom : ''; app.dataset.lieu = E.lieu;
    if (m) { zone('mode', m.def.rendre ? m.def.rendre(s, m.params) : ''); chaud(); zone('sur', m.def.sur ? m.def.sur(s, m.params) : ''); } else if (e) {
      const acces = J.acces(s), p = J.pastilles(s), sec = section(), l = e.sections ? e.sections(s) : []; UI.poser(Z.haut, haut(s)); zone('mode', '');
      const g = UI.guide(); zone('fil', g ? `<button class="k-enseigne j-guide" data-act="suivre"><span>${UI.phraseGuide(g)}</span></button>${s.histoire.faits.intro ? `<button class="j-histoire" data-act="histoire" aria-label="L’histoire">${UI.ico('parchemin', 32)}</button>` : ''}` : '');
      zone('sections', l.length > 1 ? `<div class="k-puces" role="tablist">${l.map(([id, nom, n]) => `<button class="k-puce" role="tab" data-k="${id}" data-act="section" data-section="${id}" aria-pressed="${id === sec}">${nom}${n && id !== sec ? `<em class="k-pastille k-pastille--or">${n}</em>` : ''}</button>`).join('')}</div>` : '');
      zone('panneau', e.rendre ? e.rendre(s, sec) : ''); Z.panneau.hidden = false; zone('quai', e.quai ? e.quai(s, sec) : ''); zone('sur', e.sur ? e.sur(s, sec) : ''); zone('nav', nav(s, acces, p)); if (e.apres) e.apres(s, sec);
      respirer(l.length > 1); if (Z.panneau.kSuite) Z.panneau.kSuite();
    }
    if (vue) { const c = m ? m.def.scene && m.def.scene(s, m.params) : e && e.scene && e.scene(s, section()); if (c) vue.scene(c.nom, c.params, hScene); else vue.hauteur(hScene); }
    app.classList.toggle('j-plein', !!m && Z.mode.hidden); const cadre2 = (m ? m.nom : '') + Z.mode.hidden; if (UI.large() && cadre2 !== cadreVu) { cadreVu = cadre2; mesurer(); if (vue) vue.taille(); } // un mode sans commandes prend tout l'écran
    const f = E.feuilles[E.feuilles.length - 1]; if (f && !f.clos) { UI.poser(f.corps, f.def.rendre(s, f.params) || ''); const h = f.def.pied ? f.def.pied(s, f.params) : ''; UI.poser(f.pied, h || ''); f.pied.hidden = !h; }
    compteOr(1);
  }
  // l'or roule jusqu'à sa valeur
  let orVu = null; function compteOr(k, dt) { const el = Z.haut && Z.haut.querySelector('.j-or'); if (!el || !UI.s) return; const v = UI.s.or; if (orVu == null || UI.calme() || Math.abs(v - orVu) < 1) orVu = v; else if (!k) orVu += (v - orVu) * (1 - Math.pow(0.84, dt * 60)); const t = UI.n(orVu); if (el.textContent !== t) el.textContent = t; }

  // ================================================================== aller et venir
  UI.aller = (lieu, sec, o) => {
    if (!ecrans[lieu]) return; if (E.mode) UI.sortir(); UI.fermerTout(); const av = E.lieu, avS = section(); if (lieu !== av && ecrans[av] && ecrans[av].sortir) ecrans[av].sortir(UI.s);
    E.lieu = lieu; if (sec) E.sections[lieu] = sec; if (lieu !== av || section() !== avS) { Z.panneau.textContent = ''; Z.panneau._h = null; Z.panneau.scrollTop = 0; if (lieu !== av) UI.son('onglet'); }
    UI.reglages.vus['lieu-' + lieu] = 1; if (ecrans[lieu].entrer) ecrans[lieu].entrer(UI.s, o || {}); musique(); if (lieu !== av) arrive = true; mesurer(true); guideT = -1e9; rendre();
  };
  /* un mode plein écran : frappe, combat, récit… La scène prend 60 % de la hauteur, le reste est au mode. */
  UI.entrer = (nom, params) => { const def = modes[nom]; if (!def) return false; UI.fermerTout(); if (E.mode) quitter(); E.mode = { nom, def, params: params || {} }; Z.mode.textContent = ''; Z.mode._h = null; Z.sur.textContent = ''; Z.sur._h = null; mesurer(true); if (def.entrer) def.entrer(UI.s, E.mode.params); musique(); rendre(); return true; };
  const quitter = () => { const m = E.mode; E.mode = null; if (m && m.def.sortir) m.def.sortir(UI.s, m.params); };
  UI.sortir = () => { if (!E.mode) return; quitter(); Z.sur.textContent = ''; Z.sur._h = null; arrive = true; mesurer(true); musique(); guideT = -1e9; rendre(); };
  /* une feuille qui monte du bas. Elles peuvent s'empiler. */
  UI.ouvrir = (nom, params) => {
    const def = feuilles[nom]; if (!def) return null; const f = { nom, def, params: params || {} }, t = KIT.tiroir('', { titre: def.titre || nom, pied: ' ', hote: app, fermeture: () => { f.clos = true; const i = E.feuilles.indexOf(f); if (i >= 0) E.feuilles.splice(i, 1); if (def.sortir) def.sortir(UI.s, f.params); sale = true; } });
    f.el = t.el; f.ferme = t.ferme; f.corps = t.el.querySelector('.k-tiroir__corps'); f.pied = t.el.querySelector('.k-tiroir__pied'); f.pied.textContent = ''; t.el.classList.add('j-feuille'); if (def.cls) t.el.classList.add(def.cls);
    E.feuilles.push(f); if (def.entrer) def.entrer(UI.s, f.params); UI.son('onglet'); rendre(); setTimeout(() => { if (!f.clos && KIT.defile) KIT.defile(f.corps); }, 30); return f; // l'ombre « il reste à lire »
  };
  UI.fermer = () => { const f = E.feuilles[E.feuilles.length - 1]; if (f) f.ferme(); };
  UI.fermerTout = () => { while (E.feuilles.length) E.feuilles[E.feuilles.length - 1].ferme(); };
  /* suivre le fil rouge : aller au bon endroit et tout préparer, sans agir à la place du joueur */
  UI.suivre = (g) => {
    const ou = g.ou, plan = g.plan; if (ou === 'enclume') return UI.entrer('frappe', { reprise: true });
    if (ou === 'visite') { UI.aller('forge', 'enclume'); return UI.ouvrir('visite', { id: g.visite }); }
    const but = { sac: ['heros', 'sac'], heros: ['heros', UI.large() ? 'sac' : 'equipement'], cuivre: ['forge', 'enclume'], forge: ['forge', 'enclume'], dette: ['forge', 'enclume'], atelier: ['forge', 'atelier'], auto: ['forge', 'auto'], compagnie: J.acces(UI.s).guilde ? ['guilde', 'membres'] : ['cite', 'compagnie'], guilde: ['guilde', 'salle'], membres: ['guilde', 'membres'], expeditions: ['guilde', 'expeditions'], appel: ['guilde', 'appel'], quetes: ['guilde', 'quetes'], registre: ['guilde', 'registre'], comptoir: ['cite', 'comptoir'], classement: ['cite', 'classement'], chantiers: ['cite', 'chantiers'], aventure: ['aventure'], mine: ['mine'], orvane: ['forge', 'orvane'], creuset: ['forge', 'creuset'], contrats: ['cite', 'contrats'] }[ou] || ['forge'];
    UI.aller(but[0], but[1], Object.assign({ guide: g }, plan ? { plan } : {}, g.id === 'commande' ? { commande: g.commande } : g.arme ? { arme: g.arme } : g.id === 'souffler' ? { souffler: true } : ou === 'quetes' && g.qui ? { quete: g.qui } : {})); if (g.objet && ou === 'heros') UI.ouvrir(g.id === 'renforcer' ? 'renforcer' : 'fiche', { id: g.objet });
  };

  // ================================================================== le doigt
  const DANS = 'button, a, input, textarea, select, label, [data-act], .k-modale, .k-tiroir, .k-voile, .k-avis-pile'; let appui = null;
  const chercher = (nom) => { const f = E.feuilles[E.feuilles.length - 1], m = E.mode, e = ecrans[E.lieu]; for (const l of [f && f.def.actions, m && m.def.actions, !m && e && e.actions, UI.actions]) if (l && l[nom]) return l[nom]; return null; };
  UI.agir = (nom, d, el, ev) => { const f = chercher(nom); if (!f) { console.warn('action inconnue : ' + nom); return; } f(d || {}, el || null, ev || null); sale = true; guideT = -1e9; sauve = Math.max(sauve, 8); };
  /* une réponse du moteur : vrai si c'est fait ; sinon le bouton tressaille et dit pourquoi */
  UI.tente = (r, el, son) => { if (r && r.ok) { if (son) UI.son(son); return true; } UI.son('erreur'); if (el) KIT.choc(el); UI.avis(UI.raison(r), 'info'); return false; };
  /* deux touchers trop proches au même endroit, et la page a changé entre les deux : le second visait ce qui n'est plus là */
  const REBOND = 240, vise = (c) => c.closest('button, [data-act], input, textarea, label, .k-voile'); let coup = null;
  const rebond = (e) => { const c = coup; return !!c && e.clientX + e.clientY > 0 && e.timeStamp - c.t < REBOND && Math.hypot(e.clientX - c.x, e.clientY - c.y) < 24 && vise(e.target) !== c.el; };
  function lacher(e) { if (!appui || (e && e.pointerId != null && appui.doigt != null && e.pointerId !== appui.doigt)) return; clearInterval(appui.id); cancelAnimationFrame(appui.im); if (appui.el) { appui.el.classList.remove('is-bas'); appui.el.style.removeProperty('--v'); } appui = null; }
  function gestes() {
    app.addEventListener('pointerdown', (e) => {
      if (SON) SON.unlock(); lacher(); const c = e.target, tenir = c.closest('[data-tenir]'), long = c.closest('[data-maintien]'), chaud = c.closest('.k-btn--chaud'); if (!aMoi()) { ailleurs(); tenirPlume(); } if (!E.mode && rebond(e)) return; if (chaud && !chaud.disabled) KIT.etincelles(chaud);
      if (tenir && !tenir.disabled) { // action répétée tant que le doigt reste posé
        const nom = tenir.dataset.tenir, d = Object.assign({}, tenir.dataset); let n = 0; const a = (appui = { el: null, doigt: e.pointerId }); a.id = setInterval(() => { if (!tenir.isConnected || tenir.disabled) { lacher(); return; } if (n++ < 2) return; UI.agir(nom, d, null, null); }, 125); UI.agir(nom, d, tenir, e); return; // le bouton a disparu sous le doigt : on s'arrête
      }
      if (long && !long.disabled) { // appui long pour confirmer
        const t0 = performance.now(), D2 = +long.dataset.maintien, nom = long.dataset.act, a = (appui = { el: long, doigt: e.pointerId }); long.classList.add('is-bas');
        const pas = (t) => { if (appui !== a) return; if (!long.isConnected || long.disabled) { lacher(); return; } const v = Math.min(1, (t - t0) / D2); long.style.setProperty('--v', v.toFixed(3)); if (v < 1) { a.im = requestAnimationFrame(pas); return; } lacher(); KIT.etincelles(long, { n: 24 }); UI.agir(nom, Object.assign({}, long.dataset), long, e); }; a.im = requestAnimationFrame(pas); return;
      }
      if (c.closest(DANS)) return; const m = E.mode; if (m) { if (m.def.pointe) { m.def.pointe(e, UI.s, m.params); sale = true; } return; }
      if (c.closest('.k-scene') && vue) { // toucher la scène : l'écran décide, et peut demander que ça continue
        const ec = ecrans[E.lieu]; if (!ec || !ec.toucher) return; const a = (appui = { el: null, doigt: e.pointerId, x: e.clientX, y: e.clientY }), va = (ev) => { const id = vue.toucher(a.x, a.y); if (id != null || ec.continu) { ec.toucher(id, ev, UI.s); sale = true; } }; va(e); if (ec.continu) a.id = setInterval(() => va(null), 125);
      }
    });
    // le son ne se débloque, sur téléphone, qu'au doigt relevé ; au clavier, espace et entrée frappent comme le doigt
    for (const n of ['pointerup', 'touchend', 'click', 'keydown']) root.addEventListener(n, () => { if (SON) SON.unlock(); }, { passive: true });
    doc.addEventListener('keydown', (e) => { const m = E.mode; if (!m || !m.def.pointe || e.repeat || ![' ', 'Enter'].includes(e.key) || e.target.closest('button, input, textarea, .k-modale, .k-tiroir')) return; e.preventDefault(); const b = chaud(); if (b) { if (performance.now() - chaudT > 450) b.click(); return; } m.def.pointe(e, UI.s, m.params); sale = true; });
    /* clavier : 1 à 6 les lieux, ← → les sections, espace le bouton chaud, Échap ferme ce qui est ouvert */
    doc.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented || e.target.closest('input, textarea, select') || app.querySelector('.k-modale:not(.sort)')) return; const clic = (el) => { if (!el || el.disabled) return; e.preventDefault(); if (el.dataset.maintien) KIT.choc(el); else if (el.dataset.tenir) UI.agir(el.dataset.tenir, Object.assign({}, el.dataset), el, null); else el.click(); };
      if (e.key === 'Escape') { if (E.feuilles.length) { e.preventDefault(); UI.fermer(); } return; } if (E.mode) { if (/^t$/i.test(e.key)) clic(Z.mode.querySelector('[data-act=technique]')); else if (e.key === ' ' || e.key === 'Enter') clic(chaud()); return; }
      if (e.key === ' ' && !e.target.closest('button')) return clic([...(E.feuilles.length ? E.feuilles[E.feuilles.length - 1].el : app).querySelectorAll('.k-btn--chaud')].find((b) => b.offsetParent && !b.disabled)); if (E.feuilles.length) return;
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code); if (n) return clic(Z.nav.querySelector(`[data-touche="${n[1]}"]`));
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const l = [...Z.sections.querySelectorAll('.k-puce')], i = l.findIndex((b) => b.getAttribute('aria-pressed') === 'true'); if (i >= 0) clic(l[(i + (e.key === 'ArrowRight' ? 1 : l.length - 1)) % l.length]); }
    });
    /* souris : un bouton sans texte dit son nom au survol */
    app.addEventListener('pointerover', (e) => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[aria-label]'); if (el && el.matches('button, [role=img], [role=switch], a') && !el.title && !/[a-zà-ÿ]{3}/i.test(el.textContent)) el.title = el.getAttribute('aria-label'); });
    doc.addEventListener('gesturestart', (e) => e.preventDefault());
    app.addEventListener('pointermove', (e) => { if (appui && appui.x != null && e.pointerId === appui.doigt) { appui.x = e.clientX; appui.y = e.clientY; } }); for (const n of ['pointerup', 'pointercancel']) root.addEventListener(n, lacher); app.addEventListener('contextmenu', (e) => { if (!e.target.closest('input, textarea')) e.preventDefault(); });
    app.addEventListener('click', (e) => { if (rebond(e)) { coup.t = e.timeStamp; e.stopImmediatePropagation(); e.preventDefault(); return; } coup = { t: e.timeStamp, x: e.clientX, y: e.clientY, el: vise(e.target) }; }, true);
    app.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (!el || el.disabled || el.closest('.sort') || el.dataset.maintien || el.getAttribute('aria-disabled') === 'true') return; UI.agir(el.dataset.act, Object.assign({}, el.dataset), el, e); if (!el.dataset.muet) UI.son('clic'); });
    app.addEventListener('input', (e) => { const el = e.target.closest('[data-saisie]'); if (el) { const f = chercher(el.dataset.saisie); if (f) f(Object.assign({ valeur: el.value }, el.dataset), el, e); if (el.type === 'range' && el.parentElement) el.parentElement.style.setProperty('--v', (el.value - el.min) / (el.max - el.min || 1)); } });
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) { lacher(); UI.sauver(); if (SON) SON.pause(); } else { if (SON) SON.resume(); ailleurs(); tenirPlume(); revenir(); } }); root.addEventListener('pagehide', () => UI.sauver());
  }
  /* pour juger un geste au plus juste : secondes écoulées entre l'heure du combat et l'instant exact du toucher */
  UI.decalage = (ev) => (UI.s._reste || 0) + Math.max(-0.2, Math.min(0.2, ((ev ? ev.timeStamp : performance.now()) - cadre) / 1000));

  // ================================================================== sons, vibrations, avis
  UI.son = (nom, o) => { if (SON) SON.play(nom, o); };
  UI.vibre = (ms) => { if (UI.reglages.vibre && root.navigator && root.navigator.vibrate) try { root.navigator.vibrate(ms); } catch (e) { /* refusé */ } };
  UI.avis = (texte, ico = 'info') => { KIT.avis('', { hote: app, texteHtml: texte, icoHtml: UI.ico(ico, 24) }); };
  /* la fenêtre bleue. { message, objet: html ou icône, nom, sous, rarete, lignes: [[icône, libellé, valeur]], note, bouton }. Rend une promesse : elle est fermée */
  UI.systeme = (o) => { UI.son('systeme'); return KIT.systeme(Object.assign({ hote: app }, o, o.lignes ? { lignes: o.lignes.map(([i, l, v]) => [String(i)[0] === '<' ? i : UI.ico(i, 24), l, v]) } : {})); };
  /* une question avant un geste sans retour. Rend une promesse : vrai ou faux */
  UI.demander = (o) => KIT.boite(Object.assign({ hote: app }, o));
  const musique = () => { if (!SON) return; const m = E.mode, e = ecrans[E.lieu]; const nom = m && m.def.musique !== undefined ? (typeof m.def.musique === 'function' ? m.def.musique(m.params) : m.def.musique) : (e && e.musique) || 'forge'; SON.music(nom); };
  UI.musique = musique;

  // ================================================================== grands moments : un par un, quand le joueur n'est pas occupé
  const file = []; let enCours = false;
  UI.libre = () => !E.mode && !E.feuilles.length && !enCours && !appui && !app.querySelector('.k-modale:not(.sort)');
  /* f : fonction qui montre quelque chose et rend une promesse, tenue quand c'est fini */
  UI.moment = (f) => { file.push(f); };
  function moments() { if (!file.length || !UI.libre()) return; enCours = true; const f = file.shift(); Promise.resolve().then(f).catch((e) => console.error(e)).then(() => { enCours = false; sale = true; }); }

  // ================================================================== la partie : lire, garder, reprendre
  UI.sauver = () => { const s = UI.s; sauve = 0; if (!s || UI.sansSauver || !aMoi()) return false; s.vu = Date.now(); const ok = memoire.ecrire(CLE, (ecrit = J.ecrire(s))); UI.sansMemoire = !ok; return ok; };
  function charger() {
    const txt = (ecrit = memoire.lire(CLE)); let s = null;
    if (txt) { try { s = J.relire(txt, Date.now()); } catch (e) { console.error(e); } if (s && !/"v":2/.test(txt.slice(0, 40)) && !memoire.lire('enclume-v1')) memoire.ecrire('enclume-v1', txt); if (s) memoire.ecrire(SECOURS, txt); else { memoire.ecrire('enclume-illisible', txt); const sec = memoire.lire(SECOURS); if (sec) try { s = J.relire(sec, Date.now()); } catch (e) { console.error(e); } } }
    return s;
  }
  UI.prendre = (s) => { UI.s = s; J.noms.appliquer(s); if (s.enclume && s.enclume.phase === 'fini') J.forge.ranger(s); E.sections = {}; E.lieu = 'forge'; for (const k in E) if (!['lieu', 'sections', 'mode', 'feuilles'].includes(k)) delete E[k]; orVu = null; guide = null; file.length = 0; if (vue) vue.etat(s); if (UI.apresPrise) UI.apresPrise(s); sale = true; };
  UI.recommencer = () => { UI.reglages.vus = {}; UI.garderReglages(); const n = J.nouvelle(Date.now()); if (UI.s) n.noms = UI.s.noms; UI.prendre(n); UI.sauver(); }; // les noms choisis restent
  /* le jeu ouvert dans deux onglets : celui qu'on regarde reprend toujours la partie la plus récente */
  function ailleurs() { if (UI.sansSauver) return; const txt = memoire.lire(CLE); if (!txt || txt === ecrit) return; try { const s = J.relire(txt, Date.now()); if (s && s.vu >= UI.s.vu) { if (E.mode) UI.sortir(); UI.fermerTout(); ecrit = txt; UI.prendre(s); } } catch (e) { console.error(e); } }
  /* le temps passé ailleurs : quelques instants se rejouent, une vraie absence se raconte. Un boss ou un rival, lui, attend sans frapper. */
  function revenir() {
    const s = UI.s; if (!s) return; const t = (Date.now() - s.vu) / 1000; prec = performance.now(); mur = Date.now(); if (!(t > 1)) return; s.vu = mur; const c = s._c, duel = !!c && !!c.boss && c.phase !== 'fini', r = J.absence(s, t); // mur : la boucle ne doit pas compter la même absence une seconde fois
     if (r) { if (t > 300 && UI.retour) UI.moment(() => UI.retour(r)); } else if (!duel) for (let x = Math.min(t, 60); x > 0; x -= 0.25) J.avancer(s, Math.min(0.25, x)); sale = true;
  }

  /* les lieux ouverts sont peints d'avance, un par un, tant que rien d'important ne se passe : changer d'onglet ne montre pas de noir */
  let repos = 0; const peints = {};
  function devancer(dt) {
    if (!vue || (E.mode && E.mode.nom !== 'recit') || E.feuilles.length || (repos += dt) < 2) return; repos = 0; const s = UI.s, a = J.acces(s), H = app.clientHeight || 700;
    for (const l of ['aventure', 'forge', 'heros', 'mine', 'cite', 'guilde']) {
      if (!(a[l] || (l === 'aventure' && s.forges)) || l === E.lieu || !ecrans[l]) continue; const h = Math.round(hauteurLieu(ecrans[l], H) / 2) * 2, k = [l, h, l === 'aventure' ? s.chasse.zone : l === 'mine' ? s.chasse.zoneMax : 0].join();
      if (!peints[k] && vue.prechauffer(l, {}, h, l === 'heros' && UI.large() ? app.clientWidth - 104 : undefined)) { peints[k] = 1; return; }
    }
  }

  // ================================================================== la boucle
  let averti = false; const panne = (e) => { if (UI.derniereErreur !== e.message) { UI.derniereErreur = e.message; console.error(e); } };
  function boucle(t) {
    root.requestAnimationFrame(boucle); const dt = Math.max(0, Math.min(0.1, (t - prec) / 1000)); prec = t; const s = UI.s, m0 = Date.now(), trou = mur && m0 - mur > 5000; if (!s || doc.hidden) return; if (trou) { s.vu = mur; mur = m0; revenir(); return; } mur = m0; // un trou de plus de 5 s : le téléphone dormait
    try {
      cadre = t; const m = E.mode; if (!(m && m.def.arrete)) { J.combat.direct = !!(m ? m.def.combat : E.lieu === 'aventure'); try { J.avancer(s, dt); } catch (e) { panne(e); } } // une règle qui casse ne doit figer ni l'écran ni la sauvegarde
      const ev = J.evenements(s); if (ev.length) { if (vue) vue.evenements(ev); for (const e of ev) { if (UI.sonDe) UI.sonDe(e, s); if (E.mode && E.mode.def.evenement) E.mode.def.evenement(e, s, E.mode.params); const ec = ecrans[E.lieu]; if (ec && ec.evenement) ec.evenement(e, s); for (const f of ecoutes) f(e, s); } sale = true; }
      const h = new Date(); UI.partage.heure = h.getHours() + h.getMinutes() / 60;
      if (E.mode && E.mode.def.image) E.mode.def.image(dt, t, s, E.mode.params); if (vue) vue.image(dt); tic += dt; if (sale || tic >= 0.25) { tic = 0; rendre(); } else compteOr(0, dt); moments(); devancer(dt); if (UI.sansMemoire && !averti && s.joue > 60 && UI.libre()) { averti = true; KIT.avis('', { hote: app, duree: 7000, texteHtml: UI.txt('Ici, rien ne se garde. Avant de partir, prends ton code dans les réglages.'), icoHtml: UI.ico('info', 24) }); }
    } catch (e) { panne(e); }
    sauve += dt; if (sauve > 10) UI.sauver();
  }

  // ================================================================== actions communes
  Object.assign(UI.actions, {
    aller: (d) => UI.aller(d.lieu, d.section), section: (d) => UI.aller(E.lieu, d.section), suivre: () => UI.suivre(UI.guide()), fermer: () => UI.fermer(), vu: (d) => UI.vu(d.id),
    fiche: (d) => { UI.ouvrir('fiche', { id: +d.id }); }, reglages: () => { UI.ouvrir('reglages'); }, histoire: () => { UI.ouvrir('histoire'); }, niveau: () => { UI.ouvrir('niveau') || UI.aller('heros', 'livre'); },
  });

  // ================================================================== départ
  UI.demarrer = (hote) => { batir(hote); tenirPlume(); const s = charger(); UI.nouveau = !s; UI.prendre(s || J.nouvelle(Date.now())); if (s) revenir(); UI.sauver(); if (modes.titre) UI.entrer('titre'); rendre(); root.requestAnimationFrame((t) => { prec = t; enPlace = true; boucle(t); }); };
})(typeof window !== 'undefined' ? window : globalThis);
