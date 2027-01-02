#!/usr/bin/env node
// The page 404 of a site that has none. GitHub Pages serves the file `404.html` at the root of the
// site published for every address it does not know; without one, the reader gets GitHub's own page,
// which leads nowhere in the site. This command writes the engine's into the built site, unless the
// site has its own: whatever made it (src/pages/404.astro, public/404.html), a `404.html` already
// there is left as it is, never read nor judged. It is the one page of a site the engine writes.
//
// The page (not-found/page.html, its texts in not-found/texts.yml) shows the name of the
// organisation, as the organisation README does for title, says that the page is not found, and links
// to the home page, at the configuration's `site`. Its language is the reader's, by the rule of every
// page (lang/page.mjs): the one chosen elsewhere on the site, else the browser's, else the default of
// its texts, which is also the one shown without JavaScript. It has no button. It loads no file.
//
// Run after the build and the site's own checks of it, before the site is published
// (.github/workflows/deploy.yml):
//   node zurp-o-matic/not-found.mjs [--root <site>]
// `--root`: the site whose zurp-o-matic.yml is read (default: the one holding this engine); its built
// site is the configuration's `files.dist`. Exit 0, saying whether the page is the site's or the
// engine's; exit 1 when there is no built site, or when the page cannot be made (the configuration, or
// the file of the site's texts it names, cannot be read).

import { existsSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readConfig } from './config.mjs';
import { escapeHtml, lineOf } from './kit-render.mjs';
import { langHead, langVersions } from './lang/page.mjs';
import { notInstalled } from './packages.mjs';

const { default: yaml } = await import('js-yaml').catch(notInstalled('js-yaml'));
const { default: Mustache } = await import('mustache').catch(notInstalled('mustache'));

/** The file GitHub Pages serves for an unknown address, at the root of the built site. */
export const NOT_FOUND_FILE = '404.html';

/** A file of the page's folder, as text. */
const own = (name) => readFileSync(new URL(`./not-found/${name}`, import.meta.url), 'utf8');

/** `attrs` as the text of an opening tag holds them, after its name. */
const attributes = (attrs) => Object.entries(attrs).map(([name, value]) => ` ${name}="${escapeHtml(value)}"`).join('');

/** The name of the organisation: the `name` of the site's texts, else `org` — the title of the organisation README (readme-kit.mjs). */
function organisationName(config) {
  const file = config.files.readmeKitSiteTexts;
  const texts = file === null ? null : yaml.load(readFileSync(file, 'utf8'), { filename: file });
  return lineOf(texts?.name) || lineOf(config.org);
}

/**
 * The engine's page 404 for the site of `config`.
 * @param {ReturnType<typeof readConfig>} config
 * @returns {string} the page, in HTML
 */
export function notFoundPage(config) {
  const { default: defaultLang, texts } = yaml.load(own('texts.yml'));
  const name = organisationName(config);
  const titles = Object.fromEntries(Object.entries(texts).map(([lang, { title }]) => [lang, `${title} — ${name}`]));
  const { langs, group, versions } = langVersions(texts, defaultLang);
  const view = {
    defaultLang,
    name,
    title: titles[defaultLang],
    home: `${config.site}/`,
    group: attributes(group),
    versions: versions.map(({ value, attrs }) => ({ value, attrs: attributes(attrs) })),
    ...langHead({ langs, defaultLang, titles }),
  };
  return Mustache.render(own('page.html'), view, {}, { escape: escapeHtml });
}

/**
 * The command: reads its arguments, writes the page when the built site has none, says it. Returns its
 * exit code.
 * @param {string[]} argv the arguments after the script
 * @param {{ log?: (line: string) => void, error?: (line: string) => void }} [io]
 */
export function main(argv, { log = console.log, error = console.error } = {}) {
  const i = argv.indexOf('--root');
  try {
    const config = readConfig(i > -1 && argv[i + 1] ? resolve(argv[i + 1]) : undefined);
    const { dist } = config.files;
    if (!existsSync(dist)) throw new Error(`no built site at ${dist} — run the build first`);
    const file = join(dist, NOT_FOUND_FILE);
    const label = relative(config.root, file);
    if (existsSync(file)) {
      log(`page 404: the site's own (${label}), left as it is`);
      return 0;
    }
    // `wx`: a file that is there is never written over.
    writeFileSync(file, notFoundPage(config), { flag: 'wx' });
    log(`page 404: the site has none, the engine's written (${label})`);
    return 0;
  } catch (e) {
    error(`page 404: ${e.message}`);
    return 1;
  }
}

// The real path: a script reached through a link is this one all the same.
if (process.argv[1] && existsSync(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
