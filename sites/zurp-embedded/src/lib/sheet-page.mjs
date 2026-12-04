// What the page of a product shows, part by part — the « Bureau of Measures » template's page of a
// library (ticket #10): the cartouche, the name and its sentence, the licences, the install command,
// the filing tabs, the measurement slip, the « Measurements » and « File status » sections. Computed
// from the product of the built catalog (src/data/catalog.ts) and the texts of content/ (site.yml
// `product`, catalog.yml `statuses`, licences.yml); never a word of its own.
//
// Plain JavaScript, so that the page (src/pages/[slug]/index.astro and its components), the
// post-build guard (scripts/lib/check-page.mjs) and the tests read the same model.
//
// THE DECISIONS (ticket #10):
//   - a part exists only when its datum does: no measurements, no slip, no « Measurements » section,
//     no « Measurements » nor « Conditions » tab; no file status, no « File status » section nor
//     « Status » tab; no install command, no install block. « Full file » (the repository) is always
//     there;
//   - the slip shows the FIRST measurement the sheet publishes (the sheet's order decides). With a
//     comparison: the factor, two graduated rules on one scale (the larger value fills it), and who
//     wins, said in words — the factor alone would read as the product winning; without one: the
//     value and its unit, no rule;
//   - the factor is the catalog's (`comparison.factor`, never recomputed), shown with one decimal:
//     2 → ×2.0, 1.449 → ×1.4;
//   - the sections are numbered in the order of those present — their band says the number, the
//     separator, the title (ticket #29: « 1 / Measurements », the mock-up « Bureau chaleureux ») —,
//     and their reference carries the product's name in capitals, as the template's « ZE-014 / SECT.
//     n » (no file number: « ZE-014 » was a placeholder);
//   - the head of the product's column in the « Measurements » table is its name in capitals, as
//     the three other heads are written (ticket #14).
//   - measurements the sheet declares test data (`measurements.illustrative`, ticket #19) are shown
//     as any others — the gap still deduced —, but the slip carries the notice
//     `measurements.illustrative` (the charter rév. C, § 8), and the « Measurements » section the
//     SPECIMEN stamp (`specimen`, the word `measurements.specimen` alone) in place of MEASURED
//     (`stamp: null`): test data are never stamped measured (§ 5.1). The SPECIMEN stamp replaced the
//     section's band of the notice (the human, 2026-11-30, ticket #29).
//   - THE THREE DATA WRITTEN BY LANGUAGE (ticket #134): the page has one version of the parts they
//     make — the install command, the slip, the table, the conditions and the stamp of
//     « Measurements », the entries of « File status » — per language the three are written in
//     (productVariants), each the model of the page in that language, a datum without it in the
//     language the page shows without JavaScript; the reader sees one (the engine's mechanism of
//     languages, src/lib/languages.mjs). Which parts exist, their sections, numbers, anchors and
//     filing tabs are the same in every language (a datum is present in all or none): one of each,
//     the model of the page in the site's language (productPageShown).

import { fill } from './content.mjs';
import { licenseStamps } from './license-stamp.mjs';
import { SITE_LANG, inLanguage, pageLangs } from './languages.mjs';
import { SHEET_DATA } from './sheet-data.mjs';

/** The four states of a file entry, in the order the template shows them. */
export const FILE_STATES = ['done', 'in-progress', 'not-started', 'out-of-scope'];

/** The anchors of the page's sections: the filing tabs point at them. */
export const ANCHORS = { measurements: 'measurements', status: 'status', conditions: 'conditions' };

/** The keys of content/site.yml `product` the page reads, each a text. */
const TEXT_KEYS = [
  'title',
  'cartouche.status',
  'cartouche.revision',
  'cartouche.noRelease',
  'cartouche.class',
  'install.label',
  'install.prompt',
  'tabs.label',
  'tabs.measurements',
  'tabs.status',
  'tabs.conditions',
  'repoLink',
  'newTabArrow',
  'value',
  'factor',
  'none',
  'wins',
  'tie',
  'slip.title',
  'slip.against',
  'slip.alone',
  'slip.reference',
  'slip.commit',
  'slip.passes',
  'slip.passesValue',
  'slip.machine',
  'slip.date',
  'slip.valid',
  'section.separator',
  'section.reference',
  'measurements.title',
  'measurements.quantity',
  'measurements.reference',
  'measurements.product',
  'measurements.gap',
  'measurements.referenceValue',
  'measurements.conditions',
  'measurements.stamp',
  'measurements.stampLine',
  'measurements.specimen',
  'measurements.illustrative',
  'fileStatus.title',
  'fileStatus.state',
  'fileStatus.item',
  ...FILE_STATES.map((s) => `fileStatus.states.${s}`),
];

/**
 * The texts of the product page, from a parsed content/site.yml: its `product`, every key the page
 * reads checked — a missing one fails the build, named.
 * @param {any} site content/site.yml, parsed (siteContent)
 */
export function productPageTexts(site) {
  const texts = site?.product;
  const missing = TEXT_KEYS.filter((key) => {
    const v = key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), texts);
    return typeof v !== 'string' || v.trim() === '';
  });
  if (missing.length) throw new Error(`content: content/site.yml: ${missing.map((k) => `\`product.${k}\``).join(', ')} missing`);
  return texts;
}

/** A value and its unit, as the page writes it. */
export const formatValue = (value, unit, texts) => fill(texts.value, { value: String(value), unit });

/** A factor (≥ 1, unrounded, the catalog's), with one decimal. */
export const formatFactor = (factor, texts) => fill(texts.factor, { factor: factor.toFixed(1) });

/** Who wins a comparison, in words. */
const winsText = (comparison, product, texts) =>
  comparison.winner === 'tie' ? texts.tie : fill(texts.wins, { name: comparison.winner === 'product' ? product.name : comparison.name });

/** A width on the slip's scale, in percent of the larger value. */
const width = (value, max) => (max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 1000) / 10)) : 0);

/**
 * The model of the page of `product`.
 * @param {any} product a product of the built catalog
 * @param {{ texts: any, statuses: Record<string, { label: string }>, licences: any }} options
 *   `texts` productPageTexts(content/site.yml), `statuses` content/catalog.yml, `licences` content/licences.yml
 */
export function productPage(product, { texts, statuses, licences }) {
  const t = texts;
  const name = product.name;
  const m = product.measurements;
  const c = m?.results[0]?.comparison ?? null;
  const first = m?.results[0] ?? null;
  const conditions = m?.conditions ?? null;
  const illustrative = m?.illustrative === true;
  const notice = illustrative ? t.measurements.illustrative : null;

  const present = [m && { id: ANCHORS.measurements, title: t.measurements.title }, product.fileStatus && { id: ANCHORS.status, title: t.fileStatus.title }].filter(Boolean);
  const sections = present.map((s, i) => ({
    id: s.id,
    n: i + 1,
    separator: t.section.separator,
    title: s.title,
    reference: fill(t.section.reference, { product: name.toUpperCase(), n: i + 1 }),
  }));
  const numberOf = (id) => sections.find((s) => s.id === id) ?? null;

  const stamps = licenseStamps(product, licences);
  const max = c ? Math.max(first.value, c.value) : 0;

  return {
    name,
    tagline: product.tagline,
    cartouche: [
      // A status out of content/catalog.yml (the engine publishes it as the sheet writes it, the
      // human's principle of 2026-12-03): its identifier. A class the sheet does not write: none.
      { key: 'status', label: t.cartouche.status, value: statuses[product.status]?.label ?? product.status },
      { key: 'revision', label: t.cartouche.revision, value: product.release?.tag ?? t.cartouche.noRelease },
      { key: 'class', label: t.cartouche.class, value: product.category ?? t.none },
    ],
    licences: ['software', 'hardware'].filter((kind) => stamps[kind]).map((kind) => ({ kind, text: stamps[kind].text, title: stamps[kind].title })),
    install: product.installCommand ? { label: t.install.label, prompt: t.install.prompt, command: product.installCommand } : null,
    tabs: {
      label: fill(t.tabs.label, { product: name }),
      anchors: [
        m && { href: `#${ANCHORS.measurements}`, text: t.tabs.measurements },
        product.fileStatus && { href: `#${ANCHORS.status}`, text: t.tabs.status },
        m && { href: `#${ANCHORS.conditions}`, text: t.tabs.conditions },
      ].filter(Boolean),
      repo: { href: product.repo, text: t.repoLink, arrow: t.newTabArrow },
    },
    slip: first && {
      title: t.slip.title,
      notice,
      line: c ? fill(t.slip.against, { quantity: first.quantity, reference: c.name }) : fill(t.slip.alone, { quantity: first.quantity }),
      figure: c ? formatFactor(c.factor, t) : formatValue(first.value, first.unit, t),
      verdict: c && { winner: c.winner, text: winsText(c, product, t) },
      rules: c
        ? [
            { side: 'reference', label: t.slip.reference, value: formatValue(c.value, first.unit, t), width: width(c.value, max) },
            { side: 'product', label: name, value: formatValue(first.value, first.unit, t), width: width(first.value, max) },
          ]
        : [],
      fields: [
        { key: 'commit', label: t.slip.commit, value: conditions.commit },
        { key: 'passes', label: t.slip.passes, value: fill(t.slip.passesValue, { runs: conditions.runs, statistic: conditions.statistic }) },
        { key: 'machine', label: t.slip.machine, value: conditions.machine },
        { key: 'date', label: t.slip.date, value: conditions.date },
      ],
      valid: t.slip.valid,
    },
    measurements: m && {
      ...numberOf(ANCHORS.measurements),
      heads: [t.measurements.quantity, t.measurements.reference, fill(t.measurements.product, { product: name.toUpperCase() }), t.measurements.gap],
      rows: m.results.map((r) => ({
        quantity: r.quantity,
        protocol: r.protocol.url,
        reference: r.comparison ? fill(t.measurements.referenceValue, { name: r.comparison.name, value: formatValue(r.comparison.value, r.unit, t) }) : t.none,
        value: formatValue(r.value, r.unit, t),
        gap: r.comparison ? formatFactor(r.comparison.factor, t) : t.none,
        winner: r.comparison?.winner ?? null,
        wins: r.comparison ? winsText(r.comparison, product, t) : null,
      })),
      conditions: fill(t.measurements.conditions, { machine: conditions.machine, runs: conditions.runs, statistic: conditions.statistic }),
      stamp: illustrative ? null : { title: t.measurements.stamp, line: fill(t.measurements.stampLine, { date: conditions.date, commit: conditions.commit }) },
      specimen: illustrative ? { word: t.measurements.specimen } : null,
    },
    fileStatus: product.fileStatus && {
      ...numberOf(ANCHORS.status),
      heads: [t.fileStatus.state, t.fileStatus.item],
      entries: product.fileStatus.map((e) => ({ state: e.state, label: t.fileStatus.states[e.state], text: e.text })),
    },
  };
}

/**
 * The model of the page as it is without JavaScript: the three data in the site's language, else in
 * the first language each is written in (the one for its parts that are one, whatever the language).
 * @param {any} product a product of the built catalog
 * @param {Parameters<typeof productPage>[1]} options
 */
export const productPageShown = (product, options) => productPage(inLanguage(product, SITE_LANG, SHEET_DATA), options);

/**
 * The models of the page per language of the three data, when one at least is written by language:
 * one per language they are written in, in the order they first appear — each datum in that
 * language, else in the language the page shows without JavaScript; null when none is.
 * @param {any} product a product of the built catalog
 * @param {Parameters<typeof productPage>[1]} options
 * @returns {null | Array<{ lang: string, page: ReturnType<typeof productPage> }>}
 */
export function productVariants(product, options) {
  const langs = pageLangs(SHEET_DATA.map((k) => product[k]));
  return langs.length ? langs.map((lang) => ({ lang, page: productPage(inLanguage(product, lang, SHEET_DATA), options) })) : null;
}
