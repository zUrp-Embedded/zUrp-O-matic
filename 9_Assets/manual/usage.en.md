---
date: 2026-12-02
last-revision: 2026-12-03
status: active — how zurp-o-matic runs for an organisation, and how it makes its README kit; its Usage tab on the site of zUrp Embedded
referenced-by: 9_Assets/zurp.yml (the sheet whose manual this is), overview.en.md, setup.en.md
---

## The everyday cycle

Once [set up](setup.en.md), nobody runs zurp-o-matic by hand. A deployment of the site goes like
this:

1. **A project changes.** It publishes, unpublishes or deletes a release, or pushes to `main` a
   change of a file the site reads of it: its assets, a file of its root the organisation reads, its
   licence, its README, its signal workflow or its CI. Its signal workflow sends the event
   `zurp-catalog` to the site's repository.
   The site also deploys at a push to its own `main`, when run by hand, and once a day — the daily
   rebuild catches up a signal that was lost.
2. **The build reads GitHub**: every public repository of the organisation, its sheet, its poster,
   its manual, its latest release and the files attached to a release that the organisation
   declares. What it read is written down as the snapshot of the catalog.
3. **It compares** that catalog with the snapshot the previous deployment published.
4. **It reports**, at the end of the build: in the log, in the job summary on GitHub Actions, and in
   the report file.
5. **It publishes**, once the publication gate has checked that the catalog was read on GitHub: the
   site to Pages, then the README kit, the snapshot and the report to the organisation's `.github`
   repository — a new commit only when something changed.

## What the report says

Every problem names the repository, and the release, file or field it is in, with the reason. Each
is also a warning annotation of the run; GitHub shows 10 per step, so past that the last one counts
the others and points to the published report, which holds them all.

- **Left out**: a project whose sheet misses its name, its section or its status, or holds one that
  is not a text, is not published; a field ill-formed is left out of its project, which is
  published; a field the organisation expects and the sheet does not write is said missing, the
  project published without it; a project
  without a poster, or whose poster is invalid, is published without one; a release whose date cannot be read is ignored; a file or an image of a manual that cannot be published is left out;
  the organisation's own interpretation may leave out a part of a project. The rest of the catalog
  is published.
- **The sheet, published all the same**: a field nobody declared, ignored; a section or a status out
  of the organisation's list, published as written.
- **The comparison with the last deployment**: a project that was published and is gone, a latest
  release older than the one published before, or gone; a published snapshot that cannot be read.
  At the first deployment there is nothing to compare, and the report says so in one line.
- **The natures**: a sheet that declares its natures wrong (an unknown nature, one listed twice,
  `custom` without its label), and each requirement of a nature that is not met — marked apart when
  the project is at the status the organisation calls released. The check in the project's CI says
  each as a warning, and the project is published all the same.
- **The projects against the kit**: a README without its header or footer block, or with one
  edited, a signal workflow absent or different, a CI without the line of the check.

**The strict mode** (`strict: true` in `zurp-o-matic.yml`) fails the build, and publishes nothing,
on anything this build left out: a project, a field of a sheet that is ill-formed, a field the
organisation expects and the sheet does not write, a poster absent or invalid, a release whose date
cannot be read, a part of a manual, a part the interpretation leaves out — and on a section or a
status out of the organisation's list. Everything else — a field ignored, the comparison, the
natures, the projects against the kit, the notices of the interpretation — is only reported, strict
or not. With `strict: false`, the default, the site publishes what it finds.

## Making the organisation's README kit

The kit is everything the deployment writes to `<org>/.github`: the organisation README, the guide
of the members, the header block of each project's README and the footer block of all of them, the
signal workflow, the step of CI of the check, the example of a sheet and the skeleton of a README.

**The engine's templates.** Each file of the kit is a logic-less Mustache template, in
[`zurp-o-matic/readme-kit/`](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic/readme-kit):
`org-readme.md` (with its partial `projects-table.md`), `guide.md`, `product-header.md`,
`product-footer.md`, `signal-workflow.md`, `member-check.md`, `member-sheet.md` and
`member-readme.md`. An organisation that gives none gets a complete kit.

**Replacing them, one by one.** Name a folder of the site in the configuration,
`files.readmeKitTemplates`, and write in it a template of the same name as one of the engine's: it
replaces that one, and only that one — the others stay the engine's. A `kit.yml` in that folder
gives short texts to every template. Three more files of the site, each optional, feed the kit:
the site's texts (`files.readmeKitSiteTexts`), the titles of the sections
(`files.readmeKitSections`) and the pitch of the organisation README (`files.readmeKitPitch`).

**What each template receives.** The front matter of each engine template lists its view: the
organisation, the site's URL, the products by section with every field of their sheet, the paths a
project keeps, the line of the check, and so on. Every view also holds **the natures** a sheet may
declare, each with the requirements the organisation declares for it (the engine's natures
require nothing) — and, for each one, the requirement said in a sentence, ready to show — and the
status the organisation calls released, at which a requirement not met is marked apart (a warning
of the check all the same). A guide shows what each nature requires from these data, never by
hand. In a template, `{{x}}` is HTML-escaped and `{{{x}}}` is
inserted as is; two helpers draw a shields.io badge and URL-encode a text. The signal workflow and the step
of CI use the delimiters `<% %>`, so that GitHub's `${{ }}` stays as written.

**The language.** The engine imposes none: its templates are in English, and a kit in another
language is the templates to translate, replaced in the organisation's folder — there is no other
mechanism. Both organisations that run zurp-o-matic write their guide of the members in French,
give their organisation README, its table and the header and footer blocks a layout of their own,
and keep the engine's signal workflow, step of CI, example of a sheet and skeleton of a README.

**What the deployment checks.** The kit stops, writes nothing and names every value, by template,
when a template names a value its view does not have — Mustache would have shown it empty. A value
that is legitimately empty is in the view as an empty one, and passes. Then every URL of the site the
kit cites must be a file of the built site (`kit-urls`), or the deployment stops before anything is
published; a URL holding a placeholder such as `<slug>` is an example, and is left out.

## A project joins the catalog

What a project does is in the guide of the members, `readme-kit/README.md` of `<org>/.github`,
written by the kit from the organisation's configuration. In short, each file copied once:

- **its sheet**, from the example the kit publishes (`readme-kit/<assets>/<sheet>.example`), filled
  in: each field says what it must be — a name, a section or a status left empty keeps the project
  out until it is filled, another required field left empty is said until it is; its poster beside it if it has one, and a manual if it wants one;
- **its README**, from the skeleton the kit publishes (`readme-kit/member-readme.md`), with the
  header block of the project and the footer block pasted as they are;
- **its signal workflow**, copied as is to `.github/workflows/zurp-site.yml`;
- **the line of the check**, the step of `readme-kit/member-check.yml` pasted in its CI: from then on,
  each run of its CI says what the site's build will make of the project, before it is published.
