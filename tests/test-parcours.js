/* Le jeu joué de bout en bout par le joueur automatique (outils/joueur.js), avec les vrais boutons : le début d'une partie neuve, puis le milieu et la fin d'une partie avancée.
   node tests/test-parcours.js     trois parties en parallèle, une minute environ */
'use strict';
const { spawn } = require('child_process'), path = require('path'), JOUEUR = path.join(__dirname, '../outils/joueur.js');
const ESSAIS = [
  ['neuve', (e) => [[e.forges >= 2, 'forge au moins deux pièces'], [e.puis !== '43', 'porte sa première arme']]],
  ['classe', (e) => [[e.forges >= 28, 'forge une pièce'], [e.classe, 'garde sa classe']]],
  ['jour4', (e) => [[e.joue > 3900, 'joue sans s’arrêter'], [e.classe, 'garde sa classe']]],
];
const joue = (partie) => new Promise((ok) => { let t = ''; const p = spawn(process.execPath, [JOUEUR, '48', '', partie, '390x664', '6', '45']); p.stdout.on('data', (d) => { t += d; }); p.stderr.on('data', (d) => { t += d; }); p.on('close', (code) => ok({ t, code })); });
(async () => {
  let rates = 0, bons = 0; const dit = (ok, quoi, suite) => { if (ok) bons++; else { rates++; console.log('  RATÉ ' + quoi + (suite ? '\n' + suite : '')); } };
  await Promise.all(ESSAIS.map(async ([partie, attendus]) => {
    const { t, code } = await joue(partie), fin = /FIN (\{.*\})/.exec(t), queue = t.split('\n').slice(-14).join('\n'); dit(code === 0, `${partie} : aucune erreur dans la page`, queue); dit(!!fin, `${partie} : la partie va au bout`, queue); if (!fin) return;
    for (const [ok, quoi] of attendus(JSON.parse(fin[1]))) dit(ok, `${partie} : ${quoi}`, queue);
  }));
  console.log(`${bons} vérifications bonnes, ${rates} ratées.`); process.exitCode = rates ? 1 : 0;
})();
