# La guilde à l'écran

À lire avec `docs/GUILDE.md` (règles et API), `docs/CONTRATS.md` § 9 (interface), `docs/ECRANS.md` (la coque, le ton, les formats). Tout est au pouce, en portrait, de 360 × 560 à 430 × 932. Le kit (`src/ui/kit.js`, `styles/kit.css`) fournit cadres, boutons, jauges, feuilles : **ne pas inventer un second style**.

## 1. Fichiers

| Fichier | Rôle | Préfixe CSS |
|---|---|---|
| `src/ui/ecran-guilde.js`, `styles/guilde.css` | l'onglet : fondation, Salle, Membres, Registre ; feuilles `membre`, `membre-piece`, `registre` ; l'arrivée d'une recrue ; l'intégration dans la coque | `gu-` |
| `src/ui/ecran-appel.js`, `styles/appel.css`, `src/gfx/scene-appel.js` | la section Appel, le mode `appel` (le rituel), les cartes, les feuilles `appel-heros` et `appel-regles` | `ap-` |
| `src/ui/ecran-quetes.js`, `styles/quetes.css` | la section Quêtes (visible dès que l'Appel est ouvert), la feuille `quete` { id } en trois actes, les avis. Le duel se joue dans `mode-combat.js` (`UI.defierLegende(id, el)`) | `qu-` |
| `src/ui/ecran-missions.js`, `styles/missions.css` | la section Expéditions, les modes `mission` et `rapport`, le siège, le Fléau | `ms-` |
| `src/ui/ecran-ombres.js`, `styles/ombres.css` | les ombres : la carte « Relever » sur la scène de l'Aventure, la plaque (Aventure et Salle), la feuille `ombres` | `om-` |
| `src/ui/ecran-noms.js`, `styles/noms.css` | les noms : feuilles `nom` (un personnage) et `noms` (la liste, depuis les réglages) | `no-` |
| `src/gfx/vignettes.js` (fait) | `Recrues.img(id, taille, o)`, `Recrues.vivant(el, id, o)` | |

`ecran-guilde.js` déclare `UI.ecran('guilde', …)`. Pour la section `expeditions`, il délègue tout à `UI.missions` : `{ scene(s), rendre(s), quai(s), sur(s), actions, evenement(e, s), entrer(s, o), toucher(id, ev, s) }`, fourni par `ecran-missions.js`.

### Morceaux communs (dans `ecran-guilde.js`, posés sur `UI`)
- `UI.recrue(id, px, o)` : une case de recrue : fond et liseré à la couleur de sa rareté (`UI.ton(r)` : 0 à 4, et 6 pour un Divin), image `Recrues.img`, et selon `o` : `niv` (niveau en bas à gauche), `et` (étoiles), `etat` (petite icône : `route`, `repos`, `duo` avec Ilan), `mieux` (flèche verte), `envie` (bulle), `ombre` (silhouette), `act`, `d`, `choisi`, `nom` (sous la case). Cible d'au moins 44 px. Dans les grilles : `{ s, arme: px >= 80 }`.
- `UI.nomRecrue(id)`, `UI.roleRecrue(id, px)` (icône `role-<role>`), `UI.traits(s, id)`.
- `UI.arrivee(id, via)` → promesse : la grande entrée (§ 6).
- `UI.animer(id, s, { geste })` : fait vivre la recrue dans l'élément `.gu-vivant[data-fige][data-id]` de la feuille ouverte.

## 2. Avant la fondation

La scène montre la grange vide et l'enclume noire. Dans le panneau :
- une phrase, puis le **nom** : champ de 24 signes et un dé (`DATA.guilde.noms`), déjà rempli par une proposition ;
- le **blason** en grand (96 px, `Icones.blason`), avec dessous quatre rangées courtes : forme ‹ ›, motif ‹ ›, et deux rangées de dix pastilles de couleur ; un dé mélange tout ;
- quai : `GRAVER LE NOM` (appui d'une seconde, la braise traverse le bouton). Alors le marteau frappe trois fois, le nom s'allume lettre à lettre sur l'enclume, la porte s'ouvre et les deux premiers candidats entrent.

## 3. Section Salle

Scène `guilde`, `part` 0.38 (0.34 sous 700 px de haut). Au-dessous, dans l'ordre :
1. **À la porte**. Le candidat choisi (le premier d'office) sur un parchemin : son image en grand (120 px, sans fond), son nom, son titre, sa rareté, ce qu'il dit, entre guillemets ; une ligne de trois signes : rôle, arme préférée, trait (nom et effet). Puis ce qu'il demande : l'icône du plan ou de la matière, « une masse de fer, Rare ou mieux », et la pièce du sac qui partirait (la moins précieuse qui convient ; « changer » si plusieurs, comme au Comptoir). Un seul bouton : `Recruter`, sinon l'étape qui manque : `Forger pour lui`, `Miner`, `Chasser`. Une petite croix : éconduire (il reviendra ; on le dit). Au-dessus du parchemin, les autres candidats en cases de 48 px ; en toucher un le choisit. Un candidat de voie spéciale porte un sceau « il est venu pour toi ».
   Personne : « La porte est ouverte. Personne. Prochain visiteur dans 1 h 12 », avec une jauge.
2. **Envies** : les membres qui rêvent d'une pièce : case, « rêve d'une lance d'argent Épique », bouton `Offrir` (pièce disponible) ou `Forger`.
3. **La guilde** : blason, nom (crayon pour changer), niveau et jauge, ce qu'apporte le niveau suivant en une ligne, nombre de membres.
Quai : la chose la plus utile : `Recruter <nom>` si on peut, sinon `Lire le rapport`, sinon `Envoyer une équipe`, sinon rien.
Toucher un membre de la scène : il réagit, une bulle montre une phrase (`dit`, ou une phrase courte selon son état), et un second toucher ouvre sa fiche. Les objets touchés appellent `J.guilde.geste(s, nom)`.

## 4. Section Membres

Même scène ; un membre choisi est suivi par la caméra (`UI.partage.guilde.choisi`).
- Une ligne de filtres en pastilles : Tous, Libres, À équiper (nombre), Envies (nombre), puis les six rôles ; une bascule de tri : Force, Niveau, Rareté, Récents ; au-delà de 30 membres, un champ de recherche.
- Grille de 4 cases par ligne (3 sous 340 px de panneau), 24 par page, `‹ 2 / 7 ›` en bas. Sous chaque case : la force.
- Quai : `Tout équiper au mieux` avec le nombre de pièces qui trouveraient preneur ; éteint s'il n'y en a pas. Après coup, les membres changés s'allument l'un après l'autre et une ligne dit le gain total.

### La fiche (feuille `membre` { id })
- En haut, le personnage vivant (`Recrues.vivant`, 200 px de haut) devant un fond à la couleur de sa rareté, son nom, son titre, sa rareté, ses étoiles ; flèches gauche et droite pour passer au membre suivant de la liste. Le toucher le fait réagir (joie, parle, coup) ; sa phrase en dessous.
- Niveau et jauge d'expérience, **force** en gros chiffres (elle roule quand elle change), rôle, son coin.
- Ses places (2 à 4 cases) : la pièce, ou un creux ; flèche verte s'il y a mieux dans le sac ; « endormie » si son métal dépasse ce qu'il peut utiliser. Toucher une place ouvre `membre-piece`.
- Traits : icône du trait ou puce, nom, effet.
- Envie : « rêve d'une lance d'argent Épique », bouton ; ou « encore 2 expéditions avant sa prochaine envie » avec trois points.
- « Avec nous depuis 12 jours · 31 expéditions ».
- Pied : `Équiper au mieux` (principal) et `Se battre avec Ilan` (bascule ; dit qui il remplacerait si l'équipe est pleine).
### Le choix d'une pièce (feuille `membre-piece` { id, i })
La pièce portée, puis les pièces du sac, meilleures d'abord, chacune avec l'écart de force en vert ou rouge ; `Retirer` ; `Forger pour lui` (la Forge s'ouvre, plan choisi).

## 5. Section Registre

- En tête : « 87 / 412 », une jauge avec les paliers (25, 50, 100, 200, 300, tous) et la récompense du prochain.
- Un groupe par ligne : nom, `12 / 34`, jauge, et ce que donne la moitié et le groupe complet. Un seul groupe ouvert à la fois : grille de 5 cases. Membre : en couleurs. Déjà vu : silhouette et nom. Énigme : silhouette et « ? » doré. Inconnu : silhouette grise.
- **Les héros** ouvrent la liste, les Grecs d'abord ; les cases des autres sont rangées par mythologie, avec son nom au-dessus. « Mythologie grecque » (`UI.mythe(id)`) s'affiche aussi à la porte, à l'arrivée, sur la fiche et sur l'énigme : c'est un premier indice. On peut chercher un membre par sa mythologie.
- Toucher une énigme ouvre la feuille `registre` { id } : la silhouette en grand, l'énigme en belles lettres, puis `Demander un indice` (prix en éclats) ; ensuite les conditions en clair avec leur avancement (`3 / 10` et jauge), cochées quand elles sont vraies. Toucher un membre ouvre sa fiche.

### Section Appel (`UI.appel`)

- Scène : l'enclume en feu devant un temple (Grèce, dieux, Ombres) ou un port à l'aube (monde), un héros à l'honneur au milieu, son nom dessous. Panneau : les quatre bannières, les visages à l'honneur (un toucher ouvre la fiche ou l'énigme), les trois garanties en clair, oboles et lauriers, puis « Les chances, et comment gagner des oboles ». Quai : `Un appel`, `Dix appels`.
- Un tirage : le feu prend la couleur de la plus belle rareté, puis dix cartes se retournent une à une ; un héros a droit à son grand moment. Un toucher abrège, `Tout retourner` montre tout, Échap ferme. En mode calme, le bilan vient tout de suite.
- **Ne rien dire avant les cartes** : le panneau reste figé et les avis attendent pendant un tirage.

## 6. L'arrivée (`UI.arrivee`)

Le petit bonheur du système : elle doit donner envie d'en avoir une autre. Plein écran sombre, deux coups frappés à une porte ; la porte s'ouvre sur une lumière à la couleur de la rareté ; la silhouette avance ; éclat : le personnage apparaît en couleurs, en grand, et prend la pose (`joie`) ; bandeau de rareté, nom, titre, sa phrase ; puis son nom se grave (une ligne lumineuse) et « 13e nom sur l'enclume noire ». 1,6 s pour un Commun, 3 s et une fenêtre SYSTÈME pour un Unique ou un Légendaire. Un toucher abrège. Bouton : `Bienvenue` ; second bouton si une pièce du sac lui irait : `L'équiper`.
Autres grands moments, avec les outils existants (`UI.systeme`, `UI.moment`) : niveau de guilde (ce qui s'ouvre), étoile gagnée (son `merci`), groupe à moitié ou complet, palier du Registre, siège gagné, Titan abattu. Jamais deux à la fois ; en cas d'afflux, les petits se résument en une ligne (`UI.avis`).

## 7. Section Expéditions

Scène `voyage` : l'équipe partie la plus ancienne (ou celle que l'on touche), dans sa zone ; sinon le chemin vide. Dessous, dans l'ordre :
1. **Rapports** : une carte dorée par équipe rentrée : les visages, le nom de la mission, `Lire`.
2. **En route** (`2 / 4`) : nom, visages de 32 px, jauge, temps restant, icône du type. Toucher : la scène montre cette équipe ; `Rappeler` dans le détail.
3. **Le tableau** : la mission du jour (cadre à part, « gains doublés », temps restant), puis les autres. Une carte : icône du type sur fond de la zone, nom, durée, difficulté (1 à 4 flammes), places, rôles demandés, gains estimés en deux ou trois icônes, et la chance de l'équipe conseillée (`~74 %`, mot et couleur). Toucher prépare la mission. En bas : « Nouveau tableau dans 2 h 10 », `Renouveler` (éclats).
4. **Le siège** de la zone la plus avancée possible, et **le Titan** : son portrait, sa vie, les jours restants, `Assaut`.
Quai : `Lire le rapport` ; sinon `Envoyer l'équipe conseillée` sur la mission choisie, ou la plus sensée ; éteint avec la raison (« Tout le monde est en route »).

### Mode `mission` (préparer)
La scène `voyage` en `depart` : l'équipe se met en rang à mesure qu'on la choisit. Dessous : nom, lieu, durée ; les places (cases pleines ou creuses) ; les rôles demandés avec une coche ; la **chance** en gros, sa jauge et son mot (`Folie` < 35 %, `Risqué` < 60 %, `Jouable` < 85 %, `Sûr`), les bonus en petites lignes (« Chez lui : Gustave +20 % ») ; les gains attendus ; puis les membres libres, meilleurs pour cette mission d'abord, en cases de 64 px qu'un toucher ajoute ou retire. Quai : `Partir` et, à côté, `Équipe conseillée`.
### Mode `rapport`
La scène `voyage` en `retour`. Un parchemin : le titre, le **journal** qui s'écrit ligne à ligne (0,9 s chacune ; un toucher montre tout), puis le tampon (`RÉUSSI`, `GRANDE RÉUSSITE`, `RATÉ`), les gains qui tombent un à un, l'expérience de chacun (jauges, « niveau 7 ! »), une trouvaille, puis la rencontre : une silhouette, puis `UI.arrivee`. Quai : `Repartir` (même équipe, même mission, chance affichée) et `Continuer`. S'il reste des rapports : `Suivant`.
### Le Fléau (mode `mission` avec { titan: 1 })
Portrait géant, vie et paliers, faiblesse, combien de temps il reste, qui peut encore attaquer aujourd'hui, dégâts estimés.

## 8. Ailleurs

- **Onglet** : sixième, `nav-guilde`, entre Héros et Cité ; pastille : rapports + candidat que l'on peut recruter tout de suite.
- **Cité** : la section Compagnie disparaît dès que la guilde est ouverte. **Aventure** : l'équipe y montre n'importe quel membre (`Recrues.img`), toucher ouvre un choix rapide des dix plus forts.
- **Fiche d'une pièce** (`feuilles.js`) : une ligne « Donner à… » ouvre les trois membres à qui elle irait le mieux, avec l'écart de force ; le vécu (« vécu : 12 % ») ; dans le **bilan de la frappe**, si personne n'en a l'usage (pas mieux pour Ilan, pas de commande), le bouton principal devient `Donner à Gustave (+120)`.
- **Le retour** (absence) : équipes rentrées, candidats à la porte.
- **Fil rouge**, **canal**, **sons** (`src/ui/sons.js`) : chaque événement de la guilde a le sien, pris dans les sons existants.
- **Réglages** : rien de plus.
