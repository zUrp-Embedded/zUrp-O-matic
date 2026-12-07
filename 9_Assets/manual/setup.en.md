---
date: 2026-12-02
last-revision: 2026-12-07
status: active — the installation note of zurp-o-matic for an organisation, its Setup tab on the site of zUrp Embedded
referenced-by: 9_Assets/zurp.yml (the sheet whose manual this is), overview.en.md, usage.en.md
---

## Before you start

This is the path, in a few steps. Each is told in full, with the reasons and the options, in
[the setup guide](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md),
at the section named (§).

You need a GitHub organisation whose projects are public repositories, an Astro site in a repository
of that organisation — the simplest is `<org>.github.io` —, and Node 24 or later.

## The path

1. **The engine in the site**: copy the folder
   [`zurp-o-matic/`](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic) whole to
   the root of the site, never editing a file of it, and declare its npm dependencies in the site's
   `package.json` (§ 2).
2. **The configuration**, `zurp-o-matic.yml` at the root of the site: everything that is the
   organisation's own (§ 3; every key in § 11).
3. **The wiring into Astro**, checked offline with `ZURP_CATALOG=simulator` (§ 4, § 5).
4. **The deployment**: copy
   [`deploy.yml`](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/deploy.yml)
   to `.github/workflows/deploy.yml` (§ 6).
5. **On GitHub**: Pages, the public `<org>/.github` repository, and the two tokens,
   `README_SYNC_TOKEN` and `ZURP_SITE_DISPATCH`, which expire (§ 7).
6. **The first deployment**, and what to check in it (§ 8).
7. **The projects**: send them to their guide, which the kit writes in `<org>/.github` (§ 9; see also
   [Usage](usage.en.md)).

## Updating the engine

Replace the folder `zurp-o-matic/` whole, never a file: the deployment checks it against its
manifest and stops on a difference. Then compare your `deploy.yml` with the reference one (§ 10).
