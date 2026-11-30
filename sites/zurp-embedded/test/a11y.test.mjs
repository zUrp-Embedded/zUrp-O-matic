// The tests of the guard of the charte rév. C, § 10, A11Y-01 and A11Y-02, in the part read without a
// browser (scripts/lib/check-a11y.mjs): the focus ring orange edged with ink on the light grounds, the
// filing tabs never clipped, the « MEASURED » stamp's text at 4.5:1, the tables with their header
// cells and the « File status » table named — the points of the linbench audit of 2026-11-30.
//
// Run with `npm test`. The CSS below is written as Astro minifies it (scope attributes, no spaces);
// the styles of the sources (src/) are read as well, so that a test fails when a source loses a rule;
// scripts/check-dist.mjs runs the same checks on the real dist/.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BROWN_FOCUS, PILL_CONTRAST, PILL_STATES, RING_CONTRAST, STAMP_CONTRAST, brownRingProblems, contrast, fileTabClipProblems, focusRingProblems, pillContrastProblems, stampContrastProblems, tableProblems } from '../scripts/lib/check-a11y.mjs';
import { PALETTE, parseColour } from '../scripts/lib/check-charte.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** The <style> blocks of a source file of src/, as written. */
const styles = (file) => [...readFileSync(resolve(ROOT, file), 'utf8').matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const SOURCES = ['src/layouts/V2Layout.astro', 'src/components/v2/SiteHeader.astro', 'src/components/v2/Footer.astro', 'src/components/v2/PosterTile.astro', 'src/components/v2/Block.astro', 'src/pages/index.astro', 'src/pages/[slug]/index.astro', 'src/components/v2/MeasurementsSection.astro', 'src/components/v2/FileStatusSection.astro'];
const SITE_CSS = SOURCES.map(styles).join('\n');
const token = (name) => parseColour(PALETTE[name]);

// The focus rules as the build writes them.
const RING = 'a:focus-visible,button:focus-visible{outline:2px solid var(--orange);outline-offset:1px;box-shadow:0 0 0 4px var(--ink)}';
const BROWN = '.shell-home:focus-visible{outline:2px solid var(--cream);outline-offset:4px;box-shadow:none}.shell-foot[data-astro-cid-sz7xmlte] a[data-astro-cid-sz7xmlte]:focus-visible{outline-color:var(--cream);outline-offset:3px;box-shadow:none}';
const focus = (css) => focusRingProblems(css, 'p').join('\n');

test('1. the focus ring of the light grounds: orange, edged with ink beyond it — the sources and the build as they are pass', () => {
  assert.equal(focus(SITE_CSS), '', 'the styles of src/ as written');
  assert.equal(focus(RING + BROWN + '.tile[data-astro-cid-t]:hover,.tile[data-astro-cid-t]:focus-visible{color:var(--ink);border-color:var(--orange)}'), '');
  // The contrasts the ring is chosen for: the orange alone fails 3:1 on the light grounds, the ink passes.
  for (const ground of ['cream', 'paper', 'row', 'manila']) {
    assert.ok(contrast(token('orange'), token(ground)) < 3, `orange on ${ground}`);
    assert.ok(contrast(token('ink'), token(ground)) > 10, `ink on ${ground}`);
  }
  assert.equal(contrast(token('ink'), token('cream')).toFixed(2), '13.45');
  assert.equal(contrast(token('ink'), token('manila')).toFixed(2), '10.36');
});

test('2. the ring that loses its ink edge fails: no shadow, a shadow in another colour, blurred, or under the orange', () => {
  // The ring of before the audit: orange alone, 2.70:1 on the cream.
  assert.match(focus('a:focus-visible,button:focus-visible{outline:2px solid var(--orange);outline-offset:3px}' + BROWN), /`a:focus-visible` lost the ink edge/);
  assert.match(focus('a:focus-visible,button:focus-visible{outline:2px solid var(--orange);outline-offset:3px}' + BROWN), /`button:focus-visible` lost the ink edge/);
  assert.match(focus(RING.replace('var(--ink)', 'var(--brown)') + BROWN), /lost the ink edge/);
  assert.match(focus(RING.replace('0 0 0 4px', '0 0 2px 4px') + BROWN), /lost the ink edge/);
  assert.match(focus(RING + 'a:focus-visible{box-shadow:none}' + BROWN), /`a:focus-visible` lost the ink edge/, 'a later rule drops it');
  // The ink hidden under the orange (offset 1 + width 2 = 3 px): no edge around it.
  assert.match(focus(RING.replace('4px var(--ink)', '3px var(--ink)') + BROWN), /does not reach 1 px beyond its orange ring/);
  assert.match(focus(RING.replace('outline-offset:1px', 'outline-offset:3px') + BROWN), /does not reach 1 px beyond/);
  // The ink written out is the ink.
  assert.equal(focus(RING.replace('var(--ink)', '#2b1a0e') + BROWN), '');
  // The orange stays the identity: another colour, a thinner or a dashed ring fail.
  assert.match(focus(RING.replace('var(--orange)', 'var(--vermilion)') + BROWN), /expected a solid orange ring/);
  assert.match(focus(RING.replace('2px solid', '1px solid') + BROWN), /expected a solid orange ring/);
  assert.match(focus(RING.replace('solid', 'dashed') + BROWN), /expected a solid orange ring/);
  assert.match(focus(BROWN), /no rule draws the focus ring of `a:focus-visible`/);
  // In a @media only, it is not the site's ring.
  assert.match(focus(`@media (min-width:1px){${RING}}` + BROWN), /no rule draws the focus ring/);
});

test('3. no other focus rule redraws the ring; the brown grounds keep theirs, without the ink edge', () => {
  assert.deepEqual(BROWN_FOCUS.map((b) => [b.selector, b.token]), [['.shell-home:focus-visible', 'cream'], ['.shell-foot a:focus-visible', 'cream']]);
  assert.match(focus(RING + BROWN + '.tile[data-astro-cid-t]:focus-visible{outline:none}'), /`\.tile:focus-visible` redraws the focus ring \(outline: none\)/);
  assert.match(focus(RING + BROWN + '.file-tab[data-astro-cid-x]:focus{box-shadow:0 0 0 2px var(--orange)}'), /`\.file-tab:focus` redraws the focus ring/);
  // The brown grounds: their colour, no shadow.
  assert.match(focus(RING + BROWN.replace('outline:2px solid var(--cream)', 'outline:2px solid var(--orange)')), /`\.shell-home:focus-visible` has the ring colour var\(--orange\), expected var\(--cream\)/);
  // The plate's ring of before ticket #28, the mustard alone: no longer the brown ground's colour.
  assert.match(focus(RING + BROWN.replace('outline:2px solid var(--cream)', 'outline:2px solid var(--mustard)')), /`\.shell-home:focus-visible` has the ring colour var\(--mustard\), expected var\(--cream\)/);
  assert.match(focus(RING + BROWN.replace('outline-color:var(--cream)', 'outline-color:var(--orange)')), /`\.shell-foot a:focus-visible` has the ring colour/);
  assert.match(focus(RING + BROWN.replace('outline-offset:4px;box-shadow:none', 'outline-offset:4px')), /`\.shell-home:focus-visible` does not drop the light grounds' ink edge/);
  assert.match(focus(RING + BROWN.replace('outline-offset:3px;box-shadow:none', 'outline-offset:3px')), /`\.shell-foot a:focus-visible` does not drop/);
  assert.match(focus(RING + BROWN.replace('outline-offset:4px;box-shadow:none', 'outline-offset:4px;box-shadow:0 0 0 7px var(--ink)')), /draws a shadow .* on the brown/);
});

// The filing tabs as the build writes them (ticket #29): edged and rounded, nothing on ::before.
const TABS =
  '.file-tabs[data-astro-cid-x]{display:flex;flex-wrap:wrap;gap:8px}' +
  '.file-tab[data-astro-cid-x]{padding:6px 12px;border:1.5px solid var(--brown);border-radius:4px;color:var(--brown);font-family:var(--font-display);font-stretch:112%;font-weight:800;font-size:14px;text-transform:uppercase;text-decoration:none;white-space:nowrap}' +
  '.file-tab[data-astro-cid-x]:hover{color:var(--ink);text-decoration:underline}.file-tab-repo[data-astro-cid-x]{background-color:var(--brown)}.file-tab-repo[data-astro-cid-x],.file-tab-repo[data-astro-cid-x]:hover{color:var(--cream)}';
const tabs = (css) => fileTabClipProblems(css, 'p').join('\n');

test('4. the filing tabs: never clipped, so a focused tab shows its whole ring', () => {
  assert.equal(tabs(SITE_CSS), '', 'the styles of src/ as written');
  assert.equal(tabs(TABS), '');
  // The tab of before the audit: the link itself clipped, its ring with it.
  assert.match(tabs(TABS + '.file-tab[data-astro-cid-x]{clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 100%,0 100%)}'), /`\.file-tab` clips a filing tab \(clip-path/);
  assert.match(tabs(TABS + '.file-tab[data-astro-cid-x]:focus-visible{clip-path:inset(0)}'), /clips a filing tab/);
  assert.match(tabs(TABS + '.file-tab-repo[data-astro-cid-x]{-webkit-mask-image:linear-gradient(#000,#000)}'), /`\.file-tab-repo` clips a filing tab/);
  assert.match(tabs(TABS + '@media (max-width:640px){.file-tabs[data-astro-cid-x] .file-tab[data-astro-cid-x]{mask:url(#m)}}'), /clips a filing tab/);
  // The row cut: a ring passes it.
  assert.match(tabs(TABS + '.file-tabs[data-astro-cid-x]{overflow:hidden}'), /cuts what passes the row/);
  assert.match(tabs(TABS + '.file-tabs[data-astro-cid-x]{clip-path:inset(0)}'), /clips the row of the filing tabs/);
  // `clip-path: none` clips nothing; a shape on a pseudo-element does not touch the link's ring.
  assert.equal(tabs(TABS + '.file-tab[data-astro-cid-x]{clip-path:none}'), '');
  assert.equal(tabs(TABS + '.file-tab[data-astro-cid-x]:before{clip-path:polygon(8px 0,calc(100% - 8px) 0,100% 100%,0 100%)}'), '');
  // The sources: the tabs of the mock-up, edged and rounded, never clipped (ticket #29).
  const page = styles('src/pages/[slug]/index.astro');
  assert.match(page, /\.file-tab \{[^}]*border: 1\.5px solid var\(--brown\);[^}]*border-radius: 4px;[^}]*font-family: var\(--font-display\);[^}]*font-weight: 800;[^}]*text-transform: uppercase;/);
  assert.doesNotMatch(page, /clip-path/, 'nothing clipped on the page');
});

// A product page's stamp as the build writes it, and its CSS.
const STAMP_PAGE =
  '<!DOCTYPE html><html lang="en"><head><style>.x{}</style></head><body><main class="file" data-astro-cid-a><section class="sect" id="measurements" data-astro-cid-m data-measurements>' +
  '<div class="sect-body" data-astro-cid-m><div class="stamp-place" data-astro-cid-m><div class="measured-stamp" data-astro-cid-m data-stamp>' +
  '<span class="stamp-title" data-astro-cid-m>MEASURED</span><span class="stamp-line" data-astro-cid-m data-stamp-line>2026-11-20 · 3f9c2e1</span></div></div></div></section></main></body></html>';
const PAGE_CSS = 'html{font-family:var(--font-body);background:var(--cream);color:var(--ink)}a:hover{color:var(--brown)}.sect[data-astro-cid-m]{display:flex}.illustrative[data-astro-cid-m]{background:var(--mustard)}';
const STAMP = '.measured-stamp[data-astro-cid-m]{display:flex;border:3px double var(--vermilion);color:var(--vermilion);text-align:center;transform:rotate(-6deg)}.stamp-line[data-astro-cid-m]{margin-top:4px;font-size:13px}';
const stamp = (css, html = STAMP_PAGE) => stampContrastProblems(html, PAGE_CSS + css, 'p').join('\n');

test('5. the « MEASURED » stamp: its text, date and commit line included, at 4.5:1 on its ground at least', () => {
  assert.equal(STAMP_CONTRAST, 4.5);
  assert.equal(stamp(STAMP), '');
  assert.equal(stampContrastProblems(STAMP_PAGE, styles('src/layouts/V2Layout.astro') + styles('src/components/v2/MeasurementsSection.astro'), 'p').join('\n'), '', 'the styles of src/ as written');
  // The vermilion itself: 5.23:1 on the cream.
  assert.equal(contrast(token('vermilion'), token('cream')).toFixed(2), '5.23');
  // The stamp of before the audit: the template's opacity 0.9, #ab4e1e, 4.4:1 — the line and the title both.
  const faded = stamp(STAMP.replace('text-align:center', 'text-align:center;opacity:.9'));
  assert.match(faded, /\(\.stamp-line\) is #ab4e1e on #efe6d0, 4\.4\d:1 — under 4\.5:1 \(its colour #a33d0a at opacity 0\.9\)/);
  assert.match(faded, /\(\.stamp-title\) is #ab4e1e/);
});

test('6. what fades the stamp\'s text fails: an opacity on it or around it, a filter, a mix, a translucent colour, a lighter colour or ground', () => {
  assert.match(stamp(STAMP + '.stamp-place[data-astro-cid-m]{opacity:90%}'), /\(\.stamp-line\) is #ab4e1e/);
  assert.match(stamp(STAMP + '.sect-body[data-astro-cid-m]{opacity:.85}'), /under 4\.5:1/);
  assert.match(stamp(STAMP + '.stamp-line[data-astro-cid-m]{filter:opacity(.8)}'), /\(\.stamp-line\) .* under 4\.5:1/);
  assert.match(stamp(STAMP + '.stamp-line[data-astro-cid-m]{color:color-mix(in srgb,var(--vermilion) 85%,transparent)}'), /\(\.stamp-line\) .* under 4\.5:1 .*with alpha 0\.85/);
  assert.match(stamp(STAMP + '.stamp-line[data-astro-cid-m]{color:color-mix(in srgb,var(--vermilion) 80%,var(--cream))}'), /\(\.stamp-line\) .* under 4\.5:1/);
  assert.match(stamp(STAMP + '.stamp-line[data-astro-cid-m]{color:#a33d0ad9}'), /under 4\.5:1/);
  assert.match(stamp(STAMP + '.stamp-line[data-astro-cid-m]{color:var(--orange)}'), /\(\.stamp-line\) is #e8641b on #efe6d0, 2\.70:1/);
  assert.match(stamp(STAMP + '.stamp-place[data-astro-cid-m]{background:var(--ink-soft)}'), /on #6b5236/);
  // A state counts as well: the worst of the rules is measured.
  assert.match(stamp(STAMP + '.measured-stamp[data-astro-cid-m]:hover{opacity:.5}'), /under 4\.5:1/);
  // A colour or a ground that cannot be read is said, not passed.
  assert.match(stamp(STAMP + '.stamp-line[data-astro-cid-m]{color:var(--stamp-ink)}'), /colour var\(--stamp-ink\) cannot be read/);
  assert.match(stamp(STAMP + '.stamp-place[data-astro-cid-m]{background:linear-gradient(var(--cream),var(--paper))}'), /background linear-gradient.* cannot be read/);
  // What is not on the stamp's path does not count: the notice's mustard, a link's hover, a
  // pseudo-element, what fades in the full header of the home page (`.shell-full-inner>*`).
  assert.equal(stamp(STAMP + '.illustrative[data-astro-cid-m]{opacity:.5}.measured-stamp[data-astro-cid-m]:before{opacity:.2}'), '');
  assert.equal(stamp(STAMP + '.shell-full-inner>*{opacity:calc(1 - var(--shell-p,0))}.shell-full .shell-motto{opacity:.1}'), '');
  // What is on it, through its ancestors, does: a universal or a descendant selector.
  assert.match(stamp(STAMP + '.sect-body>*{opacity:.8}'), /\(\.stamp-line\) .* under 4\.5:1/);
  assert.match(stamp(STAMP + 'main.file .stamp-place .stamp-line{opacity:.8}'), /\(\.stamp-line\) .* under 4\.5:1/);
  assert.match(stamp(STAMP + '.stamp-place[data-astro-cid-m]{opacity:calc(1 - var(--x))}'), /opacity calc\(1 - var\(--x\)\) cannot be read/);
  // A ground of its own: measured on it — the paper passes (5.5:1), the manila does not (4.03:1).
  assert.equal(stamp(STAMP + '.stamp-place[data-astro-cid-m]{background:var(--paper)}'), '');
  assert.match(stamp(STAMP + '.stamp-place[data-astro-cid-m]{background:var(--manila)}'), /is #a33d0a on #e3c98f, 4\.03:1/);
  // A page without the stamp (test data, no measurements): nothing to measure.
  assert.equal(stamp(STAMP + '.measured-stamp{opacity:.5}', STAMP_PAGE.replace(/<div class="stamp-place"[\s\S]*?<\/div><\/div>/, '')), '');
});

// The tables of a product page as the build writes them.
const MEASURES = '<section class="block" id="measurements" aria-labelledby="measurements-title" data-measurements><h2 id="measurements-title" data-section-title>Measurements</h2><table><thead><tr><th scope="col" data-head>QUANTITY</th></tr></thead><tbody><tr data-measure><td>a</td></tr></tbody></table></section>';
const STATUS =
  '<section class="block" id="status" aria-labelledby="status-title" data-block="block" data-file-status><div class="block-band" data-block="band"><span class="block-n" data-block="number">2</span><h2 id="status-title" data-section-title>File status</h2></div><div class="table-wrap">' +
  '<table aria-labelledby="status-title"><thead class="heads"><tr><th scope="col"><span class="unseen">State</span></th><th scope="col"><span class="unseen">Item</span></th></tr></thead>' +
  '<tbody><tr data-file-entry data-state="done"><td class="state-cell"><span class="state state-done" data-state-label>DONE</span></td><td data-entry-text>Driver</td></tr></tbody></table></div></section>';
const page = (body) => `<!DOCTYPE html><html lang="en"><body><main class="file">${body}</main></body></html>`;
const tables = (body) => tableProblems(page(body), 'p').join('\n');

test('7. the tables of a product page: every one with its header cells; the « File status » table named', () => {
  assert.equal(tables(MEASURES + STATUS), '');
  assert.equal(tables(''), '', 'a page without a table');
  // The « File status » table of before the audit: no <th>, named by its section only.
  const before = STATUS.replace(/<thead[\s\S]*?<\/thead>/, '').replace(' aria-labelledby="status-title">', '>');
  assert.match(tables(before), /a table has no header cell \(<th>\)/);
  assert.match(tables(before), /the « File status » table has no name of its own/);
  assert.match(tables(MEASURES.replace(/<thead[\s\S]*?<\/thead>/, '') + STATUS), /a table has no header cell/, 'any table of the page');
  // A name of its own: aria-labelledby to an element with text, an aria-label, or a caption.
  assert.match(tables(STATUS.replace('<table aria-labelledby="status-title">', '<table aria-labelledby="nowhere">')), /has no name of its own/);
  assert.match(tables(STATUS.replace('<table aria-labelledby="status-title">', '<table aria-labelledby="empty">') + '<p id="empty"></p>'), /has no name of its own/);
  assert.equal(tables(STATUS.replace('<table aria-labelledby="status-title">', '<table aria-label="File status">')), '');
  assert.equal(tables(STATUS.replace('<table aria-labelledby="status-title">', '<table><caption>File status</caption>')), '');
  assert.match(tables(STATUS.replace('<table aria-labelledby="status-title">', '<table><caption> </caption>')), /has no name of its own/);
});

// The lightest pixel of the rusty tile, src/assets/matiere/brun-rouille.png; test/texture.test.mjs
// measures the ring on the tile dist/ serves.
const RUST_LIGHTEST = { r: 126, g: 86, b: 59 };
const rings = (css, ground = RUST_LIGHTEST) => brownRingProblems(css, ground, 'p').join('\n');

test('8. the rings on the brown: a solid ring of 2 px at least 3:1 on the lightest pixel of the rusty tile (ticket #28)', () => {
  // The contrasts: the mustard of before fails there, the cream passes (and the brown token is darker than the tile's lightest pixel).
  assert.equal(contrast(token('mustard'), RUST_LIGHTEST).toFixed(2), '2.56');
  assert.equal(contrast(token('cream'), RUST_LIGHTEST).toFixed(2), '5.15');
  assert.ok(contrast(token('mustard'), token('brown')) > RING_CONTRAST, 'the mustard passes on the token, not on the tile');
  assert.equal(rings(RING + BROWN), '');
  assert.equal(rings(SITE_CSS), '', 'the styles of src/ as written');
  // The plate's ring of before: the mustard alone, 2.56:1.
  assert.match(rings(RING + BROWN.replace('outline:2px solid var(--cream)', 'outline:2px solid var(--mustard)')), /`\.shell-home:focus-visible`'s ring \(var\(--mustard\)\) is 2\.56:1 on the lightest pixel of the rusty tile #7e563b, expected at least 3:1/);
  assert.match(rings(SITE_CSS + '.shell-home:focus-visible{outline-color:var(--mustard)}'), /2\.56:1/, 'a later rule');
  assert.match(rings(RING + BROWN.replace('outline-color:var(--cream)', 'outline-color:var(--orange)')), /`\.shell-foot a:focus-visible`'s ring \(var\(--orange\)\) is \d\.\d\d:1/);
  // A thinner or a dotted ring, a colour that cannot be read.
  assert.match(rings(RING + BROWN.replace('outline:2px solid var(--cream)', 'outline:1px solid var(--cream)')), /ring is "1px solid", expected a solid ring of at least 2 px/);
  assert.match(rings(RING + BROWN.replace('outline:2px solid var(--cream)', 'outline:2px dotted var(--cream)')), /expected a solid ring/);
  assert.match(rings(RING + BROWN.replace('outline:2px solid var(--cream)', 'outline:2px solid var(--glow)')), /cannot be read as an opaque colour/);
  // A lighter tile makes the same ring fail: the measure is on the ground given.
  assert.match(rings(RING + BROWN, { r: 200, g: 190, b: 170 }), /is 1\.\d\d:1 on the lightest pixel of the rusty tile #c8beaa/);
});

// The SPECIMEN stamp of a page of test data, as the build writes it (ticket #29).
const SPECIMEN_PAGE = STAMP_PAGE.replace(
  /<div class="measured-stamp"[\s\S]*?<\/div>/,
  '<div class="specimen-stamp" data-astro-cid-m data-specimen><span class="stamp-title" data-astro-cid-m>SPECIMEN</span></div>',
);
const SPECIMEN = '.specimen-stamp[data-astro-cid-m]{display:flex;border:3px double var(--brown-light);color:var(--brown-light);text-align:center;transform:rotate(-6deg)}';

test('9. the « SPECIMEN » stamp (ticket #29): its word at 4.5:1 on its ground at least, measured as MEASURED is; faded or lighter, it fails', () => {
  assert.ok(SPECIMEN_PAGE.includes('data-specimen') && !SPECIMEN_PAGE.includes('data-stamp'));
  assert.equal(stamp(SPECIMEN, SPECIMEN_PAGE), '');
  assert.equal(stampContrastProblems(SPECIMEN_PAGE, styles('src/layouts/V2Layout.astro') + styles('src/components/v2/MeasurementsSection.astro'), 'p').join('\n'), '', 'the styles of src/ as written');
  // The --brown-light of the mock-up: 5.96:1 on the cream, 6.29:1 on the paper.
  assert.equal(contrast(token('brown-light'), token('cream')).toFixed(2), '5.96');
  assert.equal(contrast(token('brown-light'), token('paper')).toFixed(2), '6.29');
  // The mock-up's opacity .9 still passes (5.1:1); at .7 it fails, named SPECIMEN; a lighter colour fails.
  assert.equal(stamp(SPECIMEN.replace('text-align:center', 'text-align:center;opacity:.9'), SPECIMEN_PAGE), '');
  assert.match(stamp(SPECIMEN.replace('text-align:center', 'text-align:center;opacity:.7'), SPECIMEN_PAGE), /the « SPECIMEN » stamp's text \(\.stamp-title\) is #\w{6} on #efe6d0, \d\.\d\d:1 — under 4\.5:1 \(its colour #7a4a26 at opacity 0\.7\)/);
  assert.match(stamp(SPECIMEN + '.specimen-stamp[data-astro-cid-m]{color:var(--mustard)}', SPECIMEN_PAGE), /the « SPECIMEN » stamp's text .* under 4\.5:1/);
  assert.match(stamp(SPECIMEN + '.specimen-stamp[data-astro-cid-m]{color:var(--spec)}', SPECIMEN_PAGE), /the « SPECIMEN » stamp's colour var\(--spec\) cannot be read/);
});

// The pills of the file status as the build writes them (ticket #29).
const PILLS =
  '.state[data-astro-cid-f]{position:relative;display:block;border:1.5px solid var(--brown);border-radius:4px;color:var(--brown);font-family:var(--font-display);font-stretch:112%;font-weight:800;font-size:13px}' +
  '.state-done[data-astro-cid-f]{color:var(--cream)}.state-done[data-astro-cid-f]:before{content:"";position:absolute;inset:0;z-index:-1;background-color:var(--brown);background-image:url(/texture/brun-rouille.webp)}' +
  '.state-in-progress[data-astro-cid-f]{background-color:var(--orange);border-color:var(--orange);color:var(--ink)}' +
  '.state-not-started[data-astro-cid-f]{border-style:dashed}' +
  '.state-out-of-scope[data-astro-cid-f]{border-style:dashed;background-image:repeating-linear-gradient(-45deg,transparent 0 5px,var(--manila) 5px 6.5px)}';
const pills = (css, ground = RUST_LIGHTEST) => pillContrastProblems(css, ground, 'p').join('\n');

test('10. the pills of the file status (ticket #29): the text of each of the four at 4.5:1 at least on each of its grounds — the rusty tile at its lightest pixel, the orange, the paper, the manila of the hatching', () => {
  assert.deepEqual(PILL_STATES, ['done', 'in-progress', 'not-started', 'out-of-scope']);
  assert.equal(PILL_CONTRAST, 4.5);
  assert.equal(pills(PILLS), '');
  assert.equal(pills(styles('src/components/v2/FileStatusSection.astro')), '', 'the styles of src/ as written');
  // The contrasts the pills are chosen for.
  assert.equal(contrast(token('cream'), RUST_LIGHTEST).toFixed(2), '5.15');
  assert.equal(contrast(token('ink'), token('orange')).toFixed(2), '4.99');
  assert.equal(contrast(token('brown'), token('paper')).toFixed(2), '10.51');
  assert.equal(contrast(token('brown'), token('manila')).toFixed(2), '7.67');
  // Done: the mustard on the rust fails on its lightest pixel; a lighter tile makes the cream fail too.
  assert.match(pills(PILLS + '.state-done[data-astro-cid-f]{color:var(--mustard)}'), /the « done » pill's text var\(--mustard\) is 2\.56:1 on the rusty tile's lightest pixel #7e563b, under 4\.5:1/);
  assert.match(pills(PILLS, { r: 200, g: 190, b: 170 }), /the « done » pill's text var\(--cream\) is 1\.\d\d:1 on the rusty tile's lightest pixel #c8beaa/);
  // In progress: the cream of the mock-up's done on the orange fails.
  assert.match(pills(PILLS + '.state-in-progress[data-astro-cid-f]{color:var(--cream)}'), /the « in-progress » pill's text var\(--cream\) is 2\.\d\d:1 on #e8641b/);
  // Not started: the soft ink on nothing but the paper passes; the orange fails.
  assert.match(pills(PILLS + '.state-not-started[data-astro-cid-f]{color:var(--orange)}'), /the « not-started » pill's text var\(--orange\) is 2\.\d\d:1 on the paper of the card/);
  // Out of scope: a hatching in --brown-light under brown text fails; its transparent stops leave the paper.
  assert.match(pills(PILLS.replace('var(--manila) 5px', 'var(--brown-light) 5px')), /the « out-of-scope » pill's text var\(--brown\) is 1\.\d\d:1 on #7a4a26/);
  assert.match(pills(PILLS.replace('var(--manila) 5px', 'var(--ink-soft) 5px')), /the « out-of-scope » pill's text var\(--brown\) is \d\.\d\d:1 on #6b5236/);
  // A texture, a translucent ground, a colour it cannot read: said, never passed.
  assert.match(pills(PILLS + '.state-done[data-astro-cid-f]:before{background-image:url(/texture/papier-carte.webp)}'), /the « done » pill lies on the texture \/texture\/papier-carte\.webp, which cannot be read/);
  assert.match(pills(PILLS + '.state-in-progress[data-astro-cid-f]{background-color:#e8641b80}'), /the « in-progress » pill's ground #e8641b80 is translucent/);
  assert.match(pills(PILLS + '.state-not-started[data-astro-cid-f]{color:var(--pill)}'), /the « not-started » pill's text colour var\(--pill\) cannot be read/);
});
