/* Charge le moteur dans Node, sans page. */
'use strict';
const path = require('path');
const src = (f) => path.join(__dirname, '..', 'src', f);
for (const f of ['regles', 'objets', 'monde']) require(src(`data/${f}.js`));
for (const f of ['base', 'forge', 'combat', 'monde', 'temps', 'visites', 'histoire', 'acces', 'sauvegarde']) require(src(`engine/${f}.js`));
module.exports = globalThis.Jeu;
