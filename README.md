<!-- zurp-readme-header:begin — paste this block once, never again: the poster and the badges update themselves at each build of the site — do not edit it -->
<div align="center">

<a href="https://zurp-embedded.github.io/zurp-o-matic/"><img src="9_Assets/zurp-o-matic.webp" alt="zUrp Embedded product poster" width="420"></a>

![status](https://img.shields.io/endpoint?url=https%3A%2F%2Fzurp-embedded.github.io%2Fbrand%2Fstatus%2Fzurp-o-matic.json)
![software licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/software.svg)
![hardware licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/hardware.svg)

</div>

<!-- zurp-readme-header:end -->

<h1 align="center">zurp-o-matic</h1>

<p align="center"><strong><em>Your repositories are the catalog.</em></strong></p>

<p align="center"><a href="https://zurp-embedded.github.io/zurp-o-matic/">Website</a> · <a href="zurp-o-matic/setup/README.md">Setup guide</a> · <a href="https://github.com/zUrp-Embedded">GitHub organisation</a></p>

<p align="center"><strong>Work in progress — do not build yet</strong></p>

<p align="center"><strong>Français</strong> · <a href="#why-zurp-o-matic"><strong>English below</strong></a></p>

---

## Pourquoi zurp-o-matic ?

Un catalogue tenu à la main est faux le jour où un projet change. Nous n'en tenons aucun : chaque
projet de l'organisation se déclare dans son propre dépôt — une fiche, une affiche, un manuel — et
zurp-o-matic les relit tous à chaque déploiement du site. Un projet entre au catalogue en posant sa
fiche et en sort en la retirant ; le site et les README suivent, sans liste, sans base de données,
sans personne pour les recopier. Avant que rien ne soit publié, la CI de chaque projet joue le même
contrôle que le build du site, et seul un catalogue lu sur GitHub passe la porte de publication. Deux
organisations, zUrp Astronomics et zUrp Embedded, font tourner leur site sur ce seul moteur, qui ne
nomme ni l'une ni l'autre.

## En bref

Ceci est le dépôt de développement de zurp-o-matic, le moteur qui tire le catalogue d'une organisation
GitHub de ce que chaque projet déclare dans son propre dépôt, pour le site Astro de l'organisation et
ses README. Ce README s'adresse à qui travaille dans le dépôt : ce qu'est le moteur et comment une
organisation s'en sert se trouvent sur sa page, https://zurp-embedded.github.io/zurp-o-matic/, et dans
**[le guide de mise en place](zurp-o-matic/setup/README.md)** (en anglais), qui accompagne le moteur.

- **Ce qu'il lit** : les dépôts publics d'une organisation GitHub, la fiche, l'affiche et le manuel de
  chacun, sa dernière release.
- **Ce qu'il livre** : le catalogue au site Astro de l'organisation, le README de l'organisation et les
  blocs du README de chaque projet, un rapport à chaque build.
- **Ce qu'il ne fait pas** : il ne rend aucune page, et n'écrit jamais dans le dépôt d'un projet.
- **Comment on l'installe** : un dossier, `zurp-o-matic/`, copié en entier dans le site, et un fichier
  de configuration par organisation, `zurp-o-matic.yml`.

## Logiciel

Le moteur, `zurp-o-matic/`, le seul dossier que prend une organisation.

- Son code : `config.mjs` (il lit et vérifie le `zurp-o-matic.yml` d'une organisation), `catalog/` (les
  sources, GitHub et le simulateur ; la lecture et la validation des fiches ; le loader Astro et le
  snapshot `.zurp-catalog/` ; le rapport, les artefacts de release, le manuel, les natures),
  `readme-kit.mjs` et ses gabarits `readme-kit/`, `kit-urls.mjs`, `publish-gate.mjs`, et
  `member-check/`, le contrôle d'un membre qui tourne dans la CI du membre lui-même.
- Sa suite, `test/`, sur son propre jeu de données, `test/data/` : une organisation fictive. La suite
  part avec le moteur dans chaque site, et y tourne aussi.
- `setup/` : le guide de mise en place et `setup/deploy.yml`, le déploiement de référence que copie
  une organisation.
- Son manifeste, `SHA256SUMS` : le SHA-256 de chaque fichier du dossier, sa suite comprise, vérifié
  par `integrity.mjs`.

Le moteur n'importe rien hors de son dossier, sinon les paquets npm du dossier qui le porte et le
module d'interprétation que nomme sa configuration, et ne lit rien d'un site, sinon les fichiers que
nomme sa configuration. Il ne nomme aucune organisation ni aucun produit.

## Lancer les suites

Node, à la version de `.node-version`, et npm. La racine du dépôt et chaque site ont leurs propres
dépendances : `npm ci` dans chacun. Tout ce qui suit tourne hors ligne, sans jeton.

```sh
npm ci
npm test                                  # la suite racine : node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs  # la suite du moteur
```

Chaque site, depuis sa racine :

```sh
cd sites/zurp-embedded                    # ou sites/zurp-astronomics
npm ci
ZURP_CATALOG=simulator ASTRO_TELEMETRY_DISABLED=1 node_modules/.bin/astro build
node scripts/check-dist.mjs               # les contrôles de dist/ propres au site
node zurp-o-matic/readme-kit.mjs          # écrit le kit README dans .zurp-catalog/readme-kit/
node zurp-o-matic/kit-urls.mjs            # chaque URL du site que cite le kit est un fichier de dist/
node --test test/*.test.mjs               # la suite du site
node --test zurp-o-matic/test/*.test.mjs  # la suite du moteur, depuis la copie du site
```

`ZURP_CATALOG` n'a pas de valeur par défaut : un build sans lui échoue. Ici, il vaut toujours
`simulator` ; le déploiement d'un site refuse un catalogue lu depuis le simulateur
(`zurp-o-matic/publish-gate.mjs`).

### Les contrôles hors des suites

La CI les joue après les suites ; ils tournent depuis la racine du dépôt.

```sh
node zurp-o-matic/integrity.mjs           # le dossier du moteur contre son manifeste
(cd sites/zurp-astronomics && node zurp-o-matic/integrity.mjs)
(cd sites/zurp-embedded && node zurp-o-matic/integrity.mjs)
node scripts/harness.mjs                  # chaque liste `## Harness` contre les fichiers de sa suite
```

`integrity.mjs` échoue sur un fichier du dossier modifié, ajouté ou manquant, en nommant chacun.
`harness.mjs` compare la liste `## Harness` de `CLAUDE.md` et de chaque `sites/<site>/CLAUDE.md.safety`
aux fichiers `.mjs` que git suit dans la suite de cette racine : un test ajouté sans sa ligne dans la
liste, ou une ligne sans son fichier, échoue. Aucun des deux ne demande de `npm ci`.

Le contrôle de zUrp Embedded lit ce dépôt comme un membre, comme le lit le build de cette
organisation. La CI récupère le contrôle et la configuration publiés de zUrp Embedded, et les joue ;
sans réseau, elle dit `NO CHECK RAN` et passe. Son équivalent local, après `npm ci` à la racine, avec
le moteur de ce dépôt et la configuration du site qu'il porte :

```sh
node zurp-o-matic/member-check/check.mjs --config sites/zurp-embedded/zurp-o-matic.yml
```

## La CI

`.gitea/workflows/ci.yml`, un seul job : le Node de `.node-version`, les dépendances npm de la racine
et de chaque site, puis l'étape `Suite`, les commandes ci-dessus (le `## Test` de `CLAUDE.md`, mot pour
mot), puis le manifeste du moteur et de ses deux copies, les listes `## Harness`, et le contrôle de
zUrp Embedded. Elle tourne à chaque pull request, et sur `main` une fois par jour.

Une pull request qui ne change que de la documentation (`README*`, `*.md` à la racine, `docs/**`)
saute la suite : sa CI est verte sans la jouer. `test/setup-doc.test.mjs` lit ce README ; un
changement de celui-ci est joué par l'exécution quotidienne de `main`.

Sur GitHub, le seul workflow de ce dépôt est `.github/workflows/zurp-site.yml` : GitHub ne lance aucun
workflow d'un sous-dossier, donc le `deploy.yml` de chaque site est inerte ici.

## Changer le moteur, et le livrer à un site

1. Changer `zurp-o-matic/`, jamais une copie sous `sites/`.
2. Regénérer son manifeste : `node zurp-o-matic/integrity.mjs --write`.
3. Remplacer `sites/zurp-astronomics/zurp-o-matic/` et `sites/zurp-embedded/zurp-o-matic/` par
   `zurp-o-matic/` en entier : supprimer chaque copie, copier le dossier à sa place.
4. Si le nouveau moteur demande quelque chose aux fichiers propres d'un site (sa configuration, son
   `deploy.yml`, …), le changer d'abord ici, dans le dossier du site, et laisser la CI le prouver.

Un site prend le moteur de la même façon, dans son propre dépôt : son `zurp-o-matic/` remplacé par le
dossier entier, jamais un fichier modifié — son déploiement joue `integrity.mjs` avant le build et
s'arrête sur une différence. Puis ce que la copie du site a prouvé ici est livré au site. Une copie
sous `sites/` n'est jamais resynchronisée depuis le dépôt du site ni depuis le site en ligne : elle ne
change que pour prouver une livraison.

## La documentation

- **Pour une organisation qui adopte le moteur** : [le guide de mise en place](zurp-o-matic/setup/README.md),
  en anglais, qui part avec le moteur, et la page de zurp-o-matic,
  https://zurp-embedded.github.io/zurp-o-matic/, qui montre son manuel, en français et en anglais.
- **Le manuel**, `9_Assets/manual/` : les onglets Overview, Setup et Usage de la page, un fichier par
  onglet et par langue (`overview.fr.md`, `overview.en.md`…).
- **Pour qui travaille dans le dépôt** : ce README, et `CLAUDE.md`, les notes des agents (en
  français) ; chaque site a les siennes, `sites/<site>/CLAUDE.md.safety`.

## État et feuille de route

- **En cours de travail.** Il n'y a ni version taguée, ni release, ni paquet : une organisation copie
  le dossier `zurp-o-matic/` en entier.
- **Ce qui est publié, et comment.** Nous publions ce dépôt à raison d'un commit public par
  publication : son historique public est une liste de publications, pas l'historique du travail. Le
  moteur est publié comme le dossier `zurp-o-matic/` de ce dépôt ; les sites le prennent ici.
- **Sa page.** zurp-o-matic est lui-même un membre de zUrp Embedded : le site de cette organisation
  lit `9_Assets/` et ce README, et publie sa page, https://zurp-embedded.github.io/zurp-o-matic/.

## Limites connues pour le développement

- La CI a besoin du réseau pour le contrôle de zUrp Embedded ; sans lui, cette étape passe et le dit.
- Les motifs de `.gitignore` sans `/` en tête s'appliquent aussi sous `sites/` : `node_modules`,
  `dist/`, `.astro/`, `.cache/`, `.zurp-catalog/` y sont ignorés aussi.
- Un checkout qui réécrit les fins de ligne (`core.autocrlf=true` de git) change les octets du
  moteur : `integrity.mjs` échoue alors, et dit pourquoi.

## Comment c'est fait

Tout ici est vibe-codé, et nous l'assumons ouvertement : l'humain derrière zUrp n'a écrit ni le code
ni la documentation. Il a passé six mois à construire LCARS, conçu pour produire du code valide et
validé. Son circuit de tickets (un scoper, des juges, la CI), lourd même pour un README, est le garde-fou.
Les projets de zUrp sont aussi la vitrine de LCARS.

## Contenu du dépôt

| Chemin | Ce que c'est |
|---|---|
| `zurp-o-matic/` | Le moteur, le seul dossier que prend une organisation (« Logiciel », plus haut). |
| `sites/zurp-astronomics/`, `sites/zurp-embedded/` | Les deux sites qui embarquent le moteur, chacun complet : son `package.json` et son verrou, `.node-version`, sa configuration `zurp-o-matic.yml`, son `catalog-simulator/` (des dépôts d'imitation, pour un build hors ligne), ses `content/`, `src/`, `scripts/` et `test/`, son `.github/workflows/deploy.yml`, et **sa copie du moteur**, `sites/<site>/zurp-o-matic/`, identique à l'octet près à `zurp-o-matic/`. Chacun est une référence figée : le dernier arbre livré au dépôt du site de son organisation, pas un miroir de celui-ci. |
| `test/` | La suite racine : les gardes du dépôt (ci-dessous). |
| `scripts/harness.mjs` | Le contrôle des listes `## Harness` contre les suites (« Les contrôles hors des suites », plus haut). |
| `scripts/ci/`, `sommes-ci` | Les recettes de la CI et les sommes de contrôle des archives de Node qu'elle télécharge. |
| `.gitea/workflows/ci.yml` | La CI (« La CI », plus haut). |
| `9_Assets/`, `.github/workflows/zurp-site.yml` | zurp-o-matic comme membre de zUrp Embedded : sa fiche `9_Assets/zurp.yml`, son affiche, son manuel `9_Assets/manual/`, les protocoles de ses mesures (`9_Assets/MEASUREMENTS.md`), et le workflow qui prévient le site de zUrp Embedded quand eux ou les releases changent — copié tel quel depuis cette organisation, jamais modifié ici. |
| `CLAUDE.md` | Les notes des agents qui travaillent dans ce dépôt (en français). Chaque site a les siennes, `sites/<site>/CLAUDE.md.safety`. |

### Les gardes de `test/`

- `engine-copies.test.mjs` : chaque copie `sites/<site>/zurp-o-matic/` est identique à
  `zurp-o-matic/`, à l'octet près ; une différence nomme le site et le fichier.
- `engine-suite.test.mjs` : la suite du moteur ne lit aucun site et ne nomme aucune organisation, et
  les gabarits du kit README sont neutres.
- `member-check.test.mjs` : le contrôle d'un membre rend le verdict du build, sur les simulateurs des
  deux sites.
- `member-sheet.test.mjs` : la fiche et le manuel de zurp-o-matic, lus comme les lit le site de zUrp
  Embedded, langue par langue.
- `setup-deploy.test.mjs`, `setup-doc.test.mjs` : le déploiement de référence et le guide de mise en
  place sont neutres, le guide décrit chaque clé de la configuration, le déploiement de chaque site
  joue les étapes du moteur de la référence, et ce README mène au guide.
- `harness.test.mjs` : `scripts/harness.mjs`, sur des arbres construits pour l'occasion.

## Licence

GPL-3.0-or-later. Voir [`LICENSE`](LICENSE).

---

## Why zurp-o-matic?

A catalog kept by hand is wrong the day a project changes. We keep none: each project of the
organisation declares itself in its own repository — a sheet, a poster, a manual — and zurp-o-matic
reads them all again at each deployment of the site. A project joins the catalog by putting down its
sheet and leaves it by removing it; the site and the READMEs follow, with no list, no database, and
nobody to copy them out. Before anything is published, the CI of each project plays the same check as
the site's build, and only a catalog read on GitHub passes the publication gate. Two organisations,
zUrp Astronomics and zUrp Embedded, run their sites on this one engine, which names neither.

## At a glance

This is the development repository of zurp-o-matic, the engine that builds a GitHub organisation's
catalog from what each project declares in its own repository, for the organisation's Astro site and
its READMEs. This README is for whoever works in the repository: what the engine is and how an
organisation uses it are on its page, https://zurp-embedded.github.io/zurp-o-matic/, and in
**[the setup guide](zurp-o-matic/setup/README.md)**, which goes with the engine.

- **What it reads**: the public repositories of a GitHub organisation, the sheet, poster and manual of
  each, its latest release.
- **What it delivers**: the catalog to the organisation's Astro site, the organisation README and the
  blocks of each project's README, a report at each build.
- **What it does not do**: it renders no page, and never writes in a project's repository.
- **How it is installed**: one folder, `zurp-o-matic/`, copied whole into the site, and one configuration
  file per organisation, `zurp-o-matic.yml`.

## Software

The engine, `zurp-o-matic/`, the only folder an organisation takes.

- Its code: `config.mjs` (it reads and checks an organisation's `zurp-o-matic.yml`), `catalog/` (the
  sources, GitHub and the simulator; the reading and validation of the sheets; the Astro loader and
  the snapshot `.zurp-catalog/`; the report, the release artifacts, the manual, the natures),
  `readme-kit.mjs` and its templates `readme-kit/`, `kit-urls.mjs`, `publish-gate.mjs`, and
  `member-check/`, the check of a member that runs in a member's own CI.
- Its suite, `test/`, on its own data set, `test/data/`: a fictitious organisation. The suite goes
  with the engine to every site, and runs there too.
- `setup/`: the setup guide and `setup/deploy.yml`, the reference deployment an organisation
  copies.
- Its manifest, `SHA256SUMS`: the SHA-256 of each file of the folder, its suite included, checked by
  `integrity.mjs`.

The engine imports nothing outside its folder but the npm packages of the folder that holds it and
the interpretation module its configuration names, and reads nothing of a site but the files its
configuration names. It names no organisation and no product.

## Running the suites

Node, at the version of `.node-version`, and npm. The repository root and each site have their own
dependencies: `npm ci` in each. Everything below runs offline, with no token.

```sh
npm ci
npm test                                  # the root suite: node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs  # the engine's suite
```

Each site, from its root:

```sh
cd sites/zurp-embedded                    # or sites/zurp-astronomics
npm ci
ZURP_CATALOG=simulator ASTRO_TELEMETRY_DISABLED=1 node_modules/.bin/astro build
node scripts/check-dist.mjs               # the site's checks of dist/
node zurp-o-matic/readme-kit.mjs          # writes the README kit into .zurp-catalog/readme-kit/
node zurp-o-matic/kit-urls.mjs            # every URL of the site the kit cites is a file of dist/
node --test test/*.test.mjs               # the site's suite
node --test zurp-o-matic/test/*.test.mjs  # the engine's suite, from the site's copy
```

`ZURP_CATALOG` has no default: a build without it fails. Here it is always `simulator`; the
deployment of a site refuses a catalog read from the simulator (`zurp-o-matic/publish-gate.mjs`).

### The checks outside the suites

The CI plays them after the suites; they run from the repository root.

```sh
node zurp-o-matic/integrity.mjs           # the engine's folder against its manifest
(cd sites/zurp-astronomics && node zurp-o-matic/integrity.mjs)
(cd sites/zurp-embedded && node zurp-o-matic/integrity.mjs)
node scripts/harness.mjs                  # each `## Harness` list against the files of its suite
```

`integrity.mjs` fails on a file of the folder modified, added or missing, naming each.
`harness.mjs` compares the `## Harness` list of `CLAUDE.md` and of each `sites/<site>/CLAUDE.md.safety`
with the `.mjs` files git tracks in the suite of that root: a test added without its line in the
list, or a line without its file, fails. Both need no `npm ci`.

The check of zUrp Embedded reads this repository as a member, as that organisation's build reads it.
The CI fetches the published check and configuration of zUrp Embedded and runs them; without the
network, it says `NO CHECK RAN` and passes. Its local equivalent, after `npm ci` at the root, with
the engine of this repository and the configuration of the site it carries:

```sh
node zurp-o-matic/member-check/check.mjs --config sites/zurp-embedded/zurp-o-matic.yml
```

## The CI

`.gitea/workflows/ci.yml`, one job: Node of `.node-version`, the npm dependencies of the root and of
each site, then the step `Suite`, the commands above (the `## Test` of `CLAUDE.md`, word for word),
then the manifest of the engine and of its two copies, the `## Harness` lists, and the check of
zUrp Embedded. It runs on each pull request, and on `main` once a day.

A pull request that changes only documentation (`README*`, `*.md` at the root, `docs/**`) skips the
suite: its CI is green without playing it. `test/setup-doc.test.mjs` reads this README; a change of
it is played by the daily run of `main`.

On GitHub, the only workflow of this repository is `.github/workflows/zurp-site.yml`: GitHub runs no
workflow of a sub-folder, so the `deploy.yml` of each site is inert here.

## Changing the engine, and delivering it to a site

1. Change `zurp-o-matic/`, never a copy under `sites/`.
2. Regenerate its manifest: `node zurp-o-matic/integrity.mjs --write`.
3. Replace `sites/zurp-astronomics/zurp-o-matic/` and `sites/zurp-embedded/zurp-o-matic/` by
   `zurp-o-matic/` whole: delete each copy, copy the folder in its place.
4. If the new engine asks something of a site's own files (its configuration, its
   `deploy.yml`, …), change it in the site's folder here first, and let the CI prove it.

A site takes the engine the same way, in its own repository: its `zurp-o-matic/` replaced by the
folder whole, never a file edited — its deployment runs `integrity.mjs` before the build and stops on
a difference. Then what the site's copy here proved is delivered to the site. A copy under `sites/`
is never resynchronised from the site's repository or from the site online: it changes only to prove
a delivery.

## Documentation

- **For an organisation that adopts the engine**: [the setup guide](zurp-o-matic/setup/README.md),
  which goes with the engine, and the page of zurp-o-matic,
  https://zurp-embedded.github.io/zurp-o-matic/, which shows its manual, in English and in French.
- **The manual**, `9_Assets/manual/`: the Overview, Setup and Usage tabs of the page, one file per
  tab and per language (`overview.en.md`, `overview.fr.md`…).
- **For whoever works in the repository**: this README, and `CLAUDE.md`, the notes of the agents (in
  French); each site has its own, `sites/<site>/CLAUDE.md.safety`.

## Status & roadmap

- **Work in progress.** There is no tagged version, no release and no package: an organisation
  copies the `zurp-o-matic/` folder whole.
- **What is published, and how.** We publish this repository one public commit per publication: its
  public history is a list of publications, not the history of the work. The engine is published as
  this repository's `zurp-o-matic/` folder; the sites take it from here.
- **Its page.** zurp-o-matic is itself a member of zUrp Embedded: the site of that organisation
  reads `9_Assets/` and this README, and publishes its page, https://zurp-embedded.github.io/zurp-o-matic/.

## Known limits for development

- The CI needs the network for the check of zUrp Embedded; without it, that step passes and says so.
- `.gitignore` patterns without a leading `/` also apply under `sites/`: `node_modules`, `dist/`,
  `.astro/`, `.cache/`, `.zurp-catalog/` are ignored there too.
- A checkout that rewrites line endings (git's `core.autocrlf=true`) changes the bytes of the
  engine: `integrity.mjs` then fails, and says why.

## How this is made

Everything here is vibe-coded, and we claim it openly: the human behind zUrp has written neither the
code nor the docs. They spent six months building LCARS, designed to produce code that is valid and
validated. Its ticket workflow (a scoper, judges, the CI), heavy even for a README, is the safeguard.
zUrp's projects are also the showcase of LCARS.

## Repository layout

| Path | What it is |
|---|---|
| `zurp-o-matic/` | The engine, the only folder an organisation takes ("Software", above). |
| `sites/zurp-astronomics/`, `sites/zurp-embedded/` | The two sites that embed the engine, each complete: its `package.json` and lock, `.node-version`, its configuration `zurp-o-matic.yml`, its `catalog-simulator/` (imitation repositories, for an offline build), its `content/`, `src/`, `scripts/` and `test/`, its `.github/workflows/deploy.yml`, and **its copy of the engine**, `sites/<site>/zurp-o-matic/`, identical byte for byte to `zurp-o-matic/`. Each is a frozen reference: the last tree delivered to the repository of its organisation's site, not a mirror of it. |
| `test/` | The root suite: the guards of the repository (below). |
| `scripts/harness.mjs` | The check of the `## Harness` lists against the suites ("The checks outside the suites", above). |
| `scripts/ci/`, `sommes-ci` | The recipes of the CI and the checksums of the Node archives it downloads. |
| `.gitea/workflows/ci.yml` | The CI ("The CI", above). |
| `9_Assets/`, `.github/workflows/zurp-site.yml` | zurp-o-matic as a member of zUrp Embedded: its sheet `9_Assets/zurp.yml`, its poster, its manual `9_Assets/manual/`, the protocols of its measurements (`9_Assets/MEASUREMENTS.md`), and the workflow that signals the site of zUrp Embedded when they or the releases change — copied as is from that organisation, never edited here. |
| `CLAUDE.md` | The notes of the agents that work in this repository (in French). Each site has its own, `sites/<site>/CLAUDE.md.safety`. |

### The guards of `test/`

- `engine-copies.test.mjs`: each copy `sites/<site>/zurp-o-matic/` is identical to `zurp-o-matic/`,
  byte for byte; a difference names the site and the file.
- `engine-suite.test.mjs`: the engine's suite reads no site and names no organisation, and the
  templates of the README kit are neutral.
- `member-check.test.mjs`: the check of a member gives the verdict of the build, on the simulators of
  both sites.
- `member-sheet.test.mjs`: the sheet and the manual of zurp-o-matic, read as the site of zUrp
  Embedded reads them, language by language.
- `setup-deploy.test.mjs`, `setup-doc.test.mjs`: the reference deployment and the setup guide are
  neutral, the guide describes every key of the configuration, the deployment of each site plays the
  engine's steps of the reference, and this README links to the guide.
- `harness.test.mjs`: `scripts/harness.mjs`, on trees built for the occasion.

## License

GPL-3.0-or-later. See [`LICENSE`](LICENSE).

---

<!-- zurp-readme-footer:begin — paste this block once, at the end of the README, never again: the plate and the signature update themselves at each build of the site — do not edit it -->
<p align="center"><a href="https://zurp-embedded.github.io/"><img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded corporate logotype" width="400"></a></p>

<p align="center"><img src="https://zurp-embedded.github.io/brand/signature.png" alt="zUrp Embedded signature" width="400"></p>

<p align="center"><a href="https://zurp-embedded.github.io/">Website</a> · <a href="https://github.com/zUrp-Embedded">GitHub organisation</a></p>
<!-- zurp-readme-footer:end -->
