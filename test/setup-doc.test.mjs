// The setup of the engine in an organisation (zurp-o-matic/setup/README.md): every key the
// configuration accepts is described there, whether it is required and its default (test 1); the
// guide and the reference deployment beside it are neutral — no zUrp but the engine's name and the
// names its code defines, no Astronomics, no Embedded, no organisation of a site, no product of a
// simulator (test 2); what the guide says of the engine is the engine's — the files it cites exist,
// the report of a first deployment is the line the engine writes, and each token's permission
// cites GitHub's documentation (test 3); and the README of the repository leads to it (test 4).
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
const GUIDE_FILE = join(SETUP, 'README.md');
const GUIDE = readFileSync(GUIDE_FILE, 'utf8');
const REFERENCE = readFileSync(join(SETUP, 'deploy.yml'), 'utf8');
const SITES = ['zurp-astronomics', 'zurp-embedded'];
/** The organisation of the examples: the engine's data set's, fictive. */
const EXAMPLE = yaml.load(readFileSync(join(ROOT, 'zurp-o-matic', 'test', 'data', CONFIG_FILE), 'utf8'));

/** Every key the configuration accepts, as the guide writes it: `org`, `members.assets`… */
const acceptedKeys = () => Object.entries(KEYS).flatMap(([section, keys]) => keys.map((k) => ({ key: section ? `${section}.${k}` : k, required: !Object.hasOwn(DEFAULTS[section] ?? {}, k) })));

/**
 * What the table of the keys of `guide` gets wrong, one line each: a key accepted without its row, a
 * row of a key not accepted, a row twice, « Required » not what the configuration does, a default
 * missing for a key that may be left out (or written for one that may not).
 */
function keyProblems(guide) {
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
    if (!/^(yes|no)\b/.test(row.required) || row.required.startsWith('yes') !== required) found.push(`${key}: « ${row.required} », but it is ${required ? 'required' : 'optional'}`);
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

// 1 -------------------------------------------------------------------------------------------------
test('1. every key the configuration accepts is described in the guide — its row, required or not as the configuration reads it, its default when it may be left out, its meaning; a row missing, wrong or of a key not accepted is caught', () => {
  const accepted = acceptedKeys();
  assert.equal(accepted.length, 31, `the keys of KEYS: ${accepted.map((a) => a.key).join(', ')}`);
  assert.deepEqual(keyProblems(GUIDE), []);

  const row = (key) => GUIDE.split('\n').find((l) => l.startsWith(`| \`${key}\` |`));
  for (const [what, guide, expected] of [
    ['a row missing', GUIDE.replace(`${row('files.dist')}\n`, ''), 'files.dist: no row'],
    ['a key required said optional', GUIDE.replace(row('reservedSlugs'), row('reservedSlugs').replace('| yes | — |', '| no | `[]` |')), 'reservedSlugs: « no », but it is required'],
    ['an optional key without its default', GUIDE.replace(row('strict'), row('strict').replace('| no | `false` |', '| no | — |')), 'strict: default « — » for a key optional'],
    ['a key not accepted', GUIDE.replace(row('strict'), `${row('strict')}\n| \`members.poster\` | yes | — | The poster of a member, by its path. |`), 'members.poster: a row, but not a key the configuration accepts'],
  ]) assert.ok(keyProblems(guide).includes(expected), `${what}: ${keyProblems(guide).join('; ')}`);
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the guide and the reference deployment are neutral: no zUrp but the engine\'s name and the names its code defines, no Astronomics, no Embedded, no organisation of a site, no product of a simulator; their example is the engine\'s fictive organisation; a zUrp added is caught, each name of the engine passes', () => {
  assert.deepEqual(neutralityProblems(GUIDE), [], 'zurp-o-matic/setup/README.md');
  assert.deepEqual(neutralityProblems(REFERENCE), [], 'zurp-o-matic/setup/deploy.yml');
  assert.ok(GUIDE.includes(EXAMPLE.org) && GUIDE.includes(EXAMPLE.site), `the example: ${EXAMPLE.org}, ${EXAMPLE.site}`);

  const names = `The engine's names: ${ENGINE_NAMES.map((n) => `\`${n}\``).join(', ')}; \`${SNAPSHOT_DIR}/report.md\`, \`zurp-o-matic/setup/deploy.yml\`, ${SOURCE_VAR}=github. A sentence ending on zurp-o-matic.`;
  assert.deepEqual(neutralityProblems(names), []);
  for (const [added, expected] of [
    ['The zUrp way.', 'zUrp: zUrp'],
    ['See sites/zurp-astronomics/.', 'zUrp: zurp-astronomics'],
    ['The secret ZURP_OTHER_TOKEN.', 'zUrp: ZURP_OTHER_TOKEN'],
    ['As zurp-site does.', 'zUrp: zurp-site'],
    ['Built for Astronomics.', 'Astronomics'],
    ['The Embedded way.', 'Embedded'],
    ['A cyclops.', 'the product cyclops'],
  ]) assert.ok(neutralityProblems(`${GUIDE}\n${added}\n`).includes(expected), `« ${added} »: ${neutralityProblems(`${GUIDE}\n${added}\n`).join('; ')}`);
});

// 3 -------------------------------------------------------------------------------------------------
test('3. what the guide says of the engine is the engine\'s: each file of the engine it cites exists; the first deployment\'s line is the one the report writes, with no problem; the address of the check is the line\'s; each token\'s permissions cite GitHub\'s documentation', () => {
  const cited = [...new Set([...GUIDE.matchAll(/`(zurp-o-matic\/[^`\s]+)`/g)].map((m) => m[1]))];
  assert.ok(cited.length >= 10, `${cited.length} files of the engine cited`);
  // The snapshot and the report the deployment publishes are files of the repository of the organisation README, not of the engine.
  for (const path of cited.filter((p) => ![PUBLISHED_SNAPSHOT, PUBLISHED_REPORT].includes(p))) assert.ok(existsSync(join(ROOT, path)), `${path}: cited by the guide, not a file of the engine`);
  for (const [, link] of GUIDE.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^https?:/.test(link)) assert.match(link, /^https:\/\/docs\.github\.com\/en\//, `${link}: a link out of GitHub's documentation`);
    else if (!link.startsWith('#')) assert.ok(existsSync(join(SETUP, link)), `${link}: a link to no file`);
  }

  // The first deployment: no snapshot published, no problem, and the report says so in one line.
  const config = { org: EXAMPLE.org, orgReadmeRepo: `${EXAMPLE.org}/${EXAMPLE.orgReadmeRepo}` };
  const first = comparePublished(null, { products: [], problems: [] }, config, SNAPSHOT_CONTRACT);
  assert.deepEqual(first.problems, [], 'no problem at the first deployment');
  const line = (comparison) => catalogReport({ read: 'github', products: [], comparison }).lines.find((l) => l.startsWith('comparison:'));
  assert.ok(GUIDE.includes(line(first.comparison)), `the guide shows the line of a first deployment: ${line(first.comparison)}`);
  const second = line({ repo: config.orgReadmeRepo, file: PUBLISHED_SNAPSHOT, state: 'compared', products: 3 });
  assert.ok(GUIDE.includes(second), `the guide shows the line of the next one: ${second}`);

  // The address the members' CI fetches the check from.
  assert.ok(GUIDE.includes(`${RAW_HOST}/${config.orgReadmeRepo}/HEAD/${CHECK_DIR}/`), 'the address of the check');

  // Each token: its permissions, each grounded on a page of GitHub's documentation.
  for (const title of ['7.3 `README_SYNC_TOKEN`', '7.4 `ZURP_SITE_DISPATCH`']) {
    const section = sectionOf(GUIDE, title);
    assert.match(section, /\*\*Contents: Read and write\*\*/, `${title}: its permission`);
    assert.ok(section.includes('https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens#repository-permissions-for-contents'), `${title}: the page of its permission`);
    for (const [unverified] of section.matchAll(/\(not\s+verified[\s\S]*?\)\*/g)) assert.ok(unverified.includes('https://docs.github.com/en/') || /same closest page/.test(unverified), `${title}: an unverified permission without its closest page: ${unverified}`);
  }
  assert.ok([...GUIDE.matchAll(/\(not\s+verified/g)].length >= 1, 'the permission not verified is marked');
  assert.match(sectionOf(GUIDE, '7.4 `ZURP_SITE_DISPATCH`'), /All repositories/);
  assert.match(sectionOf(GUIDE, '7.5 Expiration'), /60 days/);
  assert.match(sectionOf(GUIDE, '7.2 The repository of the organisation README'), /\*\*public\*\*/);
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the README of the repository leads to the guide', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  assert.ok(readme.includes('](zurp-o-matic/setup/README.md)'), 'a link to zurp-o-matic/setup/README.md');
});
