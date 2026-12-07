---
date: 2026-12-05
last-revision: 2026-12-07
status: active — la note d'installation de zurp-o-matic pour une organisation, son onglet Setup sur le site de zUrp Embedded, en français
referenced-by: 9_Assets/zurp.yml (la fiche dont c'est le manuel), overview.fr.md, usage.fr.md
---

## Avant de commencer

Voici le chemin, en quelques étapes. Chacune est racontée en entier, avec ses raisons et ses options,
dans [le guide de mise en place](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md),
à la section citée (§).

Il vous faut une organisation GitHub dont les projets sont des dépôts publics, un site Astro dans un
dépôt de cette organisation — le plus simple est `<org>.github.io` —, et Node 24 ou plus récent.

## Le chemin

1. **Le moteur dans le site** : copiez le dossier
   [`zurp-o-matic/`](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic) en entier
   à la racine du site, sans jamais en modifier un fichier, et déclarez ses dépendances npm dans le
   `package.json` du site (§ 2).
2. **La configuration**, `zurp-o-matic.yml` à la racine du site : tout ce qui est propre à
   l'organisation (§ 3 ; chaque clé au § 11).
3. **Le branchement dans Astro**, vérifié hors ligne avec `ZURP_CATALOG=simulator` (§ 4, § 5).
4. **Le déploiement** : copiez
   [`deploy.yml`](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/deploy.yml)
   en `.github/workflows/deploy.yml` (§ 6).
5. **Sur GitHub** : Pages, le dépôt public `<org>/.github`, et les deux jetons, `README_SYNC_TOKEN` et
   `ZURP_SITE_DISPATCH`, qui expirent (§ 7).
6. **Le premier déploiement**, et ce qu'il faut y vérifier (§ 8).
7. **Les projets** : envoyez-les vers leur guide, que le kit écrit dans `<org>/.github` (§ 9 ;
   voir aussi [Usage](usage.fr.md)).

## Mettre le moteur à jour

Remplacez le dossier `zurp-o-matic/` en entier, jamais un fichier : le déploiement le vérifie contre
son manifeste et s'arrête sur une différence. Comparez ensuite votre `deploy.yml` à celui de
référence (§ 10).
