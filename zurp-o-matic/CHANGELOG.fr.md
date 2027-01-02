# Changelog de zurp-o-matic

**Date** : 2026-12-30
**Dernière révision** : 2027-01-02
**Statut** : actif — ce qui change dans chaque version du moteur, et ce qu'un site fait pour la prendre, en français
**Référencé par** : `zurp-o-matic/setup/README.fr.md` (§ 10), `zurp-o-matic/INSTALL.fr.md`, le `README.fr.md` du dépôt du moteur, son manuel français (`9_Assets/manual/`), `zurp-o-matic/CHANGELOG.md` (sa version anglaise)

[English](CHANGELOG.md) · **Français**

| Élément | Valeur |
|---|---|
| Ordre | Version la plus récente en premier |
| Étapes de toute mise à jour | [Guide de mise en place](setup/README.fr.md#10-mettre-à-jour-le-moteur), § 10 |
| Actions d'une version | Pour un site qui a la version précédente. Elles s'ajoutent aux étapes du § 10 |
| Plusieurs versions d'un coup | Actions de chaque version, de la plus ancienne à la plus récente. Un seul build et un seul premier déploiement pour toutes |
| Dépendance npm, clé de configuration, fichier du kit README, contrat du snapshot | Inchangés quand la version ne les nomme pas |

## v1.5.1

### Changements

| Élément | Changement |
|---|---|
| `buildStamp()` de `zurp-o-matic/build-stamp.mjs` | Nouvelle clé `version` : la version du moteur installé. Les autres clés ne changent pas |
| Guide de mise en place, § 4 | Nouveau pied de page d'exemple : la date et le commit du site, puis la version du moteur. Avant : le commit du site se lisait comme la version du moteur |
| Guide de mise en place, § 4 | `url` et `sha256` d'un fichier d'`artifacts` : quand ils valent `null` |
| Guide de mise en place, § 5 et § 9 | Ligne du contrôle dans `.github/workflows/zurp-site.yml` : aucune requête de plus, 5 par membre |
| Guide de mise en place, § 5 | `bundle.mjs` rend aussi le code 1 sur un argument inconnu |
| Guide de mise en place, § 7.1 | Pages par l'API sur un dépôt vide : ce qui a été essayé, et ce qui vient de la documentation de GitHub |
| Guide de mise en place, § 8.1 | Nouveau : derrière un proxy, `seedfault.mjs` demande `NODE_USE_ENV_PROXY=1` |
| Guide de mise en place, § 8.4 | Nouveau : la commande qui dit si chaque dépôt public a son image d'aperçu |

### Actions

Aucune action obligatoire. Un site qui a copié l'ancien pied de page du § 4 peut prendre le nouveau.

## v1.5.0 — 2027-01-02

### Changements

| Élément | Changement |
|---|---|
| Guide de mise en place, § 4 | Nouveau : deux pages entières à copier, l'accueil `src/pages/index.astro` et la page d'un projet `src/pages/[slug].astro`. Avec la configuration du § 3, elles font un site complet |
| Guide de mise en place, § 4 | Nouveau : les champs d'un produit qu'une page peut lire, ceux de sa release, de sa licence, de son manuel et de ses images compris, chacun avec sa valeur en cas d'absence |
| Guide de mise en place, § 4.4 | Sa page est désormais celle du § 4, qui montre une seule langue. Le module `src/lib/manual.mjs` ne change pas |
| Installation, `zurp-o-matic/INSTALL.fr.md` | L'étape qui branche Astro mène aux deux pages |
| Installation, `zurp-o-matic/INSTALL.fr.md` | Nouvelle première étape : créer le dépôt du site. Son premier push vient après Pages, les deux jetons et seedfault |
| Consignes pour un agent, `zurp-o-matic/FOR-AGENTS.fr.md` | Nouveau : le plan à faire accepter, ce que fait l'agent et ce que fait l'humain, comment présenter un jeton, le compte rendu. En anglais : `zurp-o-matic/FOR-AGENTS.md` |
| Licence, `zurp-o-matic/LICENSE` | Nouveau : le texte de la licence du moteur, GPL-3.0-or-later, est dans le dossier livré |
| Guide de mise en place, § 2 | Nouveau : créer le dépôt du site. Les commandes qui prennent le moteur portent son adresse : plus rien à remplacer. Le cas d'une release sans fichiers joints est retiré |
| Guide de mise en place, § 7.1 | Nouveau : régler Pages sur un dépôt encore vide |
| Guide de mise en place, § 7.3 et § 7.4 | Formulaires préremplis à 365 jours. Avant : 90. Nouveau : l'adresse du formulaire de chaque secret, et le retrait du droit `admin:org` de `gh` après usage |
| Guide de mise en place, § 8.3 et § 10 | Visibilité de seedfault : par les réglages de son dépôt. La commande `gh` est une variante, à partir de `gh` 2.61.0 |
| Guide de mise en place, § 8.4 | Ce que l'agent change sur GitHub est dans le plan accepté par l'humain |
| Releases du moteur | Les notes de chaque release mènent à l'installation, à la mise à jour et au changelog de sa version |
| Versions d'avant la `v1.5.0` | Ne sont plus téléchargeables. Un site qui en a une la garde, et se met à jour comme avant |

### Actions

Aucune action obligatoire : la version n'ajoute que de la documentation et le texte de la licence.

## v1.4.0 — 2027-01-02

### Changements

| Élément | Changement |
|---|---|
| Installation, `zurp-o-matic/INSTALL.fr.md` | Nouveau : les prérequis et les étapes de l'installation, en une page. Chaque étape mène à la section du guide qui la détaille. En anglais : `zurp-o-matic/INSTALL.md` |
| Utilisation, `zurp-o-matic/USAGE.fr.md` | Nouveau : les éléments du moteur, la mise à jour du catalogue, le rapport, le contrôle d'un projet, l'ajout d'un projet. En anglais : `zurp-o-matic/USAGE.md` |
| Guide de mise en place | Mène à ces deux documents, en tête |
| Guide de mise en place, § 5 | Nouveau : les commandes du moteur et leurs codes de sortie, les requêtes d'un build à l'API de GitHub, ce qui se passe quand GitHub ne répond pas ou que le quota est épuisé, les limites |
| Guide de mise en place, § 11 | Nouveau : les champs du moteur dans une fiche |

### Actions

Aucune action : la version n'ajoute que de la documentation.

## v1.3.0 — 2027-01-02

### Changements

| Élément | Changement |
|---|---|
| Page 404 | Nouveau : un site sans `404.html` à la racine du site construit est publié avec celle du moteur. Elle montre le nom de l'organisation et un lien vers l'accueil, en français et en anglais. Avant : la page de GitHub |
| Site qui a sa propre page 404, `src/pages/404.astro` ou `public/404.html` | Publiée telle quelle |
| Workflow de référence `zurp-o-matic/setup/deploy.yml` | Nouvelle étape « Page 404 (the engine's, when the site has none) », qui lance `node zurp-o-matic/not-found.mjs` |
| Guide de mise en place, § 4 | Nouveau : la page 404, et comment écrire celle du site |
| Guide de mise en place, § 8.4 | Point « Page 404 » : la page du site ou celle du moteur. Avant : `src/pages/404.astro` exigé |

### Actions

| Cas | Action |
|---|---|
| Site sans page 404 à lui | Copier l'étape « Page 404 (the engine's, when the site has none) » de `zurp-o-matic/setup/deploy.yml` dans le `.github/workflows/deploy.yml` du site, entre les contrôles propres du site et le kit README. Ses pages ne changent pas |

## v1.2.0 — 2027-01-02

### Changements

| Élément | Changement |
|---|---|
| seedfault | N'est plus livré avec le moteur : `node zurp-o-matic/seedfault.mjs --out <dossier>` télécharge sa dernière release et l'écrit pour l'organisation. Une nouvelle release de seedfault ne demande pas de nouvelle version du moteur |
| Réseau | La commande lit `github.com`, sans jeton. Un téléchargement qui échoue donne une ligne d'erreur, le code de sortie 1, et rien n'est écrit |
| Mise à jour de seedfault | `--out` accepte aussi le clone du dépôt `seedfault` de l'organisation, sans modification non commitée : son contenu devient celui d'une installation neuve. Avant : un dossier absent ou vide seulement |
| Champ `icon` d'une fiche | Nouveau, facultatif : image du projet dans le README d'organisation, à la place de l'affiche. Mêmes règles que `poster`. Il peut nommer le même fichier que `poster` ou `readmeImage` |
| Tableaux du README d'organisation, gabarit `projects-table.md` du moteur | Montrent l'icône, sinon l'affiche. La ligne d'un projet sans icône ne change pas |
| Image de `icon` absente ou indécodable | Le projet est publié sans elle. Le rapport dit `icon-left-out`, qui fait échouer le mode strict. Le contrôle d'un membre le dit dans les mêmes mots, en avertissement |
| Produit livré au site | A `icon` dans la collection `repoProducts` : une image locale comme `poster`, ou `null`. Le snapshot a `iconPath` et `iconFile`, et le fichier d'origine est dans `.zurp-catalog/icons/` |
| Gabarits `product-header.md`, `org-readme.md` et `projects-table.md` | Reçoivent `iconPath`, le chemin de l'icône dans le dépôt du membre, vide sans icône. Le `product-header.md` du moteur ne la montre pas |
| Contrat du snapshot | 16. Avant : 15 |
| Guide de mise en place, § 5 | Les trois images d'une fiche : où chacune est montrée, et ce que le site en reçoit |
| Gabarit `guide.md` du kit README, § 3 | Le champ `icon`, et à quoi sert chacune des trois images |
| Langue d'une page, `zurp-o-matic/lang/page.mjs` | Une page qui revient de la mémoire du navigateur (bouton Retour) montre la dernière langue choisie par le lecteur. Avant : la langue dans laquelle elle avait été quittée, jusqu'à un rechargement. Le site n'a rien à changer |
| Guide de mise en place, § 2 | Avertissement de npm sur `esbuild` cité sur deux lignes, comme npm l'écrit |
| Guide de mise en place, § 8.3 | Pour retirer seedfault : passer son dépôt en privé. Avant : le supprimer |
| Guide de mise en place, § 10 | Nouveau : valider une mise à jour du moteur avec seedfault |

### Actions

| Cas | Action |
|---|---|
| Tout site | Reconstruire le site : un snapshot du contrat 15 est refusé |
| Premier déploiement | Aucune : le rapport dit `comparison-impossible`, parce que le snapshot publié a le contrat d'avant. L'avis disparaît au déploiement suivant |
| `icon` déclaré dans `sheetFields` | Le retirer de `sheetFields` : le champ est au moteur, et la configuration est refusée avec lui. Les fiches des membres ne changent pas |
| Site qui lit lui-même l'image de `icon` | Prendre le fichier du moteur : `icon` dans la collection `repoProducts`, désormais une image locale et non plus le texte de la fiche, ou `.zurp-catalog/icons/<iconFile>` pour un script. Le module de lecture du site peut partir, avec ses contrôles et ses tests |
| Site qui sert l'icône à une adresse à lui, `brand/icons/<slug>.webp` par exemple | Garder cette adresse : seule la source de l'image change. Le moteur ne la redimensionne pas |
| Module d'interprétation qui contrôle `icon` | Retirer ce contrôle : le moteur le fait, et le produit n'a plus le texte du champ |
| Organisation dont les gabarits lisent `icon` | Y lire `iconPath` à la place, `{{#iconPath}}` pour `{{#icon}}` : le kit échoue sur `icon`, qui n'est plus une valeur du produit. L'adresse de l'image sur le site ne change pas |
| Organisation qui a son propre `projects-table.md`, sans icône | Y ajouter `iconPath`, comme ci-dessous. Sans lui, l'icône n'apparaît jamais dans le README d'organisation |
| Organisation qui a son propre `guide.md` | Y ajouter le champ `icon`, et à quoi sert chacune des trois images. Modèle : `zurp-o-matic/readme-kit/guide.md`, § 1, § 2 et § 3 |
| Site qui tient une liste des fichiers de la suite du moteur | Ajouter `zurp-o-matic/test/seedfault-release.mjs` |
| Facultatif : seedfault déjà dans l'organisation | Mettre à jour son clone, et valider cette version avec lui : guide de mise en place, § 10 |

```
{{#iconPath}}<img src="{{{repo}}}/raw/HEAD/{{iconPath}}" alt="{{name}}" width="100">{{/iconPath}}
{{^iconPath}}{{#posterPath}}<img src="{{{repo}}}/raw/HEAD/{{posterPath}}" alt="{{name}}" width="100">{{/posterPath}}{{/iconPath}}
```

## v1.1.0 — 2026-12-30

### Changements

| Élément | Changement |
|---|---|
| Contrôle d'un membre | Le kit README a un workflow complet, `readme-kit/zurp-check.yml`, qu'un membre copie tel quel en `.github/workflows/zurp-check.yml`. L'étape de CI, `readme-kit/member-check.yml`, est pour un membre qui a déjà une CI |
| Ligne du contrôle chez un membre | Trouvée dans tout fichier `.yml` ou `.yaml` de `.github/workflows/` et `.gitea/workflows/`. Avant : dans `.gitea/workflows/ci.yml` seulement, et un membre dont la CI est sur GitHub était toujours signalé |
| Requêtes à l'API de GitHub pour comparer un membre au kit, par build | 3 avec la ligne dans `.github/workflows/zurp-check.yml`, 4 dans `.gitea/workflows/ci.yml`. Ligne ailleurs ou absente : 4, plus 1 par dossier listé et 1 par autre workflow lu. Avant : 3 |
| Gabarits du kit README | Nouveau gabarit `check-workflow.md`, pour `readme-kit/zurp-check.yml`. Le gabarit `guide.md` reçoit aussi `check.workflow` et `check.folders` |
| Affiche non déclarée dans une fiche | Avis `poster-undeclared` : le mode strict n'échoue pas. `poster-left-out`, qui le fait échouer, ne vaut que pour une affiche déclarée dont le fichier est absent ou indécodable |
| Contrat du snapshot | 15. Avant : 14 |
| README d'organisation, gabarit `org-readme.md` du moteur | Montre `name`, `tagline` et `signature` de `files.readmeKitSiteTexts`, et la présentation de `files.readmeKitPitch`. Sans `name`, le titre reste `org`. Un autre texte non donné ne laisse aucune ligne |
| Tableaux du README d'organisation, gabarit `projects-table.md` du moteur | Même largeur dans toutes les sections. Un projet sans affiche n'a pas de case vide |
| Clé de configuration `projectSummary` | Nouvelle, facultative : champ de `sheetFields`, de type `text`, montré sous le nom de chaque projet par le gabarit `projects-table.md` du moteur |
| Paquet npm du moteur non installé | Une commande du moteur nomme le paquet, dit quoi lancer, et sort avec le code 1. Avant : l'erreur de Node et sa pile d'appels |
| Build du site | Plus d'avertissement de Vite sur l'import de `files.interpretation` |
| Fins de ligne | Le dossier du moteur a un `.gitattributes` : git garde ses octets, avec `core.autocrlf=true` aussi |
| seedfault | Version 1.0.2 : textes et mesures réécrits. Il est présenté comme le projet d'homologation du moteur |
| Releases du moteur | Le zip du dossier `zurp-o-matic/` et sa somme SHA-256 sont joints à chaque release |
| Changelog | `CHANGELOG.md` et `CHANGELOG.fr.md`, dans le dossier du moteur |
| Guide de mise en place, § 2 | Commandes qui téléchargent la dernière release, vérifient sa somme et la déballent. Cas d'une release sans fichiers joints. Avertissement de npm sur le script d'installation d'`esbuild` |
| Guide de mise en place, § 4.4 | L'exemple place aussi les images d'un manuel, et une page montre comment l'appeler |
| Guide de mise en place, § 6 et § 7 | Runs annulés par une rafale de signaux. Adresse du formulaire de chaque jeton, déjà rempli. Droit `admin:org` dont `gh` a besoin pour un secret d'organisation |
| Guide de mise en place, § 8.2 | Ce que commite chaque déploiement quand rien n'a changé : le deuxième commite encore, le troisième non. Avant : le deuxième était dit sans commit |
| Guide de mise en place, § 8.4 | Nouveau : check-list d'un site fini, ce qu'un agent fait seul et ce qu'il demande à l'humain |
| Gabarit `guide.md` du kit README, § 4 | Cas où une image du manuel est écartée, et leur effet |
| Textes | Guide de mise en place, guide des membres et commentaires du `deploy.yml` de référence mis à jour. Aucune étape de `deploy.yml` ne change |

### Actions

| Cas | Action |
|---|---|
| Tout site | Copier le dossier avec ses fichiers cachés : `.gitattributes` est nouveau, et `integrity.mjs` échoue sans lui |
| Tout site | Reconstruire le site : un snapshot du contrat 14 est refusé |
| Premier déploiement | Aucune : le rapport dit `comparison-impossible`, parce que le snapshot publié a le contrat d'avant. L'avis disparaît au déploiement suivant |
| Site qui tient une liste des fichiers de la suite du moteur | Ajouter `zurp-o-matic/test/packages.test.mjs` |
| Organisation qui a son propre `guide.md` | Y ajouter le workflow `readme-kit/zurp-check.yml`, les dossiers où la ligne du contrôle est trouvée, l'affiche non déclarée, qui n'est pas une faute, et les cas où une image du manuel est écartée. Modèle : `zurp-o-matic/readme-kit/guide.md`, « Starting a project », § 3, § 4, § 7 et § 8 |
| Organisation qui a son propre `member-check.md` | Corriger l'endroit où coller l'étape, si le gabarit ne donne que `.gitea/workflows/ci.yml` |
| Organisation dont le kit est dans une autre langue | Ajouter un `check-workflow.md` traduit au dossier `files.readmeKitTemplates`. Sans lui, ce workflow est en anglais |
| Gabarit `org-readme.md` du moteur utilisé, et `files.readmeKitSiteTexts` ou `files.readmeKitPitch` déclaré | Lire `profile/README.md` après le déploiement : ces textes y apparaissent maintenant. Pour un autre choix de textes, écrire un `org-readme.md` de l'organisation |
| Membre signalé sans la ligne du contrôle | Dans son dépôt, copier `readme-kit/zurp-check.yml` en `.github/workflows/zurp-check.yml`. S'il a déjà une CI, y coller plutôt l'étape de `readme-kit/member-check.yml` |
| Facultatif : manuels montrés sans leurs images | Reprendre l'exemple du guide de mise en place, § 4.4 |
| Facultatif : site déjà en ligne | Suivre la check-list du guide de mise en place, § 8.4 |
| Facultatif : un texte sous le nom de chaque projet dans le README d'organisation | Déclarer `projectSummary` dans `zurp-o-matic.yml` |
| Facultatif : seedfault déjà dans l'organisation | Le réécrire dans un dossier vide, `node zurp-o-matic/seedfault.mjs --out <dossier>`, puis remplacer les fichiers de son dépôt |

## v1.0.1 — 2026-12-30

### Changements

| Élément | Changement |
|---|---|
| `manualLink` | Pour la racine du dépôt, `../../` et `/./` donnent `path: ''`, comme `/`. Avant : `'.'` |
| Gabarit `guide.md` du kit README | Nouvelle aide `{{#tableCell}}…{{/tableCell}}` : écrit une valeur dans une cellule de tableau, `\|` compris |
| Textes | Guide de mise en place et guide des membres réécrits, avec les mêmes règles. Le guide des membres est publié au prochain déploiement, sauf si l'organisation a son propre `guide.md` |

### Actions

| Cas | Action |
|---|---|
| Site qui teste `'.'` dans le `path` rendu par `manualLink` | Retirer le test : la racine est `''` |
| Facultatif : organisation qui a son propre `guide.md` | Utiliser `{{#tableCell}}` pour chaque valeur écrite dans un tableau |

## v1.0.0 — 2026-12-30

### Changements

| Élément | Changement |
|---|---|
| Champ `readmeImage` d'une fiche | Nouveau, facultatif : image de l'en-tête du README du projet, à la place de l'affiche. Le site garde l'affiche. Mêmes règles que `poster` |
| Image de `readmeImage` absente ou indécodable | L'en-tête montre l'affiche, s'il y en a une. Le rapport dit `readme-image-left-out`, qui fait échouer le mode strict |
| Gabarits `product-header.md`, `org-readme.md` et `projects-table.md` | Reçoivent `readmeImagePath`, le chemin de cette image, vide sans image. Le produit livré au site l'a aussi |
| Contrat du snapshot | 14. Avant : 13 |
| Dépendance npm | `github-slugger`, `^2.0.0` |
| Liens et titres d'un manuel | `manualLink` dit où mène un lien, avec sa langue et sa section. `manualHeadings` donne l'ancre de chaque titre. Les deux dans `zurp-o-matic/catalog/manual-links.mjs` |
| Texte dans une image | `textLine`, dans `zurp-o-matic/text-line.mjs`, dessine une ligne avec le fichier de police donné, ou échoue : jamais une autre police. Pour un caractère absent de la police, l'erreur porte `missingCharacters` |
| Sections et statuts | Reconnus quelle que soit leur casse : `Released` dans une fiche est `released` de la configuration, et le produit porte la forme de la configuration. Dans `zurp-o-matic.yml`, chacun s'écrit librement : `Test benches` |
| seedfault | Projet complet livré avec le moteur, pour prouver une installation : `node zurp-o-matic/seedfault.mjs --out <dossier>` l'écrit pour l'organisation |
| `deploy.yml` de référence | L'étape « Setup Node » lit la version dans `.node-version`, à la racine du site. Avant : `node-version: 24` |
| Suite du moteur | Plus rapide. À lancer quand le moteur, Node ou `package-lock.json` change, et non plus à chaque run de la CI |
| Guide des membres | Dit comment demander une section, un onglet ou un champ, et les quatre conditions pour l'obtenir |
| Textes | Configuration de départ du guide de mise en place : les quatre onglets du manuel de seedfault |

### Actions

| Cas | Action |
|---|---|
| Tout site | Déclarer `github-slugger`, `^2.0.0`, dans `dependencies` de `package.json`, puis lancer `npm install` |
| `readmeImage` déclaré dans `sheetFields` | Le retirer de `sheetFields` : le champ est au moteur, et la configuration est refusée avec lui |
| Organisation qui a son propre `product-header.md` | Y ajouter `readmeImagePath`, comme ci-dessous. Sans lui, l'image de `readmeImage` n'apparaît jamais. L'en-tête d'un projet sans `readmeImage` ne change pas : rien à recoller |
| Organisation qui a son propre `guide.md` | Y ajouter le champ `readmeImage`, et sa règle : recoller l'en-tête quand le champ est ajouté, changé ou retiré. Modèle : `zurp-o-matic/readme-kit/guide.md`, § 3 et § 6 |
| Étape « Setup Node » de la référence recopiée dans le `deploy.yml` du site | Créer `.node-version` à la racine du site, avec la version exacte de Node. Sans lui, le déploiement s'arrête |
| Site qui tient une liste des fichiers de la suite du moteur | Ajouter `manual-links.test.mjs`, `seedfault.test.mjs` et `text-line.test.mjs`, dans `zurp-o-matic/test/` |
| Tout site | Reconstruire le site : un snapshot du contrat 13 est refusé |
| Premier déploiement | Aucune : le rapport dit `comparison-impossible`, parce que le snapshot publié a le contrat d'avant. L'avis disparaît au déploiement suivant |
| Facultatif : site qui lit les liens ou fabrique les ancres des manuels lui-même | Utiliser `manualLink` et `manualHeadings` (guide de mise en place, § 4.4). Une ancre qui n'était pas celle de GitHub change |
| Facultatif : site qui dessine un texte dans une image | Utiliser `textLine` (guide de mise en place, § 4.3). Pour un texte écrit par un membre, garder le `catch` de l'exemple : sans lui, un caractère absent de la police arrête tout le site |
| Facultatif : suite du moteur lancée à chaque run de la CI du site | La lancer seulement quand le moteur, Node ou `package-lock.json` change. Garder `integrity.mjs` à chaque déploiement (guide de mise en place, § 5) |

Dans `product-header.md` :

```
{{#readmeImagePath}}
<a href="{{{siteUrl}}}/"><img src="{{readmeImagePath}}" alt="Preview" width="800"></a>
{{/readmeImagePath}}
{{^readmeImagePath}}
… l'affiche, telle que le gabarit la montre aujourd'hui …
{{/readmeImagePath}}
```

## v1.0.0-beta.1 — 2026-12-10

### Changements

| Élément | Changement |
|---|---|
| Moteur | Première version publiée |

### Actions

Aucune action : aucune version ne la précède.
