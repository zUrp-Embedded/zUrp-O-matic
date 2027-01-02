---
date: 2027-01-02
last-revision: 2027-01-02
status: active — the steps of the installation of the engine in a GitHub organisation
derived-from: zurp-o-matic/INSTALL.md, by node scripts/manual.mjs --write — not edited by hand
referenced-by: 9_Assets/zurp.yml
---

An agent that installs the engine on behalf of a human first reads its [instructions](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/FOR-AGENTS.md).

Each § is a section of the [setup guide](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md), which gives the details of the step and its
commands.

## Requirements

| Requirement | Value |
|---|---|
| Organisation | On GitHub, projects in public repositories |
| Site | Astro, in a repository of the organisation. Simplest case: `<org>.github.io` |
| Node | Minimum version: [§ 2, « npm dependencies »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#npm-dependencies) |

## Installation

1. Create the public repository of the site, `<org>.github.io` in the usual case, and clone it. The site is committed there without being pushed before step 15 ([§ 2, « Creating the site's repository »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#creating-the-sites-repository)).
2. Download the [latest release](https://github.com/zUrp-Embedded/zUrp-O-matic/releases/latest) of the engine, check its checksum, and unpack the folder `zurp-o-matic/` at the root of the site ([§ 2, « Taking the engine »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#taking-the-engine)).
3. Declare the npm dependencies of the engine in the site's `package.json` ([§ 2, « Installing the engine »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#installing-the-engine)).
4. Write the version of Node in `.node-version`, at the root of the site ([§ 2, « The version of Node »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#the-version-of-node-node-version)).
5. Write the configuration, `zurp-o-matic.yml`, at the root of the site ([§ 3](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#3-the-configuration-of-the-organisation), keys in [§ 11](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#11-reference-every-key-of-the-configuration)).
6. Wire the engine into Astro ([§ 4](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#4-wiring-the-engine-into-the-astro-site)), and copy the two pages of the site ([§ 4, « The home page »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#the-home-page-srcpagesindexastro), [§ 4, « The page of a project »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#the-page-of-a-project-srcpagesslugastro)).
7. Build the site offline with `ZURP_CATALOG=simulator` ([§ 5](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#5-the-offline-build-the-publication-gate-the-strict-mode)).
8. Copy `zurp-o-matic/setup/deploy.yml`, from the folder installed, to `.github/workflows/deploy.yml` ([§ 6](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#6-the-deployment-workflow)).
9. Enable GitHub Pages ([§ 7.1](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#71-pages)).
10. Create the public repository `<org>/.github` ([§ 7.2](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#72-the-repository-of-the-organisation-readme-orggithub-public)).
11. Create the secret `README_SYNC_TOKEN`, a token that pushes to `<org>/.github` ([§ 7.3](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#73-readme_sync_token--the-deployment-pushes-to-orggithub)).
12. Create the secret `ZURP_SITE_DISPATCH`, a token that signals the site ([§ 7.4](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#74-zurp_site_dispatch--the-members-signal-the-site)).
13. Note the expiration dates of the two tokens ([§ 7.5](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#75-expiration-and-renewal)).
14. Create the repository of the homologation project, seedfault ([§ 8.1](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#81-before-it-seedfault-a-member-to-prove-the-installation)).
15. Push the site to `main`: this first push starts the first deployment ([§ 8.2](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#82-the-deployment)).
16. Check the result ([§ 8.2](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#82-the-deployment), [§ 8.3](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#83-the-installation-proven-and-seedfault-removed)), then finish the site with its check-list ([§ 8.4](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#84-the-check-list-of-a-finished-site)).
17. Send the projects to the guide of the members, `readme-kit/README.md` in `<org>/.github` ([§ 9](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#9-the-members)).

What comes next, from the deployment to the addition of a project: [Using zurp-o-matic](usage.en.md).

## Updating the engine

The steps are in [§ 10 of the guide](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#10-updating-the-engine). The changes of each version,
and what a site does to take it, are in the [changelog](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/CHANGELOG.md).
