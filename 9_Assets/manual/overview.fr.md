---
date: 2026-12-05
last-revision: 2027-01-02
status: active — la présentation de zurp-o-matic, son onglet Overview sur le site de zUrp Embedded, en français
referenced-by: 9_Assets/zurp.yml (la fiche dont c'est le manuel)
---

## À quoi ça sert

Une organisation GitHub qui a plusieurs projets doit les présenter sur son site, dans son README et dans celui de chaque projet. Écrites à la main, ces présentations finissent par ne plus dire la même chose.

Avec zurp-o-matic, chaque projet se décrit une seule fois, dans son propre dépôt. Le site et les README reprennent cette description.

## Comment ça marche

1. Chaque projet a une fiche dans son dépôt : son nom, son statut, sa description.
2. À chaque déploiement du site, zurp-o-matic lit les dépôts publics et vérifie les fiches.
3. Le site et le README de l'organisation sont mis à jour.

## Pour qui

Une organisation GitHub avec des dépôts publics et un site Astro. L'apparence du site reste la sienne.

**Exemples :** [Lyondon Finest Metro Service](https://lyondon-finest-metro-service.github.io/) et [Mi-ombre](https://mi-ombre.github.io/), deux organisations fictives, mises en place par un agent en une heure.

**Installer :** l'onglet [« Mise en route »](setup.fr.md).
