// The tabs Setup and Usage of the manual (9_Assets/manual/) are the copies of two documents the engine
// ships (zurp-o-matic/INSTALL*.md, USAGE*.md), written by scripts/manual.mjs: each tab of this
// repository is what the command writes (test 1); on a copy of the repository, a document changed
// without the command and a tab edited by hand each fail, with the command to run (test 2); a tab has
// the text of its document, its links apart, and each link leads to a tab of its language or to GitHub
// (test 3); and a link to nothing stops the command before it writes (test 4). That the page of GitHub
// a link names is a file of the repository is kept with the manual (member-sheet.test.mjs, test 8).
//
// Run with `npm test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { TABS, WRITE_COMMAND, staleMessage, staleTabs } from '../scripts/manual.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const COMMAND = join(ROOT, 'scripts', 'manual.mjs');

/** A copy of what the command reads and writes, in a folder removed after the test `t`, its tabs up to date. */
function copyOf(t) {
  const root = mkdtempSync(join(tmpdir(), 'manual-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const dir of ['zurp-o-matic', join('9_Assets', 'manual')]) cpSync(join(ROOT, dir), join(root, dir), { recursive: true });
  const run = (...args) => spawnSync(process.execPath, [COMMAND, ...args, '--root', root], { encoding: 'utf8' });
  assert.equal(run('--write').status, 0);
  return { root, run, read: (file) => readFileSync(join(root, file), 'utf8'), append: (file, text) => writeFileSync(join(root, file), readFileSync(join(root, file), 'utf8') + text) };
}

// 1 -------------------------------------------------------------------------------------------------
test('1. each tab Setup and Usage of the manual is the copy of its document of the engine', () => {
  const stale = staleTabs(ROOT);
  assert.ok(stale.length === 0, staleMessage(stale));
});

// 2 -------------------------------------------------------------------------------------------------
test('2. a document changed without the command, and a tab edited by hand, each fail: the tab, its document and the command to run are said; the command repairs both', (t) => {
  const { root, run, read, append } = copyOf(t);
  assert.equal(run().status, 0, 'up to date');
  for (const [tab, source] of TABS) {
    for (const [what, file] of [['the document changed', source], ['the tab edited', tab]]) {
      append(file, '\nOne more sentence.\n');
      assert.deepEqual(staleTabs(root), [`${tab} is not the copy of ${source}`], what);
      const checked = run();
      assert.equal(checked.status, 1, what);
      assert.ok(checked.stderr.includes(`${tab} is not the copy of ${source}`) && checked.stderr.includes(WRITE_COMMAND), checked.stderr);
      assert.equal(run('--write').status, 0, what);
      assert.deepEqual(staleTabs(root), [], `${what}, then the command`);
      assert.equal(read(tab).includes('One more sentence.'), true, 'the text of the document is the one kept');
    }
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. a tab has the text of its document, the addresses of its links apart; a link to the other document leads to its tab, any other relative one to GitHub, and a whole address stays as it is', () => {
  const withoutAddresses = (text) => text.replace(/\]\([^)\s]+\)/g, ']()');
  const addresses = (text) => [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]);
  for (const [tab, source] of TABS) {
    const [, lang] = tab.match(/\.(..)\.md$/);
    const written = readFileSync(join(ROOT, tab), 'utf8').replace(/^---\n[\s\S]*?\n---\n\n/, '');
    // The text of a document starts after its title, its header and the line of its languages.
    const text = readFileSync(join(ROOT, source), 'utf8').split('\n\n').slice(3).join('\n\n');
    assert.ok(text.length > 1000, `${source}: its text`);
    assert.equal(withoutAddresses(written), withoutAddresses(text), tab);

    const [from, to] = [addresses(text), addresses(written)];
    const other = source.includes('INSTALL') ? 'usage' : 'setup';
    assert.ok(to.includes(`${other}.${lang}.md`), `${tab}: a link to the tab ${other}`);
    from.forEach((href, i) => {
      const expected = href.startsWith('https:') ? href : /^(INSTALL|USAGE)/.test(href) ? `${other}.${lang}.md` : `https://github.com/zUrp-Embedded/zUrp-O-matic/${href.endsWith('/') ? 'tree' : 'blob'}/main/zurp-o-matic/${href.replace(/\/$/, '')}`;
      assert.equal(to[i], expected, `${tab}: ${href}`);
    });
  }
});

// 4 -------------------------------------------------------------------------------------------------
test('4. a link of a document to a file that is not in the repository stops the command, named, and no tab is written', (t) => {
  const { run, read, append } = copyOf(t);
  const before = [...TABS.keys()].map(read);
  append('zurp-o-matic/INSTALL.md', '\nOne more sentence.\n');
  append('zurp-o-matic/USAGE.fr.md', '\n[Absent](setup/ABSENT.md)\n');
  const r = run('--write');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /USAGE\.fr\.md: the link setup\/ABSENT\.md leads to zurp-o-matic\/setup\/ABSENT\.md, not in the repository/);
  assert.deepEqual([...TABS.keys()].map(read), before);
});
