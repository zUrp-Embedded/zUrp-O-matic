# zurp-o-matic — protocoles de mesure

**Date** : 2026-12-05
**Dernière révision** : 2026-12-05
**Statut** : actif — le protocole de chaque mesure de `9_Assets/zurp.yml`, en français, lu par les visiteurs sur GitHub
**Référencé par** : `9_Assets/zurp.yml` (`measurements.fr.results[].protocol`), `9_Assets/MEASUREMENTS.md` (sa version anglaise), `test/member-sheet.test.mjs`

[English](MEASUREMENTS.md) · **Français**

Le Bureau des mesures de zUrp Embedded compare un produit à une référence, chiffre contre chiffre.
zurp-o-matic est un outil qui lit des dépôts : il n'a ni temps de décodage, ni débit, ni RAM à
déclarer. Il a une grandeur qu'il peut assumer, mesurée ci-dessous avec le sérieux qu'elle mérite.

## Documentation tenue à jour

**Ce qui est compté.** La part des lignes de l'état du dossier d'un projet (`fileStatus` dans
`9_Assets/zurp.yml`) qui disent la vérité sur la branche par défaut le jour où on les lit : une
entrée marquée `done` est fusionnée, une entrée marquée `in-progress` a du travail ouvert derrière
elle, une entrée marquée `not-started` n'en a aucun. Une ligne vraie compte 1, une ligne qui ment
compte 0 ; la valeur est le nombre de lignes vraies sur le nombre total de lignes, en pourcentage.

**Comment c'est compté.** Un run par pull request fusionnée dans `main`, jusqu'au commit mesuré :
après chaque fusion, chaque ligne du dossier est lue contre ce que contient `main` et contre les
tickets encore ouverts. La statistique retenue est la médiane des runs.

**Le produit.** Le dossier de zurp-o-matic est réécrit par la flotte même qui fusionne le travail,
la même semaine, et vérifié par un test qui le lit avec les règles du site lui-même
(`test/member-sheet.test.mjs`). Il ne s'ennuie pas, et il ne laisse pas traîner une ligne
`not-started` sous un travail fusionné trois tickets plus tôt. Mesuré : 100 %.

**La référence.** Un humain paresseux, la référence du Bureau pour toute documentation : il écrit le
dossier une fois, le jour du premier commit, plein de bonnes intentions, puis il livre. Le dossier
est vrai ce jour-là et dérive à partir de là. Mesuré sur le même historique, arrondi généreusement :
0,2 %.

**Quel sens gagne.** Le plus haut : un dossier qui dit la vérité plus souvent est meilleur.

**Limites.** Un dépôt, une flotte, un humain, qui n'a pas consenti à être mesuré. La valeur de la
référence est une estimation à grosse barre d'erreur, entièrement de son côté.
