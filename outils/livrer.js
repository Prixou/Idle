/* Prépare la version à publier : la liste des fichiers du jeu et leur empreinte, pour que le jeu s'installe et marche hors ligne.
   node outils/livrer.js            numérote la page et écrit sw.js
   node outils/livrer.js verifie    dit seulement si tout est à jour (utilisé par les tests)
   node outils/livrer.js liste      affiche les fichiers nécessaires au jeu, un par ligne
   node outils/livrer.js paquet D   écrit dans le dossier D une version en une dizaine de fichiers (une seule feuille de style, un seul script) */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), R = path.join(__dirname, '..'), lis = (f) => fs.readFileSync(path.join(R, f));
const PAGE = 'index.html', NOMS = 'src/data/noms.js'; // les noms des personnages se changent à la main, sans repasser par ici : ils ne comptent pas dans l'empreinte, et la page les relit à chaque ouverture
function fichiers() {
  const html = lis(PAGE).toString(), l = [PAGE]; for (const m of html.matchAll(/(?:src|href)="((?!https?:|data:|#)[^"]+)"/g)) l.push(m[1]);
  for (const f of l.filter((x) => x.endsWith('.css') && fs.existsSync(path.join(R, x)))) for (const m of lis(f).toString().matchAll(/url\(["']?((?!data:|https?:|#)[^"')]+)["']?\)/g)) l.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
  const man = JSON.parse(lis('manifest.webmanifest')); for (const i of man.icons || []) l.push(i.src); const u = [...new Set(l)], absents = u.filter((f) => !fs.existsSync(path.join(R, f))); if (absents.length) { console.error('Fichiers absents : ' + absents.join(', ')); process.exitCode = 1; } return u.filter((f) => !absents.includes(f));
}
function service(l) {
  const h = crypto.createHash('sha256'); for (const f of l) if (f !== NOMS) h.update(f).update(lis(f)); const v = h.digest('hex').slice(0, 10);
  return `/* Jeu installable et jouable hors ligne. Fabriqué par outils/livrer.js : ne pas modifier à la main.
   Toute la version est mise de côté d'un coup, puis servie telle quelle : jamais un mélange d'ancien et de nouveau. */
const CACHE = 'enclume-2-${v}';
const FILES = ${JSON.stringify(['./', ...l], null, 1)};

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// Efface les versions précédentes, et le cache de l'ancien jeu publié à la même adresse.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && /^(enclume|pokemon-tycoon)-/.test(k)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// La liste des noms de personnages se change sans refaire toute la version : la plus récente d'abord, celle mise de côté si le réseau tarde.
async function noms(req) {
  const c = await caches.open(CACHE), garde = await c.match('${NOMS}'), frais = fetch('${NOMS}', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw r; c.put('${NOMS}', r.clone()); return r; }); frais.catch(() => {});
  return garde ? Promise.race([frais, new Promise((ok) => setTimeout(ok, 1500, garde))]).catch(() => garde) : frais;
}
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  if (req.url.split('?')[0].endsWith('${NOMS}')) { e.respondWith(noms(req)); return; }
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || fetch(req)
    .catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
`;
}
/* le numéro de version, posé sur la page : il change dès qu'un fichier change, et avec lui les images gardées par le navigateur */
function marque(html, l) {
  const nu = html.replace(/<html lang="fr"[^>]*>/, '<html lang="fr">'), h = crypto.createHash('sha256').update(nu); for (const f of l) if (f !== PAGE && f !== NOMS) h.update(f).update(lis(f));
  return nu.replace('<html lang="fr">', `<html lang="fr" data-version="${h.digest('hex').slice(0, 10)}">`);
}
/* tout le jeu en peu de fichiers : plus rapide à charger, plus simple à poser quelque part */
function paquet(l, dos) {
  const ecrit = (f, t) => { const p = path.join(dos, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); return f; }, css = l.filter((f) => f.endsWith('.css')), js = l.filter((f) => f.endsWith('.js')), autres = l.filter((f) => !/\.(css|js|html)$/.test(f));
  let html = marque(lis(PAGE).toString(), l); for (const f of css) html = html.replace(`<link rel="stylesheet" href="${f}">\n`, f === css[0] ? '<link rel="stylesheet" href="jeu.css">\n' : ''); for (const f of js) html = html.replace(`<script src="${f}"></script>\n`, f === js[0] ? '<script src="jeu.js"></script>\n' : ''); html = html.replace(/<!--(?!\[)[\s\S]*?-->\n?/g, '');
  const faits = [ecrit('index.html', html), ecrit('jeu.css', css.map((f) => lis(f).toString().replace(/url\((["']?)\.\.\//g, 'url($1')).join('\n')), ecrit('jeu.js', js.map((f) => `// ${f}\ntry {\n${lis(f)}\n} catch (e) { console.error('${f}', e); }`).join('\n')), ...autres.map((f) => ecrit(f, lis(f)))];
  console.log(`${dos} : ${faits.length} fichiers\n` + faits.map((f) => `  ${f} ${Math.round(fs.statSync(path.join(dos, f)).size / 1024)} ko`).join('\n'));
}
const l = fichiers(), mode = process.argv[2];
if (mode === 'liste') console.log(l.join('\n')); else if (mode === 'paquet') paquet(l, path.resolve(process.argv[3] || 'paquet'));
else if (mode === 'verifie') { const h = lis(PAGE).toString(), ok = h === marque(h, l) && lis('sw.js').toString() === service(l); console.log(ok ? 'La version est à jour.' : 'La version est périmée : node outils/livrer.js'); if (!ok) process.exitCode = 1; }
else {
  fs.writeFileSync(path.join(R, PAGE), marque(lis(PAGE).toString(), l)); fs.writeFileSync(path.join(R, 'sw.js'), service(l));
  console.log(`${PAGE} et sw.js : ${l.length} fichiers, ${Math.round(l.reduce((a, f) => a + lis(f).length, 0) / 1024)} ko`);
}
