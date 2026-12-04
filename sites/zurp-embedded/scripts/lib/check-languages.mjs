// A page of dist/ as a reader of one language sees it (ticket #134): what the post-build guards
// check of a page that holds a content in several languages — each in a group of the engine's
// mechanism of languages (zurp-o-matic/lang/page.mjs: an element `data-lang-group`, its versions its
// children marked `lang`, every one but the one shown without JavaScript `data-lang-off`) — is checked
// once per language of the page, on the page reduced to what that reader sees: each group replaced by
// its version of that language, else by the version it shows without JavaScript, as the mechanism
// shows it. The guards of a part (scripts/lib/check-page.mjs, scripts/lib/check-slip.mjs) then read
// one version of it, as on a page written once.
//
// Pure functions on the HTML, tested by test/languages.test.mjs. No import but the engine's names of
// the mechanism's attributes (no dependency).

import { LANG_ATTRIBUTES } from '../../zurp-o-matic/lang/page.mjs';

const OPENING = /<([a-z][a-z0-9-]*)\b([^>]*)>/gi;
const ATTRIBUTE = /([^\s=/>]+)(\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g;

/** The attributes of an opening tag's attribute text, names in lower case, values as written. */
function attributes(text) {
  const out = {};
  for (const [, name, , dq, sq, bare] of text.matchAll(ATTRIBUTE)) out[name.toLowerCase()] = dq ?? sq ?? bare ?? '';
  return out;
}

/** Each element of `html` (from `from`) whose opening tag carries `name`, not inside a previous one: its tag, attributes, start, the start and end of its inner HTML, and its end. */
function outermost(html, name, from = 0, to = html.length) {
  const out = [];
  const tags = new RegExp(OPENING.source, 'gi');
  tags.lastIndex = from;
  for (let m = tags.exec(html); m && m.index < to; m = tags.exec(html)) {
    const attrs = attributes(m[2]);
    if (!(name in attrs)) continue;
    const tag = m[1].toLowerCase();
    const open = m.index + m[0].length;
    const same = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    same.lastIndex = open;
    let depth = 1;
    let close = to;
    let end = to;
    for (let t = same.exec(html); t && t.index < to; t = same.exec(html)) {
      depth += t[1] ? -1 : 1;
      if (depth === 0) {
        close = t.index;
        end = t.index + t[0].length;
        break;
      }
    }
    out.push({ tag, attrs, at: m.index, open, close, end });
    tags.lastIndex = end;
  }
  return out;
}

/**
 * The languages of the groups of `html`, in the order they first appear (none: a page written once).
 * @param {string} html
 * @returns {string[]}
 */
export function pageLanguages(html) {
  const langs = [];
  for (const g of outermost(html, LANG_ATTRIBUTES.group)) for (const lang of g.attrs[LANG_ATTRIBUTES.group].split(/\s+/).filter(Boolean)) if (!langs.includes(lang)) langs.push(lang);
  return langs;
}

/**
 * `html` as a reader of `lang` sees it: each group replaced by the inner HTML of its version in `lang`
 * — else of its version shown without JavaScript (no `data-lang-off`), else by nothing.
 * @param {string} html
 * @param {string} lang
 * @returns {string}
 */
export function pageInLanguage(html, lang) {
  let out = '';
  let pos = 0;
  for (const g of outermost(html, LANG_ATTRIBUTES.group)) {
    const versions = outermost(html, 'lang', g.open, g.close);
    const pick = versions.find((v) => v.attrs.lang === lang) ?? versions.find((v) => !(LANG_ATTRIBUTES.off in v.attrs));
    out += html.slice(pos, g.at) + (pick ? html.slice(pick.open, pick.close) : '');
    pos = g.end;
  }
  return out + html.slice(pos);
}

/**
 * The problems `check(html)` finds on `html` read in each of its languages (once, as it is, without a
 * group), each said with the language it was found in.
 * @param {string} html
 * @param {(html: string, lang: string | null) => string[]} check
 * @returns {string[]}
 */
export function problemsInEachLanguage(html, check) {
  const langs = pageLanguages(html);
  if (!langs.length) return check(html, null);
  return [...new Set(langs.flatMap((lang) => check(pageInLanguage(html, lang), lang).map((p) => `${p} (read in ${lang})`)))];
}
