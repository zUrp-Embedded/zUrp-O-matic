---
date: 2026-12-05
last-revision: 2026-12-07
status: active — la documentation d'utilisation de zurp-o-matic, son onglet Overview sur le site de zUrp Embedded, en français
referenced-by: 9_Assets/zurp.yml (la fiche dont c'est le manuel)
---

## Ce que c'est

zurp-o-matic tire le catalogue d'une organisation GitHub de ce que chaque projet déclare dans son
propre dépôt, pour le site Astro de l'organisation et ses README. Personne ne tient le catalogue : un
projet y entre en posant sa fiche, le change en la changeant ou en publiant une release, et en sort
en la retirant. Le site et les README suivent au déploiement suivant.

## Comment il fonctionne

- **La fiche.** Chaque projet tient dans son dépôt une courte fiche YAML, et, s'il veut, une affiche
  et un manuel. Ses champs, ses sections, ses statuts et ce qu'exige chaque nature de projet sont
  ceux que déclare l'organisation dans sa configuration, `zurp-o-matic.yml`.
- **Le build lit GitHub.** À chaque déploiement, le moteur lit chaque dépôt public de l'organisation,
  vérifie les fiches et remet le catalogue au site, qui le rend. Son rapport dit ce qui est publié, ce
  qui est écarté et pourquoi, et ce qui a changé depuis le déploiement précédent.
- **Le contrôle en amont.** Une ligne dans la CI de chaque projet lit son dépôt avec le code du moteur,
  avant toute publication : elle échoue sur ce qui écarterait le projet, et avertit du reste.
- **Le signal.** Un petit workflow, copié dans chaque projet, prévient le site quand le projet change.
- **Le kit README.** Du même catalogue, le déploiement écrit le README de l'organisation, le guide de
  ses membres et les blocs que chaque projet colle dans son propre README.

Ce qui écarte un projet, ce qui n'est qu'un avertissement et ce que change le mode strict sont dans
le guide des membres de l'organisation, et dans le guide de mise en place (voir [Setup](setup.fr.md)).

## Ce qu'il ne fait pas

Il ne rend rien : les pages, leur mise en page et leurs mots sont ceux du site. Il n'écrit jamais dans
le dépôt d'un projet : il lit, et dit ce qui n'est pas en phase.

## Deux organisations le font tourner

- **zUrp Astronomics** — <https://zurp-astronomics.github.io> — du matériel d'astronomie fait maison.
- **zUrp Embedded** — <https://zurp-embedded.github.io> — les briques maison, dont zurp-o-matic.

La mesure de cette page, une documentation tenue à jour à 100 % contre 0,2 % pour un humain
paresseux, est une plaisanterie du Bureau des mesures, le thème du site de zUrp Embedded.

[Setup](setup.fr.md) pour l'installer, [Usage](usage.fr.md) pour s'en servir. La source :
[zUrp-Embedded/zUrp-O-matic](https://github.com/zUrp-Embedded/zUrp-O-matic).
