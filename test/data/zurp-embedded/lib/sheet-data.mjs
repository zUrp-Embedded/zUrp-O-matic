// The three optional data of a product sheet that the page « Bureau of Measures » reads: its
// measurements (`measurements`), the state of its file (`fileStatus`) and its install command
// (`installCommand`). The engine passes them on as the sheet writes them (`type: opaque` in
// zurp-o-matic.yml: it checks nothing of them); they are validated HERE, by the site's
// interpretation (src/lib/interpretation.mjs), during the read of the catalog and again when
// the site renders: what is published of them is each product's `measurements`, `fileStatus` and
// `installCommand` as src/data/catalog.ts and scripts/check-dist.mjs read the catalog.
//
// THE RULE (the brief of ticket #7, § 7): an invalid sheet skips the product, an invalid SECONDARY
// datum skips only that datum. Nothing here ever skips a product: a measurement, a set of
// conditions or an entry of the file status that is wrong is left out, and each problem — naming
// the repository, the field and the item — is a problem of the interpretation (`org-left-out`),
// which the catalog report prints with the engine's other problems. The sheet's own fields are
// validated by the engine (zurp-o-matic/catalog/schema.mjs), which only lets these three keys in.
//
// A sheet is read as written (the engine reads it without YAML's dates and its numbers that are not
// finite): an unquoted date is its text, an unquoted `.inf` or `.nan` its text — not a number, so a
// value written so is left out like any other text where a number is due, named as written.
//
// The model, field by field (the norm the product repositories follow: § 5 of
// content/readme-kit/guide.md, « La fiche du produit »):
//   measurements:            one set of measurements
//     illustrative           optional, a boolean (absent: false) — `true`: the set is test data, not
//                            measurements (the charter rév. C, § 8); the page says so and stamps
//                            nothing MEASURED. Anything but a boolean leaves out the whole set: a
//                            set of test data must never be published as measured (MET-04, P0)
//     conditions:            what they were measured on — all five required:
//       machine              text
//       runs                 the number of runs, an integer ≥ 1
//       statistic            the statistic kept (« median »), text
//       date                 YYYY-MM-DD, quoted or not (the engine gives it as written)
//       commit               the commit measured, 7 to 40 hexadecimal digits, as a text
//     results:               a non-empty list; each one:
//       quantity             what is measured, text
//       value                a finite number
//       unit                 text
//       protocol             a path in the product's repository (`BENCHMARKS.md#decode`, no leading
//                            /, no . or .. segment) or an `https://` URL. Never read, never checked
//                            to exist: it is a reference the page turns into a link (`protocol.url`)
//       reference            optional — a comparison, all three required:
//         name               the reference project, text
//         value              its value in the same unit, a number
//         better             `lower` or `higher`: which way wins
//   fileStatus:              a non-empty list of { state, text }, `state` one of FILE_STATES
//   installCommand:          text
// Each of the three may be written by language (ticket #134): a table of language tags, each its
// datum, judged alone (src/lib/interpretation.mjs, sheetDataOf) — a language that is wrong is left
// out alone, the others published, each shown to the reader of its language.
//
// THE GAP IS DEDUCED, NEVER DECLARED (§ 4 and § 8 of the brief: it never contradicts the two
// values). With a reference, the built catalog carries `comparison.factor` ≥ 1 (the larger value
// over the smaller) and `comparison.winner`: `product`, `reference`, or `tie` when the two values
// are equal (factor 1). The factor is a ratio, so a comparison needs two values > 0; a measurement
// that compares a value ≤ 0 is left out. Without a reference: `comparison: null`. A measurement or
// a reference that declares a deduced key (DEDUCED) is left out, like any key it does not know —
// the measurement-level counterpart of the engine's DEDUCED (zurp-o-matic/catalog/fields.mjs), which
// skips the product for a field of the sheet.
//
// A set whose conditions are absent or wrong is left out whole: a measurement without the
// conditions it was measured in cannot be read. A set whose every result is left out publishes
// nothing (`measurements: null`).

import { langEntries } from '../../../../zurp-o-matic/catalog/languages.mjs';

export const FILE_STATES = ['done', 'in-progress', 'not-started', 'out-of-scope'];
/** The three data of the « Bureau of Measures »: the opaque fields of zurp-o-matic.yml this module judges. */
export const SHEET_DATA = Object.freeze(['measurements', 'fileStatus', 'installCommand']);
export const BETTER = ['lower', 'higher'];

const CONDITION_FIELDS = ['machine', 'runs', 'statistic', 'date', 'commit'];
const SET_FIELDS = ['illustrative', 'conditions', 'results'];
const RESULT_FIELDS = ['quantity', 'value', 'unit', 'protocol', 'reference'];
const REFERENCE_FIELDS = ['name', 'value', 'better'];
const ENTRY_FIELDS = ['state', 'text'];
/** Keys a measurement or its reference may not declare: what the site deduces. */
const DEDUCED = {
  factor: 'the factor is deduced from the two values',
  winner: 'the side that wins is deduced from the two values and `better`',
  gap: 'the gap is deduced from the two values',
  comparison: 'the comparison is deduced from `reference`',
};
const SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

const isText = (v) => typeof v === 'string' && v.trim() !== '';
const isMapping = (v) => v !== null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date);
const show = (v) => (v === undefined ? '(missing)' : v instanceof Date ? v.toISOString() : typeof v === 'number' && !Number.isFinite(v) ? String(v) : JSON.stringify(v));

/** The problems of the keys of `obj` outside `allowed` (deduced keys with their reason). */
function keyProblems(obj, allowed) {
  const problems = [];
  for (const key of Object.keys(obj)) {
    if (DEDUCED[key]) problems.push(`\`${key}\`: not allowed (${DEDUCED[key]})`);
    else if (!allowed.includes(key)) problems.push(`\`${key}\`: unknown field`);
  }
  return problems;
}

/** A calendar date YYYY-MM-DD, from its text as written (or a Date); null when it is none. */
function calendarDate(v) {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v.toISOString().slice(0, 10);
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return null;
  const d = new Date(`${v.trim()}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v.trim() ? v.trim() : null;
}

/**
 * The link a protocol reference becomes, or why it is not one. A path is in the product's
 * repository (relative to its root), linked where GitHub shows it; an `https://` URL is kept.
 * @param {unknown} ref
 * @param {string} repoUrl
 * @returns {{ url: string } | { problem: string }}
 */
export function protocolLink(ref, repoUrl) {
  if (!isText(ref)) return { problem: `${show(ref)} is not a path in the repository or an https:// URL` };
  const r = ref.trim();
  if (/\s|\\/.test(r)) return { problem: `${JSON.stringify(r)} holds a space or a backslash` };
  if (SCHEME.test(r) || r.startsWith('//')) {
    let u = null;
    try {
      u = new URL(r);
    } catch {}
    if (!u || u.protocol !== 'https:' || !u.hostname || !r.toLowerCase().startsWith('https://')) {
      return { problem: `${JSON.stringify(r)} is not an https:// URL` };
    }
    return { url: r };
  }
  const cut = r.search(/[#?]/);
  const path = cut === -1 ? r : r.slice(0, cut);
  const suffix = cut === -1 ? '' : r.slice(cut);
  if (path === '' || path.startsWith('/') || path.split('/').some((s) => s === '' || s === '.' || s === '..')) {
    return { problem: `${JSON.stringify(r)} must be a path inside the repository (a file named, no leading /, no . or ..) or an https:// URL` };
  }
  const blob = `${repoUrl.replace(/\/+$/, '')}/blob/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`;
  return { url: `${blob}${suffix.includes('#') ? suffix.slice(suffix.indexOf('#')) : ''}` };
}

/**
 * The deduced gap of a measurement to its reference: the factor (≥ 1, the larger value over the
 * smaller) and the side that wins. Both values must be > 0.
 * @param {number} value the product's
 * @param {number} reference the reference's
 * @param {'lower' | 'higher'} better
 * @returns {{ factor: number, winner: 'product' | 'reference' | 'tie' }}
 */
export function deducedGap(value, reference, better) {
  const factor = Math.max(value, reference) / Math.min(value, reference);
  if (value === reference) return { factor: 1, winner: 'tie' };
  const productLower = value < reference;
  return { factor, winner: productLower === (better === 'lower') ? 'product' : 'reference' };
}

/** The conditions of a set, or their problems. */
function readConditions(c) {
  if (!isMapping(c)) return { problems: ['`conditions`: missing, or not a mapping of machine, runs, statistic, date, commit'] };
  const problems = keyProblems(c, CONDITION_FIELDS).map((p) => `\`conditions\`: ${p}`);
  for (const f of ['machine', 'statistic']) if (!isText(c[f])) problems.push(`\`conditions.${f}\`: must be a non-empty text`);
  if (!Number.isInteger(c.runs) || c.runs < 1) problems.push(`\`conditions.runs\`: ${show(c.runs)} is not a number of runs (an integer ≥ 1)`);
  const date = calendarDate(c.date);
  if (date === null) problems.push(`\`conditions.date\`: ${show(c.date)} is not a date YYYY-MM-DD`);
  if (typeof c.commit !== 'string' || !/^[0-9a-f]{7,40}$/i.test(c.commit.trim())) {
    problems.push(`\`conditions.commit\`: ${show(c.commit)} is not a commit (7 to 40 hexadecimal digits, written as a text: quote it)`);
  }
  if (problems.length) return { problems };
  return {
    conditions: { machine: c.machine.trim(), runs: c.runs, statistic: c.statistic.trim(), date, commit: c.commit.trim() },
    problems,
  };
}

/** One result, or its problems. */
function readResult(m, repoUrl) {
  if (!isMapping(m)) return { problems: ['not a mapping of quantity, value, unit, protocol (and reference)'] };
  const problems = keyProblems(m, RESULT_FIELDS);
  if (!isText(m.quantity)) problems.push('`quantity`: must be a non-empty text');
  if (typeof m.value !== 'number' || !Number.isFinite(m.value)) problems.push(`\`value\`: ${show(m.value)} is not a number`);
  if (!isText(m.unit)) problems.push('`unit`: must be a non-empty text');
  let protocol = null;
  if (m.protocol === undefined || m.protocol === null || (typeof m.protocol === 'string' && m.protocol.trim() === '')) {
    problems.push('`protocol`: missing — no protocol, no line');
  }
  else {
    const link = protocolLink(m.protocol, repoUrl);
    if ('problem' in link) problems.push(`\`protocol\`: ${link.problem}`);
    else protocol = { ref: m.protocol.trim(), url: link.url };
  }
  let comparison = null;
  if ('reference' in m) {
    const r = m.reference;
    if (!isMapping(r)) problems.push('`reference`: must be a mapping of name, value, better');
    else {
      const own = keyProblems(r, REFERENCE_FIELDS).map((p) => `\`reference\`: ${p}`);
      if (!isText(r.name)) own.push('`reference.name`: missing, or not a non-empty text');
      if (typeof r.value !== 'number' || !Number.isFinite(r.value)) own.push(`\`reference.value\`: ${show(r.value)} is not a number`);
      if (!BETTER.includes(r.better)) own.push(`\`reference.better\`: ${show(r.better)} is not one of: ${BETTER.join(', ')}`);
      if (!own.length && typeof m.value === 'number' && (m.value <= 0 || r.value <= 0)) {
        own.push(`\`reference\`: a comparison needs two values > 0 (the factor is a ratio), not ${show(m.value)} and ${show(r.value)}`);
      }
      problems.push(...own);
      if (!problems.length) comparison = { name: r.name.trim(), value: r.value, better: r.better, ...deducedGap(m.value, r.value, r.better) };
    }
  }
  if (problems.length) return { problems };
  return { result: { quantity: m.quantity.trim(), value: m.value, unit: m.unit.trim(), protocol, comparison }, problems };
}

/** The set of measurements, or null; every problem pushed to `out`. */
function readMeasurements(set, repoUrl, out) {
  if (!isMapping(set)) {
    out.push('field `measurements`: not a mapping of conditions and results — not published');
    return null;
  }
  const own = keyProblems(set, SET_FIELDS).map((p) => `field \`measurements\`: ${p}`);
  const { conditions, problems: cond } = readConditions(set.conditions);
  own.push(...cond.map((p) => `field \`measurements\`: ${p}`));
  if (!Array.isArray(set.results) || set.results.length === 0) own.push('field `measurements`: `results`: must be a non-empty list of measurements');
  if ('illustrative' in set && typeof set.illustrative !== 'boolean') own.push(`field \`measurements\`: \`illustrative\`: ${show(set.illustrative)} is not true or false`);
  if (own.length) {
    out.push(...own.map((p) => `${p} — no measurement published`));
    return null;
  }
  const results = [];
  set.results.forEach((m, i) => {
    const { result, problems } = readResult(m, repoUrl);
    const label = isMapping(m) && isText(m.quantity) ? ` (${JSON.stringify(m.quantity.trim())})` : '';
    if (result) results.push(result);
    else out.push(`field \`measurements\`, result ${i + 1}${label}: ${problems.join('; ')} — not published`);
  });
  return results.length ? { illustrative: set.illustrative === true, conditions, results } : null;
}

/** The entries of the file status, or null; every problem pushed to `out`. */
function readFileStatus(list, out) {
  if (!Array.isArray(list) || list.length === 0) {
    out.push('field `fileStatus`: must be a non-empty list of { state, text } — not published');
    return null;
  }
  const entries = [];
  list.forEach((e, i) => {
    const problems = isMapping(e) ? keyProblems(e, ENTRY_FIELDS) : ['not a mapping of state and text'];
    if (isMapping(e)) {
      if (!FILE_STATES.includes(e.state)) problems.push(`\`state\`: ${show(e.state)} is not one of: ${FILE_STATES.join(', ')}`);
      if (!isText(e.text)) problems.push('`text`: must be a non-empty text');
    }
    if (problems.length) out.push(`field \`fileStatus\`, entry ${i + 1}: ${problems.join('; ')} — not published`);
    else entries.push({ state: e.state, text: e.text.trim() });
  });
  return entries.length ? entries : null;
}

/**
 * The three optional data of a valid sheet, as the built catalog carries them, and what was left
 * out of them — each problem prefixed by `where` (the repository and its sheet). Never throws.
 * @param {Record<string, unknown>} sheet the three data of a product, as the engine passes them on (an
 *   absent one is not a key)
 * @param {{ repoUrl: string, where: string }} product
 * @returns {{ measurements: null | { illustrative: boolean, conditions: { machine: string, runs: number, statistic: string, date: string, commit: string }, results: Array<{ quantity: string, value: number, unit: string, protocol: { ref: string, url: string }, comparison: null | { name: string, value: number, better: 'lower' | 'higher', factor: number, winner: 'product' | 'reference' | 'tie' } }> }, fileStatus: null | Array<{ state: string, text: string }>, installCommand: string | null, problems: string[] }}
 */
export function readSheetData(sheet, { repoUrl, where }) {
  const problems = [];
  const measurements = 'measurements' in sheet ? readMeasurements(sheet.measurements, repoUrl, problems) : null;
  const fileStatus = 'fileStatus' in sheet ? readFileStatus(sheet.fileStatus, problems) : null;
  let installCommand = null;
  if ('installCommand' in sheet) {
    if (isText(sheet.installCommand)) installCommand = sheet.installCommand.trim();
    else problems.push('field `installCommand`: must be a non-empty text — not published');
  }
  return { measurements, fileStatus, installCommand, problems: problems.map((p) => `${where}: ${p}`) };
}

/**
 * The schema of the three data as the pages read them, once interpreted: what readSheetData returns
 * is checked against it where the site interprets the catalog (src/lib/interpretation.mjs,
 * `withInterpretation`, called by src/data/catalog.ts and scripts/check-dist.mjs) — the collection
 * of the engine carries them as written. Every key the pages read is declared here, and a datum that
 * does not satisfy it fails the build, naming the product. `z` is given (astro/zod).
 * @param {typeof import('astro/zod').z} z
 */
export function sheetDataSchema(z) {
  // A datum the sheet writes by language (ticket #134): a table of its languages (every key a language
  // tag), each its datum as judged (interpretation.mjs, sheetDataOf) — never empty: a datum with no
  // language left is null. A datum off the schema is named at its place (`measurements.fr.results`).
  const byLanguage = (schema) => {
    const table = z.record(z.string(), schema);
    return z
      .unknown()
      .transform((value, ctx) => {
        const parsed = (langEntries(value) === null ? schema : table).safeParse(value);
        if (parsed.success) return parsed.data;
        for (const issue of parsed.error.issues) ctx.issues.push({ code: 'custom', message: issue.message, path: issue.path, input: value });
        return z.NEVER;
      })
      .nullable();
  };
  return {
    measurements: byLanguage(
      z.object({
        illustrative: z.boolean(),
        conditions: z.object({ machine: z.string(), runs: z.number().int(), statistic: z.string(), date: z.string(), commit: z.string() }),
        results: z.array(
          z.object({
            quantity: z.string(),
            value: z.number(),
            unit: z.string(),
            protocol: z.object({ ref: z.string(), url: z.string() }),
            comparison: z
              .object({
                name: z.string(),
                value: z.number(),
                better: z.enum(/** @type {[string, ...string[]]} */ ([...BETTER])),
                factor: z.number(),
                winner: z.enum(['product', 'reference', 'tie']),
              })
              .nullable(),
          }),
        ),
      }),
    ),
    fileStatus: byLanguage(z.array(z.object({ state: z.enum(/** @type {[string, ...string[]]} */ ([...FILE_STATES])), text: z.string() }))),
    installCommand: byLanguage(z.string()),
  };
}
