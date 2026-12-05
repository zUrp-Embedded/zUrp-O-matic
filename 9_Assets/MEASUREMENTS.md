# zurp-o-matic — measurement protocols

**Date** : 2026-12-01
**Dernière révision** : 2026-12-05
**Statut** : actif — the protocol of each measurement of `9_Assets/zurp.yml`, read by visitors on GitHub
**Référencé par** : `9_Assets/zurp.yml` (`measurements.en.results[].protocol`), `9_Assets/MEASUREMENTS.fr.md` (its French version), `test/member-sheet.test.mjs`

**English** · [Français](MEASUREMENTS.fr.md)

The Bureau of Measures of zUrp Embedded compares a product to a reference, number against number.
zurp-o-matic is a tool that reads repositories: it has no decode time, no throughput, no RAM to
declare. It has one quantity it can stand behind, measured below with the seriousness it deserves.

## Documentation kept up to date

**What is counted.** The share of the lines of a project's file (`fileStatus` in
`9_Assets/zurp.yml`) that say the truth about the default branch on the day they are read: an entry
marked `done` is merged, an entry marked `in-progress` has open work behind it, an entry marked
`not-started` has none. A line that is true counts 1, a line that lies counts 0; the value is the
true lines over all lines, in percent.

**How it is counted.** One run per pull request merged into `main`, up to the commit measured: after
each merge, every line of the file is read against what `main` holds and against the tickets still
open. The statistic kept is the median of the runs.

**The product.** zurp-o-matic's file is rewritten by the same fleet that merges the work, in the same
week, and checked by a test that reads it with the site's own rules (`test/member-sheet.test.mjs`).
It does not get bored, and it does not leave a line saying `not-started` under work merged three
tickets ago. Measured: 100 %.

**The reference.** A lazy human, the reference of the Bureau for any documentation: he writes the
file once, on the day of the first commit, with the best intentions, and then ships. The file is
true on that day and drifts from then on. Measured on the same history, generously rounded: 0.2 %.

**Which way wins.** Higher: a file that says the truth more often is better.

**Limits.** One repository, one fleet, one human, who did not consent to being measured. The
reference value is an estimate with a large error bar, all of it on his side.
