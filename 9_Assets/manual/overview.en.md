---
date: 2026-12-02
last-revision: 2026-12-07
status: active — the user documentation of zurp-o-matic, its Overview tab on the site of zUrp Embedded
referenced-by: 9_Assets/zurp.yml (the sheet whose manual this is)
---

## What it is

zurp-o-matic builds the catalog of a GitHub organisation from what each project declares in its own
repository, for the organisation's Astro site and its READMEs. Nobody keeps the catalog: a project
joins it by putting down its sheet, changes it by changing the sheet or publishing a release, and
leaves it by removing the sheet. The site and the READMEs follow at the next deployment.

## How it works

- **The sheet.** Each project keeps a short YAML sheet in its repository and, if it wants, a poster
  and a manual. Its fields, its sections, its statuses and what each nature of project requires are
  those the organisation declares in its configuration, `zurp-o-matic.yml`.
- **The build reads GitHub.** At each deployment, the engine reads every public repository of the
  organisation, checks the sheets and hands the catalog to the site, which renders it. Its report
  says what is published, what is left out and why, and what changed since the previous deployment.
- **The check upstream.** One line in each project's CI reads its repository with the engine's code,
  before anything is published: it fails on what would keep the project out, and warns of the rest.
- **The signal.** A small workflow, copied into each project, tells the site when the project changes.
- **The README kit.** From the same catalog, the deployment writes the organisation README, the guide
  of its members and the blocks each project pastes in its own README.

What leaves a project out, what is only a warning and what the strict mode changes are in the
organisation's guide of the members, and in the setup guide (see [Setup](setup.en.md)).

## What it does not do

It renders nothing: the pages, their layout and their words are the site's. It never writes in a
project's repository: it reads, and says what is out of step.

## Two organisations run it

- **zUrp Astronomics** — <https://zurp-astronomics.github.io> — DIY astronomy hardware.
- **zUrp Embedded** — <https://zurp-embedded.github.io> — the in-house building blocks, zurp-o-matic among them.

The measurement on this page, documentation kept up to date at 100 % against 0.2 % for a lazy human,
is a joke of the Bureau of Measures, the theme of zUrp Embedded's site.

[Setup](setup.en.md) to install it, [Usage](usage.en.md) to use it. The source:
[zUrp-Embedded/zUrp-O-matic](https://github.com/zUrp-Embedded/zUrp-O-matic).
