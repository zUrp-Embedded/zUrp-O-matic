// What each published member keeps of the README kit, and how far it is from it. The kit
// (../readme-kit.mjs) gives every member three things to copy ONCE and never touch again: the header
// block of its README (readme-kit/repos/<slug>.md), the footer block of its README
// (readme-kit/footer.md) and the workflow that signals the site when the member changes
// (readme-kit/<the workflow's name>, written only when the site's repository is known: `siteRepo` of
// ../config.mjs). Nobody sees a member that never pasted them, or edited them: this module does.
//
// READ AT THE BUILD, CHECKED AFTER THE KIT. The build reads, for each PUBLISHED member (a product of
// the catalog: a repository without a valid sheet is no member), its README.md and its signal
// workflow (MEMBER_FILES), through the backend it reads everything else with (readRepoFiles of
// read.mjs): two requests of the contents endpoint per member and per build on GitHub, a 404 is
// « absent ». Nothing else of the member is read for this. The loader keeps them BESIDE the snapshot,
// in MEMBER_FILES_NAME, never in it: the snapshot is published in the repository of the organisation
// README, the members' READMEs have no business there, and its contract does not change. The kit,
// which renders the reference blocks and the reference workflow with the organisation's templates,
// then compares (memberKitProblems): a member out of step is a problem of kind `member-kit`
// (problems.mjs), a NOTICE — it leaves nothing out of the publication and never fails the build, the
// strict mode included: a member's README is not the catalog's. The notices go to the kit's log and,
// on GitHub Actions, to the job summary of the build job (report.mjs, memberKitReport).
//
// COMPARED AS IS. The kit says « pasted as is, never edited »: a difference is a gap, even in a
// comment, even in the line endings. A workflow is compared whole with the reference. A block of
// the README must appear in it whole (the rendered block, without its leading and trailing
// whitespace); when it does not, the block is « edited » if the README holds its first or its last line
// (its opening or its closing comment, in the engine's and Astronomics' templates), « absent »
// otherwise. An organisation that wants its workflow translated or adapted replaces the template
// (`signal-workflow.md` in its folder of templates): its own is then the reference.
//
// THE ENGINE NEVER WRITES IN A MEMBER. It reads, it says; the human fixes the member.

import { readRepoFiles } from './read.mjs';
import { problem } from './problems.mjs';

/** The README of a member repository, at its root. */
export const README = 'README.md';
/**
 * The workflow of a member repository that signals the site, where the members of both
 * organisations of the engine already keep it (.github/workflows/deploy.yml of the site names it).
 */
export const SIGNAL_WORKFLOW = '.github/workflows/zurp-site.yml';
/** The event the signal sends to the site's repository (`repository_dispatch` of its deployment). */
export const SIGNAL_EVENT = 'zurp-catalog';
/** The organisation secret the signal sends it with: a token allowed to dispatch on the site's repository. */
export const SIGNAL_SECRET = 'ZURP_SITE_DISPATCH';
/** The files of a member the build reads for the kit, and nothing else: two requests per member. */
export const MEMBER_FILES = Object.freeze([README, SIGNAL_WORKFLOW]);
/** Where the loader keeps them, beside the snapshot (.zurp-catalog/): never published. */
export const MEMBER_FILES_NAME = 'member-files.json';

/** The name of a product's repository: the last segment of its URL (`repo`). */
const repoName = (product) => String(product.repo).replace(/\/+$/, '').split('/').pop();

/**
 * The files of the kit of every published member, as the backend reads them: each its text (UTF-8,
 * as written) or null when absent. A failed read (anything but a 404) throws, like every read.
 * @param {{ readFile(repo: string, path: string): Promise<Buffer | null> }} backend
 * @param {Array<{ slug: string, repo: string }>} products the products of the catalog
 * @returns {Promise<{ paths: string[], members: Array<{ slug: string, repo: string, files: Record<string, string | null> }> }>}
 */
export async function readMemberFiles(backend, products) {
  const members = [];
  for (const p of products) {
    const repo = repoName(p);
    members.push({ slug: p.slug, repo, files: await readRepoFiles(backend, repo, MEMBER_FILES) });
  }
  return { paths: [...MEMBER_FILES], members };
}

/**
 * The files of the members as the loader kept them (`text`: the content of MEMBER_FILES_NAME).
 * Throws when they are not of this module's shape — never read askew.
 * @param {string} text
 * @param {string} file for the message
 */
export function parseMemberFiles(text, file) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (e) {
    throw new Error(`${file}: unreadable JSON (${String(e?.message ?? e).split('\n')[0]}) — rebuild the site`);
  }
  const ok =
    data !== null &&
    typeof data === 'object' &&
    Array.isArray(data.paths) &&
    data.paths.length === MEMBER_FILES.length &&
    MEMBER_FILES.every((p, i) => data.paths[i] === p) &&
    Array.isArray(data.members) &&
    data.members.every(
      (m) =>
        m !== null &&
        typeof m === 'object' &&
        typeof m.slug === 'string' &&
        typeof m.repo === 'string' &&
        m.files !== null &&
        typeof m.files === 'object' &&
        MEMBER_FILES.every((p) => Object.hasOwn(m.files, p) && (m.files[p] === null || typeof m.files[p] === 'string')),
    );
  if (!ok) throw new Error(`${file}: not the files of the members this engine reads (${MEMBER_FILES.join(', ')}) — rebuild the site`);
  return data;
}

/**
 * Where block `block` (the kit's, rendered) stands in `readme`: `same` (in it whole), `edited` (its
 * first or its last line is in it, not the whole block) or `absent`.
 * @param {string} readme
 * @param {string} block
 * @returns {'same' | 'edited' | 'absent'}
 */
export function blockState(readme, block) {
  const whole = block.trim();
  if (readme.includes(whole)) return 'same';
  const lines = whole.split('\n').map((l) => l.trim()).filter(Boolean);
  const held = new Set(readme.split('\n').map((l) => l.trim()));
  return lines.length && (held.has(lines[0]) || held.has(lines.at(-1))) ? 'edited' : 'absent';
}

/**
 * The notices of the members out of step with the kit (`member-kit`, problems.mjs), member by member
 * in the order given: its signal workflow (when there is a reference: null when the site's
 * repository is unknown, no workflow is checked), then the header and the footer blocks of its README.
 * @param {Array<{ slug: string, repo: string, files: Record<string, string | null> }>} members
 * @param {{
 *   header: (slug: string) => { file: string, text: string } | null,
 *   footer: { file: string, text: string },
 *   workflow: { file: string, text: string } | null,
 * }} kit the kit's files: each its name in the kit and its text
 */
export function memberKitProblems(members, { header, footer, workflow }) {
  const out = [];
  for (const m of members) {
    const where = `repository ${m.repo}`;
    if (workflow) {
      const text = m.files[SIGNAL_WORKFLOW];
      if (text === null) {
        out.push(
          problem('member-kit', {
            repo: m.repo,
            file: SIGNAL_WORKFLOW,
            message: `${where}: no ${SIGNAL_WORKFLOW} — the site is not signalled when the repository changes; copy ${workflow.file} of the README kit there, as is`,
          }),
        );
      } else if (text !== workflow.text) {
        out.push(
          problem('member-kit', {
            repo: m.repo,
            file: SIGNAL_WORKFLOW,
            message: `${where}: ${SIGNAL_WORKFLOW} differs from ${workflow.file} of the README kit — copy it again, as is`,
          }),
        );
      }
    }
    const readme = m.files[README];
    for (const [name, block] of [['header', header(m.slug)], ['footer', footer]]) {
      if (!block) continue;
      const state = readme === null ? 'no-readme' : blockState(readme, block.text);
      if (state === 'same') continue;
      const message =
        state === 'no-readme'
          ? `${where}: no ${README} — its ${name} block (${block.file} of the README kit) is not pasted`
          : state === 'absent'
            ? `${where}, ${README}: no ${name} block — paste ${block.file} of the README kit once, as is`
            : `${where}, ${README}: its ${name} block differs from ${block.file} of the README kit — paste it again, as is`;
      out.push(problem('member-kit', { repo: m.repo, file: README, field: name, message }));
    }
  }
  return out;
}
