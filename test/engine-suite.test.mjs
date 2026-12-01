// The engine's own suite (zurp-o-matic/test/*.test.mjs, its modules) and its data set
// (zurp-o-matic/test/data/) go with the engine, to any site: they read no site and name no
// organisation. Two guards, each tried on a suite written for the occasion:
//   - no reading of a site: no path of a site in the suite's code (catalog-simulator/, content/,
//     src/, scripts/, dist/, astro.config, an organisation's zurp-o-matic.yml, sites/ where this
//     repository carries its sites — the suite names the file of a configuration it writes by
//     CONFIG_FILE, in a root of its own), no call of the engine
//     that reads the site holding it by default (readConfig() without a root, siteRoot,
//     process.cwd(), readSnapshot without a configuration, loadBuiltCatalog without a root, a
//     command of the engine without --root), no way to the site holding the engine but the npm
//     dependencies support.mjs names; the data set's configuration keeps its files in it, and is no
//     real organisation's;
//   - neutral: no zUrp but the engine's name, no Astronomics, no Embedded as a name, no product of
//     either simulator (catalog-simulator/repos/ of each site this repository carries,
//     sites/zurp-astronomics/ and sites/zurp-embedded/), in the text of a file or in its path.
// The same rule holds for the engine's templates of the README kit (zurp-o-matic/readme-kit/), test
// 3: no text of an organisation, nor a product of the test organisation of the sites' own tests.
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

import { CONFIG_FILE } from '../zurp-o-matic/config.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SUITE = join(ROOT, 'zurp-o-matic', 'test');
/** The sites this repository carries, each in its folder of sites/ with its simulator and its organisation's configuration. */
const SITES = ['zurp-astronomics', 'zurp-embedded'].map((site) => join(ROOT, 'sites', site));
const SIMULATORS = SITES.map((site) => join(site, 'catalog-simulator'));
const SITE_CONFIGS = SITES.map((site) => join(site, CONFIG_FILE));

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const rel = (dir, file) => relative(dir, file).split(sep).join('/');
const isCode = (file) => /\.(mjs|js|cjs|ts)$/.test(file);
const isImage = (file) => /\.(png|jpe?g|webp|avif|gif)$/i.test(file);
/** The text of a module without its comments (block comments, and `//` comments at a line's start or after a blank). */
const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

/** The folders and files of a site, as a part of a path: never named by the suite. */
const SITE_PATHS = ['catalog-simulator', 'content', 'src', 'scripts', 'dist', '.astro', 'astro.config.mjs', 'astro.config.ts', CONFIG_FILE, 'sites'];
/** What the support module of the suite may read of the site holding the engine: its npm dependencies. */
const SITE_DEPENDENCIES = ['package.json', 'package-lock.json', 'node_modules'];

/** The text of each call of `name` in `text`: its arguments, its parentheses balanced. */
function callsOf(text, name) {
  const out = [];
  for (const m of text.matchAll(new RegExp(`\\b${name}\\(`, 'g'))) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    for (; i < text.length && depth; i++) {
      if (text[i] === '(') depth++;
      else if (text[i] === ')') depth--;
    }
    out.push(text.slice(start, i - 1));
  }
  return out;
}
/** The number of arguments of a call: its commas at depth 0, outside the brackets and braces. */
function argumentCount(args) {
  if (!args.trim()) return 0;
  let depth = 0;
  let n = 1;
  for (const c of args) {
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === ',' && depth === 0) n++;
  }
  return n;
}
/** The parts of a path in a text (split on / and \), each without the quotes, brackets and punctuation around it. */
const parts = (text) => text.split(/[\\/]/).map((p) => p.replace(/^[\s'"`([{]+|[\s'"`)\]};,.]+$/g, ''));

/**
 * What the suite in `dir` reads of a site, one line per finding (`<file>: <what>`): in its code (its
 * modules, comments left out), a site's path in a written string, a call reading the site holding
 * the engine by default, a way to that site outside support.mjs; in its other files, a site's path;
 * in the configuration of its data set (data/<CONFIG_FILE>), a file out of the data set.
 */
function siteReadings(dir) {
  const found = [];
  for (const file of walk(dir)) {
    const where = rel(dir, file);
    if (isImage(file)) continue;
    const raw = readFileSync(file, 'utf8');
    if (!isCode(file)) {
      for (const token of raw.split(/[\s"'`()[\]<>,]+/).filter((w) => /[\\/]/.test(w))) {
        for (const p of parts(token)) if (SITE_PATHS.includes(p)) found.push(`${where}: names ${token}`);
      }
      if (where === `data/${CONFIG_FILE}`) {
        const files = yaml.load(raw)?.files ?? {};
        for (const [key, path] of Object.entries(files)) {
          const to = resolve(dirname(file), String(path));
          if (isAbsolute(String(path)) || !to.startsWith(dirname(file) + sep)) found.push(`${where}: files.${key} ${path} is out of the data set`);
        }
      }
      continue;
    }
    const text = withoutComments(raw);
    for (const [literal] of text.matchAll(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g)) {
      for (const p of parts(literal.slice(1, -1))) if (SITE_PATHS.includes(p)) found.push(`${where}: names ${literal}`);
    }
    if (/\breadConfig\(\s*\)/.test(text)) found.push(`${where}: readConfig() reads the configuration of the site holding the engine`);
    if (/\bsiteRoot\b/.test(text)) found.push(`${where}: siteRoot is the site holding the engine`);
    if (/\bprocess\.cwd\(\)/.test(text)) found.push(`${where}: process.cwd() is the site the suite runs in`);
    for (const args of callsOf(text, 'readSnapshot')) if (argumentCount(args) < 2) found.push(`${where}: readSnapshot(${args}) reads the configuration of the site holding the engine`);
    for (const args of callsOf(text, 'loadBuiltCatalog')) if (!/\broot\b/.test(args)) found.push(`${where}: loadBuiltCatalog(${args}) reads the site holding the engine`);
    for (const name of ['spawnSync', 'execFileSync', 'spawn', 'execFile']) {
      for (const args of callsOf(text, name)) {
        if (!args.includes("'--root'") && !args.includes('basename(ENGINE)')) found.push(`${where}: ${name}(${args.split('\n')[0]}) runs a command of the engine on the site holding it`);
      }
    }
    if (where !== 'support.mjs') {
      if (/\bdirname\(\s*ENGINE\s*\)|\bENGINE\s*,\s*'\.\.'/.test(text)) found.push(`${where}: a way to the site holding the engine`);
    } else {
      const uses = text.match(/\bSITE\b/g)?.length ?? 0;
      const allowed = [...text.matchAll(/\bjoin\(\s*SITE\s*,\s*'([^']+)'\s*\)/g)].map((m) => m[1]);
      for (const p of allowed) if (!SITE_DEPENDENCIES.includes(p)) found.push(`${where}: reads ${p} of the site holding the engine`);
      if (uses !== allowed.length + 1 || /export\s+const\s+SITE\b/.test(text)) found.push(`${where}: the site holding the engine used for more than its npm dependencies`);
    }
  }
  return found;
}

/** The names the suite and its data set may not write: an organisation's, or a product of a simulator. */
function names() {
  const products = SIMULATORS.flatMap((s) => readdirSync(join(s, 'repos'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name));
  return [...new Set(products.map((p) => p.toLowerCase()))].sort();
}

/** Each organisation or product `products` the files of `dir` name, in their text or their path: `<file>: <name>`. */
function neutralityProblems(dir, products) {
  const found = [];
  for (const file of walk(dir)) {
    const where = rel(dir, file);
    for (const [what, text] of [['', where], [' (text)', isImage(file) ? '' : readFileSync(file, 'utf8')]]) {
      if (/astronomics/i.test(text)) found.push(`${where}${what}: Astronomics`);
      if (/zurp(?!-o-matic)/i.test(text)) found.push(`${where}${what}: zUrp`);
      if (/zurp-embedded|\bEmbedded\b/.test(text)) found.push(`${where}${what}: Embedded`);
      for (const n of products) if (new RegExp(`\\b${n}\\b`, 'i').test(text)) found.push(`${where}${what}: ${n}`);
    }
  }
  return found;
}

// 1 -------------------------------------------------------------------------------------------------
test('1. the engine\'s suite and its data set read no site: no path of a site, no call reading the site holding the engine by default, no way to it but its npm dependencies; the data set\'s files in it, of no real organisation — a suite written for the occasion is caught on each', () => {
  const files = walk(SUITE);
  assert.ok(files.filter(isCode).length >= 10, `${files.filter(isCode).length} modules of the suite read`);
  assert.ok(files.some((f) => rel(SUITE, f) === `data/${CONFIG_FILE}`) && files.some((f) => rel(SUITE, f).startsWith('data/sim/repos/')), 'the data set: a configuration and a simulator');
  assert.deepEqual(siteReadings(SUITE), [], 'the engine\'s suite reads a site');
  // The data set's organisation is fictive: neither site's.
  const dataOrg = yaml.load(readFileSync(join(SUITE, 'data', CONFIG_FILE), 'utf8')).org;
  for (const config of SITE_CONFIGS) assert.notEqual(yaml.load(readFileSync(config, 'utf8')).org, dataOrg, `${rel(ROOT, config)}: the data set's organisation is a real one`);

  // A suite written for the occasion: each reading caught, and only those.
  const dir = mkdtempSync(join(tmpdir(), 'suite-readings-'));
  const put = (path, text) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  put('caught.test.mjs', [
    "const a = readFileSync(join(root, 'catalog-simulator', 'README.md'));",
    "const b = readFileSync('content/site.yml');",
    "const c = join(root, 'src', 'lib', 'x.mjs');",
    'const d = `${root}/dist/index.html`;',
    "const e = 'scripts/check-dist.mjs';",
    "const f = join(root, 'zurp-o-matic.yml');",
    'const g = readConfig();',
    'const h = readSnapshot(file);',
    'const i = loadBuiltCatalog({ snapshotFile });',
    'const j = process.cwd();',
    'const k = siteRoot;',
    "const l = spawnSync(process.execPath, [join(ENGINE, 'readme-kit.mjs')]);",
    'const m = dirname(ENGINE);',
    "const n = join(root, 'sites', 'zurp-embedded', 'package.json');",
  ].join('\n'));
  put('support.mjs', ["const SITE = dirname(ENGINE);", "export const P = join(SITE, 'package.json');", "export const A = join(SITE, 'astro.config.mjs');"].join('\n'));
  put('clean.test.mjs', [
    '// reads content/site.yml and catalog-simulator/: in a comment',
    'const x = \'<img src="a.png">\';',
    'const y = join(root, CONFIG_FILE);',
    'const z = readConfig(root);',
    'const w = readSnapshot(join(root, SNAPSHOT_FILE), config);',
    'const v = loadBuiltCatalog({ snapshotFile, root, config });',
    "const u = 'public_html/index.html';",
    "const t = spawnSync(process.execPath, [join(ENGINE, 'kit-urls.mjs'), '--root', root]);",
    "const s = 'the content of a sheet, from its source';",
  ].join('\n'));
  put('data/zurp-o-matic.yml', 'org: Some-Org\nfiles:\n  simulator: ../../catalog-simulator\n  dist: public_html\n');
  put('data/sim/repos/A/hardware/manual/intro.en.md', '![x](../photo.png) see the content of src/lib/x.mjs\n');
  assert.deepEqual(siteReadings(dir).map((f) => f.split(':').slice(0, 2).join(':').replace(/ .*/, '')).sort(), [
    'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:',
    'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:', 'caught.test.mjs:',
    'data/sim/repos/A/hardware/manual/intro.en.md:',
    'data/zurp-o-matic.yml:', 'data/zurp-o-matic.yml:',
    'support.mjs:', 'support.mjs:',
  ], siteReadings(dir).join('\n'));
  const caught = siteReadings(dir).filter((f) => f.startsWith('caught.test.mjs: '));
  for (const [what, line] of [
    ['catalog-simulator', "'catalog-simulator'"],
    ['content/', "'content/site.yml'"],
    ['src', "'src'"],
    ['dist', '`${root}/dist/index.html`'],
    ['scripts/', "'scripts/check-dist.mjs'"],
    ['the configuration by name', "'zurp-o-matic.yml'"],
    ['readConfig()', 'readConfig()'],
    ['readSnapshot', 'readSnapshot(file)'],
    ['loadBuiltCatalog', 'loadBuiltCatalog({ snapshotFile })'],
    ['process.cwd()', 'process.cwd()'],
    ['siteRoot', 'siteRoot'],
    ['a command without --root', 'spawnSync('],
    ['dirname(ENGINE)', 'a way to the site holding the engine'],
    ['sites/', "'sites'"],
  ]) assert.ok(caught.some((f) => f.includes(line)), `${what}: caught\n${caught.join('\n')}`);
  rmSync(dir, { recursive: true, force: true });
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the engine\'s suite and its data set are neutral: no zUrp but the engine\'s name, no Astronomics, no Embedded as a name, no product of either simulator — in the text of a file or in its path; a suite written for the occasion is caught on each', () => {
  const products = names();
  assert.ok(products.length >= 10 && products.includes('kraken') && products.includes('gremlin'), `the products of both simulators: ${products.join(', ')}`);
  const files = walk(SUITE);
  assert.ok(files.length >= 20, `${files.length} files of the suite and its data set read`);
  assert.deepEqual(neutralityProblems(SUITE, products), [], 'a name of an organisation or of a product in the engine\'s suite');

  // A suite written for the occasion: each name caught, in a text or a path, and only those.
  const dir = mkdtempSync(join(tmpdir(), 'suite-names-'));
  const put = (path, text) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  put('a.test.mjs', '// the zUrp way\n');
  put('b.md', 'Astronomics\n');
  put('c.yml', 'org: zUrp-Embedded\n');
  put('d.mjs', "const p = 'Basilisk';\n");
  put('e.json', '{ "repo": "gremlin" }\n');
  put('data/sim/repos/Kraken/x.txt', 'x\n');
  put('clean.mjs', "// zurp-o-matic: the engine's name; an image embedded in a page\nconst c = CONFIG_FILE;\n");
  assert.deepEqual(neutralityProblems(dir, products).sort(), [
    'a.test.mjs (text): zUrp',
    'b.md (text): Astronomics',
    'c.yml (text): Embedded',
    'c.yml (text): zUrp',
    'd.mjs (text): basilisk',
    'data/sim/repos/Kraken/x.txt: kraken',
    'e.json (text): gremlin',
  ]);
  rmSync(dir, { recursive: true, force: true });
});

// 3 -------------------------------------------------------------------------------------------------
/** The products of the test organisation the sites' own tests write (Gizmo-Works and the other one's): no template names them either. */
const TEST_PRODUCTS = ['widget', 'sprocket', 'anvil', 'gizmo'];

test('3. the engine\'s templates of the README kit are neutral: no zUrp but the engine\'s name, no Astronomics, no Embedded as a name, no product of either simulator nor of the test organisation — a template written for the occasion is caught', () => {
  const dir = join(ROOT, 'zurp-o-matic', 'readme-kit');
  const templates = readdirSync(dir).sort();
  assert.deepEqual(templates, ['guide.md', 'member-check.md', 'member-readme.md', 'member-sheet.md', 'org-readme.md', 'product-footer.md', 'product-header.md', 'projects-table.md', 'signal-workflow.md']);
  const products = [...names(), ...TEST_PRODUCTS];
  assert.deepEqual(neutralityProblems(dir, products), [], 'a name of an organisation or of a product in the engine\'s templates');

  // The same templates, one of them given a product of the test organisation and of each simulator.
  const copy = mkdtempSync(join(tmpdir(), 'engine-templates-'));
  for (const f of templates) writeFileSync(join(copy, f), readFileSync(join(dir, f)));
  writeFileSync(join(copy, 'guide.md'), `${readFileSync(join(dir, 'guide.md'), 'utf8')}\nSee Gizmo, Kraken and Gremlin.\n`);
  assert.deepEqual(neutralityProblems(copy, products).sort(), ['guide.md (text): gizmo', 'guide.md (text): gremlin', 'guide.md (text): kraken']);
  rmSync(copy, { recursive: true, force: true });
});
