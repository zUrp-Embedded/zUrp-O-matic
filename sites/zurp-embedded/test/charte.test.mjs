// The tests of the guard of the charte rév. C in the built styles (scripts/lib/check-charte.mjs):
// COL-01, the 12 tokens, no dark theme, no parallel palette; TYPO-01, the families, the width, the
// weights and the font request.
//
// Run with `npm test`. The CSS below is written as Astro minifies it (scope attributes, no spaces, the
// minifier's colours: `#0000008c` for `rgba(0,0,0,.55)`); the sources of src/ are read as well, and
// scripts/check-dist.mjs runs the same checks on the real dist/.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  FONTS,
  PALETTE,
  PALETTE_EXCEPTIONS,
  STRETCH,
  colourLiterals,
  colourProblems,
  darkSchemePageProblems,
  darkThemeProblems,
  fontProblems,
  fontRequestProblems,
  parseColour,
  tokenProblems,
} from '../scripts/lib/check-charte.mjs';
import { inlineStyles } from '../scripts/lib/check-style.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LAYOUT = join(ROOT, 'src', 'layouts', 'V2Layout.astro');

/** The <style> of every component and page of src/ (the images' routes, src/pages/brand/, draw no CSS). */
function sourceStyles() {
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
  return walk(join(ROOT, 'src'))
    .filter((f) => f.endsWith('.astro'))
    .map((f) => ({ file: relative(ROOT, f), css: inlineStyles(readFileSync(f, 'utf8')) }))
    .filter(({ css }) => css.trim());
}

const ROOT_RULE = `:root{${Object.entries(PALETTE).map(([n, v]) => `--${n}:${v}`).join(';')};--font-body:"IBM Plex Sans",system-ui,sans-serif;--font-display:"Archivo","IBM Plex Sans",sans-serif;--font-mono:"IBM Plex Mono","SF Mono",Menlo,monospace}`;

test('1. the 12 tokens: each declared on :root at its exact value; one missing, changed, translucent or only under a @media fails', () => {
  const tokens = (css) => tokenProblems(css, 'p').join('\n');
  assert.deepEqual(Object.keys(PALETTE), ['cream', 'paper', 'manila', 'row', 'ink', 'ink-soft', 'ink-softer', 'brown', 'brown-light', 'orange', 'mustard', 'vermilion']);
  assert.deepEqual(Object.values(PALETTE), ['#efe6d0', '#f4ecd8', '#e3c98f', '#e9ddc0', '#2b1a0e', '#6b5236', '#5c4630', '#4a2e1b', '#7a4a26', '#e8641b', '#d29a2c', '#a33d0a']);
  assert.equal(tokens(ROOT_RULE), '');
  // The layout's own palette, as its source writes it.
  assert.equal(tokens(inlineStyles(readFileSync(LAYOUT, 'utf8'))), '', 'src/layouts/V2Layout.astro');
  // Another writing of the same value is the same token.
  assert.equal(tokens(ROOT_RULE.replace('--cream:#efe6d0', '--cream:#EFE6D0').replace('--ink:#2b1a0e', '--ink:rgb(43 26 14)')), '');
  for (const [name, value] of Object.entries(PALETTE)) {
    assert.match(tokens(ROOT_RULE.replace(`--${name}:${value};`, '').replace(`--${name}:${value}}`, '}')), new RegExp(`\`--${name}\` is not declared on :root`), `--${name} missing`);
    assert.match(tokens(ROOT_RULE.replace(`--${name}:${value}`, `--${name}:#123456`)), new RegExp(`\`--${name}\` is "#123456" .* expected ${value}`), `--${name} changed`);
  }
  assert.match(tokens(ROOT_RULE.replace('--ink:#2b1a0e', '--ink:#2b1a0e8c')), /`--ink` is "#2b1a0e8c"/);
  // A token given another value anywhere later, or declared only under a condition.
  assert.match(tokens(`${ROOT_RULE}@media (max-width:640px){:root{--orange:#ff6a00}}`), /`--orange` is "#ff6a00"/);
  assert.match(tokens(`${ROOT_RULE.replace('--paper:#f4ecd8;', '')}@media (min-width:1px){:root{--paper:#f4ecd8}}`), /`--paper` is not declared on :root/);
});

test('2. no dark theme: a @media on prefers-color-scheme: dark, a color-scheme naming dark, light-dark(), a <meta name="color-scheme"> naming dark fail; the ink block of code does not', () => {
  const dark = (css) => darkThemeProblems(css, 'x.css').join('\n');
  assert.equal(dark(`${ROOT_RULE}html{color-scheme:light}.install[data-astro-cid-p] pre[data-astro-cid-p]{background:var(--ink);color:var(--cream)}@media (prefers-reduced-motion:reduce){.a{transition:none}}`), '');
  assert.match(dark('@media (prefers-color-scheme:dark){:root{--cream:#15171c}}'), /`@media \(prefers-color-scheme:dark\)` — a dark theme/);
  assert.match(dark('@media (prefers-color-scheme: dark){}'), /a dark theme/);
  assert.match(dark('@media screen and (min-width:1px) and (prefers-color-scheme:dark){.a{color:var(--cream)}}'), /a dark theme/);
  assert.match(dark('@media not (prefers-color-scheme:light){.a{color:var(--cream)}}'), /a dark theme/);
  assert.match(dark('@import url(dark.css) (prefers-color-scheme:dark);.a{color:var(--ink)}'), /`@import url\(dark\.css\) \(prefers-color-scheme:dark\)` — a dark theme/);
  assert.match(dark('html{color-scheme:light dark}'), /color-scheme: light dark/);
  assert.match(dark(':root{color-scheme:dark}'), /color-scheme: dark/);
  assert.match(dark('.a{color:light-dark(var(--ink),var(--cream))}'), /light-dark\(\)/);
  assert.match(darkThemeProblems(inlineStyles('<p style="color-scheme:only dark"></p>'), 'p').join('\n'), /color-scheme: only dark/);
  const page = (meta) => `<html><head><meta charset="UTF-8">${meta}<meta name="theme-color" content="#4A2E1B"></head></html>`;
  assert.deepEqual(darkSchemePageProblems(page('<meta name="color-scheme" content="light">'), 'p'), []);
  assert.match(darkSchemePageProblems(page('<meta name="color-scheme" content="light dark">'), 'p').join('\n'), /content="light dark"/);
  // The layout's source: light, and no dark theme.
  assert.equal(dark(inlineStyles(readFileSync(LAYOUT, 'utf8'))), '');
});

test('3. no parallel palette: every literal colour is one of the 12 (opaque) or an exception, compared by value; the exceptions are named and give their reason', () => {
  const colours = (css) => colourProblems(css, 'x.css').join('\n');
  // The tokens themselves, their variables, a token written out, no colour at all.
  assert.equal(colours(ROOT_RULE), '');
  assert.equal(colours('.a[data-astro-cid-x]{color:var(--brown);background:var(--orange);border:1.5px solid var(--brown-light)}.b{color:#4a2e1b;outline:2px solid #E8641B}'), '');
  assert.equal(colours('.a{background:transparent;color:currentColor;border-color:inherit;outline-color:#0000;fill:currentcolor}'), '');
  assert.equal(colours('.a{background:url(data:image/svg+xml;utf8,<svg fill="red"/>)}.b::after{content:"red"}.c{font-family:var(--font-mono);grid-template-areas:"tan navy"}'), '');
  // The exceptions, as the source writes them and as the minifier may.
  assert.equal(colours('.shell-full .shell-plate{filter:drop-shadow(0 1px 1px rgba(0,0,0,.55)) drop-shadow(4px 8px 12px rgba(0,0,0,.45))}'), '');
  assert.equal(colours('.shell-full .shell-plate{filter:drop-shadow(0 1px 1px #0000008c) drop-shadow(4px 8px 12px #00000073)}'), '');
  assert.equal(colours('.shell-compact{box-shadow:0 6px 12px -6px rgba(43,26,14,.55)}.shell-compact{box-shadow:0 6px 12px -6px #2b1a0e8c}'), '');
  // The shell's rules exactly as the build of main writes them (dist/_astro/V2Layout.*.css).
  assert.equal(colours('.shell-full .shell-plate{filter:drop-shadow(0 1px 1px #0000008c)drop-shadow(4px 8px 12px #00000073)}.shell-compact{z-index:50;background:var(--brown);color:var(--cream);top:0;left:0;right:0;box-shadow:0 6px 12px -6px #2b1a0e8c}.shell-compact .shell-plate{filter:drop-shadow(0 1px 1px #0009)drop-shadow(2px 3px 5px #00000073)}'), '');
  assert.match(colours('.a{filter:drop-shadow(0 1px 1px #f009)}'), /the colour #f009 \(rgba\(255,0,0,0\.6\)\)/);
  // The hatching of an entry out of scope: --brown made translucent by color-mix(), the one place.
  assert.equal(colours('.state-out-of-scope[data-astro-cid-f]{background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--brown) 16%,transparent) 0 3px,transparent 3px 7px)}'), '');
  assert.deepEqual(PALETTE_EXCEPTIONS.map((e) => e.name), ['black shadow', 'ink shadow', 'brown hatching']);
  for (const e of PALETTE_EXCEPTIONS) assert.ok(e.reason && e.where, `${e.name}: its reason and where it is used`);
  assert.deepEqual(PALETTE_EXCEPTIONS.slice(0, 2).map((e) => e.properties), [['box-shadow', 'text-shadow', 'filter'], ['box-shadow', 'text-shadow', 'filter']], 'the shadows: a shadow, nothing else');
  assert.match(PALETTE_EXCEPTIONS[2].reason, /^à arbitrer/);
  assert.deepEqual(PALETTE_EXCEPTIONS.map((e) => e.selectors), [['.shell-full .shell-plate', '.shell-compact .shell-plate'], ['.shell-compact'], ['.state-out-of-scope']]);
  // Each exception holds at its place only: the same colour, in the same property, elsewhere fails —
  // a card's shadow is not the plate's (charte § 3: no card shadows).
  for (const css of [
    '.card[data-astro-cid-z]{box-shadow:0 2px 8px #0000004d}',
    '.card{box-shadow:0 2px 6px rgba(0,0,0,.2)}',
    '.card{text-shadow:0 1px 0 #2b1a0e40}',
    '.tile[data-astro-cid-t] .poster[data-astro-cid-t]{filter:drop-shadow(0 1px 1px #0000008c)}',
    '.shell-plate{filter:drop-shadow(0 1px 1px #0000008c)}',
    '.shell-compact-inner{box-shadow:0 6px 12px -6px #2b1a0e8c}',
    '.shell-compact .shell-plate,.card{filter:drop-shadow(0 1px 1px #0009)}',
    '.panel{background:color-mix(in srgb,var(--brown) 16%,transparent)}',
    '.anything{background:linear-gradient(color-mix(in srgb,var(--brown) 40%,transparent),transparent)}',
    '.state-out-of-scope[data-astro-cid-f]{background:color-mix(in srgb,var(--brown) 40%,transparent)}',
    '.state-out-of-scope{box-shadow:0 1px 2px #0000008c}',
  ]) assert.match(colours(css), /neither one of the 12 values .* nor an exception of the palette/, css);
  // The places themselves, scoped by Astro, under a @media, the hatching as the minifier could write it.
  assert.equal(colours('@media (width<=640px){.shell-compact[data-astro-cid-h] .shell-plate[data-astro-cid-h]{filter:drop-shadow(0 1px 1px #0009)}}.state-out-of-scope[data-astro-cid-f]{background:repeating-linear-gradient(135deg,#4a2e1b29 0 3px,transparent 3px 7px)}'), '');
  // A colour animated by @keyframes is read as well.
  assert.match(colours('@keyframes pulse{0%{background:var(--cream)}to{background:#ff0000}}'), /`to` has the colour #ff0000/);
  // A hatching in another token, or in another property, or the brown at another place is not one.
  assert.match(colours('.a{background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--orange) 16%,transparent) 0 3px,transparent 3px 7px)}'), /the colour color-mix\(in srgb,var\(--orange\) 16%,transparent\) \(rgba\(232,100,27,0\.16\)\)/);
  assert.match(colours('.a{color:color-mix(in srgb,var(--brown) 16%,transparent)}'), /in color/);
  assert.match(colours('.a{background:color-mix(in srgb,var(--x) 16%,transparent)}'), /\(unreadable\)/);
  assert.equal(colours('.a{background:color-mix(in srgb,var(--brown),var(--brown))}'), '');
  // Every literal colour form, out of the palette.
  for (const [css, text] of [
    ['.a{color:#ff0000}', '#ff0000'],
    ['.a{color:#f00}', '#f00'],
    ['.a{background:red}', 'red'],
    ['.a{background:Tomato}', 'Tomato'],
    ['.a{border:1px solid rgb(255 0 0)}', 'rgb(255 0 0)'],
    ['.a{color:rgba(233,100,27,.9)}', 'rgba(233,100,27,.9)'],
    ['.a{color:hsl(20 80% 50%)}', 'hsl(20 80% 50%)'],
    ['.a{color:hsla(20,80%,50%,.5)}', 'hsla(20,80%,50%,.5)'],
    ['.a{color:oklch(60% .15 40)}', 'oklch(60% .15 40)'],
    ['.a{color:color-mix(in srgb,var(--ink) 50%,var(--cream))}', 'color-mix(in srgb,var(--ink) 50%,var(--cream))'],
    ['.a{color:CanvasText}', 'CanvasText'],
    ['.a{background:linear-gradient(#efe6d0,#15171c)}', '#15171c'],
    ['[style]{color: #123}', '#123'],
  ]) assert.ok(colours(css).includes(`the colour ${text} `), `${css}: ${colours(css)}`);
  // A token's colour made translucent, or a shadow in another property, or opaque, is no exception.
  assert.match(colours('.a{background:#2b1a0e8c}'), /the colour #2b1a0e8c .* in background/);
  assert.match(colours('.a{background:rgba(0,0,0,.55)}'), /in background/);
  assert.match(colours('.a{box-shadow:0 1px 2px #000}'), /the colour #000 \(rgba\(0,0,0,1\)\)/);
  assert.match(colours('.a{box-shadow:0 1px 2px rgba(10,10,10,.5)}'), /rgba\(10,10,10,0\.5\)/);
  // A token of its own: a custom property holding a colour, outside the 12.
  assert.match(colours(':root{--accent:#e8641b}'), /`--accent` .* a colour token outside the 12/);
  assert.match(colours(':root{--shadow:#15171c}'), /`--shadow` .* a colour token outside the 12/);
  assert.equal(colours(':root{--shell-p:0;--accent:var(--orange)}'), '');
  // The value of a colour, whatever its writing.
  assert.deepEqual(parseColour('#0000008c'), { r: 0, g: 0, b: 0, a: 140 / 255 });
  assert.deepEqual(parseColour('rgb(43 26 14/55%)'), { r: 43, g: 26, b: 14, a: 0.55 });
  assert.deepEqual(colourLiterals('0 0 0 1px var(--brown),inset 0 0 #0000').length, 0);
  // Every <style> of src/: the site's sources keep the rule.
  for (const { file, css } of sourceStyles()) assert.equal(colours(css), '', file);
});

test('4. the families: each font-family is one of the three stacks, written out or through its variable, which holds it; any other fails', () => {
  const fonts = (css) => fontProblems(css, 'x.css').join('\n');
  assert.equal(fonts(ROOT_RULE), '');
  assert.equal(fonts('html{font-family:var(--font-body)}.a[data-astro-cid-x]{font-family:var(--font-mono)}h1{font-family:var(--font-display)}button{font-family:inherit}'), '');
  assert.equal(fonts(".a{font-family:'IBM Plex Mono','SF Mono',Menlo,monospace}.b{font-family:Archivo,IBM Plex Sans,sans-serif}"), '');
  assert.equal(fonts('.a{font:600 14px/1.4 var(--font-mono)}.b{font:inherit}'), '');
  assert.deepEqual(Object.values(FONTS).map((f) => f.stack), ["'Archivo', 'IBM Plex Sans', sans-serif", "'IBM Plex Sans', system-ui, sans-serif", "'IBM Plex Mono', 'SF Mono', Menlo, monospace"]);
  assert.match(fonts('.a{font-family:Georgia,serif}'), /font-family: Georgia,serif — not one of the charte's three/);
  assert.match(fonts('.a{font-family:"Black Ops One",sans-serif}'), /not one of the charte's three/);
  assert.match(fonts('.a{font-family:"IBM Plex Mono",monospace}'), /not one of the charte's three/);
  assert.match(fonts('.a{font-family:var(--font-stencil)}'), /not one of the charte's three/);
  // A variable's fallback is a family too.
  assert.match(fonts('.a{font-family:var(--font-display,Georgia)}'), /font-family: var\(--font-display,Georgia\) — not one of the charte's three/);
  assert.equal(fonts('.a{font-family:var(--font-mono,"IBM Plex Mono","SF Mono",Menlo,monospace)}'), '');
  assert.match(fonts('.a{font:14px/1.2 Eurostile,sans-serif}'), /the family Eurostile,sans-serif in font:/);
  assert.match(fonts(':root{--font-display:"Eurostile",sans-serif}'), /sets --font-display to "Eurostile",sans-serif, expected the charte's stack/);
  for (const { file, css } of sourceStyles()) assert.equal(fonts(css), '', file);
});

test('5. the width: each font-stretch is 125 %, or between 112 % and 118 %; any other fails', () => {
  const fonts = (css) => fontProblems(css, 'x.css').join('\n');
  assert.deepEqual(STRETCH, { titles: 125, components: [112, 118] });
  assert.equal(fonts('h1{font-family:var(--font-display);font-stretch:125%;font-weight:800}.slip .factor{font-family:var(--font-display);font-stretch:112%;font-weight:800}.x{font-stretch:118%}.y{font-stretch:expanded}.z{font-stretch:semi-expanded}.w{font-stretch:inherit}'), '');
  for (const value of ['100%', '111%', '119%', '124%', '150%', 'normal', 'condensed', 'extra-expanded']) {
    assert.match(fonts(`.a{font-stretch:${value}}`), new RegExp(`font-stretch: ${value} — the charte admits 125% or 112–118%`), value);
  }
  assert.match(fonts('.a{font-width:100%}'), /font-width: 100%/);
  assert.match(fonts('.a{font-variation-settings:"wdth" 100}'), /font-variation-settings: 100%/);
  assert.match(fonts('.a{font:condensed 800 20px var(--font-display)}'), /font: condensed/);
});

test('6. the weights: Archivo in 800–900, IBM Plex Sans and IBM Plex Mono in 400–600, a rule without its family in either; the font request of a page loads them', () => {
  const fonts = (css) => fontProblems(css, 'x.css').join('\n');
  assert.equal(fonts('h1{font-family:var(--font-display);font-weight:800}.b{font-family:var(--font-display);font-weight:900}.c{font-family:var(--font-mono);font-weight:600}.d{font-family:var(--font-body);font-weight:400}.e{font-family:var(--font-mono);font-weight:normal}'), '');
  // A rule without its family: the family comes from the cascade, unresolved — 400–600 or 800–900.
  assert.equal(fonts('.z2-band{font-weight:800}.box dd{font-weight:600}.gap-factor{font-weight:400}.x{font-weight:inherit}'), '');
  for (const [css, message] of [
    ['h1{font-family:var(--font-display);font-weight:700}', /font-weight: 700 — the charte sets Archivo in 800–900/],
    ['h1{font-family:var(--font-display);font-weight:600}', /Archivo in 800–900/],
    ['.c{font-family:var(--font-mono);font-weight:700}', /IBM Plex Mono in 400–600/],
    ['.c{font-family:var(--font-mono);font-weight:800}', /IBM Plex Mono in 400–600/],
    ['.d{font-family:var(--font-body);font-weight:300}', /IBM Plex Sans in 400–600/],
    ['.d{font-family:var(--font-body);font-weight:bold}', /font-weight: bold — the charte sets IBM Plex Sans in 400–600/],
    ['.n{font-weight:700}', /font-weight: 700 — the charte sets 400–600 or 800–900 \(a rule without its family\)/],
    ['.n{font-weight:bold}', /a rule without its family/],
    ['.n{font-weight:bolder}', /font-weight: bolder/],
    ['.n{font-weight:300}', /font-weight: 300/],
    ['.n{font:700 14px var(--font-mono)}', /font: 700 — the charte sets IBM Plex Mono in 400–600/],
    ['.n{font-family:var(--font-display);font-variation-settings:"wght" 700}', /font-variation-settings: 700/],
  ]) assert.match(fonts(css), message, css);

  // The request of the layout, as Astro writes it on every page.
  const layout = readFileSync(LAYOUT, 'utf8');
  const link = layout.match(/<link\s+href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]*)"\s+rel="stylesheet"\s*\/>/);
  assert.ok(link, 'src/layouts/V2Layout.astro: its font request');
  const page = (href) => `<html><head><link rel="preconnect" href="https://fonts.googleapis.com"><link href="${href}" rel="stylesheet"></head></html>`;
  const request = (href) => fontRequestProblems(page(href), 'p').join('\n');
  assert.equal(request(link[1]), '', link[1]);
  assert.equal(request(link[1].replace(/&/g, '&amp;')), '');
  const css2 = 'https://fonts.googleapis.com/css2?';
  const PLEX = 'family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400..600';
  assert.equal(request(`${css2}family=Archivo:wdth,wght@112..125,800..900&${PLEX}`), '');
  assert.equal(request(`${css2}family=Archivo:wdth,wght@125,800;125,900&${PLEX}`), '');
  assert.match(request(`${css2}family=Archivo:wght@400..900&${PLEX}`), /Archivo at weight 800 with its width up to 125/);
  assert.match(request(`${css2}family=Archivo:wdth,wght@62..100,400..900&${PLEX}`), /Archivo at weight 800 with its width up to 125/);
  assert.match(request(`${css2}family=Archivo:wdth,wght@62..125,400..700&${PLEX}`), /Archivo at weight 800 .*\n.*Archivo at weight 900/);
  assert.match(request(`${css2}family=Archivo&${PLEX}`), /Archivo at weight 800/);
  assert.match(request(`${css2}family=Archivo:wdth,wght@62..125,400..900&family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@400..600`), /does not load IBM Plex Mono at weight 600/);
  assert.match(request(`${css2}family=Archivo:wdth,wght@62..125,400..900&family=IBM+Plex+Mono:wght@400;500;600`), /does not load IBM Plex Sans/);
  assert.match(fontRequestProblems('<html><head></head></html>', 'p').join('\n'), /no font request/);
  assert.match(fontRequestProblems(`<html><head><link rel="preload" href="${link[1]}"></head></html>`, 'p').join('\n'), /no font request/);
});
