// The README of the repository, in English (README.md) and in French (README.fr.md): the same
// document in two languages. Each opens on the header block of the README kit, ends on its footer
// block — the same blocks in both — and leads to the other under its title (test 1); the two have
// the same sections and, table by table, the same number of rows (test 2); and each link to a section
// of a document of the repository names a heading of that document (test 3); and the table at its head
// leads to the documents of the engine, in its language (test 4). What each says is read
// by people: no guard compares the words. That each leads to the setup guide in its language is kept
// with the guide (test/setup-doc.test.mjs, test 4).
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import GithubSlugger from 'github-slugger';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(ROOT, file), 'utf8');
const EN = read('README.md');
const FR = read('README.fr.md');

/**
 * The shape of a README, out of its blocks of code: its headings in order, each its level and the
 * number of rows of each table under it, up to the next heading (a table: lines in `|` that follow each other).
 * @param {string} text
 * @returns {Array<{ level: number, tables: number[] }>}
 */
function shapeOf(text) {
  const sections = [];
  let inCode = false;
  let inTable = false;
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) inCode = !inCode;
    const heading = !inCode && line.match(/^(#{1,6}) /);
    if (heading) sections.push({ level: heading[1].length, tables: [] });
    const row = !inCode && line.startsWith('|');
    if (row) {
      const { tables } = sections.at(-1);
      if (inTable) tables[tables.length - 1]++;
      else tables.push(1);
    }
    inTable = row;
  }
  return sections;
}

// 1 -------------------------------------------------------------------------------------------------
test('1. each README opens on the header block of the kit and ends on its footer block, the same in both, and leads to the other between its title and its first table', () => {
  const header = (text) => text.match(/^<!-- zurp-readme-header:begin [\s\S]*?<!-- zurp-readme-header:end -->\n/)?.[0];
  const footer = (text) => text.match(/<!-- zurp-readme-footer:begin [\s\S]*?<!-- zurp-readme-footer:end -->\n$/)?.[0];
  assert.ok(header(EN) && footer(EN), 'README.md: its two blocks');
  assert.equal(header(FR), header(EN), 'the header block');
  assert.equal(footer(FR), footer(EN), 'the footer block');

  for (const [file, text, other] of [['README.md', EN, 'README.fr.md'], ['README.fr.md', FR, 'README.md']]) {
    const head = text.slice(text.indexOf('\n# '), text.indexOf('\n|'));
    assert.ok(head.includes(`](${other})`), `${file}: a link to ${other} under its title`);
  }
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the two READMEs have the same sections, at the same levels, and table by table the same number of rows; a section or a row dropped from one is caught', () => {
  const shape = shapeOf(EN);
  assert.ok(shape.length > 1 && shape.some((s) => s.tables.length), 'the sections and the tables of README.md are read');
  assert.deepEqual(shapeOf(FR), shape);

  const lastRow = FR.match(/^\|.*\|\n(?!\|)/m)[0];
  const lastSection = FR.match(/^## .*\n(?![\s\S]*^## )/m)[0];
  for (const [what, dropped] of [['a row', lastRow], ['a section', lastSection]]) {
    assert.notDeepEqual(shapeOf(FR.replace(dropped, '')), shape, `${what} dropped from README.fr.md`);
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. each link of a README to a section of a document of the repository, § 4.1 of the setup guide (the install tool) among them, names a heading of that document', () => {
  const anchorsOf = (file) => {
    const slugger = new GithubSlugger();
    return [...read(file).replace(/^\s*```[\s\S]*?^\s*```$/gm, '').matchAll(/^#{1,6} (.+)$/gm)].map((m) => slugger.slug(m[1]));
  };
  for (const [file, text] of [['README.md', EN], ['README.fr.md', FR]]) {
    const links = [...text.matchAll(/\]\((?!https?:)([^)#]+)#([^)]+)\)/g)].map(([, target, anchor]) => ({ target, anchor }));
    assert.ok(links.some((l) => l.anchor.startsWith('41-')), `${file}: a link to § 4.1 of the guide`);
    for (const { target, anchor } of links) assert.ok(anchorsOf(target).includes(anchor), `${file}: ${target} has no section #${anchor}`);
  }
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the table at the head of each README leads to the installation, the use, the setup guide and the changelog of the engine, in its language', () => {
  for (const [file, text, suffix] of [['README.md', EN, '.md'], ['README.fr.md', FR, '.fr.md']]) {
    const table = text.match(/^(?:\|.*\n)+/m)[0];
    const targets = [...table.matchAll(/\]\((zurp-o-matic\/[^)]+)\)/g)].map((m) => m[1]);
    assert.deepEqual(targets, ['INSTALL', 'USAGE', 'setup/README', 'CHANGELOG'].map((name) => `zurp-o-matic/${name}${suffix}`), file);
  }
});
