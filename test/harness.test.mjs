// The command that compares each `## Harness` list with its suite (scripts/harness.mjs), shown on
// trees built here, in a temporary folder, each made a git repository: never on this repository,
// whose lists a CI step checks after the suite (the test-relevance probe plays `## Test` with the
// CLAUDE.md files of the base, see scripts/harness.mjs). A tree whose lists name exactly their
// suite files passes; a suite file forgotten by a list fails, and so does a listed path that does
// not exist, each naming the file of the list and the path.
//
// Run with `npm test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const COMMAND = join(ROOT, 'scripts', 'harness.mjs');

/** The suite files of a built site, relative to its root. */
const SITE_SUITE = ['scripts/check-dist.mjs', 'scripts/lib/check-a.mjs', 'test/a.test.mjs', 'zurp-o-matic/test/b.test.mjs', 'zurp-o-matic/test/data/lib/reading.mjs'];
/** The suite files of the built repository root, relative to it. */
const ROOT_SUITE = ['test/root.test.mjs', 'zurp-o-matic/test/engine.test.mjs', 'zurp-o-matic/test/support.mjs'];
/** Files of the trees outside any suite: never asked of a list. */
const OUTSIDE = ['zurp-o-matic/readme-kit.mjs', 'scripts/ci/tool.mjs', 'scripts/other.mjs', 'test/fixture.json'];

const claude = (title, paths) => `# ${title}\n\n## Test\n\n\`\`\`sh\nnode --test test/*.test.mjs\n\`\`\`\n\n## Harness\n\n\`\`\`\n${paths.join(' ')}\n\`\`\`\n\n## Other\n\n\`\`\`\nnot/a/harness.mjs\n\`\`\`\n`;

/**
 * A repository with its root suite and the sites `sites` (each with the site suite), every list
 * exact, committed to git's index. `change(dir)` edits it before `git add`.
 */
function tree(sites, change = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'harness-'));
  const put = (rel, text = '// file\n') => {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  };
  for (const f of [...ROOT_SUITE, ...OUTSIDE]) put(f);
  for (const s of sites) for (const f of [...SITE_SUITE, ...OUTSIDE]) put(`sites/${s}/${f}`);
  put('CLAUDE.md', claude('root', [...ROOT_SUITE, ...sites.flatMap((s) => SITE_SUITE.map((f) => `sites/${s}/${f}`))]));
  for (const s of sites) put(`sites/${s}/CLAUDE.md.safety`, claude(s, SITE_SUITE));
  change(dir, put);
  const git = (...a) => {
    const r = spawnSync('git', ['-C', dir, ...a], { encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${a.join(' ')}: ${r.stderr}`);
  };
  git('init', '-q');
  git('add', '-A');
  return dir;
}

function run(dir) {
  return spawnSync(process.execPath, [COMMAND, '--root', dir], { encoding: 'utf8' });
}

test('1. a tree whose lists name exactly their suite files passes, the sites found by reading sites/ (any name, any number)', (t) => {
  for (const sites of [[], ['one'], ['alpha', 'beta', 'gamma']]) {
    const dir = tree(sites);
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const r = run(dir);
    assert.equal(r.status, 0, `${sites.join(',')}: ${r.stderr}`);
    assert.match(r.stdout, /names exactly its suite files/);
  }
});

test('2. a suite file absent from a list fails, naming the list and the file — the root list, a site list, and a site file the root list forgot', (t) => {
  const cases = [
    ['test/new.test.mjs', 'CLAUDE.md', 'test/new.test.mjs'],
    ['sites/beta/scripts/lib/check-new.mjs', 'sites/beta/CLAUDE.md.safety', 'scripts/lib/check-new.mjs'],
    ['sites/beta/zurp-o-matic/test/new.test.mjs', 'CLAUDE.md', 'sites/beta/zurp-o-matic/test/new.test.mjs'],
  ];
  for (const [added, list, path] of cases) {
    const dir = tree(['alpha', 'beta'], (_, put) => put(added));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const r = run(dir);
    assert.equal(r.status, 1, `${added}: ${r.stdout}`);
    assert.ok(r.stderr.includes(`${list} ## Harness: ${path} is a suite file absent from the list`), `${added}: ${r.stderr}`);
  }
});

test('3. a listed path that does not exist fails, naming the list and the path', (t) => {
  const cases = [
    ['test/root.test.mjs', 'CLAUDE.md', 'test/root.test.mjs'],
    ['sites/alpha/test/a.test.mjs', 'sites/alpha/CLAUDE.md.safety', 'test/a.test.mjs'],
  ];
  for (const [removed, list, path] of cases) {
    const dir = tree(['alpha'], (d) => unlinkSync(join(d, removed)));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const r = run(dir);
    assert.equal(r.status, 1, `${removed}: ${r.stdout}`);
    assert.ok(r.stderr.includes(`${list} ## Harness: ${path} is listed but does not exist`), `${removed}: ${r.stderr}`);
  }
});

test('4. only tracked .mjs files of the suite folders are suite files: an untracked one, a non-.mjs one, and a file outside them are not asked', (t) => {
  const dir = tree(['alpha']);
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'test', 'untracked.test.mjs'), '// not in git\n');
  writeFileSync(join(dir, 'sites', 'alpha', 'test', 'untracked.test.mjs'), '// not in git\n');
  const r = run(dir);
  assert.equal(r.status, 0, r.stderr);
});

test('5. a site without its CLAUDE.md.safety, or a list without its `## Harness` block, fails, naming the file', (t) => {
  const a = tree(['alpha'], (d) => unlinkSync(join(d, 'sites', 'alpha', 'CLAUDE.md.safety')));
  const b = tree(['alpha'], (_, put) => put('CLAUDE.md', '# root\n\n## Harness\n\nno block\n\n## Other\n\n```\ntest/root.test.mjs\n```\n'));
  t.after(() => {
    rmSync(a, { recursive: true, force: true });
    rmSync(b, { recursive: true, force: true });
  });
  const ra = run(a);
  assert.equal(ra.status, 1);
  assert.match(ra.stderr, /sites\/alpha\/CLAUDE\.md\.safety: absent/);
  const rb = run(b);
  assert.equal(rb.status, 1);
  assert.match(rb.stderr, /CLAUDE\.md: no `## Harness` section/);
});
