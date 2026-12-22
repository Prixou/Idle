/* Prépare la version à publier : la liste des fichiers du jeu et leur empreinte, pour que le jeu s'installe et marche hors ligne.
   node outils/livrer.js            écrit sw.js
   node outils/livrer.js verifie    dit seulement si sw.js est à jour (utilisé par les tests)
   node outils/livrer.js liste      affiche les fichiers nécessaires au jeu, un par ligne */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), R = path.join(__dirname, '..'), lis = (f) => fs.readFileSync(path.join(R, f));
const PAGE = fs.existsSync(path.join(R, 'v2.html')) ? 'v2.html' : 'index.html';
function fichiers() {
  const html = lis(PAGE).toString(), l = [PAGE]; for (const m of html.matchAll(/(?:src|href)="((?!https?:|data:|#)[^"]+)"/g)) l.push(m[1]);
  for (const f of l.filter((x) => x.endsWith('.css'))) for (const m of lis(f).toString().matchAll(/url\(["']?((?!data:|https?:|#)[^"')]+)["']?\)/g)) l.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), m[1])));
  const man = JSON.parse(lis('manifest.webmanifest')); for (const i of man.icons || []) l.push(i.src); const u = [...new Set(l)], absents = u.filter((f) => !fs.existsSync(path.join(R, f))); if (absents.length) { console.error('Fichiers absents : ' + absents.join(', ')); process.exitCode = 1; } return u.filter((f) => !absents.includes(f));
}
function service(l) {
  const h = crypto.createHash('sha256'); for (const f of l) h.update(f).update(lis(f)); const v = h.digest('hex').slice(0, 10);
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
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true })).then((hit) => hit || fetch(req)
    .catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
`;
}
const l = fichiers(), mode = process.argv[2];
if (mode === 'liste') console.log(l.join('\n')); else if (mode === 'verifie') { const ok = lis('sw.js').toString() === service(l); console.log(ok ? 'sw.js est à jour.' : 'sw.js est périmé : node outils/livrer.js'); if (!ok) process.exitCode = 1; } else { fs.writeFileSync(path.join(R, 'sw.js'), service(l)); console.log(`sw.js : ${l.length} fichiers, ${Math.round(l.reduce((a, f) => a + lis(f).length, 0) / 1024)} ko`); }
