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

**Status: work in progress.** There is no release yet. This repository also holds the site of
zUrp Astronomics, the engine's first consumer, and builds it. The engine is the `zurp-o-matic/`
folder, configured by `zurp-o-matic.yml`; `src/`, `content/` and `scripts/` are that site.

## Try it offline

Node 24 (`.node-version`). The offline build reads the imitation repositories of
`catalog-simulator/`, with no network and no token:

```sh
npm ci
ZURP_CATALOG=simulator npm run build   # builds the zUrp Astronomics site into dist/
npm run readme-kit                     # writes the README kit into .zurp-catalog/readme-kit/
node zurp-o-matic/kit-urls.mjs         # every URL of the site the kit cites is a file of dist/
npm test                               # the site's tests (test/): its pages, interpretation, kit
node --test zurp-o-matic/test/*.test.mjs  # the engine's own suite, on its fictitious organisation
```

`ZURP_CATALOG` has no default: a build without it fails. Before anything is published,
`node zurp-o-matic/publish-gate.mjs` refuses a catalog read from the simulator.

## Use it in your organisation

There is no package yet. To adopt it today:

1. Copy `zurp-o-matic/` to the root of your Astro site. Besides the module of your site that your
   configuration names, it imports nothing but `node:` modules and the npm packages `astro`,
   `js-yaml`, `mustache` and `sharp`.
2. Write your `zurp-o-matic.yml` beside it: your organisation, your site's URL, where a member keeps
   its sheet and its manual, your sections, statuses and manual tabs, the fields of a sheet that are
   your own, the release files you read. `zurp-o-matic/config.mjs` says what each key is, and refuses
   a malformed one, naming it.
3. Provide the files of your site that this configuration names (`files`): the templates and texts
   of the README kit, the imitation repositories of your offline build and, if you want one, the
   module that interprets what is read of your releases and of your members' root files.
4. Declare a content collection with the engine's loader and schema, as `src/content.config.ts`
   does here.

This repository is the working example: `zurp-o-matic.yml` and the site around it. No adoption
guide is published yet.

## Known limits on `main`

- Astro and GitHub only: the catalog is an Astro content collection, read from a GitHub
  organisation (or from the offline simulator).
- Only the organisation's public repositories are read.
- The order of the projects inside a section is the engine's: the latest release first, then the
  projects without a release, by name.
- The README kit expects the shape of its first site's files. The texts it reads must carry given
  keys, and each Markdown file a front matter. Its outputs are fixed: an organisation README, a
  guide, one header per project and one common footer. The organisation README is grouped the
  zUrp Astronomics way.
- Every project needs a poster. A poster and the images of a manual are PNG, JPEG, WebP or AVIF.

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
