/* Ce qui arrive à un vrai téléphone : page cachée puis revenue, deux onglets, deux doigts, double toucher, mémoire refusée, règle qui casse, appel qui coupe le son.
   node tests/test-solidite.js [nom d'un essai]     une trentaine de secondes */
'use strict';
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), http = require('http'), RAC = path.join(__dirname, '..'), PAGE = '/index.html';
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css' }, source = fs.readFileSync(path.join(RAC, 'outils/parties.js'), 'utf8') + ';window.PARTIES = PARTIES;';
const serveur = () => new Promise((r) => { const s = http.createServer((q, a) => { const f = path.join(RAC, q.url.split('?')[0]); if (!f.startsWith(RAC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.statusCode = 404; a.end(); return; } a.setHeader('content-type', TYPES[f.split('.').pop()] || 'application/octet-stream'); a.end(fs.readFileSync(f)); }).listen(0, () => r(s)); });
/* une page dont on tient l'horloge et la visibilité : __decal (ms de plus), cacher(vrai ou faux) */
async function ouvrir(ctx, url, partie, avant) {
  const p = await ctx.newPage(); await p.addInitScript(source); await p.addInitScript(([q, code]) => {
    const n = Date.now.bind(Date); let cache = false; window.__decal = 0; Date.now = () => n() + window.__decal; Object.defineProperty(document, 'hidden', { get: () => cache, configurable: true }); window.cacher = (b) => { cache = b; document.dispatchEvent(new Event('visibilitychange')); }; window.dors = (ms) => new Promise((r) => setTimeout(r, ms));
    window.doigt = (t, id, el) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: id, clientX: 5, clientY: 5 })); if (code) eval(code);
    if (q) try { if (!localStorage.getItem('enclume-save')) localStorage.setItem('enclume-save', window.PARTIES[q].replace(/"vu":\d+/, '"vu":' + n())); localStorage.setItem('enclume-reglages', JSON.stringify({ vus: { 'lieu-mine': 1, 'lieu-aventure': 1, 'lieu-forge': 1, 'lieu-heros': 1, 'lieu-cite': 1 } })); } catch (e) { /* refusée */ }
  }, [partie, avant]);
  await p.goto(url); await p.waitForFunction(() => window.UI && UI.s); await p.evaluate(() => { for (const x of Jeu.histoire.scenes) UI.s.histoire.faits[x.id] = 1; UI.s.histoire.file.length = 0; UI.s.visite.file.length = 0; if (UI.etat.mode) UI.sortir(); }); await p.waitForTimeout(300); return p;
}
const ESSAIS = {
  async 'une absence ne compte qu’une fois'(ctx, u) { const p = await ouvrir(ctx, u, 'classe'), r = await p.evaluate(async () => { const a = Jeu.absence; let n = 0; Jeu.absence = (s, t) => { n++; return a(s, t); }; cacher(true); await dors(200); __decal += 3600e3; cacher(false); await dors(600); return n; }); return r === 1 || `${r} fois`; },
  async 'un boss attend le joueur parti'(ctx, u) { const p = await ouvrir(ctx, u, 'classe'), r = await p.evaluate(async () => { const s = UI.s, z = s.chasse.zoneMax; s.chasse.sommet[z] = 10; UI.defier(z); for (let i = 0; i < 100 && s._c.phase !== 'combat'; i++) await dors(100); const h = s._c.horloge; cacher(true); await dors(100); __decal += 45e3; cacher(false); await dors(100); return [s._c.mode, s._c.horloge - h]; }); return (r[0] === 'boss' && r[1] < 1) || r.join(); },
  async 'un vieil onglet n’efface pas la partie du nouveau'(ctx, u) {
    const a = await ouvrir(ctx, u, 'classe'); await a.evaluate(() => cacher(true)); const b = await ouvrir(ctx, u, null), n = await b.evaluate(() => { UI.s.forges += 500; UI.sauver(); return UI.s.forges; }), lu = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('enclume-save')).forges);
    await a.evaluate(() => window.dispatchEvent(new Event('pagehide'))); if (await lu(b) !== n) return 'effacée à la fermeture'; await a.evaluate(() => { __decal += 3000; cacher(false); }); await a.waitForTimeout(100); return (await a.evaluate(() => UI.s.forges)) === n || 'le premier onglet ne reprend pas la partie';
  },
  async 'un doigt posé s’arrête quand il faut'(ctx, u) {
    const p = await ouvrir(ctx, u, 'debut'); const r = await p.evaluate(async () => {
      let n = 0; UI.actions.essai = () => { n++; }; const b = document.createElement('div'); document.querySelector('.j-app').append(b); const neuf = () => { b.innerHTML = '<button data-tenir="essai">x</button>'; n = 0; return b.firstChild; }, L = []; let e = neuf(), a;
      doigt('pointerdown', 1, e); await dors(600); a = n; e.remove(); await dors(500); if (n > a) L.push('continue sans bouton'); doigt('pointerup', 1, document.body); e = neuf(); doigt('pointerdown', 1, e); await dors(500); a = n; doigt('pointerup', 2, document.body); await dors(500); if (n <= a) L.push('coupé par un autre doigt'); cacher(true); a = n; await dors(400); if (n > a) L.push('continue page cachée'); cacher(false); doigt('pointerup', 1, e); return L.join(', ');
    }); return !r || r;
  },
  async 'un double toucher ne touche pas ce qui est derrière'(ctx, u) {
    const p = await ouvrir(ctx, u, 'jour2'), c = await ctx.newCDPSession(p), deux = async (sel) => { const b = await p.locator(sel).first().boundingBox(), t = (type) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: b.x + b.width / 2, y: b.y + b.height / 2 }] }), l = []; l.push(t('touchStart'), t('touchEnd')); await new Promise((r) => setTimeout(r, 130)); l.push(t('touchStart'), t('touchEnd')); await Promise.all(l); await p.waitForTimeout(450); };
    await deux('[data-act=reglages]'); if (await p.evaluate(() => UI.etat.feuilles.length) !== 1) return 'la feuille s’ouvre et se referme'; await p.evaluate(() => { UI.fermerTout(); window.faits = []; const a = UI.agir; UI.agir = (...x) => { faits.push(x[0]); return a(...x); }; UI.feuille('essai', { titre: 'x', rendre: () => '<p>x</p>', pied: () => '<button class="k-btn k-btn--large" data-act="fermer">Fermer</button>' }); UI.ouvrir('essai'); }); await p.waitForTimeout(400);
    await deux('.k-tiroir:not(.sort) [data-act=fermer]'); const f = await p.evaluate(() => faits.join()); return f === 'fermer' || f;
  },
  async 'une règle qui casse ne fige ni l’écran ni la sauvegarde'(ctx, u) { const p = await ouvrir(ctx, u, 'classe'), r = await p.evaluate(async () => { console.error = () => {}; Jeu.avancer = () => { throw new Error('panne'); }; const el = document.querySelector('.j-or'), av = el.textContent; UI.s.or = 5; await dors(1500); const or = el.textContent !== av; UI.sauver(); UI.s.xp += 1; const t = localStorage.getItem('enclume-save'); await dors(10800); return [or, localStorage.getItem('enclume-save') !== t]; }); return (r[0] && r[1]) || r.join(); },
  async 'mémoire refusée : le jeu le dit'(ctx, u) { const p = await ouvrir(ctx, u, null, "Object.defineProperty(window,'localStorage',{get(){throw new Error('non')}})"), r = await p.evaluate(async () => { UI.ouvrir('reglages'); return document.querySelector('.k-tiroir').textContent; }); return /rien ne se garde/.test(r) || 'rien dans les réglages'; },
  async 'mémoire pleine : la partie passe avant les images'(ctx, u) { const p = await ouvrir(ctx, u, 'jour2'); return (await p.evaluate(async () => { await dors(400); let n = 1 << 20, i = 0; while (n > 8) try { localStorage.setItem('x' + i++, 'x'.repeat(n)); } catch (e) { n >>= 1; } UI.s.essai = 'x'.repeat(5000); return UI.sauver(); })) || 'la partie n’est pas gardée'; },
  async 'le son revient après un appel'(ctx, u) { const p = await ouvrir(ctx, u, 'classe', 'const A=window.AudioContext;window.AudioContext=function(){const c=new A(),r=c.resume.bind(c);window.__son=c;c.n=0;c.resume=()=>{c.n++;return r();};return c;}'); await p.mouse.click(200, 150); return (await p.evaluate(() => { const n = __son.n; Object.defineProperty(__son, 'state', { get: () => 'interrupted' }); SON.unlock(); return __son.n > n; })) || 'il reste coupé'; },
};
(async () => {
  const nav = await chromium.launch(), s = await serveur(), u = `http://localhost:${s.address().port}${PAGE}`, l = Object.keys(ESSAIS).filter((k) => !process.argv[2] || k.includes(process.argv[2])); let bons = 0, rates = 0;
  const un = async () => { let k; while ((k = l.shift())) { const ctx = await nav.newContext({ viewport: { width: 390, height: 664 }, hasTouch: true }); let r; try { r = await ESSAIS[k](ctx, u); } catch (e) { r = e.message.split('\n')[0]; } if (r === true) bons++; else { rates++; console.log(`  RATÉ ${k} : ${r}`); } await ctx.close(); } };
  await Promise.all([un(), un()]); await nav.close(); s.close(); console.log(`${bons} essais bons, ${rates} ratés.`); process.exitCode = rates ? 1 : 0;
})();
