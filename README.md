# L'Héritier de l'Enclume

Un jeu de forge et d'aventure en pixel art, en français, pour ordinateur d'abord ; il marche aussi sur téléphone.
Ilan hérite d'une forge en ruine, d'une dette et d'une malchance officielle. Il forge, son équipement se bat pour lui, et un jour le Système finit par se tromper de personne.

Univers, personnages, textes, dessins et musiques originaux, dans l'esprit des manhwas de forgeron légendaire.

## Jouer

Ouvrir `index.html` dans un navigateur. Aucune installation, aucune connexion nécessaire.
Publié sur une adresse `https`, le jeu s'installe sur l'écran d'accueil et marche hors ligne.
La partie est gardée dans le navigateur ; un code de sauvegarde (Réglages) permet de la déplacer. Une partie commencée dans la première version du jeu se convertit toute seule.

Au clavier : 1 à 6 pour changer de lieu, ← → pour les sections, Espace pour parer ou appuyer sur le bouton principal, T pour la technique, Échap pour fermer.

## Ce qu'on y fait

- **Forger** : un clic, et le marteau fait le reste. La qualité, de Normal à Mythique, est tirée au sort ; les six chances sont écrites avant de commencer, et on les améliore : talent, lingot ardent, coup du sort. Une pièce ne casse jamais.
- **Laisser forger** : la forge automatique frappe toute seule, même jeu fermé. On lui dit quoi forger, quoi garder et que faire du reste ; elle équipe Ilan puis la guilde, et ne trempe jamais une Légendaire sans nous.
- **Se battre** : Ilan avance seul, avec ce qu'il porte vraiment sur lui. On l'aide d'une étincelle, on lâche sa technique. Six boss, chacun avec ses charges à parer et sa garde à briser, puis un puits sans fond.
- **S'équiper** : dix emplacements, 10 métaux, 20 runes, 12 dons, cinq attributs, sept ensembles, cinq sortes de gemmes à sertir, renforts jusqu'à +15 (sûrs jusqu'à +6 ; au-delà, des chances écrites, une cire pour ne rien perdre, et un bonus quand les dix pièces suivent). Une fiche de personnage montre tout ; un bouton « Au mieux » choisit pour ceux qui ne veulent pas s'en occuper.
- **Fondre** : au Creuset, trois pièces en trop en donnent une plus belle. Les plus belles deviennent l'une des vingt-cinq armes emblématiques (la Harpé, Excalibur, Gungnir…), chacune avec son dessin, son pouvoir et sa frappe à elle ; tout le reste du sac la nourrit. Chaque jour, trois contrats rachètent des pièces.
- **Mener une guilde** : 539 personnages à recruter, rarement humains, dont 273 qui ne viennent que si l'on remplit leur condition. On les équipe avec ce qu'on forge, on les envoie en expédition, on lit leurs rapports, on assiège des forteresses et on affronte un Fléau par semaine. Parmi eux, cinquante-huit héros des mythologies (Achille, Méduse, Ulysse, Mulan, Anansi, Sun Wukong…), trente-six dieux et Titans qui bénissent toute la forge, vingt dragons, les uns noirs comme la fin du monde, les autres sortis d'un conte, et la Compagnie des Ombres, qui relève les monstres vaincus.
- **Appeler des héros** : une obole dans le feu de l'enclume, et quelqu'un en sort, au hasard. Les oboles se gagnent en jouant, jamais avec de l'argent ; les chances sont écrites, un Légendaire vient au plus tard au cinquantième appel, et un double rend plus fort.
- **Mériter les légendes** : un héros Légendaire ou un dieu ne suit pas n'importe qui. L'appel ouvre sa quête : une épreuve tirée de son mythe, une pièce à forger pour lui, puis un duel contre lui. Il y en a 131, toutes différentes.
- **Renommer** : un crayon sur la fiche de chaque personnage, et tout le jeu suit. Pour changer un nom chez tous les joueurs, une ligne dans `src/data/noms.js`.
- **Vivre** : une dette à rembourser, six clients qui deviennent des compagnons, des apprentis, un classement de rivaux à remonter, des visiteurs à la porte.
- **Recommencer** : rendre au feu sa plus belle pièce pour nourrir l'Œuvre, et repartir plus fort.

## Les dossiers

| Dossier | Contenu |
|---|---|
| `src/data/` | tous les nombres et tous les textes |
| `src/engine/` | les règles du jeu, sans aucun affichage |
| `src/gfx/` | le dessin : personnages, monstres, décors, icônes, visages, tout est tracé par le code |
| `src/ui/`, `styles/` | l'interface |
| `src/audio.js` | les sons et les musiques, calculés par le code |
| `docs/` | les contrats entre les parties, les règles de dessin, la description des écrans |
| `outils/` | aperçus de dessin, captures d'écran, préparation d'une version |
| `tests/` | les vérifications |

## Vérifier

```bash
node tests/test-moteur.js
node tests/test-guilde.js
node tests/test-quetes.js
node tests/test-creuset.js
node tests/test-auto.js
node tests/test-missions.js
node tests/test-textes.js
node tests/test-page.js
node tests/test-solidite.js
node tests/test-parcours.js
```

`test-solidite` cherche à casser le jeu : page cachée, deux onglets, double toucher, mémoire refusée, appel téléphonique.
Le dernier joue vraiment : trois parties menées avec les vrais boutons, une minute environ.

Avant de publier, `node outils/livrer.js` met à jour la liste des fichiers du mode hors ligne (`sw.js`).
Si le foyer, l'enclume ou le marteau changent d'allure, `node outils/titre.js` refait d'abord l'image montrée pendant le chargement (`assets/titre.png`).

Polices Jersey et Jacquard, sous licence libre OFL (`assets/fonts/`).
