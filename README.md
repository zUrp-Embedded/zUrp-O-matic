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
projet d'une organisation GitHub se déclare dans son dépôt, et zurp-o-matic les relit tous à chaque
déploiement pour en tirer le site et les README. zUrp Astronomics et zUrp Embedded tournent dessus.

## En bref

- **Le moteur**, `zurp-o-matic/` : le dossier qu'une organisation copie en entier dans son site, à
  côté de son `zurp-o-matic.yml`. Il ne rend aucune page et n'écrit jamais dans le dépôt d'un projet.
- **Ce dépôt** : le moteur, sa suite, et les deux sites qui l'embarquent, où chaque livraison se prouve.
- **Ce README** s'adresse à qui travaille dans le dépôt ; l'usage du moteur est sur sa page,
  https://zurp-embedded.github.io/zurp-o-matic/, et dans **[le guide de mise en place](zurp-o-matic/setup/README.fr.md)**.

## Lancer les suites

Node, à la version de `.node-version`, et npm, à la racine et dans chaque site, qui a ses propres
dépendances. Hors `npm ci`, qui lit le registre npm, tout tourne hors ligne, sans jeton.

```sh
npm ci
npm test                                  # la suite racine : node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs  # la suite du moteur
cd sites/zurp-embedded                    # puis chaque site, depuis sa racine (ou sites/zurp-astronomics)
npm ci
ZURP_CATALOG=simulator ASTRO_TELEMETRY_DISABLED=1 node_modules/.bin/astro build
node scripts/check-dist.mjs               # les contrôles de dist/ propres au site
node zurp-o-matic/readme-kit.mjs          # écrit le kit README dans .zurp-catalog/readme-kit/
node zurp-o-matic/kit-urls.mjs            # chaque URL du site que cite le kit est un fichier de dist/
node --test test/*.test.mjs               # la suite du site
node --test zurp-o-matic/test/*.test.mjs  # la suite du moteur, depuis la copie du site
```

`ZURP_CATALOG` n'a pas de valeur par défaut : un build sans lui échoue. Ici il vaut `simulator`, que
le déploiement d'un site refuse (`zurp-o-matic/publish-gate.mjs`). Les motifs de `.gitignore` sans
`/` en tête valent aussi sous `sites/` (`node_modules`, `dist/`, `.astro/`, `.zurp-catalog/`…).

Hors des suites, depuis la racine du dépôt :

```sh
node zurp-o-matic/integrity.mjs           # le moteur contre son manifeste : fichier modifié, ajouté ou manquant
(cd sites/zurp-astronomics && node zurp-o-matic/integrity.mjs)
(cd sites/zurp-embedded && node zurp-o-matic/integrity.mjs)
node scripts/harness.mjs                  # un test sans sa ligne dans une liste `## Harness`, ou l'inverse
node zurp-o-matic/member-check/check.mjs --config sites/zurp-embedded/zurp-o-matic.yml  # ce dépôt lu comme un membre de zUrp Embedded
```

## La CI

`.gitea/workflows/ci.yml`, à chaque pull request et chaque jour sur `main` : le `## Test` de
`CLAUDE.md` (le bloc ci-dessus en est un abrégé), puis le manifeste du moteur et de ses deux copies,
les listes `## Harness`, et le contrôle publié de zUrp Embedded, qui sans réseau dit `NO CHECK RAN`
et passe. Une pull request qui ne change que `README*`, `*.md` à la racine ou `docs/**` saute la
suite : ce README, que lit `test/setup-doc.test.mjs`, est joué chaque jour. Sur GitHub, le seul
workflow est `.github/workflows/zurp-site.yml` : le `deploy.yml` de chaque site y est inerte.

## Changer le moteur, et le livrer à un site

1. Changer `zurp-o-matic/`, jamais une copie sous `sites/`. Il n'importe rien hors de son dossier, sinon
   les paquets npm du dossier qui le porte et le module d'interprétation que nomme sa configuration ;
   il ne lit d'un site que les fichiers qu'elle nomme. Son code, hors commentaires, ne nomme ni
   organisation ni produit d'un simulateur, sauf sa page (`ENGINE_PAGE`, chez zUrp Embedded).
2. Regénérer son manifeste, `SHA256SUMS` : `node zurp-o-matic/integrity.mjs --write`. Un checkout qui
   réécrit les fins de ligne (`core.autocrlf=true`) change ses octets, et `integrity.mjs` échoue.
3. Remplacer `sites/zurp-astronomics/zurp-o-matic/` et `sites/zurp-embedded/zurp-o-matic/` par
   `zurp-o-matic/` en entier : supprimer chaque copie, copier le dossier à sa place.
4. Si le nouveau moteur demande quelque chose aux fichiers propres d'un site (sa configuration, son
   `deploy.yml`, …), le changer d'abord ici, dans le dossier du site, et laisser la CI le prouver.
5. Livrer au dépôt du site ce que sa copie a prouvé, son `zurp-o-matic/` remplacé de même : son
   déploiement joue `integrity.mjs` avant le build. Une copie sous `sites/` ne change que pour
   prouver une livraison, jamais resynchronisée depuis le dépôt du site.

## Comment c'est fait

zurp-o-matic est fait avec [LCARS-fleet](https://github.com/zUrp-Embedded/LCARS-fleet).

## Contenu du dépôt

| Chemin | Ce que c'est |
|---|---|
| `zurp-o-matic/` | Le moteur : `config.mjs` (lit et vérifie le `zurp-o-matic.yml` d'une organisation) ; `catalog/` (les sources, GitHub et le simulateur ; la lecture et la validation des fiches ; le loader Astro et le snapshot `.zurp-catalog/` ; le rapport, les artefacts de release, le manuel, les natures) ; `readme-kit.mjs` et ses gabarits `readme-kit/` ; `kit-urls.mjs` ; `publish-gate.mjs` ; `member-check/`, le contrôle qui tourne dans la CI d'un membre ; `setup/`, le guide de mise en place et le `deploy.yml` de référence ; `test/`, sa suite, sur une organisation fictive (`test/data/`), qui part avec lui dans chaque site ; `SHA256SUMS` et `integrity.mjs`, son manifeste. |
| `sites/zurp-astronomics/`, `sites/zurp-embedded/` | Les deux sites qui embarquent le moteur, chacun complet (dépendances, `zurp-o-matic.yml`, `catalog-simulator/` pour un build hors ligne, `content/`, `src/`, `scripts/`, `test/`, `deploy.yml`) avec sa copie du moteur, identique à l'octet près. Chacun est une référence figée : le dernier arbre livré au dépôt de son site, pas un miroir. |
| `test/` | La suite racine : les copies du moteur identiques, la suite du moteur neutre, le contrôle d'un membre face au build, la fiche et le manuel lus comme zUrp Embedded les lit, le déploiement et le guide de mise en place neutres, `scripts/harness.mjs`. |
| `.gitea/workflows/ci.yml`, `scripts/`, `sommes-ci` | La CI, ses recettes (`scripts/ci/`), le contrôle des listes `## Harness` contre les suites (`scripts/harness.mjs`), et les sommes des archives de Node qu'elle télécharge. |
| `9_Assets/`, `.github/workflows/zurp-site.yml` | zurp-o-matic membre de zUrp Embedded : sa fiche `zurp.yml`, son affiche, son manuel `manual/` (les onglets de sa page), les protocoles de ses mesures (`MEASUREMENTS.fr.md`, `MEASUREMENTS.md`), et le workflow de signal, copié tel quel. Le site lit `9_Assets/` et ce README. |
| `CLAUDE.md` | Les notes des agents, en français ; chaque site a les siennes, `sites/<site>/CLAUDE.md.safety`. |

## Licence

GPL-3.0-or-later. Voir [`LICENSE`](LICENSE).

---

## Why zurp-o-matic?

A catalog kept by hand is wrong the day a project changes. We keep none: each project of a GitHub
organisation declares itself in its repository, and zurp-o-matic reads them all again at each
deployment to build the site and the READMEs from them. zUrp Astronomics and zUrp Embedded run on it.

## At a glance

- **The engine**, `zurp-o-matic/`: the folder an organisation copies whole into its site, beside its
  `zurp-o-matic.yml`. It renders no page and never writes in a project's repository.
- **This repository**: the engine, its suite, and the two sites that embed it, where each delivery is proven.
- **This README** is for whoever works in the repository; using the engine is on its page,
  https://zurp-embedded.github.io/zurp-o-matic/, and in **[the setup guide](zurp-o-matic/setup/README.md)**.

## Running the suites

Node, at the version of `.node-version`, and npm, at the root and in each site, which has its own
dependencies. But for `npm ci`, which reads the npm registry, everything runs offline, with no token.

```sh
npm ci
npm test                                  # the root suite: node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs  # the engine's suite
cd sites/zurp-embedded                    # then each site, from its root (or sites/zurp-astronomics)
npm ci
ZURP_CATALOG=simulator ASTRO_TELEMETRY_DISABLED=1 node_modules/.bin/astro build
node scripts/check-dist.mjs               # the site's own checks of dist/
node zurp-o-matic/readme-kit.mjs          # writes the README kit into .zurp-catalog/readme-kit/
node zurp-o-matic/kit-urls.mjs            # every URL of the site the kit cites is a file of dist/
node --test test/*.test.mjs               # the site's suite
node --test zurp-o-matic/test/*.test.mjs  # the engine's suite, from the site's copy
```

`ZURP_CATALOG` has no default: a build without it fails. Here it is `simulator`, which the
deployment of a site refuses (`zurp-o-matic/publish-gate.mjs`). `.gitignore` patterns without a
leading `/` also apply under `sites/` (`node_modules`, `dist/`, `.astro/`, `.zurp-catalog/`…).

Outside the suites, from the repository root:

```sh
node zurp-o-matic/integrity.mjs           # the engine against its manifest: a file modified, added or missing
(cd sites/zurp-astronomics && node zurp-o-matic/integrity.mjs)
(cd sites/zurp-embedded && node zurp-o-matic/integrity.mjs)
node scripts/harness.mjs                  # a test without its line in a `## Harness` list, or the reverse
node zurp-o-matic/member-check/check.mjs --config sites/zurp-embedded/zurp-o-matic.yml  # this repository read as a member of zUrp Embedded
```

## The CI

`.gitea/workflows/ci.yml`, on each pull request and every day on `main`: the `## Test` of
`CLAUDE.md` (the block above abridges it), then the manifest of the engine and of its two copies,
the `## Harness` lists, and the published check of zUrp Embedded, which without the network says
`NO CHECK RAN` and passes. A pull request that changes only `README*`, `*.md` at the root or
`docs/**` skips the suite: this README, which `test/setup-doc.test.mjs` reads, is played every day.
On GitHub, the only workflow is `.github/workflows/zurp-site.yml`: each site's `deploy.yml` is inert there.

## Changing the engine, and delivering it to a site

1. Change `zurp-o-matic/`, never a copy under `sites/`. It imports nothing outside its folder but the
   npm packages of the folder that holds it and the interpretation module its configuration names;
   it reads nothing of a site but the files the configuration names. Its code, comments aside, names
   no organisation and no product of a simulator, but its page (`ENGINE_PAGE`, at zUrp Embedded).
2. Regenerate its manifest, `SHA256SUMS`: `node zurp-o-matic/integrity.mjs --write`. A checkout that
   rewrites line endings (`core.autocrlf=true`) changes its bytes, and `integrity.mjs` fails.
3. Replace `sites/zurp-astronomics/zurp-o-matic/` and `sites/zurp-embedded/zurp-o-matic/` by
   `zurp-o-matic/` whole: delete each copy, copy the folder in its place.
4. If the new engine asks something of a site's own files (its configuration, its `deploy.yml`, …),
   change it here first, in the site's folder, and let the CI prove it.
5. Deliver to the site's repository what its copy proved, its `zurp-o-matic/` replaced the same way:
   its deployment runs `integrity.mjs` before the build. A copy under `sites/` changes only to
   prove a delivery, never resynchronised from the site's repository.

## How this is made

zurp-o-matic is made with [LCARS-fleet](https://github.com/zUrp-Embedded/LCARS-fleet).

## Repository layout

| Path | What it is |
|---|---|
| `zurp-o-matic/` | The engine: `config.mjs` (reads and checks an organisation's `zurp-o-matic.yml`); `catalog/` (the sources, GitHub and the simulator; the reading and validation of the sheets; the Astro loader and the snapshot `.zurp-catalog/`; the report, the release artifacts, the manual, the natures); `readme-kit.mjs` and its templates `readme-kit/`; `kit-urls.mjs`; `publish-gate.mjs`; `member-check/`, the check that runs in a member's CI; `setup/`, the setup guide and the reference `deploy.yml`; `test/`, its suite, on a fictitious organisation (`test/data/`), which goes with it to each site; `SHA256SUMS` and `integrity.mjs`, its manifest. |
| `sites/zurp-astronomics/`, `sites/zurp-embedded/` | The two sites that embed the engine, each complete (dependencies, `zurp-o-matic.yml`, `catalog-simulator/` for an offline build, `content/`, `src/`, `scripts/`, `test/`, `deploy.yml`) with its copy of the engine, identical byte for byte. Each is a frozen reference: the last tree delivered to its site's repository, not a mirror. |
| `test/` | The root suite: the engine's copies identical, the engine's suite neutral, the check of a member against the build, the sheet and the manual read as zUrp Embedded reads them, the reference deployment and the setup guide neutral, `scripts/harness.mjs`. |
| `.gitea/workflows/ci.yml`, `scripts/`, `sommes-ci` | The CI, its recipes (`scripts/ci/`), the check of the `## Harness` lists against the suites (`scripts/harness.mjs`), and the checksums of the Node archives it downloads. |
| `9_Assets/`, `.github/workflows/zurp-site.yml` | zurp-o-matic as a member of zUrp Embedded: its sheet `zurp.yml`, its poster, its manual `manual/` (the tabs of its page), the protocols of its measurements (`MEASUREMENTS.md`, `MEASUREMENTS.fr.md`), and the signal workflow, copied as is. The site reads `9_Assets/` and this README. |
| `CLAUDE.md` | The notes of the agents, in French; each site has its own, `sites/<site>/CLAUDE.md.safety`. |

## License

GPL-3.0-or-later. See [`LICENSE`](LICENSE).

---

<!-- zurp-readme-footer:begin — paste this block once, at the end of the README, never again: the plate and the signature update themselves at each build of the site — do not edit it -->
<p align="center"><a href="https://zurp-embedded.github.io/"><img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded corporate logotype" width="400"></a></p>

<p align="center"><img src="https://zurp-embedded.github.io/brand/signature.png" alt="zUrp Embedded signature" width="400"></p>

<p align="center"><a href="https://zurp-embedded.github.io/">Website</a> · <a href="https://github.com/zUrp-Embedded">GitHub organisation</a></p>
<!-- zurp-readme-footer:end -->
