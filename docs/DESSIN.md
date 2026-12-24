# Le dessin de L'Héritier de l'Enclume

Tout est dessiné par du code, en pixels, sans aucune image extérieure. Ce document dit comment, avec quels noms, et à quoi on reconnaît un bon dessin. Il fait foi pour tous ceux qui dessinent.

## 1. Direction artistique

- **Un pixel de scène = 2 px d'écran.** Un humain mesure environ 46 px de haut (60 avec son arme levée). Une scène fait 195 px de large sur un téléphone courant (150 à 260), et de 60 à 300 px de haut.
- **Des aplats francs.** Chaque matière a une rampe de 4 à 6 teintes choisies à la main, dont la teinte tourne : ombres violettes ou bleues, lumières chaudes ou froides. Jamais de dégradé calculé, de flou, ni de gris neutre.
- **Des silhouettes.** Réduit à une ombre chinoise de 30 px, chaque monstre, chaque arme doit rester reconnaissable. Une idée forte par dessin (une lanterne à la place du cœur, une épée plantée dans le dos), pas dix petites.
- **Du poids.** Tout geste a une anticipation, un impact, un retour. Les parties souples (écharpe, queue, membrane) arrivent en retard. Rien ne glisse, rien ne tourne comme un carton.
- **Une lumière par lieu.** Chaque zone a une dominante de couleur, une source de lumière qui se voit, des plans qui se détachent. Le couloir où l'on se bat (du sol à 70 px au-dessus) reste plus calme et plus contrasté que le reste : on doit lire les combattants d'un coup d'œil.
- **Le niveau à tenir** : le loup, le Vieux Balafré, Ilan, le Bois des Crocs. Regarder ces dessins avant de commencer (`outils/apercu.js`), et ne s'arrêter que quand le nouveau tient à côté.
- **Original.** Aucun personnage, créature ou emblème repris d'une œuvre existante.

## 2. Les fichiers

Deux sortes de fichiers dans `src/gfx/`.

**Dessin pur** : chaque fichier est un `RIGMOD(function (root) { … })`. Il est recopié tel quel dans un travailleur d'arrière-plan et tourne aussi dans Node. Donc : aucun accès à la page (`document`, `window`), aucune variable définie hors de la fonction, aucun `DATA` (tout ce qui est utile arrive en paramètre), aucun `Math.random` (prendre `RIG.rng(graine)`).

| Fichier | Contenu |
|---|---|
| `atelier.js` | qui dessine et quand (travailleurs, file d'attente) |
| `crayon.js` | le crayon `Pen`, les matières, les os, la pose d'une image |
| `matieres.js` | les matières communes : peau, tissus, bois, pierre, dix métaux `m0…m9`, leurs lueurs `g0…g9`, leurs pierres `j0…j9`, `RIG.METALS`, `RIG.GLOWS`, `RIG.GEMMES` |
| `surface.js` | la surface de peinture des décors et ses pinceaux |
| `poses.js` | images clés `K`, table `ACTORS`, cuisson des images |
| `objets.js` | enclume, marteau, pinces, meubles de la forge |
| `armes.js`, `armures.js` | tout l'équipement, dix métaux |
| `humain.js`, `gestes.js` | les gens, leurs habits, leurs gestes |
| `formes.js`, `ports.js`, `manieres.js` | les formes d'armes, les façons de porter le métal, les attitudes et les carrures (`docs/GUILDE-DESSIN.md`, « La manière ») |
| `betes-<zone>.js` | les monstres et le boss de chaque zone |
| `decor.js`, `decor-<zone>.js` | les décors |
| `cimes.js` | ce qu'il y a au-dessus des lieux des récits sur les écrans très hauts : charpente, ciel, plafond de la tanière |
| `piece.js`, `mine-dessin.js`, `cite-dessin.js`, `frappe-dessin.js` | l'atelier, la mine, la cité, la pièce sur l'enclume en gros plan |
| `icones-dessin.js`, `portraits-dessin.js`, `icones-parure.js` | icônes et visages ; petites pièces, gemmes, ensembles, attributs |
| `armes-emblemes.js` | les vingt-cinq armes emblématiques, une par une (`docs/CREUSET.md`) |
| `premium.js`, `fonds-premium.js` | la gloire autour des Légendaires et des Divins, les lieux derrière leurs cartes |
| `tailles.js` | la taille en scène des plus grands, réécrite par `node outils/tailles.js` |

**Côté page** (fonctions immédiates ordinaires) : `toile.js` (le canevas), `effets.js` (particules, chiffres), `acteurs.js` (Acteur, Monde, Scene), `scene-*.js`, `icones.js`, `vue.js`. Voir la section 8.

L'ordre de chargement est celui de `outils/banc.html`. Un fichier n'utilise que ce qui est chargé avant lui.

**Chacun chez soi.** Plusieurs personnes dessinent en même temps. Ne modifier que les fichiers dont on a la charge ; pour le reste, demander dans son compte rendu.

## 3. Le crayon

### Matières

```js
RIG.mat('gres', '#1a1224', ['#2e2238', '#4a374c', '#6e5460', '#967a74', '#c4a68c', '#ecd4ac'], { amb: .14, dif: .7 });
//       nom     contour    rampe, du plus sombre au plus clair                                 ambiante, diffuse
```

Options : `spec`, `pow` (reflet mouillé), `curve: RIG.METAL` ou `RIG.SOFTMETAL` (bandes de métal), `emit: true` (brille, ignore les lumières). Il y a de la place pour 255 matières dans tout le jeu : réutiliser les matières communes, et ne pas dépasser le nombre accordé. Un nom de matière est unique : préfixer par le nom du monstre (`noyeEau`, `noyePeau`).

### Formes

Origine au sol, entre les pieds ; x vers la droite, y vers le bas (donc un corps est dans les y négatifs). **Un monstre regarde vers la gauche. Un humain regarde vers la droite.**

```js
P.begin(fusion)                          // nouvelle forme ; fusion > 0 : les morceaux fondent les uns dans les autres
 .ball(cx, cy, rx, ry, rotation)
 .limb(ax, ay, ra, bx, by, rb)           // membre effilé
 .poly(points, { bevel, curve, flat })   // biseau, bombé, ou facette de normale imposée [nx, ny]
 .lock(x, y, dx, dy, largeur, courbure)  // mèche, croc, flamme
 .commit('matière', { … });              // pose tout ce qui précède ; renvoie un numéro de partie

P.dot(x, y, 'matière', ton)              // un pixel ; matière null : éclaircit ou assombrit ce qui est là
P.line(ax, ay, bx, by, 'matière', ton)   // un trait de 1 px ; P.path(points, …) pour plusieurs
P.stamp(['.a.', 'aba'], x, y, { a: ['gold', .9], b: ['ink', .1] })
P.use(RIG.xf(x, y, angle, échelle))      // dessine dans le repère d'un os ; P.use(null) pour revenir
```

Options de `commit` : `edge` 0 rien, 1 séparation douce, 2 trait (par défaut) ; `shadow: [dx, dy, force]` ; `bias` décale le ton ; `tex(x, y)` module le ton ; `only: [numéros]` ne peint que sur ces parties, avec `relief: true` pour y changer aussi la normale ; `glow` pour les matières qui brillent. Un ton va de 0 (sombre) à 1 (clair).

### Os et mouvement

```js
const k = RIG.ik(hx, hy, fx, fy, l1, l2, ±1);        // coude ou genou : k.x, k.y ; bout du membre : k.ex, k.ey
RIG.chain(x, y, angle, longueur, n, courbure, amplitude, phase, onde)   // écharpe, queue : [[x, y, angle], …]
RIG.spline(points, fermée, finesse)
K(t, [[0, 0], [.3, 4, 'o'], [.45, -12, 'i2'], [1, 0]])                  // images clés ; valeur = nombre ou tableau
```

Courbes de `K` : `l` linéaire, `io` douce (par défaut), `o` freine, `i` et `i2` accélèrent, `b` dépasse puis revient.

### Pièges

- Au-dessus de .9 une matière brûle : garder le blanc pour un reflet ou un œil.
- Sous 2 px de rayon, un volume ne se lit plus : passer à `dot`, `line` ou `stamp`. Un regard se pose pixel par pixel.
- Le tampon `pen` doit contenir le geste le plus large, sinon l'image est coupée (l'aperçu le signale). Ses deux côtés sont des nombres **pairs** : un côté impair décale tout d'un demi-pixel.
- Le tout doit rester lisible sur un fond sombre ET sur un fond clair (carrière au soir, nid en fusion).

## 4. Un monstre, un boss

Une fiche dans `RIG.CLIPS.ACTORS`, sous l'identifiant de `DATA.monstres` ou `DATA.boss`. Modèle court et complet :

```js
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { K, ACTORS } = RIG.CLIPS, TAU = Math.PI * 2;
  RIG.mat('gelee', '#06222e', ['#0d4350', '#17706e', '#2da58f', '#69d9b3', '#bdf9d6'], { amb: .28, dif: .5, spec: .5, pow: 12 });

  function gelee(P, p) {                                             // P : crayon ; p : pose rendue par le geste
    const h = 26 * p.s, w = 19 / Math.sqrt(p.s), X = p.x, Y = p.y;   // s'écrase en gardant son volume
    P.begin(3).ball(X, Y - h * .5, w, h * .5).ball(X + 2, Y - 4, w + 3, 4).commit('gelee');
    P.begin().ball(X + 4, Y - h * .42, 4, 3.4).commit('gold', { edge: 1, bias: -.1 });   // ce qu'elle a avalé
    for (const d of [-12, -5]) { P.begin().ball(X + d, Y - h * .6, 2, 2.6).commit('ink'); P.dot(X + d - 1, Y - h * .6 - 1, 'fang', .99); }
    return { eye: [X - 12, Y - h * .6], mouth: [X - 12, Y - h * .3], nose: [X - 18, Y - h * .4], chest: [X, Y - h / 2] };
  }

  const B = { x: 0, y: 0, s: 1 }, clip = (n, fps, o, pose) => Object.assign({ n, fps, pose: (t) => Object.assign({}, B, pose(t)) }, o);
  ACTORS.gelee = {
    pen: [120, 80, 60, 70], light: [-.5, -.7, .55], rim: [1, -1], draw: gelee,        // tampon : largeur, hauteur, origine
    fight: { front: 22, hit: [16, 14], reach: 40, shadow: [52, 8, 2], chips: ['#69d9b3', '#17706e'] },
    clips: {
      repos: clip(12, 10, { loop: true }, (t) => ({ s: 1 + .06 * Math.sin(t * TAU) })),
      course: clip(12, 14, { loop: true }, (t) => ({ s: K(t, [[0, .8], [.25, 1.2, 'o'], [.7, 1.1], [1, .8, 'i']]), y: -10 * Math.sin(t * Math.PI) ** 2 })),
      attaque: clip(24, 30, { hit: .42, next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.3, 5, 'o'], [.42, -12, 'i2'], [1, 0]]), s: K(t, [[0, 1], [.3, .62, 'o'], [.42, 1.3, 'i2'], [.6, .8], [1, 1]]) })),
      touche: clip(8, 24, { next: 'repos' }, (t) => ({ x: K(t, [[0, 0], [.3, 5, 'o'], [1, 0]]), s: K(t, [[0, 1], [.3, .74, 'o'], [1, 1]]) })),
      mort: clip(14, 18, { hold: true }, (t) => ({ s: K(t, [[0, 1], [.2, 1.2, 'o'], [1, .24, 'i2']]) })),
    },
  };
});
```

`draw` renvoie des points nommés (`eye`, `mouth`, `nose`, `chest`) d'où partent souffle, larmes, éclats. S'il renvoie `light: [x, y, '#couleur', rayon, force]`, la créature éclaire la scène et porte un halo.

**Fiche `fight`** : `front` distance de l'origine à l'avant du corps ; `hit` point où l'on reçoit les coups `[recul, hauteur]` ; `reach` distance où s'arrête l'attaque ; `shadow` ombre au sol `[largeur, hauteur, décalage]` ; `chips` deux couleurs d'éclats ; `vole: 30` si la créature vole (hauteur de son ombre).

### Gestes d'un monstre

| Geste | Rôle | Durée |
|---|---|---|
| `repos` | boucle, il respire, il guette | 1 à 1,8 s |
| `course` | boucle, il arrive de la droite | 0,5 à 0,8 s |
| `attaque` | `hit` = impact, puis `next: 'repos'` | impact vers 0,30 s, total ≤ 0,8 s |
| `touche` | il encaisse, `next: 'repos'` | 0,3 à 0,4 s |
| `mort` | `hold: true`, finit au sol ou défait ; la scène le dissout ensuite | 0,7 à 0,9 s |
| `apparait` (facultatif) | sort du sol, de l'eau, d'un mur, puis `next: 'repos'` | ≤ 0,8 s |

Taille : 26 à 62 px de haut, 60 px de large au plus (ils viennent parfois à trois). Les deux monstres d'une même zone doivent s'opposer : un bas et un haut, un lourd et un vif, un chaud et un froid.

### Gestes d'un boss

Ses coups se parent : le joueur doit lire l'annonce, l'instant de l'impact et l'ouverture.

| Geste | Rôle | Durée |
|---|---|---|
| `marche` | boucle, il entre en scène | 1,2 à 1,8 s |
| `rugit` | son entrée, un cri, un défi ; `hit` = l'instant du cri ; `next: 'repos'` | 1,4 à 2,2 s |
| `repos` | boucle | 1,6 à 2,4 s |
| `attaque` | son coup ordinaire, rapide ; `hit` ; `next: 'repos'` | impact vers 0,35 s |
| `leve` | il annonce : bras, gueule ou masse levés, silhouette très différente du repos ; `next: 'tenu'` | 0,6 à 0,8 s |
| `tenu` | boucle courte, il tremble de force retenue | 0,4 s |
| `frappe` | part de `tenu`, `hit` très tôt (0,10 à 0,14 s après le début), `next: 'repos'` | ≤ 0,8 s |
| `frappe2` | le coup suivant d'une série : l'autre bras, le revers, la queue ; `hit` tôt aussi | ≤ 0,8 s |
| `touche` | à peine un sursaut, `next: 'repos'` | 0,3 s |
| `rompt` | sa garde cède : il titube, tombe à genoux ; `next: 'aterre'` | 0,6 s |
| `aterre` | boucle, il halète, sans défense, son point faible exposé | 1,2 s |
| `releve` | il se redresse, `next: 'repos'` | 0,5 s |
| `mort` | `hold: true`, une vraie chute, en deux temps | 1,4 à 2 s |

Taille : 95 à 160 px de haut. L'origine sera placée à 58 px du bord droit de l'écran ; `front` ≤ 62 ; ce qui dépasse à droite sort du cadre, et c'est tant mieux. Un boss a droit à un dessin deux fois plus fouillé qu'un monstre : on le regarde pendant une minute entière. `fight.cri: [x, y]` : d'où part son cri.

### Coût

Une image d'un monstre se dessine en 4 ms au plus, d'un boss en 9 ms au plus (l'aperçu l'affiche). Une trentaine d'images pour le plus long geste, `tenu` et `touche` en 6 à 10.

## 5. Un décor

Une zone = des humeurs (palettes), des peintres, un ordre.

```js
RIGMOD(function (root) {
  'use strict';
  const RIG = root.RIG, { Surf, rng, noise, fbm, clamp, tuft, DECOR } = RIG;
  const CALME = { ciel: ['#04121c', '#071e2c', '#0b2f40', '#124a58'], roc: ['#050d16', '#0a1a26', '#12303c', '#1f4a52', '#3c7a78'], sol: ['#0a1c28', '#143240', '#22505a', '#3f7f80'],
    light: [120, 230, 220], litter: ['#3c7a78', '#12303c'], dust: ['#1f4a52', '#3c7a78'], glow: '#7dffe0', shade: '#01060a', fog: '#4fb8b0', shaft: '#9ff5e6', air: ['gouttes', 'lucioles'] };
  const BOSS = Object.assign({}, CALME, { /* … */ });
  const pieces = {                                     // chaque peintre reçoit (palette, { W, H, moon }) et rend une surface
    ciel(M, { W, H }) { const s = new Surf(W, H, false); s.gradient(0, H, M.ciel); return s; },
    voute(M) { const s = new Surf(320, 90), r = rng(3); /* … */ return s; },         // la largeur du morceau se répète sans couture
    sol(M) { const s = new Surf(360, 46); /* … */ return s; },
    brume: (M) => DECOR.fogBand(M, 7),
    vig: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .72, 1), foot: (M, o) => DECOR.vignette(o.W, o.H, M.shade, .72, 2),   // obligatoires
  };
  const compose = (c, { W, H, M, moon }) => ({
    back: [{ c: c.ciel, still: true }, { c: c.voute, k: .2 }, { c: c.brume, k: .3, y: H - 74, v: 4 }, { c: c.sol, k: 1, y: H - 46 }], front: [], base: M.sol[0],
  });
  RIG.ZONES.galeries = { moods: { calme: CALME, boss: BOSS }, parts: pieces, compose, astre: (W, up, boss) => [W >> 1, 40 + up, 16] };
});
```

- **Couche** `{ c, k, x, y, v, still }` : pièce, vitesse de défilement (0 au loin, 1 au sol, plus de 1 devant), position, dérive en px/s, insensible aux secousses. Une couche peut aussi être une fonction `(scène, caméra, temps, dy)` : lampe qui vacille, reflets, éclairs, yeux dans le noir. Elle dessine avec `scène.ctx`, `scène.tile`, `RIG.glow(rayon, couleur, force)`, sans rien créer à chaque image.
- **Le sol est à `H − 20`** : c'est là que se posent les pieds. Du sol à `H − 90`, rester calme.
- **La hauteur varie beaucoup** : de 60 à 160 px pendant la chasse, de 200 à 300 px contre un boss. Tout s'ancre par le bas (`y: H − …`). Vers le haut, rien ne doit s'arrêter net : prolonger troncs, piliers et parois, ou les finir vraiment (frondaison, corniche). Vérifier à 110, 150, 236 et 300 px de haut, et à 170, 195 et 250 px de large.
- **Deux humeurs** : `calme` pour la chasse, `boss` pour son combat. Même lieu, autre lumière : le changement doit se voir en une seconde.
- **Ce que la scène lit dans la palette** : `light` [r, v, b] liseré des personnages, `glow` lucioles et poussières lumineuses, `litter` deux couleurs de débris emportés par le vent, `dust` deux couleurs de poussière sous les pas, `shade` bords assombris, `air` ce qui flotte (`feuilles`, `lucioles`, `poussiere`, `gouttes`, `bulles`, `cendres`, `braises`, `neige`, `etoiles`, `pluie`, `runes`).
- `astre(W, up, boss)` → `[x, y, rayon]` place la source de lumière principale selon la hauteur ; tous les peintres la reçoivent dans `moon`.
- Une zone entière se peint en 120 ms au plus.

## 6. L'équipement

**Armes** (`armes.js`). `RIG.ARMES.dessin(P, famille, t, T)` : familles `lame`, `masse`, `jumelles`, `lance` ; métal `t` de 0 à 9 ; `T` repère de la main, l'arme part vers +x. Un seul dessin pour la main, l'icône et le gros plan sur l'enclume (échelle 3) : les détails fins (gravures, gouttière, runes) peuvent n'apparaître qu'à grande échelle avec `P.echelle() > 1.8`. `RIG.ARMES.fiche(famille, t)` → `{ L, two, paire }` : longueur, distance de la seconde main le long du manche (0 : une main), et s'il y en a une dans chaque main.

**Armures** (`armures.js`). `casque`, `plastron`, `tassettes`, `epauliere`, `brassard`, `gantelet`, `jambiere`, `cape`, `etoffe`, `couvre` : signatures en tête de chaque fonction.

**Chaque métal a sa silhouette**, pas seulement sa couleur, et son nom (`DATA.noms`) dit laquelle :

| | 0 cuivre | 1 fer | 2 argent | 3 mithril | 4 obsidienne | 5 astralite | 6 sélénite | 7 vermeil | 8 givre-noir | 9 aurore |
|---|---|---|---|---|---|---|---|---|---|---|
| lame | dague | épée | sabre | lame | faux | espadon | dague | épée | sabre | lame |
| masse | maillet | marteau | masse | bec-de-corbin | fléau | pilon | maillet | marteau | masse | bec-de-corbin |
| jumelles | couteaux | dagues | stylets | serpes | griffes | ailes | couteaux | dagues | stylets | serpes |
| lance | épieu | lance | pertuisane | trident | hallebarde | dard | épieu | lance | pertuisane | trident |
| armure | tunique | cotte | plastron | cuirasse | harnois | égide | tunique | cotte | plastron | cuirasse |
| casque | calotte | heaume | salade | bassinet | masque | couronne | calotte | heaume | salade | bassinet |
| anneau | anneau | bague | chevalière | sceau | jonc | orbe | anneau | bague | chevalière | sceau |

Les quatre derniers viennent du Puits. Ils reprennent un nom de débutant, mais ce sont les plus belles pièces du jeu : même idée, poussée à l'extrême.

**Icônes** : `RIG.ITEMS.item(genre, t, taille)` avec `lame`, `masse`, `jumelles`, `lance`, `armure`, `casque`, `anneau`. L'éclat de la qualité (Rare à Mythique) est ajouté par la scène et l'interface, pas par le dessin.

## 7. Les gens

`ACTORS.humain`, tenue `{ id, allure, famille, arme, armure, casque, k }` ; −1 = rien ; `k` grossit (2 pour l'écran Héros). `allure` vient de `DATA.allures` ou d'un rival et suffit à dessiner n'importe qui :

- `corps` : `mince`, `normal`, `fort`, `nain` ; `peau` 0 à 3 ; `age` : `jeune`, `vieux` ; `spectre` : translucide et bleuté (Orvane).
- `coiffure` : `epi`, `plaque`, `boucles`, `court`, `rase`, `chignon`, `long`, `capuche`, `queue`, `crete`, `tresse`, `voile` ; `teinte` : `noir`, `chatain`, `roux`, `blond`, `argent`, `blanc`, `bleu`, `vert`, `rose` ; `barbe` : `courte`, `longue`, `moustache`.
- `tenue` : `forgeron`, `noble`, `garde`, `bure`, `cuir`, `robe`, `cape`, `haillons` ; `couleur` : `rouge`, `bleu`, `noir`, `or`, `violet`, `vert`, `rose`.
- `accessoire` : `echarpe`, `chapeau`, `lunettes`, `cape`, `collier`, `bandeau`, `livre`.

Sans armure forgée, chacun porte ses propres habits. Avec, le métal vient par-dessus, sa couleur reste visible (écharpe, cape, jupe, manches).

**La pose** (ce que rend `pose(t, tenue)` d'un geste, ce que lit `humain`) : `x`, `y` déplacement du bassin ; `lean` inclinaison du torse, `twist` rotation des épaules (−1 à 1), `head: [dx, dy]`, `tilt` ; `fR`, `fL` pieds `[x, y, angle]` ; `hR`, `hL` mains `[x, y]` ; `wa` angle de l'arme (0 = vers l'avant, −1,57 = vers le haut), `wb` angle de la seconde (jumelles) ; `bR`, `bL` sens des coudes ; `fa` angle de la main libre ; `sway` balancement des pans, `wind` souffle dans les cheveux, `scarf: { ang, bend, amp, ph, len, k }` ; `eye` : `open`, `angry`, `blink`, `hurt`, `closed`, `happy`, `wide`, `sad` ; `mouth` : rien, `yell`, `grin`, `sad`, `talk` ; `behind` le bras de l'arme passe derrière la tête, `farFront` l'autre bras passe devant ; `tool(P, T, p)` et `farTool(P, T, p)` un outil à la place de l'arme, `noHammer` sans marteau à la ceinture.

**Gestes** : `repos`, `course`, `marche`, `coup1`, `coup2`, `coup3`, `technique`, `touche`, `garde`, `parade`, `joie`, `genou`, `role`, `forge`, `fier`, `pioche`, `parle`, `assis`. Les coups dépendent de la famille d'arme (l'arme décide de la prise et de l'élan) ; `hit` toujours ≤ 0,30 s après le début pour les coups. `technique` : le grand coup de la famille (la lame balaie, la masse fend le sol, les jumelles tournoient, la lance traverse).

## 8. Les scènes

Côté page. `Vue.creer(parent, { reduit })` rend la vue ; l'interface appelle `vue.etat(s)`, `vue.scene(nom, params)`, `vue.hauteur(px)`, `vue.evenements(liste)`, `vue.image(dt)`, `vue.toucher(x, y)`.

```js
(function (root) {
  'use strict';
  const RIG = root.RIG, { Scene, Acteur, SCENES } = RIG;
  SCENES.mine = class extends Scene {
    entrer() {}                 // la scène commence : this.s (la partie, en lecture seule), this.p (ce que l'interface partage), this.params
    get pret() { return true; } // faux tant que le décor n'est pas peint : la vue montre trois braises
    taille() {}                 // la toile a changé de taille : this.W, this.H
    evenement(e) {}             // un événement du moteur (docs/CONTRATS.md, section 5)
    avancer(dt, reel) {}        // dt déjà ralenti ou arrêté par les effets ; reel : le vrai temps
    dessiner() {}               // this.st : la toile ; this.st.ctx, this.st.px (couche des personnages), clear(), flush()
    toucher(x, y) { return null; } // ce qu'il y a sous le doigt : 'visite', 'cuivre', 'etabli:0', …
    sortir() {}
  };
})(window);
```

`Scene` fournit `secouer(force)`, `arret(s)` (arrêt sur image), `ralenti(s)`, `eclair(force, couleur)`, `lueur(x, y, couleur, force, rayon, durée)`, `halos()`, `this.fx` (particules, chiffres, butin), `this.calme` (le joueur veut moins de mouvement : pas de secousse ni d'éclair).

`Acteur(kind, x, y, tenue)` : `play(geste, { speed, hit, fin, reach })`, `coup(geste, dans)` (l'impact tombera dans `dans` secondes), `update(dt)`, `dessine(px, W, H, options)`, `point('chest')`, `prepare([gestes])`. `RIG.monde(W, H, zone, humeur, cb)` monte un décor. `RIG.tenueIlan(s)`, `RIG.tenueAmi(s, id)`, `RIG.tenue(id, {…})` habillent les gens.

**Une scène ne décide de rien** : elle montre l'état et les événements. Elle ne dessine pas de texte (l'interface s'en charge), sauf les chiffres de dégâts et les mots courts de l'action (PARÉ, PARFAIT, FEINTE, BRISÉ). Budget : 4 ms par image sur un ordinateur, sans créer d'objets inutiles.

**Effets** (`this.fx`, voir `effets.js`) : `sparks(x, y, n, couleurs, { a, spread, v0, v1, g })`, `dust(x, y, n, couleurs, { w, s, r })`, `ember(x, y)`, `leaf(x, y)`, `star(x, y, rayon, couleurs)` éclat d'impact, `ring(x, y, rayon, couleurs)` onde, `num(x, y, texte, genre)` chiffre qui saute (`hit`, `crit`, `hurt`, `heal`, `gold`), `mot(x, y, texte, genre, corps)` mot court en grosses lettres (`parfait`, `bien`, `rate`, `systeme` ; corps 14 ou 28), `loot(x, y, sprite, { to, delay, floor, got })`. Puis, dans `dessiner` : `fx.draw(px, W, H, dx, dy)`, `fx.trail(…)`, `fx.stars(…)`, `fx.numbers(…)`.

### Ce que montre chaque scène

`this.p` est `vue.partage` : l'interface y dépose ce que la partie ne dit pas. Tout champ peut manquer : la scène doit alors se débrouiller avec la partie seule.

| Scène | Ce qu'on voit | Ce qu'elle lit | `toucher` rend |
|---|---|---|---|
| `aventure` | la chasse, le boss, le duel : un seul lieu, une seule scène | `s._c`, `s.equipe`, événements de combat | `ennemi:<i>` |
| `forge` | l'atelier d'Ilan, qui s'ouvre et s'enrichit | `s.dette`, `s.etablis`, `s.visite.file`, `s.commandes`, `s.ardents`, `s.batiments`, `s.classe`, `s.guigne`, `p.heure` (0 à 24) | `visite`, `gaspard`, `suie`, `commande:<client>`, `auto` (le marteau-pilon), `etabli:<i>`, `foyer`, `enclume`, `ilan`, `orvane`, `scelle:<etabli, comptoir ou atelier>` |
| `frappe` | gros plan sur l'enclume | `s.enclume`, `p.frappe`, événements `forge:*` | — |
| `recit` | un lieu et les gens qui parlent, comme au théâtre | `params.fond`, `p.recit = { id, ligne, gens:[…], parle, hum }` | — |
| `mine` | la paroi, les filons, les mineurs | `s.mineurs`, `s.chasse.zoneMax`, `p.mine = { metal, filon }` (`filon` : un filon d'or attend) | `filon:<t>`, `or` |
| `heros` | Ilan en grand (k = 2), son équipement | `s.porte`, `p.heros = { essai: Objet }` (pièce à essayer sur lui) | `arme`, `armure`, `casque`, `anneau`, `ilan` |
| `cite` | la ville en un long panorama, la caméra va au bon endroit | `s.batiments`, `s.clients`, `s.equipe`, `s.expeditions`, `s.rang`, `p.cite = { section }` parmi `comptoir`, `compagnie`, `classement`, `chantiers` | `client:<id>`, `ami:<id>`, `rival`, `batiment:<id>` |

Fonds de `recit` : `forge`, `forge-nuit`, `route`, `taniere`, `cite`, `comptoir`, `galeries`, `ruines`, `forteresse`, `nid`, `noir`.

**`p.frappe`** : `{ t, coups: [{ a, vole, x, note }] }` à la forge : le marteau tombe seul. `t` : millisecondes depuis le début ; `a` : instant de l'impact ; `vole` : durée de la descente ; `x` : endroit de la pièce, de 0 à 1 ; `note` : `null` tant que le coup n'est pas tombé. L'Éveil, lui, attend la main du joueur : `anneaux`, de la même forme, dessinés en cercles qui se referment.

**Les parades** se lisent dans `s._c.boss.charge.temps` (`{ a, genre, note }`, `a` sur l'horloge du combat, à comparer à `Jeu.combat.instant(s)`) et les fêlures de la rupture dans `s._c.boss.lames` (`{ a, x, y, note }`).

**Temps du combat** (moteur, à suivre au plus près) : pas de 0,05 s. Phases `marche` (1,1 s avant chaque vague), `combat`, `butin` (0,45 s), `repli` (1,8 s), `entree` (2,4 s, boss et duel), `fini` (victoire contre un boss 2,6 s, duel 1,6 s, défaite 2 s). `elan` annonce un coup `dans` secondes avant l'impact (0,24 s pour Ilan, 0,3 s pour les ennemis) : `acteur.coup(geste, e.dans)`. `touche` et `blesse` tombent à l'instant de l'impact.

### Icônes et visages dans l'interface

```js
Icones.img('minerai-2', 32)            // → '<img class="ico" …>' ; taille en px d'écran, paire : 16, 24, 32, 48, 64, 96
Icones.objet(objet, 48)                // l'icône d'une pièce, avec l'éclat de sa qualité et sa rune
Portraits.img('maera', 'sourire', 192) // buste (192) ou visage (64, 48) ; humeurs : neutre, sourire, colere, triste, surprise, inquiet, fier
```

Le dessin est cuit à la demande puis gardé ; l'image apparaît d'elle-même quand elle est prête. Le même appel rend toujours le même texte HTML une fois l'image prête, pour que l'interface ne se redessine pas pour rien.

Identifiants d'icônes : `<famille>-<t>`, `armure-<t>`, `casque-<t>`, `anneau-<t>` ; `minerai-<t>`, `lingot-<t>`, `ardent-<t>` ; `composant-<z>`, `noyau-<z>` (z de 0 à 6, 6 = le Puits) ; `or`, `eclats`, `braises`, `xp`, `renom`, `puissance` ; `rune-<id>` (`DATA.runes`), `don-<id>` (`DATA.dons`) ; `atk`, `def`, `pv`, `crit`, `vitesse`, `parade`, `ferveur`, `garde` ; `flamme`, `ardents`, `guigne`, `coupdusort`, `catalyseur`, `marteau`, `trempe`, `protege`, `serie`, `oeuvre` ; `nav-mine`, `nav-aventure`, `nav-forge`, `nav-heros`, `nav-cite` ; `bat-<id>` (`DATA.batiments`), `role-<id>` (`DATA.clients[…].role`), `zone-<id>`, `boss-<id>` ; `gemme-<q>` (0 à 5), `gemme-vide` ; `coche`, `croix`, `hausse`, `baisse`, `fermer`, `reglages`, `cadenas`, `verrou`, `etoile`, `etoile-vide`, `coeur`, `coeur-vide`, `info`, `gauche`, `droite`, `parchemin`, `canal`, `sac`, `livre`, `sablier`, `neuf`, `crane`, `sceau`, `son`, `musique`, `vibration`, `tri`, `vendre`, `fondre`, `renforcer`, `refondre`, `regraver`, `renommer`, `annuler`, `commande`, `expedition`, `duel`, `porter`.

### Qui passe en premier

Tout dessin est demandé par `RIG.ask(tâche, arguments, suite)`, jamais fait pendant une image.

- **Le lieu que l'on regarde d'abord.** Chaque demande retient le lieu pour lequel elle est faite. `RIG.focaliser(lieu)`, appelé par la vue à chaque changement, renvoie en arrière-plan ce que les autres lieux attendaient encore et ramène devant ce que celui-ci attendait déjà.
- **Les lieux voisins ensuite.** Au repos, `vue.prechauffer(lieu, paramètres, hauteur)` fait demander ses dessins à une scène fantôme ; ils ne passent que si rien d'autre n'attend. Un `entrer()` ne doit donc rien changer hors de la scène.
- **Les petites images restent.** `memoire.js` garde icônes et petits visages d'un lancement à l'autre, tant que le numéro de version de la page ne change pas. La sauvegarde a toujours la priorité sur elles.
- **Sans travailleur** (page isolée), les mêmes tâches passent entre deux images, 30 ms à la fois tant que la scène n'est pas prête.

Une image destinée à une feuille de style passe par `KIT.css(canevas)`, jamais par `url(…)` à la main : Safari lisse les textures répétées et les cadres malgré `pixelated`, et `KIT.css` lui donne une image déjà agrandie.

## 9. Voir ce qu'on fait

Sans navigateur, en moins d'une seconde :

```bash
node outils/apercu.js geste sortie.png loup repos,attaque,mort 4 2 8
node outils/apercu.js geste sortie.png humain coup1 4 2 8 ilan:masse:3:3:-1
node outils/apercu.js poses sortie.png ilan:lame:2:2:2,maera:lame:1:1:-1,loup repos .5 4
node outils/apercu.js zone sortie.png bois boss 195 236 0 3 ilan:lame:2:2:2@44,balafre:leve:.9@137
node outils/apercu.js icones sortie.png 4 32
node outils/apercu.js                       # le mode d'emploi complet
```

Dans un vrai navigateur, avec le vrai moteur, à des instants exacts (les parties d'essai sont dans `outils/parties.js`) :

```bash
node outils/capture.js "scene=aventure&partie=zone2&zone=1&etape=3&h=260" sortie.png 0.5,1.3,2.2,2.4 390 2 4
node outils/capture.js "scene=aventure&partie=classe&zone=1&boss=1&auto=1&h=470" sortie.png boss:debut,1.2,boss:combat,charge,charge+0.6,parade,rupture+0.8
```

**La méthode** : dessiner, produire l'aperçu, l'ouvrir et le regarder vraiment, noter ce qui cloche, corriger, recommencer. Trois tours au moins par créature. Se demander à chaque tour : est-ce que je reconnais la chose en une demi-seconde ? qu'est-ce qui est mou, symétrique, vide, bouillie ? où va l'œil ? le geste a-t-il du poids ? Regarder aussi le dessin **dans son décor**, à côté d'Ilan, à sa vraie taille (zoom 2).

## 10. Compléments, relevés par ceux qui ont dessiné

- **Gestes** : `RIG.clipOf(kind, nom, tenue)` : passer la tenue, sinon on obtient la version lame. Un geste peut porter `hits` (tous ses instants d'impact), `path` (le déplacement du corps), `vol` (le moment où il ne touche plus terre), `vitesse` (défilement sans glissement des pieds : 24 px/s pour `marche`, 105 pour `course`), `outil`, `assise`. `bladeAt(nom, t, tenue, 1)` : la seconde lame des jumelles. Gestes en plus : `contemple`, `regard` (`heros-dessin.js`), `lit`.
- **Gens** : pour n'afficher qu'une tête, appeler `RIG.HUMAIN.nuque(…)` avant `head(…)`. Un passant : `RIG.HUMAIN.passant(graine)`, avec un identifiant propre à chaque graine.
- **Frappe** : `vue.courante.abreger()` termine l'animation en cours et rend vrai s'il y en avait une ; `vue.courante.occupe` ; `RIG.SCENES.frappe.prechauffer(W, H, genre, t)` prépare la pièce avant d'entrer (`genre` : famille d'arme, ou `armure`, `casque`, `anneau`). Paramètres de scène : `{ mode: 'noir' }` pour l'Éveil (cinq anneaux).
- **Le cercle du renfort** (`autel.js`, `window.Autel`) : `Autel.sur(el)` pose une petite scène animée dans un élément (elle s'arrête quand il quitte la page) ; `.montrer(o)`, `.monter(secondes)`, `.dire({ reussi, avant, plus, protege, brise })`. Couleurs par palier : `RIG.LUEURS` (`effets.js`).
- **Mine** : appeler `vue.toucher(x, y)` avant `J.mine.piocher`, la scène retient le point d'impact. `partage.mine.filon` repasse à faux dès que le filon doré est pris.
- **Héros** : `vue.courante.reperes()` rend la place de chaque pièce en pixels de scène (à multiplier par `vue.st.u` ; objet réutilisé, copier les valeurs).
- **Visages** : `Portraits.prepare(ids, humeurs, taille)` avant une scène ; `Portraits.vivant(el, id, humeur)` : un buste qui respire et parle tant que l'élément porte `data-parle` ; taille par la variable CSS `--portrait` ; un rival se donne entier : `{ id, allure }` ; à droite de l'écran, retourner le buste (`transform: scaleX(-1)`).
- **Décors** : outils communs de `RIG.DECOR` : `plus`, `taille`, `poutre`, `motif`, `plein`, `cale`. Le Puits a une humeur par métal : `calme` et `boss`, puis `calme7`, `boss7`, `calme8`, `boss8`, `calme9`, `boss9`.
- **Boss** : la Mère-des-Ombres a besoin de 95 à 100 px entre Ilan et elle ; le Colosse lève son enclume à 205 px du sol ; à la mort du Capitaine, attendre une demi-seconde de plus avant de le dissoudre (la lanterne se rallume). « Engloutir », de la grande gelée, recouvre Ilan : le boss passe alors devant lui.
