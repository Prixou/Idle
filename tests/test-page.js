/* Le jeu entier dans un vrai navigateur : chaque lieu de chaque partie d'essai, plusieurs tailles d'écran, la sauvegarde, la conversion des anciennes parties.
   node tests/test-page.js [partie] [taille]     sans argument : tout (deux navigateurs en parallèle, une minute environ) */
'use strict';
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), RAC = path.join(__dirname, '..'), PAGE = 'file://' + path.join(RAC, fs.existsSync(path.join(RAC, 'v2.html')) ? 'v2.html' : 'index.html');
const [, , P0, T0] = process.argv, TAILLES = T0 ? [T0] : ['390x664', '360x560', '430x932'], source = fs.readFileSync(path.join(RAC, 'outils/parties.js'), 'utf8') + ';window.PARTIES = PARTIES;', noms = P0 ? [P0] : Object.keys(require('../outils/parties.js'));
let bons = 0; const rates = [], dit = (ok, quoi) => { if (ok) bons++; else { rates.push(quoi); console.log('  RATÉ ' + quoi); } };
async function ouvrir(nav, taille, init) {
  const [w, h] = taille.split('x').map(Number), ctx = await nav.newContext({ viewport: { width: w, height: h }, hasTouch: true, reducedMotion: 'reduce' }), page = await ctx.newPage(); page.err = [];
  page.on('pageerror', (e) => page.err.push(e.message + ' ' + ((e.stack || '').split('\n')[1] || '').trim())); page.on('console', (m) => { if (m.type() === 'error') page.err.push(m.text()); }); await page.addInitScript(source); if (init) await page.addInitScript(init[0], init[1]); await page.goto(PAGE); await page.waitForFunction(() => window.UI && UI.s); return { ctx, page };
}
async function partie(nav, nom, taille) {
  const { ctx, page } = await ouvrir(nav, taille);
  const lieux = await page.evaluate((n) => { UI.sansSauver = true; const s = Jeu.relire(window.PARTIES[n], Date.now()); s.vu = Date.now(); s.histoire.file.length = 0; for (const k of ['forge', 'aventure', 'mine', 'heros', 'cite']) UI.reglages.vus['lieu-' + k] = 1; UI.prendre(s); if (UI.etat.mode) UI.sortir(); const a = Jeu.acces(s), l = []; for (const id in UI.ecrans) if (a[id]) { const e = UI.ecrans[id], sec = e.sections ? e.sections(s).map((x) => x[0]) : [null]; for (const x of sec) l.push([id, x]); } return l; }, nom);
  dit(lieux.length > 0, `${nom} : au moins un lieu ouvert`);
  for (const [l, s] of lieux) {
    page.err.length = 0; const v = await page.evaluate(async ([a, b]) => { UI.aller(a, b); await new Promise((r) => setTimeout(r, 120)); const app = document.querySelector('.j-app'), p = document.querySelector('.k-panneau'), t = performance.now(); for (let i = 0; i < 20; i++) { UI.ecrans[a].rendre(UI.s, b); if (UI.ecrans[a].quai) UI.ecrans[a].quai(UI.s, b); } return { large: Math.max(document.documentElement.scrollWidth - innerWidth, p.scrollWidth - p.clientWidth), vide: p.textContent.trim().length, ms: (performance.now() - t) / 20, h: app.clientHeight }; }, [l, s]);
    const ou = `${nom} ${taille} ${l}${s ? ':' + s : ''}`; dit(!page.err.length, `${ou} : ${page.err[0]}`); dit(v.large <= 1, `${ou} : déborde de ${v.large} px`); dit(v.vide > 3, `${ou} : panneau vide`); dit(v.ms < 4, `${ou} : un rendu prend ${v.ms.toFixed(1)} ms`);
  }
  await ctx.close();
}
(async () => {
  const navs = await Promise.all([chromium.launch(), chromium.launch()]), taches = []; for (const n of noms) for (const t of TAILLES) taches.push([n, t]);
  await Promise.all(navs.map(async (nav) => { let x; while ((x = taches.shift())) try { await partie(nav, x[0], x[1]); } catch (e) { dit(false, `${x.join(' ')} : ${e.message.split('\n')[0]}`); } }));
  if (!P0) { // sauvegarde : une partie de l'ancienne version se convertit, se garde, se relit
    const nav = navs[0], v1 = fs.readFileSync(path.join(__dirname, 'fixtures', fs.readdirSync(path.join(__dirname, 'fixtures')).filter((f) => f.startsWith('v1-')).pop()), 'utf8');
    { const { ctx, page } = await ouvrir(nav, '390x664', [(t) => { if (!localStorage.getItem('enclume-save')) localStorage.setItem('enclume-save', t); }, v1]); const a = await page.evaluate(() => { UI.sauver(); return { v: UI.s.v, objets: UI.s.objets.length, or: UI.s.or, garde: !!localStorage.getItem('enclume-v1') }; }); await page.reload(); await page.waitForFunction(() => window.UI && UI.s); const b = await page.evaluate(() => ({ v: UI.s.v, objets: UI.s.objets.length })); dit(a.v === 2 && a.garde && b.v === 2 && b.objets === a.objets, `ancienne partie : ${JSON.stringify(a)} puis ${JSON.stringify(b)}`); dit(!page.err.length, 'ancienne partie : ' + page.err[0]); await ctx.close(); }
    { const { ctx, page } = await ouvrir(nav, '390x664', [() => { localStorage.setItem('enclume-save', '{"v":2,"or":'); }, null]); const s = await page.evaluate(() => ({ ok: !!UI.s, garde: localStorage.getItem('enclume-illisible') })); dit(s.ok && s.garde, 'sauvegarde illisible : une partie neuve commence, l’ancien texte est gardé'); await ctx.close(); }
    { const { ctx, page } = await ouvrir(nav, '390x664', [() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('refusé'); } }); }, null]); dit(await page.evaluate(() => !!UI.s && !UI.sauver()), 'sans mémoire du navigateur, le jeu démarre quand même'); dit(!page.err.length, 'sans mémoire : ' + page.err[0]); await ctx.close(); }
  }
  await Promise.all(navs.map((n) => n.close())); console.log(`${bons} vérifications bonnes, ${rates.length} ratées.`); process.exitCode = rates.length ? 1 : 0;
})();
