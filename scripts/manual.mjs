// The tabs Setup and Usage of the manual of zurp-o-matic (9_Assets/manual/setup.*.md, usage.*.md),
// written from the documents the engine ships (zurp-o-matic/INSTALL*.md, USAGE*.md). The text has one
// source, the engine's document; the tab is a copy because the engine reads a manual in its folder
// only, and follows no symbolic link there.
//
// A tab is the text of its document, where only these differ:
//   - the title, the lines of its header and the line that leads to the other language are replaced
//     by a front matter: the site gives a tab its title and its languages;
//   - a relative link leads to the tab written from its target, when there is one, else to the page of
//     its target on GitHub; one whose target is not in the repository stops the command.
//
// The suite of the repository (test/manual-copy.test.mjs) fails on a tab that is not what this command
// writes: a document changed without it, or a tab edited by hand.
//
// Usage, from anywhere:
//   node scripts/manual.mjs            check: exit 0 when each tab is the copy of its document,
//                                      exit 1 with each one that is not, and the command to run
//   node scripts/manual.mjs --write    write the tabs
//   --root <repository>                on another repository than the one holding this script

import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The command that writes the tabs, as a message gives it. */
export const WRITE_COMMAND = 'node scripts/manual.mjs --write';

/** Each tab written, and the document it is the copy of, relative to the root. */
export const TABS = new Map([
  ['9_Assets/manual/setup.en.md', 'zurp-o-matic/INSTALL.md'],
  ['9_Assets/manual/setup.fr.md', 'zurp-o-matic/INSTALL.fr.md'],
  ['9_Assets/manual/usage.en.md', 'zurp-o-matic/USAGE.md'],
  ['9_Assets/manual/usage.fr.md', 'zurp-o-matic/USAGE.fr.md'],
]);
const TAB_OF = new Map([...TABS].map(([tab, source]) => [source, tab]));

/** Where GitHub shows the repository. */
const REPO_URL = 'https://github.com/zUrp-Embedded/zUrp-O-matic';

/** A document: its title, the lines of its header, the line of its languages, then its text. */
const DOCUMENT = /^# .+\n\n((?:\*\*[^*\n]+\*\* ?: .+\n)+)\n.*\]\([^)\s]+\.md\).*\n\n([\s\S]+)$/;
/** The lines of a header a tab keeps, in English and in French, and their key in its front matter. */
const KEPT = { Date: 'date', 'Last revision': 'last-revision', 'Dernière révision': 'last-revision', Status: 'status', Statut: 'status' };

/** The address, in the tab of `source`, of its link `href`. */
function addressOf(href, source, root) {
  if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(href)) return href;
  const [, path, fragment] = href.match(/^([^#]*)(.*)$/);
  const target = posix.join(posix.dirname(source), path).replace(/\/$/, '');
  if (target.startsWith('..') || !existsSync(join(root, target))) throw new Error(`${source}: the link ${href} leads to ${target}, not in the repository`);
  if (TAB_OF.has(target)) return posix.basename(TAB_OF.get(target)) + fragment;
  return `${REPO_URL}/${statSync(join(root, target)).isDirectory() ? 'tree' : 'blob'}/main/${target}${fragment}`;
}

/**
 * The text of the tab written from the document `source` of the repository `root`.
 * @param {string} source
 * @param {string} root
 * @returns {string}
 */
export function tabOf(source, root) {
  const document = readFileSync(join(root, source), 'utf8').match(DOCUMENT);
  if (!document) throw new Error(`${source}: not a title, the lines of a header, a line that leads to the other language, then a text`);
  const [, header, body] = document;
  const kept = [...header.matchAll(/^\*\*(.+?)\*\* ?: (.+)$/gm)].filter(([, label]) => Object.hasOwn(KEPT, label)).map(([, label, value]) => `${KEPT[label]}: ${value}`);
  // The blocks and the spans of code are matched first, and left as they are.
  const text = body.replace(/(```[\s\S]*?```|`[^`\n]*`)|\]\(([^)\s]+)\)/g, (all, code, href) => (code === undefined ? `](${addressOf(href, source, root)})` : all));
  return ['---', ...kept, `derived-from: ${source}, by ${WRITE_COMMAND} — not edited by hand`, 'referenced-by: 9_Assets/zurp.yml', '---', '', text].join('\n');
}

/**
 * The tabs of the repository `root` that are not the copy of their document, one line each.
 * @param {string} root
 * @returns {string[]}
 */
export function staleTabs(root) {
  return [...TABS]
    .filter(([tab, source]) => !existsSync(join(root, tab)) || readFileSync(join(root, tab), 'utf8') !== tabOf(source, root))
    .map(([tab, source]) => `${tab} is not the copy of ${source}`);
}

/** What to say of the tabs `stale`: each one, then what to do. */
export function staleMessage(stale) {
  return [
    `manual: ${stale.length} tab(s) out of date:`,
    ...stale.map((line) => `  ${line}`),
    `Change the document in zurp-o-matic/, never the tab, then run: ${WRITE_COMMAND}`,
  ].join('\n');
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === self) {
  const args = process.argv.slice(2);
  const i = args.indexOf('--root');
  const [given] = i >= 0 ? args.splice(i, 2).slice(1) : [join(dirname(self), '..')];
  const write = args[0] === '--write';
  if (!given || args.length > (write ? 1 : 0)) {
    console.error('usage: node scripts/manual.mjs [--write] [--root <repository>]');
    process.exit(2);
  }
  const root = resolve(given);
  try {
    if (write) {
      // Every tab is made before the first one is written: an error leaves them all as they were.
      const texts = [...TABS].map(([tab, source]) => [tab, tabOf(source, root)]);
      for (const [tab, text] of texts) writeFileSync(join(root, tab), text);
      console.log(`manual: ${texts.length} tabs written from zurp-o-matic/`);
    } else {
      const stale = staleTabs(root);
      if (stale.length) {
        console.error(staleMessage(stale));
        process.exit(1);
      }
      console.log('manual: each tab is the copy of its document');
    }
  } catch (e) {
    console.error(`manual: ${e.message}`);
    process.exit(1);
  }
}
