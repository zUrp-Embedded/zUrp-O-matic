# zurp-o-matic — protocoles de mesure

**Date** : 2026-12-05
**Dernière révision** : 2026-12-30
**Statut** : actif — le protocole de chaque mesure de `9_Assets/zurp.yml`, en français, lu par les visiteurs sur GitHub
**Référencé par** : `9_Assets/zurp.yml` (`measurements.fr.results[].protocol`), `9_Assets/MEASUREMENTS.md` (sa version anglaise), `README.fr.md`, `test/member-sheet.test.mjs`

[English](MEASUREMENTS.md) · **Français**

## Durée de mise en ligne du site d'une organisation

| Élément | Valeur |
|---|---|
| Grandeur | Temps entre le début du travail et la mise en ligne du site de l'organisation : temps écoulé pour le produit, heures ouvrées pour la référence |
| Unité | h |
| Sens favorable | Le plus bas |
| Produit | Agent avec zurp-o-matic |
| Référence | Humain sans zurp-o-matic |

### Conditions

| Condition | Valeur |
|---|---|
| Machine | 1 agent avec zurp-o-matic, contre 1 humain sans zurp-o-matic |
| Passes | 1 |
| Statistique | lecture unique |
| Date | 2026-12-30 |
| Commit | `ec16044499a5824fdf3f093d5caaf20d19f80341` |

### Règle de comptage

| Compte | Valeur |
|---|---|
| Début, produit | Clone du dépôt public de zurp-o-matic |
| Début, référence | Début de l'observation du compte GitHub |
| Fin, produit | Site complet en ligne, ses produits publiés |
| Fin, référence | Fin de l'observation, si le site n'est pas terminé avant |
| Temps compté, produit | Temps écoulé, pauses comprises |
| Temps compté, référence | Heures ouvrées, congés déduits |
| Heures ouvrées par an, référence | 1 607 h − 7 h = 1 600 h : la [durée légale annuelle du travail en France](https://www.service-public.gouv.fr/particuliers/vosdroits/F1911), sans la [journée de solidarité](https://code.travail.gouv.fr/code-du-travail/l3133-8) |
| Résultat d'une passe, produit | Fin − début, en heures |
| Résultat d'une passe, référence | Années observées × 1 600 h |

### Méthode

1. Donner à l'agent l'adresse du dépôt public et une organisation GitHub vide, sans aide sur le moteur.
2. Noter l'heure du clone.
3. Laisser l'agent suivre le guide de mise en place, écrire le site, le déployer et ajouter les projets.
4. Noter l'heure à laquelle le site complet est en ligne.
5. Convertir la durée en heures, arrondie à une décimale.
6. Pour la référence, noter la durée observée, en années, et l'état du site à la fin.
7. Convertir la durée observée en heures ouvrées, à raison de 1 600 h par an.

### Produit

| Élément | Valeur |
|---|---|
| Site | [Lyondon Finest Metro Service](https://lyondon-finest-metro-service.github.io/), organisation fictive |
| Code du site | [lyondon-finest-metro-service.github.io](https://github.com/Lyondon-Finest-Metro-Service/lyondon-finest-metro-service.github.io) |
| Point de départ | Dépôt public cloné, organisation GitHub vide |
| Aide sur le moteur | Aucune |
| Non fait par l'agent | Création de l'organisation, des deux jetons et de leurs secrets |
| Version du moteur | Installé en `v1.0.0`, mis à jour en `v1.0.1` pendant le test |
| Début, fin | 12:34, 13:45 environ |
| Durée | 1 h 11, soit 1,2 h |
| État à la fin | Site en ligne, 5 produits : 4 projets créés pour le test, et seedfault |
| Fichiers du moteur modifiés | 0 |

### Référence

| Élément | Valeur |
|---|---|
| Nom | Humain sans zurp-o-matic |
| Échantillon | 1 humain, 1 compte GitHub |
| Durée observée | 3 ans |
| Heures ouvrées par an | 1 600 h |
| Durée comptée | 3 × 1 600 = 4 800 h |
| État à la fin | Site toujours en chantier |
| Origine de la valeur | Calcul, à partir de la durée observée |

### Résultat

| Côté | Valeur |
|---|---|
| Agent avec zurp-o-matic | 1,2 h, site en ligne |
| Humain sans zurp-o-matic | 4 800 h, site toujours en chantier |

### Limites

- Échantillon : 1 passe de chaque côté.
- Les deux côtés ne se comptent pas de la même façon : le produit en temps écoulé, pauses comprises ; la référence en heures ouvrées, congés déduits.
- Deux variables changent en même temps : l'exécutant et l'outil.
- L'agent avait lu une partie du code du moteur avant de commencer.
- La mesure de la référence a été interrompue par la livraison du moteur.
- Les heures ouvrées de la référence sont calculées à partir de la durée légale annuelle, pas relevées.
- La valeur de la référence couvre la durée observée, pas la durée jusqu'à un site terminé.
