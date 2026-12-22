# L'Héritier de l'Enclume : contrats entre les parties du jeu

Ce document dit qui fait quoi, avec quels noms. Il sert à plusieurs mains travaillant en même temps : ce qui est écrit ici fait foi, le reste est libre.

## 1. Le jeu en une page

Ilan, apprenti endetté et malchanceux, hérite d'une forge et d'un huissier. Il forge avec un geste de rythme, porte ce qu'il forge, livre ce qu'il ne porte pas, et finit par rallumer le feu d'Orvane, premier forgeron, dont personne n'a jamais fini la dernière œuvre.

- **Une boucle** : récolter (mine, chasse) → forger à la main → porter, livrer ou vendre → battre un boss → nouveau métal.
- **Un geste** : frapper quand l'anneau se referme. Il sert à la forge, aux renforts, aux parades contre les boss et aux duels.
- **Une règle** : « ça monte, ça peut redescendre d'un cran, ça ne casse jamais ».
- **Le jeu tourne sans le joueur** (chasse, mine, apprentis, expéditions). Sa présence sert aux beaux coups : forger, parer, choisir.
- **Séances de 2 à 5 minutes**, plusieurs fois par jour, au pouce, en portrait. Rien n'expire, rien ne culpabilise.
- **Ton** : phrases courtes, humour sec, jamais de point d'exclamation en rafale. Le SYSTÈME est froid et officiel, les gens sont vivants.
- **Œuvre originale** : aucun nom, personnage, lieu, dessin ou réplique emprunté à une œuvre existante.

Rythme visé : première pièce à 0:15, combat à 0:45, dette payée vers 4 min, premier boss vers 6 à 8 min, classe légendaire vers 15 à 20 min, première renaissance vers le jour 3, Sidraël vers le jour 8 à 10, puis le Puits sans fin.

## 2. Conventions

- HTML, CSS et JavaScript simples, sans outil de construction, scripts classiques (`<script src>`), aucune requête vers l'extérieur, aucun service tiers. Doit marcher hors ligne, sur Safari iPhone et Chrome Android, et dans une page isolée (pas de `alert`, `confirm`, `prompt`, pas de téléchargement, `localStorage` peut lever une erreur, pas de service worker garanti).
- Noms, champs et commentaires **en français**. Les champs qui commencent par `_` ne sont jamais sauvegardés.
- Chaque fichier : une fonction immédiate `(function (root) { 'use strict'; … })(typeof window !== 'undefined' ? window : globalThis);`
- Le moteur (`src/engine`) ne touche jamais la page. L'affichage (`src/ui`, `src/gfx`) ne modifie jamais la partie directement : il appelle le moteur. Le dessin lit l'état et les événements, il ne décide de rien.
- Textes affichés : apostrophe typographique « ’ », espaces insécables avant `% ; : ! ?` et comme séparateur de milliers, jamais de tiret cadratin, vouvoiement par Gaspard et la Comtesse, tutoiement ailleurs, le jeu tutoie le joueur.

| Dossier | Contenu |
|---|---|
| `src/data/` | `regles.js` (tous les nombres), `objets.js`, `monde.js`, `textes.js`, `recits.js` |
| `src/engine/` | `base.js`, `forge.js`, `combat.js`, `monde.js`, `temps.js`, `visites.js`, `histoire.js`, `acces.js`, `sauvegarde.js` → global `Jeu` |
| `src/gfx/` | le dessin et les scènes animées : voir `docs/DESSIN.md` |
| `src/ui/` | les écrans |
| `src/audio.js` | les sons, global `SON` |
| `outils/` | aperçus et captures du dessin, parties d'essai (rien de tout cela n'est livré au joueur) |
| `tests/` | `test-moteur.js`, `robot.js` (joueur simulé), `fixtures/` (parties de la première version) |

Charger le moteur dans Node : `const J = require('./tests/moteur.js')`. Joueur simulé : `const { Robot } = require('./tests/robot.js'); const r = new Robot(1); r.session(10); r.s` donne une partie de 10 minutes.

## 3. L'état d'une partie (`s`)

```js
{ v:2, cree, vu, joue, vie,                       // dates en ms, temps joué en s, numéro de vie (1, 2, …)
  or, eclats, braises, braisesTotal,
  minerai:[], composants:[], noyaux:[], mineurs:[],   // un nombre par métal ou par zone (index 0 = cuivre / Carrière)
  etablis:[{ niv, plan|null, poste?, av }], exceptions:[{ slot, famille, t }],
  plans:{ arme0:1, armure0:1, … }, familles:{ lame:1, … }, maitrise:{ lame0: 34, … },
  objets:[ Objet ], porte:{ arme, armure, casque, anneau },   // identifiants ou null
  xp, forges, parQualite:[6], enclume:null|Enclume, dernierPlan:{ slot, famille, t },
  ardents, ardentT, guigne /*0-100*/, coups /*0-3*/, classe,
  dette:{ etabli, comptoir, atelier },             // scellés déjà payés
  chasse:{ zone, etape, zoneMax, sommet:[], boss:[], cicatrices:[], bloque, ouverte, fixe, record, depart },
  clients:{ maera:{ n, arme:Objet|null, armure:Objet|null } }, equipe:[ids], expeditions:[{ qui, zone, reste, duree }],
  commandes:[{ id, client, slot, famille, t, q, rune }], commandeT, livraisons, vogue,
  batiments:{ fourneau:3 }, renom, rang:{ vaincus:{ navet:1 }, suite }, avantPostes:[],
  arbre:{}, oeuvre:{ points, niveau, verse:[] },
  histoire:{ faits:{}, file:[ids de scènes à lire], dague }, titres:{}, livre:{}, visite:{ t, file:[ids] }, bonus:{},
  options:{ venteAuto, techniqueAuto }, compteurs:{ … } }
```

**Objet** : `{ id, slot, famille?, t, q, plus, runes:[{ id, rang }], echecs, neuf, jour, nom?, don?, baptiser?, verrou?, chronique? }`. `t` = métal (0 cuivre … 5 astralite, 6+ métaux du Puits), `q` = qualité (0 Normal … 5 Mythique).

**Enclume** (pièce en cours) : `{ slot, famille, t, cat, ardent, exception, phase, notes:[0|1|2], precision, q, flammes, flammesMax, dons?, objet?, mieux? }`. Phases : `frappe` → `choix` → (`trempe`) → (`don`) → `fini`.

**Combat** (`s._c`, jamais sauvegardé) : `{ mode:'chasse'|'boss'|'duel', zone, etape, vague, phase:'marche'|'combat'|'butin'|'repli'|'entree'|'fini', t, horloge, h:{ pv, max, ferveur, bouclier, englue }, amis:[{ id }], e:[{ k, i, elite, boss, pv, max }], boss:{ id, garde, gardeMax, rupture, lames, charge:{ nom, mult, depuis, temps:[{ a, genre, note }] }, faille, rage }, bilan, issue }`.

## 4. Le moteur (`Jeu`, noté `J`)

Toutes les actions rendent `{ ok:true, … }` ou `{ ok:false, raison, manque? }`.

| Domaine | Fonctions |
|---|---|
| Partie | `J.nouvelle(ms)`, `J.avancer(s, dt)`, `J.absence(s, secondes)` → rapport ou null, `J.evenements(s)` → liste vidée, `J.ecrire(s)`, `J.relire(texte, ms)`, `J.code(s)`, `J.decode(texte, ms)` |
| Noms et valeurs | `J.metal(t)`, `J.zone(z)`, `J.nomPlan(slot, famille, t)`, `J.nomObjet(o)`, `J.stat(s, o)`, `J.prix(s, o)`, `J.valeurEclats(o)`, `J.runeValeur(r)`, `J.cle(slot, famille, t)`, `J.etoiles(s, cle)` |
| Héros | `J.stats(s)` (atk, def, pv, crit, periode, puissance, eq, run, dons, famille), `J.puissance(s)`, `J.talent(s)`, `J.niveau(s)`, `J.xpDuNiveau(n)`, `J.apercu(s, o)` (avant/après), `J.mieux(s, o)`, `J.porter(s, id)` |
| Forge | `J.forge.connu / cout / manque / chant / fenetres / note / commencer / frapper / chance / plafond / encore / peutForcer / tremper / choisirDon / nommer / ranger / finition / peutSerie / serie / catalyseursPour`, `J.forge.echelle(s, plan, precision)` (les cinq chances, de Normal→Rare à Légendaire→Mythique, avant de commencer), `J.forge.essai(s, plan, q)` → `{ objet, stat, apercu }` (ce que vaudrait la pièce) |
| Sac | `J.vendre(s, ids)`, `J.fondre(s, ids)`, `J.annuler(s)` (reprend la dernière vente ou fonte), `J.surplus(s, qMax)`, `J.verrouiller(s, id)`, `J.libre(s, o)` |
| Renfort, œuvres | `J.renfort.ouvert / cout / chance / perd / faire(s, id, { note, protege, forcer }) / jusqua(s, id, cible, orMax)`, `J.refonte.cout / peut / faire`, `J.regraver.cout / essayer / garder` |
| Combat | `J.combat.etat / aller(s, z, e, fixe) / porteOuverte / defier(s, z) / abandonner / technique / etincelle(s, index) / parer(s, decalage) / instant(s) / serieux / pretBoss / pretRival / statsBoss / statsRival / tenue / besoinPoste`, drapeaux `J.combat.direct` (le joueur regarde) et `J.combat.assiste` |
| Mine, atelier | `J.mine.cout / debit / embaucher / piocher`, `J.reserve(s, t)`, `J.atelier.max / coutEtabli / cout / ouvrirEtabli / ameliorer / affecter / repartir / revenu / plansConnus` |
| Cité | `J.commandes.candidats / paie / livrer / refuser / delai`, `J.equipe.peut / basculer`, `J.expeditions.places / libres / partir / recolter / ratio`, `J.batir.cout / faire`, `J.dette.reste / payer`, `J.duels.liste / rang / prochain / peut / defier` |
| Lignée | `J.lignee.ouverte / gains / renaitre / coutArbre / acheter`, `J.oeuvreMult`, `J.oeuvreBesoin` |
| Histoire | `J.histoire.lire(s, id)`, `J.histoire.objectif(s)`, `J.guide(s)` (la suite proposée), `J.acces(s)` (ce qui est ouvert), `J.pastilles(s)`, `J.conseils(s, z, n)`, `J.visites.repondre(s, id, choix, n)`, `J.ardents.max / delai` |

« Prêt à X » : `pretBoss` rejoue vraiment le combat sans aucune parade. 0,75 = le boss perdrait 75 % de sa vie ; 1 et plus = Ilan gagne seul. Un joueur moyen gagne presque toujours dès 0,75, une fois sur deux à 0,5.

## 5. Les événements (`J.evenements(s)`)

Chaque événement est un objet `{ type, … }`. L'interface les reçoit une seule fois et les distribue au dessin, au son et aux écrans.

| Type | Champs utiles |
|---|---|
| `forge:debut` | `plan` (l'enclume) |
| `forge:frappe` | `note` 0/1/2, `n`, `fini` |
| `forge:encore` | `reussi`, `avant`, `q`, `p`, `force`, `grace`, `note` |
| `forge:fini` | `objet`, `mieux`, `premiere` (première de cette qualité) |
| `forge:don`, `forge:serie` | `objet`, `don` / `objets`, `or`, `vendus` |
| `maitrise`, `livre`, `niveau`, `coupdusort`, `ardent` | `cle, etoiles` / `cle, q` / `n` / `n` / `n` |
| `porter`, `vente`, `fonte`, `renfort`, `refonte` | `objet, ancien, transmis` / `or, n` / `eclats, n` / `objet, reussi, avant, plus` / `objet` |
| `vague` | `n`, `ennemis:[{ k, elite }]` |
| `elan` | `qui` ('heros', id de compagnon, ou index d'ennemi), `dans` (secondes avant l'impact), `famille` |
| `touche` | `qui`, `cible` (index), `degats`, `crit`, `genre` (coup, zone, technique, foudre, aube, sang, feu, epines, riposte, faille, role, etincelle), `mort` |
| `blesse`, `bloque`, `soin` | le héros prend un coup (`de`, `degats`, `genre`) / l'annule / se soigne (`n`) |
| `role`, `technique`, `foudre`, `aube`, `embrase`, `englue`, `phenix` | effets à montrer |
| `butin` | `cible`, `or`, `composants` |
| `recette`, `etape`, `porte`, `repli` | plan ou famille apprise / étape finie / la porte du boss s'ouvre / Ilan recule |
| `boss:debut`, `boss:combat`, `boss:fin` | `id`, `cicatrice`, `faille` / — / `gagne`, `premiere`, `gains`, `reste`, `cicatrice`, `bilan`, `fuite` |
| `duel:debut`, `duel:fin` | `id` / `gagne`, `rival`, `reste`, `bilan` |
| `charge` | `nom`, `temps:[{ a, genre }]`, `depuis` (horloge du combat) : les anneaux à parer |
| `parade` | `note` (-1 feinte prise, 0 encaissée, 1 bonne, 2 parfaite), `auto`, `i` |
| `garde`, `rupture`, `faille`, `rupture:fin` | `v, max` / `coups:[{ a, x, y }]`, `duree` / `note`, `i` / `faille` |
| `mineur`, `pioche`, `etabli`, `etabli:niveau`, `piece`, `exception`, `avantposte` | la mine et l'atelier |
| `commande`, `livraison`, `confiance`, `client`, `equipe` | le comptoir |
| `expedition:depart`, `expedition:retour`, `expedition:butin` | `qui`, `zone`, `gains` |
| `batiment`, `scelle`, `rang`, `renaissance`, `arbre`, `classe`, `titre`, `scene`, `objectif`, `visite`, `visite:fin` | grands moments |

## 6. Les textes (`DATA.textes`)

`src/data/textes.js` crée `DATA.textes` ; `src/data/recits.js`, chargé après, ajoute `DATA.textes.scenes`. Contrôle : `node tests/test-textes.js`.

```js
DATA.textes = {
  // Une entrée par scène de J.histoire.scenes. Une ligne = une bulle, 140 signes au plus.
  scenes: { intro: { fond: 'forge', lignes: [
    { qui: 'gaspard', hum: 'sourire', t: '…' },      // qui : clé de DATA.allures, d'un rival, ou 'systeme', 'recit'
    { qui: 'ilan', hum: 'inquiet', t: '…' } ] } },    // hum : neutre, sourire, colere, triste, surprise, inquiet, fier
  objectifs: { marteau: { titre: '…', texte: '…' } },         // J.histoire.objectifs
  titres: { tison: { nom: '…', texte: '…' } },                // J.titres.liste
  visites: { taupe: { qui: '…', nom: '…', t: '…', choix: ['…'], fins: ['…'] } },
  guide: { 'forger': 'Forge {un} {nom}' },                   // J.guide(s).id, 38 signes au plus
  canal: { ambiance: ['…'], evenement: { 'boss:fin': ['…'] } }, // {rival}, {objet}, {zone}, {client}…
  raisons: { or: 'Il manque {manque} or.' },                 // { ok:false, raison }
  aide: { … }, absence: ['…'], defaites: { … },
};
```

## 7. Les sons (`SON`, fichier `src/audio.js`)

`SON.unlock()` au premier geste, `SON.play(nom, { pitch, vol, delay, fixed })`, `SON.music(nom|null)`, `SON.setVolumes({ effets, musique })`, `SON.pause()`, `SON.resume()`.
Effets : clic, onglet, erreur, frappe, parfait, rate, soufflet, trempe, piece, vente, equiper, fonte, coup, critique, touche, mort, parade, brise, competence, soin, rugissement, pioche, filon, etoile, clochette, systeme, niveau, quete, reussite, echec, defaite, victoire, q0 à q5, renaissance. Musiques : forge, route, boss, cite, mine, titre.
