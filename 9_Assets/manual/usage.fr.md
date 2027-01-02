---
date: 2027-01-02
last-revision: 2027-01-02
status: actif — ce que fait le moteur une fois installé, et comment ajouter un projet, en français
derived-from: zurp-o-matic/USAGE.fr.md, by node scripts/manual.mjs --write — not edited by hand
referenced-by: 9_Assets/zurp.yml
---

Ce document suit l'[installation](setup.fr.md). Chaque § est une section du
[guide de mise en place](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md), la référence, qui appelle « membre » un projet de
l'organisation.

## Éléments

| Élément | Fonction |
|---|---|
| Fiche | Déclare un projet : nom, section, statut, champs de l'organisation |
| Configuration | Déclare les champs, les sections, les statuts et les exigences de chaque nature de projet |
| Build | Lit les dépôts, valide les fiches, donne le catalogue au site |
| Rapport | Liste les projets publiés, les problèmes et les écarts avec le déploiement précédent |
| Contrôle dans la CI du projet | Lit le projet avec le code du moteur à chaque exécution de la CI, avant la publication |
| Workflow de signal | Prévient le site que le projet a changé |
| Kit README | README de l'organisation, guide des membres, blocs pour les README des projets |

## Mise à jour du catalogue

| Changement dans le dépôt du projet | Résultat au déploiement suivant |
|---|---|
| Fiche ajoutée | Projet ajouté au catalogue |
| Fiche modifiée | Entrée mise à jour |
| Release publiée | Entrée mise à jour |
| Fiche retirée | Projet retiré du catalogue |

Après l'installation, aucune commande n'est lancée à la main : le workflow de signal du projet lance le
déploiement. Il part à un push sur `main` d'un fichier que lit le site, et à une release publiée,
dépubliée ou supprimée. Les autres déclencheurs :
[§ 6, « Déclencheurs »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#déclencheurs).

## Rapport

Tous les problèmes sont dans le journal du build, dans le résumé du job sur GitHub Actions, et dans
`zurp-o-matic/report.md` de `<org>/.github`. GitHub limite le nombre d'annotations de l'exécution
([§ 9, « Membres en décalage avec le kit »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#membres-en-décalage-avec-le-kit)).

| Élément | Ce que le rapport en dit |
|---|---|
| Projet publié | Dépôt, manuel, fichiers de release |
| Problème | Dépôt, endroit (release, fichier ou champ), raison |
| Écart avec le déploiement précédent | Projets disparus, releases disparues ou plus anciennes |
| Écart avec le kit README | Blocs ou workflow de signal absents ou modifiés, ligne du contrôle trouvée dans aucun workflow |

## Contrôle dans la CI du projet

| Cas | Résultat |
|---|---|
| Problème qui écarte le projet du catalogue | Échec |
| Tout autre problème | Avertissement |

Les problèmes qui écartent un projet :
[§ 5, « Ce qui écarte un membre »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#ce-qui-écarte-un-membre).

## Ajout d'un projet

Les fichiers et les blocs à copier sont dans `readme-kit/` de `<org>/.github`
([§ 1](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#fichiers-écrits-dans-acme-toolsgithub)).

1. Copier l'exemple de fiche dans le dépôt du projet.
2. Remplir la fiche.
3. Copier le squelette d'un README en `README.md`.
4. Copier le workflow de signal en `.github/workflows/zurp-site.yml`.
5. Copier le workflow du contrôle en `.github/workflows/zurp-check.yml`. Si le projet a déjà une CI, coller l'étape de CI du contrôle dans celle-ci à la place.
6. Coller le bloc de pied de page à la fin du README.
7. Après la première publication du projet, coller son bloc d'en-tête en haut du README.

Chaque fichier et chaque bloc est copié une fois. Seul le bloc d'en-tête est à recoller, dans le cas que
donne le [§ 9](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#contenu-du-guide).

## Où trouver le reste

| Sujet | Document |
|---|---|
| Étapes du déploiement | [§ 6, « Jobs »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#jobs) |
| Mode strict | [§ 5, « Le mode strict »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#le-mode-strict) |
| Fichiers du kit README | [§ 1, « Fichiers écrits »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#fichiers-écrits-dans-acme-toolsgithub) |
| Gabarits du kit README, et sa langue | [§ 3, « Les gabarits du kit README »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#les-gabarits-du-kit-readme) |
| Valeurs que reçoit chaque gabarit (Mustache) | Front matter de chaque gabarit, dans [`zurp-o-matic/readme-kit/`](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic/readme-kit) |
| URL du site que cite le kit README | [§ 4, « Lire le catalogue »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#lire-le-catalogue). Une URL absente du site construit arrête le déploiement, rien n'est publié |
| Clés de la configuration | [§ 11](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#11-référence--chaque-clé-de-la-configuration) |
| Mise à jour du moteur | [§ 10](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md#10-mettre-à-jour-le-moteur) |
| Règles pour un projet | Guide des membres, `readme-kit/README.md` dans `<org>/.github` |
