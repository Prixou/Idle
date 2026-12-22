/* Un joueur automatique : il part d'une partie neuve (ou d'une partie d'essai), suit le fil rouge, touche les vrais boutons, frappe et pare avec la main d'un joueur moyen.
   node outils/joueur.js [secondes réelles=50] [dossier des images] [partie=neuve] [taille=390x664] [vitesse=6] [main=40 (écart type de ses frappes, en ms)]
   Il raconte ce qui se passe, photographie chaque écran nouveau, et dit s'il reste coincé. Le temps du jeu est accéléré hors des frappes et des boss. */
'use strict';
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), RAC = path.join(__dirname, '..'), PAGE = 'file://' + path.join(RAC, fs.existsSync(path.join(RAC, 'v2.html')) ? 'v2.html' : 'index.html');
const [, , DUREE = 50, DOS = '', PARTIE = 'neuve', TAILLE = '390x664', VITESSE = 6, MAIN = 40] = process.argv, [w, h] = TAILLE.split('x').map(Number);
const DANS = () => { // ce qui tourne dans la page
  const R = (window.ROBOT = { vitesse: 6, main: 40, t: 0, guides: {}, essais: new Map(), attente: 0 }), vu = (e) => { const r = e.getBoundingClientRect(); if (r.width < 4 || r.height < 4) return null; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return null; const t = document.elementFromPoint(x, y); return t && (e.contains(t) || t.contains(e)) ? { x, y } : null; };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()), app = () => document.querySelector('.j-app');
  const tape = () => { const z = document.querySelector('.k-scene').getBoundingClientRect(); app().querySelector('.j-vue').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: z.left + z.width * .6, clientY: z.top + z.height * .6, pointerId: 9 })); };
  const quand = new WeakMap(), ecart = (o) => { if (!quand.has(o)) quand.set(o, gauss() * R.main / 1000); return quand.get(o); };
  (function image() { requestAnimationFrame(image); const s = window.UI && UI.s; if (!s) return; const m = UI.etat.mode, J = Jeu;
    if (!m && !UI.etat.feuilles.length) for (let i = 1; i < R.vitesse; i++) J.avancer(s, 1 / 60);
    if (m && m.nom === 'combat' || m && m.nom === 'frappe' || m && m.nom === 'renfort' || m && m.nom === 'eveil') {
      const f = UI.partage.frappe; if (f && f.anneaux) { const a = f.anneaux.find((x) => x.note == null); if (a && f.t >= a.a + ecart(a) * 1000 && f.t < a.a + 260) tape(); else if (f.encore && f.encore.note == null && f.t >= f.encore.a + ecart(f.encore) * 1000) tape(); }
      const b = s._c && s._c.boss; if (m.nom === 'combat' && b) { const t = J.combat.instant(s), c = b.charge && b.charge.temps, l = (c || []).find((x) => x.note == null && x.genre !== 'feinte'); if (l && t >= l.a + ecart(l)) tape(); const k = (b.lames || []).find((x) => x.note == null); if (k && t >= k.a + ecart(k)) tape(); }
    } })();
  const boutons = (zone, sel) => [...zone.querySelectorAll(sel)].filter((e) => !e.disabled && e.getAttribute('aria-disabled') !== 'true').map((e) => ({ e, p: vu(e) })).filter((x) => x.p);
  const dit = (e) => (e.textContent || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 46) || e.className;
  const geste = (b, quoi, plus) => { const k = quoi + '|' + dit(b.e); R.essais.set(k, (R.essais.get(k) || 0) + 1); return Object.assign({ quoi: quoi + ' : ' + dit(b.e), x: b.p.x, y: b.p.y, tenir: b.e.dataset.maintien ? +b.e.dataset.maintien + 250 : b.e.dataset.tenir ? 900 : 0 }, plus); };
  const moins = (l, quoi) => l.slice().sort((a, b) => (R.essais.get(quoi + '|' + dit(a.e)) || 0) - (R.essais.get(quoi + '|' + dit(b.e)) || 0))[0];
  R.suivant = () => {
    const s = UI.s, E = UI.etat, A = app(), M = A.querySelector('.k-modale:not(.sort)'); let l;
    if (M) { l = boutons(M, 'button'); return l.length ? geste(l[l.length - 1], 'fenêtre') : { quoi: 'fenêtre', x: innerWidth / 2, y: innerHeight / 2 }; }
    const f = E.feuilles[E.feuilles.length - 1]; if (f) { R.feuille = (R.feuille || 0) + 1; l = boutons(f.el, '.k-btn--chaud, .k-btn--holo'); if (R.feuille < 5 && l.length) return geste(l[0], 'feuille ' + f.nom); l = boutons(f.el, '.k-btn:not(.k-btn--nu):not(.k-btn--danger), .k-option, .k-carte[data-act]'); if (R.feuille < 4 && l.length) return geste(moins(l, 'feuille ' + f.nom), 'feuille ' + f.nom); R.feuille = 0; UI.fermer(); return { quoi: 'ferme ' + f.nom }; } R.feuille = 0;
    const m = E.mode; if (m) {
      const Z = A.querySelector('.j-mode'); if (m.nom === 'recit' || m.nom === 'titre') { const p = A.getBoundingClientRect(); l = boutons(Z, '.k-btn--chaud'); return l.length ? geste(l[0], m.nom) : { quoi: m.nom, x: p.left + p.width / 2, y: p.top + p.height * .75, vite: 1 }; }
      if (m.nom === 'frappe' && s.enclume && s.enclume.phase === 'choix') { const e = s.enclume, c = Jeu.forge.chance(s, 1), tr = boutons(Z, '[data-act=tremper]')[0], en = boutons(Z, '[data-act=encore], [data-act=frapper]')[0]; const b = en && c >= .5 ? en : tr || en; return b ? geste(b, 'choix ' + e.q) : { quoi: '' }; }
      if (m.nom === 'combat') { const t = boutons(Z, '.k-technique.is-pret, [data-act=technique]:not([disabled])')[0], fin = boutons(Z, '.k-btn--chaud')[0]; if (fin) return geste(fin, 'combat'); if (t && Math.random() < .2) return geste(t, 'combat'); return { quoi: '' }; }
      l = boutons(Z, '.k-btn--chaud'); if (!l.length) l = boutons(Z, '[data-act=don], .k-carte[data-act]'); if (l.length) return geste(l[0], m.nom); l = boutons(Z, '.k-btn:not(.k-btn--nu)'); return l.length && Math.random() < .3 ? geste(moins(l, m.nom), m.nom) : { quoi: '' };
    }
    const g = UI.guide(), id = g ? g.id + JSON.stringify(g.plan || g.objet || g.k || '') : '-', ec = [...A.querySelectorAll('.j-guide')].map((e) => ({ e, p: vu(e) }))[0]; if (id !== R.id) { R.id = id; R.pas = 0; } R.pas++; const P = A.querySelector('.k-panneau'), Q = A.querySelector('.k-quai');
    const aide = boutons(P, '.j-aide')[0]; if (aide && R.pas > 2) return geste(aide, 'aide'); if (R.pas === 1 || R.pas % 9 === 0) return ec && ec.p ? geste(ec, 'fil rouge') : { quoi: '' };
    if (g && g.id === 'scelle') { l = boutons(A, '.fo-scelle.is-pret'); if (l.length) return geste(l[0], 'brise'); }
    if (g && ['cuivre', 'manque'].includes(g.id)) { if (E.lieu === 'mine') { const z = A.querySelector('.k-scene').getBoundingClientRect(); return { quoi: 'pioche', x: z.left + z.width * .5, y: z.top + z.height * .72, tenir: 1800 }; } l = boutons(P, '[data-tenir=piocher]'); if (l.length) return geste(l[0], 'tient', { tenir: 1500 }); }
    l = boutons(Q, '.k-btn--chaud').concat(boutons(P, '.k-btn--chaud, .is-payable, .is-pret[data-act], [data-maintien]')); if (l.length && R.pas % 9 < 5) return geste(l[0], 'principal'); if (g && ['tout-tourne', 'preparer', 'boss', 'forger'].includes(g.id) && R.pas % 3) return { quoi: '', dort: 600 };
    l = boutons(P, '.k-btn:not(.k-btn--danger), [data-tenir], .k-metal').concat(boutons(Q, '.k-btn')); return l.length ? geste(moins(l, 'essaie'), 'essaie') : { quoi: '', dort: 500 };
  };
  R.etat = () => { const s = UI.s, q = s.chasse; return { joue: Math.round(s.joue), or: UI.n(s.or), niv: Jeu.niveau(s), zone: q.zone, etape: q.etape, zmax: q.zoneMax, forges: s.forges, puis: UI.n(Jeu.puissance(s)), dette: Object.values(s.dette).filter(Boolean).length, classe: !!s.classe, objets: s.objets.length, q: s.parQualite.join('/'), rang: Object.keys(s.rang.vaincus).length, livr: s.livraisons }; };
  R.ecran = () => { const E = UI.etat, m = document.querySelector('.k-modale:not(.sort)'); return (m ? 'fenetre ' + (m.querySelector('.k-holo') ? 'systeme' : m.querySelector('.k-registre') ? 'retour' : 'boite') : E.feuilles.length ? 'feuille ' + E.feuilles[E.feuilles.length - 1].nom : E.mode ? 'mode ' + E.mode.nom + (E.mode.nom === 'recit' ? ' ' + ((UI.partage.recit || {}).id || '') : E.mode.nom === 'frappe' && UI.s.enclume ? ' ' + UI.s.enclume.phase + (UI.s.enclume.phase === 'fini' ? UI.s.enclume.q : '') : E.mode.nom === 'combat' && UI.s._c ? ' ' + UI.s._c.mode + (UI.s._c.boss ? UI.s._c.boss.id || '' : '') + (UI.s._c.phase === 'fini' ? ' fini' : '') : '') : E.lieu + ' ' + (UI.section() || '') + ' z' + UI.s.chasse.zoneMax); };
};
(async () => {
  const nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: w, height: h }, hasTouch: true }), page = await ctx.newPage(), err = new Map(), T0 = Date.now(), t = () => ((Date.now() - T0) / 1000).toFixed(0).padStart(4) + 's'; if (DOS) fs.mkdirSync(DOS, { recursive: true });
  const erreur = (m) => { const k = m.split('\n').slice(0, 3).join(' ⏎ ').slice(0, 300); if (!err.has(k)) console.log(`${t()} ERREUR ${k}`); err.set(k, (err.get(k) || 0) + 1); }; page.on('pageerror', (e) => erreur(e.message + '\n' + (e.stack || '').split('\n').slice(1, 3).join('\n'))); page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && /inconnue/.test(m.text()))) erreur(m.text()); });
  await page.addInitScript(fs.readFileSync(path.join(__dirname, 'parties.js'), 'utf8') + ';window.PARTIES = PARTIES;'); if (PARTIE !== 'neuve') await page.addInitScript((p) => { try { localStorage.setItem('enclume-save', window.PARTIES[p].replace(/"vu":\d+/, '"vu":' + Date.now())); } catch (e) { /* rien */ } }, PARTIE);
  await page.addInitScript(`window.addEventListener('DOMContentLoaded', () => setTimeout(() => { (${DANS})(); ROBOT.vitesse = ${+VITESSE}; ROBOT.main = ${+MAIN}; }, 0));`); await page.goto(PAGE); await page.waitForFunction(() => window.ROBOT && window.UI && UI.s); await page.waitForTimeout(900);
  const vus = new Set(); let avant = '', repete = 0, etatAvant = '', dernierChangement = Date.now(), photos = 0;
  while ((Date.now() - T0) / 1000 < +DUREE) {
    const e = await page.evaluate(() => ({ ecran: ROBOT.ecran(), etat: ROBOT.etat() })), cle = JSON.stringify([e.etat.niv, e.etat.zone, e.etat.etape, e.etat.forges, e.etat.dette, e.etat.objets, e.etat.livr]); if (cle !== etatAvant) { etatAvant = cle; dernierChangement = Date.now(); }
    if (!vus.has(e.ecran)) { vus.add(e.ecran); await page.waitForTimeout(350); if (DOS && photos < 60) await page.screenshot({ path: path.join(DOS, String(++photos).padStart(2, '0') + ' ' + e.ecran.replace(/[^\w-]+/g, '-') + '.png') }); console.log(`${t()} ▣ ${e.ecran}  ${JSON.stringify(e.etat).replace(/"/g, '')}`); }
    const a = await page.evaluate(() => ROBOT.suivant()); if (a.quoi && a.quoi !== avant && !a.vite) { console.log(`${t()} ${a.quoi}`); avant = a.quoi; repete = 0; } else repete++;
    if (a.x != null) { await page.mouse.move(a.x, a.y); await page.mouse.down(); if (a.tenir) await page.waitForTimeout(a.tenir); await page.mouse.up(); } await page.waitForTimeout(a.vite ? 90 : a.dort || 160);
    if (Date.now() - dernierChangement > 25000) { console.log(`${t()} COINCÉ ? rien ne bouge depuis 25 s : ${e.ecran} ${JSON.stringify(e.etat)}`); if (DOS) await page.screenshot({ path: path.join(DOS, `coince-${t().trim()}.png`) }); dernierChangement = Date.now(); }
  }
  console.log(`${t()} FIN ${JSON.stringify(await page.evaluate(() => ROBOT.etat()))}`); if (err.size) console.log('ERREURS\n' + [...err].map(([k, n]) => `  ×${n} ${k}`).join('\n')); await nav.close(); process.exitCode = err.size ? 1 : 0;
})();
