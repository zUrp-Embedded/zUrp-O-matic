<!-- zurp-readme-header:begin — paste this block once, never again: the poster and the badges update themselves at each build of the site — do not edit it -->
<div align="center">

<a href="https://zurp-embedded.github.io/zurp-o-matic/"><img src="9_Assets/zurp-o-matic.webp" alt="zUrp Embedded product poster" width="420"></a>

![status](https://img.shields.io/endpoint?url=https%3A%2F%2Fzurp-embedded.github.io%2Fbrand%2Fstatus%2Fzurp-o-matic.json)
![software licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/software.svg)
![hardware licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/hardware.svg)

</div>

<!-- zurp-readme-header:end -->

# zurp-o-matic

zurp-o-matic builds a GitHub organisation's catalog from what each project declares in its own
repository, for the organisation's Astro site and its READMEs.

It reads the public repositories of the organisation and validates the sheet each project keeps
there (`9_Assets/zurp.yml`) against one schema: the engine's base fields and the organisation's own.
A project whose sheet does not pass is left out and reported; in strict mode, the build fails. Of
each project, it also reads the latest GitHub release, the release files of the kinds the
organisation declares, and the manual, delivered as written in every language it is written in.

It hands the catalog to Astro as a content collection, and writes one snapshot of what it read: the
checks and the README kit that run after the build read that snapshot, never the source again. From
the same catalog it writes the organisation README and the header and footer blocks of each project
README.

It renders nothing: the pages are the site's own. A publication gate refuses to publish a catalog
that was not read from GitHub.

Its page at zUrp Embedded: https://zurp-embedded.github.io/zurp-o-matic/

**Status: work in progress.** There is no release yet. The engine is the `zurp-o-matic/` folder,
configured by an organisation's `zurp-o-matic.yml`. This repository also carries, under `sites/`, the
two sites that embed it, each complete, with its own copy of the engine: `sites/zurp-astronomics/`,
the site of zUrp Astronomics, its first consumer, and `sites/zurp-embedded/`, the site of zUrp
Embedded, which publishes the page of zurp-o-matic itself.

## Use it in your organisation

**[The setup guide](zurp-o-matic/setup/README.md)** takes a GitHub organisation from nothing to a site
online, with its organisation README, the snapshot of its catalog and its report kept up to date at
each deployment: the engine's folder and its npm dependencies, the configuration (every key of it),
the wiring into an Astro site, the deployment workflow, GitHub Pages, the `.github` repository, the
two tokens and their renewal, and the first deployment. The deployment workflow it explains is
[`zurp-o-matic/setup/deploy.yml`](zurp-o-matic/setup/deploy.yml), the reference an organisation
copies as is. Both go with the engine: there is no package yet, you copy the `zurp-o-matic/` folder
whole.

## Try it offline

Node 24 (`.node-version`). The engine's suite runs on its own fictitious organisation; a site builds
from the imitation repositories of its `catalog-simulator/`, with no network and no token:

```sh
npm ci
npm test                                  # the root suite: the copies of the engine, its neutrality, the setup guide
node --test zurp-o-matic/test/*.test.mjs  # the engine's own suite, on its fictitious organisation
cd sites/zurp-embedded && npm ci          # a site that embeds the engine
ZURP_CATALOG=simulator npm run build      # builds the site into dist/
node zurp-o-matic/readme-kit.mjs          # writes the README kit into .zurp-catalog/readme-kit/
node zurp-o-matic/kit-urls.mjs            # every URL of the site the kit cites is a file of dist/
```

`ZURP_CATALOG` has no default: a build without it fails. Before anything is published,
`node zurp-o-matic/publish-gate.mjs` refuses a catalog read from the simulator.

## Known limits on `main`

- Astro and GitHub only: the catalog is an Astro content collection, read from a GitHub
  organisation (or from the offline simulator).
- Only the organisation's public repositories are read.
- The repository of the organisation README, `<org>/.github`, must be public: GitHub shows the
  organisation README only from a public `.github`, and the CI of each member fetches the check of a
  member from it without a token.
- Every project needs a poster. A poster and the images of a manual are PNG, JPEG, WebP or AVIF.
- The README kit writes a fixed set of files: the organisation README, the guide of the members, one
  header per project and one common footer, the signal workflow, the step of CI that checks a member,
  the check itself and the configuration it reads, the example of a sheet and the skeleton of a member
  README. The organisation rewrites all but the check and its configuration through its templates, and
  adds no file.
- The files of the site the README kit reads, when the configuration names them, have a given shape:
  a title for every section, a title and a description for every tab of the manual when the texts
  give tabs; a Markdown file it reads, the pitch or a template, carries a front matter.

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
