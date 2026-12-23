/* Images de l'interface, dans le vrai navigateur, avec le vrai moteur.
   node outils/ecran.js <partie> <lieu[:section]> <sortie.png> [gestes] [option=valeur …]
     partie  : une des parties d'essai (neuve, debut, dette, zone2, classe, zone4, jour2, jour4, jour7) ; « titre » laisse l'écran titre
     gestes  : séparés par « ; », dans l'ordre. Chacun est
                 un nombre             avance le jeu d'autant de secondes
                 .selecteur ou #id     touche l'élément (le premier visible)
                 texte=Forger         touche le bouton qui contient ce texte
                 ouvrir:fiche?id=12    ouvre une feuille ; entrer:frappe?x=1 entre dans un mode ; aller:cite:comptoir change de lieu
                 js:expression         exécute du code dans la page (UI, J, s sont là)
                 photo                 ajoute une image à la planche
     options : taille=390x664  zoom=2  colonnes=4  calme=1  boite=.k-panneau (ne garde que cet élément)
   La planche montre l'état après les gestes, plus une image par « photo ». Erreurs, débordements et cibles trop petites sont listés. */
'use strict';
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), PAGE = 'index.html';
(async () => {
  const [, , partie, lieu, sortie, ...reste] = process.argv, opt = {}, gestes = []; for (const r of reste) { const m = /^(taille|zoom|colonnes|calme|boite)=(.*)$/.exec(r); if (m) opt[m[1]] = m[2]; else gestes.push(...r.split(';').map((x) => x.trim()).filter(Boolean)); }
  const [w, h] = (opt.taille || '390x664').split('x').map(Number), zoom = +(opt.zoom || 2), nav = await chromium.launch(), ctx = await nav.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: zoom, hasTouch: true, reducedMotion: opt.calme ? 'reduce' : 'no-preference' }), page = await ctx.newPage(), err = [];
  page.on('pageerror', (e) => err.push(e.message + '\n' + (e.stack || '').split('\n').slice(1, 5).join('\n'))); page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/ERR_FILE_NOT_FOUND|AudioContext|willReadFrequently/.test(m.text())) err.push(m.text()); });
  const source = fs.readFileSync(path.join(__dirname, 'parties.js'), 'utf8') + ';window.PARTIES = PARTIES;'; await page.addInitScript(source); await page.addInitScript(([p]) => { window.__partie = p; window.__fige = true; }, [partie]);
  await page.goto('file://' + path.join(__dirname, '..', PAGE)); await page.evaluate(() => document.fonts.ready);
  await page.evaluate(([p, l]) => { window.s = () => UI.s; if (p !== 'titre') { const P = window.PARTIES; UI.reglages.vus = UI.reglages.vus || {}; UI.sansSauver = true; const txt = P && P[p]; if (txt) { const s = Jeu.relire(typeof txt === 'string' ? txt : JSON.stringify(txt), Date.now()); s.vu = Date.now(); for (const k of ['forge', 'aventure', 'mine', 'heros', 'cite']) UI.reglages.vus['lieu-' + k] = 1; if (s.guilde && s.guilde.fondee ) for (const k of ['appel-aux-heros', 'l-appel', 'premier-heros']) s.histoire.faits[k] = 1; s.histoire.file.length = 0; s.visite.file.length = 0; UI.prendre(s); } if (UI.etat.mode) UI.sortir(); const [a, b] = l.split(':'); UI.aller(a, b); } }, [partie, lieu]);
  await page.waitForTimeout(700); const images = [], prend = async () => { images.push(await (opt.boite ? page.locator(opt.boite).first() : page).screenshot({ animations: 'allow' })); };
  for (const g of gestes) {
    try {
      if (/^[\d.]+$/.test(g)) await page.waitForTimeout(+g * 1000); else if (g === 'photo') await prend(); else if (g.startsWith('texte=')) await page.locator('button:visible, [data-act]:visible').filter({ hasText: g.slice(6) }).first().click({ timeout: 4000 });
      else if (g.startsWith('js:')) await page.evaluate((c) => { const s = UI.s, J = Jeu; return void eval(c); }, g.slice(3)); else if (/^(ouvrir|entrer):/.test(g)) await page.evaluate((c) => { const [a, r] = c.split(/:(.*)/), [n, q] = r.split('?'), p = Object.fromEntries([...new URLSearchParams(q || '')].map(([k, v]) => [k, /^-?\d+$/.test(v) ? +v : v])); UI[a](n, p); }, g);
      else if (g.startsWith('aller:')) await page.evaluate((c) => { const [, a, b] = c.split(':'); UI.aller(a, b); }, g); else await page.locator(g + ':visible').first().click({ timeout: 4000 });
    } catch (e) { err.push(`geste « ${g} » : ${e.message.split('\n')[0]}`); }
    await page.waitForTimeout(160);
  }
  if (!images.length || gestes[gestes.length - 1] !== 'photo') await prend();
  const relève = await page.evaluate(() => { // cibles trop petites, textes coupés, page plus large que l'écran
    const vus = [], app = document.querySelector('.j-app'), W = app.clientWidth, haut = (e) => { const r = e.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; if (r.width < 1 || y < 0 || y > innerHeight || x < 0 || x > innerWidth) return false; const t = document.elementFromPoint(x, y); return t && (e.contains(t) || t.contains(e)); };
    document.querySelectorAll('button, [role=switch], input, a').forEach((e) => { const r = e.getBoundingClientRect(); if (haut(e) && !e.disabled && (r.height < 39 || r.width < 39)) vus.push(`cible ${Math.round(r.width)}×${Math.round(r.height)} : ${e.className} « ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24)} »`); });
    document.querySelectorAll('.j-app *').forEach((e) => { if (!e.children.length && e.textContent.trim() && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && haut(e)) vus.push(`texte coupé : ${e.className || e.parentElement.className} « ${e.textContent.trim().slice(0, 40)} »`); }); if (document.documentElement.scrollWidth > innerWidth) vus.push('la page déborde en largeur'); const bad = [...document.querySelectorAll('.k-panneau *, .j-mode *, .k-tiroir *')].filter((e) => { const r = e.getBoundingClientRect(), a = app.getBoundingClientRect(); return r.width && r.right > a.left + W + 2 && haut(e) && !e.closest('[data-large]'); }).slice(0, 3); bad.forEach((e) => vus.push('dépasse à droite : ' + e.className)); return vus.slice(0, 14); });
  const col = Math.min(+(opt.colonnes || 4), images.length); fs.mkdirSync(path.dirname(path.resolve(sortie)), { recursive: true });
  if (images.length === 1) fs.writeFileSync(sortie, images[0]); else { const p2 = await ctx.newPage(); const url = await p2.evaluate(async ([l, c]) => { const im = await Promise.all(l.map((b) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = 'data:image/png;base64,' + b; }))), k = document.createElement('canvas'), W = im[0].width, H = Math.max(...im.map((i) => i.height)); k.width = c * (W + 12); k.height = Math.ceil(im.length / c) * (H + 12); const x = k.getContext('2d'); x.fillStyle = '#556'; x.fillRect(0, 0, k.width, k.height); im.forEach((i, n) => x.drawImage(i, (n % c) * (W + 12) + 6, Math.floor(n / c) * (H + 12) + 6)); return k.toDataURL('image/png'); }, [images.map((b) => b.toString('base64')), col]); fs.writeFileSync(sortie, Buffer.from(url.split(',')[1], 'base64')); }
  console.log(`${sortie} : ${images.length} image(s), ${w}×${h}`); if (relève.length) console.log('À VÉRIFIER\n  ' + relève.join('\n  ')); if (err.length) console.log('ERREURS\n' + [...new Set(err)].slice(0, 12).join('\n')); await nav.close();
})();
