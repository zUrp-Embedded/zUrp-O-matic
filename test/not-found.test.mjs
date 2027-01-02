// The page 404 the engine gives a site that has none (zurp-o-matic/not-found.mjs). The step of the
// reference deployment (zurp-o-matic/setup/deploy.yml), played on a site of the occasion, puts it in
// the folder the workflow publishes (test 1), and leaves the page of a site that has one (test 2). It
// shows the name of the organisation the organisation README has for title, as it is written, and links
// to the home page from any address (test 3); it holds its texts in each language, and shows the
// reader's by the rule of every page (test 4); it loads no file (test 5); a name too long for the screen is
// cut, and its link has a text in each language (test 6).
//
// The mechanism of the languages is the engine's, tested with it (zurp-o-matic/test/languages.test.mjs).
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import yaml from 'js-yaml';

import { CONFIG_FILE, parseConfig, readConfig } from '../zurp-o-matic/config.mjs';
import { LANG_STORAGE_KEY, LANG_STYLE } from '../zurp-o-matic/lang/page.mjs';
import { NOT_FOUND_FILE, main, notFoundPage } from '../zurp-o-matic/not-found.mjs';
import { acmeRoot, built, kitOf } from '../zurp-o-matic/test/support.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENGINE = join(ROOT, 'zurp-o-matic');
/** The configuration of the engine's data set, its built site where the reference publishes it from. */
const RAW = yaml.load(readFileSync(join(ENGINE, 'test', 'data', CONFIG_FILE), 'utf8'));
RAW.files = { ...RAW.files, dist: 'dist' };

const BUILD = yaml.load(readFileSync(join(ENGINE, 'setup', 'deploy.yml'), 'utf8')).jobs.build.steps;
/** The folder the reference publishes, and its step that gives the page, which comes before. */
const UPLOAD = BUILD.findIndex((s) => s.uses?.startsWith('actions/upload-pages-artifact@'));
const PUBLISHED = BUILD[UPLOAD].with.path;
const STEP = BUILD.slice(0, UPLOAD).find((s) => s.run?.includes('not-found.mjs'));

/**
 * The folder the reference publishes of a site built with the files `dist`, its step played at the root
 * of the site as the workflow does: `check({ published, out })`, `out` what the step said.
 */
function publish(dist, check) {
  const site = mkdtempSync(join(tmpdir(), 'not-found-'));
  try {
    cpSync(ENGINE, join(site, 'zurp-o-matic'), { recursive: true });
    symlinkSync(join(ROOT, 'node_modules'), join(site, 'node_modules'), 'junction');
    writeFileSync(join(site, CONFIG_FILE), yaml.dump(RAW));
    mkdirSync(join(site, 'dist'));
    for (const [name, text] of Object.entries(dist)) writeFileSync(join(site, 'dist', name), text);
    const { status, stdout, stderr } = spawnSync('bash', ['-e', '-c', STEP.run], { cwd: site, encoding: 'utf8' });
    assert.equal(status, 0, stderr);
    check({ published: join(site, PUBLISHED), out: stdout });
  } finally {
    rmSync(site, { recursive: true, force: true });
  }
}

/** The page of the data set's organisation, its configuration changed by `more`, with the site's texts `texts` when given. */
function pageOf({ texts, ...more } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'not-found-texts-'));
  try {
    const raw = { ...RAW, ...more };
    if (texts !== undefined) {
      writeFileSync(join(root, 'texts.yml'), yaml.dump(texts));
      raw.files = { ...raw.files, readmeKitSiteTexts: 'texts.yml' };
    }
    return notFoundPage(parseConfig(raw, { root }));
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

/** A text of HTML as a browser shows it: its character references read. */
const read = (html) => html.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const nameIn = (html) => read(html.match(/<strong>([^<]*)<\/strong>/)[1]);
const titleIn = (html) => read(html.match(/<title>([^<]*)<\/title>/)[1]);
const linksIn = (html) => [...html.matchAll(/<a href="([^"]*)"/g)].map((m) => read(m[1]));
const scriptIn = (html) => html.match(/<script>([\s\S]*?)<\/script>/)[1];

/** What the script of `html` makes of the page for a reader: the language of the root, and the title. */
function shownTo(html, { stored = null, languages = [] }) {
  const attributes = {};
  const doc = {
    title: titleIn(html),
    readyState: 'complete',
    documentElement: { setAttribute: (name, value) => (attributes[name] = value) },
    head: { appendChild() {} },
    createElement: () => ({}),
    querySelector: () => ({}),
    querySelectorAll: () => [],
    addEventListener() {},
  };
  const localStorage = { getItem: (key) => (key === LANG_STORAGE_KEY ? stored : null) };
  runInNewContext(scriptIn(html), { window: { document: doc, navigator: { languages }, localStorage, addEventListener() {} } });
  return [attributes.lang, doc.title];
}

// 1 -------------------------------------------------------------------------------------------------
test('1. a site built without a 404.html is published with the engine\'s, by the step of the reference deployment, which comes before the upload to Pages; without a built site, the command fails', () => {
  assert.ok(STEP, 'a step of the reference gives the page, before the upload');
  publish({ 'index.html': '<p>home</p>' }, ({ published, out }) => {
    assert.equal(readFileSync(join(published, NOT_FOUND_FILE), 'utf8'), pageOf());
    assert.equal(readFileSync(join(published, 'index.html'), 'utf8'), '<p>home</p>', 'the rest of the site');
    assert.match(out, /^page 404: the site has none, the engine's written/);
  });

  const root = acmeRoot();
  const said = [];
  assert.equal(main(['--root', root], { log: () => {}, error: (line) => said.push(line) }), 1);
  assert.match(said.join(), /no built site at .* run the build first/);
  assert.ok(!existsSync(readConfig(root).files.dist), 'nothing written');
  rmSync(root, { recursive: true, force: true });
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the 404.html of a site that has one is published to the byte, an empty one too', () => {
  for (const own of [Buffer.from('<!doctype html>\r\n<p>The site\'s own, \u00e9\u00e8</p>'), Buffer.from([0xff, 0x00, 0x0a]), Buffer.alloc(0)]) {
    publish({ [NOT_FOUND_FILE]: own }, ({ published, out }) => {
      assert.ok(readFileSync(join(published, NOT_FOUND_FILE)).equals(own), 'its bytes');
      assert.match(out, /^page 404: the site's own/);
    });
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. the page shows the name of the organisation — `name` of the site\'s texts, else `org`, the title of the organisation README — as it is written, in its text and its title; its links lead to the home page by its full address, the path of the site\'s included', async () => {
  for (const [what, options, name] of [
    ['no texts of the site', {}, RAW.org],
    ['texts without a name', { texts: { tagline: 'Tools.' } }, RAW.org],
    ['texts with a blank name', { texts: { name: ' ' } }, RAW.org],
    ['an empty file of texts', { texts: null }, RAW.org],
    ['a name', { texts: { name: 'The Acme Tools' } }, 'The Acme Tools'],
    ['the characters of HTML', { texts: { name: 'R&D <b>"Acme"</b> &amp; </script>' } }, 'R&D <b>"Acme"</b> &amp; </script>'],
  ]) {
    const html = pageOf(options);
    assert.equal(nameIn(html), name, what);
    assert.equal(titleIn(html), `Page not found — ${name}`, what);
    assert.deepEqual(shownTo(html, { languages: ['fr'] }), ['fr', `Page introuvable — ${name}`], what);
  }

  // The title of the organisation README, from the same texts.
  const root = acmeRoot((raw) => (raw.files.readmeKitSiteTexts = 'texts.yml'));
  writeFileSync(join(root, 'texts.yml'), yaml.dump({ name: 'R&D "Acme"' }));
  await built(root);
  const kit = await kitOf(root);
  assert.equal(kit.status, 0, kit.stderr);
  const readme = readFileSync(join(root, '.zurp-catalog', 'readme-kit', 'profile', 'README.md'), 'utf8');
  assert.ok(read(readme).includes(nameIn(pageOf({ texts: { name: 'R&D "Acme"' } }))), readme);
  rmSync(root, { recursive: true, force: true });

  // From any address, of any depth: the link is the same.
  for (const [site, home] of [
    ['https://acme-tools.github.io', 'https://acme-tools.github.io/'],
    ['https://acme.github.io/site', 'https://acme.github.io/site/'],
    ['https://acme.github.io/site/', 'https://acme.github.io/site/'],
  ]) {
    const links = linksIn(pageOf({ site }));
    assert.equal(links.length, 2, 'one in each language');
    for (const link of links) for (const at of ['x', 'x/y/z', 'x/y/z/']) assert.equal(new URL(link, `${home}${at}`).href, home);
  }
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the page is in French and in English, in one file: in the language chosen on the site, else the first of the browser it has, else English; in English without JavaScript', () => {
  const html = pageOf();
  for (const [what, reader, lang] of [
    ['a choice, over the browser', { stored: 'fr', languages: ['en'] }, 'fr'],
    ['the other choice', { stored: 'en', languages: ['fr'] }, 'en'],
    ['the browser', { languages: ['fr-CA', 'en'] }, 'fr'],
    ['a choice the page has not, then the browser', { stored: 'de', languages: ['de', 'fr'] }, 'fr'],
    ['neither', { stored: 'de', languages: ['de'] }, 'en'],
    ['nothing said', {}, 'en'],
  ]) assert.deepEqual(shownTo(html, reader), [lang, `${lang === 'fr' ? 'Page introuvable' : 'Page not found'} — ${RAW.org}`], what);

  // Each version in its language, the direct child of the group; without JavaScript, the style hides the French one.
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<div data-lang-group="en fr">\s*<div lang="en">\s*<h1>Page not found<\/h1>[\s\S]*?<\/div>\s*<div lang="fr" data-lang-off="">\s*<h1>Page introuvable<\/h1>[\s\S]*?<\/div>\s*<\/div>/);
  assert.ok(html.includes(`<style>${LANG_STYLE}</style>`));
});

// 5 -------------------------------------------------------------------------------------------------
test('5. the page loads no file: no address in it but the home page\'s, its icon empty', () => {
  const html = pageOf();
  const addresses = [...html.matchAll(/\b(?:src|srcset|href|action|data|poster)\s*=\s*"([^"]*)"/g)].map((m) => read(m[1]));
  assert.deepEqual([...new Set(addresses)].sort(), ['data:,', `${RAW.site}/`]);
  assert.match(html, /<link rel="icon" href="data:,">/, 'an empty icon: without it, a browser asks for /favicon.ico');
  assert.doesNotMatch(html, /@import|url\(|\bfetch\b|XMLHttpRequest|import\(/);
  assert.doesNotMatch(html, /\{\{|\}\}\}/, 'no marker of the template left');
});

// 6 -------------------------------------------------------------------------------------------------
test('6. a name longer than the screen is cut, not scrolled to: the style of the element that holds it breaks a word anywhere; the link to the home page has a text in each language', () => {
  const name = 'A'.repeat(300);
  const html = pageOf({ texts: { name } });
  const [, held] = html.match(/<main>([\s\S]*)<\/main>/);
  assert.equal(nameIn(held), name, 'the name, whole, in <main>');
  const [, style] = html.match(/^main \{([^}]*)\}$/m);
  assert.match(style, /(?:^|;)\s*overflow-wrap:\s*anywhere\s*;/, `the style of <main>: ${style}`);

  const links = [...held.matchAll(/<div lang="(\w+)"[^>]*>(?:(?!<\/div>)[\s\S])*?<a href="[^"]*">([^<]*)<\/a>/g)].map(([, lang, text]) => [lang, read(text)]);
  assert.deepEqual(links, [['en', 'Go to the home page'], ['fr', "Aller à la page d'accueil"]]);
});
