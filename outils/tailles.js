/* node outils/tailles.js : mesure chaque Légendaire et chaque Divin tel qu'il se montre en scène (sans ce qui se tient derrière lui) et réécrit src/gfx/tailles.js.
   Un compagnon trop grand cacherait le combat : on le ramène à 100 pixels de haut et 150 de large au plus, Ilan en fait 62. À relancer après avoir redessiné un Légendaire, puis node outils/livrer.js. */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), racine = path.join(__dirname, '..'), HAUT = 100, LARGE = 150;
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => console.log('erreur de page : ' + e.message)); await p.goto('file://' + path.join(racine, 'index.html')); await p.waitForFunction(() => window.UI && UI.s && UI.ico);
  const l = await p.evaluate(() => DATA.recrues.filter((r) => r.r >= 4).map((r) => { const f = RIG.JOBS.cel(RIG.RC.kind(r), 'repos', Object.assign(RIG.RC.tenue(r, { famille: r.fam, arme: 5, armure: 5, casque: -1 }), { sobre: 1 }), 0), k = RIG.RC.tenue(r, {}).k || 1; return [r.id, f.w / k, f.ay / k, k]; })); await b.close();
  const t = {}; for (const [id, w, h, k] of l) { const v = Math.max(0.5, Math.min(1, HAUT / (h * k), LARGE / (w * k))); if (v < 0.97) t[id] = Math.round(v * 20) / 20; }
  const lignes = Object.entries(t).map(([id, v]) => (/^[a-z]+$/.test(id) ? id : `'${id}'`) + `: ${v}`); let texte = ''; for (let i = 0; i < lignes.length; i += 10) texte += '    ' + lignes.slice(i, i + 10).join(', ') + ',\n';
  fs.writeFileSync(path.join(racine, 'src/gfx/tailles.js'), `/* Écrit par node outils/tailles.js, ne pas modifier à la main : de combien réduire en scène (chasse, salle, cité, voyage) les Légendaires et les Divins trop grands. Les fiches et les cartes les montrent en entier. */\n(function (root) {\n  'use strict';\n  root.RIG.TAILLES = {\n${texte}  };\n})(typeof window !== 'undefined' ? window : self);\n`);
  console.log(`${lignes.length} réduits sur ${l.length}`);
})();
