/* Fabrique outils/parties.js : des parties à différents moments du jeu, jouées par le joueur simulé, pour les aperçus et les essais. */
'use strict';
const fs = require('fs'), path = require('path'), { Robot } = require('../tests/robot.js'), J = require('../tests/moteur.js'), P = (() => { try { return require('./parties.js'); } catch (e) { return {}; } })();
const garde = (nom, s) => { P[nom] = J.ecrire(s); const c = s.chasse; console.log(nom.padEnd(10), 'vie', s.vie, '| zone', c.zone + 1, 'étape', c.etape, '| dette', J.dette.reste(s), '|', s.classe ? 'classe' : 'sans classe', '| niveau', J.niveau(s), '| objets', s.objets.length, '| or', Math.round(s.or), '|', (P[nom].length / 1024).toFixed(1), 'ko'); };
const jusque = (r, test, max = 90) => { for (let i = 0; i < max * 4 && !test(r.s); i++) r.session(.25); return r.s; };
P.neuve = J.ecrire(J.nouvelle(0));
const lot = process.argv[2] || 'tout', t0 = Date.now(); let r;
if (lot !== 'long') {
  r = new Robot(3);
  garde('debut', jusque(r, (s) => s.forges >= 2, 5));
  garde('dette', jusque(r, (s) => J.dette.reste(s) <= 250 && s.dette.comptoir, 15));
  garde('zone2', jusque(r, (s) => s.chasse.zoneMax >= 1 && s.livraisons >= 2, 20));
  garde('classe', jusque(r, (s) => s.classe, 30));
  garde('zone4', jusque(r, (s) => s.chasse.zoneMax >= 3, 40));
}
if (lot !== 'court') { r = new Robot(5); r.jouer(1, 20, 4); garde('jour2', r.s); r.jouer(2, 4, 4); garde('jour4', r.s); r.jouer(3, 4, 4); garde('jour7', r.s); }
console.log(((Date.now() - t0) / 1000).toFixed(1), 's');
fs.writeFileSync(path.join(__dirname, 'parties.js'), '/* Fabriqué par outils/faire-parties.js : ne pas modifier à la main. */\nvar PARTIES = ' + JSON.stringify(P, null, 1) + ';\nif (typeof module !== "undefined") module.exports = PARTIES;\n');
