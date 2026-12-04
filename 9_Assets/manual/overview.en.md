---
date: 2026-12-02
last-revision: 2026-12-04
status: active — the user documentation of zurp-o-matic, its Overview tab on the site of zUrp Embedded
referenced-by: 9_Assets/zurp.yml (the sheet whose manual this is), setup.en.md, usage.en.md
---

## What it is

zurp-o-matic builds the catalog of a GitHub organisation from what each project declares in its own
repository, for the organisation's Astro site and its READMEs.

Each project of the organisation keeps a short sheet in its own repository. At each deployment of the
site, zurp-o-matic reads every public repository of the organisation on GitHub, checks the sheets,
and hands the catalog to the site, which renders it. From the same catalog it writes the organisation
README, shown on the organisation's page on GitHub, and the blocks each project pastes in its own
README.

## What it is for, and for whom

For an organisation that wants a catalog site and READMEs that stay true, without a list kept by
hand. Nobody edits the catalog: a project joins it by holding a sheet, changes it by changing its
sheet or publishing a release, and leaves it by removing its sheet. The site and the READMEs follow
at the next deployment.

It is installed once per organisation, in the repository of its site, as a folder copied whole
(`zurp-o-matic/`) and one configuration file, `zurp-o-matic.yml`, which holds everything that is the
organisation's: its name, its site, the folders a project keeps, its sections and statuses, the
fields of its sheet. The engine knows no organisation of its own.

## How it works

- **The sheet and the assets folder.** A project of the organisation is a public repository that
  holds the sheet: a YAML file in a folder of assets, both named by the organisation (zUrp Embedded
  uses `9_Assets/zurp.yml`). Beside it, optionally, a poster and a manual — Markdown files, one per
  topic and per language. The fields of a sheet are the engine's, plus those the organisation
  declares. Only what leaves nothing to publish leaves the project out of the catalog — a name, a
  section or a status missing or that is not a text —, and the report says why. The rest is
  published and said: a field nobody declared is ignored, a field ill-formed is left out, a field
  the organisation expects and the sheet does not write is said missing, a project without a
  poster — none named, or one absent, out of the assets folder, of another format or that does not
  decode — is published without one, and a section or a status out of the organisation's list is
  published as written, never replaced: the site shows it as it chooses.
- **Languages.** A field the organisation declares is written once, or once per language: a mapping
  of language tags to its value (`tagline:` then `en: …` and `fr: …` under it), each of the
  field's type — the tags of the manual's files. The engine knows no language: it delivers every
  language as written, and a field written once without one. The site's page shows each reader the
  language their browser asks for, or the one they chose with its button, when the page has it —
  else a language the content has —, and the organisation README writes every language. A field in
  one language only is no fault; a mapping whose key is not a language tag, or whose value is not of
  the field's type, leaves the field out, said like any field ill-formed. The engine's own fields
  (the name, the section, the status, the natures…) are written once.
- **The natures.** A sheet says what the project is, in `kinds`: `hardware`, `firmware`,
  `software`, `web`, or `custom` with a label of its own. The engine requires nothing of any
  nature: what each one requires is the organisation's to declare, in its configuration and in the
  names of its own manual — a piece of software, for instance, its documentation, as a manual file
  or a link. The organisation can also add natures of its own. A requirement that names a manual
  file the site shows no tab of is said by the build, which goes on.
- **The check upstream, in the project's own CI.** Each project pastes one line in its CI. At each
  run, it fetches the organisation's check and configuration and reads the repository with the
  engine's own code. It fails on what would keep the project out of the catalog, and on that
  alone. What it finds otherwise is a warning: a field the build ignores, leaves out or finds
  missing, a section or a status out of the organisation's list, a poster missing, unreadable or whose extension is not its format,
  natures declared wrong
  (unknown, listed twice, `custom` without its label or a label without `custom`), no nature
  declared, a requirement of its natures not met at any status, a part of the manual the build
  would leave out, a gap with the README kit. All of it before anything is published.
- **The signal.** A small workflow, copied as is into each project, tells the site's repository when
  a release is published, unpublished or deleted, or when a file the site reads of the project
  changes on `main` — its assets, a file of its root the organisation reads, its licence, its
  README, the workflow itself or its CI. The site rebuilds itself; a daily rebuild catches up a
  signal that was lost.
- **The build reads GitHub.** The site's build reads the organisation on GitHub: each sheet, poster
  and manual, the latest release, and the files attached to a release that the organisation
  declares.
- **The snapshot.** What the build read is written down as a snapshot of the catalog. Each
  deployment publishes it in the organisation's `.github` repository; the next build compares itself
  with it, and says what disappeared or went back. Only a catalog read on GitHub is ever published:
  a catalog built offline, from imitation repositories, is refused at the gate.
- **The report.** Each build ends with a report: every project published, every one left out with
  the reason, every part of a project not published, the comparison with the last deployment. It is
  in the build log, in the job summary on GitHub Actions, and published beside the snapshot.
- **The README kit.** From the same catalog, the deployment writes the organisation README, the
  guide of the members, the header and footer blocks of each project's README, the signal workflow,
  the line of the check, an example of a sheet and the skeleton of a README. They are pushed to the
  organisation's `.github` repository, and committed only when something changed.

## What it does not do

It renders nothing. The pages, their layout and their words are the site's: zurp-o-matic hands over
the catalog — the manual of a project as written, the files of a release by name — and the site
decides what to show and how. It never writes in a project's repository either: it reads, and it
says what is out of step.

## Two organisations run it

- **zUrp Astronomics** — <https://zurp-astronomics.github.io> — DIY astronomy hardware out of the
  workshop.
- **zUrp Embedded** — <https://zurp-embedded.github.io> — the in-house building blocks, libraries
  and tools, of which zurp-o-matic is one: this page is its catalog entry.

Each has its own site, its own configuration and its own wording of the kit, on the same engine.

The measurement on this page — documentation kept up to date, 100 % against 0.2 % for a lazy human —
is a joke of the Bureau of Measures, the theme of zUrp Embedded's site, which compares a product
with a reference.

Going further: [Setup](setup.en.md) for an organisation that adopts it, [Usage](usage.en.md) for its
everyday life and its README kit. The source is
[zUrp-Embedded/zUrp-O-matic](https://github.com/zUrp-Embedded/zUrp-O-matic) on GitHub.
