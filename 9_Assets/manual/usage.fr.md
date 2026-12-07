---
date: 2026-12-05
last-revision: 2026-12-07
status: active — comment zurp-o-matic tourne pour une organisation, et comment il fait son kit README ; son onglet Usage sur le site de zUrp Embedded, en français
referenced-by: 9_Assets/zurp.yml (la fiche dont c'est le manuel), overview.fr.md, setup.fr.md
---

## Le cycle de tous les jours

Une fois [mis en place](setup.fr.md), personne ne lance zurp-o-matic à la main :

1. **Un projet change** : il publie, dépublie ou supprime une release, ou pousse sur `main` un fichier
   que lit le site. Son workflow de signal prévient le dépôt du site. Le site se déploie aussi à un
   push sur son propre `main`, à la main, et une fois par jour, ce qui rattrape un signal perdu.
2. **Le build lit GitHub** : chaque dépôt public de l'organisation, sa fiche, son affiche, son manuel,
   sa dernière release. Il consigne ce qu'il a lu dans le snapshot du catalogue.
3. **Il compare** ce snapshot à celui du déploiement précédent, et **fait son rapport**.
4. **Il publie**, une fois que la porte de publication a vérifié que le catalogue a été lu sur
   GitHub : le site sur Pages, puis le kit README, le snapshot et le rapport dans `<org>/.github` —
   un commit seulement quand quelque chose a changé.

## Lire le rapport

Le rapport est dans le journal du build, dans le résumé du job sur GitHub Actions, et dans
`zurp-o-matic/report.md` de `<org>/.github`. Chaque problème nomme le dépôt et l'endroit — release,
fichier ou champ —, avec la raison. Chacun est aussi une annotation de l'exécution ; GitHub en montre
10 par étape, et la dernière renvoie au rapport publié, qui les porte toutes.

Ce qui écarte un projet ou une partie de lui, ce qui est seulement dit, et ce que le mode strict
(`strict: true`) fait échouer : le § 5 du
[guide de mise en place](https://github.com/zUrp-Embedded/zUrp-O-matic/blob/main/zurp-o-matic/setup/README.fr.md).
Sans lui, par défaut, le site publie ce qu'il trouve.

## Faire le kit README de l'organisation

Le kit, c'est ce que le déploiement écrit dans `<org>/.github` : le README de l'organisation, le guide
des membres, les blocs d'en-tête et de pied de page du README des projets, le workflow de signal,
l'étape de CI du contrôle, l'exemple de fiche et le squelette d'un README.

- **Les gabarits du moteur.** Chaque fichier du kit est un gabarit Mustache, dans
  [`zurp-o-matic/readme-kit/`](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic/readme-kit).
  Une organisation qui n'en donne aucun reçoit un kit complet, en anglais.
- **Les remplacer, un par un.** Un gabarit du même nom, dans le dossier que nomme
  `files.readmeKitTemplates`, remplace celui du moteur, et lui seul ; un `kit.yml` y donne de courts
  textes à tous. Un kit dans une autre langue, ce sont les gabarits traduits, dans ce dossier.
- **Ce que reçoit un gabarit** est listé dans son front matter : l'organisation, le site, les produits
  par section, les natures et ce que chacune exige, et ainsi de suite.
- **Ce que vérifie le déploiement.** Il s'arrête avant de rien publier quand un gabarit nomme une
  valeur que sa vue n'a pas, ou quand une URL du site que cite le kit n'est pas un fichier du site
  construit.

Les clés du kit sont aux § 3 et § 11 du guide.

## Un projet entre au catalogue

Ce que fait un projet est dans le guide des membres, `readme-kit/README.md` de `<org>/.github`, que
le kit écrit à partir de la configuration. En bref, chaque fichier copié une fois : sa fiche, à partir
de l'exemple du kit ; son README, à partir du squelette, avec les blocs d'en-tête et de pied de page
collés tels quels ; son workflow de signal, en `.github/workflows/zurp-site.yml` ; et la ligne du
contrôle dans sa CI, qui dit dès lors, à chaque exécution, ce que le build du site fera du projet.
