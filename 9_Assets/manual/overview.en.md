---
date: 2026-12-02
last-revision: 2027-01-02
status: active — the presentation of zurp-o-matic, its Overview tab on the site of zUrp Embedded
referenced-by: 9_Assets/zurp.yml (the sheet whose manual this is)
---

## What it is for

A GitHub organisation that has several projects has to present them on its site, in its README and in the README of each project. Written by hand, these presentations end up no longer saying the same thing.

With zurp-o-matic, each project describes itself once, in its own repository. The site and the READMEs take up that description.

## How it works

1. Each project has a sheet in its repository: its name, its status, its description.
2. At each deployment of the site, zurp-o-matic reads the public repositories and checks the sheets.
3. The site and the organisation README are updated.

## Who it is for

A GitHub organisation with public repositories and an Astro site. The look of the site remains its own.

**Examples:** [Lyondon Finest Metro Service](https://lyondon-finest-metro-service.github.io/) and [Mi-ombre](https://mi-ombre.github.io/), two fictional organisations, each set up by an agent in an hour.

**Install:** the tab [« Setup »](setup.en.md).
