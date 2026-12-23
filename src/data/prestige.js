/* Le prestige : l'aura de chaque Légendaire et de chaque Divin, et la taille à laquelle on le dessine (assez grand pour un trait fin).
   id = type teinte taille [teinte2]. Types : lumiere flammes foudre givre ombre etoiles petales eau or vent poison braises arcane (src/gfx/premium.js) ; teintes : RC.TEINTES ; « - » pour garder la taille de la fiche.
   À charger après toutes les recrues. Une fiche peut aussi porter la sienne : au: 'type teinte [teinte2]'. */
(function (root) {
  'use strict';
  const D = root.DATA, T = (D.prestige = {});
  const lis = (s) => s.split('\n').filter((l) => l.trim()).forEach((l) => { const [id, q] = l.trim().split(' = '), [type, teinte, k, t2] = q.split(' '); T[id] = { au: type + ' ' + teinte + (t2 ? ' ' + t2 : ''), k: k === '-' ? 0 : +k }; });
  lis(`
    orvane = arcane feuBleu -
    azrel = ombre feuViolet -

    zeus = foudre feuBleu -
    hera = petales feuViolet - feuOr
    poseidon = eau feuGlace -
    hades = ombre feuViolet - feuViolet
    demeter = petales feuOr - feuVert
    athena = lumiere feuOr -
    apollon = lumiere miel -
    artemis = etoiles lune -
    ares = flammes lave -
    aphrodite = petales feuRose - rose
    hephaistos = braises braise -
    hermes = vent feuOr -
    dionysos = petales feuViolet - prune
    persephone = petales feuRose - feuViolet
    hestia = flammes feuOr -
    pan = petales feuVert - feuille

    cronos = or feuOr 1.56
    atlas = etoiles lune 1.52
    ocean = eau feuGlace 1.54
    hyperion = lumiere feuOr 1.54
    rhea = petales feuVert 1.52 feuOr
    themis = or feuOr 1.5
    gaia = petales feuVert 1.54 feuille
    nyx = ombre feuViolet 1.52 lune
    odin = arcane feuGlace 1.52
    thor = foudre feuBleu 1.54
    loki = flammes feuVert 1.5
    freyja = petales feuRose 1.5 feuOr
    ra = lumiere feuOr 1.52
    anubis = ombre feuOr 1.52 feuOr
    bastet = etoiles feuVert 1.5
    quetzalcoatl = vent feuVert -

    heracles = braises feuOr 1.6
    persee = eau feuGlace 1.54
    atalante = vent feuVert 1.54
    achille = flammes braise 1.56
    hector-de-troie = braises feuOr 1.56
    penthesilee = braises feuRose 1.54
    ulysse = eau feuBleu 1.54
    jason = or feuOr 1.54
    medee = poison feuVert 1.54
    orphee = arcane feuViolet 1.54 lune
    circe = poison feuViolet 1.54
    thesee = braises braise 1.54
    asterion = ombre feuViolet 1.58 lune
    dedale = arcane feuOr 1.54
    talos = braises braise 1.6
    psyche = petales feuRose 1.54 lune
    promethee = flammes braise 1.56
    meduse = poison poison 1.54
    argos = etoiles feuGlace 1.54
    pandore = ombre feuViolet 1.54 feuOr
    chiron = etoiles feuBleu 1.5
    castor = etoiles feuOr 1.5 feuBleu
    cerbere = flammes lave 1.52
    bellerophon = vent lune 1.5
    sphinge = or feuOr 1.52
    arachne = ombre feuViolet 1.52 feuRose

    arthur = or feuOr 1.56
    cuchulainn = flammes rouge 1.56
    sigurd = flammes feuVert 1.56
    brynhild = flammes feuOr 1.56
    volund = braises braise 1.54
    vainamoinen = arcane feuBleu 1.54
    vassilissa = etoiles feuVert 1.54 feuOr
    horus = lumiere feuOr 1.54
    gilgamesh = or feuOr 1.58
    roustam = vent sable 1.56
    karna = lumiere braise 1.56
    mulan = petales feuRose 1.54 rouge
    gildong = foudre feuBleu 1.54
    soundiata = lumiere feuOr 1.56
    maui = eau feuVert 1.56
    enkidou = petales feuVert 1.54 mousse
    wukong = or feuOr 1.54
    momotaro = petales feuRose 1.54 rose
    anansi = etoiles feuOr 1.52
    hunahpu = arcane feuVert 1.52 feuOr

    toulemonde = ombre feuOr 1.54 feuOr
    la-mort = ombre feuGlace 1.54 feuGlace
    personne = vent feuGlace 1.54
    fenetre = arcane feuBleu 1.54
    sa-vacance = or feuOr 1.5
    la-gauche = lumiere feuOr 1.54
    la-dette = ombre braise 1.54 feuOr
    planton = petales feuVert 1.56 feuille
    presque = etoiles feuViolet 1.54 feuGlace
    nali = etoiles lune 1.56 feuGlace
    un-sur-un = arcane feuRose 1.54
    phylactere = lumiere feuBleu 1.54
    minuit-moins-cinq = or feuOr 1.54
    derniere-vague = eau feuGlace 1.56
    lune-en-visite = etoiles lune 1.54 feuOr
    fil-de-soi = arcane feuOr 1.54 feuRose
    grand-galop = flammes feuRose 1.56 feuOr
    pardon = eau feuBleu 1.54
    deux-contre-un = flammes braise 1.54
    tres-vieux-dragon = flammes feuVert 1.56 feuOr
    quenotte = etoiles feuOr 1.5 feuGlace
    courant-d-air = vent feuGlace 1.54
    creux = ombre feuViolet 1.54 feuViolet
    sire-absent = ombre feuBleu 1.5 feuBleu
    terre-en-vue = eau feuVert 1.54
    peut-etre = etoiles feuBleu 1.54 feuOr

    ombre-corvin = ombre feuBleu - feuBleu
    ombre-ignarok = flammes lave -
    ombre-grenat = braises feuRose -
    ombre-minuit = ombre feuViolet - feuViolet
    ombre-scarane = poison feuVert -
    ombre-haldor = givre feuGlace -
    ombre-urgal = braises lave -
    ombre-belladone = poison feuViolet -
    ombre-verglas = givre feuGlace -
    ombre-obseque = ombre feuVert - feuVert
    ombre-malvar = ombre feuRose - feuRose
    ombre-menhir = arcane feuBleu -
    ombre-airain = or feuOr -
  `);
  for (const r of D.recrues) { const p = T[r.id]; if (!p) continue; r.au = r.au || p.au; if (p.k) r.k = p.k; }
})(typeof window !== 'undefined' ? window : globalThis);
