/* La guilde : ses règles chiffrées, les traits, les clés des conditions spéciales, les groupes du Registre.
   Les personnages sont dans src/data/recrues-*.js, un fichier par groupe. Contrat complet : docs/GUILDE.md. */
(function (root) {
  'use strict';
  const DATA = root.DATA || (root.DATA = {}), G = (DATA.guilde = {});

  // ------------------------------------------------------------------ les personnages : un groupe par fichier, dans l'ordre du Registre
  DATA.recrues = []; DATA.recrue = {}; DATA.groupes = []; DATA.especes = { gens: { nom: 'Gens', places: ['arme', 'armure', 'casque', 'anneau'] } };
  /* une espèce : { nom (au pluriel), places (ce que son corps peut porter, dans l'ordre ; « arme » peut y être deux fois) } */
  DATA.espece = (id, d) => { DATA.especes[id] = Object.assign({ places: ['arme', 'armure', 'casque', 'anneau'] }, d); };
  const TEXTES = ['nom', 'titre', 'dit', 'merci'], propre = (t) => t.replace(/[ \u00a0]([!?:;»])/g, '\u00a0$1').replace(/«[ \u00a0]/g, '«\u00a0'); // les fiches s'écrivent avec des espaces ordinaires : les insécables sont mises ici
  DATA.recruter = (id, nom, liste) => { let g = DATA.groupes.find((x) => x.id === id); if (!g) DATA.groupes.push((g = { id, nom, liste: [] })); for (const r of liste) { for (const k of TEXTES) if (r[k]) r[k] = propre(r[k]); if (r.v) r.v.enigme = propre(r.v.enigme || ''); r.g = id; r.n = DATA.recrues.length; DATA.recrues.push(r); DATA.recrue[r.id] = r; g.liste.push(r.id); } };

  // ------------------------------------------------------------------ raretés (mêmes couleurs que les qualités 0 à 4)
  G.raretes = [
    { nom: 'Commun', f: 'Commune', nature: 1, niveau: 20, traits: 1 }, { nom: 'Rare', f: 'Rare', nature: 1.15, niveau: 30, traits: 1 }, { nom: 'Épique', f: 'Épique', nature: 1.35, niveau: 40, traits: 2 },
    { nom: 'Unique', f: 'Unique', nature: 1.6, niveau: 50, traits: 2 }, { nom: 'Légendaire', f: 'Légendaire', nature: 2, niveau: 60, traits: 3 },
    { nom: 'Divin', f: 'Divine', nature: 2.6, niveau: 80, traits: 4 }, // les dieux et les Titans ; leur couleur est à eux (ton 6 dans src/ui/kit.js) : la 5 est celle des pièces Mythiques
  ];

  // ------------------------------------------------------------------ les bienfaits des Divins : à eux seuls, pour toute la forge, tant qu'ils sont membres ; { nom, texte, u: 'pc' (défaut) | 'n' | 'ms' }
  G.bienfaitEtoile = 0.25; // chaque étoile le renforce d'autant
  G.bienfaits = {
    atk: { nom: 'Bras d’Ilan', texte: '+{v} de dégâts pour Ilan' }, pv: { nom: 'Souffle d’Ilan', texte: '+{v} de vie pour Ilan' }, crit: { nom: 'Œil d’Ilan', texte: '+{v} de coups critiques pour Ilan', points: 1 },
    or: { nom: 'Bourse', texte: '+{v} d’or sur les ventes' }, composants: { nom: 'Besace', texte: '+{v} de composants à la chasse' }, xp: { nom: 'Savoir', texte: '+{v} d’expérience pour Ilan' },
    fenetre: { nom: 'Main sûre', texte: 'frappes plus faciles : {v} de plus pour viser', u: 'ms' }, talent: { nom: 'Talent', texte: '+{v} de Talent à la forge', u: 'n' },
    mine: { nom: 'Mine', texte: '+{v} de minerai' }, atelier: { nom: 'Atelier', texte: 'apprentis {v} plus rapides' }, absence: { nom: 'Veille', texte: '+{v} de gains en ton absence' }, obole: { nom: 'Oboles', texte: '+{v} obole chaque jour', u: 'n' },
    guilde: { nom: 'Guilde', texte: '+{v} de force pour toute la guilde' }, duree: { nom: 'Routes', texte: 'expéditions {v} plus courtes' }, repos: { nom: 'Repos', texte: 'toute la guilde se repose {v} plus vite' }, xpMembres: { nom: 'Leçons', texte: '+{v} d’expérience pour les membres' }, porte: { nom: 'Porte', texte: 'les candidats arrivent {v} plus vite' },
  };

  // ------------------------------------------------------------------ traits : { nom, texte, effets lus par le moteur ; signe : le trait d'un seul héros, jamais offert }
  G.traits = {
    costaud: { nom: 'Costaud', texte: '+12 % de force.', force: 0.12 },
    vif: { nom: 'Vif', texte: 'Ses expéditions durent 8 % de moins.', duree: 0.08 },
    glaneur: { nom: 'Glaneur', texte: '+12 % de composants rapportés.', butin: 0.12 },
    avare: { nom: 'Près de ses sous', texte: '+20 % d’or rapporté.', or: 0.2 },
    flair: { nom: 'Flair', texte: '+25 % de chances de trouver un noyau.', noyau: 0.25 },
    bavard: { nom: 'Bavard', texte: '+30 % de chances de rencontrer quelqu’un.', rencontre: 0.3 },
    pedagogue: { nom: 'Pédagogue', texte: 'Ses compagnons gagnent 25 % d’expérience en plus.', xpEquipe: 0.25 },
    studieux: { nom: 'Studieux', texte: '+40 % d’expérience pour lui.', xp: 0.4 },
    increvable: { nom: 'Increvable', texte: 'Se repose deux fois plus vite.', repos: 0.5 },
    solitaire: { nom: 'Solitaire', texte: '+60 % de force quand il part seul.', seul: 0.6 },
    gregaire: { nom: 'Esprit d’équipe', texte: '+5 % de force par compagnon de route.', nombre: 0.05 },
    meneur: { nom: 'Meneur', texte: '+6 % de force pour toute l’équipe.', equipe: 0.06 },
    portebonheur: { nom: 'Porte-bonheur', texte: '+8 points de chances de grande réussite.', grande: 0.08 },
    maladroit: { nom: 'Maladroit', texte: '−8 % de force, mais +20 % de composants. Il en tombe partout.', force: -0.08, butin: 0.2 },
    prudent: { nom: 'Prudent', texte: 'Un échec rapporte deux fois plus.', echec: 1 },
    tetu: { nom: 'Têtu', texte: '+25 % de force quand c’est mal parti (moins de 60 % de chances).', defi: 0.25 },
    noctambule: { nom: 'Noctambule', texte: '+20 % de force s’il part entre 20 h et 6 h.', nuit: 0.2 },
    matinal: { nom: 'Lève-tôt', texte: '+20 % de force s’il part entre 5 h et midi.', matin: 0.2 },
    dormeur: { nom: 'Gros dormeur', texte: '+25 % de force pour un voyage de huit heures ou plus.', long: 0.25 },
    sprinteur: { nom: 'Sprinteur', texte: '+25 % de force pour un voyage d’une heure ou moins.', court: 0.25 },
    natif: { nom: 'Du coin', texte: 'Deux fois plus à l’aise chez lui.', zone: 1 },
    voyageur: { nom: 'Grand voyageur', texte: 'Presque chez lui partout.', partout: 0.5 },
    mineur: { nom: 'Nez de mineur', texte: '+40 % de force sur les filons.', mission: { filon: 0.4 } },
    escorteur: { nom: 'Garde du corps', texte: '+40 % de force en escorte.', mission: { escorte: 0.4 } },
    fouilleur: { nom: 'Fouineur', texte: '+40 % de force dans les fouilles.', mission: { fouille: 0.4 } },
    sauveteur: { nom: 'Sauveteur', texte: '+40 % de force dans les sauvetages.', mission: { sauvetage: 0.4 } },
    eclaireur: { nom: 'Éclaireur', texte: '+40 % de force en reconnaissance.', mission: { reconnaissance: 0.4 } },
    chasseur: { nom: 'Chasseur', texte: '+40 % de force à la chasse aux noyaux.', mission: { noyaux: 0.4 } },
    cueilleur: { nom: 'Cueilleur', texte: '+40 % de force à la récolte.', mission: { recolte: 0.4 } },
    contrebandier: { nom: 'Contrebandier', texte: '+40 % de force en contrebande.', mission: { contrebande: 0.4 } },
    assiegeur: { nom: 'Assiégeur', texte: '+40 % de force dans les sièges.', mission: { siege: 0.4 } },
    titanicide: { nom: 'Tueur de géants', texte: '+30 % de force contre un Fléau.', mission: { titan: 0.3 } },
    collectionneur: { nom: 'Collectionneur', texte: '+8 % de force par pièce Épique ou mieux qu’il porte.', belles: 0.08 },
    coquet: { nom: 'Coquet', texte: '+18 % de force quand il porte tout ce qu’il peut porter.', complet: 0.18 },
    sansfacon: { nom: 'Sans façon', texte: '+15 % de force par emplacement vide. Les habits, c’est surfait.', vide: 0.15 },
    fidele: { nom: 'Fidèle', texte: 'Ses pièces prennent du vécu deux fois plus vite.', vecu: 1 },
    rancunier: { nom: 'Rancunier', texte: '+30 % de force à l’expédition qui suit un échec.', revanche: 0.3 },
    gourmand: { nom: 'Gourmand', texte: '+22 % de force, mais il mange 15 % des composants.', force: 0.22, butin: -0.15 },
    mysterieux: { nom: 'Mystérieux', texte: 'De −10 % à +40 % de force, selon le jour.', hasard: [-0.1, 0.4] },
    doyen: { nom: 'Doyen', texte: '+1 % de force par dizaine de membres dans la guilde.', guilde: 0.01 },
    brasdroit: { nom: 'Bras droit', texte: '+25 % de dégâts aux côtés d’Ilan.', duo: 0.25 },
    cuisinier: { nom: 'Bon cuisinier', texte: 'Toute l’équipe se repose 25 % plus vite.', reposEquipe: 0.25 },
    // les traits des Héros des mythes : un par personne, jamais offerts à quelqu'un d'autre (signe)
    'douze-travaux': { signe: 1, nom: 'Douze travaux', texte: '+20 % de force, et +30 % contre un Fléau.', force: 0.2, mission: { titan: 0.3 } },
    'regard-oblique': { signe: 1, nom: 'Regard oblique', texte: '+30 % de force quand c’est mal parti, et +8 points de chances de grande réussite.', defi: 0.3, grande: 0.08 },
    foulee: { signe: 1, nom: 'Jamais rattrapée', texte: 'Ses expéditions durent 15 % de moins.', duree: 0.15 },
    'ecole-des-heros': { signe: 1, nom: 'École des héros', texte: 'Ses compagnons gagnent 60 % d’expérience en plus.', xpEquipe: 0.6 },
    'table-ronde': { signe: 1, nom: 'Table ronde', texte: '+12 % de force pour toute l’équipe.', equipe: 0.12 },
    fureur: { signe: 1, nom: 'Fureur guerrière', texte: 'Quand il part seul, +100 % de force.', seul: 1 },
    'sang-de-dragon': { signe: 1, nom: 'Sang de dragon', texte: '+15 % de force, et +50 % de chances de trouver un noyau.', force: 0.15, noyau: 0.5 },
    'choix-des-braves': { signe: 1, nom: 'Choisit les braves', texte: '+50 % de force dans les sièges et les sauvetages.', mission: { siege: 0.5, sauvetage: 0.5 } },
    'main-de-maitre': { signe: 1, nom: 'Main de maître', texte: '+12 % de force par pièce Épique ou mieux. Elles prennent du vécu deux fois plus vite.', belles: 0.12, vecu: 1 },
    'chant-ancien': { signe: 1, nom: 'Chant ancien', texte: 'Toute l’équipe se repose 45 % plus vite.', reposEquipe: 0.45 },
    'poupee-sage': { signe: 1, nom: 'La poupée a dit', texte: '+10 points de chances de grande réussite, et un échec rapporte deux fois plus.', grande: 0.1, echec: 1 },
    'oeil-complet': { signe: 1, nom: 'L’œil complet', texte: '+12 % de force, et +50 % dans les reconnaissances et les fouilles.', force: 0.12, mission: { reconnaissance: 0.5, fouille: 0.5 } },
    epopee: { signe: 1, nom: 'Épopée', texte: '+50 % de force pour un voyage de huit heures ou plus.', long: 0.5 },
    'enfant-de-la-steppe': { signe: 1, nom: 'Enfant de la steppe', texte: '+25 % de force par emplacement vide, et +40 % à la récolte.', vide: 0.25, mission: { recolte: 0.4 } },
    'sept-epreuves': { signe: 1, nom: 'Sept épreuves', texte: '+50 % de force quand c’est mal parti (moins de 60 % de chances).', defi: 0.5 },
    'main-ouverte': { signe: 1, nom: 'Main ouverte', texte: '+60 % d’or rapporté.', or: 0.6 },
    'a-la-place-du-pere': { signe: 1, nom: 'À la place du père', texte: '+50 % de force en escorte. Se repose deux fois plus vite.', mission: { escorte: 0.5 }, repos: 0.5 },
    'soixante-douze-tours': { signe: 1, nom: 'Soixante-douze tours', texte: 'De 0 à +70 % de force, selon le jour.', hasard: [0, 0.7] },
    'un-gateau-un-ami': { signe: 1, nom: 'Un gâteau, un ami', texte: '+12 % de force par compagnon de route.', nombre: 0.12 },
    'rend-aux-pauvres': { signe: 1, nom: 'Rend aux pauvres', texte: '+50 % de force en contrebande, et +30 % d’or rapporté.', mission: { contrebande: 0.5 }, or: 0.3 },
    'se-leve-d-un-coup': { signe: 1, nom: 'Se lève d’un coup', texte: '+70 % de force à l’expédition qui suit un échec, et +10 % toujours.', force: 0.1, revanche: 0.7 },
    'toutes-les-histoires': { signe: 1, nom: 'Toutes les histoires', texte: '+80 % de chances de rencontrer quelqu’un, et +15 % de composants.', rencontre: 0.8, butin: 0.15 },
    'journee-sans-fin': { signe: 1, nom: 'Journée sans fin', texte: 'Ses expéditions durent 8 % de moins et rapportent 15 % de composants en plus.', duree: 0.08, butin: 0.15 },
    'deux-pour-un': { signe: 1, nom: 'Deux pour le prix d’un', texte: '+15 % de force, et +35 % de dégâts aux côtés d’Ilan.', force: 0.15, duo: 0.35 },
    // les mêmes, pour les Héros grecs
    'sauf-le-talon': { signe: 1, nom: 'Invulnérable, ou presque', texte: '+40 % de force, mais 4 points de chances de grande réussite en moins.', force: 0.4, grande: -0.04 },
    rempart: { signe: 1, nom: 'Le rempart', texte: '+10 % de force pour toute l’équipe, et +30 % en escorte.', equipe: 0.1, mission: { escorte: 0.3 } },
    'premiere-a-la-charge': { signe: 1, nom: 'Première à la charge', texte: '+45 % de force pour un voyage d’une heure ou moins, et +10 % toujours.', force: 0.1, court: 0.45 },
    'mille-ruses': { signe: 1, nom: 'Mille ruses', texte: '+45 % de force quand c’est mal parti, et +40 % de chances de rencontrer quelqu’un.', defi: 0.45, rencontre: 0.4 },
    'sept-peaux': { signe: 1, nom: 'Sept peaux de bœuf', texte: '+25 % de force dans les sièges et contre un Fléau.', mission: { siege: 0.25, titan: 0.25 } },
    'elle-l-avait-dit': { signe: 1, nom: 'Elle l’avait dit', texte: '+25 % de force quand c’est mal parti, et un échec rapporte deux fois plus.', defi: 0.25, echec: 1 },
    'trois-generations': { signe: 1, nom: 'Trois générations', texte: '+1,5 % de force par dizaine de membres dans la guilde.', guilde: 0.015 },
    'cinquante-rameurs': { signe: 1, nom: 'Cinquante rameurs', texte: '+8 % de force par compagnon de route, et +10 % de composants.', nombre: 0.08, butin: 0.1 },
    'chaudron-de-jouvence': { signe: 1, nom: 'Chaudron de jouvence', texte: 'Toute l’équipe se repose 30 % plus vite, et +30 % de chances de trouver un noyau.', reposEquipe: 0.3, noyau: 0.3 },
    'ne-te-retourne-pas': { signe: 1, nom: 'Ne te retourne pas', texte: '+60 % de force dans les sauvetages. Ses compagnons gagnent 25 % d’expérience en plus.', xpEquipe: 0.25, mission: { sauvetage: 0.6 } },
    'un-jour-sur-deux': { signe: 1, nom: 'Un jour sur deux', texte: '+7 % de force par compagnon de route, et +30 % de dégâts aux côtés d’Ilan.', nombre: 0.07, duo: 0.3 },
    'bien-recus': { signe: 1, nom: 'Toujours bien reçus', texte: '+50 % de chances de rencontrer quelqu’un, et +20 % de composants.', rencontre: 0.5, butin: 0.2 },
    'bon-berger': { signe: 1, nom: 'Bon berger', texte: '+35 % de force à la récolte, et +15 % de composants.', butin: 0.15, mission: { recolte: 0.35 } },
    patience: { signe: 1, nom: 'Longue patience', texte: '+35 % de force pour un voyage de huit heures ou plus. Se repose deux fois plus vite.', long: 0.35, repos: 0.5 },
    'le-fil-d-ariane': { signe: 1, nom: 'Le fil au poignet', texte: '+60 % de force dans les fouilles, et un échec rapporte deux fois plus.', echec: 1, mission: { fouille: 0.6 } },
    'chez-lui-dans-le-noir': { signe: 1, nom: 'Chez lui dans le noir', texte: '+35 % de force s’il part entre 20 h et 6 h, et +40 % quand il part seul.', nuit: 0.35, seul: 0.4 },
    inventeur: { signe: 1, nom: 'Inventeur', texte: '+10 % de force par pièce Épique ou mieux, et +30 % sur les filons.', belles: 0.1, mission: { filon: 0.3 } },
    'tour-de-l-ile': { signe: 1, nom: 'Trois tours par jour', texte: '+45 % de force en escorte, et +30 % dans les sièges.', mission: { escorte: 0.45, siege: 0.3 } },
    'l-autre-bout': { signe: 1, nom: 'L’autre bout du fil', texte: '+8 % de force pour toute l’équipe, et ses expéditions durent 5 % de moins.', equipe: 0.08, duree: 0.05 },
    'toujours-plus-haut': { signe: 1, nom: 'Toujours plus haut', texte: '+15 points de chances de grande réussite, mais 10 % de force en moins.', force: -0.1, grande: 0.15 },
    'trois-gardes': { signe: 1, nom: 'Trois tours de garde', texte: '+12 % de force, et +40 % en escorte.', force: 0.12, mission: { escorte: 0.4 } },
    'lampe-allumee': { signe: 1, nom: 'La lampe allumée', texte: '+30 % de force au départ entre 20 h et 6 h, et +6 points de chances de grande réussite.', nuit: 0.3, grande: 0.06 },
    'feu-vole': { signe: 1, nom: 'Le feu prêté', texte: '+10 % de force pour toute l’équipe. Ses compagnons gagnent 20 % d’expérience en plus.', equipe: 0.1, xpEquipe: 0.2 },
    passeur: { signe: 1, nom: 'Le passeur', texte: 'Ses expéditions durent 10 % de moins et rapportent 25 % d’or en plus.', duree: 0.1, or: 0.25 },
    'encore-une-fois': { signe: 1, nom: 'Encore une fois', texte: '+50 % de force à l’expédition qui suit un échec. Se repose deux fois plus vite.', repos: 0.5, revanche: 0.5 },
    'regard-de-pierre': { signe: 1, nom: 'Regard de pierre', texte: '+15 % de force, et +45 % à la chasse aux noyaux.', force: 0.15, mission: { noyaux: 0.45 } },
    'par-les-airs': { signe: 1, nom: 'Par les airs', texte: 'Ses expéditions durent 12 % de moins, et +20 % de force contre un Fléau.', duree: 0.12, mission: { titan: 0.2 } },
    'question-simple': { signe: 1, nom: 'Une question simple', texte: '+35 % de force quand c’est mal parti, et +25 % de chances de trouver un noyau.', defi: 0.35, noyau: 0.25 },
    'cent-yeux': { signe: 1, nom: 'Cent yeux ouverts', texte: '+60 % de force en reconnaissance, et +25 % en escorte.', mission: { reconnaissance: 0.6, escorte: 0.25 } },
    'tout-en-or': { signe: 1, nom: 'Tout en or', texte: '+40 % d’or rapporté, et +4 % de force par pièce Épique ou mieux.', belles: 0.04, or: 0.4 },
    'taillee-pour-ca': { signe: 1, nom: 'Taillée pour ça', texte: '+30 % de force quand elle porte tout ce qu’elle peut porter.', complet: 0.3 },
    'ce-qui-reste-au-fond': { signe: 1, nom: 'Ce qui reste au fond', texte: 'De −15 % à +90 % de force, selon le jour.', hasard: [-0.15, 0.9] },
    'toile-parfaite': { signe: 1, nom: 'Pas un fil qui dépasse', texte: '+22 % de composants. Ses pièces prennent du vécu deux fois plus vite.', butin: 0.22, vecu: 1 },
    'sans-regarder': { signe: 1, nom: 'Sans regarder', texte: '+35 % de force dans les fouilles et les reconnaissances.', mission: { fouille: 0.35, reconnaissance: 0.35 } },
    'armee-de-poche': { signe: 1, nom: 'Armée de poche', texte: '+6 % de force par compagnon de route, et +30 % à la récolte.', nombre: 0.06, mission: { recolte: 0.3 } },
    enracinee: { signe: 1, nom: 'Bien enracinée', texte: 'Deux fois plus à l’aise chez elle. Ses expéditions durent 6 % de moins.', duree: 0.06, zone: 1 },
    // les Divins : plus forts que ceux des héros, et chacun n'est qu'à un seul
    foudre: { signe: 1, nom: 'La foudre', texte: '+35 % de force, et +25 % de dégâts aux côtés d’Ilan.', force: 0.35, duo: 0.25 },
    'longue-liste': { signe: 1, nom: 'La longue liste', texte: '+12 % de force pour toute l’équipe, et +60 % à l’expédition qui suit un échec. Elle a noté qui.', equipe: 0.12, revanche: 0.6 },
    'ebranle-la-terre': { signe: 1, nom: 'Ébranle la terre', texte: '+20 % de force, et +60 % dans les sièges.', force: 0.2, mission: { siege: 0.6 } },
    'richesses-du-dessous': { signe: 1, nom: 'Richesses du dessous', texte: '+40 % de chances de trouver un noyau, et +40 % d’or rapporté.', noyau: 0.4, or: 0.4 },
    moisson: { signe: 1, nom: 'La grande moisson', texte: '+30 % de composants rapportés, et +40 % de force à la récolte.', butin: 0.3, mission: { recolte: 0.4 } },
    egide: { signe: 1, nom: 'Sous l’égide', texte: '+15 % de force pour toute l’équipe, et un échec rapporte deux fois plus.', equipe: 0.15, echec: 1 },
    'plein-soleil': { signe: 1, nom: 'Plein soleil', texte: '+45 % de force s’il part entre 5 h et midi, et toute l’équipe se repose 25 % plus vite.', matin: 0.45, reposEquipe: 0.25 },
    'chasse-sous-la-lune': { signe: 1, nom: 'Chasse sous la lune', texte: '+35 % de force si elle part entre 20 h et 6 h, et +50 % à la chasse aux noyaux.', nuit: 0.35, mission: { noyaux: 0.5 } },
    'cri-de-guerre': { signe: 1, nom: 'Le cri de guerre', texte: '+45 % de force. On l’entend de trois vallées.', force: 0.45 },
    'coup-de-foudre': { signe: 1, nom: 'Coup de foudre', texte: 'Deux fois plus de chances de rencontrer quelqu’un, et +30 % d’or rapporté.', rencontre: 1, or: 0.3 },
    'forge-des-dieux': { signe: 1, nom: 'La forge des dieux', texte: '+15 % de force par pièce Épique ou mieux qu’il porte, et ses pièces prennent du vécu deux fois plus vite.', belles: 0.15, vecu: 1 },
    'ailes-aux-talons': { signe: 1, nom: 'Des ailes aux talons', texte: 'Ses expéditions durent 20 % de moins, et +40 % de force en contrebande.', duree: 0.2, mission: { contrebande: 0.4 } },
    'dernier-banquet': { signe: 1, nom: 'Le dernier banquet', texte: '+6 % de force par compagnon de route, et toute l’équipe se repose 40 % plus vite.', nombre: 0.06, reposEquipe: 0.4 },
    'six-mois-chacun': { signe: 1, nom: 'Six mois chacun', texte: '+25 % de force la nuit, +25 % le matin, et +6 points de chances de grande réussite.', nuit: 0.25, matin: 0.25, grande: 0.06 },
    'le-feu-ne-s-eteint-pas': { signe: 1, nom: 'Le feu ne s’éteint pas', texte: '+8 % de force pour toute l’équipe, qui se repose 30 % plus vite.', equipe: 0.08, reposEquipe: 0.3 },
    'semer-la-panique': { signe: 1, nom: 'Semer la panique', texte: '+45 % de force quand c’est mal parti, et +40 % en reconnaissance.', defi: 0.45, mission: { reconnaissance: 0.4 } },
    'temps-qui-passe': { signe: 1, nom: 'Le temps qui passe', texte: '+60 % de force pour un voyage de huit heures ou plus, et tous les voyages durent 10 % de moins.', long: 0.6, duree: 0.1 },
    'porte-le-ciel': { signe: 1, nom: 'Porte le ciel', texte: '+30 % de force, et +40 % dans les sièges.', force: 0.3, mission: { siege: 0.4 } },
    'tour-du-monde': { signe: 1, nom: 'Le tour du monde', texte: 'Chez lui partout, et +20 % de composants rapportés.', partout: 1, butin: 0.2 },
    'plus-haut-que-le-jour': { signe: 1, nom: 'Plus haut que le jour', texte: '+35 % de force s’il part entre 5 h et midi, et +10 points de chances de grande réussite.', matin: 0.35, grande: 0.1 },
    'pierre-emmaillotee': { signe: 1, nom: 'Le coup du caillou', texte: '+60 % de force en escorte, et un échec rapporte deux fois plus.', echec: 1, mission: { escorte: 0.6 } },
    'juste-mesure': { signe: 1, nom: 'La juste mesure', texte: '+30 % de force quand elle porte tout ce qu’elle peut porter, et +8 points de chances de grande réussite.', complet: 0.3, grande: 0.08 },
    'terre-mere': { signe: 1, nom: 'La terre mère', texte: '+2 % de force par dizaine de membres dans la guilde, et +15 % de composants.', guilde: 0.02, butin: 0.15 },
    'nuit-noire': { signe: 1, nom: 'Nuit noire', texte: '+60 % de force si elle part entre 20 h et 6 h.', nuit: 0.6 },
    'oeil-dans-le-puits': { signe: 1, nom: 'Un œil dans le puits', texte: 'Ses compagnons gagnent 50 % d’expérience en plus, et +8 points de chances de grande réussite.', xpEquipe: 0.5, grande: 0.08 },
    'marteau-qui-revient': { signe: 1, nom: 'Le marteau qui revient', texte: '+25 % de force, et +50 % contre un Fléau.', force: 0.25, mission: { titan: 0.5 } },
    'ce-n-etait-pas-moi': { signe: 1, nom: 'Ce n’était pas moi', texte: 'De 0 à +110 % de force, au hasard. Lui, il sait déjà combien.', hasard: [0, 1.1] },
    'moitie-des-braves': { signe: 1, nom: 'La moitié des braves', texte: '+50 % de force dans les sauvetages, et +50 % à l’expédition qui suit un échec.', revanche: 0.5, mission: { sauvetage: 0.5 } },
    'douze-heures-de-nuit': { signe: 1, nom: 'Douze heures de nuit', texte: '+30 % de force la nuit, et +30 % le matin.', matin: 0.3, nuit: 0.3 },
    'plume-contre-coeur': { signe: 1, nom: 'Plume contre cœur', texte: '+25 % de force quand il porte tout ce qu’il peut porter, et +50 % dans les sauvetages.', complet: 0.25, mission: { sauvetage: 0.5 } },
    'neuf-vies': { signe: 1, nom: 'Neuf vies', texte: 'Se repose deux fois plus vite, et +10 points de chances de grande réussite.', repos: 0.5, grande: 0.1 },
    // … et ceux de la Compagnie des Ombres
    'releve-les-ombres': { signe: 1, nom: 'Relève les ombres', texte: '+30 % de force, et les ombres de tes combats se relèvent toutes seules.', force: 0.3, ombres: 1 },
    'souffle-du-dragon': { signe: 1, nom: 'Le souffle du dragon', texte: '+30 % de force, et +45 % contre un Fléau.', force: 0.3, mission: { titan: 0.45 } },
    'dernier-debout': { signe: 1, nom: 'Le dernier debout', texte: '+25 % de force, et +45 % en escorte.', force: 0.25, mission: { escorte: 0.45 } },
    'lame-de-minuit': { signe: 1, nom: 'La lame de minuit', texte: '+40 % de force s’il part entre 20 h et 6 h, et +15 % de dégâts aux côtés d’Ilan.', nuit: 0.4, duo: 0.15 },
    'toujours-faim': { signe: 1, nom: 'Toujours faim', texte: '+20 % de force, et +30 % de chances de trouver un noyau.', force: 0.2, noyau: 0.3 },
    avalanche: { signe: 1, nom: 'L’avalanche', texte: '+15 % de force, et +45 % dans les sièges.', force: 0.15, mission: { siege: 0.45 } },
    'meute-de-cranes': { signe: 1, nom: 'La meute', texte: '+9 % de force par compagnon de route.', nombre: 0.09 },
    nuee: { signe: 1, nom: 'La nuée', texte: '+20 % de composants, et +35 % de force en reconnaissance.', butin: 0.2, mission: { reconnaissance: 0.35 } },
    'sang-froid': { signe: 1, nom: 'Sang-froid', texte: 'Un échec rapporte deux fois plus, et +10 points de chances de grande réussite.', echec: 1, grande: 0.1 },
    'berger-des-feux': { signe: 1, nom: 'Berger des feux follets', texte: '+10 % de force pour toute l’équipe, et +40 % dans les fouilles.', equipe: 0.1, mission: { fouille: 0.4 } },
    'deux-feux': { signe: 1, nom: 'Deux feux', texte: '+10 % de force par pièce Épique ou mieux, et +20 % de dégâts aux côtés d’Ilan.', belles: 0.1, duo: 0.2 },
    'chaines-rompues': { signe: 1, nom: 'Les chaînes rompues', texte: '+30 % de force quand il porte tout ce qu’il peut porter, et se repose deux fois plus vite.', complet: 0.3, repos: 0.5 },
    'tout-a-un-prix': { signe: 1, nom: 'Tout a un prix', texte: '+50 % d’or rapporté, et +25 % de force en contrebande.', or: 0.5, mission: { contrebande: 0.25 } },
    'a-vole-le-mais': { signe: 1, nom: 'A volé le maïs', texte: '+8 % de force pour toute l’équipe, et +50 % à la récolte.', equipe: 0.08, mission: { recolte: 0.5 } },
  };

  // ------------------------------------------------------------------ missions : { nom, durées possibles en secondes, places [min, max] }
  G.missions = {
    recolte: { nom: 'Récolte' }, filon: { nom: 'Filon' }, escorte: { nom: 'Escorte' }, noyaux: { nom: 'Chasse aux noyaux' }, fouille: { nom: 'Fouille' }, sauvetage: { nom: 'Sauvetage' }, contrebande: { nom: 'Contrebande' }, reconnaissance: { nom: 'Reconnaissance' }, siege: { nom: 'Siège' }, titan: { nom: 'Fléau' },
  };

  // ------------------------------------------------------------------ conditions spéciales : clé → arguments attendus (voir docs/GUILDE.md, section 4)
  // n : nombre ; z : zone 0-6 (6 : le Puits) ; q : qualité 0-5 ; t : métal ; fam ; slot ; role ; esp : espèce ; gr : groupe ; id : recrue ; cl : client ; riv : rival ; bat ; type : mission ; mj : 'MM-JJ' ; mot ; … : autant qu'on veut
  G.cles = {
    forge: 'n', forgeFam: 'fam n', forgeSlot: 'slot n', forgeQ: 'q n', forgeMetal: 't n', serieQ: 'q n', sansFaute: 'n', parfaits: 'n', rates: 'n', plus: 'n', renfortsRates: 'n', guigne: 'n', fondus: 'n', vendus: 'n', maitrise: 'n',
    tues: 'n', boss: 'z', exploits: 'n', defaites: 'n', parades: 'n', puits: 'n', duels: 'n', duel: 'riv', sansRien: '',
    pauvre: '', riche: 'n', livraisons: 'n', coeurs: 'cl n', eclats: 'n', mineurs: 'n', pioche: 'n', batiment: 'bat n', renom: 'n', vies: 'n', titres: 'n', livre: 'n',
    niveau: 'n', membres: 'n', groupe: 'gr n', espece: 'esp n', role: 'role n', rarete: 'r n', avec: 'id …', expe: 'n', expeZone: 'z n', expeType: 'type n', echecs: 'n', trajet: 'n', equipe: 'id …', equipeEspece: 'esp n', equipeRole: 'role n', seul: 'n', econduits: 'n', voeux: 'n', siege: 'z', sieges: 'n', titans: 'n', vecu: 'n', bossAvec: 'z id',
    heure: 'n n', jour: 'n', date: 'mj mj', lune: '', treize: '', absence: 'n', jours: 'n', geste: 'mot', nomme: 'mot',
    appels: 'n', oboles: 'n', enigmes: 'n', ombres: 'n',
  };
  G.gestes = ['enclume', 'feu', 'banniere', 'porte', 'chaise', 'lustre']; // ce que l'on peut toucher trop souvent dans la Salle

  // ------------------------------------------------------------------ rôles : { nom, de (ce qu'une mission réclame), cadence (secondes entre deux actions aux côtés d'Ilan), texte (ce qu'il fait en combat), mission (ce qu'il apporte en voyage), effet lu par J.missions }
  G.roles = {
    bouclier: { nom: 'Bouclier', de: 'un bouclier', cadence: 11, texte: 'Absorbe une partie des coups pendant 3 s.', mission: 'Un échec rapporte 20 points de plus.', effet: { echec: 0.2 } },
    seisme: { nom: 'Séisme', de: 'un séisme', cadence: 12, texte: 'Sonne les ennemis et entame la garde.', mission: '+8 % de composants.', effet: { butin: 0.08 } },
    embuscade: { nom: 'Embuscade', de: 'une embuscade', cadence: 9, texte: 'Surgit derrière le plus faible.', mission: 'Le voyage dure 6 % de moins.', effet: { duree: 0.06 } },
    soin: { nom: 'Soin', de: 'un soigneur', cadence: 10, texte: 'Rend de la vie à toute l’équipe.', mission: '20 % de repos en moins pour tous.', effet: { repos: 0.2 } },
    mecenat: { nom: 'Mécénat', de: 'un mécène', cadence: 8, texte: 'Transperce, et chaque coup rapporte.', mission: '+12 % d’or.', effet: { or: 0.12 } },
    rune: { nom: 'Rune', de: 'un runiste', cadence: 13, texte: 'Une rune frappe tous les ennemis.', mission: '+10 % de noyaux.', effet: { noyau: 0.1 } },
  };

  // ------------------------------------------------------------------ la porte : qui frappe, quand, et ce qu'il demande
  G.premiers = ['petite-jeanne', 'plainpied', 'poussif']; // les premiers candidats, dans l'ordre ; un nom que personne ne porte est ignoré, le hasard complète avec des Communs
  G.porte = {
    places: 3,                                       // candidats en attente au plus ; G.niveaux en ajoute
    delais: [2, 5, 9, 15, 25, 40, 60, 90, 120], fin: 300, // minutes avant chaque nouveau venu, depuis la fondation, puis toujours « fin »
    vite: 0.015,                                     // délai raccourci par niveau de guilde
    poids: [48, 32, 15, 5, 1, 0],                       // tirage par rareté, parmi ceux qui restent
    voie: 14400, voies: 3,                           // secondes entre deux voies spéciales ; au-delà de tant de voies à la porte, les suivantes patientent
    route: 0.05,                                     // chance de croiser quelqu'un pendant une expédition réussie
  };
  /* prix d'entrée, par rareté. piece : [métal en dessous de celui du moment, qualité] (jamais plus que ce que la forge sait faire aujourd'hui) ; or : secondes de revenu de l'atelier, et au moins tant d'épées du moment */
  G.prix = {
    piece: [[1, 0], [1, 1], [0, 1], [0, 2], [0, 3], [0, 4]], or: [240, 480, 1200, 2700, 7200, 14400], epees: [4, 7, 12, 20, 40, 80], composants: [8, 14, 24, 40, 70, 120], eclats: [5, 10, 20, 40, 90, 180],
  };
  G.indices = [8, 15, 30, 60, 100, 200];                  // éclats pour lire en clair les conditions d'une énigme, par rareté

  // ------------------------------------------------------------------ un membre
  G.membre = {
    base: 10, niveau: 0.035, etoile: 0.2, vide: 0.3, // force : 10 × nature × (1 + 3,5 % par niveau) × (1 + 20 % par étoile) × équipement × traits ; un emplacement vide vaut 0,3
    poids: { arme: 0.45, armure: 0.25, casque: 0.15, anneau: 0.15 }, metal: 1, // poids des emplacements, ramenés à 1 sur ceux du corps ; une pièce compte au plus pour le métal de la dernière zone ouverte + 1
    xp: [40, 1.6],                                   // expérience totale au niveau n : 40 × (n − 1)^1,6. Repère : une trentaine par heure de voyage réussi
    vecu: 30, envies: [3, 6, 12], reves: [2, 3, 4], reveDebut: 1, // vécu au plus ; expéditions réussies avant chaque envie ; qualité rêvée (Rare tant que la forge ne sait pas mieux faire)
    repos: 0.4, reposMax: 7200, sansTrait: ['maladroit', 'gourmand', 'sansfacon', 'coquet'], // ce que le trait offert à la deuxième étoile n'est jamais
  };
  G.permanents = ['force', 'belles', 'complet', 'vide', 'guilde']; // effets de traits déjà comptés dans J.guilde.force ; tous les autres dépendent du voyage et sont lus par J.missions
  G.duo = { part: 0.35, min: 0.08, rarete: 0.1, niveau: 0.3, def: 0.15, pv: 0.3 }; // un compagnon d'Ilan : part de son arme, au moins 8 % de l'attaque d'Ilan ; +10 % par rareté, +30 % au niveau 60 ; ce que son armure donne à Ilan

  // ------------------------------------------------------------------ l'expérience de la guilde (repères pour J.missions : voyage, par heure réussie)
  G.xp = { fondation: 20, recrue: [20, 32, 55, 90, 180, 400], voyage: 10, envie: [40, 80, 150], groupe: [80, 240], siege: [120, 200, 320, 480, 700, 1000], titan: [60, 90, 130, 220] };
  /* niveaux 1 à 20 : xp totale pour y arriver, ce qu'il ouvre (les nombres s'ajoutent au niveau d'avant), et ce qu'on en dit */
  const N = (xp, gain, plus) => Object.assign({ xp, gain }, plus);
  G.niveaux = [
    N(0, 'Une enclume, deux chaises, et des gens pour s’y asseoir.', { equipe: 2, voyages: 2, porte: 0, compagnons: 2, salle: 1 }),
    N(80, 'Un premier siège : la Carrière est à reprendre.'), N(240, 'Trois membres par expédition.', { equipe: 1 }), N(500, 'Une expédition de plus en même temps, et le siège du Bois.', { voyages: 1 }),
    N(900, 'La Salle s’agrandit. Et le Fléau de la semaine vous a remarqués.', { salle: 1 }), N(1500, 'Quatre membres par expédition, et le siège des Galeries.', { equipe: 1 }), N(2300, 'Une place de plus devant la porte.', { porte: 1 }), N(3400, 'Une expédition de plus en même temps.', { voyages: 1 }),
    N(4800, 'Cinq membres par expédition, et le siège de Vaur.', { equipe: 1 }), N(6500, 'Un troisième compagnon aux côtés d’Ilan, et une grande salle.', { compagnons: 1, salle: 1 }), N(8500, 'Une place de plus devant la porte.', { porte: 1 }), N(10800, 'Une expédition de plus en même temps, et le siège de la Forteresse.', { voyages: 1 }),
    N(13400, 'Une place de plus devant la porte.', { porte: 1 }), N(16400, 'Une expédition de plus en même temps.', { voyages: 1 }), N(20000, 'Un château. Un vrai. Et le siège du Nid.', { salle: 1 }), N(24000, 'Une place de plus devant la porte.', { porte: 1 }),
    N(28500, 'Une expédition de plus en même temps.', { voyages: 1 }), N(33500, 'Une place de plus devant la porte.', { porte: 1 }), N(39000, 'Une expédition de plus en même temps.', { voyages: 1 }), N(45000, 'Plus rien à ouvrir. On ouvre quand même une fenêtre.', { porte: 1, voyages: 1 }),
  ];
  G.niveauForce = 0.02;                              // de force pour tous, par niveau au-dessus du premier
  G.sieges = [2, 4, 6, 9, 12, 15]; G.titanNiveau = 5; // niveau de guilde nécessaire, par zone ; et pour le Fléau

  // ------------------------------------------------------------------ le Registre
  G.groupe = { force: [0, 0.03, 0.08], eclats: [0, 20, 60] }; // force de ses membres quand un groupe est à moitié, puis complet
  G.rangs = [ // nombre de membres : le rang de la guilde ; n: 0 : tout le Registre
    { n: 25, nom: 'Petite compagnie', eclats: 25, xp: 100 }, { n: 50, nom: 'Vraie compagnie', eclats: 50, xp: 200 }, { n: 100, nom: 'Bataillon hétéroclite', eclats: 100, xp: 400 },
    { n: 200, nom: 'Légion mal rangée', eclats: 200, xp: 800 }, { n: 300, nom: 'Peuple entier', eclats: 300, xp: 1200 }, { n: 0, nom: 'Tout le monde', eclats: 1000, xp: 3000 },
  ];

  // ------------------------------------------------------------------ le blason et le nom
  G.blason = {
    formes: 8, motifs: 12, // dessinés dans src/gfx/blason.js, dans cet ordre
    couleurs: ['#c8352e', '#e8752a', '#f2b632', '#7fae3a', '#2f7d4f', '#2a8f9c', '#2f62b8', '#4a3a9a', '#8a3f9e', '#c9568a', '#7a4a2c', '#8f99a8', '#f3e9d2', '#23222b'],
    noms: ['Rouge braise', 'Orange forge', 'Or', 'Vert mousse', 'Vert sapin', 'Turquoise', 'Bleu roi', 'Indigo', 'Violet', 'Rose', 'Cuir', 'Acier', 'Crème', 'Suie'],
  };
  G.noms = [ // le dé, à la fondation
    'Les Derniers Arrivés', 'La Compagnie du Clou', 'Les Marteaux Fatigués', 'L’Enclume et Compagnie', 'Les Bons à Rien Faire', 'La Dette Commune', 'Les Mains Noires', 'Le Clan du Tabouret', 'Les Sans-Facture', 'La Bande à Ilan', 'Les Braises Tièdes', 'L’Ordre du Mardi',
    'Les Boulons Libres', 'La Table du Fond', 'Les Repris de Forge', 'Les Têtes de Pioche', 'Le Cercle Presque Rond', 'Les Vieux Gonds', 'La Dernière Chaise', 'Les Beaux Restes', 'Les Tard Venus', 'La Tenaille Joyeuse', 'Les Sept et Quelques', 'Le Banc des Braves',
    'Les Étincelles', 'La Horde Polie', 'Les Enfants du Soufflet', 'L’Union des Seuls', 'Les Gants Percés', 'La Soupe à Neuf Heures', 'Les Clous Tordus', 'Le Feu Qui Reste', 'Les Portes Ouvertes', 'La Rouille Heureuse', 'Les Mal Assis', 'Le Dernier Rang',
  ];

  // ------------------------------------------------------------------ le Fléau de la semaine : un des six boss, géant et d'une autre couleur ; faible : le rôle ou le coin des membres qui frappent moitié plus fort
  G.titans = [
    { id: 'gelee', boss: 'grande-gelee', nom: 'La Gelée-Mère', titre: 'Elle a mangé la montagne d’à côté', teinte: '#c9568a', faible: { role: 'rune' } },
    { id: 'loup', boss: 'balafre', nom: 'Le Loup de Mille Hivers', titre: 'La neige fond quand il passe. De peur.', teinte: '#7fb8e8', faible: { zone: 1 } },
    { id: 'nuit', boss: 'mere-ombres', nom: 'La Grande Nuit', titre: 'Elle éteint les villes une par une', teinte: '#8a3f9e', faible: { role: 'soin' } },
    { id: 'pierre', boss: 'colosse', nom: 'Le Colosse Entier', titre: 'L’autre était fendu. Pas lui.', teinte: '#d9a441', faible: { role: 'seisme' } },
    { id: 'serment', boss: 'capitaine', nom: 'Le Général sans Armée', titre: 'Il a tenu. Les autres, non.', teinte: '#c8352e', faible: { role: 'embuscade' } },
    { id: 'ver', boss: 'sidrael', nom: 'Le Ver du Matin', titre: 'Il se lève avant tout le monde, et il a faim', teinte: '#4fb8a0', faible: { zone: 5 } },
  ];
  G.gesteFois = 12; // touchers avant qu'un geste de la Salle devienne « beaucoup trop »
  const lisse = (o) => { for (const k in o) if (typeof o[k] === 'string') o[k] = propre(o[k]).replace(/ %/g, '\u00a0%'); else if (o[k] && typeof o[k] === 'object') lisse(o[k]); }; lisse(G); // les insécables, comme pour les fiches
})(typeof window !== 'undefined' ? window : globalThis);
