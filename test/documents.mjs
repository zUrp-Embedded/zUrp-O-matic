// What the tests of the documents shipped with the engine share: the setup guide, its reference
// deployment (setup-doc.test.mjs) and the changelog (changelog.test.mjs). Each is neutral, and is
// written in English and in French with the same tables and the same lists.

import { basename } from 'node:path';
import MarkdownIt from 'markdown-it';

import { CONFIG_FILE } from '../zurp-o-matic/config.mjs';
import { SOURCE_VAR, TOKEN_VAR } from '../zurp-o-matic/catalog/source.mjs';
import { SNAPSHOT_DIR } from '../zurp-o-matic/catalog/loader.mjs';
import { CHECK_WORKFLOW, SIGNAL_EVENT, SIGNAL_SECRET, SIGNAL_WORKFLOW } from '../zurp-o-matic/catalog/member-kit.mjs';
import { ENGINE_REPO, EXAMPLE_PRODUCTS, OWNER_ORG } from './data/names.mjs';

/**
 * The names of zUrp a document of the engine may write: the engine's, `zurp-o-matic-` — what is read of
 * the name of the files of a release, `zurp-o-matic-<tag>.zip` —, and those its code defines.
 */
export const ENGINE_NAMES = ['zurp-o-matic', 'zurp-o-matic-', CONFIG_FILE, SOURCE_VAR, TOKEN_VAR, SIGNAL_SECRET, SIGNAL_EVENT, SNAPSHOT_DIR, basename(SIGNAL_WORKFLOW), basename(CHECK_WORKFLOW)];

/**
 * What neutralityProblems refuses, each a line to add to a neutral text and the finding it must give:
 * every guard that calls it tries them on the text it reads.
 */
export const REFUSED = [
  ['The zUrp way.', 'zUrp: zUrp'],
  ['See the site zurp-acme.', 'zUrp: zurp-acme'],
  ['See https://github.com/zUrp-Acme.', 'zUrp: zUrp-Acme'],
  ['The secret ZURP_OTHER_TOKEN.', 'zUrp: ZURP_OTHER_TOKEN'],
  ['The file zurp-o-matic-site.zip.', 'zUrp: zurp-o-matic-site.zip'],
  ['The Embedded way.', 'Embedded'],
  // Beside the address of the repository of the engine, which passes: another one, its name without the address.
  [`See ${ENGINE_REPO}-site.`, `the organisation ${OWNER_ORG}`],
  [`See https://github.com/${OWNER_ORG}/other.`, `the organisation ${OWNER_ORG}`],
  [`See ${ENGINE_REPO.replace('https://github.com/', '')}.`, `the organisation ${OWNER_ORG}`],
  [`See https://github.com/${OWNER_ORG}.`, `the organisation ${OWNER_ORG}`],
  ['A cyclops.', 'the product cyclops'],
];

/** `text` without the address of the repository of the engine (ENGINE_REPO), alone or at the start of a longer path. */
export const withoutEngineRepo = (text) => text.replace(new RegExp(`${ENGINE_REPO.replaceAll('.', '\\.')}(?![\\w-]|\\.\\w)`, 'g'), '');

/** Each name of an organisation or a product in `document`, and each zUrp not in ENGINE_NAMES, one line each; the address of the repository of the engine, and it alone, passes. */
export function neutralityProblems(document) {
  const text = withoutEngineRepo(document);
  const found = [];
  for (const [token] of text.matchAll(/[A-Za-z0-9_.-]*zurp[A-Za-z0-9_.-]*/gi)) {
    const name = token.replace(/\.+$/, '');
    if (!ENGINE_NAMES.includes(name)) found.push(`zUrp: ${name}`);
  }
  if (/\bEmbedded\b/.test(text)) found.push('Embedded');
  if (text.toLowerCase().includes(OWNER_ORG.toLowerCase())) found.push(`the organisation ${OWNER_ORG}`);
  for (const p of EXAMPLE_PRODUCTS) if (new RegExp(`\\b${p}\\b`, 'i').test(text)) found.push(`the product ${p}`);
  return found;
}

/**
 * The tables and the lists of `guide`, in their order, one line each: the section it is in (its
 * number, or its rank among the headings for a title without one), its kind, and how many columns and
 * rows (the head left out) or how many items it has. A list in an item of another is a line of its own.
 */
export function tablesAndLists(guide) {
  const tokens = new MarkdownIt().parse(guide, {});
  const found = [];
  let rank = 0;
  let where = '';
  tokens.forEach((token, i) => {
    /** The tokens of type `type` inside this one, `depth` levels under it. */
    const inside = (type, depth) => {
      const end = tokens.findIndex((t, j) => j > i && t.type === token.type.replace('_open', '_close') && t.level === token.level);
      return tokens.slice(i, end).filter((t) => t.type === type && t.level === token.level + depth).length;
    };
    if (token.type === 'heading_open') {
      rank++;
      const number = tokens[i + 1].content.match(/^(\d+(?:\.\d+)*)\.? /)?.[1];
      where = number ? `§ ${number}` : `heading ${rank}`;
    } else if (token.type === 'table_open') found.push(`${where}: a table of ${inside('th_open', 3)} columns, ${inside('tr_open', 2) - 1} rows`);
    else if (token.type === 'ordered_list_open') found.push(`${where}: a numbered list of ${inside('list_item_open', 1)} steps`);
    else if (token.type === 'bullet_list_open') found.push(`${where}: a list of ${inside('list_item_open', 1)} items`);
  });
  return found;
}
