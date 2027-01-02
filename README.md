<!-- zurp-readme-header:begin — paste this block once, never again: the poster and the badges update themselves at each build of the site — do not edit it -->
<div align="center">

<a href="https://zurp-embedded.github.io/zurp-o-matic/"><img src="9_Assets/zurp-o-matic.webp" alt="zUrp Embedded product poster" width="420"></a>

![status](https://img.shields.io/endpoint?url=https%3A%2F%2Fzurp-embedded.github.io%2Fbrand%2Fstatus%2Fzurp-o-matic.json)
![software licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/software.svg)
![hardware licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/hardware.svg)

</div>

<!-- zurp-readme-header:end -->

# zurp-o-matic

**Catalog generator for a GitHub organisation**

**English** · [Français](README.fr.md)

| | |
|---|---|
| Function | Reads the YAML sheets of an organisation's repositories, produces a catalog |
| Outputs | Astro collection, JSON snapshot, report, README kit |
| Version | [Latest release](https://github.com/zUrp-Embedded/zUrp-O-matic/releases/latest) |
| Download | `zurp-o-matic-<tag>.zip` and `zurp-o-matic-<tag>.zip.sha256`, attached to the [latest release](https://github.com/zUrp-Embedded/zUrp-O-matic/releases/latest) |
| Licence | [GPL-3.0-or-later](LICENSE) |
| Installation | [Installing zurp-o-matic](zurp-o-matic/INSTALL.md) |
| Use | [Using zurp-o-matic](zurp-o-matic/USAGE.md) |
| Reference | [Setup guide](zurp-o-matic/setup/README.md) |
| Changes of each version | [Changelog](zurp-o-matic/CHANGELOG.md) |
| Project page | https://zurp-embedded.github.io/zurp-o-matic/ |
| Developed with | [LCARS-fleet](https://github.com/zUrp-Embedded/LCARS-fleet) |

## Operation

At each deployment of the site, the engine reads the organisation's public repositories: the YAML sheet
of each project, its images, its manual and its releases. It validates the sheets, gives the catalog to
the Astro site, and writes the organisation README and the blocks of the projects' READMEs.

It does not write in the projects' repositories and does not generate the pages of the site, except a
default page 404 when the site has none. It also holds a firmware install tool for the site, optional
([guide, § 4.1](zurp-o-matic/setup/README.md#41-the-install-tool-optional)).

It runs on Node 24 or later, as ES modules.

```
 public repos                        zurp-o-matic/
┌───────────────┐   ┌─────────┐   ┌────────────┐   ┌───────────┐
│ 9_Assets/     │   │ source  │   │  reading   │   │ snapshot  ├──► Astro collection
│   zurp.yml    ├──►│ GitHub  ├──►│ validation ├──►│ .zurp-    ├──► report
│   manual/     │   │ or sim. │   │  natures   │   │  catalog/ │
│ releases      │   └─────────┘   └─────▲──────┘   └─────┬─────┘
└───────────────┘                       │                │
                                 zurp-o-matic.yml        ▼
                                                   ┌───────────┐
                           dist/ of the site ─────►│ README kit├──► <org>/.github
                                                   │ checks    │
                                                   └───────────┘
```

## Demonstration

Two example sites, each of a fictional organisation and set up by an agent.

### Lyondon Finest Metro Service

Set up on 2026-12-30.

| Item | Value |
|---|---|
| Site | [Lyondon Finest Metro Service](https://lyondon-finest-metro-service.github.io/) |
| Code of the site | [lyondon-finest-metro-service.github.io](https://github.com/Lyondon-Finest-Metro-Service/lyondon-finest-metro-service.github.io) |
| Set up by | 1 agent |
| Starting point | Public repository cloned, empty GitHub organisation |
| Help on the engine | None |
| Start, end | 12:34, 13:45 approximately |
| Duration | 1 h 11, pauses included |
| Version of the engine | Installed in `v1.0.0`, updated to `v1.0.1` during the test |
| Products online at the end | 5: 4 projects created for the test, and seedfault |
| Files of the engine modified | 0 |
| First deployment | Successful at the first attempt, 64 s |
| Limit | The agent had read part of the engine's code before the start |
| Measurement protocol | [Time to put an organisation's site online](9_Assets/MEASUREMENTS.md#time-to-put-an-organisations-site-online) |

### Mi-ombre

Set up on 2027-01-02.

| Item | Value |
|---|---|
| Site | [Mi-ombre](https://mi-ombre.github.io/) |
| Code of the site | [mi-ombre.github.io](https://github.com/Mi-ombre/mi-ombre.github.io) |
| Set up by | 1 agent |
| Duration | 49 min, waiting included |
| Version of the engine | `v1.3.0` |
| Products online at the end of the installation | 5, seedfault included |
| Files of the engine modified | 0 |
| First deployment | Successful at the first attempt, 66 s |
| Limit | The agent already knew part of the engine before the start; its first, partial reading of the guide is not counted in the duration |

## Repository contents

| Path | Contents |
|---|---|
| `zurp-o-matic/` | The engine, with its test suite and its documentation. Copied whole into each site |
| `test/` | Test suite of this repository |
| `9_Assets/` | Sheet, poster, manual and measurement protocols of zurp-o-matic |
| `scripts/`, `.gitea/` | CI |
| `.github/` | Signal to the site of zUrp Embedded; engine attached to each release |

## Development

| Prerequisite | Value |
|---|---|
| Node | Version in `.node-version` |
| npm | Version shipped with Node |
| Network | `npm ci`; `check.mjs`, to read the published README kit; `seedfault.mjs`, to download seedfault |
| `check.mjs` without network | Warning `kit comparison not run`, exit code unchanged |

```sh
npm ci
npm test                                  # suite of the repository
node --test zurp-o-matic/test/*.test.mjs  # suite of the engine
node zurp-o-matic/integrity.mjs           # manifest
node scripts/harness.mjs                  # test list of CLAUDE.md
node zurp-o-matic/member-check/check.mjs --config test/data/zurp-embedded/zurp-o-matic.yml
```

| Rule for changing `zurp-o-matic/` | Verification |
|---|---|
| No import from outside the folder, except npm packages, `node:` and `files.interpretation` | Engine suite |
| No page rendering, except the default page 404 (`not-found.mjs`) | Engine suite |
| No manual language named in the code | Engine suite |
| No organisation name in the code, except two addresses: the engine's page (`ENGINE_PAGE`) and the repository of seedfault (`SEEDFAULT_REPO`). None in the documentation, except the address of the engine's repository | Repository suite, in part: engine tests, kit templates, documentation, changelog, `deploy.yml`, seedfault, page 404 |
| A change that a site or a member sees has its row in the changelog, in both languages, under the next version | Review |
| `zurp-o-matic/LICENSE` identical to `LICENSE` | Repository suite |
| After each change: `node zurp-o-matic/integrity.mjs --write` | CI |

| CI | Value |
|---|---|
| Workflow | `.gitea/workflows/ci.yml` |
| Trigger | Each pull request, every day on `main`, on demand |
| Pull request without the suites | Limited to `README*`, `*.md` at the root or `docs/**`, without `CLAUDE.md` |
| Commit already green | Suites not replayed |

## Release of the engine

1. Read the section of the version in the [changelog](zurp-o-matic/CHANGELOG.md), in both languages: changes, actions to take in the site.
2. Publish the release on GitHub, with the version as its tag: the workflow below attaches the zip of the engine and its checksum, and adds the links to the documentation at the head of its notes.

Update of a site: [setup guide, § 10](zurp-o-matic/setup/README.md#10-updating-the-engine).

| Release workflow | Value |
|---|---|
| Workflow | `.github/workflows/release-engine.yml` |
| Trigger | Release published on GitHub, or on demand for the tag of a release |
| `zurp-o-matic-<tag>.zip` | The `zurp-o-matic/` folder of the tag, nothing else |
| `zurp-o-matic-<tag>.zip.sha256` | SHA-256 checksum of the zip |
| Check before attaching | `integrity.mjs` on the unpacked zip. On a difference, failure, nothing attached |
| Changelog | Section of the tag in `CHANGELOG.md` and `CHANGELOG.fr.md`. Without it, failure, nothing attached |
| Files already attached | Replaced |
| Notes of the release | Links to the installation, the update and the changelog of the version, in English and in French, added at their head. The rest is kept. Links already there: notes unchanged |
| Tag or release absent | Failure, nothing created |

## Documentation

| Document | Contents |
|---|---|
| [Installing zurp-o-matic](zurp-o-matic/INSTALL.md) | Requirements, steps of the installation |
| [Using zurp-o-matic](zurp-o-matic/USAGE.md) | Catalog updates, report, addition of a project |
| [Instructions for an agent](zurp-o-matic/FOR-AGENTS.md) | Installation by an agent on behalf of a human: plan, division of roles, tokens |
| [Setup guide](zurp-o-matic/setup/README.md) | Reference: each step in detail, configuration, commands, limits, errors |
| [Changelog](zurp-o-matic/CHANGELOG.md) | Changes of each version, actions to take in a site |
| [Project page](https://zurp-embedded.github.io/zurp-o-matic/) | Presentation, installation, use |
| [`deploy.yml`](zurp-o-matic/setup/deploy.yml) | Reference workflow |

---

<!-- zurp-readme-footer:begin — paste this block once, at the end of the README, never again: the plate and the signature update themselves at each build of the site — do not edit it -->
<p align="center"><a href="https://zurp-embedded.github.io/"><img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded corporate logotype" width="400"></a></p>

<p align="center"><img src="https://zurp-embedded.github.io/brand/signature.png" alt="zUrp Embedded signature" width="400"></p>

<p align="center"><a href="https://zurp-embedded.github.io/">Website</a> · <a href="https://github.com/zUrp-Embedded">GitHub organisation</a></p>
<!-- zurp-readme-footer:end -->
