// SOURCE: zurp-astronomics-site — the tests of a product's manual (ticket #111): the files read in both backends, the language and its fall-back, the Markdown rendered (front matter, raw HTML, links), the images (served under 600 KB, or left out and reported), the tabs of the page with the Install block in Setup, the report, the simulator's demo manuals, the guard of the pages
// AUTHOR: engineer
// DATE: 2026-10-20
// STATUS: active
// REVISED: 2026-10-21 (ticket #117) — test 9: the guard of the GitHub link, on the row of the tabs
// REVISED: 2026-10-21 (ticket #119) — the tabs are the vocabulary of content/site.yml: test 1, the
//   folder listed in both backends and every .md outside the vocabulary reported, never read; test
//   5, the titles from the vocabulary; test 7, Basilisk's notes.en.md; tests 10 and 11, the
//   vocabulary as the one source (a tab added, reordered, as data) and a malformed one failing
// REVISED: 2026-10-21 (ticket #119, review) — test 7: Basilisk's api.en.md, Overview.md, notes.en.md
//   (one report line each), its root image and drafts/ (nothing); test 8: the marker check of
//   dist/; tests 10–11: `replacesAbout`; test 12: the closed schema of the collection; test 13: no
//   tab named in the code but MANUAL_INSTALL_TAB
//
// Run with `npm test` (needs `npm ci`). The convention is the agency's (§ 7 of
// content/readme-kit/guide.md): a project builds its manual on it. The engine reads the manual and
// delivers it as written (zurp-o-matic/catalog/manual.mjs: which files are read, which reported, the
// images delivered in their original bytes) — its own rules are tested with the engine, in
// zurp-o-matic's suite (test/manual.test.mjs there). What is tested here is the site's: the file a tab
// shows, what the site's interpretation reports of a manual (src/lib/manual.mjs), the images it
// re-encodes and serves, the tabs and their vocabulary, the guard of dist/ — and, through the engine
// with the site's configuration, the simulator's demo manuals. A case the simulator does not hold is
// built in a temporary simulator (makeSim).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import yaml from 'js-yaml';

import { readConfig } from '../zurp-o-matic/config.mjs';
import { simulatorBackend } from '../zurp-o-matic/catalog/source.mjs';
import { readRepoProducts } from '../zurp-o-matic/catalog/read.mjs';
import { manualFile, readAndSnapshot } from '../zurp-o-matic/catalog/loader.mjs';
import { loadBuiltCatalog } from '../zurp-o-matic/catalog/built.mjs';
import { catalogReport } from '../zurp-o-matic/catalog/report.mjs';
import { manualSchema } from '../zurp-o-matic/catalog/manual-schema.mjs';
import { productSchema } from '../zurp-o-matic/catalog/schema.mjs';
import {
  MANUAL_IMAGE_MAX_BYTES,
  MANUAL_IMAGE_WIDTH,
  encodeManualImage,
  manualFilesShown,
  manualImageName,
  manualImageUrlPath,
  manualImages,
  manualProblems,
  manualTabs,
  manualTexts,
} from '../src/lib/manual.mjs';
import { manualContent, manualContentOf, manualTabIds, siteContent } from '../src/lib/content.mjs';
import { manualDirProblems, manualOriginalProblems, UNPUBLISHED_MARKER, unpublishedProblems } from '../scripts/lib/check-manual.mjs';
import { z } from 'astro/zod';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SIM = join(ROOT, 'catalog-simulator');
/** The engine's configuration of the site (zurp-o-matic.yml): its organisation, folders and vocabulary. */
const CONFIG = readConfig(ROOT);
const { org } = CONFIG;

const SHEET = `name: Gizmo
tagline: A gizmo.
slogan: Gizmo all the things
category: Gadget
section: libraries
status: wip
description:
  - First paragraph.
poster: poster.png
posterAlt: Gizmo poster.
accent: '#123456'
`;
const PNG = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#123456' } }).png().toBuffer();
const SMALL = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#05b40e' } }).jpeg().toBuffer();
/** A valid PNG well over the 600 KB ceiling, and wider than the widest image served: noise does not compress. */
const HEAVY = await (async () => {
  const w = 1900;
  const h = 800;
  const raw = Buffer.alloc(w * h * 3);
  let seed = 7;
  for (let i = 0; i < raw.length; i++) raw[i] = (seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 24;
  return sharp(raw, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
})();
const md = (body, front = true) => (front ? `---\nDate: 2026-10-20\nStatus: test\n---\n\n${body}` : body);
const repo = (manual = {}) => ({ '9_Assets/zurp.yml': SHEET, '9_Assets/poster.png': PNG, ...manual });
const rel = (tag, at) => ({ tag_name: tag, published_at: at, draft: false, prerelease: false });

/** A temporary simulator: repos { name: { path: content } }, releases { name: [{ ...release, files }] }. */
function makeSim(repos, releases = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'zurp-manual-'));
  const write = (path, content) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  };
  for (const [name, files] of Object.entries(repos)) for (const [p, c] of Object.entries(files)) write(join(dir, 'repos', name, p), c);
  for (const [name, list] of Object.entries(releases)) {
    write(join(dir, 'releases', `${name}.json`), JSON.stringify(list.map(({ files, ...r }) => r)));
    for (const r of list) for (const [f, c] of Object.entries(r.files ?? {})) write(join(dir, 'releases', name, r.tag_name, f), c);
  }
  return dir;
}

/** The problems of `kinds`, by repository in their order, the messages of each. */
function kindByRepo(problems, ...kinds) {
  const out = [];
  for (const p of problems) {
    if (!kinds.includes(p.kind)) continue;
    let entry = out.find((e) => e.repo === p.repo);
    if (!entry) out.push((entry = { repo: p.repo, problems: [] }));
    entry.problems.push(p.message);
  }
  return out;
}
/** What the engine reports of a manual, and what the site's interpretation reports of it. */
const MANUAL_KINDS = ['manual-left-out'];
const SITE_KINDS = ['org-left-out', 'org-notice'];

/** The products of a temporary simulator, as the engine reads them with the site's configuration (its interpretation called), and every problem. */
const read = (dir) => readRepoProducts(simulatorBackend(dir, { org }), { config: CONFIG });
const bySlug = (products) => Object.fromEntries(products.map((p) => [p.slug, p]));
const TABS = manualTabIds(ROOT);
/** The engine's message for a .md of 9_Assets/manual/ that is not named <name>.<lang>.md (`file`: its name). */
const unknown = (r, file) =>
  `repository ${r}, 9_Assets/manual/${file}: not a file of the manual — its name is not <name>.<lang>.md with <lang> a language tag ` +
  '(a language in lower case, then optionally -Script and -REGION); not published';
/** The site's notice for a file the engine delivered under a name that is no tab of its vocabulary (`file`: its name). */
const notATab = (r, file) =>
  `repository ${r}, 9_Assets/manual/${file}: ${JSON.stringify(file.split('.')[0])} is no tab of the manual (overview, assembly, setup, usage) — not published`;

/** A temporary site root: a copy of content/ and of the simulator; the site's configuration, its simulator that one. */
function simRoot() {
  const root = mkdtempSync(join(tmpdir(), 'zurp-root-'));
  cpSync(join(ROOT, 'content'), join(root, 'content'), { recursive: true });
  cpSync(SIM, join(root, 'catalog-simulator'), { recursive: true });
  return { root, config: { ...CONFIG, root, files: { ...CONFIG.files, simulator: join(root, 'catalog-simulator') } } };
}

// 2 -------------------------------------------------------------------------------------------------
test('2. every file of a tab is the site\'s, in every language (ticket #134) — none left out nor reported for its language; an unreadable file is reported, never a skip', async () => {
  const sim = makeSim({
    alpha: repo({
      '9_Assets/manual/overview.en.md': md('English overview.'),
      '9_Assets/manual/overview.fr.md': md('Aperçu en français.'),
      '9_Assets/manual/setup.fr.md': md('Installation, en français.'),
      '9_Assets/manual/usage.en.md': Buffer.from([0xff, 0xfe, 0x00, 0x41]),
      '9_Assets/manual/usage.fr.md': md('Utilisation.'),
      '9_Assets/manual/assembly.en.md': Buffer.from([0xc3, 0x28]),
      '9_Assets/manual/assembly.de.md': md('Montage, auf Deutsch.'),
    }),
  });
  const { products, problems } = await read(sim);
  assert.deepEqual(kindByRepo(problems, 'product-skipped'), []);
  const [p] = products;
  assert.deepEqual(kindByRepo(problems, ...MANUAL_KINDS).flatMap((r) => r.problems), [
    'repository alpha, 9_Assets/manual/assembly.en.md: unreadable — not UTF-8 text; not published',
    'repository alpha, 9_Assets/manual/usage.en.md: unreadable — not UTF-8 text; not published',
  ]);
  assert.deepEqual(TABS.map((id) => [id, manualFilesShown(p.manual, id).map((f) => [f.lang, f.file])]), [
    ['overview', [['en', '9_Assets/manual/overview.en.md'], ['fr', '9_Assets/manual/overview.fr.md']]],
    ['assembly', [['de', '9_Assets/manual/assembly.de.md']]],
    ['setup', [['fr', '9_Assets/manual/setup.fr.md']]],
    ['usage', [['fr', '9_Assets/manual/usage.fr.md']]],
  ], 'every language of a tab: Assembly in German only, the site\'s too');
  assert.match(manualFilesShown(p.manual, 'overview')[0].markdown, /English overview/);
  assert.match(manualFilesShown(p.manual, 'overview')[1].markdown, /Aperçu en français/);
  assert.deepEqual(problems.filter((x) => SITE_KINDS.includes(x.kind)), [], 'the site reports nothing of a language');
});

// 3 -------------------------------------------------------------------------------------------------
test('3. the norm of writing: an H1 of a file of a tab — in every language — is a notice of its interpretation (`org-notice`), one per heading, the product published; a heading in a code block, an H2: nothing', async () => {
  const sim = makeSim({
    alpha: repo({
      '9_Assets/manual/overview.en.md': md('# Big title\n\nText.\n\n```\n# not a heading\n```\n\n## Section\n\nSecond\n======\n'),
      '9_Assets/manual/overview.fr.md': md('# Titre\n'),
      '9_Assets/manual/usage.en.md': '---\ntitle: no blank line after\n---\n## Usage\n',
    }),
  });
  const { products, problems } = await read(sim);
  assert.deepEqual(products.map((p) => p.slug), ['alpha'], 'the product is published');
  assert.deepEqual(problems.map((p) => [p.kind, p.severity, p.repo, p.file, p.message]), [
    ['org-notice', 'notice', 'alpha', '9_Assets/manual/overview.en.md', 'repository alpha, 9_Assets/manual/overview.en.md: a level-1 heading (# Big title) — the sections of a manual start at ##'],
    ['org-notice', 'notice', 'alpha', '9_Assets/manual/overview.en.md', 'repository alpha, 9_Assets/manual/overview.en.md: a level-1 heading (# Second) — the sections of a manual start at ##'],
    ['org-notice', 'notice', 'alpha', '9_Assets/manual/overview.fr.md', 'repository alpha, 9_Assets/manual/overview.fr.md: a level-1 heading (# Titre) — the sections of a manual start at ##'],
  ], 'one notice per H1 of every file of a tab (ATX and setext), the French one\'s too; none for the code block or the H2');
  assert.deepEqual(manualProblems(products[0]), problems.map(({ kind, file, field, message }) => ({ kind, release: null, file, field, message })), 'the same problems, the site’s own function');
  assert.doesNotMatch(manualFilesShown(products[0].manual, 'usage')[0].markdown, /title: no blank line/, 'the engine delivers it without its front matter');
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the images: those a file of a tab shows — in every language — that the engine delivered — PNG / JPEG / WebP / AVIF under 9_Assets/ — are re-encoded as WebP under 600 KB, never wider than 1600 px, and served under a name that changes with them; those the engine did not deliver are not served, the product published', async () => {
  assert.ok(HEAVY.length > 600 * 1024, `the source image weighs ${HEAVY.length} bytes, over 600 KB`);
  const body = [
    '![heavy](images/heavy.png)',
    '![again](./images/heavy.png)',
    '![small](../small.jpg)',
    '![missing](images/missing.png)',
    '![outside](../../1_Board/view.png)',
    '![svg](images/logo.svg)',
  ].join('\n\n');
  const sim = makeSim({
    alpha: repo({
      '9_Assets/manual/assembly.en.md': md(body),
      '9_Assets/manual/assembly.fr.md': md('![only in French](images/fr.png)'),
      '9_Assets/manual/images/heavy.png': HEAVY,
      '9_Assets/manual/images/fr.png': PNG,
      '9_Assets/small.jpg': SMALL,
      '9_Assets/manual/images/logo.svg': '<svg/>',
      '1_Board/view.png': PNG,
    }),
  });
  const { products, problems } = await read(sim);
  assert.deepEqual(kindByRepo(problems, 'product-skipped'), []);
  const [p] = products;
  assert.deepEqual(p.manual.images.map((i) => i.source).sort(), ['9_Assets/manual/images/fr.png', '9_Assets/manual/images/heavy.png', '9_Assets/small.jpg'], 'the engine delivers what every file shows');
  const served = manualImages(p);
  assert.deepEqual(served.map((i) => i.source).sort(), ['9_Assets/manual/images/fr.png', '9_Assets/manual/images/heavy.png', '9_Assets/small.jpg'], 'the site serves what every file of a tab shows: the heavy one once, the small one, the French file’s (ticket #134)');
  for (const image of served) {
    assert.match(image.name, /^[0-9a-f]{16}\.webp$/);
    assert.equal(image.name, manualImageName(image.sha256), 'named after its original');
    assert.equal(manualImageUrlPath('alpha', image), `/alpha/manual/${image.name}`);
    const original = p.manualFiles.get(image.file);
    const bytes = await encodeManualImage(original, image.source);
    const meta = await sharp(bytes).metadata();
    assert.equal(meta.format, 'webp', `${image.source}: a WebP`);
    assert.ok(bytes.length <= MANUAL_IMAGE_MAX_BYTES && bytes.length < 600 * 1024, `${image.source}: ${bytes.length} bytes`);
    assert.ok(meta.width <= MANUAL_IMAGE_WIDTH, `${image.source}: ${meta.width} px wide`);
    assert.ok(!bytes.equals(original), 'never the original');
  }
  const heavy = await sharp(await encodeManualImage(HEAVY, 'heavy')).metadata();
  assert.equal(heavy.width, MANUAL_IMAGE_WIDTH, 'a wider image is narrowed to 1600 px');
  const small = await sharp(await encodeManualImage(SMALL, 'small')).metadata();
  assert.deepEqual([small.width, small.height], [40, 30], 'a smaller one is never enlarged');
  // What the engine did not deliver is reported by it — never served.
  assert.deepEqual(kindByRepo(problems, ...MANUAL_KINDS).flatMap((r) => r.problems).length, 3, 'the missing image, the one outside 9_Assets/, the SVG');
  assert.ok(!served.some((i) => /missing|view|logo/.test(i.source)));
});

// 5 -------------------------------------------------------------------------------------------------
test('5. the tabs of a manual: every file of a tab, in every language (ticket #134), in the order Overview, Assembly, Setup, Usage; a Setup tab whenever there is something to install, holding the Install block; none without a file', async () => {
  const install = { tag: 'v1', publishedAt: '2026-10-01T00:00:00Z', esp: null, downloads: [], bench: null };
  const f = (id, lang = 'en') => ({ lang, file: `9_Assets/manual/${id}.${lang}.md`, markdown: `## ${id}`, images: [] });
  const manual = (...tabs) => ({ tabs: tabs.map(([id, ...langs]) => ({ id, files: (langs.length ? langs : ['en']).map((l) => f(id, l)) })), images: [] });
  assert.equal(manualTabs({ manual: null, install }), null, 'no manual: no tabs');
  assert.equal(manualTabs({ manual: { tabs: [], images: [] }, install }), null);
  assert.deepEqual(manualTabs({ manual: manual(['usage', 'de']), install }).map((x) => [x.id, x.files.map((g) => g.lang), x.install]), [
    ['setup', [], true],
    ['usage', ['de'], false],
  ], 'a file in any language: its tab');
  assert.deepEqual(manualTabs({ manual: manual(['usage'], ['overview', 'fr']), install: null }).map((x) => [x.id, x.files.map((g) => g.lang), x.install]), [
    ['overview', ['fr'], false],
    ['usage', ['en'], false],
  ]);
  assert.deepEqual(manualTabs({ manual: manual(['usage'], ['overview', 'fr', 'en']), install }).map((x) => [x.id, x.files, x.install]), [
    ['overview', [{ lang: 'fr', file: '9_Assets/manual/overview.fr.md' }, { lang: 'en', file: '9_Assets/manual/overview.en.md' }], false],
    ['setup', [], true],
    ['usage', [{ lang: 'en', file: '9_Assets/manual/usage.en.md' }], false],
  ], 'every language of a tab, in its order; a manual without setup and an install: a Setup tab with the Install block only');
  assert.deepEqual(manualTabs({ manual: manual(['setup', 'fr'], ['assembly']), install }).map((x) => [x.id, x.install]), [
    ['assembly', false],
    ['setup', true],
  ]);
  const texts = manualTexts(siteContent(ROOT));
  assert.deepEqual(texts.tabs, { overview: 'Overview', assembly: 'Assembly', setup: 'Setup', usage: 'Usage' }, 'the titles are the site’s (content/site.yml)');
  assert.deepEqual(Object.keys(texts.tabs), TABS, 'in the order of the vocabulary');
  assert.throws(() => manualTexts({ product: { manual: { label: 'x', tabs: { overview: 'O' } } } }), /`product\.manual\.tabs` must be a non-empty list/, 'the map of ticket #111 is not a vocabulary');
  assert.throws(() => manualTexts({ product: { manual: { label: 'x', tabs: [{ id: 'setup', holds: 'h' }] } } }), /`product\.manual\.tabs\[0\]\.title` missing/);
  // The order is the vocabulary's: given another one, the tabs follow it.
  assert.deepEqual(manualTabs({ manual: manual(['usage'], ['overview']), install }, ['usage', 'setup', 'overview']).map((x) => x.id), ['usage', 'setup', 'overview']);
});

// 6 -------------------------------------------------------------------------------------------------
test('6. the report, through the real chain (readAndSnapshot, loadBuiltCatalog, catalogReport): per product the tabs the engine read and their languages, each manual problem a warning of its own naming the repository and the file — the engine’s and the site’s; the original image bytes beside the snapshot, never in it', async () => {
  const sim = makeSim(
    {
      echo: repo({
        '9_Assets/manual/overview.en.md': md('# Title\n\n![x](gone.png)\n\n![y](img.jpg)'),
        '9_Assets/manual/usage.fr.md': md('## Utilisation'),
        '9_Assets/manual/img.jpg': SMALL,
      }),
      foxtrot: repo({ '9_Assets/manual/usage.en.md': md('## Usage') }),
      golf: repo(),
    },
    { foxtrot: [{ ...rel('v1', '2026-09-01T00:00:00Z'), files: { 'gizmo_1.0.0_stm32f411.hex': 'hex' } }] },
  );
  const { root, config } = simRoot();
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' }, config, backend: simulatorBackend(sim, { org }) });
  const snapshotFile = join(root, '.zurp-catalog', 'remote.json');
  const report = catalogReport(await loadBuiltCatalog({ snapshotFile, root, config }));
  const line = (slug) => report.lines.find((l) => l.startsWith(`  ${slug} `));
  assert.match(line('echo'), /  manual overview en, usage fr  no release artifact$/);
  assert.match(line('foxtrot'), /  manual usage en  artifacts v1: published gizmo_1\.0\.0_stm32f411\.hex$/);
  assert.match(line('golf'), /  no manual  no release artifact$/);
  assert.match(report.lines[0], / 2 with a manual, 1 manual problem\(s\), .* 1 notice\(s\) of the organisation$/);
  assert.deepEqual(report.warnings, [
    'notice of the organisation — repository echo, 9_Assets/manual/overview.en.md: a level-1 heading (# Title) — the sections of a manual start at ##',
    'manual problem (product published) — repository echo, 9_Assets/manual/overview.en.md: image "gone.png" (9_Assets/manual/gone.png) does not exist in the repository — not shown',
  ]);
  assert.match(report.markdown, /### Manual problems \(the product is published\)\n\n- repository echo, 9_Assets\/manual\/overview\.en\.md: image "gone\.png"/);
  assert.match(report.markdown, /### Notices of the organisation\n\n- repository echo, 9_Assets\/manual\/overview\.en\.md: a level-1 heading/);

  const snapshot = JSON.parse(readFileSync(snapshotFile, 'utf8'));
  const echo = snapshot.products.find((p) => p.slug === 'echo');
  assert.equal(echo.manual.images.length, 1);
  assert.ok(!('manualFiles' in echo), 'no image bytes in the snapshot');
  const kept = readdirSync(join(root, '.zurp-catalog', 'manual'));
  assert.deepEqual(kept, [echo.manual.images[0].file], 'the original bytes, named after their SHA-256, beside the snapshot');
  assert.ok(readFileSync(manualFile(root, kept[0])).equals(SMALL), 'byte for byte the original');
  assert.equal(statSync(join(root, '.zurp-catalog', 'manual', kept[0])).size, echo.manual.images[0].size);
  rmSync(root, { recursive: true, force: true });
});

// 7 -------------------------------------------------------------------------------------------------
test('7. the simulator: Basilisk’s demo manual (an absent tab, a tab in two languages, a tab in .fr only, an image over 600 KB, a missing image, an H1, three files outside the vocabulary — the six problems of its README), Cyclops’s without setup but with an install; Kaiju and Maelstrom without a manual', async () => {
  const { root, config } = simRoot();
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' }, config });
  const catalog = await loadBuiltCatalog({ snapshotFile: join(root, '.zurp-catalog', 'remote.json'), root, config });
  const by = bySlug(catalog.products);
  // The install of a product is the site's interpretation of its artifacts: present or not.
  const installs = (slug) => (by[slug].artifacts?.files ?? []).some((f) => f.published);
  const withInstall = (slug) => ({ ...by[slug], install: installs(slug) });
  assert.deepEqual(manualTabs(withInstall('basilisk')).map((t) => [t.id, t.files.map((f) => f.lang), t.install]), [
    ['overview', ['en', 'fr'], false],
    ['setup', ['fr'], true],
    ['usage', ['en'], false],
  ], 'no Assembly; Overview in two languages (ticket #134); Setup in .fr only, with the Install block');
  const served = manualImages(by.basilisk);
  assert.equal(served.length, 1);
  const source = statSync(join(SIM, 'repos', 'basilisk', served[0].source)).size;
  assert.ok(source > 600 * 1024, `Basilisk’s image source weighs ${source} bytes, over 600 KB`);
  assert.ok((await encodeManualImage(readFileSync(manualFile(root, served[0].file)), served[0].source)).length < 600 * 1024, 'served under 600 KB');
  // The six problems the README of the simulator describes (catalog-simulator/README.md): three of
  // the engine (Overview.md, not named <name>.<lang>.md, and the two images), three notices of the
  // site's interpretation (api.en.md and notes.en.md, names outside the vocabulary, and the H1) —
  // no more, no fewer, and none of another product.
  const basilisk = catalog.problems.filter((p) => p.repo === 'basilisk');
  const outside = ['Overview.md', 'api.en.md', 'notes.en.md'];
  assert.deepEqual(basilisk.map((p) => [p.kind, p.file]), [
    ['org-notice', '9_Assets/manual/api.en.md'],
    ['org-notice', '9_Assets/manual/notes.en.md'],
    ['org-notice', '9_Assets/manual/usage.en.md'],
    ['manual-left-out', '9_Assets/manual/Overview.md'],
    ['manual-left-out', '9_Assets/manual/usage.en.md'],
    ['manual-left-out', '9_Assets/manual/usage.en.md'],
  ]);
  const messages = basilisk.map((p) => p.message);
  assert.deepEqual(messages.slice(0, 2), ['api.en.md', 'notes.en.md'].map((f) => notATab('basilisk', f)), 'one notice of the site per file of a name outside the vocabulary');
  assert.match(messages[2], /^repository basilisk, 9_Assets\/manual\/usage\.en\.md: a level-1 heading \(# Usage\)/);
  assert.deepEqual(messages[3], unknown('basilisk', 'Overview.md'), 'one problem of the engine per .md not named <name>.<lang>.md, and no other');
  assert.match(messages[4], /^repository basilisk, 9_Assets\/manual\/usage\.en\.md: image "images\/missing-top-view\.png" .* does not exist/);
  assert.match(messages[5], /^repository basilisk, 9_Assets\/manual\/usage\.en\.md: image ".*" is not under 9_Assets\//);
  assert.deepEqual(catalog.problems.filter((p) => p.repo !== 'basilisk' && [...MANUAL_KINDS, 'org-notice'].includes(p.kind)), [], 'no problem of a manual elsewhere');
  const report = catalogReport(catalog);
  for (const [f, line] of [
    ['Overview.md', /^  manual problem \(product published\) — repository basilisk, .* not published$/],
    ['api.en.md', /^  notice of the organisation — repository basilisk, .* — not published$/],
    ['notes.en.md', /^  notice of the organisation — repository basilisk, .* — not published$/],
  ]) {
    const lines = report.lines.filter((l) => l.includes(`9_Assets/manual/${f}:`));
    assert.equal(lines.length, 1, `${f}: one line of the report`);
    assert.match(lines[0], line, f);
  }
  assert.ok(!report.lines.some((l) => /wiring-diagram|drafts/.test(l)), 'the image and the sub-folder are not reported');
  for (const f of ['api.en.md', 'Overview.md', 'notes.en.md', 'drafts/assembly.en.md']) {
    assert.ok(readFileSync(join(SIM, 'repos', 'basilisk', '9_Assets', 'manual', f), 'utf8').includes(UNPUBLISHED_MARKER), `${f} carries the marker check-dist looks for`);
  }
  assert.ok(existsSync(join(SIM, 'repos', 'basilisk', '9_Assets', 'manual', 'wiring-diagram.png')));
  // api.en.md and notes.en.md are delivered by the engine: none of them is a file the site shows, nor serves an image of.
  assert.deepEqual(by.basilisk.manual.tabs.filter((t) => t.files.some((x) => x.markdown.includes(UNPUBLISHED_MARKER))).map((t) => t.id), ['api', 'notes'], 'delivered by the engine');
  assert.ok(!TABS.some((id) => manualFilesShown(by.basilisk.manual, id).some((f) => f.markdown.includes(UNPUBLISHED_MARKER))), 'none of them published');
  assert.ok(!by.basilisk.manual.images.some((i) => /wiring-diagram/.test(i.source)), 'the image no file shows is not delivered');
  assert.ok(installs('basilisk'), 'Basilisk installs something');
  assert.deepEqual(manualTabs(withInstall('cyclops')).map((t) => [t.id, t.files.map((f) => f.lang), t.install]), [
    ['overview', ['en'], false],
    ['setup', [], true],
    ['usage', ['en'], false],
  ], 'a Setup tab with the Install block only');
  for (const slug of ['kaiju', 'maelstrom']) assert.equal(by[slug].manual, null, `${slug}: no manual, its page unchanged`);
  assert.ok(installs('maelstrom'), 'Maelstrom: no manual, something to install');
  rmSync(root, { recursive: true, force: true });
});

// 8 -------------------------------------------------------------------------------------------------
test('8. the guard of dist/ (scripts/check-manual.mjs): manual/ holds exactly the images the site serves, each a WebP, never the original, none without a manual; no original anywhere in dist/; no file of dist/ holds the marker of the files not published', async () => {
  const distDir = mkdtempSync(join(tmpdir(), 'zurp-dist-'));
  const sha256 = createHash('sha256').update(SMALL).digest('hex');
  const image = { source: '9_Assets/manual/a.jpg', file: `${sha256}.jpg`, size: SMALL.length, sha256, width: 40, height: 30 };
  const product = {
    slug: 'gizmo',
    install: null,
    manual: { tabs: [{ id: 'overview', files: [{ lang: 'en', file: '9_Assets/manual/overview.en.md', markdown: '![a](a.jpg)', images: [{ src: 'a.jpg', target: image.source }] }] }], images: [image] },
  };
  const name = manualImageName(sha256);
  const served = join(distDir, 'gizmo', 'manual', name);
  mkdirSync(dirname(served), { recursive: true });
  writeFileSync(served, await encodeManualImage(SMALL, image.source));
  assert.deepEqual(manualDirProblems(distDir, product), []);
  writeFileSync(served, SMALL);
  assert.match(manualDirProblems(distDir, product).join('\n'), /is the original of 9_Assets\/manual\/a\.jpg, served as is/);
  writeFileSync(served, 'not an image');
  assert.match(manualDirProblems(distDir, product).join('\n'), /is not a WebP image/);
  writeFileSync(served, await encodeManualImage(SMALL, image.source));
  writeFileSync(join(distDir, 'gizmo', 'manual', 'stale.webp'), 'x');
  assert.match(manualDirProblems(distDir, product).join('\n'), /dist\/gizmo\/manual\/stale\.webp: not an image of the manual of gizmo in the catalog/);
  rmSync(join(distDir, 'gizmo', 'manual', 'stale.webp'));
  rmSync(served);
  assert.match(manualDirProblems(distDir, product).join('\n'), /is missing \(9_Assets\/manual\/a\.jpg\)/);
  // An image only a file the site does not show shows — a name that is no tab — : not served, no
  // folder for it. A file in another language is the site's (ticket #134): its image is served.
  const unshown = { ...product, manual: { ...product.manual, tabs: [{ id: 'api', files: [product.manual.tabs[0].files[0]] }] } };
  const german = { ...product, manual: { ...product.manual, tabs: [{ id: 'overview', files: [{ ...product.manual.tabs[0].files[0], lang: 'de' }] }] } };
  assert.match(manualDirProblems(distDir, german).join('\n'), /is missing \(9_Assets\/manual\/a\.jpg\)/, 'a German file\'s image: served, so missing here');
  rmSync(join(distDir, 'gizmo', 'manual'), { recursive: true });
  assert.deepEqual(manualDirProblems(distDir, unshown), []);
  // Without a manual: no folder.
  mkdirSync(join(distDir, 'gizmo', 'manual'), { recursive: true });
  const plain = { slug: 'gizmo', install: null, manual: null };
  assert.match(manualDirProblems(distDir, plain).join('\n'), /exists, the catalog holds no image/);
  // No original anywhere in dist/ (Astro copies an imported image's original unless it goes through its pipeline).
  const astro = join(distDir, '_astro', 'a.Xyz.jpg');
  mkdirSync(dirname(astro), { recursive: true });
  writeFileSync(astro, SMALL);
  const files = [{ rel: '_astro/a.Xyz.jpg', abs: astro }];
  assert.deepEqual(manualOriginalProblems(files, product), ['dist/_astro/a.Xyz.jpg is the original of 9_Assets/manual/a.jpg (manual of gizmo), served as is: the site serves its re-encodings only']);
  writeFileSync(astro, await encodeManualImage(SMALL, image.source));
  assert.deepEqual(manualOriginalProblems(files, product), []);
  // Ticket #119: the marker of the simulator's files that must not be published, in no file of dist/.
  const page1 = join(distDir, 'gizmo', 'index.html');
  writeFileSync(page1, '<p>clean</p>');
  const listed = [{ rel: 'gizmo/index.html', abs: page1 }];
  assert.deepEqual(unpublishedProblems(listed), []);
  writeFileSync(page1, `<p>${UNPUBLISHED_MARKER}</p>`);
  assert.deepEqual(unpublishedProblems(listed), [`dist/gizmo/index.html holds ${UNPUBLISHED_MARKER}: a file of a manual outside the vocabulary, or in a sub-folder of manual/, is published`]);
  rmSync(distDir, { recursive: true, force: true });
});

// 10 ------------------------------------------------------------------------------------------------
/**
 * A root holding content/ and zurp-o-matic.yml with `edit` applied to the parsed content/site.yml and
 * `editConfig` to the parsed zurp-o-matic.yml (comments dropped: a test copy), its simulator the
 * repository's; the site's interpretation where the configuration names it: the real one.
 */
function rootWithSite(edit, editConfig = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'zurp-root-'));
  cpSync(join(ROOT, 'content'), join(root, 'content'), { recursive: true });
  const file = join(root, 'content', 'site.yml');
  const site = yaml.load(readFileSync(file, 'utf8'));
  edit(site);
  writeFileSync(file, yaml.dump(site));
  const engine = yaml.load(readFileSync(join(ROOT, 'zurp-o-matic.yml'), 'utf8'));
  editConfig(engine);
  writeFileSync(join(root, 'zurp-o-matic.yml'), yaml.dump(engine));
  symlinkSync(join(ROOT, 'src'), join(root, 'src'));
  return root;
}

test('10. the vocabulary is data — its ids in zurp-o-matic.yml for the README kit, its titles in content/site.yml for the site: the four tabs of ticket #111 unchanged; a tab added or the order changed there is taken, ordered and titled with no code change', async () => {
  const { tabs } = manualContent(ROOT);
  assert.deepEqual(tabs.map((t) => [t.id, t.title]), [['overview', 'Overview'], ['assembly', 'Assembly'], ['setup', 'Setup'], ['usage', 'Usage']], 'ids as before, the titles of the English site, the order as before');
  assert.deepEqual(CONFIG.vocabulary.manualTabs, tabs.map((t) => t.id), 'the same ids on both sides');
  for (const t of tabs) assert.ok(t.holds.length > 0, `${t.id}: what it holds, for the guide`);
  assert.equal(manualContent(ROOT).aboutTab, 'overview', 'Overview replaces « About », as since ticket #111 — said by the vocabulary');
  assert.equal(manualTexts(siteContent(ROOT)).aboutTab, 'overview');

  const files = {
    '9_Assets/manual/overview.en.md': md('## Overview'),
    '9_Assets/manual/api.en.md': md('## API\n\nSee the [usage](usage.en.md).'),
    '9_Assets/manual/usage.en.md': md('## Usage'),
  };
  const sim = makeSim({ alpha: repo(files) });
  // The vocabulary of the site: api.en.md is delivered by the engine, no tab of the site, and reported by it.
  const before = await read(sim);
  assert.deepEqual(before.products[0].manual.tabs.map((t) => t.id), ['api', 'overview', 'usage'], 'the engine delivers every name');
  assert.deepEqual(manualTabs(before.products[0]).map((t) => t.id), ['overview', 'usage'], 'the tabs of the site');
  assert.deepEqual(kindByRepo(before.problems, ...MANUAL_KINDS), [], 'nothing reported by the engine');
  assert.deepEqual(kindByRepo(before.problems, 'org-notice').flatMap((r) => r.problems), [notATab('alpha', 'api.en.md')], 'the site\'s notice');

  // The agency adds `api` (between setup and usage) and moves usage first: an edit of the vocabulary
  // only — its ids in zurp-o-matic.yml (the engine reads them), its title in site.yml (the site's).
  const reorder = (list, added) => {
    const usage = list.pop();
    list.push(added);
    list.unshift(usage);
  };
  const root = rootWithSite(
    (site) => reorder(site.product.manual.tabs, { id: 'api', title: 'API', holds: 'l’interface de programmation' }),
    (engine) => reorder(engine.vocabulary.manualTabs, 'api'),
  );
  const ids = manualTabIds(root);
  assert.deepEqual(ids, ['usage', 'overview', 'assembly', 'setup', 'api']);
  assert.deepEqual(readConfig(root).vocabulary.manualTabs, ids, 'the same vocabulary on both sides');
  const { snapshot } = await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' }, backend: simulatorBackend(sim, { org }) });
  const [p] = snapshot.products;
  assert.deepEqual(p.manual.tabs.map((t) => t.id), ['api', 'overview', 'usage'], 'the engine delivers the same names, in the order of their files');
  assert.deepEqual(kindByRepo(snapshot.problems, ...MANUAL_KINDS), [], 'nothing reported by the engine');
  assert.deepEqual(manualProblems(p, ids), [], 'nothing reported by the site any more: api is a tab of its vocabulary');
  assert.deepEqual(manualTabs(p, ids).map((t) => t.id), ['usage', 'overview', 'api']);
  assert.equal(manualTexts(yaml.load(readFileSync(join(root, 'content', 'site.yml'), 'utf8'))).tabs.api, 'API', 'its title, from the vocabulary');
  rmSync(root, { recursive: true, force: true });
});

// 11 ------------------------------------------------------------------------------------------------
test('11. a malformed vocabulary is the site’s fault: it fails, naming the key — content/site.yml for the site, zurp-o-matic.yml for the engine', async () => {
  const site = (tabs, label = 'x') => ({ product: { manual: { label, tabs } } });
  const ok = (id) => ({ id, title: id.toUpperCase(), holds: 'h' });
  assert.deepEqual(manualContentOf(site([ok('setup')])).tabs, [{ id: 'setup', title: 'SETUP', holds: 'h' }], 'one tab, setup, is enough');
  for (const [tabs, error] of [
    [[{ id: 'setup', holds: 'h' }, ok('usage')], /`product\.manual\.tabs\[0\]\.title` missing/],
    [[ok('setup'), { id: 'usage', title: '  ', holds: 'h' }], /`product\.manual\.tabs\[1\]\.title` missing/],
    [[ok('setup'), { id: 'usage', title: 'U' }], /`product\.manual\.tabs\[1\]\.holds` missing/],
    [[ok('setup'), ok('setup')], /`product\.manual\.tabs\[1\]\.id` "setup" is listed twice/],
    [[ok('setup'), ok('Usage')], /`product\.manual\.tabs\[1\]\.id` "Usage" is not an id/],
    [[ok('setup'), ok('a.b')], /is not an id/],
    [[ok('setup'), { title: 'T', holds: 'h' }], /`product\.manual\.tabs\[1\]\.id` null is not an id/],
    [[ok('setup'), ok('install')], /"install" is reserved/],
    [[ok('overview'), ok('usage')], /has no `setup` tab: the Install block is in it/],
    [[], /must be a non-empty list/],
    [{ setup: 'Setup' }, /must be a non-empty list/],
    [['setup'], /`product\.manual\.tabs\[0\]` is not \{ id, title, holds \}/],
    [[ok('setup'), { ...ok('usage'), replacesAbout: 'yes' }], /`product\.manual\.tabs\[1\]\.replacesAbout` is not true or false/],
    [[{ ...ok('setup'), replacesAbout: true }, { ...ok('usage'), replacesAbout: true }], /`replacesAbout` on more than one tab/],
  ]) {
    assert.throws(() => manualContentOf(site(tabs)), error, JSON.stringify(tabs));
  }
  assert.throws(() => manualContentOf(site([ok('setup')], '')), /`product\.manual\.label` missing/);
  assert.equal(manualContentOf(site([ok('setup')])).aboutTab, null, 'no tab replaces « About »: it stays');
  assert.equal(manualContentOf(site([ok('setup'), { ...ok('usage'), replacesAbout: true }])).aboutTab, 'usage');
  // Through the files of a site: a malformed content/site.yml written in a root is refused by every
  // read of it — the vocabulary (manualContent, manualTabIds), the texts of the tabs —, the file and
  // the key named.
  for (const [edit, error] of [
    [(s) => delete s.product.manual.tabs[1].title, /content\/site\.yml: `product\.manual\.tabs\[1\]\.title` missing/],
    [(s) => (s.product.manual.tabs = s.product.manual.tabs.filter((t) => t.id !== 'setup')), /content\/site\.yml: `product\.manual\.tabs` has no `setup` tab/],
  ]) {
    const root = rootWithSite(edit);
    assert.throws(() => manualContent(root), error, String(edit));
    assert.throws(() => manualTabIds(root), error, String(edit));
    assert.throws(() => manualTexts(siteContent(root)), error, String(edit));
    rmSync(root, { recursive: true, force: true });
  }
  // Through the chain of the build: the read of the catalog fails on the engine's vocabulary
  // (zurp-o-matic.yml), its key named — an Install tab, which is the site's rule and no key of the
  // engine, a tab listed twice.
  const sim = makeSim({ alpha: repo() });
  for (const [editConfig, error] of [
    [(c) => (c.vocabulary.installTab = 'setup'), /zurp-o-matic\.yml: `vocabulary\.installTab`: unknown key \(expected one of: sections, statuses, manualTabs\)/],
    [(c) => c.vocabulary.manualTabs.push('usage'), /zurp-o-matic\.yml: `vocabulary\.manualTabs\[4\]`: "usage" is listed twice/],
  ]) {
    const root = rootWithSite(() => {}, editConfig);
    await assert.rejects(readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' }, backend: simulatorBackend(sim, { org }) }), error);
    rmSync(root, { recursive: true, force: true });
  }
});

// 12 ------------------------------------------------------------------------------------------------
test('12. the schema of the collection (src/content.config.ts → zurp-o-matic/catalog/schema.mjs → manual-schema.mjs) is the engine\'s, open to any name of a file of the manual: the vocabulary of the site is its own, never the schema\'s', () => {
  const source = readFileSync(join(ROOT, 'src', 'content.config.ts'), 'utf8');
  assert.match(source, /import \{ collectionSchema \} from '\.\.\/zurp-o-matic\/catalog\/schema\.mjs';/);
  assert.match(source, /\n {2}schema: \(\{ image \}\) => collectionSchema\(zurpConfig, image\(\)\),\n/, 'the collection’s schema is the engine’s');
  const manual = (id, lang = 'en') => ({ tabs: [{ id, files: [{ lang, file: `9_Assets/manual/${id}.${lang}.md`, markdown: 'x', images: [] }] }], images: [] });
  assert.deepEqual(CONFIG.vocabulary.manualTabs, TABS, 'the vocabulary of zurp-o-matic.yml is the one of content/site.yml');
  const product = productSchema(CONFIG).shape.manual;
  for (const schema of [manualSchema(z), product]) {
    for (const id of [...TABS, 'api', 'notes', 'Overview', 'install']) assert.ok(schema.safeParse(manual(id)).success, `${id}: accepted, a tab of the site or not`);
    assert.ok(schema.safeParse(null).success, 'no manual');
    for (const id of ['', 'usage.en', 'a/b']) assert.equal(schema.safeParse(manual(id)).success, false, `${JSON.stringify(id)}: refused, no <name> of <name>.<lang>.md`);
  }
});

// 13 ------------------------------------------------------------------------------------------------
test('13. no tab of the vocabulary is named in the code (src/, scripts/) but the Install tab, MANUAL_INSTALL_TAB: the tabs are data', () => {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  const code = [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'scripts'))].filter((f) => /\.(mjs|js|ts|astro)$/.test(f));
  assert.ok(code.length > 20, `${code.length} files of code read`);
  const found = [];
  for (const file of code) {
    readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
      for (const id of TABS) {
        if (!new RegExp(`(['"])${id}\\1`).test(line)) continue;
        if (file.endsWith(join('src', 'lib', 'content.mjs')) && line === `export const MANUAL_INSTALL_TAB = '${id}';`) continue;
        found.push(`${file.slice(ROOT.length + 1)}:${i + 1}: ${line.trim()}`);
      }
    });
  }
  assert.deepEqual(found, [], 'a tab named in the code');
  assert.ok(TABS.includes('setup'), 'the Install tab is in the vocabulary');
});

// 14 ------------------------------------------------------------------------------------------------
test('14. a file the engine delivers under a name that is no tab of the vocabulary (`flash.en.md`, `api.de.md`) is no file of the site: not published, its images not served, reported by the site (`org-notice`) naming the repository and the file — its H1 and its language none of the site\'s business; the product published', async () => {
  const sim = makeSim({
    kilo: repo({
      '9_Assets/manual/overview.en.md': md('## Overview\n\n![front](front.jpg)'),
      '9_Assets/manual/flash.en.md': md('# Flash\n\n![board](board.png)\n\n![front](front.jpg)'),
      '9_Assets/manual/api.de.md': md('## API'),
      '9_Assets/manual/board.png': PNG,
      '9_Assets/manual/front.jpg': SMALL,
    }),
  });
  const { products, problems } = await read(sim);
  const [p] = products;
  assert.deepEqual(products.map((x) => x.slug), ['kilo'], 'published');
  assert.deepEqual(p.manual.tabs.map((t) => t.id), ['api', 'flash', 'overview'], 'the engine delivers every name');
  assert.deepEqual(p.manual.images.map((i) => i.source).sort(), ['9_Assets/manual/board.png', '9_Assets/manual/front.jpg'], 'and the images of each');
  // The site: its tabs only, the images of the files it shows only.
  assert.deepEqual(manualTabs(p).map((t) => [t.id, t.files.map((f) => f.lang)]), [['overview', ['en']]]);
  assert.deepEqual(manualImages(p).map((i) => i.source), ['9_Assets/manual/front.jpg'], 'board.png, shown by flash.en.md only, is not served');
  assert.deepEqual(manualImages(p, [...TABS, 'flash']).map((i) => i.source).sort(), ['9_Assets/manual/board.png', '9_Assets/manual/front.jpg'], 'served once flash is a tab of the vocabulary');
  // One notice per file of a name outside the vocabulary — not its language (`org-left-out`), not its H1.
  assert.deepEqual(
    problems.map((x) => [x.kind, x.severity, x.repo, x.file, x.message]),
    [
      ['org-notice', 'notice', 'kilo', '9_Assets/manual/api.de.md', notATab('kilo', 'api.de.md')],
      ['org-notice', 'notice', 'kilo', '9_Assets/manual/flash.en.md', notATab('kilo', 'flash.en.md')],
    ],
  );
  assert.deepEqual(manualProblems(p).map((x) => x.file), ['9_Assets/manual/api.de.md', '9_Assets/manual/flash.en.md'], 'the same function, on the product');
});
