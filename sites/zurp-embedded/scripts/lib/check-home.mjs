// What the top of the home page of dist/ must be: the zUrp Embedded plate as its visible title.
//
// Pure check, called by scripts/check-dist.mjs on dist/index.html and tested by test/home.test.mjs.
// It returns the list of its problems, empty when the page keeps its plate. No import but
// scripts/lib/check-shell.mjs, check-style.mjs and check-charte.mjs (none with a dependency): the
// tests run without the site's dependencies.
//
// THE RULE (charte rév. C, § 2 and § 5): the page has exactly one <h1>, visible (not the
// `z2-sr-only` class, no `hidden`, no `aria-hidden`), before the page's <main> (the pitch and the
// shelves stay under it) — the shell's full header holds it (src/components/v2/SiteHeader.astro;
// its order, plate, motto, bands, is scripts/lib/check-shell.mjs's). In it, exactly one image, the
// one marked `data-home-plate`, inside a link to `/`; its alt text is the site's name
// (content/site.yml `name`); every file of it — its `src` and each `srcset` candidate — is a WebP
// re-encoded by Astro from the plate, the source file named HOME_PLATE
// (src/assets/brand/zurp-embedded-plaque.png): Astro names its variants
// `/_astro/<source name>.<hash>.webp`, and WebP keeps the plate's transparency. Its `sizes` gives it,
// on a wide screen (the last length of the list), a width between PLATE_WIDTH.min and .max px.

import { textOf } from './check-shell.mjs';
import { cssRules } from './check-style.mjs';
import { PALETTE } from './check-charte.mjs';

/** The name of the plate's source file, without its extension (src/assets/brand/). */
export const HOME_PLATE = 'zurp-embedded-plaque';

/** The plate's width on a wide screen, px: the bounds of the brief (charte: the home page, 760 at most). */
export const PLATE_WIDTH = { min: 440, max: 760 };

function attributesOf(text) {
  const out = {};
  for (const [, name, , dq, sq, bare] of text.matchAll(/([^\s=/>]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    out[name.toLowerCase()] = textOf(dq ?? sq ?? bare ?? '');
  }
  return out;
}

/** The file name a URL of the page points to: its last path segment. */
const fileOf = (url) => url.split(/[?#]/)[0].split('/').pop();

/** The last entry of a `sizes` list (the one no media condition limits), commas inside () kept. */
function defaultSize(sizes) {
  let depth = 0;
  let start = 0;
  for (let i = 0; i < sizes.length; i++) {
    if (sizes[i] === '(') depth++;
    else if (sizes[i] === ')') depth--;
    else if (sizes[i] === ',' && depth === 0) start = i + 1;
  }
  return sizes.slice(start).trim();
}

/**
 * The problems of the top of the home page.
 * @param {string} html the home page (dist/index.html)
 * @param {string} where the page, for the messages
 * @param {{ name: string, plate?: string }} want the site's name (content/site.yml `name`) and the
 *   plate's source file name without its extension (HOME_PLATE by default)
 * @returns {string[]}
 */
export function homePlateProblems(html, where, { name, plate = HOME_PLATE }) {
  const problems = [];
  const h1s = [...html.matchAll(/<h1\b([^>]*)>([\s\S]*?)<\/h1\s*>/gi)];
  if (h1s.length !== 1) return [`${where}: ${h1s.length} <h1>, expected exactly one, the plate`];
  const [h1] = h1s;
  const attrs = attributesOf(h1[1]);
  if (/(^|\s)z2-sr-only(\s|$)/.test(attrs.class ?? '')) problems.push(`${where}: the <h1> is hidden (class z2-sr-only)`);
  if ('hidden' in attrs) problems.push(`${where}: the <h1> is hidden (hidden attribute)`);
  if (attrs['aria-hidden'] === 'true') problems.push(`${where}: the <h1> is hidden from screen readers (aria-hidden)`);
  const main = html.search(/<main\b/i);
  if (main !== -1 && main < h1.index) problems.push(`${where}: the <h1> comes after <main>, expected at the top of the page`);

  const imgs = [...h1[2].matchAll(/<img\b([^>]*)>/gi)].map((m) => ({ at: m.index, attrs: attributesOf(m[1]) }));
  const marked = imgs.filter((i) => 'data-home-plate' in i.attrs);
  if (imgs.length !== 1 || marked.length !== 1) {
    problems.push(`${where}: the <h1> holds ${imgs.length} image(s), ${marked.length} marked data-home-plate; expected exactly one, the plate`);
    return problems;
  }
  const [{ at, attrs: img }] = marked;
  const link = [...h1[2].matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi)].find((m) => m.index < at && at < m.index + m[0].length);
  if (!link) problems.push(`${where}: the plate is not a link, expected a link to "/"`);
  else if (attributesOf(link[1]).href !== '/') problems.push(`${where}: the plate links to "${attributesOf(link[1]).href ?? ''}", expected "/"`);
  if (img.alt !== name) problems.push(`${where}: the plate's alt text is "${img.alt ?? ''}", expected the site's name "${name}"`);
  const urls = [img.src ?? '', ...(img.srcset ?? '').split(',').map((c) => c.trim().split(/\s+/)[0]).filter(Boolean)];
  for (const url of urls) {
    const file = fileOf(url);
    if (!file.startsWith(`${plate}.`) || !file.endsWith('.webp')) {
      problems.push(`${where}: the plate's image "${url}" is not a WebP re-encoded from ${plate} (expected ${plate}.<hash>.webp)`);
    }
  }
  const wide = defaultSize(img.sizes ?? '');
  const px = /^(\d+(?:\.\d+)?)px$/.exec(wide)?.[1];
  if (px === undefined || Number(px) < PLATE_WIDTH.min || Number(px) > PLATE_WIDTH.max) {
    problems.push(`${where}: the plate is shown ${JSON.stringify(wide)} wide on a wide screen (its sizes), expected ${PLATE_WIDTH.min} to ${PLATE_WIDTH.max} px`);
  }
  return problems;
}

/** The pitch's colour: vermilion (the human's, 2026-11-30; the mock-up had it orange). */
export const PITCH_COLOUR = 'vermilion';

/**
 * The problems of the pitch's style (THE PITCH, src/pages/index.astro): the colour of every rule whose
 * subject is the pitch (`.pitch`, its scope aside), under any media query or state, is vermilion
 * (`var(--vermilion)`, or its value); and one rule outside any at-rule gives it.
 * @param {string} css the stylesheets the home page is served with, and its own styles
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function pitchProblems(css, where) {
  const problems = [];
  const want = PALETTE[PITCH_COLOUR];
  let set = false;
  for (const { selectors, declarations, at } of cssRules(css)) {
    for (const s of selectors) {
      const subject = s.replace(/\[data-astro-cid-[\w-]+\]/g, '').trim().split(/\s*[\s>+~]\s*/).pop() ?? '';
      if (!/^\.pitch(?![-\w])/.test(subject)) continue;
      for (const d of declarations.filter((x) => x.property === 'color')) {
        const v = d.value.trim().toLowerCase();
        const got = v.match(/^var\(\s*--([\w-]+)\s*\)$/) ? PALETTE[v.slice(4, -1).trim().slice(2)] : v;
        if (got !== want) problems.push(`${where}: the pitch (\`${s.replace(/\[data-astro-cid-[\w-]+\]/g, '')}\`${at.length ? ` ${at.join(' ')}` : ''}) is ${d.value}, expected vermilion (var(--${PITCH_COLOUR}), ${want})`);
        else if (!at.length && subject === '.pitch') set = true;
      }
    }
  }
  if (!set) problems.push(`${where}: no rule gives the pitch (\`.pitch\`) its colour, expected vermilion (var(--${PITCH_COLOUR}))`);
  return problems;
}
