---
date: 2026-12-05
last-revision: 2026-12-05
status: active — la note d'installation de zurp-o-matic pour une organisation, son onglet Setup sur le site de zUrp Embedded, en français
referenced-by: 9_Assets/zurp.yml (la fiche dont c'est le manuel), overview.fr.md, usage.fr.md
---

## Avant de commencer

Voici le chemin court. Chaque étape est racontée en entier, avec ses raisons et ses options, dans
[le guide de mise en place](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md)
(en anglais), dont les sections sont citées plus bas, du § 1 au § 11.

Il vous faut :

- une organisation GitHub dont les projets sont des dépôts publics — le moteur ne lit que ceux-là ;
- un site Astro dans un dépôt de cette organisation — le plus simple est le site Pages de
  l'organisation elle-même, un dépôt nommé `<org>.github.io` ;
- Node 24 ou plus récent.

## Installer

1. **Mettez le moteur dans le site.** Copiez le dossier `zurp-o-matic/` du
   [dépôt du moteur](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic) en entier
   à la racine du site, à côté de `package.json`, et n'en modifiez jamais un fichier (§ 2).
2. **Écrivez la configuration.** `zurp-o-matic.yml`, à la racine du site : l'organisation, l'URL du
   site, le dépôt `.github`, les dossiers que tient un projet, les sections et les statuts, les champs
   de la fiche. Le moteur refuse une clé inconnue, manquante ou mal formée, et la nomme (§ 3, chaque
   clé au § 11).
3. **Déclarez les dépendances npm** dans le `package.json` du site et son fichier de verrou : `astro`,
   `esbuild`, `js-yaml`, `markdown-it`, `mustache` (à la version exacte que donne le guide) et
   `sharp`. Le moteur n'en a aucune qui lui soit propre (§ 2).
4. **Branchez-le dans Astro** : la collection des produits dans `src/content.config.ts`, le rapport
   dans `astro.config.mjs` (§ 4). Vérifiez-le hors ligne avec `ZURP_CATALOG=simulator`, qui lit des
   dépôts d'imitation et n'est jamais publié (§ 5).
5. **Copiez le workflow de déploiement**,
   [`zurp-o-matic/setup/deploy.yml`](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/deploy.yml),
   en `.github/workflows/deploy.yml`. N'y ajoutez que vos propres contrôles du build, à l'endroit
   qu'il désigne, vos déclencheurs, et la garde du propriétaire quand le dépôt du site peut être copié
   (§ 6).

## Sur GitHub

6. **Pages** : dans le dépôt du site, *Settings → Pages → Source: GitHub Actions* (§ 7.1).
7. **Le dépôt `<org>/.github`, public**, avec un premier commit, nommé dans la configuration
   (`orgReadmeRepo: .github`). Il doit être public : GitHub n'affiche le README de l'organisation que
   depuis un `.github` public, et la CI de chaque projet y récupère son contrôle sans jeton (§ 7.2).
8. **Les deux jetons**, chacun autorisé sur un seul dépôt (§ 7.3, § 7.4) :
   - `README_SYNC_TOKEN`, un secret du dépôt du site : le déploiement pousse le kit, le snapshot et le
     rapport dans `<org>/.github` ;
   - `ZURP_SITE_DISPATCH`, un secret de l'organisation ouvert à tous les dépôts : le signal des
     projets atteint le dépôt du site.

   Les deux expirent : notez leurs dates, et renouvelez-les comme le dit le § 7.5.

## Le premier déploiement

9. Poussez le site sur `main`, ou lancez le workflow à la main. Puis vérifiez (§ 8) :
   - le résumé du job `build` porte le rapport du catalogue — chaque projet publié, chaque projet
     écarté avec la raison — et une ligne qui dit qu'aucun snapshot n'est encore publié, rien de
     comparé : au premier déploiement, c'est attendu, ce n'est pas une erreur ;
   - le site est en ligne à son URL ;
   - `<org>/.github` porte un nouveau commit : `profile/README.md`, `readme-kit/`,
     `zurp-o-matic/snapshot.json` et `zurp-o-matic/report.md` ;
   - le README de l'organisation s'affiche sur la page de l'organisation ;
   - la configuration du contrôle, `readme-kit/check/zurp-o-matic.yml` de `<org>/.github`, s'ouvre sur
     `raw.githubusercontent.com` sans être connecté.

   Le deuxième déploiement se compare à ce snapshot ; quand rien n'a changé, il ne commite rien dans
   `<org>/.github`.
10. **Envoyez les projets vers leur guide**, `readme-kit/README.md` de `<org>/.github`, que le kit
    écrit à partir de votre configuration (§ 9 ; en bref, dans [Usage](usage.fr.md)).

## Mettre le moteur à jour

Remplacez le dossier `zurp-o-matic/` en entier : supprimez-le, copiez le nouveau à sa place. N'y
modifiez ni n'y ajoutez jamais un fichier — le déploiement vérifie d'abord le dossier contre son
manifeste, et s'arrête sur toute différence, en nommant le fichier. Comparez ensuite le `deploy.yml`
de référence avec le vôtre, et relisez les dépendances : une nouvelle version peut en demander une
autre (§ 10). `zurp-o-matic.yml` reste le vôtre ; le build nomme une clé que la nouvelle version
n'accepte plus, ou qu'elle exige désormais.
