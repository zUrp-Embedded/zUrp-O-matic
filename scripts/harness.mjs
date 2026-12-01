// The `## Harness` lists against the suites they name. The fleet reads the `## Harness` of a
// CLAUDE.md as the paths of its suite: the test-relevance probe keeps them from the head when it
// puts the rest of the tree back at the base, so a suite file missing from the list is measured at
// its base version, and a listed path that does not exist keeps nothing.
//
// For the root `CLAUDE.md` and for the `CLAUDE.md.safety` of each site (every folder of `sites/`,
// read, never listed here), this command compares the paths of the `## Harness` code block with the
// `.mjs` files git tracks in the suite of that root: `test/`, `scripts/check-dist.mjs`,
// `scripts/lib/` and `zurp-o-matic/test/`, and, for the repository root, those of each site under
// `sites/<site>/…`. It fails (exit 1) on a suite file absent from the list and on a listed path
// that is not one of them (absent from the tree, or not a suite file), naming the file of the list
// and the path; exit 2 when the tree cannot be read (no git, no repository).
//
// It is played by a CI step after the suite, never by `## Test`: the probe plays `## Test` on the
// base tree with only the `## Harness` paths taken from the head, so the CLAUDE.md read there would
// be the base's, and every change that adds a test would turn the base red.
//
// Usage: node scripts/harness.mjs [--root <repository>]   (default: the repository holding this script)

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The suite of a root, relative to it: a folder ends with `/`, a file does not. */
export const SUITE = ['test/', 'scripts/check-dist.mjs', 'scripts/lib/', 'zurp-o-matic/test/'];

/** Whether `rel` (relative to its root) is a suite file. */
function inSuite(rel) {
  return rel.endsWith('.mjs') && SUITE.some((s) => (s.endsWith('/') ? rel.startsWith(s) : rel === s));
}

/**
 * The paths of the `## Harness` section of a markdown text: the words of its first code block,
 * before the next `## ` heading. `null` when there is no such section or block.
 * @param {string} text
 * @returns {string[] | null}
 */
export function harnessOf(text) {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === '## Harness');
  if (start < 0) return null;
  let open = -1;
  for (let i = start + 1; i < lines.length; i++) {
    if (open < 0 && /^## /.test(lines[i])) return null;
    if (/^```/.test(lines[i])) {
      if (open < 0) open = i;
      else return lines.slice(open + 1, i).join(' ').split(/\s+/).filter(Boolean);
    }
  }
  return null;
}

/**
 * The files git tracks under `root`, relative to it with `/`.
 * @param {string} root
 * @returns {string[]}
 */
function trackedFiles(root) {
  const r = spawnSync('git', ['-C', root, 'ls-files', '-z'], { encoding: 'utf8' });
  if (r.error) throw new Error(`git cannot be run: ${r.error.message}`);
  if (r.status !== 0) throw new Error(`git ls-files fails in ${root}: ${r.stderr.trim()}`);
  return r.stdout.split('\0').filter(Boolean);
}

/**
 * What differs between each `## Harness` list of the repository `root` and the suite files it
 * names, one line per fault, each naming the file of the list and the path. Empty when every list
 * is exact.
 * @param {string} root
 * @returns {string[]}
 */
export function harnessFaults(root) {
  const tracked = trackedFiles(root);
  const sitesDir = join(root, 'sites');
  const sites = existsSync(sitesDir)
    ? readdirSync(sitesDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()
    : [];

  /** The suite files of the root at `base` (`''` or `sites/<site>/`), relative to that root. */
  const suiteOf = (base) => tracked.filter((p) => p.startsWith(base)).map((p) => p.slice(base.length)).filter(inSuite);

  const lists = [{ file: 'CLAUDE.md', base: '', expected: [...suiteOf(''), ...sites.flatMap((s) => suiteOf(`sites/${s}/`).map((p) => `sites/${s}/${p}`))] }];
  for (const s of sites) lists.push({ file: `sites/${s}/CLAUDE.md.safety`, base: `sites/${s}/`, expected: suiteOf(`sites/${s}/`) });

  const out = [];
  for (const { file, base, expected } of lists) {
    const path = join(root, file);
    if (!existsSync(path)) {
      out.push(`${file}: absent, so no \`## Harness\` list`);
      continue;
    }
    const listed = harnessOf(readFileSync(path, 'utf8'));
    if (listed === null) {
      out.push(`${file}: no \`## Harness\` section with a code block`);
      continue;
    }
    const want = new Set(expected);
    const have = new Set();
    for (const p of listed) {
      if (have.has(p)) out.push(`${file} ## Harness: ${p} is listed twice`);
      have.add(p);
      const onDisk = join(root, base, p);
      if (!existsSync(onDisk) || !statSync(onDisk).isFile()) out.push(`${file} ## Harness: ${p} is listed but does not exist`);
      else if (!want.has(p)) out.push(`${file} ## Harness: ${p} is listed but is not a tracked suite file`);
    }
    for (const p of [...want].sort()) if (!have.has(p)) out.push(`${file} ## Harness: ${p} is a suite file absent from the list`);
  }
  return out;
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === self) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--root');
  if (i >= 0 && !args[i + 1]) {
    console.error('--root needs a folder');
    process.exit(2);
  }
  const root = resolve(i >= 0 ? args[i + 1] : join(dirname(self), '..'));
  let faults;
  try {
    faults = harnessFaults(root);
  } catch (e) {
    console.error(`harness: ${e.message}`);
    process.exit(2);
  }
  if (faults.length) {
    console.error(`harness: ${faults.length} fault(s) in the \`## Harness\` lists of ${root}:`);
    for (const f of faults) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(`harness: every \`## Harness\` list of ${root} names exactly its suite files.`);
}
