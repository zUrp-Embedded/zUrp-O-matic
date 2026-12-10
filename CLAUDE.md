# CLAUDE.md — zurp-o-matic

**zurp-o-matic**, le moteur qui tire le catalogue d'une organisation GitHub de ce que chaque dépôt
membre déclare chez lui, pour le site Astro de l'organisation et ses README. Ce dépôt porte le moteur
(`zurp-o-matic/`, sa suite et son jeu de données) et la suite racine qui le garde (`test/`). Il ne
porte aucun site : chaque site vit dans son dépôt et reçoit le moteur par un envoi
(`## Conventions`). zurp-o-matic est lui-même un membre de zUrp-Embedded : sa fiche est publiée par
le site de cette organisation.

## Stack

- Node 24 (`.node-version`, `engines` de `package.json`), ESM. À la racine, `package.json` et
  `package-lock.json` portent les dépendances du moteur et de la suite racine (Astro pour
  `astro/zod`, sharp, js-yaml, markdown-it, esbuild, esp-web-tools, Mustache épinglé à la version du
  verrou) ; un site a les siennes, dans son dépôt.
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
- **zurp-o-matic, membre de zUrp-Embedded** : sa fiche `9_Assets/zurp.yml` (et `9_Assets/`), son
  `README.md`, sa `LICENSE` et son workflow de signal `.github/workflows/zurp-site.yml` (il prévient
  le site de zUrp Embedded quand ses assets ou ses releases changent). `test/member-sheet.test.mjs`
  lit la fiche comme ce site la lit, hors ligne, contre les règles de zUrp Embedded gardées en
  données de test figées dans `test/data/zurp-embedded/` (sa configuration `zurp-o-matic.yml`, ses
  règles de fiche et de manuel sous `lib/`, et un `README.md` qui dit qu'elles ne se resynchronisent
  pas) ; le contrôle vivant est l'étape « Check of zUrp-Embedded » de la CI, qui tire la
  configuration publiée par l'org.
- La CI (`.gitea/workflows/ci.yml`, ses recettes `scripts/ci/`, les sommes de node `sommes-ci`) joue
  `## Test` : la suite racine, puis la suite du moteur ; après elle, le manifeste du moteur
  (`integrity.mjs`), le `## Harness` contre les fichiers de la suite (`scripts/harness.mjs`, l'étape
  « Harness — listes conformes aux suites »), et le contrôle de zUrp-Embedded.

## Commands

- `npm test` — la suite racine (`test/`) : la suite du moteur neutre et sans lecture d'un site, ses
  gabarits du kit neutres (`test/engine-suite.test.mjs`), la ligne de CI que zUrp Embedded donne à
  ses membres, tenue telle quelle par `ci.yml` (`test/member-check.test.mjs`), la fiche de
  zurp-o-matic lue comme zUrp Embedded la lit (`test/member-sheet.test.mjs`), la commande
  `scripts/harness.mjs` sur des arbres construits pour l'occasion, jamais sur le dépôt
  (`test/harness.test.mjs`), le `deploy.yml` de référence sans valeur d'org et ce qu'il fait
  (`test/setup-deploy.test.mjs`), le guide de mise en place neutre et complet sur les clés de
  `config.mjs` (`test/setup-doc.test.mjs`). Les gardes de neutralité tirent les noms qu'elles
  refusent (les orgs des deux sites, les produits de leurs simulateurs) d'une liste figée,
  `test/data/names.mjs`.
- `node --test zurp-o-matic/test/*.test.mjs` — la suite du moteur, sur son jeu de données générique
  (`zurp-o-matic/test/data/`, une org fictive) : elle part avec le moteur et ne lit rien du site qui
  le porte ; un site la joue de même depuis sa racine.
- `node zurp-o-matic/integrity.mjs` — le dossier du moteur contre son manifeste
  (`zurp-o-matic/SHA256SUMS`, le SHA-256 de chacun de ses fichiers) : échoue sur un fichier modifié,
  ajouté ou manquant, chacun nommé. Joué hors de `## Test`, par une étape du job `test` de la CI
  (après la suite), et, dans un site, avant le build de son `deploy.yml`.
- `node zurp-o-matic/integrity.mjs --write` — après une modification du moteur : regénère son
  manifeste.
- `node scripts/harness.mjs` — le `## Harness` de ce `CLAUDE.md` contre les fichiers de la suite :
  les `.mjs` suivis par git de `test/` (ses données comprises) et de `zurp-o-matic/test/` ; échoue
  sur un fichier de suite absent de la liste et sur un chemin listé qui n'existe pas, chacun nommé.
  Joué hors de `## Test`, par une étape du job `test` de la CI (après la suite) : la sonde
  `test-relevance` rejoue `## Test` sur l'arbre de base avec les seuls chemins de `## Harness`
  repris de la tête, le `CLAUDE.md` y est celui de la base, et y lire la liste rendrait rouge la
  base de toute PR qui ajoute un test.
- `node zurp-o-matic/member-check/bundle.mjs [--out <fichier>]` — écrit le contrôle d'un membre en
  un seul fichier (`.zurp-catalog/member-check.mjs` par défaut), sans autre import que `node:` ; il
  se lance dans le dépôt d'un membre : `node <fichier> --config <zurp-o-matic.yml de l'org>
  [--root <dépôt>] [--repo <nom>]` — rouge (sortie 1) sur ce que le build écarterait, une affiche
  dont l'extension n'est pas le format, une faute de déclaration des natures, une exigence non
  remplie au statut publié de l'org ; le reste en avertissement ; sortie 2 sur une configuration
  absente ou refusée. `node zurp-o-matic/member-check/check.mjs` (mêmes arguments) le joue sans
  l'emballer ; `--config test/data/zurp-embedded/zurp-o-matic.yml` contrôle ce dépôt contre la
  configuration gardée de zUrp Embedded.

## Conventions

- Le moteur change ici, dans `zurp-o-matic/`, puis son manifeste est regénéré
  (`node zurp-o-matic/integrity.mjs --write`). Un site le reçoit par un envoi : le zip du dossier
  `zurp-o-matic/`, ses sommes, et un LISEZMOI de ce que le site doit connaître. Chaque site prouve
  chez lui, dans son dépôt : ce dépôt ne porte aucune copie d'un site ni du moteur, ni de site de
  départ ou d'exemple.
- Le moteur et sa suite ne nomment aucune organisation ni aucun produit d'un simulateur, et ne
  lisent aucun site : ce qu'un test du moteur demande d'un site, il le fait lui-même, dans un
  dossier temporaire. Pour le moteur, la règle vaut pour son code hors commentaires, avec une
  exception voulue : l'adresse de sa propre page, `ENGINE_PAGE` de `zurp-o-matic/build-stamp.mjs`
  (chez zUrp Embedded), un fait du moteur et non une clé de configuration, qui ne se « corrige »
  pas. Des commentaires du moteur citent zUrp Astronomics, d'où il vient (en-têtes `// SOURCE:
  zurp-astronomics-site`), et un produit d'un simulateur (`Kraken`). `test/engine-suite.test.mjs`
  garde la suite du moteur et ses gabarits du kit, pas son code.
- Les règles de zUrp Embedded gardées dans `test/data/zurp-embedded/` sont figées : elles divergent
  des règles vivantes du site, et c'est voulu ; on ne les « met pas à jour » depuis le site. Seule
  ligne changée par rapport au site : l'import de `zurp-o-matic/catalog/languages.mjs` dans
  `lib/sheet-data.mjs`, qui atteint le moteur de ce dépôt.
- Aucun texte destiné au lecteur d'un site dans le moteur : il est dans le `content/` du site.

## Gotchas

- `integrity.mjs` et `scripts/harness.mjs` restent hors de `## Test` : la sonde `test-relevance`
  rejoue `## Test` sur l'arbre de base avec le harnais de la tête, et y comparer le dossier livré
  ou la liste rendrait rouge la base de toute PR qui touche un test du moteur ou en ajoute un.
- Un `.mjs` sous `test/` est un fichier de suite pour `scripts/harness.mjs`, ses données comprises
  (`test/data/`) : il se liste dans `## Harness`, pour que la sonde le reprenne de la tête.
- `ZURP_CATALOG` n'a aucun défaut : un build d'un site sans source échoue ; la publication
  (`deploy.yml` d'un site) refuse le simulateur.
- Un `CLAUDE.md` hors de la racine est refusé dans une livraison.

## Test

```sh
command -v node >/dev/null && command -v npm >/dev/null && [ "$(node -v)" = "v$(cat .node-version)" ] || { echo "Prérequis absent : node et npm (la version de .node-version)."; exit 75; }
{ node -v && cat package-lock.json; } | cmp -s - node_modules/.pret || { rm -rf node_modules && npm ci --no-audit --no-fund --no-update-notifier && { node -v && cat package-lock.json; } >node_modules/.pret; } || { echo "Prérequis absent : les dépendances npm de package-lock.json."; exit 75; }
node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs
```

## Harness

```
test/data/names.mjs test/data/zurp-embedded/lib/content.mjs test/data/zurp-embedded/lib/manual.mjs test/data/zurp-embedded/lib/sheet-data.mjs test/engine-suite.test.mjs test/harness.test.mjs test/member-check.test.mjs test/member-sheet.test.mjs test/setup-deploy.test.mjs test/setup-doc.test.mjs zurp-o-matic/test/artifacts.test.mjs zurp-o-matic/test/catalog.test.mjs zurp-o-matic/test/config.test.mjs zurp-o-matic/test/data/lib/reading.mjs zurp-o-matic/test/frontier.test.mjs zurp-o-matic/test/integrity.test.mjs zurp-o-matic/test/kit.test.mjs zurp-o-matic/test/languages.test.mjs zurp-o-matic/test/manual.test.mjs zurp-o-matic/test/member-check.test.mjs zurp-o-matic/test/natures.test.mjs zurp-o-matic/test/problems.test.mjs zurp-o-matic/test/publish.test.mjs zurp-o-matic/test/snapshot.test.mjs zurp-o-matic/test/stamp.test.mjs zurp-o-matic/test/support.mjs
```
