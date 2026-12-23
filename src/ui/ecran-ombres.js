/* Interface, les ombres : la carte « une ombre reste » posée sur la scène de l'Aventure (UI.ombres.carte), la plaque qui résume l'armée (UI.ombres.plaque), et la feuille « ombres » : toutes les espèces, leurs grades, celle qui veille sur Ilan.
   Moteur : J.ombres. Images : Recrues.ombre(espèce, taille, vide). Contrat : docs/GUILDE.md, section 13. */
(function (root) {
  'use strict';
  const UI = root.UI, J = root.Jeu, D = root.DATA, KIT = root.KIT, O = J.ombres, P = D.ombres, NB = '\u00a0', heure = () => root.performance.now();
  const etat = () => UI.etat.ombres || (UI.etat.ombres = { t: 0, mot: '' }), parmi = (l) => l[(Math.random() * l.length) | 0], pc = (x, n = 0) => `${(Math.round(x * 100 * 10 ** n) / 10 ** n).toString().replace('.', ',')}${NB}%`;
  const img = (k, px, vide) => (root.Recrues ? root.Recrues.ombre(k, px, vide) : ''), nom = (k) => UI.txt(O.nom(k)), grade = (g) => UI.txt(P.grades[g - 1].nom), PAUSE = 1500;

  // ================================================================== sur la scène de l'Aventure : une ombre attend
  function carte(s) {
    const l = O.ouvert(s) ? O.file(s) : [], x = l[0], e = etat(), occupe = heure() - e.t < PAUSE; if (!x) return '';
    return `<section class="k-plaque om-carte${O.gardien(x.k) ? ' is-gardien' : ''}" data-k="om${x.k}"><span class="om-tete">${img(x.k, 72)}</span><div><small>${e.k === x.k && e.mot && heure() - e.t < 4000 ? UI.txt(e.mot) : 'Son ombre reste au sol'}</small><b>${nom(x.k)}${l.length > 1 ? `<i>+${l.length - 1}</i>` : ''}</b><span class="om-essais" role="img" aria-label="${x.reste} essai${x.reste > 1 ? 's' : ''}">${Array.from({ length: P.relever.essais }, (_, i) => `<i class="${i < x.reste ? 'is-la' : ''}"></i>`).join('')}<em>${pc(x.chance)}</em></span></div>
      ${UI.btn('Relever', { act: 'relever', cls: 'om-btn', off: occupe })}</section>`;
  }
  function relever(d, el) {
    const s = UI.s, e = etat(); if (heure() - e.t < PAUSE) return; const r = O.relever(s, 0); if (!UI.tente(r, el)) return; e.t = heure(); e.k = r.k; e.mot = ''; for (const t of [PAUSE + 30, 4050]) root.setTimeout(UI.rendre, t); if (!r.levee) { e.mot = parmi(P.mots.rate); if (!r.reste) UI.avis(parmi(P.mots.perdue), 'ombres'); }
  }

  // ================================================================== en résumé : dans l'Aventure et dans la Salle
  function plaque(s) {
    if (!O.ouvert(s)) return ''; const n = O.nb(s), g = O.espece(O.idGarde(s)), b = O.bonus(s), f = s.guilde.ombres.file.length;
    return `<button class="k-plaque k-plaque--tole om-plaque" data-k="ombres" data-act="ombres"><span class="om-tete">${g ? img(g, 64) : UI.ico('ombres', 48)}</span><span><b>Tes ombres</b><small>${n ? `${n} sur ${O.especes.length}${b ? ` · <em>+${pc(b, 1)} de dégâts</em>` : ''}` : 'Aucune encore. Chasse : certaines restent au sol.'}</small><small>${g ? `${nom(g)} veille sur Ilan` : n ? 'Aucune ne veille sur Ilan' : 'Les gardiens laissent toujours la leur.'}${f ? ` · ${f} à relever` : ''}</small></span>${UI.ico('droite', 24)}</button>`;
  }

  // ================================================================== la feuille : toute l'armée
  UI.feuille('ombres', {
    titre: 'Tes ombres', cls: 'om-feuille',
    rendre(s, p) {
      const l = O.liste(s), x = l.find((q) => q.k === p.k && q.n) || l.find((q) => q.k === s.guilde.ombres.garde) || l.find((q) => q.n), b = O.bonus(s), garde = s.guilde.ombres.garde, m = J.guilde.nbGroupe(s, 'ombres');
      const tete = x ? `<section class="k-plaque k-plaque--rivets om-choisie" data-k="x${x.k}"><span class="om-scene">${img(x.k, [176, 144])}</span><div><h2>${UI.txt(x.nom)}</h2><small>${x.gardien ? 'Gardien' : 'Monstre'} · ${UI.txt(J.zone(x.z).nom)}</small><p class="om-grade"><b>${grade(x.grade)}</b>${UI.rang(x.grade, P.grades.length)}</p>
          <p>${x.but ? `${UI.jauge(x.n / x.but, 'k-jauge--s')}<small>${x.n} relevée${x.n > 1 ? 's' : ''} sur ${x.but} pour devenir ${grade(x.grade + 1)}</small>` : `<small>Relevée ${x.n} fois. Elle ne peut pas être plus noire.</small>`}</p>
          <ul class="om-effets"><li>${UI.ico('force', 16)}<span>+${pc(P.force[x.gardien ? 'gardien' : 'mob'] * x.grade, 1)} de dégâts pour Ilan</span></li><li>${UI.ico('duel', 16)}<span>À ses côtés, elle frappe avec ${pc(part(x))} de sa force</span></li></ul>
          ${UI.btn(garde === x.k ? 'La laisser dormir' : 'Elle veille sur Ilan', { act: 'garder', d: { k: x.k }, cls: garde === x.k ? '' : 'k-btn--chaud' })}</div></section>` : `<section class="k-papier om-vide" data-k="vide"><p>Quand un monstre tombe, son ombre reste parfois au sol. Relève-la : elle se battra pour toi.</p><p>Un gardien laisse toujours la sienne.</p></section>`;
      return `${UI.enTete('Tes ombres')}<div class="om-corps">${tete}<p class="om-total" data-k="total"><span><b>${O.nb(s)}</b> sur ${O.especes.length}</span><span><b>+${pc(b, 1)}</b> de dégâts pour Ilan</span><span><b>+${pc(P.relever.membre * m)}</b> de chances, grâce à ${m > 1 ? `tes ${m} membres` : m ? 'ton membre' : 'aucun membre'} de la Compagnie</span></p>
        <div class="om-grille">${l.map((q) => `<button class="om-case${q.n ? '' : ' is-vide'}${q.k === garde ? ' is-garde' : ''}${q.gardien ? ' is-gardien' : ''}" data-act="voir-ombre" data-kk="${q.k}" data-k="c${q.k}" aria-pressed="${!!x && x.k === q.k}"${q.n ? '' : ' disabled'} aria-label="${q.n ? `${UI.txt(q.nom)}, ${grade(q.grade)}` : `Pas encore relevée. ${UI.txt(J.zone(q.z).nom)}`}">${img(q.k, 72, !q.n)}<b>${q.n ? UI.txt(q.nom) : '?'}</b><small>${q.n ? grade(q.grade) : UI.txt(J.zone(q.z).nom)}</small>${q.k === garde ? `<i>${UI.ico('coche', 16)}</i>` : ''}</button>`).join('')}</div></div>`;
    },
    actions: {
      'voir-ombre'(d) { const l = UI.etat.feuilles, f = l[l.length - 1]; if (f && f.p) f.p.k = d.kk; UI.rendre(); },
      garder(d, el) { if (UI.tente(O.garder(UI.s, d.k), el, 'equiper')) { KIT.etincelles(el); UI.sauver(); } },
    },
  });
  const part = (x) => { const v = P.garde[x.gardien ? 'gardien' : 'mob']; return v[0] + v[1] * (x.grade - 1); };

  // ================================================================== ce qui arrive : un mot, un bruit
  UI.ecouter((e) => {
    if (e.type === 'ombre:levee') { UI.son(e.monte ? 'q4' : 'q2', { delay: 0.55 }); if (e.monte || !e.seule) UI.avis(`<b>${nom(e.k)}</b>. ${e.neuve ? parmi(P.mots.levee) : e.monte ? `${grade(e.grade)}. Plus noire qu’avant.` : `${e.n} relevées.`}`, 'ombres'); UI.sauver(); UI.vibre(40); } else if (e.type === 'ombre:rate') UI.son('rate', { delay: 0.45 });
    else if (e.type === 'ombre:reste' && UI.etat.lieu === 'aventure' && !UI.etat.mode) UI.son('soufflet', { vol: 0.5, pitch: 0.6 });
  });
  UI.actions.ombres = () => UI.ouvrir('ombres', {});
  UI.ombres = { carte, relever, plaque };
})(typeof window !== 'undefined' ? window : globalThis);
