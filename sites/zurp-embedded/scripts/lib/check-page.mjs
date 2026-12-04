// What the page of a product must show in dist/ after the build (the « Bureau of Measures » page,
// ticket #10): its parts as the BUILT CATALOG carries the product — each present exactly when its
// datum is, with what it says — and the product's repository link on the row of the filing tabs.
//
// Pure checks, called by scripts/check-dist.mjs on every product of the built catalog and tested by
// test/page.test.mjs against pages that pass and pages that do not. Each returns the list of its
// problems, empty when the page is as the catalog says.
//
// A PAGE IN SEVERAL LANGUAGES (ticket #134): a field the sheet writes by language — the tagline, the
// category, the three data of the « Bureau of Measures » — is in the page in each of its languages,
// in groups of the engine's mechanism. The page must hold every language the catalog writes them in
// (PAGE_FIELDS), and is checked once per language, as its reader sees it (scripts/lib/check-languages.mjs,
// pageInLanguage), against the product in that language — a field without it in the language the
// page shows without JavaScript (src/lib/languages.mjs, inLanguage): every rule below holds in each.
//
// THE PAGE (src/pages/[slug]/index.astro and its components; the words: src/lib/sheet-page.mjs from
// content/), found by its `data-*` attributes, never by a class (a class is styling):
//   - THE CARTOUCHE: its three values ([data-cartouche-value] status, revision, class), each once:
//     the status label, the latest release's tag or « no release », the category;
//   - THE LICENCES: one stamp [data-licence] per licence the product has (software, then hardware),
//     saying its stamp (src/lib/license-stamp.mjs), none for a licence it has not;
//   - THE INSTALL BLOCK: with an install command in the catalog, exactly one [data-install-command]
//     whose [data-command] is that command; without one, none;
//   - THE MEASUREMENT SLIP: with measurements, exactly one [data-slip], for the first of them: its
//     line, its figure (the factor with one decimal with a comparison, the value and its unit
//     without), who wins (with a comparison only, `data-winner` the catalog's), its two graduated
//     rules — reference, then product, each with its raw value — with a comparison and none without,
//     its four fields (commit, passes, machine, date of the conditions), its validity line; without
//     measurements, none;
//   - « MEASUREMENTS »: with measurements, exactly one [data-measurements] section (id
//     `measurements`) whose table heads [data-head] are the model's four, in capitals (the product's
//     column its name, ticket #14), holding one row [data-measure] per measurement of the catalog,
//     in its order: the quantity linked to its protocol (`protocol.url`), the reference (« — »
//     without a comparison), the value, the gap (the factor, « — » without a comparison) and who wins,
//     `data-winner` the catalog's winner; the conditions' sentence (id `conditions`); the stamp
//     MEASURED ([data-stamp]) with the date and the commit; without measurements, none of these;
//   - TEST DATA (ticket #19, then #29; the charter rév. C, § 5.1 and § 8): when the catalog's
//     measurements are `illustrative`, exactly one notice [data-illustrative] on the page, in the slip,
//     as text (its text content/site.yml `product.measurements.illustrative`, not hidden, not
//     aria-hidden) — none in the « Measurements » section, nor the notice's words there: its band of
//     the notice was replaced by the SPECIMEN stamp (the human, 2026-11-30) —; exactly one SPECIMEN
//     stamp [data-specimen] on the page, in the « Measurements » section, saying the word
//     `product.measurements.specimen` and nothing else (no line under the word); and no MEASURED
//     stamp at all: no [data-stamp], no element of class `measured-stamp`. Otherwise (measurements,
//     or none), no [data-illustrative] and no [data-specimen] anywhere on the page, and the MEASURED
//     stamp as above;
//   - « FILE STATUS »: with a file status, exactly one [data-file-status] section (id `status`)
//     holding one entry [data-file-entry] per entry of the catalog, in its order, `data-state` its
//     state, its pill the state's label, its text; without one, none;
//   - THE SECTION TITLES: the sections present, in that order, each in its block's band
//     (src/components/v2/Block.astro): its title [data-section-title], its number from 1
//     ([data-block="number"]), and its reference [data-section-ref] (« <PRODUCT> / SECT. n »), the
//     product's name in capitals;
//   - NOTHING INHERITED: no ESP Web Tools button (<esp-web-install-button>), no #install block of a
//     release ([data-install]), nothing of a web bench ([data-bench], [data-bench-tab],
//     [data-bench-frame]), no manual tabs ([data-manual], role="tab"): the page does not show them
//     (ticket #10), the catalog still reads them;
//   - THE FILING TABS: exactly one [data-file-tabs] row; its anchors [data-file-tab], in order, one
//     per section present (Measurements, Status, Conditions), each to an id of the page;
//   - THE REPOSITORY LINK (repoLinkProblems, ticket #117 then #10): exactly one <a data-repo-link>
//     to the product's repository, in a new tab (target="_blank", rel="noopener"), saying
//     content/site.yml `product.repoLink` then `product.newTabArrow`, no role, the last link of the
//     row of the filing tabs.

import { productPage } from '../../src/lib/sheet-page.mjs';
import { SITE_LANG, inLanguage, pageLangs } from '../../src/lib/languages.mjs';
import { SHEET_DATA } from '../../src/lib/sheet-data.mjs';
import { pageLanguages, problemsInEachLanguage } from './check-languages.mjs';
import { attributesOf, textOf } from './check-install.mjs';

/**
 * Every element of `html` whose opening tag carries the attribute `name` (and, when given, the value
 * `value`): its tag, attributes, offset and inner HTML up to its matching closing tag.
 * @param {string} html
 * @param {string} name
 * @param {string} [value]
 * @returns {Array<{ tag: string, attrs: Record<string, string>, at: number, inner: string }>}
 */
export function elementsWith(html, name, value) {
  const out = [];
  for (const m of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const attrs = attributesOf(m[2]);
    if (!(name in attrs) || (value !== undefined && attrs[name] !== value)) continue;
    const tag = m[1].toLowerCase();
    const start = m.index + m[0].length;
    const tags = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    tags.lastIndex = start;
    let depth = 1;
    let end = html.length;
    for (let t = tags.exec(html); t; t = tags.exec(html)) {
      depth += t[1] ? -1 : 1;
      if (depth === 0) {
        end = t.index;
        break;
      }
    }
    out.push({ tag, attrs, at: m.index, inner: html.slice(start, end) });
  }
  return out;
}

const text = (el) => textOf(el.inner);
/** The text of an element, its parts apart: a tag is a space (a label and its value in two elements). */
const spaced = (el) => textOf(el.inner.replace(/<[^>]*>/g, ' '));
const texts = (html, name, value) => elementsWith(html, name, value).map(text);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const show = (v) => JSON.stringify(v);

/** The problems of the parts that exist only with a datum: `found` elements, expected `want` (0 or 1). */
function once(found, want, where, what, why) {
  if (found.length === want) return [];
  return [`${where}: ${found.length} ${what}, expected ${want} (${why})`];
}

/** The problems of the notice of test data `found` in `part`: exactly one, saying `notice`, as visible text. */
function noticeProblems(found, notice, where, part) {
  if (found.length !== 1) return [`${where}: ${found.length} notice(s) [data-illustrative] in ${part}, expected 1 (the catalog's measurements are illustrative)`];
  const [el] = found;
  const problems = [];
  if (text(el) !== textOf(notice)) problems.push(`${where}: the notice in ${part} says ${show(text(el))}, expected ${show(notice)}`);
  if ('hidden' in el.attrs || el.attrs['aria-hidden'] === 'true') problems.push(`${where}: the notice in ${part} is hidden (hidden or aria-hidden="true"), it must be read`);
  return problems;
}

/**
 * The problems of the page of `product` against the built catalog.
 * @param {string} html the page, dist/<slug>/index.html
 * @param {any} product a product of the built catalog
 * @param {{ texts: any, statuses: any, licences: any }} options src/lib/sheet-page.mjs productPageTexts(content/site.yml),
 *   content/catalog.yml `statuses`, content/licences.yml
 * @returns {string[]}
 */
export function productPageProblems(html, product, options) {
  const where = `dist/${product.slug}/index.html`;
  const written = pageLangs(PAGE_FIELDS.map((f) => product[f]));
  const held = pageLanguages(html);
  const missing = written.filter((lang) => !held.includes(lang));
  const problems = missing.length ? [`${where}: the page holds no version in ${missing.join(', ')}, a language the catalog writes a field of it in (${PAGE_FIELDS.filter((f) => pageLangs([product[f]]).some((l) => missing.includes(l))).join(', ')})`] : [];
  return [...problems, ...problemsInEachLanguage(html, (page, lang) => pageProblems(page, inLanguage(product, lang ?? SITE_LANG, PAGE_FIELDS), options))];
}

/** The fields of a product the page shows that a sheet may write by language. */
export const PAGE_FIELDS = Object.freeze(['tagline', 'category', ...SHEET_DATA]);

/** The problems of `html`, a page in one language, against `product` in that language. */
function pageProblems(html, product, options) {
  const where = `dist/${product.slug}/index.html`;
  const want = productPage(product, options);
  const m = product.measurements;
  const fs = product.fileStatus;
  const problems = [];

  // The cartouche.
  for (const box of want.cartouche) {
    const got = texts(html, 'data-cartouche-value', box.key);
    if (!same(got, [textOf(box.value)])) problems.push(`${where}: the cartouche's ${box.key} says ${show(got)}, expected ${show(box.value)}`);
  }

  // The licences.
  const stamps = elementsWith(html, 'data-licence').map((el) => ({ kind: el.attrs['data-licence'], text: text(el) }));
  const licences = want.licences.map((l) => ({ kind: l.kind, text: textOf(l.text) }));
  if (!same(stamps, licences)) problems.push(`${where}: licence stamps ${show(stamps)}, the catalog gives ${show(licences)}`);

  // The install block.
  const install = elementsWith(html, 'data-install-command');
  problems.push(...once(install, product.installCommand ? 1 : 0, where, 'install block(s) [data-install-command]', product.installCommand ? 'the sheet has an install command' : 'the sheet has no install command'));
  if (product.installCommand && install.length === 1) {
    const command = texts(install[0].inner, 'data-command');
    if (!same(command, [textOf(product.installCommand)])) problems.push(`${where}: the install command is ${show(command)}, the sheet's is ${show(product.installCommand)}`);
  }

  // The measurement slip.
  const slips = elementsWith(html, 'data-slip');
  const why = m ? 'the catalog holds measurements' : 'the catalog holds no measurement';
  problems.push(...once(slips, m ? 1 : 0, where, 'measurement slip(s) [data-slip]', why));
  if (m && slips.length === 1) {
    const slip = slips[0].inner;
    const s = want.slip;
    const c = m.results[0].comparison;
    const check = (name, expected, label) => {
      const got = texts(slip, name);
      if (!same(got, expected.map(textOf))) problems.push(`${where}: the slip's ${label} is ${show(got)}, expected ${show(expected)}`);
    };
    check('data-slip-line', [s.line], 'line');
    check('data-slip-figure', [s.figure], 'figure');
    const verdicts = elementsWith(slip, 'data-slip-verdict');
    if (!c) {
      if (verdicts.length) problems.push(`${where}: the slip says who wins, its first measurement has no comparison`);
    } else if (verdicts.length !== 1 || verdicts[0].attrs['data-winner'] !== c.winner || text(verdicts[0]) !== textOf(s.verdict.text)) {
      problems.push(`${where}: the slip does not say who wins as the catalog does (${c.winner}: ${show(s.verdict.text)})`);
    }
    const rules = elementsWith(slip, 'data-slip-rule').map((el) => ({
      side: el.attrs['data-slip-rule'],
      label: texts(el.inner, 'data-rule-label').join(' '),
      value: texts(el.inner, 'data-rule-value').join(' '),
    }));
    const wantRules = s.rules.map((r) => ({ side: r.side, label: textOf(r.label), value: textOf(r.value) }));
    if (!same(rules, wantRules)) problems.push(`${where}: the slip's graduated rules are ${show(rules)}, expected ${show(wantRules)}${c ? '' : ' (no comparison: no rule)'}`);
    const fields = elementsWith(slip, 'data-slip-field').map((el) => ({ key: el.attrs['data-slip-field'], text: spaced(el) }));
    const wantFields = s.fields.map((f) => ({ key: f.key, text: textOf(`${f.label} ${f.value}`) }));
    if (!same(fields, wantFields)) problems.push(`${where}: the slip's fields are ${show(fields)}, expected ${show(wantFields)} (the measurement conditions)`);
    check('data-slip-valid', [s.valid], 'validity line');
    if (m.illustrative) problems.push(...noticeProblems(elementsWith(slip, 'data-illustrative'), s.notice, where, 'the slip'));
  }

  // « Measurements ».
  const sections = elementsWith(html, 'data-measurements');
  problems.push(...once(sections, m ? 1 : 0, where, '« Measurements » section(s) [data-measurements]', why));
  const rowsAnywhere = elementsWith(html, 'data-measure');
  if (!m && rowsAnywhere.length) problems.push(`${where}: ${rowsAnywhere.length} measurement row(s), ${why}`);
  if (m && sections.length === 1) {
    const section = sections[0];
    const w = want.measurements;
    if (section.attrs.id !== w.id) problems.push(`${where}: the « Measurements » section's id is ${show(section.attrs.id ?? null)}, expected ${show(w.id)} (the anchor of its tab)`);
    const heads = texts(section.inner, 'data-head');
    if (!same(heads, w.heads.map(textOf))) problems.push(`${where}: the heads of the measurements' table are ${show(heads)}, expected ${show(w.heads)}`);
    const capitals = heads.filter((h) => h !== h.toUpperCase());
    if (capitals.length) problems.push(`${where}: the heads ${show(capitals)} of the measurements' table are not in capitals`);
    const rows = elementsWith(section.inner, 'data-measure');
    if (rows.length !== m.results.length || rowsAnywhere.length !== m.results.length) {
      problems.push(`${where}: ${rows.length} measurement row(s) in the section (${rowsAnywhere.length} on the page), the catalog holds ${m.results.length}`);
    } else {
      m.results.forEach((r, i) => {
        const row = rows[i];
        const at = `${where}: measurement row ${i + 1} (${show(r.quantity)})`;
        const wr = w.rows[i];
        const cell = (name) => texts(row.inner, 'data-cell', name).join(' ');
        const links = elementsWith(row.inner, 'data-protocol');
        if (links.length !== 1 || links[0].attrs.href !== r.protocol.url || text(links[0]) !== textOf(r.quantity)) {
          problems.push(`${at}: the quantity is not one link to its protocol ${r.protocol.url}`);
        }
        if (cell('reference') !== textOf(wr.reference)) problems.push(`${at}: the reference says ${show(cell('reference'))}, expected ${show(wr.reference)}`);
        if (cell('value') !== textOf(wr.value)) problems.push(`${at}: the value says ${show(cell('value'))}, expected ${show(wr.value)}`);
        const gap = texts(row.inner, 'data-gap');
        if (!same(gap, [textOf(wr.gap)])) problems.push(`${at}: the gap is ${show(gap)}, expected ${show(wr.gap)}`);
        const winner = row.attrs['data-winner'] ?? null;
        if (winner !== (r.comparison?.winner ?? null)) problems.push(`${at}: data-winner is ${show(winner)}, the catalog's winner is ${show(r.comparison?.winner ?? null)}`);
        const wins = texts(row.inner, 'data-wins');
        if (!same(wins, wr.wins ? [textOf(wr.wins)] : [])) problems.push(`${at}: says who wins ${show(wins)}, expected ${show(wr.wins ? [wr.wins] : [])}`);
      });
    }
    const conditions = elementsWith(section.inner, 'data-conditions');
    if (conditions.length !== 1 || text(conditions[0]) !== textOf(w.conditions) || conditions[0].attrs.id !== 'conditions') {
      problems.push(`${where}: the conditions' sentence (id "conditions") is not ${show(w.conditions)}`);
    }
    if (m.illustrative) {
      // The SPECIMEN stamp, the word alone; the band of the notice gone from the section.
      const specimens = elementsWith(section.inner, 'data-specimen');
      if (specimens.length !== 1) problems.push(`${where}: ${specimens.length} SPECIMEN stamp(s) [data-specimen] in the « Measurements » section, expected 1 (the catalog's measurements are illustrative)`);
      else if (spaced(specimens[0]) !== textOf(w.specimen.word)) problems.push(`${where}: the SPECIMEN stamp says ${show(spaced(specimens[0]))}, expected ${show(w.specimen.word)} alone (content/site.yml \`product.measurements.specimen\`, no line under the word)`);
      const bands = elementsWith(section.inner, 'data-illustrative');
      if (bands.length) problems.push(`${where}: ${bands.length} notice(s) [data-illustrative] in the « Measurements » section, expected none: the SPECIMEN stamp replaced the band of the notice (the notice is the slip's line)`);
      else if (textOf(section.inner).includes(textOf(want.slip.notice))) problems.push(`${where}: the « Measurements » section says the notice ${show(want.slip.notice)}: the SPECIMEN stamp replaced the band of the notice (the notice is the slip's line)`);
    } else {
      const stamp = elementsWith(section.inner, 'data-stamp');
      if (stamp.length !== 1 || !same(texts(stamp[0].inner, 'data-stamp-line'), [textOf(w.stamp.line)]) || !spaced(stamp[0]).startsWith(textOf(w.stamp.title))) {
        problems.push(`${where}: the stamp does not say ${show(`${w.stamp.title} ${w.stamp.line}`)}`);
      }
    }
  }

  // Test data: one notice (the slip's), one SPECIMEN, never MEASURED; real measurements (or none): no
  // notice, no SPECIMEN.
  const notices = elementsWith(html, 'data-illustrative');
  const specimens = elementsWith(html, 'data-specimen');
  if (m?.illustrative) {
    if (notices.length !== 1) problems.push(`${where}: ${notices.length} notice(s) [data-illustrative] on the page, expected 1 (the slip's line; the « Measurements » section carries the SPECIMEN stamp)`);
    if (specimens.length !== 1) problems.push(`${where}: ${specimens.length} SPECIMEN stamp(s) [data-specimen] on the page, expected 1 (in the « Measurements » section)`);
    const stamps = elementsWith(html, 'data-stamp');
    const stamped = [...html.matchAll(/<[a-z][a-z0-9-]*\b([^>]*)>/gi)].filter((t) => (attributesOf(t[1]).class ?? '').split(/\s+/).includes('measured-stamp'));
    if (stamps.length || stamped.length) problems.push(`${where}: ${stamps.length} stamp(s) [data-stamp] and ${stamped.length} element(s) of class measured-stamp, expected none (the catalog's measurements are illustrative: never stamped MEASURED)`);
  } else {
    const reason = m ? "the catalog's measurements are not illustrative" : why;
    if (notices.length) problems.push(`${where}: ${notices.length} notice(s) [data-illustrative] of test data, expected none (${reason})`);
    if (specimens.length) problems.push(`${where}: ${specimens.length} SPECIMEN stamp(s) [data-specimen], expected none (${reason})`);
  }

  // « File status ».
  const files = elementsWith(html, 'data-file-status');
  const fsWhy = fs ? 'the catalog holds a file status' : 'the catalog holds no file status';
  problems.push(...once(files, fs ? 1 : 0, where, '« File status » section(s) [data-file-status]', fsWhy));
  const entriesAnywhere = elementsWith(html, 'data-file-entry');
  if (!fs && entriesAnywhere.length) problems.push(`${where}: ${entriesAnywhere.length} file status entr(ies), ${fsWhy}`);
  if (fs && files.length === 1) {
    if (files[0].attrs.id !== want.fileStatus.id) problems.push(`${where}: the « File status » section's id is ${show(files[0].attrs.id ?? null)}, expected ${show(want.fileStatus.id)} (the anchor of its tab)`);
    const entries = elementsWith(files[0].inner, 'data-file-entry').map((el) => ({
      state: el.attrs['data-state'] ?? null,
      label: texts(el.inner, 'data-state-label').join(' '),
      text: texts(el.inner, 'data-entry-text').join(' '),
    }));
    const wantEntries = want.fileStatus.entries.map((e) => ({ state: e.state, label: textOf(e.label), text: textOf(e.text) }));
    if (entriesAnywhere.length !== fs.length || !same(entries, wantEntries)) problems.push(`${where}: file status ${show(entries)}, the catalog gives ${show(wantEntries)}`);
  }

  // The section titles, numbered in the order of the sections present.
  const titles = texts(html, 'data-section-title');
  const refs = texts(html, 'data-section-ref');
  const wantSections = [want.measurements, want.fileStatus].filter(Boolean);
  if (!same(titles, wantSections.map((s) => textOf(s.title))) || !same(refs, wantSections.map((s) => textOf(s.reference)))) {
    problems.push(`${where}: section titles ${show(titles)} and references ${show(refs)}, expected ${show(wantSections.map((s) => s.title))} and ${show(wantSections.map((s) => s.reference))}`);
  }
  const parts = [[sections, want.measurements], [files, want.fileStatus]].filter(([found, w]) => w && found.length === 1);
  for (const [[el], w] of parts) {
    const numbers = texts(el.inner, 'data-block', 'number');
    if (!same(numbers, [String(w.n)])) problems.push(`${where}: the « ${w.title} » section is numbered ${show(numbers)}, expected ${show([String(w.n)])} (its place among the sections present)`);
  }
  const capitals = product.name.toUpperCase();
  for (const ref of refs) if (!ref.includes(capitals)) problems.push(`${where}: the section reference ${show(ref)} does not carry the product's name in capitals (${show(capitals)})`);

  // Nothing of the parts the page no longer shows.
  const inherited = [
    [[...html.matchAll(/<esp-web-install-button\b/gi)], 'ESP Web Tools button(s)'],
    [elementsWith(html, 'data-install'), '#install block(s) [data-install]'],
    [elementsWith(html, 'data-bench'), 'bench button(s) [data-bench]'],
    [elementsWith(html, 'data-bench-tab'), 'bench « new tab » link(s) [data-bench-tab]'],
    [elementsWith(html, 'data-bench-frame'), 'bench frame(s) [data-bench-frame]'],
    [elementsWith(html, 'data-manual'), 'manual block(s) [data-manual]'],
    [elementsWith(html, 'role', 'tab'), 'manual tab(s) [role="tab"]'],
  ];
  for (const [found, what] of inherited) if (found.length) problems.push(`${where}: ${found.length} ${what}, a part the product page no longer shows`);

  // The filing tabs: an anchor per section present, each to an id of the page.
  const rows = elementsWith(html, 'data-file-tabs');
  if (rows.length !== 1) problems.push(`${where}: ${rows.length} row(s) of filing tabs [data-file-tabs], expected 1`);
  else {
    const tabs = elementsWith(rows[0].inner, 'data-file-tab').map((el) => ({ href: el.attrs.href ?? null, text: text(el) }));
    const wantTabs = want.tabs.anchors.map((a) => ({ href: a.href, text: textOf(a.text) }));
    if (!same(tabs, wantTabs)) problems.push(`${where}: filing tabs ${show(tabs)}, expected ${show(wantTabs)} (one per section present)`);
    for (const tab of tabs) {
      const id = (tab.href ?? '').replace(/^#/, '');
      if (!elementsWith(html, 'id', id).length) problems.push(`${where}: the filing tab ${show(tab.text)} points at #${id}, which is not on the page`);
    }
  }
  return problems;
}

/**
 * The problems of the repository link on the page of `product`: « Full file ↗ », the last link of
 * the row of the filing tabs.
 * @param {string} html the page, dist/<slug>/index.html
 * @param {{ slug: string, repo: string }} product from the built catalog
 * @param {{ texts: { repoLink: string, newTabArrow: string } }} options content/site.yml `product`
 * @returns {string[]}
 */
export function repoLinkProblems(html, product, { texts: t }) {
  const where = `dist/${product.slug}/index.html`;
  const links = elementsWith(html, 'data-repo-link').filter((el) => el.tag === 'a');
  if (links.length !== 1) return [`${where}: ${links.length} repository link(s) [data-repo-link], expected 1`];
  const [link] = links;
  const problems = [];
  const said = text(link);
  const expected = textOf(`${t.repoLink} ${t.newTabArrow}`);
  if (link.attrs.href !== product.repo) problems.push(`${where}: the repository link goes to ${show(link.attrs.href ?? null)}, the product's repository is ${show(product.repo)}`);
  if (link.attrs.target !== '_blank' || !/(^|\s)noopener(\s|$)/.test(link.attrs.rel ?? '')) problems.push(`${where}: the repository link does not open a new tab (target="_blank" rel="noopener")`);
  if (said !== expected) problems.push(`${where}: the repository link says ${show(said)}, expected ${show(expected)} (content/site.yml)`);
  if ('role' in link.attrs) problems.push(`${where}: the repository link has role=${show(link.attrs.role)}, it is a link`);
  const row = elementsWith(html, 'data-file-tabs');
  const lastLink = row.length === 1 ? [...row[0].inner.matchAll(/<a\b([^>]*)>/gi)].at(-1) : null;
  if (!lastLink || !('data-repo-link' in attributesOf(lastLink[1]))) problems.push(`${where}: the repository link is not the last link of the row of the filing tabs`);
  return problems;
}
