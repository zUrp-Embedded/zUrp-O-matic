// The languages of zUrp Embedded's pages: the site's default language, and the engine's mechanism
// of languages (zurp-o-matic/lang/page.mjs) given it. A member may write a field of its sheet once,
// or once per language (zurp-o-matic/catalog/languages.mjs); its manual is one file per tab and per
// language. A page holds every language of what it shows, and the reader sees one — theirs (the
// button, else their browser's), else the site's default, else a language the content has
// (the engine's rule, zurp-o-matic/lang/page.mjs). Nothing is left out for its language, and nothing
// says a translation is missing.
//
// THE DEFAULT LANGUAGE (SITE_LANG) is English: the language of the site's own texts (content/), of
// <html lang> without JavaScript. A page without JavaScript shows each content in English, or, for
// one without English, in the first language it writes. The page of a product does not show its
// manual (src/lib/manual.mjs): its languages are those of its fields, the three data of the « Bureau
// of Measures » included — each judged language by language (src/lib/interpretation.mjs,
// sheetDataOf), the page holding a version of their parts per language (src/lib/sheet-page.mjs,
// productVariants).
//
// Plain JavaScript, so that the pages, the post-build guard (scripts/check-dist.mjs) and the tests
// read the same functions.

import { fixedValue, langAttributes, langHead, langVersions, pageLangs, shownLang } from '../../zurp-o-matic/lang/page.mjs';
import { langEntries } from '../../zurp-o-matic/catalog/languages.mjs';

/** The site's default language. */
export const SITE_LANG = 'en';

/** A content written by language as the page places it (its group and versions), or null for a value written once. */
export const versionsOf = (value) => langVersions(value, SITE_LANG);

/** The value of an output that cannot change with the reader (a <meta>, a style, an image drawn at the build). */
export const fixedOf = (value) => fixedValue(value, SITE_LANG);

/** The attributes of an element whose values may be written by language (an image's `alt`). */
export const attributesOf = (values) => langAttributes(values, SITE_LANG);

/** What the <head> of a page holds for its languages: the <style> and the inline <script> (langHead). */
export const headOf = (langs) => langHead({ langs, defaultLang: SITE_LANG });

/** The fields of a product a page may show by language: those of its sheet the site reads. */
export const SHOWN_FIELDS = Object.freeze(['tagline', 'category', 'posterAlt', 'measurements', 'fileStatus', 'installCommand']);

/**
 * The languages of the page of a product: those of its fields the page shows.
 * @param {Record<string, unknown>} product
 * @returns {string[]}
 */
export const productLangs = (product) => pageLangs(SHOWN_FIELDS.map((f) => product[f]));

/**
 * The name of each language on the button: content/site.yml `languages.names`, else the tag itself
 * in capitals (a language no text of the site names).
 * @param {readonly string[]} langs
 * @param {{ names?: Record<string, string> }} texts content/site.yml `languages`
 */
export const langChoices = (langs, texts) => langs.map((lang) => ({ lang, name: texts?.names?.[lang] ?? lang.toUpperCase() }));

/**
 * A product as a reader of `lang` sees it: each of `fields` written by language in that language —
 * else in the one the page shows without JavaScript (the site's language, else the first written),
 * as the engine's mechanism shows a content without the reader's language. The other fields as they are.
 * @template {Record<string, unknown>} P
 * @param {P} product
 * @param {string} lang
 * @param {readonly string[]} fields
 * @returns {P}
 */
export function inLanguage(product, lang, fields) {
  const out = { ...product };
  for (const field of fields) {
    const entries = langEntries(product[field]);
    if (entries === null) continue;
    const langs = entries.map(([l]) => l);
    const pick = langs.includes(lang) ? lang : shownLang(langs, SITE_LANG);
    out[field] = entries.find(([l]) => l === pick)[1];
  }
  return out;
}

export { pageLangs };
