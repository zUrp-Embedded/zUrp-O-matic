# CLAUDE.md — zurp-o-matic

**zurp-o-matic**, le moteur qui tire le catalogue d'une organisation GitHub de ce que chaque dépôt
membre déclare chez lui, pour le site Astro de l'organisation et ses README. Ce dépôt porte le moteur
de développement (`zurp-o-matic/`, sa suite et son jeu de données) et, sous `sites/`, les deux sites
qui l'embarquent, chacun complet et autonome, avec sa copie du moteur : `sites/zurp-astronomics/`
(zUrp Astronomics) et `sites/zurp-embedded/` (zUrp Embedded). zurp-o-matic est lui-même un membre de
zUrp-Embedded : sa fiche est publiée par le site de cette organisation.

## Stack

- Node 24 (`.node-version`, `engines` de `package.json`), ESM. À la racine, `package.json` et
  `package-lock.json` portent les dépendances du moteur et de la suite racine (Astro pour
  `astro/zod`, sharp, js-yaml, markdown-it, esbuild, Mustache épinglé à la version du verrou) ;
  chaque site a les siennes.
- **Le moteur, `zurp-o-matic/`** : il lit les dépôts membres d'une organisation et en tire le
  catalogue (sources GitHub et simulateur, lecture et validation des fiches, loader Astro et
  snapshot `.zurp-catalog/`, assemblage, rapport, artefacts de release, manuel, lecteur du snapshot
  `catalog/built.mjs`), le kit README (`readme-kit.mjs`, ses gabarits en anglais dans
  `zurp-o-matic/readme-kit/`, chacun remplaçable par l'org), la vérification de ses URL du site
  contre `dist/` (`kit-urls.mjs`), la porte de publication (`publish-gate.mjs` : seul un snapshot lu
  sur GitHub se publie), le contrôle d'un membre (`member-check/` : sa lecture d'un dépôt membre et
  l'évaluation des natures, emballées par esbuild en un seul fichier que `node` lance seul, sharp
  remplacé par la lecture de la structure des images), son manifeste (`integrity.mjs`,
  `SHA256SUMS`) et sa mise en place (`setup/` : le guide d'une org, en anglais (`README.md`) et en
  français (`README.fr.md`), de l'org vide au site en ligne, chaque clé de configuration comprise,
  et le `deploy.yml` de référence qu'elle copie). Il n'écrit aucune route d'un site et ne rend
  rien : il livre le manuel tel qu'écrit, le
  site le rend. Il ne connaît aucun format : il livre les artefacts de release et les fichiers de
  dépôt que l'org déclare, le site les interprète. Il n'importe rien hors de son dossier (paquets npm
  du dossier qui le porte et `node:` seulement) sauf le module d'interprétation que sa configuration
  nomme (`files.interpretation`), et ne lit d'un site que les fichiers que sa configuration nomme ;
  un site l'importe par chemin relatif.
- **La configuration d'une organisation** est le `zurp-o-matic.yml` à la racine d'un site, hors du
  dossier du moteur (`zurp-o-matic/config.mjs` la lit et refuse une clé mal formée) : l'org, l'URL
  du site, le dépôt du README d'org, les dossiers et noms d'un dépôt membre, le vocabulaire du
  catalogue (sections, statuts, onglets du manuel), les champs de fiche propres à l'org
  (`sheetFields`, chacun d'un des quatre types de `zurp-o-matic/catalog/fields.mjs` : `text`,
  `number`, `list`, `opaque`), ses sortes d'artefacts de release (`artifacts`), les fichiers de la
  racine d'un membre qu'elle lit (`repoFiles`), les natures d'un projet qu'elle ajoute à celles du
  moteur ou remplace (`natures`, facultatif : `zurp-o-matic/catalog/natures.mjs`), le mode strict et
  les fichiers du site que le moteur lit. Le moteur n'en connaît aucune valeur : sa suite les tire
  de son jeu de données, une org fictive (`zurp-o-matic/test/data/`).
- **Les deux sites, `sites/zurp-astronomics/` et `sites/zurp-embedded/`**, sont chacun le dernier
  arbre livré au dépôt de son organisation, une référence figée (sa règle est dans `## Conventions`) :
  chacun a son `CLAUDE.md.safety` (le `CLAUDE.md` du site : sa stack, ses commandes, sa commande de
  test, son harnais, depuis sa racine), son `package.json` et son verrou,
  son `.node-version` et son `.gitignore`, sa configuration (`zurp-o-matic.yml`), son simulateur
  (`catalog-simulator/`), son `.github/workflows/deploy.yml` (inerte hors de son organisation, garde
  `repository_owner` sur chaque job ; GitHub ne lance pas un workflow d'un sous-dossier) et sa copie
  du moteur, `sites/<site>/zurp-o-matic/`, identique à l'octet près à `zurp-o-matic/`. Ce qui touche
  un site se lit dans son `CLAUDE.md.safety`.
- **zurp-o-matic, membre de zUrp-Embedded** : sa fiche `9_Assets/zurp.yml` (et `9_Assets/`), son
  `README.md`, sa `LICENSE` et son workflow de signal `.github/workflows/zurp-site.yml` (il prévient
  le site de zUrp Embedded quand ses assets ou ses releases changent). `test/member-sheet.test.mjs`
  lit la fiche comme ce site la lit.
- La CI (`.gitea/workflows/ci.yml`, ses recettes `scripts/ci/`, les sommes de node `sommes-ci`) joue
  `## Test` : la suite racine, la suite du moteur, puis la commande de test de chaque site depuis sa
  racine ; après elle, le manifeste du moteur et de ses deux copies (`integrity.mjs`), puis chaque
  `## Harness` contre les fichiers de sa suite (`scripts/harness.mjs`, l'étape « Harness — listes
  conformes aux suites »).

## Commands

- `npm test` — la suite racine (`test/`) : chaque copie du moteur identique à l'octet près
  (`test/engine-copies.test.mjs`), la suite du moteur neutre et sans lecture d'un site, ses gabarits
  du kit neutres (`test/engine-suite.test.mjs`), le contrôle d'un membre contre la lecture du build
  sur les simulateurs des deux sites (`test/member-check.test.mjs`), la fiche de zurp-o-matic lue
  comme zUrp Embedded la lit (`test/member-sheet.test.mjs`), la commande `scripts/harness.mjs` sur
  des arbres construits pour l'occasion, jamais sur le dépôt (`test/harness.test.mjs`), le
  `deploy.yml` de référence sans valeur d'org et les étapes du moteur de chaque `deploy.yml` de
  site alignées sur lui (`test/setup-deploy.test.mjs`), le guide de mise en place neutre et
  complet sur les clés de `config.mjs` (`test/setup-doc.test.mjs`).
- `node --test zurp-o-matic/test/*.test.mjs` — la suite du moteur, sur son jeu de données générique
  (`zurp-o-matic/test/data/`, une org fictive) : elle part avec le moteur et ne lit rien du site qui
  le porte ; la même commande depuis la racine de chaque site.
- `node zurp-o-matic/integrity.mjs` — le dossier du moteur contre son manifeste
  (`zurp-o-matic/SHA256SUMS`, le SHA-256 de chacun de ses fichiers) : échoue sur un fichier modifié,
  ajouté ou manquant, chacun nommé. Joué hors de `## Test`, par une étape du job `test` de la CI
  (après la suite, à la racine et dans chaque site) et avant le build de chaque `deploy.yml`.
- `node scripts/harness.mjs` — chaque `## Harness` contre les fichiers de sa suite : celui de ce
  `CLAUDE.md` et celui du `CLAUDE.md.safety` de chaque site (chaque dossier de `sites/`), comparés
  aux `.mjs` suivis par git de `test/`, `scripts/check-dist.mjs`, `scripts/lib/` et
  `zurp-o-matic/test/` de leur racine (pour la racine, ceux de chaque site en plus, sous
  `sites/<site>/…`) : échoue sur un fichier de suite absent d'une liste et sur un chemin listé qui
  n'existe pas, chacun nommé avec sa liste. Joué hors de `## Test`, par une étape du job `test` de
  la CI (après la suite) : la sonde `test-relevance` rejoue `## Test` sur l'arbre de base avec les
  seuls chemins de `## Harness` repris de la tête, les `CLAUDE.md` y sont ceux de la base, et y
  lire les listes rendrait rouge la base de toute PR qui ajoute un test.
- `node zurp-o-matic/integrity.mjs --write` — après une modification du moteur : regénère son
  manifeste ; puis remplacer `sites/zurp-astronomics/zurp-o-matic/` et
  `sites/zurp-embedded/zurp-o-matic/` par `zurp-o-matic/` entier.
- `node zurp-o-matic/member-check/bundle.mjs [--out <fichier>]` — écrit le contrôle d'un membre en
  un seul fichier (`.zurp-catalog/member-check.mjs` par défaut), sans autre import que `node:` ; il
  se lance dans le dépôt d'un membre : `node <fichier> --config <zurp-o-matic.yml de l'org>
  [--root <dépôt>] [--repo <nom>]` — rouge (sortie 1) sur ce que le build écarterait, une affiche
  dont l'extension n'est pas le format, une faute de déclaration des natures, une exigence non
  remplie au statut publié de l'org ; le reste en avertissement ; sortie 2 sur une configuration
  absente ou refusée. `node zurp-o-matic/member-check/check.mjs` (mêmes arguments) le joue sans
  l'emballer.
- Un site (build, contrôle de `dist/`, kit README, tests) : depuis sa racine, `cd sites/<site>`,
  les commandes de son `CLAUDE.md.safety` ; sa commande de test est sa sous-shell de `## Test`.

## Conventions

- Le moteur change ici, dans `zurp-o-matic/`, jamais dans une copie : manifeste regénéré, puis
  chaque copie remplacée par le dossier entier (`test/engine-copies.test.mjs` nomme le site et le
  fichier qui diffèrent).
- Le moteur et sa suite ne nomment aucune organisation ni aucun produit d'un simulateur, et ne
  lisent aucun site : ce qu'un test du moteur demande d'un site, il le fait lui-même, dans un
  dossier temporaire. Pour le moteur, la règle vaut pour son code hors commentaires, avec une
  exception voulue : l'adresse de sa propre page, `ENGINE_PAGE` de `zurp-o-matic/build-stamp.mjs`
  (chez zUrp Embedded), un fait du moteur et non une clé de configuration, qui ne se « corrige »
  pas. Des commentaires du moteur citent zUrp Astronomics, d'où il vient (en-têtes `// SOURCE:
  zurp-astronomics-site`), et un produit d'un simulateur (`Kraken`). `test/engine-suite.test.mjs`
  garde la suite du moteur et ses gabarits du kit, pas son code.
- Un site sous `sites/` est une référence figée : le dernier arbre livré au dépôt de son
  organisation, jamais un miroir de ce dépôt, qui évolue chez lui (le dossier du moteur est à
  zurp-o-matic, le reste d'un site à son projet). Une copie qui diffère du dépôt du site ou du site
  en ligne ne se resynchronise pas depuis lui. Elle change seulement pour prouver une livraison : le
  dossier du moteur remplacé en entier, et ce que ce moteur exige d'un fichier du site, changé
  d'abord dans la copie et prouvé par la CI, puis livré au site.
- Ce qui touche un site reste dans son dossier, lu et testé depuis sa racine ; seuls les tests
  racine lisent un site du dehors (les copies du moteur, les simulateurs, la fiche de zurp-o-matic).
- Aucun texte destiné au lecteur d'un site dans le code : il est dans le `content/` du site.

## Gotchas

- Le `## Test` de chaque site se joue depuis sa racine, dans une sous-shell `cd sites/<site>`,
  identique au `## Test` de son `CLAUDE.md.safety` : les deux se changent ensemble, et le
  `## Harness` ci-dessous reprend ses chemins préfixés de `sites/<site>/`.
- `integrity.mjs` reste hors de tout `## Test` : la sonde `test-relevance` rejoue `## Test` sur
  l'arbre de base avec le harnais de la tête, et y comparer le dossier livré rendrait rouge la base
  de toute PR qui touche un test du moteur.
- `ZURP_CATALOG` n'a aucun défaut : un build sans source échoue. En local et en CI Gitea, toujours
  `ZURP_CATALOG=simulator` ; la publication (`deploy.yml` d'un site) refuse le simulateur.
- Le `CLAUDE.md` d'un site s'appelle `CLAUDE.md.safety` : un `CLAUDE.md` hors de la racine est
  refusé dans une livraison.
- Les fichiers ignorés (`.gitignore` de la racine, motifs sans `/` de tête) le sont aussi sous
  `sites/` : `node_modules`, `dist/`, `.astro/`, `.cache/`, `.zurp-catalog/`.

## Test

```sh
command -v node >/dev/null && command -v npm >/dev/null && [ "$(node -v)" = "v$(cat .node-version)" ] || { echo "Prérequis absent : node et npm (la version de .node-version)."; exit 75; }
{ node -v && cat package-lock.json; } | cmp -s - node_modules/.pret || { rm -rf node_modules && npm ci --no-audit --no-fund --no-update-notifier && { node -v && cat package-lock.json; } >node_modules/.pret; } || { echo "Prérequis absent : les dépendances npm de package-lock.json."; exit 75; }
node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs
(
cd sites/zurp-astronomics
command -v node >/dev/null && command -v npm >/dev/null && [ "$(node -v)" = "v$(cat .node-version)" ] || { echo "Prérequis absent : node et npm (la version de .node-version)."; exit 75; }
{ node -v && cat package-lock.json; } | cmp -s - node_modules/.pret || { rm -rf node_modules && npm ci --no-audit --no-fund --no-update-notifier && { node -v && cat package-lock.json; } >node_modules/.pret; } || { echo "Prérequis absent : les dépendances npm de package-lock.json."; exit 75; }
ZURP_CATALOG=simulator ASTRO_TELEMETRY_DISABLED=1 node_modules/.bin/astro build
node scripts/check-dist.mjs
node zurp-o-matic/readme-kit.mjs
node zurp-o-matic/kit-urls.mjs
node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs
)
(
cd sites/zurp-embedded
command -v node >/dev/null && command -v npm >/dev/null && [ "$(node -v)" = "v$(cat .node-version)" ] || { echo "Prérequis absent : node et npm (la version de .node-version)."; exit 75; }
{ node -v && cat package-lock.json; } | cmp -s - node_modules/.pret || { rm -rf node_modules && npm ci --no-audit --no-fund --no-update-notifier && { node -v && cat package-lock.json; } >node_modules/.pret; } || { echo "Prérequis absent : les dépendances npm de package-lock.json."; exit 75; }
ZURP_CATALOG=simulator ASTRO_TELEMETRY_DISABLED=1 node_modules/.bin/astro build
node scripts/check-dist.mjs
node zurp-o-matic/readme-kit.mjs
node zurp-o-matic/kit-urls.mjs
node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs
)
```

## Harness

```
test/engine-copies.test.mjs test/engine-suite.test.mjs test/harness.test.mjs test/member-check.test.mjs test/member-sheet.test.mjs test/setup-deploy.test.mjs test/setup-doc.test.mjs zurp-o-matic/test/artifacts.test.mjs zurp-o-matic/test/catalog.test.mjs zurp-o-matic/test/config.test.mjs zurp-o-matic/test/frontier.test.mjs zurp-o-matic/test/integrity.test.mjs zurp-o-matic/test/kit.test.mjs zurp-o-matic/test/languages.test.mjs zurp-o-matic/test/manual.test.mjs zurp-o-matic/test/member-check.test.mjs zurp-o-matic/test/natures.test.mjs zurp-o-matic/test/problems.test.mjs zurp-o-matic/test/publish.test.mjs zurp-o-matic/test/snapshot.test.mjs zurp-o-matic/test/stamp.test.mjs zurp-o-matic/test/support.mjs zurp-o-matic/test/data/lib/reading.mjs sites/zurp-astronomics/scripts/check-dist.mjs sites/zurp-astronomics/scripts/lib/check-install.mjs sites/zurp-astronomics/scripts/lib/check-manual.mjs sites/zurp-astronomics/scripts/lib/check-style.mjs sites/zurp-astronomics/test/catalog.test.mjs sites/zurp-astronomics/test/engine.test.mjs sites/zurp-astronomics/test/install.test.mjs sites/zurp-astronomics/test/kit.test.mjs sites/zurp-astronomics/test/languages.test.mjs sites/zurp-astronomics/test/manual.test.mjs sites/zurp-astronomics/test/problems.test.mjs sites/zurp-astronomics/test/publish.test.mjs sites/zurp-astronomics/test/style.test.mjs sites/zurp-astronomics/zurp-o-matic/test/artifacts.test.mjs sites/zurp-astronomics/zurp-o-matic/test/catalog.test.mjs sites/zurp-astronomics/zurp-o-matic/test/config.test.mjs sites/zurp-astronomics/zurp-o-matic/test/frontier.test.mjs sites/zurp-astronomics/zurp-o-matic/test/integrity.test.mjs sites/zurp-astronomics/zurp-o-matic/test/kit.test.mjs sites/zurp-astronomics/zurp-o-matic/test/languages.test.mjs sites/zurp-astronomics/zurp-o-matic/test/manual.test.mjs sites/zurp-astronomics/zurp-o-matic/test/member-check.test.mjs sites/zurp-astronomics/zurp-o-matic/test/natures.test.mjs sites/zurp-astronomics/zurp-o-matic/test/problems.test.mjs sites/zurp-astronomics/zurp-o-matic/test/publish.test.mjs sites/zurp-astronomics/zurp-o-matic/test/snapshot.test.mjs sites/zurp-astronomics/zurp-o-matic/test/stamp.test.mjs sites/zurp-astronomics/zurp-o-matic/test/support.mjs sites/zurp-astronomics/zurp-o-matic/test/data/lib/reading.mjs sites/zurp-embedded/scripts/check-dist.mjs sites/zurp-embedded/scripts/lib/check-a11y.mjs sites/zurp-embedded/scripts/lib/check-block.mjs sites/zurp-embedded/scripts/lib/check-charte.mjs sites/zurp-embedded/scripts/lib/check-home.mjs sites/zurp-embedded/scripts/lib/check-install.mjs sites/zurp-embedded/scripts/lib/check-languages.mjs sites/zurp-embedded/scripts/lib/check-manual.mjs sites/zurp-embedded/scripts/lib/check-page.mjs sites/zurp-embedded/scripts/lib/check-shell.mjs sites/zurp-embedded/scripts/lib/check-slip.mjs sites/zurp-embedded/scripts/lib/check-style.mjs sites/zurp-embedded/scripts/lib/check-texture.mjs sites/zurp-embedded/test/a11y.test.mjs sites/zurp-embedded/test/block.test.mjs sites/zurp-embedded/test/catalog.test.mjs sites/zurp-embedded/test/charte.test.mjs sites/zurp-embedded/test/home.test.mjs sites/zurp-embedded/test/install.test.mjs sites/zurp-embedded/test/languages.test.mjs sites/zurp-embedded/test/manual.test.mjs sites/zurp-embedded/test/page.test.mjs sites/zurp-embedded/test/placeholders.test.mjs sites/zurp-embedded/test/shell.test.mjs sites/zurp-embedded/test/slip.test.mjs sites/zurp-embedded/test/style.test.mjs sites/zurp-embedded/test/texture.test.mjs sites/zurp-embedded/zurp-o-matic/test/artifacts.test.mjs sites/zurp-embedded/zurp-o-matic/test/catalog.test.mjs sites/zurp-embedded/zurp-o-matic/test/config.test.mjs sites/zurp-embedded/zurp-o-matic/test/frontier.test.mjs sites/zurp-embedded/zurp-o-matic/test/integrity.test.mjs sites/zurp-embedded/zurp-o-matic/test/kit.test.mjs sites/zurp-embedded/zurp-o-matic/test/languages.test.mjs sites/zurp-embedded/zurp-o-matic/test/manual.test.mjs sites/zurp-embedded/zurp-o-matic/test/member-check.test.mjs sites/zurp-embedded/zurp-o-matic/test/natures.test.mjs sites/zurp-embedded/zurp-o-matic/test/problems.test.mjs sites/zurp-embedded/zurp-o-matic/test/publish.test.mjs sites/zurp-embedded/zurp-o-matic/test/snapshot.test.mjs sites/zurp-embedded/zurp-o-matic/test/stamp.test.mjs sites/zurp-embedded/zurp-o-matic/test/support.mjs sites/zurp-embedded/zurp-o-matic/test/data/lib/reading.mjs
```
