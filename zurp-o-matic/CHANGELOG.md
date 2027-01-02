# Changelog of zurp-o-matic

**Date**: 2026-12-30
**Last revision**: 2027-01-02
**Status**: active — what changes in each version of the engine, and what a site does to take it
**Referenced by**: `zurp-o-matic/setup/README.md` (§ 10), `zurp-o-matic/INSTALL.md`, the `README.md` of the engine's repository, its English manual (`9_Assets/manual/`), `zurp-o-matic/CHANGELOG.fr.md` (its French version)

**English** · [Français](CHANGELOG.fr.md)

| Item | Value |
|---|---|
| Order | Most recent version first |
| Steps of every update | [Setup guide](setup/README.md#10-updating-the-engine), § 10 |
| Actions of a version | For a site that has the version before it. They are added to the steps of § 10 |
| Several versions at once | Actions of each version, from the oldest to the most recent. One build and one first deployment for all of them |
| npm dependency, configuration key, file of the README kit, snapshot contract | Unchanged when the version does not name it |

## v1.5.1

### Changes

| Element | Change |
|---|---|
| `buildStamp()` of `zurp-o-matic/build-stamp.mjs` | New key `version`: the version of the engine installed. The other keys do not change |
| Setup guide, § 4 | New example of a footer: the date and the commit of the site, then the version of the engine. Before: the commit of the site read as the version of the engine |
| Setup guide, § 4 | `url` and `sha256` of a file of `artifacts`: when they are `null` |
| Setup guide, § 5 and § 9 | Line of the check in `.github/workflows/zurp-site.yml`: no request more, 5 per member |
| Setup guide, § 5 | `bundle.mjs` also exits with code 1 on an unknown argument |
| Setup guide, § 7.1 | Pages through the API on an empty repository: what was tried, and what comes from GitHub's documentation |
| Setup guide, § 8.1 | New: behind a proxy, `seedfault.mjs` needs `NODE_USE_ENV_PROXY=1` |
| Setup guide, § 8.4 | New: the command that says whether each public repository has its social preview |

### Actions

No action required. A site that copied the former footer of § 4 may take the new one.

## v1.5.0 — 2027-01-02

### Changes

| Element | Change |
|---|---|
| Setup guide, § 4 | New: two whole pages to copy, the home page `src/pages/index.astro` and the page of a project `src/pages/[slug].astro`. With the configuration of § 3, they make a complete site |
| Setup guide, § 4 | New: the fields of a product a page can read, those of its release, its licence, its manual and its images included, each with its value when absent |
| Setup guide, § 4.4 | Its page is now that of § 4, which shows one language. The module `src/lib/manual.mjs` does not change |
| Installation, `zurp-o-matic/INSTALL.md` | The step that wires Astro leads to the two pages |
| Installation, `zurp-o-matic/INSTALL.md` | New first step: create the site's repository. Its first push comes after Pages, the two tokens and seedfault |
| Instructions for an agent, `zurp-o-matic/FOR-AGENTS.md` | New: the plan to have accepted, what the agent does and what the human does, how to present a token, the final report. In French: `zurp-o-matic/FOR-AGENTS.fr.md` |
| Licence, `zurp-o-matic/LICENSE` | New: the text of the licence of the engine, GPL-3.0-or-later, is in the folder delivered |
| Setup guide, § 2 | New: creating the site's repository. The commands that take the engine hold its address: nothing left to replace. The case of a release without files attached is removed |
| Setup guide, § 7.1 | New: configuring Pages on a repository still empty |
| Setup guide, § 7.3 and § 7.4 | Forms filled in with 365 days. Before: 90. New: the address of the form of each secret, and the removal of the scope `admin:org` of `gh` after use |
| Setup guide, § 8.3 and § 10 | Visibility of seedfault: in the settings of its repository. The `gh` command is a variant, from `gh` 2.61.0 on |
| Setup guide, § 8.4 | What the agent changes on GitHub is in the plan the human accepted |
| Releases of the engine | The notes of each release lead to the installation, the update and the changelog of its version |
| Versions before `v1.5.0` | Can no longer be downloaded. A site that has one keeps it, and is updated as before |

### Actions

No action required: the version only adds documentation and the text of the licence.

## v1.4.0 — 2027-01-02

### Changes

| Element | Change |
|---|---|
| Installation, `zurp-o-matic/INSTALL.md` | New: the requirements and the steps of the installation, on one page. Each step leads to the section of the guide that details it. In French: `zurp-o-matic/INSTALL.fr.md` |
| Use, `zurp-o-matic/USAGE.md` | New: the parts of the engine, the catalog updates, the report, the check of a project, the addition of a project. In French: `zurp-o-matic/USAGE.fr.md` |
| Setup guide | Leads to these two documents, at its head |
| Setup guide, § 5 | New: the commands of the engine and their exit codes, the requests of a build to GitHub's API, what happens when GitHub does not answer or the quota is exhausted, the limits |
| Setup guide, § 11 | New: the engine's fields in a sheet |

### Actions

No action: the version only adds documentation.

## v1.3.0 — 2027-01-02

### Changes

| Element | Change |
|---|---|
| Page 404 | New: a site without a `404.html` at the root of its built site is published with the engine's. It shows the name of the organisation and a link to the home page, in French and in English. Before: GitHub's own page |
| Site that has its own page 404, `src/pages/404.astro` or `public/404.html` | Published as it is |
| Reference workflow `zurp-o-matic/setup/deploy.yml` | New step « Page 404 (the engine's, when the site has none) », which runs `node zurp-o-matic/not-found.mjs` |
| Setup guide, § 4 | New: the page 404, and how to write the site's own |
| Setup guide, § 8.4 | Point « Page 404 »: the site's own page or the engine's. Before: `src/pages/404.astro` required |

### Actions

| Case | Action |
|---|---|
| Site without a page 404 of its own | Copy the step « Page 404 (the engine's, when the site has none) » of `zurp-o-matic/setup/deploy.yml` into the site's `.github/workflows/deploy.yml`, between the site's own checks and the README kit. Its pages do not change |

## v1.2.0 — 2027-01-02

### Changes

| Element | Change |
|---|---|
| seedfault | No longer delivered with the engine: `node zurp-o-matic/seedfault.mjs --out <folder>` downloads its latest release and writes it for the organisation. A new release of seedfault needs no new version of the engine |
| Network | The command reads `github.com`, without a token. A download that fails is one line of error, exit code 1, and nothing is written |
| Update of seedfault | `--out` also accepts the clone of the organisation's `seedfault` repository, without changes not committed: its contents become those of a new installation. Before: an absent or empty folder only |
| Field `icon` of a sheet | New, optional: image of the project in the organisation README, in place of the poster. Same rules as `poster`. It may name the same file as `poster` or `readmeImage` |
| Tables of the organisation README, engine's template `projects-table.md` | Show the icon, else the poster. The row of a project without an icon does not change |
| Image of `icon` absent or undecodable | The project is published without it. The report says `icon-left-out`, which fails the strict mode. The check of a member says it in the same words, as a warning |
| Product delivered to the site | Has `icon` in the collection `repoProducts`: a local image like `poster`, or `null`. The snapshot has `iconPath` and `iconFile`, and the original file is in `.zurp-catalog/icons/` |
| Templates `product-header.md`, `org-readme.md` and `projects-table.md` | Receive `iconPath`, the path of the icon in the member's repository, empty without one. The engine's `product-header.md` does not show it |
| Snapshot contract | 16. Before: 15 |
| Setup guide, § 5 | The three images of a sheet: where each is shown, and what the site receives of it |
| Template `guide.md` of the README kit, § 3 | The field `icon`, and what each of the three images is for |
| Language of a page, `zurp-o-matic/lang/page.mjs` | A page that comes back from the browser's memory (Back button) shows the language the reader chose last. Before: the language it was left in, until it was reloaded. The site has nothing to change |
| Setup guide, § 2 | Warning of npm on `esbuild` quoted on two lines, as npm writes it |
| Setup guide, § 8.3 | To remove seedfault: set its repository to private. Before: delete it |
| Setup guide, § 10 | New: validate an update of the engine with seedfault |

### Actions

| Case | Action |
|---|---|
| Every site | Build the site again: a snapshot of contract 15 is refused |
| First deployment | None: the report says `comparison-impossible`, because the snapshot published has the contract before. The notice is gone at the next deployment |
| `icon` declared in `sheetFields` | Remove it from `sheetFields`: the field is the engine's, and the configuration is refused with it. The sheets of the members do not change |
| Site that reads the image of `icon` itself | Take the engine's file: `icon` in the collection `repoProducts`, now a local image and no longer the text of the sheet, or `.zurp-catalog/icons/<iconFile>` for a script. The site's reading module can go, with its checks and its tests |
| Site that serves the icon at an address of its own, `brand/icons/<slug>.webp` for instance | Keep this address: only the source of the image changes. The engine does not resize it |
| Interpretation module that checks `icon` | Remove this check: the engine makes it, and the product no longer has the text of the field |
| Organisation whose templates read `icon` | Read `iconPath` in its place, `{{#iconPath}}` for `{{#icon}}`: the kit fails on `icon`, which is no longer a value of the product. The address of the image on the site does not change |
| Organisation with its own `projects-table.md`, without an icon | Add `iconPath` to it, as below. Without it, the icon never appears in the organisation README |
| Organisation with its own `guide.md` | Add the field `icon`, and what each of the three images is for. Model: `zurp-o-matic/readme-kit/guide.md`, § 1, § 2 and § 3 |
| Site that keeps a list of the files of the engine's suite | Add `zurp-o-matic/test/seedfault-release.mjs` |
| Optional: seedfault already in the organisation | Update its clone, and validate this version with it: setup guide, § 10 |

```
{{#iconPath}}<img src="{{{repo}}}/raw/HEAD/{{iconPath}}" alt="{{name}}" width="100">{{/iconPath}}
{{^iconPath}}{{#posterPath}}<img src="{{{repo}}}/raw/HEAD/{{posterPath}}" alt="{{name}}" width="100">{{/posterPath}}{{/iconPath}}
```

## v1.1.0 — 2026-12-30

### Changes

| Element | Change |
|---|---|
| Check of a member | The README kit has a complete workflow, `readme-kit/zurp-check.yml`, that a member copies as is to `.github/workflows/zurp-check.yml`. The step of CI, `readme-kit/member-check.yml`, is for a member that already has a CI |
| Line of the check in a member | Found in every `.yml` or `.yaml` file of `.github/workflows/` and `.gitea/workflows/`. Before: in `.gitea/workflows/ci.yml` only, and a member with a CI on GitHub was always reported |
| Requests to GitHub's API to compare a member with the kit, per build | 3 with the line in `.github/workflows/zurp-check.yml`, 4 in `.gitea/workflows/ci.yml`. Line elsewhere or absent: 4, plus 1 per folder listed and 1 per other workflow read. Before: 3 |
| Templates of the README kit | New template `check-workflow.md`, for `readme-kit/zurp-check.yml`. The template `guide.md` also receives `check.workflow` and `check.folders` |
| Poster not declared in a sheet | Notice `poster-undeclared`: the strict mode does not fail. `poster-left-out`, which fails it, is only for a poster declared whose file is absent or undecodable |
| Snapshot contract | 15. Before: 14 |
| Organisation README, engine's template `org-readme.md` | Shows `name`, `tagline` and `signature` of `files.readmeKitSiteTexts`, and the pitch of `files.readmeKitPitch`. Without `name`, the title stays `org`. Another text not given leaves no line |
| Tables of the organisation README, engine's template `projects-table.md` | Same width in every section. A project without a poster has no empty cell |
| Configuration key `projectSummary` | New, optional: field of `sheetFields`, of type `text`, shown under the name of each project by the engine's template `projects-table.md` |
| npm package of the engine not installed | A command of the engine names the package, says what to run, and exits with code 1. Before: Node's error and its call stack |
| Build of the site | No more warning of Vite on the import of `files.interpretation` |
| Line endings | The engine's folder has a `.gitattributes`: git keeps its bytes, with `core.autocrlf=true` too |
| seedfault | Version 1.0.2: texts and measurements rewritten. It is presented as the homologation project of the engine |
| Releases of the engine | The zip of the folder `zurp-o-matic/` and its SHA-256 checksum are attached to each release |
| Changelog | `CHANGELOG.md` and `CHANGELOG.fr.md`, in the engine's folder |
| Setup guide, § 2 | Commands that download the latest release, check its checksum and unpack it. Case of a release without files attached. Warning of npm on the install script of `esbuild` |
| Setup guide, § 4.4 | The example also places the images of a manual, and a page shows how to call it |
| Setup guide, § 6 and § 7 | Runs cancelled by a burst of signals. Address of the form of each token, already filled in. Scope `admin:org` that `gh` needs for an organisation secret |
| Setup guide, § 8.2 | What each deployment commits when nothing changed: the second still commits, the third does not. Before: the second was said to commit nothing |
| Setup guide, § 8.4 | New: check-list of a finished site, what an agent does alone and what it asks the human for |
| Template `guide.md` of the README kit, § 4 | Cases where an image of the manual is left out, and their effect |
| Texts | Setup guide, guide of the members and comments of the reference `deploy.yml` brought up to date. No step of `deploy.yml` changes |

### Actions

| Case | Action |
|---|---|
| Every site | Copy the folder with its hidden files: `.gitattributes` is new, and `integrity.mjs` fails without it |
| Every site | Build the site again: a snapshot of contract 14 is refused |
| First deployment | None: the report says `comparison-impossible`, because the snapshot published has the contract before. The notice is gone at the next deployment |
| Site that keeps a list of the files of the engine's suite | Add `zurp-o-matic/test/packages.test.mjs` |
| Organisation with its own `guide.md` | Add the workflow `readme-kit/zurp-check.yml`, the folders where the line of the check is found, the poster not declared, which is not a fault, and the cases where an image of the manual is left out. Model: `zurp-o-matic/readme-kit/guide.md`, « Starting a project », § 3, § 4, § 7 and § 8 |
| Organisation with its own `member-check.md` | Correct the place to paste the step, if the template gives only `.gitea/workflows/ci.yml` |
| Organisation with a kit in another language | Add a translated `check-workflow.md` to the folder `files.readmeKitTemplates`. Without it, that workflow is in English |
| Engine's template `org-readme.md` used, and `files.readmeKitSiteTexts` or `files.readmeKitPitch` declared | Read `profile/README.md` after the deployment: these texts now appear in it. For another choice of texts, write an `org-readme.md` of the organisation |
| Member reported without the line of the check | In its repository, copy `readme-kit/zurp-check.yml` to `.github/workflows/zurp-check.yml`. If it already has a CI, paste the step of `readme-kit/member-check.yml` in it instead |
| Optional: manuals shown without their images | Take the example of the setup guide, § 4.4 |
| Optional: site already online | Go through the check-list of the setup guide, § 8.4 |
| Optional: a text under the name of each project in the organisation README | Declare `projectSummary` in `zurp-o-matic.yml` |
| Optional: seedfault already in the organisation | Write it again in an empty folder, `node zurp-o-matic/seedfault.mjs --out <folder>`, then replace the files of its repository |

## v1.0.1 — 2026-12-30

### Changes

| Element | Change |
|---|---|
| `manualLink` | For the root of the repository, `../../` and `/./` give `path: ''`, as `/` does. Before: `'.'` |
| Template `guide.md` of the README kit | New helper `{{#tableCell}}…{{/tableCell}}`: writes a value in a cell of a table, `\|` included |
| Texts | Setup guide and guide of the members rewritten, with the same rules. The guide of the members is published at the next deployment, unless the organisation has its own `guide.md` |

### Actions

| Case | Action |
|---|---|
| Site that tests `'.'` in the `path` given by `manualLink` | Remove the test: the root is `''` |
| Optional: organisation with its own `guide.md` | Use `{{#tableCell}}` for each value written in a table |

## v1.0.0 — 2026-12-30

### Changes

| Element | Change |
|---|---|
| Field `readmeImage` of a sheet | New, optional: image of the header of the project's README, in place of the poster. The site keeps the poster. Same rules as `poster` |
| Image of `readmeImage` absent or undecodable | The header shows the poster, if there is one. The report says `readme-image-left-out`, which fails the strict mode |
| Templates `product-header.md`, `org-readme.md` and `projects-table.md` | Receive `readmeImagePath`, the path of that image, empty without one. The product delivered to the site has it too |
| Snapshot contract | 14. Before: 13 |
| npm dependency | `github-slugger`, `^2.0.0` |
| Links and headings of a manual | `manualLink` says where a link leads, with its language and its section. `manualHeadings` gives the anchor of each heading. Both in `zurp-o-matic/catalog/manual-links.mjs` |
| Text in an image | `textLine`, in `zurp-o-matic/text-line.mjs`, draws a line with the font file given, or fails: never another font. For a character the font lacks, the error has `missingCharacters` |
| Sections and statuses | Recognised whatever their case: `Released` in a sheet is `released` of the configuration, and the product has the form of the configuration. In `zurp-o-matic.yml`, each is written freely: `Test benches` |
| seedfault | Complete project delivered with the engine, to prove an installation: `node zurp-o-matic/seedfault.mjs --out <folder>` writes it for the organisation |
| Reference `deploy.yml` | The step « Setup Node » reads the version in `.node-version`, at the root of the site. Before: `node-version: 24` |
| Engine's suite | Faster. To run when the engine, Node or `package-lock.json` changes, no more at each run of the CI |
| Guide of the members | Says how to ask for a section, a tab or a field, and the four conditions to get it |
| Texts | Starting configuration of the setup guide: the four tabs of the manual of seedfault |

### Actions

| Case | Action |
|---|---|
| Every site | Declare `github-slugger`, `^2.0.0`, in `dependencies` of `package.json`, then run `npm install` |
| `readmeImage` declared in `sheetFields` | Remove it from `sheetFields`: the field is the engine's, and the configuration is refused with it |
| Organisation with its own `product-header.md` | Add `readmeImagePath` to it, as below. Without it, the image of `readmeImage` never appears. The header of a project without `readmeImage` does not change: nothing to paste again |
| Organisation with its own `guide.md` | Add the field `readmeImage`, and its rule: paste the header again when the field is added, changed or removed. Model: `zurp-o-matic/readme-kit/guide.md`, § 3 and § 6 |
| Step « Setup Node » of the reference copied in the site's `deploy.yml` | Create `.node-version` at the root of the site, with the exact version of Node. Without it, the deployment stops |
| Site that keeps a list of the files of the engine's suite | Add `manual-links.test.mjs`, `seedfault.test.mjs` and `text-line.test.mjs`, in `zurp-o-matic/test/` |
| Every site | Build the site again: a snapshot of contract 13 is refused |
| First deployment | None: the report says `comparison-impossible`, because the snapshot published has the contract before. The notice is gone at the next deployment |
| Optional: site that reads the links or makes the anchors of the manuals itself | Use `manualLink` and `manualHeadings` (setup guide, § 4.4). An anchor that was not GitHub's changes |
| Optional: site that draws a text in an image | Use `textLine` (setup guide, § 4.3). For a text written by a member, keep the `catch` of the example: without it, a character the font lacks stops the whole site |
| Optional: engine's suite run at each run of the site's CI | Run it only when the engine, Node or `package-lock.json` changes. Keep `integrity.mjs` at each deployment (setup guide, § 5) |

In `product-header.md`:

```
{{#readmeImagePath}}
<a href="{{{siteUrl}}}/"><img src="{{readmeImagePath}}" alt="Preview" width="800"></a>
{{/readmeImagePath}}
{{^readmeImagePath}}
… the poster, as the template shows it today …
{{/readmeImagePath}}
```

## v1.0.0-beta.1 — 2026-12-10

### Changes

| Element | Change |
|---|---|
| Engine | First version published |

### Actions

No action: no version comes before it.
