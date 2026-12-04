// SOURCE: zurp-astronomics-site — the tests of the site: the catalog rules we wrote ourselves, and the README kit the organisation consumes
// AUTHOR: engineer
// DATE: 2026-10-06
// REVISED: 2026-10-10 (ticket #79) — one test per rule of the list the human kept, nothing else: the
//   site is a showcase the human looks at on every deployment; only what breaks invisibly is tested.
// REVISED: 2026-10-10 (ticket #83) — the product header's poster is the relative 9_Assets/<slug>.webp,
//   its block checked byte for byte; the org README keeps the absolute poster URLs
// REVISED: 2026-10-10 (ticket #92) — the products folder of content/ is gone, and with it its rules
//   (an invalid local sheet fails the build, the repository wins over the folder, the org as
//   « Source » link); test 8: the offline build publishes the eight products, Cyclops and Wraith
//   included
// REVISED: 2026-10-12 (ticket #96) — test 7: the guide's workflow extract keeps its GitHub
//   expressions `${{ … }}` (not Mustache markers); the firmware has its own file, test/firmware.test.mjs
// REVISED: 2026-10-12 (ticket #101) — test 7: the guide's § 6 gives the README sentence of the
//   contract word for word, and no ESP Launchpad link any more; what installs has its own file,
//   test/install.test.mjs
// REVISED: 2026-10-13 (ticket #101, review of PR #103) — test 4: the draft carries the latest
//   `published_at`, so the `draft` flag alone is what leaves it out
// REVISED: 2026-10-13 (ticket #102) — test 7: the ESP README sentence names Firefox, Chrome and Edge
//   (ESP Web Tools' browsers), and no « (Chrome or Edge) » is left in the rendered guide
// REVISED: 2026-10-21 (ticket #119) — test 7: the guide's § 7 table of the manual's tabs and their
//   anchors, from the vocabulary of content/site.yml
// REVISED: 2026-10-20 (ticket #115) — test 7: the footer block readme-kit/footer.md, byte for byte,
//   and the guide naming it; test 9: the signature image follows content/site.yml
// STATUS: active
//
// Run with `npm test` (needs `npm ci`). The catalog is read by the engine (zurp-o-matic/, a copy of
// zurp-o-matic's) with the site's configuration (zurp-o-matic.yml), each product then read with the
// site's interpretation (src/lib/interpretation.mjs, `withInterpretation`: what the pages read). A
// case the simulator does not hold is built in a temporary simulator (makeSim); a temporary site root
// (tempRoot) when the build's snapshot is needed: the loader empties .zurp-catalog/ of its root, never
// the repository's.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { readConfig } from '../zurp-o-matic/config.mjs';
import { catalogSource, githubBackend, simulatorBackend } from '../zurp-o-matic/catalog/source.mjs';
import { readRepoProducts } from '../zurp-o-matic/catalog/read.mjs';
import { artifactFile, readAndSnapshot } from '../zurp-o-matic/catalog/loader.mjs';
import { loadBuiltCatalog } from '../zurp-o-matic/catalog/built.mjs';
import { catalogReport } from '../zurp-o-matic/catalog/report.mjs';
import { publishableSnapshot } from '../zurp-o-matic/publish-gate.mjs';
import { licenseContent, manualContent, siteContent } from '../src/lib/content.mjs';
import { licenseStamps } from '../src/lib/license-stamp.mjs';
import { pageSheetData, withInterpretation } from '../src/lib/interpretation.mjs';
import { SIGNATURE_WIDTH, signaturePng, signatureTexts } from '../src/lib/signature-image.mjs';
import { PLACEHOLDER_IDS } from '../src/lib/placeholder-posters.mjs';
import { deducedGap, sheetDataSchema } from '../src/lib/sheet-data.mjs';
import { z } from 'astro/zod';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SIM = join(ROOT, 'catalog-simulator');
/** The engine's configuration of the site (zurp-o-matic.yml): its organisation, folders, vocabulary and fields. */
const CONFIG = readConfig(ROOT);
const { org } = CONFIG;
/** The sheet of a member: where the three data of the « Bureau of Measures » are written. */
const SHEET = CONFIG.members.sheet;
const SIMULATOR = { ZURP_CATALOG: 'simulator' };

const VALID_SHEET = `name: Gizmo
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
const gizmo = (sheet = VALID_SHEET, extra = {}) => ({ '9_Assets/zurp.yml': sheet, '9_Assets/poster.png': PNG, ...extra });

/** A temporary simulator: repos { name: { path: content } }, releases { name: [...] }, licenses { name: license }. */
function makeSim(repos, { releases = {}, licenses = {} } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'zurp-sim-'));
  const write = (path, content) => {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  };
  for (const [name, files] of Object.entries(repos)) {
    mkdirSync(join(dir, 'repos', name), { recursive: true });
    for (const [path, content] of Object.entries(files)) write(join(dir, 'repos', name, path), content);
  }
  for (const [name, list] of Object.entries(releases)) write(join(dir, 'releases', `${name}.json`), JSON.stringify(list));
  for (const [name, license] of Object.entries(licenses)) write(join(dir, 'licenses', `${name}.json`), JSON.stringify(license));
  return dir;
}

/**
 * The problems of `kinds` (zurp-o-matic/catalog/problems.mjs), by repository in their order, the
 * messages of each: what the old reader listed per kind (`skipped`) before the engine's one list.
 */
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

/** The products read, as the pages read them: with the site's interpretation (src/data/catalog.ts), `bytes` those of the artifacts. */
const asPages = (products, bytes) => products.map((p) => withInterpretation(p, bytes ?? ((sha256) => p.artifactFiles.get(sha256))));

/**
 * A temporary simulator read by the engine with the site's configuration: its products as the pages
 * read them, every problem, the products skipped by repository, and the problems of the three data
 * of the « Bureau of Measures » (the site's interpretation's `org-left-out` of the sheet).
 */
async function readSim(dir) {
  const { products, problems } = await readRepoProducts(simulatorBackend(dir, { org }), { config: CONFIG });
  return { products: asPages(products), problems, skipped: kindByRepo(problems, 'product-skipped'), sheetDataProblems: kindByRepo(problems.filter((p) => p.file === SHEET), 'org-left-out') };
}

/** A temporary site root: a copy of content/ and of the simulator, which `edit(simDir)` may change. */
function tempRoot(edit = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'zurp-root-'));
  cpSync(join(ROOT, 'content'), join(root, 'content'), { recursive: true });
  cpSync(SIM, join(root, 'catalog-simulator'), { recursive: true });
  edit(join(root, 'catalog-simulator'));
  return root;
}
/** The site's configuration, its simulator the one of the temporary root `root`. */
const configAt = (root) => ({ ...CONFIG, root, files: { ...CONFIG.files, simulator: join(root, 'catalog-simulator') } });

/**
 * The build's snapshot of a temporary root, and the catalog the scripts after the build assemble
 * from it (zurp-o-matic/catalog/built.mjs): `products` as the pages read them, `built` as the engine
 * gives it (the catalog report's input), the products skipped and the problems of the three data.
 */
async function built(root, env = SIMULATOR) {
  const config = configAt(root);
  await readAndSnapshot({ root, env, config });
  const snapshotFile = join(root, '.zurp-catalog', 'remote.json');
  const catalog = await loadBuiltCatalog({ snapshotFile, root, config });
  return {
    snapshotFile,
    ...catalog,
    built: catalog,
    products: asPages(catalog.products, (sha256) => readFileSync(artifactFile(root, sha256))),
    skipped: kindByRepo(catalog.problems, 'product-skipped'),
    sheetDataProblems: kindByRepo(catalog.problems.filter((p) => p.file === SHEET), 'org-left-out'),
  };
}

// 1 -------------------------------------------------------------------------------------------------
test('1. the build fails without a named catalog source; a catalog read from `simulator` is never published — built on GitHub Actions too, refused by the publication gate', async () => {
  assert.throws(() => catalogSource({}), /no source named/);
  const root = tempRoot();
  await assert.rejects(readAndSnapshot({ root, env: {}, config: configAt(root) }), /no source named/);
  const onActions = { ZURP_CATALOG: 'simulator', GITHUB_SERVER_URL: 'https://github.com' };
  assert.equal(catalogSource(onActions), 'simulator');
  const { snapshotFile } = await built(tempRoot(), onActions);
  assert.throws(() => publishableSnapshot(snapshotFile, CONFIG), /not from GitHub — not published/, 'the simulator read on GitHub Actions is never published');
  assert.equal(catalogSource({ ZURP_CATALOG: 'github', GITHUB_SERVER_URL: 'https://github.com' }), 'github');
});

// 2 -------------------------------------------------------------------------------------------------
test('2. an invalid repository sheet skips that product, the others are read; an unreadable poster skips nothing: the product is published without it', async () => {
  const sim = makeSim({
    alpha: gizmo(VALID_SHEET.replace('name: Gizmo\n', '')),
    bravo: { ...gizmo(), '9_Assets/poster.png': 'not an image' },
    charlie: gizmo(),
  });
  const { products, problems, skipped } = await readSim(sim);
  assert.deepEqual(products.map((p) => [p.slug, p.posterPath]), [['bravo', null], ['charlie', '9_Assets/poster.png']]);
  assert.deepEqual(skipped.map((s) => s.repo), ['alpha']);
  assert.match(skipped[0].problems.join('\n'), /repository alpha .*field `name`: missing/);
  assert.match(kindByRepo(problems, 'poster-left-out').find((s) => s.repo === 'bravo').problems.join('\n'), /repository bravo .*field `poster`: 9_Assets\/poster\.png does not decode as an image .* — the product is published without a poster/);
});

// 3 -------------------------------------------------------------------------------------------------
test('3. a repository without 9_Assets/zurp.yml is not in the catalog, without an error', async () => {
  const sim = makeSim({ '.github': { 'profile/README.md': '# org\n' }, docs: { 'README.md': '# docs\n', '9_Assets/notes.txt': 'x' }, charlie: gizmo() });
  const { products, problems } = await readSim(sim);
  assert.deepEqual(products.map((p) => p.slug), ['charlie']);
  assert.deepEqual(problems, []);
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the status is the sheet’s, the version is the tag of the latest release; a status out of the vocabulary is published as written; a status that is not a text skips the product', async () => {
  const sheet = (status) => VALID_SHEET.replace('status: wip', `status: ${status}`);
  const rel = (tag, at, more = {}) => ({ tag_name: tag, published_at: at, draft: false, prerelease: false, ...more });
  const sim = makeSim(
    { alpha: gizmo(sheet('released')), bravo: gizmo(sheet('wip')), charlie: gizmo(sheet('future')), delta: gizmo(sheet('beta')), echo: gizmo(sheet('[beta]')) },
    {
      releases: {
        bravo: [rel('v1.0', '2026-09-01T00:00:00Z'), rel('v2.0-rc1', '2026-10-01T00:00:00Z', { prerelease: true }), rel('v3', '2026-10-05T00:00:00Z', { draft: true })],
        delta: [rel('v1.0', '2026-09-01T00:00:00Z')],
      },
    },
  );
  const { products, skipped } = await readSim(sim);
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  assert.deepEqual([by.alpha.status, by.alpha.release], ['released', null], 'released by its sheet, without any release');
  assert.deepEqual([by.bravo.status, by.bravo.release?.tag], ['wip', 'v2.0-rc1'], 'a release does not change the status');
  assert.equal(by.charlie.status, 'future');
  assert.deepEqual([by.delta.status, by.delta.release?.tag], ['beta', 'v1.0'], 'a status out of the vocabulary: as written, its release read');
  assert.deepEqual(skipped.map((s) => s.repo), ['echo']);
  assert.match(skipped[0].problems.join('\n'), /field `status`: must be a non-empty text/);
});

// 5 -------------------------------------------------------------------------------------------------
test('5. licences: a recognised spdx_id gives its stamp, NOASSERTION the generic one, null none; the hardware licence is the first line of LICENSE-HARDWARE, none without the file', async () => {
  const texts = licenseContent(ROOT);
  const sim = makeSim(
    {
      alpha: gizmo(VALID_SHEET, { 'LICENSE-HARDWARE': '\n  Open Community License (OCL v1.1)\n\nThe text of the licence.\n' }),
      bravo: gizmo(),
      charlie: gizmo(),
    },
    {
      licenses: {
        alpha: { key: 'gpl-3.0', name: 'GNU General Public License v3.0', spdx_id: 'GPL-3.0', url: null, node_id: 'n' },
        bravo: { key: 'other', name: 'Other', spdx_id: 'NOASSERTION', url: null, node_id: 'o' },
        charlie: null,
      },
    },
  );
  const { products } = await readSim(sim);
  const stamps = Object.fromEntries(products.map((p) => [p.slug, { p, ...licenseStamps(p, texts) }]));
  assert.equal(stamps.alpha.software.text, 'Software · GPL-3.0');
  assert.equal(stamps.bravo.software.label, texts.software.unrecognised);
  assert.equal(stamps.charlie.p.license, null);
  assert.equal(stamps.charlie.software, null);
  assert.deepEqual(stamps.alpha.p.hardwareLicense, { title: 'Open Community License (OCL v1.1)' });
  assert.equal(stamps.alpha.hardware.text, 'Hardware · OCL v1.1');
  assert.equal(stamps.bravo.p.hardwareLicense, null, 'no LICENSE-HARDWARE: no hardware licence');
  assert.equal(stamps.bravo.hardware, null);
});

// 6 -------------------------------------------------------------------------------------------------
/** A fetch answering like api.github.com for `repos` and `files` ({ 'Repo/path': bytes }); 404 elsewhere; `fail` answers `status` to URLs holding `match`. */
function mockGitHub({ repos, files, fail }) {
  return async (url) => {
    if (fail && url.includes(fail.match)) return new Response('boom', { status: fail.status });
    const path = new URL(url).pathname;
    if (path === `/orgs/${org}/repos`) {
      return Response.json(repos.map((name) => ({ name, html_url: `https://github.com/${org}/${name}`, license: null })));
    }
    const m = path.match(new RegExp(`^/repos/${org}/([^/]+)/(contents/(.+)|releases)$`));
    if (m?.[2] === 'releases') return Response.json([]);
    const key = m && `${decodeURIComponent(m[1])}/${decodeURIComponent(m[3])}`;
    return key in files ? new Response(files[key]) : new Response('{"message":"Not Found"}', { status: 404 });
  };
}

test('6. GitHub: a failed request fails the build, except the 404 of a sheet, a poster or LICENSE-HARDWARE — a poster absent publishes its product without one', async () => {
  const repos = ['Alpha', 'Bravo', 'Charlie'];
  const files = { 'Bravo/9_Assets/zurp.yml': VALID_SHEET, 'Charlie/9_Assets/zurp.yml': VALID_SHEET, 'Charlie/9_Assets/poster.png': PNG };
  const read = (fail) => readRepoProducts(githubBackend({ org, fetchImpl: mockGitHub({ repos, files, fail }) }), { config: CONFIG });
  // Alpha: no sheet (404); Bravo: no poster (404), published without one; Charlie: no LICENSE-HARDWARE (404).
  const { products, problems } = await read();
  assert.deepEqual(asPages(products).map((p) => [p.slug, p.hardwareLicense, p.posterPath]), [['bravo', null, null], ['charlie', null, '9_Assets/poster.png']]);
  assert.deepEqual(kindByRepo(problems, 'product-skipped'), []);
  assert.deepEqual(kindByRepo(problems, 'poster-left-out').map((s) => s.repo), ['Bravo']);
  for (const fail of [
    { match: '/orgs/', status: 502 },
    { match: 'Charlie/contents/9_Assets/zurp.yml', status: 500 },
    { match: 'Charlie/contents/9_Assets/poster.png', status: 403 },
    { match: 'Charlie/contents/LICENSE-HARDWARE', status: 500 },
    { match: 'Charlie/releases', status: 502 },
  ]) {
    await assert.rejects(read(fail), new RegExp(`HTTP ${fail.status}`), fail.match);
  }
  const offline = async () => {
    throw new TypeError('fetch failed');
  };
  await assert.rejects(readRepoProducts(githubBackend({ org, fetchImpl: offline }), { config: CONFIG }), /fetch failed/);
});

// The product header of Kraken, exactly as campaign #81 fixed it (ticket #83); the others differ by the slug only.
const KRAKEN_HEADER = `<!-- zurp-readme-header:begin — paste this block once, never again: the poster and the badges update themselves at each build of the site — do not edit it -->
<div align="center">

<a href="https://zurp-embedded.github.io/kraken/"><img src="9_Assets/kraken.webp" alt="zUrp Embedded product poster" width="420"></a>

![status](https://img.shields.io/endpoint?url=https%3A%2F%2Fzurp-embedded.github.io%2Fbrand%2Fstatus%2Fkraken.json)
![software licence](https://zurp-embedded.github.io/brand/badges/kraken/software.svg)
![hardware licence](https://zurp-embedded.github.io/brand/badges/kraken/hardware.svg)

</div>

<!-- zurp-readme-header:end -->`;

// The footer block of every product README (ticket #115), byte for byte: the plate (a link to the
// site), the signature, the two links in text — and nothing else, no product name.
const FOOTER = `<!-- zurp-readme-footer:begin — paste this block once, at the end of the README, never again: the plate and the signature update themselves at each build of the site — do not edit it -->
<p align="center"><a href="https://zurp-embedded.github.io/"><img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded corporate logotype" width="400"></a></p>

<p align="center"><img src="https://zurp-embedded.github.io/brand/signature.png" alt="zUrp Embedded signature" width="400"></p>

<p align="center"><a href="https://zurp-embedded.github.io/">Website</a> · <a href="https://github.com/zUrp-Embedded">GitHub organisation</a></p>
<!-- zurp-readme-footer:end -->`;

// 7 -------------------------------------------------------------------------------------------------
test('7. the README kit is generated from the built catalog: one header per product, no Mustache marker left empty; a product without a poster (Berserker) shows none, in its header or in the organisation README', async () => {
  const root = tempRoot();
  const { snapshotFile, products } = await built(root);
  const out = join(root, 'kit');
  execFileSync(process.execPath, [join(ROOT, 'zurp-o-matic', 'readme-kit.mjs'), '--catalog', snapshotFile, '--out', out], { stdio: 'pipe' });
  const headers = readdirSync(join(out, 'readme-kit', 'repos')).sort();
  assert.deepEqual(headers, products.map((p) => `${p.slug}.md`).sort(), 'one header per product of the built catalog');
  const files = ['profile/README.md', 'readme-kit/README.md', 'readme-kit/footer.md', ...headers.map((h) => `readme-kit/repos/${h}`)];
  for (const f of files) {
    // A GitHub Actions expression `${{ … }}` of a workflow extract is text, not a marker (guide, § 6).
    const text = readFileSync(join(out, f), 'utf8').replace(/\$\{\{ [^{}]+ \}\}/g, '');
    assert.doesNotMatch(text, /\{\{|\}\}|<%|%>/, `${f}: a marker left as is`);
    assert.doesNotMatch(text, /="\s*"|\]\(\s*\)|!\[\s*\]|<a href="[^"]+">\s*<\/a>|<!--\s*—/, `${f}: a marker filled with nothing`);
  }
  assert.ok(products.some((p) => p.slug === 'kraken'), 'Kraken is in the built catalog (its header is checked as written)');
  // Kraken's block, byte for byte the one its README carries (campaign #81): its sheet names kraken.webp.
  assert.equal(readFileSync(join(out, 'readme-kit', 'repos', 'kraken.md'), 'utf8').trim(), KRAKEN_HEADER);
  for (const p of products) {
    const header = readFileSync(join(out, 'readme-kit', 'repos', `${p.slug}.md`), 'utf8');
    // Ticket #83: the poster by its relative path in the product repository — the file its sheet
    // names (`poster:`, the engine's posterPath: 9_Assets/<slug>.webp before, whatever the sheet
    // named); the badges stay absolute.
    assert.ok(header.includes(`/brand/badges/${p.slug}/hardware.svg`), p.slug);
    assert.ok(!header.includes('/brand/posters/'), `${p.slug}: no poster URL in the product header`);
    if (p.posterPath === null) {
      // Without a poster (the engine publishes it so): the block without its poster line, no image of a file that is not there.
      assert.ok(!header.includes('<img'), `${p.slug}: no poster in its header\n${header}`);
      assert.equal(header.trim(), KRAKEN_HEADER.replaceAll('kraken', p.slug).replace(/<a href="[^"]*"><img src="9_Assets\/[^"]*"[^\n]*<\/a>\n/, ''), p.slug);
      continue;
    }
    assert.ok(header.includes(`<img src="${p.posterPath}"`), p.slug);
    // Byte for byte, the block of the human's decision (campaign #81): the product READMEs carry it
    // verbatim — but for the poster's path where the sheet names another file than <slug>.webp.
    assert.equal(header.trim(), KRAKEN_HEADER.replaceAll('kraken', p.slug).replace(`9_Assets/${p.slug}.webp`, p.posterPath), p.slug);
  }
  // Ticket #115: one footer block for every product, byte for byte, out of repos/ (it names no product).
  assert.equal(readFileSync(join(out, 'readme-kit', 'footer.md'), 'utf8').trim(), FOOTER);
  // The guide's § 6 (tickets #96, #101): the workflow extract keeps its expression, the dispatch names the site's repository.
  const guide = readFileSync(join(out, 'readme-kit', 'README.md'), 'utf8');
  // Ticket #115: § 2 names the footer block, where it is published, its markers, its two images, and
  // its skeleton closes on it in place of the hand-written signature.
  assert.ok(guide.includes('[`zUrp-Embedded/.github` → `readme-kit/footer.md`](https://github.com/zUrp-Embedded/.github/blob/main/readme-kit/footer.md)'));
  assert.ok(guide.includes('<!-- zurp-readme-footer:begin … -->') && guide.includes('<!-- zurp-readme-footer:end -->'));
  assert.ok(guide.includes('https://zurp-embedded.github.io/brand/zurp-plate.webp') && guide.includes('https://zurp-embedded.github.io/brand/signature.png'));
  assert.ok(!guide.includes('… la signature …'), 'the skeleton shows the footer block, not a hand-written signature');
  // Ticket #12: § 2 gives the full URL of every provisional poster, and how a repository puts one in place.
  for (const id of PLACEHOLDER_IDS) assert.ok(guide.includes(`- https://zurp-embedded.github.io/brand/placeholders/${id}.webp (`), id);
  assert.ok(guide.includes('`9_Assets/<produit>.webp`') && guide.includes('`poster: <produit>.webp`'));
  // Ticket #98: the org's real secret, no placeholder left.
  assert.ok(guide.includes('GH_TOKEN: ${{ secrets.ZURP_SITE_DISPATCH }}'), 'the GitHub expression of the workflow extract, as written');
  assert.ok(!guide.includes('<SECRET>'), 'no <SECRET> placeholder left in the guide');
  assert.ok(guide.includes('gh api repos/zUrp-Embedded/zurp-embedded.github.io/dispatches -f event_type=zurp-catalog'));
  // Ticket #101: the README sentence of the contract (the human's, 2026-10-12), word for word — with
  // the browsers for an ESP, without them for an STM32 or an RPi — and no ESP Launchpad left.
  // Ticket #102: the ESP sentence names the browsers of ESP Web Tools (the human's, 2026-10-12), not ESP Launchpad's.
  assert.ok(guide.includes('Install it from your browser on the [product page](https://zurp-embedded.github.io/<slug>/) (Firefox, Chrome or Edge).\n'));
  assert.ok(!guide.includes('(Chrome or Edge)'), 'no ESP Launchpad browser list left in the guide');
  assert.ok(guide.includes('Install it from your browser on the [product page](https://zurp-embedded.github.io/<slug>/).\n'));
  assert.ok(guide.includes('## 6. Publier un logiciel'));
  assert.doesNotMatch(guide, /launchpad|zurp-firmware|flashConfigURL/i);
  // Ticket #119: § 7's table of the tabs and their anchors come from the vocabulary of
  // content/site.yml, in its order; the template lists no tab by hand; asking for a tab is said.
  const { tabs } = manualContent(ROOT);
  const rows = tabs.map((t) => `| ${t.title} | \`${t.id}.en.md\` | ${t.holds} |`).join('\n');
  assert.ok(guide.includes(`| onglet | fichier | ce qu'il porte |\n|---|---|---|\n${rows}\n\n`), 'the table of § 7, row by row from the vocabulary');
  assert.ok(guide.includes(`: ${tabs.map((t) => `\`https://zurp-embedded.github.io/<slug>/#${t.id}\``).join(', ')}.\n`), 'the anchors of § 7');
  assert.ok(guide.includes('### Demander un onglet') && guide.includes("à l'architecte du site"), 'how to ask for a tab');
  assert.ok(guide.includes('**signalé\n  au build**'), 'a name outside the vocabulary is reported');
  const template = readFileSync(join(ROOT, 'content', 'readme-kit', 'guide.md'), 'utf8');
  for (const t of tabs) assert.ok(!template.includes(`\`${t.id}.en.md\``) && !template.includes(`#${t.id}\``), `${t.id}: not written by hand in the template`);
  const org = readFileSync(join(out, 'profile', 'README.md'), 'utf8');
  for (const p of products) assert.ok(org.includes(`>${p.name}</a>`), `${p.name} in the organisation README`);
  // Every product has its repository (ticket #92): its GitHub badge links it, none is left without.
  for (const p of products) assert.ok(org.includes(`<a href="${p.repo}"><img src="https://img.shields.io/badge/-GitHub-`), `${p.slug}: GitHub badge in the organisation README`);
  // The org README lives in another repository: its posters keep their absolute URLs (ticket #83) —
  // none for a product without a poster, whose URL the site does not serve.
  assert.deepEqual(products.filter((p) => p.posterPath === null).map((p) => p.slug), ['golem', 'berserker', 'chimera'], 'Berserker, without a poster in the built catalog — and two of the products out of the baseline (test 8), Golem and Chimera, without one; Hydra has one');
  for (const p of products) assert.equal(org.includes(`/brand/posters/${p.slug}.webp`), p.posterPath !== null, `${p.slug}: poster URL in the organisation README, only with a poster`);
});

// 8 -------------------------------------------------------------------------------------------------
test('8. the offline build publishes every product of the simulator — the eight of the organisation, Cyclops and Wraith included, Gremlin, the library of the sheet data, Mirage, the library of the test data, and the three out of its baseline: Chimera (a section out of the vocabulary), Golem (a status out of it), Hydra (no field of the organisation) — each with its repository as « Source » link', async () => {
  const orgUrl = siteContent(ROOT).org.url.replace(/\/+$/, '');
  const { products, skipped, problems } = await built(tempRoot());
  assert.deepEqual(skipped, [], 'no sheet of the simulator is skipped');
  const repos = readdirSync(join(SIM, 'repos'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  assert.deepEqual(products.map((p) => p.slug).sort(), repos.map((r) => r.toLowerCase()).sort(), 'one product per repository of the simulator');
  assert.equal(products.length, 13, 'the eight products of the organisation, Gremlin, Mirage, Chimera, Golem and Hydra');
  for (const slug of ['cyclops', 'wraith', 'gremlin', 'mirage', 'chimera', 'golem', 'hydra']) assert.ok(products.some((p) => p.slug === slug), `${slug} is published`);
  // Out of the baseline, published as written, each said by its notice (the human's principle of 2026-12-03).
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  assert.deepEqual([by.chimera.section, by.golem.status], ['observatories', 'retired']);
  assert.deepEqual(problems.filter((p) => p.kind === 'sheet-off-vocabulary').map((p) => [p.repo, p.field]), [['chimera', 'section'], ['golem', 'status']]);
  assert.deepEqual(problems.filter((p) => p.kind === 'sheet-field-missing').map((p) => [p.repo, p.field]), ['tagline', 'slogan', 'category', 'description', 'posterAlt', 'accent'].map((f) => ['hydra', f]));
  assert.deepEqual(Object.keys(by.hydra).filter((k) => ['tagline', 'slogan', 'category', 'description', 'posterAlt', 'accent'].includes(k)), [], 'Hydra carries none of them');
  for (const p of products) assert.equal(p.repo, `${orgUrl}/${p.slug}`, `${p.slug}: its « Source » link is its repository`);
});

// 9 -------------------------------------------------------------------------------------------------
test('9. the signature image of the README footer is drawn from content/site.yml — `signature` (name, affiliation) and `header.subtitle`: change one, the image changes; an opaque PNG, 800 px wide', async () => {
  const fontFile = join(ROOT, 'src', 'assets', 'fonts', 'BlackOpsOne-Regular.ttf');
  const image = (root) => signaturePng(signatureTexts(siteContent(root)), { fontFile });
  /** A temporary root whose content/site.yml has `from` replaced by `to`. */
  const editedSite = (from, to) => {
    const root = tempRoot();
    const file = join(root, 'content', 'site.yml');
    const yml = readFileSync(file, 'utf8');
    assert.ok(yml.includes(from), `site.yml holds ${from}`);
    writeFileSync(file, yml.replace(from, to));
    return root;
  };
  const site = siteContent(ROOT);
  assert.deepEqual(signatureTexts(site), { signature: 'zUrp Embedded — a subsidiary of zUrp Industries.', subtitle: 'Low-tech · DIY · Moon-shot embedded' });
  const original = await image(ROOT);
  assert.ok(original.equals(await image(tempRoot())), 'the same texts draw the same bytes');
  const meta = await sharp(original).metadata();
  assert.equal(meta.format, 'png');
  assert.equal(meta.width, SIGNATURE_WIDTH);
  // Opaque: its own soot background carries the contrast on GitHub's light and dark backgrounds.
  assert.equal(meta.hasAlpha, false, 'no transparency');
  for (const [from, to] of [
    ['affiliation: a subsidiary of zUrp Industries', 'affiliation: a subsidiary of zUrp Holdings'],
    ['name: zUrp Embedded', 'name: zUrp Optics'],
    ['subtitle: Low-tech · DIY · Moon-shot embedded', 'subtitle: Low-tech · DIY · Moon-shot hardware'],
  ]) {
    assert.ok(!original.equals(await image(editedSite(from, to))), `${to}: the image changes`);
  }
});

// 10 ------------------------------------------------------------------------------------------------
// The organisation README as it was before the engine (zUrp-Embedded/.github → profile/README.md,
// main@beab68d), byte for byte. The engine regenerates it at each deployment: everything but the list
// of the projects must come out as written here (the human's decision) — but for the header's image:
// the zUrp Embedded plate served by the site, its alt text the site's name, in place of the old
// Low-Tech & DIY image (charte rév. C: the plate is the public signature, no third-party character).
const ORG_README_BEFORE = `<div align="center">

<img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded" width="400">

# zUrp Embedded

*Low-tech, DIY, moon-shot embedded systems.*

![status](https://img.shields.io/badge/status-work_in_progress-orange)
![license](https://img.shields.io/badge/license-GPL--3.0-blue)
![tech](https://img.shields.io/badge/tech-1MB_of_bash-informational)

[**🌐 zurp-embedded.github.io**](https://zurp-embedded.github.io)

</div>

---

## 👋 Hi here

Welcome to DIY hell. We build embedded systems with the discipline of a space agency and the headcount of one developer. Low-tech by conviction, over-engineered by principle.

## 🚀 Projects

### Work in Progress ⚠ private repo ⚠

- **[LCARS-fleet](https://github.com/zurp-embedded/LCARS-fleet)** — *Lightweight Contained Agent Resilient System.* Multi-agent **fleet runtime** for Claude Code. ~1 MB of bash, zero framework, NASA-grade corpus discipline. The agent is **contained** (a wall, not a prompt) and the system is **resilient** (automatic recovery on failure). Low-tech agentic orchestration, moon-shot quality, built solo.

### Released ✅

*Soon ©️*

---

<div align="center">

*zUrp Embedded — a subsidiary of zUrp Industries.*

</div>
`;

test('10. the organisation README comes out as it was before the engine, but for the list of projects (from the catalog), the qualifier of its WiP title, the generation comment, and the plate in its header', async () => {
  const root = tempRoot();
  const { snapshotFile, products } = await built(root);
  const out = join(root, 'kit');
  execFileSync(process.execPath, [join(ROOT, 'zurp-o-matic', 'readme-kit.mjs'), '--catalog', snapshotFile, '--out', out], { stdio: 'pipe' });
  const generated = readFileSync(join(out, 'profile', 'README.md'), 'utf8');
  // The one line of its own: the generation comment, first.
  const [comment, ...rest] = generated.split('\n');
  assert.match(comment, /^<!-- zUrp-Embedded\/\.github → profile\/README\.md — generated by zurp-o-matic\/readme-kit\.mjs .* -->$/);
  const body = rest.join('\n');
  // Header, image, badges, « Hi here »: identical up to the projects.
  const projects = '## 🚀 Projects\n\n';
  const head = ORG_README_BEFORE.slice(0, ORG_README_BEFORE.indexOf(projects) + projects.length);
  assert.equal(body.slice(0, head.length), head, 'header, image, three badges and « Hi here » as before');
  // The header's image is the plate the site serves, named by the site's name; the old image is gone.
  const images = [...body.slice(0, head.length).matchAll(/<img\b[^>]*>/g)].map((m) => m[0]);
  assert.deepEqual(images, ['<img src="https://zurp-embedded.github.io/brand/zurp-plate.webp" alt="zUrp Embedded" width="400">'], 'one image in the header: the plate');
  assert.doesNotMatch(generated, /Low_tech_DIY|low-tech-diy|Nyan/i, 'nothing left of the Low-Tech & DIY image');
  // The WiP title, with the qualifier of the architect's decision.
  assert.ok(body.startsWith(`${head}### Work in Progress ⚠ NOT YET VALIDATED ⚠\n\n`), 'the WiP title');
  // The released part and the footer: identical (the simulator holds no released product).
  assert.ok(!products.some((p) => p.status === 'released'), 'no released product in the simulator');
  const tail = ORG_README_BEFORE.slice(ORG_README_BEFORE.indexOf('### Released ✅'));
  assert.ok(body.endsWith(tail), 'Released, « Soon », the signature and the footer as before');
  // Between the two: only the list of projects, from the catalog — one entry per product.
  const list = body.slice(head.length, body.length - tail.length);
  for (const p of products) assert.ok(list.includes(`>${p.name}</a>`), `${p.name} listed`);
  assert.doesNotMatch(list, /LCARS/, 'LCARS-fleet has no 9_Assets/: it leaves the README');
});

// The optional data of a sheet: its measurements, its file status, its install command — opaque for
// the engine (zurp-o-matic.yml), judged by the site's interpretation (src/lib/sheet-data.mjs through
// src/lib/interpretation.mjs). A wrong one never skips the product: it is left out, and reported.
const DATA = `measurements:
  conditions:
    machine: Bench box
    runs: 7
    statistic: median
    date: 2026-11-20
    commit: 'abcdef1'
  results:
    - quantity: Decode
      value: 400
      unit: µs
      protocol: BENCHMARKS.md#decode
      reference: { name: Upstream, value: 1000, better: lower }
    - quantity: Size
      value: 12
      unit: KB
      protocol: https://example.org/size
fileStatus:
  - { state: done, text: Parser. }
installCommand: pio pkg install gizmo
`;
const NEW_KEYS = ['measurements', 'fileStatus', 'installCommand'];
/**
 * The keys of a product without the sheet data, as the pages read it: the engine's product (its base
 * and the organisation's fields, zurp-o-matic/catalog/schema.mjs) and what the site's interpretation
 * adds (`hardwareLicense`, `install`); `basedOn` only when its sheet has one.
 */
const KEYS_BEFORE = ['slug', 'origin', 'name', 'section', 'status', 'tagline', 'slogan', 'category', 'description', 'posterAlt', 'accent', 'repo', 'release', 'license', 'artifacts', 'repoFiles', 'manual', 'posterPath', 'posterFile', 'hardwareLicense', 'install'];
/** A sheet carrying `results` (YAML items) under valid conditions. */
const withResults = (results) => `${VALID_SHEET}measurements:
  conditions: { machine: m, runs: 1, statistic: median, date: 2026-11-20, commit: 'abcdef1' }
  results:
${results}`;
/** A product's problems of sheet data, flattened. */
const dataProblems = (r, repo) => r.sheetDataProblems.filter((d) => d.repo === repo).flatMap((d) => d.problems);

// 11 ------------------------------------------------------------------------------------------------
test('11. a sheet without measurements, file status or install command stays valid and reads as before; the three data change nothing else of the product; every product of the simulator but Gremlin, Mirage and Basilisk (its three data by language, ticket #134) is published as before', async () => {
  const read = await readSim(makeSim({ plain: gizmo(), full: gizmo(VALID_SHEET + DATA) }));
  assert.deepEqual(read.skipped, [], 'neither sheet is skipped: the three fields are allowed');
  assert.deepEqual(read.sheetDataProblems, []);
  const by = Object.fromEntries(read.products.map((p) => [p.slug, p]));
  assert.deepEqual(NEW_KEYS.map((k) => by.plain[k]), [null, null, null], 'none declared: none published');
  const rest = ({ slug, origin, repo, posterFile, measurements, fileStatus, installCommand, ...others }) => others;
  assert.deepEqual(rest(by.full), rest(by.plain), 'the data change no other key of the product');

  const { products } = await built(tempRoot());
  // The three products out of the baseline aside (test 8).
  const old = products.filter((p) => !['gremlin', 'mirage', 'basilisk', 'chimera', 'golem', 'hydra'].includes(p.slug));
  assert.equal(old.length, 7);
  for (const p of old) {
    const expected = [...KEYS_BEFORE, ...('basedOn' in p ? ['basedOn'] : []), ...NEW_KEYS].sort();
    assert.deepEqual(Object.keys(p).sort(), expected, `${p.slug}: the keys of before, and the three new ones`);
    assert.deepEqual(NEW_KEYS.map((k) => p[k]), [null, null, null], `${p.slug}: no sheet data`);
  }
});

// 12 ------------------------------------------------------------------------------------------------
test('12. a sheet carrying the three, valid, gets them in the built catalog and through the schema the pages read them with — Gremlin, the library of the simulator, exercises every case', async () => {
  const { products, sheetDataProblems } = await built(tempRoot());
  const g = products.find((p) => p.slug === 'gremlin');
  assert.ok(g, 'Gremlin is published');
  assert.equal(g.section, 'libraries');
  assert.notEqual(g.status, 'released', 'the organisation README expects no released product (test 10)');
  const repo = `${siteContent(ROOT).org.url.replace(/\/+$/, '')}/gremlin`;
  assert.equal(g.measurements.illustrative, false, 'its sheet does not say: measurements, not test data');
  assert.deepEqual(g.measurements.conditions, { machine: 'ESP32-S3 at 240 MHz, ESP-IDF 5.3', runs: 50, statistic: 'median', date: '2026-11-20', commit: '3f9c2e1' });
  const rows = g.measurements.results;
  assert.deepEqual(rows.map((r) => r.quantity), ['Decode time, 1 KB document', 'Throughput, streamed document', 'Flash footprint', 'Peak RAM, 1 KB document'], 'the measurement without a protocol is not published');
  assert.deepEqual(rows[0], {
    quantity: 'Decode time, 1 KB document',
    value: 412,
    unit: 'µs',
    protocol: { ref: 'BENCHMARKS.md#decode', url: `${repo}/blob/HEAD/BENCHMARKS.md#decode` },
    comparison: { name: 'ArduinoJson 7', value: 1030, better: 'lower', factor: 2.5, winner: 'product' },
  });
  assert.deepEqual([rows[1].comparison.better, rows[1].comparison.factor, rows[1].comparison.winner], ['higher', 2, 'product'], 'higher is better, the product wins');
  assert.deepEqual([rows[2].comparison.better, rows[2].comparison.winner], ['lower', 'reference'], 'the reference wins');
  assert.ok(Math.abs(rows[2].comparison.factor - 1.44898) < 1e-5, `14.2 KB against 9.8 KB: ${rows[2].comparison.factor}`);
  assert.equal(rows[2].protocol.url, `${repo}/blob/HEAD/7_Docs/footprint.md`);
  assert.equal(rows[3].comparison, null, 'no comparison: neither factor nor winner');
  assert.equal(rows[3].protocol.url, 'https://github.com/zUrp-Embedded/gremlin/blob/main/BENCHMARKS.md#ram', 'an https:// protocol is kept as is');
  assert.deepEqual(g.fileStatus.map((e) => e.state), ['done', 'in-progress', 'not-started', 'out-of-scope'], 'the four states of the file');
  assert.ok(g.fileStatus.every((e) => e.text.length > 0));
  assert.equal(g.installCommand, 'pio pkg install --library "zurp-embedded/gremlin"');
  assert.deepEqual(sheetDataProblems.map((r) => r.repo), ['gremlin'], 'only Gremlin has a datum left out: its measurement without a protocol');

  // zod drops in silence every key it does not declare: what the schema returns is all the page gets.
  const data = Object.fromEntries(NEW_KEYS.map((k) => [k, g[k]]));
  assert.deepEqual(z.object(sheetDataSchema(z)).parse(data), data, 'every key of the three data passes the schema');
  for (const p of products) assert.doesNotThrow(() => z.object(sheetDataSchema(z)).parse(Object.fromEntries(NEW_KEYS.map((k) => [k, p[k]]))), p.slug);
  // The collection of the engine carries them as written (opaque): the pages read them once the site
  // has judged them, through this schema (src/lib/interpretation.mjs, withInterpretation — what
  // src/data/catalog.ts and scripts/check-dist.mjs call).
  assert.deepEqual(['measurements', 'fileStatus', 'installCommand'].map((k) => CONFIG.sheetFields[k]?.type), ['opaque', 'opaque', 'opaque'], 'the engine passes the three on as written');
  assert.deepEqual(pageSheetData(g, 'gremlin'), data, 'what the pages read: the three data, through the schema');
  const off = { ...data, measurements: { ...data.measurements, illustrative: undefined } };
  assert.throws(() => pageSheetData(off, 'gremlin'), /gremlin: .*measurements\.illustrative/, 'a datum off the schema fails, naming the product and the key');
  const interpretation = readFileSync(join(ROOT, 'src', 'lib', 'interpretation.mjs'), 'utf8');
  const withInterpretationCode = interpretation.slice(interpretation.indexOf('export function withInterpretation('), interpretation.indexOf('export function pageSheetData('));
  assert.match(withInterpretationCode, /\.\.\.pageSheetData\(fields, product\.slug\)/, 'withInterpretation gives the pages the three data through the schema');
  for (const file of ['src/data/catalog.ts', 'scripts/check-dist.mjs']) assert.match(readFileSync(join(ROOT, file), 'utf8'), /withInterpretation\(product|withInterpretation\(p,/, `${file} reads the catalog through withInterpretation`);
});

// 13 ------------------------------------------------------------------------------------------------
test('13. no protocol, no line: a measurement without one is left out, the catalog report names it with its repository — through the real chain (readAndSnapshot, loadBuiltCatalog, catalogReport); the product and its other measurements are published', async () => {
  const root = tempRoot();
  const catalog = await built(root);
  const g = catalog.products.find((p) => p.slug === 'gremlin');
  assert.equal(g.measurements.results.length, 4);
  assert.ok(!g.measurements.results.some((r) => r.quantity.startsWith('Encode time')), 'absent from the built catalog');
  // The report of the engine (E12: it no longer sums up the data of each product): what the site's
  // interpretation left out is a part left out by the organisation, its message the site's, the
  // repository named — and Gremlin is published, with that part left out.
  const report = catalogReport(catalog.built);
  const left = report.warnings.filter((w) => w.startsWith('left out by the organisation (product published) — ') && w.includes(`(${SHEET})`));
  assert.deepEqual(left, ['left out by the organisation (product published) — repository gremlin (9_Assets/zurp.yml): field `measurements`, result 5 ("Encode time, 1 KB document"): `protocol`: missing — no protocol, no line — not published']);
  assert.deepEqual(
    // The three products out of the baseline aside (test 8).
    catalog.problems.filter((p) => p.file === SHEET && !['chimera', 'golem', 'hydra'].includes(p.repo)).map((p) => [p.kind, p.repo, p.field]),
    [['poster-left-out', 'berserker', 'poster'], ['org-left-out', 'gremlin', 'measurements']],
    'one part of a sheet left out by the organisation, of Gremlin, its field named — beside Berserker, the simulator\'s product without a poster',
  );
  assert.match(report.lines[0], / 13 product\(s\) published, 0 skipped, /, 'every product published');
  assert.match(report.lines.find((l) => l.startsWith('  gremlin ')), /a part LEFT OUT \(problems below\)$/);
  assert.match(report.markdown, /### Parts left out by the organisation \(the product is published\)\n\n- repository gremlin \(9_Assets\/zurp\.yml\): field `measurements`, result 5 \("Encode time, 1 KB document"\): `protocol`: missing/);

  const sim = makeSim({ alpha: gizmo(withResults(`    - { quantity: With, value: 1, unit: s, protocol: P.md }
    - { quantity: Without, value: 2, unit: s }
    - { quantity: Empty, value: 3, unit: s, protocol: '' }
`)) });
  const r = await readSim(sim);
  assert.deepEqual(r.products.map((p) => p.slug), ['alpha'], 'the product is published');
  assert.deepEqual(r.products[0].measurements.results.map((m) => m.quantity), ['With']);
  assert.deepEqual(dataProblems(r, 'alpha').map((p) => p.match(/^repository alpha .*result \d \("(\w+)"\): `protocol`: missing/)?.[1]), ['Without', 'Empty']);
});

// 14 ------------------------------------------------------------------------------------------------
test('14. a malformed measurement (value not a number, incomplete comparison, protocol out of form, unknown field) or file status entry (state outside the four) is left out and reported; wrong conditions leave out the whole set; the product is always published', async () => {
  const sheet = withResults(`    - { quantity: Good, value: 1, unit: s, protocol: P.md }
    - { quantity: Text, value: fast, unit: s, protocol: P.md }
    - { quantity: NoBetter, value: 1, unit: s, protocol: P.md, reference: { name: R, value: 2 } }
    - { quantity: NoValue, value: 1, unit: s, protocol: P.md, reference: { name: R, better: lower } }
    - { quantity: NoName, value: 1, unit: s, protocol: P.md, reference: { value: 2, better: lower } }
    - { quantity: Sideways, value: 1, unit: s, protocol: P.md, reference: { name: R, value: 2, better: sideways } }
    - { quantity: Absolute, value: 1, unit: s, protocol: /P.md }
    - { quantity: Parent, value: 1, unit: s, protocol: ../P.md }
    - { quantity: Http, value: 1, unit: s, protocol: 'http://example.org/p' }
    - { quantity: Script, value: 1, unit: s, protocol: 'javascript:alert(1)' }
    - { quantity: Typo, value: 1, unit: s, protocol: P.md, unti: s }
    - { quantity: Zero, value: 0, unit: s, protocol: P.md, reference: { name: R, value: 2, better: lower } }
fileStatus:
  - { state: done, text: Kept. }
  - { state: wip, text: Not a state. }
  - { state: done }
installCommand: [not, a, text]
`);
  const r = await readSim(makeSim({ alpha: gizmo(sheet) }));
  assert.deepEqual(r.products.map((p) => p.slug), ['alpha'], 'the product is published');
  assert.deepEqual(r.skipped, []);
  const p = r.products[0];
  assert.deepEqual(p.measurements.results.map((m) => m.quantity), ['Good']);
  assert.deepEqual(p.fileStatus, [{ state: 'done', text: 'Kept.' }]);
  assert.equal(p.installCommand, null);
  const problems = dataProblems(r, 'alpha');
  const about = (label) => problems.filter((x) => x.includes(`("${label}")`));
  for (const [label, why] of [
    ['Text', /`value`: "fast" is not a number/],
    ['NoBetter', /`reference\.better`: \(missing\) is not one of: lower, higher/],
    ['NoValue', /`reference\.value`: \(missing\) is not a number/],
    ['NoName', /`reference\.name`: missing/],
    ['Sideways', /`reference\.better`: "sideways"/],
    ['Absolute', /`protocol`: "\/P\.md" must be a path inside the repository/],
    ['Parent', /`protocol`: "\.\.\/P\.md" must be a path inside the repository/],
    ['Http', /`protocol`: "http:\/\/example\.org\/p" is not an https:\/\/ URL/],
    ['Script', /`protocol`: "javascript:alert\(1\)" is not an https:\/\/ URL/],
    ['Typo', /`unti`: unknown field/],
    ['Zero', /a comparison needs two values > 0/],
  ]) {
    assert.equal(about(label).length, 1, `${label}: one problem reported`);
    assert.match(about(label)[0], new RegExp(`^repository alpha \\(9_Assets/zurp\\.yml\\): field \`measurements\`, result \\d+ .*${why.source}.* — not published$`), label);
  }
  assert.ok(problems.some((x) => /^repository alpha .*field `fileStatus`, entry 2: `state`: "wip" is not one of: done, in-progress, not-started, out-of-scope — not published$/.test(x)));
  assert.ok(problems.some((x) => /field `fileStatus`, entry 3: `text`: must be a non-empty text/.test(x)));
  assert.ok(problems.some((x) => /field `installCommand`: must be a non-empty text — not published$/.test(x)));
  assert.equal(problems.length, 14, problems.join('\n'));

  // Conditions: all five, of their form — or no measurement is published.
  const conditions = (c) => `${VALID_SHEET}measurements:\n  conditions: ${c}\n  results:\n    - { quantity: Q, value: 1, unit: s, protocol: P.md }\n`;
  const bad = {
    noMachine: conditions(`{ runs: 1, statistic: median, date: 2026-11-20, commit: 'abcdef1' }`),
    zeroRuns: conditions(`{ machine: m, runs: 0, statistic: median, date: 2026-11-20, commit: 'abcdef1' }`),
    badDate: conditions(`{ machine: m, runs: 1, statistic: median, date: 'yesterday', commit: 'abcdef1' }`),
    badCommit: conditions(`{ machine: m, runs: 1, statistic: median, date: 2026-11-20, commit: 1234567 }`),
    noConditions: `${VALID_SHEET}measurements:\n  results:\n    - { quantity: Q, value: 1, unit: s, protocol: P.md }\n`,
    good: conditions(`{ machine: m, runs: 1, statistic: median, date: '2026-11-20', commit: 'abcdef1' }`),
  };
  const c = await readSim(makeSim(Object.fromEntries(Object.entries(bad).map(([k, v]) => [k.toLowerCase(), gizmo(v)]))));
  assert.deepEqual(c.products.map((p) => p.slug).sort(), Object.keys(bad).map((k) => k.toLowerCase()).sort(), 'every product is published');
  for (const p of c.products) {
    if (p.slug === 'good') assert.equal(p.measurements.conditions.date, '2026-11-20', 'a quoted date is read as a date');
    else {
      assert.equal(p.measurements, null, `${p.slug}: no measurement without its conditions`);
      assert.match(dataProblems(c, p.slug).join('\n'), new RegExp(`^repository ${p.slug} .*field \`measurements\`: .*conditions.* — no measurement published$`), p.slug);
    }
  }
});

// 15 ------------------------------------------------------------------------------------------------
test('15. the gap is deduced, never declared: a factor ≥ 1 and the side that wins, right whichever way wins and when the reference wins; none without a comparison; a declared gap is refused', async () => {
  // The four ways, in figures written by hand (factor = the larger value over the smaller).
  assert.deepEqual(deducedGap(400, 1000, 'lower'), { factor: 2.5, winner: 'product' });
  assert.deepEqual(deducedGap(1000, 400, 'higher'), { factor: 2.5, winner: 'product' });
  assert.deepEqual(deducedGap(1000, 400, 'lower'), { factor: 2.5, winner: 'reference' });
  assert.deepEqual(deducedGap(400, 1000, 'higher'), { factor: 2.5, winner: 'reference' });
  assert.deepEqual(deducedGap(7, 7, 'lower'), { factor: 1, winner: 'tie' });

  const sheet = withResults(`    - { quantity: LowWins, value: 400, unit: s, protocol: P.md, reference: { name: R, value: 1000, better: lower } }
    - { quantity: HighWins, value: 30, unit: s, protocol: P.md, reference: { name: R, value: 10, better: higher } }
    - { quantity: RefWins, value: 10, unit: s, protocol: P.md, reference: { name: R, value: 40, better: higher } }
    - { quantity: Alone, value: 5, unit: s, protocol: P.md }
    - { quantity: Declared, value: 400, unit: s, protocol: P.md, factor: 9, reference: { name: R, value: 1000, better: lower } }
    - { quantity: DeclaredInRef, value: 400, unit: s, protocol: P.md, reference: { name: R, value: 1000, better: lower, winner: reference } }
`);
  const r = await readSim(makeSim({ alpha: gizmo(sheet), bravo: gizmo(`${VALID_SHEET}factor: 2\n`) }));
  const p = r.products.find((x) => x.slug === 'alpha');
  const by = Object.fromEntries(p.measurements.results.map((m) => [m.quantity, m.comparison]));
  assert.deepEqual(Object.keys(by), ['LowWins', 'HighWins', 'RefWins', 'Alone'], 'a measurement that declares its gap is not published');
  assert.deepEqual([by.LowWins.factor, by.LowWins.winner], [2.5, 'product']);
  assert.deepEqual([by.HighWins.factor, by.HighWins.winner], [3, 'product']);
  assert.deepEqual([by.RefWins.factor, by.RefWins.winner], [4, 'reference']);
  for (const m of Object.values(by).filter(Boolean)) assert.ok(m.factor >= 1);
  assert.equal(by.Alone, null, 'no comparison: neither factor nor winner');
  const problems = dataProblems(r, 'alpha');
  assert.match(problems.find((x) => x.includes('("Declared")')), /`factor`: not allowed \(the factor is deduced from the two values\) — not published$/);
  assert.match(problems.find((x) => x.includes('("DeclaredInRef")')), /`reference`: `winner`: not allowed \(the side that wins is deduced/);
  assert.equal(problems.length, 2);
  // At the root of the sheet, a gap is a field the sheet does not know: ignored by the engine, the
  // product published without it, and said (the engine's doctrine « blocking by danger only »).
  assert.deepEqual(r.skipped, []);
  assert.ok(!('factor' in r.products.find((x) => x.slug === 'bravo')), 'never published');
  assert.deepEqual(kindByRepo(r.problems, 'sheet-field-ignored'), [{ repo: 'bravo', problems: [`repository bravo (${SHEET}): field \`factor\`: unknown field — ignored, the product is published without it`] }]);
});

// 16 ------------------------------------------------------------------------------------------------
test('16. test data (ticket #19): `measurements.illustrative` is an optional boolean, false when absent; anything else leaves out the whole set, named in the catalog report, the product published — Mirage, the library of the simulator, declares it', async () => {
  const set = (line) => `${VALID_SHEET}measurements:
${line}  conditions: { machine: m, runs: 1, statistic: median, date: 2026-11-20, commit: 'abcdef1' }
  results:
    - { quantity: Q, value: 1, unit: s, protocol: P.md, reference: { name: R, value: 2, better: lower } }
`;
  const sheets = {
    yes: set('  illustrative: true\n'),
    no: set('  illustrative: false\n'),
    absent: set(''),
    text: set("  illustrative: 'yes'\n"),
    yaml11: set('  illustrative: yes\n'),
    number: set('  illustrative: 1\n'),
    empty: set('  illustrative:\n'),
  };
  const r = await readSim(makeSim(Object.fromEntries(Object.entries(sheets).map(([k, v]) => [k, gizmo(v)]))));
  assert.deepEqual(r.skipped, [], 'the field is allowed');
  assert.deepEqual(r.products.map((p) => p.slug).sort(), Object.keys(sheets).sort(), 'every product is published');
  const by = Object.fromEntries(r.products.map((p) => [p.slug, p]));
  assert.equal(by.yes.measurements.illustrative, true);
  assert.equal(by.no.measurements.illustrative, false);
  assert.equal(by.absent.measurements.illustrative, false, 'absent: false');
  // Apart from the field, the three sets read the same: the gap deduced, the conditions, the results
  // (each protocol linked in its own repository, the one difference of the three products).
  const rest = (slug) => {
    const { illustrative, ...others } = by[slug].measurements;
    return JSON.parse(JSON.stringify(others).replaceAll(`/zUrp-Embedded/${slug}/`, '/zUrp-Embedded/<repo>/'));
  };
  assert.match(by.yes.measurements.results[0].protocol.url, /\/zUrp-Embedded\/yes\/blob\/HEAD\/P\.md$/);
  assert.deepEqual(rest('yes'), rest('absent'));
  assert.deepEqual(rest('no'), rest('absent'));
  assert.deepEqual(by.yes.measurements.results[0].comparison, { name: 'R', value: 2, better: 'lower', factor: 2, winner: 'product' }, 'test data keep their deduced gap');
  for (const slug of ['yes', 'no', 'absent']) assert.deepEqual(dataProblems(r, slug), [], slug);
  for (const [slug, shown] of [['text', '"yes"'], ['yaml11', '"yes"'], ['number', '1'], ['empty', 'null']]) {
    assert.equal(by[slug].measurements, null, `${slug}: never published, not as test data nor as measurements`);
    assert.deepEqual(dataProblems(r, slug), [`repository ${slug} (9_Assets/zurp.yml): field \`measurements\`: \`illustrative\`: ${shown} is not true or false — no measurement published`], slug);
  }
  // Through the schema of the content collection: zod would drop an undeclared key in silence.
  const data = (p) => ({ measurements: p.measurements, fileStatus: p.fileStatus, installCommand: p.installCommand });
  assert.equal(z.object(sheetDataSchema(z)).parse(data(by.yes)).measurements.illustrative, true);
  assert.throws(() => z.object(sheetDataSchema(z)).parse({ ...data(by.yes), measurements: { ...by.yes.measurements, illustrative: undefined } }), /illustrative/, 'a published set always says');

  // The simulator: Mirage declares it, Gremlin does not; the report names the bad value with its repository.
  const catalog = await built(tempRoot());
  const mirage = catalog.products.find((p) => p.slug === 'mirage');
  assert.equal(mirage.measurements.illustrative, true);
  assert.deepEqual(mirage.measurements.results.map((m) => m.comparison && [m.comparison.name, m.comparison.winner]), [['Lorem Stack 1.0', 'product'], ['Ipsum Coadd 2.3', 'reference'], null]);
  assert.equal(catalog.products.find((p) => p.slug === 'gremlin').measurements.illustrative, false);
  const bad = await built(tempRoot((sim) => {
    const file = join(sim, 'repos', 'mirage', '9_Assets', 'zurp.yml');
    writeFileSync(file, readFileSync(file, 'utf8').replace('  illustrative: true', '  illustrative: "true"'));
  }));
  assert.equal(bad.products.find((p) => p.slug === 'mirage').measurements, null);
  assert.ok(catalogReport(bad.built).warnings.includes('left out by the organisation (product published) — repository mirage (9_Assets/zurp.yml): field `measurements`: `illustrative`: "true" is not true or false — no measurement published'));
});

// 17 ------------------------------------------------------------------------------------------------
test('17. MET-03: a zero or negative value, a reference at zero, a value that is not a finite number publish no comparison and no division; a measurement without a reference publishes no verdict', async () => {
  const sheet = withResults(`    - { quantity: Good, value: 3, unit: s, protocol: P.md, reference: { name: R, value: 6, better: lower } }
    - { quantity: ZeroValue, value: 0, unit: s, protocol: P.md, reference: { name: R, value: 2, better: lower } }
    - { quantity: ZeroRef, value: 2, unit: s, protocol: P.md, reference: { name: R, value: 0, better: higher } }
    - { quantity: Negative, value: 2, unit: s, protocol: P.md, reference: { name: R, value: -4, better: lower } }
    - { quantity: InfValue, value: .inf, unit: s, protocol: P.md }
    - { quantity: NanRef, value: 2, unit: s, protocol: P.md, reference: { name: R, value: .nan, better: lower } }
    - { quantity: TextRef, value: 2, unit: s, protocol: P.md, reference: { name: R, value: '4', better: lower } }
    - { quantity: NoRef, value: 0, unit: s, protocol: P.md }
`);
  const r = await readSim(makeSim({ alpha: gizmo(sheet) }));
  const p = r.products[0];
  assert.deepEqual(p.measurements.results.map((m) => m.quantity), ['Good', 'NoRef'], 'only the measurements that can be read are published');
  assert.deepEqual(p.measurements.results[0].comparison, { name: 'R', value: 6, better: 'lower', factor: 2, winner: 'product' });
  assert.equal(p.measurements.results[1].comparison, null, 'no reference: a value alone, no verdict');
  assert.equal(p.measurements.results[1].value, 0, 'a value of zero alone is shown as a value, never as a gain or a loss');
  for (const m of p.measurements.results) if (m.comparison) assert.ok(Number.isFinite(m.comparison.factor) && m.comparison.factor >= 1);
  const problems = dataProblems(r, 'alpha');
  const about = (label) => problems.filter((x) => x.includes(`("${label}")`));
  for (const [label, why] of [
    ['ZeroValue', /a comparison needs two values > 0 \(the factor is a ratio\), not 0 and 2/],
    ['ZeroRef', /a comparison needs two values > 0 \(the factor is a ratio\), not 2 and 0/],
    ['Negative', /a comparison needs two values > 0 \(the factor is a ratio\), not 2 and -4/],
    // An unquoted `.inf` or `.nan` is the text written (the engine reads a sheet without YAML's
    // numbers that are not finite): named as written, left out like any text where a number is due.
    ['InfValue', /`value`: "\.inf" is not a number/],
    ['NanRef', /`reference\.value`: "\.nan" is not a number/],
    ['TextRef', /`reference\.value`: "4" is not a number/],
  ]) {
    assert.equal(about(label).length, 1, `${label}: one problem reported\n${problems.join('\n')}`);
    assert.match(about(label)[0], why, label);
    assert.match(about(label)[0], / — not published$/, label);
  }
  assert.equal(problems.length, 6, problems.join('\n'));
});

// 18 ------------------------------------------------------------------------------------------------
test('18. Mustache is pinned to the exact version of the lockfile: the guard of the README kit leans on its internals (zurp-o-matic/readme-kit.mjs: Context.lookup, Writer.renderPartial)', () => {
  const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const lock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8'));
  const locked = lock.packages['node_modules/mustache'].version;
  assert.match(locked, /^\d+\.\d+\.\d+$/);
  assert.equal(pkg.dependencies.mustache, locked, 'package.json: an exact version, the lockfile’s — no range');
  assert.equal(lock.packages[''].dependencies.mustache, locked, 'package-lock.json: the root’s declaration, the same');
  assert.equal(JSON.parse(readFileSync(join(ROOT, 'node_modules', 'mustache', 'package.json'), 'utf8')).version, locked, 'the version installed by npm ci');
});
