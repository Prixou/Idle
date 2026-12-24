/* Charge le moteur dans Node, sans page. Les fichiers de recrues sont pris d'office : un nouveau groupe compte dès qu'il existe. */
'use strict';
const path = require('path'), fs = require('fs');
const src = (f) => path.join(__dirname, '..', 'src', f);
const recrues = fs.readdirSync(src('data')).filter((f) => /^recrues-.*\.js$/.test(f)).map((f) => f.slice(0, -3)).sort((a, b) => (b === 'recrues-connus') - (a === 'recrues-connus') || (a < b ? -1 : 1));
for (const f of ['regles', 'objets', 'equipement', 'emblemes', 'contrats', 'monde', 'guilde', 'missions', 'appel', ...recrues, 'prestige', 'voyages', 'noms', 'quetes', ...fs.readdirSync(src('data')).filter((f) => /^dragons.*-textes\.js$/.test(f)).map((f) => f.slice(0, -3)).sort()]) require(src(`data/${f}.js`));
for (const f of ['base', 'forge', 'equipement', 'creuset', 'contrats', 'combat', 'monde', 'guilde', 'appel', 'ombres', 'quetes', 'missions', 'auto', 'temps', 'visites', 'histoire', 'acces', 'noms', 'sauvegarde']) require(src(`engine/${f}.js`));
module.exports = globalThis.Jeu;
