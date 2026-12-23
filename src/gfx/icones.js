/* icones.js : les icônes, côté interface. Icones.img('minerai-2', 32) rend tout de suite une balise <img> ; le dessin est
   cuit à la demande (RIG.ask), gardé en PNG, et remplit seul toutes les images qui l'attendaient. Une fois prête, la même
   demande rend toujours exactement le même texte. */
(function (root) {
  'use strict';
  const RIG = root.RIG, VIDE = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const PRET = new Map(), ATTENTE = new Map(), OUBLI = new Set(), EQUIP = /^(lame|masse|jumelles|lance|armure|casque|anneau|gants|bottes|jambieres|ceinture|collier|talisman)-(\d+)$/; let connus = null, minuterie = 0, moteur = 0;

  /* px d'écran → pixels de dessin. Sous 16, seules deux tailles sont posées à la main : 8 et 12. */
  const EMB = /^embleme-(.+?)(-vide)?$/; // une arme emblématique, ou sa silhouette tant qu'on ne l'a pas ; elle peut s'afficher en très grand
  const cote = (taille, id) => { const n = Math.min(EMB.test(id) ? 96 : 48, Math.max(8, Math.round(taille / 2))); return n >= 16 ? n : n >= 12 ? 12 : 8; };

  function remplir() { minuterie = 0; for (const im of document.querySelectorAll('img[data-ico]')) { const u = PRET.get(im.dataset.ico); if (u) { im.src = u; im.removeAttribute('data-ico'); } } }
  const bientot = (ms) => { if (!minuterie) minuterie = setTimeout(remplir, ms); };
  /* sans travailleur ni scène à l'écran, personne n'avance la file : on le fait ici */
  function avancer() { moteur = 0; if (!ATTENTE.size) return; RIG.work(false); moteur = setTimeout(avancer, 12); }

  function cuire(cle, tache, args) {
    if (PRET.has(cle) || ATTENTE.has(cle)) return; const deja = RIG.memoire && RIG.memoire.lire('i|' + cle); if (deja) { PRET.set(cle, deja); return; } ATTENTE.set(cle, []);
    RIG.ask(tache, args, (s) => {
      PRET.set(cle, RIG.toCanvas(s).toDataURL('image/png')); if (RIG.memoire) RIG.memoire.garder('i|' + cle, PRET.get(cle)); const suites = ATTENTE.get(cle) || []; ATTENTE.delete(cle); for (const f of suites) f(); bientot(0);
      if (!ATTENTE.size) setTimeout(() => bientot(0), 400); // une balise écrite pendant la cuisson et posée après coup
    }, { front: true });
    if (ATTENTE.size && !moteur) moteur = setTimeout(avancer, 12);
  }
  function demande(id, n) {
    const e = EQUIP.exec(id); if (e) return ['signeObjet', [e[1], +e[2], 0, [], n]]; const b = EMB.exec(id); if (b && RIG.EMBLEMES && RIG.EMBLEMES[b[1]]) return ['iconeEmbleme', [b[1], n, { vide: b[2] ? 1 : 0 }]]; if (!connus) connus = new Set(RIG.SIGNES.ids());
    if (!connus.has(id) && !OUBLI.has(id)) { OUBLI.add(id); console.warn('Icones : identifiant inconnu', id); } return ['signe', [id, n]];
  }
  function balise(cle, n, classe) { const u = PRET.get(cle); return `<img class="ico${classe ? ' ' + classe : ''}" src="${u || VIDE}" width="${n * 2}" height="${n * 2}" alt="" draggable="false"${u ? '' : ` data-ico="${cle}"`}>`; }
  const cleDe = (id, n) => id + '@' + n;
  function assurer(id, n) { const c = cleDe(id, n); if (!PRET.has(c)) cuire(c, ...demande(id, n)); return c; }
  function assurerObjet(o, n) {
    const genre = o.slot === 'arme' ? o.famille : o.slot, runes = n >= 24 ? (o.runes || []).map((r) => r.id || r) : [], c = [genre, o.t, o.q || 0, runes.join('.')].join('-') + '@' + n;
    if (!PRET.has(c)) cuire(c, 'signeObjet', [genre, o.t, o.q || 0, runes, n]); return c;
  }

  /* le blason de la guilde (blason.js) : jamais sous 16 pixels de dessin, on n'y verrait plus que sa couleur */
  const coteBlason = (taille) => { const n = Math.round(taille / 2); return n < 20 ? 16 : n < 28 ? 24 : n < 40 ? 32 : 48; };
  function assurerBlason(b, n) { const l = [0, 0, 0, 1].map((v, i) => ((b && b[i]) == null ? v : b[i])), c = 'blason-' + l.join('-') + '@' + n; if (!PRET.has(c)) cuire(c, 'blason', [...l, n]); return c; }

  root.Icones = {
    img(id, taille = 32, classe = '') { const n = cote(taille, id); return balise(assurer(id, n), n, classe); },
    /* une pièce : sa qualité brille autour d'elle, ses runes sont serties en bas à droite (à partir de 48 px) */
    objet(o, taille = 48, classe = '') { const n = cote(taille); return balise(assurerObjet(o, n), n, classe); },
    /* le blason : b = [forme, motif, couleur 1, couleur 2], comme s.guilde.blason ; taille : 32, 48, 64 ou 96 px d'écran */
    blason(b, taille = 48, classe = '') { const n = coteBlason(taille); return balise(assurerBlason(b, n), n, 'ico--blason' + (classe ? ' ' + classe : '')); },
    /* data URL ; vide tant que ce n'est pas prêt (quand : appelée une fois l'image cuite) */
    url(id, taille = 32, quand) { const n = cote(taille, id), c = typeof id === 'object' ? assurerObjet(id, n) : assurer(id, n); if (quand) { if (PRET.has(c)) quand(PRET.get(c)); else ATTENTE.get(c).push(() => quand(PRET.get(c))); } return PRET.get(c) || ''; },
    precharger(ids, taille = 32) { return Promise.all(ids.map((id) => new Promise((ok) => { const n = cote(taille, id), c = assurer(id, n); if (PRET.has(c)) ok(); else ATTENTE.get(c).push(ok); }))); },
    remplir, get attente() { return ATTENTE.size; }, ids: () => RIG.SIGNES.ids(),
  };
})(window);
