// The languages of zUrp Astronomics' pages (ticket #134), in the dist/ the build wrote from the
// simulator: Basilisk writes its tagline in English and in French and its Overview tab in both;
// the page holds both languages of each, in one group of the engine's mechanism
// (zurp-o-matic/lang/page.mjs), French — the site's language, SITE_LANG — shown without JavaScript;
// its head holds the mechanism after the <title>, given the languages of the page; the button
// proposes them; what cannot change with the reader (the meta description) is in French. The
// script of the head, played on a page made for the occasion, shows the reader's language. A
// product written once (Kraken) is rendered as before.
//
// Run with `npm test` (needs `npm ci`), after the build (`## Test` of CLAUDE.md.safety).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import yaml from 'js-yaml';

import { LANG_STYLE } from '../zurp-o-matic/lang/page.mjs';
import { SITE_LANG, fixedOf, productLangs, versionsOf } from '../src/lib/languages.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const SIM = join(ROOT, 'catalog-simulator');
const built = !existsSync(join(DIST, 'index.html')) && 'no dist/: run the build first';

/** A sheet of the simulator, parsed. */
const sheet = (slug) => yaml.load(readFileSync(join(SIM, 'repos', slug, '9_Assets', 'zurp.yml'), 'utf8'));
/** The text of an HTML fragment: its tags left out, its entities of Astro decoded, its blanks folded. */
const text = (html) =>
  html
    .replace(/<[^>]+>/g, '')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
/** The languages of each group of the mechanism in `html`. */
const groupLangs = (html) => [...html.matchAll(/\bdata-lang-group="([^"]+)"/g)].map((m) => m[1].split(' '));
/** Each version in `html` — an element marked with its `lang` —: its language, whether it is hidden without JavaScript, its HTML up to the next one. */
function versionsIn(html) {
  const starts = [...html.matchAll(/<(span|div)\b([^>]*\blang="([^"]+)"[^>]*)>/g)];
  return starts.map((m, i) => ({ lang: m[3], off: /\bdata-lang-off\b/.test(m[2]), html: html.slice(m.index + m[0].length, starts[i + 1]?.index ?? html.length) }));
}

test('1. Basilisk\'s page holds its tagline and its Overview tab in English and in French, each in one group, French shown without JavaScript; the head holds the mechanism after the <title> with the page\'s languages, the button proposes them, the meta description is French; a product written once is as before', { skip: built }, () => {
  const basilisk = sheet('basilisk');
  assert.deepEqual(Object.keys(basilisk.tagline), ['en', 'fr'], 'the simulator writes Basilisk\'s tagline by language');
  assert.equal(SITE_LANG, 'fr');
  const page = readFileSync(join(DIST, 'basilisk', 'index.html'), 'utf8');
  assert.match(page, /<html lang="fr"/, '<html lang> without JavaScript: the site\'s language');

  // The tagline: one group, both languages, French shown.
  const pitch = page.match(/<p class="pitch"[^>]*>([\s\S]*?)<\/p>/)[1];
  assert.deepEqual(groupLangs(pitch), [['en', 'fr']], 'one group, both languages');
  assert.deepEqual(versionsIn(pitch).map((v) => [v.lang, v.off, text(v.html)]), [
    ['en', true, basilisk.tagline.en],
    ['fr', false, basilisk.tagline.fr],
  ]);
  // Its Overview tab: one group of the two texts, each marked, French shown.
  const overview = page.slice(page.indexOf('id="overview"'), page.indexOf('id="setup"'));
  const manual = versionsIn(overview);
  assert.deepEqual(groupLangs(overview), [['en', 'fr']]);
  assert.deepEqual(manual.map((v) => [v.lang, v.off]), [['en', true], ['fr', false]]);
  assert.match(manual[0].html, /Basilisk puts a Sony E lens/);
  assert.match(manual[1].html, /Basilisk monte un objectif Sony E/);
  assert.equal((overview.match(/data-manual-text/g) ?? []).length, 2, 'a text per language');
  // The Setup tab, in French only: one group of one language, shown.
  const setup = page.slice(page.indexOf('id="setup"'), page.indexOf('id="usage"'));
  assert.deepEqual([groupLangs(setup), versionsIn(setup).map((v) => [v.lang, v.off])], [[['fr']], [['fr', false]]]);

  // The head: the <title>, then the style and the script of the mechanism, with the page's languages.
  const head = page.slice(0, page.indexOf('</head>'));
  const title = head.indexOf('<title>');
  const style = head.indexOf(`<style>${LANG_STYLE}</style>`);
  const script = head.indexOf('<script>(function (win, cfg)');
  assert.ok(title >= 0 && style > title && script > style, 'title, style, script');
  const inline = head.slice(script + '<script>'.length, head.indexOf('</script>', script));
  const langs = JSON.parse(inline.slice(inline.lastIndexOf('(window, ') + '(window, '.length, -2)).langs;
  assert.deepEqual(langs, ['en', 'fr'], 'the languages of the page: its tagline\'s, its manual\'s');
  assert.deepEqual(productLangs(basilisk, [{ files: [{ lang: 'fr' }] }, { files: [{ lang: 'de' }] }]), ['en', 'fr', 'de'], 'the fields\' languages, then the manual\'s');
  // The button: a choice per language of the page, French pressed without JavaScript.
  const choices = [...page.matchAll(/<button\b[^>]*data-lang-choice="([^"]+)"[^>]*aria-pressed="([^"]+)"[^>]*>([^<]*)<\/button>/g)].map((m) => [m[1], m[2], m[3]]);
  assert.deepEqual(choices, [['en', 'false', 'EN'], ['fr', 'true', 'FR']]);
  // The meta description cannot change with the reader: French.
  assert.equal(text(page.match(/<meta name="description" content="([^"]*)"/)[1]), fixedOf(basilisk.tagline));
  assert.equal(fixedOf(basilisk.tagline), basilisk.tagline.fr);
  assert.ok(!page.includes('[object Object]'));

  // The script of the head, played as a browser plays it: the reader's language, else the site's.
  const play = (languages) => {
    const attributes = {};
    const root = { getAttribute: (n) => attributes[n] ?? null, setAttribute: (n, v) => (attributes[n] = String(v)) };
    const doc = { documentElement: root, head: { appendChild: (c) => c }, readyState: 'complete', createElement: () => ({}), querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} };
    const api = runInNewContext(inline, { window: { document: doc, navigator: { languages }, localStorage: { getItem: () => null, setItem: () => {} } } });
    return [api.lang(), attributes.lang];
  };
  assert.deepEqual(play(['en-GB', 'fr']), ['en', 'en']);
  assert.deepEqual(play(['de-DE']), ['fr', 'fr']);

  // Kraken, written once: no group, its tagline as before, no button.
  const kraken = readFileSync(join(DIST, 'kraken', 'index.html'), 'utf8');
  assert.equal(versionsOf(sheet('kraken').tagline), null);
  assert.equal(text(kraken.match(/<p class="pitch"[^>]*>([\s\S]*?)<\/p>/)[1]), sheet('kraken').tagline);
  assert.doesNotMatch(kraken.match(/<p class="pitch"[^>]*>([\s\S]*?)<\/p>/)[1], /</, 'the text alone, no element of a version');
  assert.ok(!kraken.includes('data-lang-group="') && !kraken.includes('data-lang-choice="'), 'no group, no button');
});

test('2. the home page holds Basilisk\'s tile tagline in both languages, French shown without JavaScript, and the button', { skip: built }, () => {
  const home = readFileSync(join(DIST, 'index.html'), 'utf8');
  const tile = home.match(/<a class="tile"[^>]*href="\/basilisk\/"[^>]*>([\s\S]*?)<\/a>/)[1];
  assert.deepEqual(groupLangs(tile), [['en', 'fr']]);
  assert.deepEqual(versionsIn(tile).map((v) => [v.lang, v.off, text(v.html)]), [
    ['en', true, sheet('basilisk').tagline.en],
    ['fr', false, sheet('basilisk').tagline.fr],
  ]);
  assert.ok(/data-lang-choice="en"/.test(home) && /data-lang-choice="fr"/.test(home), 'the button');
});
