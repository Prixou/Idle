/* Images d'une scène dans le vrai navigateur, à des instants exacts.
   node outils/capture.js "scene=aventure&partie=classe&zone=1&h=260" sortie.png 1,1.2,1.4,2 [largeur=390] [zoom=2] [colonnes=4]
   Un instant peut être le nom d'un événement du moteur : « boss:debut », « charge+0.3 » (0,3 s après le prochain événement « charge »). */
'use strict';
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const [, , adresse, sortie, temps = '1', w = 390, zoom = 2, col = 4] = process.argv, p = Object.fromEntries(new URLSearchParams(adresse)), nav = await chromium.launch(), page = await nav.newPage({ viewport: { width: +w, height: +(p.h || 260) + 20 }, deviceScaleFactor: 1 }), err = [];
  page.on('pageerror', (e) => err.push(e.message + '\n' + (e.stack || '').split('\n').slice(0, 5).join('\n'))); page.on('console', (m) => { if (m.type() === 'error' && !/ERR_FILE_NOT_FOUND/.test(m.text())) err.push(m.text()); });
  await page.goto('file://' + path.join(__dirname, 'banc.html') + '#' + adresse + '&fige=1'); await page.evaluate(() => Promise.all(['14px "Jersey 10"', '15px "Jersey 15"'].map((f) => document.fonts.load(f))));
  const url = await page.evaluate(([l, z, c]) => {
    const T = []; let img = null; const { W, H, cv } = BANC.vue.st, nc = Math.min(c, l.length), k = document.createElement('canvas'); k.width = nc * (W * z + 4); k.height = Math.ceil(l.length / nc) * (H * z + 4); const x = k.getContext('2d'); x.imageSmoothingEnabled = false; x.fillStyle = '#e8e0d0'; x.fillRect(0, 0, k.width, k.height);
    l.forEach((q, i) => { if (/^[\d.]+$/.test(q)) BANC.avance(Math.max(0, +q - BANC.t)); else { const [type, plus] = q.split('+'); BANC.jusque(type); if (+plus) BANC.avance(+plus); } T.push(BANC.t.toFixed(2)); BANC.vue.courante.peindre(); x.drawImage(cv, 0, 0, W, H, (i % nc) * (W * z + 4) + 2, Math.floor(i / nc) * (H * z + 4) + 2, W * z, H * z); });
    return [k.toDataURL('image/png'), T.join(' '), k.width + ' × ' + k.height, BANC.vue.mesures.image.toFixed(2)];
  }, [temps.split(','), +zoom, +col]).catch((e) => { err.push(e.message); return null; });
  if (url) { fs.writeFileSync(sortie, Buffer.from(url[0].split(',')[1], 'base64')); console.log(`${sortie} : ${url[2]}, instants ${url[1]}, ${url[3]} ms par image`); } if (err.length) console.log('ERREURS\n' + [...new Set(err)].join('\n')); await nav.close(); process.exit(err.length ? 1 : 0);
})();
