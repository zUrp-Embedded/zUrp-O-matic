// The short documents the engine ships beside its setup guide: the instructions for an agent
// (zurp-o-matic/FOR-AGENTS.md), the installation (zurp-o-matic/INSTALL.md) and the use
// (zurp-o-matic/USAGE.md), each in English and in French. Each is neutral, as the guide is, and the files of the engine it names exist (test 1); its two languages
// have the same headings, tables and lists (test 2); each of its links leads to a file, in its
// language, a section cited (« § 7.1 ») to that section of the guide (test 3); the guide leads
// to the three, in its language, and the installation to the instructions for an agent, at its head (test 4);
// the steps of the installation create the site's repository first and push it last (test 5); and the
// licence the engine ships is that of the repository (test 6). The copies of the installation and of the
// use in the manual are kept by manual-copy.test.mjs.
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import GithubSlugger from 'github-slugger';

import { ENGINE_REPO } from './data/names.mjs';
import { REFUSED, neutralityProblems, tablesAndLists, withoutEngineRepo } from './documents.mjs';

const ENGINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'zurp-o-matic');
const read = (file) => readFileSync(join(ENGINE, file), 'utf8');

/** The documents, each language with its guide. */
const LANGUAGES = [
  { guide: 'setup/README.md', docs: ['FOR-AGENTS.md', 'INSTALL.md', 'USAGE.md'] },
  { guide: 'setup/README.fr.md', docs: ['FOR-AGENTS.fr.md', 'INSTALL.fr.md', 'USAGE.fr.md'] },
];
const DOCS = LANGUAGES.flatMap(({ guide, docs }) => docs.map((file) => ({ file, guide, docs, text: read(file) })));

/** What its two languages share: the levels of its headings, then its tables and its lists. */
const shapeOf = (text) => [...[...text.matchAll(/^(#+) /gm)].map((m) => m[1]), ...tablesAndLists(text)];

/** The headings of the guide `file`, by their anchor on GitHub: their title, and the § they are in. */
function sectionsOf(file) {
  const slugger = new GithubSlugger();
  const found = new Map();
  let section = null;
  for (const [, level, title] of read(file).replace(/^\s*```[\s\S]*?^\s*```$/gm, '').matchAll(/^(#{1,6}) (.+)$/gm)) {
    const number = title.match(/^(\d+(?:\.\d+)?)\.? /)?.[1];
    if (number || level.length <= 2) section = number ?? null;
    found.set(slugger.slug(title), { title, section });
  }
  return found;
}

/** What is wrong with the links of the text of a document, one line each. */
function linkProblems(text, { guide, docs }) {
  const sections = sectionsOf(guide);
  const found = [];
  for (const [, label, href] of text.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (href === `${ENGINE_REPO}/releases/latest`) continue;
    const [path, anchor] = href.split('#');
    if (!existsSync(join(ENGINE, path))) found.push(`${href}: no file`);
    else if (/^(FOR-AGENTS|INSTALL|USAGE|setup\/README)/.test(path) && path !== guide && !docs.includes(path)) found.push(`${href}: the other language`);
    const cited = label.match(/^§ (\d+(?:\.\d+)?)(?:, « (.+) »)?/);
    if (!cited) continue;
    const section = path === guide ? sections.get(anchor) : undefined;
    if (!section) found.push(`${label}: ${href} is no section of the guide`);
    else if (section.section !== cited[1]) found.push(`${label}: ${href} is in § ${section.section}`);
    else if (cited[2] && !section.title.startsWith(cited[2])) found.push(`${label}: ${href} is « ${section.title} »`);
  }
  return found;
}

/** The text of a document under the line that leads to its other language. */
const textOf = (document) => document.split('\n\n').slice(3).join('\n\n');

// 1 -------------------------------------------------------------------------------------------------
test('1. each document is neutral, each name refused caught when added, and each file of the engine it names exists', () => {
  for (const { file, text } of DOCS) {
    // An anchor is a heading of the guide (test 3), neutral with it: GitHub writes the secret it names in lower case.
    const read = text.replace(/(\]\([^)#\s]*)#[^)\s]+/g, '$1');
    assert.deepEqual(neutralityProblems(read), [], file);
    for (const [added, expected] of REFUSED) assert.ok(neutralityProblems(`${read}\n${added}\n`).includes(expected), `${file}, « ${added} »: not caught`);
    assert.doesNotMatch(withoutEngineRepo(text), /https?:/, `${file}: an address, not that of the repository of the engine`);
    // The report is a file the deployment publishes in the repository of the organisation README.
    const cited = [...text.matchAll(/`(zurp-o-matic\/[^`\s]+)`/g)].map((m) => m[1]).filter((path) => path !== 'zurp-o-matic/report.md');
    assert.ok(cited.length >= 1, `${file}: files of the engine named`);
    for (const path of cited) assert.ok(existsSync(join(ENGINE, '..', path)), `${file}: ${path}, not a file of the engine`);
  }
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the two languages of each document have the same headings, the same tables and the same lists; a heading, a row or a step missing from one is caught', () => {
  const [en, fr] = LANGUAGES.map(({ docs }) => docs.map(read));
  en.forEach((text, i) => {
    const shape = shapeOf(text);
    assert.deepEqual(shapeOf(fr[i]), shape, LANGUAGES[1].docs[i]);
    for (const [what, line] of [['a heading', /^## .*\n/m], ['a row', /^\|.*\|\n(?!\|)/m], ['a step', /^\d+\. .*\n/m]]) {
      const mutant = fr[i].replace(line, '');
      assert.notEqual(mutant, fr[i], `${LANGUAGES[1].docs[i]}: ${what} to drop`);
      assert.notDeepEqual(shapeOf(mutant), shape, `${LANGUAGES[1].docs[i]}: ${what} dropped`);
    }
  });
});

// 3 -------------------------------------------------------------------------------------------------
test('3. each link of a document leads to a file, in the language of the document, and a § cited to that section of the guide; a wrong one is caught', () => {
  for (const doc of DOCS) {
    const text = textOf(doc.text);
    assert.deepEqual(linkProblems(text, doc), [], doc.file);
    assert.ok([...text.matchAll(/\]\(([^)#\s]+)/g)].some((m) => m[1] === doc.guide), `${doc.file} leads to ${doc.guide}`);
    // Every § the text cites is a link.
    assert.deepEqual([...text.replace(/\[[^\]]+\]\([^)]+\)/g, '').matchAll(/§ \d+/g)].map((m) => m[0]), [], `${doc.file}: a § without its link`);
  }
  const [doc] = DOCS;
  for (const [added, expected] of [
    ['[§ 8](setup/README.md#71-pages)', '§ 8: setup/README.md#71-pages is in § 7.1'],
    ['[§ 7.1](setup/README.md#71-page)', '§ 7.1: setup/README.md#71-page is no section of the guide'],
    ['[§ 6, « Steps »](setup/README.md#jobs)', '§ 6, « Steps »: setup/README.md#jobs is « Jobs »'],
    ['[Use](USAGE.fr.md)', 'USAGE.fr.md: the other language'],
    ['[Use](USE.md)', 'USE.md: no file'],
  ]) assert.deepEqual(linkProblems(added, doc), [expected]);
});

// 4 -------------------------------------------------------------------------------------------------
test('4. each guide leads to the three documents of its language, before its contents, and to no other; the installation leads to the instructions for an agent before its first section, and to the latest release; no file of the engine has a name a tool loads by itself as instructions', () => {
  for (const { guide, docs } of LANGUAGES) {
    const text = read(guide);
    const targets = (part) => [...part.matchAll(/\]\(\.\.\/((?:FOR-AGENTS|INSTALL|USAGE)[\w.]*\.md)/g)].map((m) => m[1]);
    assert.deepEqual(targets(text.split('\n## ')[0]), docs, `${guide}, at its head`);
    for (const target of targets(text)) assert.ok(docs.includes(target), `${guide}: ${target}`);

    const [agent, install] = docs;
    assert.ok(read(install).split('\n## ')[0].includes(`](${agent})`), `${install}, at its head: ${agent}`);
    assert.ok(read(install).includes(`](${ENGINE_REPO}/releases/latest)`), `${install}: the latest release`);
  }
  const names = readdirSync(ENGINE, { recursive: true }).map((path) => basename(path).toLowerCase());
  assert.ok(names.includes('for-agents.md'));
  for (const name of ['claude.md', 'agents.md', 'agent.md', 'gemini.md']) assert.ok(!names.includes(name), name);
});

// 5 -------------------------------------------------------------------------------------------------
test('5. the steps of the installation create the site\'s repository before any other, and push the site after Pages, the repository of the organisation README, the two tokens and seedfault; the first step names the step that pushes; § 2 of the guide says the name of the repository and that it is public', () => {
  const REPOSITORY = { 'INSTALL.md': "#creating-the-sites-repository", 'INSTALL.fr.md': '#créer-le-dépôt-du-site' };
  /** What is wrong with the order of the steps of `text`, one line each. */
  const orderProblems = (text, file) => {
    const steps = [...text.matchAll(/^(\d+)\. (.*)$/gm)].map(([, , step]) => step);
    const at = (what) => steps.findIndex((step) => step.includes(what));
    const push = at('`main`');
    const found = [];
    if (at(REPOSITORY[file]) !== 0) found.push('the repository is not the first step');
    if (push < 0 || !/#82-/.test(steps[push])) found.push('no step pushes the site');
    for (const before of ['#71-', '#72-', '#73-', '#74-', '#81-']) if (at(before) < 0 || at(before) > push) found.push(`${before} is not before the push`);
    if (!new RegExp(`\\b${push + 1} \\(`).test(steps[0])) found.push(`the first step does not name step ${push + 1}`);
    return found;
  };
  for (const [{ guide, docs }, title] of LANGUAGES.map((language, i) => [language, ["Creating the site's repository", 'Créer le dépôt du site'][i]])) {
    const file = docs[1];
    const text = read(file);
    assert.deepEqual(orderProblems(text, file), [], file);
    const lines = text.split('\n');
    const push = lines.findIndex((l) => /^\d+\. .*#82-/.test(l));
    const pages = lines.findIndex((l) => /^\d+\. .*#71-/.test(l));
    [lines[push], lines[pages]] = [lines[pages], lines[push]];
    assert.ok(orderProblems(lines.join('\n'), file).includes('#71- is not before the push'), `${file}: a push before Pages is caught`);

    const section = read(guide).split(`\n### ${title}\n`)[1].split('\n### ')[0];
    const [create] = section.match(/^1\. .*$/m);
    assert.ok(create.includes('**public**') && create.includes('`<org>.github.io`'), `${guide}: ${create}`);
  }
});

// 6 -------------------------------------------------------------------------------------------------
test('6. the licence the engine ships is that of the repository, byte for byte, and the guide of each language leads to it', () => {
  const [own, shipped] = [join(ENGINE, '..', 'LICENSE'), join(ENGINE, 'LICENSE')].map((file) => readFileSync(file));
  assert.ok(shipped.equals(own), 'zurp-o-matic/LICENSE differs from LICENSE: copy it');
  for (const { guide } of LANGUAGES) assert.ok(read(guide).split('\n## ')[0].includes('GPL-3.0-or-later') && read(guide).includes('](../LICENSE)'), guide);
});
