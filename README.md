# L'Héritier de l'Enclume

Jeu idle de forge et d'aventure, pensé pour mobile, en pixel art. Univers original inspiré
des manhwas de MMORPG et de forgerons légendaires.

Ilan Courtecendre, apprenti malchanceux et endetté de 500 pièces d'or, mine, forge et se bat
jusqu'à devenir l'héritier du forgeron légendaire Orvane.

## Jouer

```bash
python3 -m http.server 8000
# puis http://localhost:8000
```

## Mécaniques

- **Forge** : mini-jeu de 5 coups de marteau ; la précision et le talent fixent la qualité
  (Normal → Mythique). Épique et au-delà demandent la classe légendaire.
- **Amélioration** jusqu'à +10 : à partir de +3, un échec retire un niveau. Aucune casse.
- **Combat** automatique sur 6 zones de 10 étages, chacune avec son boss.
- **Mine** : au toucher, puis avec des mineurs. Gains hors ligne jusqu'à 8 h.
- **Monde** : dette, commandes de clients, ateliers, classement, 8 chapitres.

Pas encore fait : la renaissance (recommencer avec des bonus permanents).

## Code

- `src/data.js` : contenu · `src/game.js` : règles · `src/ui.js` : interface · `src/art.js` : dessins
- `node tests/sim.js` : vérifie les règles et fait terminer le jeu à un robot.
