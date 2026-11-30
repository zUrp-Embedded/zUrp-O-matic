// What the shell of every page of dist/ must be: the header and the footer of the « Bureau
// chaleureux » mock-up (v11, the human's, 2026-11-30: the matter and the layout of the charte rév. C's
// board, the site's texts), the zUrp Embedded plate as the header's signature
// (src/components/v2/SiteHeader.astro and Footer.astro).
//
// Pure checks, called by scripts/check-dist.mjs on every page of the site (index.html and
// <slug>/index.html; the benches, *_bench.html, are the product repositories' pages, not the
// site's) and tested by test/shell.test.mjs. Each returns the list of its problems, empty when the
// page keeps its shell. No import but scripts/lib/check-style.mjs (itself without one): the tests run
// without the site's dependencies.
//
// THE PAGE (shellPageProblems) — found by the `data-shell` attributes, never by a class but the
// ground's, the frame's and the bands':
//   - THE HEADER: exactly one <header data-shell="header">, the first element of <body>. In it, in
//     this order, on its brown ground (one `shell-ground` element): the plate — one link to `/`
//     (data-shell="home") holding one image, its alt text the site's name (content/site.yml `name`) —,
//     the title (data-shell="title", `shell.header.title`), the motto (data-shell="motto", its lines
//     `shell.header.motto`, one data-shell="motto-line" each); then, after the ground, the bands
//     (data-shell="bands"), last. The header says nothing but its title and its motto: no « ZE »
//     badge, no other text (the plate says the name).
//       · on the HOME PAGE it is the full header: its ground framed (`shell-framed`: rounded, the worn
//         frame), the plate's link inside the page's <h1>, its bands HEADER_BANDS; right after the
//         header comes the compact bar, one element data-shell="bar" with the `shell-fade` class,
//         `inert` as the page is written (invisible until the page scrolls), holding the same plate
//         link — named `header.homeLabel` —, title, motto and bands, and saying nothing else;
//       · on a PRODUCT PAGE it is the compact bar itself (the `shell-stick` class): its plate link is
//         named `header.homeLabel`, it holds no <h1>, and there is no other bar;
//       · the compact bar, on either page: its ground square (never `shell-framed`), its bands BAR_BANDS;
//   - nowhere on the page the retired shell: the « ZE » badge (`shell-badge`, data-shell="badge") or
//     its title « ZURP EMBEDDED · BUREAU OF MEASURES », in any case;
//   - THE FOOTER: the bands again (data-shell="foot-bands"), FOOTER_BANDS, right before exactly one
//     <footer data-shell="footer">, the last element of <body> (scripts aside), itself the framed brown
//     ground (`shell-ground`, `shell-framed`); in it the filing line (data-shell="filed") —
//     `shell.footer.home`, or `shell.footer.product` with the product's name, then the one link, to
//     `org.url`, saying `shell.footer.orgLink`, in the same tab — and the owner (data-shell="owner",
//     `shell.footer.owner`).
//   Each band is one element: its colour its `shell-band-<colour>` class, its height its
//   `shell-band-h<px>` class; the cream between the bands is a band of its own, so nothing between
//   them is transparent.
// THE STYLES (shellStyleProblems), on the CSS a page is served with, the custom properties resolved
// through :root; a value is read on the rules outside any at-rule (every screen), but where a media
// query is named:
//   - the page's ground (`html`): the cream, under the paper tile (SHELL_TEXTURES.paper);
//   - the brown ground (`.shell-ground`): the brown, under the rusty tile (SHELL_TEXTURES.brown) —
//     a token, so opaque; and no rule — whatever its selector, under any media query — giving the
//     element carrying it (`.shell-ground`, `.shell-framed`, `.shell-foot`) another background colour
//     or an image without the tile;
//   - the frame (`.shell-framed`): rounded corners, and on its ::after the worn frame
//     (SHELL_TEXTURES.frame) as a border-image;
//   - the full header's title (`.shell-full .shell-title`): the pits' texture (SHELL_TEXTURES.wear)
//     clipped to its letters;
//   - each band's class its colour, each height class its height; nothing between the bands — no
//     gap nor padding in a band block (`.shell-bands`, `.shell-foot-bands`), no margin on a band
//     (`.shell-band-…`), under any media query;
//   - set in the page: 12 px of cream around the full header (`.shell-full` padding: top, left,
//     right) and beside and under the footer (`.shell-foot` margin: left, right, bottom;
//     `.shell-foot-bands` margin: left, right) — `12px`, or `max(12px, env(safe-area-inset-…))`;
//   - the full header's three columns (`.shell-full-inner`: a grid of three tracks, the plate's
//     first, up to 540px), one track under 860 px (`@media (max-width:860px)`, or `(width<=860px)`);
//   - the title in Archivo, at 900, at 125 % (`expanded`) — `.shell-full .shell-title` and
//     `.shell-compact .shell-title`, or `.shell-title` they inherit from; the full header's motto
//     behind its cream rule (`border-left: 2px solid` cream);
//   - the compact bar: its plate 168 px wide (`.shell-compact .shell-home`), 120 px under 640 px;
//     its title 16 to 34 px, larger than its motto; its motto shown, but under 640 px (display: none);
//   - the product page's bar sticky (`.shell-stick`), the home page's fixed (`.shell-fade`);
//   - no rule changing the opacity, a filter or the blending of an element carrying a ground of the
//     shell — the full header (`.shell-full`), the brown ground (`.shell-ground` and `.shell-framed`,
//     their pseudo-elements included), the bands (`.shell-bands`, `.shell-band-…`), the footer (`.shell-foot`), a bare
//     `header` or `footer`: only the full header's plate, title and motto fade, and the compact bar as
//     a whole, so the cream of the page never shows through the brown nor between the bands;
//   - no rounded corner in the shell (a rule naming a `shell-…` class, or of a bare element the shell
//     is made of) but on the frame (a rule whose subject is `.shell-framed`): the compact bar is square.

import { cssRules, splitTop } from './check-style.mjs';

/** The colours of the shell (the charte's tokens). */
export const SHELL_COLOURS = { brown: '#4a2e1b', 'brown-light': '#7a4a26', orange: '#e8641b', mustard: '#d29a2c', cream: '#efe6d0' };
/** The bands of the full header, top to bottom, [colour, height in px]: a cream rule, then the three bands parted by cream rules. */
export const HEADER_BANDS = [
  ['cream', 10],
  ['orange', 10],
  ['cream', 2],
  ['mustard', 10],
  ['cream', 2],
  ['brown-light', 10],
];
/** The bands of the compact bar, top to bottom: a cream band, then the three bands touching. */
export const BAR_BANDS = [
  ['cream', 4],
  ['orange', 5],
  ['mustard', 5],
  ['brown-light', 5],
];
/** The bands over the footer, top to bottom: the full header's, reversed. */
export const FOOTER_BANDS = [...HEADER_BANDS].reverse();
/** The textures of the shell, as the CSS names them (src/lib/shell-textures.mjs, src/pages/texture/[id].webp.ts). */
export const SHELL_TEXTURES = {
  brown: '/texture/brun-rouille.webp',
  paper: '/texture/papier-creme.webp',
  frame: '/texture/cadre-use.webp',
  wear: '/texture/usure-lettres.webp',
};

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** The text of an HTML fragment: tags dropped, entities decoded, white space collapsed. */
export function textOf(html) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
      e[0] === '#' ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m))
    .replace(/\s+/g, ' ')
    .trim();
}

function attributesOf(text) {
  const out = {};
  for (const [, name, , dq, sq, bare] of text.matchAll(/([^\s=/>]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    out[name.toLowerCase()] = textOf(dq ?? sq ?? bare ?? '');
  }
  return out;
}

/** Every opening tag of `html`: its name, attributes, offset and end. */
export const tags = (html) =>
  [...html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)].map((m) => ({ tag: m[1].toLowerCase(), attrs: attributesOf(m[2]), at: m.index, end: m.index + m[0].length }));

/** The element opened by `open` (a tag of `tags`): its inner HTML, up to the `</tag>` closing it. */
export function inner(html, open) {
  const re = new RegExp(`<(/?)${open.tag}\\b[^>]*>`, 'gi');
  re.lastIndex = open.end;
  let depth = 1;
  for (let m; (m = re.exec(html)); ) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return { html: html.slice(open.end, m.index), close: m.index + m[0].length };
  }
  return { html: html.slice(open.end), close: html.length };
}

/** The classes of a tag. */
const classesOf = (t) => (t.attrs.class ?? '').split(/\s+/).filter(Boolean);

/**
 * The bands of a `data-shell` band block, in order: each element's [colour, height in px], read from
 * its `shell-band-<colour>` and `shell-band-h<px>` classes (null when it has none).
 */
const bandsOf = (block) =>
  tags(block).map((t) => {
    const classes = classesOf(t);
    const colour = classes.map((c) => c.match(/^shell-band-(?!h\d+$)([a-z][a-z-]*)$/)?.[1]).find(Boolean) ?? null;
    const height = classes.map((c) => c.match(/^shell-band-h(\d+)$/)?.[1]).find(Boolean);
    return [colour, height === undefined ? null : Number(height)];
  });

/** The problems of a band block against the bands it must hold. */
function bandProblems(blockHtml, what, want) {
  const found = bandsOf(blockHtml);
  return JSON.stringify(found) === JSON.stringify(want) ? [] : [`${what} are ${JSON.stringify(found)}, expected ${JSON.stringify(want)} ([colour, height in px], top to bottom)`];
}

/** The title of the retired shell's text, which no page may show again. */
export const RETIRED_TITLE = 'ZURP EMBEDDED · BUREAU OF MEASURES';

/**
 * The problems of one block of the header (the header itself, or the home page's bar): on its brown
 * ground, its plate link, its title, its motto, in this order; then its bands, last; no other text.
 */
function blockProblems(html, open, what, want, { inH1, named, framed, bands: wantBands }) {
  const problems = [];
  const { html: blockHtml } = inner(html, open);
  const inBlock = tags(blockHtml);
  const of = (value) => inBlock.filter((t) => t.attrs['data-shell'] === value);
  const links = of('home');
  const titles = of('title');
  const mottos = of('motto');
  const bands = of('bands');
  const link = links.length === 1 && links[0].tag === 'a' ? links[0] : null;
  if (!link) problems.push(`${what}: ${links.length} plate link(s) <a data-shell="home">, expected 1`);
  else {
    if (link.attrs.href !== '/') problems.push(`${what}: the plate links to ${JSON.stringify(link.attrs.href ?? null)}, expected "/"`);
    const imgs = tags(inner(blockHtml, link).html).filter((t) => t.tag === 'img');
    if (imgs.length !== 1) problems.push(`${what}: the plate link holds ${imgs.length} image(s), expected 1, the plate`);
    else if (imgs[0].attrs.alt !== want.name) problems.push(`${what}: the plate's alt text is ${JSON.stringify(imgs[0].attrs.alt ?? null)}, expected the site's name ${JSON.stringify(want.name)}`);
    if (named && link.attrs['aria-label'] !== want.homeLabel) problems.push(`${what}: the plate link is named ${JSON.stringify(link.attrs['aria-label'] ?? null)}, expected ${JSON.stringify(want.homeLabel)}`);
    const h1s = inBlock.filter((t) => t.tag === 'h1');
    const inside = h1s.find((h) => h.at < link.at && link.at < h.end + inner(blockHtml, h).html.length);
    if (inH1 && !inside) problems.push(`${what}: the plate link is not inside an <h1>, expected the page's title`);
    if (!inH1 && h1s.length) problems.push(`${what}: ${h1s.length} <h1> in it, expected none`);
  }
  const title = titles.length === 1 ? textOf(inner(blockHtml, titles[0]).html) : null;
  if (titles.length !== 1) problems.push(`${what}: ${titles.length} title(s) [data-shell="title"], expected 1`);
  else if (title !== want.title) problems.push(`${what}: the title says ${JSON.stringify(title)}, expected ${JSON.stringify(want.title)}`);
  const wantMotto = want.motto.join(' ');
  const motto = mottos.length === 1 ? textOf(inner(blockHtml, mottos[0]).html) : null;
  if (mottos.length !== 1) problems.push(`${what}: ${mottos.length} motto(s) [data-shell="motto"], expected 1`);
  else {
    if (motto !== wantMotto) problems.push(`${what}: the motto says ${JSON.stringify(motto)}, expected ${JSON.stringify(wantMotto)}`);
    const mottoHtml = inner(blockHtml, mottos[0]).html;
    const lines = tags(mottoHtml).filter((t) => t.attrs['data-shell'] === 'motto-line').map((t) => textOf(inner(mottoHtml, t).html));
    if (JSON.stringify(lines) !== JSON.stringify(want.motto)) problems.push(`${what}: the motto's lines [data-shell="motto-line"] are ${JSON.stringify(lines)}, expected ${JSON.stringify(want.motto)}`);
  }
  if (bands.length !== 1) problems.push(`${what}: ${bands.length} band block(s) [data-shell="bands"], expected 1`);
  else {
    problems.push(...bandProblems(inner(blockHtml, bands[0]).html, `${what}: its bands`, wantBands));
    if (blockHtml.slice(inner(blockHtml, bands[0]).close).trim() !== '') problems.push(`${what}: its bands are not its last element`);
  }
  if (link && titles.length === 1 && mottos.length === 1 && bands.length === 1 && !(link.at < titles[0].at && titles[0].at < mottos[0].at && mottos[0].at < bands[0].at)) {
    problems.push(`${what}: not the plate, the title, the motto, then the bands, in this order`);
  }
  // The brown ground: one element, holding the plate, the title and the motto; the bands after it.
  const grounds = inBlock.filter((t) => classesOf(t).includes('shell-ground'));
  if (grounds.length !== 1) problems.push(`${what}: ${grounds.length} brown ground(s) (class shell-ground), expected 1`);
  else {
    const [ground] = grounds;
    const close = inner(blockHtml, ground).close;
    const within = (t) => t && ground.at < t.at && t.at < close;
    if (![link, titles[0], mottos[0]].every(within)) problems.push(`${what}: its plate, title and motto are not all on its brown ground (class shell-ground)`);
    if (bands[0] && within(bands[0])) problems.push(`${what}: its bands are on its brown ground, expected under it`);
    const isFramed = classesOf(ground).includes('shell-framed');
    if (framed && !isFramed) problems.push(`${what}: its brown ground is not framed (class shell-framed: rounded, the worn frame)`);
    if (!framed && isFramed) problems.push(`${what}: its brown ground is framed (class shell-framed), expected square`);
  }
  const text = textOf(blockHtml);
  if (title !== null && motto !== null && text !== `${title} ${motto}`) problems.push(`${what}: it says ${JSON.stringify(text)}, expected nothing but its title and its motto`);
  return problems;
}

/**
 * The problems of the shell of one page.
 * @param {string} html the page
 * @param {string} where the page, for the messages
 * @param {{ home: boolean, name: string, title: string, motto: string[], homeLabel: string, filed: string, orgLink: string, orgUrl: string, owner: string }} want
 *   the page's kind (the home page, or a product page) and the texts of content/site.yml (`name`,
 *   `shell.header.title`, the lines of `shell.header.motto`, `header.homeLabel`, `shell.footer`,
 *   `org.url`); `filed` is the whole
 *   filing line as the reader reads it, link text included (« Filed with zUrp Embedded »,
 *   « <Name> · filed with zUrp Embedded »)
 * @returns {string[]}
 */
export function shellPageProblems(html, where, want) {
  const problems = [];
  const all = tags(html);
  const marked = (value) => all.filter((t) => t.attrs['data-shell'] === value);
  const classed = (t, name) => (t.attrs.class ?? '').split(/\s+/).includes(name);
  const body = all.find((t) => t.tag === 'body');
  if (!body) return [`${where}: no <body>`];
  const bodyEnd = html.lastIndexOf('</body>');
  const firstInBody = all.find((t) => t.at >= body.end);

  // --- The header, and the home page's bar ---
  const headers = marked('header');
  const bars = marked('bar');
  if (headers.length !== 1 || headers[0].tag !== 'header') {
    problems.push(`${where}: ${headers.length} shell header(s) <header data-shell="header">, expected 1`);
  } else {
    const head = headers[0];
    if (firstInBody !== head) problems.push(`${where}: the shell header is not the first element of <body>`);
    const kind = want.home ? 'full header' : 'header';
    problems.push(
      ...blockProblems(html, head, `${where}: the ${kind}`, want, {
        inH1: want.home,
        named: !want.home,
        framed: want.home,
        bands: want.home ? HEADER_BANDS : BAR_BANDS,
      }),
    );
    if (want.home) {
      if (bars.length !== 1) problems.push(`${where}: ${bars.length} compact bar(s) [data-shell="bar"], expected 1 on the home page`);
      else {
        const [bar] = bars;
        if (html.slice(inner(html, head).close, bar.at).trim() !== '') problems.push(`${where}: the compact bar is not right after the full header`);
        if (!classed(bar, 'shell-fade')) problems.push(`${where}: the compact bar has not the shell-fade class (fixed, faded in as the page scrolls)`);
        if (!('inert' in bar.attrs)) problems.push(`${where}: the compact bar is not inert at the top of the page`);
        problems.push(...blockProblems(html, bar, `${where}: the compact bar`, want, { inH1: false, named: true, framed: false, bands: BAR_BANDS }));
      }
    } else {
      if (!classed(head, 'shell-stick')) problems.push(`${where}: the header has not the shell-stick class (the compact bar, sticky on top)`);
      if (bars.length) problems.push(`${where}: ${bars.length} compact bar(s) [data-shell="bar"] besides the header, expected none on a product page`);
    }
  }

  // --- The retired shell ---
  if (marked('badge').length || all.some((t) => classed(t, 'shell-badge'))) problems.push(`${where}: the retired « ZE » badge of the shell is on the page`);
  if (textOf(html.slice(body.end, bodyEnd < 0 ? html.length : bodyEnd)).toUpperCase().includes(RETIRED_TITLE)) problems.push(`${where}: the retired title ${JSON.stringify(RETIRED_TITLE)} is on the page`);

  // --- The footer ---
  const footers = marked('footer');
  if (footers.length !== 1 || footers[0].tag !== 'footer') {
    problems.push(`${where}: ${footers.length} shell footer(s) <footer data-shell="footer">, expected 1`);
  } else {
    const foot = footers[0];
    const { html: footHtml, close } = inner(html, foot);
    const after = html.slice(close, bodyEnd < 0 ? html.length : bodyEnd).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').trim();
    if (after !== '') problems.push(`${where}: the shell footer is not the last element of <body>`);
    const bands = marked('foot-bands');
    if (bands.length !== 1) problems.push(`${where}: ${bands.length} footer band block(s) [data-shell="foot-bands"], expected 1`);
    else {
      const { html: bandsHtml, close: bandsClose } = inner(html, bands[0]);
      if (html.slice(bandsClose, foot.at).trim() !== '') problems.push(`${where}: the footer's bands are not right over the footer`);
      problems.push(...bandProblems(bandsHtml, `${where}: the footer's bands`, FOOTER_BANDS));
    }
    if (!classed(foot, 'shell-ground') || !classed(foot, 'shell-framed')) problems.push(`${where}: the shell footer is not the framed brown ground (classes shell-ground and shell-framed)`);
    const inFoot = tags(footHtml);
    const filed = inFoot.filter((t) => t.attrs['data-shell'] === 'filed');
    if (filed.length !== 1) problems.push(`${where}: ${filed.length} filing line(s) [data-shell="filed"] in the footer, expected 1`);
    else {
      const lineHtml = inner(footHtml, filed[0]).html;
      const text = textOf(lineHtml);
      if (text !== want.filed) problems.push(`${where}: the footer's line says ${JSON.stringify(text)}, expected ${JSON.stringify(want.filed)}`);
      const links = tags(lineHtml).filter((t) => t.tag === 'a');
      if (links.length !== 1) problems.push(`${where}: ${links.length} link(s) in the footer's line, expected 1 (to the organisation)`);
      else {
        const [link] = links;
        const linkText = textOf(inner(lineHtml, link).html);
        if (link.attrs.href !== want.orgUrl) problems.push(`${where}: the footer's link goes to ${JSON.stringify(link.attrs.href ?? null)}, expected ${JSON.stringify(want.orgUrl)}`);
        if (linkText !== want.orgLink) problems.push(`${where}: the footer's link says ${JSON.stringify(linkText)}, expected ${JSON.stringify(want.orgLink)}`);
        if ('target' in link.attrs) problems.push(`${where}: the footer's link opens elsewhere (target=${JSON.stringify(link.attrs.target)}), expected the same tab`);
      }
    }
    const owner = inFoot.filter((t) => t.attrs['data-shell'] === 'owner');
    const ownerText = owner.length === 1 ? textOf(inner(footHtml, owner[0]).html) : null;
    if (ownerText !== want.owner) problems.push(`${where}: the footer's owner says ${JSON.stringify(ownerText)}, expected ${JSON.stringify(want.owner)}`);
  }

  if (headers[0] && footers[0] && headers[0].at > footers[0].at) problems.push(`${where}: the shell footer comes before the header`);
  return problems;
}

// --- The styles ------------------------------------------------------------------------------------

/** The custom properties declared on :root or html, in the order of the CSS (the last wins). */
function customProperties(rules) {
  const out = {};
  for (const { selectors, declarations } of rules) {
    if (!selectors.some((s) => /^(:root|html)$/i.test(s.replace(/\[data-astro-cid-[\w-]+\]/g, '')))) continue;
    for (const d of declarations) if (d.property.startsWith('--')) out[d.property] = d.value;
  }
  return out;
}

/** `value` with its var() replaced by the custom properties (their fallback when undeclared). */
function resolve(value, props, depth = 0) {
  if (depth > 10) return value;
  const next = value.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*))?\)/g, (m, name, fallback) => props[name] ?? fallback ?? m);
  return next === value ? value.trim().toLowerCase() : resolve(next, props, depth + 1);
}

/**
 * A rule's selector as a class check reads it: Astro's scope attributes dropped, a pseudo-element
 * written with two colons (the minifier may write `:after`).
 */
const bare = (selector) =>
  selector
    .replace(/\[data-astro-cid-[\w-]+\]/g, '')
    .replace(/:where\(\.astro-[\w-]+\)/g, '')
    .replace(/(?<!:):(before|after)\b/g, '::$1')
    .trim();

/** The subject of a selector: its last compound, after the last combinator. */
const subjectOf = (selector) => bare(selector).split(/\s*[\s>+~]\s*/).filter(Boolean).pop() ?? '';

/** What would let the page show through a ground of the shell. */
const GROUND_FADES = new Set(['opacity', 'filter', 'backdrop-filter', 'mix-blend-mode']);

/**
 * A selector whose subject is an element carrying a ground of the shell, or one of its
 * pseudo-elements: the full header (`.shell-full`), the brown ground (`.shell-ground`, and
 * `.shell-framed`, the other class of the framed one), the bands (`.shell-bands`, `.shell-band-…`),
 * the footer (`.shell-foot`), a bare `header` or `footer`.
 * `.shell-full .shell-plate` is the plate, not the ground; `.shell-fade` is the compact bar, which
 * fades as a whole.
 */
function onGround(selector) {
  const subject = subjectOf(selector);
  return /\.shell-(full|ground|framed|bands|foot-bands|band-[\w-]+|foot)(?![\w-])/.test(subject) || /^(header|footer)(?![\w-])(?!.*\.)/.test(subject);
}

/** A length of nothing — `0` in any unit, or `normal` (a gap's) —, as many times as written. */
const NOTHING = /^(normal|0(px|%|em|rem)?)(\s+(normal|0(px|%|em|rem)?))*$/;

/** A band block (`.shell-bands`, `.shell-foot-bands`), the subject of a selector. */
const BAND_BLOCK = /\.shell-(bands|foot-bands)(?![\w-])/;
/** One band (`.shell-band-<colour>`, `.shell-band-h<px>`). */
const BAND = /\.shell-band-[\w-]+(?![\w-])/;
/** The element carrying the brown ground — `.shell-ground`, `.shell-framed` (the full header's and the footer's), `.shell-foot` —, not its pseudo-elements. */
const BROWN_CARRIER = /\.shell-(ground|framed|foot)(?![\w-])/;

/** The bare elements the shell is made of: a rounded corner on one of them rounds the shell. */
const SHELL_ELEMENTS = /^(\*|html|body|header|footer|div|span|p|a|a:[\w-]+)$/i;

/** A radius of nothing: `0`, in any unit, as many times as the corners. */
const SQUARE = /^0(px|%|em|rem)?(\s+0(px|%|em|rem)?)*(\s*\/\s*0(px|%|em|rem)?(\s+0(px|%|em|rem)?)*)?$/;

/** The sides of a box. */
const SIDES = ['top', 'right', 'bottom', 'left'];

/** 12 px of the page's cream, white space dropped: `12px`, or 12 px kept clear of a notch. */
const TWELVE = /^(12px|max\(12px,env\(safe-area-inset-(top|right|bottom|left)(,0(px)?)?\)\))$/;

/** The width a media query's screens go up to, in px (`@media (max-width:640px)`, `@media (width<=640px)`), or null. */
function upTo(prelude) {
  const m = prelude.replace(/\s+/g, '').match(/^@media\((?:max-width:(\d+)px|width<=(\d+)px)\)$/i);
  return m ? Number(m[1] ?? m[2]) : null;
}

/** The smallest and the largest a font size may be, in px (`12px`, `clamp(16px,2.6vw,34px)`), or null. */
function pxBounds(value) {
  if (!value) return null;
  const v = value.replace(/\s+/g, '');
  const px = v.match(/^([\d.]+)px$/);
  if (px) return [Number(px[1]), Number(px[1])];
  const clamp = v.match(/^clamp\(([\d.]+)px,[^,]+,([\d.]+)px\)$/);
  return clamp ? [Number(clamp[1]), Number(clamp[2])] : null;
}

/**
 * The problems of the CSS a page is served with, for its shell.
 * @param {string} css every stylesheet of the page, concatenated (dist/_astro/*.css and its own <style>)
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function shellStyleProblems(css, where) {
  const problems = [];
  const rules = cssRules(css);
  const props = customProperties(rules);
  // The last value a rule whose selector is exactly `selector` (scope aside) gives `properties`,
  // outside any at-rule: the shell as every screen draws it (a media query adapts it, a
  // forced-colours one lets the system draw it).
  const valueOf = (selector, properties) => {
    let found = null;
    for (const r of rules) {
      if (r.at.length || !r.selectors.some((s) => bare(s) === selector)) continue;
      for (const d of r.declarations) if (properties.includes(d.property)) found = resolve(d.value, props);
    }
    return found;
  };
  // The same, read in the rules of one media query only, the screens up to `px` wide
  // (`(max-width:<px>px)`, or `(width<=<px>px)` as the minifier may write it).
  const valueUnder = (selector, properties, px) => {
    let found = null;
    for (const r of rules) {
      if (r.at.length !== 1 || upTo(r.at[0]) !== px || !r.selectors.some((s) => bare(s) === selector)) continue;
      for (const d of r.declarations) if (properties.includes(d.property)) found = resolve(d.value, props);
    }
    return found;
  };
  // The four sides of a box property (`padding`, `margin`) as the rules naming exactly `selector`
  // give them, outside any at-rule, in the order of the CSS: its shorthand, its sides, its
  // -inline and -block pairs.
  const boxSides = (selector, property) => {
    const out = {};
    for (const r of rules) {
      if (r.at.length || !r.selectors.some((s) => bare(s) === selector)) continue;
      for (const d of r.declarations) {
        const v = splitTop(resolve(d.value, props), ' ');
        if (d.property === property) [out.top, out.right, out.bottom, out.left] = [v[0], v[1] ?? v[0], v[2] ?? v[0], v[3] ?? v[1] ?? v[0]];
        else if (d.property === `${property}-inline`) [out.left, out.right] = [v[0], v[1] ?? v[0]];
        else if (d.property === `${property}-block`) [out.top, out.bottom] = [v[0], v[1] ?? v[0]];
        else if (SIDES.some((side) => d.property === `${property}-${side}`)) out[d.property.slice(property.length + 1)] = v[0];
      }
    }
    return out;
  };
  const colourOf = (selector) => {
    const v = valueOf(selector, ['background', 'background-color']);
    return v && v.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/)?.[0];
  };
  const expect = (selector, what, colour) => {
    const got = colourOf(selector);
    if (got !== SHELL_COLOURS[colour]) problems.push(`${where}: ${what} (\`${selector}\`) is ${JSON.stringify(got ?? null)}, expected ${colour} ${SHELL_COLOURS[colour]}`);
  };
  const textured = (selector, properties, what, url) => {
    const got = valueOf(selector, properties);
    if (!got || !got.includes(url)) problems.push(`${where}: ${what} (\`${selector}\` ${properties.at(-1)}) is ${JSON.stringify(got)}, expected the texture ${url}`);
  };

  // The grounds: the page's cream under the paper, the shell's brown under the rusty tile.
  expect('html', "the page's ground", 'cream');
  textured('html', ['background', 'background-image'], "the page's ground", SHELL_TEXTURES.paper);
  expect('.shell-ground', 'the brown ground of the shell', 'brown');
  textured('.shell-ground', ['background', 'background-image'], 'the brown ground of the shell', SHELL_TEXTURES.brown);

  // The frame of the full header and the footer: rounded, the worn frame on its edge.
  const radius = valueOf('.shell-framed', ['border-radius']);
  if (!radius || SQUARE.test(radius)) problems.push(`${where}: the frame (\`.shell-framed\`) has the radius ${JSON.stringify(radius)}, expected rounded corners`);
  textured('.shell-framed::after', ['border-image', 'border-image-source'], 'the worn frame', SHELL_TEXTURES.frame);

  // The full header's title: the pits' texture in its letters.
  textured('.shell-full .shell-title', ['background', 'background-image'], "the full header's title", SHELL_TEXTURES.wear);
  const clip = valueOf('.shell-full .shell-title', ['background-clip', '-webkit-background-clip']);
  if (clip !== 'text') problems.push(`${where}: the full header's title (\`.shell-full .shell-title\`) clips its ground to ${JSON.stringify(clip)}, expected its letters (background-clip: text)`);

  // The bands: each colour, each height.
  const colours = new Set([...HEADER_BANDS, ...BAR_BANDS].map(([c]) => c));
  for (const colour of colours) expect(`.shell-band-${colour}`, `the ${colour} band`, colour);
  const heights = new Set([...HEADER_BANDS, ...BAR_BANDS].map(([, h]) => h));
  for (const h of heights) {
    const got = valueOf(`.shell-band-h${h}`, ['height']);
    if (got !== `${h}px`) problems.push(`${where}: the bands of \`.shell-band-h${h}\` are ${JSON.stringify(got)} high, expected ${h}px`);
  }

  // In the page: 12 px of the page's cream around the full header (its padding) and beside and
  // under the footer and its bands (their margins), the safe areas of a notched screen kept.
  for (const [selector, property, sides, what] of [
    ['.shell-full', 'padding', ['top', 'left', 'right'], 'the full header'],
    ['.shell-foot', 'margin', ['left', 'right', 'bottom'], 'the footer'],
    ['.shell-foot-bands', 'margin', ['left', 'right'], "the footer's bands"],
  ]) {
    const got = boxSides(selector, property);
    for (const side of sides) {
      if (!TWELVE.test((got[side] ?? '').replace(/\s+/g, ''))) problems.push(`${where}: ${what} (\`${selector}\` ${property}-${side}) is ${JSON.stringify(got[side] ?? null)}, expected 12 px of the page's cream (12px, or max(12px, env(safe-area-inset-…)))`);
    }
  }

  // The full header's three columns — the plate's (up to 540 px), the title's, the motto's —,
  // stacked in one under 860 px.
  const grid = valueOf('.shell-full-inner', ['display']);
  if (grid !== 'grid') problems.push(`${where}: the full header's columns (\`.shell-full-inner\` display) are ${JSON.stringify(grid)}, expected a grid`);
  const columns = valueOf('.shell-full-inner', ['grid-template-columns']);
  const tracks = columns ? splitTop(columns, ' ') : [];
  if (tracks.length !== 3 || !/(^|[(,\s])540px\)?$/.test(tracks[0])) problems.push(`${where}: the full header's columns (\`.shell-full-inner\` grid-template-columns) are ${JSON.stringify(columns)}, expected three, the plate's first, up to 540px`);
  const stacked = valueUnder('.shell-full-inner', ['grid-template-columns'], 860);
  if (!stacked || splitTop(stacked, ' ').length !== 1) problems.push(`${where}: under 860 px the full header's columns (\`.shell-full-inner\` grid-template-columns) are ${JSON.stringify(stacked)}, expected one, stacked`);

  // The title, in Archivo black (900), extended (125 %); the full header's as the bar's.
  for (const [property, ok, want] of [
    ['font-family', (v) => /^['"]?archivo['"]?(,|$)/.test(v), 'Archivo'],
    ['font-weight', (v) => v === '900', '900'],
    ['font-stretch', (v) => v === '125%' || v === 'expanded', '125%'],
  ]) {
    for (const selector of ['.shell-full .shell-title', '.shell-compact .shell-title']) {
      const got = valueOf(selector, [property]) ?? valueOf('.shell-title', [property]);
      if (!got || !ok(got)) problems.push(`${where}: the title (\`${selector}\`, or \`.shell-title\`) has the ${property} ${JSON.stringify(got)}, expected ${want}`);
    }
  }

  // The motto, behind a cream rule: 2 px, solid, on its left.
  {
    const got = valueOf('.shell-full .shell-motto', ['border', 'border-left']) ?? valueOf('.shell-motto', ['border', 'border-left']);
    const parts = got ? splitTop(got, ' ') : [];
    if (!(parts.length === 3 && parts.includes('2px') && parts.includes('solid') && parts.includes(SHELL_COLOURS.cream))) {
      problems.push(`${where}: the full header's motto (\`.shell-full .shell-motto\`, or \`.shell-motto\`) has the border-left ${JSON.stringify(got)}, expected a cream rule, 2px solid ${SHELL_COLOURS.cream}`);
    }
  }

  // The compact bar: its plate 168 px wide, 120 px under 640 px; its title larger than its motto,
  // 16 to 34 px; its motto shown, but under 640 px.
  for (const [got, want, when] of [
    [valueOf('.shell-compact .shell-home', ['width']), '168px', ''],
    [valueUnder('.shell-compact .shell-home', ['width'], 640), '120px', ' under 640 px'],
  ]) {
    if (got !== want) problems.push(`${where}: the compact bar's plate (\`.shell-compact .shell-home\` width)${when} is ${JSON.stringify(got)}, expected ${want}`);
  }
  const titleSize = valueOf('.shell-compact .shell-title', ['font-size']);
  const mottoSize = valueOf('.shell-compact .shell-motto', ['font-size']);
  const [titleMin, titleMax] = pxBounds(titleSize) ?? [];
  const [, mottoMax] = pxBounds(mottoSize) ?? [];
  if (titleMin !== 16 || titleMax !== 34) problems.push(`${where}: the compact bar's title (\`.shell-compact .shell-title\` font-size) is ${JSON.stringify(titleSize)}, expected 16 to 34 px`);
  if (mottoMax === undefined || !(titleMin > mottoMax)) problems.push(`${where}: the compact bar's motto (\`.shell-compact .shell-motto\` font-size ${JSON.stringify(mottoSize)}) is not smaller than its title (${JSON.stringify(titleSize)})`);
  const shown = valueOf('.shell-compact .shell-motto', ['display']) ?? valueOf('.shell-motto', ['display']);
  if (shown === 'none') problems.push(`${where}: the compact bar's motto (\`.shell-compact .shell-motto\`) is hidden on every screen, expected shown over 640 px`);
  const hidden = valueUnder('.shell-compact .shell-motto', ['display'], 640);
  if (hidden !== 'none') problems.push(`${where}: under 640 px the compact bar's motto (\`.shell-compact .shell-motto\` display) is ${JSON.stringify(hidden)}, expected none (hidden)`);

  // The compact bar: sticky on a product page, fixed on the home page.
  for (const [selector, position] of [
    ['.shell-stick', 'sticky'],
    ['.shell-fade', 'fixed'],
  ]) {
    const got = valueOf(selector, ['position']);
    if (got !== position) problems.push(`${where}: the compact bar (\`${selector}\`) is ${JSON.stringify(got)}, expected position ${position}`);
  }

  // The grounds of the shell never fade: no opacity, no filter on the elements carrying them.
  for (const { selectors, declarations } of rules) {
    const fading = declarations.filter((d) => GROUND_FADES.has(d.property));
    if (!fading.length) continue;
    for (const s of selectors) {
      if (!onGround(s)) continue;
      for (const d of fading) problems.push(`${where}: \`${s}\` changes a ground of the shell (${d.property}: ${d.value}): only the full header's plate, title and motto may fade, and the compact bar as a whole`);
    }
  }

  // Nothing between the bands: no gap nor padding in a band block, no margin on a band — the page
  // would show between them. Under any media query too.
  for (const { selectors, declarations } of rules) {
    for (const s of selectors) {
      const subject = subjectOf(s);
      const block = BAND_BLOCK.test(subject);
      const band = !block && BAND.test(subject);
      if (!block && !band) continue;
      for (const d of declarations) {
        const spacing = block ? /^((row-|grid-|grid-row-)?gap|padding(-[a-z]+)*)$/.test(d.property) : /^margin(-[a-z]+)*$/.test(d.property);
        if (spacing && !NOTHING.test(resolve(d.value, props))) problems.push(`${where}: \`${s}\` parts the bands (${d.property}: ${d.value}): the page would show between them, the cream between them is a band of its own`);
      }
    }
  }

  // The brown ground stays the brown under the rusty tile, whatever rule or media query names its
  // element: a background colour but the brown, an image without the tile, is refused.
  for (const { selectors, declarations, at } of rules) {
    for (const s of selectors) {
      const subject = subjectOf(s);
      if (!BROWN_CARRIER.test(subject) || /::?(before|after)\b/.test(bare(s))) continue;
      for (const d of declarations) {
        const v = resolve(d.value, props);
        const colourOk = v.includes(SHELL_COLOURS.brown);
        const tileOk = v.includes(SHELL_TEXTURES.brown);
        const ok = d.property === 'background-color' ? colourOk : d.property === 'background-image' ? tileOk : d.property === 'background' ? colourOk && tileOk : true;
        if (!ok) problems.push(`${where}: \`${s}\`${at.length ? ` (${at.join(' ')})` : ''} changes the brown ground (${d.property}: ${d.value}), expected the brown ${SHELL_COLOURS.brown} under the tile ${SHELL_TEXTURES.brown}`);
      }
    }
  }

  // No rounded corner in the shell but on the frame: the compact bar is square.
  for (const { selectors, declarations } of rules) {
    const round = declarations.filter((d) => /^border(-[a-z]+)*-radius$/.test(d.property) && !SQUARE.test(resolve(d.value, props)));
    if (!round.length) continue;
    for (const s of selectors) {
      const b = bare(s);
      if (/\.shell-framed(?![\w-])/.test(subjectOf(s))) continue;
      if (/\.shell-[\w-]/.test(b) || SHELL_ELEMENTS.test(b)) {
        for (const d of round) problems.push(`${where}: \`${s}\` rounds a corner of the shell (${d.property}: ${d.value}): only the frame (\`.shell-framed\`) is rounded`);
      }
    }
  }
  return problems;
}
