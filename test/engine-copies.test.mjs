// The engine of each site this repository carries (sites/<site>/zurp-o-matic/, every folder of
// sites/) is a COPY of this one (zurp-o-matic/), identical byte for byte: a copy, not a link (the
// engine finds its site's root from its own place, zurp-o-matic/config.mjs `siteRoot`, and Node
// resolves a link to its real path), so that each site can go back to a repository of its own with
// its engine in it. The engine changes here, and each copy is replaced by this folder whole; it is
// never edited on one side. This test fails as soon as one file differs, or exists on one side
// only, naming the site and the file.
//
// Run with `npm test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENGINE = join(ROOT, 'zurp-o-matic');
const SITES = join(ROOT, 'sites');
/** The sites carried: the folders of sites/, each named. */
const SITE_NAMES = readdirSync(SITES, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();

/** Every file under `dir`, as a path relative to it with `/`, sorted; a link or another entry is listed too, to be compared. */
function filesOf(dir) {
  const out = [];
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out.push({ rel: relative(dir, p).split(sep).join('/'), kind: e.isFile() ? 'file' : 'not a regular file' });
    }
  };
  walk(dir);
  return out.sort((a, b) => (a.rel < b.rel ? -1 : a.rel > b.rel ? 1 : 0));
}

/**
 * What differs between the engine `engine` and its copy `copy`, one line per file: absent from one
 * side, not a regular file, or of other bytes. Empty when the copy is identical.
 * @param {string} engine
 * @param {string} copy
 * @returns {string[]}
 */
function copyDifferences(engine, copy) {
  const a = new Map(filesOf(engine).map((f) => [f.rel, f.kind]));
  const b = new Map(filesOf(copy).map((f) => [f.rel, f.kind]));
  const out = [];
  for (const rel of [...new Set([...a.keys(), ...b.keys()])].sort()) {
    if (!b.has(rel)) out.push(`${rel}: in the engine, absent from the copy`);
    else if (!a.has(rel)) out.push(`${rel}: in the copy only`);
    else if (a.get(rel) !== 'file' || b.get(rel) !== 'file') out.push(`${rel}: not a regular file on both sides`);
    else if (!readFileSync(join(engine, rel)).equals(readFileSync(join(copy, rel)))) out.push(`${rel}: its bytes differ`);
  }
  return out;
}

test('1. the engine of each site carried is this engine, byte for byte: every file of zurp-o-matic/ in sites/<site>/zurp-o-matic/, the same bytes, and no other — for both sites', () => {
  assert.ok(filesOf(ENGINE).length > 10, 'the engine is read');
  assert.deepEqual(SITE_NAMES, ['zurp-astronomics', 'zurp-embedded'], 'the sites carried, each guarded');
  for (const site of SITE_NAMES) {
    const copy = join(SITES, site, 'zurp-o-matic');
    assert.deepEqual(copyDifferences(ENGINE, copy), [], `${site}: the copy differs from the engine (replace sites/${site}/zurp-o-matic/ by zurp-o-matic/ whole)`);
  }
});

test('2. the comparison fails on a file that differs, a file of one side only — in a sub-folder too — and names each', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'zurp-copy-'));
  const put = (path, text) => {
    mkdirSync(dirname(join(tmp, path)), { recursive: true });
    writeFileSync(join(tmp, path), text);
  };
  put('engine/config.mjs', 'a');
  put('engine/catalog/read.mjs', 'b');
  put('copy/config.mjs', 'a');
  put('copy/catalog/read.mjs', 'b');
  const engine = join(tmp, 'engine');
  const copy = join(tmp, 'copy');
  assert.deepEqual(copyDifferences(engine, copy), [], 'identical');
  put('copy/catalog/read.mjs', 'b ');
  put('engine/readme-kit/guide.md', 'g');
  put('copy/catalog/extra.mjs', 'x');
  assert.deepEqual(copyDifferences(engine, copy), [
    'catalog/extra.mjs: in the copy only',
    'catalog/read.mjs: its bytes differ',
    'readme-kit/guide.md: in the engine, absent from the copy',
  ]);
  rmSync(tmp, { recursive: true, force: true });
});
