---
date: 2026-12-02
last-revision: 2026-12-02
status: active — the installation note of zurp-o-matic for an organisation, its Setup tab on the site of zUrp Embedded
referenced-by: 9_Assets/zurp.yml (the sheet whose manual this is), overview.en.md, usage.en.md
---

## Before you start

This is the short path. Every step is told in full, with the reasons and the options, in
[the setup guide](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md),
whose sections are named below as § 1 to § 11.

You need:

- a GitHub organisation whose projects are public repositories — the engine reads only those;
- an Astro site in a repository of that organisation — the simplest is the organisation's own Pages
  site, a repository named `<org>.github.io`;
- Node 24 or later.

## Install

1. **Put the engine in the site.** Copy the folder `zurp-o-matic/` of
   [the engine's repository](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic)
   whole to the root of the site, beside `package.json`, and never edit a file of it (§ 2).
2. **Write the configuration.** `zurp-o-matic.yml`, at the root of the site: the organisation, the
   site's URL, the `.github` repository, the folders a project keeps, the sections and statuses,
   the fields of the sheet. The engine refuses a key unknown, missing or malformed, and names it
   (§ 3, every key in § 11).
3. **Declare the npm dependencies** in the site's `package.json` and its lockfile: `astro`,
   `esbuild`, `js-yaml`, `markdown-it`, `mustache` (at the exact version the guide gives) and
   `sharp`. The engine has none of its own (§ 2).
4. **Wire it into Astro**: the collection of the products in `src/content.config.ts`, the report in
   `astro.config.mjs` (§ 4). Check it offline with `ZURP_CATALOG=simulator`, which reads imitation
   repositories and is never published (§ 5).
5. **Copy the deployment workflow**,
   [`zurp-o-matic/setup/deploy.yml`](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/deploy.yml),
   to `.github/workflows/deploy.yml`. Add only your own checks of the build, at the place it names,
   your triggers, and the owner guard when the site's repository may be copied (§ 6).

## On GitHub

6. **Pages**: in the site's repository, *Settings → Pages → Source: GitHub Actions* (§ 7.1).
7. **The `<org>/.github` repository, public**, with a first commit, named in the configuration
   (`orgReadmeRepo: .github`). It must be public: GitHub shows the organisation README only from a
   public `.github`, and the CI of each project fetches its check from there without a token (§ 7.2).
8. **The two tokens**, each allowed on one repository only (§ 7.3, § 7.4):
   - `README_SYNC_TOKEN`, a secret of the site's repository: the deployment pushes the kit, the
     snapshot and the report to `<org>/.github`;
   - `ZURP_SITE_DISPATCH`, an organisation secret open to all repositories: the projects' signal
     reaches the site's repository.

   Both expire: note their dates, and renew them as § 7.5 says.

## The first deployment

9. Push the site to `main`, or run the workflow by hand. Then check (§ 8):
   - the job summary of `build` holds the report of the catalog — each project published, each one
     left out with the reason — and one line saying there is no snapshot published yet, nothing
     compared: at the first deployment that is expected, not an error;
   - the site is online at its URL;
   - `<org>/.github` holds a new commit: `profile/README.md`, `readme-kit/`,
     `zurp-o-matic/snapshot.json` and `zurp-o-matic/report.md`;
   - the organisation README shows on the organisation's page;
   - the check's configuration, `readme-kit/check/zurp-o-matic.yml` of `<org>/.github`, opens on
     `raw.githubusercontent.com` without being signed in.

   The second deployment compares itself with that snapshot; when nothing changed, it commits
   nothing to `<org>/.github`.
10. **Send the projects to their guide**, `readme-kit/README.md` of `<org>/.github`, which the kit
    writes from your configuration (§ 9; in short, in [Usage](usage.en.md)).

## Updating the engine

Replace the folder `zurp-o-matic/` whole: delete it, copy the new one in its place. Never edit or add
a file in it — the deployment checks the folder against its manifest first, and stops on any
difference, naming the file. Then compare the reference `deploy.yml` with yours, and read the
dependencies again: a new version may need another (§ 10). `zurp-o-matic.yml` stays yours; the build
names a key the new version no longer accepts, or now requires.
