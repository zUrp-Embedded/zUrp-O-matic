// The `## Harness` list against the suite it names. The fleet reads the `## Harness` of a CLAUDE.md
// as the paths of its suite: the test-relevance probe keeps them from the head when it puts the rest
// of the tree back at the base, so a suite file missing from the list is measured at its base
// version, and a listed path that does not exist keeps nothing.
//
// For the root `CLAUDE.md`, this command compares the paths of the `## Harness` code block with the
// `.mjs` files git tracks in the suite: `test/` (its data included) and `zurp-o-matic/test/`. It
// fails (exit 1) on a suite file absent from the list and on a listed path that is not one of them
// (absent from the tree, or not a suite file), naming the file of the list and the path; exit 2
// when the tree cannot be read (no git, no repository).
//
// It is played by a CI step after the suite, never by `## Test`: the probe plays `## Test` on the
// base tree with only the `## Harness` paths taken from the head, so the CLAUDE.md read there would
// be the base's, and every change that adds a test would turn the base red.
//
// Usage: node scripts/harness.mjs [--root <repository>]   (default: the repository holding this script)

import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The suite, relative to the root: each a folder. */
export const SUITE = ['test/', 'zurp-o-matic/test/'];

/** Whether `rel` (relative to the root) is a suite file. */
function inSuite(rel) {
  return rel.endsWith('.mjs') && SUITE.some((s) => rel.startsWith(s));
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
 * What differs between the `## Harness` list of the repository `root` and the suite files it
 * names, one line per fault, each naming the file of the list and the path. Empty when the list is
 * exact.
 * @param {string} root
 * @returns {string[]}
 */
export function harnessFaults(root) {
  const file = 'CLAUDE.md';
  const path = join(root, file);
  if (!existsSync(path)) return [`${file}: absent, so no \`## Harness\` list`];
  const listed = harnessOf(readFileSync(path, 'utf8'));
  if (listed === null) return [`${file}: no \`## Harness\` section with a code block`];
  const want = new Set(trackedFiles(root).filter(inSuite));
  const have = new Set();
  const out = [];
  for (const p of listed) {
    if (have.has(p)) out.push(`${file} ## Harness: ${p} is listed twice`);
    have.add(p);
    const onDisk = join(root, p);
    if (!existsSync(onDisk) || !statSync(onDisk).isFile()) out.push(`${file} ## Harness: ${p} is listed but does not exist`);
    else if (!want.has(p)) out.push(`${file} ## Harness: ${p} is listed but is not a tracked suite file`);
  }
  for (const p of [...want].sort()) if (!have.has(p)) out.push(`${file} ## Harness: ${p} is a suite file absent from the list`);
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
    console.error(`harness: ${faults.length} fault(s) in the \`## Harness\` list of ${root}:`);
    for (const f of faults) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(`harness: the \`## Harness\` list of ${root} names exactly its suite files.`);
}
