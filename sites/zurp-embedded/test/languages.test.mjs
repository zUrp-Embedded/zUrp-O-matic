// The languages of zUrp Embedded's pages (ticket #134), in the dist/ the build wrote from the
// simulator: Basilisk writes its tagline and its category in English and in French; its page holds
// both languages of each — the tagline, the class of its cartouche —, in one group of the engine's
// mechanism (zurp-o-matic/lang/page.mjs), English — the site's language, SITE_LANG — shown without
// JavaScript; its head holds the mechanism after the <title>, given the languages of the page; the
// button proposes them; the meta description, which cannot change with the reader, is English. The
// script of the head, played on a page made for the occasion, shows the reader's language. A product
// written once (Kraken) is rendered as before. The three data of the « Bureau of Measures », written
// by language, are judged language by language (src/lib/interpretation.mjs) and hold a version per
// language in the page; a page is checked as the reader of each of its languages sees it
// (scripts/lib/check-languages.mjs).
//
// Run with `npm test` (needs `npm ci`), after the build (`## Test` of CLAUDE.md.safety).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import yaml from 'js-yaml';

import { LANG_STYLE } from '../zurp-o-matic/lang/page.mjs';
import { SITE_LANG, fixedOf, productLangs, versionsOf } from '../src/lib/languages.mjs';
import { sheetDataOf } from '../src/lib/interpretation.mjs';
import { pageInLanguage, pageLanguages, problemsInEachLanguage } from '../scripts/lib/check-languages.mjs';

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

test('1. Basilisk\'s page holds its tagline and the class of its cartouche in English and in French, each in one group, English shown without JavaScript; the head holds the mechanism after the <title> with the page\'s languages, the button proposes them, the meta description is English; a product written once is as before', { skip: built }, () => {
  const basilisk = sheet('basilisk');
  assert.deepEqual([Object.keys(basilisk.tagline), Object.keys(basilisk.category)], [['en', 'fr'], ['en', 'fr']], 'the simulator writes them by language');
  assert.equal(SITE_LANG, 'en');
  const page = readFileSync(join(DIST, 'basilisk', 'index.html'), 'utf8');
  assert.match(page, /<html lang="en"/, '<html lang> without JavaScript: the site\'s language');

  const tagline = page.match(/<p class="tagline"[^>]*>([\s\S]*?)<\/p>/)[1];
  assert.deepEqual(groupLangs(tagline), [['en', 'fr']], 'one group, both languages');
  assert.deepEqual(versionsIn(tagline).map((v) => [v.lang, v.off, text(v.html)]), [
    ['en', false, basilisk.tagline.en],
    ['fr', true, basilisk.tagline.fr],
  ]);
  const category = page.match(/<dd\b[^>]*data-cartouche-value="class"[^>]*>([\s\S]*?)<\/dd>/)[1];
  assert.deepEqual(versionsIn(category).map((v) => [v.lang, v.off, text(v.html)]), [
    ['en', false, 'Adapter'],
    ['fr', true, 'Adaptateur'],
  ]);

  // The head: the <title>, then the style and the script of the mechanism, with the page's languages.
  const head = page.slice(0, page.indexOf('</head>'));
  const title = head.indexOf('<title>');
  const style = head.indexOf(`<style>${LANG_STYLE}</style>`);
  const script = head.indexOf('<script>(function (win, cfg)');
  assert.ok(title >= 0 && style > title && script > style, 'title, style, script');
  const inline = head.slice(script + '<script>'.length, head.indexOf('</script>', script));
  const langs = JSON.parse(inline.slice(inline.lastIndexOf('(window, ') + '(window, '.length, -2)).langs;
  assert.deepEqual(langs, ['en', 'fr']);
  assert.deepEqual(productLangs(basilisk), ['en', 'fr'], 'the languages of the fields the page shows');
  // The button: a choice per language of the page, English pressed without JavaScript.
  const choices = [...page.matchAll(/<button\b[^>]*data-lang-choice="([^"]+)"[^>]*aria-pressed="([^"]+)"[^>]*>\s*([^<]*?)\s*<\/button>/g)].map((m) => [m[1], m[2], m[3]]);
  assert.deepEqual(choices, [['en', 'true', 'EN'], ['fr', 'false', 'FR']]);
  assert.equal(text(page.match(/<meta name="description" content="([^"]*)"/)[1]), basilisk.tagline.en, 'the meta description: English');
  assert.equal(fixedOf(basilisk.tagline), basilisk.tagline.en);
  assert.ok(!page.includes('[object Object]'));

  // The script of the head, played as a browser plays it: the reader's language, else the site's.
  const play = (languages) => {
    const attributes = {};
    const root = { getAttribute: (n) => attributes[n] ?? null, setAttribute: (n, v) => (attributes[n] = String(v)) };
    const doc = { documentElement: root, head: { appendChild: (c) => c }, readyState: 'complete', createElement: () => ({}), querySelector: () => null, querySelectorAll: () => [], addEventListener: () => {} };
    const api = runInNewContext(inline, { window: { document: doc, navigator: { languages }, localStorage: { getItem: () => null, setItem: () => {} } } });
    return [api.lang(), attributes.lang];
  };
  assert.deepEqual(play(['fr-FR', 'en']), ['fr', 'fr']);
  assert.deepEqual(play(['de-DE']), ['en', 'en']);

  // Kraken, written once: no group, its tagline and its class as before, no button.
  const kraken = readFileSync(join(DIST, 'kraken', 'index.html'), 'utf8');
  assert.equal(versionsOf(sheet('kraken').tagline), null);
  assert.equal(page.match(/<p class="tagline"/g).length, 1);
  assert.equal(kraken.match(/<p class="tagline"[^>]*>([\s\S]*?)<\/p>/)[1].trim(), sheet('kraken').tagline.replace(/&/g, '&amp;'));
  assert.ok(!kraken.includes('data-lang-group="') && !kraken.includes('data-lang-choice="'), 'no group, no button');
});

test('2. the home page holds Basilisk\'s tile tagline in both languages, English shown without JavaScript, and the button', { skip: built }, () => {
  const home = readFileSync(join(DIST, 'index.html'), 'utf8');
  const tile = home.match(/<a class="tile"[^>]*href="\/basilisk\/"[^>]*>([\s\S]*?)<\/a>/)[1];
  assert.deepEqual(groupLangs(tile), [['en', 'fr']]);
  assert.deepEqual(versionsIn(tile).map((v) => [v.lang, v.off, text(v.html)]), [
    ['en', false, sheet('basilisk').tagline.en],
    ['fr', true, sheet('basilisk').tagline.fr],
  ]);
  assert.ok(/data-lang-choice="en"/.test(home) && /data-lang-choice="fr"/.test(home), 'the button');
});

test('3. a datum of the « Bureau of Measures » written by language is judged language by language: each that is right published in its table of languages, in the sheet\'s order; one that is wrong left out alone, named with its language — no notice of the others; none left, the datum null; written once, as before', () => {
  const product = (data) => ({ origin: 'repository gizmo', repo: 'https://github.com/zUrp-Embedded/gizmo', ...data });
  const both = sheetDataOf(product({ installCommand: { fr: ' pio pkg install fr ', en: 'pio pkg install en' } }));
  assert.deepEqual([both.data.installCommand, both.problems], [{ fr: 'pio pkg install fr', en: 'pio pkg install en' }, []], 'every language, judged (trimmed), in its order');
  const status = sheetDataOf(product({ fileStatus: { fr: [{ state: 'done', text: 'Fait' }], de: [{ state: 'finished', text: 'Fertig' }] } }));
  assert.deepEqual(status.data.fileStatus, { fr: [{ state: 'done', text: 'Fait' }] }, 'the German entry, of no state, left out: its language too');
  assert.deepEqual(status.problems.map((p) => [p.kind, p.field, p.message]), [
    ['org-left-out', 'fileStatus', 'repository gizmo (9_Assets/zurp.yml): field `fileStatus.de`, entry 1: `state`: "finished" is not one of: done, in-progress, not-started, out-of-scope — not published'],
  ]);
  const none = sheetDataOf(product({ installCommand: { fr: '', en: 12 } }));
  assert.deepEqual([none.data.installCommand, none.problems.map((p) => p.message)], [null, [
    'repository gizmo (9_Assets/zurp.yml): field `installCommand.fr`: must be a non-empty text — not published',
    'repository gizmo (9_Assets/zurp.yml): field `installCommand.en`: must be a non-empty text — not published',
  ]], 'no language left: null');
  assert.ok(!both.problems.concat(status.problems, none.problems).some((p) => p.kind === 'org-notice'), 'no notice of a language');
  const once = sheetDataOf(product({ installCommand: 'pio pkg install' }));
  assert.deepEqual([once.data.installCommand, once.problems], ['pio pkg install', []], 'written once: as before');
});

test('3b. a page read in one language (scripts/lib/check-languages.mjs): each group of the mechanism replaced by its version of that language, else the one shown without JavaScript; the languages of a page, those of its groups', () => {
  const html = '<p>a<span data-lang-group="en fr"><span lang="en">A</span><span lang="fr" data-lang-off>B</span></span>c<div data-lang-group="de en"><div lang="de"><div>D</div></div><div lang="en" data-lang-off><div>E</div></div></div></p>';
  assert.deepEqual(pageLanguages(html), ['en', 'fr', 'de']);
  assert.equal(pageInLanguage(html, 'en'), '<p>aAc<div>E</div></p>');
  assert.equal(pageInLanguage(html, 'fr'), '<p>aBc<div>D</div></p>');
  assert.equal(pageInLanguage(html, 'ja'), '<p>aAc<div>D</div></p>', 'a language no group has: what each shows without JavaScript');
  assert.deepEqual(problemsInEachLanguage(html, (page) => (page.includes('B') ? ['B seen'] : [])), ['B seen (read in fr)']);
  assert.deepEqual(problemsInEachLanguage('<p>x</p>', (page, lang) => [String(lang)]), ['null'], 'a page written once: read once, as it is');
});

test('3c. Basilisk\'s three data by language, in the dist/ the build wrote: the install command, the slip, the measurements and the file status hold a version per language, English shown without JavaScript, each its language\'s words; the conditions\' sentence, its anchor and the sections once', { skip: built }, () => {
  const page = readFileSync(join(DIST, 'basilisk', 'index.html'), 'utf8');
  const command = page.match(/<code\b[^>]*data-command[^>]*>([\s\S]*?)<\/code>/)[1];
  assert.deepEqual(versionsIn(command).map((v) => [v.lang, v.off, text(v.html)]), [
    ['en', false, 'pio pkg install --library "zurp-embedded/basilisk"'],
    ['fr', true, 'pio pkg install -l "zurp-embedded/basilisk"'],
  ]);
  const conditions = page.match(/<p\b[^>]*data-conditions[^>]*>([\s\S]*?)<\/p>/)[1];
  assert.deepEqual(versionsIn(conditions).map((v) => [v.lang, v.off, /médiane/.test(v.html)]), [['en', false, false], ['fr', true, true]]);
  for (const [lang, words] of [['en', 'Focus travel, end to end'], ['fr', 'Course de mise au point, de bout en bout']]) {
    const reader = pageInLanguage(page, lang);
    assert.ok(reader.includes(words), `${lang}: its measurement`);
    assert.equal((reader.match(/\bdata-slip[\s>=]/g) ?? []).length, 1, `${lang}: one slip`);
    assert.equal((reader.match(/\bdata-file-entry\b/g) ?? []).length, 2, `${lang}: its two entries`);
  }
  assert.equal((page.match(/\bid="conditions"/g) ?? []).length, 1, 'one anchor of the conditions');
  assert.ok(!page.includes('[object Object]'));
});

test('4. the README kit of the site, from the catalog the build wrote: the organisation README writes Basilisk\'s tagline in both languages, in the sheet\'s order, never [object Object]; a tagline written once as before', { skip: built }, () => {
  const out = mkdtempSync(join(tmpdir(), 'zurp-kit-'));
  try {
    execFileSync(process.execPath, [join(ROOT, 'zurp-o-matic', 'readme-kit.mjs'), '--root', ROOT, '--out', out], { cwd: ROOT, stdio: 'pipe' });
    const org = readFileSync(join(out, 'profile', 'README.md'), 'utf8');
    const html = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const basilisk = sheet('basilisk');
    assert.ok(org.includes(`${html(basilisk.tagline.en)} / ${html(basilisk.tagline.fr)}`), 'both languages, joined');
    assert.ok(org.includes(html(sheet('kraken').tagline)), 'written once: as before');
    assert.ok(!org.includes('[object Object]'));
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});
