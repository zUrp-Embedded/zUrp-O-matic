// The tests of the product page in the matter of the mock-up « Bureau chaleureux » v11 (ticket #29):
// the pieces of the measurement slip — byte for byte the human's, served as textures —, the guard of
// the slip (scripts/lib/check-slip.mjs: its perforated strip, its sheet, its title, its bars), the
// spread of the ink on a product page (scripts/lib/check-block.mjs, PRODUCT_INK), the two stamps of
// one size, and what the page's CSS must hold for its top, its table, its pills and a 320 px screen.
// Run with `npm test`; scripts/check-dist.mjs runs the same guards on the real dist/. Tests 8 and 9
// read the dist/ the build wrote (the `## Test` sequence of CLAUDE.md builds first): without dist/,
// they are skipped and say so.
//
// The page and the CSS below are written as Astro builds them (compressed HTML, scope attributes,
// minified CSS); the styles of the sources (src/) are read as well, so that a test fails when a
// source loses a rule.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { SLIP_PIECES, backgroundOf, slipPageProblems, slipStyleProblems } from '../scripts/lib/check-slip.mjs';
import { PRODUCT_INK, PRODUCT_NO_INK, inkProblems } from '../scripts/lib/check-block.mjs';
import { cssRules } from '../scripts/lib/check-style.mjs';
import { SHELL_TEXTURES, texturePath, textureSource } from '../src/lib/shell-textures.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
/** The <style> blocks of a source file of src/, as written. */
const styles = (file) => [...readFileSync(resolve(ROOT, file), 'utf8').matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const PAGE_FILES = ['src/pages/[slug]/index.astro', 'src/components/v2/MeasurementSlip.astro', 'src/components/v2/MeasurementsSection.astro', 'src/components/v2/FileStatusSection.astro'];
const SOURCE_CSS = ['src/layouts/V2Layout.astro', 'src/components/v2/Block.astro', ...PAGE_FILES].map(styles).join('\n');
const SLIP_CSS = styles('src/components/v2/MeasurementSlip.astro');

/** The declarations of the rule `selector` (exactly, outside any at-rule) in `css`, as { property: value }, the last winning. */
const rule = (css, selector) =>
  Object.fromEntries(
    cssRules(css)
      .filter((r) => r.at.length === 0 && r.selectors.includes(selector))
      .flatMap((r) => r.declarations)
      .map((d) => [d.property, d.value]),
  );

// 1 ------------------------------------------------------------------------------------------------
test('1. the pieces of the slip: byte for byte the workshop\'s files (design/matiere/fiche/ of 2026-11-30), served as textures, opaque', async () => {
  // The sha256 of the pieces the human cut in the perforated panel, written here by hand: a piece
  // retouched, re-exported or swapped fails.
  const WORKSHOP = {
    'fiche-perfo-haut.png': 'be595b9b403cf76f53a89af4dfc6bbdd988eb562b9b20acb2847c34e62e8505d',
    'fiche-perfo-pas.png': '0ede6c340ebe0f5e0ec00087fce91572be21cc44a7ac34230574fc79d99b3a55',
    'fiche-perfo-bas.png': '8386f3bc2e52201f7d3e79e6563b7fbbcf4190a81ff0618f98e3f5510485f2d8',
    'fiche-titre.png': '0404128bc384442aaf337418fbe8612b74892ebda5c4e05796463bea064d64ce',
    'fiche-papier.png': 'e609a88689a873dc14bca8532d79bff7dc1127cb89264482c88666666c6b3cad',
    'fiche-barre-brune.png': '31cd3b790f8c2489640edce562dc9f209cf8620fc26c39fd84ee7c64cdd30024',
    'fiche-barre-orange.png': '7947ff6944dce9a6a3598d28a64d28033d40edc63205bf86dc2728b8cded3edf',
  };
  const dir = join(ROOT, 'src', 'assets', 'matiere', 'fiche');
  assert.deepEqual(readdirSync(dir).sort(), Object.keys(WORKSHOP).sort(), 'the seven pieces, nothing else');
  for (const [file, sha256] of Object.entries(WORKSHOP)) {
    assert.equal(createHash('sha256').update(readFileSync(join(dir, file))).digest('hex'), sha256, `src/assets/matiere/fiche/${file}`);
  }
  // Each one a texture of the matter, read in its folder, served at /texture/<id>.webp — the URL the CSS names.
  const pieces = SHELL_TEXTURES.filter((t) => t.dir === 'fiche');
  assert.deepEqual(pieces.map((t) => `${t.id}.png`).sort(), Object.keys(WORKSHOP).sort());
  for (const { id, tile } of pieces) {
    assert.equal(textureSource(id), `src/assets/matiere/fiche/${id}.png`);
    assert.equal(tile, false, `${id}: drawn once, not a tile`);
  }
  assert.deepEqual(Object.values(SLIP_PIECES).sort(), pieces.map((t) => `/${texturePath(t.id)}`).sort());
  // The panel's period: one perforation is 112 px high.
  assert.equal((await sharp(join(dir, 'fiche-perfo-pas.png')).metadata()).height, 112);
  // RGBA files, every pixel opaque: served without an alpha channel (src/pages/texture/[id].webp.ts).
  for (const file of Object.keys(WORKSHOP)) {
    const image = sharp(join(dir, file));
    const [meta, stats] = await Promise.all([image.metadata(), image.stats()]);
    assert.equal(meta.hasAlpha, true, file);
    assert.equal(stats.isOpaque, true, file);
  }
  // Under the weight ceiling of scripts/check-dist.mjs, even the PNG of the sheet.
  assert.ok(statSync(join(dir, 'fiche-papier.png')).size < 600 * 1024);
});

// 2 ------------------------------------------------------------------------------------------------
// The slip's pieces as the build writes them (minified, scoped).
const CSS =
  '.slip-wrap[data-astro-cid-s]{flex:0 1 400px;min-width:0;position:relative;padding:0 6px 6px 0}' +
  '.slip-wrap[data-astro-cid-s]:before{content:"";position:absolute;inset:6px 0 0 6px;background-color:var(--paper);background-image:url(/texture/fiche-papier.webp);background-position:50%;background-size:cover;border:1.5px solid var(--brown-light)}' +
  '.holes[data-astro-cid-s]{flex:none;width:40px;position:relative;background-color:var(--manila);background-image:url(/texture/fiche-perfo-haut.webp),url(/texture/fiche-perfo-bas.webp);background-position:top,bottom;background-size:100% auto;background-repeat:no-repeat}' +
  '.holes[data-astro-cid-s]:before{content:"";position:absolute;left:0;right:0;top:32px;bottom:32px;background-image:url(/texture/fiche-perfo-pas.webp);background-position:0 0;background-size:100% auto;background-repeat:no-repeat round}' +
  '.sheet[data-astro-cid-s]{flex:1;min-width:0;background-color:var(--paper);background-image:url(/texture/fiche-papier.webp);background-position:50%;background-size:cover}' +
  '.slip-title[data-astro-cid-s]{padding:7px 16px;background-color:var(--orange);background-image:url(/texture/fiche-titre.webp);background-position:50%;background-size:100% 100%}' +
  '.fill[data-astro-cid-s]{display:block;height:14px;background-position:50%;background-size:100% 100%}' +
  '.fill-reference[data-astro-cid-s]{background-color:var(--brown);background-image:url(/texture/fiche-barre-brune.webp)}' +
  '.fill-product[data-astro-cid-s]{background-color:var(--orange);background-image:url(/texture/fiche-barre-orange.webp)}';
const slipCss = (css) => slipStyleProblems(css, 'p').join('\n');
const without = (from, to = '') => {
  assert.equal(CSS.split(from).length, 2, `once in the fixture: ${from}`);
  return CSS.replace(from, to);
};

test('2. the perforated strip: its top and bottom pieces on the manila, the perforation repeated round down and never across; a strip without one of its pieces, or a perforation repeated otherwise, fails', () => {
  assert.equal(slipCss(CSS), '');
  assert.equal(slipCss(SLIP_CSS), '', 'the styles of src/ as written');
  // The shorthands the minifier may write pass as well.
  assert.equal(slipCss(without('background-image:url(/texture/fiche-perfo-pas.webp);background-position:0 0;background-size:100% auto;background-repeat:no-repeat round', 'background:url(/texture/fiche-perfo-pas.webp) 0 0/100% auto no-repeat round')), '');
  assert.equal(slipCss(without('background-color:var(--manila);background-image:url(/texture/fiche-perfo-haut.webp),url(/texture/fiche-perfo-bas.webp);background-position:top,bottom;background-size:100% auto;background-repeat:no-repeat', 'background:url(/texture/fiche-perfo-haut.webp) top/100% auto no-repeat,url(/texture/fiche-perfo-bas.webp) bottom/100% auto no-repeat var(--manila)')), '');
  assert.deepEqual(backgroundOf([{ property: 'background', value: 'url(/a.webp) 0 0/100% auto no-repeat round' }]).layers, [{ image: 'url(/a.webp)', repeat: ['no-repeat', 'round'], size: '100% auto' }]);
  // A strip without one of its three pieces.
  assert.match(slipCss(without('url(/texture/fiche-perfo-haut.webp),')), /the perforated strip \(`\.holes`\) has no top piece \/texture\/fiche-perfo-haut\.webp: a strip is its three pieces/);
  assert.match(slipCss(without(',url(/texture/fiche-perfo-bas.webp)')), /has no bottom piece \/texture\/fiche-perfo-bas\.webp/);
  assert.match(slipCss(without('background-image:url(/texture/fiche-perfo-pas.webp);')), /\(`\.holes::before`\) has no perforation \/texture\/fiche-perfo-pas\.webp/);
  assert.match(slipCss(CSS + '.holes[data-astro-cid-s]:before{background:none}'), /has no perforation/, 'a later rule wins');
  assert.match(slipCss(without('background-color:var(--manila);', 'background-color:var(--paper);')), /lies on "#f4ecd8", expected the manila #e3c98f/);
  // The perforation repeated otherwise down: cut (repeat), spaced, alone; or across.
  assert.match(slipCss(without('no-repeat round', 'no-repeat repeat')), /the perforation \(`\.holes::before`\) is repeated down `repeat`, expected `round`: a whole number of perforations, never one cut/);
  assert.match(slipCss(without('no-repeat round', 'repeat-y')), /repeated down `repeat`, expected `round`/);
  assert.match(slipCss(without('no-repeat round', 'no-repeat space')), /repeated down `space`/);
  assert.match(slipCss(without('no-repeat round', 'no-repeat')), /repeated down `no-repeat`/);
  assert.match(slipCss(without(';background-repeat:no-repeat round', '')), /repeated down `repeat`/, 'the default repeat cuts the last one');
  assert.match(slipCss(without('no-repeat round', 'round')), /repeated across `round`, expected `no-repeat`/);
});

test('3. the sheet on its paper piece, the title on its piece stretched, the bars on theirs, the shadow sheet edged --brown-light; each without its piece fails', () => {
  assert.match(slipCss(without('background-image:url(/texture/fiche-papier.webp);background-position:50%;background-size:cover}.slip-title', 'background-position:50%;background-size:cover}.slip-title')), /the slip's sheet \(`\.sheet`\) has no piece \/texture\/fiche-papier\.webp/);
  assert.match(slipCss(CSS + '.sheet[data-astro-cid-s]{background:var(--paper)}'), /the slip's sheet \(`\.sheet`\) has no piece/, 'a shorthand resets the piece');
  assert.match(slipCss(without('flex:1;min-width:0;background-color:var(--paper)', 'flex:1;min-width:0;background-color:var(--cream)')), /lies on "#efe6d0", expected the paper/);
  assert.match(slipCss(without('background-image:url(/texture/fiche-titre.webp);')), /the slip's title \(`\.slip-title`\) has no piece \/texture\/fiche-titre\.webp/);
  assert.match(slipCss(without('url(/texture/fiche-titre.webp);background-position:50%;background-size:100% 100%', 'url(/texture/fiche-titre.webp);background-position:50%;background-size:cover')), /the slip's title piece \(`\.slip-title`\) is sized "cover", expected stretched to the title, 100% 100%/);
  assert.match(slipCss(without('background-image:url(/texture/fiche-barre-brune.webp)', 'background-image:none')), /the bar `\.fill-reference` has no piece \/texture\/fiche-barre-brune\.webp/);
  assert.match(slipCss(without('url(/texture/fiche-barre-orange.webp)', 'url(/texture/fiche-barre-brune.webp)')), /the bar `\.fill-product` has no piece \/texture\/fiche-barre-orange\.webp/);
  assert.match(slipCss(without('height:14px;background-position:50%;background-size:100% 100%', 'height:14px;background-position:50%')), /the bar `\.fill-reference` is sized "auto", expected stretched/);
  assert.match(slipCss(without('background-image:url(/texture/fiche-papier.webp);background-position:50%;background-size:cover;border')), /the shadow sheet \(`\.slip-wrap::before`\) has no piece/);
  assert.match(slipCss(without('border:1.5px solid var(--brown-light)', 'border:1.5px solid var(--brown)')), /the shadow sheet \(`\.slip-wrap::before`\) is edged "1\.5px solid var\(--brown\)", expected --brown-light/);
});

// 4 ------------------------------------------------------------------------------------------------
const SLIP_PAGE =
  '<main class="file"><div class="slip-wrap" data-astro-cid-s data-slip-wrap><aside class="slip" aria-label="MEASUREMENT SLIP" data-astro-cid-s data-slip>' +
  '<div class="holes" aria-hidden="true" data-astro-cid-s data-slip-strip></div><div class="sheet" data-astro-cid-s data-slip-sheet>' +
  '<p class="slip-title" data-astro-cid-s data-slip-title>MEASUREMENT SLIP</p><div class="slip-sec"><p class="slip-figure" data-slip-figure>×2.5</p></div></div></aside></div></main>';
const slipPage = (html) => slipPageProblems(html, 'p').join('\n');

test('4. the slip on the page: in its wrap, its perforated strip — hidden from a screen reader — left of its sheet, its title first on the sheet', () => {
  assert.equal(slipPage(SLIP_PAGE), '');
  assert.equal(slipPage('<main class="file"></main>'), '', 'a page without a slip has nothing to say');
  assert.match(slipPage(SLIP_PAGE.replace(/<div class="holes"[^>]*><\/div>/, '')), /0 perforated strip\(s\) \[data-slip-strip\], expected 1/);
  assert.match(slipPage(SLIP_PAGE.replace(' aria-hidden="true" data-astro-cid-s data-slip-strip', ' data-astro-cid-s data-slip-strip')), /the perforated strip is not hidden from a screen reader/);
  assert.match(slipPage(SLIP_PAGE.replace(/(<div class="holes"[^>]*><\/div>)(<div class="sheet"[^>]*>)([\s\S]*?<\/div><\/div>)(<\/aside>)/, '$2$3$1$4')), /the perforated strip is not on the left of the sheet/);
  assert.match(slipPage(SLIP_PAGE.replace(' data-slip-sheet', '')), /0 sheet\(s\) \[data-slip-sheet\], expected 1/);
  assert.match(slipPage(SLIP_PAGE.replace(' data-slip-title', '')), /the slip's title \[data-slip-title\] is not the first thing on its sheet \(0 title\(s\)\)/);
  assert.match(slipPage(SLIP_PAGE.replace(' data-slip-wrap', '')), /the slip is not in its wrap \[data-slip-wrap\]/);
});

// 5 ------------------------------------------------------------------------------------------------
const ink = (css) => inkProblems(css, 'p', { ink: PRODUCT_INK, none: PRODUCT_NO_INK }).join('\n');

test('5. the spread of the ink on a product page, at the human\'s dosage: the bands\' titles 0.5 px, the name, the slip\'s figure and the stamp\'s word 0.45 px, the labels, licences and references 0.25 px, the body and the values none', () => {
  assert.deepEqual(
    Object.entries(PRODUCT_INK).filter(([, r]) => r === 0.5).map(([s]) => s),
    ['.block-title', '.block-n', '.slip-title'],
  );
  assert.deepEqual(
    Object.entries(PRODUCT_INK).filter(([, r]) => r === 0.45).map(([s]) => s),
    ['.product-name', '.slip-figure', '.stamp-title'],
  );
  assert.deepEqual(
    Object.entries(PRODUCT_INK).filter(([, r]) => r === 0.25).map(([s]) => s),
    ['.cartouche-label', '.install-label', '.licence', '.slip-line', '.rule-label', '.field-label', '.valid', '.block-ref'],
  );
  assert.equal(ink(SOURCE_CSS), '', 'the styles of src/ as written');
  // Each dose, removed or changed, in the sources.
  const swap = (from, to) => {
    assert.ok(SOURCE_CSS.includes(from), from);
    return SOURCE_CSS.replace(from, to);
  };
  assert.match(ink(swap('line-height: 1;\n    overflow-wrap: anywhere;\n    text-shadow: 0 0 0.45px currentColor;', 'line-height: 1;\n    overflow-wrap: anywhere;')), /`\.product-name` spreads its ink not at all/);
  assert.match(ink(SOURCE_CSS + '.stamp-title[data-astro-cid-m]{text-shadow:0 0 .5px}'), /`\.stamp-title` spreads its ink 0\.5px .* expected a layer 0 0 0\.45px/);
  assert.match(ink(SOURCE_CSS + '.block-n[data-astro-cid-b]{text-shadow:1px 1px 0 var(--ink)}'), /`\.block-n` spreads its ink not at all/);
  assert.match(ink(SOURCE_CSS + '.cartouche-label{text-shadow:none}'), /`\.cartouche-label` spreads its ink not at all/);
  assert.match(ink(SOURCE_CSS + '.licence[data-astro-cid-p]{text-shadow:0 0 .45px currentColor}'), /`\.licence` spreads its ink 0\.45px/);
  // The body and the values: none, whatever the media query.
  assert.match(ink(SOURCE_CSS + '.tagline[data-astro-cid-p]{text-shadow:0 0 .25px}'), /`\.tagline` spreads the ink of running text/);
  assert.match(ink(SOURCE_CSS + '@media (max-width:640px){td.num[data-astro-cid-m]{text-shadow:0 0 .25px currentColor}}'), /`td\.num` spreads the ink of running text/);
  assert.match(ink(SOURCE_CSS + '.stamp-line[data-astro-cid-m]{text-shadow:0 0 .45px currentColor}'), /`\.stamp-line` spreads the ink/);
});

// 6 ------------------------------------------------------------------------------------------------
test('6. the two stamps: SPECIMEN is MEASURED\'s size, rule and tilt, in --brown-light, without a line under its word', () => {
  const css = styles('src/components/v2/MeasurementsSection.astro');
  const measured = rule(css, '.measured-stamp');
  const specimen = rule(css, '.specimen-stamp');
  assert.equal(measured.transform, 'rotate(-6deg)');
  assert.equal(measured.color, 'var(--vermilion)', 'MEASURED stays what it is (ticket #24)');
  assert.equal(specimen.color, 'var(--brown-light)');
  assert.equal(specimen.border, '3px double var(--brown-light)');
  const shape = (r) => ({ ...r, color: undefined, border: r.border.replace(/var\(--[\w-]+\)/, 'C') });
  assert.deepEqual(shape(specimen), shape(measured), 'the same stamp but its colour');
  // The word of each, the same class: one size.
  const source = readFileSync(join(ROOT, 'src/components/v2/MeasurementsSection.astro'), 'utf8');
  assert.match(source, /<div class="specimen-stamp" data-specimen>\s*<span class="stamp-title">\{section\.specimen\.word\}<\/span>\s*<\/div>/, 'the word alone');
  assert.match(source, /<div class="measured-stamp" data-stamp>\s*<span class="stamp-title">\{section\.stamp\.title\}<\/span>\s*<span class="stamp-line" data-stamp-line>/);
  assert.doesNotMatch(source, /\billustrative\b[^\n]*data-illustrative|data-illustrative/, 'no band of the notice in the section');
});

// 7 ------------------------------------------------------------------------------------------------
test('7. the page\'s CSS: the top (cartouche, name, licences, install, tabs), the table, the pills as the mock-up draws them, in tokens; nothing wider than a 320 px screen outside a frame that scrolls', () => {
  const page = styles('src/pages/[slug]/index.astro');
  const sect = styles('src/components/v2/MeasurementsSection.astro');
  const files = styles('src/components/v2/FileStatusSection.astro');
  // The cartouche: a cream label in Archivo 800 13 px on the rusty brown; its value in mono 600 14 px.
  const label = rule(page, '.cartouche-label');
  assert.deepEqual([label.color, label['font-family'], label['font-weight'], label['font-size']], ['var(--cream)', 'var(--font-display)', '800', '13px']);
  assert.equal(rule(page, '.cartouche-label::before')['background-image'], 'url(/texture/brun-rouille.webp)');
  const value = rule(page, '.cartouche-value');
  assert.deepEqual([value['font-family'], value['font-weight'], value['font-size']], ['var(--font-mono)', '600', '14px']);
  // The name: Archivo 900 at 125 %, 40 to 72 px; the licences in mono, --ink-soft.
  const name = rule(page, '.product-name');
  assert.deepEqual([name['font-family'], name['font-stretch'], name['font-weight'], name['font-size']], ['var(--font-display)', '125%', '900', 'clamp(40px, 6vw, 72px)']);
  assert.match(readFileSync(join(ROOT, 'src/pages/[slug]/index.astro'), 'utf8'), /<h1 class="product-name">\{page\.name\}<\/h1>/, 'the page\'s only h1');
  const licence = rule(page, '.licence');
  assert.deepEqual([licence['font-family'], licence.color], ['var(--font-mono)', 'var(--ink-soft)']);
  // The install block: the rusty brown, cream mono 17 px, the prompt in mustard, wrapping.
  const install = rule(page, '.install pre');
  assert.deepEqual([install['background-image'], install.color, install['font-size'], install['white-space'], install['overflow-wrap']], ['url(/texture/brun-rouille.webp)', 'var(--cream)', '17px', 'pre-wrap', 'anywhere']);
  assert.equal(rule(page, '.prompt').color, 'var(--mustard)');
  // The tabs: Archivo 800 capitals, a brown edge of 1.5 px, 4 px corners.
  const tab = rule(page, '.file-tab');
  assert.deepEqual([tab['font-weight'], tab['text-transform'], tab.border, tab['border-radius']], ['800', 'uppercase', '1.5px solid var(--brown)', '4px']);
  // The table: its frame --brown-light, 6 px corners, scrolling by itself; its heads on manila with a
  // grain, its rows on the paper, its numbers tabular and right; its rules in tokens.
  const wrap = rule(sect, '.table-wrap');
  assert.deepEqual([wrap['overflow-x'], wrap.border, wrap['border-radius']], ['auto', '1.5px solid var(--brown-light)', '6px']);
  const th = rule(sect, 'th');
  assert.deepEqual([th['background-color'], th['background-image'], th['background-blend-mode']], ['var(--manila)', 'url(/texture/papier-carte.webp)', 'multiply']);
  assert.equal(rule(sect, 'td')['background-color'], 'var(--paper)');
  assert.equal(rule(sect, 'table')['font-variant-numeric'], 'tabular-nums');
  assert.equal(rule(sect, '.num')['text-align'], 'right');
  // The pills: Archivo 800 13 px; done on the rusty brown, in progress on orange, the others dashed.
  const pill = rule(files, '.state');
  assert.deepEqual([pill['font-family'], pill['font-weight'], pill['font-size']], ['var(--font-display)', '800', '13px']);
  assert.equal(rule(files, '.state-done::before')['background-image'], 'url(/texture/brun-rouille.webp)');
  assert.equal(rule(files, '.state-in-progress')['background-color'], 'var(--orange)');
  assert.equal(rule(files, '.state-not-started')['border-style'], 'dashed');
  assert.equal(rule(files, '.state-out-of-scope')['border-style'], 'dashed');
  assert.match(rule(files, '.state-out-of-scope')['background-image'], /^repeating-linear-gradient\(/);
  // No color-mix() on the page: the charte's tokens only.
  for (const file of PAGE_FILES) assert.doesNotMatch(styles(file), /color-mix\(/, file);

  // 320 px: nothing forces the page wider than its column (320 − 2 × 16 px) outside a frame that
  // scrolls by itself (the tables' .table-wrap). Every flex item may shrink, every min-width is 0,
  // every fixed width or grid track is narrow, and `nowrap` holds only short words or what lies in a
  // frame that scrolls.
  const all = PAGE_FILES.map(styles).join('\n');
  const declarations = cssRules(all).flatMap((r) => r.declarations.map((d) => ({ ...d, selectors: r.selectors })));
  for (const d of declarations.filter((x) => x.property === 'flex')) {
    const [, shrink = '1'] = d.value.split(/\s+/);
    assert.ok(d.value === 'none' || d.value === '1' || shrink !== '0', `${d.selectors}: flex ${d.value} never shrinks`);
  }
  for (const d of declarations.filter((x) => x.property === 'min-width')) assert.equal(d.value, '0', `${d.selectors}: min-width ${d.value}`);
  for (const d of declarations.filter((x) => x.property === 'width' && /px$/.test(x.value))) assert.ok(parseFloat(d.value) <= 150, `${d.selectors}: width ${d.value}`);
  for (const d of declarations.filter((x) => x.property === 'grid-template-columns')) {
    const fixed = [...d.value.matchAll(/(?<![\w(,])(\d+(?:\.\d+)?)px/g)].reduce((n, m) => n + parseFloat(m[1]), 0);
    assert.ok(fixed <= 100, `${d.selectors}: ${fixed} px of fixed tracks`);
  }
  const NOWRAP = ['.file-tab', '.rule-value', '.num', '.state', '.unseen'];
  for (const d of declarations.filter((x) => x.property === 'white-space' && x.value === 'nowrap')) {
    assert.ok(d.selectors.every((s) => NOWRAP.includes(s)), `${d.selectors}: nowrap`);
  }
  // The tables' frames scroll by themselves; the install command wraps (scripts/lib/check-style.mjs).
  assert.equal(rule(files, '.table-wrap')['overflow-x'], 'auto');
  assert.equal(rule(SLIP_CSS, '.slip-figure')['overflow-wrap'], 'anywhere');
  assert.equal(name['overflow-wrap'], 'anywhere');
});

// 8 ------------------------------------------------------------------------------------------------
const built = existsSync(join(DIST, 'gremlin', 'index.html'));

test('8. the pieces dist/ serves: each a WebP at /texture/<id>.webp, the size of its piece, without an alpha channel, under the ceiling; the built pages of Gremlin and Mirage pass the guards of the slip and of the ink', { skip: !built && 'no dist/: run the build first' }, async (t) => {
  for (const { id } of SHELL_TEXTURES.filter((x) => x.dir === 'fiche')) {
    const served = join(DIST, texturePath(id));
    const [out, src] = await Promise.all([sharp(served).metadata(), sharp(join(ROOT, textureSource(id))).metadata()]);
    t.diagnostic(`dist/${texturePath(id)}: ${out.width} × ${out.height}, ${statSync(served).size} bytes`);
    assert.equal(out.format, 'webp', id);
    assert.deepEqual([out.width, out.height], [src.width, src.height], id);
    assert.equal(out.hasAlpha, false, `${id}: opaque`);
    assert.ok(statSync(served).size <= 600 * 1024, id);
  }
  const sheets = readdirSync(join(DIST, '_astro')).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(DIST, '_astro', f), 'utf8'));
  for (const slug of ['gremlin', 'mirage']) {
    const html = readFileSync(join(DIST, slug, 'index.html'), 'utf8');
    const css = [...sheets, ...[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])].join('\n');
    assert.equal(slipPageProblems(html, slug).join('\n'), '', slug);
    assert.equal(slipStyleProblems(css, slug).join('\n'), '', slug);
    assert.equal(ink(css), '', slug);
  }
});

test('9. scripts/check-dist.mjs fails when the perforation is repeated otherwise than round, the SPECIMEN stamp leaves Mirage, or a band\'s number loses its ink', { skip: !built && 'no dist/: run the build first' }, () => {
  const copy = mkdtempSync(join(tmpdir(), 'zurp-dist-'));
  try {
    cpSync(DIST, copy, { recursive: true });
    const run = () => spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-dist.mjs'), copy], { cwd: ROOT, encoding: 'utf8' });
    const whole = run();
    assert.equal(whole.status, 0, `the copy of dist/ passes as it is:\n${whole.stderr}`);
    // Gremlin, Mirage and Basilisk (its slip in two languages, ticket #134).
    assert.match(whole.stdout, /Measurement slip: its strip, its sheet and its pieces on 3 page\(s\)/);
    assert.match(whole.stdout, /the « SPECIMEN » stamp on 1/);
    const files = [...readdirSync(join(copy, '_astro')).filter((f) => f.endsWith('.css')).map((f) => join(copy, '_astro', f)), join(copy, 'gremlin', 'index.html'), join(copy, 'mirage', 'index.html')];
    const holding = (re) => files.find((f) => re.test(readFileSync(f, 'utf8')));
    // The perforation repeated: cut at the bottom of the strip.
    const perforation = holding(/fiche-perfo-pas\.webp[^}]*no-repeat round/);
    assert.ok(perforation, 'the perforation\'s rule in the built CSS');
    const before = readFileSync(perforation, 'utf8');
    const cut = before.replace(/(fiche-perfo-pas\.webp[^}]*?)no-repeat round/, '$1no-repeat repeat');
    assert.notEqual(cut, before);
    writeFileSync(perforation, cut);
    let r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('is repeated down `repeat`, expected `round`'), r.stderr);
    writeFileSync(perforation, before);
    // Mirage without its SPECIMEN stamp.
    const mirage = join(copy, 'mirage', 'index.html');
    const html = readFileSync(mirage, 'utf8');
    const bare = html.replace(/<div class="specimen-stamp"[^>]*data-specimen[^>]*>[\s\S]*?<\/div>/, '');
    assert.notEqual(bare, html, 'the SPECIMEN stamp found on the built page');
    writeFileSync(mirage, bare);
    r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('0 SPECIMEN stamp(s) [data-specimen] on the page, expected 1'), r.stderr);
    writeFileSync(mirage, html);
    // A band's number without its ink.
    const numbered = holding(/\.block-n\[[^\]]*\]\{[^}]*text-shadow/);
    assert.ok(numbered, 'the number\'s rule in the built CSS');
    const css = readFileSync(numbered, 'utf8');
    writeFileSync(numbered, css.replace(/(\.block-n\[[^\]]*\]\{[^}]*?)text-shadow:[^;}]*;?/, '$1'));
    r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('`.block-n` spreads its ink not at all'), r.stderr);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
