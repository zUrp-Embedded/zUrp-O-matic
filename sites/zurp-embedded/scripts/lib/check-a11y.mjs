// What the built site must hold of the charte rév. C, § 10, A11Y-01 and A11Y-02, in the part read
// without a browser: the points the linbench audit of 2026-11-30 found failing on the published site
// (ticket #24). The rendering itself — the ring drawn around a tab, the focus after `Home` — is a
// browser's to see; what is checked here is the rule that draws it.
// Pure checks, called by scripts/check-dist.mjs on the CSS and the pages of dist/ and tested by
// test/a11y.test.mjs. Each returns the list of its problems, empty when the build keeps the rules.
//
// THE RULES:
//   - THE FOCUS RING (A11Y-01, components): on the light grounds (cream, paper, even row, manila),
//     the global rule of `a:focus-visible` and `button:focus-visible` (src/layouts/V2Layout.astro)
//     draws a solid orange outline (`--orange`, 2 px) and, as a spread box-shadow without blur nor
//     offset, an ink edge (`--ink`) reaching at least 1 px beyond the orange: the orange alone is
//     2.70:1 on the cream, under the 3:1 of WCAG 1.4.11; the ink is 13.4:1. Every other rule of a
//     focus state that draws a ring (outline, box-shadow) is one of the brown grounds' (BROWN_FOCUS),
//     which keep their own colour and draw no ink edge;
//   - THE FOCUS RING ON THE BROWN (A11Y-01, ticket #28): the ring of each brown ground's rule is a
//     solid outline of at least 2 px, at least 3:1 on the LIGHTEST pixel of the rusty tile as dist/
//     serves it, not on the brown token (the tile is lighter than it in places): the mustard was
//     2.56:1 there; the cream is 5.15:1;
//   - THE FILING TABS (A11Y-02, focus visible): no rule clips a tab of a product page (`.file-tab`)
//     or their row (`.file-tabs`) — a clip-path or a mask on the tab, an overflow cutting the row —
//     since it would cut the tab's ring. (The tabs are no longer trapezoids clipped on their ::before:
//     the mock-up « Bureau chaleureux » draws them edged and rounded, ticket #29.);
//   - THE STAMPS (A11Y-01, text): « MEASURED » ([data-stamp]) and « SPECIMEN » ([data-specimen],
//     ticket #29), each read alike: the effective colour of each text of the stamp — its
//     colour, its opacity and its ancestors', a color-mix() resolved — over the ground it lies on is
//     at least 4.5:1 (its date and commit line is 13 px, normal weight). THE LIMIT: every rule whose
//     selector matches an element of the stamp's path — its last compound the element, the others
//     its ancestors, a child combinator read as a descendant's — counts, whatever its specificity,
//     its media or its state (:hover): the worst of them is the one measured; an opacity or a colour
//     that cannot be read (a calc(), a variable outside the 12) is said, never passed;
//   - THE TABLES (A11Y-02, semantic tables): every <table> of a product page has header cells (<th>);
//     the « File status » table ([data-file-status]) has a name of its own: a <caption> with text, an
//     `aria-label`, or an `aria-labelledby` to an element of the page that has text;
//   - THE PILLS OF THE FILE STATUS (A11Y-01, text; ticket #29): the text of each state's pill
//     (`.state-<state>`, else `.state`) is at least 4.5:1 on every ground it may lie on — the colours of
//     the backgrounds of `.state`, `.state-<state>` and its ::before (a gradient's colours each, the
//     paper of the card where it is transparent, the paper too without any background), the rusty
//     tile at its LIGHTEST pixel as dist/ serves it. A colour or a texture that cannot be read is
//     said, never passed.
// The CSS is read as Astro writes it (dist/_astro/*.css, the <style> and style="" of each page,
// minified, scoped): scripts/lib/check-style.mjs reads its rules.

import { cssRules, splitTop } from './check-style.mjs';
import { PALETTE, colourMix, parseColour } from './check-charte.mjs';
import { attributesOf, textOf } from './check-install.mjs';

/** The light grounds' focus rule, by its selectors. */
export const FOCUS_SELECTORS = ['a:focus-visible', 'button:focus-visible'];

/**
 * The brown grounds' focus rules: their selector, the token of their ring. Their ring is drawn alone,
 * without the ink edge; brownRingProblems measures it on the lightest pixel of the rusty tile.
 */
export const BROWN_FOCUS = [
  { selector: '.shell-home:focus-visible', token: 'cream', where: 'the plate of the header (SiteHeader.astro), 5.15:1 on the lightest pixel of the rusty tile' },
  { selector: '.shell-foot a:focus-visible', token: 'cream', where: 'the links of the footer (Footer.astro), 5.15:1 on the lightest pixel of the rusty tile' },
];

/** The contrast a focus indicator needs on its ground (WCAG 2.2, 1.4.11 and 2.4.13), and its width. */
export const RING_CONTRAST = 3;
export const RING_WIDTH = 2;

/** The contrast the stamp's text needs (WCAG 1.4.3, its 13 px line). */
export const STAMP_CONTRAST = 4.5;

/** The stamps of a product page: the attribute that marks each, its word for the messages. */
export const STAMPS = [
  { attribute: 'data-stamp', word: 'MEASURED' },
  { attribute: 'data-specimen', word: 'SPECIMEN' },
];

/** The four states of a file entry (src/lib/sheet-page.mjs, FILE_STATES), and the contrast of their pills' text. */
export const PILL_STATES = ['done', 'in-progress', 'not-started', 'out-of-scope'];
export const PILL_CONTRAST = 4.5;

/** The rusty tile, as the CSS names it: its ground is measured at its lightest pixel. */
export const RUST_TILE = '/texture/brun-rouille.webp';

const WIDE = /^(none|initial|unset|inherit|revert|revert-layer)$/i;

/** A selector as the sources write it: Astro's scope attribute and :where() dropped, spaces normalised. */
const unscoped = (selector) =>
  selector
    .replace(/\[data-astro-cid-[\w-]+\]/g, '')
    .replace(/:where\(\.astro-[\w-]+\)/g, '')
    .replace(/\s*([>+~])\s*/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();

/** The colour of a value: a token's variable, a literal, a color-mix(); null when unreadable. */
function colourOf(value) {
  const t = value.trim().toLowerCase();
  const variable = t.match(/^var\(\s*--([\w-]+)\s*\)$/);
  if (variable) return Object.hasOwn(PALETTE, variable[1]) ? parseColour(PALETTE[variable[1]]) : null;
  if (t === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
  if (/^color-mix\(/.test(t)) return colourMix(t);
  return parseColour(t);
}

/** Whether `value` names the token `name` (its variable, or its value written out). */
const isToken = (value, name) => {
  const c = colourOf(value);
  const want = parseColour(PALETTE[name]);
  return !!c && c.a === 1 && ['r', 'g', 'b'].every((k) => Math.abs(c[k] - want[k]) < 0.5);
};

/** A length in px (`0`, `2px`, `.1rem` at 16 px), or null. */
function px(token) {
  const m = token.trim().match(/^([-+]?(?:\d+\.?\d*|\.\d+))(px|rem|em)?$/i);
  if (!m) return null;
  if (!m[2] && parseFloat(m[1]) !== 0) return null;
  return parseFloat(m[1]) * (/r?em/i.test(m[2] ?? '') ? 16 : 1);
}

const OUTLINE_STYLES = /^(none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset|auto)$/i;
const OUTLINE_WIDTHS = { thin: 1, medium: 3, thick: 5 };

/** The outline of a rule's declarations, in the cascade's order: { color, style, width, offset }. */
function outlineOf(declarations, start = {}) {
  const o = { ...start };
  for (const { property, value } of declarations) {
    if (property === 'outline') {
      Object.assign(o, { color: undefined, style: 'none', width: 3 });
      for (const token of splitTop(value, ' ')) {
        if (OUTLINE_STYLES.test(token)) o.style = token.toLowerCase();
        else if (px(token) !== null) o.width = px(token);
        else if (OUTLINE_WIDTHS[token.toLowerCase()]) o.width = OUTLINE_WIDTHS[token.toLowerCase()];
        else o.color = token;
      }
    } else if (property === 'outline-color') o.color = value;
    else if (property === 'outline-style') o.style = value.toLowerCase();
    else if (property === 'outline-width') o.width = px(value) ?? OUTLINE_WIDTHS[value.toLowerCase()] ?? null;
    else if (property === 'outline-offset') o.offset = px(value);
  }
  return o;
}

/** The layers of a box-shadow: each { inset, x, y, blur, spread, color }; null for `none`. */
function shadowLayers(value) {
  if (WIDE.test(value.trim())) return null;
  return splitTop(value, ',').map((layer) => {
    const tokens = splitTop(layer, ' ');
    const lengths = [];
    let color = null;
    let inset = false;
    for (const t of tokens) {
      if (/^inset$/i.test(t)) inset = true;
      else if (px(t) !== null) lengths.push(px(t));
      else color = t;
    }
    const [x = 0, y = 0, blur = 0, spread = 0] = lengths;
    return { inset, x, y, blur, spread, color };
  });
}

/** Whether a selector is a focus state (:focus, :focus-visible, :focus-within). */
const focusState = (selector) => /:focus(-visible|-within)?(?![-\w])/.test(selector);

/**
 * The problems of the focus rings in the CSS a page is served with (THE FOCUS RING, above).
 * @param {string} css the site's stylesheets and the page's own styles
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function focusRingProblems(css, where) {
  const problems = [];
  const rules = cssRules(css);
  // The light grounds' rule: the last value of each property, on each of its two selectors.
  for (const selector of FOCUS_SELECTORS) {
    const on = rules.filter((r) => r.at.length === 0 && r.selectors.map(unscoped).includes(selector));
    if (!on.length) {
      problems.push(`${where}: no rule draws the focus ring of \`${selector}\` (the light grounds': orange, edged with ink)`);
      continue;
    }
    const declarations = on.flatMap((r) => r.declarations);
    const o = outlineOf(declarations);
    const shadow = declarations.filter((d) => d.property === 'box-shadow').pop()?.value ?? 'none';
    if (!o.color || !isToken(o.color, 'orange') || o.style !== 'solid' || !(o.width >= 2)) {
      problems.push(`${where}: \`${selector}\` has the outline ${JSON.stringify(`${o.width ?? '?'}px ${o.style ?? '?'} ${o.color ?? '?'}`)}, expected a solid orange ring of 2 px (var(--orange))`);
    }
    const reach = (o.offset ?? 0) + (o.width ?? 0);
    const edge = (shadowLayers(shadow) ?? []).find((l) => !l.inset && l.x === 0 && l.y === 0 && l.blur === 0 && l.color && isToken(l.color, 'ink'));
    if (!edge) {
      problems.push(`${where}: \`${selector}\` lost the ink edge of its ring (box-shadow ${JSON.stringify(shadow)}, expected a spread shadow in var(--ink), no blur, no offset): the orange alone is 2.70:1 on the cream, under 3:1`);
    } else if (edge.spread < reach + 1) {
      problems.push(`${where}: \`${selector}\`'s ink edge (spread ${edge.spread}px) does not reach 1 px beyond its orange ring (offset ${o.offset ?? 0}px + width ${o.width ?? 0}px): the ink is under the orange, not around it`);
    }
    if ((o.offset ?? 0) < 0) problems.push(`${where}: \`${selector}\` draws its ring inside the element (outline-offset ${o.offset}px)`);
  }
  // Every other focus rule: a brown ground's, or it draws no ring of its own.
  const brown = new Map(BROWN_FOCUS.map((b) => [b.selector, b]));
  for (const { selectors, declarations } of rules) {
    const drawn = declarations.filter((d) => /^(outline(-color|-style|-width|-offset)?|box-shadow)$/.test(d.property));
    if (!drawn.length) continue;
    for (const s of selectors.map(unscoped)) {
      if (!focusState(s) || FOCUS_SELECTORS.includes(s)) continue;
      const b = brown.get(s);
      if (!b) {
        problems.push(`${where}: \`${s}\` redraws the focus ring (${drawn.map((d) => `${d.property}: ${d.value}`).join('; ')}) — only the light grounds' rule and the brown grounds' (${BROWN_FOCUS.map((x) => `\`${x.selector}\``).join(', ')}) may`);
        continue;
      }
      const o = outlineOf(declarations);
      if (o.color !== undefined && !isToken(o.color, b.token)) problems.push(`${where}: \`${s}\` has the ring colour ${o.color}, expected var(--${b.token}) (${b.where})`);
      for (const d of declarations.filter((x) => x.property === 'box-shadow')) {
        if (!WIDE.test(d.value)) problems.push(`${where}: \`${s}\` draws a shadow (${d.value}) on the brown: its ring is ${b.token} alone (${b.where})`);
      }
    }
  }
  for (const b of BROWN_FOCUS) {
    const on = rules.filter((r) => r.selectors.map(unscoped).includes(b.selector));
    if (!on.length) continue; // a page without that ground
    const shadow = on.flatMap((r) => r.declarations).filter((d) => d.property === 'box-shadow').pop();
    if (!shadow) problems.push(`${where}: \`${b.selector}\` does not drop the light grounds' ink edge (box-shadow: none): its ring is ${b.token} alone (${b.where})`);
  }
  return problems;
}

/**
 * The problems of the brown grounds' rings against the brown they lie on (THE FOCUS RING ON THE
 * BROWN, above): each rule of BROWN_FOCUS the CSS holds draws a solid outline at least RING_WIDTH px
 * wide whose colour is at least RING_CONTRAST:1 on `ground` — the lightest pixel of the rusty tile
 * as dist/ serves it (scripts/check-dist.mjs decodes it).
 * @param {string} css the site's stylesheets and the page's own styles
 * @param {{ r: number, g: number, b: number }} ground the lightest pixel of the brown
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function brownRingProblems(css, ground, where) {
  const problems = [];
  const rules = cssRules(css).filter((r) => r.at.length === 0);
  const groundHex = hex(ground);
  for (const b of BROWN_FOCUS) {
    const on = rules.filter((r) => r.selectors.map(unscoped).includes(b.selector));
    if (!on.length) continue; // a page without that ground
    // Its outline over the light grounds' rule it overrides (`a:focus-visible`: a 2 px solid ring).
    const light = rules.filter((r) => r.selectors.map(unscoped).some((s) => FOCUS_SELECTORS.includes(s))).flatMap((r) => r.declarations);
    const o = outlineOf(on.flatMap((r) => r.declarations), outlineOf(light));
    const colour = o.color === undefined ? null : colourOf(o.color);
    if (!colour || colour.a !== 1) {
      problems.push(`${where}: \`${b.selector}\` has the ring colour ${JSON.stringify(o.color ?? null)}, which cannot be read as an opaque colour: its contrast on the brown cannot be checked`);
      continue;
    }
    const ratio = contrast(colour, ground);
    if (ratio < RING_CONTRAST) {
      problems.push(`${where}: \`${b.selector}\`'s ring (${o.color}) is ${ratio.toFixed(2)}:1 on the lightest pixel of the rusty tile ${groundHex}, expected at least ${RING_CONTRAST}:1 (${b.where})`);
    }
    if (o.style !== 'solid' || !(o.width >= RING_WIDTH)) {
      problems.push(`${where}: \`${b.selector}\`'s ring is ${JSON.stringify(`${o.width ?? '?'}px ${o.style ?? '?'}`)}, expected a solid ring of at least ${RING_WIDTH} px`);
    }
  }
  return problems;
}

/** A selector's last compound (its subject), and the pseudo-element it ends on, if any. */
function subject(selector) {
  const parts = selector.split(/\s+[>+~]\s+|\s+/);
  const last = parts[parts.length - 1] ?? '';
  const pseudo = last.match(/::?(before|after|marker|placeholder|selection|backdrop|first-line|first-letter)\b/i);
  return { compound: pseudo ? last.slice(0, pseudo.index) : last, pseudo: pseudo ? pseudo[1].toLowerCase() : null };
}

const hasClass = (compound, name) => new RegExp(`\\.${name}(?![-\\w])`).test(compound);
const CLIPS = /^(-webkit-)?(clip-path|mask|mask-image|mask-border|mask-border-source)$|^clip$/;

/**
 * The problems of the filing tabs' styles in the CSS a product page is served with (THE FILING TABS, above).
 * @param {string} css the site's stylesheets and the page's own styles
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function fileTabClipProblems(css, where) {
  const problems = [];
  for (const { selectors, declarations } of cssRules(css)) {
    for (const s of selectors.map(unscoped)) {
      const { compound, pseudo } = subject(s);
      const tab = /\.file-tab(-[-\w]+)?(?![-\w])/.test(compound); // a tab, `.file-tab-repo` included
      const row = hasClass(compound, 'file-tabs');
      if (!tab && !row) continue;
      for (const { property, value } of declarations) {
        if (pseudo) continue;
        if (CLIPS.test(property) && !WIDE.test(value) && !/^auto$/i.test(value)) {
          problems.push(`${where}: \`${s}\` clips ${tab ? 'a filing tab' : 'the row of the filing tabs'} (${property}: ${value}): it cuts the tab's focus ring`);
        }
        if (row && /^overflow(-x|-y|-block|-inline)?$/.test(property) && /\b(hidden|clip|auto|scroll)\b/.test(value)) {
          problems.push(`${where}: \`${s}\` cuts what passes the row of the filing tabs (${property}: ${value}): the focus ring of a tab passes it`);
        }
      }
    }
  }
  return problems;
}

// --- The stamp's contrast ------------------------------------------------------------------------

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

/**
 * The elements of `html` inside (and including) every element carrying `attribute`, each with the
 * path of its ancestors from <html>: [{ tag, classes }], the element last. Text of its own: `text`.
 */
function pathsWithin(html, attribute) {
  const clean = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const out = [];
  const stack = [];
  let inside = -1; // the depth of the open element carrying `attribute`, -1 outside
  const tags = /<(\/?)([a-z][a-z0-9-]*)\b([^>]*)>/gi;
  let at = 0;
  for (const m of clean.matchAll(tags)) {
    const text = clean.slice(at, m.index);
    at = m.index + m[0].length;
    if (inside >= 0 && stack.length && textOf(text)) stack[stack.length - 1].text = true;
    const tag = m[2].toLowerCase();
    if (m[1]) {
      const i = stack.map((e) => e.tag).lastIndexOf(tag);
      if (i < 0) continue;
      for (const closed of stack.splice(i)) if (inside >= 0 && closed.depth >= inside) out.push(closed);
      if (inside >= 0 && i <= inside) inside = -1;
      continue;
    }
    const attrs = attributesOf(m[3]);
    const node = { tag, classes: (attrs.class ?? '').split(/\s+/).filter(Boolean), depth: stack.length, text: false };
    node.path = [...stack.map((e) => ({ tag: e.tag, classes: e.classes })), { tag, classes: node.classes }];
    if (VOID.has(tag) || /\/\s*$/.test(m[3])) continue;
    if (inside < 0 && attribute in attrs) inside = stack.length;
    stack.push(node);
  }
  return out.filter((n) => n.text);
}

/** Whether a compound selector (no combinator) can match the element { tag, classes }. */
function matches(compound, el) {
  const bare = compound.replace(/\[[^\]]*\]/g, '').replace(/::?[-\w]+(\([^)]*\))?/g, '');
  const tag = bare.match(/^[a-z][a-z0-9-]*|^\*/i)?.[0];
  if (tag && tag !== '*' && tag.toLowerCase() !== el.tag) return false;
  const classes = [...bare.matchAll(/\.([-\w]+)/g)].map((c) => c[1]);
  const ids = /#[-\w]/.test(bare);
  if (!tag && !classes.length && !/^\*/.test(compound) && !/^:root/.test(compound)) return false;
  if (/^:root/.test(compound) && el.tag !== 'html') return false;
  return !ids && classes.every((c) => el.classes.includes(c));
}

/** WCAG relative luminance of { r, g, b } 0–255. */
const luminance = ({ r, g, b }) => {
  const lin = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

/** The WCAG contrast of two opaque colours. */
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** `top` with the alpha `alpha` over the opaque `ground`. */
const over = (top, alpha, ground) => Object.fromEntries(['r', 'g', 'b'].map((k) => [k, top[k] * alpha + ground[k] * (1 - alpha)]));

const hex = (c) => `#${['r', 'g', 'b'].map((k) => Math.round(c[k]).toString(16).padStart(2, '0')).join('')}`;

/** An opacity (`.9`, `90%`), or null. */
const opacityOf = (value) => {
  const m = value.trim().match(/^([-+]?(?:\d+\.?\d*|\.\d+))(%)?$/);
  return m ? Math.min(1, Math.max(0, parseFloat(m[1]) / (m[2] ? 100 : 1))) : null;
};

/**
 * The problems of the stamps' contrast on a product page (THE STAMPS, above): « MEASURED »
 * ([data-stamp]) and « SPECIMEN » ([data-specimen]). Without a stamp on the page, none.
 * @param {string} html the page
 * @param {string} css the site's stylesheets and the page's own styles
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function stampContrastProblems(html, css, where) {
  const problems = [];
  const rules = cssRules(css);
  // The declarations that may apply to the element at `i` of `path`: every rule with a selector
  // whose subject compound matches it and whose other compounds match its ancestors, in order (a
  // sibling's compound, `+` or `~`, is not known here: taken as matching).
  const on = (el, i, path) =>
    rules.flatMap((r) =>
      r.selectors.some((s) => {
        const { compound, pseudo } = subject(unscoped(s));
        if (pseudo || !matches(compound, el)) return false;
        const parts = unscoped(s).split(/\s+/);
        parts.pop();
        let at = i - 1;
        let sibling = false;
        for (let k = parts.length - 1; k >= 0; k--) {
          const part = parts[k];
          if (part === '+' || part === '~') {
            sibling = true;
            continue;
          }
          if (part === '>') continue;
          if (sibling) {
            sibling = false;
            continue;
          }
          while (at >= 0 && !matches(part, path[at])) at--;
          if (at < 0) return false;
          at--;
        }
        return true;
      })
        ? r.declarations
        : [],
    );
  const unreadable = new Set();
  const read = (value, what) => {
    const c = colourOf(value);
    if (!c) unreadable.add(`${what} ${value}`);
    return c;
  };
  for (const { attribute, word } of STAMPS) {
    for (const el of pathsWithin(html, attribute)) {
      const declared = el.path.map(on);
      // The text's colours: the element's own, else the nearest ancestor's (inherited), the page's ink by default.
      let colours = [];
      for (let i = declared.length - 1; i >= 0 && !colours.length; i--) {
        colours = declared[i].filter((d) => d.property === 'color' && !/^(inherit|currentcolor|unset)$/i.test(d.value)).map((d) => read(d.value, 'colour'));
      }
      if (!colours.length) colours = [parseColour(PALETTE.ink)];
      // The opacity: the product along the path, each element at its lowest.
      let alpha = 1;
      for (const ds of declared) {
        const opacities = ds.flatMap((d) => {
          const opacity = (value) => {
            const o = opacityOf(value);
            if (o === null) unreadable.add(`opacity ${value}`);
            return o ?? 1;
          };
          if (d.property === 'opacity') return [opacity(d.value)];
          if (d.property === 'filter') return [...d.value.matchAll(/opacity\(([^)]*)\)/gi)].map((f) => opacity(f[1]));
          return [];
        });
        if (opacities.length) alpha *= Math.min(...opacities);
      }
      // The ground: the nearest opaque background along the path, the translucent ones over it; the cream by default.
      let ground = parseColour(PALETTE.cream);
      const layers = [];
      for (let i = declared.length - 1; i >= 0; i--) {
        const grounds = declared[i].filter((d) => /^background(-color)?$/.test(d.property) && !WIDE.test(d.value)).map((d) => read(d.value, 'background'));
        if (!grounds.length) continue;
        const c = grounds[grounds.length - 1];
        if (!c) break;
        if (c.a === 0) continue;
        layers.unshift(c);
        if (c.a === 1) break;
      }
      if (layers[0]?.a === 1) ground = layers.shift();
      for (const l of layers) ground = over(l, l.a, ground);
      for (const c of colours.filter(Boolean)) {
        const seen = over(c, c.a * alpha, ground);
        const ratio = contrast(seen, ground);
        if (ratio < STAMP_CONTRAST - 1e-9) {
          const name = el.classes.length ? `.${el.classes.join('.')}` : `<${el.tag}>`;
          problems.push(`${where}: the « ${word} » stamp's text (${name}) is ${hex(seen)} on ${hex(ground)}, ${ratio.toFixed(2)}:1 — under ${STAMP_CONTRAST}:1 (its colour ${hex(c)}${alpha < 1 ? ` at opacity ${+alpha.toFixed(3)}` : ''}${c.a < 1 ? ` with alpha ${+c.a.toFixed(3)}` : ''})`);
        }
      }
    }
    for (const u of unreadable) problems.push(`${where}: the « ${word} » stamp's ${u} cannot be read: its contrast cannot be checked`);
    unreadable.clear();
  }
  return problems;
}

// --- The pills of the file status ----------------------------------------------------------------

/** The declarations of the rules naming exactly `selector` (scope dropped, `::before` with two colons), outside any at-rule. */
const declarationsOf = (rules, selector) =>
  rules.filter((r) => r.at.length === 0 && r.selectors.some((s) => unscoped(s).replace(/(?<!:):(before|after)\b/g, '::$1') === selector)).flatMap((r) => r.declarations);

/**
 * The problems of the pills' contrast in the CSS a product page with a file status is served with
 * (THE PILLS OF THE FILE STATUS, above).
 * @param {string} css the site's stylesheets and the page's own styles
 * @param {{ r: number, g: number, b: number }} rust the lightest pixel of the rusty tile as dist/ serves it
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function pillContrastProblems(css, rust, where) {
  const problems = [];
  const rules = cssRules(css);
  const base = declarationsOf(rules, '.state');
  const paper = parseColour(PALETTE.paper);
  for (const state of PILL_STATES) {
    const own = declarationsOf(rules, `.state-${state}`);
    const before = declarationsOf(rules, `.state-${state}::before`);
    const colourValue = [...base, ...own].filter((d) => d.property === 'color').pop()?.value ?? null;
    const text = colourValue === null ? parseColour(PALETTE.ink) : colourOf(colourValue);
    if (!text || text.a !== 1) {
      problems.push(`${where}: the « ${state} » pill's text colour ${colourValue} cannot be read as an opaque colour: its contrast cannot be checked`);
      continue;
    }
    // Its grounds: every colour of its backgrounds, the rusty tile at its lightest pixel, the paper
    // where they leave it (a transparent stop, no background at all).
    const grounds = [];
    let bare = true;
    for (const d of [...base, ...own, ...before]) {
      if (!/^background(-color|-image)?$/.test(d.property) || WIDE.test(d.value)) continue;
      bare = false;
      const urls = [...d.value.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)].map((u) => u[1]);
      for (const url of urls) {
        if (url === RUST_TILE) grounds.push({ name: `the rusty tile's lightest pixel ${hex(rust)}`, colour: rust });
        else problems.push(`${where}: the « ${state} » pill lies on the texture ${url}, which cannot be read: its contrast cannot be checked`);
      }
      const rest = d.value.replace(/url\([^)]*\)/gi, ' ');
      for (const token of rest.match(/var\(\s*--[\w-]+\s*\)|#[0-9a-f]{3,8}\b|\btransparent\b|(?:rgba?|hsla?)\([^)]*\)/gi) ?? []) {
        const c = colourOf(token);
        if (!c) problems.push(`${where}: the « ${state} » pill's ground ${token} cannot be read: its contrast cannot be checked`);
        else if (c.a === 0) grounds.push({ name: 'the paper of the card, where its ground is transparent', colour: paper });
        else if (c.a < 1) problems.push(`${where}: the « ${state} » pill's ground ${token} is translucent: its contrast cannot be checked`);
        else grounds.push({ name: hex(c), colour: c });
      }
    }
    if (bare) grounds.push({ name: 'the paper of the card', colour: paper });
    for (const g of grounds) {
      const ratio = contrast(text, g.colour);
      if (ratio < PILL_CONTRAST - 1e-9) problems.push(`${where}: the « ${state} » pill's text ${colourValue ?? 'ink'} is ${ratio.toFixed(2)}:1 on ${g.name}, under ${PILL_CONTRAST}:1`);
    }
  }
  return problems;
}

// --- The tables ----------------------------------------------------------------------------------

/**
 * The problems of the tables of a product page (THE TABLES, above).
 * @param {string} html the page
 * @param {string} where the page, for the messages
 * @returns {string[]}
 */
export function tableProblems(html, where) {
  const problems = [];
  const tables = [...html.matchAll(/<table\b([^>]*)>([\s\S]*?)<\/table>/gi)];
  for (const [, attrText, inner] of tables) {
    const attrs = attributesOf(attrText);
    if (!/<th\b/i.test(inner)) problems.push(`${where}: a table${attrs.id ? ` (#${attrs.id})` : ''} has no header cell (<th>): a screen reader reads its columns unnamed`);
  }
  // The « File status » table: a name of its own.
  const section = html.match(/<section\b[^>]*\bdata-file-status\b[^>]*>([\s\S]*?)<\/section>/i);
  if (section) {
    const table = section[1].match(/<table\b([^>]*)>([\s\S]*?)<\/table>/i);
    if (!table) problems.push(`${where}: the « File status » section holds no <table>`);
    else {
      const attrs = attributesOf(table[1]);
      const caption = table[2].match(/<caption\b[^>]*>([\s\S]*?)<\/caption>/i);
      const labelled = (attrs['aria-labelledby'] ?? '')
        .split(/\s+/)
        .filter(Boolean)
        .map((id) => html.match(new RegExp(`<([a-z][a-z0-9-]*)\\b[^>]*\\sid="${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>([\\s\\S]*?)</\\1>`, 'i')))
        .some((m) => m && textOf(m[2]));
      const named = (caption && textOf(caption[1])) || (attrs['aria-label'] ?? '').trim() || labelled;
      if (!named) problems.push(`${where}: the « File status » table has no name of its own (a <caption>, an aria-label, or an aria-labelledby to an element with text): a screen reader announces an unnamed table`);
    }
  }
  return problems;
}
