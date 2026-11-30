// What the measurement slip of a product page must be in dist/: the slip of the mock-up « Bureau
// chaleureux » v11 (the human's, 2026-11-30; ticket #29), src/components/v2/MeasurementSlip.astro,
// recomposed from the pieces the human cut in the perforated panel (src/assets/matiere/fiche/, served
// at /texture/<id>.webp by src/lib/shell-textures.mjs).
//
// Pure checks, called by scripts/check-dist.mjs on every product page with a slip and tested by
// test/slip.test.mjs. Each returns the list of its problems, empty when the build keeps the rules. No
// import but scripts/lib/check-style.mjs, check-shell.mjs and check-charte.mjs (none with a
// dependency): the tests run without the site's dependencies.
//
// THE PAGE (slipPageProblems): the slip ([data-slip]) holds its perforated strip ([data-slip-strip],
// hidden from a screen reader: it says nothing) before its sheet ([data-slip-sheet]), which opens on
// its title ([data-slip-title], with text); the slip lies in its wrap ([data-slip-wrap]), which draws
// the shadow sheet.
// THE STYLES (slipStyleProblems), on the CSS a page with a slip is served with, a value read on the
// rules naming exactly its selector (scope aside), outside any at-rule, the cascade's last winning
// (a `background` shorthand resets the longhands before it):
//   - THE PERFORATED STRIP: `.holes` lays the top piece and the bottom piece (SLIP_PIECES.top,
//     .bottom) on the manila (`--manila`); `.holes::before` lays the perforation (SLIP_PIECES.step)
//     repeated `round` down the strip — a whole number of perforations, scaled to fit, never one
//     cut —, and never repeated across. A strip without one of its three pieces fails, and so does a
//     perforation repeated otherwise down (`repeat`, `space`, `no-repeat`: cut, spaced, or alone);
//   - THE SHEET: `.sheet` lies on its piece (SLIP_PIECES.paper), the paper (`--paper`) under it;
//   - THE TITLE: `.slip-title` lies on its piece (SLIP_PIECES.title) stretched to its box
//     (`background-size: 100% 100%`);
//   - THE BARS: `.fill-reference` on the brown bar (SLIP_PIECES.barReference), `.fill-product` on the
//     orange one (SLIP_PIECES.barProduct), each stretched to its width;
//   - THE SHADOW SHEET: `.slip-wrap::before` on the paper's piece, edged with `--brown-light`.

import { cssRules, splitTop } from './check-style.mjs';
import { PALETTE } from './check-charte.mjs';

/** The pieces of the slip, as the CSS names them (src/lib/shell-textures.mjs). */
export const SLIP_PIECES = {
  top: '/texture/fiche-perfo-haut.webp',
  step: '/texture/fiche-perfo-pas.webp',
  bottom: '/texture/fiche-perfo-bas.webp',
  title: '/texture/fiche-titre.webp',
  paper: '/texture/fiche-papier.webp',
  barReference: '/texture/fiche-barre-brune.webp',
  barProduct: '/texture/fiche-barre-orange.webp',
};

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

/** A colour value's hex, a token's variable resolved; null when it is neither. */
function hexOf(value) {
  const t = value.trim().toLowerCase();
  const variable = t.match(/^var\(\s*--([\w-]+)\s*\)$/);
  if (variable) return PALETTE[variable[1]] ?? null;
  return /^#[0-9a-f]{6}$/.test(t) ? t : null;
}

const REPEATS = /^(repeat|no-repeat|round|space|repeat-x|repeat-y)$/i;

/** The repeat of a layer's keywords as [across, down]. */
function repeatOf(tokens) {
  const words = tokens.filter((t) => REPEATS.test(t)).map((t) => t.toLowerCase());
  if (!words.length) return ['repeat', 'repeat'];
  if (words[0] === 'repeat-x') return ['repeat', 'no-repeat'];
  if (words[0] === 'repeat-y') return ['no-repeat', 'repeat'];
  return [words[0], words[1] ?? words[0]];
}

const SIZE = /^(auto|cover|contain|[-+]?(\d+\.?\d*|\.\d+)(%|px|em|rem|vw|vh|vmin|vmax)?)$/i;

/**
 * The background of a rule's declarations, the cascade applied: its layers, each { image, repeat:
 * [across, down], size }, and its colour. A `background` shorthand sets every longhand; a longhand
 * after it replaces its own list; a list shorter than the layers repeats (CSS Backgrounds 3, § 2.2).
 */
export function backgroundOf(declarations) {
  let images = [];
  let repeats = [['repeat', 'repeat']];
  let sizes = ['auto'];
  let colour = null;
  for (const { property, value } of declarations) {
    if (property === 'background') {
      images = [];
      repeats = [];
      sizes = [];
      colour = null;
      for (const layer of splitTop(value, ',')) {
        const [main, size] = splitTop(layer, '/');
        const tokens = [...splitTop(main, ' '), ...splitTop(size ?? '', ' ')];
        images.push(tokens.find((t) => /^(url|[\w-]*gradient)\(/i.test(t)) ?? null);
        repeats.push(repeatOf(tokens));
        const sized = splitTop(size ?? '', ' ').filter((t) => SIZE.test(t)).slice(0, 2);
        sizes.push(sized.length ? sized.join(' ') : 'auto');
        const c = tokens.map(hexOf).find(Boolean);
        if (c) colour = c;
      }
    } else if (property === 'background-image') images = splitTop(value, ',').map((v) => (/^none$/i.test(v) ? null : v));
    else if (property === 'background-repeat') repeats = splitTop(value, ',').map((v) => repeatOf(splitTop(v, ' ')));
    else if (property === 'background-size') sizes = splitTop(value, ',').map((v) => splitTop(v, ' ').join(' '));
    else if (property === 'background-color') colour = hexOf(value);
  }
  const layers = images.map((image, i) => ({ image, repeat: repeats[i % repeats.length], size: sizes[i % sizes.length] }));
  return { layers, colour };
}

/** The layer of `bg` whose image is `url`, or null. */
const layerOf = (bg, url) => bg.layers.find((l) => l.image && l.image.includes(url)) ?? null;

/** Whether a background-size stretches its piece to the box: `100% 100%`. */
const stretched = (size) => splitTop(size ?? '', ' ').join(' ') === '100% 100%';

/**
 * The problems of the slip's pieces in the CSS a page with a slip is served with (THE STYLES, above).
 * @param {string} css every stylesheet of the page, concatenated
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function slipStyleProblems(css, where) {
  const problems = [];
  const rules = cssRules(css);
  const bg = (selector) => backgroundOf(declarationsOf(rules, selector));

  // The perforated strip: its top and its bottom on the manila; the perforation repeated round down.
  const strip = bg('.holes');
  for (const [name, url] of [['top', SLIP_PIECES.top], ['bottom', SLIP_PIECES.bottom]]) {
    if (!layerOf(strip, url)) problems.push(`${where}: the perforated strip (\`.holes\`) has no ${name} piece ${url}: a strip is its three pieces`);
  }
  if (strip.colour !== PALETTE.manila) problems.push(`${where}: the perforated strip (\`.holes\`) lies on ${JSON.stringify(strip.colour)}, expected the manila ${PALETTE.manila}`);
  const step = layerOf(bg('.holes::before'), SLIP_PIECES.step);
  if (!step) problems.push(`${where}: the perforated strip (\`.holes::before\`) has no perforation ${SLIP_PIECES.step}: a strip is its three pieces`);
  else {
    const [across, down] = step.repeat;
    if (down !== 'round') problems.push(`${where}: the perforation (\`.holes::before\`) is repeated down \`${down}\`, expected \`round\`: a whole number of perforations, never one cut`);
    if (across !== 'no-repeat') problems.push(`${where}: the perforation (\`.holes::before\`) is repeated across \`${across}\`, expected \`no-repeat\`: one column of perforations`);
  }

  // The sheet, on its paper.
  const sheet = bg('.sheet');
  if (!layerOf(sheet, SLIP_PIECES.paper)) problems.push(`${where}: the slip's sheet (\`.sheet\`) has no piece ${SLIP_PIECES.paper}`);
  if (sheet.colour !== PALETTE.paper) problems.push(`${where}: the slip's sheet (\`.sheet\`) lies on ${JSON.stringify(sheet.colour)}, expected the paper ${PALETTE.paper} under its piece`);

  // The title, on its piece stretched.
  const title = layerOf(bg('.slip-title'), SLIP_PIECES.title);
  if (!title) problems.push(`${where}: the slip's title (\`.slip-title\`) has no piece ${SLIP_PIECES.title}`);
  else if (!stretched(title.size)) problems.push(`${where}: the slip's title piece (\`.slip-title\`) is sized ${JSON.stringify(title.size)}, expected stretched to the title, 100% 100%`);

  // The bars.
  for (const [selector, url] of [['.fill-reference', SLIP_PIECES.barReference], ['.fill-product', SLIP_PIECES.barProduct]]) {
    const own = backgroundOf([...declarationsOf(rules, '.fill'), ...declarationsOf(rules, selector)]);
    const bar = layerOf(own, url);
    if (!bar) problems.push(`${where}: the bar \`${selector}\` has no piece ${url}`);
    else if (!stretched(bar.size)) problems.push(`${where}: the bar \`${selector}\` is sized ${JSON.stringify(bar.size)}, expected stretched to its width, 100% 100%`);
  }

  // The shadow sheet: the paper's piece, the --brown-light edge.
  const shadow = declarationsOf(rules, '.slip-wrap::before');
  if (!layerOf(backgroundOf(shadow), SLIP_PIECES.paper)) problems.push(`${where}: the shadow sheet (\`.slip-wrap::before\`) has no piece ${SLIP_PIECES.paper}`);
  const edge = shadow.filter((d) => d.property === 'border' || d.property === 'border-color').pop()?.value ?? '';
  if (!splitTop(edge, ' ').some((t) => hexOf(t) === PALETTE['brown-light'])) problems.push(`${where}: the shadow sheet (\`.slip-wrap::before\`) is edged ${JSON.stringify(edge || null)}, expected --brown-light`);
  return problems;
}

/** The opening tags of `html`: each { tag, attrs, at }. */
function openings(html) {
  return [...html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)].map((m) => ({
    tag: m[1].toLowerCase(),
    attrs: Object.fromEntries([...m[2].matchAll(/([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].map((a) => [a[1].toLowerCase(), a[2] ?? a[3] ?? a[4] ?? ''])),
    at: m.index,
  }));
}

/**
 * The problems of the slip of a page (THE PAGE, above). A page without a slip has none.
 * @param {string} html the page
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function slipPageProblems(html, where) {
  const problems = [];
  const tags = openings(html);
  const slips = tags.filter((t) => 'data-slip' in t.attrs);
  if (!slips.length) return problems;
  const of = (name) => tags.filter((t) => name in t.attrs);
  const [wraps, strips, sheets, titles] = [of('data-slip-wrap'), of('data-slip-strip'), of('data-slip-sheet'), of('data-slip-title')];
  if (wraps.length !== 1 || !(wraps[0].at < slips[0].at)) problems.push(`${where}: the slip is not in its wrap [data-slip-wrap] (${wraps.length} wrap(s)): the wrap draws the shadow sheet`);
  if (strips.length !== 1) problems.push(`${where}: ${strips.length} perforated strip(s) [data-slip-strip], expected 1`);
  else if (strips[0].attrs['aria-hidden'] !== 'true') problems.push(`${where}: the perforated strip is not hidden from a screen reader (aria-hidden="true"): it says nothing`);
  if (sheets.length !== 1) problems.push(`${where}: ${sheets.length} sheet(s) [data-slip-sheet], expected 1`);
  if (strips.length === 1 && sheets.length === 1 && !(strips[0].at < sheets[0].at)) problems.push(`${where}: the perforated strip is not on the left of the sheet (before it)`);
  if (titles.length !== 1 || (sheets.length === 1 && !(sheets[0].at < titles[0].at))) problems.push(`${where}: the slip's title [data-slip-title] is not the first thing on its sheet (${titles.length} title(s))`);
  return problems;
}
