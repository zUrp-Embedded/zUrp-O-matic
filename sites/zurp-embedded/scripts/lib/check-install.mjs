// SOURCE: zurp-astronomics-site — what a product's page and its firmware/ folder must be in dist/ after the build: the #install block, the ESP Web Tools button and the manifest folder when the catalog holds them, nothing of them otherwise
// AUTHOR: engineer
// DATE: 2026-10-12
// STATUS: active — ticket #101 (replaces scripts/lib/check-firmware.mjs, the ESP Launchpad checks of ticket #96)
// REVISED: 2026-10-16 (ticket #107) — the web bench: its button, dialog frame and « new tab » link in
//   the #install block, its file in dist/<slug>/bench/, none of them without a bench
// REVISED: 2026-10-20 (ticket #111) — textOf and attributesOf exported, for scripts/lib/check-manual.mjs
//
// Pure checks, called by scripts/check-dist.mjs on every product of the built catalog and tested by
// test/install.test.mjs against folders that pass and that do not. Each returns the list of its
// problems, empty when the product is as the catalog says. The product page no longer shows what a
// release installs (ticket #10: the « Bureau of Measures » page has no ESP install block nor web
// bench): what the site still serves of it is checked here, at its routes. textOf and attributesOf
// read the pages for scripts/lib/check-page.mjs.
//
// THE firmware/ FOLDER OF A PRODUCT (dist/<slug>/firmware/):
//   - WITH an ESP publication: exactly <id>/manifest.json and the files it names
//     (src/lib/install.mjs) — a stale file would be served by Pages; the manifest at the size the
//     catalog gives, valid JSON, and each `path` of its builds' parts a file of the same folder at the
//     size the catalog gives;
//   - WITHOUT one: no firmware/ folder at all.
//
// THE bench/ FOLDER OF A PRODUCT (dist/<slug>/bench/, ticket #107):
//   - WITH a bench: exactly <id>/<file>, byte for byte the bench of the catalog (its size and its
//     SHA-256);
//   - WITHOUT one: no bench/ folder at all; and no file of dist/ ending in `_bench.html` but the
//     benches of the catalog (strayBenchProblems).

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { BENCH_SUFFIX } from '../../src/lib/catalog/install.mjs';
import { benchPath, espDirPath, espPublishedPaths } from '../../src/lib/install.mjs';

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** The text of an HTML fragment: tags dropped, entities decoded, white space collapsed. */
export function textOf(html) {
  return html
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) =>
      e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : (ENTITIES[e.toLowerCase()] ?? m))
    .replace(/\s+/g, ' ')
    .trim();
}

/** The attributes of an opening tag's attribute text, values decoded. */
export function attributesOf(text) {
  const out = {};
  for (const [, name, , dq, sq, bare] of text.matchAll(/([^\s=/>]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) {
    out[name.toLowerCase()] = textOf(dq ?? sq ?? bare ?? '');
  }
  return out;
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

/**
 * The problems of dist/<slug>/firmware/ for `product`: exactly the manifest and the files it names
 * when the catalog holds an ESP publication — the manifest valid, each file it names in place at the
 * size the catalog gives — no folder at all when it does not.
 * @param {string} distDir
 * @param {{ slug: string, install: null | { tag: string, esp: null | { id: string, manifest: { name: string, size: number }, files: Array<{ name: string, size: number }> } } }} product
 * @returns {string[]}
 */
export function espDirProblems(distDir, product) {
  const dir = join(distDir, product.slug, 'firmware');
  const where = `dist/${product.slug}/firmware/`;
  const esp = product.install?.esp;
  if (!esp) return existsSync(dir) ? [`${where} exists, the catalog holds no ESP publication for ${product.slug}`] : [];
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [`${where} is missing, the catalog holds an ESP publication (${product.install.tag})`];
  const expected = new Set(espPublishedPaths(product.slug, esp));
  const found = walk(dir).map((abs) => relative(distDir, abs).split(sep).join('/'));
  const problems = found.filter((rel) => !expected.has(rel)).map((rel) => `dist/${rel}: not a file of the ESP publication ${product.install.tag} of the catalog`);

  const folder = espDirPath(product.slug, esp);
  const manifestFile = join(distDir, folder, esp.manifest.name);
  const at = `dist/${folder}/${esp.manifest.name}`;
  if (!existsSync(manifestFile)) return [...problems, `${at} is missing`];
  if (statSync(manifestFile).size !== esp.manifest.size) problems.push(`${at} is ${statSync(manifestFile).size} bytes, the catalog gives ${esp.manifest.size}`);
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(manifestFile, 'utf8').replace(/^﻿/, ''));
  } catch (e) {
    return [...problems, `${at}: not valid JSON — ${String(e?.message ?? e).split('\n')[0]}`];
  }
  const sizes = new Map(esp.files.map((f) => [f.name, f.size]));
  const paths = new Set((Array.isArray(manifest?.builds) ? manifest.builds : []).flatMap((b) => (Array.isArray(b?.parts) ? b.parts : []).map((p) => p?.path)));
  if (!paths.size) problems.push(`${at}: names no file`);
  for (const path of paths) {
    const file = join(distDir, folder, String(path));
    if (!sizes.has(path)) problems.push(`${at}: names ${JSON.stringify(path)}, not a file of the catalog's ESP publication`);
    else if (!existsSync(file) || !statSync(file).isFile()) problems.push(`${at}: names ${JSON.stringify(path)}, missing: dist/${folder}/${path}`);
    else if (statSync(file).size !== sizes.get(path)) problems.push(`dist/${folder}/${path} is ${statSync(file).size} bytes, the catalog gives ${sizes.get(path)}`);
  }
  return problems;
}

/**
 * The problems of dist/<slug>/bench/ for `product`: exactly the bench of the catalog, byte for byte
 * (its size and SHA-256), when the catalog holds one; no folder at all when it does not.
 * @param {string} distDir
 * @param {{ slug: string, install: null | { tag: string, bench?: null | { id: string, name: string, size: number, sha256: string } } }} product
 * @returns {string[]}
 */
export function benchDirProblems(distDir, product) {
  const dir = join(distDir, product.slug, 'bench');
  const where = `dist/${product.slug}/bench/`;
  const bench = product.install?.bench;
  if (!bench) return existsSync(dir) ? [`${where} exists, the catalog holds no bench for ${product.slug}`] : [];
  if (!existsSync(dir) || !statSync(dir).isDirectory()) return [`${where} is missing, the catalog holds a bench (${product.install.tag})`];
  const expected = benchPath(product.slug, bench);
  const found = walk(dir).map((abs) => relative(distDir, abs).split(sep).join('/'));
  const problems = found.filter((rel) => rel !== expected).map((rel) => `dist/${rel}: not the bench ${bench.name} of the catalog (${product.install.tag})`);
  const file = join(distDir, expected);
  if (!existsSync(file) || !statSync(file).isFile()) return [...problems, `dist/${expected} is missing`];
  const bytes = readFileSync(file);
  if (bytes.length !== bench.size) problems.push(`dist/${expected} is ${bytes.length} bytes, the catalog gives ${bench.size}`);
  else if (createHash('sha256').update(bytes).digest('hex') !== bench.sha256) problems.push(`dist/${expected} is not the bench of the release byte for byte (its SHA-256 differs from the catalog's)`);
  return problems;
}

/**
 * Every file of dist/ whose name ends in `_bench.html` and is not a bench of the built catalog: a
 * bench the catalog does not hold must not be served.
 * @param {string} distDir
 * @param {Array<{ slug: string, install: null | { bench?: null | { id: string, name: string } } }>} products
 * @returns {string[]}
 */
export function strayBenchProblems(distDir, products) {
  const expected = new Set(products.filter((p) => p.install?.bench).map((p) => benchPath(p.slug, p.install.bench)));
  return walk(distDir)
    .map((abs) => relative(distDir, abs).split(sep).join('/'))
    .filter((rel) => rel.endsWith(BENCH_SUFFIX) && !expected.has(rel))
    .map((rel) => `dist/${rel}: a bench file, not a bench of the built catalog`);
}
