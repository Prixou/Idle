# L'Héritier de l'Enclume : contrats entre les parties du jeu

Ce document dit qui fait quoi, avec quels noms. Il sert à plusieurs mains travaillant en même temps : ce qui est écrit ici fait foi, le reste est libre.

## 1. Le jeu en une page

Ilan, apprenti endetté et malchanceux, hérite d'une forge et d'un huissier. Il forge d'un clic, au petit bonheur la chance, porte ce qu'il forge, livre ce qu'il ne porte pas, et finit par rallumer le feu d'Orvane, premier forgeron, dont personne n'a jamais fini la dernière œuvre.

- **Une boucle** : récolter (mine, chasse) → forger à la main → porter, livrer ou vendre → battre un boss → nouveau métal.
- **Forger ne demande qu'un clic** : la qualité est tirée au sort, les six chances sont écrites avant de commencer, et ce qui les améliore se prépare (talent, lingot ardent, coup du sort, Flamme d'Orvane). Un renfort aussi : un clic, une chance écrite. Le seul geste d'adresse est la **parade** (frapper quand l'anneau se referme), contre les boss et en duel ; elle peut être assistée.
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
  objets:[ Objet ], porte:{ arme, armure, casque, anneau, gants, … },   // les dix emplacements de D.corps : identifiants ou null
  gemmes:{ grenat:[0,0,0,0,0], … }, emblemes:{ harpe:{ r, jour, vie } }, contrats:{ j, l, prime, n },   // docs/CREUSET.md
  xp, forges, parQualite:[6], enclume:null|Enclume, dernierPlan:{ slot, famille, t },
  ardents, ardentT, guigne /*0-100*/, coups /*0-3*/, classe,
  dette:{ etabli, comptoir, atelier },             // scellés déjà payés
  chasse:{ zone, etape, zoneMax, sommet:[], boss:[], cicatrices:[], bloque, ouverte, fixe, record, depart },
  clients:{ maera:{ n, arme:Objet|null, armure:Objet|null } }, equipe:[ids], expeditions:[{ qui, zone, reste, duree }],
  commandes:[{ id, client, slot, famille, t, q, rune }], commandeT, livraisons, vogue,
  batiments:{ fourneau:3 }, renom, rang:{ vaincus:{ navet:1 }, suite }, avantPostes:[],
  arbre:{}, oeuvre:{ points, niveau, verse:[] },
  grave,                                           // regravure payée dont le choix attend encore (fermer la page ne la perd pas)
  histoire:{ faits:{}, file:[ids de scènes à lire], dague }, titres:{}, livre:{}, visite:{ t, file:[ids] }, bonus:{}, noms:{ zeus:'Jupin' },   // les noms changés par le joueur
  options:{ venteAuto, techniqueAuto, sort }, compteurs:{ … } }
```

**Objet** : `{ id, slot, famille?, t, q, plus, runes:[{ id, rang }], echecs, neuf, jour, nom?, don?, baptiser?, verrou?, chronique? }`. `t` = métal (0 cuivre … 5 astralite, 6+ métaux du Puits), `q` = qualité (0 Normal … 5 Mythique).

**Enclume** (pièce en cours) : `{ slot, famille, t, cat, ardent, exception, phase, notes:[1|2], q, sort?, serie?, dons?, objet?, mieux? }`. `notes` : un par coup de marteau donné (2 pour le dernier). Phases : `frappe` → `trempe` (la qualité `q` est tirée) → (`don`) → `fini`.

**Combat** (`s._c`, jamais sauvegardé) : `{ mode:'chasse'|'boss'|'duel', zone, etape, vague, phase:'marche'|'combat'|'butin'|'repli'|'entree'|'fini', t, horloge, h:{ pv, max, ferveur, bouclier, englue }, amis:[{ id }], e:[{ k, i, elite, boss, pv, max }], boss:{ id, garde, gardeMax, rupture, lames, charge:{ nom, mult, depuis, temps:[{ a, genre, note }] }, faille, rage }, bilan, issue }`.

## 4. Le moteur (`Jeu`, noté `J`)

Toutes les actions rendent `{ ok:true, … }` ou `{ ok:false, raison, manque? }`.

| Domaine | Fonctions |
|---|---|
| Partie | `J.nouvelle(ms)`, `J.avancer(s, dt)`, `J.absence(s, secondes)` → rapport ou null, `J.evenements(s)` → liste vidée, `J.ecrire(s)`, `J.relire(texte, ms)`, `J.code(s)`, `J.decode(texte, ms)` |
| Noms et valeurs | `J.metal(t)`, `J.zone(z)`, `J.nomPlan(slot, famille, t)`, `J.nomObjet(o)`, `J.stat(s, o)`, `J.prix(s, o)`, `J.valeurEclats(o)`, `J.runeValeur(r)`, `J.cle(slot, famille, t)`, `J.etoiles(s, cle)` |
| Héros | `J.stats(s)` (atk, def, pv, crit, periode, puissance, eq, run, dons, famille), `J.puissance(s)`, `J.talent(s)`, `J.niveau(s)`, `J.xpDuNiveau(n)`, `J.apercu(s, o)` (avant/après), `J.mieux(s, o)`, `J.porter(s, id)` |
| Forge | `J.forge.connu / cout / manque / coups / commencer / frapper / plafond / sortUtile / sortArme / tremper / choisirDon / nommer / ranger / finition / peutSerie / serie / catalyseursPour`, `J.forge.chances(s, plan, { bonus, brut })` (la part de chacune des six qualités, somme 1 ; `brut` : avant le coup du sort ; c'est cette liste, et elle seule, qui sert au tirage), `J.forge.essai(s, plan, q)` → `{ objet, stat, apercu }` (ce que vaudrait la pièce) |
| Sac | `J.vendre(s, ids)`, `J.fondre(s, ids)`, `J.annuler(s)` (reprend la dernière vente ou fonte), `J.surplus(s, qMax)`, `J.verrouiller(s, id)`, `J.regarder(s, id)` (plus « neuf »), `J.libre(s, o)` |
| Renfort, œuvres | `J.renfort.ouvert / cout / chance / perte(o) / manque(s, o, opt) / faire(s, id, { protege, forcer }) → { ok, reussi, avant, plus, protege, brise } / cible(o) / devis(s, o, cible, protege) / resonance(pieces) / passe(plus) / lueur(o)`, `J.refonte.cout / peut / faire`, `J.regraver.cout / essayer / garder` |
| Combat | `J.combat.etat / aller(s, z, e, fixe) / fixer(s, oui) / techniqueAuto(s, oui) / porteOuverte / defier(s, z) / abandonner / technique / etincelle(s, index) / parer(s, decalage) / instant(s) / serieux / pretBoss / pretRival / statsBoss / statsRival / tenue / besoinPoste`, drapeaux `J.combat.direct` (le joueur regarde) et `J.combat.assiste` |
| Mine, atelier | `J.mine.cout / debit / embaucher / piocher`, `J.reserve(s, t)`, `J.atelier.max / coutEtabli / cout / ouvrirEtabli / ameliorer / affecter / repartir / revenu / plansConnus` |
| Cité | `J.commandes.candidats / paie / livrer / refuser / delai`, `J.equipe.peut / basculer`, `J.expeditions.places / libres / partir / recolter / ratio / butin(s, id, z, duree)`, `J.batir.cout / faire`, `J.dette.reste / payer`, `J.duels.liste / rang / prochain / peut / defier` |
| Équipement, Creuset | `J.ensembles`, `J.gemmes`, `J.creuset`, `J.contrats`, `J.retouche`, `J.niveauObjet(o)`, `J.forge.conseil(s, plan)` : docs/CREUSET.md |
| Forge automatique | `J.auto.ouverte / lancer(s, oui) / regler(s, champ, valeur) / ajouter(s, plan) / oublier(s, i) / prochain(s) / etat(s) / ameliorer(s, id) / reprendre(s, i)` ; `s.auto` ; événements `auto`, `auto:piece`, `auto:belle`, `auto:niveau` ; elle avance dans `J.avancer` et pendant l'absence |
| Ombres, noms | `J.ombres` et `J.noms` : docs/GUILDE.md, sections 13 et 14 |
| Lignée | `J.lignee.ouverte / gains / renaitre / coutArbre / acheter`, `J.oeuvreMult`, `J.oeuvreBesoin` |
| Histoire | `J.histoire.lire(s, id)`, `J.histoire.objectif(s)`, `J.guide(s)` (la suite proposée), `J.acces(s)` (ce qui est ouvert), `J.pastilles(s)`, `J.conseils(s, z, n)`, `J.visites.repondre(s, id, choix, n)`, `J.ardents.max / delai` |

Prix d'une vente à la main (`J.prix`) : la base du plan × la qualité × `J.multVente(s)`, avec un plancher. Une pièce de qualité vaut au moins `R.cote[q]` secondes du revenu de l'atelier (0, 0, 15, 45, 300, 1 800) : une Légendaire reste un événement, même quand l'atelier rapporte des millions. `J.renommee(s)` ajoute 1 % aux ventes par tranche de `R.renom[0]` points de Renom, jusqu'à `R.renom[1]` (+50 %). Les premières commandes paient moins : `R.commandes.debuts` = [départ, durée], soit (4 + livraisons) / 10 du prix.

`J.guide(s)` rend la suite proposée au joueur : `{ id, … }`. Chaque `id` a sa phrase dans `DATA.textes.guide` et sa destination dans `UI.suivre` (`src/ui/coque.js`) ; un test vérifie les trois.

« Prêt à X » : `pretBoss` rejoue vraiment le combat sans aucune parade. 0,75 = le boss perdrait 75 % de sa vie ; 1 et plus = Ilan gagne seul. Un joueur moyen gagne presque toujours dès 0,75, une fois sur deux à 0,5.

## 5. Les événements (`J.evenements(s)`)

Chaque événement est un objet `{ type, … }`. L'interface les reçoit une seule fois et les distribue au dessin, au son et aux écrans.

| Type | Champs utiles |
|---|---|
| `forge:debut` | `plan` (l'enclume) |
| `forge:frappe` | `note` (1, ou 2 pour le dernier coup), `n`, `fini` |
| `forge:fini` | `objet`, `mieux`, `premiere` (première de cette qualité) |
| `forge:don`, `forge:serie` | `objet`, `don` / `objets`, `or`, `vendus` |
| `maitrise`, `livre`, `niveau`, `coupdusort`, `ardent` | `cle, etoiles` / `cle, q` / `n` / `n` / `n` |
| `porter`, `vente`, `fonte`, `renfort`, `refonte` | `objet, ancien, transmis` / `or, n` / `eclats, n` / `objet, reussi, avant, plus, protege, brise` / `objet` |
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
| `ombre:reste`, `ombre:levee`, `ombre:rate`, `ombre:garde` | docs/GUILDE.md, section 13 |
| `fusion`, `fusion:lot`, `embleme`, `eveil`, `gemme`, `gemme:fusion`, `gemme:sertie`, `retouche`, `contrat`, `contrats` | docs/CREUSET.md |
| `quete:ouverte`, `quete:acte`, `quete:gagnee`, `legende:releve`, `legende:soif` | docs/GUILDE.md, section 15 |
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
  cite: { commandes: { maera: { arme: ['…'] } }, merci: { maera: ['…'] }, rivaux: { navet: ['…'] }, ligue: ['…'] }, // plusieurs phrases par liste, 62 signes au plus
};
```

## 7. Les sons (`SON`, fichier `src/audio.js`)

`SON.unlock()` au premier geste, `SON.play(nom, { pitch, vol, delay, fixed })`, `SON.music(nom|null)`, `SON.setVolumes({ effets, musique })`, `SON.pause()`, `SON.resume()`.
Effets : clic, onglet, erreur, frappe, parfait, rate, soufflet, trempe, piece, vente, equiper, fonte, coup, critique, touche, mort, parade, brise, competence, soin, rugissement, pioche, filon, etoile, clochette, systeme, niveau, quete, reussite, echec, defaite, victoire, q0 à q5, renaissance. Musiques : forge, route, boss, cite, mine, titre.

## 8. Le dessin

Tout est dans `docs/DESSIN.md`. L'interface n'a que trois choses à connaître :

- `UI.vue` (la scène, sous `Vue.creer`) et `UI.partage` (= `vue.partage`), où l'interface dépose ce que la partie ne dit pas : `heure`, `frappe`, `mine`, `heros`, `cite`, `recit`. Chaque champ a un seul auteur, cité en 9.6.
- `Icones.img`, `Icones.objet`, `Portraits.img`, à travers `UI.ico`, `UI.icoObjet`, `UI.icoPlan`, `UI.visage`.
- La scène reçoit d'elle-même la partie et tous les événements : aucun écran ne lui parle directement.

## 9. L'interface

### 9.1 Les fichiers

| Fichier | Rôle |
|---|---|
| `src/ui/kit.js`, `styles/kit.css` | le kit « atelier » : textures, cadres, boutons, jauges, tiroirs, fenêtre SYSTÈME |
| `src/ui/outils.js` | nombres, textes, morceaux de page, retouche du document |
| `src/ui/coque.js`, `styles/jeu.css` | la page, la boucle, la navigation, les gestes, la sauvegarde |
| `src/ui/sons.js` | événements → sons et vibrations |
| `ecran-forge.js` | Forge : Enclume, Atelier, Orvane ; feuilles `catalyseur`, `consigne`, `renaitre` |
| `ecran-creuset.js`, `feuilles-parure.js`, `infobulle.js` | le Creuset ; sertir, retoucher, usages d'une pièce ; ce qui s'affiche au survol |
| `mode-frappe.js` | l'enclume : les coups qui tombent seuls, la trempe, le don, le bilan, la série |
| `ecran-aventure.js`, `mode-combat.js` | Aventure ; boss et duels |
| `ecran-auto.js` | Forge : Auto (`UI.auto`), et le bouton Auto de l'Enclume |
| `ecran-heros.js`, `ecran-mine.js` | Héros (Équipement, Sac, Livre) ; Mine |
| `ecran-heros-membre.js` | Héros, pour un membre (`UI.autres`) : la rangée de portraits, sa fiche, ce qui lui irait ; feuille `heros-choix` |
| `ecran-cite.js` | Comptoir, Compagnie, Classement, Chantiers |
| `feuilles.js` | feuilles d'un objet : `fiche`, `refonte`, `regraver`, `renommer`, `tri` ; feuille `visite` |
| `moments.js`, `reglages.js` | titre, dialogues, SYSTÈME, retour, Éveil, renaissance, canal ; feuilles `histoire`, `niveau`, `reglages` |

Chaque écran a sa feuille de style (`styles/forge.css`, `frappe.css`, `aventure.css`, `combat.css`, `heros.css`, `mine.css`, `cite.css`, `feuilles.css`, `moments.css`, `reglages.css`), avec des classes qui commencent par son propre préfixe (`fo-`, `fr-`, `av-`, `co-`, `he-`, `mi-`, `ci-`, `fe-`, `mo-`, `re-`). Le kit et `jeu.css` ne se modifient pas depuis un écran.

### 9.2 La page

`.k-haut` (barre), `.k-scene` (la scène, avec le fil rouge pendu en haut à gauche sur 40 px, le parchemin de l'histoire en haut à droite, et la zone `sur`), `.j-sections`, `.k-panneau` (défile), `.k-quai`, `.j-mode`, `.k-nav`. Un écran remplit `sur`, `panneau` et `quai` ; un mode remplit `sur` et `mode` (tout ce qui est sous la scène).

### 9.3 Déclarer

```js
UI.ecran('forge', {
  sections(s) { return [['enclume', 'Enclume'], ['atelier', 'Atelier', 2]]; }, // [id, nom, pastille] ; une seule : pas d'onglets
  scene(s, section) { return { nom: 'forge', params: {} }; },  // appelé à chaque rendu : mêmes nom et params = la scène continue
  rendre(s, section) { return '…html…'; },                     // le panneau
  quai(s, section) { return '…html…'; },                       // l'action principale, sous le pouce ; '' = pas de quai
  sur(s, section) { return '…html…'; },                        // posé sur la scène (rare)
  actions: { nom(d, el, ev) {} },                              // d = les data-* de l'élément touché
  toucher(id, ev, s) {}, continu: false,                       // un doigt sur la scène : id = zone touchée ou null ; continu : se répète tant que le doigt reste
  evenement(e, s) {}, entrer(s, o) {}, sortir(s) {},           // o : ce que UI.aller(lieu, section, o) a passé
  musique: 'forge', part: 0.31 });                             // part de la hauteur donnée à la scène (accepte un accesseur « get part() ») ; petit: 160 → hauteur sur un écran de moins de 620 px (120 sinon)

UI.mode('frappe', {                                            // plein écran : la scène prend 60 %, le mode a le reste
  scene(s, p) {}, hauteur(H) { return H * 0.6; }, rendre(s, p) {}, sur(s, p) {}, actions: {},
  pointe(ev, s, p) {},                                         // doigt posé ailleurs que sur un bouton
  image(dt, t, s, p) {},                                       // à chaque image, pour ce qui bouge sans cesse
  evenement(e, s, p) {}, entrer(s, p) {}, sortir(s, p) {}, combat: false, arrete: false, musique: 'boss' });

UI.feuille('fiche', { titre: 'La pièce', rendre(s, p) {}, pied(s, p) {}, actions: {}, entrer(s, p) {}, sortir(s, p) {} }); // tiroir du bas
```

`rendre`, `quai`, `sur`, `pied` ne font que **rendre du texte HTML à partir de la partie**, quatre fois par seconde et après chaque geste. `UI.poser` compare et ne change que la différence : on n'écrit jamais dans la page soi-même, sauf dans un élément marqué `data-fige`, que `image` ou un événement peut remplir. Donner un `data-k` stable aux éléments d'une liste. Une animation d'arrivée ne doit pas dépendre du rendu : la poser en CSS sur un élément à `data-k` nouveau, ou l'appeler après un geste (`KIT.etincelles(el)`, `KIT.choc(el)`, `KIT.tamponne(el, texte)`, `KIT.compte(el, de, a)`).

Les choix du joueur dans un écran (plan choisi, filtre…) vivent dans `UI.etat.<nom de l'écran>`, jamais dans la partie. Ils disparaissent quand on change de partie.

### 9.4 Les gestes

| Attribut | Effet |
|---|---|
| `data-act="nom"` | toucher appelle l'action `nom` : cherchée dans la feuille du dessus, puis le mode, puis l'écran, puis les actions communes |
| `data-tenir="nom"` | l'action se répète 8 fois par seconde tant que le doigt reste (piocher, améliorer) |
| `data-maintien="2000"` avec `data-act` | il faut tenir ce temps-là, une braise traverse le bouton (sans retour possible) |
| `data-saisie="nom"` | champ de texte ou glissière : l'action reçoit `d.valeur` |
| `data-muet` | pas de clic sonore (l'action a son propre son) |

Actions communes : `aller` (`data-lieu`, `data-section`), `section`, `suivre`, `fermer`, `fiche` (`data-id`), `reglages`, `histoire`, `niveau`, `vu`.
Une action du moteur se fait avec `UI.tente(J.quelquechose(s, …), el, 'son')` : si c'est refusé, le bouton tressaille et la raison s'affiche. Mais un bouton impossible doit d'abord être **éteint, avec la raison écrite à côté** (`UI.raison(r)`, textes `raisons`).

### 9.5 Les outils

`UI.s` la partie · `UI.n(x)` nombre · `UI.pct(.42)` · `UI.dec(1.4)` · `UI.duree(s)` · `UI.txt(phrase, vars)` met en forme et protège toute phrase venue des données · `UI.texte('raisons.or', vars)` · `UI.nomPlan(plan)`, `UI.nomObjet(o)`, `UI.sousObjet(o)`, `UI.nomGens(id)`, `UI.nomMatiere(type, i)` · `UI.phraseGuide(g)`
`UI.ico(id, 32)` · `UI.icoObjet(o, 48)` · `UI.icoPlan(plan, 48)` · `UI.visage(id, humeur, 64)`
`UI.btn(texte, { act, d, ico, sous, cls, off, tenir, maintien, aria })` · `UI.jauge(v, cls, texte)` · `UI.prix({ or, eclats })` · `UI.ecart(n)` · `UI.rang(n, max)` · `UI.banniere(q)` · `UI.qualite(q)` · `UI.bascule(texte, oui, { act })` · `UI.besoin(type, i, a, b, { act, tenir })` · `UI.vide(ico, texte)` · `UI.aide(id)` (un conseil de `DATA.textes.aide`, montré une fois)
`UI.caseObjet(o, { act, choisi, mieux, porte })` · `UI.vitrine(o)` · `UI.statsObjet(o)` · `UI.pouvoirsObjet(o)` : la même pièce, racontée partout pareil
`UI.aller(lieu, section, o)` · `UI.entrer(mode, params)` / `UI.sortir()` · `UI.ouvrir(feuille, params)` / `UI.fermer()` / `UI.fermerTout()` · `UI.moment(() => promesse)` : une grande annonce, montrée quand le joueur est libre, une à la fois · `UI.systeme({ message, objet, nom, sous, rarete, lignes, note, bouton })` → promesse · `UI.demander({ titre, texte, oui, non, danger })` → promesse · `UI.avis(html, ico)` : une phrase courte en haut de l'écran, à n'utiliser que si rien d'autre ne le dit
`UI.son(nom, { pitch, vol, delay })` · `UI.vibre(ms)` · `UI.calme()` (moins de mouvement) · `UI.decalage(ev)` (pour `J.combat.parer`) · `UI.ecouter((e, s) => {})` · `UI.reglages`, `UI.regler(champ, v)`, `UI.vu(id)`

### 9.6 Ce que chaque fichier offre aux autres

| Offert par | Appel | Ce que ça fait |
|---|---|---|
| `mode-frappe.js` | `UI.forger(plan, el, commande)` | commence la pièce (`J.forge.commencer`) et entre dans la frappe ; refus dit sur `el` |
| | `UI.entrer('frappe', { reprise: true })` | reprend `s.enclume` |
| | `UI.finir(i, el)` | finit la pièce d'exception numéro `i` (`J.forge.finition`) |
| | `UI.serie(plan, n, el)` | forge une série et montre le résultat (feuille `serie`) ; si une Légendaire l'a coupée, on la regarde naître d'abord |
| `renfort.js` | `UI.ouvrir('renforcer', { id })` | la fenêtre du renfort : tout s'y passe, sur place (voir ECRANS.md) |
| `mode-combat.js` | `UI.defier(zone, el)`, `UI.defierRival(id, el)` | lance le boss ou le duel et entre dans le mode `combat` |
| `ecran-forge.js` | `UI.aller('forge', 'enclume', { plan, commande })` | l'enclume, plan choisi (et commande en cours) |
| `feuilles.js` | `UI.ouvrir('fiche', { id })` ou `{ objet }`, `'refonte' { id }`, `'regraver' { id }`, `'tri'`, `'visite' { id }` | les feuilles d'un objet et le visiteur |
| `moments.js` | `UI.recit(idScene, { relire })` → promesse | joue une scène de dialogue |
| | `UI.renaitre(o)` | rend tout au feu et joue la renaissance |
| | `UI.retour(rapport)` → promesse | le retour après une absence |
| | `UI.canal(texte, qui)` | un message sur le canal de Satelle |

`UI.partage` : `autre` (un membre est dans la vitrine de la page Héros, Ilan n'est pas dessiné) est écrit par `ecran-heros-membre.js`, `frappe` est écrit par `mode-frappe.js`, `mine` par `ecran-mine.js`, `heros` par `ecran-heros.js` et la feuille `fiche`, `cite` par `ecran-cite.js`, `recit` par `moments.js`, `heure` par la coque.
Un appel vers un fichier peut être absent pendant la construction : `if (UI.recit) …`.

### 9.7 Voir ce qu'on fait

```bash
node outils/ecran.js jour2 forge:enclume sortie.png                              # une partie d'essai, un lieu, une image
node outils/ecran.js classe heros:sac sortie.png ".k-case;0.4;photo" taille=360x560
node outils/ecran.js zone4 aventure sortie.png "texte=Défier;2.6;photo;3;photo" colonnes=3
node outils/ecran.js debut cite:comptoir sortie.png "js:(s.or=1e6,UI.rendre())" zoom=1
```

L'outil dit aussi les erreurs, les cibles de moins de 40 px, les textes coupés et ce qui dépasse. Quatre tailles à vérifier : 390×664 (la plus courante), 360×560, 390×844, 430×932.
