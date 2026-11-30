// The tests of the provisional posters (src/lib/placeholder-posters.mjs, content/placeholders.yml):
// at least four distinct drawings, each a square WebP of at least 1000 px under the 600 KB ceiling,
// in the colours of the template and nothing else, every text from content/; the build writes them
// at their stable URLs, and scripts/check-dist.mjs fails when one is missing from dist/.
// Run with `npm test`. Tests 4 and 5 read the dist/ the build wrote (the `## Test` sequence of
// CLAUDE.md builds first): without dist/, they are skipped and say so.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import yaml from 'js-yaml';

import { PLACEHOLDER_IDS, PLACEHOLDER_SIZE, placeholderContent, placeholderPath, placeholderWebp } from '../src/lib/placeholder-posters.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const MAX_BYTES = 600 * 1024; // scripts/check-dist.mjs
const content = placeholderContent(ROOT);

/** A temporary root whose content/placeholders.yml is the repository's, changed by `edit`. */
function rootWith(edit) {
  const root = mkdtempSync(join(tmpdir(), 'zurp-placeholders-'));
  mkdirSync(join(root, 'content'));
  const c = yaml.load(readFileSync(join(ROOT, 'content', 'placeholders.yml'), 'utf8'));
  edit(c);
  writeFileSync(join(root, 'content', 'placeholders.yml'), yaml.dump(c));
  return root;
}

async function assertPoster(bytes, what) {
  const meta = await sharp(bytes).metadata();
  assert.equal(meta.format, 'webp', what);
  assert.equal(meta.width, meta.height, `${what}: square`);
  assert.ok(meta.width >= 1000, `${what}: ${meta.width} px, at least 1000`);
  assert.ok(bytes.length <= MAX_BYTES, `${what}: ${bytes.length} bytes, at most ${MAX_BYTES}`);
}

test('1. at least four drawings, each drawn from content/placeholders.yml as a distinct square WebP of at least 1000 px, at most 600 KB', async () => {
  assert.ok(PLACEHOLDER_IDS.length >= 4, `${PLACEHOLDER_IDS.length} drawings`);
  assert.deepEqual(content.posters.map((p) => p.id).sort(), [...PLACEHOLDER_IDS].sort(), 'one entry of the content per drawing');
  assert.equal(PLACEHOLDER_SIZE >= 1000, true);
  const seen = new Set();
  for (const id of PLACEHOLDER_IDS) {
    const bytes = await placeholderWebp(id, content);
    await assertPoster(bytes, id);
    assert.equal((await sharp(bytes).metadata()).width, PLACEHOLDER_SIZE, id);
    const key = bytes.toString('base64');
    assert.ok(!seen.has(key), `${id}: not the same image as another`);
    seen.add(key);
  }
  assert.equal(placeholderPath('half-bridge'), 'brand/placeholders/half-bridge.webp');
});

test('2. every colour the drawing code writes is a token of :root in src/layouts/V2Layout.astro', () => {
  const layout = readFileSync(join(ROOT, 'src', 'layouts', 'V2Layout.astro'), 'utf8');
  const rootBlock = layout.match(/:root\s*\{([^}]*)\}/)?.[1] ?? '';
  const tokens = new Set([...rootBlock.matchAll(/--[\w-]+:\s*(#[0-9a-fA-F]{3,8})\b/g)].map((m) => m[1].toLowerCase()));
  assert.ok(tokens.size >= 10, `the palette of V2Layout.astro is read (${tokens.size} colours)`);
  const source = readFileSync(join(ROOT, 'src', 'lib', 'placeholder-posters.mjs'), 'utf8');
  const written = [...source.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map((m) => m[0].toLowerCase());
  assert.ok(written.length >= 10, 'the drawing code writes its colours as hex values');
  for (const c of written) assert.ok(tokens.has(c), `${c} is not a colour of :root in V2Layout.astro`);
  assert.doesNotMatch(source, /\brgba?\(|\bhsla?\(/, 'no colour written otherwise');
});

test('3. every word comes from the content: a text a drawing places but the content lacks fails, a text no drawing places fails, a drawing without its entry fails', async () => {
  const without = structuredClone(content);
  delete without.posters.find((p) => p.id === 'half-bridge').dims.built;
  await assert.rejects(placeholderWebp('half-bridge', without), /half-bridge: content\/placeholders\.yml gives no `dims\.built`/);
  const extra = structuredClone(content);
  extra.posters.find((p) => p.id === 'half-bridge').dims.troll = 'UNDER THE BRIDGE';
  await assert.rejects(placeholderWebp('half-bridge', extra), /half-bridge: .*`dims\.troll`, which its drawing does not place/);
  const missing = rootWith((c) => {
    c.posters = c.posters.filter((p) => p.id !== 'self-fed-pipe');
  });
  assert.throws(() => placeholderContent(missing), /no entry for the drawing self-fed-pipe/);
  const noSlogan = rootWith((c) => {
    delete c.slogan;
  });
  assert.throws(() => placeholderContent(noSlogan), /`slogan` is missing/);
  await assert.rejects(placeholderWebp('perpetual-motion', content), /no drawing "perpetual-motion"/);
});

const built = existsSync(join(DIST, 'brand', 'placeholders'));

test('4. the build writes each one at dist/brand/placeholders/<id>.webp, and nothing else there', { skip: !built && 'no dist/brand/placeholders/: run the build first' }, async () => {
  assert.deepEqual(readdirSync(join(DIST, 'brand', 'placeholders')).sort(), PLACEHOLDER_IDS.map((id) => `${id}.webp`).sort());
  for (const id of PLACEHOLDER_IDS) await assertPoster(readFileSync(join(DIST, placeholderPath(id))), `dist/${placeholderPath(id)}`);
});

test('5. scripts/check-dist.mjs fails when one of them is missing from dist/, and names it', { skip: !built && 'no dist/: run the build first' }, () => {
  const copy = mkdtempSync(join(tmpdir(), 'zurp-dist-'));
  cpSync(DIST, copy, { recursive: true });
  const id = PLACEHOLDER_IDS[PLACEHOLDER_IDS.length - 1];
  const file = join(copy, placeholderPath(id));
  assert.ok(statSync(file).isFile());
  const run = () => spawnSync(process.execPath, [join(ROOT, 'scripts', 'check-dist.mjs'), copy], { cwd: ROOT, encoding: 'utf8' });
  const whole = run();
  assert.equal(whole.status, 0, `the copy of dist/ passes as it is:\n${whole.stderr}`);
  rmSync(file);
  const cut = run();
  assert.equal(cut.status, 1);
  assert.ok(cut.stderr.includes(`missing file at a stable README URL: dist/${placeholderPath(id)}`), cut.stderr);
  rmSync(copy, { recursive: true, force: true });
});
