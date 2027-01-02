// The setup of the engine in an organisation, in English (zurp-o-matic/setup/README.md) and in
// French (zurp-o-matic/setup/README.fr.md), each guide held to the same guards: every key the
// configuration accepts is described there, whether it is required and its default (test 1); the
// guide and the reference deployment beside it are neutral — no zUrp but the engine's name and the
// names its code defines, no Embedded, no organisation zUrp-Embedded, no product of the
// frozen list of test/data/names.mjs (test 2); what the guide says of the engine is the engine's — the files it cites exist,
// the report of a first deployment is the line the engine writes, and each token's permission
// cites GitHub's documentation, and the step that sets who gets the secret of the signal gives it to
// all repositories (test 3); the README of the repository and the manual, in each language,
// lead to the guide in that language, and each guide to the other (test 4); and the two guides have the same
// headings, in the same order, with the same numbers (test 5); and the configuration each guide starts
// from publishes seedfault, the member it proves an installation with, in the strict mode (test 6), and
// declares a tab for each file of its manual (test 7), on a seedfault of test, never the real one; and the example of § 4.3, the same code in both
// guides, does what the guide says when a font lacks a character of a member's text (test 8); that of
// § 4.4, the same in both too, leads each link of a manual where the guide says, and places its images
// (test 9; in a real build of Astro: site-build.test.mjs); the two pages of § 4, the same code in both, come
// before its optional parts, each given once, and the page of installation leads to them (test 15); the table
// of the fields of a product, the same in both, is the schema of the collection (test 16); and the two
// guides have, section by section, the same tables and the same lists, of as many rows and as many
// items (test 10); and what § 3 adds to the configuration for the organisation README without a
// template is accepted, the same in both (test 11); the commands of § 2 that take the engine, the same
// in both, are played as they are written on a release with its files, with a wrong checksum and without files (test 12); and
// what § 8.2 says each deployment commits is what the engine writes (test 13); and § 5 gives every
// command of the engine, and those that return the code 2 (test 14); and the visibility of seedfault is changed in
// its settings first, by `gh` as a variant (test 17). A guard written for the English
// words of the guide reads the French guide in its own words (`GUIDES`), and judges the same thing.
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';
import MarkdownIt from 'markdown-it';
import { z } from 'astro/zod';
import sharp from 'sharp';

import { CONFIG_FILE, DEFAULTS, KEYS, parseConfig } from '../zurp-o-matic/config.mjs';
import { SOURCE_VAR } from '../zurp-o-matic/catalog/source.mjs';
import { SNAPSHOT_CONTRACT, SNAPSHOT_DIR, SNAPSHOT_FILE, readAndSnapshot } from '../zurp-o-matic/catalog/loader.mjs';
import { CHECK_DIR, RAW_HOST, SIGNAL_SECRET } from '../zurp-o-matic/catalog/member-kit.mjs';
import { PUBLISHED_REPORT, PUBLISHED_SNAPSHOT, comparePublished } from '../zurp-o-matic/catalog/compare.mjs';
import { STRICT_KINDS } from '../zurp-o-matic/catalog/problems.mjs';
import { manualHeadings, manualLink } from '../zurp-o-matic/catalog/manual-links.mjs';
import { main as seedfault } from '../zurp-o-matic/seedfault.mjs';
import { MANUAL, releaseOf, serve } from '../zurp-o-matic/test/seedfault-release.mjs';
import { textLine } from '../zurp-o-matic/text-line.mjs';
import { catalogReport } from '../zurp-o-matic/catalog/report.mjs';
import { collectionSchema } from '../zurp-o-matic/catalog/schema.mjs';
import { ENGINE_REPO } from './data/names.mjs';
import { ENGINE_NAMES, REFUSED, neutralityProblems, tablesAndLists } from './documents.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SETUP = join(ROOT, 'zurp-o-matic', 'setup');
const REFERENCE = readFileSync(join(SETUP, 'deploy.yml'), 'utf8');
/** The organisation of the examples: the engine's data set's, fictive. */
const EXAMPLE = yaml.load(readFileSync(join(ROOT, 'zurp-o-matic', 'test', 'data', CONFIG_FILE), 'utf8'));

/** seedfault, its release of test, written by the command for the site `root` in the folder `out`. */
async function writeSeedfault(root, out) {
  serve(releaseOf('v1.0.0'));
  const said = [];
  assert.equal(await seedfault(['--root', root, '--out', out], { log: () => {}, error: (line) => said.push(line) }), 0, said.join('\n'));
}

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
    take: 'Taking the engine',
    commands: 'The commands of the engine',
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
    take: 'Où prendre le moteur',
    commands: 'Les commandes du moteur',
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

/** The section of the guide under the heading that starts with `title`, to the next heading of its level or above. */
function sectionOf(guide, title) {
  const lines = guide.split('\n');
  const start = lines.findIndex((l) => /^#{2,3} /.test(l) && l.replace(/^#+ /, '').startsWith(title));
  assert.ok(start >= 0, `the section « ${title} »`);
  const level = lines[start].match(/^#+/)[0].length;
  const end = lines.findIndex((l, i) => i > start && /^#+ /.test(l) && l.match(/^#+/)[0].length <= level);
  return lines.slice(start, end < 0 ? undefined : end).join('\n');
}

/** The step of the section `title` of `guide` that sets GitHub's « Repository access »: its one numbered line that names it. */
function secretAccessStep(guide, title) {
  const steps = sectionOf(guide, title).split('\n').filter((l) => /^\d+\. .*Repository access/.test(l));
  assert.equal(steps.length, 1, `« ${title} »: one step sets Repository access`);
  return steps[0];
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

/** The configuration `guide` starts from (§ 3), read as the engine reads the file copied from it. */
function startingConfig({ file, text }) {
  const block = text.match(/```yaml\n(org: [\s\S]*?)```/);
  assert.ok(block, `${file}: the configuration it starts from`);
  return yaml.load(block[1]);
}

// 1 -------------------------------------------------------------------------------------------------
test('1. every key the configuration accepts is described in each guide — its row, required or not as the configuration reads it, its default when it may be left out, its meaning; a row missing, wrong or of a key not accepted is caught, in the one guide that has it', () => {
  const accepted = acceptedKeys();
  assert.equal(accepted.length, 32, `the keys of KEYS: ${accepted.map((a) => a.key).join(', ')}`);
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
test('2. each guide and the reference deployment are neutral: no zUrp but the engine\'s name and the names its code defines, no Embedded, no organisation zUrp-Embedded, no product of the frozen list; their example is the engine\'s fictive organisation; each name refused, added to one guide, is caught, each name of the engine passes', () => {
  assert.deepEqual(neutralityProblems(REFERENCE), [], 'zurp-o-matic/setup/deploy.yml');
  const names = `The engine's names: ${ENGINE_NAMES.map((n) => `\`${n}\``).join(', ')}; \`${SNAPSHOT_DIR}/report.md\`, \`zurp-o-matic/setup/deploy.yml\`, ${SOURCE_VAR}=github. A sentence ending on zurp-o-matic.`;
  assert.deepEqual(neutralityProblems(names), []);

  for (const { file, text } of GUIDES) {
    assert.deepEqual(neutralityProblems(text), [], `zurp-o-matic/setup/${file}`);
    assert.ok(text.includes(EXAMPLE.org) && text.includes(EXAMPLE.site), `${file}, the example: ${EXAMPLE.org}, ${EXAMPLE.site}`);
    for (const [added, expected] of REFUSED) assert.ok(neutralityProblems(`${text}\n${added}\n`).includes(expected), `${file}, « ${added} »: ${neutralityProblems(`${text}\n${added}\n`).join('; ')}`);
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. what each guide says of the engine is the engine\'s: each file of the engine it cites exists; the first deployment\'s line is the one the report writes, with no problem; the address of the check is the line\'s; each token\'s permissions cite GitHub\'s documentation; the step of § 7.4 that sets the access of the secret says « All repositories », and a step that says otherwise is caught in either guide', () => {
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
      if (link === ENGINE_REPO) continue;
      if (/^https?:/.test(link)) assert.match(link, /^https:\/\/docs\.github\.com\/en\//, `${file}: ${link}, a link out of GitHub's documentation`);
      else if (!link.startsWith('#')) assert.ok(existsSync(join(SETUP, link)), `${file}: ${link}, a link to no file`);
    }

    // The first deployment: no snapshot published, no problem, and the report says so in one line — the engine's, as it writes it.
    assert.ok(text.includes(line(first.comparison)), `${file} shows the line of a first deployment: ${line(first.comparison)}`);
    assert.ok(text.includes(second), `${file} shows the line of the next one: ${second}`);

    // The address the members' CI fetches the check from.
    assert.ok(text.includes(`${RAW_HOST}/${config.orgReadmeRepo}/HEAD/${CHECK_DIR}/`), `${file}: the address of the check`);

    // Each token: its permissions, each grounded on a page of GitHub's documentation.
    const siteRepo = `${EXAMPLE.org}/${new URL(EXAMPLE.site).hostname}`;
    for (const [title, secret, place] of [[titles.sync, 'README_SYNC_TOKEN', siteRepo], [titles.dispatch, SIGNAL_SECRET, `organizations/${EXAMPLE.org}`]]) {
      const section = sectionOf(text, title);
      // The address of the form filled in: the parameters GitHub documents, the permission of the table.
      const form = new URL(section.match(/`(https:\/\/github\.com\/settings\/personal-access-tokens\/new\?[^`]*)`/)?.[1]);
      assert.deepEqual(Object.fromEntries(form.searchParams), { name: secret, target_name: EXAMPLE.org, expires_in: '365', contents: 'write' }, `${file}, ${title}: the address of the form`);
      // The form where the secret is pasted: GitHub's, for the repository or the organisation that holds it.
      assert.ok(section.includes(`\`https://github.com/${place}/settings/secrets/actions/new\``), `${file}, ${title}: the address of the form of the secret`);
      assert.match(section, /\*\*Contents: Read and write\*\*/, `${file}, ${title}: its permission`);
      assert.ok(section.includes('https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens#repository-permissions-for-contents'), `${file}, ${title}: the page of its permission`);
      for (const [mark] of section.matchAll(unverified)) assert.ok(mark.includes('https://docs.github.com/en/') || sameClosest.test(mark), `${file}, ${title}: an unverified permission without its closest page: ${mark}`);
    }
    assert.ok([...text.matchAll(unverified)].length >= 1, `${file}: the permission not verified is marked`);
    // The right given to `gh` for the secret of the organisation is removed after use.
    assert.match(sectionOf(text, titles.dispatch), /^gh auth login --scopes "admin:org"[\s\S]*^gh secret set [\s\S]*^gh auth refresh --remove-scopes admin:org\b/m, `${file}, ${titles.dispatch}`);
    // The step that sets who gets the secret, not the section: its table names every choice GitHub offers.
    const step = secretAccessStep(text, titles.dispatch);
    assert.match(step, /All repositories/, `${file}, ${titles.dispatch}: the access of the secret`);
    const mutant = text.replace(step, step.replace('All repositories', 'Selected repositories'));
    assert.match(sectionOf(mutant, titles.dispatch), /All repositories/, `${file}: the mutant leaves the words elsewhere in the section`);
    assert.doesNotMatch(secretAccessStep(mutant, titles.dispatch), /All repositories/, `${file}: a step that gives the secret to selected repositories is caught`);
    assert.match(sectionOf(text, titles.expiration), sixtyDays, file);
    assert.match(sectionOf(text, titles.orgReadme), /\*\*public\*\*/, file);
  }
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the README of the repository, in each language, leads to the guide in that language and to no other, the manual of each language to the guide of its language, and each guide to the other', () => {
  // Each README and the guide of its language have the same name: README.md in English, README.fr.md in French.
  for (const name of ['README.md', 'README.fr.md']) {
    const readme = readFileSync(join(ROOT, name), 'utf8');
    const targets = [...readme.matchAll(/(?:\]\(|href=")zurp-o-matic\/setup\/(README(?:\.[a-z]{2})?\.md)/g)].map((m) => m[1]);
    assert.ok(targets.length >= 1, `${name} links to the guide`);
    assert.deepEqual([...new Set(targets)], [name], `${name} links to zurp-o-matic/setup/${name} only`);
  }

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
  assert.equal(en.length, 74, 'the headings of the English guide: its title, its contents, § 1 to § 11 and their subsections');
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

// 6 -------------------------------------------------------------------------------------------------
test('6. with the configuration each guide starts from, seedfault written in the simulator is published in the strict mode, with no problem that fails it; without its section or its status in the vocabulary, the strict mode fails', async () => {
  /** The build of the site of `config`, seedfault its one member, written by the command. */
  const build = async (config) => {
    const root = mkdtempSync(join(tmpdir(), 'setup-seedfault-'));
    writeFileSync(join(root, CONFIG_FILE), yaml.dump(config));
    try {
      await writeSeedfault(root, join(root, config.files.simulator, 'repos', 'seedfault'));
      return (await readAndSnapshot({ root, env: { [SOURCE_VAR]: 'simulator' } })).snapshot;
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  };
  const configs = GUIDES.map(startingConfig);
  assert.deepEqual(configs[1], configs[0], 'the same configuration in both guides');
  const [start] = configs;
  assert.equal(start.strict, false);
  const strict = { ...start, strict: true };
  const { products, problems } = await build(strict);
  assert.deepEqual(products.map((p) => [p.slug, p.section, p.status]), [['seedfault', 'homologation', 'released']]);
  assert.deepEqual(problems.filter((p) => STRICT_KINDS.includes(p.kind)), []);

  for (const [key, id] of [['sections', 'homologation'], ['statuses', 'released']]) {
    const vocabulary = { ...start.vocabulary, [key]: start.vocabulary[key].filter((v) => v !== id) };
    await assert.rejects(build({ ...strict, vocabulary }), new RegExp(id), `${key} without ${id}`);
  }
});

// 7 -------------------------------------------------------------------------------------------------
test('7. the configuration each guide starts from declares a tab for each file of the manual of seedfault, so that a site copied from it shows the whole manual at its first deployment; a tab left out of one guide is caught', () => {
  const names = MANUAL;
  /** The files of the manual of seedfault that the configuration `guide` starts from gives no tab. */
  const untabbed = (guide) => {
    const { manualTabs } = startingConfig(guide).vocabulary;
    return names.filter((name) => !manualTabs.includes(name));
  };

  for (const guide of GUIDES) {
    assert.deepEqual(untabbed(guide), [], `${guide.file}: files of the manual of seedfault without a tab in § 3`);
    for (const name of names) {
      const text = guide.text.replace(/^ {2}manualTabs: \[.*\]/m, (line) => line.replace(new RegExp(`\\b${name}\\b`), 'other'));
      assert.deepEqual(untabbed({ ...guide, text }), [name], `${guide.file}: ${name} left out is caught`);
    }
  }
});

// 8 -------------------------------------------------------------------------------------------------
test('8. the example of § 4.3, the same code in both guides, draws the name of a product; a character the font lacks leaves the line out and is said in the build log; a font file absent stops it', async () => {
  const examples = GUIDES.map(({ file, text }) => {
    const block = sectionOf(text, '4.3').match(/```js\n([\s\S]*?)```/);
    assert.ok(block, `${file}: the example of § 4.3`);
    return block[1].replace(/^import .*\n/gm, '').replace(/ *\/\/ .*$/gm, '');
  });
  assert.equal(examples[1], examples[0], 'the same code in both guides');

  const run = new (async () => {}).constructor('sharp', 'textLine', 'product', 'background', 'console', `${examples[0]}\nreturn card;`);
  const background = await sharp({ create: { width: 700, height: 200, channels: 4, background: '#000000' } }).png().toBuffer();
  const FONT = join(ROOT, 'zurp-o-matic', 'test', 'fonts', 'IBMPlexMono-Medium.ttf');
  /** The example on a product called `name`, its font file replaced by `fontFile`: whether the card has ink, and the build log. */
  const card = async (name, fontFile) => {
    const log = [];
    const drawn = await run(sharp, (text, options) => textLine(text, { ...options, fontFile }), { slug: 'rover', name }, background, { warn: (l) => log.push(l) });
    const { channels } = await sharp(drawn).stats();
    return { ink: channels[0].max > 0, log };
  };
  assert.deepEqual(await card('Rover', FONT), { ink: true, log: [] });
  const { ink, log } = await card('Rover 😀', FONT);
  assert.equal(ink, false, 'the card without the line');
  assert.equal(log.length, 1);
  assert.match(log[0], /rover.*😀/);
  await assert.rejects(card('Rover', join(ROOT, 'absent.ttf')), /cannot be read/);
});

// 9 -------------------------------------------------------------------------------------------------
test('9. the example of § 4.4, the same code in both guides, gives each heading of a manual its id and leads each link where the guide says: to the text shown, to its section when it has it, else to GitHub; it relates each image to the one delivered, never wider than its container, and leaves the alternative text of one not delivered', () => {
  const examples = GUIDES.map(({ file, text }) => {
    const block = sectionOf(text, '4.4').match(/```js\n([\s\S]*?)```/);
    assert.ok(block, `${file}: the example of § 4.4`);
    return block[1].replace(/^import .*\n/gm, '').replace(/^export /gm, '').replace(/^ *\/\/ .*\n/gm, '');
  });
  assert.equal(examples[1], examples[0], 'the same code in both guides');
  for (const { file, text } of GUIDES) assert.doesNotMatch(sectionOf(text, '4.4'), /```astro/, `${file}: the page is in § 4, once`);

  const manualHtml = new Function('MarkdownIt', 'manualHeadings', 'manualLink', `${examples[0]}\nreturn manualHtml;`)(MarkdownIt, manualHeadings, manualLink);
  const file = (name, lang, markdown) => ({ lang, file: `hardware/manual/${name}.${lang}.md`, markdown, images: [] });
  const links = ['#étape-2', 'setup.fr.md#absent', 'usage.en.md', 'usage.en.md#focus', 'api.en.md#x', 'setup.de.md', '../../README.md?plain=1#L3', '../../../x', 'https://example.com/'];
  const setup = file('setup', 'fr', `## Étape 2\n\n## !!!\n\n${links.map((href, i) => `[l${i}](${href})`).join(' ')}`);
  const product = {
    repo: `https://github.com/${EXAMPLE.org}/gizmo`,
    manual: { tabs: [{ id: 'api', files: [file('api', 'en', '## X')] }, { id: 'setup', files: [setup] }, { id: 'usage', files: [file('usage', 'en', '## Focus')] }], images: [] },
  };
  const html = manualHtml(product, 'setup', setup, ['setup', 'usage']);
  assert.deepEqual([...html.matchAll(/<h2(?: id="([^"]*)")?>/g)].map((m) => m[1] ?? null), ['setup.fr.étape-2', null]);
  const blob = `${product.repo}/blob/HEAD`;
  assert.deepEqual([...html.matchAll(/<a href="([^"]*)">/g)].map((m) => m[1]), [
    '#setup.fr.%C3%A9tape-2',
    '#setup.fr',
    '#usage.en',
    '#usage.en.focus',
    `${blob}/hardware/manual/api.en.md#x`,
    `${blob}/hardware/manual/setup.de.md`,
    `${blob}/README.md?plain=1#L3`,
    product.repo,
    'https://example.com/',
  ]);

  // The images: one delivered, inside a link too, one on the web, one the engine left out, one with no alternative text.
  const shown = [
    { src: 'images/a%20b.png', target: 'hardware/manual/images/a b.png' },
    { src: 'https://example.com/badge.svg', target: null },
    { src: 'images/absent.png', target: 'hardware/manual/images/absent.png' },
  ];
  const text = '![Plan <1>](<images/a b.png>) [![In a link](<images/a b.png>)](usage.en.md)\n\n![A *badge* <2>](https://example.com/badge.svg)\n\n![](images/absent.png)';
  const pictured = { ...file('overview', 'en', text), images: shown };
  const delivered = { source: shown[0].target, image: { src: '/_astro/plan.png', width: 1600, height: 1100 } };
  const withImages = { ...product, manual: { tabs: [...product.manual.tabs, { id: 'overview', files: [pictured] }], images: [delivered] } };
  const img = (alt) => `<img src="/_astro/plan.png" alt="${alt}" width="1600" height="1100" loading="lazy" style="max-width: 100%; height: auto">`;
  assert.equal(
    manualHtml(withImages, 'overview', pictured, ['overview', 'usage']),
    `<p>${img('Plan &lt;1&gt;')} <a href="#usage.en">${img('In a link')}</a></p>\n<p>A badge &lt;2&gt;</p>\n<p></p>\n`,
  );
});

// 10 ------------------------------------------------------------------------------------------------
test('10. the French guide has the tables and the lists of the English one, section by section: as many, in the same order, each of as many columns and rows, or steps, or items; a row, a step or an item missing from one guide is caught', () => {
  const [en, fr] = GUIDES.map((g) => tablesAndLists(g.text));
  for (const kind of ['a table', 'a numbered list', 'a list']) assert.ok(en.some((l) => l.includes(`: ${kind} of `)), `the guide has ${kind}`);
  assert.deepEqual(fr, en);

  for (const { file, text } of GUIDES) {
    for (const [what, line] of [
      ['a row of a table', /(?<=\n\|[-|]+\|\n)\|.*\n/],
      ['a step of a numbered list', /(?<=\n)2\. (?!\[).*\n/],
      ['an item of a list', /(?<=\n)- .*\n/],
    ]) {
      const mutant = text.replace(line, '');
      assert.notEqual(mutant, text, `${file}, ${what}: the mutant changes the guide`);
      assert.notDeepEqual(tablesAndLists(mutant), en, `${file}, ${what} missing is caught`);
    }
  }
});

// 11 ------------------------------------------------------------------------------------------------
test('11. what § 3 adds to the configuration each guide starts from, for the organisation README without a template, is accepted by the engine, the same in both guides; a field it does not declare is refused', () => {
  const added = GUIDES.map(({ file, text }) => {
    const block = text.match(/```yaml\n(projectSummary: [\s\S]*?)```/);
    assert.ok(block, `${file}: what § 3 adds`);
    return yaml.load(block[1]);
  });
  assert.deepEqual(added[1], added[0], 'the same in both guides');
  const start = startingConfig(GUIDES[0]);
  const config = parseConfig({ ...start, ...added[0] }, { root: ROOT });
  assert.equal(config.projectSummary, 'tagline');
  for (const key of ['readmeKitSiteTexts', 'readmeKitSections', 'readmeKitPitch']) assert.ok(config.files[key], key);
  assert.equal(config.files.readmeKitTemplates, null, 'without a template');
  assert.throws(() => parseConfig({ ...start, ...added[0], sheetFields: {} }, { root: ROOT }), /`projectSummary`/);
});

// 12 ------------------------------------------------------------------------------------------------
test('12. the commands of § 2 that take the engine, the same in both guides, with nothing to replace, put the folder of the latest release of the repository of the engine in place of the one there when its checksum is right; a checksum that differs, or a download that fails, leaves the folder in place', async () => {
  const commands = GUIDES.map(({ file, text, take }) => {
    const blocks = [...sectionOf(text, take).matchAll(/```sh\n([\s\S]*?)```/g)].map((m) => m[1]);
    assert.equal(blocks.length, 1, `${file}: one way to take the engine`);
    assert.doesNotMatch(blocks[0], /<[^>\n]+>|Acme/i, `${file}: a value to replace`);
    return blocks[0];
  });
  assert.equal(commands[1], commands[0], 'the same commands in both guides');

  const TAG = 'v9.8.7';
  const zip = `zurp-o-matic-${TAG}.zip`;
  const releases = `${new URL(ENGINE_REPO).pathname}/releases`;
  const box = mkdtempSync(join(tmpdir(), 'setup-take-'));
  /** What the release carries: its files by name, an address without its file a 404. */
  let attached = {};
  const server = createServer((req, res) => {
    if (req.url === `${releases}/latest`) return res.writeHead(302, { location: `${releases}/tag/${TAG}` }).end();
    if (req.url === `${releases}/tag/${TAG}`) return res.end('the release');
    const name = req.url.startsWith(`${releases}/download/${TAG}/`) && req.url.split('/').at(-1);
    if (name && Object.hasOwn(attached, name)) return res.end(attached[name]);
    return res.writeHead(404).end();
  });
  try {
    // The engine of the release, a hidden file in it.
    const repo = join(box, 'engine');
    const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: repo, stdio: 'pipe' });
    mkdirSync(join(repo, 'zurp-o-matic'), { recursive: true });
    writeFileSync(join(repo, 'zurp-o-matic', '.hidden'), 'hidden\n');
    writeFileSync(join(repo, 'zurp-o-matic', 'a.txt'), 'at the tag\n');
    git('init', '-q', '-b', 'main');
    git('add', '-A');
    git('commit', '-q', '-m', 'the tag');
    const bytes = git('archive', '--format=zip', 'HEAD', 'zurp-o-matic');
    const sum = (b) => `${createHash('sha256').update(b).digest('hex')}  ${zip}\n`;

    await new Promise((done) => server.listen(0, '127.0.0.1', done));
    /** `block` played as it is written, github.com apart, in a site whose engine is an old one: whether it succeeds, and the files of its engine. */
    const take = async (block) => {
      const site = mkdtempSync(join(box, 'site-'));
      mkdirSync(join(site, 'zurp-o-matic'));
      writeFileSync(join(site, 'zurp-o-matic', 'old.txt'), 'old\n');
      const script = block.replaceAll('https://github.com/', `http://127.0.0.1:${server.address().port}/`);
      const status = await new Promise((done, fail) => {
        const env = { ...process.env, NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1', TMPDIR: box };
        spawn('bash', ['-c', script], { cwd: site, stdio: 'ignore', env }).on('error', fail).on('close', done);
      });
      const engine = join(site, 'zurp-o-matic');
      assert.deepEqual(readdirSync(site), ['zurp-o-matic'], 'nothing else is written in the site');
      return { ok: status === 0, files: Object.fromEntries(readdirSync(engine).sort().map((f) => [f, readFileSync(join(engine, f), 'utf8')])) };
    };
    const taken = { ok: true, files: { '.hidden': 'hidden\n', 'a.txt': 'at the tag\n' } };
    const untouched = { ok: false, files: { 'old.txt': 'old\n' } };

    attached = { [zip]: bytes, [`${zip}.sha256`]: sum(bytes) };
    assert.deepEqual(await take(commands[0]), taken, 'the latest release');
    attached = { [zip]: bytes, [`${zip}.sha256`]: sum('other bytes') };
    assert.deepEqual(await take(commands[0]), untouched, 'a checksum that differs');
    attached = {};
    assert.deepEqual(await take(commands[0]), untouched, 'a download that fails');
  } finally {
    server.close();
    rmSync(box, { recursive: true, force: true });
  }
});

// 13 ------------------------------------------------------------------------------------------------
test('13. what § 8.2 says each deployment commits when nothing changed: the second still changes the snapshot and the report, the third neither; after a member added or removed, one deployment more changes both, the next neither', async () => {
  const root = mkdtempSync(join(tmpdir(), 'setup-deployments-'));
  try {
    const config = startingConfig(GUIDES[0]);
    writeFileSync(join(root, CONFIG_FILE), yaml.dump(config));
    const repos = join(root, config.files.simulator, 'repos');
    await writeSeedfault(root, join(repos, 'seedfault'));
    const org = join(repos, config.orgReadmeRepo);
    /** One deployment: the build, then its snapshot and its report published, as deploy.yml copies them. Returns those that changed. */
    const deploy = async () => {
      const { snapshot } = await readAndSnapshot({ root, env: { [SOURCE_VAR]: 'simulator' } });
      const published = { [PUBLISHED_SNAPSHOT]: readFileSync(join(root, SNAPSHOT_FILE), 'utf8'), [PUBLISHED_REPORT]: catalogReport(snapshot).markdown };
      return Object.entries(published).flatMap(([file, text]) => {
        const path = join(org, file);
        if (existsSync(path) && readFileSync(path, 'utf8') === text) return [];
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, text);
        return [file];
      });
    };
    const both = [PUBLISHED_SNAPSHOT, PUBLISHED_REPORT];
    assert.deepEqual([await deploy(), await deploy(), await deploy()], [both, both, []], 'the first three deployments');
    cpSync(join(repos, 'seedfault'), join(repos, 'gizmo'), { recursive: true });
    assert.deepEqual([await deploy(), await deploy(), await deploy()], [both, both, []], 'a member added');
    rmSync(join(repos, 'gizmo'), { recursive: true });
    assert.deepEqual([await deploy(), await deploy(), await deploy()], [both, both, []], 'a member removed');
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// 14 ------------------------------------------------------------------------------------------------
test('14. § 5 of each guide gives every command of the engine, once, and says the code 2 of those that return it and of no other; a command missing, or a code 2 not said, is caught', () => {
  const engine = join(ROOT, 'zurp-o-matic');
  // A command: a module that runs its own code when it is the script node was given.
  const commands = readdirSync(engine, { recursive: true })
    .map((path) => path.split('\\').join('/'))
    .filter((path) => path.endsWith('.mjs') && !path.startsWith('test/'))
    .map((path) => ({ path: `zurp-o-matic/${path}`, code: readFileSync(join(engine, path), 'utf8') }))
    .filter(({ code }) => /^if \(process\.argv\[1\] && /m.test(code))
    .map(({ path, code }) => `${path}${/\breturn 2;|\bprocess\.exit\(2\)/.test(code) ? ' 2' : ''}`)
    .sort();
  assert.ok(commands.includes('zurp-o-matic/integrity.mjs') && commands.includes('zurp-o-matic/config.mjs 2'), `the commands are read: ${commands.join(', ')}`);

  for (const { file, text, commands: title } of GUIDES) {
    const said = (guide) =>
      [...sectionOf(guide, title).matchAll(/^\| `node (zurp-o-matic\/\S+\.mjs)[^`]*` \| [^|]+ \| 1 ?: ([^|]+) \|$/gm)].map(([, path, codes]) => `${path}${/\. 2 ?: /.test(codes) ? ' 2' : ''}`).sort();
    assert.deepEqual(said(text), commands, file);
    for (const [what, mutant] of [
      ['a command missing', text.replace(/^\| `node zurp-o-matic\/kit-urls\.mjs` .*\n/m, '')],
      ['a code 2 not said', text.replace(/^(\| `node zurp-o-matic\/config\.mjs .*)\. 2 ?: .* \|$/m, '$1 |')],
    ]) {
      assert.notEqual(mutant, text, `${file}, ${what}: the mutant changes the guide`);
      assert.notDeepEqual(said(mutant), commands, `${file}: ${what} is caught`);
    }
  }
});

// 15 ------------------------------------------------------------------------------------------------
test('15. § 4 gives the home page and the page of a project whole, the same code in both guides, each once in the guide, before its optional sections; the step of INSTALL that wires Astro leads to them', () => {
  const PAGES = ['src/pages/index.astro', 'src/pages/[slug].astro'];
  const pages = GUIDES.map(({ file, lang, text }) => {
    const required = text.slice(text.indexOf('\n## 4. '), text.indexOf('\n### 4.1 '));
    const install = readFileSync(join(SETUP, '..', lang === 'en' ? 'INSTALL.md' : 'INSTALL.fr.md'), 'utf8').match(/^\d+\. .*#4-.*$/m)[0];
    return PAGES.map((page) => {
      const title = text.split('\n').filter((l) => l.startsWith('### ') && l.endsWith(`, \`${page}\``));
      assert.equal(title.length, 1, `${file}: ${page}, one heading`);
      assert.ok(required.includes(title[0]), `${file}: ${page}, before § 4.1`);
      const name = title[0].replace(/^### (.*), `.*$/, '$1');
      assert.ok(install.includes(`« ${name} »`), `${file}, the step of INSTALL that wires Astro: « ${name} »`);
      const [, code] = required.slice(required.indexOf(title[0])).match(/```astro\n([\s\S]*?)```/);
      assert.match(code, /<!doctype html>[\s\S]*<\/html>\n$/, `${file}: ${page}, whole`);
      return code.replace(/(^|[ ;,]) *\/\/ .*$/gm, '$1');
    });
  });
  assert.deepEqual(pages[1], pages[0], 'the same code in both guides');
});

// 16 ------------------------------------------------------------------------------------------------
/**
 * The fields of the collection, each by its path (`release.tag`, `manual.tabs[].id`), with its value when
 * absent: `null`, `undefined`, or `—` for one always there. What depends on the configuration is not
 * walked: the fields of `sheetFields`, the contents of `artifacts` and of `repoFiles`. An image is
 * Astro's: the schema of the engine does not say what it holds.
 */
function collectionFields() {
  const config = { ...parseConfig(startingConfig(GUIDES[0]), { root: ROOT }), sheetFields: {} };
  const image = z.custom(() => true);
  const found = {};
  const walk = (schema, path) => {
    let absent = '—';
    let inner = schema;
    for (; ['optional', 'nullable'].includes(inner.def.type); inner = inner.def.innerType) absent = inner.def.type === 'optional' ? 'undefined' : 'null';
    if (path) found[path] = inner.def.type === 'null' ? 'null' : absent;
    if (['artifacts', 'repoFiles'].includes(path)) return;
    if (inner.def.type === 'array' && inner.def.element.def.type === 'object') walkShape(inner.def.element, `${path}[].`);
    else if (inner.def.type === 'object') walkShape(inner, path && `${path}.`);
  };
  const walkShape = (object, prefix) => {
    for (const [name, field] of Object.entries(object.def.shape)) walk(field, `${prefix}${name}`);
  };
  walk(collectionSchema(config, image), '');
  return found;
}

test('16. the table of the fields of a product, in each guide, has every field of the schema of the collection, those of the objects inside included, each once, with its value when absent, and no other; those of the configuration are said once, not listed; a field missing, one that does not exist, or a wrong value when absent is caught', () => {
  const expected = collectionFields();
  for (const path of ['release.tag', 'release.publishedAt', 'license.spdx_id', 'manual.tabs[].files[].images[].target', 'manual.images[].image', 'poster']) assert.ok(Object.hasOwn(expected, path), `the schema is walked: ${path}`);

  /** What the table of the fields of `guide` gets wrong, one line each. */
  const fieldProblems = (guide) => {
    const required = guide.slice(guide.indexOf('\n## 4. '), guide.indexOf('\n### 4.1 '));
    const [, table] = required.match(/`release\.version`\.\n\n\|.*\n\|[-|]+\|\n((?:\|.*\n)+)/);
    const rows = [...table.matchAll(/^\| `([^`]+)` \| (.+) \| ([^|]+) \|$/gm)].map(([, path, , absent]) => [path, absent.match(/^(?:`(null|undefined)`|(—)$)/)?.slice(1).find(Boolean)]);
    const found = [];
    if (rows.length !== table.trim().split('\n').length) found.push('a row not read');
    for (const [path, absent] of Object.entries(expected)) {
      const own = rows.filter(([p]) => p === path);
      if (own.length !== 1) found.push(`${path}: ${own.length} rows`);
      else if (own[0][1] !== absent) found.push(`${path}: ${own[0][1]} when absent, not ${absent}`);
    }
    for (const [path] of rows) if (!Object.hasOwn(expected, path)) found.push(`${path}: not a field`);
    return found;
  };
  for (const { file, text } of GUIDES) {
    assert.deepEqual(fieldProblems(text), [], file);
    const row = (path) => text.split('\n').find((l) => l.startsWith(`| \`${path}\` |`));
    for (const [what, mutant, problem] of [
      ['a field missing', text.replace(`${row('release.publishedAt')}\n`, ''), 'release.publishedAt: 0 rows'],
      ['a field deep in the manual missing', text.replace(`${row('manual.tabs[].files[].lang')}\n`, ''), 'manual.tabs[].files[].lang: 0 rows'],
      ['a field that does not exist', text.replace(row('release.tag'), row('release.tag').replace('release.tag', 'release.version')), 'release.version: not a field'],
      ['a wrong value when absent', text.replace(row('kinds'), row('kinds').replace('`undefined`', '`null`')), 'kinds: null when absent, not undefined'],
    ]) assert.ok(fieldProblems(mutant).includes(problem), `${file}, ${what}: ${fieldProblems(mutant).join('; ')}`);
  }
});

// 17 ------------------------------------------------------------------------------------------------
test('17. each time a guide changes the visibility of seedfault, the settings of its repository come first, then the command of `gh` with the version it needs; a step without one of them, or with the command first, is caught', () => {
  const SETTINGS = `https://github.com/${EXAMPLE.org}/seedfault/settings`;
  /** The steps of `guide` that change a visibility with `gh`, and what each lacks before its command. */
  const visibilitySteps = (guide) =>
    guide.split(/^(?=\d+\. |#)/m).filter((step) => step.includes('--accept-visibility-change-consequences')).map((step) => {
      const [before] = step.split('```sh');
      const [settings, version] = [before.indexOf(SETTINGS), before.indexOf('`gh` 2.61.0')];
      return settings >= 0 && version > settings ? 'ok' : 'not the settings, then the version';
    });
  for (const { file, text } of GUIDES) {
    assert.deepEqual(visibilitySteps(text), ['ok', 'ok', 'ok'], `${file}: § 8.3, then twice § 10`);
    assert.ok(visibilitySteps(text.replace(SETTINGS, '')).some((s) => s !== 'ok'), `${file}: the settings missing`);
    assert.ok(visibilitySteps(text.replace('`gh` 2.61.0', '`gh`')).some((s) => s !== 'ok'), `${file}: the version missing`);
  }
});
