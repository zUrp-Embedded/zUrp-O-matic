---
date: 2027-01-02
last-revision: 2027-01-02
status: active — what the engine does once installed, and how to add a project
derived-from: zurp-o-matic/USAGE.md, by node scripts/manual.mjs --write — not edited by hand
referenced-by: 9_Assets/zurp.yml
---

This document follows the [installation](setup.en.md). Each § is a section of the
[setup guide](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md), the reference, which calls a project of the organisation a « member ».

## Parts

| Part | Function |
|---|---|
| Sheet | Declares a project: name, section, status, fields of the organisation |
| Configuration | Declares the fields, the sections, the statuses and the requirements of each nature of project |
| Build | Reads the repositories, validates the sheets, gives the catalog to the site |
| Report | Lists the projects published, the problems and the differences from the previous deployment |
| Check in the project's CI | Reads the project with the engine's code at each CI run, before publication |
| Signal workflow | Tells the site that the project changed |
| README kit | Organisation README, guide of the members, blocks for the projects' READMEs |

## Catalog updates

| Change in the project's repository | Result at the next deployment |
|---|---|
| Sheet added | Project added to the catalog |
| Sheet changed | Entry updated |
| Release published | Entry updated |
| Sheet removed | Project removed from the catalog |

After the installation, no command is run by hand: the project's signal workflow starts the deployment.
It runs at a push to `main` of a file the site reads, and at a release published, unpublished or
deleted. The other triggers: [§ 6, « Triggers »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#triggers).

## Report

All the problems are in the build log, in the job summary on GitHub Actions, and in
`zurp-o-matic/report.md` of `<org>/.github`. GitHub limits the number of annotations of the run
([§ 9, « Members out of step with the kit »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#members-out-of-step-with-the-kit)).

| Item | What the report says of it |
|---|---|
| Project published | Repository, manual, release files |
| Problem | Repository, place (release, file or field), reason |
| Difference from the previous deployment | Projects gone, releases gone or older |
| Difference from the README kit | Blocks or signal workflow absent or modified, line of the check found in no workflow |

## Check in the project's CI

| Case | Result |
|---|---|
| Problem that keeps the project out of the catalog | Failure |
| Any other problem | Warning |

The problems that keep a project out:
[§ 5, « What leaves a member out »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#what-leaves-a-member-out).

## Adding a project

The files and the blocks to copy are in `readme-kit/` of `<org>/.github`
([§ 1](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#files-written-in-acme-toolsgithub)).

1. Copy the example of a sheet to the project's repository.
2. Fill in the sheet.
3. Copy the skeleton of a README to `README.md`.
4. Copy the signal workflow to `.github/workflows/zurp-site.yml`.
5. Copy the workflow of the check to `.github/workflows/zurp-check.yml`. If the project already has a CI, paste the CI step of the check in it instead.
6. Paste the footer block at the end of the README.
7. After the first publication of the project, paste its header block at the top of the README.

Each file and each block is copied once. Only the header block is pasted again, in the case
[§ 9](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#contents-of-the-guide) gives.

## Where to find the rest

| Subject | Document |
|---|---|
| Deployment steps | [§ 6, « Jobs »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#jobs) |
| Strict mode | [§ 5, « The strict mode »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#the-strict-mode) |
| Files of the README kit | [§ 1, « Files written »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#files-written-in-acme-toolsgithub) |
| Templates of the README kit, and its language | [§ 3, « The templates of the README kit »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#the-templates-of-the-readme-kit) |
| Values each template (Mustache) receives | Front matter of each template, in [`zurp-o-matic/readme-kit/`](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic/readme-kit) |
| URLs of the site the README kit cites | [§ 4, « Reading the catalog »](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#reading-the-catalog). A URL absent from the built site stops the deployment, nothing is published |
| Configuration keys | [§ 11](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#11-reference-every-key-of-the-configuration) |
| Updating the engine | [§ 10](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.md#10-updating-the-engine) |
| Rules for a project | Guide of the members, `readme-kit/README.md` in `<org>/.github` |
