// What the built styles of dist/ must hold of the charte rév. C (design/charte-rev-c/CHARTE.md of the
// workshop), § 10, in the part read without a browser:
//   - COL-01 (P0), the palette: the 12 tokens at their exact values; no dark theme; no parallel palette;
//   - TYPO-01 (P1), the fonts: the three families, their widths and weights, and the font request of
//     each page loading them.
// Pure checks, called by scripts/check-dist.mjs on the CSS and the pages of dist/ and tested by
// test/charte.test.mjs. Each returns the list of its problems, empty when the build keeps the rules.
//
// THE RULES:
//   - THE 12 TOKENS (charte § 3): the CSS declares each of PALETTE on `:root`, outside any at-rule, at
//     its value; no declaration of a token anywhere gives it another one. No other custom property
//     holds a colour of its own: a token is not added without a documented need.
//   - NO DARK THEME (charte § 3): no at-rule on `prefers-color-scheme: dark` (nor on `not … light`), no
//     `color-scheme` naming `dark`, no `light-dark()`; on a page, no <meta name="color-scheme"> naming
//     `dark`. The ink ground of the install block is a dark block of code, not a dark theme.
//   - NO PARALLEL PALETTE (charte § 3): every literal colour — a hex, rgb()/rgba(), hsl()/hsla(), any
//     other colour function, a colour name — is one of the 12 values, opaque, or one of
//     PALETTE_EXCEPTIONS, each with its reason and bound to its selectors (the same colour on another
//     rule is refused). The steps of @keyframes are read too. `transparent`, `currentColor`, the CSS-wide keywords
//     and a fully transparent colour (the minifier writes `transparent` as `#0000`) are no colour.
//     Colours are compared by value, never by how they are written: the minifier rewrites
//     `rgba(0,0,0,.55)` as `#0000008c`. An ink colour with an alpha (`#2b1a0e8c`) is not the token
//     `--ink`: it is a translucent colour, admitted only as an exception.
//   - THE FAMILIES (charte § 4): every `font-family` (and the family of a `font` shorthand) is one of
//     FONTS' three stacks, written out or through its variable; the variables hold them exactly.
//   - THE WIDTH (charte § 4): every `font-stretch` (`font-width`, a `wdth` of `font-variation-settings`)
//     is 125 %, or between 112 % and 118 % (the components' local variants).
//   - THE WEIGHTS (charte § 4): Archivo in 800–900, IBM Plex Sans and IBM Plex Mono in 400–600. A
//     weight set in a rule that declares its family is in that family's range; a weight set in a
//     rule without a family is in 400–600 or 800–900. THE LIMIT: the family a rule inherits through
//     the cascade is not resolved, nor the browser's own bold (`b`, `strong`, `th`, `h1`–`h6` at 700)
//     of an element no rule restyles — both ask for the page laid out.
//   - THE FONT REQUEST (TYPO-01): every page loads, from Google Fonts' css2 API, Archivo with its width
//     up to 125 at the weights 800 and 900, IBM Plex Sans and IBM Plex Mono at 400, 500 and 600.
// The CSS is read as Astro writes it (dist/_astro/*.css, the <style> and style="" of each page,
// minified, scoped): scripts/lib/check-style.mjs reads its rules.

import { cssRules, splitTop } from './check-style.mjs';

/** The 12 tokens of the charte, their exact values (charte § 3). A contract: neither changes. */
export const PALETTE = {
  cream: '#efe6d0',
  paper: '#f4ecd8',
  manila: '#e3c98f',
  row: '#e9ddc0',
  ink: '#2b1a0e',
  'ink-soft': '#6b5236',
  'ink-softer': '#5c4630',
  brown: '#4a2e1b',
  'brown-light': '#7a4a26',
  orange: '#e8641b',
  mustard: '#d29a2c',
  vermilion: '#a33d0a',
};

const SHADOWS = ['box-shadow', 'text-shadow', 'filter'];

/**
 * The literal colours admitted beside the 12, each with its reason: a colour `rgb` with an alpha
 * strictly between 0 and 1 (exactly `alpha` when it is given), in one of `properties`, on a rule
 * whose every selector is one of `selectors` — read as the sources write them, without the scope
 * attribute Astro adds. The same colour anywhere else is a parallel palette: a card's shadow is
 * not the plate's. Decided by the architect (ticket #22).
 */
export const PALETTE_EXCEPTIONS = [
  {
    name: 'black shadow',
    rgb: [0, 0, 0],
    properties: SHADOWS,
    selectors: ['.shell-full .shell-plate', '.shell-compact .shell-plate'],
    where: 'src/components/v2/SiteHeader.astro: the drop shadows of the plate (`.shell-full .shell-plate`, `.shell-compact .shell-plate`)',
    reason: 'the plate is a represented object: the charte keeps relief and reflections for it (§ 3)',
  },
  {
    name: 'ink shadow',
    rgb: [43, 26, 14],
    properties: SHADOWS,
    selectors: ['.shell-compact'],
    where: 'src/components/v2/SiteHeader.astro: the shadow under the compact bar (`.shell-compact`)',
    reason: 'the compact bar laid over the page is the shell, not a card (charte § 3: no card shadows)',
  },
  {
    name: 'brown hatching',
    rgb: [74, 46, 27],
    alpha: 0.16,
    properties: ['background', 'background-image'],
    selectors: ['.state-out-of-scope'],
    where: 'src/components/v2/FileStatusSection.astro: the hatching of an entry out of scope (`.state-out-of-scope`), `color-mix(in srgb, var(--brown) 16%, transparent)`',
    reason: 'à arbitrer — a functional hatching (charte § 3 keeps them), in --brown made translucent: not one of the 12 opaque values; replacing it by a token would fill the stripes and change the rendering',
  },
];

/** The three families of the charte (§ 4): their variable, their stack, their weights. */
export const FONTS = {
  display: { family: 'Archivo', variable: '--font-display', stack: "'Archivo', 'IBM Plex Sans', sans-serif", weights: [800, 900] },
  body: { family: 'IBM Plex Sans', variable: '--font-body', stack: "'IBM Plex Sans', system-ui, sans-serif", weights: [400, 600] },
  mono: { family: 'IBM Plex Mono', variable: '--font-mono', stack: "'IBM Plex Mono', 'SF Mono', Menlo, monospace", weights: [400, 600] },
};

/** The widths of Archivo the charte admits (§ 4), in %: the titles', and the components' range. */
export const STRETCH = { titles: 125, components: [112, 118] };

/** The font request every page carries (Google Fonts css2 API). */
export const FONT_REQUEST = 'https://fonts.googleapis.com/css2';
const REQUESTED = [
  { family: FONTS.display.family, weights: [800, 900], wdth: STRETCH.titles },
  { family: FONTS.body.family, weights: [400, 500, 600] },
  { family: FONTS.mono.family, weights: [400, 500, 600] },
];

const WIDE = /^(inherit|initial|unset|revert|revert-layer)$/i;

// --- Colours -------------------------------------------------------------------------------------

// The named colours of CSS Color 4, and its system colours (the browser's palette, themed by it).
const NAMED = {
  aliceblue: 'f0f8ff', antiquewhite: 'faebd7', aqua: '00ffff', aquamarine: '7fffd4', azure: 'f0ffff', beige: 'f5f5dc', bisque: 'ffe4c4',
  black: '000000', blanchedalmond: 'ffebcd', blue: '0000ff', blueviolet: '8a2be2', brown: 'a52a2a', burlywood: 'deb887', cadetblue: '5f9ea0',
  chartreuse: '7fff00', chocolate: 'd2691e', coral: 'ff7f50', cornflowerblue: '6495ed', cornsilk: 'fff8dc', crimson: 'dc143c', cyan: '00ffff',
  darkblue: '00008b', darkcyan: '008b8b', darkgoldenrod: 'b8860b', darkgray: 'a9a9a9', darkgreen: '006400', darkgrey: 'a9a9a9',
  darkkhaki: 'bdb76b', darkmagenta: '8b008b', darkolivegreen: '556b2f', darkorange: 'ff8c00', darkorchid: '9932cc', darkred: '8b0000',
  darksalmon: 'e9967a', darkseagreen: '8fbc8f', darkslateblue: '483d8b', darkslategray: '2f4f4f', darkslategrey: '2f4f4f',
  darkturquoise: '00ced1', darkviolet: '9400d3', deeppink: 'ff1493', deepskyblue: '00bfff', dimgray: '696969', dimgrey: '696969',
  dodgerblue: '1e90ff', firebrick: 'b22222', floralwhite: 'fffaf0', forestgreen: '228b22', fuchsia: 'ff00ff', gainsboro: 'dcdcdc',
  ghostwhite: 'f8f8ff', gold: 'ffd700', goldenrod: 'daa520', gray: '808080', green: '008000', greenyellow: 'adff2f', grey: '808080',
  honeydew: 'f0fff0', hotpink: 'ff69b4', indianred: 'cd5c5c', indigo: '4b0082', ivory: 'fffff0', khaki: 'f0e68c', lavender: 'e6e6fa',
  lavenderblush: 'fff0f5', lawngreen: '7cfc00', lemonchiffon: 'fffacd', lightblue: 'add8e6', lightcoral: 'f08080', lightcyan: 'e0ffff',
  lightgoldenrodyellow: 'fafad2', lightgray: 'd3d3d3', lightgreen: '90ee90', lightgrey: 'd3d3d3', lightpink: 'ffb6c1', lightsalmon: 'ffa07a',
  lightseagreen: '20b2aa', lightskyblue: '87cefa', lightslategray: '778899', lightslategrey: '778899', lightsteelblue: 'b0c4de',
  lightyellow: 'ffffe0', lime: '00ff00', limegreen: '32cd32', linen: 'faf0e6', magenta: 'ff00ff', maroon: '800000', mediumaquamarine: '66cdaa',
  mediumblue: '0000cd', mediumorchid: 'ba55d3', mediumpurple: '9370db', mediumseagreen: '3cb371', mediumslateblue: '7b68ee',
  mediumspringgreen: '00fa9a', mediumturquoise: '48d1cc', mediumvioletred: 'c71585', midnightblue: '191970', mintcream: 'f5fffa',
  mistyrose: 'ffe4e1', moccasin: 'ffe4b5', navajowhite: 'ffdead', navy: '000080', oldlace: 'fdf5e6', olive: '808000', olivedrab: '6b8e23',
  orange: 'ffa500', orangered: 'ff4500', orchid: 'da70d6', palegoldenrod: 'eee8aa', palegreen: '98fb98', paleturquoise: 'afeeee',
  palevioletred: 'db7093', papayawhip: 'ffefd5', peachpuff: 'ffdab9', peru: 'cd853f', pink: 'ffc0cb', plum: 'dda0dd', powderblue: 'b0e0e6',
  purple: '800080', rebeccapurple: '663399', red: 'ff0000', rosybrown: 'bc8f8f', royalblue: '4169e1', saddlebrown: '8b4513', salmon: 'fa8072',
  sandybrown: 'f4a460', seagreen: '2e8b57', seashell: 'fff5ee', sienna: 'a0522d', silver: 'c0c0c0', skyblue: '87ceeb', slateblue: '6a5acd',
  slategray: '708090', slategrey: '708090', snow: 'fffafa', springgreen: '00ff7f', steelblue: '4682b4', tan: 'd2b48c', teal: '008080',
  thistle: 'd8bfd8', tomato: 'ff6347', turquoise: '40e0d0', violet: 'ee82ee', wheat: 'f5deb3', white: 'ffffff', whitesmoke: 'f5f5f5',
  yellow: 'ffff00', yellowgreen: '9acd32',
};
const SYSTEM = new Set(
  'accentcolor accentcolortext activetext buttonborder buttonface buttontext canvas canvastext field fieldtext graytext highlight highlighttext linktext mark marktext selecteditem selecteditemtext visitedtext activeborder activecaption appworkspace background buttonhighlight buttonshadow captiontext inactiveborder inactivecaption inactivecaptiontext infobackground infotext menu menutext scrollbar threeddarkshadow threedface threedhighlight threedlightshadow threedshadow window windowframe windowtext'.split(' '),
);
// Properties whose values hold names that are not colours (a family, an animation, a grid area…).
const NO_COLOUR = /^(font-family|font|font-feature-settings|font-variation-settings|content|quotes|grid-template-areas|grid-template|grid-area|grid-row|grid-column|animation|animation-name|transition|transition-property|will-change|counter-reset|counter-increment|counter-set|list-style-type|view-transition-name|anchor-name|container-name|container)$/i;

const hexRgba = (hex) => {
  const h = hex.length <= 4 ? [...hex].map((c) => c + c).join('') : hex;
  const n = (i) => parseInt(h.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: h.length === 8 ? n(6) / 255 : 1 };
};

const channel = (t, max) => (t.endsWith('%') ? (parseFloat(t) / 100) * max : parseFloat(t));
const alphaOf = (t) => (t === undefined ? 1 : t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t));
const numeric = (t) => /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?(%|deg|turn|rad|grad)?$/i.test(t);

/** The arguments of a colour function, legacy (commas) or modern (spaces, `/ alpha`). */
function colourArgs(args) {
  const [main, alpha] = args.split('/');
  const parts = main.includes(',') ? main.split(',') : main.trim().split(/\s+/);
  const list = parts.map((p) => p.trim()).filter(Boolean);
  if (alpha !== undefined) list.push(alpha.trim());
  return list.every(numeric) && (list.length === 3 || list.length === 4) ? list : null;
}

function hslRgb(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)].map((v) => v * 255);
}

/** A colour function or hex read as { r, g, b, a } (r, g, b 0–255, a 0–1), or null when unreadable. */
export function parseColour(text) {
  const t = text.trim().toLowerCase();
  const hex = t.match(/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/);
  if (hex) return hexRgba(hex[1]);
  if (NAMED[t]) return hexRgba(NAMED[t]);
  const fn = t.match(/^(rgba?|hsla?)\((.*)\)$/s);
  if (!fn) return null;
  const args = colourArgs(fn[2]);
  if (!args) return null;
  if (fn[1].startsWith('rgb')) {
    const [r, g, b] = args.slice(0, 3).map((a) => channel(a, 255));
    return { r, g, b, a: alphaOf(args[3]) };
  }
  const hue = parseFloat(args[0]) * (/turn$/.test(args[0]) ? 360 : /rad$/.test(args[0]) && !/grad$/.test(args[0]) ? 180 / Math.PI : /grad$/.test(args[0]) ? 0.9 : 1);
  const [r, g, b] = hslRgb(((hue % 360) + 360) % 360, parseFloat(args[1]) / 100, parseFloat(args[2]) / 100);
  return { r, g, b, a: alphaOf(args[3]) };
}

const sameRgb = (c, [r, g, b]) => Math.abs(c.r - r) < 0.5 && Math.abs(c.g - g) < 0.5 && Math.abs(c.b - b) < 0.5;
const TOKEN_RGB = Object.fromEntries(Object.entries(PALETTE).map(([name, hex]) => [name, Object.values(hexRgba(hex.slice(1))).slice(0, 3)]));
/** The token whose value `c` is (opaque, same rgb), or undefined. */
const tokenOf = (c) => (c && c.a === 1 ? Object.keys(TOKEN_RGB).find((n) => sameRgb(c, TOKEN_RGB[n])) : undefined);

/** Offset of the `)` closing the parenthesis opened at `open`. */
function closingParen(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return i;
  }
  return text.length - 1;
}

const COLOUR_FUNCTIONS = /(?<![-\w])(rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|color-mix|light-dark|device-cmyk)\(/gi;

/** A colour of a color-mix(): a token's variable, `transparent`, or a literal; null when unreadable. */
function mixed(text) {
  const t = text.trim().toLowerCase();
  if (t === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  const variable = t.match(/^var\(\s*--([\w-]+)\s*\)$/);
  if (variable) return Object.hasOwn(PALETTE, variable[1]) ? hexRgba(PALETTE[variable[1]].slice(1)) : null;
  return parseColour(t);
}

/**
 * The value of `color-mix(in srgb, A [p%], B [q%])` (CSS Color 5, premultiplied alpha) when A and B
 * are tokens' variables, `transparent` or literals: a token mixed with `transparent` is that token's
 * colour made translucent. Null when it cannot be read (another space, a variable outside the 12).
 */
export function colourMix(text) {
  const m = text.trim().match(/^color-mix\(([\s\S]*)\)$/i);
  if (!m) return null;
  const [space, ...colours] = splitTop(m[1], ',');
  if (!/^in\s+srgb$/i.test(space ?? '') || colours.length !== 2) return null;
  const parts = colours.map((c) => {
    const pct = c.match(/\s([\d.]+)%$/);
    return { colour: mixed(pct ? c.slice(0, pct.index) : c), p: pct ? parseFloat(pct[1]) / 100 : undefined };
  });
  if (parts.some((p) => !p.colour)) return null;
  let [p1, p2] = parts.map((p) => p.p);
  if (p1 === undefined && p2 === undefined) [p1, p2] = [0.5, 0.5];
  else if (p1 === undefined) p1 = 1 - p2;
  else if (p2 === undefined) p2 = 1 - p1;
  const sum = p1 + p2;
  if (sum <= 0) return null;
  const scale = Math.min(sum, 1);
  [p1, p2] = [p1 / sum, p2 / sum];
  const [a, b] = parts.map((p) => p.colour);
  const alpha = a.a * p1 + b.a * p2;
  if (alpha === 0) return { r: 0, g: 0, b: 0, a: 0 };
  const ch = (k) => (a[k] * a.a * p1 + b[k] * b.a * p2) / alpha;
  return { r: ch('r'), g: ch('g'), b: ch('b'), a: alpha * scale };
}

/**
 * The literal colours of a CSS value: each with its text and its value (null when it cannot be read,
 * a colour function on variables or outside sRGB). Strings, url() and custom property names are no
 * colour; `transparent`, `currentColor` and a fully transparent colour are left out.
 * @param {string} value
 * @returns {Array<{ text: string, colour: { r: number, g: number, b: number, a: number } | null }>}
 */
export function colourLiterals(value) {
  let v = value
    .replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, ' ')
    .replace(/(?<![-\w])url\([^)]*\)/gi, ' ');
  const found = [];
  // Colour functions first, cut out of the value so their arguments are not read again.
  for (;;) {
    COLOUR_FUNCTIONS.lastIndex = 0;
    const m = COLOUR_FUNCTIONS.exec(v);
    if (!m) break;
    const end = closingParen(v, m.index + m[0].length - 1);
    const text = v.slice(m.index, end + 1);
    found.push({ text, colour: /^color-mix\(/i.test(text) ? colourMix(text) : parseColour(text) });
    v = `${v.slice(0, m.index)} ${v.slice(end + 1)}`;
  }
  v = v.replace(/--[\w-]+/g, ' ');
  for (const [text] of v.matchAll(/#[0-9a-f]+(?![-\w])/gi)) {
    if ([4, 5, 7, 9].includes(text.length)) found.push({ text, colour: parseColour(text) });
  }
  for (const [text] of v.matchAll(/(?<![-\w#.])[a-z]+(?![-\w(])/gi)) {
    const name = text.toLowerCase();
    if (NAMED[name]) found.push({ text, colour: parseColour(name) });
    else if (SYSTEM.has(name)) found.push({ text, colour: null });
  }
  return found.filter(({ colour }) => !colour || colour.a > 0);
}

const show = (c) => (c ? `rgba(${[c.r, c.g, c.b].map((n) => Math.round(n)).join(',')},${+c.a.toFixed(3)})` : 'unreadable');
/** A selector as the sources write it: Astro's scope attribute and :where() dropped, spaces normalised. */
const unscoped = (selector) =>
  selector
    .replace(/\[data-astro-cid-[\w-]+\]/g, '')
    .replace(/:where\(\.astro-[\w-]+\)/g, '')
    .replace(/\s*([>+~])\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();

/** The exception admitting `colour` in `property` on a rule of `selectors`, or undefined. */
const exceptionFor = (colour, property, selectors) =>
  colour && colour.a < 1
    ? PALETTE_EXCEPTIONS.find(
        (e) =>
          sameRgb(colour, e.rgb) &&
          (e.alpha === undefined || Math.abs(colour.a - e.alpha) < 0.005) &&
          e.properties.includes(property) &&
          selectors.every((s) => e.selectors.includes(unscoped(s))),
      )
    : undefined;

/**
 * The rules of a stylesheet's @keyframes, its steps (`0%`, `to`) as selectors: cssRules leaves them
 * out (they style no element), but a colour or a font they animate to is shown all the same.
 */
export function keyframeRules(css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const rules = [];
  for (const m of text.matchAll(/@(?:-[a-z]+-)?keyframes\b[^{]*\{/gi)) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    for (; i < text.length && depth > 0; i++) {
      if (text[i] === '{') depth++;
      else if (text[i] === '}') depth--;
    }
    rules.push(...cssRules(text.slice(start, i - 1), [m[0].slice(0, -1).trim()]));
  }
  return rules;
}

const isToken = (property) => property.startsWith('--') && Object.hasOwn(PALETTE, property.slice(2));

/**
 * The problems of the 12 tokens in the CSS a page is served with (THE 12 TOKENS, above).
 * @param {string} css the site's stylesheets and the page's own styles
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function tokenProblems(css, where) {
  const problems = [];
  const onRoot = new Set();
  for (const { selectors, declarations, at } of cssRules(css)) {
    const root = at.length === 0 && selectors.some((s) => /^(:root|html)$/i.test(s.replace(/\[data-astro-cid-[\w-]+\]/g, '').trim()));
    for (const { property, value } of declarations) {
      if (!isToken(property)) continue;
      const name = property.slice(2);
      const want = PALETTE[name];
      if (tokenOf(parseColour(value)) !== name) problems.push(`${where}: \`${property}\` is ${JSON.stringify(value)} on \`${selectors.join(',')}\`, expected ${want} (charte § 3: the 12 values do not change)`);
      else if (root) onRoot.add(name);
    }
  }
  for (const name of Object.keys(PALETTE)) {
    if (!onRoot.has(name)) problems.push(`${where}: the token \`--${name}\` is not declared on :root at ${PALETTE[name]}`);
  }
  return problems;
}

/**
 * The problems of the literal colours of a stylesheet (NO PARALLEL PALETTE, above).
 * @param {string} css
 * @param {string} where its file, for the messages
 * @returns {string[]}
 */
export function colourProblems(css, where) {
  const problems = [];
  for (const { selectors, declarations } of [...cssRules(css), ...keyframeRules(css)]) {
    for (const { property, value } of declarations) {
      if (NO_COLOUR.test(property) || /^--font-/.test(property)) continue;
      const literals = colourLiterals(value);
      if (property.startsWith('--') && !isToken(property) && literals.length === 1 && literals[0].text.trim() === value.trim()) {
        problems.push(`${where}: \`${property}\` on \`${selectors.join(',')}\` is a colour token outside the 12 (${value}) — the charte adds none without a documented need`);
        continue;
      }
      for (const { text, colour } of literals) {
        if (tokenOf(colour)) continue;
        if (exceptionFor(colour, property, selectors)) continue;
        problems.push(`${where}: \`${selectors.join(',')}\` has the colour ${text} (${show(colour)}) in ${property} — neither one of the 12 values (opaque) nor an exception of the palette`);
      }
    }
  }
  return problems;
}

/**
 * The problems of a dark theme in a stylesheet (NO DARK THEME, above).
 * @param {string} css
 * @param {string} where its file, for the messages
 * @returns {string[]}
 */
export function darkThemeProblems(css, where) {
  const problems = [];
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, prelude] of text.matchAll(/(@[a-z-]+[^{};]*)[{;]/gi)) {
    if (/prefers-color-scheme\s*:\s*dark/i.test(prelude) || (/\bnot\b/i.test(prelude) && /prefers-color-scheme\s*:\s*light/i.test(prelude))) {
      problems.push(`${where}: \`${prelude.trim()}\` — a dark theme (charte § 3: the site is cream only)`);
    }
  }
  for (const { selectors, declarations } of cssRules(css)) {
    for (const { property, value } of declarations) {
      if (property === 'color-scheme' && /\bdark\b/i.test(value)) problems.push(`${where}: \`${selectors.join(',')}\` has color-scheme: ${value} — the site is cream only`);
      if (/(?<![-\w])light-dark\(/i.test(value)) problems.push(`${where}: \`${selectors.join(',')}\` has light-dark() in ${property} — the site is cream only`);
    }
  }
  return problems;
}

/** The problems of a page's own declaration of its colour schemes: no <meta name="color-scheme"> with `dark`. */
export function darkSchemePageProblems(html, where) {
  const problems = [];
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (!/\bname\s*=\s*["']?color-scheme\b/i.test(tag)) continue;
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const value = content?.[1] ?? content?.[2] ?? content?.[3] ?? '';
    if (/\bdark\b/i.test(value)) problems.push(`${where}: <meta name="color-scheme" content="${value}"> — the site is cream only`);
  }
  return problems;
}

// --- Fonts ---------------------------------------------------------------------------------------

const stackOf = (value) =>
  splitTop(value, ',')
    .map((f) => f.replace(/^["']|["']$/g, '').replace(/\s+/g, ' ').trim().toLowerCase())
    .join(',');

/** The family `value` (a font-family) names: 'display', 'body', 'mono', 'wide' (inherit…), or null. */
function familyOf(value) {
  const v = value.trim();
  if (WIDE.test(v)) return 'wide';
  const variable = v.match(/^var\(\s*(--[\w-]+)\s*(?:,([\s\S]*))?\)$/);
  for (const [kind, f] of Object.entries(FONTS)) {
    if (!(variable ? variable[1] === f.variable : stackOf(v) === stackOf(f.stack))) continue;
    // A fallback of the variable is a family too: the same stack, or none.
    const fallback = variable?.[2]?.trim();
    return !fallback || familyOf(fallback) === kind ? kind : null;
  }
  return null;
}

const STRETCH_KEYWORDS = {
  'ultra-condensed': 50, 'extra-condensed': 62.5, condensed: 75, 'semi-condensed': 87.5, normal: 100,
  'semi-expanded': 112.5, expanded: 125, 'extra-expanded': 150, 'ultra-expanded': 200,
};
const WEIGHT_KEYWORDS = { normal: 400, bold: 700 };
const SIZE = /^([\d.]+[a-z%]+|0|xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large|smaller|larger|(calc|clamp|min|max|var)\(.*\))(\/.+)?$/i;

/** A `font` shorthand read as { family, weight, stretch } (each its text, or undefined), or null. */
function fontShorthand(value) {
  if (WIDE.test(value.trim())) return { family: value.trim() };
  const tokens = splitTop(value, ' ');
  const at = tokens.findIndex((t) => SIZE.test(t));
  if (at < 0 || at === tokens.length - 1) return null;
  const before = tokens.slice(0, at);
  return {
    family: tokens.slice(at + 1).join(' '),
    weight: before.find((t) => /^\d+$/.test(t) || /^(bold|bolder|lighter)$/i.test(t)),
    stretch: before.find((t) => Object.hasOwn(STRETCH_KEYWORDS, t.toLowerCase()) && t.toLowerCase() !== 'normal'),
  };
}

/** A width in % (`125%`, `expanded`), or NaN. */
const widthOf = (t) => (Object.hasOwn(STRETCH_KEYWORDS, t.toLowerCase()) ? STRETCH_KEYWORDS[t.toLowerCase()] : /^[\d.]+%$/.test(t) ? parseFloat(t) : NaN);
const admittedWidth = (w) => w === STRETCH.titles || (w >= STRETCH.components[0] && w <= STRETCH.components[1]);
/** A weight as a number (`800`, `bold`), or NaN (`bolder`, `lighter`: relative, not readable). */
const weightOf = (t) => (Object.hasOwn(WEIGHT_KEYWORDS, t.toLowerCase()) ? WEIGHT_KEYWORDS[t.toLowerCase()] : /^[\d.]+$/.test(t) ? parseFloat(t) : NaN);
const inRange = (w, [lo, hi]) => w >= lo && w <= hi;
const variation = (value, axis) => [...value.matchAll(new RegExp(`["']${axis}["']\\s+([-\\d.]+)`, 'g'))].map((m) => m[1]);

/**
 * The problems of the fonts of a stylesheet: families, widths, weights (THE FAMILIES, THE WIDTH,
 * THE WEIGHTS, above).
 * @param {string} css
 * @param {string} where its file, for the messages
 * @returns {string[]}
 */
export function fontProblems(css, where) {
  const problems = [];
  const stacks = Object.values(FONTS).map((f) => `${f.family} (${f.variable})`).join(', ');
  for (const { selectors, declarations } of [...cssRules(css), ...keyframeRules(css)]) {
    const rule = `\`${selectors.join(',')}\``;
    let family; // the kind of the family this rule declares, the last one
    const weights = [];
    const widths = [];
    for (const { property, value } of declarations) {
      const variable = Object.values(FONTS).find((f) => f.variable === property);
      if (variable && stackOf(value) !== stackOf(variable.stack)) problems.push(`${where}: ${rule} sets ${property} to ${value}, expected the charte's stack ${variable.stack}`);
      if (property === 'font-family') {
        family = familyOf(value);
        if (!family) problems.push(`${where}: ${rule} has font-family: ${value} — not one of the charte's three: ${stacks}`);
      } else if (property === 'font') {
        const font = fontShorthand(value);
        if (!font) {
          problems.push(`${where}: ${rule} has font: ${value} — its family cannot be read`);
          continue;
        }
        family = familyOf(font.family);
        if (!family) problems.push(`${where}: ${rule} has the family ${font.family} in font: ${value} — not one of the charte's three: ${stacks}`);
        if (font.weight) weights.push({ text: font.weight, property });
        if (font.stretch) widths.push({ text: font.stretch, property });
      } else if (property === 'font-weight') weights.push({ text: value, property });
      else if (property === 'font-stretch' || property === 'font-width') widths.push({ text: value, property });
      else if (property === 'font-variation-settings') {
        weights.push(...variation(value, 'wght').map((text) => ({ text, property })));
        widths.push(...variation(value, 'wdth').map((text) => ({ text: `${text}%`, property })));
      }
    }
    for (const { text, property } of widths) {
      if (WIDE.test(text)) continue;
      if (!admittedWidth(widthOf(text))) problems.push(`${where}: ${rule} has ${property}: ${text} — the charte admits ${STRETCH.titles}% or ${STRETCH.components[0]}–${STRETCH.components[1]}%`);
    }
    for (const { text, property } of weights) {
      if (WIDE.test(text)) continue;
      const w = weightOf(text);
      const font = FONTS[family];
      const ok = font ? inRange(w, font.weights) : inRange(w, FONTS.body.weights) || inRange(w, FONTS.display.weights);
      if (ok) continue;
      const range = font ? `${font.family} in ${font.weights.join('–')}` : `${FONTS.body.weights.join('–')} or ${FONTS.display.weights.join('–')} (a rule without its family)`;
      problems.push(`${where}: ${rule} has ${property}: ${text} — the charte sets ${range}`);
    }
  }
  return problems;
}

/** The families a css2 URL requests: per family, its axes and tuples ({ axis: [lo, hi] } each). */
export function fontRequest(href) {
  const url = new URL(href.replace(/&amp;/g, '&'));
  return url.searchParams.getAll('family').map((spec) => {
    const [family, axesText] = spec.split(':');
    if (!axesText) return { family, tuples: [{ wght: [400, 400], wdth: [100, 100] }] };
    const [axes, values = ''] = axesText.split('@');
    const names = axes.split(',');
    const tuples = values.split(';').filter(Boolean).map((tuple) => {
      const t = { wght: [400, 400], wdth: [100, 100] };
      tuple.split(',').forEach((v, i) => {
        const [lo, hi = lo] = v.split('..').map(Number);
        t[names[i]] = [lo, hi];
      });
      return t;
    });
    return { family: family.replace(/\+/g, ' '), tuples };
  });
}

/**
 * The problems of a page's font request (THE FONT REQUEST, above).
 * @param {string} html
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function fontRequestProblems(html, where) {
  const links = [...html.matchAll(/<link\b[^>]*>/gi)]
    .map(([tag]) => tag)
    .filter((tag) => /\brel\s*=\s*["']?stylesheet\b/i.test(tag))
    .map((tag) => tag.match(/\bhref\s*=\s*"([^"]*)"/i)?.[1] ?? '')
    .filter((href) => href.replace(/&amp;/g, '&').startsWith(`${FONT_REQUEST}?`));
  if (links.length === 0) return [`${where}: no font request (${FONT_REQUEST}?family=…, rel="stylesheet")`];
  const families = links.flatMap(fontRequest);
  const problems = [];
  for (const want of REQUESTED) {
    const tuples = families.filter((f) => f.family === want.family).flatMap((f) => f.tuples);
    if (tuples.length === 0) {
      problems.push(`${where}: the font request does not load ${want.family}`);
      continue;
    }
    for (const w of want.weights) {
      const loaded = tuples.some((t) => inRange(w, t.wght) && (want.wdth === undefined || inRange(want.wdth, t.wdth)));
      if (!loaded) problems.push(`${where}: the font request does not load ${want.family} at weight ${w}${want.wdth ? ` with its width up to ${want.wdth}` : ''}`);
    }
  }
  return problems;
}
