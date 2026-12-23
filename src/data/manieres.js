/* La manière de chacun : l'arme qu'il réclame au forgeron, ce qu'il fait du métal qu'on lui donne, et comment il se tient.
   Une ligne = une personne. Les mots sont ceux de src/gfx/manieres.js ; « - » pour rien.
     un corps humain :   nom = arme coiffe épaule torse pans attitude carrure
     un autre corps :    nom = arme coiffe épaule attitude
   Ilan n'est pas ici : il porte ses pièces telles qu'il les forge. */
(function (root) {
  'use strict';
  const D = root.DATA, T = {};
  const lis = (s) => s.trim().split('\n').forEach((l) => { const [id, q] = l.trim().split(' = '), m = q.split(' '); T[id] = m.length === 4 ? `${m[0]} ${m[1]} ${m[2]} - - ${m[3]} -` : q; });

  /* ---------- les visages connus : clients et rivaux ---------- */
  lis(`
    maera = claymore visiere lames plates lames fier grand
    dorn = enclume cornes ronde ventriere plaque epaule large
    nim = kunai masque bande harnais - felin fin
    aubin = cloche - feuilles broche chaine priere large
    ysolde = sceptre laurier chaines pectoral chaine las fin+jambes
    oswin = lanterne lunettes - broche - las sec
    gaspard = caducee - chaines coeur chaine calme sec+grand
    suie = pioche lunettes bande harnais - nerveux petit
    orvane = colonne halo cristaux harnais - croise colosse
    navet = racine mailles targe ventriere - jovial trapu
    pioche = pioche mentonniere sode harnais plaque epaule jambes
    ombre = pennes capuchon pointes oblique - revers petit+sec
    grosbill = etoile crete pointes lamelles lames brute colosse
    selene = lune ailettes pennes gorgerin - escrime fin+grand
    tankpapy = flamberge couronne targe plates plaque mur large
    mimosa = croissants bandeau feuilles coeur - defi petit
    braskor = crane belier fourrure harnais chaine croise colosse
    corbeau = faux frontal - broche chaine mage fin+grand
    kaiser = rapiere couronne lames ecailles lames defi buste
    lune = griffes halo pennes lamelles - felin jambes
    azrel = katana masque pointes oblique plaque calme grand+sec
  `);

  /* ---------- les bêtes à coquille, gelées et tentacules ---------- */
  lis(`
    plainpied = parapluie halo ronde calme
    audoine-blutoir = balai bandeau feuilles jovial
    tiburce-longsouffle = cloche ailettes chaines las
    sire-oudin = etendard crete lames mur
    camomille-verse = louche laurier feuilles calme
    zelmire = tison couronne ronde jovial
    brandolin = ailettes halo fourrure las
    sosthene-tantot = stylets lunettes bande las
    noema = lanterne lunettes chaines priere
    ploc = crochets eclats cristaux nerveux
    gelase-risette = poele halo cristaux jovial
    leopold-demoule = sai couronne cristaux felin
    prudence-opercule = cle bandeau sode mur
    commodore-ablette = eventails crete targe fier
    ilario-gloup = brisee frontal chaines defi
    les-dondaine = fleau eclats ronde jovial
    etablissements-mou = couperet halo targe croise
    oriande = croissants laurier cristaux mage
    baldric = hallebarde visiere lames mur
    eudoxie = etendard couronne targe jovial
    ogier-plumeau = claymore - pennes haute
    fernande-fremis = louche - ronde nerveux
    perrin-talon = hachettes - bande epaule
    crispin-troissous = etoile - chaines mur
    clotaire-battant = crochets - pointes basse
    ermeline-soucoupe = rapiere - feuilles fier
    hegesippe-gargousse = lanterne - lames defi
    absalon = sceptre - crane calme
    amadis-courantdair = cimeterre - pennes escrime
    hermangarde = ancre - targe las
    huguette-torsade = stylets lunettes feuilles calme
    gedeon-soupolait = fleau cornes pointes brute
    marinette-mousse = eventails ailettes ronde jovial
    maitre-buvard = caducee lunettes chaines croise
    ottavio-tutti = cloche laurier cristaux haute
    basile-grandfond = harpe visiere targe defi
    alizee-hautlecoeur = lune halo pennes nerveux
    celestin-pendeloque = sceptre couronne cristaux fier
    domitille-sillage = cimeterre bandeau crane revers
  `);

  /* ---------- les pierres, les feux et le ciel ---------- */
  lis(`
    tertre = racine belier feuilles calme
    faustin = claymore mentonniere targe mur
    hjalmar = harpon cornes cristaux croise
    ignace = etoile cornes pointes brute
    pelagie = croissants eclats cristaux mage
    anatole-neve = parapluie ailettes ronde jovial
    maximien = xiphos laurier lames fier
    sosthene = feuille halo targe calme
    castel-greve = colonne crete targe mur
    kaolin = eventails couronne ronde fier
    roch-mael = colonne mentonniere chaines mur
    lumignon = lanterne visiere ronde nerveux
    braisier = hachettes mentonniere bande epaule
    hermance = louche eclats cristaux mage
    trois-avis = eclair couronne pointes defi
    colette = etendard bandeau feuilles jovial
    honore = poele mentonniere ronde jovial
    fulgence = lanterne halo lames fier
    placide = stylets masque chaines calme
    boniface = cloche cornes pointes nerveux
    gresil = stylets halo cristaux priere
    achille-volute = plume masque - escrime
    ambroise = ankh laurier feuilles calme
    brumaire = pennes capuchon chaines basse
    isaure = lune ailettes cristaux las
    cyprienne = fleau eclats lames haute
    clothilde = etoile bandeau cristaux defi
    barnabe = khopesh masque ronde las
    louison = flamberge laurier pointes fier
    tardif = harpon ailettes pennes basse
    olympe = faucille masque lames mage
    octavie = croissants couronne targe mage
    peut-etre = sceptre eclats cristaux calme
  `);

  /* ---------- ce qui pousse ---------- */
  lis(`
    aldebrand = couperet mentonniere bande defi
    orsoline = lanterne halo cristaux priere
    nicephore = louche masque sode calme
    rosalba = hachettes ailettes targe jovial
    ptolemas = sceptre belier feuilles mage
    ursule = faucille bandeau ronde mur
    paraphe = plume mentonniere chaines las
    sousbois = racine cornes fourrure croise
    brodequin = kunai visiere bande felin
    rouvrard = massue - targe calme
    florimond = rame - feuilles escrime
    osaro = claymore - lames fier
    vauquelin = etoile - pointes las
    loreline = eventails - feuilles mage
    calville = hache - ronde jovial
    alienor = balai - chaines priere
    vingt-quatre = croissants - cristaux nerveux
    tamaro = khopesh - fourrure croise
    mesquite = stylets - pointes defi
    bouchain = rapiere - lames croise
    ravi = etendard - ronde jovial
    azalais = faucille - cristaux las
    reverdie = fourche - feuilles nerveux
    pousse-toi = xiphos - bande defi
    regis = fleau - chaines croise
    garance = brisee - targe mur
    chandelle = ailettes capuchon ronde nerveux
    pelisson = crochets halo chaines las
    lelong = hallebarde visiere sode mur
    rigaud = hachettes crete pointes haute
    gousset = feuille masque chaines basse
    crepite = kunai eclats cristaux nerveux
    prestou = hache mentonniere fourrure epaule
    mirador = croissants visiere pennes defi
    fulbert = racine frontal feuilles croise
    moufle = fourche mentonniere fourrure nerveux
    filoche = ciseaux bandeau feuilles jovial
    zelie = eventails ailettes sode felin
    trente-huit = aiguille masque lames calme
    paillet = etoile frontal targe defi
    mardi = ailettes couronne fourrure fier
    fetu = cle masque chaines escrime
  `);

  /* ---------- les objets ---------- */
  lis(`
    engoulevent = couperet belier crane brute
    tournebride = rame ailettes pennes epaule
    fanchon = rapiere couronne feuilles escrime
    capiton = cloche mentonniere ronde calme
    petit-cru = hachettes belier targe jovial
    osiere = faucille laurier feuilles jovial
    estafette = etendard ailettes pennes defi
    ferdinand = etoile frontal lames mur
    dacapo = fleau halo chaines haute
    dounia = eventails couronne feuilles mage
    bigorne = enclume cornes lames brute
    errata = plume lunettes chaines nerveux
    tain = sceptre laurier cristaux fier
    verveine = louche ailettes feuilles calme
    hippolyte = scie lunettes chaines las
    falot = lanterne capuchon bande nerveux
    bancale = sai couronne targe defi
    felicite = cloche halo ronde haute
    colvert = hallebarde crete pennes escrime
    cagnotte = massue laurier targe jovial
    poterne = cle visiere lames mur
    pampille = harpe couronne cristaux las
    poussif = ailettes mentonniere bande las
    galopin = feuille plumet pennes haute
    boutefeu = etoile mentonniere pointes jovial
    caporal-socle = hallebarde plumet lames mur
    bocal = trident visiere sode fier
    pastille = stylets lunettes chaines croise
    ourlet = ciseaux bandeau bande calme
    rengaine = fleau ailettes ronde jovial
    aristide = sai masque pointes haute
    jean-lou = scie masque lames calme
    poussah = flamberge crete ronde defi
    gauche-droite = hachettes bandeau bande nerveux
    paluche = massue crete lames brute
    echo = claymore plumet pennes croise
    sire-absent = harpe visiere lames fier
    trente-et-un = pioche visiere fourrure las
    nepomucene = caducee masque sode calme
    taffetas = harpe laurier cristaux escrime
    grande-maille = crochets bandeau fourrure epaule
    petite-maille = kunai ailettes bande felin
    percale = etendard halo chaines mage
  `);

  /* ---------- les ailes ---------- */
  lis(`
    verrouil = cle visiere chaines croise
    ferreol = cloche visiere fourrure las
    papa-ovide = harpon bandeau ronde mur
    berthilde = ciseaux laurier feuilles jovial
    bavolet = rapiere crete lames defi
    theodule = glaive halo pennes fier
    melchior = poele crete fourrure nerveux
    tournevent = kunai plumet pennes defi
    mouillard = ancre lunettes ronde las
    ernestine = hallebarde plumet pointes haute
    anicet = cimeterre mentonniere sode calme
    valmire = lune couronne cristaux fier
    philiberte = khopesh ailettes pennes escrime
    exupere = faucille lunettes chaines basse
    edmond = massue frontal targe croise
    toquet = enclume mentonniere bande haute
    quart-d-heure = pennes bandeau lames nerveux
    simeon = fleau visiere pointes jovial
    neve = feuille halo cristaux las
    edmee = faucilles laurier feuilles felin
    auguste = louche belier targe jovial
    petit-mardi = griffes couronne bande defi
    volontiers = eclair cornes chaines croise
    vermeil = etoile couronne lames fier
    cendrine = lanterne lunettes feuilles nerveux
    sulpice = tison belier fourrure las
    florestan = sceptre couronne feuilles mage
    norbert = etendard cornes pointes defi
    clemence = sai - chaines priere
    mitaine = crochets - fourrure las
    radu = rapiere - pennes fier
    zephyrine = trident - feuilles haute
    angelique = cloche - ronde calme
    corniche = colonne - crane mur
    gaetan = harpon - bande basse
    quatre-mains = croissants - pointes felin
  `);

  /* ---------- l'eau, les crocs et les cornes ---------- */
  lis(`
    octave = plume - chaines nerveux
    theobald = racine - cristaux calme
    archibald = feuille - lames defi
    fanal = ailettes - targe fier
    rosalie = griffes - pointes brute
    bientot = khopesh - feuilles jovial
    mirande = louche - feuilles las
    chatelain = hallebarde - targe mur
    honorin = kunai ailettes fourrure basse
    blanchet = faucilles masque fourrure felin
    philemon = rapiere masque pennes escrime
    josephin = hache bandeau ronde jovial
    morfond = lanterne visiere chaines basse
    serpolet = fourche bandeau targe jovial
    vendredi = stylets capuchon bande felin
    wilfrida = glaive visiere pennes defi
    ephrem = crochets lunettes fourrure croise
    wilfried = lanterne - feuilles calme
    gonzague = colonne - targe las
    tintouin = fleau - ronde nerveux
    sigismond = harpon - pointes defi
    eglantine = sceptre - cristaux mage
    capucine = massue - feuilles jovial
    anatole = etoile - lames brute
    hortense = crochets - chaines croise
    fanfaron = etendard - pennes haute
    berenger = racine laurier targe calme
    ossip = ancre bandeau fourrure las
    rigobert = hachettes plumet lames fier
    savinien = ciseaux lunettes sode escrime
    evrard = colonne laurier cristaux priere
    tiedeur = balai laurier ronde calme
    onesime = ancre lunettes targe jovial
    radegonde = claymore plumet chaines mur
    perpetue = faucille bandeau feuilles las
    bastide = louche mentonniere targe jovial
    bertille = tison visiere pointes defi
    aldemonde = hallebarde couronne lames fier
    zenaide = plume lunettes sode priere
    cunegonde = massue halo fourrure las
    margelle = rame laurier feuilles calme
    terre-en-vue = cimeterre bandeau targe mage
    hilarion = hachettes lunettes bande escrime
    gervaise = pioche visiere targe basse
    maxence = cle couronne sode nerveux
    baudouin = hache lunettes lames croise
    petronille = claymore crete pointes haute
    prosper = plume plumet pennes mage
    ludivine = harpon bandeau fourrure jovial
    hector = feuille ailettes bande nerveux
    dugrand = couperet masque lames calme
    ottoline = fourche laurier feuilles mur
    petite-jeanne = bipenne cornes lames haute
    poidevin = fleau belier targe epaule
    cosme = aiguille masque chaines escrime
    zephyrin = kunai ailettes pennes defi
    gudule = lanterne capuchon ronde calme
    fortunata = croissants bandeau cristaux felin
    seraphin = etoile lunettes chaines jovial
    vasarine = faucilles frontal feuilles mage
    landry = lanterne halo pennes nerveux
    sylvere = rame frontal feuilles priere
    escarbold = glaive crete targe fier
    pim = stylets bandeau bande nerveux
    longpas = harpon lunettes pointes escrime
    leontine = crochets lunettes chaines las
    baltasar = ciseaux mentonniere sode calme
    ysaure = eventails couronne cristaux defi
    octave-lorgne = plume lunettes lames croise
    ninon = xiphos plumet targe fier
    abel = pioche visiere bande basse
    firmin = massue mentonniere fourrure mur
    amaury = harpe mentonniere chaines epaule
    nadjar = khopesh frontal cristaux mage
    hector-victor = crochets cornes pointes croise
    zita = trident couronne pennes haute
    casimir = caducee lunettes feuilles priere
    pancrace = fleau masque crane jovial
    aurele-miroir = poele - ronde defi
    bachir = cimeterre - crane revers
    clairette = etoile - cristaux nerveux
    irinka = lune - pennes escrime
    zulma = flamberge - lames fier
    eustache = rame - targe mur
    girandole = harpe - feuilles calme
    medard = eclair - chaines haute
  `);

  /* ---------- les esprits ---------- */
  lis(`
    toussaint = stylets bandeau sode las
    odilon = ancre eclats ronde las
    dodeline = cloche halo fourrure priere
    lou-loulou = etendard couronne chaines haute
    edmonde = fourche couronne sode fier
    troiscoups = rapiere plumet pennes defi
    childeric = fleau visiere chaines basse
    rosemonde = faucille laurier cristaux priere
    feu-feu-martial = brisee frontal crane mur
  `);

  /* ---------- les gens à tête d'animal ---------- */
  lis(`
    robert-mouton = faucilles mentonniere fourrure broche - felin sec
    tovik = hallebarde visiere pointes lamelles plaque mur grand
    falguin = rapiere masque chaines coeur chaine escrime fin
    gerberge = louche laurier fourrure ventriere plaque jovial colosse
    anselme-rayon = racine halo targe harnais - jovial large
    timoleon-des-toits = cimeterre bandeau bande harnais - epaule fin
    malvina = croissants masque pennes oblique chaine felin fin+jambes
    pamphile = kunai mentonniere targe lamelles - nerveux petit
    ophelise = flamberge ailettes cristaux coeur chaine defi grand
    theophraste = harpe bandeau bande broche - las sec
    grandcire = lanterne halo ronde gorgerin chaine calme grand+sec
    thoralf = hache bandeau fourrure harnais plaque croise colosse
    bergamasque = plume laurier feuilles pectoral chaine escrime buste
    cachemaille = cloche couronne ronde ventriere plaque priere trapu
    vieux-colomban = etoile frontal pointes plates lames brute large
    eulalie-castagnol = balai lunettes chaines pectoral chaine croise sec
    berengere = parapluie laurier fourrure broche - las petit
    ladislas = colonne halo sode coeur plaque calme colosse
    iseult = aiguille plumet pennes harnais - defi grand
    pernette = sai lunettes bande broche - nerveux petit
    victorine = fleau couronne feuilles coeur chaine escrime petit
    madame-berthe = hallebarde mentonniere chaines ventriere chaine mur trapu
    ildefonse-remuzat = cle lunettes pointes lamelles chaine croise petit
    petite-aglae = lune bandeau pointes coeur - jovial petit
    eauclaire = crochets masque sode harnais - revers sec
    theodebert = hachettes couronne fourrure ecailles chaine nerveux petit
    wenceslas = enclume lunettes targe harnais plaque epaule large
    dame-uranie = plume halo cristaux pectoral - mage petit
    n614 = kunai lunettes bande broche - nerveux sec
    orphise = glaive ailettes chaines gorgerin chaine priere fin
    sire-adhemar = glaive couronne lames plates lames fier grand
    monsieur-lucien = eventails bandeau feuilles pectoral - fier grand
    larmoyer = lune masque pointes cotes chaine brute sec
    osmund = ancre mentonniere crane harnais chaine jovial large
    souvenance = massue frontal chaines ventriere plaque las geant
    grande-hildegarde = aiguille bandeau fourrure harnais - calme fin+grand
    perle-aurore = ailettes eclats cristaux coeur lames fier large
    lazare-barreau = hachettes masque chaines lamelles chaine basse sec
    roxelane = bipenne crete sode harnais plaque epaule grand
    pompeia = pennes plumet pointes oblique - revers fin
    morvan = khopesh visiere fourrure oblique - basse normal
    nounou-gertrude = cloche laurier feuilles broche plaque priere colosse
    lison-des-gues = xiphos laurier bande harnais - jovial petit
    epifania = etendard couronne fourrure pectoral chaine fier grand
    grandsonge = faucilles halo cristaux cotes - mage buste
    maxence-tard = lanterne capuchon pennes broche - nerveux petit
    astreval = eventails masque lames ecailles chaine calme fin
    lachaume = faucille masque fourrure harnais - haute sec
    vergenelle = stylets couronne cristaux pectoral chaine escrime fin
    cyprien-matines = glaive crete lames lamelles lames fier normal
    brunehilde = hallebarde mentonniere targe ventriere plaque mur large
    plumeneuve = etendard plumet pennes coeur plaque nerveux large
    frere-theodule = cloche halo feuilles broche chaine defi trapu
    entredeux = plume bandeau sode gorgerin - calme trapu
    galuchet = scie visiere pennes gorgerin chaine escrime jambes
    blaise-rougeaud = parapluie masque feuilles pectoral - las fin
    torvald = claymore visiere ronde coeur plaque fier trapu
    vastelle = colonne mentonniere sode harnais plaque epaule large
    contrevent = pennes ailettes pennes harnais - nerveux petit
    dusoir = khopesh capuchon crane cotes chaine croise sec
    arsinoe = harpon visiere pennes ecailles - defi sec
    maitre-aymeric = rapiere bandeau bande coeur - escrime grand+fin
    redite = cimeterre plumet chaines gorgerin chaine haute normal
    poncelin = louche lunettes chaines ventriere chaine calme trapu
    isabeau = harpe halo cristaux coeur chaine mage fin
    tibaldo = flamberge masque pennes oblique - haute fin
    esclarmonde = enclume cornes pointes harnais plaque croise jambes
    sigismond-averse = fleau mentonniere crane broche chaine las colosse
    nestor-docteur = harpon frontal pointes ecailles - brute large
    modeste-arpent = xiphos mentonniere targe lamelles - fier trapu
    osvald = hache cornes lames harnais plaque haute geant
    paavo = griffes frontal pointes cotes plaque mur geant
    leocadie-du-quai = lanterne eclats cristaux gorgerin - calme grand
    isidore-damasse = kunai masque sode oblique - revers fin
    petit-leandre = fourche eclats bande broche - jovial petit
    baron-theobald = trident couronne chaines ecailles chaine las large
    zelie-faufil = stylets ailettes pennes coeur - felin fin
  `);

  /* ---------- les héros des mythologies ---------- */
  lis(`
    heracles = massue laurier fourrure harnais - epaule colosse
    persee = harpe ailettes bande harnais - defi fin
    atalante = feuille bandeau feuilles oblique - basse fin+jambes
    chiron = feuille laurier fourrure calme
    achille = feuille crete lames ecailles lames defi grand
    hector-de-troie = glaive visiere targe plates plaque mur large
    penthesilee = bipenne plumet pointes oblique plaque haute grand
    ulysse = xiphos mentonniere bande harnais - escrime trapu
    ajax = hallebarde crete targe lamelles plaque mur geant
    cassandre = plume laurier chaines cotes chaine mage fin
    enee = cimeterre bandeau sode ecailles - fier normal
    jason = trident plumet fourrure oblique - epaule normal
    medee = flamberge couronne cristaux pectoral chaine mage grand
    orphee = eclair laurier feuilles broche - priere fin
    castor = glaive plumet lames defi
    circe = faucille cornes feuilles pectoral chaine mage jambes
    polypheme = racine - fourrure harnais - brute geant
    penelope = stylets laurier bande broche - calme grand+fin
    thesee = xiphos frontal pointes ecailles - haute sec
    asterion = bipenne frontal crane harnais plaque brute colosse
    dedale = enclume lunettes bande harnais chaine croise sec
    talos = etoile crete lames plates lames mur geant
    ariane = ciseaux couronne cristaux coeur chaine escrime fin
    icare = feuille ailettes pennes harnais - haute petit
    cerbere = fleau frontal pointes brute
    psyche = tison laurier feuilles coeur - nerveux fin
    promethee = lanterne bandeau chaines cotes chaine fier grand
    charon = rame capuchon crane broche chaine las grand+sec
    sisyphe = colonne bandeau ronde harnais - basse large
    meduse = croissants lunettes pointes ecailles - felin fin
    bellerophon = trident crete pennes haute
    sphinge = khopesh frontal feuilles croise
    argos = hallebarde lunettes sode ecailles plaque mur geant
    midas = ailettes couronne ronde pectoral chaine fier buste
    galatee = enclume laurier feuilles broche - calme grand
    pandore = cle bandeau chaines coeur chaine nerveux petit
    arachne = eventails frontal pointes defi
    oedipe = brisee mentonniere chaines oblique - las sec
    cadmos = harpon frontal crane lamelles - revers normal
    daphne = sceptre laurier feuilles gorgerin - escrime fin+grand
    arthur = claymore couronne lames plates plaque fier grand
    cuchulainn = harpon cornes pointes harnais - felin sec
    sigurd = brisee frontal targe ecailles lames epaule grand
    brynhild = glaive ailettes pennes plates lames defi grand
    volund = enclume lunettes chaines harnais plaque croise large
    vainamoinen = racine laurier fourrure broche chaine jovial buste
    vassilissa = tison plumet crane coeur - basse petit
    horus = ankh couronne pennes pectoral plaque fier geant
    gilgamesh = hache couronne fourrure ecailles lames defi colosse
    enkidou = massue belier crane basse
    roustam = crane cornes pointes lamelles plaque epaule colosse
    karna = trident halo cristaux pectoral lames calme grand
    mulan = cimeterre plumet sode lamelles - revers fin
    wukong = aiguille couronne targe felin
    momotaro = katana bandeau sode haute
    gildong = eventails masque bande oblique - jovial fin
    soundiata = etoile frontal fourrure pectoral plaque fier large
    anansi = sceptre plumet chaines epaule
    maui = ancre bandeau crane harnais - brute geant
    hunahpu = ailettes plumet feuilles defi
  `);

  /* ---------- les légendes ---------- */
  lis(`
    toulemonde = kunai masque lames nerveux
    la-mort = faucille capuchon crane las
    personne = rapiere masque lames calme
    fenetre = hallebarde - lames mur
    sa-vacance = ailettes couronne lames fier
    la-gauche = cle - targe jovial
    la-dette = rame lunettes chaines basse
    planton = hallebarde crete lames mur
    sa-petitesse = etoile couronne cristaux fier
    charbonnet = cimeterre frontal fourrure defi
    ombeline = croissants eclats bande felin
    vaurien = colonne - pointes brute
    garde-a-vous = claymore crete lames fier
    presque = fleau couronne cristaux nerveux
    nali = brisee frontal pointes croise
    un-sur-un = xiphos bandeau targe defi
    phylactere = sai plumet bande jovial
    minuit-moins-cinq = ailettes couronne chaines calme
    derniere-vague = trident - cristaux haute
    lune-en-visite = lune halo feuilles las
    fil-de-soi = crochets masque chaines mage
    grand-galop = lune plumet lames haute
    pardon = ancre - fourrure calme
    deux-contre-un = bipenne belier pointes croise
    tres-vieux-dragon = sceptre belier chaines las
    quenotte = plume couronne bande defi
    courant-d-air = pennes ailettes chaines nerveux
    creux = poele halo ronde jovial
  `);

  /* ---------- les Divins : l'Olympe, les Titans, les dieux d'ailleurs ---------- */
  lis(`
    zeus = eclair couronne ronde pectoral plaque epaule colosse
    hera = sceptre couronne pennes pectoral chaine fier grand+fin
    poseidon = trident eclats cristaux ecailles - brute colosse
    hades = fourche halo crane broche chaine calme grand+sec
    demeter = faucille laurier fourrure coeur - calme grand
    athena = feuille plumet targe ecailles plaque fier grand
    apollon = claymore laurier cristaux pectoral - defi grand+fin
    artemis = lune frontal feuilles oblique - basse jambes+fin
    ares = flamberge crete pointes plates lames brute buste
    aphrodite = eventails laurier feuilles coeur - priere fin
    hephaistos = enclume mentonniere lames harnais plaque epaule buste
    hermes = caducee ailettes pennes oblique - haute jambes+sec
    dionysos = louche laurier bande broche - jovial normal
    persephone = faucilles halo feuilles coeur chaine revers fin
    hestia = poele bandeau sode broche - calme fin
    pan = racine cornes feuilles broche - jovial normal
    cronos = faux eclats chaines cotes chaine las geant
    atlas = colonne frontal ronde harnais plaque basse colosse
    ocean = ancre belier cristaux ecailles chaine jovial geant
    hyperion = glaive eclats lames plates lames fier geant
    rhea = massue couronne fourrure broche - calme geant
    themis = claymore bandeau lames pectoral plaque fier geant
    gaia = racine eclats cristaux coeur - priere geant+large
    nyx = croissants capuchon pennes gorgerin chaine felin geant
    odin = harpon ailettes fourrure harnais - mage grand+large
    thor = ailettes cornes bande lamelles plaque brute buste
    loki = crochets masque pennes gorgerin - revers sec+fin
    freyja = xiphos plumet fourrure coeur - escrime grand+fin
    ra = ankh halo ronde pectoral chaine fier grand
    anubis = sceptre frontal bande pectoral plaque calme grand+sec
    bastet = griffes frontal bande gorgerin - felin jambes
    quetzalcoatl = scie plumet pennes pectoral plaque haute grand
  `);

  /* ---------- la Compagnie des Ombres ---------- */
  lis(`
    ombre-corvin = stylets eclats lames broche lames basse fin
    ombre-ignarok = flamberge belier pennes ecailles lames brute buste
    ombre-grenat = claymore plumet pointes plates chaine fier grand
    ombre-minuit = katana plumet lames cotes chaine calme grand
    ombre-scarane = griffes eclats pennes ecailles - felin sec
    ombre-haldor = griffes crete fourrure harnais - brute large
    ombre-urgal = crochets crete crane harnais lames basse buste
    ombre-belladone = aiguille couronne pennes gorgerin - priere fin
    ombre-verglas = glaive frontal cristaux broche lames revers fin
    ombre-obseque = lanterne cornes crane gorgerin chaine mage grand
    ombre-malvar = faucilles belier pointes pectoral lames haute buste
    ombre-menhir = colonne crete chaines harnais plaque mur colosse
    ombre-airain = ailettes - sode broche lames jovial fin
  `);

  D.manieres = T; for (const r of D.recrues) if (T[r.id]) r.m = T[r.id];
  for (const id in D.allures) if (T[id]) D.allures[id].m = T[id]; for (const r of D.rivaux) if (T[r.id]) r.allure.m = T[r.id];
})(typeof window !== 'undefined' ? window : globalThis);
