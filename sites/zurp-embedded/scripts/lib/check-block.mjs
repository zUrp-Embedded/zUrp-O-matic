// What a block of the site must be in dist/: the paper card capped by the brown wavy band of the
// « Bureau chaleureux » mock-up (v11, the human's, 2026-11-30), src/components/v2/Block.astro — and
// what the home page lays in its catalog's block: the spread of the ink on the texts of the matter.
//
// Pure checks, called by scripts/check-dist.mjs on every page of the site and tested by
// test/block.test.mjs. Each returns the list of its problems, empty when the build keeps the rules.
// No import but scripts/lib/check-style.mjs, check-shell.mjs and check-charte.mjs (none with a
// dependency): the tests run without the site's dependencies.
//
// THE PAGE (blockPageProblems), the blocks found by their `data-block` attributes: each block
// (data-block="block") opens on its band (data-block="band", its first element), which holds its
// title — exactly one data-block="title" in the block, an <h2> with text, inside the band —, then its
// body (data-block="body"); the block is named by its title (`aria-labelledby` its id). A page may
// name the titles its blocks must have, in order (the home page: `site.home.catalogTitle`).
// THE STYLES (blockStyleProblems), on the CSS a page with a block is served with, a value read on
// the rules naming exactly its selector (scope aside), outside any at-rule, the last one winning:
//   - THE BAND (`.block-band::before`): the human's asset BLOCK_TEXTURES.band as its border-image,
//     its centre filled (`fill` in its slice), its middle repeated — `round`, `repeat` or `space`
//     across, never stretched: the wave keeps its shape, its corners are drawn at their size;
//   - THE CARD (`.block::before`): the paper (`--paper`) under the tile BLOCK_TEXTURES.card, a
//     1.5 px solid brown edge (`--brown`); the block (`.block`) rounded 10 px;
//   - THE TITLE (`.block-title`): cream, its ink spread 0.5 px (a `0 0 0.5px currentColor` layer of
//     its text-shadow), its print offset kept; the reference (`.block-ref`): manila, spread 0.25 px.
// THE INK (inkProblems): the spread of the ink, `0 0 <r> currentColor` in a text-shadow, at the
// human's dosage (2026-11-30) — on each selector of INK its radius, and on each one of NO_INK (running
// text and values) none, under any media query; the full header's title keeps its 0.8 px, the
// first layer `drop-shadow(0 0 0.8px …)` of its filter (its letters are a clipped texture: a
// text-shadow would cover it). On a product page (ticket #29), the same dosage on its own parts:
// PRODUCT_INK and PRODUCT_NO_INK — the bands' titles and numbers 0.5 px (the slip's title too, as the
// mock-up inks it), the name, the slip's figure and the stamp's word 0.45 px, the labels, the slip's
// wordings, the licences and the references 0.25 px, the body and the values none.

import { cssRules, splitTop } from './check-style.mjs';
import { inner, tags, textOf } from './check-shell.mjs';
import { PALETTE } from './check-charte.mjs';

/** The textures of the blocks, as the CSS names them (src/lib/shell-textures.mjs). */
export const BLOCK_TEXTURES = {
  band: '/texture/bandeau.webp',
  card: '/texture/papier-carte.webp',
};

/** The card's radius and edge. */
export const CARD = { radius: '10px', edge: '1.5px' };

/** The spread of the ink, by selector, in px: a `0 0 <r> currentColor` layer of its text-shadow. */
export const INK = {
  '.block-title': 0.5,
  '.block-ref': 0.25,
  '.shelf-title': 0.25,
  '.tile-name': 0.45,
};

/** Running text and values: no spread of the ink. */
export const NO_INK = ['.pitch', '.tile-tagline'];

/**
 * The spread of the ink on a product page (src/pages/[slug]/index.astro, Block.astro,
 * MeasurementSlip.astro, MeasurementsSection.astro), by selector, in px.
 */
export const PRODUCT_INK = {
  // The bands' titles (and their numbers); the slip's title.
  '.block-title': 0.5,
  '.block-n': 0.5,
  '.slip-title': 0.5,
  // The name, the slip's figure, the stamp's word (MEASURED or SPECIMEN).
  '.product-name': 0.45,
  '.slip-figure': 0.45,
  '.stamp-title': 0.45,
  // The labels, the slip's wordings, the licences, the references.
  '.cartouche-label': 0.25,
  '.install-label': 0.25,
  '.licence': 0.25,
  '.slip-line': 0.25,
  '.rule-label': 0.25,
  '.field-label': 0.25,
  '.valid': 0.25,
  '.block-ref': 0.25,
};

/** The body and the values of a product page: no spread of the ink. */
export const PRODUCT_NO_INK = ['.tagline', '.cartouche-value', '.field-value', '.rule-value', '.conditions', '.entry-text', '.num', '.stamp-line', '.illustrative'];

/** The full header's title: its spread, the first drop-shadow of its filter. */
export const TITLE_SPREAD = { selector: '.shell-full .shell-title', radius: 0.8 };

/** A selector as the sources write it: Astro's scope dropped, `::before` with two colons, spaces normalised. */
const bare = (selector) =>
  selector
    .replace(/\[data-astro-cid-[\w-]+\]/g, '')
    .replace(/:where\(\.astro-[\w-]+\)/g, '')
    .replace(/(?<!:):(before|after)\b/g, '::$1')
    .replace(/\s+/g, ' ')
    .trim();

/** The declarations of the rules naming exactly `selector`, outside any at-rule, in the CSS's order. */
const declarationsOf = (rules, selector) => rules.filter((r) => r.at.length === 0 && r.selectors.some((s) => bare(s) === selector)).flatMap((r) => r.declarations);

/** The last value of one of `properties` in `declarations`, or null. */
const last = (declarations, properties) => declarations.filter((d) => properties.includes(d.property)).pop()?.value ?? null;

/** A colour value's hex, a token's variable resolved; null when it is neither. */
function hexOf(value) {
  const t = value.trim().toLowerCase();
  const variable = t.match(/^var\(\s*--([\w-]+)\s*\)$/);
  if (variable) return PALETTE[variable[1]] ?? null;
  return /^#[0-9a-f]{6}$/.test(t) ? t : null;
}

/** A length in px, or null. */
function px(token) {
  const m = token.trim().match(/^([-+]?(?:\d+\.?\d*|\.\d+))(px)?$/i);
  if (!m || (!m[2] && parseFloat(m[1]) !== 0)) return null;
  return parseFloat(m[1]);
}

/**
 * The radius of the spread layer of a text-shadow — `0 0 <r> currentColor`, in any order, or `0 0 <r>`
 * without a colour (a shadow's colour is currentColor by default: the minifier drops it) —, or null.
 */
export function spreadOf(textShadow) {
  if (!textShadow || /^none$/i.test(textShadow.trim())) return null;
  for (const layer of splitTop(textShadow, ',')) {
    const tokens = splitTop(layer, ' ');
    const lengths = tokens.map(px).filter((n) => n !== null);
    const colours = tokens.filter((t) => px(t) === null);
    if (lengths.length === 3 && lengths[0] === 0 && lengths[1] === 0 && (colours.length === 0 || (colours.length === 1 && /^currentcolor$/i.test(colours[0])))) return lengths[2];
  }
  return null;
}

/** The radius of the first drop-shadow of a filter if it is not offset — `drop-shadow(0 0 <r> …)` —, or null. */
function dropSpreadOf(filter) {
  const m = filter?.match(/drop-shadow\(([^()]*(?:\([^()]*\)[^()]*)*)\)/i);
  if (!m) return null;
  const lengths = splitTop(m[1], ' ').map(px).filter((n) => n !== null);
  return lengths.length >= 3 && lengths[0] === 0 && lengths[1] === 0 ? lengths[2] : null;
}

/**
 * The problems of the blocks of one page.
 * @param {string} html the page
 * @param {string} where the page, for the messages
 * @param {{ titles?: string[] }} [want] the titles the page's blocks must have, in order
 * @returns {string[]}
 */
export function blockPageProblems(html, where, { titles } = {}) {
  const problems = [];
  const all = tags(html);
  const blocks = all.filter((t) => t.attrs['data-block'] === 'block');
  const found = [];
  for (const [n, block] of blocks.entries()) {
    const what = `${where}: block ${n + 1}`;
    const { html: blockHtml } = inner(html, block);
    const inBlock = tags(blockHtml);
    const of = (value) => inBlock.filter((t) => t.attrs['data-block'] === value);
    const [bands, heads, bodies] = [of('band'), of('title'), of('body')];
    if (bands.length !== 1) problems.push(`${what}: ${bands.length} band(s) [data-block="band"], expected 1`);
    else if (inBlock[0] !== bands[0]) problems.push(`${what}: its band is not its first element: the band caps the block`);
    if (heads.length !== 1) problems.push(`${what}: ${heads.length} title(s) [data-block="title"], expected 1`);
    if (bodies.length !== 1) problems.push(`${what}: ${bodies.length} body(ies) [data-block="body"], expected 1`);
    if (heads.length !== 1) continue;
    const [head] = heads;
    const text = textOf(inner(blockHtml, head).html);
    found.push(text);
    if (head.tag !== 'h2') problems.push(`${what}: its title is a <${head.tag}>, expected an <h2>`);
    if (!text) problems.push(`${what}: its title is empty`);
    if (bands.length === 1) {
      const band = bands[0];
      const close = inner(blockHtml, band).close;
      if (!(band.at < head.at && head.at < close)) problems.push(`${what}: its title ${JSON.stringify(text)} is not in its band: the band carries the block's title`);
    }
    if (!head.attrs.id || block.attrs['aria-labelledby'] !== head.attrs.id) problems.push(`${what}: it is not named by its title (aria-labelledby ${JSON.stringify(block.attrs['aria-labelledby'] ?? null)}, its title's id ${JSON.stringify(head.attrs.id ?? null)})`);
  }
  if (titles && JSON.stringify(found) !== JSON.stringify(titles)) problems.push(`${where}: its blocks are titled ${JSON.stringify(found)}, expected ${JSON.stringify(titles)}`);
  return problems;
}

/**
 * The problems of the CSS a page with a block is served with.
 * @param {string} css every stylesheet of the page, concatenated
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function blockStyleProblems(css, where) {
  const problems = [];
  const rules = cssRules(css);

  // The band: the asset, its centre filled, its middle repeated across.
  const band = declarationsOf(rules, '.block-band::before');
  const image = band.filter((d) => /^border-image(-source)?$/.test(d.property));
  const source = image.pop()?.value ?? null;
  if (!source || !source.includes(BLOCK_TEXTURES.band)) problems.push(`${where}: the band of a block (\`.block-band::before\` border-image) is ${JSON.stringify(source)}, expected the band's asset ${BLOCK_TEXTURES.band}`);
  const shorthand = last(band, ['border-image']);
  const slice = last(band, ['border-image-slice']) ?? shorthand;
  if (!slice || !/\bfill\b/i.test(slice)) problems.push(`${where}: the band of a block (\`.block-band::before\` border-image-slice) is ${JSON.stringify(slice)}, expected its centre filled (fill)`);
  const repeat = last(band, ['border-image-repeat']) ?? shorthand;
  const across = repeat?.match(/\b(stretch|repeat|round|space)\b/i)?.[1]?.toLowerCase();
  if (!across || across === 'stretch') problems.push(`${where}: the band of a block (\`.block-band::before\` border-image-repeat) is ${JSON.stringify(repeat)}, expected its middle repeated across (round): stretched, the wave loses its shape`);

  // The card: the paper under its tile, its brown edge, its rounded corners.
  const card = declarationsOf(rules, '.block::before');
  const ground = card.filter((d) => /^background(-color|-image)?$/.test(d.property));
  const colour = ground.filter((d) => d.property !== 'background-image').map((d) => splitTop(d.value, ' ').map(hexOf).find(Boolean) ?? null).pop() ?? null;
  const tile = ground.filter((d) => d.property !== 'background-color').pop()?.value ?? null;
  if (colour !== PALETTE.paper) problems.push(`${where}: the card of a block (\`.block::before\` background-color) is ${JSON.stringify(colour)}, expected the paper ${PALETTE.paper}`);
  if (!tile || !tile.includes(BLOCK_TEXTURES.card)) problems.push(`${where}: the card of a block (\`.block::before\` background-image) is ${JSON.stringify(tile)}, expected its texture ${BLOCK_TEXTURES.card}`);
  const edge = {};
  for (const d of card) {
    if (d.property === 'border') for (const t of splitTop(d.value, ' ')) edge[px(t) !== null ? 'width' : /^(none|hidden|solid|dashed|dotted|double|groove|ridge|inset|outset)$/i.test(t) ? 'style' : 'color'] = t;
    else if (d.property === 'border-width') edge.width = d.value;
    else if (d.property === 'border-style') edge.style = d.value;
    else if (d.property === 'border-color') edge.color = d.value;
  }
  if (edge.width !== CARD.edge || edge.style !== 'solid' || hexOf(edge.color ?? '') !== PALETTE.brown) {
    problems.push(`${where}: the card of a block (\`.block::before\` border) is ${JSON.stringify([edge.width, edge.style, edge.color].filter(Boolean).join(' ') || null)}, expected its edge, ${CARD.edge} solid brown (var(--brown))`);
  }
  const radius = last(declarationsOf(rules, '.block'), ['border-radius']);
  if (radius !== CARD.radius) problems.push(`${where}: the corners of a block (\`.block\` border-radius) are ${JSON.stringify(radius)}, expected ${CARD.radius}`);

  // The title in cream, the reference in manila.
  for (const [selector, token] of [
    ['.block-title', 'cream'],
    ['.block-ref', 'manila'],
  ]) {
    const got = last(declarationsOf(rules, selector), ['color']);
    if (hexOf(got ?? '') !== PALETTE[token]) problems.push(`${where}: \`${selector}\` is ${JSON.stringify(got)}, expected ${token} (var(--${token}))`);
  }
  return problems;
}

/**
 * The problems of the spread of the ink in the CSS a page is served with (THE INK, above).
 * @param {string} css every stylesheet of the page, concatenated
 * @param {string} where the page, for the messages
 * @param {{ ink?: Record<string, number>, none?: string[], title?: boolean }} [scope] the selectors
 *   to read (INK, NO_INK) and whether the full header's title is on the page
 * @returns {string[]}
 */
export function inkProblems(css, where, { ink = INK, none = NO_INK, title = false } = {}) {
  const problems = [];
  const rules = cssRules(css);
  for (const [selector, radius] of Object.entries(ink)) {
    const shadow = last(declarationsOf(rules, selector), ['text-shadow']);
    const got = spreadOf(shadow);
    if (got === null || Math.abs(got - radius) > 1e-6) problems.push(`${where}: \`${selector}\` spreads its ink ${got === null ? 'not at all' : `${got}px`} (text-shadow ${JSON.stringify(shadow)}), expected a layer 0 0 ${radius}px currentColor`);
  }
  for (const selector of none) {
    const cls = selector.slice(1);
    for (const r of rules) {
      for (const s of r.selectors) {
        const subject = bare(s).split(/\s*[\s>+~]\s*/).filter(Boolean).pop() ?? '';
        if (!new RegExp(`\\.${cls}(?![-\\w])`).test(subject)) continue;
        const shadow = last(r.declarations, ['text-shadow']);
        if (spreadOf(shadow) !== null) problems.push(`${where}: \`${bare(s)}\` spreads the ink of running text (text-shadow ${shadow}): running text and values have none`);
      }
    }
  }
  if (title) {
    const filter = last(declarationsOf(rules, TITLE_SPREAD.selector), ['filter']);
    const got = dropSpreadOf(filter);
    if (got === null || Math.abs(got - TITLE_SPREAD.radius) > 1e-6) problems.push(`${where}: the full header's title (\`${TITLE_SPREAD.selector}\` filter ${JSON.stringify(filter)}) spreads its ink ${got === null ? 'not at all' : `${got}px`}, expected a first layer drop-shadow(0 0 ${TITLE_SPREAD.radius}px …)`);
  }
  return problems;
}
