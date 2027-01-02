# zurp-o-matic : consignes pour un agent

**Date** : 2027-01-02
**Dernière révision** : 2027-01-02
**Statut** : actif — ce que fait un agent qui installe le moteur au nom d'un humain, et ce qu'il lui demande, en français
**Référencé par** : `zurp-o-matic/FOR-AGENTS.md` (sa version anglaise), `zurp-o-matic/INSTALL.fr.md`, `zurp-o-matic/setup/README.fr.md`, `zurp-o-matic/CHANGELOG.fr.md`, le `README.fr.md` du dépôt du moteur

[English](FOR-AGENTS.md) · **Français**

L'agent agit avec les droits d'un humain. Les étapes sont dans [Installer zurp-o-matic](INSTALL.fr.md), et
leur détail dans le [guide de mise en place](setup/README.fr.md).

## Avant d'agir

1. Lire [Installer zurp-o-matic](INSTALL.fr.md), et les sections du guide auxquelles ses étapes mènent.
2. Relever ce qui existe : organisation, dépôts, droits du compte et de `gh`, version de Node.
3. Présenter un plan : dépôts à créer et leur visibilité, réglages à changer sur GitHub, moment de la mise en ligne, sort de seedfault après la vérification, ce que l'humain fera.
4. Le faire accepter, une fois pour toutes. L'accord couvre chaque action du plan. Une action hors du plan demande un nouvel accord.

## Qui fait quoi

| L'agent, seul | L'agent, une fois le plan accepté | L'humain |
|---|---|---|
| Lire, télécharger, vérifier | Créer les dépôts, et y pousser | Créer l'organisation |
| Écrire et commiter dans les clones locaux | Régler Pages, l'organisation et les dépôts | Créer les jetons, et les coller dans leurs secrets |
| Construire et tester le site hors ligne | Lancer un déploiement | Connecter `gh`, et changer ses droits |
| Lire les déploiements et leurs rapports | Changer la visibilité de seedfault | Faire les réglages que GitHub n'ouvre qu'à l'interface ([§ 8.4](setup/README.fr.md#84-la-check-list-dun-site-fini)) |

## Présenter un jeton

Un message par jeton ([§ 7.3](setup/README.fr.md#73-readme_sync_token--le-déploiement-pousse-dans-orggithub), [§ 7.4](setup/README.fr.md#74-zurp_site_dispatch--les-membres-préviennent-le-site)), avec les valeurs de l'organisation déjà écrites :

1. L'adresse du formulaire prérempli, et le dépôt à y choisir.
2. Ce que le jeton permet, sur quel dépôt, et jusqu'à quand.
3. L'adresse du formulaire où le coller, le nom exact du secret, et les dépôts qui le reçoivent.

L'humain copie la valeur d'un formulaire à l'autre, ou la donne à `gh` dans son propre terminal. Elle ne
passe jamais par la conversation. L'agent vérifie ensuite que le secret existe, par son nom :
`gh api /repos/<org>/<dépôt du site>/actions/secrets`, et `…/actions/organization-secrets` pour un secret de
l'organisation.

## À la fin

- L'adresse du site, et le résultat des vérifications ([§ 8.2](setup/README.fr.md#82-le-déploiement), [§ 8.3](setup/README.fr.md#83-linstallation-homologuée-et-seedfault-retiré)).
- Les dépôts créés, les réglages changés, et tout écart avec le plan.
- La date d'expiration de chaque jeton.
- Ce qui attend l'humain ([§ 8.4](setup/README.fr.md#84-la-check-list-dun-site-fini)).
