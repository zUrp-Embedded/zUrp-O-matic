#!/usr/bin/env node
// SOURCE: zurp-astronomics-site — post-build guard on dist/: the external contracts only — image weight ceiling, one page per product, the files at the stable URLs the READMEs consume, what each product page offers to install
// AUTHOR: engineer
// DATE: 2026-10-03
// REVISED: 2026-10-10 (ticket #79) — cut down to the external contracts: what the human cannot see by
//   looking at the deployed site. Image dimensions and decoding, version and licence stamps, tile
//   order and width, icon declarations on each page are gone: they are visible on the site.
// REVISED: 2026-10-12 (ticket #96) — the firmware TOML of each chip, at its stable URL, and every part
//   it cites, in dist/ at the size the catalog gives
// REVISED: 2026-10-12 (ticket #96, review) — what each product page shows of it: the « Flash » block
//   when the catalog holds a firmware, none (and no firmware/ folder) when it does not
//   (scripts/lib/check-firmware.mjs)
// REVISED: 2026-10-12 (ticket #101) — the ESP Launchpad TOML checks are gone: for a product whose
//   catalog holds an ESP Web Tools publication, its manifest and every file it names in dist/ at the
//   size the catalog gives, and the page's button on that manifest; on every page, the #install block
//   as the catalog says (scripts/lib/check-install.mjs)
// REVISED: 2026-10-16 (ticket #107) — the web bench: its file in dist/<slug>/bench/ byte for byte
//   the catalog's, its button, frame and « new tab » link in the #install block; none without one
// REVISED: 2026-10-20 (ticket #111) — the manual: on every page, its tabs as the built catalog says
//   (none without a manual), the #install block in the Setup tab, its images in dist/<slug>/manual/
// REVISED: 2026-10-21 (ticket #119) — no file of dist/ holds the marker of the simulator's manual
//   files that must not be published; « About » only without the tab that replaces it (site.yml)
//   byte for byte (scripts/lib/check-manual.mjs)
// REVISED: 2026-10-20 (ticket #115) — the two stable URLs of the product READMEs' footer block:
//   brand/zurp-plate.webp (the enamel plate) and brand/signature.png (the signature)
// REVISED: 2026-10-21 (ticket #117) — the GitHub link of every product page, on the row of its
//   manual's tabs (scripts/lib/check-manual.mjs); the site's styles straight but for three chosen
//   exceptions, still under the pointer but for the footer's signature, ↗ on every link opening a new
//   tab (scripts/lib/check-style.mjs)
// STATUS: active
//
// Usage: node scripts/check-dist.mjs [distDir]   (default: dist/ at the repo root)
// Runs after the build, in CI (.gitea/workflows/ci.yml) and in the deploy workflow
// (.github/workflows/deploy.yml). Needs the catalog snapshot the build wrote
// (.zurp-catalog/remote.json): the products are THE CATALOG THE SITE WAS BUILT WITH, assembled by
// the engine (zurp-o-matic/catalog/built.mjs) and read with the site's interpretation
// (src/lib/interpretation.mjs, withInterpretation), as src/data/catalog.ts reads it — never a
// hard-coded list.
//
// Fails (exit 1) when:
//   - an image file in dist/ weighs more than 600 KB (614 400 bytes);
//   - dist/ does not hold exactly `index.html` + `<slug>/index.html` per product of the built catalog;
//   - a file is missing at a stable URL that the READMEs of the organisation and of the product
//     repositories link (src/lib/brand-images.ts, src/lib/site-icons.ts — mirrored below):
//       brand/avatar.png
//       brand/zurp-plate.webp, brand/signature.png                       the footer (ticket #115)
//       brand/placeholders/<id>.webp, one per provisional poster          (src/lib/placeholder-posters.mjs)
//       brand/posters/<slug>.webp                                      per product with a poster
//       brand/social/<slug>.jpg                                          per product
//       brand/status/<slug>.json                                          per product
//       brand/badges/<slug>/software.svg, brand/badges/<slug>/hardware.svg per product
//       favicon.ico, favicon-16.png, favicon-32.png, icon-192.png, apple-touch-icon.png
//   - for a product whose built catalog holds an ESP Web Tools publication (ticket #101,
//     src/lib/install.mjs): its manifest <slug>/firmware/<id>/manifest.json is missing, not of the
//     size the catalog gives, or not JSON; a file it names is missing beside it or not of the size
//     the catalog gives; its folder dist/<slug>/firmware/ holds anything else (or exists without an
//     ESP publication) (scripts/lib/check-install.mjs);
//   - for a product whose built catalog holds a web bench (ticket #107): its file
//     <slug>/bench/<id>/<file> is missing or not the catalog's byte for byte, its folder holds
//     anything else; without a bench, the folder exists; any file of dist/ ending in `_bench.html`
//     is not a bench of the catalog;
//   - for a product whose built catalog holds images of a manual (ticket #111,
//     scripts/lib/check-manual.mjs): dist/<slug>/manual/ is not exactly the images the site serves of
//     it (src/lib/manual.mjs, manualImages), each a WebP, none its original as is (no folder without
//     one);
//   - (scripts/lib/check-manual.mjs) a file of dist/ is the original of an image of a manual the
//     engine delivered, byte for byte;
//   - (ticket #119, scripts/lib/check-manual.mjs) a text file of dist/ holds ZURP-NOT-PUBLISHED, the
//     marker of the simulator's manual files the site reports (outside the vocabulary) or does not
//     walk (a sub-folder): one of them was published;
//   - for EVERY product (ticket #10, scripts/lib/check-page.mjs): its page is not what the built
//     catalog says — the cartouche (status, revision, class), the licence stamps (`data-licence`),
//     the install block with the sheet's command (none without one), the measurement slip of its
//     first measurement (factor or value, the rules only with a comparison, who wins, the
//     conditions), the « Measurements » section (one row per measurement: protocol link, reference,
//     value, gap and who wins; the conditions; the stamp MEASURED — for measurements the sheet
//     declares test data, no MEASURED anywhere, the notice « ILLUSTRATIVE DATA — NOT A MEASUREMENT »
//     once, in the slip, and the SPECIMEN stamp in the section, ticket #19 then #29), the « File
//     status » section (its entries, their states), each present exactly when its datum is; the
//     section titles numbered in order, each in its block's band;
//     a filing tab per section present; and not exactly one repository link, « Full file ↗ »
//     (content/site.yml) in a new tab, last on the row of the filing tabs;
//     a page holding a field in several languages (ticket #134: the tagline, the category, the three
//     data) lacks a language the catalog writes it in, or fails one of these rules as the reader of
//     one of its languages sees it (scripts/lib/check-languages.mjs) — the slip's rules below too;
//   - (ticket #117, scripts/lib/check-style.mjs) a rule of the site's CSS (dist/_astro/*.css, the
//     <style> and style="" of the pages) tilts anything but the home page's poster, its tape and its
//     label, and the « MEASURED » and « SPECIMEN » stamps of a product page (tickets #10, #29), or moves anything under the pointer (:hover) (the footer's signature left both lists
//     with the sticker, ticket #6); a link of a page opens a new tab without ↗, or shows ↗ without opening one. The
//     benches (*_bench.html) are the product repositories' pages, served as they are: not read;
//   - (ticket #14, scripts/lib/check-style.mjs) on a product page with an install command, the CSS
//     it is served with lets the command's block scroll, or does not wrap a command longer than it;
//   - (scripts/lib/check-shell.mjs) a page of the site (index.html, <slug>/index.html) has not the
//     shell of the « Bureau chaleureux » mock-up: its header — on the brown ground, the zUrp Embedded
//     plate linking to `/` (alt text the site's name), the title and the motto's lines of
//     content/site.yml `shell.header`, then its bands, and nothing else said: the framed full header
//     on the home page, the plate in its <h1>, followed by the inert compact bar that fades in; the
//     square, sticky compact bar on a product page —; at its foot the bands reversed, then the framed
//     brown footer with the filing line (« <Product> · » first on a product page) linking to the
//     GitHub organisation, and the owner (`shell.footer`); or a page still shows the retired « ZE »
//     badge or its title; or the CSS the page is served with does not lay the page on the paper tile
//     and the shell on the rusty tile, frame and round the full header and the footer, wear the full
//     header's title, colour and size the bands, stick or fix the compact bar; or it fades or filters
//     a ground of the shell, or rounds a corner of the shell but the frame's;
//   - (src/lib/shell-textures.mjs) a texture of the matter (the shell's, the blocks', the pieces of the
//     measurement slip of ticket #29) is not served at texture/<id>.webp, at the size of its source in
//     src/assets/matiere/, with an alpha channel exactly when its source has a pixel that is not
//     opaque; or the CSS names a texture it does not serve; or a repeatable tile served there (papier-creme, brun-rouille,
//     papier-carte; ticket #28, scripts/lib/check-texture.mjs) shows its seam — the gap of the
//     neighbouring columns (rows) at its edge more than twice their gap inside it — or lost its grain —
//     the gap inside it under 70 % of its source's;
//   - (scripts/lib/check-block.mjs, ticket #28) a block of a page (the home page's catalog) is not the
//     paper card capped by its band: its band not first, its title (an <h2>) not in its band, the
//     block not named by it; the home page's blocks not titled `site.home.catalogTitle`; or the CSS
//     does not draw the band with its asset (bandeau, its centre filled, its middle repeated across),
//     the card on the paper under its tile with its 1.5 px brown edge and 10 px corners, the title
//     cream, the reference manila; or, on the home page, the spread of the ink is not the human's
//     dosage (0 0 <r> currentColor: the block's title 0.5 px, a tile's name 0.45 px, a shelf's title
//     and the reference 0.25 px, the pitch and the taglines none, the full header's title its
//     drop-shadow of 0.8 px), or the pitch is not vermilion (scripts/lib/check-home.mjs); or, on a
//     product page, the spread of the ink is not the same dosage on its parts (ticket #29,
//     PRODUCT_INK: the bands' titles 0.5 px, the name, the slip's figure, the stamp's word 0.45 px,
//     the labels, licences and references 0.25 px, the body and the values none);
//   - (scripts/lib/check-slip.mjs, ticket #29) the measurement slip of a product page is not in its
//     wrap, without its perforated strip (hidden from a screen reader) left of its sheet, its title
//     not first on its sheet; or the CSS does not lay the strip's three pieces on the manila, the
//     perforation repeated `round` down (never cut), the sheet on its paper piece, the title on its
//     piece stretched, the bars on their pieces, the shadow sheet on the paper edged --brown-light;
//   - (scripts/lib/check-home.mjs) the home page's title is not the zUrp Embedded plate: not exactly
//     one visible <h1>, before <main>, holding the one image marked data-home-plate inside a link to
//     `/`, its alt text the site's name (content/site.yml `name`), every file of it a WebP re-encoded
//     from src/assets/brand/zurp-embedded-plaque.png, shown 440 to 760 px wide on a wide screen.
//   - the social cards: the og:image of a page is not a file of dist/; the home page's is not the
//     site's card (brand/site-card.jpg, the plate on the cream, src/lib/brand-images.ts), or a product
//     page's is (a product page keeps its poster's card — its own social card without a poster);
//     dist/ serves the retired « Low-Tech & DIY » panel (brand/low-tech-diy.webp) or a page names it;
//   - an image the home page or a product page shows (the `src` or a `srcset` candidate of an <img>
//     or a <source> of the site) is not a file of dist/; a product without a poster (`posterPath`
//     null) has a file at brand/posters/<slug>.webp.
//   - (scripts/lib/check-charte.mjs, the charte rév. C § 10, COL-01 and TYPO-01 read without a browser)
//     the CSS a page is served with does not declare the 12 tokens on :root at their values, or gives
//     one another value; the site's CSS (dist/_astro/*.css, the <style> and style="" of the pages) has
//     a dark theme (a @media on prefers-color-scheme: dark, a color-scheme or a <meta name=
//     "color-scheme"> naming dark, light-dark()), a literal colour neither one of the 12 nor an
//     exception of its list at the exception's own selectors, a colour token outside the 12, a family outside the charte's three, a
//     width but 125 % or 112–118 %, a weight outside its family's range; a page's font request does
//     not load Archivo up to the width 125 at 800–900, IBM Plex Sans and Mono at 400–600.
//   - (scripts/lib/check-a11y.mjs, the charte rév. C § 10, A11Y-01 and A11Y-02 read without a browser,
//     ticket #24) the CSS a page is served with does not draw the light grounds' focus ring orange
//     edged with ink, or another focus rule than the brown grounds' redraws a ring, or a brown
//     ground's ring is not a solid ring of 2 px at least 3:1 on the lightest pixel of the rusty tile
//     as dist/ serves it (ticket #28); on a product page,
//     a rule clips a filing tab (or cuts their row); the « MEASURED » or « SPECIMEN » stamp's text, its
//     opacity and mixes resolved, is under 4.5:1 on its ground; a table has no header cell, or the
//     « File status » table has no name of its own; the text of a pill of the file status is under
//     4.5:1 on one of its grounds (the rusty tile at its lightest pixel, ticket #29).

import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { loadBuiltCatalog } from '../zurp-o-matic/catalog/built.mjs';
import { readConfig } from '../zurp-o-matic/config.mjs';
import { artifactFile } from '../zurp-o-matic/catalog/loader.mjs';
import { withInterpretation } from '../src/lib/interpretation.mjs';
import { manualImages } from '../src/lib/manual.mjs';
import { installArtifactProblems, installDistProblems } from './lib/check-install.mjs';
import { manualDirProblems, manualOriginalProblems, unpublishedProblems, UNPUBLISHED_MARKER } from './lib/check-manual.mjs';
import { productPageProblems, repoLinkProblems } from './lib/check-page.mjs';
import { inlineStyles, installCommandStyleProblems, newTabProblems, styleProblems } from './lib/check-style.mjs';
import { SHELL_TEXTURES as SHELL_TEXTURE_URLS, shellPageProblems, shellStyleProblems } from './lib/check-shell.mjs';
import { homePlateProblems, pitchProblems } from './lib/check-home.mjs';
import { BLOCK_TEXTURES, PRODUCT_INK, PRODUCT_NO_INK, blockPageProblems, blockStyleProblems, inkProblems } from './lib/check-block.mjs';
import { SLIP_PIECES, slipPageProblems, slipStyleProblems } from './lib/check-slip.mjs';
import { problemsInEachLanguage } from './lib/check-languages.mjs';
import { lightestPixel, tileMeasure, tileProblems } from './lib/check-texture.mjs';
import { colourProblems, darkSchemePageProblems, darkThemeProblems, fontProblems, fontRequestProblems, tokenProblems } from './lib/check-charte.mjs';
import { brownRingProblems, fileTabClipProblems, focusRingProblems, pillContrastProblems, stampContrastProblems, tableProblems } from './lib/check-a11y.mjs';
import { LICENSE_KINDS, catalogContent, fill, licenseContent, siteContent } from '../src/lib/content.mjs';
import { productPageTexts } from '../src/lib/sheet-page.mjs';
import { licenseBadgePath } from '../src/lib/license-badge.mjs';
import { statusBadgePath } from '../src/lib/status-badge.mjs';
import { SIGNATURE_PATH } from '../src/lib/signature-image.mjs';
import { PLACEHOLDER_IDS, placeholderPath } from '../src/lib/placeholder-posters.mjs';
import { SHELL_TEXTURES, texturePath, textureSource } from '../src/lib/shell-textures.mjs';

const MAX_IMAGE_BYTES = 600 * 1024; // 614 400

/** Each URL of an image `html` shows: the `src` and every candidate of the `srcset` of each <img> and <source>. */
function imageUrlsOf(html) {
  const urls = [];
  for (const [, attrs] of html.matchAll(/<(?:img|source)\b([^>]*)>/gi)) {
    const src = attrs.match(/\ssrc="([^"]*)"/i)?.[1];
    if (src) urls.push(src);
    const srcset = attrs.match(/\ssrcset="([^"]*)"/i)?.[1];
    if (srcset) urls.push(...srcset.split(',').map((c) => c.trim().split(/\s+/)[0]).filter(Boolean));
  }
  return urls;
}
const IMAGE_EXT = /\.(webp|jpe?g|png|avif|gif|svg|ico)$/i;
const HOME_PAGE = 'index.html';
// The site's social card: the home page's, and the default of any page (src/lib/brand-images.ts, SITE_CARD_PATH).
const SITE_CARD = 'brand/site-card.jpg';
// The retired « Low-Tech & DIY » panel (its third-party character may not be shown): never served again.
const RETIRED_PANEL = 'brand/low-tech-diy.webp';
// Stable URLs that do not depend on the catalog. Mirror of src/lib/brand-images.ts and src/lib/site-icons.ts.
const FIXED_URLS = [
  'brand/avatar.png',
  // The footer block of the product READMEs (content/readme-kit/product-footer.md, ticket #115).
  'brand/zurp-plate.webp',
  SIGNATURE_PATH,
  // The provisional posters a product repository copies until it has its own (content/readme-kit/guide.md, § 2).
  ...PLACEHOLDER_IDS.map(placeholderPath),
  'favicon.ico',
  'favicon-16.png',
  'favicon-32.png',
  'icon-192.png',
  'apple-touch-icon.png',
];
// Stable URLs per product: its poster's only when it has one (the engine publishes a product without
// one: `posterPath` null, zurp-o-matic/catalog/read.mjs — the README kit cites none for it).
const productUrls = (p) => [
  ...(p.posterPath === null ? [] : [`brand/posters/${p.slug}.webp`]),
  `brand/social/${p.slug}.jpg`,
  statusBadgePath(p.slug),
  ...LICENSE_KINDS.map((kind) => licenseBadgePath(p.slug, kind)),
];

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(process.argv[2] ?? join(repoRoot, 'dist'));

if (!existsSync(distDir) || !statSync(distDir).isDirectory()) {
  console.error(`FAIL: ${distDir} does not exist — run the build first.`);
  process.exit(1);
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else if (entry.isFile()) out.push(p);
  }
  return out;
}

const files = walk(distDir).map((abs) => ({ abs, rel: relative(distDir, abs).split(sep).join('/') }));
const errors = [];

// --- 1. Image weight ceiling ---------------------------------------------------------------------
const images = files.filter((f) => IMAGE_EXT.test(f.rel)).map((f) => ({ ...f, size: statSync(f.abs).size }));
for (const img of images) {
  if (img.size > MAX_IMAGE_BYTES) errors.push(`image too heavy: dist/${img.rel} is ${img.size} bytes > ${MAX_IMAGE_BYTES} bytes (600 KB)`);
}
console.log(`Images in dist/: ${images.length} (ceiling ${MAX_IMAGE_BYTES} bytes)`);

// --- 2. One page per product of the built catalog, plus the home page ------------------------------
// What the pages read: each product with the site's interpretation (src/data/catalog.ts does the same).
const built = await loadBuiltCatalog();
const catalog = { ...built, products: built.products.map((p) => withInterpretation(p, (sha256) => readFileSync(artifactFile(repoRoot, sha256)))) };
const slugs = catalog.products.map((p) => p.slug);
if (slugs.length === 0) errors.push('the built catalog holds no product');
console.log(`Catalog source of the build: ${catalog.read} — ${slugs.length} product(s): ${slugs.join(', ')}`);

const expected = new Set([HOME_PAGE, ...slugs.map((s) => `${s}/index.html`)]);
const found = new Set(files.map((f) => f.rel).filter((rel) => rel.endsWith('index.html')));
for (const page of expected) if (!found.has(page)) errors.push(`missing page: dist/${page}`);
for (const page of found) if (!expected.has(page)) errors.push(`unexpected page (no product of the catalog): dist/${page}`);
console.log(`Pages: ${found.size} found, ${expected.size} expected`);

// --- 3. Files at the stable URLs the READMEs consume ----------------------------------------------
const stable = [...FIXED_URLS, ...catalog.products.flatMap(productUrls)];
for (const path of stable) {
  const abs = join(distDir, path);
  if (!existsSync(abs) || !statSync(abs).isFile()) errors.push(`missing file at a stable README URL: dist/${path}`);
}
// A product without a poster has no poster URL: nothing served in its name.
const posterless = catalog.products.filter((p) => p.posterPath === null).map((p) => p.slug);
for (const slug of posterless) if (existsSync(join(distDir, `brand/posters/${slug}.webp`))) errors.push(`dist/brand/posters/${slug}.webp is served: ${slug} has no poster`);
console.log(`Stable README URLs: ${stable.length} expected; without a poster, none served: ${posterless.join(', ') || 'no product'}`);

// --- 4. What each product publishes to install: its ESP folder, its bench, no stray bench ----------
// The guard of the engine's install tool (zurp-o-matic/install/check-dist.mjs).
errors.push(...installArtifactProblems(readConfig(repoRoot).artifacts).map((p) => `zurp-o-matic.yml: ${p}`));
errors.push(...installDistProblems(distDir, catalog.products));
const withEsp = catalog.products.filter((p) => p.install?.esp).map((p) => p.slug);
const withBench = catalog.products.filter((p) => p.install?.bench).map((p) => p.slug);
console.log(`Install: ESP Web Tools manifest: ${withEsp.join(', ') || 'none'}; bench: ${withBench.join(', ') || 'none'}`);

// --- 5. The manual of each product: its images, nothing of a manual file the site does not publish ---
for (const p of catalog.products) errors.push(...manualDirProblems(distDir, p), ...manualOriginalProblems(files, p));
const unpublished = unpublishedProblems(files);
errors.push(...unpublished);
console.log(`Manual files not published: ${unpublished.length ? `${unpublished.length} file(s) of dist/` : 'no file of dist/'} hold ${UNPUBLISHED_MARKER}`);
console.log(`Manual images: ${catalog.products.reduce((n, p) => n + manualImages(p).length, 0)} in dist/<slug>/manual/`);

// --- 6. Each product page as the catalog says: its sheet's data, its licences, its repository link --
const productTexts = productPageTexts(siteContent(repoRoot));
const pageOptions = { texts: productTexts, statuses: catalogContent(repoRoot).statuses, licences: licenseContent(repoRoot) };
for (const p of catalog.products) {
  const page = join(distDir, p.slug, 'index.html');
  if (!existsSync(page)) continue;
  const html = readFileSync(page, 'utf8');
  errors.push(...productPageProblems(html, p, pageOptions));
  errors.push(...repoLinkProblems(html, p, { texts: productTexts }));
}
const count = (f) => catalog.products.filter(f).length;
console.log(
  `Product pages: ${catalog.products.length} checked — measurements on ${count((p) => p.measurements)} (test data on ${count((p) => p.measurements?.illustrative)}), ` +
    `file status on ${count((p) => p.fileStatus)}, install command on ${count((p) => p.installCommand)}; the repository link on each`,
);

// --- 7. The styles: straight but for the chosen exceptions, still under the pointer, ↗ for a new tab --
const sheets = files.filter((f) => f.rel.startsWith('_astro/') && f.rel.endsWith('.css'));
for (const f of sheets) errors.push(...styleProblems(readFileSync(f.abs, 'utf8'), `dist/${f.rel}`));
const pages = files.filter((f) => expected.has(f.rel));
const sheetsCss = sheets.map((f) => readFileSync(f.abs, 'utf8')).join('\n');
const installing = new Set(catalog.products.filter((p) => p.installCommand).map((p) => `${p.slug}/index.html`));
for (const f of pages) {
  const html = readFileSync(f.abs, 'utf8');
  errors.push(...styleProblems(inlineStyles(html), `dist/${f.rel} (inline)`));
  errors.push(...newTabProblems(html, `dist/${f.rel}`, productTexts.newTabArrow));
  if (installing.has(f.rel)) errors.push(...installCommandStyleProblems(`${sheetsCss}\n${inlineStyles(html)}`, `dist/${f.rel}`));
}
console.log(`Styles: ${sheets.length} stylesheet(s) and ${pages.length} page(s) read; the install command wraps on ${installing.size} page(s)`);

// --- 8. The shell of every page: the header and the footer of the template, their colours, no rounded corner --
const site = siteContent(repoRoot);
const nameOf = new Map(catalog.products.map((p) => [`${p.slug}/index.html`, p.name]));
for (const f of pages) {
  const html = readFileSync(f.abs, 'utf8');
  const product = nameOf.get(f.rel);
  const lead = product === undefined ? site.shell.footer.home : fill(site.shell.footer.product, { product });
  errors.push(
    ...shellPageProblems(html, `dist/${f.rel}`, {
      home: f.rel === HOME_PAGE,
      name: site.name,
      title: site.shell.header.title,
      motto: site.shell.header.motto,
      homeLabel: site.header.homeLabel,
      filed: `${lead} ${site.shell.footer.orgLink}`,
      orgLink: site.shell.footer.orgLink,
      orgUrl: site.org.url,
      owner: site.shell.footer.owner,
    }),
  );
  errors.push(...shellStyleProblems(`${sheetsCss}\n${inlineStyles(html)}`, `dist/${f.rel}`));
}
// The textures the shell's CSS names: each served, at its source's size, its transparency kept.
const { default: sharp } = await import('sharp');
const served = new Set(SHELL_TEXTURES.map(({ id }) => `/${texturePath(id)}`));
for (const url of [...Object.values(SHELL_TEXTURE_URLS), ...Object.values(BLOCK_TEXTURES), ...Object.values(SLIP_PIECES)]) if (!served.has(url)) errors.push(`the CSS names the texture ${url}, which src/lib/shell-textures.mjs does not serve`);
/** The raw pixels of an image file: { data, width, height, channels }. */
const pixels = async (file) => {
  const { data, info } = await sharp(file).raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
};
const measured = [];
let brownGround = null;
for (const { id, tile } of SHELL_TEXTURES) {
  const abs = join(distDir, texturePath(id));
  if (!existsSync(abs)) {
    errors.push(`missing texture of the matter: dist/${texturePath(id)}`);
    continue;
  }
  const [source, out, stats] = await Promise.all([sharp(join(repoRoot, textureSource(id))).metadata(), sharp(abs).metadata(), sharp(join(repoRoot, textureSource(id))).stats()]);
  if (out.format !== 'webp') errors.push(`dist/${texturePath(id)} is ${out.format}, expected webp`);
  if (out.width !== source.width || out.height !== source.height) errors.push(`dist/${texturePath(id)} is ${out.width} × ${out.height}, expected ${source.width} × ${source.height}, the size of ${textureSource(id)}`);
  // Its transparency: an alpha channel exactly when its source has a pixel that is not opaque.
  const transparent = source.hasAlpha && !stats.isOpaque;
  if (out.hasAlpha !== transparent) errors.push(`dist/${texturePath(id)} ${out.hasAlpha ? 'has' : 'has no'} alpha channel, ${textureSource(id)} ${transparent ? 'has transparent pixels' : 'is opaque'}`);
  // A repeatable tile: its seam and its grain, served against its source (ticket #28).
  if (tile) {
    const [got, want] = await Promise.all([pixels(abs), pixels(join(repoRoot, textureSource(id)))]);
    const [m, src] = [tileMeasure(got), tileMeasure(want)];
    errors.push(...tileProblems(m, src, `dist/${texturePath(id)}`));
    measured.push(`${id} R ${m.columns.ratio.toFixed(2)}/${m.rows.ratio.toFixed(2)}, G ${m.grain.toFixed(2)} (source ${src.grain.toFixed(2)})`);
    if (id === 'brun-rouille') brownGround = lightestPixel(got);
  }
}
console.log(`Shell: header and footer checked on ${pages.length} page(s); ${SHELL_TEXTURES.length} texture(s) served; the tiles: ${measured.join('; ')}`);

// --- 8b. The blocks: the paper card capped by its band; on the home page, the spread of the ink, the pitch --
for (const f of pages) {
  const html = readFileSync(f.abs, 'utf8');
  const home = f.rel === HOME_PAGE;
  const css = `${sheetsCss}\n${inlineStyles(html)}`;
  errors.push(...blockPageProblems(html, `dist/${f.rel}`, home ? { titles: [site.home.catalogTitle] } : {}));
  if (/\bdata-block="block"/.test(html)) errors.push(...blockStyleProblems(css, `dist/${f.rel}`));
  if (home) {
    errors.push(...inkProblems(css, `dist/${f.rel}`, { title: true }));
    errors.push(...pitchProblems(css, `dist/${f.rel}`));
  } else errors.push(...inkProblems(css, `dist/${f.rel}`, { ink: PRODUCT_INK, none: PRODUCT_NO_INK }));
}
console.log(`Blocks: checked on ${pages.length} page(s); the ink at the human's dosage on every page, the home page's pitch`);

// --- 8c. The measurement slip of a product page: its perforated strip, its sheet, its pieces ----------
let slipped = 0;
for (const f of pages) {
  const html = readFileSync(f.abs, 'utf8');
  if (!/\bdata-slip\b/.test(html)) continue;
  slipped++;
  // A slip per language of the page (ticket #134): its structure checked as each reader sees it.
  errors.push(...problemsInEachLanguage(html, (page) => slipPageProblems(page, `dist/${f.rel}`)));
  errors.push(...slipStyleProblems(`${sheetsCss}\n${inlineStyles(html)}`, `dist/${f.rel}`));
}
console.log(`Measurement slip: its strip, its sheet and its pieces on ${slipped} page(s)`);

// --- 9. The top of the home page: the plate, its visible title -----------------------------------
if (found.has(HOME_PAGE)) errors.push(...homePlateProblems(readFileSync(join(distDir, HOME_PAGE), 'utf8'), `dist/${HOME_PAGE}`, { name: site.name }));
console.log('Home page: its title, the plate, checked');

// --- 10. The charte rév. C, § 10, read without a browser: COL-01 (palette), TYPO-01 (fonts) -------
const charte = (css, where) => [...colourProblems(css, where), ...darkThemeProblems(css, where), ...fontProblems(css, where)];
for (const f of sheets) errors.push(...charte(readFileSync(f.abs, 'utf8'), `dist/${f.rel}`));
for (const f of pages) {
  const html = readFileSync(f.abs, 'utf8');
  errors.push(...charte(inlineStyles(html), `dist/${f.rel} (inline)`));
  errors.push(...tokenProblems(`${sheetsCss}\n${inlineStyles(html)}`, `dist/${f.rel}`));
  errors.push(...darkSchemePageProblems(html, `dist/${f.rel}`));
  errors.push(...fontRequestProblems(html, `dist/${f.rel}`));
}
console.log(`Charte: the 12 tokens, no dark theme, no colour outside the palette and its exceptions, the three families, their widths and weights, the font request — ${sheets.length} stylesheet(s), ${pages.length} page(s)`);

// --- 10b. The charte rév. C, § 10, read without a browser: A11Y-01 and A11Y-02 (the linbench audit) --
let stamped = 0;
let specimens = 0;
let pilled = 0;
for (const f of pages) {
  const html = readFileSync(f.abs, 'utf8');
  const css = `${sheetsCss}\n${inlineStyles(html)}`;
  errors.push(...focusRingProblems(css, `dist/${f.rel}`));
  if (brownGround) errors.push(...brownRingProblems(css, { r: brownGround[0], g: brownGround[1], b: brownGround[2] }, `dist/${f.rel}`));
  if (f.rel === HOME_PAGE) continue;
  errors.push(...fileTabClipProblems(css, `dist/${f.rel}`));
  errors.push(...stampContrastProblems(html, css, `dist/${f.rel}`));
  errors.push(...tableProblems(html, `dist/${f.rel}`));
  if (/\bdata-stamp\b/.test(html)) stamped++;
  if (/\bdata-specimen\b/.test(html)) specimens++;
  if (/\bdata-file-status\b/.test(html)) {
    pilled++;
    if (brownGround) errors.push(...pillContrastProblems(css, { r: brownGround[0], g: brownGround[1], b: brownGround[2] }, `dist/${f.rel}`));
  }
}
if (!brownGround) errors.push('the rusty tile (dist/texture/brun-rouille.webp) was not read: the rings on the brown cannot be measured');
console.log(`Accessibility: the focus ring orange edged with ink on ${pages.length} page(s), the rings on the brown at ${brownGround ? `#${brownGround.map((c) => c.toString(16).padStart(2, '0')).join('')}` : '?'} (the rusty tile's lightest pixel); the filing tabs never clipped, every table with its header cells, the « File status » table named, on ${pages.length - 1} product page(s); the « MEASURED » stamp at 4.5:1 on ${stamped}, the « SPECIMEN » stamp on ${specimens}; the pills of the file status at 4.5:1 on ${pilled}`);

// --- 11. The social cards: each page's in dist/, the plate's on the home page; no panel anywhere ----
// And every image a page shows — each `src` and each candidate of a `srcset` of an <img> or a
// <source> of the site — a file of dist/: a product without a poster shows none, never a broken one.
const siteUrl = new URL(`/${SITE_CARD}`, 'https://x.invalid');
const siteHost = new URL(readConfig(repoRoot).site).host;
let shown = 0;
for (const f of pages) {
  const html = readFileSync(f.abs, 'utf8');
  for (const url of imageUrlsOf(html)) {
    const at = new URL(url, siteUrl);
    if (at.protocol === 'data:' || (at.host !== siteUrl.host && at.host !== siteHost)) continue;
    shown++;
    const path = decodeURIComponent(at.pathname).replace(/^\/+/, '');
    if (!existsSync(join(distDir, path)) || !statSync(join(distDir, path)).isFile()) errors.push(`dist/${f.rel}: its image ${url} is not a file of dist/`);
  }
  const og = html.match(/<meta\s+property="og:image"\s+content="([^"]*)"/i)?.[1];
  if (!og) {
    errors.push(`dist/${f.rel}: no og:image`);
    continue;
  }
  const path = decodeURIComponent(new URL(og, siteUrl).pathname).replace(/^\/+/, '');
  if (!existsSync(join(distDir, path))) errors.push(`dist/${f.rel}: its og:image ${og} is not a file of dist/`);
  if (f.rel === HOME_PAGE && path !== SITE_CARD) errors.push(`dist/${f.rel}: its og:image is ${og}, expected the site's card /${SITE_CARD} (the plate on the cream)`);
  if (f.rel !== HOME_PAGE && path === SITE_CARD) errors.push(`dist/${f.rel}: its og:image is the site's card, expected its product's poster card`);
}
if (!existsSync(join(distDir, SITE_CARD))) errors.push(`missing file: dist/${SITE_CARD}, the site's social card`);
if (existsSync(join(distDir, RETIRED_PANEL))) errors.push(`dist/${RETIRED_PANEL} is served: the « Low-Tech & DIY » panel is retired`);
const naming = files.filter((f) => /\.(html|css|js|json|xml|txt|webmanifest)$/i.test(f.rel) && readFileSync(f.abs, 'utf8').includes('low-tech-diy'));
for (const f of naming) errors.push(`dist/${f.rel} names the retired « Low-Tech & DIY » panel (low-tech-diy)`);
console.log(`Social cards: ${pages.length} page(s), the plate's card on the home page; the retired panel neither served nor named; ${shown} image(s) of the site shown by the pages, each a file of dist/`);

// --- Verdict ---------------------------------------------------------------------------------------
if (errors.length) {
  console.error(`\nFAIL: ${errors.length} problem(s)`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('\nOK: every image ≤ 600 KB, one page per product + home page, every stable README URL in place, every ESP manifest and its files in place, every bench in place, every manual image in place, every product page as the catalog says, every repository link on its row, every style straight and still but for the chosen exceptions, every page in its shell, the plate as the home page\'s title, the charte\'s palette and fonts, every social card in place.');
