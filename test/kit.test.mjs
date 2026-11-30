// The tests of the README kit's coherence with the site (zurp-o-matic/kit-urls.mjs): every URL of
// the site a file of the kit cites is a file of the built site — read in the kit's output, never
// in a list; a URL added to a template is checked, a file gone from dist/ is caught.
//
// Run with `npm test` (needs `npm ci`). The kit is generated in a temporary site root (a copy of
// zurp-o-matic.yml, content/ and the simulator); its dist/ is written by the test.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readConfig } from '../zurp-o-matic/config.mjs';
import { readAndSnapshot } from '../zurp-o-matic/catalog/loader.mjs';
import { KIT_DIR, kitUrlProblems, readKit, siteUrlsIn } from '../zurp-o-matic/kit-urls.mjs';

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
