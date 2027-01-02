// The changelog of the engine, in English (zurp-o-matic/CHANGELOG.md) and in French
// (zurp-o-matic/CHANGELOG.fr.md): one section per version, the most recent first, each with a table of
// the changes, then a table of the actions of a site, or one line when there is none (test 1); the two
// languages have the same versions, the same dates and the same tables, of as many rows (test 2); it is
// neutral, as the setup guide is, and the files of the engine it names exist (test 3); the last
// snapshot contract it says is the engine's, and each one follows the one before it (test 4); and the
// setup guide, the README and the manual lead to it, in their language (test 5). That a release stops without the section of its tag is kept with the
// workflow (release-engine.test.mjs).
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SNAPSHOT_CONTRACT } from '../zurp-o-matic/catalog/loader.mjs';
import { REFUSED, neutralityProblems, tablesAndLists } from './documents.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (...path) => readFileSync(join(ROOT, ...path), 'utf8');

/** The two changelogs, each with the titles of its two parts and the row of the contract. */
const CHANGELOGS = [
  { file: 'CHANGELOG.md', guide: 'README.md', lang: 'en', parts: ['Changes', 'Actions'], contract: 'Snapshot contract' },
  { file: 'CHANGELOG.fr.md', guide: 'README.fr.md', lang: 'fr', parts: ['Changements', 'Actions'], contract: 'Contrat du snapshot' },
].map((c) => ({ ...c, text: read('zurp-o-matic', c.file) }));

/** The versions of `text`, in order: `version`, `date` (null when not written), and the text under the heading. */
const versionsOf = (text) =>
  text.split(/^## /m).slice(1).map((section) => {
    const [title] = section.split('\n', 1);
    const [version, date = null] = title.split(' — ');
    return { version, date, body: section.slice(title.length) };
  });

/** Whether version `a` comes after `b`, as semver orders them: a pre-release before its version. */
function isAfter(a, b) {
  const parts = (v) => {
    const [, numbers, pre] = v.match(/^v([\d.]+)(?:-(.+))?$/);
    return [...numbers.split('.').map(Number), pre === undefined ? 1 : 0, pre ?? ''];
  };
  const [x, y] = [parts(a), parts(b)];
  const i = x.findIndex((n, k) => n !== y[k]);
  if (i < 0) return false;
  return i < 4 ? x[i] > y[i] : x[i].localeCompare(y[i], 'en', { numeric: true }) > 0;
}

/** What is wrong with the sections of the changelog `text`, one line each. */
function sectionProblems(text, [changes, actions]) {
  const found = [];
  const versions = versionsOf(text);
  versions.forEach(({ version, date, body }, i) => {
    if (!/^v\d+\.\d+\.\d+(-[\w.]+)?$/.test(version)) return found.push(`${version}: not a version`);
    // Only the most recent may be a version not published yet.
    if (date === null ? i > 0 : !/^\d{4}-\d{2}-\d{2}$/.test(date)) found.push(`${version}: date « ${date} »`);
    if (i > 0 && !isAfter(versions[i - 1].version, version)) found.push(`${version}: listed after ${versions[i - 1].version}`);
    const parts = body.split(/^### /m).slice(1).map((p) => ({ title: p.split('\n', 1)[0], text: p.slice(p.indexOf('\n')).trim() }));
    if (parts.map((p) => p.title).join() !== [changes, actions].join()) return found.push(`${version}: its parts are ${parts.map((p) => p.title).join(', ')}`);
    if (!parts[0].text.startsWith('|')) found.push(`${version}: no table of the changes`);
    if (!parts[1].text.startsWith('|') && !/^[^\n]+$/.test(parts[1].text)) found.push(`${version}: its actions are neither a table nor one line`);
  });
  return found;
}

/** What the two languages must share: the versions and their dates, then each table, its section, its columns and its rows. */
const shapeOf = (text) => [...versionsOf(text).map(({ version, date }) => `${version} ${date}`), ...tablesAndLists(text)];

// 1 -------------------------------------------------------------------------------------------------
test('1. one section per version, the most recent first, dated but the one not published yet, each with the table of its changes, then the table of its actions or one line', () => {
  for (const { file, text, parts } of CHANGELOGS) {
    assert.deepEqual(sectionProblems(text, parts), [], file);
    const versions = versionsOf(text);
    assert.deepEqual(
      versions.slice(-4).map(({ version }) => version),
      ['v1.1.0', 'v1.0.1', 'v1.0.0', 'v1.0.0-beta.1'],
      file,
    );
    assert.deepEqual(versions.slice(-3).map(({ date }) => date), ['2026-12-30', '2026-12-30', '2026-12-10'], file);

    const swapped = text.replace('## v1.0.1 ', '## X ').replace('## v1.0.0 ', '## v1.0.1 ').replace('## X ', '## v1.0.0 ');
    for (const [what, mutant, expected] of [
      ['two versions swapped', swapped, 'v1.0.1: listed after v1.0.0'],
      ['a version published without its date', text.replace('## v1.0.1 — 2026-12-30', '## v1.0.1'), 'v1.0.1: date « null »'],
      ['a part missing', text.replace(new RegExp(`(## v1\\.0\\.1 [\\s\\S]*?)### ${parts[1]}\n`), '$1'), `v1.0.1: its parts are ${parts[0]}`],
    ]) assert.ok(sectionProblems(mutant, parts).includes(expected), `${file}, ${what}: ${sectionProblems(mutant, parts).join('; ')}`);
  }
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the two languages have the same versions, the same dates and the same tables, of as many rows; a version, a table or a row missing from one is caught', () => {
  const [en, fr] = CHANGELOGS.map((c) => shapeOf(c.text));
  assert.ok(en.filter((l) => /a table of/.test(l)).length > versionsOf(CHANGELOGS[0].text).length, 'the tables are read');
  assert.deepEqual(fr, en);

  for (const { file, text } of CHANGELOGS) {
    for (const [what, mutant] of [
      ['a version', text.replace(/^## v1\.0\.1 [\s\S]*?(?=^## )/m, '')],
      ['a date', text.replace('## v1.0.1 — 2026-12-30', '## v1.0.1 — 2026-12-29')],
      ['a table', text.replace(/(^## v1\.0\.1 [\s\S]*?\n)(?:\|.*\n)+/m, '$1')],
      ['a row', text.replace(/^\| `manualLink` \|.*\n/m, '')],
    ]) {
      assert.notEqual(mutant, text, `${file}, ${what}: the mutant changes the changelog`);
      assert.notDeepEqual(shapeOf(mutant), en, `${file}: ${what} missing or different is caught`);
    }
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. each changelog is neutral, each name refused caught when added, without a ticket number, and each file of the engine it names or links to exists', () => {
  for (const { file, text } of CHANGELOGS) {
    assert.deepEqual(neutralityProblems(text), [], file);
    for (const [added, expected] of REFUSED) assert.ok(neutralityProblems(`${text}\n${added}\n`).includes(expected), `${file}, « ${added} »: not caught`);
    assert.doesNotMatch(text, /(?:^|[\s(])#\d+\b|\bticket\b/im, `${file}: a ticket`);
    const cited = [...text.matchAll(/`(?:node )?(zurp-o-matic\/[^`\s]+)[^`]*`/g)].map((m) => m[1]);
    assert.ok(cited.length >= 5, `${file}: ${cited.length} files of the engine named`);
    for (const path of cited) assert.ok(existsSync(join(ROOT, path)), `${file}: ${path}, not a file of the engine`);
    for (const [, link] of text.matchAll(/\]\(([^)#\s]+)/g)) assert.ok(existsSync(join(ROOT, 'zurp-o-matic', link)), `${file}: ${link}, a link to no file`);
  }
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the last snapshot contract the changelog says is the engine\'s, and each one follows the one before it', () => {
  for (const { file, text, contract } of CHANGELOGS) {
    const said = [...text.matchAll(new RegExp(`^\\| ${contract} \\| (\\d+)\\. [^:|]+: (\\d+) \\|$`, 'gm'))].map((m) => [Number(m[1]), Number(m[2])]);
    assert.equal(said[0]?.[0], SNAPSHOT_CONTRACT, `${file}: a contract that changes has its row in the version to come`);
    said.slice(1).forEach(([now], i) => assert.equal(said[i][1], now, `${file}: contract ${said[i][0]}, after ${now}`));
  }
});

// 5 -------------------------------------------------------------------------------------------------
test('5. § 10 of the setup guide, the README of the repository and the manual lead to the changelog, each in its language and to no other', () => {
  for (const { file, guide, lang } of CHANGELOGS) {
    const section = read('zurp-o-matic', 'setup', guide).match(/^## 10\. [\s\S]*?(?=^## )/m)[0];
    for (const [what, text] of [
      [`§ 10 of setup/${guide}`, section],
      [guide, read(guide)],
      [`setup.${lang}.md of the manual`, read('9_Assets', 'manual', `setup.${lang}.md`)],
    ]) {
      const targets = [...text.matchAll(/\]\([^)\s]*\/(CHANGELOG[\w.]*\.md)[)#]/g)].map((m) => m[1]);
      assert.ok(targets.length >= 1, `${what} links to the changelog`);
      assert.deepEqual([...new Set(targets)], [file], `${what} links to ${file} only`);
    }
  }
});
