---
date: 2026-12-05
last-revision: 2026-12-05
status: active — comment zurp-o-matic tourne pour une organisation, et comment il fait son kit README ; son onglet Usage sur le site de zUrp Embedded, en français
referenced-by: 9_Assets/zurp.yml (la fiche dont c'est le manuel), overview.fr.md, setup.fr.md
---

## Le cycle de tous les jours

Une fois [mis en place](setup.fr.md), personne ne lance zurp-o-matic à la main. Un déploiement du site
se déroule ainsi :

1. **Un projet change.** Il publie, dépublie ou supprime une release, ou pousse sur `main` une
   modification d'un fichier du projet que lit le site : ses assets, un fichier de sa racine que lit
   l'organisation, sa licence, son README, son workflow de signal ou sa CI. Son workflow de signal
   envoie l'événement `zurp-catalog` au dépôt du site.
   Le site se déploie aussi à un push sur son propre `main`, quand on le lance à la main, et une fois
   par jour — la reconstruction quotidienne rattrape un signal perdu.
2. **Le build lit GitHub** : chaque dépôt public de l'organisation, sa fiche, son affiche, son
   manuel, sa dernière release et les fichiers attachés à une release que déclare l'organisation. Ce
   qu'il a lu est consigné dans le snapshot du catalogue.
3. **Il compare** ce catalogue au snapshot qu'a publié le déploiement précédent.
4. **Il fait son rapport**, à la fin du build : dans le journal, dans le résumé du job sur GitHub
   Actions, et dans le fichier du rapport.
5. **Il publie**, une fois que la porte de publication a vérifié que le catalogue a été lu sur
   GitHub : le site sur Pages, puis le kit README, le snapshot et le rapport dans le dépôt `.github`
   de l'organisation — un nouveau commit seulement quand quelque chose a changé.

## Ce que dit le rapport

Chaque problème nomme le dépôt, et la release, le fichier ou le champ où il se trouve, avec la raison.
Chacun est aussi une annotation d'avertissement de l'exécution ; GitHub en montre 10 par étape, donc
au-delà, la dernière compte les autres et renvoie au rapport publié, qui les porte toutes.

- **Écarté** : un projet dont la fiche n'a pas son nom, sa section ou son statut, ou en porte un qui
  n'est pas un texte, n'est pas publié ; un champ mal formé est écarté de son projet, qui est publié ;
  un champ que l'organisation attend et que la fiche n'écrit pas est dit manquant, le projet publié
  sans lui ; un projet sans affiche, ou dont l'affiche est invalide, est publié sans ; une release
  dont la date ne peut pas être lue est ignorée ; un fichier ou une image d'un manuel qui ne peut pas
  être publié est écarté ; l'interprétation propre à l'organisation peut écarter une partie d'un
  projet. Le reste du catalogue est publié.
- **La fiche, publiée quand même** : un champ que personne n'a déclaré, ignoré ; une section ou un
  statut hors de la liste de l'organisation, publié tel qu'écrit.
- **La comparaison avec le dernier déploiement** : un projet qui était publié et qui a disparu, une
  dernière release plus ancienne que celle publiée avant, ou disparue ; un snapshot publié qui ne peut
  pas être lu. Au premier déploiement, il n'y a rien à comparer, et le rapport le dit en une ligne.
- **Les natures** : une fiche qui déclare mal ses natures (une nature inconnue, une listée deux fois,
  `custom` sans son libellé), et chaque exigence d'une nature qui n'est pas remplie — marquée à part
  quand le projet est au statut que l'organisation appelle publié. Le contrôle dans la CI du projet
  dit chacune en avertissement, et le projet est publié quand même.
- **Les projets face au kit** : un README sans son bloc d'en-tête ou de pied de page, ou avec l'un
  d'eux retouché, un workflow de signal absent ou différent, une CI sans la ligne du contrôle.

**Le mode strict** (`strict: true` dans `zurp-o-matic.yml`) fait échouer le build, et ne publie rien,
sur tout ce que ce build a écarté : un projet, un champ d'une fiche mal formé, un champ que
l'organisation attend et que la fiche n'écrit pas, une affiche absente ou invalide, une release dont
la date ne peut pas être lue, une partie d'un manuel, une partie que l'interprétation écarte — et sur
une section ou un statut hors de la liste de l'organisation. Tout le reste — un champ ignoré, la
comparaison, les natures, les projets face au kit, les notes de l'interprétation — est seulement
rapporté, strict ou non. Avec `strict: false`, la valeur par défaut, le site publie ce qu'il trouve.

## Faire le kit README de l'organisation

Le kit, c'est tout ce que le déploiement écrit dans `<org>/.github` : le README de l'organisation, le
guide des membres, le bloc d'en-tête du README de chaque projet et le bloc de pied de page de tous, le
workflow de signal, l'étape de CI du contrôle, l'exemple de fiche et le squelette d'un README.

**Les gabarits du moteur.** Chaque fichier du kit est un gabarit Mustache sans logique, dans
[`zurp-o-matic/readme-kit/`](https://github.com/zUrp-Embedded/zUrp-O-matic/tree/main/zurp-o-matic/readme-kit) :
`org-readme.md` (avec son partiel `projects-table.md`), `guide.md`, `product-header.md`,
`product-footer.md`, `signal-workflow.md`, `member-check.md`, `member-sheet.md` et
`member-readme.md`. Une organisation qui n'en donne aucun reçoit un kit complet.

**Les remplacer, un par un.** Nommez un dossier du site dans la configuration,
`files.readmeKitTemplates`, et écrivez-y un gabarit du même nom que l'un de ceux du moteur : il
remplace celui-là, et celui-là seul — les autres restent ceux du moteur. Un `kit.yml` dans ce dossier
donne de courts textes à tous les gabarits. Trois autres fichiers du site, chacun facultatif,
nourrissent le kit : les textes du site (`files.readmeKitSiteTexts`), les titres des sections
(`files.readmeKitSections`) et l'accroche du README de l'organisation (`files.readmeKitPitch`).

**Ce que reçoit chaque gabarit.** Le front matter de chaque gabarit du moteur liste sa vue :
l'organisation, l'URL du site, les produits par section avec chaque champ de leur fiche, les chemins
que tient un projet, la ligne du contrôle, et ainsi de suite. Chaque vue porte aussi **les natures**
qu'une fiche peut déclarer, chacune avec les exigences que l'organisation déclare pour elle (les
natures du moteur n'exigent rien) — et, pour chacune, l'exigence dite en une phrase, prête à montrer —,
ainsi que le statut que l'organisation appelle publié, auquel une exigence non remplie est marquée à
part (un avertissement du contrôle quand même). Un guide montre ce qu'exige chaque nature à partir de
ces données, jamais à la main. Dans un gabarit, `{{x}}` est échappé en HTML et `{{{x}}}` est inséré
tel quel ; deux aides dessinent un badge shields.io et encodent un texte pour une URL. Le workflow de
signal et l'étape de CI utilisent les délimiteurs `<% %>`, pour que le `${{ }}` de GitHub reste tel
qu'écrit.

**La langue.** Le moteur n'en impose aucune : ses gabarits sont en anglais, et un kit dans une autre
langue, ce sont les gabarits à traduire, remplacés dans le dossier de l'organisation — il n'y a pas
d'autre mécanisme. Les deux organisations qui font tourner zurp-o-matic écrivent leur guide des
membres en français, donnent à leur README d'organisation, à son tableau et aux blocs d'en-tête et de
pied de page une mise en page qui leur est propre, et gardent le workflow de signal, l'étape de CI,
l'exemple de fiche et le squelette de README du moteur.

**Ce que vérifie le déploiement.** Le kit s'arrête, n'écrit rien et nomme chaque valeur, gabarit par
gabarit, quand un gabarit nomme une valeur que sa vue n'a pas — Mustache l'aurait montrée vide. Une
valeur légitimement vide est dans la vue comme une valeur vide, et passe. Ensuite, chaque URL du site
que cite le kit doit être un fichier du site construit (`kit-urls`), sinon le déploiement s'arrête
avant que rien ne soit publié ; une URL qui porte un paramètre à remplir comme `<slug>` est un
exemple, et elle est laissée de côté.

## Un projet entre au catalogue

Ce que fait un projet est dans le guide des membres, `readme-kit/README.md` de `<org>/.github`, écrit
par le kit à partir de la configuration de l'organisation. En bref, chaque fichier copié une fois :

- **sa fiche**, à partir de l'exemple que publie le kit (`readme-kit/<assets>/<sheet>.example`),
  remplie : chaque champ dit ce qu'il doit être — un nom, une section ou un statut laissé vide écarte
  le projet tant qu'il n'est pas rempli, un autre champ obligatoire laissé vide est dit tant qu'il ne
  l'est pas ; son affiche à côté s'il en a une, et un manuel s'il en veut un ;
- **son README**, à partir du squelette que publie le kit (`readme-kit/member-readme.md`), avec le
  bloc d'en-tête du projet et le bloc de pied de page collés tels quels ;
- **son workflow de signal**, copié tel quel en `.github/workflows/zurp-site.yml` ;
- **la ligne du contrôle**, l'étape de `readme-kit/member-check.yml` collée dans sa CI : dès lors,
  chaque exécution de sa CI dit ce que le build du site fera du projet, avant qu'il soit publié.
