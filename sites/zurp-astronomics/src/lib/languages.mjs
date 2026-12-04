// The languages of zUrp Astronomics' pages: the site's default language, and the engine's mechanism
// of languages (zurp-o-matic/lang/page.mjs) given it. A member may write a field of its sheet once,
// or once per language (zurp-o-matic/catalog/languages.mjs); its manual is one file per tab and per
// language. A page holds every language of what it shows, and the reader sees one — theirs (the
// button, else their browser's), else the site's default, else a language the content has
// (the engine's rule, zurp-o-matic/lang/page.mjs). Nothing is left out for its language, and nothing
// says a translation is missing.
//
// THE DEFAULT LANGUAGE (SITE_LANG) is French: the language of the site's own texts (content/), of
// <html lang> without JavaScript. A page without JavaScript shows each content in French, or, for one
// without French, in the first language it writes — a manual written in English and in French shows
// its French file, where the site showed the English one before ticket #134.
//
// Plain JavaScript, so that the pages, the post-build guard (scripts/check-dist.mjs) and the tests
// read the same functions.

import { fixedValue, langAttributes, langHead, langVersions, pageLangs } from '../../zurp-o-matic/lang/page.mjs';

/** The site's default language. */
export const SITE_LANG = 'fr';

/** A content written by language as the page places it (its group and versions), or null for a value written once. */
export const versionsOf = (value) => langVersions(value, SITE_LANG);

/** The value of an output that cannot change with the reader (a <meta>, a style, an image drawn at the build). */
export const fixedOf = (value) => fixedValue(value, SITE_LANG);

/** The attributes of an element whose values may be written by language (an image's `alt`). */
export const attributesOf = (values) => langAttributes(values, SITE_LANG);

/** What the <head> of a page holds for its languages: the <style> and the inline <script> (langHead). */
export const headOf = (langs) => langHead({ langs, defaultLang: SITE_LANG });

/** The fields of a product a page may show by language: those of its sheet the site reads. */
export const SHOWN_FIELDS = Object.freeze(['tagline', 'category', 'description', 'basedOn', 'posterAlt']);

/**
 * The languages of the page of a product: those of its fields the page shows, then those of the
 * tabs of its manual (`tabs`, src/lib/manual.mjs manualTabs: each with its files).
 * @param {Record<string, unknown>} product
 * @param {null | Array<{ files: Array<{ lang: string }> }>} [tabs]
 * @returns {string[]}
 */
export function productLangs(product, tabs = null) {
  const manual = (tabs ?? []).map((t) => Object.fromEntries(t.files.map((f) => [f.lang, f.lang])));
  return pageLangs([...SHOWN_FIELDS.map((f) => product[f]), ...manual]);
}

/**
 * The name of each language on the button: content/site.yml `languages.names`, else the tag itself
 * in capitals (a language no text of the site names).
 * @param {readonly string[]} langs
 * @param {{ names?: Record<string, string> }} texts content/site.yml `languages`
 */
export const langChoices = (langs, texts) => langs.map((lang) => ({ lang, name: texts?.names?.[lang] ?? lang.toUpperCase() }));

export { pageLangs };
