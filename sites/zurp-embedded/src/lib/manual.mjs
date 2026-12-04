// What the site makes of a product's manual: the file each tab shows, what it reports of the
// manual, the images it serves and their paths in dist/, the tabs and their titles of content/site.yml.
//
// The engine (zurp-o-matic/catalog/manual.mjs) reads the manual of a member and delivers it as
// written: every file `<name>.<lang>.md`, whatever its name, in every language it is written in, the
// images they show in their original bytes (beside the snapshot, zurp-o-matic/catalog/loader.mjs
// manualFile), and the problems it finds (a `.md` not named `<name>.<lang>.md`, an image absent or
// outside 9_Assets/: `manual-left-out`). Choosing the names that are tabs, the file a tab shows,
// judging its writing and serving its images are the site's: the rules below are zUrp Embedded's.
// Plain JavaScript, so that the route of the images (src/pages/[slug]/manual/[file].ts), the site's
// interpretation (src/lib/interpretation.mjs, for the problems below), the post-build guard
// (scripts/check-dist.mjs) and the tests share it.
//
// THE PAGE DOES NOT SHOW THE MANUAL (the « Bureau of Measures » template, ticket #10): the catalog
// still reads it, the site still serves its images at their route, and the rules of § 7 of the guide
// still hold for what a member writes.
//
// THE NAMES (the vocabulary of the tabs, content/site.yml `product.manual.tabs`): a file the engine
// delivers under a name that is no tab of the vocabulary (`api.en.md`, `notes.en.md`) is no file of
// the manual for the site: never published, nor its images, and reported by the site
// (`org-notice`), as § 7 of the guide promises (« signalé au build »).
//
// THE LANGUAGES (ticket #134): every file of a tab of the vocabulary is the site's, whatever its
// language — none is left out for it, nothing says a tab misses one: a page that shows a tab holds
// each of its languages, the reader sees one (the engine's mechanism, src/lib/languages.mjs), and
// the images of every file are served.
//
// THE NORM OF WRITING (§ 7 of the guide): no H1, the sections of a manual start at `##`. An H1 of a
// file the site shows — every file of a tab of the vocabulary — is reported by the site's interpretation (`org-notice`: nothing is left out),
// as markdown-it — the renderer of content/ — reads it. The engine examines no heading.
//
// THE TABS (manualTabs; the agency's, with the human's decision of 2026-10-20 on the Install block):
// one per name of the vocabulary the manual has a file of, each with every language of that name, in
// the order of the vocabulary; the Install block belongs to the Setup tab (MANUAL_INSTALL_TAB), which
// a product with something to install has even without a setup.*.md; no tab without a file. Their titles are the site's (content/site.yml,
// `product.manual.tabs[].title`), never the product's.
//
// THE IMAGES SERVED (manualImages): each image a file of a tab of the vocabulary shows, that
// the engine delivered, decoded and re-encoded as WebP under the 600 KB ceiling of
// scripts/check-dist.mjs (encodeManualImage: never wider than MANUAL_IMAGE_WIDTH, never enlarged,
// orientation applied — an original is never served as is). PATHS IN dist/:
// <slug>/manual/<id>.webp, <id> the start of the SHA-256 of the original: it changes as soon as the
// image does (Pages caches 10 minutes).

import MarkdownIt from 'markdown-it';
import sharp from 'sharp';
import { MANUAL_INSTALL_TAB, manualContentOf, manualTabIds } from './content.mjs';

/** The ceiling of scripts/check-dist.mjs (600 KB), with a margin: every image served stays under it. */
export const MANUAL_IMAGE_MAX_BYTES = 560 * 1024;
/** Widest image served: the manual's column is under 700 px, so twice that covers dense screens. */
export const MANUAL_IMAGE_WIDTH = 1600;
/** Re-encoding attempts, until one is under MANUAL_IMAGE_MAX_BYTES: [max width, WebP quality]. */
const ENCODINGS = [
  [MANUAL_IMAGE_WIDTH, 80],
  [MANUAL_IMAGE_WIDTH, 68],
  [1280, 64],
  [1024, 60],
  [800, 56],
  [640, 50],
];

/**
 * The files of the manual the site shows for tab `id`: every file of that name the engine delivered,
 * in its order, one per language, each with the id of its tab — none when it delivered none.
 * @param {null | undefined | { tabs: Array<{ id: string, files: Array<{ lang: string, file: string, markdown: string, images: Array<{ src: string, target: string | null }> }> }> }} manual
 * @param {string} id
 * @returns {Array<{ id: string, lang: string, file: string, markdown: string, images: Array<{ src: string, target: string | null }> }>}
 */
export function manualFilesShown(manual, id) {
  return (manual?.tabs.find((t) => t.id === id)?.files ?? []).map((f) => ({ id, ...f }));
}

/**
 * The tabs of a product's manual, in order: null without a file of a tab of the vocabulary. Each:
 * its id (its anchor), its files — one per language, each with its language and path (none for a
 * Setup tab that only carries the Install block) —, and whether the Install block is in it.
 * @param {{ manual?: Parameters<typeof manualFilesShown>[0], install?: unknown }} product
 * @param {readonly string[]} [order] the ids of the vocabulary (default: content/site.yml's)
 * @returns {null | Array<{ id: string, files: Array<{ lang: string, file: string }>, install: boolean }>}
 */
export function manualTabs(product, order) {
  const shown = (order ?? manualTabIds()).map((id) => ({ id, files: manualFilesShown(product.manual, id).map(({ lang, file }) => ({ lang, file })) }));
  if (!shown.some((t) => t.files.length)) return null;
  return shown.flatMap(({ id, files }) => {
    const install = id === MANUAL_INSTALL_TAB && Boolean(product.install);
    if (!files.length && !install) return [];
    return [{ id, files, install }];
  });
}

const markdown = new MarkdownIt({ html: false, linkify: false, typographer: false });

/**
 * What the site reports of a product's manual (the rules above), as problems of its interpretation
 * (zurp-o-matic/catalog/interpretation.mjs), in the order of the manual: a file whose name is no tab
 * of the vocabulary (`org-notice`: never published), an H1 of a file of a tab of the vocabulary
 * (`org-notice`, one per heading). A file is never reported for its language.
 * @param {{ origin: string, manual?: Parameters<typeof manualFilesShown>[0] }} product
 * @param {readonly string[]} [order] the ids of the vocabulary (default: content/site.yml's)
 * @returns {Array<{ kind: 'org-notice', release: null, file: string, field: null, message: string }>}
 */
export function manualProblems(product, order) {
  const tabIds = order ?? manualTabIds();
  const problems = [];
  for (const tab of product.manual?.tabs ?? []) {
    if (!tabIds.includes(tab.id)) {
      for (const f of tab.files) {
        problems.push({ kind: 'org-notice', release: null, file: f.file, field: null, message: `${product.origin}, ${f.file}: ${JSON.stringify(tab.id)} is no tab of the manual (${tabIds.join(', ')}) — not published` });
      }
      continue;
    }
    for (const f of tab.files) {
      const tokens = markdown.parse(f.markdown, {});
      tokens.forEach((t, i) => {
        if (t.type !== 'heading_open' || t.tag !== 'h1') return;
        problems.push({ kind: 'org-notice', release: null, file: f.file, field: null, message: `${product.origin}, ${f.file}: a level-1 heading (# ${tokens[i + 1].content}) — the sections of a manual start at ##` });
      });
    }
  }
  return problems;
}

/** The published name of an image of a manual: it changes as soon as its original does. */
export const manualImageName = (sha256) => `${sha256.slice(0, 16)}.webp`;

/**
 * The images of a product's manual the site serves, in the order the engine delivered them: each
 * image a file of a tab of the vocabulary shows — in any language — that the engine delivered — its published
 * `name`, its path in the repository (`source`), the file and SHA-256 of its original beside the
 * snapshot (`file`, `sha256`).
 * @param {{ manual?: null | { tabs: Array<{ id: string, files: Array<{ lang: string, images: Array<{ target: string | null }> }> }>, images: Array<{ source: string, file: string, sha256: string }> } }} product
 * @param {readonly string[]} [order] the ids of the vocabulary (default: content/site.yml's)
 * @returns {Array<{ name: string, source: string, file: string, sha256: string }>}
 */
export function manualImages(product, order) {
  const manual = product.manual;
  if (!manual) return [];
  const shown = new Set((order ?? manualTabIds()).flatMap((id) => manualFilesShown(manual, id).flatMap((f) => f.images.map((i) => i.target))));
  return manual.images.filter((i) => shown.has(i.source)).map((i) => ({ name: manualImageName(i.sha256), source: i.source, file: i.file, sha256: i.sha256 }));
}

/** The published path of an image of a manual, relative to the site root. */
export const manualImagePath = (slug, image) => `${slug}/manual/${image.name}`;

/** Its URL path on the site. */
export const manualImageUrlPath = (slug, image) => `/${manualImagePath(slug, image)}`;

/**
 * An image of a manual, as the site serves it: decoded and re-encoded as WebP under
 * MANUAL_IMAGE_MAX_BYTES (orientation applied, never enlarged). The engine delivered it decodable;
 * one that stays over the ceiling even at the smallest encoding fails the build, naming it.
 * @param {Buffer} source its original bytes
 * @param {string} where the image, for the message
 * @returns {Promise<Buffer>}
 */
export async function encodeManualImage(source, where) {
  for (const [width, quality] of ENCODINGS) {
    const data = await sharp(source).rotate().resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();
    if (data.length <= MANUAL_IMAGE_MAX_BYTES) return data;
  }
  throw new Error(`manual: ${where} stays over ${MANUAL_IMAGE_MAX_BYTES} bytes even re-encoded at ${ENCODINGS.at(-1)[0]} px`);
}

/**
 * The texts of the tabs, from content/site.yml `product.manual`: `label` (the tab list's name for
 * screen readers, `{{product}}` the product's name), `tabs`, each tab's title by its id, and
 * `aboutTab`, the id of the tab that replaces « About » (null: none). Fails
 * with the key named when the vocabulary is malformed (src/lib/content.mjs, manualContentOf).
 * @param {unknown} site content/site.yml, parsed
 * @returns {{ label: string, tabs: Record<string, string>, aboutTab: string | null }}
 */
export function manualTexts(site) {
  const { label, tabs, aboutTab } = manualContentOf(site);
  return { label, tabs: Object.fromEntries(tabs.map((t) => [t.id, t.title])), aboutTab };
}
