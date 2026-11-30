// The one model of a problem of the catalog: every gap the engine finds between what a member
// repository holds and what the catalog publishes — a product skipped, a release ignored, a part of
// a manual not published, what the organisation's interpretation does not publish
// (interpretation.mjs), and what the comparison with the snapshot published the time before finds
// (compare.mjs). The snapshot keeps them in ONE list
// (`problems`, loader.mjs), the report renders that list (report.mjs), the strict mode of the
// organisation (`strict` of zurp-o-matic.yml) fails the build on it.
//
// A problem is
//   { kind, severity, repo, release, file, field, message }
//   kind      what happened, one of KINDS below;
//   severity  what is not published because of it, the kind's (KINDS): never chosen by the emitter;
//   repo      the member repository (its name, as the organisation lists it; for the comparison, the
//             slug of the product the published snapshot holds);
//   release   the tag of the release the file is attached to, or null;
//   file      the file of the repository (or of the release) the problem is in, or null;
//   field     the field of that file, or null;
//   message   the sentence the build log prints: it names its place itself (repository, release,
//             file, field), as the report has always printed it, so it reads alone.
//
// THE SEVERITIES say what is left out of the publication:
//   unpublished  a product is not published (skipped this build, or gone since the last one);
//   partial      a product is published without one of its parts (a release, a file or an image of
//                its manual, a part the organisation's interpretation leaves out);
//   notice       nothing is left out: published as written, or a comparison that says something.
//
// THE TABLE of what each kind means, and its severity:
//   product-skipped        unpublished  its sheet or its poster is invalid (read.mjs)
//   release-ignored        partial      a release whose published_at cannot be read (read.mjs)
//   org-left-out           partial      the organisation's interpretation leaves a part of it out (interpretation.mjs)
//   org-notice             notice       the organisation's interpretation says something, nothing left out (interpretation.mjs)
//   manual-left-out        partial      a file or an image of its manual is not published (manual.mjs)
//   product-gone           unpublished  in the published snapshot, not in this catalog (compare.mjs)
//   release-receded        notice       its latest release is older than the published one, or gone (compare.mjs)
//   comparison-impossible  notice       the published snapshot cannot be read (compare.mjs)

/** The severities, from the gravest. */
export const SEVERITIES = /** @type {const} */ (['unpublished', 'partial', 'notice']);

/** Each kind of problem and its severity (the table above). */
export const KINDS = Object.freeze({
  'product-skipped': 'unpublished',
  'release-ignored': 'partial',
  'org-left-out': 'partial',
  'org-notice': 'notice',
  'manual-left-out': 'partial',
  'product-gone': 'unpublished',
  'release-receded': 'notice',
  'comparison-impossible': 'notice',
});

/**
 * The kinds an organisation's interpretation reports (interpretation.mjs): never `unpublished` —
 * leaving a product out is the engine's decision, on its sheet.
 */
export const ORGANISATION_KINDS = Object.freeze(['org-left-out', 'org-notice']);

/**
 * A problem of `kind`, its severity the table's.
 * @param {keyof typeof KINDS} kind
 * @param {{ repo: string, release?: string | null, file?: string | null, field?: string | null, message: string }} where
 */
export function problem(kind, { repo, release = null, file = null, field = null, message }) {
  if (!Object.hasOwn(KINDS, kind)) throw new Error(`zurp-o-matic: no kind of problem ${JSON.stringify(kind)}`);
  return { kind, severity: KINDS[kind], repo, release, file, field, message };
}

/**
 * The field a problem's text names, by the convention of the checks of a sheet and of a manifest
 * (schema.mjs `issueProblems`; an organisation's interpretation may use it too): `field \`<field>\`: …`; null for
 * a text that names none.
 * @param {string} text
 */
export function fieldOf(text) {
  const m = /^field `([^`]+)`:/.exec(text);
  return m ? m[1] : null;
}

const isText = (v) => typeof v === 'string' && v !== '';
const textOrNull = (v) => v === null || isText(v);

/**
 * Why `p` is not a problem of this model, or null when it is one (read back from a snapshot,
 * loader.mjs).
 * @param {unknown} p
 */
export function problemShapeError(p) {
  if (p === null || typeof p !== 'object' || Array.isArray(p)) return 'not an object';
  const keys = ['kind', 'severity', 'repo', 'release', 'file', 'field', 'message'];
  const extra = Object.keys(p).filter((k) => !keys.includes(k));
  if (extra.length) return `unknown key(s) ${extra.join(', ')}`;
  if (!Object.hasOwn(KINDS, p.kind)) return `unknown kind ${JSON.stringify(p.kind ?? null)}`;
  if (p.severity !== KINDS[p.kind]) return `severity ${JSON.stringify(p.severity ?? null)}, the kind ${p.kind} is ${KINDS[p.kind]}`;
  if (!isText(p.repo) || !isText(p.message)) return 'without its repository or its message';
  if (!textOrNull(p.release) || !textOrNull(p.file) || !textOrNull(p.field)) return '`release`, `file` and `field` must each be a text or null';
  return null;
}
