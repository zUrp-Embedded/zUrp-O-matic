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
- **Ce dépôt** : le moteur et sa suite, rien d'autre. Chaque site vit dans son dépôt, reçoit le
  moteur par un envoi et prouve chez lui.
- **Ce README** s'adresse à qui travaille dans le dépôt ; l'usage du moteur est sur sa page,
  https://zurp-embedded.github.io/zurp-o-matic/, et dans **[le guide de mise en place](zurp-o-matic/setup/README.fr.md)**.

## Lancer les suites

Node, à la version de `.node-version`, et npm. Hors `npm ci`, qui lit le registre npm, tout tourne
hors ligne, sans jeton.

```sh
npm ci
npm test                                  # la suite racine : node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs  # la suite du moteur
```

Hors des suites, depuis la racine du dépôt :

```sh
node zurp-o-matic/integrity.mjs           # échoue sur un fichier modifié, ajouté ou manquant
node scripts/harness.mjs                  # un test absent de `## Harness`, ou l'inverse
# ce dépôt, contre la configuration de zUrp Embedded gardée dans test/data/zurp-embedded/
node zurp-o-matic/member-check/check.mjs --config test/data/zurp-embedded/zurp-o-matic.yml
```

## La CI

`.gitea/workflows/ci.yml`, à chaque pull request et chaque jour sur `main` : le `## Test` de
`CLAUDE.md` (le premier bloc ci-dessus en est un abrégé), puis le manifeste du moteur, la liste
`## Harness`, et le contrôle publié de zUrp Embedded, qui sans réseau dit `NO CHECK RAN` et passe.
Une pull request qui ne change que `README*`, `*.md` à la racine ou `docs/**` saute la suite : ce
README, que lit `test/setup-doc.test.mjs`, est joué chaque jour. Sur GitHub, le seul workflow est
`.github/workflows/zurp-site.yml`.

La fiche de ce dépôt est lue hors ligne contre les règles de zUrp Embedded gardées dans
`test/data/zurp-embedded/` : elles sont figées et ne se resynchronisent pas avec le site ; le
contrôle vivant est l'étape « Check of zUrp-Embedded » de la CI.

## Changer le moteur, et le livrer à un site

1. Changer `zurp-o-matic/`. Il n'importe rien hors de son dossier, sinon les paquets npm du dossier
   qui le porte et le module d'interprétation que nomme sa configuration ; il ne lit d'un site que
   les fichiers qu'elle nomme. Son code, hors commentaires, ne nomme ni organisation ni produit d'un
   simulateur, sauf sa page (`ENGINE_PAGE`, chez zUrp Embedded).
2. Regénérer son manifeste, `SHA256SUMS` : `node zurp-o-matic/integrity.mjs --write`. Un checkout qui
   réécrit les fins de ligne (`core.autocrlf=true`) change ses octets, et `integrity.mjs` échoue.
3. Envoyer le moteur à chaque site : le zip du dossier `zurp-o-matic/`, ses sommes, et un LISEZMOI de
   ce que le site doit connaître. Le site remplace son `zurp-o-matic/` par le dossier en entier et
   prouve chez lui : son déploiement joue `integrity.mjs` avant le build.

## Comment c'est fait

zurp-o-matic est fait avec [LCARS-fleet](https://github.com/zUrp-Embedded/LCARS-fleet).

## Contenu du dépôt

| Chemin | Ce que c'est |
|---|---|
| `zurp-o-matic/` | Le moteur : `config.mjs` (lit et vérifie le `zurp-o-matic.yml` d'une organisation) ; `catalog/` (les sources, GitHub et le simulateur ; la lecture et la validation des fiches ; le loader Astro et le snapshot `.zurp-catalog/` ; le rapport, les artefacts de release, le manuel, les natures) ; `readme-kit.mjs` et ses gabarits `readme-kit/` ; `kit-urls.mjs` ; `publish-gate.mjs` ; `member-check/`, le contrôle qui tourne dans la CI d'un membre ; `setup/`, le guide de mise en place et le `deploy.yml` de référence ; `test/`, sa suite, sur une organisation fictive (`test/data/`), qui part avec lui dans chaque site ; `SHA256SUMS` et `integrity.mjs`, son manifeste. |
| `test/` | La suite racine : la suite du moteur neutre, la ligne de CI du contrôle de zUrp Embedded, la fiche et le manuel lus comme zUrp Embedded les lit, le déploiement et le guide de mise en place neutres, `scripts/harness.mjs`. Ses données, `test/data/` : les règles de zUrp Embedded gardées figées (`zurp-embedded/`) et les noms que refusent les gardes de neutralité (`names.mjs`). |
| `.gitea/workflows/ci.yml`, `scripts/`, `sommes-ci` | La CI, ses recettes (`scripts/ci/`), le contrôle des listes `## Harness` contre les suites (`scripts/harness.mjs`), et les sommes des archives de Node qu'elle télécharge. |
| `9_Assets/`, `.github/workflows/zurp-site.yml` | zurp-o-matic membre de zUrp Embedded : sa fiche `zurp.yml`, son affiche, son manuel `manual/` (les onglets de sa page), les protocoles de ses mesures (`MEASUREMENTS.fr.md`, `MEASUREMENTS.md`), et le workflow de signal, copié tel quel. Le site lit `9_Assets/` et ce README. |
| `CLAUDE.md` | Les notes des agents, en français. |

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
- **This repository**: the engine and its suite, nothing else. Each site lives in its own repository,
  receives the engine by a delivery and proves it there.
- **This README** is for whoever works in the repository; using the engine is on its page,
  https://zurp-embedded.github.io/zurp-o-matic/, and in **[the setup guide](zurp-o-matic/setup/README.md)**.

## Running the suites

Node, at the version of `.node-version`, and npm. Apart from `npm ci`, which reads the npm registry,
everything runs offline, with no token.

```sh
npm ci
npm test                                  # the root suite: node --test test/*.test.mjs
node --test zurp-o-matic/test/*.test.mjs  # the engine's suite
```

Outside the suites, from the repository root:

```sh
node zurp-o-matic/integrity.mjs           # fails on a file modified, added or missing
node scripts/harness.mjs                  # a test absent from `## Harness`, or the reverse
# this repo, against zUrp Embedded's configuration kept in test/data/zurp-embedded/
node zurp-o-matic/member-check/check.mjs --config test/data/zurp-embedded/zurp-o-matic.yml
```

## The CI

`.gitea/workflows/ci.yml`, on each pull request and every day on `main`: the `## Test` of
`CLAUDE.md` (the first block above abridges it), then the manifest of the engine, the `## Harness`
list, and the published check of zUrp Embedded, which without the network says `NO CHECK RAN` and
passes. A pull request that changes only `README*`, `*.md` at the root or `docs/**` skips the suite:
this README, which `test/setup-doc.test.mjs` reads, is played every day. On GitHub, the only
workflow is `.github/workflows/zurp-site.yml`.

This repository's sheet is read offline against zUrp Embedded's rules kept in
`test/data/zurp-embedded/`: they are frozen and never resynchronised with the site; the living check
is the step « Check of zUrp-Embedded » of the CI.

## Changing the engine, and delivering it to a site

1. Change `zurp-o-matic/`. It imports nothing outside its folder but the npm packages of the folder
   that holds it and the interpretation module its configuration names; it reads nothing of a site
   but the files the configuration names. Its code, comments aside, names no organisation and no
   product of a simulator, but its page (`ENGINE_PAGE`, at zUrp Embedded).
2. Regenerate its manifest, `SHA256SUMS`: `node zurp-o-matic/integrity.mjs --write`. A checkout that
   rewrites line endings (`core.autocrlf=true`) changes its bytes, and `integrity.mjs` fails.
3. Send the engine to each site: the zip of the folder `zurp-o-matic/`, its checksums, and a README
   of what the site must know. The site replaces its `zurp-o-matic/` by the folder whole and proves
   it there: its deployment runs `integrity.mjs` before the build.

## How this is made

zurp-o-matic is made with [LCARS-fleet](https://github.com/zUrp-Embedded/LCARS-fleet).

## Repository layout

| Path | What it is |
|---|---|
| `zurp-o-matic/` | The engine: `config.mjs` (reads and checks an organisation's `zurp-o-matic.yml`); `catalog/` (the sources, GitHub and the simulator; the reading and validation of the sheets; the Astro loader and the snapshot `.zurp-catalog/`; the report, the release artifacts, the manual, the natures); `readme-kit.mjs` and its templates `readme-kit/`; `kit-urls.mjs`; `publish-gate.mjs`; `member-check/`, the check that runs in a member's CI; `setup/`, the setup guide and the reference `deploy.yml`; `test/`, its suite, on a fictitious organisation (`test/data/`), which goes with it to each site; `SHA256SUMS` and `integrity.mjs`, its manifest. |
| `test/` | The root suite: the engine's suite neutral, the line of CI of zUrp Embedded's check, the sheet and the manual read as zUrp Embedded reads them, the reference deployment and the setup guide neutral, `scripts/harness.mjs`. Its data, `test/data/`: zUrp Embedded's rules kept frozen (`zurp-embedded/`) and the names the neutrality guards refuse (`names.mjs`). |
| `.gitea/workflows/ci.yml`, `scripts/`, `sommes-ci` | The CI, its recipes (`scripts/ci/`), the check of the `## Harness` lists against the suites (`scripts/harness.mjs`), and the checksums of the Node archives it downloads. |
| `9_Assets/`, `.github/workflows/zurp-site.yml` | zurp-o-matic as a member of zUrp Embedded: its sheet `zurp.yml`, its poster, its manual `manual/` (the tabs of its page), the protocols of its measurements (`MEASUREMENTS.md`, `MEASUREMENTS.fr.md`), and the signal workflow, copied as is. The site reads `9_Assets/` and this README. |
| `CLAUDE.md` | The notes of the agents, in French. |

## License

GPL-3.0-or-later. See [`LICENSE`](LICENSE).

---

<!-- zurp-readme-footer:begin — paste this block once, at the end of the README, never again: the plate and the signature update themselves at each build of the site — do not edit it -->
<p align="center"><a href="https://zurp-embedded.github.io/"><img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded corporate logotype" width="400"></a></p>

<p align="center"><img src="https://zurp-embedded.github.io/brand/signature.png" alt="zUrp Embedded signature" width="400"></p>

<p align="center"><a href="https://zurp-embedded.github.io/">Website</a> · <a href="https://github.com/zUrp-Embedded">GitHub organisation</a></p>
<!-- zurp-readme-footer:end -->
