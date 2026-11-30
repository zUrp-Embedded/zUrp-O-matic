# content/ — les textes et les ressources du site

**Date** : 2026-10-06
**Dernière révision** : 2026-11-30
**Statut** : actif — tout texte destiné au lecteur vit ici ; le code (`src/`, `scripts/`) ne fait que le placer
**Référencé par** : `src/lib/content.mjs`, `src/lib/status-badge.mjs`, `src/lib/license-stamp.mjs`, `src/lib/license-badge.mjs`, `src/lib/signature-image.mjs`, `src/lib/placeholder-posters.mjs`, `zurp-o-matic/readme-kit.mjs`, `CLAUDE.md`

Une structure fixe d'un côté (`src/`, `scripts/`), les ressources de l'autre : ce dossier. Pour
changer un mot du site ou du README de l'organisation, on édite un fichier d'ici, jamais du code. Le
changement part au déploiement suivant (push sur `main`).

## Ce qui est où

| Fichier | Ce qu'il porte | Où ça sort |
|---|---|---|
| `site.yml` | le nom, l'accroche, l'affiliation (« a subsidiary of… », écrite une fois : la signature la reprend), la signature, l'organisation GitHub, les textes de la coque de chaque page (`shell` : le titre de l'en-tête, « Bureau of Measures », entre la plaque et la devise, et la devise, une ligne de la liste par ligne de l'en-tête plein de l'accueil ; la ligne du pied de page — `home` sur l'accueil, `product` sur une page produit, suivie du lien `orgLink` vers l'organisation —, et `owner`), les titres, libellés et textes alternatifs des pages ; les mots de la page d'un produit (`product` : le cartouche, le bloc INSTALL, les onglets de classeur et « Full file », le bordereau de mesure, les titres et références des sections, les colonnes du tableau des mesures, la phrase des conditions, le tampon « MEASURED » sur des mesures et le tampon « SPECIMEN » sur des données de test (`measurements.specimen`), la ligne des données de test de la fiche de mesure, les quatre états du dossier) ; le vocabulaire des onglets du manuel d'un produit (`product.manual.tabs` : pour chaque onglet son identifiant, son titre et ce qu'il porte, dans l'ordre du § 7 du guide) | tout le site ; nom, accroche et signature aussi dans le README de l'org, le nom aussi sur les cartes d'aperçu ; la signature et le sous-titre (`header.subtitle`) aussi sur l'image de signature du pied de page des README produit (`/brand/signature.png`) |
| `catalog.yml` | les sections (ordre, titres), les libellés de statut (et la couleur de leur badge README), les textes du badge de statut (`statusBadge`) | accueil, pages produit, README de l'org et JSON de statut des badges (`/brand/status/<slug>.json`, rendu par shields.io dans l'en-tête de chaque README produit) |
| `licences.yml` | le vocabulaire des deux licences d'un produit : le texte des tampons « Software · … » et « Hardware · … », le libellé générique d'une licence non reconnue, le libellé et la couleur des badges de licence, la table des titres de licences matérielles (titre officiel → libellé court, nom complet) | pages produit (tampons), en-tête de README de chaque produit (badges `/brand/badges/<slug>/software.svg` et `hardware.svg`) |
| `placeholders.yml` | les textes des affiches provisoires, les « plans d'ingénieur ratés » : le slogan, le bandeau, le tampon, les libellés du cartouche ; pour chaque dessin (par `id`, le nom de son fichier, qui ne change jamais), son titre, son cartouche, ses notes et ses cotes et légendes (`dims`, par clé : le dessin les place, une clé manquante ou en trop fait échouer le build) | les affiches `/brand/placeholders/<id>.webp`, que le § 2 du guide du kit liste |
| `home/pitch.md` | le pitch, sur une ligne | accueil (sous l'en-tête), README de l'org (« Hi here ») |
| `readme-kit/org-readme.md` | le gabarit du README de l'organisation | `zUrp-Embedded/.github` → `profile/README.md` |
| `readme-kit/projects-table.md` | le tableau d'une liste de projets de ce README | idem |
| `readme-kit/product-header.md` | le gabarit de l'en-tête de README d'un produit, collé une fois : que des URL (affiche, badge de statut, badges de licence logicielle et matérielle), aucun texte de la fiche | `…/.github` → `readme-kit/repos/<slug>.md` |
| `readme-kit/product-footer.md` | le gabarit du pied de page des README produit, le même pour tous, collé une fois à la fin à la place de la signature écrite à la main : la plaque (le logo) et la signature (images servies par le site), les liens vers le site et l'org | `…/.github` → `readme-kit/footer.md` |
| `readme-kit/guide.md` | le gabarit du mode d'emploi du kit (en français), dont les normes des dépôts produit : README (§ 2), arborescence (§ 5), publication d'un logiciel (§ 6), manuel d'un produit (§ 7) | `…/.github` → `readme-kit/README.md` |
| `readme-kit/kit.yml` | les textes courts partagés par ces gabarits (dont `header` : marqueurs, commentaire et textes alternatifs de l'en-tête produit ; `footer` : ceux du pied de page, et les libellés de ses liens) | idem |

**Les licences des produits ne sont pas ici**, seulement leur vocabulaire (`licences.yml`). Un
produit a deux licences, chacune déclarée par un fichier à la racine de son dépôt :

- la licence **logicielle**, le fichier `LICENSE`, telle que GitHub la détecte : le tampon porte son
  identifiant SPDX (« Software · GPL-3.0 »), ou le libellé générique (`software.unrecognised`) quand
  GitHub ne la reconnaît pas ;
- la licence **matérielle**, le fichier `LICENSE-HARDWARE`, reconnue à sa première ligne non vide
  dans la table `hardware.titles` (casse et espaces ignorés) : le tampon porte son libellé court
  (« Hardware · OCL v1.1 »), ou le libellé générique (`hardware.unrecognised`) pour un titre absent
  de la table.

Un fichier absent (ou vide) : rien pour cette licence, ni tampon ni badge — jamais une erreur. Le
site n'invente ni ne corrige aucune licence : il affiche ce que le dépôt déclare, à l'endroit où il
le déclare. Le README de l'organisation n'en affiche aucune. Pour changer la licence d'un produit,
on change le fichier de son dépôt ; pour qu'une licence matérielle de plus soit nommée, on ajoute son
titre officiel à `hardware.titles`.

## Les formats

- **YAML** (`.yml`) pour les données courtes. Un texte long s'écrit en bloc replié (`>-`) : les
  retours à la ligne y deviennent des espaces.
- **Markdown** (`.md`) pour la prose et les gabarits. Chaque fichier commence par un en-tête entre
  deux lignes `---` (date, statut, où il sert) : il ne fait jamais partie du texte. Dans la prose du
  site, un paragraphe se termine par une ligne vide ; `[texte](url "titre")` fait un lien ;
  `&nbsp;` est une espace insécable, gardée telle quelle.
- **Marqueurs** `{{…}}` (Mustache, sans logique) : le code les remplit, l'humain les place.
  `{{x}}` insère une valeur échappée pour le HTML (dans une balise : `alt="{{name}}"`), `{{{x}}}` la
  valeur telle quelle (dans du Markdown). `{{#liste}}…{{/liste}}` se répète pour chaque élément (et
  s'affiche si la valeur existe), `{{^x}}…{{/x}}` s'affiche quand `x` est absent ou vide.
  `{{> projects}}` insère `readme-kit/projects-table.md`. Dans les gabarits du kit,
  `{{#badge}}libellé|message|couleur{{/badge}}` écrit un badge shields.io. Ce que chaque gabarit
  reçoit est listé dans son en-tête (`Marqueurs`).

## L'accueil

Sous l'en-tête, l'accueil place deux textes d'ici : l'accroche (`home/pitch.md`, en vermillon, à
gauche), puis le Catalogue, dans un **bloc** — une carte de papier coiffée d'un bandeau brun en
vague, qui porte le titre du bloc. Ce titre est `home.catalogTitle` de `site.yml` ; dans le bloc,
une étagère par section de `catalog.yml`, titrée par son `title`, avec les tuiles de ses produits
(l'affiche, le nom et la phrase de la fiche). Un bloc peut porter à droite de son bandeau une
référence courte (« LIBCOADD / SECT. 1 ») : l'accueil n'en a pas.

Le bandeau et la carte ne sont pas des textes : ce sont deux textures de la matière choisie par
l'humain, `bandeau` et `papier-carte`, rangées à l'octet près dans `src/assets/matiere/` avec celles
de la coque (`src/components/v2/Block.astro` les pose). Elles ne s'éditent pas ici : on les change
dans l'atelier (`design/matiere/p0/`), et leur empreinte avec. Le code les sert à
`/texture/<id>.webp` ; les tuiles qui se répètent (papier crème, brun rouille, papier-carte) y sont
encodées quasi sans perte (WebP qualité 100), pour que leur grain reste visible et qu'aucune couture
ne se voie à leur raccord — `scripts/check-dist.mjs` le mesure à chaque build.

## Les produits : dans leur dépôt, pas ici

Aucun produit n'est décrit dans ce dossier. Chaque produit a son dépôt dans l'organisation, qui porte
sa fiche `9_Assets/zurp.yml` et son affiche : le site les lit au build, avec ses releases et ses
licences (le moteur, `zurp-o-matic/catalog/`), et publie ce qu'il y découvre — aucune liste de produits n'est tenue à
la main. Le lien « Full file » de la page d'un produit est son dépôt. Pour changer le texte d'un produit, on change
sa fiche, dans son dépôt.

## La page d'un produit

La page d'un produit (`/<slug>/`) est celle du template « Bureau of Measures », dans la matière de
la maquette « Bureau chaleureux » : elle montre la fiche du produit telle que le catalogue la porte,
et rien d'autre. En haut, le cartouche (STATUS : le libellé du statut de `catalog.yml` ; REVISION :
le tag de la dernière release, ou `noRelease` ; CLASS : la catégorie), le nom, la phrase, les
licences, le bloc INSTALL (la commande d'installation de la fiche) et les onglets de classeur ; à
côté, la fiche de mesure (`slip`), pour la première mesure de la fiche, recomposée des pièces du
panneau perforé de l'humain. Puis les sections « Measurements » et « File status », chacune dans un
bloc dont le bandeau dit son numéro, `section.separator` et son titre (« 1 / Measurements »), et sa
référence (`section.reference`), numérotées dans l'ordre de celles qui existent. Sur de vraies
mesures, la section « Measurements » porte le tampon `measurements.stamp` (MEASURED) et sa ligne
`stampLine` ; sur des données de test (`illustrative: true` dans la fiche), elle porte à la place le
tampon `measurements.specimen` (SPECIMEN), le mot seul, et la fiche de mesure dit
`measurements.illustrative` (« ILLUSTRATIVE DATA — NOT A MEASUREMENT ») en toutes lettres ; aucun
bandeau d'avertissement au-dessus du tableau. Chaque partie n'existe que si sa donnée existe : une fiche sans
mesures n'a ni bordereau, ni section « Measurements », ni onglets « Measurements » et
« Conditions ». Tous les mots de la page sont ici (`site.yml`, `product`) ; les marqueurs de chaque
texte sont dits dans les commentaires du fichier : `{{product}}` est le nom du produit, `{{factor}}`
l'écart à la référence (arrondi à une décimale, celui du catalogue), `{{value}}` et `{{unit}}` une
valeur et son unité, `{{name}}` le nom de celui qui gagne. Les données (les mesures, leurs
conditions, l'état du dossier, la commande) sont celles de la fiche, dans le dépôt du produit (la
norme : § 5 de `readme-kit/guide.md`).

## Les logiciels : dans les releases des produits, pas ici

Un produit publie son logiciel dans une release de son dépôt (la norme : § 6 de
`readme-kit/guide.md`) : pour un ESP, un `manifest.json` d'ESP Web Tools et ses images ; pour un
STM32, un `.hex` ; pour un Raspberry Pi, un `.img.xz` ; et un banc web à côté. Le site les lit et
sert les fichiers d'ESP Web Tools et le banc à leurs adresses (`<slug>/firmware/…`,
`<slug>/bench/…`), mais la page du produit ne les montre plus : son bloc INSTALL est la commande de
la fiche. Aucun mot de ces publications n'est donc ici.

## Les manuels : dans les dépôts des produits, pas ici

Le manuel d'un produit est écrit par son projet, dans son dépôt : `9_Assets/manual/`, un fichier
Markdown par onglet et par langue (la norme : § 7 de `readme-kit/guide.md`). Le site le lit et sert
ses images (`<slug>/manual/…`), mais la page du produit ne le montre plus. Ici vit le
**vocabulaire des onglets** (`site.yml`, `product.manual.tabs`), le même pour tous les produits et
sa seule source : pour chaque onglet, son identifiant (le nom de son fichier), son titre et une
ligne en français qui dit ce qu'il porte (la table du § 7 du guide, qui est en français), et, sur un
seul onglet au plus, `replacesAbout: true`. Un `.md` de `9_Assets/manual/` hors du vocabulaire est
signalé au build et n'est pas publié ; une entrée mal formée de la liste fait échouer le build.
