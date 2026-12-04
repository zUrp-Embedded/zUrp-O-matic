# Simulateur du catalogue

**Date** : 2026-10-06
**Dernière révision** : 2026-12-04
**Statut** : actif — source `ZURP_CATALOG=simulator` du build (tests, CI Gitea)
**Référencé par** : `zurp-o-matic/catalog/source.mjs`, `zurp-o-matic/catalog/loader.mjs`, `zurp-o-matic.yml` (`files.simulator`), `CLAUDE.md` (`## Test`)

Des dépôts produit imités, pour construire le site sans réseau ni jeton GitHub. Ils sont lus par le
même code que les dépôts de l'organisation (le moteur, `zurp-o-matic/catalog/source.mjs`) : seul le « backend » change.

```
repos/<nom>/…            l'arbre du dépôt <nom> : 9_Assets/zurp.yml et son affiche, 9_Assets/manual/, LICENSE-HARDWARE
releases/<nom>.json      ses releases, comme l'API GitHub les liste, SANS `assets` ; absent = aucune release
releases/<nom>/<tag>/…   les fichiers attachés à sa release <tag> ; absent = aucun
licenses/<nom>.json      sa licence, comme l'API GitHub la donne dans la liste des dépôts ; absent = aucune
```

**Berserker n'a pas d'affiche** : sa fiche nomme `poster: berserker.webp`, absent du dépôt. Le build le publie sans affiche (un avis
`poster-left-out` au rapport, un avertissement du contrôle d'un membre), et le site le rend sans
image : c'est le produit sans affiche du simulateur.

**Chimera, Golem et Hydra sortent de la baseline de l'organisation** (le principe de l'humain du
2026-12-03 : le moteur bloque le danger, signale l'inattention, respecte l'intention) : chacun est
publié tel qu'écrit, avec un avis au rapport et un avertissement du contrôle d'un membre, et le site
le rend.

- **Chimera** écrit une section hors du vocabulaire (`observatories`) : un avis
  `sheet-off-vocabulary` ; l'accueil lui donne une étagère après les sections connues, titrée par
  son identifiant.
- **Golem** écrit un statut hors du vocabulaire (`retired`) : un avis `sheet-off-vocabulary` ; sa
  page et son badge de statut montrent son identifiant.
- **Hydra** n'écrit que `name`, `section` et `status`, aucun champ de l'organisation : un avis
  `sheet-field-missing` par champ attendu (ceux qui ne sont pas `optional`) ; sa page les rend
  absents.

Aucun des trois n'a d'affiche, comme Berserker.

**Basilisk écrit son accroche, sa catégorie et les trois données du « Bureau des mesures » par
langue** (ticket #134) : `tagline:`, `category:`, `measurements:`, `fileStatus:` et `installCommand:`,
puis `en:` et `fr:`. Le moteur les livre telles qu'écrites, l'interprétation du site juge chaque
langue des trois données seule ; sa page et sa tuile portent les deux langues de l'accroche, son
cartouche les deux de sa catégorie, sa commande d'installation, sa fiche de mesure, ses mesures et son
état du dossier une version par langue — les sections, leurs ancres et les onglets de classement
une seule fois —, et le lecteur en voit une (l'anglais sans JavaScript) ; le README de l'organisation
écrit les deux langues de l'accroche. Son onglet Overview est lui
aussi en deux langues (plus bas).

**Les fichiers attachés à une release** sont ceux de son dossier `releases/<nom>/<tag>/` : le
simulateur les liste comme GitHub (`assets` de chaque release : `{ id, name, size,
browser_download_url }`, la taille lue sur le disque, l'adresse construite comme GitHub la donne :
`https://github.com/<org>/<dépôt>/releases/download/<tag>/<nom>`) et les sert tels quels. Un
`assets` écrit dans `releases/<nom>.json` est refusé : le dossier est la seule vérité. C'est là
qu'un produit attache ce qu'il publie (norme : § 6 de `content/readme-kit/guide.md`).

- **Basilisk** (ESP) : sa release `v0.1.0` porte un `manifest.json` d'ESP Web Tools valide pour deux
  familles de puces (`ESP32-S3`, `ESP32-C3`, une image fusionnée chacune) et un banc web,
  `basilisk_0.1.0_bench.html` ; sa release `v0.2.0`, plus récente, n'a qu'une image et pas de
  manifeste (ses fichiers « en cours d'attache »), plus un banc au contenu différent,
  `basilisk_0.2.0_bench.html`. Le build publie donc l'ESP et le banc de `v0.1.0` — un banc ne rend
  pas une release installable, celui de `v0.2.0` n'est ni téléchargé ni publié —, et la version du
  produit reste `v0.2.0`.
- **Maelstrom** (STM32) : sa release `v0.1.0` porte un `.hex`.
- **Cyclops** (Raspberry Pi) : sa release `v0.1.0` porte un `.img.xz`.

**Les manuels** (norme : § 7 de `content/readme-kit/guide.md`) sont des manuels de
démonstration, pas ceux des produits :

- **Basilisk** (`repos/basilisk/9_Assets/manual/`) exerce toute la norme : `overview.en.md` (un
  en-tête `---`, une image de plus de 600 Ko, `images/basilisk-on-the-bench.png`, que le site sert
  réencodée sous le plafond ; un lien vers un autre onglet, un vers un fichier du dépôt, un lien
  absolu, du HTML brut affiché en texte) et `overview.fr.md` : l'onglet Overview en deux langues
  (ticket #134), toutes deux publiées ; pas d'`assembly` (onglet absent) ; `setup.fr.md` seul
  (publié, marqué `lang="fr"`, avec le bloc Install) ; `usage.en.md`, qui porte un titre de niveau 1, une image manquante et une image
  hors de `9_Assets/` : trois avertissements du rapport du catalogue — les deux images, des
  problèmes du moteur (`manual-left-out`) ; le titre, une remarque de l'interprétation du site
  (`org-notice`, `src/lib/manual.mjs` : le moteur n'examine pas les titres).
  Les fichiers hors du vocabulaire des onglets (`content/site.yml`, `product.manual.tabs`) :
  `api.en.md` (un onglet qui n'existe pas) et `notes.en.md`, livrés par le moteur et signalés par
  l'interprétation du site (`org-notice`), et `Overview.md` (un nom d'onglet, mais avec une
  majuscule et sans langue), qui n'est pas nommé `<nom>.<langue>.md` : un avertissement du moteur
  (`manual-left-out`) — aucun n'est publié ;
  `wiring-diagram.png`, une image à la racine de `manual/` qu'aucun fichier ne montre, et
  `drafts/assembly.en.md`, dans un sous-dossier : ni signalés, ni publiés. Chacun de ces `.md` porte
  le marqueur `ZURP-NOT-PUBLISHED`, que `scripts/check-dist.mjs` ne doit trouver dans aucun fichier
  de `dist/`.
- **Cyclops** (`repos/cyclops/9_Assets/manual/`) a un manuel sans `setup.*.md` et une installation
  (son `.img.xz`) : le catalogue lui donne un onglet Setup qui ne porte que l'installation.
- Les autres produits n'ont pas de manuel (Maelstrom, par exemple, n'a que son installation).
- La page d'un produit ne montre ni le manuel, ni l'installation, ni le banc (le template « Bureau
  of Measures ») : le site les lit et sert leurs fichiers à leurs routes.

**Les données facultatives de la fiche** (ses mesures, l'état de son dossier, sa commande
d'installation ; norme : § 5 de `content/readme-kit/guide.md`) sont portées par **Gremlin**
(`repos/gremlin/`), une lib de démonstration — ni un vrai produit, ni de vraies mesures. Sa fiche
exerce une mesure où le produit gagne (plus bas est mieux, et plus haut est mieux), une où la
référence gagne, une sans comparaison, une sans protocole (écartée seule par l'interprétation du site, nommée au
rapport du catalogue), les quatre états du dossier et une commande d'installation. Gremlin n'a ni release,
ni manuel, ni licence ; son statut est `wip` (aucun produit du simulateur n'est `released` : le
README de l'organisation en dépend). Gremlin ne déclare pas `illustrative` : sa page porte le
tampon MEASURED.

**Mirage** (`repos/mirage/`) est le cas contraire : une lib dont la fiche porte des données de
test et le déclare (`measurements.illustrative: true`), comme libcoadd avant son banc. Ses mesures
— une où le produit gagne, une où la référence gagne, une sans comparaison — nomment des références
fictives (Lorem Stack, Ipsum Coadd) ; sa page montre la mention `ILLUSTRATIVE DATA — NOT A
MEASUREMENT` sur la fiche de mesure, le tampon SPECIMEN dans la section des mesures, et aucun
tampon MEASURED. Elle n'a ni
état du dossier, ni commande d'installation, ni release, ni manuel, ni licence ; son statut est
`wip`. Les autres fiches ne portent aucune de ces données.

Ces fichiers sont de petits fichiers texte factices : **ce ne sont ni des firmwares, ni des
images, ni des bancs** (les deux pages de banc ne pilotent rien).

Les noms de dossier sont en minuscules : ils font l'URL du dépôt, donc le lien « Source ».

**Il n'est jamais déployé** : il se construit partout, GitHub Actions compris, mais la porte de
publication (`zurp-o-matic/publish-gate.mjs`, avant tout envoi de `.github/workflows/deploy.yml`) ne
laisse passer qu'un catalogue lu sur GitHub.
