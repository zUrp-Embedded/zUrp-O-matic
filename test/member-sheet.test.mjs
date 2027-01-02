// This repository is also a member of zUrp Embedded: its sheet, 9_Assets/zurp.yml, is read by that
// organisation's site, which publishes the page https://zurp-embedded.github.io/zurp-o-matic/. These
// tests read the sheet as that site does, in its two layers, and fail on what the site would skip or
// leave out:
//   1. the engine (this repository's zurp-o-matic/) with zUrp Embedded's configuration
//      (test/data/zurp-embedded/zurp-o-matic.yml): the sheet's YAML, its fields — one neither the
//      engine's base nor the configuration declares is ignored, the product published without it,
//      and said; `kinds`, `custom`, `url` and `docs` are the base's (zurp-o-matic/catalog/fields.mjs)
//      — then its poster and its icon;
//   2. the site's judge of the three data of the « Bureau of Measures »
//      (test/data/zurp-embedded/lib/sheet-data.mjs, `readSheetData`, which the site's interpretation
//      wraps): a measurement or an entry of the file status that is wrong is left out, and reported.
//      A datum the sheet writes by language (a table of languages,
//      zurp-o-matic/catalog/languages.mjs) is judged language by language, as `sheetDataOf` of that
//      interpretation judges it: a language that is wrong is left out alone, named (`fileStatus.fr`).
//   3. the site's rules of a manual (test/data/zurp-embedded/lib/manual.mjs, `manualProblems` and
//      `manualTabs`): the tabs of its vocabulary, every file of a tab in its language, no level-1
//      heading. It imports markdown-it, sharp and ./content.mjs (js-yaml, mustache, markdown-it), every
//      one a dependency of this repository's package.json; its vocabulary is given explicitly — by
//      default it reads content/site.yml under the working directory, a folder of the site.
// Of this repository's own: the two languages of each tab of the manual have the same shape (test 9),
// and so have the two languages of the measurement protocols, 9_Assets/MEASUREMENTS.md (test 10);
// each protocol states the conditions and the two values of its measurement as the sheet does (test 11);
// the tab Overview is the presentation alone (test 12). That the two other tabs are the copies of the
// engine's documents is kept by manual-copy.test.mjs.
// The configuration and the rules are zUrp Embedded's, kept frozen in test/data/zurp-embedded/ (its
// README.md): they are not resynchronised with the site, whose living check of this repository is the
// step « Check of zUrp-Embedded » of the CI. The site's interpretation module itself is not kept: it
// imports astro/zod and reads the site's root; its judge of the three data imports nothing.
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
import { readSheetData } from './data/zurp-embedded/lib/sheet-data.mjs';
import { manualProblems, manualTabs } from './data/zurp-embedded/lib/manual.mjs';
import MarkdownIt from 'markdown-it';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** zUrp Embedded's configuration and rules, kept frozen. */
const EMBEDDED = join(ROOT, 'test', 'data', 'zurp-embedded');
const REPO = 'zurp-o-matic';
const SHEET_DATA = ['measurements', 'fileStatus', 'installCommand'];
const LANGS = ['en', 'fr'];
const TABS = ['overview', 'setup', 'usage'];

/** zUrp Embedded's configuration, without loading its interpretation (the three data are judged below). */
function embeddedConfig() {
  const config = readConfig(EMBEDDED);
  return { ...config, files: { ...config.files, interpretation: null } };
}

/**
 * The three data of a product as zUrp Embedded's interpretation reads them (`sheetDataOf` of the
 * site's src/lib/interpretation.mjs, which this suite does not keep): a datum written once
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
 * organisation holding this repository's 9_Assets/ alone (`edit` may first change the sheet's text, and
 * the files of that copy, whose folder it is given), then its three data by the site's judge, language
 * by language.
 * @param {(text: string, assets: string) => string} [edit]
 */
async function readAsEmbedded(edit = (t) => t) {
  const config = embeddedConfig();
  const dir = mkdtempSync(join(tmpdir(), 'member-sheet-'));
  try {
    const assets = join(dir, 'repos', REPO, config.members.assets.split('/').pop());
    mkdirSync(dirname(assets), { recursive: true });
    cpSync(join(ROOT, '9_Assets'), assets, { recursive: true });
    const sheetFile = join(dir, 'repos', REPO, config.members.sheet);
    writeFileSync(sheetFile, edit(readFileSync(sheetFile, 'utf8'), assets));
    const { products, problems } = await readRepoProducts(simulatorBackend(dir, { org: config.org }), { config });
    const product = products.find((p) => p.slug === REPO) ?? null;
    const data = product ? sheetDataOf(product) : null;
    return { config, product, problems, data };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const written = () => yaml.load(readFileSync(join(ROOT, '9_Assets', 'zurp.yml'), 'utf8'), { schema: yaml.CORE_SCHEMA });

/** What a measured value is, the same in every language: only its words are translated. */
const MEASURED = {
  conditions: ['runs', 'date', 'commit'],
  result: ['value', 'unit'],
  reference: ['value', 'better'],
};

/**
 * Why the sheet's `measurements`, as written, is not the one set of measurements in English and in
 * French: a table of exactly `en` then `fr`, each language a whole set (conditions and results), the
 * measured values the same in both, and no `illustrative` — they are measurements, not test data.
 * @param {unknown} measurements
 * @returns {string[]}
 */
function measurementsProblems(measurements) {
  const problems = [];
  const languages = langEntries(measurements);
  if (!languages) return ['not written by language'];
  if (JSON.stringify(languages.map(([lang]) => lang)) !== JSON.stringify(LANGS)) problems.push(`languages ${languages.map(([lang]) => lang).join(', ')}, not ${LANGS.join(', ')}`);
  const sets = Object.fromEntries(languages);
  for (const [lang, set] of languages) {
    if ('illustrative' in (set ?? {})) problems.push(`${lang}: \`illustrative\` is written`);
    if (!set?.conditions || !Array.isArray(set.results) || set.results.length === 0) problems.push(`${lang}: not a whole set (conditions and results)`);
  }
  if (problems.length) return problems;
  const [first, ...others] = LANGS;
  const base = sets[first];
  for (const lang of others) {
    const set = sets[lang];
    for (const k of MEASURED.conditions) {
      if (set.conditions[k] !== base.conditions[k]) problems.push(`${lang}: conditions.${k} ${JSON.stringify(set.conditions[k])}, ${JSON.stringify(base.conditions[k])} in ${first}`);
    }
    if (set.results.length !== base.results.length) problems.push(`${lang}: ${set.results.length} results, ${base.results.length} in ${first}`);
    set.results.forEach((r, i) => {
      const b = base.results[i];
      if (!b) return;
      for (const k of MEASURED.result) {
        if (r[k] !== b[k]) problems.push(`${lang}: results[${i}].${k} ${JSON.stringify(r[k])}, ${JSON.stringify(b[k])} in ${first}`);
      }
      if (Boolean(r.reference) !== Boolean(b.reference)) problems.push(`${lang}: results[${i}].reference in one language only`);
      else if (r.reference) {
        for (const k of MEASURED.reference) {
          if (r.reference[k] !== b.reference[k]) problems.push(`${lang}: results[${i}].reference.${k} ${JSON.stringify(r.reference[k])}, ${JSON.stringify(b.reference[k])} in ${first}`);
        }
      }
    });
  }
  return problems;
}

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

test('1c. the measurements are written in English and in French: each language a whole set, the same values, the same date and commit, no `illustrative`', () => {
  const sheet = written();
  assert.deepEqual(measurementsProblems(sheet.measurements), [], 'the measurements as written');
  assert.deepEqual(Object.keys(sheet.measurements), LANGS, 'exactly en then fr');
  // The check bites: a value, the date or the commit changed in one language only, a language
  // missing, `illustrative` written — each is said.
  const mutants = {
    'a value changed in fr only': (m) => { m.fr.results[0].value = 99; },
    'the reference value changed in en only': (m) => { m.en.results[0].reference.value = 0.3; },
    'the date changed in fr only': (m) => { m.fr.conditions.date = '2026-12-02'; },
    'the commit changed in fr only': (m) => { m.fr.conditions.commit = '0000000'; },
    'the French set missing': (m) => { delete m.fr; },
    'the languages in another order': (m) => { const en = m.en; delete m.en; m.en = en; },
    '`illustrative` written in fr': (m) => { m.fr.illustrative = false; },
    'no results in en': (m) => { m.en.results = []; },
  };
  for (const [name, mutate] of Object.entries(mutants)) {
    const m = structuredClone(sheet.measurements);
    mutate(m);
    assert.notDeepEqual(measurementsProblems(m), [], `${name}: said`);
  }
});

test('1d. the icon the sheet declares is published; its file missing, or not decoding, is said and leaves the product without it', async () => {
  const { icon } = written();
  const { product, problems } = await readAsEmbedded();
  assert.deepEqual([icon, product.iconPath], ['zurp-o-matic-icon.png', '9_Assets/zurp-o-matic-icon.png']);
  assert.deepEqual(problems, [], 'nothing reported');
  const broken = {
    'does not exist in the repository': (file) => rmSync(file),
    'does not decode as an image': (file) => writeFileSync(file, readFileSync(file).subarray(0, 200)),
  };
  for (const [why, damage] of Object.entries(broken)) {
    const read = await readAsEmbedded((text, assets) => {
      damage(join(assets, icon));
      return text;
    });
    assert.deepEqual(read.problems.map((p) => [p.kind, p.field]), [['icon-left-out', 'icon']], why);
    assert.ok(read.problems[0].message.includes(why), read.problems[0].message);
    assert.equal(read.product.iconPath, null, why);
  }
});

/** The published measurements, language by language: each language of `data.measurements`. */
function publishedSets(data) {
  assert.ok(data.measurements, 'the set of measurements is published');
  const languages = langEntries(data.measurements);
  assert.ok(languages, 'the measurements are published by language');
  assert.deepEqual(languages.map(([lang]) => lang), LANGS, 'in every language written');
  return languages;
}

test('2. the measurement is published as measured, with its comparison, in each language: the product wins, by a deduced factor ≥ 1', async () => {
  const { data } = await readAsEmbedded();
  const sheet = written();
  for (const [lang, set] of publishedSets(data)) {
    assert.equal(set.illustrative, false, `${lang}: measured, not test data`);
    assert.ok(!('illustrative' in sheet.measurements[lang]), `${lang}: \`illustrative\` is not written`);
    assert.equal(set.results.length, sheet.measurements[lang].results.length, `${lang}: every result is published`);
    for (const r of set.results) {
      assert.ok(r.comparison, `${lang}, ${r.quantity}: compared to a reference`);
      assert.equal(r.comparison.winner, 'product', `${lang}, ${r.quantity}`);
      assert.ok(r.comparison.factor >= 1, `${lang}, ${r.quantity}`);
    }
    assert.match(set.conditions.commit, /^[0-9a-f]{7,40}$/, lang);
    assert.match(set.conditions.date, /^\d{4}-\d{2}-\d{2}$/, lang);
  }
});

test('3. each protocol, in each language, is a file of this repository, its anchor a heading of it', async () => {
  const { data } = await readAsEmbedded();
  for (const [lang, set] of publishedSets(data)) {
    for (const { quantity, protocol } of set.results) {
      const [path, anchor] = protocol.ref.split('#');
      const file = join(ROOT, path);
      assert.ok(existsSync(file), `${lang}, ${quantity}: ${path} exists`);
      if (anchor) {
        const slugs = readFileSync(file, 'utf8')
          .split('\n')
          .filter((l) => /^#{1,6} /.test(l))
          .map((l) => l.replace(/^#+ /, '').trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-'));
        assert.ok(slugs.includes(anchor), `${lang}, ${quantity}: #${anchor} is a heading of ${path} (${slugs.join(', ')})`);
      }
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

test('5. a field zUrp Embedded’s contract does not know is ignored, the product published without it and the field said — `kinds` and `docs`, fields of the engine\'s base, are known to it — and a wrong datum is left out', async () => {
  // `kinds` (the natures of the project) and `docs` (the URL of its documentation) are fields of the
  // engine's base (BASE_SHEET_FIELDS, zurp-o-matic/catalog/fields.mjs): read, the product published.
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
  // A wrong reference in one language leaves that language's only result out, so its set; the
  // other language is published, and the problem names the language.
  const { data } = await readAsEmbedded((t) => t.replace(/better: lower/, 'better: louder'));
  assert.deepEqual(Object.keys(data.measurements ?? {}), ['fr'], 'a wrong reference in en leaves the English set out, the French one kept');
  assert.ok(data.problems.some((p) => p.includes('field `measurements.en`') && /reference\.better/.test(p)), JSON.stringify(data.problems));
  const everywhere = await readAsEmbedded((t) => t.replace(/better: lower/g, 'better: louder'));
  assert.equal(everywhere.data.measurements, null, 'a wrong reference in every language leaves every set out');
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

test('8. every link of the manual leads somewhere: a link to this repository names a file of it or its latest release, a relative one a file of the manual in the same language', () => {
  const dir = join(ROOT, '9_Assets', 'manual');
  const md = new MarkdownIt({ html: false, linkify: false, typographer: false });
  const REPO_URL = /^https:\/\/github\.com\/zUrp-Embedded\/zUrp-O-matic(?:\/(?:blob|tree)\/main\/([^?#]+)|\/releases\/latest)?\/?(?:[?#].*)?$/;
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
        assert.ok(m, `${name}: ${href} is a full URL of zUrp-Embedded/zUrp-O-matic, on main or its latest release`);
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

/**
 * The shape of a Markdown document: its headings in order, each its level, the number of rows of
 * each table under it and of items of each list, up to the next heading.
 * @param {string} text
 * @returns {Array<{ level: string | null, tables: number[], lists: number[] }>}
 */
function shapeOf(text) {
  const sections = [{ level: null, tables: [], lists: [] }];
  for (const { type, tag } of new MarkdownIt({ html: false }).parse(text.replace(/^---\n[\s\S]*?\n---\n/, ''), {})) {
    const { tables, lists } = sections.at(-1);
    if (type === 'heading_open') sections.push({ level: tag, tables: [], lists: [] });
    else if (type === 'table_open') tables.push(0);
    else if (type === 'tr_open') tables[tables.length - 1]++;
    else if (type === 'bullet_list_open' || type === 'ordered_list_open') lists.push(0);
    else if (type === 'list_item_open') lists[lists.length - 1]++;
  }
  return sections;
}

/** One line of each kind the shape counts, to drop from a document. */
const DROPPED = { 'a section': /^## .*\n/m, 'a row': /^\|.*\|\n(?!\|)/m, 'an item': /^(?:-|\d+\.) .*\n/m };

/**
 * Fails unless the French text has the shape of the English one (its sections, the tables and the
 * lists in them), and unless a line of each kind of DROPPED that the French text holds is missed when
 * it is dropped.
 * @param {string} name the document, in the messages
 * @param {string} en
 * @param {string} fr
 * @returns {string[]} the kinds of line dropped
 */
function assertSameShape(name, en, fr) {
  const shape = shapeOf(en);
  assert.ok(shape.length > 1 && shape.some((s) => s.tables.length || s.lists.length), `${name}: its sections, and its tables or its lists, are read`);
  assert.deepEqual(shapeOf(fr), shape, `${name}: the French file against the English one`);
  const caught = [];
  for (const [what, line] of Object.entries(DROPPED)) {
    const mutant = fr.replace(line, '');
    if (mutant === fr) continue;
    caught.push(what);
    assert.notDeepEqual(shapeOf(mutant), shape, `${name}: ${what} dropped from the French file`);
  }
  return caught;
}

test('9. each tab of the manual has, in English and in French, the same sections, at the same levels, and table by table the same number of rows, list by list of items; a section, a row or an item dropped from one is caught', () => {
  const caught = new Set();
  for (const id of TABS) {
    const [en, fr] = LANGS.map((lang) => readFileSync(join(ROOT, '9_Assets', 'manual', `${id}.${lang}.md`), 'utf8'));
    for (const what of assertSameShape(id, en, fr)) caught.add(what);
  }
  assert.deepEqual([...caught].sort(), Object.keys(DROPPED).sort(), 'each kind of line was dropped at least once');
});

test('10. the measurement protocols have, in English and in French, the same sections, at the same levels, and table by table the same number of rows, list by list of items; a section, a row or an item dropped from one is caught', () => {
  const [en, fr] = ['MEASUREMENTS.md', 'MEASUREMENTS.fr.md'].map((name) => readFileSync(join(ROOT, '9_Assets', name), 'utf8'));
  assert.deepEqual(assertSameShape('MEASUREMENTS', en, fr), Object.keys(DROPPED), 'each kind of line was dropped');
});

/**
 * The rows of the table under a heading of level 3, in the section of level 2 whose anchor is given:
 * each its cells, without the heading row nor the marks of code.
 * @param {string} text
 * @param {string} anchor
 * @param {string} heading
 * @returns {string[][]}
 */
function rowsUnder(text, anchor, heading) {
  const slug = (title) => title.trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replace(/ /g, '-');
  const section = text.split(/^## /m).slice(1).find((s) => slug(s.split('\n')[0]) === anchor);
  const part = section?.split(/^### /m).slice(1).find((s) => s.split('\n')[0].trim() === heading);
  const lines = (part ?? '').split('\n').filter((l) => l.startsWith('|'));
  return lines.slice(2).map((l) => l.split('|').slice(1, -1).map((c) => c.trim().replace(/`/g, '')));
}

test('11. each protocol states its measurement as the sheet does, in each language: the same conditions, and the two values with their unit', () => {
  const HEADINGS = { en: ['Conditions', 'Result'], fr: ['Conditions', 'Résultat'] };
  const { measurements } = written();
  for (const lang of LANGS) {
    const { conditions, results } = measurements[lang];
    const number = (n) => new Intl.NumberFormat(lang).format(n).replace(/\s/g, ' ');
    for (const { value, unit, protocol, reference } of results) {
      const [path, anchor] = protocol.split('#');
      const text = readFileSync(join(ROOT, path), 'utf8');
      const [conditionRows, resultRows] = HEADINGS[lang].map((h) => rowsUnder(text, anchor, h).map(([, cell]) => cell));
      assert.deepEqual(conditionRows, ['machine', 'runs', 'statistic', 'date', 'commit'].map((k) => String(conditions[k])), `${path}: the conditions`);
      assert.deepEqual(resultRows.map((cell) => cell.split(', ')[0]), [value, reference.value].map((n) => `${number(n)} ${unit}`), `${path}: the two values`);
    }
  }
});

test('12. the tab Overview is the presentation alone, in each language: three sections, the three steps of the second, no table; then the links to the two example sites and to the tab Setup', () => {
  for (const lang of LANGS) {
    const text = readFileSync(join(ROOT, '9_Assets', 'manual', `overview.${lang}.md`), 'utf8');
    assert.deepEqual(
      shapeOf(text),
      [{ level: null, tables: [], lists: [] }, { level: 'h2', tables: [], lists: [] }, { level: 'h2', tables: [], lists: [3] }, { level: 'h2', tables: [], lists: [] }],
      lang,
    );
    assert.deepEqual(
      [...text.matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1]),
      ['https://lyondon-finest-metro-service.github.io/', 'https://mi-ombre.github.io/', `setup.${lang}.md`],
      lang,
    );
  }
});
