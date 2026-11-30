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
//   - THE manual/ FOLDER (dist/<slug>/manual/): exactly the images of the catalog, each at the size
//     it gives, byte for byte (SHA-256); no folder without one;
//   - NOTHING UNPUBLISHED: no text file of dist/ holds the marker of the simulator's manual files
//     the site must not publish.
// The weight of every image of dist/ (600 KB) is checked by scripts/check-dist.mjs, on every image.
// The product's repository link, checked here since ticket #117, is checked with the page
// (scripts/lib/check-page.mjs, repoLinkProblems).

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { manualImagePath } from '../../src/lib/manual.mjs';

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

/**
 * The problems of dist/<slug>/manual/ for `product`: exactly the images of its manual, byte for byte
 * (size, SHA-256); no folder when it has none.
 * @param {string} distDir
 * @param {{ slug: string, manual?: null | { images: Array<{ name: string, size: number, sha256: string }> } }} product
 * @returns {string[]}
 */
export function manualDirProblems(distDir, product) {
  const dir = join(distDir, product.slug, 'manual');
  const where = `dist/${product.slug}/manual/`;
  const images = product.manual?.images ?? [];
  if (!images.length) return existsSync(dir) ? [`${where} exists, the catalog holds no image of a manual for ${product.slug}`] : [];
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
    if (bytes.length !== image.size) problems.push(`dist/${rel} is ${bytes.length} bytes, the catalog gives ${image.size}`);
    else if (createHash('sha256').update(bytes).digest('hex') !== image.sha256) problems.push(`dist/${rel} is not the image of the catalog byte for byte`);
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
