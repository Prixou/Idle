# L'équipement et le Creuset : conception et contrat

Fichiers : `src/data/equipement.js`, `emblemes.js`, `contrats.js` ; `src/engine/equipement.js`, `creuset.js`, `contrats.js` ; `src/ui/ecran-heros.js`, `ecran-creuset.js`, `feuilles-parure.js`, `infobulle.js` ; `src/gfx/icones-parure.js`, `armes-emblemes.js`, `scene-creuset.js`, `scene-signature.js`. Tous les nombres sont dans `R.attributs`, `R.gemmes`, `R.creuset`, `R.contrats`, `R.retouche` (jamais dans un texte ni dans un essai).

## 1. L'idée

**Une pièce forgée sert toujours à quelque chose.** On la porte ; sinon on l'offre à un membre, on la livre en contrat, on la fond à trois avec ses semblables, on en nourrit une arme emblématique, et ce qui reste redevient des éclats. La fiche d'une pièce dit elle-même à quoi elle peut servir (`J.creuset.usages(s, o)`, « À quoi elle peut servir »).

Trois règles : la profondeur vient **des choix**, jamais de l'adresse ; chaque choix a **un réglage par défaut sensé** (`J.forge.conseil`, le bouton « Au mieux »), un clic suffit pour qui ne veut pas y penser ; **rien ne disparaît sans qu'on l'ait dit** : les pièces portées, verrouillées, meilleures que l'équipement ou attendues par une commande ne vont jamais au feu d'elles-mêmes.

## 2. Une pièce

`{ …, attr:[{ id, r }], ens, gemmes:[{ id, r }], ret }` en plus de ce que dit `CONTRATS.md`.

| Morceau | Règle |
|---|---|
| Dix emplacements (`D.corps`) | les quatre d'origine (`D.ordre`) et six petites pièces (`D.petites`), ouvertes par les gardiens (`J.forge.ouvert(s, slot)`) ; une petite pièce coûte la moitié (`R.cout.petite`) |
| Attributs (`D.attributs`) | Force, Agilité, Endurance, Esprit, Chance ; de 0 à 4 lignes selon la qualité ; `r` est le tirage, de 0,8 à 1,2 |
| Ensembles (`D.ensembles`) | sept, un par zone, la recette tombe avec son gardien ; effets à 2, 4 et 6 pièces ; se paie en composants à la forge |
| Gemmes (`s.gemmes[id][rang]`) | cinq sortes, cinq rangs, trois pareilles en font une du rang au-dessus ; de 0 à 3 chatons selon la qualité ; gagnées sur les gardiens, les élites, les filons, les contrats ; l'Éveil en offre une de chaque |
| Façon (`D.facons`) | classique, soignée (deux fois le minerai, beaux attributs), audacieuse (plus de belles pièces, un attribut de moins) |
| Retouche | changer un attribut ou l'ensemble d'une pièce, contre des éclats |
| Niveau d'objet (`J.niveauObjet(o)`) | un seul nombre pour comparer ; la page du héros montre la moyenne |

## 3. Le Creuset (`J.creuset`, après l'Éveil)

`fusionner(s, ids, forme)` : trois pièces de même qualité en donnent une de la qualité au-dessus, dans le métal le plus haut des trois. `lots(s)` propose les trios, `toutFusionner(s)` enchaîne. Une fusion Légendaire donne le choix du don.

**Armes emblématiques** (`D.emblemes`, vingt-cinq) : une vraie arme (`o.emb`, `o.rang` de 1 à 10, `o.ess`), avec un pouvoir qui agit tout le temps (`passif`) et une frappe signature (`sig`) lâchée par la technique. On la forge avec une arme de base, des pièces du sac, des gemmes, des noyaux et des éclats (`besoin(s, id)`, `etat(s, id)`). On la nourrit de tout le reste (`nourrir`, `nourriture`, `prevoir`) : elle gagne des rangs, et des qualités. `reforger` la porte au métal suivant. Ce qui a été forgé une fois ne s'oublie jamais (`s.emblemes`), même après une renaissance. Le Panthéon additionne de petits bonus pour chacune.

`evenements` : `fusion`, `fusion:lot`, `embleme`, `eveil`, `gemme` (`depart` à l'Éveil), `gemme:fusion`, `gemme:sertie`, `retouche`, `contrat`, `contrats`.

## 4. Les contrats de la guilde (`J.contrats`)

Trois par jour, du plus simple au plus relevé : des pièces d'une sorte et d'une qualité, contre des éclats, des gemmes, une obole. Les trois remplis : une prime. `convient`, `pieces`, `gains`, `remplir`, `aRemplir`.

## 5. Écrans

- **Héros** (`ecran-heros.js`) : le portrait au milieu, cinq pièces de chaque côté, attributs et combat dessous, les pouvoirs en bas ; à droite, Sac, Pouvoirs, Livre. Au survol, `data-bulle="objet:…"` montre toute la pièce ; un clic l'ouvre, un clic droit la porte.
- **Forge › Enclume** : quoi, en quel métal, puis « Choisir » (façon, rune, ensemble) ou « Au mieux ».
- **Forge › Creuset** : deux onglets, *Fusion* et *Armes emblématiques*. `UI.creuset.ouvrir({ arme })` va droit à une arme.
- **Fil rouge** : `J.guide(s)` propose `embleme`, `fusion` et `contrat` quand ils sont possibles, chacun à son tour ; `UI.suivre` y mène.

## 6. Dessin

- `RIG.JOBS.iconeEmbleme(id, taille, { vide, t })` et `apparatEmbleme(id, L, H, i, { t })` ; la même arme se voit dans la main d'Ilan partout.
- **La frappe signature** (`scene-signature.js`) : l'arme géante s'abat sur les ennemis. `RIG.SIGNATURES[effet]` : couleurs et geste. Toujours brève.
- **Premium** (`premium.js`, `fonds-premium.js`, `vignettes.js`) : les Légendaires, les Divins et les dragons ont un lieu à eux derrière leur carte (`RIG.lieuRecrue(id)`) et une gloire autour d'eux. `tenue.sobre` éteint la gloire en scène. `RIG.enScene(tenue, id)` ramène les géants à une taille raisonnable d'après `src/gfx/tailles.js`, que réécrit `node outils/tailles.js` (à relancer après avoir redessiné un Légendaire).

## 7. Équilibre visé (joueur simulé, onze jours)

Premier gardien vers 5 minutes, le deuxième et l'Éveil vers 10 à 15, le quatrième avant une heure. Première arme emblématique au troisième ou quatrième jour ; sept à neuf au bout de onze jours ; zones 8 ou 9 atteintes au onzième.

Essais : `node tests/test-creuset.js`, et `node tests/test-page.js creuset` (tout refait à la souris).
