# Setting up zurp-o-matic in a GitHub organisation

**Date**: 2026-12-01
**Last revision**: 2027-01-02
**Status**: active — the setup of the engine, from an empty GitHub organisation to a site online
**Referenced by**: `zurp-o-matic/setup/deploy.yml`, `zurp-o-matic/config.mjs`, `zurp-o-matic/seedfault.mjs`, `zurp-o-matic/install/install.mjs`, `zurp-o-matic/lang/page.mjs`, the `README.md` of the engine's repository, its English manual (`9_Assets/manual/`), `zurp-o-matic/CHANGELOG.md`, `zurp-o-matic/FOR-AGENTS.md`, `zurp-o-matic/INSTALL.md`, `zurp-o-matic/USAGE.md`, `zurp-o-matic/setup/README.fr.md` (its French version)

**English** · [Français](README.fr.md)

An agent that installs the engine on behalf of a human first reads [zurp-o-matic: instructions for an agent](../FOR-AGENTS.md).

This guide sets up the site of a GitHub organisation, from an empty organisation to a site online.

| Item | Value |
|---|---|
| Reader | Whoever installs or configures the site of an organisation |
| Steps of the installation, on one page | [Installing zurp-o-matic](../INSTALL.md) |
| Use, once the engine is installed | [Using zurp-o-matic](../USAGE.md) |
| Rules for a member repository | Guide generated for the members (§ 9) |
| Organisation of the examples | `Acme-Tools`, fictive, site `https://acme-tools.github.io`. Replace both with your own |
| Hosting | The organisation's choice. The reference workflow uses GitHub Pages |
| Tokens | The organisation's choice: personal access token or GitHub App (§ 7.5). The reference workflow reads two secrets |
| Licence of the engine | GPL-3.0-or-later. Its text is in the folder delivered, [`zurp-o-matic/LICENSE`](../LICENSE) |

## Contents

1. [What you end up with](#1-what-you-end-up-with)
2. [The site's repository and the engine](#2-the-sites-repository-and-the-engine)
3. [The configuration of the organisation](#3-the-configuration-of-the-organisation)
4. [Wiring the engine into the Astro site](#4-wiring-the-engine-into-the-astro-site)
5. [The offline build, the publication gate, the strict mode](#5-the-offline-build-the-publication-gate-the-strict-mode)
6. [The deployment workflow](#6-the-deployment-workflow)
7. [GitHub: Pages, the `.github` repository, the two tokens](#7-github-pages-the-github-repository-the-two-tokens)
8. [The first deployment, and how to check it](#8-the-first-deployment-and-how-to-check-it)
9. [The members](#9-the-members)
10. [Updating the engine](#10-updating-the-engine)
11. [Reference: every key of the configuration](#11-reference-every-key-of-the-configuration)

## 1. What you end up with

### Repositories

| Repository | Contents |
|---|---|
| Site, `Acme-Tools/acme-tools.github.io` | Astro site, folder of the engine `zurp-o-matic/`, configuration `zurp-o-matic.yml`, workflow `.github/workflows/deploy.yml` (reference: [`deploy.yml`](deploy.yml)) |
| Organisation README, `Acme-Tools/.github`, public | Files written by each deployment, listed below. GitHub shows `profile/README.md` on the page of the organisation |
| Members: each public repository that holds a sheet | Sheet, assets, signal workflow, workflow or step of CI that checks the repository as the build will read it |

A deployment writes in no repository but `Acme-Tools/.github`.

### Files written in `Acme-Tools/.github`

| Path | Contents |
|---|---|
| `profile/README.md` | Organisation README |
| `readme-kit/README.md` | Guide of the members |
| `readme-kit/repos/` | Header of each member's README |
| `readme-kit/footer.md` | Footer of the members' READMEs |
| `readme-kit/zurp-site.yml` | Signal workflow. Not written when the site's repository is unknown (`siteRepo`, § 11) |
| `readme-kit/zurp-check.yml` | Workflow of the check of a member |
| `readme-kit/member-check.yml` | Step of CI of the check of a member, for a member that already has a CI |
| `readme-kit/check/` | Check of a member, and the configuration it reads |
| `readme-kit/hardware/product.yml.example` | Example of a sheet, for a new member. Folder and name: `members` of the configuration |
| `readme-kit/member-readme.md` | Skeleton of a README, for a new member |
| `zurp-o-matic/snapshot.json` | Catalog published by this deployment. The next build compares itself with it |
| `zurp-o-matic/report.md` | Report of the build |

### Update of the site

1. A member changes: a release, or a push to `main` of a file its signal workflow watches (assets, `repoFiles`, licence, README, signal workflow, `.gitea/workflows/ci.yml`).
2. Its signal workflow sends the event `zurp-catalog` to the site's repository, with the organisation secret `ZURP_SITE_DISPATCH`.
3. The site's deployment reads each public repository of the organisation, builds the site and deploys it.
4. The deployment pushes the kit, the snapshot and the report to `Acme-Tools/.github`, with the secret `README_SYNC_TOKEN`.

A daily rebuild catches up a lost signal. A push that changes only another workflow of the member, that
of the check included, sends no signal: the next deployment reads it.

## 2. The site's repository and the engine

### Hosting

| Site | Setting |
|---|---|
| Repository `<org>.github.io`, served at `https://<org>.github.io` | None: the engine deduces the site's repository |
| GitHub Pages, at another address | Declare `siteRepo` (§ 11) |
| Another host | Declare `siteRepo` (§ 11) and replace the job `deploy` of the workflow |

### Creating the site's repository

1. Create a repository in the organisation, **public** and bare: no README, no licence, no `.gitignore`. In the usual case, name it `<org>.github.io`, in lower case.
2. Clone it, and build the site there. git warns that the repository is empty:

   ```sh
   git clone https://github.com/Acme-Tools/acme-tools.github.io.git
   cd acme-tools.github.io
   ```

3. Commit in this clone along the guide, without pushing. The first push of the site comes in § 8.2, after Pages, the two tokens (§ 7) and seedfault (§ 8.1).

| Element | Reason |
|---|---|
| Name `<org>.github.io` | GitHub Pages serves this repository at `https://<org>.github.io` ([Creating a GitHub Pages site](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site#creating-a-repository-for-your-site)). At another address, the name is free |
| Public repository | With GitHub Free, GitHub Pages serves public repositories only ([What is GitHub Pages?](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)) |
| First push last | A push on `main` starts the deployment (§ 6), which fails without Pages, without `README_SYNC_TOKEN` or without a member |

### Taking the engine

Take the engine in its latest release, never in the branch `main`, which may be between two versions.
The release carries two files: `zurp-o-matic-<tag>.zip`, the folder `zurp-o-matic/`, and its checksum
`zurp-o-matic-<tag>.zip.sha256`.

1. Go to the root of the site.
2. Run these commands. They read the tag of the latest release, download both files, check the checksum, and unpack the folder at the root of the site, in place of the one there:

   ```sh
   REPO=https://github.com/zUrp-Embedded/zUrp-O-matic
   SITE=$PWD
   TAG=$(curl -fsSL -o /dev/null -w '%{url_effective}' "$REPO/releases/latest")
   TAG=${TAG##*/}
   (cd "$(mktemp -d)" &&
     curl -fsSLO "$REPO/releases/download/$TAG/zurp-o-matic-$TAG.zip" &&
     curl -fsSLO "$REPO/releases/download/$TAG/zurp-o-matic-$TAG.zip.sha256" &&
     sha256sum -c "zurp-o-matic-$TAG.zip.sha256" &&
     rm -rf "$SITE/zurp-o-matic" &&
     unzip -q "zurp-o-matic-$TAG.zip" -d "$SITE")
   ```

| Case | Result |
|---|---|
| Repository of the engine | [zurp-o-matic](https://github.com/zUrp-Embedded/zUrp-O-matic) |
| Latest release | The address `releases/latest` leads to it ([Linking to releases](https://docs.github.com/en/repositories/releasing-projects-on-github/linking-to-releases#linking-to-the-latest-release)) |
| Download that fails, or checksum that differs | The commands stop. The folder in place is not touched |
| System without `sha256sum`, such as macOS | Replace `sha256sum -c` with `shasum -a 256 -c` |

### Installing the engine

1. Put the whole folder `zurp-o-matic/` of the latest release, hidden files included, at the root of the site, beside `package.json`: « Taking the engine », above.
2. Declare the npm dependencies below in `dependencies` of the site's `package.json`.
3. Add to `package.json` a script `build` that builds the site (`astro build`). The deployment runs `npm run build`.
4. Run `npm install`, then commit `package.json` and `package-lock.json`. The warning on the install script of `esbuild` asks for no action (below).
5. Create `.node-version` at the root of the site, and commit it.
6. Add `dist/`, `.astro/`, `node_modules` and `.zurp-catalog/` to the site's `.gitignore`.
7. Check the folder: `node zurp-o-matic/integrity.mjs`.

Do not edit the folder: the deployment stops on any difference from its manifest,
`zurp-o-matic/SHA256SUMS`. The values of the organisation are in `zurp-o-matic.yml` and in the files
of the site it names. To update the engine: § 10.

The build writes in `.zurp-catalog/` the snapshot `remote.json`, the posters, the icons, the report
`report.md` and the README kit `readme-kit/`.

### npm dependencies

The engine runs on Node 24 or later. It has no `package.json` of its own. It imports `node:` modules,
the module named by `files.interpretation`, and these packages:

| Package | Version used to develop the engine | Use |
|---|---|---|
| `astro` | `^7.3.5` | Content collection and its schema (`astro/zod`) |
| `esbuild` | `0.28.2` | Bundles the check of a member into one file. Without it, the README kit stops and nothing is published. Pin it exactly: the published check changes with its version |
| `github-slugger` | `^2.0.0` | Anchors GitHub gives the headings of the manuals (§ 4.4) |
| `js-yaml` | `^4.3.2` | Configuration, sheets, texts of the kit |
| `markdown-it` | `^14.3.2` | Reads the headings of the manuals (§ 4.4) |
| `mustache` | `4.2.0` | Templates of the README kit. Pin this exact version: the check of the templates depends on its internals |
| `sharp` | `^0.35.5` | Posters, images of the manuals, text in an image (§ 4.3) |
| `esp-web-tools` | `10.4.0` | Install tool (§ 4.1). Pin this exact version: the manifests of the members are validated against it, and the engine's suite fails without it |

With npm 11.19.1, the version Node 24.22.3 ships, `npm install` and `npm ci` write these two lines, and succeed:

```
npm warn install-scripts 1 package has install scripts not yet covered by allowScripts:
npm warn install-scripts   esbuild@0.28.2 (postinstall: node install.js)
```

No action is needed: `esbuild` works, and writes the same check of a member, whether its script runs or not.

### The version of Node, `.node-version`

One line, the exact version the site is built and tested with:

```
24.22.3
```

| Content of the file | Result |
|---|---|
| Three numbers | The deployment installs this version (§ 6, step « Setup Node ») |
| `24` alone | The deployment installs the latest Node 24, which may differ from the version tested |
| Version below 24 | Not supported by the engine |
| File absent | The deployment fails before the build |

To change Node, change this file: the workflow contains no version.

## 3. The configuration of the organisation

1. Write `zurp-o-matic.yml` at the root of the site, from the example below.
2. Replace the values of the example. Each key is described in § 11.
3. Check the file: `node zurp-o-matic/config.mjs org`.

The engine refuses a file with a key unknown, missing or ill-formed, and names each one.

```yaml
org: Acme-Tools
site: https://acme-tools.github.io
reservedSlugs: []
orgReadmeRepo: .github
strict: false

members:
  assets: hardware          # the folder of a member repository the engine reads
  sheet: product.yml        # the sheet, in that folder: a repository without it is not a member
  manual: manual            # the manual, in that folder

vocabulary:
  sections: [tools, lamps, homologation, future]   # homologation: the section of seedfault (§ 8.1)
  statuses: [draft, future, done, released]        # released: its status
  manualTabs: [overview, assembly, setup, usage]   # the four files of its manual (§ 8.3)

sheetFields:
  tagline: { type: text }
  description: { type: list, items: { type: text } }
  basedOn: { type: text, optional: true }

files:
  simulator: catalog-simulator
  dist: dist
```

| Command | Prints |
|---|---|
| `node zurp-o-matic/config.mjs org` | The organisation |
| `node zurp-o-matic/config.mjs site` | The site's URL |
| `node zurp-o-matic/config.mjs org-readme-repo` | The repository of the organisation README, `Acme-Tools/.github`. The deployment runs this command |

### Optional files

| Key | File of the site | Without it |
|---|---|---|
| `files.interpretation` | Module that interprets what the engine read | The engine delivers what it reads, unchanged |
| `files.readmeKitTemplates` | Folder of templates of the README kit | The engine's templates, in English |

### The interpretation module

| Export | Function |
|---|---|
| `interpret(product, { bytes })` | Required. Says what the files attached to a release (`artifacts`) and the files of a member's root (`repoFiles`) mean |
| `readmeKitValues` | Optional. Values of the organisation's domain, given to the template of the guide of the members |
| `compareInSection(a, b)` | Optional. Order of the products inside a section. By default: the latest release first, then the products without a release, by name |

The contract of the module is the header of `zurp-o-matic/catalog/interpretation.mjs`.

### The organisation README without a template

The engine's templates show the texts the configuration gives, and add no sentence. Each key is
optional.

1. Write the site's texts and the pitch in files of the site.
2. Name them in `zurp-o-matic.yml`, with the field of a sheet to show for each project:

```yaml
projectSummary: tagline     # a text of sheetFields

files:
  simulator: catalog-simulator
  dist: dist
  readmeKitSiteTexts: content/site.yml      # name, tagline, signature
  readmeKitSections: content/catalog.yml    # the titles of the sections
  readmeKitPitch: content/pitch.md          # Markdown, after a front matter
```

| Part of the organisation README | Source | Without it |
|---|---|---|
| Title | `name` of `files.readmeKitSiteTexts` | `org` |
| Sentence under the title | `tagline` of `files.readmeKitSiteTexts` | Nothing |
| Pitch, under the header | `files.readmeKitPitch`, its Markdown as written | Nothing |
| Title of each section | `files.readmeKitSections` | The identifier of the section |
| Text under the name of each project | Field of its sheet that `projectSummary` names, in every language it is written in | Nothing |
| Last line | `signature` of `files.readmeKitSiteTexts` | Nothing |

These texts, the pitch apart, are shown as plain text: Markdown or HTML in them is not interpreted. For
another layout, replace `org-readme.md` or `projects-table.md`, as below.

### The templates of the README kit

| Case | Result |
|---|---|
| Template with the name of one of the engine's (`zurp-o-matic/readme-kit/`) | Replaces that template only |
| `kit.yml` in the folder | Its short texts are given to every template |
| Key of `kit.yml` that the engine already gives a template | The kit stops, nothing is published |
| Template that names an unknown value | The kit stops, nothing is published |
| Engine's templates, translated | Kit in another language |

The values a template receives are in its front matter. The helpers are in the header of
`zurp-o-matic/readme-kit.mjs`.

| Value given to every template | Contents |
|---|---|
| `natures` | Natures a project may declare, each with its requirements, from `natures` of the configuration (§ 11) |
| `releasedStatus` | Status the organisation publishes, `readmeKit.releasedStatus`. A requirement not met at this status is the gravest finding of the natures. It stays a warning of the check of a member |

In a guide of the organisation, show the requirements from `natures`: a list written by hand does not
follow the configuration.

| Field in a template | Output |
|---|---|
| `{{tagline}}`, a text written by language (§ 4.2) | Every language, in the order of the sheet, joined by ` / `: `The sentence / La phrase` |
| `{{#description}}…{{/description}}`, a list written by language | The items of every language |
| `{{#inLang}}fr\|…{{/inLang}}` | The fields inside, in that language. A field without that language: its first language |
| Field written once | Its value |

## 4. Wiring the engine into the Astro site

The engine renders no page of the site, except a default page 404 (below). It gives the site a content
collection, and a report at the end of each build.

1. Create `src/content.config.ts`.
2. Add the report to `astro.config.mjs`.
3. Create `src/lib/manual.mjs`, the module of § 4.4 that renders a manual.
4. Create the two pages below, `src/pages/index.astro` and `src/pages/[slug].astro`: the site is complete, and can be built (§ 5).
5. Make these pages yours. Keep rendering the products described in § 5, « What the pages must render ».
6. Go through the check-list of § 8.4.

To see a complete site, open the one that the section « Demonstration » of the README of the engine's
repository gives, with its code. That repository is the one the engine is taken from (§ 2).

### The collection, `src/content.config.ts`

```ts
import { defineCollection } from 'astro:content';
import { repoProductsLoader } from '../zurp-o-matic/catalog/loader.mjs';
import { collectionSchema } from '../zurp-o-matic/catalog/schema.mjs';
import { readConfig } from '../zurp-o-matic/config.mjs';

const config = readConfig(process.cwd());

const repoProducts = defineCollection({
  loader: repoProductsLoader(),
  schema: ({ image }) => collectionSchema(config, image()),
});

export const collections = { repoProducts };
```

### The report, `astro.config.mjs`

The URL of the site comes from the configuration. The hook writes the report when the build is done:

```js
import { defineConfig } from 'astro/config';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readConfig } from './zurp-o-matic/config.mjs';

const config = readConfig(fileURLToPath(new URL('.', import.meta.url)));

const catalogReport = {
  name: 'catalog-report',
  hooks: {
    'astro:build:done': async () => {
      const { loadBuiltCatalog } = await import('./zurp-o-matic/catalog/built.mjs');
      const { catalogReport, publishCatalogReport, REPORT_FILE } = await import('./zurp-o-matic/catalog/report.mjs');
      publishCatalogReport(catalogReport(await loadBuiltCatalog({ root: config.root, config })), { file: join(config.root, REPORT_FILE) });
    },
  },
};

export default defineConfig({ site: config.site, integrations: [catalogReport] });
```

| Output of the report | Condition |
|---|---|
| Build log | Each build |
| Job summary | On GitHub Actions |
| `.zurp-catalog/report.md` | Each build. Published by the deployment |

Without this hook, the job `org-readme` fails: the site is deployed, the kit, the snapshot and the
report are not published.

### Reading the catalog

| Reader | Source |
|---|---|
| Page | Astro collection `repoProducts`, one entry per product |
| Page that needs the display order | `assembleCatalog` of `zurp-o-matic/catalog/assemble.mjs` |
| Script run after the build | `loadBuiltCatalog` of `zurp-o-matic/catalog/built.mjs`, in display order |

Each URL of the site cited by the README kit must be a file of the built site. The deployment checks
it with `zurp-o-matic/kit-urls.mjs`.

### The home page, `src/pages/index.astro`

Every product, in the display order of the engine. Copy it as it is:

```astro
---
import { Image } from 'astro:assets';
import { getCollection } from 'astro:content';
import { assembleCatalog } from '../../zurp-o-matic/catalog/assemble.mjs';
import { loadInterpretation } from '../../zurp-o-matic/catalog/interpretation.mjs';
import { readConfig } from '../../zurp-o-matic/config.mjs';
import { fixedValue } from '../../zurp-o-matic/lang/page.mjs';

const LANG = 'en'; // the language shown
const config = readConfig(process.cwd());
const interpretation = await loadInterpretation(config);
const products = assembleCatalog({
  products: (await getCollection('repoProducts')).map((entry) => entry.data),
  sections: config.vocabulary.sections.map((id) => ({ id })),
  order: interpretation?.compareInSection, // the organisation's order inside a section (§ 3), when it has one
});
---
<!doctype html>
<html lang={LANG}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{config.org}</title>
    <style is:global>
      body { max-width: 50rem; margin: 0 auto; padding: 1rem; font-family: sans-serif; overflow-wrap: anywhere; }
      img { max-width: 100%; height: auto; }
    </style>
  </head>
  <body>
    <h1>{config.org}</h1>
    {products.map((product) => (
      <article>
        <h2><a href={`${product.slug}/`}>{product.name}</a></h2>
        {product.tagline && <p>{fixedValue(product.tagline, LANG)}</p>}
        {product.release && <p>{product.release.tag}</p>}
        {product.poster && <Image src={product.poster} alt={product.name} width={320} />}
      </article>
    ))}
  </body>
</html>
```

### The page of a project, `src/pages/[slug].astro`

One page per product, at the address the README kit cites. It needs `src/lib/manual.mjs`, the module of
§ 4.4, which renders the manual. Copy both as they are:

```astro
---
import { Image } from 'astro:assets';
import { getCollection } from 'astro:content';
import { readConfig } from '../../zurp-o-matic/config.mjs';
import { fixedValue } from '../../zurp-o-matic/lang/page.mjs';
import { manualHtml } from '../lib/manual.mjs';

export async function getStaticPaths() {
  const products = (await getCollection('repoProducts')).map((entry) => entry.data);
  return products.map((product) => ({ params: { slug: product.slug }, props: { product } }));
}

const LANG = 'en'; // the language shown
const config = readConfig(process.cwd());
const { product } = Astro.props;
// The tabs of the configuration the manual has, in their order, each with one file: in LANG, else its first.
const tabs = config.vocabulary.manualTabs.flatMap((id) => {
  const files = product.manual?.tabs.find((tab) => tab.id === id)?.files;
  return files ? [{ id, files: [files.find((file) => file.lang === LANG) ?? files[0]] }] : [];
});
// The product with these files only: a link to another file of the manual leads to GitHub.
const shown = { ...product, manual: product.manual && { ...product.manual, tabs } };
const names = tabs.map((tab) => tab.id);
---
<!doctype html>
<html lang={LANG}>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{product.name}</title>
    <style is:global>
      body { max-width: 50rem; margin: 0 auto; padding: 1rem; font-family: sans-serif; overflow-wrap: anywhere; }
      img { max-width: 100%; height: auto; }
      pre, table { display: block; overflow-x: auto; }
    </style>
  </head>
  <body>
    <p><a href="../">{config.org}</a></p>
    <h1>{product.name}</h1>
    {product.tagline && <p>{fixedValue(product.tagline, LANG)}</p>}
    {product.release && <p>{product.release.tag}</p>}
    <p><a href={product.repo}>GitHub</a></p>
    {product.poster && <Image src={product.poster} alt={product.name} width={640} />}
    {tabs.map(({ id, files: [file] }) => (
      <section id={`${id}.${file.lang}`} lang={file.lang} set:html={manualHtml(shown, id, file, names)} />
    ))}
  </body>
</html>
```

| To change in the two pages | How |
|---|---|
| Language shown | `LANG`. A content without this language is shown in its first one |
| Every language, with a button | § 4.2 |
| Sentence under the name | `tagline` is a field of the configuration of § 3: replace it with one of `sheetFields`. A field the configuration does not declare shows nothing |
| Titles of sections, more fields, look | Yours to add. The fields are below, the cases to accept in § 5, « What the pages must render » |
| Links between the two pages | Relative, `<slug>/` and `../`: they hold when the site is not at the root of its host |

### The fields of a product

What a page reads in the `data` of an entry of the collection `repoProducts`. Astro shows nothing, and
says nothing, for a field that does not exist, such as `release.version`.

| Field | Value | When absent |
|---|---|---|
| `slug` | Name of the repository in lower case: the address of the page | — |
| `name` | Name of the product | — |
| `section` | Section, as `vocabulary.sections` writes it, or as the sheet does when it is out of the vocabulary | — |
| `status` | Status, the same with `vocabulary.statuses` | — |
| `kinds` | List of the natures the sheet declares | `undefined` |
| `custom` | Label of the nature `custom` | `undefined` |
| `url` | Address of the project's page, `https://` | `undefined` |
| `docs` | Address of its documentation, `https://` | `undefined` |
| `repo` | Address of the repository on GitHub | — |
| `origin` | Where the product was read, for a message: `repository <name>` | — |
| `release` | Latest release, pre-releases included, drafts left out | `null` |
| `release.tag` | Its tag, as written: the version to show | — |
| `release.publishedAt` | Its date, a text: `2026-11-01T00:00:00.000Z` | — |
| `license` | Licence GitHub detects in the repository | `null` |
| `license.spdx_id` | Its SPDX identifier. `NOASSERTION` for a licence GitHub does not recognise | `null` |
| `license.name` | Its name | `null` |
| `poster` | Poster, a local image for `<Image>`: `src`, `width`, `height` | `null` |
| `icon` | Icon, the same | `null` |
| `posterPath` | Path of the poster in the repository | `null` |
| `iconPath` | Path of the icon in the repository | `null` |
| `readmeImagePath` | Path in the repository of the image of the README header (§ 5) | `null` |
| `manual` | Manual | `null` |
| `manual.tabs` | List of its tabs, one per name, in alphabetical order | — |
| `manual.tabs[].id` | Name: `setup` for `setup.en.md` | — |
| `manual.tabs[].files` | List of the files of that name, one per language, never empty | — |
| `manual.tabs[].files[].lang` | Language of the file | — |
| `manual.tabs[].files[].file` | Path of the file in the repository | — |
| `manual.tabs[].files[].markdown` | Its text, without its front matter | — |
| `manual.tabs[].files[].images` | List of the images the text shows, `[]` for none | — |
| `manual.tabs[].files[].images[].src` | Address of the image in the text | — |
| `manual.tabs[].files[].images[].target` | Path of the image in the repository | `null`: on the web, or out of the repository |
| `manual.images` | List of the images delivered, `[]` for none | — |
| `manual.images[].source` | Path of the image in the repository | — |
| `manual.images[].image` | The image for a page, as `poster` | — |
| `manual.images[].file` | Name of its file in `.zurp-catalog/manual/` | — |
| `manual.images[].size` | Weight, in bytes | — |
| `manual.images[].sha256` | SHA-256 of its bytes | — |
| `manual.images[].width` | Width, in pixels | — |
| `manual.images[].height` | Height, in pixels | — |
| `artifacts` | Files attached to a release, of the kinds the configuration declares (§ 11): `tag` and `publishedAt` of that release, and `files`, a list of `{ kind, name, size, url, sha256, published }`. `sha256` is `null` for a kind `link`: the engine does not download the file. `url` is `null` for a kind `download` whose source gives no `https://` address; GitHub and the simulator always give one | `null` |
| `repoFiles` | Text of each file the configuration declares (§ 11), by its path: `repoFiles['NOTICE.txt']`, `null` for a file the repository does not have. `{}` when none is declared | — |

Each field of `sheetFields` (§ 11) is added to these under its own name, such as `tagline`. Its value is
of the type declared, or a mapping of language tags to such values when the sheet writes it by language:
pass it to `fixedValue` or `langVersions` (§ 4.2), or the page shows `[object Object]`. It is
`undefined` when absent, required or not.

### The build stamp

`buildStamp()` of `zurp-o-matic/build-stamp.mjs` says what the site was built from, and with which
version of the engine. The site chooses the place, the look and the words.

| Key | Value |
|---|---|
| `engine` | Name of the engine, `zurp-o-matic` |
| `version` | Version of the engine installed, that of the first section of its changelog: `v1.5.1`, for example. `null` when it is not known |
| `page` | Public address of the engine's page, https, ending with `/`. The same for every site, without a key in the configuration. A site whose catalog holds the engine may link to its own page of it |
| `date` | Day of the build in UTC, `YYYY-MM-DD` |
| `commit` | Commit of the site, not of the engine, in full (40 or 64 hexadecimal characters): `GITHUB_SHA` when it has that form, else `git rev-parse HEAD`, else `null` |
| `rev` | First 7 characters of `commit`, the site's commit then, or `null` |

A footer, which reads « Site of 2027-01-02, 447a92a · made with zurp-o-matic v1.5.1 »:

```astro
---
import { buildStamp } from '../../zurp-o-matic/build-stamp.mjs';
import { readConfig } from '../../zurp-o-matic/config.mjs';

const stamp = buildStamp();
const { siteRepo } = readConfig(process.cwd()); // owner/name, or null when it is unknown (§ 11)
const commitUrl = siteRepo && `https://github.com/${siteRepo}/commit/${stamp.commit}`;
---
<footer>
  Site of {stamp.date}{stamp.rev && <>, {commitUrl ? <a href={commitUrl}>{stamp.rev}</a> : stamp.rev}</>} ·{' '}
  made with <a href={stamp.page}>{stamp.engine}</a> {stamp.version}
</footer>
```

| Case | Result |
|---|---|
| Several calls in one process | The same frozen object, with one date. With `astro dev`, the day it started |
| Root of the site | Current directory, or `buildStamp({ root })` at the first call |
| Commit or version unknown, in this footer | Not shown: « Site of 2027-01-02 · made with zurp-o-matic » |
| Site's repository unknown (`siteRepo`, § 11), in this footer | The commit is shown without a link |
| Script run after the build | `builtCommit()` gives the commit, `shortRev(commit)` its short form. The module needs no npm package |
| Snapshot, report, README kit | They contain no date and no commit of the build, and no version of the engine, and change only with the catalog |

### The page 404

GitHub Pages serves `404.html`, at the root of the site, for every unknown address
([Creating a custom 404 page](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site)).
A site that has none gets the engine's: the deployment writes it into `dist/` after the build, with
`zurp-o-matic/not-found.mjs`. There is nothing to wire or to configure.

| Page 404 of the site | To write |
|---|---|
| The engine's | Nothing |
| The site's own, made by Astro | `src/pages/404.astro` |
| The site's own, a complete HTML file | `public/404.html` |

The site's own page always comes first. It is published as it is: the engine neither reads it nor checks it.

| Engine's page | Value |
|---|---|
| Contents | Name of the organisation, as in the title of the organisation README (§ 3), a sentence, a link to the home page |
| Languages | French and English, by the rule of § 4.2. English is its default language. It has no button. For other languages, write the site's own |
| Files loaded | None |

### 4.1 The install tool (optional)

`zurp-o-matic/install/` offers on the site what the members release to install:

| File of the release | Install |
|---|---|
| ESP firmware | Flashed from the browser, with ESP Web Tools |
| Web bench | Page that drives the board over Web Serial |
| STM32 `.hex`, Raspberry Pi `.img.xz` | Download link |

| Decided by | Subject |
|---|---|
| The tool | Contract with the members, release read, validation of the ESP Web Tools manifest and of its chip families, choice of the bench, paths in `dist/` (each folder versioned by its content), files served by the routes, guard of `dist/` |
| The site | Whether the install is shown, its place, its texts, its style |
| The guide of the members (§ 9), from the configuration | Files a member attaches to a release |

The rules of the tool are in the header of `zurp-o-matic/install/install.mjs`.

1. Install the npm package `esp-web-tools`, at the exact version of § 2.
2. Declare these kinds in `artifacts` of `zurp-o-matic.yml`, exactly as below. Other kinds of the organisation may be added.

   ```yaml
   artifacts:
     kinds:
       esp-manifest: { match: manifest.json, fetch: download }
       esp-image: { match: '*.bin', fetch: download }
       bench: { match: '*_bench.html', fetch: download }
       hex: { match: '*.hex', fetch: link }
       img: { match: '*.img.xz', fetch: link }
     select: [esp-manifest, hex, img]
   ```

3. Call `readInstall` in the interpretation module (§ 3):

   ```js
   import { readInstall } from '../../zurp-o-matic/install/install.mjs';

   export function interpret(product, { bytes }) {
     const { install, problems, published } = readInstall(product, { bytes });
     return { fields: { install }, problems, published };
   }
   ```

4. Call `readInstall` again where the site reads its products, so that each one has `install`. The bytes are read with `artifactFile` of `zurp-o-matic/catalog/loader.mjs`.
5. Create the route `src/pages/[slug]/firmware/[id]/[file].ts`:

   ```ts
   import type { APIRoute } from 'astro';
   import { getCatalog } from '../../../../data/catalog'; // the site's products, each with `install`
   import { firmwarePaths, installFileResponse } from '../../../../../zurp-o-matic/install/routes.mjs';

   export async function getStaticPaths() {
     return firmwarePaths(await getCatalog());
   }

   export const GET: APIRoute<{ sha256: string; type: string }> = ({ props }) => installFileResponse(process.cwd(), props);
   ```

6. Create the route `src/pages/[slug]/bench/[id]/[file].ts`, the same with `benchPaths`.
7. Call `installDistProblems` in the site's check of `dist/`, after the build.
8. To show the install on a page, spread the attributes of `installPage(product)` on the page's elements, and load ESP Web Tools in the component that holds the button:

   ```astro
   <esp-web-install-button {...view.esp.element}>
     <button {...view.esp.activate} class="install-button">{texts.button}</button>
   </esp-web-install-button>
   <script>
     import '../../zurp-o-matic/install/esp-web-tools.mjs';
   </script>
   ```

9. To show the bench, open its dialog from a script of the page:

   ```astro
   <script>
     import { openBenchDialogs } from '../../../zurp-o-matic/install/bench-dialog.mjs';
     openBenchDialogs(document);
   </script>
   ```

10. If a page shows the install, call `installBlockProblems` on each product page, in the site's check of `dist/`.

| Case | Result |
|---|---|
| Kinds declared otherwise | The README kit stops and names each difference. `installArtifactProblems` gives the same list to the site's check |
| Problem found by `readInstall` | In the report. Failure of the build in the strict mode |
| Artifact named in `published` | Marked as published in the catalog |
| Install shown on no page | The two routes are still required: the guard expects the files in `dist/` |
| Browser that cannot install | Message of ESP Web Tools. The page fills the slot `activate` only |

| Function of `zurp-o-matic/install/check-dist.mjs` | Checks |
|---|---|
| `installDistProblems(distDir, products)` | Folders `firmware/` and `bench/` of each product: ESP files by their size, bench by its SHA-256, no other file. No other file `*_bench.html` in the whole `dist/` |
| `installBlockProblems(html, product, { distDir })` | On a product page: the block and its anchor, a paragraph with the tag installed, the button and its script, the bench, the download links and their URLs. The words of the block are not checked |
| `installArtifactProblems(artifacts)` | Kinds declared in the configuration |

| Key of `installPage(product)` | Contents |
|---|---|
| `tag` | Release installed |
| `block` | Attributes of the `<section>` that holds the install, anchor `#install` |
| `esp` | Attributes of `<esp-web-install-button>` (`element`) and of the button inside it (`activate`), or `null` |
| `downloads` | Download links by kind, each with its name and its attributes |
| `bench` | Attributes of the button, the « new tab » link, the dialog and the frame (`button`, `tab`, `dialog`, `frame`), or `null` |

`installPage(product)` returns `null` for a product without an install.

### 4.2 Languages

| Content | Languages |
|---|---|
| Field of `sheetFields` | Written once, or once per language: a mapping of language tags to its value |
| Manual | One file per name and per language, `<name>.<lang>.md` |
| README kit | Every language (§ 3) |

The engine has no preferred language. It delivers every language as written, and a value written once
without a language. A page shows the language of its reader with `zurp-o-matic/lang/page.mjs`, whose
header gives each rule. The language shown is the first that applies:

1. The language chosen with the button, when the page has it. The choice is kept from page to page and from one visit to the next.
2. The first language of the browser (`navigator.languages`) that the page has. `fr-FR` counts as `fr`.
3. The default language of the site, `defaultLang`. The site gives it to the functions below: the configuration has no key for it.

| Case | Result |
|---|---|
| Content without the language shown | Shown in the default language, else in its first language. Nothing says a translation is missing |
| No JavaScript | Default language, else the first language of the content |
| Change of language | No request: every language is in the page. `<html lang>` and the title change, the choice is kept |
| Page that comes back from the browser's memory (Back button) | Shows the language chosen last, on whichever page, as if it were loaded |
| Storage blocked (private window) | The choice is not kept, the list above applies to each page loaded. A page that comes back from the browser's memory keeps the language it was left in |

To wire a page:

1. Pass each content written by language to `langVersions(value, defaultLang)`:

   ```astro
   ---
   import { langVersions } from '../../zurp-o-matic/lang/page.mjs';
   const tagline = langVersions(product.tagline, DEFAULT_LANG);
   ---
   {tagline ? (
     <p class="tagline" {...tagline.group}>{tagline.versions.map((v) => <span {...v.attrs}>{v.value}</span>)}</p>
   ) : (
     <p class="tagline">{product.tagline}</p>
   )}
   ```

2. Pass each attribute written by language, such as the `alt` of an image, to `langAttributes({ alt }, defaultLang)`.
3. Pass each output that cannot change with the reader, such as a `<meta>` or an image drawn at the build, to `fixedValue(value, defaultLang)`.
4. Add `langHead` to the head of every page, after its `<title>`:

   ```astro
   ---
   import { langHead, pageLangs } from '../../zurp-o-matic/lang/page.mjs';
   const head = langHead({ langs: pageLangs([product.tagline, product.description]), defaultLang: DEFAULT_LANG });
   ---
   <html lang={DEFAULT_LANG}>
     <head>
       <title>{title}</title>
       <style is:inline set:html={head.style}></style>
       <script is:inline set:html={head.script}></script>
     </head>
   ```

5. Add the button.

| Function | Result |
|---|---|
| `langVersions(value, defaultLang)` | `null` for a value written once: render it as it is. Else `group`, the attributes of the container, and `versions`, one per language, each with its `value` and its `attrs`. The element of each version is a direct child of the container |
| `langAttributes(values, defaultLang)` | Attributes of the element: the default language, and the other languages applied by the script |
| `fixedValue(value, defaultLang)` | Value in the default language, else in its first language |
| `langHead({ langs, defaultLang, titles })` | `style`, which hides the other versions without JavaScript, and `script`, which applies the language before the first paint and wires the button. `titles`, optional: title of the page by language |
| `pageLangs(values)` | Languages of the page, from the values it shows |

| Value given to `langVersions` | Source |
|---|---|
| Field of a product | `product.tagline` |
| Files of one name of a manual | `Object.fromEntries(files.map((f) => [f.lang, f]))` |
| Text of the site | Mapping of language tags to the text |

| Button | Markup |
|---|---|
| One element per language of the page | `data-lang-choice="<lang>"`. The script sets `aria-pressed` |
| List | `<select data-lang-select>`, whose options are the languages |

The engine gives no component: the place, the look and the texts of the button are the site's.

### 4.3 A text in an image (optional)

`textLine` of `zurp-o-matic/text-line.mjs` draws one line of text, for an image the site makes at the
build: social card, signature for the READMEs, provisional poster. The site supplies the font: the
engine ships none.

```js
import sharp from 'sharp';
import { textLine } from '../../zurp-o-matic/text-line.mjs';

// `product.name` is a text of a member: a character the font lacks leaves the line out, not the site down.
const name = await textLine(product.name, {
  fontFile: 'src/assets/fonts/Title-Bold.ttf', // a .ttf or .otf file of the site, its licence beside it
  size: 64, // px
  colour: '#f4ead0', // #rgb or #rrggbb
  maxWidth: 600, // px, optional: a wider line is set smaller, never cut
  spacing: 2, // px, optional: added between the letters
}).catch((error) => {
  if (!error.missingCharacters) throw error; // any other error stops the build
  console.warn(`card of ${product.slug}: drawn without its name — ${error.message}`);
  return null;
});
const lines = name ? [{ input: name.data, left: 40, top: 40 }] : [];
const card = await sharp(background).composite(lines).png().toBuffer();
```

| Element | Value |
|---|---|
| Result | `data`, a transparent PNG cut to the ink of the text, `width` and `height` |
| Text | One line per call, taken as written, `&`, `<` and `>` included |
| Relative path | From the current directory, the site's root during a build |
| Variable font | Drawn in its default instance |

| Case | Result |
|---|---|
| Font file absent, or not a font | Error that names the file |
| Character without a glyph in the font | Error that names the file, with the property `missingCharacters`, the list of these characters. No other error has it |
| Text drawn in another font | Error that names the file |
| Error not caught by the site | The build stops, the site online is unchanged |

Do not set a text with `sharp` directly: it finds a font by its name, and replaces a font not found by
another one without an error. The fault may show only on the machine of the deployment.

| Text | Handling |
|---|---|
| Written by the site | No `catch`: correct the text or the font before publication |
| Written by a member, such as `product.name` | `catch` on `missingCharacters`, as in the example: a character of one sheet must not stop the site of the organisation. The card is drawn without the line, and the build log says so. Any other error stops the build |

The site may also draw another text, or no image.

### 4.4 The links and the headings of a manual (optional)

A member writes the links of its manual for GitHub: `setup.en.md#wiring`, `#wiring`,
`../../README.md`. Two functions of `zurp-o-matic/catalog/manual-links.mjs` say where they lead, from
the catalog already read, without a request. The header of the module gives each rule.

`manualLink(product, from, href)` describes the link `href`, written in the file `from` of the manual
(its path, `files[].file`):

| `kind` | What the link designates | What comes with it |
|---|---|---|
| `manual` | A file of the manual delivered by the engine. The file the link is written in, when the link has no path (`#wiring`, `?plain=1`, `#`, or empty) | `name`, `lang`, `path`, `section`, `sectionFound`, `url` |
| `manual-absent` | A file of the manual not delivered: a name `<name>.<lang>.md`, right in the folder of the manual | `name`, `lang`, `path`, `section`, `url` |
| `repository` | Any other file or folder of the repository | `path` (empty for the root), `url` |
| `outside` | A path that climbs out of the repository | Nothing |
| `absolute` | An address: `https:`, `mailto:`, `//host` | `url`, unchanged |

| Field | Value |
|---|---|
| `url` | Address of the link on GitHub, its query and its fragment kept (`?plain=1#L3`) |
| `path` | Path in the repository. For the kind `repository`, the engine does not check that it exists: the address may lead to nothing |
| `section` | Section asked for, decoded, or `null`. Given even when the file does not have it: `#install` or `#top` may be an anchor of the page |
| `sectionFound` | Whether the file has the section. `null` when none is asked for |
| `lang` | Language of the file. The engine matches no heading of a language with that of another |

A malformed encoding (`%E0%A4`) is taken as written. No link throws an error. A `from` that is no
file of the manual delivered by the engine throws one.

`manualHeadings(markdown)` gives the headings of a file, in the order of the text:

| Field | Value |
|---|---|
| `level` | Level of the heading, 1 to 6 |
| `anchor` | Anchor GitHub gives it, or `null` for a title of punctuation alone |

With `markdown-it` and `html: false`, the n-th heading of the list is the n-th heading of the page.

The images of a manual are in the product. The engine writes no `<img>`: the site relates each image a
text shows to the one the engine delivers.

| Field | Value |
|---|---|
| `files[].images[].src` | Image shown by the file, its address as `markdown-it` gives it in `src` |
| `files[].images[].target` | Path of this image in the repository, or `null` for an address on the web or a path out of the repository |
| `manual.images[].source` | Path in the repository of an image delivered. An image whose `target` is no `source` is not delivered, and the report says why |
| `manual.images[].image` | The image for a page: `src`, `width` and `height`, as Astro gives a local image. In the collection `repoProducts` only |
| `manual.images[].file` | Name of its file in `.zurp-catalog/manual/`, for a script run after the build |

The site decides the rendering, the `id` of each heading, the tabs, the place and the size of the images,
the files and the languages shown, and what to do with a link whose file or section is absent, or with an
image not delivered.

In this example, the page holds each text of the manual in an element whose `id` is `<name>.<lang>`
(`setup.en`). The file `src/lib/manual.mjs`:

```js
import MarkdownIt from 'markdown-it';
import { manualHeadings, manualLink } from '../../zurp-o-matic/catalog/manual-links.mjs';

const markdown = new MarkdownIt({ html: false });

// Where a link leads: to the text, when the page shows it, else to GitHub.
function hrefOf(link, product, tabs) {
  if (link.kind === 'outside') return product.repo;
  if (link.kind !== 'manual' || !tabs.includes(link.name)) return link.url;
  const text = `#${link.name}.${link.lang}`;
  return link.sectionFound ? `${text}.${encodeURIComponent(link.section)}` : text;
}

// The image of a text: the one the engine delivers, never wider than its container. One not delivered
// leaves its alternative text: its address, written for GitHub, leads to nothing on the site.
function placeImage(token, product, file) {
  const target = file.images.find((i) => i.src === token.attrGet('src'))?.target;
  const delivered = product.manual.images.find((i) => i.source === target);
  if (!delivered) {
    // `target` is null or absent from `images`: the report of the build names it.
    const alt = markdown.renderer.renderInlineAsText(token.children, markdown.options, {});
    Object.assign(token, { type: 'text', tag: '', content: alt });
    return;
  }
  const { src, width, height } = delivered.image;
  // The dimensions reserve the place of the image before it loads.
  const attributes = { src, width, height, loading: 'lazy', style: 'max-width: 100%; height: auto' };
  for (const [name, value] of Object.entries(attributes)) token.attrSet(name, String(value));
}

// The HTML of `file`, one of the files of the tab `name`; `tabs`: the names of the tabs the page shows.
// `product`: the `data` of an entry of the collection `repoProducts`.
export function manualHtml(product, name, file, tabs) {
  const tokens = markdown.parse(file.markdown, {});
  const headings = manualHeadings(file.markdown);
  tokens.filter((t) => t.type === 'heading_open').forEach((title, n) => {
    const { anchor } = headings[n];
    if (anchor) title.attrSet('id', `${name}.${file.lang}.${anchor}`);
  });
  for (const token of tokens.flatMap((t) => t.children ?? [])) {
    if (token.type === 'image') placeImage(token, product, file);
    if (token.type !== 'link_open') continue;
    token.attrSet('href', hrefOf(manualLink(product, file.file, token.attrGet('href')), product, tabs));
  }
  return markdown.renderer.render(tokens, markdown.options, {});
}
```

The page that calls it is the page of a project, § 4. It shows one file per tab, and passes a product whose
`manual.tabs` holds only the files shown: a link to any other, a translation included, leads to GitHub.

| Image of the example | Rendering |
|---|---|
| Delivered by the engine | The original image, copied by Astro into `dist/` |
| Wider than its container | Reduced to the width of the container, its proportions kept |
| Not delivered: absent, out of the assets folder, on the web, of a refused format or unreadable | Its alternative text, in its place |

| Link of the example | Leads to |
|---|---|
| Section the file has | The section |
| Section the file does not have | The top of the text. A page with anchors of its own tests `link.section` first |
| File the page does not show | GitHub |
| Path out of the repository | The repository |

## 5. The offline build, the publication gate, the strict mode

### The source of the catalog

| `ZURP_CATALOG` | Source | Token |
|---|---|---|
| `github` | The organisation on GitHub | `ZURP_GITHUB_TOKEN`. The deployment gives it its `GITHUB_TOKEN` |
| `simulator` | The folder `files.simulator`, offline | None |
| Absent | None: the build fails | None |

### The requests to GitHub's API

With `ZURP_CATALOG=github`, a build reads each public repository on its default branch:

| Read | Requests per build |
|---|---|
| List of the organisation's public repositories | 1 per page of 100 |
| Snapshot of the previous deployment, in the repository `orgReadmeRepo` | 1 |
| Sheet, in each public repository, member or not | 1 |
| Releases of a published member | 1 per page of 100 |
| List of the manual folder of a published member | 1 |
| `README.md` and `.github/workflows/zurp-site.yml` of a published member, for the README kit | 2 |
| Other workflows of a published member, for the line of the check | 0 when it is in `.github/workflows/zurp-site.yml`, 1 or more otherwise: § 9, « Members out of step with the kit » |
| Each image of a sheet, file of the manual, image of the manual, file of `repoFiles` and `download` artifact | 1 |

A published member with 100 releases at most therefore costs 5 requests when the line of the check is in
`.github/workflows/zurp-site.yml`, 6 when it is in `.github/workflows/zurp-check.yml`, 7 when it is in
`.gitea/workflows/ci.yml`, 7 or more otherwise. The last row of the table is added to them. The build log
gives the total, at the end of its line `catalog source`.

### When GitHub does not answer

| Answer to a request | Result |
|---|---|
| 404 on a file or a folder of a repository | Absent: the build goes on |
| Any other HTTP error | The build fails |
| None: GitHub unreachable | The build fails |
| Request quota exhausted | The build fails, and its message contains `rate limit exhausted`. Run the workflow again once the quota is renewed ([Rate limits for the REST API — Exceeding the rate limit](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api#exceeding-the-rate-limit)) |

These failures do not depend on `strict`. The engine does not repeat a request that failed. Nothing is
published: the site online stays that of the previous deployment.

### The limits

| Limit | Value | Origin | Past it |
|---|---|---|---|
| Area of an image of a member | 268,402,689 pixels | sharp, by default | Image left out, as an undecodable one |
| Files in the manual folder | 1,000 | GitHub, for the list of a folder ([Get repository content](https://docs.github.com/en/rest/repos/contents#get-repository-content)) | Files not listed by GitHub, so not read |
| API requests per hour and per repository, with the `GITHUB_TOKEN` of a job | 1,000 | GitHub ([Primary rate limit for `GITHUB_TOKEN` in GitHub Actions](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api#primary-rate-limit-for-github_token-in-github-actions)) | Quota exhausted, above |
| Wait for a file of the README kit by the check of a member | 30 s | Engine | Warning `kit comparison not run`. The rest is checked, the exit code does not change |

### The simulator

| Path in `files.simulator` | Contents |
|---|---|
| `repos/<name>/` | Files of the repository, on its default branch |
| `releases/<name>.json` | Its releases |
| `releases/<name>/<tag>/` | Files attached to a release |
| `licenses/<name>.json` | Its licence, as GitHub detects it |
| `repos/<orgReadmeRepo>/zurp-o-matic/snapshot.json` | Snapshot already published, for the comparison |

The format is in the header of `simulatorBackend`, `zurp-o-matic/catalog/source.mjs`.

| Case | Result |
|---|---|
| Folder `repos/` absent | The build fails |
| No member in `repos/` | Empty catalog: the README kit stops |

To fill the simulator with seedfault, the homologation project of § 8.1:

```sh
node zurp-o-matic/seedfault.mjs --out catalog-simulator/repos/seedfault  # <files.simulator>/repos/seedfault
```

The command downloads the latest release of seedfault. To take a later one, delete that folder, then
run the command again.

### The offline build

On a clone of the site:

```sh
npm ci
ZURP_CATALOG=simulator npm run build    # the site, in dist/; the snapshot and the report in .zurp-catalog/
node zurp-o-matic/not-found.mjs         # the engine's page 404, in dist/, when the site has none
node zurp-o-matic/readme-kit.mjs        # the README kit, in .zurp-catalog/readme-kit/
node zurp-o-matic/kit-urls.mjs          # every URL of the site the kit cites is a file of dist/
node zurp-o-matic/publish-gate.mjs      # refuses: this catalog was read from the simulator
node --test zurp-o-matic/test/*.test.mjs  # the engine's own suite, on its fictive organisation
```

### The commands of the engine

A command that succeeds exits with code 0.

| Command | Function | Failure codes |
|---|---|---|
| `node zurp-o-matic/config.mjs <value>` | Prints a value of the configuration (§ 3) | 1: configuration absent or refused. 2: unknown value |
| `node zurp-o-matic/integrity.mjs` | Compares the folder with its manifest, `SHA256SUMS` | 1: difference, or manifest absent or unreadable |
| `node zurp-o-matic/not-found.mjs` | Writes the engine's page 404 in `dist/`, when the site has none | 1: site not built, or page impossible to write |
| `node zurp-o-matic/readme-kit.mjs` | Writes the README kit | 1: kit impossible to write, for example without a snapshot, with an empty catalog or a refused template |
| `node zurp-o-matic/kit-urls.mjs` | Checks in `dist/` the URLs of the site that the kit cites | 1: URL absent from `dist/`, kit absent or site not built |
| `node zurp-o-matic/publish-gate.mjs` | Refuses a catalog not read on GitHub | 1: catalog refused |
| `node zurp-o-matic/seedfault.mjs --out <folder>` | Downloads the latest release of seedfault, and writes its repository for the organisation (§ 8.1) | 1: folder refused, or download failed. 2: argument absent or unknown |
| `node zurp-o-matic/member-check/check.mjs --config <file>` | Checks the current repository, that of a member | 1: member left out of the catalog. 2: unknown argument, repository absent, configuration absent or refused |
| `node zurp-o-matic/member-check/bundle.mjs` | Writes this check as one JavaScript file, which runs without any npm package. The README kit does it itself | 1: file impossible to write, or unknown argument |

A command also exits with code 1 without an npm package it needs (§ 2), and names the package. Those that
read the configuration do so when it is absent or refused, except `check.mjs`.

### When to run the checks of the engine

| Command | When |
|---|---|
| `node zurp-o-matic/integrity.mjs` | At every CI |
| `node --test zurp-o-matic/test/*.test.mjs` | When `zurp-o-matic/`, the version of Node or `package-lock.json` changes. The suite reads nothing else of the site |

### The publication gate

`node zurp-o-matic/publish-gate.mjs` reads the snapshot of the build. The deployment runs it before it
publishes the site and the kit.

| Catalog | Result |
|---|---|
| Read on GitHub | Accepted |
| Read from the simulator | Refused. It can be built anywhere, the site's CI included |
| Snapshot absent or unreadable | Refused |

### The strict mode

| Problem | `strict: false`, by default | `strict: true` |
|---|---|---|
| Member left out | Rest of the catalog published | Failure |
| Field of a sheet ill-formed | Published without it | Failure |
| Field expected and missing | Published without it | Failure |
| Poster declared and left out: file absent or undecodable | Published without it | Failure |
| Image of a README header (`readmeImage`) left out: file absent or undecodable | Published without it | Failure |
| Icon (`icon`) declared and left out: file absent or undecodable | Published without it | Failure |
| Release ignored: date unreadable | Published without it | Failure |
| File of a manual left out: misnamed or unreadable. Image of a manual left out: absent, undecodable, out of the folder `members.assets`, or neither PNG, JPEG, WebP nor AVIF | Published without it | Failure |
| Part left out by the interpretation | Published without it | Failure |
| Section or status out of the vocabulary | Published as written | Failure |
| Poster not declared | Published without it, reported | Published without it, reported |
| Field of a sheet ignored: unknown or deduced by the engine | Reported | Reported |
| Nature declared wrong, or requirement of a nature not met | Reported | Reported |
| Notice of the interpretation | Reported | Reported |
| Difference from the snapshot published | Reported | Reported |
| Member out of step with the README kit | Reported | Reported |

The report names each problem and its reason. On a failure, nothing is published.

### What leaves a member out

| Element | Refused |
|---|---|
| Sheet | Invalid YAML, or not a mapping |
| `name`, `section`, `status` | Missing, empty, or not a text |
| Slug (name of the repository in lower case) | Unusable as a page address, or listed in `reservedSlugs` |

Any other fault leaves the member published:

| Fault in the sheet | Result | Problem reported |
|---|---|---|
| Field neither the engine's nor of `sheetFields`, or deduced by the engine | Ignored | `sheet-field-ignored` |
| Field not of its type | Left out | `sheet-field-left-out` |
| Field of `sheetFields` not `optional`, not written | Published without it | `sheet-field-missing` |
| Section or status out of the vocabulary, its case aside | Published as written | `sheet-off-vocabulary` |
| `poster`, `readmeImage` or `icon` out of the assets folder, or of another extension than `.png`, `.jpg`, `.jpeg`, `.webp` and `.avif` | Never read, published without it | `sheet-field-left-out` |
| File of `poster` absent or undecodable | Published without a poster | `poster-left-out` |
| `poster` not declared: permitted, not a fault | Published without a poster | `poster-undeclared` |
| File of `readmeImage` absent or undecodable | Published without it | `readme-image-left-out` |
| `readmeImage` not declared | Published without it | None |
| File of `icon` absent or undecodable | Published without an icon | `icon-left-out` |
| `icon` not declared | Published without an icon | None |

The check of a member, in its CI, fails on what leaves the member out. It reports the rest as warnings.

### What the pages must render

Each page, card or URL of the site must accept these products:

| Product | Rendering |
|---|---|
| Section out of the vocabulary | Section shown after the others. Order of the engine: `vocabulary.sections`, then the others by name |
| Status out of the vocabulary | Status without a label of its own |
| Field of `sheetFields` absent, `optional` or not | Product without this field |
| No poster: `poster` is `null` in the collection, `posterPath` and `posterFile` in the snapshot | No image: its file does not exist |
| No icon: `icon` is `null` in the collection, `iconPath` and `iconFile` in the snapshot | The poster, or no image |

| README kit of the engine | Output |
|---|---|
| Section without a title in the site's texts | Titled by its identifier |
| Product without a poster | No poster. The header of its README shows its `readmeImage`, and the organisation README its `icon`, when it has one |

| In a template of the organisation | Condition to write |
|---|---|
| `posterPath` | `{{#posterPath}}…{{/posterPath}}` |
| `iconPath` | `{{#iconPath}}…{{/iconPath}}` |
| URL of the site drawn from the poster or the icon | The same, unless the site serves this URL for every product: `zurp-o-matic/kit-urls.mjs` fails on a URL that is not a file of `dist/` |

### The three images of a sheet

A member may name three images in its sheet. Each is optional, and two fields may name the same file.
They are fields of the engine: `sheetFields` cannot declare them.

| Field of the sheet | Use |
|---|---|
| `poster` | The poster of the product, on the site. Also shown for either of the two others, when the product does not have it |
| `readmeImage` | Header of the product's README, in place of the poster |
| `icon` | Table of projects of the organisation README, in place of the poster. The image is 100 pixels wide there, and a poster is not readable at that size |

| Received of each image | `poster` | `readmeImage` | `icon` |
|---|---|---|---|
| Path in the member's repository, in the product and the templates | `posterPath` | `readmeImagePath` | `iconPath` |
| Name of its file beside the snapshot, in the snapshot | `posterFile`, in `.zurp-catalog/posters/` | None | `iconFile`, in `.zurp-catalog/icons/` |
| Local image, in the collection `repoProducts` | `poster` | None | `icon` |

Each of these values is `null` when the product does not have the image. The two files are the original
bytes of the member. The engine neither resizes them nor limits their weight: the site makes its own
variants, with `<Image>` or `getImage` of `astro:assets`. A page shows the icon without a request or a
token:

```astro
---
import { Image } from 'astro:assets';
import { getCollection } from 'astro:content';
const products = await getCollection('repoProducts');
---
{products.map(({ data }) => data.icon && <Image src={data.icon} alt={data.name} width={100} />)}
```

| Template | Image |
|---|---|
| `product-header.md` of the engine | `readmeImagePath`, else the poster |
| `projects-table.md` of the engine | `iconPath`, else the poster |
| `product-header.md` of the organisation | Use `readmeImagePath`, as below. Otherwise the image is shown nowhere. `iconPath` is available too |
| `projects-table.md` and `org-readme.md` of the organisation | Use `iconPath`, as below. Otherwise the icon is not in the organisation README. `readmeImagePath` is available too |
| `guide.md` of the organisation | Describe the three fields, and ask to paste the header again when `readmeImage` is added, changed or removed |

In `product-header.md`, the path is relative to the README of the member:

```
{{#readmeImagePath}}<img src="{{readmeImagePath}}" alt="Preview" width="800">{{/readmeImagePath}}
{{^readmeImagePath}}{{#posterPath}}<img src="{{posterPath}}" alt="Poster" width="420">{{/posterPath}}{{/readmeImagePath}}
```

In `projects-table.md`, the address is that of the file in the repository of the member:

```
{{#iconPath}}<img src="{{{repo}}}/raw/HEAD/{{iconPath}}" alt="{{name}}" width="100">{{/iconPath}}
{{^iconPath}}{{#posterPath}}<img src="{{{repo}}}/raw/HEAD/{{posterPath}}" alt="{{name}}" width="100">{{/posterPath}}{{/iconPath}}
```

## 6. The deployment workflow

1. Copy [`deploy.yml`](deploy.yml) to `.github/workflows/deploy.yml` of the site's repository.
2. Add the site's own checks of the build at the place marked « THE SITE'S OWN CHECKS », each in its own step.
3. Change the triggers, if needed.
4. Add the owner guard, if the repository may be copied under another owner.

Keep the engine's steps as they are, in their order. The file names no organisation: its values come
from `zurp-o-matic.yml` and from GitHub.

### Jobs

| Job | Function |
|---|---|
| `build` | Builds and checks the site and the README kit |
| `deploy` | Deploys the site to GitHub Pages |
| `org-readme` | Checks out the repository of the organisation README with `README_SYNC_TOKEN`, replaces `profile/README.md`, `readme-kit/`, `zurp-o-matic/snapshot.json` and `zurp-o-matic/report.md`, commits if a file changed |

Steps of `build`:

1. Check the engine's folder against its manifest.
2. Install the dependencies.
3. Read the repository of the organisation README in the configuration.
4. Build the site, with the catalog read on GitHub.
5. Run the site's own checks.
6. Write the engine's page 404 into `dist/`, when the site has none (§ 4, « The page 404 »).
7. Write the README kit.
8. Check the URLs of the kit against `dist/`.
9. Run the publication gate.
10. Upload the site, the kit, the snapshot and the report.

### Triggers

| Trigger | Origin |
|---|---|
| Push to `main` | The site's repository |
| Event `zurp-catalog` | Signal workflow of a member |
| Manual run | GitHub Actions |
| `schedule`, once a day | Catches up a lost signal. Without it, a lost signal waits for the next deployment |

### Cancelled runs

Several signals in a short time leave runs marked « Cancelled » in the Actions of the site's repository.
This is normal: no action is needed.

| Element | Value |
|---|---|
| Cause | `concurrency` of the workflow, group `pages`: one run in progress, one pending. A new run takes the place of the pending one, which GitHub cancels ([Control the concurrency of workflows and jobs](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)) |
| Run in progress | Never cancelled by a new one: `cancel-in-progress: false` |
| Changes of the cancelled runs | In the last run: each run reads every member again on GitHub, at its build |
| Run to look at | The last one. It must succeed |

### Testing the site's own checks

1. Copy a built `dist/`.
2. Alter the copy.
3. Run the check on the copy, and look for the message of the rule tested.
4. Remove the rule from the check, and see the test fail once.

| Practice | Reason |
|---|---|
| Put several alterations in one copy, each where it hides no other, and recognise each by its message | Copying and reading `dist/` takes most of the time |
| Run a check that reads only the CSS once per different CSS | Several pages often share the same CSS |
| Look for the message of the rule, beyond the failure of the check | Another rule may refuse the same alteration |

### The owner guard

A copy of the site's repository under another owner runs this workflow too: a fork, or a repository
that carried the site in a folder and moves it to its root. It deploys the site to its own Pages, and
pushes the kit to your `.github` if its token allows it.

1. Add this condition to each job, `build`, `deploy` and `org-readme`:

   ```yaml
   if: github.repository_owner == 'Acme-Tools'
   ```

2. Replace `Acme-Tools` with your organisation, written in full: GitHub evaluates the condition before the checkout, when `zurp-o-matic.yml` cannot be read.
3. If `org` changes in `zurp-o-matic.yml`, change the condition too.

The condition needs no secret and no variable.

## 7. GitHub: Pages, the `.github` repository, the two tokens

### 7.1 Pages

1. In the site's repository, open Settings → Pages → Build and deployment.
2. Set Source to GitHub Actions.

| Element | Value |
|---|---|
| Repository still empty | Through the API, GitHub accepted this setting (`build_type=workflow`) on an empty repository: tried. The following command comes from its documentation, and was not run as written: `gh api --method POST /repos/Acme-Tools/acme-tools.github.io/pages -f build_type=workflow` ([Create a GitHub Pages site](https://docs.github.com/en/rest/pages/pages#create-a-github-pages-site)). Through the interface: *(not verified: GitHub's documentation says nothing of an empty repository; closest page: [Publishing with a custom GitHub Actions workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow))* |
| Action that deploys | `actions/deploy-pages` |
| Permissions it needs | `pages: write` and `id-token: write`, declared in the reference workflow |
| Hidden files of `dist/`, such as `.well-known/` | Published with the rest: the reference uploads the site with `include-hidden-files: true` |

GitHub documentation:

- [Configuring a publishing source for your GitHub Pages site — Publishing with a custom GitHub Actions workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#publishing-with-a-custom-github-actions-workflow)
- [Using custom workflows with GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)

### 7.2 The repository of the organisation README, `<org>/.github`, public

1. Create the repository `.github` in the organisation, **public**.
2. Add a first commit, for example with GitHub's « Add a README file »: the deployment needs a default branch to check out.
3. Name the repository in `zurp-o-matic.yml`: `orgReadmeRepo: .github`.

| Element | If the repository is private |
|---|---|
| Organisation README, `profile/README.md` | Not shown: GitHub shows it only from a public repository named `.github` ([Customizing your organization's profile](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/customizing-your-organizations-profile#adding-a-public-organization-profile-readme)) |
| Check of the members | Never run. The CI of each member fetches the check and the configuration without a token, from `https://raw.githubusercontent.com/Acme-Tools/.github/HEAD/readme-kit/check/`. The fetch fails, the step warns that no check ran, and passes |

### 7.3 `README_SYNC_TOKEN` — the deployment pushes to `<org>/.github`

The job `org-readme` pushes to another repository than its own. The `GITHUB_TOKEN` of the job cannot
do it.

1. Create a fine-grained personal access token with the settings below. This address opens the form with its name, its owner, its duration and its permission filled in: `https://github.com/settings/personal-access-tokens/new?name=README_SYNC_TOKEN&target_name=Acme-Tools&expires_in=365&contents=write`. Replace `Acme-Tools` with your organisation. `365` is the duration in days: reduce it if the organisation sets a lower limit (§ 7.5). Choose the repository by hand: the address cannot give it.
2. If the organisation requires the approval of fine-grained tokens, have an owner approve it. Until then, the token stays `pending` and reads public resources only.
3. Store it as a secret named `README_SYNC_TOKEN` in the site's repository. Address of the form: `https://github.com/Acme-Tools/acme-tools.github.io/settings/secrets/actions/new` (Settings → Secrets and variables → Actions → New repository secret). An organisation secret that the site's repository can read works too.
4. Note its expiration date (§ 7.5).

| Setting | Value |
|---|---|
| Resource owner | The organisation |
| Repository access | Only select repositories → `Acme-Tools/.github`, and no other |
| Repository permission | **Contents: Read and write**. The checkout reads the repository, and the commit is pushed with git over HTTPS |
| Metadata | Read-only, added by the form to any token given a repository permission *(not verified: not found in GitHub's documentation; closest page: [Permissions required for fine-grained personal access tokens — Metadata](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens#repository-permissions-for-metadata))* |
| Any other permission | None. The kit writes no file under `.github/workflows/` of that repository |
| Expiration | § 7.5 |

| Subject | GitHub documentation |
|---|---|
| Resource owner, repository access, approval. The example « Push access to repositories » is `contents=write` | [Managing your personal access tokens — Creating a fine-grained personal access token](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-fine-grained-personal-access-token) |
| Parameters of the address of the form: `name`, `target_name`, `expires_in` (1 to 366, or `none`), and a permission. None gives the repository | [Managing your personal access tokens — Supported query parameters](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#supported-query-parameters) |
| Permission Contents | [Permissions required for fine-grained personal access tokens — Contents](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens#repository-permissions-for-contents) |
| Blocking, approval and maximum lifetime of fine-grained tokens in an organisation | [Setting a personal access token policy for your organization](https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization) |

### 7.4 `ZURP_SITE_DISPATCH` — the members signal the site

The signal workflow of each member, `zurp-site.yml` of the README kit, sends the event `zurp-catalog`
to the site's repository (`POST /repos/{owner}/{repo}/dispatches`). It reads the token in the
organisation secret `ZURP_SITE_DISPATCH`.

1. Create a fine-grained personal access token with the settings below. Address of the form filled in, as in § 7.3: `https://github.com/settings/personal-access-tokens/new?name=ZURP_SITE_DISPATCH&target_name=Acme-Tools&expires_in=365&contents=write`. Replace `Acme-Tools`, and choose the repository by hand.
2. Have it approved, if the organisation requires it (§ 7.3).
3. Open the form of the organisation secret: `https://github.com/organizations/Acme-Tools/settings/secrets/actions/new` (Settings → Secrets and variables → Actions → New organization secret).
4. Name the secret `ZURP_SITE_DISPATCH`, and paste the token.
5. Set Repository access to All repositories.
6. Note the expiration date of the token (§ 7.5).

With the GitHub CLI, these commands replace steps 3 to 5:

```sh
gh auth login --scopes "admin:org"
gh secret set --org Acme-Tools ZURP_SITE_DISPATCH --visibility all
gh auth refresh --remove-scopes admin:org
```

`gh` does not have the scope `admin:org` by default ([Using secrets in GitHub Actions — Creating secrets for an organization](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets#creating-secrets-for-an-organization)).
An owner of the organisation confirms the login in a browser. The second command asks for the token. The third, after use, removes the scope `admin:org` from `gh`; it is confirmed in a browser too. Without `--visibility`, only the
private repositories get the secret, and the members are public ([Using secrets in GitHub Actions — Creating secrets for an organization](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets#creating-secrets-for-an-organization)).

| Setting | Value |
|---|---|
| Resource owner | The organisation |
| Repository access | Only select repositories → the site's repository, `Acme-Tools/acme-tools.github.io`, and no other |
| Repository permission | **Contents: Read and write**, required to create a `repository_dispatch` event |
| Metadata | Read-only, as in § 7.3 *(not verified, same closest page)* |
| Expiration | § 7.5 |

| Subject | GitHub documentation |
|---|---|
| Permission Contents, `POST /repos/{owner}/{repo}/dispatches`: write | [Permissions required for fine-grained personal access tokens — Contents](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens#repository-permissions-for-contents) |
| Parameters of the address of the form | [Managing your personal access tokens — Supported query parameters](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#supported-query-parameters) |
| Endpoint that receives the signal | [Create a repository dispatch event](https://docs.github.com/en/rest/repos/repos#create-a-repository-dispatch-event) |

| Repository access of the secret | Members that get it |
|---|---|
| All repositories | All |
| Selected repositories | Those added to the list. A new member does not get it until it is added |
| Private repositories | No public member |

| Element | For a member that does not get the secret |
|---|---|
| Token of the signal | Empty string ([Using secrets in GitHub Actions — Using secrets in a workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets#using-secrets-in-a-workflow)) |
| Run of the signal workflow | Fails, in the member's Actions |
| Site | Not told. Its build log says nothing of it |
| Change of the member | Published at the next daily rebuild, or at the next deployment for another reason |

### 7.5 Expiration and renewal

1. Choose the expiration of each token when you create it.
2. Note the date where you will see it.
3. Before that date, create a new token with the same settings, and replace the value of the secret.

| Case | Result |
|---|---|
| Lifetime of a fine-grained token | Limited by the organisation, to 366 days by default ([Setting a personal access token policy for your organization — maximum lifetime](https://docs.github.com/en/organizations/managing-programmatic-access-to-your-organization/setting-a-personal-access-token-policy-for-your-organization#enforcing-a-maximum-lifetime-policy-for-personal-access-tokens)) |
| Token unused for a year | Revoked by GitHub ([Token expiration and revocation](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/token-expiration-and-revocation)) |
| Token expired or revoked | It cannot be restored (same page). Create a new one |

| Expired token | Result |
|---|---|
| `README_SYNC_TOKEN` | The job `org-readme` fails at its checkout. The site is still deployed. The organisation README, the kit, the check of the members, the snapshot and the report are no longer published, and the next builds compare themselves with an old snapshot |
| `ZURP_SITE_DISPATCH` | The signal of every member fails. Only the site's own triggers rebuild it: the daily rebuild publishes a change within a day |

#### The daily rebuild

GitHub disables the scheduled workflows of a public repository after 60 days without activity
([Events that trigger workflows — schedule](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)).

1. Look at the Actions of the site's repository from time to time.
2. If the workflow is disabled, enable it again ([Disabling and enabling a workflow](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/disable-and-enable-workflows)).

#### A GitHub App instead of a personal token

A GitHub App installed on the organisation can issue a short-lived token in the workflow. No personal
token is stored ([Making authenticated API requests with a GitHub App in a GitHub Actions workflow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/making-authenticated-api-requests-with-a-github-app-in-a-github-actions-workflow)).

1. Give the App the permissions of the token it replaces, on the same repository.
2. Add to the workflow the step that issues the token.
3. Use this token where the reference reads the secret.

## 8. The first deployment, and how to check it

### 8.1 Before it: seedfault, a member to prove the installation

The first deployment needs a member: the README kit refuses an empty catalog, and nothing is deployed.
That member is seedfault, the homologation project of zurp-o-matic. It serves to check that the engine
has been deployed properly. It is complete: a sheet, a poster, a manual in two languages with an image.
A command of the engine downloads its latest release and writes it for the organisation.

1. From the root of the site, write its repository into a folder that is absent or empty:

   ```sh
   node zurp-o-matic/seedfault.mjs --out ../seedfault
   ```

2. Create the repository `Acme-Tools/seedfault` on GitHub, public and empty: no README, no licence, no `.gitignore`. Name it exactly `seedfault`: the address of its page and the links of its README follow from that name.
3. Push it as it is:

   ```sh
   cd ../seedfault
   git init -b main
   git add .
   git commit -m "seedfault, to prove the installation"
   git remote add origin https://github.com/Acme-Tools/seedfault.git
   git push -u origin main
   ```

This push sends the signal (§ 7.4). If the site is already on `main` with its workflow, the first
deployment starts by itself. Otherwise, the first push of the site starts it (§ 8.2).

Do not edit any file of seedfault, its sheet included: the installation is proven when the engine
publishes it as written.

The command needs no build and no token.

| Element written | Origin |
|---|---|
| Names of the folder, of the sheet and of the manual | `members` of the configuration |
| Header, footer and links of the README, signal workflow | README kit and configuration of the organisation |
| Every other file | Latest release of seedfault, unchanged |
| Entries of the root of seedfault whose name starts with a dot, `CLAUDE.md`, `scripts/` | Not written: they only serve to run its original repository |

| Case | Result |
|---|---|
| Folder that is not empty | Refused, nothing is written. The one exception is the clone of `Acme-Tools/seedfault`, to update it (§ 10) |
| Download that fails | One line of error, nothing is written |
| GitHub reachable only through a proxy | Node does not use `HTTPS_PROXY` by itself, and the download fails. Add `NODE_USE_ENV_PROXY=1`: `NODE_USE_ENV_PROXY=1 node zurp-o-matic/seedfault.mjs --out ../seedfault` |
| Site's repository unknown (`siteRepo`, § 11) | No signal workflow is written, and the command says so |
| Section `homologation` and status `released` in the vocabulary, as in § 3 | seedfault is published, in the strict mode too |
| Section or status out of the vocabulary | seedfault is published, and each is reported. In the strict mode, the build fails (§ 5) |
| Field required by `sheetFields` that seedfault does not write | seedfault is published, and the field is reported. In the strict mode, the build fails (§ 5) |

### 8.2 The deployment

1. Once Pages, the two tokens (§ 7) and seedfault (§ 8.1) are in place, push the site to `main`. If it is already there, run the workflow by hand: Actions → Deploy to GitHub Pages → Run workflow.
2. Read the report of the catalog, in the job summary of `build`.
3. Check the points listed at the end of this section.
4. Run the workflow again, and wait for its end. Then run it a third time, and check the commits against the table « Deployment » below.

| Part of the report | Contents |
|---|---|
| Members published | Each one with its origin |
| Repositories left out | Each one with the reason |
| Comparison | Differences from the snapshot published |

At the first deployment, no snapshot is published. The report says so in this line, which is no error:

```
comparison: no snapshot published (Acme-Tools/.github, zurp-o-matic/snapshot.json) — a first publication, nothing compared
```

| Snapshot published | Result of the comparison |
|---|---|
| None | The line above, no problem |
| Readable | `comparison: with the snapshot published (Acme-Tools/.github, zurp-o-matic/snapshot.json), 3 product(s) — 0 problem(s)` |
| Unreadable: not JSON, not a snapshot, or of another contract | Problem `comparison-impossible`, reported. The build does not fail |

Each deployment compares itself with the snapshot of the one before it, and publishes the result of the
comparison in its own snapshot and its own report. A result that changes makes a commit.

| Deployment | Commit of `org-readme` |
|---|---|
| First | Every file: no snapshot was published |
| Second, when nothing changed | `zurp-o-matic/snapshot.json` and `zurp-o-matic/report.md`: the comparison goes from « no snapshot published » to « with the snapshot published » |
| Third, when nothing changed | None: « README kit, snapshot and report already up to date » |
| The one that publishes a member added or removed | The change |
| The next one, when nothing else changed | One more commit, of the same two files: the comparison gives the number of products of the snapshot published, which has changed |
| The one after, when nothing else changed | None |

| Point to check | Expected |
|---|---|
| URL of the site, given by the job `deploy` | The site is online |
| `Acme-Tools/.github` | A new commit of the deployment, with every file listed in § 1 |
| Page of the organisation on GitHub | The organisation README |
| `https://raw.githubusercontent.com/Acme-Tools/.github/HEAD/readme-kit/check/zurp-o-matic.yml`, without being signed in | The configuration of the organisation |
| Third deployment, when nothing changed | `org-readme` commits nothing |

### 8.3 The installation proven, and seedfault removed

The installation is proven when seedfault, pushed as it is, shows in these places:

| Place | Expected |
|---|---|
| Its page on the site | Its poster, its manual, and the image of its manual, an exploded view in `assembly` |
| Tabs of its manual | `overview`, `assembly`, `setup` and `usage`. The engine delivers the four files. A site that shows only the tabs of `vocabulary.manualTabs` shows only those listed there: the list of § 3 has all four |
| Organisation README, on the page of the organisation | seedfault in the list |
| Report | `1 product(s) published, 0 skipped` when it is the only member, and a line `seedfault` with its repository and its manual |

These warnings are normal, and seedfault is published all the same:

| Warning | Cause |
|---|---|
| Fields ignored | seedfault writes fields that the organisation does not declare in `sheetFields` |
| Line of the check absent | seedfault has no CI |

To remove seedfault from the site and from the organisation README, set its repository to private. The
engine reads public repositories only, and seedfault stays ready to validate the next update of the
engine (§ 10):

1. Wait until at least one other member is published. Without another member, the catalog would be empty and the README kit would refuse it: every deployment would fail, and the site online would keep seedfault.
2. Set the repository to private in its settings, `https://github.com/Acme-Tools/seedfault/settings` → Danger Zone → Change visibility ([Setting repository visibility](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility)). Or, with `gh` 2.61.0 or later (`gh --version`), from any folder:

   ```sh
   gh repo edit Acme-Tools/seedfault --visibility private --accept-visibility-change-consequences
   ```

3. Run the workflow by hand, or wait for the daily rebuild: a change of visibility sends no signal.

   ```sh
   gh workflow run deploy.yml --repo Acme-Tools/acme-tools.github.io
   ```

Deleting the repository `Acme-Tools/seedfault` in step 2 removes seedfault too. To validate an update
of the engine, it must then be installed again (§ 8.1).

The report of that deployment says `product gone since the last deployment`. The next report no longer
says it.

### 8.4 The check-list of a finished site

1. Do each point of the first table, and check it on the site online.
2. Prepare the files of the second table, and give them to the human with the address of each setting.
3. Report what is done, and what waits for the human.

What the agent does. What it changes on GitHub is in the plan the human accepted ([instructions for an agent](../FOR-AGENTS.md)):

| Point | Done when |
|---|---|
| Favicon | Every page has a `<link rel="icon">`, whose file is in `dist/` |
| Page 404 | An address that does not exist shows a page 404 of the site: its own, or the engine's (§ 4, « The page 404 »). The points « Favicon », « Social card » and « Each language » do not apply to the engine's |
| Social card | Every page has `og:title`, `og:description` and `og:image`, a full `https://` address of an image of `dist/`. To draw a text in it: § 4.3 |
| Rendering on a mobile | At 360 px wide, no page scrolls sideways: home, product, manual with its image, tables, page 404 |
| Product without a poster | Its card, its page and its social card show no broken image (§ 5) |
| Each language | Each page is read in each language: texts, title, button, `<html lang>` (§ 4.2) |
| Organisation README | `profile/README.md` shows the name, the sentence, the pitch and the titles of the sections (§ 3) |
| Name, description and address of the organisation | Set: `gh api --method PATCH /orgs/Acme-Tools -f name='…' -f description='…' -f blog='https://acme-tools.github.io'`. The description has 160 characters at most, and the account is an owner ([Update an organization](https://docs.github.com/en/rest/orgs/orgs#update-an-organization)) |
| Description of each repository | Set, with the address of its page: `gh repo edit Acme-Tools/<repository> --description '…' --homepage '…'` ([Update a repository](https://docs.github.com/en/rest/repos/repos#update-a-repository)) |
| Workflow of the check of the members | Each member has `.github/workflows/zurp-check.yml`, or the step in its CI, and the report no longer says its line is absent (§ 9). seedfault stays without it (§ 8.3) |

What the agent asks the human for:

| Point | Prepared by the agent | Setting | Why the human |
|---|---|---|---|
| Avatar of the organisation | A square image, readable at a small size | `https://github.com/organizations/Acme-Tools/settings/profile` → Upload new picture | GitHub describes this setting only ([Changing your organization's profile picture](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/customizing-your-organizations-profile#changing-your-organizations-profile-picture)), and [Update an organization](https://docs.github.com/en/rest/orgs/orgs#update-an-organization) has no parameter for it |
| Social preview of each repository, the site's and `.github` included | One image per repository: PNG, JPG or GIF under 1 MB, 1280 × 640 px | `https://github.com/Acme-Tools/<repository>/settings` → Social preview → Edit → Upload an image | GitHub describes this setting only ([Customizing your repository's social media preview](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/customizing-your-repositorys-social-media-preview)). That no API sets it: *(not verified)* |

This command says whether each public repository of the organisation has its social preview, `true` or `false`
([`usesCustomOpenGraphImage`](https://docs.github.com/en/graphql/reference/repos#object-repository)):

```sh
gh api graphql --paginate -f query='
  query($endCursor: String) {
    organization(login: "Acme-Tools") {
      repositories(first: 100, after: $endCursor, privacy: PUBLIC) {
        nodes { name usesCustomOpenGraphImage }
        pageInfo { hasNextPage endCursor }
      }
    }
  }' --jq '.data.organization.repositories.nodes[] | [.name, .usesCustomOpenGraphImage] | @tsv'
```

## 9. The members

Send the members to their guide, `readme-kit/README.md` of `Acme-Tools/.github`. The kit generates it at
each deployment, from the configuration.

### Contents of the guide

| Subject | Contents |
|---|---|
| Start of a project | Example of a sheet, drawn from the configuration, to copy and fill. Skeleton of a README, to copy |
| Sheet, images and manual, in the assets folder | Fields, required or not, sections, statuses, formats |
| Natures, `kinds` of the sheet: what the project says it is | What each nature requires, from `natures` (§ 11). A requirement not met is a warning of the check, at any status |
| Signal workflow, `.github/workflows/zurp-site.yml` | Copied once, as is. It needs the organisation secret `ZURP_SITE_DISPATCH` (§ 7.4) |
| Workflow of the check, `readme-kit/zurp-check.yml` | Copied once, as is, to `.github/workflows/zurp-check.yml`. It needs no secret. It fetches the check from `Acme-Tools/.github` at each run (§ 7.2) |
| Step of CI, `readme-kit/member-check.yml` | For a member that already has a CI: pasted once in it, in place of the workflow of the check. It fetches the same check |
| Files to attach to a release to be installable, when the site uses the install tool (§ 4.1) | Files, their names, rules of the ESP Web Tools manifest, bench |
| Header and footer of the README | Pasted once. The header is pasted again when the sheet names another image for it (`readmeImage`, else `poster`) |

### Members out of step with the kit

A gap with the kit never fails the build, nor the check of a member.

| Place | Contents |
|---|---|
| `zurp-o-matic/report.md` of `Acme-Tools/.github`, at its end | Every gap of every member, readable without being signed in |
| CI of the member | The gaps of this member, in the same words, as warnings |
| Annotations of the deployment's run | 10 warnings per step at most, GitHub's limit. Past it, the last annotation counts the others and points to `zurp-o-matic/report.md` |

The build looks for the line of the check in the `.yml` and `.yaml` files directly in
`.github/workflows/` and `.gitea/workflows/` of the member. It stops at the first file that holds it.

| Place of the line | Requests to GitHub's API, per member and per build |
|---|---|
| `.github/workflows/zurp-site.yml` | 0: the build has read it already for the kit |
| `.github/workflows/zurp-check.yml` | 1 |
| `.gitea/workflows/ci.yml` | 2 |
| Another workflow, or none | 2, plus 1 per folder listed and 1 per other workflow read |

## 10. Updating the engine

1. Note the version installed: the first section of `zurp-o-matic/CHANGELOG.md`, in the folder in place.
2. Replace the folder `zurp-o-matic/` with that of the latest release, hidden files included: the commands of § 2, « Taking the engine », check the new one, delete the old one, and unpack the new one in its place.
3. Check the folder: `node zurp-o-matic/integrity.mjs`.
4. In the [changelog](../CHANGELOG.md) of the new folder, read « Actions » of each version after the one installed, the new one included, from the oldest to the most recent. Do each action whose case is the site's, with the steps below.
5. Compare the version of Node with § 2. Create `.node-version` if the site has none: the step « Setup Node » of the reference reads it.
6. Compare the npm dependencies with § 2. Declare in the site's `package.json` each one added or changed.
7. Run `npm install`, then commit `package.json` and `package-lock.json`.
8. Compare `zurp-o-matic/setup/deploy.yml` with the site's `.github/workflows/deploy.yml`. Copy each step of the engine added or changed, and keep the site's own checks at their place.
9. Check the configuration: `node zurp-o-matic/config.mjs org`. Correct each key it names: unknown, missing or ill-formed.
10. Run the engine's suite from the root of the site: `node --test zurp-o-matic/test/*.test.mjs`. It proves the new version on the site's Node and `package-lock.json`.

| Case | Result |
|---|---|
| No `CHANGELOG.md` in the folder in place | The version installed is `v1.0.1` or earlier. If it is not known, read the actions from `v1.0.0` on |
| File of the folder modified, added or missing | `integrity.mjs` fails and names it. The deployment runs this check before the build, and stops |
| Correction made in the folder | Lost at the next update |
| Git set to rewrite the line endings (`core.autocrlf=true`) | No effect on the folder: its `.gitattributes` keeps its bytes. The site adds nothing |
| `.gitattributes` of the folder, a hidden file, not copied | `integrity.mjs` fails and names it |
| `zurp-o-matic.yml` | Not replaced: it is outside the folder |

When to run the two checks between updates: § 5.

### Validating the update with seedfault

Once the steps above are done, and before the site is pushed. The clone of the site and that of
`Acme-Tools/seedfault` are side by side. Without a clone of seedfault, from the root of the site:
`git clone https://github.com/Acme-Tools/seedfault.git ../seedfault`.

1. From the root of the site, bring the clone of seedfault up to date, then replace its contents with the latest release:

   ```sh
   git -C ../seedfault pull
   node zurp-o-matic/seedfault.mjs --out ../seedfault
   ```

2. From the clone of seedfault, read the differences, then push them:

   ```sh
   cd ../seedfault
   git add -A
   git status
   git commit -m "seedfault, latest release"
   git push
   ```

3. Set seedfault to public in its settings, `https://github.com/Acme-Tools/seedfault/settings` → Danger Zone → Change visibility. Or, with `gh` 2.61.0 or later, from any folder:

   ```sh
   gh repo edit Acme-Tools/seedfault --visibility public --accept-visibility-change-consequences
   ```

4. From the clone of the site, push the update of the site. This push starts the deployment:

   ```sh
   cd ../acme-tools.github.io
   git add -A
   git commit -m "Update zurp-o-matic"
   git push
   ```

5. When the deployment is finished, check that seedfault shows in each place of the first table of § 8.3. The update is then validated.
6. Set seedfault back to private in its settings, `https://github.com/Acme-Tools/seedfault/settings`, then run the deployment (§ 8.2), or wait for the daily rebuild. At least one other member must be published (§ 8.3). Or, with `gh` 2.61.0 or later, from any folder:

   ```sh
   gh repo edit Acme-Tools/seedfault --visibility private --accept-visibility-change-consequences
   gh workflow run deploy.yml --repo Acme-Tools/acme-tools.github.io
   ```

| Case | Result |
|---|---|
| Clone of seedfault with changes not committed, or files git ignores | The command refuses it, names them, and changes nothing |
| File the organisation added to its seedfault | Removed: the contents become those of a new installation. `git status` shows it before the push |
| seedfault already at the latest release | `git commit` says `nothing to commit`. Go on with step 3 |
| Push of seedfault while it is private | Its signal workflow may fail, when the organisation secret is not given to private repositories (§ 7.4). No effect: step 4 deploys |
| seedfault not shown, or shown in part | The update is not validated. The report of the catalog gives the reason (§ 8.2) |

## 11. Reference: every key of the configuration

`zurp-o-matic.yml` is a mapping of the keys below. `members.assets` is the key `assets` of the mapping
`members`.

| Rule | Effect |
|---|---|
| Key not listed here | Refused |
| « Required » | Within its section: the keys of an optional section are read only when the section is written |
| Paths of `files` | Relative to the folder of `zurp-o-matic.yml` |

| Key | Required | Default | Meaning |
|---|---|---|---|
| `org` | yes | — | GitHub organisation. Its public repositories that hold a sheet are the members |
| `site` | yes | — | URL of the site, `https://`, without query or fragment. A trailing `/` is dropped. Used for Astro's `site` and for every URL of the site in the README kit |
| `siteRepo` | no | `<org>/<org>.github.io` when `site` is `https://<org>.github.io`; none otherwise | Repository of the site, `owner/name`, to which the members send their signal. When it is unknown, the kit writes no signal workflow, and says so |
| `reservedSlugs` | yes | — | Slugs no member may have: the folders of the site's own pages. `[]` for none. A member whose slug (name of its repository in lower case) is listed is left out and reported |
| `orgReadmeRepo` | yes | — | Name of the repository of the organisation README, in the organisation: `.github` (§ 7.2). The kit, the snapshot and the report are published there. The next build compares itself with that snapshot |
| `strict` | no | `false` | `true`: the build fails on the problems that § 5 marks as a failure, such as a member or a field left out, or a section out of the vocabulary. `false`: the site publishes what it finds, and reports |
| `members` | yes | — | Where a member repository keeps what the engine reads: the three keys below. Each is one name, without `/` |
| `members.assets` | yes | — | Folder of a member repository that the engine reads |
| `members.sheet` | yes | — | File of the sheet, in `members.assets`. A repository without it is not a member |
| `members.manual` | yes | — | Folder of the manual, in `members.assets` |
| `vocabulary` | yes | — | Words of the catalog: the three lists below, none of them empty. Their titles are the site's |
| `vocabulary.sections` | yes | — | Sections of the catalog, in their order. Any text (`Homologation`, `Test benches`), without a space at either end. Two sections cannot differ only by their case. The `section` of a sheet is recognised whatever its case, and the product carries it as written here. Another text is published as the sheet writes it, after the sections of this list, and reported |
| `vocabulary.statuses` | yes | — | Statuses of a sheet, `status`. Same rules as `vocabulary.sections`: any text, no two that differ only by their case, recognised whatever its case, carried as written here. Another text is published as the sheet writes it, and reported |
| `vocabulary.manualTabs` | yes | — | Names of the files of a manual that the site shows as tabs, in their order. Each is an identifier, used as a file name and as an anchor: lower case letters, digits, `-` and `_`, a letter first. Used by the guide of the members. The engine delivers every file of a manual, whatever its name |
| `readmeKit` | no | none: products listed by section only | Groups of products given to the template `org-readme.md` of the organisation (§ 3): the two keys below. The engine's template shows only the list by section |
| `readmeKit.releasedStatus` | no | none | Status of `vocabulary.statuses`, written as it is there. The template gets the products of that status in a list of their own, by section. The report lists apart the requirements of a nature not met at that status |
| `readmeKit.futureSection` | no | none | Section of `vocabulary.sections`, written as it is there. The template gets its products in a list of their own, without those of `readmeKit.releasedStatus` |
| `sheetFields` | yes | — | Fields of a sheet that the organisation adds to the engine's, in the order of a product: `<name>: { type, optional?, … }`, described below. `{}` for none. A field of a sheet that is neither the engine's nor declared here is ignored and reported, and the product is published |
| `projectSummary` | no | none: no text under the name of a project | Name of the field of `sheetFields`, of type `text`, that the engine's template shows under the name of each project in the organisation README (§ 3), in every language it is written in. A project without that field has no such line. A name that is not in `sheetFields`, or of another type, is refused |
| `artifacts` | no | none: no file attached to a release is read | Files attached to a release that the engine reads: the two keys below |
| `artifacts.kinds` | yes (when `artifacts` is written) | — | Kinds of file, `<kind>: { match, fetch }`, described below |
| `artifacts.select` | yes (when `artifacts` is written) | — | Kinds that select the release read: the latest release that carries a file of one of them. At least one when there is a kind |
| `repoFiles` | no | `[]`: none | Files of a member repository that the engine reads, by their path from its root. Each is delivered as its text, or as none when absent |
| `natures` | no | the engine's: `hardware`, `firmware`, `software`, `web`, `custom`, none requiring anything | What each nature a project may declare requires, and the natures the organisation adds, described below |
| `files` | yes | — | Files of the site that the engine reads: the keys below. It reads no other |
| `files.simulator` | yes | — | Folder of the imitation repositories of the offline build (§ 5) |
| `files.readmeKitTemplates` | no | none: the engine's templates | Folder of the organisation's templates of the README kit, and of its `kit.yml` (§ 3) |
| `files.readmeKitSiteTexts` | no | none | YAML file of the site's texts, described below |
| `files.readmeKitSections` | no | none: a section is titled by its identifier | YAML file of the titles of the sections: `sections`, a list of `{ id, title }`. A section without a title there, in the vocabulary or not, is titled by its identifier, and the kit says so |
| `files.readmeKitPitch` | no | none | Markdown file, with a front matter, of the pitch of the organisation README, shown under its header (§ 3). Also given to the template `org-readme.md` of the organisation, as `pitch` |
| `files.dist` | yes | — | Folder of the built site (Astro's `dist`). Every URL of the site that the kit cites must be a file of it |
| `files.interpretation` | no | none: the engine delivers what it reads | Module of the site that interprets what was read (§ 3). The engine imports no other module of the site |

### The site's texts, `files.readmeKitSiteTexts`

| Key of the file | Use |
|---|---|
| `name`, `tagline`, `signature` | Texts of the organisation README: its title, the sentence under it, its last line (§ 3). `name` is also shown by the engine's page 404 (§ 4). Also given to the template `org-readme.md` of the organisation, under these names |
| `affiliation` | In `signature`, `{{name}}` and `{{affiliation}}` are replaced by the values of these two keys |
| `product.manual.tabs` | List of `{ id, title, holds }`: title and contents of each tab of `vocabulary.manualTabs`, for the guide of the members. When the list is written, a tab without them is titled by its identifier, and the kit says so |

### The fields of a sheet, `sheetFields`

The fields of the engine are written in a sheet without being declared here. `name`, `section` and
`status` are required. `poster`, `readmeImage`, `icon` (§ 5), `kinds`, `custom` (the label of the nature
`custom`), `url` and `docs` (the addresses of the project's page and documentation) are optional.

| Key of a field | Types | Value |
|---|---|---|
| `type` | All | Required. `text`, `number`, `list` or `opaque` (`zurp-o-matic/catalog/fields.mjs`) |
| `optional` | All, except in `items` | `true` for an optional field. By default, the field is required |
| `pattern` | `text` | Optional. Regular expression that the text matches |
| `means` | `text` | Optional. What the pattern means, for the messages |
| `items` | `list` | Required. Declaration of each item, of any type but `opaque` |

| Field in a sheet | Result |
|---|---|
| Required, missing | Reported as expected. The product is published without it |
| Optional, missing | Nothing is reported |
| Not of its type, required or not | Left out and reported. The product is published |
| Type `opaque` | Passed on as written: the interpretation module judges it |
| Written by language (§ 4.2), a mapping of language tags | Accepted when each value is of the field's type (`zurp-o-matic/catalog/languages.mjs`) |
| Type `opaque`, a mapping | Written by language when every key is a language tag. Otherwise, the mapping is the value |
| Field of the engine | Written once, without a language |

```yaml
sheetFields:
  accent: { type: text, pattern: '^#[0-9a-fA-F]{6}$', means: 'a #rrggbb colour' }
  description: { type: list, items: { type: text } }
  measurements: { type: opaque, optional: true }
```

### The kinds of file, `artifacts.kinds`

The name of a kind is an identifier: lower case letters, digits, `-` and `_`, a letter first.

| Key of a kind | Value |
|---|---|
| `match` | Name of a file attached to a release, without `/`. `*` stands for one character or more |
| `fetch` | `download`: the engine downloads the file. `link`: the engine gives its URL only |

```yaml
artifacts:
  kinds:
    firmware: { match: '*.fw', fetch: download }
    archive: { match: '*.tar.gz', fetch: link }
  select: [firmware]
```

### The natures, `natures`

A nature is an identifier that holds `requires`, a list of requirements. The engine's natures require
nothing, because the engine does not know the names of your manual: write each requirement here, in the
names of your vocabulary.

| Name in `natures` | Result |
|---|---|
| `hardware`, `firmware`, `software`, `web` | The engine's nature gets these requirements |
| `custom` | Refused. This nature of the engine requires only its label, and is not redefined |
| Another name | Nature of the organisation, added after the engine's |
| `natures` not written | A member declares its natures, and no requirement is ever « not met » |

| Requirement | Met by | Accepted value |
|---|---|---|
| `{ manual: <name> }` | A file of the manual of that name, not empty | Name of `vocabulary.manualTabs`. Another name is kept, with a warning in the build log that names the nature, the file and the tabs: the site shows no tab for the page it asks for |
| `{ field: <name> }` | The field, present in the sheet | Field of the engine or of `sheetFields` |
| `{ repoFile: <path> }` | The file, present in the repository | File of `repoFiles` |
| `{ anyOf: [ … ] }` | One of the requirements of the list | Two requirements or more |

The header of `zurp-o-matic/catalog/natures.mjs` describes these forms.

With the vocabulary of § 3 (`manualTabs: [overview, assembly, setup, usage]`) and `repoFiles: [NOTICE.txt]`:

```yaml
natures:
  hardware: { requires: [{ manual: assembly }] }                               # a file of the manual
  firmware: { requires: [{ manual: setup }, { field: basedOn }] }              # and a field of the sheet
  software: { requires: [{ anyOf: [{ manual: usage }, { field: docs }] }] }    # one of the two
  web: { requires: [{ field: url }] }
  kit: { requires: [{ repoFile: NOTICE.txt }] }                                # the organisation's own nature
```
