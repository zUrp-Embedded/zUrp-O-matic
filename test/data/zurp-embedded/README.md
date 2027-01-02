# zUrp Embedded's rules, kept frozen

**Date**: 2026-12-10
**Last revision**: 2027-01-02
**Status**: active — test data, frozen
**Referenced by**: `test/member-sheet.test.mjs`, `test/member-check.test.mjs`, `test/setup-deploy.test.mjs`, `README.md`, `CLAUDE.md`

This repository is a member of zUrp Embedded: its sheet, `9_Assets/zurp.yml`, is read by that
organisation's site. The files of this folder are what the root suite needs of that site to read the
sheet as it reads it, offline:

| File | What it is | Taken from the site's tree, at its path |
|---|---|---|
| `zurp-o-matic.yml` | the organisation's configuration | `zurp-o-matic.yml` |
| `lib/sheet-data.mjs` | its judge of the three data of the « Bureau of Measures » | `src/lib/sheet-data.mjs` |
| `lib/manual.mjs` | its rules of a manual | `src/lib/manual.mjs` |
| `lib/content.mjs` | what `lib/manual.mjs` imports of the site | `src/lib/content.mjs` |

They are the files of the copy of zUrp Embedded's site this repository carried until commit
`5c51922` (in its `sites/` folder), byte for byte, but two lines: the import of
`zurp-o-matic/catalog/languages.mjs` in `lib/sheet-data.mjs`, which reaches this repository's engine
from here, and the first line of `lib/content.mjs`, a comment, which says what the module reads and no
longer where it came from. Their comments still speak of the site they come from (`content/`, the folder of the engine
beside the configuration, `src/lib/interpretation.mjs`…): those paths are the site's, not this
repository's. The `files` of the configuration name files of the site that are not here: the root
suite reads none of them, and the check of a member sets the interpretation aside.

**They are frozen, and are never resynchronised with the site.** The site's rules change in the site's
own repository; these will drift from them, and that is intended. Do not « update » them: they are
what the root suite checks the sheet against, offline. The living check is the step « Check of
zUrp-Embedded » of the CI (`.gitea/workflows/ci.yml`): it fetches the check of a member and the
configuration that zUrp Embedded publishes, and reads this repository as the site's build reads it.
