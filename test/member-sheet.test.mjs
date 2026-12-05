// This repository is also a member of zUrp Embedded: its sheet, 9_Assets/zurp.yml, is read by that
// organisation's site, which publishes the page https://zurp-embedded.github.io/zurp-o-matic/. These
// tests read the sheet as that site does, in its two layers, and fail on what the site would skip or
// leave out:
//   1. the engine (this repository's zurp-o-matic/, the copy of sites/zurp-embedded/zurp-o-matic/
//      byte for byte: test/engine-copies.test.mjs) with zUrp Embedded's configuration
//      (sites/zurp-embedded/zurp-o-matic.yml): the sheet's YAML, its fields — one neither the engine's
//      base nor the configuration declares is ignored, the product published without it, and said;
//      `kinds`, `custom`, `url` and `docs` are the base's (zurp-o-matic/catalog/natures.mjs) — and its
//      poster;
//   2. the site's judge of the three data of the « Bureau of Measures »
//      (sites/zurp-embedded/src/lib/sheet-data.mjs, `readSheetData`, which its interpretation
//      src/lib/interpretation.mjs wraps): a measurement or an entry of the file status that is wrong
//      is left out, and reported. A datum the sheet writes by language (a table of languages,
//      zurp-o-matic/catalog/languages.mjs) is judged language by language, as `sheetDataOf` of that
//      interpretation judges it: a language that is wrong is left out alone, named (`fileStatus.fr`).
//   3. the site's rules of a manual (sites/zurp-embedded/src/lib/manual.mjs, `manualProblems` and
//      `manualTabs`): the tabs of its vocabulary, every file of a tab in its language, no level-1 heading. It
//      imports markdown-it, sharp and ./content.mjs (js-yaml, mustache, markdown-it), every one a
//      dependency of this repository's package.json; its vocabulary is given explicitly — by default
//      it reads content/site.yml under the working directory, which is not the site's here.
// The interpretation module itself is not loaded: it imports astro/zod from sites/zurp-embedded's own
// node_modules and reads its root from the working directory, while this suite runs from the root of
// this repository before that site's dependencies are installed (CLAUDE.md, `## Test`). Its judge of
// the three data imports nothing.
//
// Run with `npm test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

import { readConfig } from '../zurp-o-matic/config.mjs';
import { simulatorBackend } from '../zurp-o-matic/catalog/source.mjs';
import { readRepoProducts } from '../zurp-o-matic/catalog/read.mjs';
import { evaluateNatures } from '../zurp-o-matic/catalog/natures.mjs';
import { langEntries } from '../zurp-o-matic/catalog/languages.mjs';
import { readSheetData } from '../sites/zurp-embedded/src/lib/sheet-data.mjs';
import { manualProblems, manualTabs } from '../sites/zurp-embedded/src/lib/manual.mjs';
import MarkdownIt from 'markdown-it';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = join(ROOT, 'sites', 'zurp-embedded');
const REPO = 'zurp-o-matic';
const SHEET_DATA = ['measurements', 'fileStatus', 'installCommand'];
const LANGS = ['en', 'fr'];
const TABS = ['overview', 'setup', 'usage'];

/** zUrp Embedded's configuration, without loading its interpretation (the three data are judged below). */
function embeddedConfig() {
  const config = readConfig(SITE);
  return { ...config, files: { ...config.files, interpretation: null } };
}

/**
 * The three data of a product as zUrp Embedded's interpretation reads them (`sheetDataOf` of
 * sites/zurp-embedded/src/lib/interpretation.mjs, which this suite cannot load): a datum written once
 * judged whole; a datum written by language judged language by language, each language that is wrong
 * left out alone, its problems naming the field and the language, the others kept as a table of
 * languages (null when none is left).
 * @param {Record<string, unknown>} product
 */
function sheetDataOf(product) {
  const where = `repository ${REPO}`;
  const data = { measurements: null, fileStatus: null, installCommand: null };
  const problems = [];
  for (const k of SHEET_DATA) {
    if (product[k] === undefined || product[k] === null) continue;
    const entries = langEntries(product[k]);
    if (entries === null) {
      const read = readSheetData({ [k]: product[k] }, { repoUrl: product.repo, where });
      data[k] = read[k];
      problems.push(...read.problems);
      continue;
    }
    const table = {};
    for (const [lang, value] of entries) {
      const read = readSheetData({ [k]: value }, { repoUrl: product.repo, where });
      if (read[k] !== null) table[lang] = read[k];
      problems.push(...read.problems.map((m) => m.replace(`${where}: field \`${k}\``, `${where}: field \`${k}.${lang}\``)));
    }
    data[k] = Object.keys(table).length ? table : null;
  }
  return { ...data, problems };
}

/**
 * This repository's sheet read as zUrp Embedded's site reads it: by the engine, in an imitation
 * organisation holding this repository's 9_Assets/ alone (`edit` may change the sheet's text first),
 * then its three data by the site's judge, language by language.
 * @param {(text: string) => string} [edit]
 */
async function readAsEmbedded(edit = (t) => t) {
  const config = embeddedConfig();
  const dir = mkdtempSync(join(tmpdir(), 'member-sheet-'));
  try {
    const assets = join(dir, 'repos', REPO, config.members.assets.split('/').pop());
    mkdirSync(dirname(assets), { recursive: true });
    cpSync(join(ROOT, '9_Assets'), assets, { recursive: true });
    const sheetFile = join(dir, 'repos', REPO, config.members.sheet);
    writeFileSync(sheetFile, edit(readFileSync(sheetFile, 'utf8')));
    const { products, problems } = await readRepoProducts(simulatorBackend(dir, { org: config.org }), { config });
    const product = products.find((p) => p.slug === REPO) ?? null;
    const data = product ? sheetDataOf(product) : null;
    return { config, product, problems, data };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const written = () => yaml.load(readFileSync(join(ROOT, '9_Assets', 'zurp.yml'), 'utf8'), { schema: yaml.CORE_SCHEMA });

test('1. the sheet passes zUrp Embedded’s engine and its judge of the three data: no problem, nothing left out', async () => {
  const { product, problems, data } = await readAsEmbedded();
  assert.deepEqual(problems, [], 'the engine skips or reports nothing');
  assert.ok(product, 'the product is read');
  assert.equal(product.repo, 'https://github.com/zUrp-Embedded/zurp-o-matic');
  assert.deepEqual(data.problems, [], 'the site leaves nothing of its three data out, in no language');
});

test('1b. every field of the organisation the sheet writes by language is published in English and in French', async () => {
  const { product } = await readAsEmbedded();
  const sheet = written();
  for (const field of ['tagline', 'slogan', 'category', 'description', 'posterAlt', 'fileStatus']) {
    assert.deepEqual(Object.keys(sheet[field]), LANGS, `${field}: written in ${LANGS.join(' and ')}`);
    assert.deepEqual(langEntries(product[field])?.map(([lang]) => lang), LANGS, `${field}: every language delivered by the engine`);
  }
});

test('2. the measurement is published as measured, with its comparison: the product wins, by a deduced factor ≥ 1', async () => {
  const { data } = await readAsEmbedded();
  const sheet = written();
  assert.ok(data.measurements, 'the set of measurements is published');
  assert.equal(data.measurements.illustrative, false, 'measured, not test data');
  assert.ok(!('illustrative' in sheet.measurements), '`illustrative` is not written');
  assert.equal(data.measurements.results.length, sheet.measurements.results.length, 'every result is published');
  for (const r of data.measurements.results) {
    assert.ok(r.comparison, `${r.quantity}: compared to a reference`);
    assert.equal(r.comparison.winner, 'product', r.quantity);
    assert.ok(r.comparison.factor >= 1, r.quantity);
  }
  assert.match(data.measurements.conditions.commit, /^[0-9a-f]{7,40}$/);
  assert.match(data.measurements.conditions.date, /^\d{4}-\d{2}-\d{2}$/);
});

test('3. each protocol is a file of this repository, its anchor a heading of it', async () => {
  const { data } = await readAsEmbedded();
  for (const { quantity, protocol } of data.measurements.results) {
    const [path, anchor] = protocol.ref.split('#');
    const file = join(ROOT, path);
    assert.ok(existsSync(file), `${quantity}: ${path} exists`);
    if (anchor) {
      const slugs = readFileSync(file, 'utf8')
        .split('\n')
        .filter((l) => /^#{1,6} /.test(l))
        .map((l) => l.replace(/^#+ /, '').trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-'));
      assert.ok(slugs.includes(anchor), `${quantity}: #${anchor} is a heading of ${path} (${slugs.join(', ')})`);
    }
  }
});

test('4. every entry of the file status is kept, as written, in each of its languages — the same entries, states and order in each', async () => {
  const { data } = await readAsEmbedded();
  const languages = langEntries(written().fileStatus);
  assert.ok(languages, 'the file status is written by language');
  const kept = {};
  for (const [lang, list] of languages) {
    const entries = list.map(({ state, text }) => ({ state, text: text.trim() }));
    assert.ok(entries.length > 0, lang);
    kept[lang] = entries;
  }
  assert.deepEqual(data.fileStatus, kept, 'every entry of every language is published');
  const states = Object.values(kept).map((entries) => entries.map((e) => e.state));
  for (const s of states) assert.deepEqual(s, states[0], 'each language carries the same entries, in the same order, with the same states');
  // A language that is wrong is left out alone, named, the others kept.
  const broken = await readAsEmbedded((t) => t.replace(/^(  fr:\n    - state: )done$/m, '$1finished'));
  assert.deepEqual(Object.keys(broken.data.fileStatus), ['en', 'fr'], 'the other entries of the language are kept');
  assert.equal(broken.data.fileStatus.fr.length, kept.fr.length - 1, 'the wrong entry is left out');
  assert.ok(broken.data.problems.some((p) => p.includes('field `fileStatus.fr`, entry 1')), JSON.stringify(broken.data.problems));
});

test('5. a field zUrp Embedded’s contract does not know is ignored, the product published without it and the field said — the natures of the engine\'s base (`kinds`, `docs`) are known to it — and a wrong datum is left out', async () => {
  // `kinds` and `docs` are fields of the engine's base (zurp-o-matic/catalog/natures.mjs): read, the product published.
  // The sheet's own `kinds` (and `docs`, if it has one) are taken out first: written twice, the YAML would be refused.
  const natures = await readAsEmbedded((t) => {
    const without = t.replace(/^(kinds|docs):.*\n/gm, '');
    assert.doesNotMatch(without, /^(kinds|docs):/m);
    return `${without}\nkinds: [software]\ndocs: https://example.org\n`;
  });
  assert.ok(natures.product, `kinds and docs: the product is read: ${JSON.stringify(natures.problems)}`);
  assert.deepEqual([natures.product.kinds, natures.product.docs], [['software'], 'https://example.org']);
  assert.deepEqual(natures.problems, [], 'kinds and docs: nothing skipped nor reported');
  for (const field of ['natures: [software]', 'homepage: https://example.org']) {
    const { product, problems } = await readAsEmbedded((t) => `${t}\n${field}\n`);
    const key = field.split(':')[0];
    assert.ok(product, `${key}: the product is published: ${JSON.stringify(problems)}`);
    assert.ok(!(key in product), `${key}: without the field`);
    assert.deepEqual(
      problems.filter((p) => p.kind !== 'nature-unmet' && p.kind !== 'nature-unmet-blocking' && p.kind !== 'nature-notice').map((p) => [p.kind, p.field]),
      [['sheet-field-ignored', key]],
      `${key}: the notice names it, nothing skipped: ${JSON.stringify(problems)}`,
    );
    assert.match(problems.find((p) => p.kind === 'sheet-field-ignored').message, /unknown field — ignored, the product is published without it$/);
  }
  const { data } = await readAsEmbedded((t) => t.replace(/better: higher/, 'better: louder'));
  assert.equal(data.measurements, null, 'a wrong reference leaves its only result out');
  assert.ok(data.problems.some((p) => /reference\.better/.test(p)), JSON.stringify(data.problems));
});

test('6. the sheet declares its natures, and the check of zUrp Embedded finds nothing to say of them: software, its manual on the page', async () => {
  const { config, product } = await readAsEmbedded();
  assert.deepEqual(product.kinds, ['software']);
  assert.equal(product.docs ?? null, null, 'no docs: the page shows the manual, which meets the requirement of software');
  assert.deepEqual(evaluateNatures(product, config.natures, config.readmeKit?.releasedStatus ?? null), [], 'no fault of declaration, no requirement unmet');
});

test('7. the manual — overview, setup, usage, in English and in French — is read with nothing reported, and the site would show each of its six files', async () => {
  const { config, product, problems } = await readAsEmbedded();
  assert.deepEqual(problems.filter((p) => p.kind === 'manual-left-out'), [], 'the engine leaves nothing of the manual out');
  assert.deepEqual(problems, [], 'the engine reports nothing');
  assert.ok(product?.manual, 'the product has a manual');
  const files = product.manual.tabs.flatMap((t) => t.files.map((f) => ({ id: t.id, lang: f.lang, file: f.file, markdown: f.markdown })));
  assert.deepEqual(
    files.map(({ id, lang, file }) => ({ id, lang, file })).sort((a, b) => a.id.localeCompare(b.id) || a.lang.localeCompare(b.lang)),
    TABS.flatMap((id) => LANGS.map((lang) => ({ id, lang, file: `${config.members.manual}/${id}.${lang}.md` }))),
  );
  for (const f of files) assert.ok(f.markdown.trim().length > 0, `${f.file} is not empty`);
  const order = config.vocabulary.manualTabs;
  assert.deepEqual(manualProblems(product, order), [], 'the site reports nothing of the manual: every name a tab, no level-1 heading');
  assert.deepEqual(
    manualTabs(product, order)?.map(({ id, files }) => ({ id, langs: files.map((f) => f.lang).sort() })),
    TABS.map((id) => ({ id, langs: LANGS })),
    'each file in its tab, in the order of the vocabulary',
  );
});

test('8. every link of the manual leads somewhere: a link to this repository names a file of it, a relative one a file of the manual in the same language', () => {
  const dir = join(ROOT, '9_Assets', 'manual');
  const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
  const REPO_URL = /^https:\/\/github\.com\/zUrp-Embedded\/zUrp-O-matic(?:\/(?:blob|tree)\/main\/([^?#]+))?\/?(?:[?#].*)?$/;
  const names = readdirSync(dir).filter((n) => n.endsWith('.md')).sort();
  assert.deepEqual(names, TABS.flatMap((id) => LANGS.map((lang) => `${id}.${lang}.md`)).sort(), 'the files of the manual');
  for (const name of names) {
    const lang = name.split('.')[1];
    const hrefs = md
      .parse(readFileSync(join(dir, name), 'utf8'), {})
      .flatMap((t) => t.children ?? [])
      .filter((t) => t.type === 'link_open')
      .map((t) => t.attrGet('href'));
    for (const href of hrefs) {
      if (/^https:\/\/github\.com\//i.test(href) && /zurp-o-matic/i.test(href.split('/')[4] ?? '')) {
        const m = REPO_URL.exec(href);
        assert.ok(m, `${name}: ${href} is a full URL of zUrp-Embedded/zUrp-O-matic, on main`);
        if (m[1]) assert.ok(existsSync(join(ROOT, m[1])), `${name}: ${href} names ${m[1]}, a file of this repository`);
      } else if (!/^[a-z][a-z0-9+.-]*:/i.test(href)) {
        const target = href.split('#')[0];
        assert.match(target, /^[^/]+\.[a-z]{2}\.md$/, `${name}: ${href} is a relative link to another file of the manual`);
        assert.equal(target.split('.')[1], lang, `${name}: ${href} is a file of the manual in the same language`);
        assert.ok(existsSync(join(dir, target)), `${name}: ${href} is a file of the manual`);
      }
    }
  }
});
