// The tests of the zUrp Embedded plate (charte rév. C), the site's signature: the home page's visible
// title (scripts/lib/check-home.mjs, run by scripts/check-dist.mjs on dist/index.html), the README
// plate /brand/zurp-plate.webp and the site's social card /brand/site-card.jpg, both from the same
// source; and (test 8) the images the pages show, each a file of dist/, a product without a poster
// (the simulator's Berserker) showing none; (test 10) the alt text of each tile's poster, its
// `posterAlt`, else the product's name (the simulator's Hydra). Run with `npm test`. Tests 3 to 8 read the dist/ the
// build wrote (the `## Test` sequence of CLAUDE.md builds first): without dist/, they are skipped
// and say so.
//
// The page below is written as Astro builds it (compressed HTML, the variants' names
// `<source>.<hash>_<hash>.webp`); the site's name is written here so that a test fails when the
// check stops reading it, not when someone edits a word.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { loadBuiltCatalog } from '../zurp-o-matic/catalog/built.mjs';
import { HOME_PLATE, homePlateProblems } from '../scripts/lib/check-home.mjs';
import { catalogContent } from '../src/lib/content.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PLATE_SOURCE = join(ROOT, 'src', 'assets', 'brand', `${HOME_PLATE}.png`);
// The plate the charter validated (design/zurp-embedded-plaque.png of the workshop), byte for byte.
const PLATE_SHA256 = '425383b7f47dd511ae2d72379c97dc6ab45998c6bc1f471668aa6f7e70ff59ac';
const MAX_BYTES = 600 * 1024; // scripts/check-dist.mjs
const PLATE_WIDTH = 800; // BRAND_PLATE_WIDTH, src/lib/brand-images.ts
const CARD = { width: 1200, height: 630 }; // SITE_CARD_SIZE, src/lib/brand-images.ts
const CREAM = { r: 0xef, g: 0xe6, b: 0xd0 }; // --cream, src/layouts/V2Layout.astro
const NAME = 'zUrp Embedded';

const v = (w) => `/_astro/${HOME_PLATE}.Ab1x_Z2qwe${w}.webp`;
const IMG = `<img src="${v(920)}" srcset="${v(460)} 460w, ${v(920)} 920w, ${v(1380)} 1380w" alt="zUrp Embedded" sizes="(max-width: 640px) min(86vw, 320px), 460px" class="shell-plate" data-home-plate loading="eager" fetchpriority="high" width="920" height="307" decoding="async">`;
const H1 = `<h1 class="shell-full-title"><a class="shell-home" href="/" aria-current="page" data-shell="home">${IMG}</a></h1>`;
const page = ({ h1 = H1, before = '', after = '' } = {}) =>
  `<!DOCTYPE html><html lang="en"><body><header class="shell-bar shell-full" data-shell="header"><div class="shell-full-inner">${before}${h1}<p class="shell-motto" data-shell="motto">Motto</p></div></header>` +
  `<div class="hero"><div class="z2-container"><p class="pitch">Pitch</p></div></div><main class="z2-container"><h2 id="catalog-title">Catalog</h2></main>${after}</body></html>`;
const problems = (html, name = NAME) => homePlateProblems(html, 'p', { name }).join('\n');

test('1. the home page as the site builds it: no problem', () => {
  assert.equal(problems(page()), '');
});

test('2. a hidden title, a title without the plate, another image, another alt text, a plate not a link to /, a title under <main>, a plate too small or too large: each fails', () => {
  assert.match(problems(page({ h1: `<h1 class="z2-sr-only">${NAME}</h1>` })), /hidden \(class z2-sr-only\)[\s\S]*0 image/);
  assert.match(problems(page({ h1: H1.replace('class="shell-full-title"', 'class="shell-full-title z2-sr-only"') })), /hidden \(class z2-sr-only\)/);
  assert.match(problems(page({ h1: H1.replace('<h1 ', '<h1 hidden ') })), /hidden attribute/);
  assert.match(problems(page({ h1: H1.replace('<h1 ', '<h1 aria-hidden="true" ') })), /aria-hidden/);
  assert.match(problems(page({ h1: '' })), /0 <h1>/);
  assert.match(problems(page({ after: '<h1>Again</h1>' })), /2 <h1>/);
  // The plate as the title, the text title it replaced beside it: two <h1>.
  assert.match(problems(page({ before: '<h1>ZURP EMBEDDED · BUREAU OF MEASURES</h1>' })), /2 <h1>/);
  assert.match(problems(page({ h1: H1.replace(' data-home-plate', '') })), /0 marked data-home-plate/);
  assert.match(problems(page({ h1: H1.replace('</a></h1>', '</a><img src="/x.webp" alt=""></h1>') })), /2 image\(s\)/);
  assert.match(problems(page({ h1: H1.replace('alt="zUrp Embedded"', 'alt="zUrp Embedded logo"') })), /alt text is "zUrp Embedded logo", expected the site's name "zUrp Embedded"/);
  assert.match(problems(page(), 'zUrp Astronomics'), /expected the site's name "zUrp Astronomics"/);
  assert.match(problems(page({ h1: H1.replace('href="/"', 'href="/gremlin/"') })), /plate links to "\/gremlin\/", expected "\/"/);
  assert.match(problems(page({ h1: `<h1 class="shell-full-title">${IMG}</h1>` })), /plate is not a link/);
  assert.match(problems(page({ h1: H1.replaceAll(`${HOME_PLATE}.`, 'zurp-embedded-badge.') })), /not a WebP re-encoded from zurp-embedded-plaque/);
  assert.match(problems(page({ h1: H1.replace(`${v(460)} 460w`, '/_astro/zurp-embedded-plaque.Ab1x.png 460w') })), /zurp-embedded-plaque\.Ab1x\.png" is not a WebP/);
  assert.match(problems(page({ h1: H1.replace(`src="${v(920)}"`, 'src="/_astro/other.Ab1x.webp"') })), /"\/_astro\/other\.Ab1x\.webp" is not a WebP/);
  assert.match(problems(page({ h1: H1.replace(', 460px"', ', 168px"') })), /shown "168px" wide on a wide screen .* expected 440 to 760 px/);
  assert.match(problems(page({ h1: H1.replace(', 460px"', ', 1080px"') })), /shown "1080px" wide/);
  assert.match(problems(page({ h1: H1.replace(' sizes="(max-width: 640px) min(86vw, 320px), 460px"', '') })), /shown "" wide/);
  assert.equal(problems(page({ h1: H1.replace(', 460px"', ', 760px"') })), '', '760 px is the charter\'s home page width');
  const moved = page({ h1: '' }).replace('<main class="z2-container">', `<main class="z2-container">${H1}`);
  assert.match(problems(moved), /comes after <main>/);
});

const built = existsSync(join(DIST, 'index.html'));

test('3. the plate of the site is the plate of the charter, byte for byte: 2172 × 724, RGBA, a transparent corner', async () => {
  const bytes = readFileSync(PLATE_SOURCE);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), PLATE_SHA256);
  const meta = await sharp(bytes).metadata();
  assert.deepEqual([meta.width, meta.height, meta.channels], [2172, 724, 4]);
  const { data: alpha, info } = await sharp(bytes).extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  const corners = [0, info.width - 1, (info.height - 1) * info.width, info.height * info.width - 1].map((i) => alpha[i]);
  assert.deepEqual(corners, [0, 0, 0, 0], `the four corners' alpha: ${corners}`);
});

test('4. the built home page shows the plate as its title, every variant under the ceiling', { skip: !built && 'no dist/: run the build first' }, (t) => {
  const html = readFileSync(join(DIST, 'index.html'), 'utf8');
  assert.equal(problems(html), '');
  const srcset = html.match(/<img\b[^>]*data-home-plate[^>]*>/)[0].match(/srcset="([^"]*)"/)[1];
  const files = srcset.split(',').map((c) => c.trim().split(/\s+/)[0]);
  assert.ok(files.length >= 2, `the plate is served at several sizes: ${srcset}`);
  for (const url of files) {
    const size = statSync(join(DIST, url)).size;
    assert.ok(size <= MAX_BYTES, `dist${url}: ${size} bytes > ${MAX_BYTES}`);
    t.diagnostic(`dist${url}: ${size} bytes`);
  }
});

/** The mean gap per channel between two images' raw pixels. */
const gap = (a, b) => a.reduce((sum, x, i) => sum + Math.abs(x - b[i]), 0) / a.length;

test('5. /brand/zurp-plate.webp is the plate, 800 px wide, its proportions kept, its transparency kept, under the ceiling', { skip: !built && 'no dist/: run the build first' }, async (t) => {
  const source = await sharp(PLATE_SOURCE).metadata();
  const bytes = readFileSync(join(DIST, 'brand', 'zurp-plate.webp'));
  const plate = await sharp(bytes).metadata();
  assert.equal(plate.format, 'webp');
  assert.equal(plate.width, PLATE_WIDTH);
  assert.equal(plate.height, Math.round((PLATE_WIDTH * source.height) / source.width), `${plate.width} × ${plate.height}, source ${source.width} × ${source.height}`);
  assert.ok(bytes.length <= MAX_BYTES, `${bytes.length} bytes > ${MAX_BYTES}`);
  // Its transparency: an alpha channel, and its corners as transparent as the source's (alpha 0).
  assert.equal(plate.hasAlpha, true, 'an alpha channel');
  const { data: alpha, info } = await sharp(bytes).ensureAlpha().extractChannel(3).raw().toBuffer({ resolveWithObject: true });
  const corners = [0, info.width - 1, (info.height - 1) * info.width, info.height * info.width - 1].map((i) => alpha[i]);
  assert.deepEqual(corners, [0, 0, 0, 0], `the four corners' alpha: ${corners}`);
  // The plate's pixels, not another image's: the plate scaled to 800 px, give or take the WebP
  // encoding, both laid on the cream (the colour of a transparent pixel is no pixel of the image). The
  // same plate mirrored is the yardstick of « another image » of the same colours.
  const raw = (image) => image.flatten({ background: CREAM }).raw().toBuffer();
  const scaled = () => sharp(PLATE_SOURCE).resize({ width: plate.width, height: plate.height, fit: 'fill' });
  const [got, want, mirrored] = await Promise.all([raw(sharp(bytes)), raw(scaled()), raw(scaled().flop())]);
  const [same, other] = [gap(got, want), gap(got, mirrored)];
  t.diagnostic(`dist/brand/zurp-plate.webp: ${plate.width} × ${plate.height}, ${bytes.length} bytes; mean gap per channel to the plate ${same.toFixed(2)}, to the plate mirrored ${other.toFixed(2)}`);
  assert.ok(same < 6 && same * 4 < other, `the plate differs from its source by ${same.toFixed(2)} per channel on average (from the plate mirrored: ${other.toFixed(2)})`);
});

test('6. /brand/site-card.jpg, the social card of the home page: the whole plate on the cream, 1200 × 630, under the ceiling', { skip: !built && 'no dist/: run the build first' }, async (t) => {
  const bytes = readFileSync(join(DIST, 'brand', 'site-card.jpg'));
  const card = await sharp(bytes).metadata();
  assert.equal(card.format, 'jpeg');
  assert.deepEqual([card.width, card.height], [CARD.width, CARD.height]);
  assert.ok(bytes.length <= MAX_BYTES, `${bytes.length} bytes > ${MAX_BYTES}`);
  // The ground is the cream: every edge of the card, give or take JPEG.
  const { data, info } = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => [...data.subarray((y * info.width + x) * info.channels, (y * info.width + x) * info.channels + 3)];
  for (const [x, y] of [[0, 0], [CARD.width - 1, 0], [0, CARD.height - 1], [CARD.width - 1, CARD.height - 1], [CARD.width / 2, 4], [CARD.width / 2, CARD.height - 5]]) {
    const far = Math.max(...px(x, y).map((c, i) => Math.abs(c - [CREAM.r, CREAM.g, CREAM.b][i])));
    assert.ok(far <= 6, `(${x}, ${y}) is ${px(x, y)}, not the cream`);
  }
  // The plate, whole, in its middle: the card's middle band is the plate laid on the cream at the
  // same scale, not the plate mirrored.
  const width = 1040; // SITE_CARD_PLATE_WIDTH
  const height = Math.round((width * 724) / 2172);
  const region = { left: (CARD.width - width) / 2, top: Math.round((CARD.height - height) / 2), width, height };
  const raw = (image) => image.flatten({ background: CREAM }).raw().toBuffer();
  const scaled = () => sharp(PLATE_SOURCE).resize({ width, height, fit: 'fill' });
  const [got, want, mirrored] = await Promise.all([raw(sharp(bytes).extract(region)), raw(scaled()), raw(scaled().flop())]);
  const [same, other] = [gap(got, want), gap(got, mirrored)];
  t.diagnostic(`dist/brand/site-card.jpg: ${bytes.length} bytes; mean gap to the plate ${same.toFixed(2)}, to the plate mirrored ${other.toFixed(2)}`);
  assert.ok(same < 8 && same * 3 < other, `the card's middle differs from the plate by ${same.toFixed(2)} (mirrored: ${other.toFixed(2)})`);
  // The home page's card is it; a product page keeps its poster's.
  const og = (file) => readFileSync(join(DIST, file), 'utf8').match(/<meta property="og:image" content="([^"]*)"/)[1];
  assert.equal(og('index.html'), 'https://zurp-embedded.github.io/brand/site-card.jpg');
  assert.notEqual(og(join('gremlin', 'index.html')), og('index.html'));
});

test('7. scripts/check-dist.mjs fails when the home page hides its title again, or when the panel comes back', { skip: !built && 'no dist/: run the build first' }, () => {
  const copy = mkdtempSync(join(tmpdir(), 'zurp-dist-'));
  try {
    cpSync(DIST, copy, { recursive: true });
    const run = () => spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-dist.mjs'), copy], { cwd: ROOT, encoding: 'utf8' });
    const whole = run();
    assert.equal(whole.status, 0, `the copy of dist/ passes as it is:\n${whole.stderr}`);
    const index = join(copy, 'index.html');
    const html = readFileSync(index, 'utf8');
    writeFileSync(index, html.replace(/<h1 class="/, '<h1 class="z2-sr-only '));
    const hidden = run();
    assert.equal(hidden.status, 1, hidden.stdout);
    assert.ok(hidden.stderr.includes('the <h1> is hidden (class z2-sr-only)'), hidden.stderr);
    writeFileSync(index, html.replace(/(<meta property="og:image" content=")[^"]*"/, '$1https://zurp-embedded.github.io/brand/low-tech-diy.webp"'));
    writeFileSync(join(copy, 'brand', 'low-tech-diy.webp'), readFileSync(join(copy, 'brand', 'zurp-plate.webp')));
    const panel = run();
    assert.equal(panel.status, 1, panel.stdout);
    assert.ok(panel.stderr.includes('dist/brand/low-tech-diy.webp is served'), panel.stderr);
    assert.ok(panel.stderr.includes('dist/index.html names the retired « Low-Tech & DIY » panel'), panel.stderr);
    assert.ok(panel.stderr.includes("expected the site's card /brand/site-card.jpg"), panel.stderr);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('8. a product without a poster (the simulator\'s Berserker): no tile image, its own social card as og:image, no poster URL — and scripts/check-dist.mjs fails when a page shows an image that is not a file of dist/, when its social card is gone, or when a poster URL is served in its name', { skip: !built && 'no dist/: run the build first' }, () => {
  const home = readFileSync(join(DIST, 'index.html'), 'utf8');
  const tile = home.match(/<a class="tile"[^>]*href="\/berserker\/"[^>]*>([\s\S]*?)<\/a>/)?.[1];
  assert.ok(tile, 'Berserker has its tile');
  assert.doesNotMatch(tile, /<img\b/, 'no image on its tile');
  const og = readFileSync(join(DIST, 'berserker', 'index.html'), 'utf8').match(/<meta property="og:image" content="([^"]*)"/)[1];
  assert.equal(og, 'https://zurp-embedded.github.io/brand/social/berserker.jpg', 'its own social card');
  assert.ok(existsSync(join(DIST, 'brand', 'social', 'berserker.jpg')) && !existsSync(join(DIST, 'brand', 'posters', 'berserker.webp')));
  const copy = mkdtempSync(join(tmpdir(), 'zurp-dist-'));
  try {
    cpSync(DIST, copy, { recursive: true });
    const run = () => spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-dist.mjs'), copy], { cwd: ROOT, encoding: 'utf8' });
    assert.equal(run().status, 0, 'the copy of dist/ passes as it is');
    // A broken image on its tile: the poster URL it does not have.
    const index = join(copy, 'index.html');
    writeFileSync(index, home.replace(/(<a class="tile"[^>]*href="\/berserker\/"[^>]*>)/, '$1<img src="/brand/posters/berserker.webp" alt="">'));
    let r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('dist/index.html: its image /brand/posters/berserker.webp is not a file of dist/'), r.stderr);
    writeFileSync(index, home);
    // Its social card gone: its og:image names a file that is not there.
    rmSync(join(copy, 'brand', 'social', 'berserker.jpg'));
    r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('dist/berserker/index.html: its og:image https://zurp-embedded.github.io/brand/social/berserker.jpg is not a file of dist/'), r.stderr);
    cpSync(join(DIST, 'brand', 'social', 'berserker.jpg'), join(copy, 'brand', 'social', 'berserker.jpg'));
    // A poster URL served in its name.
    cpSync(join(DIST, 'brand', 'social', 'berserker.jpg'), join(copy, 'brand', 'posters', 'berserker.webp'));
    r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('dist/brand/posters/berserker.webp is served: berserker has no poster'), r.stderr);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});

test('9. the products out of the baseline (the simulator\'s Chimera, Golem and Hydra): each has its page; Chimera\'s section, none of content/catalog.yml, has its shelf on the home page after the known ones, titled by its identifier; Golem\'s status, none of content/catalog.yml, is shown by its identifier, on its page and in its status badge; Hydra, without a field of the site, has its page all the same', { skip: !built && 'no dist/: run the build first' }, () => {
  for (const slug of ['chimera', 'golem', 'hydra']) assert.ok(existsSync(join(DIST, slug, 'index.html')), `${slug}: its page`);
  const home = readFileSync(join(DIST, 'index.html'), 'utf8');
  const shelves = [...home.matchAll(/<section class="shelf"[^>]*aria-labelledby="shelf-([^"]+)"/g)].map((m) => m[1]);
  const known = catalogContent(ROOT).sections.map((s) => s.id);
  assert.equal(shelves.at(-1), 'observatories', `the section out of the vocabulary, last: ${shelves.join(', ')}`);
  assert.deepEqual(shelves.slice(0, -1), known.filter((id) => shelves.includes(id)), 'the known sections before it, in their order');
  const shelf = home.slice(home.indexOf('aria-labelledby="shelf-observatories"'));
  assert.match(shelf, /<h3 id="shelf-observatories"[^>]*>\s*observatories\s*<\/h3>/, 'titled by its identifier');
  assert.match(shelf, /href="\/chimera\/"/, 'Chimera on its shelf');
  const golem = readFileSync(join(DIST, 'golem', 'index.html'), 'utf8');
  assert.match(golem, /data-cartouche-value="status"[^>]*>retired<\/dd>/, 'Golem\'s status, by its identifier');
  assert.deepEqual(JSON.parse(readFileSync(join(DIST, 'brand', 'status', 'golem.json'), 'utf8')), { schemaVersion: 1, label: catalogContent(ROOT).statusBadge.label, message: 'retired', color: 'lightgrey' });
  const hydra = readFileSync(join(DIST, 'hydra', 'index.html'), 'utf8');
  assert.match(hydra, /<h1[^>]*>Hydra<\/h1>/, 'Hydra, its name');
  assert.doesNotMatch(hydra, /undefined/, 'no field absent written as « undefined »');
});

test('10. the poster of a tile on the home page: its alt text is the product\'s `posterAlt`, as written; without one (the simulator\'s Hydra, a poster and no field of the organisation), the product\'s name', { skip: !built && 'no dist/: run the build first' }, async () => {
  const { products } = await loadBuiltCatalog({ root: ROOT });
  const home = readFileSync(join(DIST, 'index.html'), 'utf8');
  const unescape = (text) => text.replace(/&(quot|#34|#39|#x27|lt|gt|amp);/g, (_, e) => ({ quot: '"', '#34': '"', '#39': "'", '#x27': "'", lt: '<', gt: '>', amp: '&' })[e]);
  const tileAlt = (slug) => {
    const tile = home.match(new RegExp(`<a class="tile"[^>]*href="/${slug}/"[^>]*>([\\s\\S]*?)</a>`))?.[1];
    assert.ok(tile, `${slug} has its tile`);
    const img = tile.match(/<img\b[^>]*>/)?.[0];
    assert.ok(img, `${slug}: a poster on its tile`);
    const alt = img.match(/\salt="([^"]*)"/)?.[1];
    assert.ok(alt !== undefined, `${slug}: its poster has an alt text\n${img}`);
    return unescape(alt);
  };
  const hydra = products.find((p) => p.slug === 'hydra');
  assert.ok(hydra.posterPath !== null && hydra.posterAlt === undefined, 'Hydra: a poster, no posterAlt');
  assert.equal(tileAlt('hydra'), 'Hydra', 'Hydra: its name');
  const written = products.filter((p) => p.posterPath !== null && p.posterAlt !== undefined);
  assert.ok(written.some((p) => p.slug === 'kraken'), 'Kraken: a poster and its posterAlt');
  for (const p of written) assert.equal(tileAlt(p.slug), p.posterAlt, `${p.slug}: its posterAlt, as written`);
});
