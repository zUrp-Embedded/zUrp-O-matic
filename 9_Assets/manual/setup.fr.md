---
date: 2027-01-02
last-revision: 2027-01-02
status: actif — les étapes de l'installation du moteur dans une organisation GitHub, en français
derived-from: zurp-o-matic/INSTALL.fr.md, by node scripts/manual.mjs --write — not edited by hand
referenced-by: 9_Assets/zurp.yml
---

Un agent qui installe le moteur au nom d'un humain lit d'abord ses [consignes](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/FOR-AGENTS.fr.md).

Chaque § est une section du [guide de mise en place](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md), qui donne le détail de l'étape
et ses commandes.

## Prérequis

| Prérequis | Valeur |
|---|---|
| Organisation | Sur GitHub, projets dans des dépôts publics |
| Site | Astro, dans un dépôt de l'organisation. Cas le plus simple : `<org>.github.io` |
| Node | Version minimale : [§ 2, « Dépendances npm »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#dépendances-npm) |

## Installation

1. Créer le dépôt public du site, `<org>.github.io` dans le cas courant, et le cloner. Le site y est commité sans être poussé avant l'étape 15 ([§ 2, « Créer le dépôt du site »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#créer-le-dépôt-du-site)).
2. Télécharger la [dernière release](https://github.com/zUrp-Embedded/zUrp-O-matic/releases/latest) du moteur, vérifier sa somme, et déballer le dossier `zurp-o-matic/` à la racine du site ([§ 2, « Où prendre le moteur »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#où-prendre-le-moteur)).
3. Déclarer les dépendances npm du moteur dans le `package.json` du site ([§ 2, « Installation du moteur »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#installation-du-moteur)).
4. Écrire la version de Node dans `.node-version`, à la racine du site ([§ 2, « La version de Node »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#la-version-de-node-node-version)).
5. Écrire la configuration, `zurp-o-matic.yml`, à la racine du site ([§ 3](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#3-la-configuration-de-lorganisation), clés au [§ 11](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#11-référence--chaque-clé-de-la-configuration)).
6. Brancher le moteur dans Astro ([§ 4](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#4-brancher-le-moteur-dans-le-site-astro)), et copier les deux pages du site ([§ 4, « L'accueil »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#laccueil-srcpagesindexastro), [§ 4, « La page d'un projet »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#la-page-dun-projet-srcpagesslugastro)).
7. Construire le site hors ligne avec `ZURP_CATALOG=simulator` ([§ 5](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#5-le-build-hors-ligne-la-porte-de-publication-le-mode-strict)).
8. Copier `zurp-o-matic/setup/deploy.yml`, du dossier installé, en `.github/workflows/deploy.yml` ([§ 6](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#6-le-workflow-de-déploiement)).
9. Activer GitHub Pages ([§ 7.1](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#71-pages)).
10. Créer le dépôt public `<org>/.github` ([§ 7.2](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#72-le-dépôt-du-readme-de-lorganisation-orggithub-public)).
11. Créer le secret `README_SYNC_TOKEN`, un jeton qui pousse dans `<org>/.github` ([§ 7.3](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#73-readme_sync_token--le-déploiement-pousse-dans-orggithub)).
12. Créer le secret `ZURP_SITE_DISPATCH`, un jeton qui prévient le site ([§ 7.4](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#74-zurp_site_dispatch--les-membres-préviennent-le-site)).
13. Noter les dates d'expiration des deux jetons ([§ 7.5](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#75-expiration-et-renouvellement)).
14. Créer le dépôt du projet d'homologation, seedfault ([§ 8.1](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#81-avant-lui--seedfault-un-membre-pour-homologuer-linstallation)).
15. Pousser le site sur `main` : ce premier push lance le premier déploiement ([§ 8.2](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#82-le-déploiement)).
16. Vérifier le résultat ([§ 8.2](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#82-le-déploiement), [§ 8.3](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#83-linstallation-homologuée-et-seedfault-retiré)), puis finir le site avec sa check-list ([§ 8.4](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#84-la-check-list-dun-site-fini)).
17. Envoyer les projets vers le guide des membres, `readme-kit/README.md` dans `<org>/.github` ([§ 9](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#9-les-membres)).

La suite, du déploiement à l'ajout d'un projet : [Utiliser zurp-o-matic](usage.fr.md).

## Mise à jour du moteur

Les étapes sont au [§ 10 du guide](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#10-mettre-à-jour-le-moteur). Les changements de chaque
version, et ce qu'un site doit faire pour la prendre, sont dans le [changelog](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/CHANGELOG.fr.md).
