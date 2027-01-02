# zurp-o-matic — measurement protocols

**Date** : 2026-12-01
**Dernière révision** : 2026-12-30
**Statut** : actif — the protocol of each measurement of `9_Assets/zurp.yml`, read by visitors on GitHub
**Référencé par** : `9_Assets/zurp.yml` (`measurements.en.results[].protocol`), `9_Assets/MEASUREMENTS.fr.md` (its French version), `README.md`, `test/member-sheet.test.mjs`

**English** · [Français](MEASUREMENTS.fr.md)

## Time to put an organisation's site online

| Item | Value |
|---|---|
| Quantity | Time between the start of the work and the organisation's site online: time elapsed for the product, working hours for the reference |
| Unit | h |
| Better | Lower |
| Product | Agent with zurp-o-matic |
| Reference | Human without zurp-o-matic |

### Conditions

| Condition | Value |
|---|---|
| Machine | 1 agent with zurp-o-matic, against 1 human without zurp-o-matic |
| Runs | 1 |
| Statistic | single reading |
| Date | 2026-12-30 |
| Commit | `ec16044499a5824fdf3f093d5caaf20d19f80341` |

### Counting rule

| Count | Value |
|---|---|
| Start, product | Clone of the public repository of zurp-o-matic |
| Start, reference | Start of the observation of the GitHub account |
| End, product | Complete site online, its products published |
| End, reference | End of the observation, if the site is not finished before |
| Time counted, product | Time elapsed, pauses included |
| Time counted, reference | Working hours, leave deducted |
| Working hours per year, reference | 1,607 h − 7 h = 1,600 h: the [legal annual working time in France](https://www.service-public.gouv.fr/particuliers/vosdroits/F1911), without the [solidarity day](https://code.travail.gouv.fr/code-du-travail/l3133-8) (pages in French) |
| Result of a run, product | End − start, in hours |
| Result of a run, reference | Years observed × 1,600 h |

### Method

1. Give the agent the address of the public repository and an empty GitHub organisation, without help on the engine.
2. Note the time of the clone.
3. Let the agent follow the setup guide, write the site, deploy it and add the projects.
4. Note the time at which the complete site is online.
5. Convert the duration to hours, rounded to one decimal.
6. For the reference, note the duration observed, in years, and the state of the site at the end.
7. Convert the duration observed to working hours, at 1,600 h per year.

### Product

| Item | Value |
|---|---|
| Site | [Lyondon Finest Metro Service](https://lyondon-finest-metro-service.github.io/), fictional organisation |
| Code of the site | [lyondon-finest-metro-service.github.io](https://github.com/Lyondon-Finest-Metro-Service/lyondon-finest-metro-service.github.io) |
| Starting point | Public repository cloned, empty GitHub organisation |
| Help on the engine | None |
| Not done by the agent | Creation of the organisation, of the two tokens and of their secrets |
| Version of the engine | Installed in `v1.0.0`, updated to `v1.0.1` during the test |
| Start, end | 12:34, 13:45 approximately |
| Duration | 1 h 11, or 1.2 h |
| State at the end | Site online, 5 products: 4 projects created for the test, and seedfault |
| Files of the engine modified | 0 |

### Reference

| Item | Value |
|---|---|
| Name | Human without zurp-o-matic |
| Sample | 1 human, 1 GitHub account |
| Duration observed | 3 years |
| Working hours per year | 1,600 h |
| Duration counted | 3 × 1,600 = 4,800 h |
| State at the end | Site still under construction |
| Origin of the value | Calculation, from the duration observed |

### Result

| Side | Value |
|---|---|
| Agent with zurp-o-matic | 1.2 h, site online |
| Human without zurp-o-matic | 4,800 h, site still under construction |

### Limits

- Sample: 1 run on each side.
- The two sides are not counted the same way: the product in time elapsed, pauses included; the reference in working hours, leave deducted.
- Two variables change at the same time: who does the work, and the tool.
- The agent had read part of the engine's code before the start.
- The measurement of the reference was interrupted by the delivery of the engine.
- The working hours of the reference are calculated from the legal annual working time, not recorded.
- The value of the reference covers the duration observed, not the duration to a finished site.
