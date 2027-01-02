// A site built by Astro with the engine, wired as § 4 of the setup guide says (zurp-o-matic/setup/
// README.md: its `src/content.config.ts` and its `astro.config.mjs`, taken from the guide), in a
// temporary folder. On the engine's data set: Vite does not warn of the import of the organisation's
// interpretation, and that module is loaded (test 1). With the configuration § 3 starts from, on a seedfault
// of test and projects made here: the two pages of § 4 and the module of § 4.4, copied from the guide as
// they are, make a complete site (test 2), whose manual shows its images and whose links lead to what the
// page shows, else to GitHub (test 3). On the data set again, the two pages follow the order of the
// organisation (test 4), and the example of § 5 shows the icon of each product that has one (test 5). The
// footer of § 4, of each guide, says the commit of the site and the version of the engine (test 6).
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { ENGINE_PAGE } from '../zurp-o-matic/build-stamp.mjs';
import { CONFIG_FILE } from '../zurp-o-matic/config.mjs';
import { SOURCE_VAR } from '../zurp-o-matic/catalog/source.mjs';
import { ALT, DRAWING, MANUAL, releaseOf, served } from '../zurp-o-matic/test/seedfault-release.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENGINE = join(ROOT, 'zurp-o-matic');
const GUIDE = readFileSync(join(ENGINE, 'setup', 'README.md'), 'utf8');
const FRENCH_GUIDE = readFileSync(join(ENGINE, 'setup', 'README.fr.md'), 'utf8');

/** An icon no poster of the data set looks like: its colour, its proportions. */
const MARK = await sharp({ create: { width: 200, height: 100, channels: 3, background: '#00ff00' } }).png().toBuffer();

/** The code the guide gives for the file `name`: the first block under the line that ends with it, a heading or a sentence. */
function given(name) {
  const [, after] = GUIDE.split(new RegExp(`[ ,]+\`${name.replace(/[.[\]]/g, '\\$&')}\`:?\n`));
  assert.ok(after, `the guide introduces ${name}`);
  return after.match(/```\w+\n([\s\S]*?)```/)[1];
}

/**
 * A site in a temporary folder, wired as the guide says, that `prepare(site)` completes, built by Astro
 * from the simulator; then `check({ site, out })`, `out` what the build wrote in its log. `pages`: how
 * many pages it builds; `more`: what the environment of the build has more.
 */
async function buildSite(pages, prepare, check, more = {}) {
  const site = realpathSync(mkdtempSync(join(tmpdir(), 'site-build-')));
  try {
    cpSync(ENGINE, join(site, 'zurp-o-matic'), { recursive: true });
    symlinkSync(join(ROOT, 'node_modules'), join(site, 'node_modules'), 'junction');
    writeFileSync(join(site, 'package.json'), JSON.stringify({ name: 'site', type: 'module' }));
    mkdirSync(join(site, 'src', 'pages'), { recursive: true });
    writeFileSync(join(site, 'src', 'content.config.ts'), given('src/content.config.ts'));
    // Astro's and Vite's caches are in node_modules by default, here the repository's.
    const config = given('astro.config.mjs');
    const cached = config.replace('defineConfig({', "defineConfig({ cacheDir: './.cache/astro', vite: { cacheDir: './.cache/vite' },");
    assert.notEqual(cached, config);
    writeFileSync(join(site, 'astro.config.mjs'), cached);
    prepare(site);

    const { GITHUB_ACTIONS, GITHUB_STEP_SUMMARY, NODE_TEST_CONTEXT, ...env } = process.env;
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(site, 'node_modules', 'astro', 'bin', 'astro.mjs'), 'build'], {
      cwd: site,
      encoding: 'utf8',
      env: { ...env, [SOURCE_VAR]: 'simulator', ASTRO_TELEMETRY_DISABLED: '1', NO_COLOR: '1', ...more },
    });
    const out = stdout + stderr;
    assert.equal(status, 0, out);
    assert.match(out, new RegExp(`\\b${pages} page\\(s\\) built`));
    await check({ site, out });
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
}

test('1. the build of a site importing the engine\'s loader does not warn of the import of the interpretation, and runs that module', async () => {
  await buildSite(
    1,
    (site) => {
      cpSync(join(ENGINE, 'test', 'data'), site, { recursive: true });
      // The interpretation says when it is loaded.
      appendFileSync(join(site, 'lib', 'reading.mjs'), "\nconsole.log('the interpretation is loaded');\n");
      // A page that loads it too: Vite reads the engine once more, for the pages.
      writeFileSync(join(site, 'src', 'pages', 'index.astro'), [
        '---',
        "import { getCollection } from 'astro:content';",
        "import { loadInterpretation } from '../../zurp-o-matic/catalog/interpretation.mjs';",
        "import { readConfig } from '../../zurp-o-matic/config.mjs';",
        'const { file, interpret } = await loadInterpretation(readConfig(process.cwd()));',
        "const products = await getCollection('repoProducts');",
        '---',
        '<p>{file}: {typeof interpret}, {products.length} products</p>',
      ].join('\n'));
    },
    ({ site, out }) => {
      assert.doesNotMatch(out, /vite-ignore|cannot be analyzed|interpretation\.mjs/, 'a warning of Vite');
      assert.match(out, /^the interpretation is loaded$/m);
      assert.match(readFileSync(join(site, 'dist', 'index.html'), 'utf8'), /<p>lib\/reading\.mjs: function, 3 products<\/p>/);
    },
  );
});

/** The two pages of § 4 and the module of § 4.4 they need, written in `site` as the guide gives them. */
function copyPages(site) {
  mkdirSync(join(site, 'src', 'lib'));
  for (const file of ['src/lib/manual.mjs', 'src/pages/index.astro', 'src/pages/[slug].astro']) writeFileSync(join(site, file), given(file));
}

const MANUAL_DIR = join('catalog-simulator', 'repos', 'seedfault', 'hardware', 'manual');

/** The site of the guide alone: its configuration of § 3, its pages, and seedfault in the simulator, written by the command. */
function guideSite(site) {
  writeFileSync(join(site, CONFIG_FILE), GUIDE.match(/```yaml\n(org: [\s\S]*?)```/)[1]);
  const run = spawnSync(process.execPath, [...served(releaseOf('v1.0.0')), join(ENGINE, 'seedfault.mjs'), '--root', site, '--out', join(site, 'catalog-simulator', 'repos', 'seedfault')], { encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  copyPages(site);
}

/** A project added to the simulator of `site`: its sheet, its poster (`mark.png`) when the sheet names it, its releases. */
function addProject(site, name, sheet, releases = []) {
  const simulator = join(site, 'catalog-simulator');
  const assets = join(simulator, 'repos', name, 'hardware');
  mkdirSync(assets, { recursive: true });
  writeFileSync(join(assets, 'product.yml'), `name: ${name}\nstatus: done\ndescription: [One line.]\n${sheet}`);
  if (sheet.includes('mark.png')) writeFileSync(join(assets, 'mark.png'), MARK);
  mkdirSync(join(simulator, 'releases'), { recursive: true });
  writeFileSync(join(simulator, 'releases', `${name}.json`), JSON.stringify(releases.map(([tag_name, published_at]) => ({ tag_name, name: tag_name, published_at, draft: false, prerelease: false }))));
}

/** The page `path` of the site built, read as it is. */
const pageOf = (site, ...path) => readFileSync(join(site, 'dist', ...path, 'index.html'), 'utf8');

/** The images of `html`, each with its `alt` and the format of its file in dist/: a file absent, or not an image, throws. */
const imagesOf = (site, html) =>
  Promise.all((html.match(/<img\b[^>]*>/g) ?? []).map(async (img) => ({ alt: img.match(/ alt="([^"]*)"/)?.[1], format: (await sharp(readFileSync(join(site, 'dist', img.match(/ src="([^"]+)"/)[1]))).metadata()).format })));

test('2. a site made of the files the guide gives, copied as they are, with the configuration of § 3, shows every product on its home page, in the display order of the engine, each leading to its page; the tag of a release on both pages; no image for a product without a poster; no manual for one without; a field written by language as a text', async () => {
  const kept = {};
  const images = {};
  await buildSite(
    6,
    (site) => {
      guideSite(site);
      addProject(site, 'Bellows', 'section: tools\ntagline: Written once.\n');
      addProject(site, 'Chisel', 'section: tools\ntagline: { fr: Une seule langue. }\nposter: mark.png\n', [['v0.9.0', '2026-10-01T00:00:00Z']]);
      addProject(site, 'Drill', 'section: tools\ntagline: { fr: Un perceur., en: A driller. }\n', [['v2.3.1', '2026-11-01T00:00:00Z'], ['v2.3.0', '2026-09-01T00:00:00Z']]);
      addProject(site, 'Ember', 'section: elsewhere\n');
    },
    async ({ site }) => {
      for (const path of [[], ['seedfault'], ['bellows'], ['chisel'], ['drill'], ['ember']]) {
        const name = path[0] ?? 'home';
        kept[name] = pageOf(site, ...path);
        images[name] = await imagesOf(site, kept[name]);
      }
    },
  );

  for (const [name, html] of Object.entries(kept)) {
    assert.match(html, /^<!doctype html>\s*<html lang="en">\s*<head>[\s\S]*<title>[^<]+<\/title>[\s\S]*<\/head>\s*<body>[\s\S]*<\/body>\s*<\/html>\s*$/i, `${name}: a whole page`);
    assert.doesNotMatch(html, /\[object Object\]|undefined|>null</, name);
  }

  // The home page: tools (the latest release first, then those without), homologation, then the section out of the vocabulary.
  const cards = [...kept.home.matchAll(/<article>([\s\S]*?)<\/article>/g)].map((m) => m[1]);
  const read = cards.map((card) => {
    const [, href, name] = card.match(/<h2><a href="([^"]+)">([^<]+)<\/a><\/h2>/);
    return [href, name, ...[...card.matchAll(/<p>([^<]*)<\/p>/g)].map((m) => m[1])];
  });
  assert.deepEqual(read, [
    ['drill/', 'Drill', 'A driller.', 'v2.3.1'],
    ['chisel/', 'Chisel', 'Une seule langue.', 'v0.9.0'],
    ['bellows/', 'Bellows', 'Written once.'],
    ['seedfault/', 'seedfault', 'A planter.'],
    ['ember/', 'Ember'],
  ]);
  for (const [href, name] of read) assert.ok(kept[href.slice(0, -1)].includes(`<h1>${name}</h1>`), `${href}: the page of ${name}`);
  assert.deepEqual(images.home, [{ alt: 'Chisel', format: 'webp' }, { alt: 'seedfault', format: 'webp' }]);

  // The pages: the way back, the version, the repository, the poster, the manual.
  for (const [name, title, tag] of [['seedfault', 'seedfault', null], ['bellows', 'Bellows', null], ['chisel', 'Chisel', 'v0.9.0'], ['drill', 'Drill', 'v2.3.1'], ['ember', 'Ember', null]]) {
    assert.ok(kept[name].includes('<a href="../">Acme-Tools</a>'), name);
    assert.match(kept[name], new RegExp(`<a href="https://github\\.com/Acme-Tools/${title}">`), name);
    assert.deepEqual([...kept[name].matchAll(/<p>(v[\d.]+)<\/p>/g)].map((m) => m[1]), tag ? [tag] : [], name);
  }
  assert.ok(kept.seedfault.includes('<p>A planter.</p>') && kept.drill.includes('<p>A driller.</p>') && kept.chisel.includes('<p>Une seule langue.</p>'));
  assert.deepEqual(images.seedfault, [{ alt: 'seedfault', format: 'webp' }, { alt: ALT.en, format: 'png' }], 'the poster, then the image of the manual');
  assert.deepEqual(images.chisel, [{ alt: 'Chisel', format: 'webp' }]);
  for (const name of ['bellows', 'drill', 'ember']) assert.deepEqual(images[name], [], `${name}: no poster, no image`);
  for (const name of ['bellows', 'chisel', 'drill', 'ember']) assert.doesNotMatch(kept[name], /<section/, `${name}: no manual`);
  assert.equal(kept.seedfault.match(/<section /g).length, MANUAL.length);
});

test('3. the page of a project, as the guide gives it, shows the manual of seedfault in one language, each tab in the order of the configuration: each image relates to the file the engine delivers, in dist/ in its original bytes, never wider than its container, one not delivered leaves its alternative text; a link leads to the text the page shows, and to GitHub for a translation it does not show', async () => {
  await buildSite(
    2,
    (site) => {
      guideSite(site);
      // Two images the engine does not deliver, and links, added to the copy; a tab in French only, which has its links too.
      appendFileSync(join(site, MANUAL_DIR, 'usage.en.md'), '\n![A badge on the web](https://example.com/badge.svg)\n\n![A drawing absent](images/absent.png)\n\n[a](setup.fr.md) [b](setup.fr.md#steps) [c](assembly.en.md#steps) [d](usage.fr.md) [e](#steps)\n');
      rmSync(join(site, MANUAL_DIR, 'setup.en.md'));
    },
    ({ site }) => {
      const html = pageOf(site, 'seedfault');
      const sections = Object.fromEntries([...html.matchAll(/<section id="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)].map((m) => [m[1], m[2]]));
      assert.deepEqual(Object.keys(sections), ['overview.en', 'assembly.en', 'setup.fr', 'usage.en']);
      const original = readFileSync(join(site, MANUAL_DIR, 'images', 'drawing.png'));
      const images = Object.values(sections).join('').match(/<img [^>]*>/g) ?? [];
      assert.equal(images.length, 1, images.join());
      assert.ok(sections['assembly.en'].includes(images[0]));
      const [, src] = images[0].match(/ src="([^"]+)"/);
      assert.ok(readFileSync(join(site, 'dist', src)).equals(original), `${src} is the image of the member`);
      assert.ok(images[0].includes(` alt="${ALT.en}"`), images[0]);
      assert.match(images[0], new RegExp(` width="${DRAWING.width}" height="${DRAWING.height}" .*style="max-width: 100%; height: auto"`));
      assert.ok(sections['usage.en'].includes('<p>A badge on the web</p>\n<p>A drawing absent</p>'), sections['usage.en']);

      const links = [...sections['usage.en'].matchAll(/<a href="([^"]*)">/g)].map((m) => m[1]);
      assert.deepEqual(links, ['#setup.fr', '#setup.fr.steps', '#assembly.en.steps', 'https://github.com/Acme-Tools/seedfault/blob/HEAD/hardware/manual/usage.fr.md', '#usage.en.steps']);
      for (const link of links.filter((l) => l.startsWith('#'))) assert.ok(html.includes(` id="${link.slice(1)}"`), `${link}: an anchor of the page`);
    },
  );
});

test('4. the two pages, as the guide gives them, build on another configuration, and the home page follows the order of the interpretation of the organisation inside a section', async () => {
  await buildSite(
    4,
    (site) => {
      cpSync(join(ENGINE, 'test', 'data'), site, { recursive: true });
      cpSync(join(site, 'sim', 'repos', 'Lantern'), join(site, 'sim', 'repos', 'Zither'), { recursive: true });
      const sheet = join(site, 'sim', 'repos', 'Zither', 'hardware', 'product.yml');
      writeFileSync(sheet, readFileSync(sheet, 'utf8').replace('name: Lantern', 'name: Zither'));
      rmSync(join(site, 'sim', 'repos', 'Compass'), { recursive: true });
      appendFileSync(join(site, 'lib', 'reading.mjs'), '\nexport const compareInSection = (a, b) => (a.name < b.name ? 1 : -1);\n');
      copyPages(site);
    },
    ({ site }) => {
      const home = pageOf(site);
      assert.deepEqual([...home.matchAll(/<h2><a href="([^"]+)">/g)].map((m) => m[1]), ['anvil/', 'zither/', 'lantern/']);
    },
  );
});

test('5. a page shows `icon` of the collection by the example of § 5, as the guide gives it: the image of the icon, not of the poster, with its dimensions, in dist/; the file of the poster itself, an icon too; `null` for a product without one', async () => {
  const members = (site) => join(site, 'sim', 'repos');
  let shown;
  await buildSite(
    1,
    (site) => {
      cpSync(join(ENGINE, 'test', 'data'), site, { recursive: true });
      // Anvil has an icon of its own, a colour; the icon of Compass is its poster; Lantern has none.
      writeFileSync(join(members(site), 'Anvil', 'hardware', 'mark.png'), MARK);
      appendFileSync(join(members(site), 'Anvil', 'hardware', 'product.yml'), 'icon: mark.png\n');
      appendFileSync(join(members(site), 'Compass', 'hardware', 'product.yml'), 'icon: compass.jpg\n');
      const example = [...GUIDE.matchAll(/```astro\n([\s\S]*?)```/g)].map((m) => m[1]).filter((code) => code.includes('data.icon'));
      assert.equal(example.length, 1, 'the guide gives the example');
      const nulls = "<p>{products.filter((p) => p.data.icon === null).map((p) => p.id).join()}</p>\n";
      writeFileSync(join(site, 'src', 'pages', 'index.astro'), example[0] + nulls);
    },
    ({ site }) => {
      const html = readFileSync(join(site, 'dist', 'index.html'), 'utf8');
      const images = Object.fromEntries((html.match(/<img [^>]*>/g) ?? []).map((img) => [img.match(/ alt="([^"]*)"/)[1], img]));
      assert.deepEqual(Object.keys(images).sort(), ['Anvil', 'Compass'], html);
      assert.match(html, /<p>lantern<\/p>/);
      assert.match(images.Anvil, / width="100" height="50"/, 'the proportions of the icon');
      shown = Object.fromEntries(Object.entries(images).map(([name, img]) => [name, readFileSync(join(site, 'dist', img.match(/ src="([^"]+)"/)[1]))]));
    },
  );
  const { dominant } = await sharp(shown.Anvil).stats();
  assert.ok(dominant.g > 200 && dominant.r < 60 && dominant.b < 60, `the colour of the icon: ${JSON.stringify(dominant)}`);
  assert.equal((await sharp(shown.Compass).metadata()).format, 'webp', 'a variant made by the site');
});

test('6. the footer of § 4, the same code in both guides but its words, says in a page built by Astro the day and the commit of the site, which leads to its repository, then the engine, which leads to its page, and its version, the one its changelog opens with; what is not known is left out: the commit, the link to it, the version', async () => {
  const [en, fr] = [GUIDE, FRENCH_GUIDE].map((guide) => {
    const examples = [...guide.matchAll(/```astro\n([\s\S]*?)```/g)].map((m) => m[1]).filter((code) => code.includes('buildStamp()'));
    assert.equal(examples.length, 1, 'the guide gives the footer, once');
    return examples[0];
  });
  const code = (footer) => footer.replace(/ \/\/ .*$/gm, '');
  assert.equal(code(fr).replace('Site du', 'Site of').replace('fait avec', 'made with'), code(en), 'the same code in both guides');

  /** The footer of the guide with `to` in place of `what`. */
  const changed = (what, to) => {
    assert.ok(en.includes(what), what);
    return en.replace(what, to);
  };
  const PAGES = {
    index: en,
    french: fr,
    'no-commit': changed('= buildStamp()', '= { ...buildStamp(), commit: null, rev: null }'),
    'no-repository': changed('readConfig(process.cwd())', '{ ...readConfig(process.cwd()), siteRepo: null }'),
    'no-version': changed('= buildStamp()', '= { ...buildStamp(), version: null }'),
  };
  const COMMIT = '447a92a89abcdef0123456789abcdef012345678';
  const shown = {};
  await buildSite(
    Object.keys(PAGES).length,
    (site) => {
      cpSync(join(ENGINE, 'test', 'data'), site, { recursive: true });
      for (const [name, page] of Object.entries(PAGES)) writeFileSync(join(site, 'src', 'pages', `${name}.astro`), page);
    },
    ({ site }) => {
      for (const name of Object.keys(PAGES)) {
        const html = name === 'index' ? pageOf(site) : pageOf(site, name);
        const [, footer] = html.match(/<footer>([\s\S]*)<\/footer>/);
        shown[name] = { text: footer.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(), links: [...footer.matchAll(/<a href="([^"]*)">([^<]*)<\/a>/g)].map(([, href, text]) => [text, href]) };
      }
    },
    { GITHUB_SHA: COMMIT },
  );

  const [, version] = readFileSync(join(ENGINE, 'CHANGELOG.md'), 'utf8').match(/^## (\S+)/m);
  const [day] = shown.index.text.match(/\d{4}-\d{2}-\d{2}/);
  const toCommit = ['447a92a', `https://github.com/Acme-Tools/acme-tools.github.io/commit/${COMMIT}`];
  const toEngine = ['zurp-o-matic', ENGINE_PAGE];
  assert.deepEqual(shown, {
    index: { text: `Site of ${day}, 447a92a · made with zurp-o-matic ${version}`, links: [toCommit, toEngine] },
    french: { text: `Site du ${day}, 447a92a · fait avec zurp-o-matic ${version}`, links: [toCommit, toEngine] },
    'no-commit': { text: `Site of ${day} · made with zurp-o-matic ${version}`, links: [toEngine] },
    'no-repository': { text: `Site of ${day}, 447a92a · made with zurp-o-matic ${version}`, links: [toEngine] },
    'no-version': { text: `Site of ${day}, 447a92a · made with zurp-o-matic`, links: [toCommit, toEngine] },
  });
});
