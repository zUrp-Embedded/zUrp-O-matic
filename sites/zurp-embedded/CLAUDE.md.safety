# CLAUDE.md — zurp-embedded-site

Site vitrine statique de **zUrp Embedded** (librairies et outils de dev pour l'embarqué, low-tech,
DIY), en Astro, publié sur GitHub Pages (`https://zurp-embedded.github.io`) par
`.github/workflows/deploy.yml`. Son moteur est celui de `zurp-astro-site` (`main@dca640c`), câblé sur
l'organisation GitHub **zUrp-Embedded** ; le site est en anglais, son style est celui du template
« Bureau of Measures » retenu par l'humain.

## Stack

- Astro (Node 24, `engines` de `package.json`), ESM. Une structure fixe d'un côté (`src/`,
  `scripts/` : structure et logique), les ressources de l'autre : **`content/`**, à la racine, porte
  tout texte destiné au lecteur (YAML pour les données courtes, Markdown pour la prose et les
  gabarits, marqueurs Mustache). `content/README.md` dit ce qui est où ; `src/lib/content.mjs` le lit.
- Le catalogue est lu au build dans les dépôts produit de l'organisation zUrp-Embedded
  (`ORG` de `src/lib/catalog/source.mjs`), et seulement là
  (`9_Assets/zurp.yml`, son affiche + releases GitHub, `src/lib/catalog/`). Des fichiers attachés aux
  releases, seule compte UNE release, la plus récente qui porte un fichier installable : son
  `manifest.json` d'ESP Web Tools et les fichiers qu'il nomme sont téléchargés et servis par Pages
  (`<slug>/firmware/<id>/`, ESP Web Tools épinglé à 10.4.0 dans `package.json`) ;
  son banc web (`*_bench.html`, un seul, et seulement à côté d'une installation publiée) est
  téléchargé et servi tel quel par Pages (`<slug>/bench/<id>/`) ;
  ses `.hex` et `.img.xz` sont liés là où GitHub les sert, jamais téléchargés (norme au § 6 de
  `content/readme-kit/guide.md`). Le manuel d'un produit, `9_Assets/manual/<onglet>.{en,fr}.md` et
  les images qu'il montre (`src/lib/catalog/manual.mjs`), est lu ; les onglets possibles sont le
  vocabulaire de `content/site.yml` (`product.manual.tabs`), leur seule source, et un `.md` hors
  vocabulaire est signalé au rapport du catalogue, jamais publié ; ses images sont réencodées et
  servies par Pages (`<slug>/manual/<id>.webp`).
- Une page par produit (`src/pages/[slug]/index.astro`), celle du template « Bureau of Measures »
  dans la matière de la maquette « Bureau chaleureux » v11 : le cartouche (statut, dernière release,
  catégorie : chaque intitulé une étiquette crème sur la tuile brun rouille, Archivo 800), le nom
  (seul `h1`, Archivo 900 à 125 %), la phrase, les licences (mono, `--ink-soft`), le bloc INSTALL (la
  commande `installCommand` de la fiche, crème sur le brun rouille, l'invite en moutarde), les
  onglets de classeur (Archivo 800 en capitales, bord brun, coins de 4 px) et « Full file » (le
  dépôt), la fiche de mesure de la première mesure, les sections « Measurements » et « File status »,
  chacune dans un bloc dont le bandeau dit « n / Titre » et la référence « <PRODUIT> / SECT. n » —
  chaque partie seulement quand la fiche porte sa donnée (`src/lib/sheet-page.mjs`, ses textes sous
  `product` de `content/site.yml`). La fiche de mesure (`MeasurementSlip.astro`) est recomposée des
  pièces découpées par l'humain dans son panneau perforé : la bande perforée sur manila (la pièce du
  haut, la perforation répétée en `round` — un nombre entier de fois, jamais coupée —, la pièce du
  bas), la feuille sur `fiche-papier`, son titre sur `fiche-titre` étirée, les barres de la référence
  et du produit sur `fiche-barre-brune` et `fiche-barre-orange`, et une fiche d'ombre en papier
  bordée de `--brown-light` (`scripts/lib/check-slip.mjs`). Le tableau des mesures est dans un cadre
  `--brown-light` qui défile seul sur un écran étroit, son en-tête sur manila grainé ; les états du
  dossier sont des puces (fait : crème sur brun rouille ; en cours : encre sur orange ; pas commencé :
  bord brun tireté ; hors champ : tireté et hachures manila), leur texte à 4,5:1 au moins. Le tampon :
  MEASURED (vermillon, avec sa ligne date · commit) sur de vraies mesures ; **SPECIMEN** sur des
  données illustratives (`measurements.illustrative: true`, décision de l'humain du 2026-11-30) — le
  mot seul (`product.measurements.specimen`), à la taille et à l'inclinaison de MEASURED, en
  `--brown-light`, à la place de l'ancien bandeau moutarde de la section ; la fiche de mesure garde
  sa ligne `ILLUSTRATIVE DATA — NOT A MEASUREMENT`, et aucun MEASURED n'y paraît
  (`scripts/lib/check-page.mjs`). Elle ne montre ni l'affiche, ni le manuel, ni l'installation ESP,
  ni le banc : ils restent lus et servis à leurs routes.
- La source du catalogue est toujours nommée par `ZURP_CATALOG` : `github` (déploiement) ou
  `simulator` (`catalog-simulator/`, hors ligne — voir son `README.md`).
- Le kit README de l'organisation est généré au déploiement depuis ce même catalogue, par les
  gabarits de `content/readme-kit/` (`scripts/readme-kit.mjs`), et poussé dans
  `zUrp-Embedded/.github` ; `readme-kit/README.md` dit où il est publié.
- Le style des pages est celui du template « Bureau of Measures » : crème seulement
  (`color-scheme: light`, aucun thème sombre), palette `--cream`, `--ink`, `--brown`,
  `--brown-light`, `--orange`, `--mustard`, `--manila`, `--paper`, `--row`, `--ink-soft`,
  `--ink-softer`, `--vermilion` (les liens), polices Archivo étendue (titres, `font-stretch: 125%`),
  IBM Plex Sans (texte), IBM Plex Mono (données, étiquettes) ; des coins arrondis seulement au cadre
  de la coque, aux blocs (10 px), aux affiches des tuiles (6 px) et, sur la page produit, aux
  petits éléments de la maquette (étiquettes, bloc INSTALL, onglets, cadre du tableau, puces : 6 px
  au plus). Il est dans
  `src/layouts/V2Layout.astro` et les `<style>` des pages et composants. La coque
  de chaque page a la matière et la disposition de la maquette « Bureau chaleureux » v11 (validée
  par l'humain le 2026-11-30) : le fond de page est la tuile de papier crème sur `--cream` ; l'en-tête
  et le pied sont sur la tuile brun rouille, l'en-tête plein et le pied posés dans la page (12 px de
  crème autour), aux coins arrondis, bordés du cadre usé (`border-image` en 9 parties) — seuls coins
  arrondis de la coque. Les textures de la matière sont dans `src/assets/matiere/`, identiques à
  l'octet près à celles de l'atelier (`design/matiere/p0/`, empreintes dans `test/shell.test.mjs`),
  réencodées en WebP à leur taille et servies à `texture/<id>.webp` (`src/lib/shell-textures.mjs`) :
  celles de la coque (brun rouille, papier crème, cadre usé, usure des lettres), celles des blocs
  (`papier-carte`, la carte ; `bandeau`, le bandeau brun en vague) et les sept pièces de la fiche de
  mesure (`src/assets/matiere/fiche/`, identiques à l'octet près à `design/matiere/fiche/` de
  l'atelier, empreintes dans `test/slip.test.mjs` ; opaques, servies sans canal alpha). Les tuiles répétées (papier
  crème, brun rouille, papier-carte) sont encodées en WebP qualité 100, quasi sans perte : un
  encodage plus lisse efface le grain et laisse une couture droite à chaque raccord ;
  `scripts/check-dist.mjs` mesure chaque tuile servie (couture au plus deux fois le grain, grain au
  moins 70 % de celui de la source : `scripts/lib/check-texture.mjs`). Le contour de focus de la
  plaque sur le brun est crème (au moins 3:1 sur le pixel le plus clair de la tuile brun rouille
  servie, `scripts/lib/check-a11y.mjs`). La coque — l'en-tête brun et sa plaque zUrp
  Embedded, son titre « Bureau of Measures », sa devise, ses bandes, le pied de page — est
  `src/components/v2/SiteHeader.astro` et `Footer.astro`, ses textes la clé `shell` de
  `content/site.yml` ; `scripts/check-dist.mjs` la contrôle sur chaque page
  (`scripts/lib/check-shell.mjs`). L'en-tête a deux formes : sur l'accueil, l'en-tête plein (trois
  colonnes, empilées sous 860 px : la plaque, son `h1` ; le titre en lettres crème usées ; la devise
  sur trois lignes derrière un filet crème), puis un filet crème et les bandes orange, moutarde,
  brun clair de 10 px séparées par des filets crème de 2 px ; il est suivi d'une barre réduite fixe,
  invisible et inerte en haut de page, qui apparaît en fondu au scroll (`src/lib/shell-fade.mjs`) ;
  sur une page produit, la barre réduite seule, collée en haut. La barre réduite est carrée, pleine
  largeur : la plaque, le titre, la devise (masquée sous 640 px), puis 4 px de crème et les trois
  bandes collées de 5 px. Pendant le fondu, seuls la plaque, le titre et la devise de l'en-tête plein
  s'effacent : son fond brun ne change jamais d'opacité (le crème ne doit pas transparaître).
- Sous la coque, l'accueil est celui de la maquette : l'accroche (`content/home/pitch.md`, Archivo
  800, en vermillon, choix de l'humain), puis le Catalogue dans un **bloc**
  (`src/components/v2/Block.astro`, le même pour les sections d'une page produit, numérotées) : une carte de
  papier (la tuile `papier-carte` sur `--paper`, bord brun de 1,5 px, coins de 10 px) coiffée du
  bandeau brun en vague (l'asset `bandeau`, en `border-image` 9 parties : coins à leur taille,
  milieu répété en `round`) qui porte son titre, un `h2` crème en capitales, et à sa droite une
  référence facultative (mono, manila). Dans le bloc, une étagère par section, et les tuiles
  (`PosterTile.astro` : l'affiche entière bordée de brun, le nom, la phrase). L'encre diffuse dans le
  papier au dosage de l'humain (`0 0 <r> currentColor`) : titre du bandeau 0,5 px, nom de tuile
  0,45 px, titres d'étagère et référence 0,25 px, titre de l'en-tête plein 0,8 px (son
  `drop-shadow`), aucune sur le texte courant ; sur une page produit, titres et numéros de bandeau
  0,5 px, nom du produit, chiffre de la fiche et mot du tampon 0,45 px, étiquettes, libellés de fiche,
  licences et références 0,25 px, aucune sur le corps et les valeurs (`PRODUCT_INK`). `scripts/check-dist.mjs` contrôle les blocs, la
  diffusion et l'accroche (`scripts/lib/check-block.mjs`, `scripts/lib/check-home.mjs`). Les images
  que dessine
  le code (cartes d'aperçu, signature PNG) gardent le dessin et la police vendue du moteur
  (`src/assets/fonts/BlackOpsOne-Regular.ttf`) ; seules les affiches provisoires sont aux couleurs
  du template (ci-dessous).
- Les affiches provisoires, des « plans d'ingénieur ratés » qu'un dépôt produit copie dans son
  `9_Assets/` tant qu'il n'a pas la sienne (§ 2 de `content/readme-kit/guide.md`), sont dessinées au
  build (`src/lib/placeholder-posters.mjs`, leurs textes `content/placeholders.yml`) et servies à
  `brand/placeholders/<id>.webp`, des URL stables : un id ne se renomme jamais. Leurs textes sont
  posés par sharp depuis les polices vendues de `src/assets/fonts/` (Black Ops One, DejaVu Sans Mono).
- La signature du site est la plaque zUrp Embedded de la charte rév. C,
  `src/assets/brand/zurp-embedded-plaque.png` (identique à l'octet près à celle de l'atelier :
  réencodée et redimensionnée au build, jamais retouchée, recadrée ni reconstruite, sa transparence
  gardée). Elle est le titre (`h1`) de l'accueil, son texte alternatif le nom du site ; la même
  plaque est `brand/zurp-plate.webp` (800 px de large, transparente), au pied des README produit et
  dans l'en-tête du README de l'org, et la carte de partage de l'accueil et de toute page sans
  affiche, `brand/site-card.jpg` (la plaque sur le crème). `scripts/check-dist.mjs` contrôle
  l'accueil (`scripts/lib/check-home.mjs`) et les cartes de partage. Le favicon, l'icône iOS et
  l'avatar restent tirés du sticker `src/assets/brand/Low_tech_DIY.png` (`src/lib/site-icons.ts`).

## Commands

- `ZURP_CATALOG=simulator npm run dev` — serveur de développement (catalogue du simulateur).
- `ZURP_CATALOG=simulator npm run build` — build du site dans `dist/` ; `ZURP_CATALOG=github` lit
  l'organisation sur GitHub (jeton facultatif dans `ZURP_GITHUB_TOKEN`).
- `node scripts/check-dist.mjs` — après un build : contrôle `dist/` (poids des images, une page par
  produit, cartes d'aperçu, fichiers d'installation et images de manuel servis, chaque page produit
  contre le catalogue construit, coque des pages, textures servies et grain des tuiles, blocs et
  accroche de l'accueil, plaque de l'accueil, cartes de partage, palette et
  polices de la charte rév. C — COL-01, TYPO-01 : `scripts/lib/check-charte.mjs` —, et ce qui se lit
  sans navigateur d'A11Y-01 et A11Y-02 : anneau de focus orange bordé d'encre, onglets jamais
  découpés, tampons MEASURED et SPECIMEN à 4,5:1, puces de l'état du dossier à 4,5:1, tableaux avec
  leurs en-têtes — `scripts/lib/check-a11y.mjs` — ; la fiche de mesure et ses pièces —
  `scripts/lib/check-slip.mjs`).
- `npm run readme-kit` — après un build : écrit le kit README dans `.zurp-catalog/readme-kit/`
  depuis le catalogue construit et les gabarits de `content/readme-kit/`.
- `npm test` — tests du code de lecture du catalogue et de `content/` (`test/`) ; un seul test :
  `node --test --test-name-pattern='<motif>' test/catalog.test.mjs`.

## Conventions

- Changer un texte : éditer `content/` (jamais `src/` ni `scripts/`), puis les commandes ci-dessus
  pour le voir. Aucun texte destiné au lecteur dans le code. Les textes du site sont en anglais ;
  seul le mode d'emploi du kit (`content/readme-kit/guide.md`) est en français.
- Le code ne porte pas d'en-tête de révision : les lignes `SOURCE:` et
  `REVISED: …` héritées du moteur disent une provenance vraie, elles restent telles quelles ; n'en
  ajoute pas et ne les tiens pas à jour (git tient l'histoire).
- Le site publie le kit README de l'organisation et la norme des dépôts produit (arborescence,
  nommage des fichiers de carte : § 5 de `content/readme-kit/guide.md`) ; il ne commite pas le kit.
- Aucune liste de produits n'est tenue à la main (le site publie ce qu'il découvre). Un produit de
  plus = un dépôt de plus dans l'organisation (et dans `catalog-simulator/repos/` pour le build hors
  ligne).

## Gotchas

- `ZURP_CATALOG` n'a aucun défaut : un build sans source échoue, et `simulator` est refusé sur
  GitHub Actions. En local et en CI Gitea, toujours `ZURP_CATALOG=simulator`.
- `npm run readme-kit` et `scripts/check-dist.mjs` lisent le catalogue construit
  (`.zurp-catalog/`, ignoré par git) : lance un build avant.
- Une fiche invalide dans un dépôt produit ne fait pas échouer le build : le produit est sauté, et
  seul le rapport du catalogue en fin de build le dit.
- Un catalogue vide fait échouer `scripts/check-dist.mjs` (« the built catalog holds no product ») :
  c'est voulu. Le build sur GitHub échoue tant qu'aucun dépôt de l'org n'a de `9_Assets/zurp.yml`.
- Les sections du catalogue (`content/catalog.yml`) sont `libraries`, `tools`, `future` : une fiche
  (y compris du simulateur) nomme l'une d'elles dans `section:`.
- L'en-tête du README de l'org (`content/readme-kit/org-readme.md` : la plaque servie par le site,
  `brand/zurp-plate.webp`, trois badges) est écrit en clair, tel qu'il était avant le moteur, la
  plaque à la place de l'ancienne image ; `test/catalog.test.mjs` (test 10) compare le README généré
  à cette référence.
- Le simulateur (`catalog-simulator/`) est une donnée de test : ses fiches et affiches gardent leurs
  produits astro.
- Les textures de la matière (coque et blocs) sont nommées dans le CSS par leur URL absolue (`/texture/<id>.webp`),
  servie par un endpoint : Vite avertit au build qu'elle « didn't resolve at build time », c'est
  attendu. Leurs PNG se lisent par leur chemin depuis la racine du dépôt, jamais par un `import`
  (`src/pages/texture/[id].webp.ts`) : Astro copie tel quel dans `dist/_astro/` une image importée,
  et celui de la tuile brune dépasse le plafond de poids de `scripts/check-dist.mjs`.
- Le fond de la page (`html`) s'écrit en propriétés longues (`background-color`,
  `background-image`) : `scripts/lib/check-a11y.mjs` lit le fond du tampon MEASURED jusqu'à `html`
  et ne sait pas lire un raccourci `background` qui porte une image.

## Test

```sh
command -v node >/dev/null && command -v npm >/dev/null && [ "$(node -v)" = "v$(cat .node-version)" ] || { echo "Prérequis absent : node et npm (la version de .node-version)."; exit 75; }
{ node -v && cat package-lock.json; } | cmp -s - node_modules/.pret || { rm -rf node_modules && npm ci --no-audit --no-fund --no-update-notifier && { node -v && cat package-lock.json; } >node_modules/.pret; } || { echo "Prérequis absent : les dépendances npm de package-lock.json."; exit 75; }
ZURP_CATALOG=simulator ASTRO_TELEMETRY_DISABLED=1 node_modules/.bin/astro build
node scripts/check-dist.mjs
node scripts/readme-kit.mjs
node --test test/*.test.mjs
```

## Harness

```
scripts/check-dist.mjs scripts/lib/check-a11y.mjs scripts/lib/check-block.mjs scripts/lib/check-charte.mjs scripts/lib/check-home.mjs scripts/lib/check-manual.mjs scripts/lib/check-page.mjs scripts/lib/check-shell.mjs scripts/lib/check-slip.mjs scripts/lib/check-style.mjs scripts/lib/check-texture.mjs test/a11y.test.mjs test/block.test.mjs test/catalog.test.mjs test/charte.test.mjs test/home.test.mjs test/install.test.mjs test/manual.test.mjs test/page.test.mjs test/placeholders.test.mjs test/shell.test.mjs test/slip.test.mjs test/style.test.mjs test/texture.test.mjs
```
