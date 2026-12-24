# Les écrans

Ce document décrit ce que le joueur voit et fait. Les noms de fonctions sont ceux de `docs/CONTRATS.md`. Le style vient du kit d'interface (`src/ui/kit.js`, `styles/kit.css`).

## 0. D'abord l'ordinateur

Le jeu se joue d'abord sur **PC** ; le téléphone garde la mise en page en colonne décrite plus bas.

Grand écran = au moins 900 × 480 (`UI.large()`, classe `j-large` sur `.j-app`, styles à la fin de `styles/jeu.css`) :

- barre du haut sur toute la largeur ; les **lieux** en colonne à gauche (104 px, numérotés 1 à 6) ; la **scène** au milieu, sur toute la hauteur ; à droite une **colonne** (`--col`, 420 à 620 px) avec sections, panneau et quai ;
- un pixel de scène vaut 2 px sur téléphone et plus sur grand écran (`Stage.mesure`, `st.u`) : la scène montre toujours 150 à 240 pixels de large. Tout calcul de position passe par `UI.vue.st.u` et la largeur de `.k-scene`, jamais par « × 2 » ni par la largeur de l'app ;
- modes : commandes dans la colonne, scène sur tout le reste ; un mode sans commandes (`j-plein`) prend tout l'écran ; un récit met les paroles sous l'image ;
- une feuille s'ouvre sur la colonne de droite, une fenêtre au milieu.

**Clavier** : 1 à 6 les lieux, ← → les sections, Espace le bouton chaud (et la frappe, la parade), T la technique en combat, Échap ferme la feuille. **Souris** : un bouton sans texte dit son nom au survol, et les consignes parlent de clic et d'Espace (`parler` dans `src/ui/outils.js`).

Vérifier chaque écran en 1366×700, 1920×950 et 390×664 (`tests/test-page.js` le fait).

## 1. La coque

```
┌────────────────────────────────┐
│ barre du haut             48 px│  niveau + expérience · or · éclats · réglages
├────────────────────────────────┤
│                                │
│ SCÈNE ANIMÉE     31 % de haut  │  toujours vivante, une par lieu ; monte à 60 % pour une frappe ou un boss
│  (enseigne du lieu, canal)     │
├────────────────────────────────┤
│ fil rouge                 44 px│  « Forge une épée de fer › »
├────────────────────────────────┤
│ sections du lieu (si > 1)      │
│ PANNEAU qui défile             │
│ …                              │
├────────────────────────────────┤
│ quai : l'action principale     │  toujours visible, dans la zone du pouce
├────────────────────────────────┤
│ onglets              64 px     │  Mine · Aventure · FORGE · Héros · Cité
└────────────────────────────────┘
```

- **Formats** : de 360 × 560 à 430 × 932, sans aucun défilement horizontal. Sous 620 px de haut, la scène descend à 120 px. Sur grand écran, le jeu tient dans une colonne de 430 px au centre, sur un fond de bois sombre.
- **Une nouveauté à la fois** : un onglet ou une section fermée n'est pas affichée du tout (`J.acces(s)`). Au tout début, il n'y a même pas de barre d'onglets. Quand un lieu s'ouvre, son onglet arrive avec un petit rebond et une pastille « nouveau ».
- **Pastilles** (`J.pastilles(s)`) : dorées, avec un nombre, seulement pour ce qui se termine en deux gestes. Jamais pour « tu as assez d'or ».
- **Fil rouge** (`J.guide(s)`) : une seule ligne, la chose la plus utile maintenant. La toucher mène au bon endroit et prépare tout (plan choisi, objet ouvert, commande visible). Il propose, il n'agit jamais à la place du joueur. D'abord ce qui n'attend pas (pièce sur l'enclume, retour d'expédition, livraison prête, boss jouable), puis les envies à tour de rôle : jamais plus de deux fois de suite la même quand une autre vaut le coup, et une envie boudée 90 s laisse sa place (`aTour`, dans `src/engine/histoire.js`). À droite, un petit parchemin ouvre l'histoire : objectif en cours avec sa jauge, et scènes à relire.
- **Canal de Satelle** : une ligne discrète au bas de la scène. Elle raconte ce qui se passe et ce que les gens en disent (`DATA.textes.canal`). Au plus un message toutes les 20 s, jamais par-dessus un bouton. Il remplace les notifications.
- **Refus** : quand une action est impossible, le bouton est éteint et dit pourquoi, juste à côté, avec le chemin pour débloquer (`DATA.textes.raisons`). Pas de message surgissant.
- **Nombres** : `1 240`, `12,4 k`, `3,2 M`, puis `Md`, `B`, `T`, `aa`… Une seule fonction de format pour tout le jeu. L'or défile quand il change.
- **Tout objet touché ouvre sa fiche**, partout la même (section 8).

## 2. Écran titre

Logo « L'Héritier de l'Enclume », une enclume, des braises. « Toucher l'enclume ». Le coup de marteau débloque le son et ouvre la forge. Pendant ce temps, les textures se préparent. Version et crédits en petit.

## 3. Forge (l'accueil)

La scène montre la pièce entière : Ilan au travail (il martèle, s'essuie, regarde le feu), l'établi des apprentis avec autant d'apprentis que d'établis ouverts, le client qui attend au comptoir, les lingots ardents qui luisent dans le foyer, le visiteur à la porte, la fenêtre qui suit l'heure réelle (jour, soir, nuit). Toucher un personnage ou un objet de la scène ouvre ce qui le concerne.

### Section Enclume
1. **Avant tout, ce qui attend** (seulement s'il y a quelque chose, une carte par chose, la plus récente en haut) : quelqu'un à la porte (`s.visite.file`) ; une pièce d'exception (`s.exceptions`) « Un apprenti a laissé un casque Épique. À toi de le finir. » → `J.forge.finition`.
2. **La dette**, tant qu'il en reste : trois sceaux de cire, chacun avec son prix et ce qu'il libère (« Établi : renforcer », « Comptoir : les commandes », « Atelier : mine et apprentis »). Toucher un sceau que l'on peut payer le brise (la cire vole en éclats).
3. **Quoi forger** : emplacement (4 onglets), famille d'arme (dès qu'il y en a deux), métal (barrettes à la matière du métal ; les métaux fermés montrent un cadenas et la condition : « Bats la Grande Gelée »).
4. **La fiche du plan** : icône, nom, étoiles de maîtrise et leur jauge, ce que vaudrait la pièce en Rare comparée à celle portée, puis le coût. Chaque ingrédient dit `possédé / demandé`. Un minerai qui manque se mine sur place en gardant le doigt dessus (`J.mine.piocher`, 8 fois par seconde). Un composant qui manque mène à sa zone.
5. **Les chances** : dès la deuxième pièce, un tableau de six gemmes, la part de chaque qualité pour ce plan-là, tout compris. Ce sont les vraies : `J.forge.chances` sert à l'écran et au tirage. Toucher une gemme montre ce que vaudrait la pièce. **Avec la classe** : le catalyseur (choisir une rune garantie, 10 composants) et l'interrupteur « lingot ardent » (il double les belles chances) avec le nombre en réserve et le temps avant le prochain. Avant la classe, Rare au mieux.
6. **Fer à cheval** : jauge de guigne et coups du sort en réserve (0 à 3). Avec un coup du sort en réserve, une bascule : « Unique devient Légendaire ». Il ne part que s'il sert ; le tableau des chances change avec la bascule. Avant l'Éveil, après le Vieux Balafré, c'est une fêlure qui grandit, sans explication.
7. **Quai** : `FORGER` (métal en fusion). S'il ne manque que du minerai, le même bouton devient `PIOCHER`, à garder sous le doigt. À côté, `Série` (×5, ×10, ×25) quand le plan a au moins une étoile.

### L'enclume (plein écran)
Un clic sur `FORGER` et il n'y a plus rien à réussir : on regarde. Deux secondes et demie pour une pièce ordinaire, davantage pour une grande.
La scène monte à 60 %. Gros plan sur l'enclume : le lingot rougeoyant arrive, le marteau tombe tout seul.
- **Les coups** : trois ou quatre selon la pièce (`DATA.chants`), un tous les 230 ms. La pièce prend forme à chaque coup, du lingot à la silhouette finale. Sous la scène, les clous et le tableau des chances. Le dernier coup tire la qualité. Un coup du sort dépensé se voit : le fer à cheval passe devant la pièce, « Le sort plie ».
- **Trempe** : la pièce plonge, la vapeur envahit l'écran, la pièce apparaît. Plus la qualité est haute, plus la mise en scène est grande : Normal 0,6 s, Rare 0,9 s, Épique 1,4 s, Unique 2 s (une fenêtre SYSTÈME la première fois), Légendaire et Mythique 3,5 s (la cité entière l'apprend).
- **Légendaire et plus** : l'enclume propose trois dons, on en choisit un, puis on peut changer le nom proposé.
- **Le bilan** : carte de la pièce, comparaison avec celle portée. Le bouton orange est toujours le plus sensé : `Porter` si elle est meilleure, `Livrer à Nim` si elle répond à une commande, `Vendre` tant qu'il reste une dette, `Continuer` si l'histoire attend, sinon `Forger encore`. `Encore` reste toujours à côté du bouton orange : forger dix pièces, c'est cliquer dix fois au même endroit. Les autres choix restent en dessous : garder, vendre, fondre.
- **La série** : mêmes chances que pièce par pièce, rune et lingots ardents compris tant qu'il y en a. Une Légendaire arrête tout : on la regarde naître, puis la feuille montre le reste.
- Toucher l'écran abrège tout, à chaque étape. Quitter la page au milieu ne perd rien : la pièce attend (`s.enclume`).

### Section Auto (avec l'atelier, le troisième sceau)
Un marteau qui frappe tout seul, ici ou pendant l'absence (`J.auto`). Le joueur ne donne que des consignes ; tout a un choix par défaut, un clic sur `Lancer` suffit.
- **Quoi forger** : « Ce qu'il faut » (les commandes, puis ce qui manque à Ilan, puis à la guilde) ou « Ma liste » (quatre plans au plus, à la suite).
- **Garder à partir de** : la qualité. **Le reste** : vendre, fondre ou fusionner. **Te laisser de quoi forger** : 0, 3 ou 10 pièces de matières. **Équiper tout seul** : Ilan, puis ses membres.
- **L'améliorer** : vitesse, économie, adresse (ses chances partent de 70 % des tiennes).
- **Une Légendaire ou mieux ne se trempe pas sans toi** : elle attend dans une carte, ici et sur l'Enclume, et la révélation se joue en grand. Rien ne casse le plaisir du gros tirage.
- Le bilan et les dernières pièces disent ce qu'il a fait. La fenêtre du retour le redit après une absence.
- Sur l'Enclume, le bouton carré `Auto` lui confie la pièce choisie, d'un clic ; un deuxième clic la lui retire. Dans le décor, un marteau-pilon à came bat au premier plan ; le toucher mène à la section.

### Section Creuset (après l'Éveil)
Deux onglets, *Fusion* (trois pièces en une plus belle) et *Armes emblématiques* (forger, nourrir, reforger chacune des vingt-cinq). Tout est dans `docs/CREUSET.md`.

### Section Atelier (après le troisième sceau)
Revenu par seconde en grand. Une ligne par établi : l'apprenti, ce qu'il forge, sa barre, ce qu'il rapporte, `Améliorer` avec son prix (appui long : tant que l'or suit). Toucher la pièce ouvre la consigne : « Au mieux » (par défaut), un plan précis, ou un avant-poste à équiper. En bas, `Ouvrir un établi`, et les avant-postes : la jauge de chaque zone et ce qu'elle rapporte une fois tenue.

### Section Orvane (après le Colosse)
L'Œuvre inachevée au centre, sa jauge, son effet actuel. « Rendre au feu » : trois listes honnêtes, *tu perds*, *tu gardes*, *tu gagnes* (`J.lignee.gains`), et la pièce qui sera versée. Appui de 2 s pour confirmer. En dessous, l'arbre des braises (`DATA.arbre`).

## 4. Aventure

La scène montre le combat : Ilan avec ce qu'il porte vraiment, ses compagnons, les vagues, les coups, les chiffres.
- **Toucher un monstre** lui envoie une étincelle de la forge et attise la ferveur (`J.combat.etincelle(s, index)`, sept par seconde au plus). Le doigt peut rester posé.
- **Le chemin** : neuf étapes en losanges et la porte du boss. Toucher une étape déjà atteinte y retourne. Deux flèches changent de zone. Un interrupteur : « avancer » ou « rester ici ».
- **La porte** : carte du boss. Avant l'étape 10, seulement une ombre et « encore 4 étapes ». Ensuite : portrait, titre, faille (avec une coche si on la porte), signature, « Prêt à 74 % » en jauge avec son mot (`Trop fort` < 45 %, `Risqué` < 70 %, `Jouable` < 100 %, `Prêt`), les deux meilleurs conseils (`J.conseils`) sous forme de boutons qui mènent à la forge ou au renfort, et `DÉFIER`.
- **Technique** : bouton rond avec sa jauge de ferveur ; interrupteur « toute seule ».
- **L'équipe** : deux places. **Le butin de la zone** : composants possédés, recettes encore à trouver (silhouettes).
- Une étape perdue fait reculer Ilan d'un pas ; il réessaie tout seul. Une ligne le dit, sans drame.

### Le boss (plein écran)
Entrée de 2,4 s : son nom en grand, son titre. Puis le combat se joue seul.
- En haut : nom, vie (avec la cicatrice des tentatives passées), garde, faille.
- En bas : vie et ferveur d'Ilan, technique, compagnons, `Se retirer`.
- **La parade** : quand le boss se dresse, un ou plusieurs anneaux se referment sur l'arme d'Ilan. On touche n'importe où. Doré : à parer. Rouge brisé : une feinte, ne pas toucher. Sombre : l'anneau s'éteint à mi-course. Lourd : plus lent, plus large.
- **La rupture** : la garde tombe, le temps ralentit un instant, le boss s'agenouille, cinq fêlures s'allument sur lui l'une après l'autre : on frappe en rythme.
- Ne rien faire est permis : l'armure pare parfois seule.
- **Fin** : victoire, butin et recette du métal suivant, le nom du boss barré. Défaite : pourquoi (« 3 charges encaissées »), ce qui reste acquis (« cicatrice : 18 % de sa vie ne reviendra pas ») et le meilleur conseil en bouton.

## 5. Mine

La scène : une paroi avec les filons des métaux ouverts, les mineurs au travail. Toucher la paroi pioche ; garder le doigt continue. Un filon doré brille de temps en temps et vaut huit coups. Il attend qu'on le touche.
Panneau : une carte par métal, avec le stock et la réserve, le débit, les mineurs, `Embaucher` et son prix. Le métal pioché à la main se choisit en touchant sa carte.

## 6. Héros

La scène : Ilan en grand, avec son équipement, qui respire. Sa puissance en gros chiffres.
- **La rangée de portraits** : Ilan, ses compagnons, puis les plus forts de la guilde ; à droite de la fiche sur grand écran (avec leur nom et leur force dès 1400 px), en tête du panneau sinon. Une flèche verte : le sac contient mieux pour lui. La dernière case ouvre « Tout le monde » (recherche, « À équiper »). Avant la guilde, une case fermée dit quand les autres viendront.
- **Un membre choisi** (`ecran-heros-membre.js`) : la fiche devient la sienne, il se tient dans la vitrine, et le sac montre ce qui lui irait, emplacement par emplacement, avec le gain de force. Un clic sur `Donner` suffit, `Retirer` reprend. En bas : `Équiper au mieux` pour lui, `Tout le monde` pour la guilde entière. En route, on ne change rien. En quittant la page, on revient à Ilan.
- **Équipement** : une fiche de personnage. Ilan au milieu devant son lieu, cinq pièces de chaque côté, son niveau d'objet, ses attributs et ses chiffres de combat, ses pouvoirs en bas. Au survol, une bulle montre toute la pièce ; un clic l'ouvre ; une flèche verte signale mieux dans le sac. Une case vide dit comment la remplir.
- **Sac** : grille de cases, filtres par emplacement, flèche verte sur ce qui est meilleur que le porté, cadenas, étoile sur le neuf. Sur le quai : `Faire le tri` : choisir jusqu'à quelle qualité, voir ce que ça donne en or ou en éclats, confirmer. Annulable pendant 8 s (`J.annuler(s)`). Réglage de la vente automatique des séries.
- **Livre** : une page par emplacement et famille, une ligne par métal, six cachets (un par qualité). La maîtrise de chaque plan. Puis les titres : obtenus en clair, les autres avec leur condition.

## 7. Cité

La scène : la ville vue des toits, les bâtiments grandissent avec leur niveau, les gens passent, les fenêtres s'allument le soir.
- **Comptoir** : jusqu'à trois commandes sur parchemin : portrait, réplique, pièce demandée (icône, qualité minimale, rune souhaitée), paiement. Un seul bouton par commande, toujours l'étape suivante : `Livrer`, `Forger pour lui`, ou ce qui manque. « Une autre commande » sans pénalité. « En vogue : ventes +50 % pendant 48 min ». En bas, les clients et leur confiance (six cœurs), leur faveur, ce qu'ils portent.
- **Compagnie** : ceux qui se battent avec toi (deux places), leur rôle, leur équipement livré. Les expéditions : qui, où, combien de temps, ce que ça rapporte environ ; barre de retour ; `Accueillir`.
- **Classement** : l'échelle, toi dedans. Le prochain rival en grand : visage, famille, réplique, « Prêt à 82 % », `DÉFIER`. Les vaincus barrés en dessous.
- **Chantiers** : six bâtiments, niveau, effet actuel → suivant, prix.

## 8. La fiche d'un objet

Feuille qui monte du bas, la même partout.
- Icône en grand sur fond de sa qualité, nom, famille et métal, `+N`.
- Statistiques avec l'écart par rapport au porté, renfort transmis compris (`J.apercu`).
- Runes (nom, effet, rang), don, chronique (« A brisé le Vieux Balafré, jour 2 »).
- Actions : `Porter` ou `Renforcer` en principal ; vendre, fondre, verrouiller ; pour un Légendaire, `Refondre` dans le métal suivant ; `Regraver` une rune ; `Renommer`.

### Renforcer
Une seule fenêtre (`src/ui/renfort.js`, scène `src/gfx/autel.js`), rien à réussir : on choisit, on clique, on regarde.
- **À gauche**, ses pièces portées, puis celles du sac (au téléphone : un rang qui défile), et la **résonance** : combien de pièces sur dix ont atteint le prochain palier, et ce que ça rapporte.
- **Au milieu**, la pièce dans un cercle de quinze runes, une par niveau ; celles qu'elle a gagnées brillent, la suivante bat. `+8` et sa force à gauche, `+9` et sa force à droite. La couleur change à +7, +10, +12 et +15, et l'arme d'Ilan brûle de la même sur sa page.
- **Dessous**, cinq cases : minerai, composants (dès +7), noyau (dès +11), la **cire de garde** (se coche ; payée en éclats ; un échec ne prend plus rien) et le **coup du sort** (se coche ; l'essai réussit). Puis la chance, en grand, et ce que coûte un échec, en toutes lettres.
- **Deux boutons** : `Renforcer` (un essai) et `Jusqu'à +N` (enchaîne jusqu'au prochain palier : +6, +10, +12, +15 ; coût moyen écrit ; s'arrête quand on veut, ou s'il manque quelque chose).
- La cire se coche toute seule là où un échec briserait le renfort. Le moteur ne tire au sort qu'à la fin du suspense (0,6 s) : fermer avant n'a rien coûté.

| Essai | Chance | Si ça rate |
|---|---|---|
| jusqu'à +6 | 100 % | |
| +7 | 80 % | rien, sauf les matériaux |
| +8 à +10 | 70, 60, 50 % | un niveau de moins |
| +11 à +15 | 42, 35, 28, 22, 16 % | brisé : retour à +6 |

Chaque échec ajoute 5 points à l'essai suivant. En changeant de métal ou de pièce, les six premiers niveaux suivent toujours (`J.renfort.passe`). Les nombres sont dans `src/data/regles.js`, bloc `renfort`.

## 9. Grands moments

- **Dialogue** : grand portrait, nom, texte lettre à lettre. Toucher finit la phrase, puis passe à la suivante. `Passer` saute la scène. La scène derrière prend le décor demandé (`fond`).
- **Fenêtre SYSTÈME** : bleue, froide, officielle. Pour la classe, les titres, les rangs, les naissances Uniques et plus, les métaux découverts. Deux secondes au moins, un toucher la ferme.
- **Le retour** (absence de plus de 5 min) : une carte et un bouton. Durée, or, matériaux, pièces des apprentis, lingots ardents, pièces d'exception, qui est revenu d'expédition. Puis le fil rouge dit par quoi commencer.
- **L'Éveil** : la forge s'éteint. Cinq coups dans le noir, chacun éclaire un peu plus la pièce. La voix. Le Système récite les échecs. Les cadenas sautent un à un.
- **La renaissance** : tout fond, tout coule dans l'Œuvre, écran blanc, matin.

## 10. Réglages

Musique, effets, vibrations (Android), taille du texte (100, 115, 130 %), parade assistée (fenêtres × 1,6), animations réduites, vente automatique, technique automatique, code de sauvegarde (copier, coller), recommencer à zéro (appui de 3 s), crédits et version.
