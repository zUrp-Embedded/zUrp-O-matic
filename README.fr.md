<!-- zurp-readme-header:begin — paste this block once, never again: the poster and the badges update themselves at each build of the site — do not edit it -->
<div align="center">

<a href="https://zurp-embedded.github.io/zurp-o-matic/"><img src="9_Assets/zurp-o-matic.webp" alt="zUrp Embedded product poster" width="420"></a>

![status](https://img.shields.io/endpoint?url=https%3A%2F%2Fzurp-embedded.github.io%2Fbrand%2Fstatus%2Fzurp-o-matic.json)
![software licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/software.svg)
![hardware licence](https://zurp-embedded.github.io/brand/badges/zurp-o-matic/hardware.svg)

</div>

<!-- zurp-readme-header:end -->

# zurp-o-matic

**Générateur de catalogue pour organisation GitHub**

[English](README.md) · **Français**

| | |
|---|---|
| Fonction | Lit les fiches YAML des dépôts d'une organisation, produit un catalogue |
| Sorties | Collection Astro, snapshot JSON, rapport, kit README |
| Version | [Dernière release](https://github.com/zUrp-Embedded/zUrp-O-matic/releases/latest) |
| Téléchargement | `zurp-o-matic-<tag>.zip` et `zurp-o-matic-<tag>.zip.sha256`, joints à la [dernière release](https://github.com/zUrp-Embedded/zUrp-O-matic/releases/latest) |
| Licence | [GPL-3.0-or-later](LICENSE) |
| Installation | [Installer zurp-o-matic](zurp-o-matic/INSTALL.fr.md) |
| Utilisation | [Utiliser zurp-o-matic](zurp-o-matic/USAGE.fr.md) |
| Référence | [Guide de mise en place](zurp-o-matic/setup/README.fr.md) |
| Changements de chaque version | [Changelog](zurp-o-matic/CHANGELOG.fr.md) |
| Page du projet | https://zurp-embedded.github.io/zurp-o-matic/ |
| Développé avec | [LCARS-fleet](https://github.com/zUrp-Embedded/LCARS-fleet) |

## Fonctionnement

À chaque déploiement du site, le moteur lit les dépôts publics de l'organisation : la fiche YAML de
chaque projet, ses images, son manuel et ses releases. Il valide les fiches, donne le catalogue au site
Astro, et écrit le README de l'organisation et les blocs des README des projets.

Il n'écrit pas dans les dépôts des projets et ne génère pas les pages du site, sauf une page 404 par
défaut quand le site n'en a pas. Il porte aussi un outil d'installation de firmware pour le site,
facultatif ([guide, § 4.1](zurp-o-matic/setup/README.fr.md#41-loutil-dinstallation-facultatif)).

Il tourne sur Node 24 ou plus récent, en modules ES.

```
 dépôts publics                      zurp-o-matic/
┌───────────────┐   ┌─────────┐   ┌────────────┐   ┌───────────┐
│ 9_Assets/     │   │ source  │   │  lecture   │   │ snapshot  ├──► collection Astro
│   zurp.yml    ├──►│ GitHub  ├──►│ validation ├──►│ .zurp-    ├──► rapport
│   manual/     │   │ ou simu │   │  natures   │   │  catalog/ │
│ releases      │   └─────────┘   └─────▲──────┘   └─────┬─────┘
└───────────────┘                       │                │
                                 zurp-o-matic.yml        ▼
                                                   ┌───────────┐
                              dist/ du site ──────►│ kit README├──► <org>/.github
                                                   │ contrôles │
                                                   └───────────┘
```

## Démonstration

Deux sites d'exemple, chacun d'une organisation fictive et monté par un agent.

### Lyondon Finest Metro Service

Monté le 2026-12-30.

| Élément | Valeur |
|---|---|
| Site | [Lyondon Finest Metro Service](https://lyondon-finest-metro-service.github.io/) |
| Code du site | [lyondon-finest-metro-service.github.io](https://github.com/Lyondon-Finest-Metro-Service/lyondon-finest-metro-service.github.io) |
| Monté par | 1 agent |
| Point de départ | Dépôt public cloné, organisation GitHub vide |
| Aide sur le moteur | Aucune |
| Début, fin | 12:34, 13:45 environ |
| Durée | 1 h 11, pauses comprises |
| Version du moteur | Installé en `v1.0.0`, mis à jour en `v1.0.1` pendant le test |
| Produits en ligne à la fin | 5 : 4 projets créés pour le test, et seedfault |
| Fichiers du moteur modifiés | 0 |
| Premier déploiement | Réussi du premier coup, 64 s |
| Limite | L'agent avait lu une partie du code du moteur avant de commencer |
| Protocole de mesure | [Durée de mise en ligne du site d'une organisation](9_Assets/MEASUREMENTS.fr.md#durée-de-mise-en-ligne-du-site-dune-organisation) |

### Mi-ombre

Monté le 2027-01-02.

| Élément | Valeur |
|---|---|
| Site | [Mi-ombre](https://mi-ombre.github.io/) |
| Code du site | [mi-ombre.github.io](https://github.com/Mi-ombre/mi-ombre.github.io) |
| Monté par | 1 agent |
| Durée | 49 min, attentes comprises |
| Version du moteur | `v1.3.0` |
| Produits en ligne à la fin de l'installation | 5, dont seedfault |
| Fichiers du moteur modifiés | 0 |
| Premier déploiement | Réussi du premier coup, 66 s |
| Limite | L'agent connaissait déjà une partie du moteur avant de commencer ; sa première lecture partielle du guide n'est pas comptée dans la durée |

## Contenu du dépôt

| Chemin | Contenu |
|---|---|
| `zurp-o-matic/` | Le moteur, avec sa suite de tests et sa documentation. Copié en entier dans chaque site |
| `test/` | Suite de tests de ce dépôt |
| `9_Assets/` | Fiche, affiche, manuel et protocoles de mesure de zurp-o-matic |
| `scripts/`, `.gitea/` | CI |
| `.github/` | Signal au site de zUrp Embedded ; moteur joint à chaque release |

## Développement

| Prérequis | Valeur |
|---|---|
| Node | Version de `.node-version` |
| npm | Version livrée avec Node |
| Réseau | `npm ci` ; `check.mjs`, pour lire le kit README publié ; `seedfault.mjs`, pour télécharger seedfault |
| `check.mjs` sans réseau | Avertissement `kit comparison not run`, code de sortie inchangé |

```sh
npm ci
npm test                                  # suite du dépôt
node --test zurp-o-matic/test/*.test.mjs  # suite du moteur
node zurp-o-matic/integrity.mjs           # manifeste
node scripts/harness.mjs                  # liste des tests de CLAUDE.md
node zurp-o-matic/member-check/check.mjs --config test/data/zurp-embedded/zurp-o-matic.yml
```

| Règle pour modifier `zurp-o-matic/` | Vérification |
|---|---|
| Aucun import hors du dossier, sauf paquets npm, `node:` et `files.interpretation` | Suite du moteur |
| Aucun rendu de page, sauf la page 404 par défaut (`not-found.mjs`) | Suite du moteur |
| Aucune langue de manuel nommée dans le code | Suite du moteur |
| Aucun nom d'organisation dans le code, sauf deux adresses : la page du moteur (`ENGINE_PAGE`) et le dépôt de seedfault (`SEEDFAULT_REPO`). Aucun dans la documentation, sauf l'adresse du dépôt du moteur | Suite du dépôt, en partie : tests du moteur, gabarits du kit, documentation, changelog, `deploy.yml`, seedfault, page 404 |
| Un changement que voit un site ou un membre a sa ligne au changelog, dans les deux langues, sous la prochaine version | Relecture |
| `zurp-o-matic/LICENSE` identique à `LICENSE` | Suite du dépôt |
| Après chaque modification : `node zurp-o-matic/integrity.mjs --write` | CI |

| CI | Valeur |
|---|---|
| Workflow | `.gitea/workflows/ci.yml` |
| Déclenchement | Chaque pull request, tous les jours sur `main`, à la demande |
| Pull request sans les suites | Limitée à `README*`, `*.md` à la racine ou `docs/**`, sans `CLAUDE.md` |
| Commit déjà vert | Suites non rejouées |

## Release du moteur

1. Relire la section de la version dans le [changelog](zurp-o-matic/CHANGELOG.fr.md), dans les deux langues : changements, actions à faire dans le site.
2. Publier la release sur GitHub, avec la version pour tag : le workflow ci-dessous y joint le zip du moteur et sa somme, et ajoute les liens de la documentation en tête de ses notes.

Mise à jour d'un site : [guide de mise en place, § 10](zurp-o-matic/setup/README.fr.md#10-mettre-à-jour-le-moteur).

| Workflow de release | Valeur |
|---|---|
| Workflow | `.github/workflows/release-engine.yml` |
| Déclenchement | Release publiée sur GitHub, ou à la demande pour le tag d'une release |
| `zurp-o-matic-<tag>.zip` | Le dossier `zurp-o-matic/` du tag, rien d'autre |
| `zurp-o-matic-<tag>.zip.sha256` | Somme SHA-256 du zip |
| Vérification avant de joindre | `integrity.mjs` sur le zip déballé. Sur un écart, échec, rien n'est joint |
| Changelog | Section du tag dans `CHANGELOG.md` et `CHANGELOG.fr.md`. Sans elle, échec, rien n'est joint |
| Fichiers déjà joints | Remplacés |
| Notes de la release | Liens vers l'installation, la mise à jour et le changelog de la version, en anglais et en français, ajoutés en tête. Le reste est gardé. Liens déjà là : notes inchangées |
| Tag ou release absents | Échec, rien n'est créé |

## Documentation

| Document | Contenu |
|---|---|
| [Installer zurp-o-matic](zurp-o-matic/INSTALL.fr.md) | Prérequis, étapes de l'installation |
| [Utiliser zurp-o-matic](zurp-o-matic/USAGE.fr.md) | Mise à jour du catalogue, rapport, ajout d'un projet |
| [Consignes pour un agent](zurp-o-matic/FOR-AGENTS.fr.md) | Installation par un agent au nom d'un humain : plan, partage des rôles, jetons |
| [Guide de mise en place](zurp-o-matic/setup/README.fr.md) | Référence : chaque étape en détail, configuration, commandes, limites, erreurs |
| [Changelog](zurp-o-matic/CHANGELOG.fr.md) | Changements de chaque version, actions à faire dans un site |
| [Page du projet](https://zurp-embedded.github.io/zurp-o-matic/) | Présentation, installation, utilisation |
| [`deploy.yml`](zurp-o-matic/setup/deploy.yml) | Workflow de référence |

---

<!-- zurp-readme-footer:begin — paste this block once, at the end of the README, never again: the plate and the signature update themselves at each build of the site — do not edit it -->
<p align="center"><a href="https://zurp-embedded.github.io/"><img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded corporate logotype" width="400"></a></p>

<p align="center"><img src="https://zurp-embedded.github.io/brand/signature.png" alt="zUrp Embedded signature" width="400"></p>

<p align="center"><a href="https://zurp-embedded.github.io/">Website</a> · <a href="https://github.com/zUrp-Embedded">GitHub organisation</a></p>
<!-- zurp-readme-footer:end -->
