/* L'image d'ouverture : la forge de l'écran titre, tirée de la vraie scène, montrée pendant que le jeu se charge.
   node outils/titre.js   (écrit assets/titre.png ; à relancer si le foyer, l'enclume ou le marteau changent, puis node outils/livrer.js) */
'use strict';
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), D = require('./dessin.js'), SORTIE = path.join(__dirname, '../assets/titre.png');
(async () => {
  const nav = await chromium.launch(), page = await nav.newPage({ viewport: { width: 430, height: 940 } }); await page.goto('file://' + path.join(__dirname, '../index.html')); await page.waitForFunction(() => window.UI && UI.vue && UI.vue.courante && UI.vue.courante.pret, null, { timeout: 30000 });
  // un anneau encore loin : le marteau prend sa pose, l'anneau ne se voit pas
  const im = await page.evaluate(async () => { UI.etat.mode.def.image = () => { UI.partage.frappe = { t: 0, anneaux: [{ a: 99999, vole: 1300, x: 0.5, note: null }] }; }; await new Promise((ok) => setTimeout(ok, 1500)); UI.vue.courante.fx.n.length = 0; UI.vue.courante.peindre(); const { W, H, ctx } = UI.vue.st, d = ctx.getImageData(0, 0, W, H).data; return { W, H, px: Array.from(new Uint32Array(d.buffer)) }; });
  const n = D.pngPalette(SORTIE, im.W, im.H, Uint32Array.from(im.px)); console.log(`assets/titre.png : ${im.W} × ${im.H}, ${n} couleurs ramenées à 256, ${Math.round(fs.statSync(SORTIE).size / 1024)} ko`); await nav.close();
})();
