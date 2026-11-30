// The tests of the blocks and of the home page's matter (ticket #28): the guard of a block — the paper
// card capped by the brown wavy band carrying its title (scripts/lib/check-block.mjs,
// src/components/v2/Block.astro) —, the spread of the ink at the human's dosage, and the pitch in
// vermilion (scripts/lib/check-home.mjs). Run with `npm test`; scripts/check-dist.mjs runs the same
// checks on the real dist/. Tests 6 and 7 read the dist/ the build wrote (the `## Test` sequence of
// CLAUDE.md builds first): without dist/, they are skipped and say so.
//
// The page and the CSS below are written as Astro builds them (compressed HTML, scope attributes,
// minified CSS); the styles of the sources (src/) are read as well, so that a test fails when a
// source loses a rule.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BLOCK_TEXTURES, INK, NO_INK, blockPageProblems, blockStyleProblems, inkProblems, spreadOf } from '../scripts/lib/check-block.mjs';
import { pitchProblems } from '../scripts/lib/check-home.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
/** The <style> blocks of a source file of src/, as written. */
const styles = (file) => [...readFileSync(resolve(ROOT, file), 'utf8').matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const SOURCE_CSS = ['src/layouts/V2Layout.astro', 'src/components/v2/SiteHeader.astro', 'src/components/v2/Block.astro', 'src/components/v2/PosterTile.astro', 'src/pages/index.astro'].map(styles).join('\n');

// --- The page ----------------------------------------------------------------------------------------

const BAND = '<div class="block-band" data-astro-cid-b data-block="band"><h2 id="catalog-title" class="block-title" data-astro-cid-b data-block="title">Catalog</h2></div>';
const BODY = '<div class="block-body" data-astro-cid-b data-block="body"><div class="shelves" data-astro-cid-j><section class="shelf" aria-labelledby="shelf-libraries"><h3 id="shelf-libraries" class="shelf-title">Libraries</h3></section></div></div>';
const block = ({ band = BAND, body = BODY, open = '<section class="block" aria-labelledby="catalog-title" data-astro-cid-b data-block="block">' } = {}) => `${open}${band}${body}</section>`;
const page = (blocks = block()) => `<!DOCTYPE html><html lang="en"><body><header data-shell="header"></header><main class="home" data-astro-cid-j><p class="pitch" data-home="pitch">Pitch</p>${blocks}</main></body></html>`;
const pageProblems = (html, titles = ['Catalog']) => blockPageProblems(html, 'p', { titles }).join('\n');

test('1. the block on the page: its band first, its <h2> title in its band, its body; named by its title', () => {
  assert.equal(pageProblems(page()), '');
  assert.equal(pageProblems(page(block({ band: BAND.replace('</h2>', '</h2><span class="block-ref" data-block="ref">LIBCOADD / SECT. 1</span>') }))), '', 'a reference in the band');
  assert.equal(blockPageProblems(page(''), 'p').join('\n'), '', 'a page without a block (a product page) has nothing to say');
  // The title out of the band: after it, in the body.
  const out = block({ band: '<div class="block-band" data-block="band"></div><h2 id="catalog-title" class="block-title" data-block="title">Catalog</h2>' });
  assert.match(pageProblems(page(out)), /block 1: its title "Catalog" is not in its band/);
  const inBody = block({ band: '<div class="block-band" data-block="band"></div>', body: BODY.replace('<div class="shelves"', '<h2 id="catalog-title" data-block="title">Catalog</h2><div class="shelves"') });
  assert.match(pageProblems(page(inBody)), /is not in its band/);
  // No band, the band not first, two bands.
  assert.match(pageProblems(page(block({ band: '<h2 id="catalog-title" data-block="title">Catalog</h2>' }))), /0 band\(s\) \[data-block="band"\], expected 1/);
  assert.match(pageProblems(page(block({ band: `<p>Intro</p>${BAND}` }))), /its band is not its first element/);
  assert.match(pageProblems(page(block({ band: `${BAND}<div data-block="band"></div>` }))), /2 band\(s\)/);
  // The title: one, an <h2>, with text; the block named by it.
  assert.match(pageProblems(page(block({ band: BAND.replace(/<h2([^>]*)>Catalog<\/h2>/, '<h3$1>Catalog</h3>') }))), /its title is a <h3>, expected an <h2>/);
  assert.match(pageProblems(page(block({ band: BAND.replace(' data-block="title"', '') }))), /0 title\(s\)/);
  assert.match(pageProblems(page(block({ open: '<section class="block" data-block="block">' }))), /not named by its title \(aria-labelledby null, its title's id "catalog-title"\)/);
  assert.match(pageProblems(page(block({ body: '' }))), /0 body\(ies\)/);
  // The home page's blocks and their titles, in order.
  assert.match(pageProblems(page(''), ['Catalog']), /its blocks are titled \[\], expected \["Catalog"\]/);
  assert.match(pageProblems(page(block({ band: BAND.replace('>Catalog<', '>Products<') }))), /titled \["Products"\], expected \["Catalog"\]/);
  assert.match(pageProblems(page(block() + block())), /titled \["Catalog","Catalog"\]/);
});

// --- The styles ----------------------------------------------------------------------------------------

const CSS =
  ':root{--cream:#efe6d0;--paper:#f4ecd8;--manila:#e3c98f;--ink:#2b1a0e;--brown:#4a2e1b;--vermilion:#a33d0a}' +
  '.block[data-astro-cid-b]{position:relative;isolation:isolate;min-width:0;border-radius:10px}' +
  '.block[data-astro-cid-b]:before{content:"";position:absolute;inset:0;z-index:-2;border-radius:inherit;background-color:var(--paper);background-image:url(/texture/papier-carte.webp);border:1.5px solid var(--brown)}' +
  '.block-band[data-astro-cid-b]{position:relative;isolation:isolate;display:flex;padding:10px 22px 15px;color:var(--cream)}' +
  '.block-band[data-astro-cid-b]:before{content:"";position:absolute;inset:0;z-index:-1;border-style:solid;border-color:transparent;border-width:5px 16px 9px 16px;border-image-source:url(/texture/bandeau.webp);border-image-slice:10 30 15 30 fill;border-image-width:5px 16px 9px 16px;border-image-repeat:round stretch}' +
  '.block-title[data-astro-cid-b]{margin:0;font-family:var(--font-display);font-stretch:112%;font-weight:800;font-size:19px;text-transform:uppercase;color:var(--cream);text-shadow:0 0 .5px currentColor,1px 1px 0 var(--ink)}' +
  '.block-ref[data-astro-cid-b]{margin-left:auto;font-family:var(--font-mono);color:var(--manila);text-shadow:0 0 .25px}' +
  '.block-body[data-astro-cid-b]{display:grid;gap:16px;padding:18px 22px 22px}' +
  '.home[data-astro-cid-j]{display:grid;gap:22px;max-width:1240px}' +
  '.pitch[data-astro-cid-j]{max-width:40ch;font-family:var(--font-display);font-stretch:112%;font-weight:800;font-size:clamp(22px,2.6vw,30px);line-height:1.15;color:var(--vermilion)}' +
  '.shelf-title[data-astro-cid-j]{font-family:var(--font-display);font-stretch:112%;font-weight:800;font-size:16px;color:var(--ink);text-shadow:0 0 .25px}' +
  '.tile[data-astro-cid-t]{display:grid;gap:8px;color:var(--ink);text-decoration:none}' +
  '.tile-name[data-astro-cid-t]{display:block;font-family:var(--font-display);font-stretch:125%;font-size:24px;font-weight:900;color:var(--ink);text-shadow:0 0 .45px;mix-blend-mode:multiply}' +
  '.tile-tagline[data-astro-cid-t]{display:block;font-size:15px;color:var(--ink-softer)}' +
  '.shell-full .shell-title{background-image:url(/texture/usure-lettres.webp);filter:drop-shadow(0 0 .8px var(--cream)) drop-shadow(2px 2px 0 var(--ink))}';
const blockCss = (css) => blockStyleProblems(css, 'p').join('\n');
const without = (from, to = '') => {
  assert.ok(CSS.includes(from), `the CSS of the test holds ${from}`);
  return CSS.replace(from, to);
};

test('2. the CSS of a block: the band drawn with its asset, filled, its middle repeated; the card on the paper under its tile, its brown edge, its corners; the title cream, the reference manila', () => {
  assert.equal(blockCss(CSS), '');
  assert.equal(blockCss(SOURCE_CSS), '', 'the styles of src/ as written');
  assert.deepEqual(BLOCK_TEXTURES, { band: '/texture/bandeau.webp', card: '/texture/papier-carte.webp' });
  // A band without its asset: none, another image, a gradient.
  assert.match(blockCss(without('border-image-source:url(/texture/bandeau.webp);')), /the band of a block \(`\.block-band::before` border-image\) is null, expected the band's asset \/texture\/bandeau\.webp/);
  assert.match(blockCss(without('url(/texture/bandeau.webp)', 'url(/texture/cadre-use.webp)')), /is "url\(\/texture\/cadre-use\.webp\)", expected the band's asset/);
  assert.match(blockCss(CSS + '.block-band:before{border-image-source:linear-gradient(var(--brown),var(--brown))}'), /expected the band's asset/, 'a later rule');
  assert.equal(blockCss(without('border-image-source:url(/texture/bandeau.webp);border-image-slice:10 30 15 30 fill;border-image-width:5px 16px 9px 16px;border-image-repeat:round stretch', 'border-image:url(/texture/bandeau.webp) 10 30 15 30 fill/5px 16px 9px 16px round stretch')), '', 'the shorthand');
  // Its centre not filled; its middle stretched (the wave deformed).
  assert.match(blockCss(without('10 30 15 30 fill', '10 30 15 30')), /border-image-slice\) is "10 30 15 30", expected its centre filled/);
  assert.match(blockCss(without('border-image-repeat:round stretch', 'border-image-repeat:stretch')), /border-image-repeat\) is "stretch", expected its middle repeated across/);
  assert.match(blockCss(without(';border-image-repeat:round stretch', '')), /border-image-repeat\) is null/);
  // A card without its texture, its paper, its edge; its corners.
  assert.match(blockCss(without('background-image:url(/texture/papier-carte.webp);')), /the card of a block \(`\.block::before` background-image\) is null, expected its texture \/texture\/papier-carte\.webp/);
  assert.match(blockCss(without('background-color:var(--paper);', 'background-color:var(--cream);')), /\(`\.block::before` background-color\) is "#efe6d0", expected the paper #f4ecd8/);
  assert.match(blockCss(without('border:1.5px solid var(--brown)')), /\(`\.block::before` border\) is null, expected its edge, 1\.5px solid brown/);
  assert.match(blockCss(without('border:1.5px solid var(--brown)', 'border:1.5px solid var(--orange)')), /border\) is "1\.5px solid var\(--orange\)"/);
  assert.match(blockCss(without('border:1.5px solid var(--brown)', 'border:3px solid var(--brown)')), /border\) is "3px solid var\(--brown\)"/);
  assert.equal(blockCss(without('border:1.5px solid var(--brown)', 'border-width:1.5px;border-style:solid;border-color:#4a2e1b')), '', 'the longhands, the brown written out');
  assert.match(blockCss(without('min-width:0;border-radius:10px', 'min-width:0;border-radius:0')), /the corners of a block \(`\.block` border-radius\) are "0", expected 10px/);
  // The title and the reference.
  assert.match(blockCss(without('text-transform:uppercase;color:var(--cream)', 'text-transform:uppercase;color:var(--ink)')), /`\.block-title` is "var\(--ink\)", expected cream/);
  assert.match(blockCss(without('color:var(--manila)', 'color:var(--cream)')), /`\.block-ref` is "var\(--cream\)", expected manila/);
});

const ink = (css, title = true) => inkProblems(css, 'p', { title }).join('\n');

test('3. the spread of the ink at the human\'s dosage: the band\'s title 0.5 px, a tile\'s name 0.45 px, a shelf\'s title and the reference 0.25 px, the full header\'s title its 0.8 px drop-shadow; none on the pitch nor the taglines', () => {
  assert.deepEqual(INK, { '.block-title': 0.5, '.block-ref': 0.25, '.shelf-title': 0.25, '.tile-name': 0.45 });
  assert.deepEqual(NO_INK, ['.pitch', '.tile-tagline']);
  assert.equal(ink(CSS), '');
  assert.equal(ink(SOURCE_CSS), '', 'the styles of src/ as written');
  // The layer read in any order, its colour currentColor.
  assert.equal(spreadOf('1px 1px 0 var(--ink),0 0 .5px currentcolor'), 0.5);
  assert.equal(spreadOf('currentColor 0 0 0.45px'), 0.45);
  assert.equal(spreadOf('0 0 .25px'), 0.25, 'currentColor dropped by the minifier: the default colour of a shadow');
  assert.equal(spreadOf('0 0 .5px,1px 1px 0 var(--ink)'), 0.5);
  assert.equal(spreadOf('0 0 .5px var(--ink)'), null);
  assert.equal(spreadOf('1px 0 .5px currentColor'), null);
  assert.equal(spreadOf('none'), null);
  // Each radius: missing, or another dose.
  assert.match(ink(without('text-shadow:0 0 .5px currentColor,1px 1px 0 var(--ink)', 'text-shadow:1px 1px 0 var(--ink)')), /`\.block-title` spreads its ink not at all \(text-shadow "1px 1px 0 var\(--ink\)"\), expected a layer 0 0 0\.5px currentColor/);
  assert.match(ink(without('0 0 .5px currentColor', '0 0 1px currentColor')), /`\.block-title` spreads its ink 1px/);
  assert.match(ink(without('0 0 .45px', '0 0 .5px')), /`\.tile-name` spreads its ink 0\.5px .* expected a layer 0 0 0\.45px/);
  assert.match(ink(without(';text-shadow:0 0 .25px}.tile[', '}.tile[')), /`\.shelf-title` spreads its ink not at all/);
  assert.match(ink(without('color:var(--manila);text-shadow:0 0 .25px', 'color:var(--manila)')), /`\.block-ref` spreads its ink not at all/);
  // Running text: none, under any media query.
  assert.match(ink(CSS + '.pitch[data-astro-cid-j]{text-shadow:0 0 .3px}'), /`\.pitch` spreads the ink of running text/);
  assert.match(ink(CSS + '@media (max-width:640px){.tile .tile-tagline[data-astro-cid-t]{text-shadow:0 0 .25px currentColor}}'), /`\.tile \.tile-tagline` spreads the ink of running text/);
  assert.equal(ink(CSS + '.pitch[data-astro-cid-j]{text-shadow:1px 1px 0 var(--ink)}'), '', 'an offset print is not a spread');
  // The full header's title: its drop-shadow of 0.8 px, first; not read on a page without it.
  assert.match(ink(without('drop-shadow(0 0 .8px var(--cream)) ')), /the full header's title \(`\.shell-full \.shell-title` filter "drop-shadow\(2px 2px 0 var\(--ink\)\)"\) spreads its ink not at all, expected a first layer drop-shadow\(0 0 0\.8px …\)/);
  assert.match(ink(without('0 0 .8px', '0 0 1.5px')), /spreads its ink 1\.5px/);
  assert.equal(ink(without('drop-shadow(0 0 .8px var(--cream)) '), false), '');
});

const pitch = (css) => pitchProblems(css, 'p').join('\n');

test('4. the pitch in vermilion, and nothing else, whatever the media query', () => {
  assert.equal(pitch(CSS), '');
  assert.equal(pitch(SOURCE_CSS), '', 'the styles of src/ as written');
  assert.equal(pitch(without('color:var(--vermilion)', 'color:#a33d0a')), '', 'the vermilion written out');
  // The mock-up's orange, the old grey.
  assert.match(pitch(without('color:var(--vermilion)', 'color:var(--orange)')), /the pitch \(`\.pitch`\) is var\(--orange\), expected vermilion \(var\(--vermilion\), #a33d0a\)/);
  assert.match(pitch(without('color:var(--vermilion)', 'color:var(--ink-softer)')), /is var\(--ink-softer\), expected vermilion/);
  assert.match(pitch(without(';color:var(--vermilion)')), /no rule gives the pitch \(`\.pitch`\) its colour/);
  assert.match(pitch(CSS + '@media (max-width:640px){.pitch[data-astro-cid-j]{color:var(--orange)}}'), /the pitch \(`\.pitch` @media \(max-width:640px\)\) is var\(--orange\)/);
  assert.match(pitch(CSS + '.home .pitch:hover{color:var(--ink)}'), /`\.home \.pitch:hover`\) is var\(--ink\)/);
});

test('5. the sources: the home page lays its catalog in a block, the pitch in <main>, the tiles on their grid', () => {
  const index = readFileSync(join(ROOT, 'src/pages/index.astro'), 'utf8');
  assert.match(index, /<Block id="catalog-title" title=\{site\.home\.catalogTitle\}>/);
  assert.ok(index.indexOf('<main') < index.indexOf('class="pitch"') && index.indexOf('class="pitch"') < index.indexOf('<Block '), 'the pitch in <main>, before the block');
  assert.match(styles('src/pages/index.astro'), /grid-template-columns: repeat\(auto-fill, minmax\(280px, 1fr\)\);\s*gap: 18px;/);
  const tile = styles('src/components/v2/PosterTile.astro');
  assert.match(tile, /\.tile-poster \{[^}]*border: 1\.5px solid var\(--brown\);[^}]*border-radius: 6px;/);
  assert.doesNotMatch(tile, /object-fit: cover/, 'the whole poster, never cropped');
  assert.doesNotMatch(tile, /:hover[^{]*\{[^}]*transform/, 'still under the pointer');
});

const built = existsSync(join(DIST, 'index.html'));

test('6. the built home page: its catalog in a block, its CSS drawing the block, the ink and the pitch as the sources say', { skip: !built && 'no dist/: run the build first' }, () => {
  const html = readFileSync(join(DIST, 'index.html'), 'utf8');
  const sheets = readdirSync(join(DIST, '_astro')).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(DIST, '_astro', f), 'utf8'));
  const css = [...sheets, ...[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])].join('\n');
  assert.equal(pageProblems(html), '');
  assert.equal(blockCss(css), '');
  assert.equal(ink(css), '');
  assert.equal(pitch(css), '');
  for (const url of Object.values(BLOCK_TEXTURES)) assert.ok(existsSync(join(DIST, url)), `dist${url}`);
});

test('7. scripts/check-dist.mjs fails when the band loses its asset, the title leaves the band, or the pitch turns orange', { skip: !built && 'no dist/: run the build first' }, () => {
  const copy = mkdtempSync(join(tmpdir(), 'zurp-dist-'));
  try {
    cpSync(DIST, copy, { recursive: true });
    const run = () => spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-dist.mjs'), copy], { cwd: ROOT, encoding: 'utf8' });
    const index = join(copy, 'index.html');
    const html = readFileSync(index, 'utf8');
    const sheets = readdirSync(join(copy, '_astro')).filter((f) => f.endsWith('.css')).map((f) => join(copy, '_astro', f));
    const inSheets = (needle) => [...sheets, index].find((f) => readFileSync(f, 'utf8').includes(needle));
    // The band without its asset.
    const bandFile = inSheets('url(/texture/bandeau.webp)');
    assert.ok(bandFile, 'the band asset is named in the built CSS');
    const bandCss = readFileSync(bandFile, 'utf8');
    writeFileSync(bandFile, bandCss.replaceAll('url(/texture/bandeau.webp)', 'none'));
    let r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes("expected the band's asset /texture/bandeau.webp"), r.stderr);
    writeFileSync(bandFile, bandCss);
    // The title out of the band.
    const moved = html.replace(/(<div class="block-band"[^>]*>)\s*(<h2[^>]*>[\s\S]*?<\/h2>)/, '$2$1');
    assert.notEqual(moved, html, 'the title found in the band');
    writeFileSync(index, moved);
    r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(/its band is not its first element|is not in its band/.test(r.stderr), r.stderr);
    writeFileSync(index, html);
    // The pitch in the mock-up's orange.
    const pitchFile = inSheets('.pitch[');
    const pitchCss = readFileSync(pitchFile, 'utf8');
    const orange = pitchCss.replace(/(\.pitch\[[^\]]*\]\{[^}]*color:)var\(--vermilion\)/, '$1var(--orange)');
    assert.notEqual(orange, pitchCss, 'the pitch rule found in the built CSS');
    writeFileSync(pitchFile, orange);
    r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('is var(--orange), expected vermilion'), r.stderr);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
