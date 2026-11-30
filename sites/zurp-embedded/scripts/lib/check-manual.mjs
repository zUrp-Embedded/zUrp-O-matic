// SOURCE: zurp-astronomics-site — what a product's page and its manual/ folder must be in dist/ after the build: the manual's tabs as the catalog says, the Install block in the Setup tab, the images in place; nothing of a manual without one
// AUTHOR: engineer
// DATE: 2026-10-20
// STATUS: active — ticket #111
// REVISED: 2026-10-21 (ticket #117) — the product's GitHub link (repoLinkProblems), on every product
//   page: on the row of the manual's tabs, beside the tab list and never in it; without a manual, the
//   same row with the link alone, under the pitch. The guard of a page without a manual is unchanged:
//   the link is no tab, its row no [data-manual]
// REVISED: 2026-10-21 (ticket #119) — the Setup tab is MANUAL_INSTALL_TAB (src/lib/content.mjs), the
//   tabs and their titles those of the vocabulary of content/site.yml, the tab that replaces « About »
//   the one it marks `replacesAbout` (`texts.aboutTab`); unpublishedProblems: no file of dist/ holds
//   the marker of the simulator's manual files that must not be published
//
// Pure checks, called by scripts/check-dist.mjs on every product of the built catalog and tested by
// test/manual.test.mjs. Each returns the list of its problems, empty when dist/ is as the catalog
// says (src/lib/manual.mjs). The product page no longer shows the manual (ticket #10: the « Bureau of
// Measures » page has no tabs of a manual); the catalog still reads it and the site still serves its
// images, checked here:
//   - THE manual/ FOLDER (dist/<slug>/manual/): exactly the images the site serves of the manual
//     (manualImages: those the files it shows show, that the engine delivered), each a WebP — the
//     site's re-encoding, never the original the engine delivered, byte for byte; no folder without
//     one;
//   - NO ORIGINAL: no file of dist/ is the original of an image the engine delivered, byte for byte
//     (manualOriginalProblems) — Astro copies the original of an imported image unless it goes
//     through its pipeline (src/pages/[slug]/manual/[file].ts says why);
//   - NOTHING UNPUBLISHED: no text file of dist/ holds the marker of the simulator's manual files
//     the site must not publish.
// The weight of every image of dist/ (600 KB) is checked by scripts/check-dist.mjs, on every image.
// The product's repository link, checked here since ticket #117, is checked with the page
// (scripts/lib/check-page.mjs, repoLinkProblems).

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { manualImagePath, manualImages } from '../../src/lib/manual.mjs';

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

/** Whether `bytes` are a WebP file: a RIFF container of the form WEBP. */
const isWebp = (bytes) => bytes.length >= 12 && bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP';

/**
 * The problems of dist/<slug>/manual/ for `product`: exactly the images the site serves of its
 * manual, each a WebP that is not its original byte for byte; no folder when there is none.
 * @param {string} distDir
 * @param {Parameters<typeof manualImages>[0] & { slug: string }} product
 * @returns {string[]}
 */
export function manualDirProblems(distDir, product) {
  const dir = join(distDir, product.slug, 'manual');
  const where = `dist/${product.slug}/manual/`;
  const images = manualImages(product);
  if (!images.length) return existsSync(dir) ? [`${where} exists, the catalog holds no image of a manual the site serves for ${product.slug}`] : [];
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [`${where} is missing, the catalog holds ${images.length} image(s) of its manual`];
  const expected = new Map(images.map((i) => [manualImagePath(product.slug, i), i]));
  const found = walk(dir).map((abs) => relative(distDir, abs).split(sep).join('/'));
  const problems = found.filter((rel) => !expected.has(rel)).map((rel) => `dist/${rel}: not an image of the manual of ${product.slug} in the catalog`);
  for (const [rel, image] of expected) {
    const file = join(distDir, rel);
    if (!existsSync(file)) {
      problems.push(`dist/${rel} is missing (${image.source})`);
      continue;
    }
    const bytes = readFileSync(file);
    if (createHash('sha256').update(bytes).digest('hex') === image.sha256) problems.push(`dist/${rel} is the original of ${image.source}, served as is: the site serves its re-encoding`);
    else if (!isWebp(bytes)) problems.push(`dist/${rel} is not a WebP image (${image.source})`);
  }
  return problems;
}

/**
 * The files of dist/ that are the original of an image of `product`'s manual, as the engine delivered
 * it (its size and its SHA-256): the site serves its re-encodings only.
 * @param {Array<{ rel: string, abs: string }>} files every file of dist/
 * @param {{ slug: string, manual?: null | { images: Array<{ source: string, size: number, sha256: string }> } }} product
 * @returns {string[]}
 */
export function manualOriginalProblems(files, product) {
  const problems = [];
  for (const image of product.manual?.images ?? []) {
    for (const f of files) {
      if (statSync(f.abs).size !== image.size) continue;
      if (createHash('sha256').update(readFileSync(f.abs)).digest('hex') === image.sha256) {
        problems.push(`dist/${f.rel} is the original of ${image.source} (manual of ${product.slug}), served as is: the site serves its re-encodings only`);
      }
    }
  }
  return problems;
}

/**
 * The marker every file of the simulator's demo manuals that the site must NOT publish carries
 * (ticket #119: Basilisk's api.en.md, Overview.md, notes.en.md — outside the vocabulary — and
 * drafts/assembly.en.md — in a sub-folder; catalog-simulator/README.md). Never in a page of the
 * site: on a build of the organisation it is simply never there.
 */
export const UNPUBLISHED_MARKER = 'ZURP-NOT-PUBLISHED';
/** The text files of dist/ the marker is looked for in. */
const TEXT_EXT = /\.(html|js|mjs|css|json|md|txt|xml|svg)$/i;

/**
 * The files of dist/ that hold UNPUBLISHED_MARKER: a file of a manual the site reports, or does not
 * walk, published all the same.
 * @param {Array<{ rel: string, abs: string }>} files every file of dist/
 * @returns {string[]}
 */
export function unpublishedProblems(files) {
  return files
    .filter((f) => TEXT_EXT.test(f.rel) && readFileSync(f.abs, 'utf8').includes(UNPUBLISHED_MARKER))
    .map((f) => `dist/${f.rel} holds ${UNPUBLISHED_MARKER}: a file of a manual outside the vocabulary, or in a sub-folder of manual/, is published`);
}
