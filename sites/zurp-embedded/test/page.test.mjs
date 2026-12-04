// The tests of a product page (ticket #10, the « Bureau of Measures » page of a library): what each
// part shows from the built catalog (src/lib/sheet-page.mjs), the guard scripts/check-dist.mjs runs
// on every page (scripts/lib/check-page.mjs) — a page as the site writes it passes, every property
// made false fails —, the texts all in content/, and the pages of the offline build in dist/.
//
// Run with `npm test` (needs `npm ci`). The catalog is the simulator's, read into a temporary root
// (the loader empties .zurp-catalog/ of its root, never the repository's). The last tests read the
// pages the build wrote in dist/ (the `## Test` sequence of CLAUDE.md builds first): without dist/,
// they are skipped, saying so.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { readConfig } from '../zurp-o-matic/config.mjs';
import { artifactFile, readAndSnapshot } from '../zurp-o-matic/catalog/loader.mjs';
import { loadBuiltCatalog } from '../zurp-o-matic/catalog/built.mjs';
import { withInterpretation } from '../src/lib/interpretation.mjs';
import { catalogContent, licenseContent, siteContent } from '../src/lib/content.mjs';
import { formatFactor, productPage, productPageTexts } from '../src/lib/sheet-page.mjs';
import { elementsWith, productPageProblems, repoLinkProblems } from '../scripts/lib/check-page.mjs';
import { textOf } from '../scripts/lib/check-install.mjs';
import { cssRules, inlineStyles } from '../scripts/lib/check-style.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const CONFIG = readConfig(ROOT);
const TEXTS = productPageTexts(siteContent(ROOT));
const OPTIONS = { texts: TEXTS, statuses: catalogContent(ROOT).statuses, licences: licenseContent(ROOT) };

/**
 * The catalog of the simulator, as the scripts after the build assemble it: read by the engine with
 * the site's configuration into a temporary root, each product read with the site's interpretation
 * (scripts/check-dist.mjs and src/data/catalog.ts do the same).
 */
async function simulatorCatalog() {
  const root = mkdtempSync(join(tmpdir(), 'zurp-root-'));
  cpSync(join(ROOT, 'content'), join(root, 'content'), { recursive: true });
  cpSync(join(ROOT, 'catalog-simulator'), join(root, 'catalog-simulator'), { recursive: true });
  const config = { ...CONFIG, root, files: { ...CONFIG.files, simulator: join(root, 'catalog-simulator') } };
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' }, config });
  const { products } = await loadBuiltCatalog({ snapshotFile: join(root, '.zurp-catalog', 'remote.json'), root, config });
  return Object.fromEntries(products.map((p) => [p.slug, withInterpretation(p, (sha256) => readFileSync(artifactFile(root, sha256)))]));
}
const CATALOG = await simulatorCatalog();
const GREMLIN = CATALOG.gremlin;
/** A product of astro, without measurements, file status nor install command, with a software licence. */
const KRAKEN = CATALOG.kraken;
/** The library of the simulator whose sheet declares its measurements test data (`illustrative: true`). */
const MIRAGE = CATALOG.mirage;
/** The products of the simulator with sheet data: every other one has none. */
const WITH_DATA = ['gremlin', 'mirage', 'basilisk'];

/** Gremlin with its measurements reordered: `order` the indexes of its results. */
const reordered = (order) => ({ ...GREMLIN, measurements: { ...GREMLIN.measurements, results: order.map((i) => GREMLIN.measurements.results[i]) } });

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A page holding what the guard reads, as src/pages/[slug]/index.astro and its components write it
 * (their data-* attributes, the order of the parts), from the model of `product`.
 */
function pageHtml(product) {
  const w = productPage(product, OPTIONS);
  const cartouche = `<dl>${w.cartouche.map((b) => `<div><dt>${esc(b.label)}</dt><dd data-cartouche-value="${b.key}">${esc(b.value)}</dd></div>`).join('')}</dl>`;
  const licences = w.licences.length ? `<p>${w.licences.map((l) => `<span class="licence" data-licence="${l.kind}">${esc(l.text)}</span>`).join('')}</p>` : '';
  const install = w.install
    ? `<div class="install" data-install-command><span>${esc(w.install.label)}</span><pre><span aria-hidden="true">${esc(w.install.prompt)}</span> <code data-command>${esc(w.install.command)}</code></pre></div>`
    : '';
  const tabs =
    `<nav data-file-tabs>${w.tabs.anchors.map((a) => `<a class="file-tab" href="${a.href}" data-file-tab>${esc(a.text)}</a>`).join('')}` +
    `<a class="file-tab" href="${esc(w.tabs.repo.href)}" target="_blank" rel="noopener" data-repo-link>${esc(w.tabs.repo.text)} <span aria-hidden="true">${w.tabs.repo.arrow}</span></a></nav>`;
  const s = w.slip;
  const slip = s
    ? `<div data-slip-wrap><aside data-slip><div aria-hidden="true" data-slip-strip></div><div data-slip-sheet><p data-slip-title>${esc(s.title)}</p>${s.notice ? `<p data-illustrative>${esc(s.notice)}</p>` : ''}<p data-slip-line>${esc(s.line)}</p><p data-slip-figure>${esc(s.figure)}</p>` +
      (s.verdict ? `<p data-slip-verdict data-winner="${s.verdict.winner}">${esc(s.verdict.text)}</p>` : '') +
      (s.rules.length
        ? `<div>${s.rules.map((r) => `<div data-slip-rule="${r.side}"><span data-rule-label>${esc(r.label)}</span><span><span style="width: ${r.width}%"></span></span><span data-rule-value>${esc(r.value)}</span></div>`).join('')}</div>`
        : '') +
      `<dl>${s.fields.map((f) => `<div data-slip-field="${f.key}"><dt>${esc(f.label)}</dt><dd>${esc(f.value)}</dd></div>`).join('')}</dl><p data-slip-valid>${esc(s.valid)}</p></div></aside></div>`
    : '';
  const head = (sect) =>
    `<div class="block-band" data-block="band"><span class="block-n" data-block="number">${sect.n}</span><span aria-hidden="true">${esc(sect.separator)}</span>` +
    `<h2 id="${sect.id}-title" class="block-title" data-block="title" data-section-title>${esc(sect.title)}</h2><span class="block-ref" data-block="ref" data-section-ref>${esc(sect.reference)}</span></div>`;
  const m = w.measurements;
  const measurements = m
    ? `<section class="block" id="${m.id}" aria-labelledby="${m.id}-title" data-block="block" data-measurements>${head(m)}<div data-block="body"><table><thead><tr>${m.heads.map((h) => `<th data-head>${esc(h)}</th>`).join('')}</tr></thead><tbody>` +
      m.rows
        .map(
          (r) =>
            `<tr data-measure${r.winner ? ` data-winner="${r.winner}"` : ''}><td data-cell="quantity"><a href="${esc(r.protocol)}" data-protocol>${esc(r.quantity)}</a></td>` +
            `<td data-cell="reference">${esc(r.reference)}</td><td data-cell="value">${esc(r.value)}</td>` +
            `<td data-cell="gap"><span data-gap>${esc(r.gap)}</span>${r.wins ? ` <span data-wins>${esc(r.wins)}</span>` : ''}</td></tr>`,
        )
        .join('') +
      `</tbody></table><p id="conditions" data-conditions>${esc(m.conditions)}</p>` +
      (m.stamp ? `<div class="measured-stamp" data-stamp><span>${esc(m.stamp.title)}</span> <span data-stamp-line>${esc(m.stamp.line)}</span></div>` : '') +
      (m.specimen ? `<div class="specimen-stamp" data-specimen><span class="stamp-title">${esc(m.specimen.word)}</span></div>` : '') +
      '</div></section>'
    : '';
  const f = w.fileStatus;
  const fileStatus = f
    ? `<section class="block" id="${f.id}" aria-labelledby="${f.id}-title" data-block="block" data-file-status>${head(f)}<div data-block="body"><table><tbody>${f.entries
        .map((e) => `<tr data-file-entry data-state="${e.state}"><td><span data-state-label>${esc(e.label)}</span></td><td data-entry-text>${esc(e.text)}</td></tr>`)
        .join('')}</tbody></table></div></section>`
    : '';
  return `<!DOCTYPE html><html lang="en"><body><header></header><main><section><div>${cartouche}<h1>${esc(w.name)}</h1><p>${esc(w.tagline)}</p>${licences}${install}${tabs}</div>${slip}</section>${measurements}${fileStatus}</main><footer></footer></body></html>`;
}

const problems = (html, product) => productPageProblems(html, product, OPTIONS).join('\n');

// 1 -------------------------------------------------------------------------------------------------
test('1. Gremlin: the cartouche, the slip of its first measurement (×2.5 against ArduinoJson 7), its 4 measurements and their gaps — jsmn winning one —, its 4 file entries, its install command', () => {
  const w = productPage(GREMLIN, OPTIONS);
  assert.deepEqual(w.cartouche.map((b) => b.value), ['WIP', 'No release', 'Library'], 'the label of statuses.wip, no release, the category');
  assert.equal(w.name, 'Gremlin');
  assert.equal(w.tagline, 'A streaming JSON parser for microcontrollers, in a few kilobytes of RAM.');
  assert.deepEqual(w.licences, [], 'Gremlin has no licence: no stamp, never an error');
  assert.deepEqual(w.install, { label: 'INSTALL', prompt: '$', command: 'pio pkg install --library "zurp-embedded/gremlin"' });

  const s = w.slip;
  assert.equal(s.figure, '×2.5');
  assert.equal(s.line, 'Decode time, 1 KB document, against ArduinoJson 7');
  assert.deepEqual(s.verdict, { winner: 'product', text: 'Gremlin wins' });
  assert.deepEqual(s.rules, [
    { side: 'reference', label: 'REF.', value: '1030 µs', width: 100 },
    { side: 'product', label: 'Gremlin', value: '412 µs', width: 40 },
  ], 'one scale, the larger value filling it');
  assert.deepEqual(s.fields.map((f) => [f.label, f.value]), [
    ['COMMIT', '3f9c2e1'],
    ['PASSES', '50 · median'],
    ['MACHINE', 'ESP32-S3 at 240 MHz, ESP-IDF 5.3'],
    ['DATE', '2026-11-20'],
  ]);
  assert.equal(s.valid, 'VALID FOR THE COMMIT ABOVE ONLY.');

  const m = w.measurements;
  assert.equal(m.rows.length, 4, 'the Encode time, without a protocol, is not in the catalog nor on the page');
  assert.ok(!m.rows.some((r) => r.quantity.startsWith('Encode time')));
  assert.deepEqual(m.rows.map((r) => r.gap), ['×2.5', '×2.0', '×1.4', '—']);
  assert.deepEqual(m.rows.map((r) => r.winner), ['product', 'product', 'reference', null]);
  assert.deepEqual(m.rows.map((r) => r.wins), ['Gremlin wins', 'Gremlin wins', 'jsmn wins', null], 'the line where jsmn wins says so');
  assert.deepEqual(m.rows.map((r) => r.reference), ['ArduinoJson 7 · 1030 µs', 'ArduinoJson 7 · 1.6 MB/s', 'jsmn · 9.8 KB', '—']);
  assert.deepEqual(m.rows.map((r) => r.value), ['412 µs', '3.2 MB/s', '14.2 KB', '312 bytes']);
  assert.deepEqual(m.rows.map((r) => r.protocol), GREMLIN.measurements.results.map((r) => r.protocol.url), 'each line to its protocol');
  assert.deepEqual(m.heads, ['QUANTITY', 'REFERENCE', 'GREMLIN', 'RATIO'], 'the product\'s column headed by its name in capitals, as the three others');
  assert.equal(m.conditions, 'Measurement conditions: ESP32-S3 at 240 MHz, ESP-IDF 5.3, 50 passes, median. Each quantity links to its protocol, replayable. A line without a protocol is not published.');
  assert.deepEqual(m.stamp, { title: 'MEASURED', line: '2026-11-20 · 3f9c2e1' });
  assert.equal(m.specimen, null, 'measurements: no SPECIMEN');

  assert.deepEqual(w.fileStatus.entries.map((e) => [e.state, e.label]), [
    ['done', 'DONE'],
    ['in-progress', 'IN PROGRESS'],
    ['not-started', 'NOT STARTED'],
    ['out-of-scope', 'OUT OF SCOPE'],
  ]);
  assert.deepEqual([m, w.fileStatus].map((x) => [x.n, x.separator, x.title, x.reference]), [
    [1, '/', 'Measurements', 'GREMLIN / SECT. 1'],
    [2, '/', 'File status', 'GREMLIN / SECT. 2'],
  ], 'the band says « 1 / Measurements » (ticket #29): the number, the separator, the title');
  assert.deepEqual(w.tabs.anchors.map((a) => [a.text, a.href]), [
    ['Measurements', '#measurements'],
    ['Status', '#status'],
    ['Conditions', '#conditions'],
  ]);
  assert.deepEqual(w.tabs.repo, { href: 'https://github.com/zUrp-Embedded/gremlin', text: 'Full file', arrow: '↗' });
});

// 2 -------------------------------------------------------------------------------------------------
test('2. a product without the three data (an astro product): no slip, no « Measurements », no « File status », no install block; « Full file » alone; the cartouche, the name, the sentence and its licence', () => {
  for (const p of Object.values(CATALOG).filter((p) => !WITH_DATA.includes(p.slug))) {
    const w = productPage(p, OPTIONS);
    assert.equal(w.slip, null, p.slug);
    assert.equal(w.measurements, null, p.slug);
    assert.equal(w.fileStatus, null, p.slug);
    assert.equal(w.install, null, p.slug);
    assert.deepEqual(w.tabs.anchors, [], `${p.slug}: « Full file » alone`);
  }
  const w = productPage(KRAKEN, OPTIONS);
  assert.deepEqual(w.cartouche.map((b) => b.value), [OPTIONS.statuses[KRAKEN.status].label, KRAKEN.release?.tag ?? 'No release', KRAKEN.category]);
  assert.ok(w.licences.length >= 1 && w.licences[0].kind === 'software', 'Kraken has a software licence in the simulator');
  assert.deepEqual(w.licences.map((l) => l.text), [`Software · ${KRAKEN.license.spdx_id}`]);
  assert.equal(problems(pageHtml(KRAKEN), KRAKEN), '');
});

// 3 -------------------------------------------------------------------------------------------------
test('3. a first measurement without a comparison: the slip shows its value and unit, without rules nor winner; a page drawing rules for it fails', () => {
  const p = reordered([3, 0, 1, 2]);
  const s = productPage(p, OPTIONS).slip;
  assert.equal(s.figure, '312 bytes');
  assert.equal(s.line, 'Peak RAM, 1 KB document');
  assert.deepEqual(s.rules, []);
  assert.equal(s.verdict, null);
  const html = pageHtml(p);
  assert.equal(problems(html, p), '');
  assert.doesNotMatch(html, /data-slip-rule/);
  // The page of Gremlin (rules, a factor) for this product: refused.
  const drawn = pageHtml(GREMLIN);
  assert.match(problems(drawn, p), /the slip's figure is \["×2\.5"\], expected \["312 bytes"\]/);
  assert.match(problems(drawn, p), /the slip's graduated rules are .*, expected \[\] \(no comparison: no rule\)/);
  assert.match(problems(drawn, p), /the slip says who wins, its first measurement has no comparison/);
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the factor is the catalog\'s, shown with one decimal, never recomputed; the reference winning, or a tie, is said in the slip', () => {
  assert.equal(formatFactor(2, TEXTS), '×2.0');
  assert.equal(formatFactor(2.5, TEXTS), '×2.5');
  assert.equal(formatFactor(1.4489795918367347, TEXTS), '×1.4');
  assert.equal(formatFactor(1, TEXTS), '×1.0');
  const flash = productPage(reordered([2, 0, 1, 3]), OPTIONS).slip;
  assert.equal(flash.figure, '×1.4');
  assert.deepEqual(flash.verdict, { winner: 'reference', text: 'jsmn wins' }, 'the reference wins: the slip says it');
  assert.deepEqual(flash.rules.map((r) => [r.side, r.value, r.width]), [['reference', '9.8 KB', 69], ['product', '14.2 KB', 100]]);
  // A tie, and a factor the catalog gives that the values would not: the catalog's is shown.
  const first = GREMLIN.measurements.results[0];
  const tie = { ...GREMLIN, measurements: { ...GREMLIN.measurements, results: [{ ...first, comparison: { ...first.comparison, value: 412, factor: 1, winner: 'tie' } }] } };
  const t = productPage(tie, OPTIONS);
  assert.deepEqual([t.slip.figure, t.slip.verdict.text, t.measurements.rows[0].wins], ['×1.0', 'Tie', 'Tie']);
  const odd = { ...GREMLIN, measurements: { ...GREMLIN.measurements, results: [{ ...first, comparison: { ...first.comparison, factor: 3.14 } }] } };
  assert.equal(productPage(odd, OPTIONS).slip.figure, '×3.1', 'the factor of the catalog, not 1030 / 412');
});

// 5 -------------------------------------------------------------------------------------------------
test('5. the guard of a page (scripts/lib/check-page.mjs): the page as the site writes it passes; each part absent, extra or saying otherwise than the catalog fails', () => {
  const g = pageHtml(GREMLIN);
  const k = pageHtml(KRAKEN);
  assert.equal(problems(g, GREMLIN), '');
  assert.equal(problems(k, KRAKEN), '');
  const fails = (html, product, re, why) => assert.match(problems(html, product), re, why);

  // Presence follows the catalog: Gremlin's parts on Kraken's page, none of them on Gremlin's.
  fails(g, KRAKEN, /1 measurement slip\(s\) \[data-slip\], expected 0 \(the catalog holds no measurement\)/);
  fails(g, KRAKEN, /1 « Measurements » section\(s\) \[data-measurements\], expected 0/);
  fails(g, KRAKEN, /1 « File status » section\(s\) \[data-file-status\], expected 0/);
  fails(g, KRAKEN, /1 install block\(s\) \[data-install-command\], expected 0 \(the sheet has no install command\)/);
  fails(k, GREMLIN, /0 measurement slip\(s\) \[data-slip\], expected 1 \(the catalog holds measurements\)/);
  fails(k, GREMLIN, /0 « Measurements » section\(s\)/);
  fails(k, GREMLIN, /0 « File status » section\(s\)/);
  fails(k, GREMLIN, /0 install block\(s\) \[data-install-command\], expected 1/);

  // The slip.
  fails(g.replace('data-slip-figure>×2.5', 'data-slip-figure>×2.4'), GREMLIN, /the slip's figure is \["×2\.4"\], expected \["×2\.5"\]/);
  fails(g.replace('data-winner="product">Gremlin wins</p>', 'data-winner="reference">Gremlin wins</p>'), GREMLIN, /the slip does not say who wins as the catalog does/);
  fails(g.replace(/<p data-slip-verdict[^>]*>[^<]*<\/p>/, ''), GREMLIN, /the slip does not say who wins/);
  fails(g.replace(/<div data-slip-rule="reference">[\s\S]*?<\/span><\/div>/, ''), GREMLIN, /the slip's graduated rules are/);
  fails(g.replace('<dd>3f9c2e1</dd>', '<dd>0000000</dd>'), GREMLIN, /the slip's fields are .*0000000/);
  fails(g.replace('data-slip-line>Decode time, 1 KB document, against ArduinoJson 7', 'data-slip-line>Decode time, 1 KB document'), GREMLIN, /the slip's line/);
  fails(g.replace('VALID FOR THE COMMIT ABOVE ONLY.', ''), GREMLIN, /the slip's validity line/);

  // « Measurements »: rows, gaps, winners, protocols, conditions, stamp.
  fails(g.replace(/<tr data-measure[^>]*>(?:(?!<\/tr>)[\s\S])*Peak RAM[\s\S]*?<\/tr>/, ''), GREMLIN, /3 measurement row\(s\) in the section \(3 on the page\), the catalog holds 4/);
  fails(g.replace('<span data-gap>×1.4</span>', '<span data-gap>×1.5</span>'), GREMLIN, /measurement row 3 \("Flash footprint"\): the gap is \["×1\.5"\], expected "×1\.4"/);
  fails(g.replace('data-winner="reference"><td data-cell="quantity">', 'data-winner="product"><td data-cell="quantity">'), GREMLIN, /measurement row 3 .*: data-winner is "product", the catalog's winner is "reference"/);
  fails(g.replace('<span data-wins>jsmn wins</span>', '<span data-wins>Gremlin wins</span>'), GREMLIN, /measurement row 3 .*: says who wins \["Gremlin wins"\]/);
  fails(g.replace('<td data-cell="reference">—</td>', '<td data-cell="reference">jsmn · 0 bytes</td>'), GREMLIN, /measurement row 4 .*: the reference says "jsmn · 0 bytes", expected "—"/);
  fails(g.replace('blob/HEAD/7_Docs/footprint.md', 'blob/HEAD/BENCHMARKS.md'), GREMLIN, /measurement row 3 .*: the quantity is not one link to its protocol/);
  fails(g.replace('<td data-cell="value">412 µs</td>', '<td data-cell="value">412</td>'), GREMLIN, /measurement row 1 .*: the value says "412", expected "412 µs"/);
  fails(g.replace('id="conditions" ', ''), GREMLIN, /the conditions' sentence \(id "conditions"\)/);
  fails(g.replace('<th data-head>GREMLIN</th>', '<th data-head>Gremlin</th>'), GREMLIN, /the heads of the measurements' table are \["QUANTITY","REFERENCE","Gremlin","RATIO"\][\s\S]*the heads \["Gremlin"\] of the measurements' table are not in capitals/);
  fails(g.replace('<th data-head>RATIO</th>', ''), GREMLIN, /the heads of the measurements' table are \["QUANTITY","REFERENCE","GREMLIN"\]/);
  fails(g.replace('data-stamp-line>2026-11-20 · 3f9c2e1', 'data-stamp-line>2026-11-20'), GREMLIN, /the stamp does not say/);
  fails(g.replace('id="measurements" aria-labelledby', 'id="results" aria-labelledby'), GREMLIN, /the « Measurements » section's id is "results"/);

  // « File status ».
  fails(g.replace('data-state="not-started"', 'data-state="done"'), GREMLIN, /file status .*, the catalog gives/);
  fails(g.replace(/<tr data-file-entry data-state="out-of-scope">[\s\S]*?<\/tr>/, ''), GREMLIN, /file status .*, the catalog gives/);
  fails(g.replace('<span data-state-label>IN PROGRESS</span>', '<span data-state-label>WIP</span>'), GREMLIN, /file status .*"WIP"/);

  // The install command, the cartouche, the licences, the titles, the tabs.
  fails(g.replace('zurp-embedded/gremlin&quot;</code>', 'zurp-embedded/kraken&quot;</code>'), GREMLIN, /the install command is .*kraken/);
  fails(g.replace('data-cartouche-value="revision">No release', 'data-cartouche-value="revision">v1.0.0'), GREMLIN, /the cartouche's revision says \["v1\.0\.0"\], expected "No release"/);
  fails(g.replace('data-cartouche-value="status">WIP', 'data-cartouche-value="status">wip'), GREMLIN, /the cartouche's status says \["wip"\], expected "WIP"/);
  fails(k.replace(/<span class="licence" data-licence="software">[^<]*<\/span>/, ''), KRAKEN, /licence stamps \[\], the catalog gives \[\{"kind":"software"/);
  fails(g.replace('<nav', '<p><span data-licence="software">Software · MIT</span></p><nav'), GREMLIN, /licence stamps \[\{"kind":"software","text":"Software · MIT"\}\], the catalog gives \[\]/);
  fails(g.replace('>File status</h2>', '>Status</h2>'), GREMLIN, /section titles \["Measurements","Status"\]/);
  fails(g.replace('data-block="number">2<', 'data-block="number">3<'), GREMLIN, /the « File status » section is numbered \["3"\], expected \["2"\]/);
  fails(g.replace('<span class="block-n" data-block="number">1</span>', ''), GREMLIN, /the « Measurements » section is numbered \[\], expected \["1"\]/);
  fails(g.replace('>GREMLIN / SECT. 1<', '>Gremlin / SECT. 1<'), GREMLIN, /the section reference "Gremlin \/ SECT\. 1" does not carry the product's name in capitals \("GREMLIN"\)/);

  // Nothing of the inherited parts: the ESP button, the #install block, the bench, the manual's tabs.
  const inherited = [
    ['<esp-web-install-button manifest="/kraken/firmware/x/manifest.json"></esp-web-install-button>', /1 ESP Web Tools button\(s\), a part the product page no longer shows/],
    ['<section id="install" data-install><h2>Install</h2></section>', /1 #install block\(s\) \[data-install\]/],
    ['<button type="button" data-bench="/kraken/bench/x/k_bench.html">Bench</button>', /1 bench button\(s\) \[data-bench\]/],
    ['<iframe allow="serial" data-bench-frame></iframe>', /1 bench frame\(s\)/],
    ['<div data-manual><div role="tablist"><button role="tab">Overview</button></div></div>', /1 manual block\(s\) \[data-manual\][\s\S]*1 manual tab\(s\)/],
  ];
  for (const [part, re] of inherited) fails(k.replace('</main>', `${part}</main>`), KRAKEN, re, part);
  fails(g.replace('<a class="file-tab" href="#status" data-file-tab>Status</a>', ''), GREMLIN, /filing tabs .*, expected .*one per section present/);
  fails(k.replace('<nav data-file-tabs>', '<nav data-file-tabs><a class="file-tab" href="#measurements" data-file-tab>Measurements</a>'), KRAKEN, /filing tabs \[\{"href":"#measurements"/);
  fails(g.replace('<p id="conditions"', '<p id="conds"'), GREMLIN, /the filing tab "Conditions" points at #conditions, which is not on the page/);
});

// 6 -------------------------------------------------------------------------------------------------
test('6. the guard of the repository link: one link to the repository, « Full file ↗ » in a new tab, the last link of the row of the filing tabs', () => {
  const t = TEXTS;
  const html = pageHtml(GREMLIN);
  assert.deepEqual(repoLinkProblems(html, GREMLIN, { texts: t }), []);
  const check = (h) => repoLinkProblems(h, GREMLIN, { texts: t }).join('\n');
  const link = /<a class="file-tab" href="https:\/\/github\.com\/zUrp-Embedded\/gremlin"[^>]*>[\s\S]*?<\/a>/;
  const [own] = html.match(link);
  assert.match(check(html.replace(link, '')), /0 repository link\(s\) \[data-repo-link\], expected 1/);
  assert.match(check(html.replace('</main>', `${own}</main>`)), /2 repository link\(s\)/);
  assert.match(check(html.replace(link, '').replace('<nav data-file-tabs>', `<nav data-file-tabs>${own}`)), /not the last link of the row of the filing tabs/);
  assert.match(check(html.replace(link, '').replace('</main>', `${own}</main>`)), /not the last link of the row of the filing tabs/);
  assert.match(check(html.replace(' target="_blank"', '')), /does not open a new tab/);
  assert.match(check(html.replace('Full file <span', 'GitHub <span')), /says "GitHub ↗", expected "Full file ↗"/);
  assert.match(check(html.replace('href="https://github.com/zUrp-Embedded/gremlin"', 'href="https://github.com/x"')), /the product's repository is/);
  assert.match(check(html.replace('rel="noopener" data-repo-link', 'rel="noopener" role="tab" data-repo-link')), /role="tab", it is a link/);
});

// 7 -------------------------------------------------------------------------------------------------
test('7. every text of the page is in content/ (site.yml `product`): none is written in the page, its components or its model; a missing one fails, named', () => {
  const leaves = (o, at = []) => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [[[...at, k].join('.'), v]] : v && typeof v === 'object' && !Array.isArray(v) ? leaves(v, [...at, k]) : []));
  const words = leaves(TEXTS).filter(([key]) => !key.startsWith('manual.'));
  // The fixed words (no marker), long enough to be told apart from code.
  const fixed = words.map(([, v]) => v).filter((v) => !v.includes('{{') && v.length >= 4);
  assert.ok(fixed.includes('MEASURED') && fixed.includes('VALID FOR THE COMMIT ABOVE ONLY.') && fixed.includes('OUT OF SCOPE'));
  const files = [
    join(ROOT, 'src', 'pages', '[slug]', 'index.astro'),
    join(ROOT, 'src', 'lib', 'sheet-page.mjs'),
    ...readdirSync(join(ROOT, 'src', 'components', 'v2')).filter((f) => /^(MeasurementSlip|MeasurementsSection|FileStatusSection)\.astro$/.test(f)).map((f) => join(ROOT, 'src', 'components', 'v2', f)),
  ];
  assert.equal(files.length, 5);
  assert.ok(!existsSync(join(ROOT, 'src', 'components', 'v2', 'SectionHead.astro')), 'the head of a section is the block\'s band (ticket #29)');
  const found = [];
  for (const file of files) {
    // The code only: the comments name the texts they place.
    const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const word of fixed) {
      const quoted = [`'${word}'`, `"${word}"`, `>${word}<`, `\`${word}\``];
      if (quoted.some((q) => code.includes(q))) found.push(`${file.slice(ROOT.length + 1)}: ${word}`);
    }
  }
  assert.deepEqual(found, []);
  // The small rounded corners of the mock-up « Bureau chaleureux » (ticket #29: the tabs, the labels,
  // the install block, the table's frame, the pills), none larger than the table's 6 px — the 10 px
  // of a block are the block's (Block.astro).
  const radii = files.flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/border-(?:[a-z]+-)*radius\s*:\s*([^;}]+)/g)].map((r) => r[1].trim()));
  assert.ok(radii.length >= 5, radii.join(', '));
  assert.deepEqual(radii.filter((r) => !(/^\d+(\.\d+)?px$/.test(r) && parseFloat(r) <= 6)), [], 'a corner larger than the mock-up\'s');
  // A missing text fails, with its key.
  const site = siteContent(ROOT);
  const without = structuredClone(site);
  delete without.product.slip.valid;
  delete without.product.fileStatus.states['out-of-scope'];
  assert.throws(() => productPageTexts(without), /`product\.slip\.valid`, `product\.fileStatus\.states\.out-of-scope` missing/);
});

// 8 -------------------------------------------------------------------------------------------------
const built = existsSync(join(DIST, 'gremlin', 'index.html'));
const page = (slug) => readFileSync(join(DIST, slug, 'index.html'), 'utf8');

test('8. the built page of Gremlin (dist/): its cartouche, its slip, its 4 measurements with ×2.5, ×2.0, ×1.4 and —, jsmn winning one, its stamp, its file status, its install command', { skip: !built && 'no dist/gremlin/index.html: run the build first' }, () => {
  const html = page('gremlin');
  assert.equal(problems(html, GREMLIN), '');
  const all = (name, value) => elementsWith(html, name, value).map((el) => textOf(el.inner));
  assert.deepEqual(['status', 'revision', 'class'].map((k) => all('data-cartouche-value', k)[0]), ['WIP', 'No release', 'Library']);
  const [slip] = elementsWith(html, 'data-slip');
  const slipText = textOf(slip.inner);
  for (const s of ['×2.5', 'ArduinoJson 7', '3f9c2e1', '50', 'median', 'ESP32-S3 at 240 MHz, ESP-IDF 5.3', '2026-11-20', 'VALID FOR THE COMMIT ABOVE ONLY.']) assert.ok(slipText.includes(s), `the slip says ${s}`);
  assert.equal(elementsWith(slip.inner, 'data-slip-rule').length, 2, 'two graduated rules');
  const rows = elementsWith(html, 'data-measure');
  assert.equal(rows.length, 4);
  assert.ok(!html.includes('Encode time'), 'the measurement without a protocol is not on the page');
  assert.deepEqual(rows.map((r) => textOf(elementsWith(r.inner, 'data-gap')[0].inner)), ['×2.5', '×2.0', '×1.4', '—']);
  assert.equal(rows[2].attrs['data-winner'], 'reference');
  assert.match(textOf(rows[2].inner), /jsmn wins/);
  assert.equal(textOf(elementsWith(rows[3].inner, 'data-cell', 'reference')[0].inner), '—', 'Peak RAM: no reference');
  assert.deepEqual(rows.map((r) => elementsWith(r.inner, 'data-protocol')[0].attrs.href), GREMLIN.measurements.results.map((r) => r.protocol.url));
  assert.equal(textOf(elementsWith(html, 'data-stamp')[0].inner), 'MEASURED 2026-11-20 · 3f9c2e1');
  assert.equal(elementsWith(html, 'data-specimen').length, 0, 'measurements: no SPECIMEN');
  assert.deepEqual(all('data-head'), ['QUANTITY', 'REFERENCE', 'GREMLIN', 'RATIO'], 'the product\'s column in capitals');
  assert.deepEqual(all('data-section-title'), ['Measurements', 'File status']);
  assert.deepEqual(all('data-block', 'number'), ['1', '2'], 'each section numbered in its band');
  assert.deepEqual(all('data-section-ref'), ['GREMLIN / SECT. 1', 'GREMLIN / SECT. 2'], 'the product\'s name in capitals, no file number');
  assert.ok(!/ZE-014|FILE No\./.test(html), 'no placeholder of the template');
  assert.deepEqual(elementsWith(html, 'data-file-entry').map((e) => e.attrs['data-state']), ['done', 'in-progress', 'not-started', 'out-of-scope']);
  assert.ok(elementsWith(html, 'data-file-entry').every((e) => elementsWith(e.inner, 'data-state-label').length === 1), 'each entry with its pill');
  assert.equal(all('data-command')[0], 'pio pkg install --library "zurp-embedded/gremlin"');
});

test('9b. a product whose sheet writes its category and its three data by language (the simulator\'s Basilisk, ticket #134), in the dist/ the build wrote: a version of each per language — the cartouche\'s class, the install command, the slip, the table, conditions and stamp of « Measurements », the entries of « File status » —, its sections, their anchors and its filing tabs once; the page checked in each language — a version wrong, or a language missing, is caught', { skip: !built && 'no dist/: run the build first' }, () => {
  const basilisk = CATALOG.basilisk;
  assert.deepEqual(basilisk.category, { en: 'Adapter', fr: 'Adaptateur' });
  assert.deepEqual(['measurements', 'fileStatus', 'installCommand'].map((k) => Object.keys(basilisk[k])), [['en', 'fr'], ['en', 'fr'], ['en', 'fr']], 'the three data, judged, by language');
  const html = page('basilisk');
  assert.equal(problems(html, basilisk), '', 'as the catalog says, in each language');
  for (const id of ['measurements', 'status', 'conditions']) assert.equal(elementsWith(html, 'id', id).length, 1, `#${id}: one anchor`);
  for (const part of ['data-file-tabs', 'data-measurements', 'data-file-status', 'data-install-command', 'data-conditions']) assert.equal(elementsWith(html, part).length, 1, `${part}: one`);
  assert.deepEqual(elementsWith(html, 'data-file-tab').map((t) => t.attrs.href), ['#measurements', '#status', '#conditions'], 'the filing tabs, once');
  for (const [part, n] of [['data-slip', 2], ['data-stamp', 2], ['data-measure', 2], ['data-file-entry', 4]]) assert.equal(elementsWith(html, part).length, n, `${part}: one per language`);
  assert.match(problems(html.replace('>Adaptateur<', '>Adapteur<'), basilisk), /the cartouche's class says \["Adapteur"\], expected "Adaptateur" \(read in fr\)/);
  assert.match(problems(html.replace('Mise au point et ouverture pilotées par USB.', 'Autre chose.'), basilisk), /: file status .* \(read in fr\)/);
  assert.match(problems(html.replace('pio pkg install -l', 'pio pkg install -x'), basilisk), /: the install command is .* \(read in fr\)/);
  assert.match(problems(html.replace('Course de mise au point, de bout en bout', 'Course'), basilisk), /\(read in fr\)/);
  assert.doesNotMatch(problems(html.replace('Course de mise au point, de bout en bout', 'Course'), basilisk), /\(read in en\)/, 'the English reader sees the English version, intact');
  assert.match(problems(html.replaceAll('data-lang-group="en fr"', 'data-lang-group="en"'), basilisk), /: the page holds no version in fr, a language the catalog writes a field of it in \(tagline, category, measurements, fileStatus, installCommand\)/);
});

test('9. the built pages of the products without the three data (dist/): none of their parts, « Full file » alone, the cartouche, the name, the sentence and the licence; every page as its catalog says', { skip: !built && 'no dist/: run the build first' }, () => {
  for (const p of Object.values(CATALOG)) {
    const html = page(p.slug);
    assert.equal(problems(html, p), '', p.slug);
    assert.deepEqual(repoLinkProblems(html, p, { texts: TEXTS }), [], p.slug);
    if (WITH_DATA.includes(p.slug)) continue;
    for (const part of ['data-slip', 'data-measurements', 'data-file-status', 'data-install-command', 'data-file-tab']) assert.equal(elementsWith(html, part).length, 0, `${p.slug}: ${part}`);
    assert.equal(textOf(elementsWith(html, 'data-file-tabs')[0].inner), 'Full file ↗', p.slug);
    assert.match(html, new RegExp(`<h1\\b[^>]*>${p.name}</h1>`), p.slug);
  }
  const kraken = page('kraken');
  assert.equal(textOf(elementsWith(kraken, 'data-licence', 'software')[0].inner), `Software · ${KRAKEN.license.spdx_id}`);
  assert.ok(kraken.includes(esc(KRAKEN.tagline)));
});

// 10 ------------------------------------------------------------------------------------------------
/** The declarations of the rule `selector` in the <style> of `file` (a source, unscoped), outside @media. */
function styleOf(file, selector) {
  const css = inlineStyles(readFileSync(file, 'utf8')).replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');
  const rule = cssRules(css).find((r) => r.selectors.includes(selector));
  assert.ok(rule, `${selector} in ${file.slice(ROOT.length + 1)}`);
  return Object.fromEntries(rule.declarations.map((d) => [d.property, d.value]));
}
const px = (v) => parseFloat(v);

test('10. the top of the page (ticket #14, then #29): a filing tab never breaks inside, the row wraps between tabs; a long field of the slip takes its own line', () => {
  const PAGE = join(ROOT, 'src', 'pages', '[slug]', 'index.astro');
  const SLIP = join(ROOT, 'src', 'components', 'v2', 'MeasurementSlip.astro');
  // The tabs of the mock-up « Bureau chaleureux » (ticket #29) are edged, rounded Archivo capitals:
  // their width is the font's, which no arithmetic of a monospace gives any more (the four held on one
  // line of 450 px in IBM Plex Mono, ticket #14). Each one stays whole; the row wraps between them.
  const tabs = styleOf(PAGE, '.file-tabs');
  const tab = styleOf(PAGE, '.file-tab');
  assert.equal(tab['white-space'], 'nowrap', 'a tab never breaks inside');
  assert.deepEqual([tabs.display, tabs['flex-wrap']], ['flex', 'wrap'], 'the row wraps between tabs');
  const w = productPage(GREMLIN, OPTIONS).tabs;
  assert.deepEqual([...w.anchors.map((a) => a.text), `${w.repo.text} ${w.repo.arrow}`], ['Measurements', 'Status', 'Conditions', 'Full file ↗']);
  // The left column and the slip side by side from a column of 440 + 28 + 400 px; each shrinks alone below.
  assert.equal(styleOf(PAGE, '.head').flex, '1 1 440px');
  assert.equal(styleOf(PAGE, '.head')['min-width'], '0');
  assert.equal(styleOf(SLIP, '.slip-wrap').flex, '0 1 400px');
  assert.equal(styleOf(SLIP, '.slip-wrap')['min-width'], '0');

  // The slip's fields: side by side as long as they hold, each as wide as its value needs (not a
  // fixed grid of half-width columns, where a machine described in words stacks on three lines).
  const fields = styleOf(SLIP, '.fields');
  assert.deepEqual([fields.display, fields['flex-wrap']], ['flex', 'wrap']);
  assert.equal(fields['grid-template-columns'], undefined);
  assert.equal(styleOf(SLIP, '.field').flex, '1 1 auto', 'a field starts from its content\'s width and grows to fill its line');
  // A long machine (libcoadd's) reaches the slip whole, in the field the page shows.
  const machine = 'Lorem Ipsum workstation, 8 cores at 3.0 GHz';
  const long = { ...GREMLIN, measurements: { ...GREMLIN.measurements, conditions: { ...GREMLIN.measurements.conditions, machine } } };
  assert.deepEqual(productPage(long, OPTIONS).slip.fields.find((f) => f.key === 'machine'), { key: 'machine', label: 'MACHINE', value: machine });
});

// 11 ------------------------------------------------------------------------------------------------
const NOTICE = 'ILLUSTRATIVE DATA — NOT A MEASUREMENT';
const SPECIMEN = 'SPECIMEN';

test('11. test data (ticket #19, then #29): a sheet declaring its measurements illustrative gets the notice in the slip, the SPECIMEN stamp in « Measurements » — no band of the notice there —, its gaps still deduced, and no MEASURED stamp; the guard fails each mutation of that rule', () => {
  assert.equal(TEXTS.measurements.illustrative, NOTICE, 'the notice of the charter (rév. C, § 8), from content/site.yml');
  assert.equal(TEXTS.measurements.specimen, SPECIMEN, 'the word of the stamp, from content/site.yml (the human, 2026-11-30)');
  assert.equal(MIRAGE.measurements.illustrative, true);
  assert.equal(GREMLIN.measurements.illustrative, false, 'Gremlin does not declare the field: measurements, stamped');

  const w = productPage(MIRAGE, OPTIONS);
  assert.equal(w.slip.notice, NOTICE);
  assert.equal('notice' in w.measurements, false, 'no notice in the section: its band is gone');
  assert.deepEqual(w.measurements.specimen, { word: SPECIMEN });
  assert.equal(w.measurements.stamp, null, 'test data are never stamped MEASURED');
  assert.equal(w.slip.figure, '×2.5', 'the gap is deduced as for any measurement');
  assert.deepEqual(w.measurements.rows.map((r) => [r.gap, r.winner]), [['×2.5', 'product'], ['×1.4', 'reference'], ['—', null]]);
  const g = productPage(GREMLIN, OPTIONS);
  assert.deepEqual([g.slip.notice, g.measurements.specimen], [null, null], 'measurements: no notice, no SPECIMEN');
  assert.deepEqual(g.measurements.stamp, { title: 'MEASURED', line: '2026-11-20 · 3f9c2e1' });
  // The field false, written: the same page as without it.
  const declaredFalse = { ...GREMLIN, measurements: { ...GREMLIN.measurements, illustrative: false } };
  assert.deepEqual(productPage(declaredFalse, OPTIONS), g);

  const html = pageHtml(MIRAGE);
  const gremlin = pageHtml(GREMLIN);
  assert.equal(problems(html, MIRAGE), '');
  assert.equal(problems(gremlin, GREMLIN), '');
  const fails = (page, product, re, why) => assert.match(problems(page, product), re, why);
  const specimen = `<div class="specimen-stamp" data-specimen><span class="stamp-title">${SPECIMEN}</span></div>`;
  const stamp = '<div class="measured-stamp" data-stamp><span>MEASURED</span> <span data-stamp-line>2026-11-29 · deadbee</span></div>';
  assert.ok(html.includes(specimen));

  // SPECIMEN absent; twice; with a line under its word; another word.
  fails(html.replace(specimen, ''), MIRAGE, /0 SPECIMEN stamp\(s\) \[data-specimen\] in the « Measurements » section, expected 1[\s\S]*0 SPECIMEN stamp\(s\) \[data-specimen\] on the page, expected 1/);
  fails(html.replace('</main>', `${specimen}</main>`), MIRAGE, /2 SPECIMEN stamp\(s\) \[data-specimen\] on the page, expected 1/);
  fails(html.replace(`${SPECIMEN}</span>`, `${SPECIMEN}</span><span data-stamp-line>2026-11-29 · deadbee</span>`), MIRAGE, /the SPECIMEN stamp says "SPECIMEN 2026-11-29 · deadbee", expected "SPECIMEN" alone/);
  fails(html.replace(`>${SPECIMEN}<`, '>SAMPLE<'), MIRAGE, /the SPECIMEN stamp says "SAMPLE", expected "SPECIMEN" alone/);
  // MEASURED on test data: beside SPECIMEN, in its place, elsewhere, or by its class alone.
  fails(html.replace(specimen, `${specimen}${stamp}`), MIRAGE, /1 stamp\(s\) \[data-stamp\] and 1 element\(s\) of class measured-stamp, expected none \(the catalog's measurements are illustrative/);
  fails(html.replace(specimen, stamp), MIRAGE, /0 SPECIMEN stamp\(s\)[\s\S]*1 stamp\(s\) \[data-stamp\] and 1 element\(s\) of class measured-stamp, expected none/);
  fails(html.replace('</main>', `${stamp}</main>`), MIRAGE, /1 stamp\(s\) \[data-stamp\] and 1 element\(s\) of class measured-stamp, expected none/);
  fails(html.replace(specimen, specimen.replace('specimen-stamp', 'specimen-stamp measured-stamp')), MIRAGE, /0 stamp\(s\) \[data-stamp\] and 1 element\(s\) of class measured-stamp, expected none/);
  // SPECIMEN on real measurements, or on a page without any.
  fails(gremlin.replace('<p id="conditions"', `${specimen}<p id="conditions"`), GREMLIN, /1 SPECIMEN stamp\(s\) \[data-specimen\], expected none \(the catalog's measurements are not illustrative\)/);
  fails(pageHtml(KRAKEN).replace('</main>', `${specimen}</main>`), KRAKEN, /1 SPECIMEN stamp\(s\) \[data-specimen\], expected none \(the catalog holds no measurement\)/);
  // The notice: dropped from the slip, said otherwise, hidden, an image.
  const inSlip = `<p data-slip-title>MEASUREMENT SLIP</p><p data-illustrative>${NOTICE}</p>`;
  assert.ok(html.includes(inSlip));
  fails(html.replace(inSlip, '<p data-slip-title>MEASUREMENT SLIP</p>'), MIRAGE, /0 notice\(s\) \[data-illustrative\] in the slip, expected 1[\s\S]*0 notice\(s\) \[data-illustrative\] on the page, expected 1/);
  fails(html.replace(inSlip, '<p data-slip-title>MEASUREMENT SLIP</p><p data-illustrative>ILLUSTRATIVE DATA</p>'), MIRAGE, /the notice in the slip says "ILLUSTRATIVE DATA", expected "ILLUSTRATIVE DATA — NOT A MEASUREMENT"/);
  fails(html.replace(inSlip, `<p data-slip-title>MEASUREMENT SLIP</p><p data-illustrative aria-hidden="true">${NOTICE}</p>`), MIRAGE, /the notice in the slip is hidden/);
  fails(html.replace(inSlip, `<p data-slip-title>MEASUREMENT SLIP</p><p data-illustrative hidden>${NOTICE}</p>`), MIRAGE, /the notice in the slip is hidden/);
  fails(html.replace(inSlip, `<p data-slip-title>MEASUREMENT SLIP</p><p data-illustrative><img alt="${NOTICE}" src="/notice.png"></p>`), MIRAGE, /the notice in the slip says "", expected/, 'an image is not the text');
  // The band of the notice back in the section: marked, or its words alone.
  const body = '<div data-block="body">';
  fails(html.replace(body, `${body}<p class="illustrative" data-illustrative>${NOTICE}</p>`), MIRAGE, /1 notice\(s\) \[data-illustrative\] in the « Measurements » section, expected none: the SPECIMEN stamp replaced the band of the notice[\s\S]*2 notice\(s\) \[data-illustrative\] on the page, expected 1/);
  fails(html.replace(body, `${body}<p class="illustrative">${NOTICE}</p>`), MIRAGE, /the « Measurements » section says the notice "ILLUSTRATIVE DATA — NOT A MEASUREMENT": the SPECIMEN stamp replaced the band/);
  // Measurements, or no measurement: no notice.
  fails(gremlin.replace('<p data-slip-line>', `<p data-illustrative>${NOTICE}</p><p data-slip-line>`), GREMLIN, /1 notice\(s\) \[data-illustrative\] of test data, expected none \(the catalog's measurements are not illustrative\)/);
  fails(pageHtml(KRAKEN).replace('</main>', `<p data-illustrative>${NOTICE}</p></main>`), KRAKEN, /1 notice\(s\) \[data-illustrative\] of test data, expected none \(the catalog holds no measurement\)/);
  // Mirage's page read as Gremlin's (its measurements not illustrative): the stamp is missing, the notice and SPECIMEN are extra.
  fails(html, { ...MIRAGE, measurements: { ...MIRAGE.measurements, illustrative: false } }, /the stamp does not say "MEASURED 2026-11-29 · deadbee"[\s\S]*1 notice\(s\) \[data-illustrative\] of test data, expected none[\s\S]*1 SPECIMEN stamp\(s\) \[data-specimen\], expected none/);
});

// 12 ------------------------------------------------------------------------------------------------
const builtMirage = existsSync(join(DIST, 'mirage', 'index.html'));

test('12. the built page of Mirage (dist/): the notice, as text, in its slip only; the SPECIMEN stamp, the word alone, in its « Measurements » section; no MEASURED on it but the motto of the header; Gremlin\'s built page keeps its stamp and has neither', { skip: !builtMirage && 'no dist/mirage/index.html: run the build first' }, () => {
  const html = page('mirage');
  assert.equal(problems(html, MIRAGE), '');
  const [slip] = elementsWith(html, 'data-slip');
  const [section] = elementsWith(html, 'data-measurements');
  const notices = elementsWith(slip.inner, 'data-illustrative');
  assert.equal(notices.length, 1);
  assert.equal(notices[0].tag, 'p', 'a paragraph of text');
  assert.equal(textOf(notices[0].inner), NOTICE);
  assert.ok(!('aria-hidden' in notices[0].attrs) && !('hidden' in notices[0].attrs));
  // The slip's notice comes before what it says; the section has none, nor its words.
  assert.ok(slip.inner.indexOf('data-illustrative') < slip.inner.indexOf('data-slip-figure'));
  assert.equal(elementsWith(section.inner, 'data-illustrative').length, 0);
  assert.ok(!textOf(section.inner).includes(NOTICE), 'no band of the notice in the section');
  assert.equal(elementsWith(html, 'data-illustrative').length, 1);
  // SPECIMEN: once, in the section, the word alone, of its own class — not the MEASURED stamp's.
  const specimens = elementsWith(html, 'data-specimen');
  assert.equal(specimens.length, 1);
  assert.equal(elementsWith(section.inner, 'data-specimen').length, 1);
  assert.equal(textOf(specimens[0].inner), SPECIMEN);
  assert.match(specimens[0].attrs.class, /\bspecimen-stamp\b/);
  assert.equal(elementsWith(html, 'data-stamp').length, 0);
  assert.doesNotMatch(html, /class="[^"]*\bmeasured-stamp\b/);
  // MEASURED is the motto of every page's header (content/site.yml `shell`), never a stamp here.
  const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
  assert.doesNotMatch(textOf(main), /\bMEASURED\b/, 'no MEASURED in the page\'s <main>');

  const gremlin = page('gremlin');
  assert.equal(elementsWith(gremlin, 'data-illustrative').length, 0);
  assert.equal(elementsWith(gremlin, 'data-specimen').length, 0);
  assert.equal(elementsWith(gremlin, 'data-stamp').length, 1);
  assert.ok(!gremlin.includes(NOTICE));
  assert.doesNotMatch(gremlin, /\bSPECIMEN\b/);
});
