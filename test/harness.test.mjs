// The command that compares the `## Harness` list with its suite (scripts/harness.mjs), shown on
// trees built here, in a temporary folder, each made a git repository: never on this repository,
// whose list a CI step checks after the suite (the test-relevance probe plays `## Test` with the
// CLAUDE.md of the base, see scripts/harness.mjs). A tree whose list names exactly its suite files
// passes; a suite file forgotten by the list fails, and so does a listed path that does not exist,
// each naming the file of the list and the path.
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

/** The suite files of the built repository, relative to its root: its data included. */
const SUITE = ['test/root.test.mjs', 'test/data/lib/rules.mjs', 'zurp-o-matic/test/engine.test.mjs', 'zurp-o-matic/test/support.mjs', 'zurp-o-matic/test/data/lib/reading.mjs'];
/** Files of the tree outside the suite: never asked of the list. */
const OUTSIDE = ['zurp-o-matic/readme-kit.mjs', 'scripts/ci/tool.mjs', 'scripts/other.mjs', 'scripts/lib/check-a.mjs', 'test/fixture.json', 'test/data/config.yml'];

const claude = (paths) => `# root\n\n## Test\n\n\`\`\`sh\nnode --test test/*.test.mjs\n\`\`\`\n\n## Harness\n\n\`\`\`\n${paths.join(' ')}\n\`\`\`\n\n## Other\n\n\`\`\`\nnot/a/harness.mjs\n\`\`\`\n`;

/** A repository with its suite, its list exact, committed to git's index. `change(dir, put)` edits it before `git add`. */
function tree(change = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'harness-'));
  const put = (rel, text = '// file\n') => {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  };
  for (const f of [...SUITE, ...OUTSIDE]) put(f);
  put('CLAUDE.md', claude(SUITE));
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

test('1. a tree whose list names exactly its suite files passes', (t) => {
  const dir = tree();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const r = run(dir);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /names exactly its suite files/);
});

test('2. a suite file absent from the list fails, naming the list and the file — a test, a data module of the root suite, a file of the engine\'s suite', (t) => {
  for (const added of ['test/new.test.mjs', 'test/data/lib/new.mjs', 'zurp-o-matic/test/new.test.mjs']) {
    const dir = tree((_, put) => put(added));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const r = run(dir);
    assert.equal(r.status, 1, `${added}: ${r.stdout}`);
    assert.ok(r.stderr.includes(`CLAUDE.md ## Harness: ${added} is a suite file absent from the list`), `${added}: ${r.stderr}`);
  }
});

test('3. a listed path that does not exist fails, naming the list and the path; a listed file out of the suite fails too', (t) => {
  for (const removed of ['test/root.test.mjs', 'zurp-o-matic/test/support.mjs']) {
    const dir = tree((d) => unlinkSync(join(d, removed)));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const r = run(dir);
    assert.equal(r.status, 1, `${removed}: ${r.stdout}`);
    assert.ok(r.stderr.includes(`CLAUDE.md ## Harness: ${removed} is listed but does not exist`), `${removed}: ${r.stderr}`);
  }
  const dir = tree((_, put) => put('CLAUDE.md', claude([...SUITE, 'scripts/other.mjs'])));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const r = run(dir);
  assert.equal(r.status, 1, r.stdout);
  assert.ok(r.stderr.includes('CLAUDE.md ## Harness: scripts/other.mjs is listed but is not a tracked suite file'), r.stderr);
});

test('4. only tracked .mjs files of the suite folders are suite files: an untracked one, a non-.mjs one, and a file outside them are not asked', (t) => {
  const dir = tree();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, 'test', 'untracked.test.mjs'), '// not in git\n');
  const r = run(dir);
  assert.equal(r.status, 0, r.stderr);
});

test('5. a tree without its CLAUDE.md, or a list without its `## Harness` block, fails, naming the file', (t) => {
  const a = tree((d) => unlinkSync(join(d, 'CLAUDE.md')));
  const b = tree((_, put) => put('CLAUDE.md', '# root\n\n## Harness\n\nno block\n\n## Other\n\n```\ntest/root.test.mjs\n```\n'));
  t.after(() => {
    rmSync(a, { recursive: true, force: true });
    rmSync(b, { recursive: true, force: true });
  });
  const ra = run(a);
  assert.equal(ra.status, 1);
  assert.match(ra.stderr, /CLAUDE\.md: absent/);
  const rb = run(b);
  assert.equal(rb.status, 1);
  assert.match(rb.stderr, /CLAUDE\.md: no `## Harness` section/);
});
