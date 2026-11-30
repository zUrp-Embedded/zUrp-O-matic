// The tests of the tiles of the matter as dist/ serves them (ticket #28, scripts/lib/check-texture.mjs,
// src/lib/shell-textures.mjs): each repeatable tile keeps its grain and shows no seam where it repeats;
// and the ring of the plate on the brown, measured on the lightest pixel of the rusty tile served
// (scripts/lib/check-a11y.mjs, brownRingProblems). Run with `npm test`; scripts/check-dist.mjs runs
// the same checks on the real dist/. Tests 3 to 5 read the dist/ the build wrote (the `## Test`
// sequence of CLAUDE.md builds first): without dist/, they are skipped and say so.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

import { GRAIN_KEPT, SEAM_MAX, lightestPixel, tileMeasure, tileProblems } from '../scripts/lib/check-texture.mjs';
import { RING_CONTRAST, brownRingProblems, contrast } from '../scripts/lib/check-a11y.mjs';
import { SHELL_TEXTURES, texturePath, textureSource } from '../src/lib/shell-textures.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const TILES = SHELL_TEXTURES.filter((t) => t.tile).map((t) => t.id);

/** The raw pixels of an image (a file or a buffer). */
const pixels = async (input) => {
  const { data, info } = await sharp(input).raw().toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height, channels: info.channels };
};

/** A grey test image whose pixel (x, y) is `f(x, y)`. */
const image = (width, height, f) => {
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.fill(f(x, y), (y * width + x) * 3, (y * width + x) * 3 + 3);
  return { data, width, height, channels: 3 };
};
/** A fixed grain: a pseudo-random level, the same at every run. */
const noise = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 7;

test('1. the measure: the gap of neighbouring columns (rows) inside the tile, the gap at its seam, their ratio', () => {
  assert.deepEqual([SEAM_MAX, GRAIN_KEPT], [2, 0.7]);
  // A ramp across: a gap of 1 inside, of width − 1 at the seam (the last column meets the first).
  const ramp = tileMeasure(image(10, 4, (x) => x));
  assert.deepEqual([ramp.grain, ramp.columns.seam, ramp.columns.ratio].map((n) => Math.round(n * 1e9) / 1e9), [1, 9, 9]);
  assert.equal(ramp.rows.inside, 0, 'nothing changes down a column');
  // A grain that wraps: its seam no rougher than its inside.
  const grain = tileMeasure(image(64, 64, (x, y) => 120 + noise(x % 64, y % 64)));
  assert.ok(grain.columns.ratio < 1.5 && grain.rows.ratio < 1.5, `${grain.columns.ratio} / ${grain.rows.ratio}`);
  // The same grain stepped at the right edge: a seam.
  const stepped = image(64, 64, (x, y) => 120 + noise(x, y) + (x > 55 ? 12 : 0));
  assert.match(tileProblems(tileMeasure(stepped), grain, 't').join('\n'), /t: its seam in columns is \d+\.\d\d times its grain/);
  // The grain smoothed away.
  const flat = tileMeasure(image(64, 64, (x, y) => 120 + (noise(x, y) > 5 ? 1 : 0)));
  assert.match(tileProblems(flat, grain, 't').join('\n'), /its grain is 0\.\d\d, \d+\.\d\d % of its source's \d\.\d\d, expected at least 70 %/);
  assert.equal(tileProblems(grain, grain, 't').join('\n'), '');
  // The lightest pixel by its relative luminance.
  const img = image(3, 1, (x) => [10, 200, 90][x]);
  assert.deepEqual(lightestPixel(img), [200, 200, 200]);
});

test('2. the encoding the brief measured, WebP at quality 80, shows the seam and loses the grain: the guard sees it', async (t) => {
  for (const id of TILES) {
    const source = join(ROOT, textureSource(id));
    const lossy = await sharp(source).webp({ quality: 80 }).toBuffer();
    const [m, src] = await Promise.all([pixels(lossy), pixels(source)]).then((images) => images.map(tileMeasure));
    const problems = tileProblems(m, src, id).join('\n');
    t.diagnostic(`${id} at quality 80: R ${m.columns.ratio.toFixed(2)}/${m.rows.ratio.toFixed(2)}, G ${m.grain.toFixed(2)} for ${src.grain.toFixed(2)}`);
    assert.match(problems, /its seam in columns is/, id);
    assert.match(problems, /its grain is/, id);
  }
});

const built = existsSync(join(DIST, 'index.html'));

test('3. the tiles dist/ serves: papier-creme, brun-rouille, papier-carte — their seam at most twice their grain, their grain at least 70 % of their source\'s', { skip: !built && 'no dist/: run the build first' }, async (t) => {
  assert.deepEqual(TILES, ['brun-rouille', 'papier-creme', 'papier-carte']);
  for (const id of TILES) {
    const [m, src] = (await Promise.all([pixels(join(DIST, texturePath(id))), pixels(join(ROOT, textureSource(id)))])).map(tileMeasure);
    t.diagnostic(`dist/${texturePath(id)}: R ${m.columns.ratio.toFixed(2)}/${m.rows.ratio.toFixed(2)} (source ${src.columns.ratio.toFixed(2)}/${src.rows.ratio.toFixed(2)}), G ${m.grain.toFixed(2)} (source ${src.grain.toFixed(2)})`);
    assert.ok(m.columns.ratio <= SEAM_MAX && m.rows.ratio <= SEAM_MAX, `${id}: R ${m.columns.ratio} / ${m.rows.ratio}`);
    assert.ok(m.grain >= GRAIN_KEPT * src.grain, `${id}: G ${m.grain} for ${src.grain}`);
    assert.equal(tileProblems(m, src, id).join('\n'), '');
  }
});

/** The CSS the home page is served with: dist/_astro/*.css and its own <style>. */
const servedCss = (dist) => {
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const sheets = readdirSync(join(dist, '_astro')).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dist, '_astro', f), 'utf8'));
  return [...sheets, ...[...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1])].join('\n');
};

test('4. the plate\'s ring on the brown, read in the CSS served: at least 3:1 on the lightest pixel of the rusty tile served; the mustard alone fails', { skip: !built && 'no dist/: run the build first' }, async (t) => {
  const [r, g, b] = lightestPixel(await pixels(join(DIST, texturePath('brun-rouille'))));
  const ground = { r, g, b };
  const css = servedCss(DIST);
  const cream = { r: 0xef, g: 0xe6, b: 0xd0 };
  const mustard = { r: 0xd2, g: 0x9a, b: 0x2c };
  t.diagnostic(`the lightest pixel of dist/texture/brun-rouille.webp: ${r}, ${g}, ${b}; cream ${contrast(cream, ground).toFixed(2)}:1, mustard ${contrast(mustard, ground).toFixed(2)}:1`);
  assert.ok(contrast(cream, ground) >= RING_CONTRAST);
  assert.ok(contrast(mustard, ground) < RING_CONTRAST);
  assert.match(css, /\.shell-home:focus-visible\{[^}]*outline:2px solid var\(--cream\)/, 'the plate\'s ring as the build writes it');
  assert.equal(brownRingProblems(css, ground, 'dist').join('\n'), '');
  // The ring of before: the mustard alone.
  const before = css.replace(/(\.shell-home:focus-visible\{[^}]*outline:2px solid )var\(--cream\)/, '$1var(--mustard)');
  assert.match(brownRingProblems(before, ground, 'dist').join('\n'), /`\.shell-home:focus-visible`'s ring \(var\(--mustard\)\) is 2\.\d\d:1 on the lightest pixel of the rusty tile/);
});

test('5. scripts/check-dist.mjs fails when a tile is served at quality 80 again, or when the plate\'s ring turns mustard', { skip: !built && 'no dist/: run the build first' }, async () => {
  const copy = mkdtempSync(join(tmpdir(), 'zurp-dist-'));
  try {
    cpSync(DIST, copy, { recursive: true });
    const run = () => spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-dist.mjs'), copy], { cwd: ROOT, encoding: 'utf8' });
    const whole = run();
    assert.equal(whole.status, 0, `the copy of dist/ passes as it is:\n${whole.stderr}`);
    assert.match(whole.stdout, /the tiles: brun-rouille R/);
    const paper = join(copy, texturePath('papier-creme'));
    const served = readFileSync(paper);
    writeFileSync(paper, await sharp(join(ROOT, textureSource('papier-creme'))).webp({ quality: 80 }).toBuffer());
    let r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('dist/texture/papier-creme.webp: its seam in columns is'), r.stderr);
    assert.ok(r.stderr.includes('dist/texture/papier-creme.webp: its grain is'), r.stderr);
    writeFileSync(paper, served);
    const files = [...readdirSync(join(copy, '_astro')).filter((f) => f.endsWith('.css')).map((f) => join(copy, '_astro', f)), join(copy, 'index.html')];
    const sheet = files.find((f) => readFileSync(f, 'utf8').includes('.shell-home:focus-visible{'));
    assert.ok(sheet, 'the plate\'s ring in a stylesheet of dist/');
    const text = readFileSync(sheet, 'utf8');
    writeFileSync(sheet, text.replace(/(\.shell-home:focus-visible\{[^}]*outline:2px solid )var\(--cream\)/, '$1var(--mustard)'));
    r = run();
    assert.equal(r.status, 1, r.stdout);
    assert.ok(/`\.shell-home:focus-visible`'s ring \(var\(--mustard\)\) is 2\.\d\d:1/.test(r.stderr), r.stderr);
  } finally {
    rmSync(copy, { recursive: true, force: true });
  }
});
