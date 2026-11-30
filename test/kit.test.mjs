// The tests of the README kit's coherence with the site (zurp-o-matic/kit-urls.mjs): every URL of
// the site a file of the kit cites is a file of the built site — read in the kit's output, never
// in a list; a URL added to a template is checked, a file gone from dist/ is caught. And the guard of
// zurp-o-matic/readme-kit.mjs: a name a template shows that its view does not hold fails the kit.
// The signal workflow of the kit, and its target (the site's repository: deduced, declared or
// unknown); the members against the kit after it (zurp-o-matic/catalog/member-kit.mjs): notices,
// never a failure.
// And the engine's own templates (zurp-o-matic/readme-kit/): the kit of an organisation that gives
// none, each replaced by the organisation's file of the same name; its guide, the contract of a
// member drawn from the configuration; neutral, no text of an organisation in them.
//
// Run with `npm test` (needs `npm ci`). The kit is generated in a temporary site root (a copy of
// zurp-o-matic.yml, content/ and the simulator); its dist/ is written by the test.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import sharp from 'sharp';
import yaml from 'js-yaml';

import { parseConfig, readConfig } from '../zurp-o-matic/config.mjs';
import { readAndSnapshot } from '../zurp-o-matic/catalog/loader.mjs';
import { loadBuiltCatalog } from '../zurp-o-matic/catalog/built.mjs';
import { POSTER_EXT } from '../zurp-o-matic/catalog/schema.mjs';
import { KIT_DIR, kitUrlProblems, readKit, siteUrlsIn } from '../zurp-o-matic/kit-urls.mjs';
import { githubBackend } from '../zurp-o-matic/catalog/source.mjs';
import { KINDS, failsStrict, problem } from '../zurp-o-matic/catalog/problems.mjs';
import { MEMBER_FILES_NAME, blockState, readMemberFiles } from '../zurp-o-matic/catalog/member-kit.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENGINE = join(ROOT, 'zurp-o-matic');

/** A temporary dist/: a file at each path. */
function makeDist(dir, paths) {
  for (const p of paths) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), 'x');
  }
  return dir;
}

// 1 -------------------------------------------------------------------------------------------------
test('1. the URLs of the site in a text: written as is (Markdown, HTML, a sentence), or encoded in another URL; a folder is its index.html; a placeholder makes an example; another host is not the site', () => {
  const site = 'https://example.org';
  const text = [
    '<a href="https://example.org/"><img src="https://example.org/brand/a.webp" alt="A"></a>',
    '[**🌐 example.org**](https://example.org)',
    '![status](https://img.shields.io/endpoint?url=https%3A%2F%2Fexample.org%2Fbrand%2Fstatus%2Fgizmo.json)',
    '- The plate, https://example.org/brand/plate.webp, the photo.',
    'Its anchors: `https://example.org/gizmo/#setup`.',
    '`https://example.org/brand/status/<produit>.json` and the [page](https://example.org/<slug>/).',
    'https://example.org.evil.test/x https://other.test/example.org/y https://example.organic/z http://example.org/w',
    '<https://example.org/caf%C3%A9.png?v=2>',
  ].join('\n');
  assert.deepEqual(siteUrlsIn(text, site), [
    { url: 'https://example.org/', path: 'index.html', example: false },
    { url: 'https://example.org/brand/a.webp', path: 'brand/a.webp', example: false },
    { url: 'https://example.org', path: 'index.html', example: false },
    { url: 'https://example.org/brand/status/gizmo.json', path: 'brand/status/gizmo.json', example: false },
    { url: 'https://example.org/brand/plate.webp', path: 'brand/plate.webp', example: false },
    { url: 'https://example.org/gizmo/#setup', path: 'gizmo/index.html', example: false },
    { url: 'https://example.org/brand/status/<produit>.json', path: null, example: true },
    { url: 'https://example.org/<slug>/', path: null, example: true },
    { url: 'https://example.org/caf%C3%A9.png?v=2', path: 'café.png', example: false },
  ]);

  const paths = ['index.html', 'brand/a.webp', 'brand/status/gizmo.json', 'brand/plate.webp', 'gizmo/index.html', 'café.png'];
  const kit = new Map([['kit.md', text]]);
  const dist = makeDist(mkdtempSync(join(tmpdir(), 'zurp-dist-')), paths);
  assert.deepEqual(kitUrlProblems(kit, { site, distDir: dist }), { problems: [], checked: 7, examples: 2, files: 1 });
  // Each file gone is caught, naming the URL and the file of the kit that cites it.
  for (const path of paths) {
    rmSync(join(dist, path));
    const { problems } = kitUrlProblems(kit, { site, distDir: dist });
    const urls = siteUrlsIn(text, site).filter((u) => u.path === path).map((u) => u.url);
    assert.deepEqual(problems, urls.map((u) => `kit.md: ${u} is not a file of the built site (dist/${path})`), path);
    writeFileSync(join(dist, path), 'x');
  }
  // A folder where the URL names a file is not one; a path out of dist/ is no file of it.
  rmSync(join(dist, 'brand', 'a.webp'));
  mkdirSync(join(dist, 'brand', 'a.webp'));
  assert.deepEqual(kitUrlProblems(kit, { site, distDir: dist }).problems, ['kit.md: https://example.org/brand/a.webp is not a file of the built site (dist/brand/a.webp)']);
  assert.deepEqual(kitUrlProblems(new Map([['k.md', 'https://example.org/a/../../etc/passwd']]), { site, distDir: dist }).problems, [
    'k.md: https://example.org/a/../../etc/passwd is not a file of the built site (not a path of a file)',
  ]);
  rmSync(dist, { recursive: true, force: true });
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the kit of the simulator, through the command: every file it writes cites the site and is checked; a file gone from dist/, a URL added to a template — even encoded in another — fail, naming the URL and the file of the kit', async () => {
  const root = mkdtempSync(join(tmpdir(), 'zurp-root-'));
  cpSync(join(ROOT, 'zurp-o-matic.yml'), join(root, 'zurp-o-matic.yml'));
  // The site's interpretation (`files.interpretation`), where the configuration names it: the real one.
  symlinkSync(join(ROOT, 'src'), join(root, 'src'));
  cpSync(join(ROOT, 'content'), join(root, 'content'), { recursive: true });
  cpSync(join(ROOT, 'catalog-simulator'), join(root, 'catalog-simulator'), { recursive: true });
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const config = readConfig(root);
  const kitCmd = () => execFileSync(process.execPath, [join(ENGINE, 'readme-kit.mjs'), '--root', root], { stdio: 'pipe' });
  const check = () => spawnSync(process.execPath, [join(ENGINE, 'kit-urls.mjs'), '--root', root], { encoding: 'utf8' });

  // Without the kit, or without dist/: a failure that says what to run.
  let run = check();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /no README kit at .* — generate the kit first \(node zurp-o-matic\/readme-kit\.mjs\)/);
  assert.doesNotMatch(run.stderr, /npm run/, 'the engine names no script of the site');
  kitCmd();
  run = check();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /no built site at .*\/dist — run the build first/);

  // Every file the kit writes cites the site; dist/ gets a file at each path cited.
  const kit = readKit(join(root, KIT_DIR));
  assert.ok(kit.size >= 11 && kit.has('profile/README.md') && kit.has('readme-kit/README.md') && kit.has('readme-kit/footer.md') && kit.has('readme-kit/repos/kraken.md'));
  const cited = new Set();
  for (const [name, text] of kit) {
    const urls = siteUrlsIn(text, config.site).filter((u) => !u.example);
    assert.ok(urls.length > 0, `${name} cites the site`);
    for (const u of urls) cited.add(u.path);
  }
  // Among them: the site's root, a product page, the status JSON given to shields.io, the guide's avatar.
  for (const path of ['index.html', 'kraken/index.html', 'brand/posters/kraken.webp', 'brand/status/kraken.json', 'brand/badges/kraken/hardware.svg', 'brand/signature.png', 'brand/avatar.png', 'brand/social/kraken.jpg']) {
    assert.ok(cited.has(path), `${path}: cited by the kit`);
  }
  assert.ok(![...cited].some((p) => p === null || p.includes('<')), 'no example is a path');
  const examples = kitUrlProblems(new Map([['g', kit.get('readme-kit/README.md')]]), { site: config.site, distDir: root }).examples;
  assert.ok(examples >= 3, `the guide's examples (<produit>, <slug>) left out: ${examples}`);
  const dist = makeDist(config.files.dist, cited);
  run = check();
  assert.equal(run.status, 0, run.stderr);
  const { checked } = kitUrlProblems(kit, { site: config.site, distDir: dist });
  assert.ok(run.stdout.startsWith(`OK: ${checked} URL(s) of https://zurp-astronomics.github.io cited by ${kit.size} of the ${kit.size} file(s) of the README kit, every one a file of dist`), run.stdout);

  // A file gone from dist/: every file of the kit citing it says so.
  rmSync(join(dist, 'brand', 'signature.png'));
  run = check();
  assert.equal(run.status, 1);
  assert.match(run.stderr, /^FAIL: 2 problem\(s\)/);
  for (const name of ['readme-kit/footer.md', 'readme-kit/README.md']) {
    assert.ok(run.stderr.includes(`  - ${name}: https://zurp-astronomics.github.io/brand/signature.png is not a file of the built site (dist/brand/signature.png)\n`), `${name}\n${run.stderr}`);
  }
  writeFileSync(join(dist, 'brand', 'signature.png'), 'x');
  assert.equal(check().status, 0);

  // A URL of the site added to a template, with no file behind it: caught the day it is added.
  const footer = join(root, 'content', 'readme-kit', 'product-footer.md');
  const original = readFileSync(footer, 'utf8');
  assert.ok(original.includes('<!-- {{{footer.end}}} -->'));
  writeFileSync(footer, original.replace('<!-- {{{footer.end}}} -->', '<p><img src="{{{siteUrl}}}/brand/added-by-this-test.svg"></p>\n<!-- {{{footer.end}}} -->'));
  kitCmd();
  run = check();
  assert.equal(run.status, 1);
  assert.equal(
    run.stderr,
    'FAIL: 1 problem(s) of the README kit against the built site\n  - readme-kit/footer.md: https://zurp-astronomics.github.io/brand/added-by-this-test.svg is not a file of the built site (dist/brand/added-by-this-test.svg)\n',
  );
  writeFileSync(footer, original);

  // The same, encoded in another URL (a shields.io endpoint), in every product's header.
  const header = join(root, 'content', 'readme-kit', 'product-header.md');
  writeFileSync(header, readFileSync(header, 'utf8').replace('</div>', '![x](https://img.shields.io/endpoint?url={{#urlencode}}{{{siteUrl}}}/brand/added/{{{slug}}}.json{{/urlencode}})\n</div>'));
  kitCmd();
  run = check();
  assert.equal(run.status, 1);
  const slugs = [...kit.keys()].filter((n) => n.startsWith('readme-kit/repos/')).map((n) => n.slice('readme-kit/repos/'.length, -'.md'.length));
  assert.match(run.stderr, new RegExp(`^FAIL: ${slugs.length} problem\\(s\\)`));
  for (const slug of slugs) {
    assert.ok(run.stderr.includes(`  - readme-kit/repos/${slug}.md: https://zurp-astronomics.github.io/brand/added/${slug}.json is not a file of the built site (dist/brand/added/${slug}.json)\n`), slug);
  }
  rmSync(root, { recursive: true, force: true });
});

// 3 -------------------------------------------------------------------------------------------------
test('3. a template naming a value its view does not have fails the kit, nothing written, naming the template file and every absent name — a variable or a section, in every form, a partial too; a value present but empty (null, \'\', false, an empty list) and the helpers are names of the view', async () => {
  const root = mkdtempSync(join(tmpdir(), 'zurp-root-'));
  cpSync(join(ROOT, 'zurp-o-matic.yml'), join(root, 'zurp-o-matic.yml'));
  symlinkSync(join(ROOT, 'src'), join(root, 'src'));
  cpSync(join(ROOT, 'content'), join(root, 'content'), { recursive: true });
  cpSync(join(ROOT, 'catalog-simulator'), join(root, 'catalog-simulator'), { recursive: true });
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const out = join(root, KIT_DIR);
  const kitCmd = () => spawnSync(process.execPath, [join(ENGINE, 'readme-kit.mjs'), '--root', root], { encoding: 'utf8' });
  const templates = join(root, 'content', 'readme-kit');
  /** `from` replaced by `to` in a file of the templates; returns what puts it back. */
  const edit = (file, from, to) => {
    const path = join(templates, file);
    const text = readFileSync(path, 'utf8');
    assert.ok(text.includes(from), `${file}: ${from}`);
    writeFileSync(path, text.replace(from, to));
    return () => writeFileSync(path, text);
  };

  // zUrp Astronomics' templates name only values of their views.
  let run = kitCmd();
  assert.equal(run.status, 0, run.stderr);
  assert.ok(readKit(out).has('readme-kit/repos/kraken.md'));

  // Names the engine's views do not hold — the values of the product header before the routes went to
  // the templates —, in every form: escaped, as is (both ways), a section, an inverted one, a name in a
  // section (not found there nor higher), a dotted name, a partial not given; one also in a partial.
  // `slug`, in the section, is found higher in the context: not absent. Twice the same: named once.
  const backHeader = edit(
    'product-header.md',
    '</div>',
    '{{plateUrl}} {{{pageUrl}}} {{&posterUrl}} {{#statusBadgeUrl}}x{{/statusBadgeUrl}} {{^placeholders}}y{{/placeholders}} {{#header}}{{socialUrl}} {{slug}}{{/header}} {{header.avatarUrl}} {{plateUrl}} {{> placeholderSize}}\n</div>',
  );
  const backTable = edit('projects-table.md', '</tr>', '<td>{{url}}</td>\n</tr>');
  run = kitCmd();
  assert.equal(run.status, 1, run.stdout);
  assert.ok(
    run.stderr.includes(
      'readme-kit: the templates name 9 value(s) their view does not have — Mustache would show them empty; nothing is written.\n' +
        '  - content/readme-kit/projects-table.md: url\n' +
        '  - content/readme-kit/product-header.md: plateUrl, pageUrl, posterUrl, statusBadgeUrl, placeholders, socialUrl, header.avatarUrl, {{> placeholderSize}}\n',
    ),
    run.stderr,
  );
  rmSync(out, { recursive: true, force: true });
  run = kitCmd();
  assert.equal(run.status, 1);
  assert.equal(existsSync(out), false, 'nothing is written');
  backHeader();
  backTable();

  // Present but empty is not absent: null, '', false, an empty list — named directly, dotted, or in a
  // section of the object that holds them; and the helpers of the view, `badge` and `urlencode`.
  const backValues = edit('kit.yml', '  hardwareAlt: hardware licence\n', "  hardwareAlt: hardware licence\n  nothing: null\n  emptyText: ''\n  shown: false\n  none: []\n");
  edit(
    'product-header.md',
    '</div>',
    '[{{header.nothing}}{{{header.emptyText}}}{{#header.shown}}x{{/header.shown}}{{#header.none}}y{{/header.none}}]' +
      '[{{#header}}{{&nothing}}{{emptyText}}{{^shown}}{{^none}}z{{/none}}{{/shown}}{{/header}}]' +
      '{{#badge}}label|message|blue{{/badge}} {{#urlencode}}{{{siteUrl}}}/{{/urlencode}}\n</div>',
  );
  run = kitCmd();
  assert.equal(run.status, 0, run.stderr);
  assert.ok(
    readFileSync(join(out, 'readme-kit', 'repos', 'kraken.md'), 'utf8').includes('[][z]![label: message](https://img.shields.io/badge/label-message-blue) https%3A%2F%2Fzurp-astronomics.github.io%2F\n</div>'),
  );
  backValues();
  rmSync(root, { recursive: true, force: true });
});

// 4 -------------------------------------------------------------------------------------------------
// An organisation without a kit of its own: no `readmeKit`, no `files.readmeKit*` — nothing of
// zUrp Astronomics. Its members keep a card in Assets/, its manual in Assets/docs/.
const GIZMO = {
  org: 'Gizmo-Works',
  site: 'https://gizmo-works.example.org',
  reservedSlugs: [],
  orgReadmeRepo: '.github',
  members: { assets: 'Assets', sheet: 'card.yml', manual: 'docs' },
  vocabulary: { sections: ['tools', 'toys'], statuses: ['draft', 'done'], manualTabs: ['intro', 'howto'] },
  sheetFields: {
    pages: { type: 'number' },
    tags: { type: 'list', items: { type: 'text' }, optional: true },
    code: { type: 'text', pattern: '^GW-[0-9]{4}$', means: 'a part number GW-nnnn' },
  },
  files: { simulator: 'sim', dist: 'public_html' },
};
const PNG = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#345678' } }).png().toBuffer();

/** A site root of Gizmo Works, its configuration edited by `edit`, and its catalog read (the snapshot written). */
async function gizmoRoot(edit = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'zurp-gizmo-'));
  const config = structuredClone(GIZMO);
  edit(config);
  writeFileSync(join(root, 'zurp-o-matic.yml'), yaml.dump(config));
  const write = (path, content) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  };
  for (const [name, section, status] of [['Widget', 'tools', 'draft'], ['Sprocket', 'toys', 'done'], ['Anvil', 'tools', 'done']]) {
    write(`sim/repos/${name}/Assets/card.yml`, yaml.dump({ name, section, status, poster: 'pic.png', pages: 12, code: 'GW-0042' }));
    write(`sim/repos/${name}/Assets/pic.png`, PNG);
  }
  // Where zUrp Astronomics keeps its templates: never read without a key that names it.
  write('content/readme-kit/product-header.md', '---\nx: 1\n---\nGUESSED {{{slug}}}\n');
  write('content/readme-kit/guide.md', '---\nx: 1\n---\nGUESSED\n');
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  return root;
}
const kitOf = (root) => spawnSync(process.execPath, [join(ENGINE, 'readme-kit.mjs'), '--root', root], { encoding: 'utf8' });

test('4. an organisation without a kit of its own (no `readmeKit`, no `files.readmeKit*`): the kit is written from the engine\'s templates, in English — the organisation README by section in the catalog\'s order, the guide, a header per product, the footer —, every URL of the site it cites a file of any built site; no path of the site guessed', async () => {
  const root = await gizmoRoot();
  const config = readConfig(root);
  assert.equal(config.readmeKit, null);
  const run = kitOf(root);
  assert.equal(run.status, 0, run.stderr);
  const kit = readKit(join(root, KIT_DIR));
  const { products } = await loadBuiltCatalog({ root, config });
  assert.deepEqual(products.map((p) => p.slug), ['anvil', 'widget', 'sprocket'], 'the catalog: by section, then by name');
  assert.deepEqual([...kit.keys()], ['profile/README.md', 'readme-kit/README.md', 'readme-kit/footer.md', 'readme-kit/repos/anvil.md', 'readme-kit/repos/sprocket.md', 'readme-kit/repos/widget.md']);

  // The organisation README: its name, then each section and its products, in the catalog's order.
  const org = kit.get('profile/README.md');
  assert.ok(org.startsWith('<!-- Generated by zurp-o-matic at each deployment of the site'), org);
  assert.ok(org.includes('# Gizmo-Works\n'));
  const at = (text) => {
    const i = org.indexOf(text);
    assert.ok(i > -1, text);
    return i;
  };
  const order = ['## tools\n', '>Anvil</a></b>', '>Widget</a></b>', '## toys\n', '>Sprocket</a></b>'].map(at);
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'by section, in the catalog\'s order');
  for (const p of products) assert.ok(org.includes(`<a href="${p.repo}"><img src="${p.repo}/raw/HEAD/Assets/pic.png" alt="${p.name}" width="100"></a>`), p.slug);

  // A header per product: the poster by its path in the repository, a release badge; no text of the sheet.
  for (const p of products) {
    const header = kit.get(`readme-kit/repos/${p.slug}.md`);
    assert.ok(header.startsWith('<!-- readme-kit:header:begin — paste this block once'), header);
    assert.ok(header.trimEnd().endsWith('<!-- readme-kit:header:end -->'));
    assert.ok(header.includes('<img src="Assets/pic.png" alt="Poster" width="420">'));
    assert.ok(header.includes(`[![Latest release](https://img.shields.io/github/v/release/Gizmo-Works/${p.name}?include_prereleases&sort=date)](${p.repo}/releases)`), header);
    assert.equal(p.repo, `https://github.com/Gizmo-Works/${p.name}`);
    // The repository's name is in its URLs only: no text of the sheet.
    const text = header.replace(/https:\/\/[^\s")]+/g, '');
    assert.ok(!text.includes(p.name) && !text.includes('GW-0042') && !text.includes('12'), `${p.slug}: no text of the sheet\n${text}`);
  }
  // The footer: the same for every product, the site and the organisation.
  assert.equal(
    kit.get('readme-kit/footer.md'),
    '<!-- readme-kit:footer:begin — paste this block once, at the end of the README, and never again. Do not edit it. -->\n' +
      '<p align="center"><a href="https://gizmo-works.example.org/">gizmo-works.example.org</a> · <a href="https://github.com/Gizmo-Works">Gizmo-Works on GitHub</a></p>\n' +
      '<!-- readme-kit:footer:end -->\n',
  );
  // The guide, in English.
  const guide = kit.get('readme-kit/README.md');
  assert.ok(guide.includes('# The guide of a member of Gizmo-Works\n') && guide.includes('## 2. The sheet\n'));
  // Nothing of the files where zUrp Astronomics keeps its templates: no key names them.
  for (const [name, text] of kit) assert.ok(!text.includes('GUESSED'), `${name}: a template the configuration does not name`);

  // The URLs of the site the engine's templates cite: its root only, a file of any built site.
  const cited = new Set([...kit.values()].flatMap((t) => siteUrlsIn(t, config.site).filter((u) => !u.example).map((u) => u.path)));
  assert.deepEqual([...cited], ['index.html']);
  makeDist(join(root, 'public_html'), ['index.html']);
  const check = spawnSync(process.execPath, [join(ENGINE, 'kit-urls.mjs'), '--root', root], { encoding: 'utf8' });
  assert.equal(check.status, 0, check.stderr);
  rmSync(root, { recursive: true, force: true });
});

// 5 -------------------------------------------------------------------------------------------------
test('5. an organisation replaces one template, the product header, by a file of that name in its folder of templates: its header, the engine\'s other templates; its kit.yml reaches every template; a folder named and absent fails', async () => {
  const root = await gizmoRoot((c) => (c.files.readmeKitTemplates = 'kit'));
  // Nothing in the folder yet but kit.yml: the engine's templates, every one.
  mkdirSync(join(root, 'kit'));
  let run = kitOf(root);
  assert.equal(run.status, 0, run.stderr);
  const engines = readKit(join(root, KIT_DIR));
  assert.ok(engines.get('readme-kit/repos/anvil.md').startsWith('<!-- readme-kit:header:begin'));

  writeFileSync(join(root, 'kit', 'kit.yml'), 'header:\n  label: Le produit\n');
  writeFileSync(join(root, 'kit', 'product-header.md'), '---\nTemplate: our header\n---\n\n<!-- our header -->\n[{{{header.label}}}]({{{repo}}}) {{{slug}}}\n');
  run = kitOf(root);
  assert.equal(run.status, 0, run.stderr);
  const kit = readKit(join(root, KIT_DIR));
  assert.deepEqual([...kit.keys()], [...engines.keys()]);
  for (const name of ['Anvil', 'Sprocket', 'Widget']) {
    const slug = name.toLowerCase();
    assert.equal(kit.get(`readme-kit/repos/${slug}.md`), `<!-- our header -->\n[Le produit](https://github.com/Gizmo-Works/${name}) ${slug}\n`, slug);
  }
  for (const name of ['profile/README.md', 'readme-kit/README.md', 'readme-kit/footer.md']) assert.equal(kit.get(name), engines.get(name), `${name}: the engine's`);

  // A key of kit.yml the engine gives a view itself: refused, naming it.
  writeFileSync(join(root, 'kit', 'kit.yml'), 'slug: nope\n');
  run = kitOf(root);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /readme-kit: kit\/kit\.yml: `slug` is a value the engine gives the template product-header/);
  rmSync(join(root, 'kit'), { recursive: true });
  run = kitOf(root);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /readme-kit: missing folder kit \(named by zurp-o-matic\.yml, `files\.readmeKitTemplates`\)/);
  rmSync(root, { recursive: true, force: true });
});

// 6 -------------------------------------------------------------------------------------------------
test('6. the engine\'s guide is the contract of a member, from the configuration: where its sheet is, each field — the engine\'s and the organisation\'s — with its type, whether it is required, its meaning and pattern; the sections and statuses; the poster\'s formats; the manual\'s tabs and files; the header and the footer to paste — a field added to `sheetFields` is in it', async () => {
  const root = await gizmoRoot();
  assert.equal(kitOf(root).status, 0);
  const guide = readFileSync(join(root, KIT_DIR, 'readme-kit', 'README.md'), 'utf8');
  const has = (text) => assert.ok(guide.includes(text), `${text}\n---\n${guide}`);
  // Where the sheet is (`members`).
  has('holds its sheet, `Assets/card.yml`. What the site reads of it is in `Assets/`');
  // Every field, the engine's base then the organisation's, in order.
  const fields = [
    '- **`name`** — required; text.',
    '- **`section`** — required; text: one of `tools`, `toys`.',
    '- **`status`** — required; text: one of `draft`, `done`.',
    '- **`poster`** — required; text: the path of the poster in `Assets/` (§ 3).',
    '- **`pages`** — required; number.',
    '- **`tags`** — optional; list of text.',
    '- **`code`** — required; text: a part number GW-nnnn — it matches the regular expression `^GW-[0-9]{4}$`.',
  ];
  has(`${fields.join('\n')}\n\n`);
  has('```yaml\nname: …\nsection: …\nstatus: …\nposter: …\npages: …\ntags: …  # optional\ncode: …\n```');
  // The sections, in their order, and the statuses.
  has('- `tools`\n- `toys`\n');
  has('`status:` is one of `draft`, `done`.');
  // The poster's formats: those the engine accepts (catalog/schema.mjs).
  const formats = guide.match(/of one of these formats: ([^\n]+)\./)[1].split(', ').map((f) => f.replace(/^`\.|`$/g, ''));
  assert.deepEqual(formats, ['png', 'jpg', 'jpeg', 'webp', 'avif']);
  for (const f of formats) assert.ok(POSTER_EXT.test(`poster.${f}`), f);
  // The manual: its tabs in order, the name of a file.
  has('named `Assets/docs/<tab>.<lang>.md`:\n\n- `Assets/docs/intro.<lang>.md`\n- `Assets/docs/howto.<lang>.md`\n');
  // The header and the footer, how to paste them: each product's header file, the footer block as written.
  has('[Anvil](repos/anvil.md) · [Widget](repos/widget.md) · [Sprocket](repos/sprocket.md).');
  has(`\`\`\`\`markdown\n${readFileSync(join(root, KIT_DIR, 'readme-kit', 'footer.md'), 'utf8').trim()}\n\`\`\`\`\n`);
  assert.doesNotMatch(guide, /release a file of a kind|LICENSE-HARDWARE/, 'no artifacts nor root files declared: none said');

  // A field added to the configuration (optional: the products read stay valid) is in the guide.
  assert.ok(!guide.includes('`weight`'));
  const file = join(root, 'zurp-o-matic.yml');
  const config = yaml.load(readFileSync(file, 'utf8'));
  config.sheetFields.weight = { type: 'number', optional: true };
  config.artifacts = { kinds: { crate: { match: '*.crate', fetch: 'download' }, notes: { match: 'NOTES.txt', fetch: 'link' } }, select: ['crate'] };
  config.repoFiles = ['CHANGELOG.md'];
  writeFileSync(file, yaml.dump(config));
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const run = kitOf(root);
  assert.equal(run.status, 0, run.stderr);
  const after = readFileSync(join(root, KIT_DIR, 'readme-kit', 'README.md'), 'utf8');
  assert.ok(after.includes(`${fields.join('\n')}\n- **\`weight\`** — optional; number.\n\n`), after);
  assert.ok(after.includes('- `*.crate` — read by the site; selects the release\n- `NOTES.txt` — linked where GitHub serves it\n'), after);
  assert.ok(after.includes('when they are there:\n`CHANGELOG.md`.'), after);
  rmSync(root, { recursive: true, force: true });
});

// 7 -------------------------------------------------------------------------------------------------
test('7. the engine\'s templates are neutral: no text of an organisation — no zUrp but the engine\'s name, no Astronomics, no Embedded as a name, no product of the simulator nor of the test organisation', () => {
  const dir = join(ENGINE, 'readme-kit');
  const templates = readdirSync(dir).sort();
  assert.deepEqual(templates, ['guide.md', 'org-readme.md', 'product-footer.md', 'product-header.md', 'projects-table.md', 'signal-workflow.md']);
  const products = readdirSync(join(ROOT, 'catalog-simulator', 'repos'));
  assert.ok(products.length >= 8);
  const names = [...products, 'Widget', 'Sprocket', 'Anvil', 'Gizmo'];
  const found = [];
  for (const f of templates) {
    const text = readFileSync(join(dir, f), 'utf8');
    if (/astronomics/i.test(text)) found.push(`${f}: Astronomics`);
    if (/zurp(?!-o-matic)/i.test(text)) found.push(`${f}: zUrp`);
    if (/zurp-embedded|\bEmbedded\b/.test(text)) found.push(`${f}: Embedded`);
    for (const n of names) if (new RegExp(`\\b${n}\\b`, 'i').test(text)) found.push(`${f}: ${n}`);
  }
  assert.deepEqual(found, []);
});

// 8 -------------------------------------------------------------------------------------------------
test('8. Mustache is pinned to the exact version of the lockfile: the guard of the kit leans on its internals (Context.lookup, Writer.renderPartial)', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8'));
  const locked = lock.packages['node_modules/mustache'].version;
  assert.match(locked, /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.dependencies.mustache, locked, 'package.json: an exact version, the lockfile’s — no range');
  assert.equal(lock.packages[''].dependencies.mustache, locked, 'package-lock.json: the root’s declaration, the same');
});

// 9 -------------------------------------------------------------------------------------------------
test('9. the signal workflow: written from the engine\'s template when the site\'s repository is known — deduced from a site <org>.github.io, or declared (`siteRepo`) —, sending `zurp-catalog` to it at a release and at a push to main touching the assets; not written, and said, when it is unknown; an organisation replaces it by a file of the same name', async () => {
  // Deduced: the site is the organisation's GitHub Pages site.
  let root = await gizmoRoot((c) => (c.site = 'https://gizmo-works.github.io'));
  assert.equal(readConfig(root).siteRepo, 'Gizmo-Works/gizmo-works.github.io');
  let run = kitOf(root);
  assert.equal(run.status, 0, run.stderr);
  let kit = readKit(join(root, KIT_DIR));
  assert.deepEqual([...kit.keys()], ['profile/README.md', 'readme-kit/README.md', 'readme-kit/footer.md', 'readme-kit/repos/anvil.md', 'readme-kit/repos/sprocket.md', 'readme-kit/repos/widget.md', 'readme-kit/zurp-site.yml']);
  const workflow = kit.get('readme-kit/zurp-site.yml');
  assert.ok(workflow.includes('        run: gh api repos/Gizmo-Works/gizmo-works.github.io/dispatches -f event_type=zurp-catalog\n'), workflow);
  assert.ok(workflow.includes('          GH_TOKEN: ${{ secrets.ZURP_SITE_DISPATCH }}\n'), 'GitHub\'s expression as written');
  assert.ok(workflow.startsWith('# .github/workflows/zurp-site.yml — copied as is from readme-kit/zurp-site.yml of Gizmo-Works/.github'), workflow);
  const parsed = yaml.load(workflow);
  assert.deepEqual(parsed.on, {
    release: { types: ['published', 'unpublished', 'deleted'] },
    push: { branches: ['main'], paths: ['Assets/**', '.github/workflows/zurp-site.yml'] },
    workflow_dispatch: null,
  });
  assert.deepEqual(parsed.permissions, {});
  assert.equal(parsed.jobs.signal.steps.length, 1);
  // Every URL of the site it cites: the root (kit-urls.mjs checks it like the rest of the kit).
  assert.deepEqual(siteUrlsIn(workflow, 'https://gizmo-works.github.io').map((u) => u.path), ['index.html']);
  // The guide says to copy it, where, and what the build checks.
  let guide = kit.get('readme-kit/README.md');
  assert.ok(guide.includes('- [`zurp-site.yml`](zurp-site.yml) — the workflow of every product repository that signals the site (§ 7).\n'), guide);
  assert.ok(guide.includes('Copy [`zurp-site.yml`](zurp-site.yml), as is, to `.github/workflows/zurp-site.yml` in the product repository'), guide);
  assert.ok(guide.includes('it sends the event `zurp-catalog` to [Gizmo-Works/gizmo-works.github.io](https://github.com/Gizmo-Works/gizmo-works.github.io)'), guide);
  assert.ok(guide.includes('- `.github/workflows/zurp-site.yml` absent, or different from [`zurp-site.yml`](zurp-site.yml).\n'), guide);
  rmSync(root, { recursive: true, force: true });

  // Declared: a site served elsewhere, its repository in the configuration; with the files of the
  // root the organisation reads, which a push must touch to signal too.
  root = await gizmoRoot((c) => ((c.siteRepo = 'Gizmo-Works/www'), (c.repoFiles = ['CHANGELOG.md'])));
  assert.equal(readConfig(root).siteRepo, 'Gizmo-Works/www');
  run = kitOf(root);
  assert.equal(run.status, 0, run.stderr);
  kit = readKit(join(root, KIT_DIR));
  assert.ok(kit.get('readme-kit/zurp-site.yml').includes('run: gh api repos/Gizmo-Works/www/dispatches -f event_type=zurp-catalog\n'));
  assert.deepEqual(yaml.load(kit.get('readme-kit/zurp-site.yml')).on.push.paths, ['Assets/**', 'CHANGELOG.md', '.github/workflows/zurp-site.yml']);
  rmSync(root, { recursive: true, force: true });

  // Unknown: a site served elsewhere, nothing declared — no workflow, the kit says so, the guide too.
  root = await gizmoRoot();
  assert.equal(readConfig(root).siteRepo, null);
  run = kitOf(root);
  assert.equal(run.status, 0, run.stderr);
  kit = readKit(join(root, KIT_DIR));
  assert.ok(![...kit.keys()].some((k) => k.endsWith('.yml')), 'no signal workflow');
  assert.match(run.stdout, /README kit: no signal workflow written — the site's repository is unknown: https:\/\/gizmo-works\.example\.org is not Gizmo-Works's GitHub Pages site \(<org>\.github\.io\), and zurp-o-matic\.yml declares no `siteRepo`\n/);
  guide = kit.get('readme-kit/README.md');
  assert.ok(guide.includes('The kit writes no signal workflow: the repository of the site, <https://gizmo-works.example.org/>, is not known to it.'), guide);
  assert.ok(!guide.includes('zurp-site.yml'), 'no workflow named');
  rmSync(root, { recursive: true, force: true });

  // A `siteRepo` that is no owner/name is refused, naming the key.
  for (const bad of ['www', 'Gizmo-Works/', '/www', 'a/b/c', 42]) {
    assert.throws(() => parseConfig({ ...structuredClone(GIZMO), siteRepo: bad }, { root: '/r' }), /`siteRepo`: .* is not a repository owner\/name/, String(bad));
  }

  // The organisation replaces it by a signal-workflow.md of its own: its delimiters, its text.
  root = await gizmoRoot((c) => ((c.site = 'https://gizmo-works.github.io'), (c.files.readmeKitTemplates = 'kit')));
  mkdirSync(join(root, 'kit'));
  writeFileSync(join(root, 'kit', 'signal-workflow.md'), '---\nTemplate: ours\n---\n\n{{=<% %>=}}\n# ours <%&siteUrl%>/ → <%&siteRepo%> ${{ github.sha }}\n');
  run = kitOf(root);
  assert.equal(run.status, 0, run.stderr);
  assert.equal(readKit(join(root, KIT_DIR)).get('readme-kit/zurp-site.yml'), '# ours https://gizmo-works.github.io/ → Gizmo-Works/gizmo-works.github.io ${{ github.sha }}\n');
  rmSync(root, { recursive: true, force: true });
});

// 10 ------------------------------------------------------------------------------------------------
test('10. the members against the kit, after it: a signal workflow absent or different, a README absent, without a block or with a block edited — each a notice naming the repository and the file or the block; as is, nothing; in the log and the job summary; never a failure, strict included', async () => {
  const root = await gizmoRoot((c) => ((c.site = 'https://gizmo-works.github.io'), (c.strict = true)));
  const sim = join(root, 'sim', 'repos');
  const summary = join(root, 'summary.md');
  const kitRun = () =>
    spawnSync(process.execPath, [join(ENGINE, 'readme-kit.mjs'), '--root', root], {
      encoding: 'utf8',
      env: { ...process.env, GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: summary },
    });
  const said = (stdout) => stdout.split('\n').filter((l) => l.startsWith('  member out of step with the README kit (product published) — ')).map((l) => l.slice(l.indexOf(' — ') + 3));

  // No member holds anything yet: every one said, three times; the kit written, exit 0 (strict).
  let run = kitRun();
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /\n3 member\(s\) checked against the README kit — the header and the footer blocks of their README\.md, and their signal workflow against readme-kit\/zurp-site\.yml: 9 notice\(s\), nothing left out of the publication\n/);
  assert.deepEqual(said(run.stdout), ['Anvil', 'Sprocket', 'Widget'].flatMap((r) => [
    `repository ${r}: no .github/workflows/zurp-site.yml — the site is not signalled when the repository changes; copy readme-kit/zurp-site.yml of the README kit there, as is`,
    `repository ${r}: no README.md — its header block (readme-kit/repos/${r.toLowerCase()}.md of the README kit) is not pasted`,
    `repository ${r}: no README.md — its footer block (readme-kit/footer.md of the README kit) is not pasted`,
  ]));
  const ref = readKit(join(root, KIT_DIR));
  const workflow = ref.get('readme-kit/zurp-site.yml');
  const footer = ref.get('readme-kit/footer.md');
  const header = (slug) => ref.get(`readme-kit/repos/${slug}.md`);

  // Anvil holds them as is; Sprocket edited its header and its workflow (a comment), and has no
  // footer; Widget has no header and edited its footer, and no workflow.
  const write = (repo, path, text) => {
    mkdirSync(dirname(join(sim, repo, path)), { recursive: true });
    writeFileSync(join(sim, repo, path), text);
  };
  write('Anvil', 'README.md', `${header('anvil')}\n# Anvil\n\nWritten by hand.\n\n${footer}`);
  write('Anvil', '.github/workflows/zurp-site.yml', workflow);
  assert.ok(header('sprocket').includes('width="420"'));
  write('Sprocket', 'README.md', `${header('sprocket').replace('width="420"', 'width="300"')}\n# Sprocket\n`);
  write('Sprocket', '.github/workflows/zurp-site.yml', workflow.replace('# ', '#  '));
  assert.ok(footer.includes(' · '));
  write('Widget', 'README.md', `# Widget\n\n${footer.replace(' · ', ' - ')}`);
  const before = JSON.stringify([...readKit(sim)]);
  // The build reads them again (strict: nothing of the catalog fails it), the kit compares.
  const { snapshot, memberFiles } = await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  assert.deepEqual(snapshot.problems, [], 'the read: no problem, nothing of the kit in the snapshot');
  assert.ok(!readFileSync(join(root, '.zurp-catalog', 'remote.json'), 'utf8').includes('Written by hand'), 'the READMEs are not in the snapshot');
  assert.deepEqual(memberFiles.members.map((m) => [m.repo, m.files['README.md'] !== null, m.files['.github/workflows/zurp-site.yml'] !== null]), [['Anvil', true, true], ['Sprocket', true, true], ['Widget', true, false]]);
  assert.deepEqual(JSON.parse(readFileSync(join(root, '.zurp-catalog', MEMBER_FILES_NAME), 'utf8')), memberFiles, 'kept beside the snapshot');
  rmSync(summary, { force: true });
  run = kitRun();
  assert.equal(run.status, 0, run.stderr);
  const expected = [
    'repository Sprocket: .github/workflows/zurp-site.yml differs from readme-kit/zurp-site.yml of the README kit — copy it again, as is',
    'repository Sprocket, README.md: its header block differs from readme-kit/repos/sprocket.md of the README kit — paste it again, as is',
    'repository Sprocket, README.md: no footer block — paste readme-kit/footer.md of the README kit once, as is',
    'repository Widget: no .github/workflows/zurp-site.yml — the site is not signalled when the repository changes; copy readme-kit/zurp-site.yml of the README kit there, as is',
    'repository Widget, README.md: no header block — paste readme-kit/repos/widget.md of the README kit once, as is',
    'repository Widget, README.md: its footer block differs from readme-kit/footer.md of the README kit — paste it again, as is',
  ];
  // The log: the count, a line per notice, a `::warning::` annotation each; Anvil, as is, says nothing.
  assert.match(run.stdout, /\n3 member\(s\) checked against the README kit — .*: 6 notice\(s\), nothing left out of the publication\n/);
  assert.deepEqual(said(run.stdout), expected);
  for (const m of expected) assert.ok(run.stdout.includes(`::warning title=catalog::member out of step with the README kit (product published) — ${m}\n`), m);
  assert.ok(!run.stdout.includes('repository Anvil'), 'Anvil holds the kit as is');
  // The job summary: the section, a line per notice.
  const md = readFileSync(summary, 'utf8');
  assert.ok(md.startsWith('## Members against the README kit\n\n3 member(s) checked against the README kit'), md);
  assert.ok(md.includes(`### Members out of step with the README kit (the product is published)\n\n${expected.map((m) => `- ${m}`).join('\n')}\n`), md);
  // The engine wrote nothing in the members.
  assert.equal(JSON.stringify([...readKit(sim)]), before, 'the member repositories unchanged');

  // A notice: nothing left out, never in the strict mode's kinds.
  assert.equal(KINDS['member-kit'], 'notice');
  assert.equal(failsStrict(problem('member-kit', { repo: 'x', message: 'm' })), false);
  rmSync(root, { recursive: true, force: true });
});

// 11 ------------------------------------------------------------------------------------------------
test('11. what the build reads of a member for the kit: its README.md and its signal workflow, two GET of the contents endpoint per member, a 404 absent; a block is the same, edited (its first or last line held) or absent', async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const path = decodeURIComponent(new URL(url).pathname);
    calls.push([init.method ?? 'GET', path]);
    return path.endsWith('/README.md') ? new Response('# x\n') : new Response('{"message":"Not Found"}', { status: 404 });
  };
  const read = await readMemberFiles(githubBackend({ org: 'Gizmo-Works', fetchImpl }), [
    { slug: 'anvil', repo: 'https://github.com/Gizmo-Works/Anvil' },
    { slug: 'widget', repo: 'https://github.com/Gizmo-Works/Widget' },
  ]);
  assert.deepEqual(calls, [
    ['GET', '/repos/Gizmo-Works/Anvil/contents/README.md'],
    ['GET', '/repos/Gizmo-Works/Anvil/contents/.github/workflows/zurp-site.yml'],
    ['GET', '/repos/Gizmo-Works/Widget/contents/README.md'],
    ['GET', '/repos/Gizmo-Works/Widget/contents/.github/workflows/zurp-site.yml'],
  ]);
  assert.deepEqual(read, {
    paths: ['README.md', '.github/workflows/zurp-site.yml'],
    members: [
      { slug: 'anvil', repo: 'Anvil', files: { 'README.md': '# x\n', '.github/workflows/zurp-site.yml': null } },
      { slug: 'widget', repo: 'Widget', files: { 'README.md': '# x\n', '.github/workflows/zurp-site.yml': null } },
    ],
  });
  const failing = async () => new Response('boom', { status: 502 });
  await assert.rejects(readMemberFiles(githubBackend({ org: 'Gizmo-Works', fetchImpl: failing }), [{ slug: 'anvil', repo: 'https://github.com/Gizmo-Works/Anvil' }]), /HTTP 502/, 'a failed read fails the build, like every read');

  const block = '\n<!-- begin -->\n<p>a</p>\n<!-- end -->\n';
  assert.equal(blockState('# T\n<!-- begin -->\n<p>a</p>\n<!-- end -->\ntext', block), 'same');
  assert.equal(blockState('# T\n<!-- begin -->\n<p>b</p>\n<!-- end -->\n', block), 'edited');
  assert.equal(blockState('# T\n<p>a</p>\n<!-- end -->\n', block), 'edited');
  assert.equal(blockState('# T\n<!-- begin -->\n<p>a</p>\n', block), 'edited');
  assert.equal(blockState('# T\n<p>a</p>\n', block), 'absent');
  assert.equal(blockState('# T\r\n<!-- begin -->\r\n<p>a</p>\r\n<!-- end -->\r\n', block), 'edited', 'other line endings: not as is');
});
