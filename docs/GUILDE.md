# La guilde : conception et contrat

Lire aussi `docs/CONTRATS.md` (moteur, interface), `docs/DESSIN.md`, `docs/ECRANS.md`, et `docs/GUILDE-DESSIN.md` (les personnages).

## 1. L'idée

**La guilde, ce sont des gens qui portent ce que tu forges. Chaque belle pièce trouve un porteur.** Aujourd'hui, après s'être équipé, le joueur forge à la main pour rien. Avec la guilde, une épée Épique ratée pour lui devient l'arme d'un escargot, qui part trois heures en expédition avec, revient avec un souvenir, une histoire et parfois quelqu'un.

Quatre envies, à quatre rythmes :
- **deux minutes** : quelqu'un frappe à la porte ; une équipe rentre, on lit son rapport ; on la rééquipe ; on la renvoie ;
- **la journée** : la mission du jour, une envie à exaucer, un membre à faire monter ;
- **la semaine** : le Fléau, un siège à préparer ;
- **les semaines** : le Registre, 539 personnages, dont deux cent soixante-dix cachés derrière une énigme.

Règles d'or : **on ne perd jamais** un membre ni une pièce ; **rien n'expire dans le dos du joueur** (un candidat attend, un rapport attend) sauf la mission du jour et le Fléau ; tout ce qui prend plus de deux gestes a un bouton qui le fait bien (« Équiper au mieux », « Équipe conseillée », « Tout relancer ») ; jamais plus d'une fenêtre à la fois ; chiffres courts, mots simples.

**Récit.** Au deuxième boss, l'enclume noire arrive (scène `boss-2`). On **grave les noms sur l'enclume noire** : « ce qui est gravé là ne s'oublie pas ». D'où deux règles qui vont ensemble : à la renaissance, le monde oublie, **la guilde reste** ; « le feu ne prend que ce qui t'appartient » : **les pièces des membres sont à eux**, elles restent aussi. À l'éveil, Orvane découvre des noms sur sa forge et s'en plaint beaucoup.

## 2. État sauvegardé

```js
s.guilde = {
  fondee: 0,                       // s.vu (ms) à la fondation ; 0 : pas encore fondée
  nom: '', blason: [0, 0, 0, 1],   // forme, motif, couleur 1, couleur 2
  xp: 0,                           // expérience de la guilde
  membres: {                       // id → fiche
    // d : arrivée (ms) ; xp ; e : ses pièces, dans l'ordre de DATA.especes[e].places (pièce entière ou null ; elles ne sont PAS dans s.objets)
    // et : étoiles 0-3 ; env : envie en cours { slot, famille, t, q } ou null ; prog : expéditions réussies depuis la dernière étoile
    // rep : secondes de repos restantes ; n : expéditions réussies ; rate : 1 si la dernière a échoué
    gustave: { d: 0, xp: 0, e: [null, null, null, null], et: 0, env: null, prog: 0, rep: 0, n: 0, rate: 0 },
  },
  porte: [], porteT: 0,            // candidats : { id, prix, via: 'porte'|'route'|'voie'|'sauvetage' } ; secondes avant le prochain
  file: [], fileT: 0,              // voies spéciales accomplies qui attendent leur tour ; secondes avant la prochaine arrivée
  econduits: {}, vus: {}, indices: {}, // id → 1
  tableau: [], tableauT: 0,        // missions proposées ; secondes avant le renouvellement
  jour: { j: 0, faite: 0, m: null }, // mission du jour : numéro du jour, déjà faite, mission
  encours: [], rapports: [], prochain: 1,
  sieges: [],                      // sieges[z] = 1
  titan: { sem: 0, id: '', pv: 0, max: 0, paliers: 0, assauts: {} }, // assauts[id] = secondes avant de pouvoir recommencer
  groupes: {},                     // paliers du Registre déjà fêtés : id du groupe → 0, 1 (moitié), 2 (complet)
  faits: {},                       // compteurs propres à la guilde et aux voies spéciales (libre)
};
```
`s.equipe` reste la liste des compagnons d'Ilan (2 au plus, 3 au niveau de guilde 10), mais **n'importe quel membre** peut y être. `s.expeditions` disparaît (voir § 11). `s.clients[id]` garde `n` (cœurs) ; `arme` et `armure` n'y servent plus que tant que le client n'est pas membre.
Une pièce peut porter `o.vecu` (0 à 30).

## 3. Ouverture et fondation

- `J.acces(s).guilde` : vrai dès que `s.chasse.zoneMax >= 2` ou `s.vie > 1` (deuxième boss vaincu : environ un quart d'heure de jeu), ou si la guilde est déjà fondée. L'onglet apparaît avec la scène `fondation` (récit).
- Tant que `!fondee`, l'onglet montre l'écran de fondation : nom (saisie nettoyée par `J.guilde.nomPropre`, 24 signes, dé qui propose), blason (8 formes × 12 motifs × couleurs), un bouton « Graver le nom ». `J.guilde.fonder(s, nom, blason)`.
- À la fondation : les clients qui ont au moins deux cœurs deviennent membres avec leurs pièces ; les suivants dès qu'ils atteignent deux cœurs. Deux premiers candidats attendent déjà à la porte (`G.premiers`), un troisième deux minutes après.
- La compagnie et les expéditions de la Cité sont remplacées par la guilde. Avant l'ouverture, un client à deux cœurs peut se battre avec Ilan comme aujourd'hui (écran Aventure).

## 4. Recrutement

**À la porte** (`via: 'porte'`). Un candidat tiré parmi les recrues sans voie spéciale (`v`), dont le coin `z` est ouvert (`z <= zoneMax`, 6 = Puits ouvert), pas encore membres ni à la porte ; les éconduits reviennent en dernier. Tirage par rareté puis au hasard, en favorisant l'espèce la moins représentée. Délai : `G.porte.delais` (premiers candidats en minutes, puis environ 2 h 30), réduit un peu par le niveau de guilde ; jusqu'à `G.porte.places` + paliers en attente ; le compteur s'arrête quand la porte est pleine. Personne ne repart tout seul.
**Prix** (`prix`) : `{ t: 'piece', slot, famille, m, q }` (une pièce libre du sac, de métal ≥ m et de qualité ≥ q, qui devient la sienne) ; `{ t: 'or'|'composants'|'eclats', n, z }` ; `{ t: 'rien' }`. D'après `veut` et la rareté (table `G.prix`). Une pièce demandée est toujours forgeable aujourd'hui (famille connue, métal connu, qualité ≤ plafond de la forge).
**En route** (`via: 'route'`) : une expédition réussie croise parfois quelqu'un (15 % + traits) ; il vient sans rien demander.
**Voie spéciale** (`via: 'voie'`) : `v.si` toutes vraies → l'identifiant entre dans `file` ; ils arrivent un par un (au moins 4 heures de jeu ou d’absence entre deux), sans prix sauf `veut` explicite. La porte peut déborder pour eux. Les Héros des mythes (`mythe`) passent en tête de `file`.
**Conditions** : une fonction par clé de `DATA.guilde.cles` (voir la table de `docs/GUILDE-DESSIN.md`), dans `J.guilde.CONDITIONS[cle] = { n: (s, ...args) => avancement, but: (...args) => but, texte: (...args) => 'Forger 200 marteaux' }`. Celles qui sont un état (heure, pauvre, sansRien…) rendent 0 ou 1. Vérification au plus toutes les deux secondes et à chaque événement utile, moins de 0,3 ms pour tout le Registre. Les compteurs manquants s'ajoutent dans `s.guilde.faits` ou `s.compteurs`, et sont tenus là où le fait se produit.
**Indices** : l'énigme se lit gratuitement dans le Registre ; `acheterIndice` (éclats, prix par rareté) révèle les conditions en clair avec leur avancement.

## 5. Un membre

- **Niveau** : `niv` d'après `xp` ; plafond par rareté (20 à 60, 80 pour un Divin). Force × (1 + 0,035 × (niv − 1)).
- **Nature** : 1 à 2 selon la rareté, 2,6 pour un Divin. **Étoiles** : +20 % de force chacune.
- **Équipement** : autant de places que son corps en a. `Σ poids × J.statMembre(pièce) ÷ J.base(slot, 0)`, poids arme 0,45, armure 0,25, casque 0,15, anneau 0,15, **ramenés à un total de 1** sur les places du corps (deux armes : 0,45 chacune avant réduction). Une place vide vaut 0,3.
- **Métal qui s'endort** : une pièce compte au plus pour le métal `zoneMax + 1` (utile après une renaissance : tout revient à mesure que les zones se rouvrent). La fiche le dit.
- **Force** = 10 × nature × niveau × étoiles × équipement × traits permanents. Entier affiché avec `UI.n`.
- **Vécu** : une pièce portée pendant une expédition réussie gagne 1 % (`o.vecu`, 30 au plus), qui s'ajoute dans `J.stat` pour tout le monde : l'épée d'un escargot peut finir par valoir le voyage pour Ilan.
- **Envie** : après 3 expéditions réussies (puis 6, puis 12), il rêve d'une pièce précise (`env`) : emplacement de son corps, métal du moment, qualité Rare avant la classe, puis Épique, Unique, Légendaire. Dès qu'il en porte une qui convient : une étoile, `merci`, un trait de plus à la deuxième étoile (tiré selon sa graine, jamais en double).
- **Repos** : 40 % de la durée de l'expédition (2 h au plus) ; il peut se battre avec Ilan pendant ce temps.
- **Bienfait** (Divins seulement, `r: 5`) : `b: [clé, valeur]` dans la fiche, une des clés de `G.bienfaits`. Il vaut pour toute la forge tant que le dieu est membre, où qu'il soit, et gagne un quart par étoile. `J.guilde.bienfait(s, clé)` donne le total ; il est lu là où la chose se calcule (`J.stats`, la mine, l'atelier, les expéditions…).
- **Avec Ilan** : dégâts = `0,35 × stat de l'arme × multStats × (1 + 0,1 × rareté + 0,3 × (niv − 1) ÷ 59)`, au moins 8 % de l'attaque d'Ilan ; son armure couvre Ilan comme aujourd'hui. Rôle et cadence : ceux des six rôles existants (la table des clients devient une table des rôles, `DATA.guilde.roles[role].cadence`, etc.).

## 6. Expéditions

`mission = { id, type, z, d (secondes), diff (0-3), max (places), roles: [], gains: {…estimation}, jour: 1? , qui: id? (sauvetage) }`.
- **Tableau** : 5 missions + celle du jour ; renouvelé toutes les 4 h (gratuit), ou contre quelques éclats ; une mission partie est remplacée. Durées 30 min, 1, 2, 4, 8, 12 h ; toujours au moins une courte (≤ 1 h) et une longue (≥ 8 h), une facile et une ambitieuse ; zones ouvertes, surtout les deux dernières. Les dernières zones ouvertes comptent : `z < zoneMax`.
- **Types** : récolte (composants), filon (minerai, surtout du dernier métal), escorte (or, en part du revenu de l'atelier), chasse aux noyaux, fouille (éclats, parfois un anneau ou un casque trouvé), sauvetage (la récompense est une recrue, `qui`, montrée en silhouette), contrebande (rare et difficile ; un lingot ardent), reconnaissance (courte ; expérience, prochain candidat plus tôt), siège, titan.
- **Équipe** : 1 à `max` membres libres. `besoin = max × 10 × 1,4 × J.base('arme', z) ÷ J.base('arme', 0) × [0,7 ; 1 ; 1,5 ; 2,3][diff]`. `force` = somme des forces × bonus : coin (+20 % pour un membre chez lui), rôle demandé présent (+8 % chacun, +10 % si tous), traits. **Chances** = borne(0,9 × (force ÷ besoin)^0,9 ; 0,05 ; 0,98) ; **grande réussite** = borne(0,08 + 0,25 × (force ÷ besoin − 1) ; 0,03 ; 0,5) + traits. L'issue est tirée au départ et n'est jamais montrée avant le retour.
- **Ce qu'apporte chaque rôle**, demandé ou non : bouclier, un échec rapporte 20 points de plus ; séisme, +8 % de composants ; embuscade, −6 % de durée ; soin, −20 % de repos ; mécénat, +12 % d'or ; rune, +10 % de noyaux.
- **Gains** : échec 30 %, réussite 100 %, grande réussite 150 % et quelque chose en plus. Le total d'une journée bien remplie reste proche de l'ancien système (60 composants × heures × 0,93^heures par voyage, avant bonus) : la guilde donne surtout des gens, des noyaux, des ardents et de l'expérience, pas dix fois plus de composants.
- **En même temps** : 2 + Auberge (0 à 5) + paliers de guilde. **Taille d'équipe** : 2 au début, 5 au niveau 9.
- **Mission du jour** : gains doublés, un thème par jour de la semaine (lundi filon, mardi escorte, mercredi noyaux, jeudi fouille, vendredi récolte, samedi contrebande, dimanche sauvetage).
- **Rapport** : `{ id, m, qui, issue: 'echec'|'reussite'|'grande', gains, xp: {id: n}, niveaux: {id: n}, rencontre: id|null, trouvaille, graine }`. Le **journal** (3 à 5 lignes) est recalculé depuis la graine avec `src/data/voyages.js` : il parle des membres présents, de leur espèce, de leurs traits, du lieu. C'est un des grands plaisirs du système.

## 7. Sièges, Fléau, niveaux, Registre

- **Siège** : un par zone (0 à 5), quand son boss est vaincu et que la guilde a le niveau `[2, 4, 6, 9, 12, 15][z]` ; 3 à 5 places, 1 h (zone 0) à 10 h, difficulté 3 ; un échec entame quand même (le besoin baisse de 10 %, jusqu'à 40 %). Gagné : `sieges[z] = 1`, la bannière de la guilde flotte dans la zone, +10 % de composants et de noyaux de cette zone partout, expérience de guilde.
- **Fléau de la semaine** (niveau de guilde 5 ; `titan` dans le code : il s'appelait ainsi avant que de vrais Titans rejoignent la guilde) : du lundi au dimanche, un des six boss, géant et d'une autre couleur (`G.titans`), avec une faiblesse (rôle ou coin : +50 %). `max = 14 × force des cinq meilleurs membres au premier regard de la semaine`. Un **assaut** est une expédition d'une heure, 1 à 5 membres, chacun une fois par 20 h : dégâts = force × 0,9 à 1,2, toujours réussie. Paliers 25, 50, 75, 100 % : éclats, lingot ardent, noyaux, trophée et expérience. Les blessures restent toute la semaine ; le Fléau suivant arrive lundi quoi qu'il arrive.
- **Niveaux de guilde** (1 à 20) : l'expérience vient des recrues, des expéditions, des envies, des sièges, du Fléau. Table `G.niveaux` : ce que chaque niveau ouvre (taille d'équipe, voyages en même temps, places à la porte, troisième compagnon, salle qui grandit aux niveaux 5, 10, 15) et +2 % de force pour tous.
- **Registre** : tous les personnages, par groupe. États : `membre`, `porte`, `vu`, `enigme` (voie spéciale : silhouette et énigme), `inconnu` (silhouette). Un groupe à moitié : +3 % de force pour ses membres ; complet : +5 % de plus et un titre. Paliers généraux à 25, 50, 100, 200, 300, tous.

## 8. API

`J.guilde` (`src/engine/guilde.js`, chargé après `monde.js`) : toutes les actions rendent `{ ok: true, … }` ou `{ ok: false, raison }`.
```
ouverte(s) · fondee(s) · fonder(s, nom, blason) · nomPropre(t)
niveau(s) → n · xpNiveau(n) · avance(s) → { niv, xp, de, a, part, gain } · effets(s) → { equipe, voyages, porte, compagnons, force, salle }
est(s, id) · rec(id) → fiche DATA · liste(s) → [id…] (ordre d'arrivée) · nb(s) · libres(s) → ids ni en expédition ni au repos
niveauMembre(s, id) · xpMembre(s, id) → { niv, xp, de, a, max } · traits(s, id) → [clés] · etat(s, id) → 'libre'|'equipe'|'voyage'|'repos' + reste
force(s, id) → entier · forceSi(s, id, i, piece) → force avec cette pièce à la place i · statMembre(s, piece) → stat avec métal endormi · endormie(s, piece)
places(id) → ['arme', …] · pieces(s, id) → [pièce|null…] · tenue(s, id) → { arme, famille, armure, casque, arme2, famille2 } (numéros de métal, −1 : rien)
convient(s, id, i, o) · candidats(s, id, i) → pièces libres du sac, meilleures d'abord · equiper(s, id, i, idObjet) · retirer(s, id, i) · auMieux(s, id) · toutAuMieux(s, ids?) → { n, change: [ids] }
envie(s, id) → { slot, famille, t, q, texte } | null · planPour(s, id, i) → plan à forger pour lui { slot, famille, t }
porte(s) → [{ id, prix, via, peut, objets }] · recruter(s, id, idObjet?) · econduire(s, id) · places de la porte : effets(s).porte · prochainCandidat(s) → secondes | null
CONDITIONS · conditions(id, s) → [{ texte, n, but, ok }] · verifier(s) · acheterIndice(s, id) · prixIndice(s, id) · geste(s, nom)
registre(s) → [{ id, nom, total, membres, palier, liste: [{ id, etat }] }] · etatRegistre(s, id)
bataille(s, id) → { atk, role, cadence } · avancer(s, dt) · absence(s, secondes)
```
Appelées par `missions.js` :
```
gagner(s, xp) (expérience de guilde, événement de niveau) · former(s, id, xp) → niveaux gagnés · admettre(s, id, via) (à la porte, sans prix) · rencontrer(s, bonus) → id | null (tire quelqu'un croisé en route et l'admet)
finVoyage(s, rapport) : à l'ouverture d'un rapport, après les gains : compteurs de `faits`, vécu des pièces, progression des envies, conditions d'équipe (équipe, équipeEspece, equipeRole, seul, trajet…)
```
Au retour d'un voyage (`reste` tombe à 0, page ouverte ou pendant l'absence) : événement `guilde:retour`, le repos commence, le rapport attend. À son ouverture seulement : gains, expérience, `finVoyage`, rencontre.

`J.missions` (`src/engine/missions.js`, après `guilde.js`) :
```
tableau(s) → [missions, celle du jour d'abord] · renouveler(s) · prixRenouveler(s) · jour(s) · siege(s, z) → mission | null · sieges(s) → [{ z, etat: 'ferme'|'ouvert'|'gagne', raison, mission }]
calcul(s, mission, ids) → { force, besoin, chances, grande, duree, roles: [{ role, ok }], bonus: [{ qui, texte, v }], gains, repos }
conseil(s, mission) → ids (la meilleure équipe libre, sans gaspiller plus fort que nécessaire) · partir(s, mission, ids) · repartir(s, idRapport) (même mission, même équipe si libre) · avancer(s, dt)
encours(s) · places(s) · rentres(s) → rapports non lus · ouvrir(s, idRapport) → rapport (verse les gains) · journal(s, rapport) → [lignes] · rappeler(s, id)
titan(s) → { id, nom, pv, max, part, faible, fin, paliers, libres } · calculAssaut(s, ids) · assaut(s, ids)
```
**Événements** (`J.ev`) : `guilde:fondee` · `guilde:candidat {id, via}` · `guilde:recrue {id, objet}` · `guilde:niveau {niv}` · `guilde:membre {id, niv}` · `guilde:envie {id}` · `guilde:etoile {id, et, trait}` · `guilde:depart {exp}` · `guilde:retour {exp}` · `guilde:rapport {rapport}` · `guilde:siege {z}` · `guilde:titan {palier}` · `guilde:groupe {id, palier}` · `guilde:registre {n}`.
`RIG.tenueMembre(s, id, k)` (`src/gfx/acteurs.js`) : ce qu'attend `new Acteur(RIG.RC.kind(fiche), x, y, tenue)` ; `RIG.genreMembre(id)` rend l'acteur (`'humain'` ou `'r-…'`).

## 9. Écrans (`src/ui/ecran-guilde.js`)

Sixième onglet « Guilde », entre Héros et Cité. Quatre sections :
1. **Salle** : la grande scène (§ 10) ; dessous, la porte (le premier candidat en grand, sa réplique, son prix, « Recruter » / « Éconduire » ; les autres en file), puis les envies du moment, puis le niveau de guilde et ce qu'ouvre le suivant.
2. **Membres** : grille de vignettes (dessin, étoiles, niveau, force, état, pastille d'envie ou de meilleure pièce disponible), filtres (rôle, arme, groupe, état) et tris, recherche au-delà de 30 membres, « Tout équiper au mieux ». Un toucher ouvre la **fiche** : le personnage en grand et animé, sa réplique, ses places, ses traits, son envie, « Équiper au mieux », « Se battre avec Ilan », « Forger pour lui » (ouvre la Forge avec le plan).
3. **Expéditions** : ce qui est en route (barre, qui, retour), les rapports à ouvrir, le tableau, le siège, le Fléau. Préparer une mission : places, rôles demandés, chances qui bougent à chaque choix, « Équipe conseillée », « Partir ». Le **rapport** se lit comme une petite histoire : le journal ligne à ligne, les gains qui tombent, les niveaux, la rencontre.
4. **Registre** : tous les groupes, silhouettes comprises, énigmes, avancement.
Vignette d'une recrue : `RIG.balise` avec la tâche `recrue` ; silhouette par la classe `.gu-ombre` (filtre CSS). Jamais plus de 60 vignettes dans la page à la fois.

## 10. Scènes

- **La Salle** (`src/gfx/scene-guilde.js`, décor pur dans `src/gfx/salle.js`) : une grande salle en pixel art qui grandit en quatre étapes (grange rafistolée, salle, grande salle, château), l'enclume noire au milieu avec les noms gravés qui luisent, le feu, la bannière au blason, le lustre, une chaise vide, la porte à droite où attend le candidat. Six à huit membres vivent là : ils marchent, parlent, dorment près du feu, fêtent une recrue, portent leur équipement. Toucher quelqu'un le fait réagir (réplique en bulle) ; toucher trop souvent l'enclume, le feu, la bannière, la porte, la chaise ou le lustre est un **geste secret** (`J.guilde.geste`).
- **Le voyage** : la section Expéditions montre l'équipe choisie qui avance dans le décor de sa zone.
- **Au combat** : les compagnons d'Ilan sont dessinés avec leur propre acteur.

## 11. Ce qui change ailleurs

`J.stat` (vécu) · `J.stats` et `C.atkAmi`, `amis`, rôles (membres au lieu des clients) · `J.commandes` (un client membre porte ce qu'on lui livre si c'est mieux que ce qu'il a, sinon il le garde au chaud : la commande est payée dans tous les cas) · `J.equipe` · suppression de `J.expeditions` (l'Auberge ajoute un voyage en même temps et 5 % de gains par niveau) · `J.lignee.renaitre` garde `guilde` et `equipe` · `J.sauvegarde` valide `s.guilde` et convertit les anciennes parties (compagnons à deux cœurs prêts à entrer, anciennes expéditions versées d'un coup) · `J.absence` (la guilde avance pendant l'absence, sans limite de durée pour les voyages) · `J.acces`, `J.pastilles`, `J.guide`, titres, visites, histoire.
Au passage : `J.commandes.creer` ne demande jamais une qualité au-dessus de `F.plafond(s)`.

## 12. L'Appel (`src/data/appel.js`, `src/engine/appel.js`)

Un tirage au sort, sans piège. **Une obole, un appel, quelqu'un.** Du Commun à l'Unique, il entre tout de suite ; un Légendaire ou un Divin, lui, ouvre sa **quête** (section 15). Les oboles se gagnent en jouant : il n'existe aucun moyen d'en acheter avec de l'argent, et il ne doit jamais y en avoir. Les chances sont écrites dans le jeu, telles qu'elles sont vraiment (`A.reelles()`, garanties comprises).

- **Ouverture** : au troisième nom gravé, avec de quoi faire dix appels et plus (`bienvenue`).
- **Chances** par appel : 39,2 / 32 / 18 / 7 / 3 / 0,8 sur cent, du Commun au Divin. **Garanties** : un Unique ou mieux au plus tard au 10e appel, un Légendaire au 50e (au 20e pour le premier), un Divin au 150e (au 60e pour le premier). Les compteurs sont communs à toutes les bannières et ne se perdent jamais.
- **Bannières** : quatre à la fois, une par genre (`dieux`, `grece`, `monde`, `ombres`), changées le lundi, dans l'ordre de `DATA.appel.bannieres` ; la suivante est annoncée et toutes reviennent. Un Légendaire ou un Divin sur deux est à l'honneur ; après un autre, le suivant l'est à coup sûr. Tout héros doit être dans au moins une bannière.
- **Qui peut venir** : ceux qui viennent par la route, et tous ceux qui ont un `mythe` (héros, dieux, Titans, Compagnie des Ombres). Les autres énigmes gardent leur secret. À rareté égale, un nouveau vient trois fois plus souvent.
- **Un double n'est jamais perdu** : le nom est regravé, +6 % de force, cinq fois au plus (`membre.copies`) ; ensuite, des lauriers. Si sa quête est encore en cours, il est regravé d'avance : il entrera plus fort, et son duel est un peu moins dur.
- **Lauriers** : un par appel. Soixante lauriers, la quête du héros que l'on veut ; cent cinquante, celle d'un Divin (`A.choisir`).
- **Gagner des oboles** : cadeau du jour, expéditions réussies (une toutes les huit), Fléau, sièges, boss, rivaux, niveaux de guilde, titres, groupes du Registre, quêtes de légende gagnées (5 ou 12) ; et trois par jour contre des éclats. Boss et rivaux ne comptent qu'au-delà de ce qui a déjà été fait, toutes vies confondues (`A.exploit`).
- **Rien ne se perd** : le tirage est rangé dans la partie avant la moindre animation ; fermer la page au milieu ne change rien. Reculer l'horloge ne donne rien.
- L'énigme d'un héros reste valable : l'Appel est un second chemin, pas un remplacement. L'une et l'autre ouvrent la même quête. Un membre venu par l'Appel porte `ap: 1`.

API : `J.appel` = `ouvert oboles lauriers gagner exploit verifier jour reste banniere bannieres vivier peut tirer(s, genre, n) heros choisir(s, id) prixObole resteEchange echanger compteurs reelles relire`. État : `s.guilde.appel` = `{ ouvert, oboles, n, u, l, d, gu, gl, gd, lauriers, jour, ech, echJ }` (`u`, `l`, `d` : appels depuis le dernier Unique, le dernier Légendaire, le dernier Divin ; `gu`, `gl`, `gd` : le prochain est à l'honneur). Événement `appel:oboles` { n, de }.

## 13. Les ombres (`src/data/recrues-ombres.js`, `src/engine/ombres.js`)

La Compagnie des Ombres, ce sont treize personnages peints par l'auteur du jeu (deux Divins, onze Légendaires), et ce qu'ils savent faire : **relever l'ombre d'un monstre vaincu**.

- **Ouverture** : un seul membre de la Compagnie dans la guilde suffit (`J.ombres.ouvert`).
- **Une ombre tombe** : un monstre de la chasse la laisse une fois sur quatre-vingts environ, un chef de vague une fois sur trois, un gardien toujours. Trois attendent au plus ; celle d'un gardien prend la place d'une petite, jamais l'inverse. Rien ne presse : elles attendent, page fermée comprise.
- **La relever** : trois essais, une chance écrite (50 % ; 30 % pour un gardien ; +4 points par membre de la Compagnie, 90 % au plus). Au troisième échec elle s'efface, et une autre viendra. Avec Corvin dans la guilde (`releve-les-ombres`), tout se fait seul, même pendant une absence.
- **Les grades** : relever plusieurs fois la même espèce la fait monter, de Reflet à Nuit pleine (1, 3, 7, 15, 30 fois ; 1, 2, 3, 5, 8 pour un gardien). Au plus haut, l'espèce ne laisse plus rien. Chaque grade donne des dégâts à Ilan, pour toujours.
- **Celle qui veille** : une ombre au choix se bat à côté d'Ilan, en plus de ses compagnons, à la chasse comme devant un boss (`garde`). Elle entre dans `J.combat` comme un ami dont l'identifiant est `ombre:<espèce>`.
- La renaissance garde l'armée : elle est à la guilde.

État : `s.guilde.ombres` = `{ l: { espèce: fois }, file: [{ k, e }], garde }` (`e` : essais déjà faits). Compteur `s.compteurs.ombres` (condition d'énigme `ombres n`). Événements : `ombre:reste`, `ombre:levee` { k, n, grade, monte, neuve, seule }, `ombre:rate` { k, reste }, `ombre:garde`.
API : `J.ombres` = `ouvert liste nb bonus file chance relever(s, i) garder(s, k) combien grade suivant fiche zone gardien nom especes`.

## 14. Les noms (`src/data/noms.js`, `src/engine/noms.js`)

Tous les personnages peuvent changer de nom, sauf Ilan.

- **Pour soi** : dans le jeu, le crayon sur la fiche d'un membre (feuille `nom`), ou toute la liste dans les réglages (feuille `noms`). Les noms sont dans la partie, `s.noms[id]` ; ils survivent à la renaissance et à « Recommencer à zéro ».
- **Pour tous les joueurs** : `src/data/noms.js`, une ligne `identifiant = nom` par personnage. C'est exactement ce que donne le bouton « Copier ma liste » : changer les noms dans le jeu, copier, coller dans le fichier. Il ne compte pas dans l'empreinte de la version et le jeu installé le relit à chaque ouverture : inutile de relancer `outils/livrer.js` après l'avoir changé.
- **Comment** : le nom est écrit dans les données (`DATA.recrue`, `DATA.clients`, `DATA.rivaux`), où tout le jeu le lit. Les phrases des autres qui le citent sont réécrites aussi, élisions comprises (« d'Ulysse » devient « de Zeus »). Un nom qui est aussi un mot ordinaire (Brume) n'est pas reconnu en début de phrase. `J.noms.appliquer(s)` est appelé par `UI.prendre` ; les fiches d'origine reviennent à l'identique.

API : `J.noms` = `appliquer(s) changer(s, id, nom) coller(s, texte) effacer(s) liste(s) lire(texte) ecrire(noms) premier(id) base(id) court(id) petit(nom)`.

## 15. Les quêtes de légende (`src/data/quetes.js`, `src/engine/quetes.js`)

**L'Appel appelle une légende, mais une légende ne suit pas n'importe quel forgeron.** Tous les Légendaires et tous les Divins (sauf Orvane et Azrel, qui ont leur propre histoire) se gagnent par une quête ; du Commun à l'Unique, rien ne change.

- **Ouvrir** : l'Appel, des lauriers, ou l'énigme du héros. Les énigmes résolues attendent dans `guilde.file` ; elles ouvrent d'elles-mêmes trois quêtes à la fois (`enigmes`), au rythme des voies spéciales, et le joueur peut ouvrir les autres lui-même (`Q.pretes`, `Q.repondre`). La force de l'adversaire est fixée ce jour-là : on peut donc la dépasser.
- **1. L'épreuve** : deux ou trois conditions liées à son mythe, écrites dans la même langue que les énigmes (`J.guilde.CONDITIONS`), avec si besoin un « quand » : `'tues 60000 | arme masse'`, `'parades 40 | heure 22 5'`, `seul`, `sans casque`, `zone 1`, `lune`. Seul compte ce qui se fait depuis l'ouverture ; une renaissance n'efface rien ; une absence compte, à sa juste part pour les heures du jour. Toutes les épreuves avancent ensemble.
- **2. La pièce** : une pièce à forger pour lui, dans un métal et une qualité donnés (Unique pour un Légendaire, Légendaire pour un Divin, jamais plus que ce que le joueur sait forger). Elle prend un nom, il la porte pendant le duel, et elle entre avec lui dans la guilde. Une œuvre n'est jamais prise sans confirmation.
- **3. Le duel** : contre lui, avec son vrai corps, chez lui (`decor`), sans aucun compagnon. Trois attaques à lui, une règle (`regles` : se relève, vole la ferveur, attaque deux fois…), une faille. Perdre ne coûte rien et laisse une trace (`k`, 25 à 30 % de ce qu'on lui a pris) ; chaque regravure en ajoute une petite ; le tout ne dépasse pas 42 %.
- **Gagner** : il entre (`'quete'`), avec sa pièce et ses regravures ; des oboles et du renom.
- **Une partie d'avant les quêtes** garde tous ses héros ; ceux qui attendaient déjà à la porte entrent comme promis.

**Écrire une quête** : `q(id, nom, [conditions], [trois phrases], [emplacement, nom de la pièce ≤ 18 signes], [trois coups], règle, faille, [s'il gagne, s'il perd])`. Un coup s'écrit comme il se frappe : `'La foudre tombe : n..n'`, un signe tous les cinquièmes de seconde (`n` normal, `l` lourd, `s` dans le noir, `f` feinte). Contrôles : `tests/test-quetes.js`, `tests/test-textes.js`.

État : `s.guilde.quetes[id]` = `{ o, v, z, a, c, p, k, n, g, neuf }` (en tête de `src/engine/quetes.js`). Événements : `quete:ouverte` { id, via }, `quete:acte` { id, acte, objet }, `quete:gagnee` { id, gains }, et pendant le duel `legende:releve`, `legende:soif`.
API : `J.quetes` = `def demande fiche ouverte ids conditions zone ouvrir enigmes pretes repondre regraver suivre offrande pieces offrir adversaire duelliste pret defier liste nb avance pastille vue relire`.

## 16. Objectifs d'équilibre

- Guilde fondée vers 12-18 min ; 3 recrues dans les 10 minutes qui suivent ; 8 à 10 à la fin de la première heure sans l'Appel, 25 à 40 avec ; 20 à 25 après une journée sans l'Appel, une soixantaine avec ; ensuite 10 à 20 appels par jour ; la moitié du Registre vers 3-4 semaines ; tout en plusieurs mois.
- Première légende conquise vers le jour 7, puis une tous les un à cinq jours (Légendaires) : mesures de `tests/robot.js`, qui ne cherche pourtant pas à réussir les épreuves. Un Divin doit prendre une à deux semaines à qui s'en occupe vraiment (estimation, d'après ce que fait le robot en un jour).
- L'histoire principale garde son rythme à ± 15 % (mesures de `tests/robot.js`).
- Toujours quelque chose à faire en ouvrant le jeu après 3 h, jamais plus de cinq minutes obligatoires.
- Le joueur qui équipe bien ses membres va nettement plus vite que celui qui les laisse nus.
