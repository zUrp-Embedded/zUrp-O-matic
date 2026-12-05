---
date: 2026-12-05
last-revision: 2026-12-05
status: active — la documentation d'utilisation de zurp-o-matic, son onglet Overview sur le site de zUrp Embedded, en français
referenced-by: 9_Assets/zurp.yml (la fiche dont c'est le manuel), setup.fr.md, usage.fr.md
---

## Ce que c'est

zurp-o-matic tire le catalogue d'une organisation GitHub de ce que chaque projet déclare dans son
propre dépôt, pour le site Astro de l'organisation et ses README.

Chaque projet de l'organisation tient une courte fiche dans son propre dépôt. À chaque déploiement du
site, zurp-o-matic lit chaque dépôt public de l'organisation sur GitHub, vérifie les fiches, et remet
le catalogue au site, qui le rend. Du même catalogue, il écrit le README de l'organisation, affiché sur
la page de l'organisation sur GitHub, et les blocs que chaque projet colle dans son propre README.

## À quoi il sert, et pour qui

Pour une organisation qui veut un site catalogue et des README qui restent justes, sans liste tenue à
la main. Personne ne modifie le catalogue : un projet y entre en tenant une fiche, le change en
changeant sa fiche ou en publiant une release, et en sort en retirant sa fiche. Le site et les README
suivent au déploiement suivant.

Il s'installe une fois par organisation, dans le dépôt de son site, sous la forme d'un dossier copié
en entier (`zurp-o-matic/`) et d'un fichier de configuration, `zurp-o-matic.yml`, qui porte tout ce
qui est propre à l'organisation : son nom, son site, les dossiers que tient un projet, ses sections et
ses statuts, les champs de sa fiche. Le moteur ne connaît aucune organisation qui lui soit propre.

## Comment il fonctionne

- **La fiche et le dossier des assets.** Un projet de l'organisation est un dépôt public qui porte la
  fiche : un fichier YAML dans un dossier d'assets, tous deux nommés par l'organisation (zUrp Embedded
  utilise `9_Assets/zurp.yml`). À côté, en option, une affiche et un manuel — des fichiers Markdown, un
  par sujet et par langue. Les champs d'une fiche sont ceux du moteur, plus ceux que l'organisation
  déclare. Seul ce qui ne laisse rien à publier écarte le projet du catalogue — un nom, une section ou
  un statut absent, ou qui n'est pas un texte —, et le rapport dit pourquoi. Le reste est publié, et
  dit : un champ que personne n'a déclaré est ignoré, un champ mal formé est écarté, un champ que
  l'organisation attend et que la fiche n'écrit pas est dit manquant, un projet sans affiche — aucune
  nommée, ou une absente, hors du dossier des assets, d'un autre format ou qui ne se décode pas — est
  publié sans, et une section ou un statut hors de la liste de l'organisation est publié tel qu'écrit,
  jamais remplacé : le site le montre comme il l'entend.
- **Les langues.** Un champ que l'organisation déclare s'écrit une fois, ou une fois par langue : une
  table d'étiquettes de langue vers sa valeur (`tagline:` puis `en: …` et `fr: …` dessous), chacune du
  type du champ — les étiquettes des fichiers du manuel. Le moteur ne connaît aucune langue : il livre
  chaque langue telle qu'écrite, et un champ écrit une fois sans langue. La page du site montre à
  chaque lecteur la langue que son navigateur demande, ou celle qu'il a choisie avec son bouton, quand
  la page l'a — sinon une langue que porte le contenu —, et le README de l'organisation écrit toutes
  les langues. Un champ dans une seule langue n'est pas une faute ; une table dont une clé n'est pas
  une étiquette de langue, ou dont une valeur n'est pas du type du champ, écarte le champ, dit comme
  tout champ mal formé. Les champs propres au moteur (le nom, la section, le statut, les natures…)
  s'écrivent une fois.
- **Les natures.** Une fiche dit ce qu'est le projet, dans `kinds` : `hardware`, `firmware`,
  `software`, `web`, ou `custom` avec un libellé qui lui est propre. Le moteur n'exige rien d'aucune
  nature : ce que chacune exige, c'est à l'organisation de le déclarer, dans sa configuration et dans
  les noms de son propre manuel — un logiciel, par exemple, sa documentation, en fichier du manuel ou
  en lien. L'organisation peut aussi ajouter ses propres natures. Une exigence qui nomme un fichier du
  manuel dont le site ne montre aucun onglet est dite par le build, qui continue.
- **Le contrôle en amont, dans la CI du projet.** Chaque projet colle une ligne dans sa CI. À chaque
  exécution, elle récupère le contrôle et la configuration de l'organisation, et lit le dépôt avec le
  code même du moteur. Elle échoue sur ce qui écarterait le projet du catalogue, et sur cela seul. Ce
  qu'elle trouve d'autre est un avertissement : un champ que le build ignore, écarte ou trouve
  manquant, une section ou un statut hors de la liste de l'organisation, une affiche absente,
  illisible ou dont l'extension n'est pas son format, des natures mal déclarées (inconnues, listées
  deux fois, `custom` sans son libellé ou un libellé sans `custom`), aucune nature déclarée, une
  exigence de ses natures non remplie à quelque statut que ce soit, une partie du manuel que le build
  écarterait, un écart au kit README. Tout cela avant que rien ne soit publié.
- **Le signal.** Un petit workflow, copié tel quel dans chaque projet, prévient le dépôt du site
  quand une release est publiée, dépubliée ou supprimée, ou quand un fichier du projet que lit le site
  change sur `main` — ses assets, un fichier de sa racine que lit l'organisation, sa licence, son
  README, le workflow lui-même ou sa CI. Le site se reconstruit ; une reconstruction quotidienne
  rattrape un signal perdu.
- **Le build lit GitHub.** Le build du site lit l'organisation sur GitHub : chaque fiche, affiche et
  manuel, la dernière release, et les fichiers attachés à une release que déclare l'organisation.
- **Le snapshot.** Ce que le build a lu est consigné dans un snapshot du catalogue. Chaque déploiement
  le publie dans le dépôt `.github` de l'organisation ; le build suivant se compare à lui, et dit ce
  qui a disparu ou reculé. Seul un catalogue lu sur GitHub est jamais publié : un catalogue construit
  hors ligne, à partir de dépôts d'imitation, est refusé à la porte.
- **Le rapport.** Chaque build se termine par un rapport : chaque projet publié, chaque projet écarté
  avec la raison, chaque partie d'un projet non publiée, la comparaison avec le dernier déploiement.
  Il est dans le journal du build, dans le résumé du job sur GitHub Actions, et publié à côté du
  snapshot.
- **Le kit README.** Du même catalogue, le déploiement écrit le README de l'organisation, le guide
  des membres, les blocs d'en-tête et de pied de page du README de chaque projet, le workflow de
  signal, la ligne du contrôle, un exemple de fiche et le squelette d'un README. Ils sont poussés dans
  le dépôt `.github` de l'organisation, et commités seulement quand quelque chose a changé.

## Ce qu'il ne fait pas

Il ne rend rien. Les pages, leur mise en page et leurs mots sont ceux du site : zurp-o-matic remet le
catalogue — le manuel d'un projet tel qu'écrit, les fichiers d'une release par leur nom — et le site
décide de ce qu'il montre, et comment. Il n'écrit jamais non plus dans le dépôt d'un projet : il lit,
et il dit ce qui n'est pas en phase.

## Deux organisations le font tourner

- **zUrp Astronomics** — <https://zurp-astronomics.github.io> — du matériel d'astronomie fait maison,
  sorti de l'atelier.
- **zUrp Embedded** — <https://zurp-embedded.github.io> — les briques maison, bibliothèques et outils,
  dont zurp-o-matic fait partie : cette page est sa fiche au catalogue.

Chacune a son propre site, sa propre configuration et sa propre formulation du kit, sur le même
moteur.

La mesure de cette page — une documentation tenue à jour, 100 % contre 0,2 % pour un humain
paresseux — est une plaisanterie du Bureau des mesures, le thème du site de zUrp Embedded, qui compare
un produit à une référence.

Pour aller plus loin : [Setup](setup.fr.md) pour une organisation qui l'adopte, [Usage](usage.fr.md)
pour sa vie quotidienne et son kit README. La source est
[zUrp-Embedded/zUrp-O-matic](https://github.com/zUrp-Embedded/zUrp-O-matic) sur GitHub.
