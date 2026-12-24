# Les recrues : dessiner et écrire des centaines de personnages

But : plus de 300 recrues que l'on a envie de collectionner, **pas forcément humaines**, chacune reconnaissable en silhouette, drôle ou touchante, et qui porte pour de vrai les armes et armures forgées par le joueur. Lire d'abord `docs/DESSIN.md`, sections 1 à 4 (lumière, trait, rampes, `Pen`) : tout s'applique ici.

Modèles à imiter : `src/gfx/recrues-champignon.js` (une espèce complète) et la tête `renard` de `src/gfx/recrues-tetes.js` (une tête d'animal sur un corps humain). Le socle est `src/gfx/recrues.js` : **ne pas le modifier** (plusieurs personnes l'utilisent en même temps) ; s'il y manque quelque chose, le faire chez soi et le signaler dans le compte rendu.

## 1. Deux façons de faire un personnage

1. **Une espèce** (`RC.espece('escargot', {…})`) : un corps à soi. Une fonction `dessin(P, p, g, o)` ; tous les gestes (repos, course, marche, deux coups, technique, joie, touché, parle, dort) sont fournis par le socle et arrivent dans la pose `p`.
2. **« Gens »** (`e: 'gens'`) : l'acteur humain, avec ses quarante gestes, toutes ses tenues et toutes les armures, et une **tête d'autre chose** (`RC.teteDe('renard', {…})`), une queue (`RC.queueDe`), des ailes (`RC.ailesDe`). Sans `tete`, c'est un humain ordinaire.

Une recrue = une espèce ou une tête + **cinq teintes** + des **choix** (`o`) + un ou deux **accessoires** (`a`). Une bonne espèce offre 4 à 8 variantes franches par ses choix (forme, objet porté, motif), pas seulement des couleurs.

3. **Une image** (`e: 'image', o: { img: 'zeus' }`) : un personnage peint ailleurs, animé ici par `src/gfx/recrues-image.js`. Poser `nom.png` (fond transparent, sans agrandissement) dans `outils/images/`, écrire sa ligne dans `outils/images/liste.js` (les dieux) ou `ombres.js` (la Compagnie des Ombres) : taille, pieds, tête, zone du bras armé et son pivot, ce qui flotte ; puis `node outils/images.js`, qui écrit `src/gfx/recrues-images-*.js` (jamais à la main), et `node outils/livrer.js`. L'image garde son bras armé, sa cape, ses lueurs ; elle n'est jamais agrandie au-delà de ses propres pixels. Elle porte déjà ses armes : celles que l'on forge comptent, mais ne se voient pas sur elle. **Seulement des images dont on a les droits.**

Les Divins dessinés au crayon reçoivent une patine (`RIG.patiner`) : couleurs éteintes, ombres froides, matière usée, pour aller avec les seize dieux de l'Olympe, qui sont des images.

## 2. Écrire une espèce

```js
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { RC, xf, ap, spline } = RIG;
  RC.espece('escargot', {
    pen: [170, 140, 72, 118],      // tampon : largeur, hauteur, origine x, y ; prévoir l'arme levée (≈ 45 px au-dessus de la main) et couchée devant (≈ 45 px)
    allure: 'rampe',               // pas | saut | flotte | vole | rampe
    haut: 9,                       // hauteur du saut ou du vol, facultatif
    clips: {},                     // gestes à part, facultatif : { repos: RC.boucle(16, 9, (t, g) => ({ … })) }
    fight: { front: 12, hit: [2, 20], reach: 26, shadow: [34, 6, 0], chips: ['#…', '#…'] }, // bord avant, point touché [x, hauteur], allonge, ombre [largeur, hauteur, x], éclats
    dessin(P, p, g, o) { … return { hand: [x, y], head: [x, y], eye: [x, y], mouth: [x, y], chest: [x, y], light: [x, y, '#couleur', rayon, force] }; },
  });
});
```

Repère : regard vers la **droite**, origine au sol entre les pieds, y négatif vers le haut. Taille : 34 à 52 px de haut avec la coiffe (un humain en fait 46) ; une fiche peut agrandir ou réduire avec `k` (0,7 à 1,4).

**La pose `p`** : `x, y` déplacement du corps ; `s` étirement vertical (garder le volume : largeur ÷ √s) ; `lean` inclinaison ; `m, ma` marche ; `ph` phase continue 0–1 de ce qui flotte ou scintille ; `hx, hy, wa` déplacement de la main de l'arme et angle de l'arme (0 : devant, −1,57 : en haut) ; `h2x, h2y, wb` l'autre main ; `tx, ty, tilt` la tête ; `v` vitesse ressentie par ce qui traîne derrière (−1 à 1) ; `oeil` (`open blink angry happy closed wide hurt sad`) ; `bouche` (`'' yell grin sad talk`) ; `fx` 0–1 effort ou magie ; `dort`. **Tout doit réagir** : une créature raide est refusée. Ce qui pend, flotte ou dépasse suit avec un retard (`p.v`, `p.ph`).

**La tenue `g`** : `g.look.o` = `o` (les choix) ; `g.arme`, `g.armure`, `g.casque` : numéro de métal 0–9, −1 = rien ; `g.famille` : `lame masse jumelles lance`.

**La boîte à outils `RC`** (voir le fichier) :
- `RC.yeux(P, style, x, y, p.oeil, { e, c, s })` styles : `rond grand point perle lourd fente lueur braise vide croix bouton cyclope facette etoile trait` ; `e` écart de l'œil lointain (0 : un seul), `c` iris `[matière, ton]`, `s` sourcils. **Placer les yeux au pixel** : c'est la moitié du charme.
- `RC.bouche(P, style, x, y, p.bouche)` : `trait sourire crocs dents large cousue`.
- `RC.bras(P, matière, épaule, main, rayon, { sens, main, mm, bias, l })`, `RC.jambe(…)`, `RC.pas(p, i, nb, ampleur, hauteur)` → `[avance, levée]` du pied i.
- `RC.arme(P, g, x, y, p.wa, { k, seconde: [x2, y2, p.wb] })` : **toujours** passer par elle ; la main se dessine par-dessus le manche. Sans mains, l'arme est tenue par une patte, une trompe, une queue, un tentacule, un ruban de magie… mais elle est tenue.
- `RC.coiffe(P, g, p, x, y, rayon, angle)` : casque forgé, ou à défaut l'accessoire de tête.
- `RC.plaque(P, g, points, { filet })`, `RC.ornement(P, g, x, y, angle, k)`, `RC.rang(g)`, `RC.metal(g)` : l'armure. Une espèce qui accepte l'armure la montre **nettement** (au moins une grande plaque et une épaule ou un ornement) : le joueur doit voir ce qu'il a forgé. Certaines espèces n'en portent pas (voir `places`, plus bas).
- `RC.acc(P, g, p, 'dos'|'cou'|'visage'|'main', x, y, angle, taille)` : où vont les accessoires (`tete` est déjà fait par `coiffe`, `sol` et `autour` sont posés tout seuls).
- `RC.dans(P, xf(x, y, angle, taille), () => …)` : un repère dans le repère ; `RC.poser(P, ['.ww.', …], x, y, clé)` : pixels posés à la main ; `RC.gros(P)` : vrai au grand format (k ≥ 1,6), pour ajouter un détail fin.

**Matières** : `A B C D` (mates), `Al Bl Cl Dl` (luisantes), `Am Bm Cm Dm` (métalliques), `G` (lueur, à utiliser avec `glow`) prennent les teintes de la fiche. **Toute grande surface les utilise.** Les matières communes (`ink eyewhite maw fang gold iron leather wood m0…`) servent aux détails. Convention : A la couleur du corps, B le ventre ou le second ton, C l'habit ou l'objet, D le détail, G ce qui brille.
**Teintes** (`RC.TEINTES`, ou n'importe quelle matière existante comme `hRoux`, `gold`, `m3`, `wood`) : mousse feuille olive poison jade ecorce · turquoise petrole ocean ciel roi minuit glace neige brume · violette lavande prune rose · vin rouge corail brique argile citrouille miel citron lave · chataigne cuir sable creme os · encre charbon ardoise souris granit cendre fumee · lueurs : braise feuOr feuBleu feuVert feuRose feuViolet feuGlace lune.

**Contraintes** : pas de `document`, `DATA`, `Math.random` (utiliser `RIG.rng(graine)` ou `hash2`), rien au chargement qui coûte ; 4 ms par image au plus en moyenne, moins de 1,5 Ko de code par variante en moyenne : une espèce de 6 variantes tient en 4 à 7 Ko. Code et commentaires en français, lignes denses comme dans les modèles. Matières nouvelles : **aucune** (la table est presque pleine).

## 3. Ce qui fait un bon personnage

- **Une idée forte, lisible à 30 px** : un escargot dont la coquille est une maison avec la lumière allumée ; un golem dont le cœur est une théière ; un hérisson aux piquants de dagues ; trois souris dans un manteau. Si l'idée ne se voit pas en silhouette, elle n'est pas assez forte.
- Deux recrues du même groupe ne se confondent jamais : forme **et** couleur **et** accessoire diffèrent.
- Trois tours de regard : la silhouette, l'objet qui raconte, le petit détail drôle (un pansement, une étiquette de prix, une fenêtre éclairée).
- Un visage expressif, qui change vraiment entre `open`, `angry`, `happy`, `closed`, `hurt`.
- Du poids : le corps s'écrase et s'étire avec `s`, les parties souples traînent.
- Jamais effrayant pour de vrai, jamais sale ni sexualisé ; tout public. **Aucun personnage, nom ou dessin existant** (jeu, manga, manhwa, film, marque) : tout est à nous.

## 4. La fiche d'une recrue (`src/data/recrues-<groupe>.js`)

```js
/* Les recrues : mous et coquilles. */
(function (root) {
  'use strict';
  const D = root.DATA;
  D.espece('escargot', { nom: 'Escargots', places: ['arme', 'armure', 'casque', 'anneau'] });
  D.recruter('coquilles', 'Mous et coquilles', [
    { id: 'gustave', nom: 'Gustave', titre: 'Propriétaire à vie', e: 'escargot', p: 'sable|brique|creme|roi|braise', o: { coquille: 'maison' }, a: ['moustache'], r: 1, role: 'bouclier', fam: 'lance', z: 0, t: ['dormeur'], dit: '…', merci: '…' },
  ]);
})(typeof window !== 'undefined' ? window : globalThis);
```

| champ | sens |
| --- | --- |
| `id` | minuscules, chiffres, tirets ; unique dans tout le jeu |
| `nom` (≤ 22 signes), `titre` (≤ 40) | un vrai nom, inventé, varié : pas dix jeux de mots sur l'espèce |
| `e`, `o`, `p`, `a`, `k` | espèce, choix, cinq teintes `A|B|C|D|G`, un ou deux accessoires, taille |
| `r` | rareté 0 à 4 : Commun, Rare, Épique, Unique, Légendaire |
| `role` | `bouclier seisme embuscade soin mecenat rune` |
| `fam` | arme préférée : `lame masse jumelles lance` |
| `z` | son coin : 0 Carrière abandonnée, 1 Bois des Crocs, 2 Galeries noyées, 3 Ruines de Vaur, 4 Forteresse noire, 5 Nid du Ver-Étoile, 6 le Puits |
| `t` | traits, pris dans `DATA.guilde.traits` : 1 pour les raretés 0 et 1, 2 pour 2 et 3, 3 pour 4 |
| `dit` (≤ 92 signes) | ce qu'il dit quand il se présente à la porte |
| `merci` (≤ 72 signes) | ce qu'il dit quand on exauce son envie |
| `veut` | facultatif : ce qu'il demande pour entrer, `arme` (d'office : « je te suis si tu m'armes »), `armure casque anneau or composants eclats rien` |
| `v` | facultatif : une **voie spéciale**, voir plus bas |
| `f` | `1` si l'on dit « elle » |
| `court` | facultatif : le petit nom quand la place manque et que le premier mot n'est pas le bon (« Wukong » pour Sun Wukong) |
| `mythe` | réservé aux groupes `mythes` et `grece` : l'adjectif de sa mythologie (`grecque`, `maya`…), affiché « Mythologie grecque » |

`places` (dans `D.espece`) : ce que le corps peut porter, 2 à 4 emplacements parmi `arme armure casque anneau`, et `arme` peut y être deux fois (une pieuvre à deux armes : `RC.arme` est alors appelée deux fois, la seconde avec `g.arme2`, `g.famille2`, −1 si rien). Un corps à deux places vaut un corps à quatre : le moteur rééquilibre.

**Proportions par groupe** : raretés 0 : 38 %, 1 : 30 %, 2 : 20 %, 3 : 12 % (les Légendaires, 4, sont faits à part, sauf une si l'idée le mérite). Rôles, armes et zones bien répartis. **Un quart environ par une voie spéciale**, surtout des raretés 2 et 3.

### Voie spéciale
`v: { enigme: '…', si: [['cle', valeurs…], …] }` : toutes les conditions doivent être vraies en même temps, alors le personnage frappe à la porte. L'énigme (≤ 100 signes) s'affiche dans le Registre sous sa silhouette : elle donne envie, fait sourire, et **permet de deviner**. La condition raconte quelque chose de lui (un bernard-l'ermite sans abri vient quand on a refusé beaucoup de monde ; un somnambule vient la nuit ; un critique d'art vient après 30 pièces Normales d'affilée). Une à trois conditions, faisables par quelqu'un qui joue 20 minutes par jour : quelques-unes dès la première heure, d'autres après des semaines. Varier les clés ; ne pas reprendre la même idée deux fois.

| clé | vraie quand |
| --- | --- |
| `forge n` · `forgeFam fam n` · `forgeSlot slot n` · `forgeQ q n` · `forgeMetal t n` | n pièces forgées en tout · de cette arme · de cet emplacement · de qualité q ou mieux · de ce métal (repères : 100 pièces en une à deux heures, 1 000 en une semaine) |
| `serieQ q n` · `belles q n` · `normales n` · `frappes n` | n pièces d'affilée de qualité q exactement · n pièces d'affilée de qualité q ou mieux · n pièces Normales en tout · n coups de marteau (3 ou 4 par pièce) |
| `plus n` · `renfortsRates n` · `guigne n` · `maitrise n` | porter ou avoir en sac une pièce à +n (15 au plus) · n renforts ratés · guigne à n (100 au plus) · un plan à n étoiles (7 au plus) |
| `fondus n` · `vendus n` · `pioche n` · `mineurs n` | pièces fondues · vendues · coups de pioche · mineurs embauchés |
| `tues n` · `boss z` · `exploits n` · `defaites n` · `parades n` · `puits n` | monstres vaincus (500 par heure de chasse) · boss de la zone z vaincu un jour · exploits de boss · défaites · parades parfaites · palier du Puits atteint |
| `duels n` · `duel rival` · `sansRien` | duels gagnés · ce rival battu (`navet pioche ombre grosbill selene tankpapy mimosa braskor corbeau kaiser lune azrel`) · Ilan ne porte rien du tout |
| `pauvre` · `riche h` · `eclats n` · `renom n` | moins de 10 pièces d'or · h heures de revenus en caisse · n éclats en réserve · n de Renom |
| `livraisons n` · `coeurs client n` · `batiment b n` | commandes livrées · n cœurs (6 au plus) avec `maera dorn nim aubin ysolde oswin` · `fourneau comptoir galerie garnison` (20 au plus), `foyer auberge` (5 au plus) au niveau n |
| `vies n` · `titres n` · `livre n` · `jours n` · `absence h` | n vies commencées (2 : après une renaissance) · titres gagnés (48) · pages du Livre (sur 60 environ) · jours différents où l'on a joué · revenir après h heures |
| `niveau n` · `membres n` · `groupe g n` · `espece e n` · `role r n` · `rarete r n` · `avec id…` | niveau de guilde (20 au plus) · nombre de membres · d'un groupe · d'une espèce · d'un rôle · d'une rareté · ces recrues sont là |
| `expe n` · `expeZone z n` · `expeType type n` · `echecs n` · `trajet h` · `seul n` | expéditions réussies · dans cette zone · de ce genre (`recolte filon escorte noyaux fouille sauvetage contrebande reconnaissance siege titan`) · ratées · une expédition de h heures ou plus (1, 2, 4, 8, 12) · n missions réussies en solitaire |
| `equipe id…` · `equipeEspece e n` · `equipeRole role n` | une expédition réussie avec ces membres ensemble · avec n membres de cette espèce · de ce rôle |
| `ombres n` | n ombres relevées |
| `econduits n` · `voeux n` · `vecu n` · `siege z` · `sieges n` · `titans n` · `bossAvec z id` | candidats éconduits · envies exaucées · une pièce à n % de vécu (30 au plus) · siège de cette zone gagné · n sièges · n Fléaux abattus · le boss de la zone z battu avec cette recrue dans l'équipe |
| `heure a b` · `jour j` · `date 'MM-JJ' 'MM-JJ'` · `lune` · `treize` | entre a h et b h (peut passer minuit) · jour de la semaine (0 : dimanche) · entre deux dates, chaque année · nuit de pleine lune · un vendredi 13 |
| `geste nom` · `nomme mot` | avoir touché beaucoup trop souvent, dans la Salle de la guilde, `enclume feu banniere porte chaise lustre` · la guilde porte ce mot dans son nom |

### Les héros (`src/data/recrues-mythes.js`, `src/data/recrues-grecs.js`)
Soixante héros de seize mythologies : le groupe `mythes` (vingt Légendaires, tous les pays sauf la Grèce) et le groupe `grece` (quarante : vingt-six Légendaires, quatorze Uniques), tirés de récits anciens et contes du domaine public, **jamais** la version d'un film, d'un jeu ou d'un manga. Le dessin part des textes et des objets d'époque (Héraclès et sa peau de lion, Momotarō dans sa pêche), avec une idée drôle à nous. On les traite comme des héros : on sourit de leur légende, jamais d'un peuple ni d'une croyance.
- Dessins : `src/gfx/recrues-mythes1.js` (les dix-huit à corps humain : têtes, coiffes, ailes, objets) puis `src/gfx/recrues-mythes2.js` (six corps à part : `centaure sauvage roi-singe peche araignee-conteuse jumeaux`). Les charger dans cet ordre.
- Les Grecs : `src/gfx/recrues-grecs1.js`, `recrues-grecs2.js`, `recrues-grecs3.js`, après les deux précédents.
- Tous viennent par une voie spéciale, et passent **devant les autres** dans `file`. Ils répondent aussi à l'Appel : inscrire tout nouveau héros dans une bannière de `src/data/appel.js`.
- Chacun a un **trait signature** (`signe: 1` dans `DATA.guilde.traits`), premier de sa liste `t`, que personne d'autre ne porte : le hasard de la deuxième étoile ne le donne jamais. Il lui faut trois phrases dans `src/data/voyages.js`.
- Tenue `tunique` de l'acteur humain : bras et jambes nus, pour l'Antiquité. `o.habit` précise ce qu'une tenue a de particulier (jambe, botte, manche…).
- `node outils/recrues.js mythes` et `node outils/recrues.js grece` vérifient tout cela.

### Les Divins (`src/data/recrues-dieux.js`)
Le sixième rang, `r: 5` : seize dieux de l'Olympe (images), huit Titans et premiers-nés, huit dieux d'ailleurs ; et des Légendaires promus (Prométhée, Horus). Chacun a un **bienfait** `b: [clé, valeur]` (voir `docs/GUILDE.md`, section 5), un trait signature et trois phrases de voyage. Même règle que pour les héros : les récits anciens, rien d'autre, et jamais une moquerie d'une croyance.
- Dessins : `src/gfx/recrues-dieux2.js`, `recrues-dieux3.js` ; images : `src/gfx/recrues-images-dieux.js`.

### Les dragons (`src/data/recrues-dragons1.js`, `recrues-dragons2.js`)
Vingt dragons, un dessin entier par dragon (`src/gfx/recrues-dragons1.js`, `recrues-dragons2.js`). Deux familles : les **noirs**, sombres et anciens (Apophis, Tiamat, Nidhogg…), et les **clairs**, sortis d'un conte. Leur bannière d'appel alterne « Écailles noires » et « Écailles claires » ; comme ils sont vastes, un seul attend de chaque côté du feu.

### L'allure premium
Légendaires, Divins et dragons : une posture, un objet et un lieu à eux, une gloire autour d'eux (`docs/CREUSET.md`, section 6). Après un nouveau dessin : `node outils/tailles.js`, puis `node outils/livrer.js`.

### Le ton
Celui de `src/data/recits.js` : phrases courtes, humour sec et absurde, tendresse sans le dire, une chute. Le monde : une forge endettée, un « système » qui affiche des fenêtres, des monstres, des clients qui paient mal. Ne pas répéter les mêmes ressorts (l'espèce ne fait pas toute la blague ; ils ont un métier, un passé, un défaut, une manie). Pas d'anglais, pas de jeu de mots par fiche. Typographie française : `’` courbe, `« »`, `…`, une espace avant `! ? : ; »` et après `«` (ordinaire : le chargement la rend insécable). Pas de tiret long.

## 5. Accessoires (`a`)
Dessinés dans `src/gfx/recrues-accessoires.js` par une seule personne ; **n'utiliser que ces noms**, un inconnu ne s'affiche simplement pas.
- `tete` : hautdeforme couronne bougie fleur bonnet bonnet-nuit chapeau-paille chapeau-pointu tricorne beret melon toque casserole nid oiseau souris plume cornes bois champignon aureole lampe-mineur fez turban bandana casquette noeud couronne-fleurs feuille bulle eclair nuage flamme houx bonnet-noel coquille-oeuf entonnoir livre-tete theiere pomme cible antenne
- `visage` : monocle lunettes lunettes-noires lorgnon bandeau-oeil masque moustache guidon barbe barbe-tressee pipe nez-rouge cicatrice larme pansement paille
- `cou` : echarpe noeud-papillon cravate medaille clochette collier-dents perles fraise cle-cou guirlande medaillon foulard etiquette
- `dos` : sac cape carquois ailes-papillon ailes-mecaniques hotte tonneau parchemins fanion cle-remontage bouclier-dos luth horloge fagot marmite bouquet ballons coussin
- `main` (l'autre main) : lanterne livre chope bouclier parapluie fleur-main bourse potion cloche balai poisson drapeau canne-peche parchemin torche eventail peluche miroir loupe
- `sol` (à ses pieds, derrière) : chat poule caisse valise flaque champignons petit-chien fleurs crane lampe tabouret
- `autour` (vole autour) : lucioles papillons bulles notes etoiles feuilles mouches neige braises ames eclairs pages abeilles

## La manière : ce qui rend chacun unique (`src/data/manieres.js`)

Le métal forgé donne la **couleur et l'éclat**, la personne donne la **forme**. Sans cela, tout le monde finit sous le même casque. Chaque recrue, chaque client, chaque rival a donc sa ligne, écrite à la main ; Ilan n'en a pas, il porte ses pièces telles qu'il les forge.

```
nom = arme coiffe épaule torse pans attitude carrure     (un corps humain)
nom = arme coiffe épaule attitude                        (un autre corps)
```

| Mot | Choix (« - » pour rien) | Dessiné dans |
| --- | --- | --- |
| arme, lame | xiphos khopesh katana rapiere flamberge couperet scie brisee os cle plume cimeterre claymore harpe faucille ciseaux parapluie tison eclair | `formes.js` |
| arme, masse | massue hache bipenne fleau etoile enclume ancre cloche poele crane ailettes colonne racine pioche louche | `formes.js` |
| arme, jumelles | sai griffes hachettes croissants kunai faucilles stylets eventails crochets pennes | `formes.js` |
| arme, lance | trident hallebarde harpon lune feuille glaive fourche sceptre etendard rame faux caducee lanterne aiguille balai ankh | `formes.js` |
| coiffe | bandeau ailettes cornes belier mentonniere masque visiere crete couronne lunettes halo laurier plumet mailles frontal eclats capuchon | `ports.js` |
| épaule | ronde lames pennes pointes targe fourrure crane feuilles sode bande cristaux chaines | `ports.js` |
| torse | plates harnais ventriere oblique ecailles pectoral cotes gorgerin coeur lamelles broche | `ports.js` |
| pans | lames plaque chaine | `ports.js` |
| attitude | fier epaule escrime basse haute brute mur calme croise mage priere felin defi revers nerveux las jovial | `manieres.js` (gfx) |
| carrure | grand geant petit large colosse sec fin trapu jambes buste, à joindre par `+` | `manieres.js` (gfx) |

- **L'arme** doit être de la famille de la recrue ; si le joueur lui en donne une autre, elle prend une forme sobre, toujours la même pour elle.
- **La coiffe** ne cache jamais le visage. Celui qui porte déjà un chapeau prend plutôt `mentonniere`, `masque`, `halo`, `eclats`, `mailles` ou `capuchon` ; celui qui n'a pas de place pour un casque prend « - ».
- **L'attitude** dit qui il est : on la voit au repos, à la marche, et il la reprend après chaque coup. Penser au titre de la recrue avant de choisir.
- `node outils/recrues.js tout vite` refuse un mot inconnu, une recrue sans manière, et deux personnes qui auraient la même arme, la même coiffe et la même épaule.

## 6. Regarder son travail
```
node outils/apercu.js recrues   sortie.png <groupe | id,id… | fichier.json> [geste] [t] [zoom] [métal | mixte] [colonnes]
node outils/apercu.js mouvements sortie.png <id | fichier.json> [zoom] [métal]
node outils/recrues.js <groupe> [vite]          vérifie les fiches et les dessins
```
Un fichier `.json` permet d'essayer sans fiche : `[{ "e": "escargot", "p": "sable|brique|creme|roi|braise", "o": { "coquille": "maison" }, "a": ["echarpe"], "fam": "lance" }]`. Mettre `"k": 2` pour juger le grand format de la fiche de membre. **Regarder chaque planche avec l'outil de lecture d'image**, à zoom 3 ou 4, sans arme, avec armes et armures (`mixte`), et au moins une planche `mouvements` par espèce ; corriger ; recommencer jusqu'à ce que chaque personnage donne envie. Comparer avec les monstres du jeu (`node outils/apercu.js poses sortie.png gelee,rat,souche,sentinelle repos .3 4`) : même niveau exigé.
