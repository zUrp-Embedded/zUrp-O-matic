<!-- zurp-readme-header:begin — paste this block once, never again: the poster and the badges update themselves at each build of the site — do not edit it -->
<div align="center">

<a href="https://zurp-embedded.github.io/zurp-o-matic/"><img src="9_Assets/zurp-o-matic.webp" alt="zUrp Embedded product poster" width="420"></a>

![status](https://img.shields.io/endpoint?url=https%3A%2F%2Fzurp-embedded.github.io%2Fbrand%2Fstatus%2Fzurp-o-matic.json)
![software licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/software.svg)
![hardware licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/hardware.svg)

</div>

<!-- zurp-readme-header:end -->

# zurp-o-matic

This is the development repository of zurp-o-matic, the engine that builds a GitHub organisation's
catalog from what each project declares in its own repository, for the organisation's Astro site and
its READMEs. This README is for whoever works in the repository: what the engine is and how an
organisation uses it are on its page, https://zurp-embedded.github.io/zurp-o-matic/, and in
**[the setup guide](zurp-o-matic/setup/README.md)**, which goes with the engine.

## State

- **Work in progress.** There is no tagged version, no release and no package: an organisation
  copies the `zurp-o-matic/` folder whole.
- **What is published, and how.** This repository is published one public commit per publication:
  its public history is a list of publications, not the history of the work. The engine is
  published as this repository's `zurp-o-matic/` folder; the sites take it from here.
- **Its page.** zurp-o-matic is itself a member of zUrp Embedded: the site of that organisation
  reads `9_Assets/` and this README, and publishes the page above.

## Layout

| Path | What it is |
|---|---|
| `zurp-o-matic/` | The engine, the only folder an organisation takes (below). |
| `sites/zurp-astronomics/`, `sites/zurp-embedded/` | The two sites that embed the engine, each complete: its `package.json` and lock, `.node-version`, its configuration `zurp-o-matic.yml`, its `catalog-simulator/` (imitation repositories, for an offline build), its `content/`, `src/`, `scripts/` and `test/`, its `.github/workflows/deploy.yml`, and **its copy of the engine**, `sites/<site>/zurp-o-matic/`, identical byte for byte to `zurp-o-matic/`. Each is a frozen reference: the last tree delivered to the repository of its organisation's site, not a mirror of it. |
| `test/` | The root suite: the guards of the repository (below). |
| `scripts/harness.mjs` | The check of the `## Harness` lists against the suites (below). |
| `scripts/ci/`, `sommes-ci` | The recipes of the CI and the checksums of the Node archives it downloads. |
| `.gitea/workflows/ci.yml` | The CI (below). |
| `9_Assets/`, `.github/workflows/zurp-site.yml` | zurp-o-matic as a member of zUrp Embedded: its sheet `9_Assets/zurp.yml`, its poster, the protocols of its measurements (`9_Assets/MEASUREMENTS.md`), and the workflow that signals the site of zUrp Embedded when they or the releases change — copied as is from that organisation, never edited here. |
| `CLAUDE.md` | The notes of the agents that work in this repository (in French). Each site has its own, `sites/<site>/CLAUDE.md.safety`. |

### The engine, `zurp-o-matic/`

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

### The guards of `test/`

- `engine-copies.test.mjs`: each copy `sites/<site>/zurp-o-matic/` is identical to `zurp-o-matic/`,
  byte for byte; a difference names the site and the file.
- `engine-suite.test.mjs`: the engine's suite reads no site and names no organisation, and the
  templates of the README kit are neutral.
- `member-check.test.mjs`: the check of a member gives the verdict of the build, on the simulators of
  both sites.
- `member-sheet.test.mjs`: the sheet of zurp-o-matic, read as the site of zUrp Embedded reads it.
- `setup-deploy.test.mjs`, `setup-doc.test.mjs`: the reference deployment and the setup guide are
  neutral, the guide describes every key of the configuration, the deployment of each site plays the
  engine's steps of the reference, and this README links to the guide.
- `harness.test.mjs`: `scripts/harness.mjs`, on trees built for the occasion.

## Running the suites

Node 24 (`.node-version`: 24.22.3) and npm. The repository root and each site have their own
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

## Known limits for development

- The CI needs the network for the check of zUrp Embedded; without it, that step passes and says so.
- `.gitignore` patterns without a leading `/` also apply under `sites/`: `node_modules`, `dist/`,
  `.astro/`, `.cache/`, `.zurp-catalog/` are ignored there too.
- A checkout that rewrites line endings (git's `core.autocrlf=true`) changes the bytes of the
  engine: `integrity.mjs` then fails, and says why.

## How this is made

Everything here is vibe-coded, and it is claimed openly: the human behind zUrp has written neither
the code nor the docs. They spent six months building LCARS, designed to produce code that is valid
and validated. Its ticket workflow (a scoper, judges, the CI), heavy even for a README, is the
safeguard. zUrp's projects are also the showcase of LCARS.

## Licence

GPL-3.0-or-later. See [`LICENSE`](LICENSE).

<!-- zurp-readme-footer:begin — paste this block once, at the end of the README, never again: the plate and the signature update themselves at each build of the site — do not edit it -->
<p align="center"><a href="https://zurp-embedded.github.io/"><img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded corporate logotype" width="400"></a></p>

<p align="center"><img src="https://zurp-embedded.github.io/brand/signature.png" alt="zUrp Embedded signature" width="400"></p>

<p align="center"><a href="https://zurp-embedded.github.io/">Website</a> · <a href="https://github.com/zUrp-Embedded">GitHub organisation</a></p>
<!-- zurp-readme-footer:end -->
