---
date: 2026-12-02
last-revision: 2026-12-07
status: active — how zurp-o-matic runs for an organisation, and how it makes its README kit; its Usage tab on the site of zUrp Embedded
referenced-by: 9_Assets/zurp.yml (the sheet whose manual this is), overview.en.md, setup.en.md
---

## The everyday cycle

Once [set up](setup.en.md), nobody runs zurp-o-matic by hand:

1. **A project changes**: it publishes, unpublishes or deletes a release, or pushes to `main` a file
   the site reads. Its signal workflow tells the site's repository. The site also deploys at a push
   to its own `main`, by hand, and once a day, which catches up a signal that was lost.
2. **The build reads GitHub**: every public repository of the organisation, its sheet, its poster,
   its manual, its latest release. It writes down what it read as the snapshot of the catalog.
3. **It compares** that snapshot with the previous deployment's, and **reports**.
4. **It publishes**, once the publication gate has checked that the catalog was read on GitHub: the
   site to Pages, then the README kit, the snapshot and the report to `<org>/.github` — a commit
   only when something changed.

## Reading the report

The report is in the build log, in the job summary on GitHub Actions, and in
`zurp-o-matic/report.md` of `<org>/.github`. Every problem names the repository and the place —
release, file or field —, with the reason. Each is also an annotation of the run; GitHub shows 10
per step, and the last one points to the published report, which holds them all.

What leaves a project or a part of it out, what is only said, and what the strict mode
(`strict: true`) fails on: § 5 of the
[setup guide](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md).
Without it, by default, the site publishes what it finds.

## Making the organisation's README kit

The kit is what the deployment writes to `<org>/.github`: the organisation README, the guide of the
members, the header and footer blocks of the projects' READMEs, the signal workflow, the CI step of
the check, the example of a sheet and the skeleton of a README.

- **The engine's templates.** Each file of the kit is a Mustache template, in
  [`zurp-o-matic/readme-kit/`](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic/readme-kit).
  An organisation that gives none gets a complete kit, in English.
- **Replacing them, one by one.** A template of the same name, in the folder that
  `files.readmeKitTemplates` names, replaces the engine's, and only that one; a `kit.yml` there gives
  short texts to all of them. A kit in another language is the templates translated, in that folder.
- **What a template receives** is listed in its front matter: the organisation, the site, the
  products by section, the natures and what each requires, and so on.
- **What the deployment checks.** It stops before publishing anything when a template names a value
  its view does not have, or when a URL of the site the kit cites is not a file of the built site.

The keys of the kit are in § 3 and § 11 of the guide.

## A project joins the catalog

What a project does is in the guide of the members, `readme-kit/README.md` of `<org>/.github`, which
the kit writes from the configuration. In short, each file copied once: its sheet, from the kit's
example; its README, from the skeleton, with the header and footer blocks pasted as they are; its
signal workflow, to `.github/workflows/zurp-site.yml`; and the line of the check in its CI, which
from then on says, at each run, what the site's build will make of the project.
