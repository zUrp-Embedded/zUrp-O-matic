// The setup of the engine in an organisation, in English (zurp-o-matic/setup/README.md) and in
// French (zurp-o-matic/setup/README.fr.md), each guide held to the same guards: every key the
// configuration accepts is described there, whether it is required and its default (test 1); the
// guide and the reference deployment beside it are neutral — no zUrp but the engine's name and the
// names its code defines, no Astronomics, no Embedded, no organisation of a site, no product of a
// simulator (test 2); what the guide says of the engine is the engine's — the files it cites exist,
// the report of a first deployment is the line the engine writes, and each token's permission
// cites GitHub's documentation (test 3); the README of the repository and the manual lead to the
// guide in their language, and each guide to the other (test 4); and the two guides have the same
// headings, in the same order, with the same numbers (test 5). A guard written for the English
// words of the guide reads the French guide in its own words (`GUIDES`), and judges the same thing.
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

import { CONFIG_FILE, DEFAULTS, KEYS } from '../zurp-o-matic/config.mjs';
import { SOURCE_VAR, TOKEN_VAR } from '../zurp-o-matic/catalog/source.mjs';
import { SNAPSHOT_CONTRACT, SNAPSHOT_DIR } from '../zurp-o-matic/catalog/loader.mjs';
import { CHECK_DIR, RAW_HOST, SIGNAL_EVENT, SIGNAL_SECRET, SIGNAL_WORKFLOW } from '../zurp-o-matic/catalog/member-kit.mjs';
import { PUBLISHED_REPORT, PUBLISHED_SNAPSHOT, comparePublished } from '../zurp-o-matic/catalog/compare.mjs';
import { catalogReport } from '../zurp-o-matic/catalog/report.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SETUP = join(ROOT, 'zurp-o-matic', 'setup');
const REFERENCE = readFileSync(join(SETUP, 'deploy.yml'), 'utf8');
const SITES = ['zurp-astronomics', 'zurp-embedded'];
/** The organisation of the examples: the engine's data set's, fictive. */
const EXAMPLE = yaml.load(readFileSync(join(ROOT, 'zurp-o-matic', 'test', 'data', CONFIG_FILE), 'utf8'));

/**
 * The two guides, each with the words its guards read: « yes » and « no » of the column Required of
 * the keys, the titles of the sections of § 7 the tests look into, the mark of a permission not
 * verified and of its closest page cited once already, the 60 days of a scheduled workflow. The
 * names GitHub's interface shows (`Contents: Read and write`, `All repositories`) are GitHub's, the
 * same in both.
 */
const GUIDES = [
  {
    lang: 'en',
    file: 'README.md',
    yes: 'yes',
    no: 'no',
    titles: { orgReadme: '7.2 The repository of the organisation README', sync: '7.3 `README_SYNC_TOKEN`', dispatch: '7.4 `ZURP_SITE_DISPATCH`', expiration: '7.5 Expiration' },
    unverified: /\(not\s+verified[\s\S]*?\)\*/g,
    sameClosest: /same closest page/,
    sixtyDays: /60 days/,
  },
  {
    lang: 'fr',
    file: 'README.fr.md',
    yes: 'oui',
    no: 'non',
    titles: { orgReadme: "7.2 Le dépôt du README de l'organisation", sync: '7.3 `README_SYNC_TOKEN`', dispatch: '7.4 `ZURP_SITE_DISPATCH`', expiration: '7.5 Expiration' },
    unverified: /\(non\s+vérifié[\s\S]*?\)\*/g,
    sameClosest: /même page la plus proche/,
    sixtyDays: /60 jours/,
  },
].map((g) => ({ ...g, text: readFileSync(join(SETUP, g.file), 'utf8') }));

/** Every key the configuration accepts, as the guide writes it: `org`, `members.assets`… */
const acceptedKeys = () => Object.entries(KEYS).flatMap(([section, keys]) => keys.map((k) => ({ key: section ? `${section}.${k}` : k, required: !Object.hasOwn(DEFAULTS[section] ?? {}, k) })));

/**
 * What the table of the keys of `guide` gets wrong, one line each: a key accepted without its row, a
 * row of a key not accepted, a row twice, « Required » not what the configuration does (`yes` and
 * `no`, the words of the guide's language), a default missing for a key that may be left out (or
 * written for one that may not).
 */
function keyProblems(guide, { yes, no }) {
  const rows = [...guide.matchAll(/^\| `([^`]+)` \| ([^|]*) \| ([^|]*) \| ([^|]*) \|$/gm)].map(([, key, required, byDefault, meaning]) => ({ key, required: required.trim(), byDefault: byDefault.trim(), meaning: meaning.trim() }));
  const found = [];
  const accepted = acceptedKeys();
  for (const { key, required } of accepted) {
    const own = rows.filter((r) => r.key === key);
    if (!own.length) {
      found.push(`${key}: no row`);
      continue;
    }
    if (own.length > 1) found.push(`${key}: ${own.length} rows`);
    const [row] = own;
    if (!new RegExp(`^(${yes}|${no})(?![\\p{L}\\p{N}])`, 'u').test(row.required) || row.required.startsWith(yes) !== required) found.push(`${key}: « ${row.required} », but it is ${required ? 'required' : 'optional'}`);
    if (required !== (row.byDefault === '—')) found.push(`${key}: default « ${row.byDefault} » for a key ${required ? 'required' : 'optional'}`);
    if (row.meaning.length < 20) found.push(`${key}: no meaning`);
  }
  for (const { key } of rows) if (!accepted.some((a) => a.key === key)) found.push(`${key}: a row, but not a key the configuration accepts`);
  return found;
}

/** The products of both simulators, in lower case. */
const products = () => [...new Set(SITES.flatMap((s) => readdirSync(join(ROOT, 'sites', s, 'catalog-simulator', 'repos'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name.toLowerCase())))];
/** The organisations of both sites. */
const siteOrgs = () => SITES.map((s) => yaml.load(readFileSync(join(ROOT, 'sites', s, CONFIG_FILE), 'utf8')).org);

/** The names of zUrp the guide and the reference may write: the engine's, and those its code defines. */
const ENGINE_NAMES = ['zurp-o-matic', CONFIG_FILE, SOURCE_VAR, TOKEN_VAR, SIGNAL_SECRET, SIGNAL_EVENT, SNAPSHOT_DIR, basename(SIGNAL_WORKFLOW)];

/** Each name of an organisation or a product in `text`, and each zUrp not in ENGINE_NAMES, one line each. */
function neutralityProblems(text) {
  const found = [];
  for (const [token] of text.matchAll(/[A-Za-z0-9_.-]*zurp[A-Za-z0-9_.-]*/gi)) {
    const name = token.replace(/\.+$/, '');
    if (!ENGINE_NAMES.includes(name)) found.push(`zUrp: ${name}`);
  }
  if (/astronomics/i.test(text)) found.push('Astronomics');
  if (/\bEmbedded\b/.test(text)) found.push('Embedded');
  for (const org of siteOrgs()) if (text.toLowerCase().includes(org.toLowerCase())) found.push(`the organisation ${org}`);
  for (const p of products()) if (new RegExp(`\\b${p}\\b`, 'i').test(text)) found.push(`the product ${p}`);
  return found;
}

/** The section of the guide under the heading that starts with `title`, to the next heading of its level or above. */
function sectionOf(guide, title) {
  const lines = guide.split('\n');
  const start = lines.findIndex((l) => /^#{2,3} /.test(l) && l.replace(/^#+ /, '').startsWith(title));
  assert.ok(start >= 0, `the section « ${title} »`);
  const level = lines[start].match(/^#+/)[0].length;
  const end = lines.findIndex((l, i) => i > start && /^#+ /.test(l) && l.match(/^#+/)[0].length <= level);
  return lines.slice(start, end < 0 ? undefined : end).join('\n');
}

/** The headings of `guide`, out of its blocks of code: their level and their number (`7.3`, none for a title without one). */
function headings(guide) {
  let inCode = false;
  const found = [];
  for (const line of guide.split('\n')) {
    if (/^\s*```/.test(line)) inCode = !inCode;
    else if (!inCode && /^#{1,6} /.test(line)) found.push({ level: line.match(/^#+/)[0].length, number: line.match(/^#+ (\d+(?:\.\d+)*)\.? /)?.[1] ?? null });
  }
  return found;
}

// 1 -------------------------------------------------------------------------------------------------
test('1. every key the configuration accepts is described in each guide — its row, required or not as the configuration reads it, its default when it may be left out, its meaning; a row missing, wrong or of a key not accepted is caught, in the one guide that has it', () => {
  const accepted = acceptedKeys();
  assert.equal(accepted.length, 31, `the keys of KEYS: ${accepted.map((a) => a.key).join(', ')}`);
  for (const guide of GUIDES) {
    const { file, text, yes, no } = guide;
    assert.deepEqual(keyProblems(text, guide), [], file);

    const row = (key) => text.split('\n').find((l) => l.startsWith(`| \`${key}\` |`));
    for (const [what, mutant, expected] of [
      ['a row missing', text.replace(`${row('files.dist')}\n`, ''), 'files.dist: no row'],
      ['a key required said optional', text.replace(row('reservedSlugs'), row('reservedSlugs').replace(`| ${yes} | — |`, `| ${no} | \`[]\` |`)), `reservedSlugs: « ${no} », but it is required`],
      ['an optional key without its default', text.replace(row('strict'), row('strict').replace(`| ${no} | \`false\` |`, `| ${no} | — |`)), 'strict: default « — » for a key optional'],
      ['a key not accepted', text.replace(row('strict'), `${row('strict')}\n| \`members.poster\` | ${yes} | — | The poster of a member, by its path. |`), 'members.poster: a row, but not a key the configuration accepts'],
      ['« Required » in the other language', text.replace(row('org'), row('org').replace(`| ${yes} |`, `| ${yes === 'yes' ? 'oui' : 'yes'} |`)), `org: « ${yes === 'yes' ? 'oui' : 'yes'} », but it is required`],
    ]) {
      assert.notEqual(mutant, text, `${file}, ${what}: the mutant changes the guide`);
      assert.ok(keyProblems(mutant, guide).includes(expected), `${file}, ${what}: ${keyProblems(mutant, guide).join('; ')}`);
    }
  }
});

// 2 -------------------------------------------------------------------------------------------------
test('2. each guide and the reference deployment are neutral: no zUrp but the engine\'s name and the names its code defines, no Astronomics, no Embedded, no organisation of a site, no product of a simulator; their example is the engine\'s fictive organisation; a zUrp or an organisation of a site added to one guide is caught, each name of the engine passes', () => {
  assert.deepEqual(neutralityProblems(REFERENCE), [], 'zurp-o-matic/setup/deploy.yml');
  const names = `The engine's names: ${ENGINE_NAMES.map((n) => `\`${n}\``).join(', ')}; \`${SNAPSHOT_DIR}/report.md\`, \`zurp-o-matic/setup/deploy.yml\`, ${SOURCE_VAR}=github. A sentence ending on zurp-o-matic.`;
  assert.deepEqual(neutralityProblems(names), []);

  for (const { file, text } of GUIDES) {
    assert.deepEqual(neutralityProblems(text), [], `zurp-o-matic/setup/${file}`);
    assert.ok(text.includes(EXAMPLE.org) && text.includes(EXAMPLE.site), `${file}, the example: ${EXAMPLE.org}, ${EXAMPLE.site}`);
    for (const [added, expected] of [
      ['The zUrp way.', 'zUrp: zUrp'],
      ['See sites/zurp-astronomics/.', 'zUrp: zurp-astronomics'],
      ['The secret ZURP_OTHER_TOKEN.', 'zUrp: ZURP_OTHER_TOKEN'],
      ['As zurp-site does.', 'zUrp: zurp-site'],
      ['Built for Astronomics.', 'Astronomics'],
      ['The Embedded way.', 'Embedded'],
      ['A cyclops.', 'the product cyclops'],
      ...siteOrgs().map((org) => [`See https://github.com/${org}.`, `the organisation ${org}`]),
    ]) assert.ok(neutralityProblems(`${text}\n${added}\n`).includes(expected), `${file}, « ${added} »: ${neutralityProblems(`${text}\n${added}\n`).join('; ')}`);
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. what each guide says of the engine is the engine\'s: each file of the engine it cites exists; the first deployment\'s line is the one the report writes, with no problem; the address of the check is the line\'s; each token\'s permissions cite GitHub\'s documentation', () => {
  const config = { org: EXAMPLE.org, orgReadmeRepo: `${EXAMPLE.org}/${EXAMPLE.orgReadmeRepo}` };
  const first = comparePublished(null, { products: [], problems: [] }, config, SNAPSHOT_CONTRACT);
  assert.deepEqual(first.problems, [], 'no problem at the first deployment');
  const line = (comparison) => catalogReport({ read: 'github', products: [], comparison }).lines.find((l) => l.startsWith('comparison:'));
  const second = line({ repo: config.orgReadmeRepo, file: PUBLISHED_SNAPSHOT, state: 'compared', products: 3 });

  for (const { file, text, titles, unverified, sameClosest, sixtyDays } of GUIDES) {
    const cited = [...new Set([...text.matchAll(/`(zurp-o-matic\/[^`\s]+)`/g)].map((m) => m[1]))];
    assert.ok(cited.length >= 10, `${file}: ${cited.length} files of the engine cited`);
    // The snapshot and the report the deployment publishes are files of the repository of the organisation README, not of the engine.
    for (const path of cited.filter((p) => ![PUBLISHED_SNAPSHOT, PUBLISHED_REPORT].includes(p))) assert.ok(existsSync(join(ROOT, path)), `${file}: ${path}, cited by the guide, not a file of the engine`);
    for (const [, link] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^https?:/.test(link)) assert.match(link, /^https:\/\/docs\.github\.com\/en\//, `${file}: ${link}, a link out of GitHub's documentation`);
      else if (!link.startsWith('#')) assert.ok(existsSync(join(SETUP, link)), `${file}: ${link}, a link to no file`);
    }

    // The first deployment: no snapshot published, no problem, and the report says so in one line — the engine's, as it writes it.
    assert.ok(text.includes(line(first.comparison)), `${file} shows the line of a first deployment: ${line(first.comparison)}`);
    assert.ok(text.includes(second), `${file} shows the line of the next one: ${second}`);

    // The address the members' CI fetches the check from.
    assert.ok(text.includes(`${RAW_HOST}/${config.orgReadmeRepo}/HEAD/${CHECK_DIR}/`), `${file}: the address of the check`);

    // Each token: its permissions, each grounded on a page of GitHub's documentation.
    for (const title of [titles.sync, titles.dispatch]) {
      const section = sectionOf(text, title);
      assert.match(section, /\*\*Contents: Read and write\*\*/, `${file}, ${title}: its permission`);
      assert.ok(section.includes('https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens#repository-permissions-for-contents'), `${file}, ${title}: the page of its permission`);
      for (const [mark] of section.matchAll(unverified)) assert.ok(mark.includes('https://docs.github.com/en/') || sameClosest.test(mark), `${file}, ${title}: an unverified permission without its closest page: ${mark}`);
    }
    assert.ok([...text.matchAll(unverified)].length >= 1, `${file}: the permission not verified is marked`);
    assert.match(sectionOf(text, titles.dispatch), /All repositories/, file);
    assert.match(sectionOf(text, titles.expiration), sixtyDays, file);
    assert.match(sectionOf(text, titles.orgReadme), /\*\*public\*\*/, file);
  }
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the README of the repository leads to the guide — its French part to the French guide, the rest to the English one —, the manual of each language to the guide of its language, and each guide to the other', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  assert.ok(readme.includes('](zurp-o-matic/setup/README.md)'), 'a link to zurp-o-matic/setup/README.md');

  const link = /(?:\]\(|href=")zurp-o-matic\/setup\/(README(?:\.[a-z]{2})?\.md)/g;
  const start = readme.indexOf('## Pourquoi zurp-o-matic');
  const end = readme.indexOf('## Why zurp-o-matic');
  assert.ok(start > 0 && end > start, 'the French part of the README, then the English one');
  for (const [part, text, guide] of [['French', readme.slice(start, end), 'README.fr.md'], ['English', readme.slice(0, start) + readme.slice(end), 'README.md']]) {
    const targets = [...text.matchAll(link)].map((m) => m[1]);
    assert.ok(targets.length >= 1, `the ${part} part of the README links to the guide`);
    assert.deepEqual([...new Set(targets)], [guide], `the ${part} part of the README links to ${guide} only`);
  }
  assert.doesNotMatch(readme.slice(start, end), /guide de mise en place\]\([^)]*\)\**,?\s*\(?en anglais/, 'the French part no longer says the guide is in English');

  for (const [lang, guide] of [['en', 'README.md'], ['fr', 'README.fr.md']]) {
    const manual = readFileSync(join(ROOT, '9_Assets', 'manual', `setup.${lang}.md`), 'utf8');
    const targets = [...manual.matchAll(/\/zurp-o-matic\/setup\/(README(?:\.[a-z]{2})?\.md)/g)].map((m) => m[1]);
    assert.ok(targets.length >= 1 && targets.every((t) => t === guide), `setup.${lang}.md of the manual leads to ${guide}: ${targets.join(', ')}`);
  }

  for (const [{ file, text }, other] of [[GUIDES[0], GUIDES[1].file], [GUIDES[1], GUIDES[0].file]]) {
    const head = text.split('\n## ')[0];
    assert.ok(head.includes(`](${other})`), `${file}: a line at its head leads to ${other}`);
  }
});

// 5 -------------------------------------------------------------------------------------------------
test('5. the French guide has the headings of the English one — as many, at the same levels, in the same order, with the same numbers —, and its contents link to its own headings', () => {
  const [en, fr] = GUIDES.map((g) => headings(g.text));
  assert.equal(en.length, 20, 'the headings of the English guide: its title, its contents, § 1 to § 11 and their subsections');
  assert.deepEqual(fr, en);

  // A mutant: a subsection dropped from the French guide is caught.
  const dropped = GUIDES[1].text.replace(/^### 4\.2 .*$/m, '');
  assert.notDeepEqual(headings(dropped), en, 'a subsection dropped is caught');

  // The contents: each link to a heading of the guide, as GitHub writes its anchor.
  const slug = (title) => title.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-');
  for (const { file, text } of GUIDES) {
    const anchors = text.split('\n').filter((l) => /^#{1,6} /.test(l)).map((l) => slug(l.replace(/^#+ /, '')));
    const links = [...sectionOf(text, text.match(/^## (.*)$/m)[1]).matchAll(/\]\(#([^)]+)\)/g)].map((m) => m[1]);
    assert.equal(links.length, 11, `${file}: the contents list § 1 to § 11`);
    for (const a of links) assert.ok(anchors.includes(a), `${file}: #${a}, an anchor of no heading`);
  }
});
