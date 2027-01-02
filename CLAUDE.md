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
  `astro/zod`, sharp, js-yaml, markdown-it, github-slugger, esbuild, esp-web-tools, Mustache épinglé
  à la version du verrou) ; un site a les siennes, dans son dépôt.
- **Le moteur, `zurp-o-matic/`** : il lit les dépôts membres d'une organisation et en tire le
  catalogue (sources GitHub et simulateur, lecture et validation des fiches, loader Astro et
  snapshot `.zurp-catalog/`, assemblage, rapport, artefacts de release, manuel, lecteur du snapshot
  `catalog/built.mjs`), le kit README (`readme-kit.mjs`, ses gabarits en anglais dans
  `zurp-o-matic/readme-kit/`, chacun remplaçable par l'org ; `kit-render.mjs` les rend, et lui seul
  rend l'en-tête, le pied et le workflow de signal d'un membre), la commande qui télécharge la
  dernière release de seedfault, le projet d'homologation de zurp-o-matic, un dépôt membre complet, et
  l'écrit pour une org ou met à jour le clone du sien (`seedfault.mjs --out <dossier>`, sans build ni
  jeton) pour homologuer son installation, la vérification de ses URL du site
  contre `dist/` (`kit-urls.mjs`), la page 404 par défaut d'un site qui n'en a pas (`not-found.mjs`, son
  gabarit et ses textes en français et en anglais dans `not-found/` ; une `404.html` du site n'est ni lue,
  ni contrôlée, ni remplacée, par décision), la porte de publication (`publish-gate.mjs` : seul un snapshot lu
  sur GitHub se publie), le contrôle d'un membre (`member-check/` : sa lecture d'un dépôt membre et
  l'évaluation des natures, emballées par esbuild en un seul fichier que `node` lance seul, sharp
  remplacé par la lecture de la structure des images), son manifeste (`integrity.mjs`,
  `SHA256SUMS` ; le `.gitattributes` du dossier empêche git d'en changer les octets, ici comme dans un
  site), le message d'un paquet npm absent (`packages.mjs`) et sa mise en place (`setup/` : le guide
  d'une org, en anglais (`README.md`) et en français (`README.fr.md`), de l'org vide au site en ligne, chaque clé de configuration comprise,
  et le `deploy.yml` de référence qu'elle copie), l'installation en une page (`INSTALL.md`, `INSTALL.fr.md`)
  et l'utilisation (`USAGE.md`, `USAGE.fr.md`), qui renvoient à ce guide sans en reprendre un tableau ni une liste
  d'étapes, les consignes d'un agent qui installe pour un humain (`FOR-AGENTS.md`, `FOR-AGENTS.fr.md` : ni
  `CLAUDE.md` ni `AGENTS.md`, qu'un outil chargerait de lui-même dans chaque site), sa licence (`LICENSE`,
  la copie de celle de la racine), son changelog (`CHANGELOG.md` en anglais,
  `CHANGELOG.fr.md` en français : par version, ce qui change et ce qu'un site doit faire), et un outil
  pour les images que dessine un site (`text-line.mjs` : une ligne de texte en PNG dans la police d'un fichier, ou une erreur, jamais une
  autre police en silence). Il n'écrit aucune route d'un site et ne rend
  aucune page, sauf cette page 404 par défaut : il livre le manuel tel qu'écrit, le
  site le rend ; `catalog/manual-links.mjs` dit au site ce que désigne un lien d'un manuel et l'ancre
  GitHub de chaque titre, en données : c'est son seul module qui importe `markdown-it`, pour lire les
  titres et jamais pour rendre. `text-line.mjs` est son seul module qui encode une image. Aucun autre
  module du moteur n'appelle l'un ni l'autre.
  Il ne livre aucune police (celles de `zurp-o-matic/test/fonts/` ne servent qu'à sa suite, chacune
  avec sa licence). Il ne connaît aucun format : il livre les artefacts de release et les fichiers de
  dépôt que l'org déclare, le site les interprète. Il n'importe rien hors de son dossier (paquets npm
  du dossier qui le porte et `node:` seulement) sauf le module d'interprétation que sa configuration
  nomme (`files.interpretation`), et ne lit d'un site que les fichiers que sa configuration nomme ;
  un site l'importe par chemin relatif.
- **La configuration d'une organisation** est le `zurp-o-matic.yml` à la racine d'un site, hors du
  dossier du moteur (`zurp-o-matic/config.mjs` la lit et refuse une clé mal formée) : l'org, l'URL
  du site, le dépôt du README d'org, les dossiers et noms d'un dépôt membre, le vocabulaire du
  catalogue (sections, statuts, onglets du manuel), les champs de fiche propres à l'org
  (`sheetFields`, chacun d'un des quatre types de `zurp-o-matic/catalog/fields.mjs` : `text`,
  `number`, `list`, `opaque`), celui que le README d'org montre sous le nom de chaque projet
  (`projectSummary`, facultatif), ses sortes d'artefacts de release (`artifacts`), les fichiers de la
  racine d'un membre qu'elle lit (`repoFiles`), les natures d'un projet qu'elle ajoute à celles du
  moteur ou remplace (`natures`, facultatif : `zurp-o-matic/catalog/natures.mjs`), le mode strict et
  les fichiers du site que le moteur lit. Le moteur n'en connaît aucune valeur : sa suite les tire
  de son jeu de données, une org fictive (`zurp-o-matic/test/data/`).
- **zurp-o-matic, membre de zUrp-Embedded** : sa fiche `9_Assets/zurp.yml` (et `9_Assets/`), son
  manuel (`9_Assets/manual/` : l'onglet `overview` y est écrit à la main, `setup` et `usage` sont les copies
  de `INSTALL*.md` et `USAGE*.md` du moteur, écrites par `scripts/manual.mjs`), son
  README (`README.md` en anglais, `README.fr.md` en français, de même contenu), sa `LICENSE` et son
  workflow de signal `.github/workflows/zurp-site.yml` (il prévient le site de zUrp Embedded quand
  ses assets ou ses releases changent). `test/member-sheet.test.mjs`
  lit la fiche comme ce site la lit, hors ligne, contre les règles de zUrp Embedded gardées en
  données de test figées dans `test/data/zurp-embedded/` (sa configuration `zurp-o-matic.yml`, ses
  règles de fiche et de manuel sous `lib/`, et un `README.md` qui dit qu'elles ne se resynchronisent
  pas) ; le contrôle vivant est l'étape « Check of zUrp-Embedded » de la CI, qui tire la
  configuration publiée par l'org.
- **La release** : `.github/workflows/release-engine.yml`, que GitHub lance à la publication d'une
  release, ou à la main pour le tag d'une release. Il y joint `zurp-o-matic-<tag>.zip` (le dossier
  `zurp-o-matic/` du tag, rien d'autre) et `zurp-o-matic-<tag>.zip.sha256`, après avoir déballé le zip
  et lancé son `integrity.mjs`, et trouvé la section du tag dans ses deux changelogs : un écart ou une
  section absente l'arrête, rien n'est joint. Il ajoute ensuite en tête des notes de la release les liens
  vers l'installation, la mise à jour et le changelog de la version, et garde le reste. Relancé, il
  remplace les deux fichiers et laisse telles quelles des notes qui ont ces liens. Il ne crée
  ni tag ni release, et n'a que le `GITHUB_TOKEN` du job (`contents: write`). La version est le tag : `package.json`, privé, n'en porte pas.
- La CI (`.gitea/workflows/ci.yml`, ses recettes `scripts/ci/`, les sommes de node `sommes-ci`) joue
  `## Test` : la suite racine, puis la suite du moteur ; après elle, le manifeste du moteur
  (`integrity.mjs`), le `## Harness` contre les fichiers de la suite (`scripts/harness.mjs`, l'étape
  « Harness — listes conformes aux suites »), et le contrôle de zUrp-Embedded. Sur un commit déjà
  vert (un autre run de `ci.yml` y a conclu en `success`), seul ce contrôle joue : ce que l'org
  publie change sans commit ici, et le run quotidien de `main` peut donc rougir sans nouveau commit.
  Sur un diff de documentation seule, rien de tout cela ne joue.

## Commands

- `npm test` — la suite racine (`test/`) : la suite du moteur neutre et sans lecture d'un site, ses
  gabarits du kit neutres (`test/engine-suite.test.mjs`), la ligne de CI que zUrp Embedded donne à
  ses membres, tenue telle quelle par `ci.yml` (`test/member-check.test.mjs`), la fiche de
  zurp-o-matic lue comme zUrp Embedded la lit (`test/member-sheet.test.mjs`), la commande
  `scripts/harness.mjs` sur des arbres construits pour l'occasion, jamais sur le dépôt
  (`test/harness.test.mjs`), le `deploy.yml` de référence sans valeur d'org et ce qu'il fait
  (`test/setup-deploy.test.mjs`), le guide de mise en place neutre et complet sur les clés de
  `config.mjs`, sa configuration de départ publiant seedfault en mode strict,
  son tableau des champs d'un produit tenu contre le schéma de la collection
  (`test/setup-doc.test.mjs`), un site construit par Astro avec le câblage et les deux pages que donne ce
  guide, copiés tels quels, sans avertissement de Vite sur l'import de l'interprétation,
  et le pied de page du même guide, où se lit la version du moteur (`test/site-build.test.mjs`), les deux
  README du dépôt, de mêmes sections et de mêmes tableaux (`test/readme.test.mjs`), le changelog du
  moteur, neutre, de mêmes versions et de mêmes tableaux dans les deux langues
  (`test/changelog.test.mjs`), l'installation et l'utilisation que livre le moteur, neutres, de même forme
  dans les deux langues et aux renvois justes, avec les consignes d'un agent, et la licence du moteur
  identique à celle du dépôt (`test/pack-docs.test.mjs`), les onglets `setup` et `usage`
  du manuel, copies de ces documents (`test/manual-copy.test.mjs`), le workflow de
  release, les commandes de ses étapes jouées sur un dépôt construit pour l'occasion, `gh` remplacé
  (`test/release-engine.test.mjs`), la page 404 par défaut, posée par l'étape du `deploy.yml` de
  référence dans le dossier publié, jamais sur celle du site (`test/not-found.test.mjs`), rien de zUrp Embedded dans le seedfault écrit pour une autre org
  (`test/seedfault.test.mjs`). Les gardes de
  neutralité refusent tout nom en « zUrp » que le moteur ne définit pas, « Embedded » comme nom,
  l'org zUrp-Embedded, et des noms de produits d'exemple, une liste figée (`test/data/names.mjs`).
  Aucune ne porte la liste des sites qui utilisent le moteur.
- `node --test zurp-o-matic/test/*.test.mjs` — la suite du moteur, sur son jeu de données générique
  (`zurp-o-matic/test/data/`, une org fictive) : elle part avec le moteur et ne lit rien du site qui
  le porte ; un site la joue de même depuis sa racine, quand le moteur, Node ou son
  `package-lock.json` change. Un test y appelle une commande du moteur par son `main`, dans son
  processus (`call`, `kitOf`, `bundledMain` de `support.mjs`), et ne lance un processus que là où
  c'est lui qui est éprouvé : une fois au moins par code de sortie de chaque commande. Aucune des
  deux suites ne lit GitHub ni le vrai seedfault : elles se jouent sur un seedfault de test et ses
  releases (`zurp-o-matic/test/seedfault-release.mjs`).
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
- `node scripts/manual.mjs --write` — après une modification de `INSTALL*.md` ou `USAGE*.md` du moteur :
  réécrit les onglets `setup` et `usage` de `9_Assets/manual/`. Sans argument : échoue sur un onglet
  qui n'est pas la copie de son document, comme `test/manual-copy.test.mjs`.
- `node zurp-o-matic/member-check/bundle.mjs [--out <fichier>]` — écrit le contrôle d'un membre en
  un seul fichier (`.zurp-catalog/member-check.mjs` par défaut), sans autre import que `node:` ; il
  se lance dans le dépôt d'un membre : `node <fichier> --config <zurp-o-matic.yml de l'org>
  [--root <dépôt>] [--repo <nom>]` — rouge (sortie 1) seulement sur ce qui écarte le membre du
  catalogue (sa fiche refusée) ; tout le reste en avertissement, sortie 0 : une affiche dont
  l'extension n'est pas le format, une faute de déclaration des natures, une exigence non remplie,
  un écart avec le kit README ; sortie 2 sur un argument ou une configuration absents ou refusés.
  `node zurp-o-matic/member-check/check.mjs` (mêmes arguments) le joue sans l'emballer ;
  `--config test/data/zurp-embedded/zurp-o-matic.yml` contrôle ce dépôt contre la configuration
  gardée de zUrp Embedded.

## Conventions

- Le moteur change ici, dans `zurp-o-matic/`, puis son manifeste est regénéré
  (`node zurp-o-matic/integrity.mjs --write`). Un site le reçoit par un envoi : le zip du dossier
  `zurp-o-matic/` et sa somme, ceux de la release. Ce que le site doit faire est dans le changelog
  du dossier, sans notice à part. Chaque site prouve chez lui, dans son dépôt : ce dépôt ne porte
  aucune copie d'un site ni du moteur, ni de site de départ ou d'exemple.
- L'installation et l'utilisation s'écrivent dans le moteur (`INSTALL*.md`, `USAGE*.md`), jamais dans
  `9_Assets/manual/` : ses onglets `setup` et `usage` en sont des copies, parce que le moteur ne lit un
  manuel que dans son dossier et n'y suit aucun lien symbolique. Après une modification :
  `node scripts/manual.mjs --write`, puis le manifeste.
- Un ticket qui change ce que voit un site ou un membre ajoute sa ligne au changelog du moteur, dans
  les deux langues (`zurp-o-matic/CHANGELOG.md`, `zurp-o-matic/CHANGELOG.fr.md`), sous la prochaine
  version ; ce qu'un site doit faire a sa ligne dans « Actions ». Une dépendance npm, une clé de
  configuration, un fichier du kit README ou le contrat du snapshot qui change y est toujours. Une
  ligne est écrite du point de vue du site ou du membre : ni numéro de ticket, ni module qu'il
  n'importe pas, ni organisation réelle. La prochaine version n'a pas de date ; elle reçoit celle de
  sa publication quand la section de la suivante s'ouvre, et `VERSION` de `zurp-o-matic/build-stamp.mjs`
  prend alors le nom de la nouvelle : la suite du moteur les compare. Entre deux releases, `main` annonce
  donc la prochaine version, par décision.
- Un module que charge une commande du moteur importe un paquet npm par
  `await import('<paquet>').catch(notInstalled('<paquet>'))` (`zurp-o-matic/packages.mjs`), jamais par un
  `import` statique : Node s'arrêterait avant toute ligne du moteur, sur une pile d'appels.
- seedfault n'est pas dans ce dépôt : `zurp-o-matic/seedfault.mjs` prend la dernière release de son
  dépôt, telle quelle, sans choix de version, copie de secours ni contrôle de conformité, par
  décision. Sa fiche n'est jamais adaptée à une org, même si celle-ci ne connaît ni sa section, ni son
  statut, ni ses champs : c'est un témoin, que le moteur publie tel qu'il est écrit. De son README,
  seuls les deux blocs du kit et la ligne de liens sont à l'org.
- Le moteur et sa suite ne nomment aucune organisation ni aucun produit de la liste figée, et ne
  lisent aucun site : ce qu'un test du moteur demande d'un site, il le fait lui-même, dans un
  dossier temporaire. Pour le moteur, la règle vaut pour son code hors commentaires, avec deux
  exceptions voulues : l'adresse de sa propre page, `ENGINE_PAGE` de `zurp-o-matic/build-stamp.mjs`,
  et celle du dépôt de seedfault, `SEEDFAULT_REPO` de `zurp-o-matic/seedfault.mjs` (les deux chez zUrp
  Embedded), des faits du moteur et non des clés de configuration, qui ne se « corrigent » pas.
  La documentation du moteur a la sienne, une seule, écrite dans les gardes : l'adresse de son dépôt,
  `ENGINE_REPO` de `test/data/names.mjs`.
  Ses commentaires ne nomment aucun site non plus ; l'un d'eux cite un produit de la liste figée
  (`Kraken`). `test/engine-suite.test.mjs`
  garde la suite du moteur, ses gabarits du kit, les deux modules qui écrivent seedfault
  (`seedfault.mjs`, `kit-render.mjs`) et la page 404 (`not-found.mjs`, `not-found/`), pas le reste de son code.
- Les règles de zUrp Embedded gardées dans `test/data/zurp-embedded/` sont figées : elles divergent
  des règles vivantes du site, et c'est voulu ; on ne les « met pas à jour » depuis le site. Deux
  lignes changées par rapport au site : l'import de `zurp-o-matic/catalog/languages.mjs` dans
  `lib/sheet-data.mjs`, qui atteint le moteur de ce dépôt, et la première ligne de `lib/content.mjs`,
  un commentaire.
- Ce dépôt ne montre et ne nomme que deux sites, Lyondon Finest Metro Service et Mi-ombre, deux
  organisations fictives (README « Démonstration », onglet `overview`, fiche), par décision : aucun
  autre site qui utilise le moteur n'y est nommé, commentaires et données de test compris. zUrp
  Embedded y est nommé comme propriétaire du projet, jamais comme site en service.
- Aucun texte destiné au lecteur d'un site dans le moteur : il est dans le `content/` du site. Une
  exception voulue : les textes de la page 404 par défaut, `zurp-o-matic/not-found/texts.yml`.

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
test/changelog.test.mjs test/data/names.mjs test/data/zurp-embedded/lib/content.mjs test/data/zurp-embedded/lib/manual.mjs test/data/zurp-embedded/lib/sheet-data.mjs test/documents.mjs test/engine-suite.test.mjs test/harness.test.mjs test/manual-copy.test.mjs test/member-check.test.mjs test/member-sheet.test.mjs test/not-found.test.mjs test/pack-docs.test.mjs test/readme.test.mjs test/release-engine.test.mjs test/seedfault.test.mjs test/setup-deploy.test.mjs test/setup-doc.test.mjs test/site-build.test.mjs zurp-o-matic/test/artifacts.test.mjs zurp-o-matic/test/catalog.test.mjs zurp-o-matic/test/config.test.mjs zurp-o-matic/test/data/lib/reading.mjs zurp-o-matic/test/frontier.test.mjs zurp-o-matic/test/integrity.test.mjs zurp-o-matic/test/kit.test.mjs zurp-o-matic/test/languages.test.mjs zurp-o-matic/test/manual-links.test.mjs zurp-o-matic/test/manual.test.mjs zurp-o-matic/test/member-check.test.mjs zurp-o-matic/test/natures.test.mjs zurp-o-matic/test/packages.test.mjs zurp-o-matic/test/problems.test.mjs zurp-o-matic/test/publish.test.mjs zurp-o-matic/test/seedfault-release.mjs zurp-o-matic/test/seedfault.test.mjs zurp-o-matic/test/snapshot.test.mjs zurp-o-matic/test/stamp.test.mjs zurp-o-matic/test/support.mjs zurp-o-matic/test/text-line.test.mjs
```
