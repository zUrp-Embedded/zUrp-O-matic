// zUrp Embedded's interpretation of what the engine reads (zurp-o-matic/catalog/interpretation.mjs
// says the interface): the module zurp-o-matic.yml names (`files.interpretation`). The engine
// delivers generic data — the fields of a sheet, opaque ones as written; the artifacts of a
// product's release (`artifacts`); the files of its repository's root the configuration declares
// (`repoFiles`); its manual as written —, and its install tool reads the formats of an install; this
// module says what they mean for this organisation:
//   measurements, fileStatus, installCommand
//                    the three data of the « Bureau of Measures », judged by src/lib/sheet-data.mjs:
//                    a datum that is wrong is left out alone (`org-left-out`), never its product —
//                    an unquoted `.inf` or `.nan` included, which the engine passes on as its text.
//                    A datum the sheet writes by language (a table of languages, ticket #134) is
//                    judged language by language: a language that is wrong is left out alone,
//                    named (`field \`measurements.fr\``), the others published as a table of
//                    languages, each shown to the reader of its language (src/lib/sheet-page.mjs);
//   install          what the product installs: its ESP Web Tools manifest, its .hex and .img.xz
//                    links, its web bench — the engine's install tool (zurp-o-matic/install/install.mjs,
//                    readInstall, through src/lib/install.mjs) —, served at their routes;
//   hardwareLicense  its hardware licence, the first line of LICENSE-HARDWARE
//                    (src/lib/license-stamp.mjs).
// And what the site says of a product's manual (src/lib/manual.mjs, manualProblems): a file whose
// name is no tab of the vocabulary, not published (a notice); an H1 of a file of a tab, against the
// norm of § 7 of the guide (a notice). No file is left out for its language (ticket #134).
//
// The engine calls `interpret` during the read of the catalog, for its problems (they join the
// catalog's one list: the report, the strict mode for what it leaves out) and for the artifacts it
// publishes; the site calls it again on the snapshot's products when it renders (src/data/catalog.ts,
// scripts/check-dist.mjs: `withInterpretation`), the bytes read beside the snapshot. One pure
// function: the two sides see the same thing.
//
// Plain JavaScript importing nothing of Astro but its zod: the engine imports it in a plain Node
// process too (the README kit, zurp-o-matic/readme-kit.mjs, for `readmeKitValues`).

import { z } from 'astro/zod';
import { readConfig } from '../../zurp-o-matic/config.mjs';
import { ESP_CHIP_FAMILIES, ESP_MANIFEST, ESP_WEB_TOOLS_VERSION, readInstall } from './install.mjs';
import { HARDWARE_LICENSE_FILE, hardwareLicenseOf } from './license-stamp.mjs';
import { manualProblems } from './manual.mjs';
import { langEntries } from '../../zurp-o-matic/catalog/languages.mjs';
import { PLACEHOLDER_IDS, PLACEHOLDER_SIZE, placeholderContent } from './placeholder-posters.mjs';
import { SHEET_DATA, readSheetData, sheetDataSchema } from './sheet-data.mjs';

// The site's root is the working directory, as for content/ (src/lib/content.mjs): the build, the
// scripts after it and the tests run there — this module is bundled by the build, its own location
// says nothing of the site's.

/** The sheet of a member, as the configuration names it (`members`): where the three data are written. */
let sheetPath;
const sheetOf = () => (sheetPath ??= readConfig(process.cwd()).members.sheet);

export { SHEET_DATA };

/** The schema the pages read the three data with, once judged (src/lib/sheet-data.mjs). */
const SHEET_DATA_SCHEMA = z.object(sheetDataSchema(z));

/**
 * The three data of a product as the pages read them, and the problems of what was left out of
 * them, each an `org-left-out` of the sheet naming its field. A datum written by language is judged
 * language by language: each language that is wrong is left out alone, its problems naming the field
 * and the language (`field \`fileStatus.fr\``); the others are its table of languages — null when
 * none is left.
 * @param {{ origin: string, repo: string } & Record<string, unknown>} product
 */
export function sheetDataOf(product) {
  const SHEET = sheetOf();
  const where = `${product.origin} (${SHEET})`;
  const data = { measurements: null, fileStatus: null, installCommand: null };
  const problems = [];
  const leftOut = (field) => (message) => ({ kind: 'org-left-out', release: null, file: SHEET, field, message });
  for (const k of SHEET_DATA) {
    if (product[k] === undefined || product[k] === null) continue;
    const entries = langEntries(product[k]);
    if (entries === null) {
      const read = readSheetData({ [k]: product[k] }, { repoUrl: product.repo, where });
      data[k] = read[k];
      problems.push(...read.problems.map(leftOut(k)));
      continue;
    }
    const table = {};
    for (const [lang, value] of entries) {
      const read = readSheetData({ [k]: value }, { repoUrl: product.repo, where });
      if (read[k] !== null) table[lang] = read[k];
      problems.push(...read.problems.map((m) => m.replace(`${where}: field \`${k}\``, `${where}: field \`${k}.${lang}\``)).map(leftOut(k)));
    }
    data[k] = Object.keys(table).length ? table : null;
  }
  return { data, problems };
}

/**
 * The organisation's reading of a product of the snapshot.
 * @param {{ origin: string, repo: string, artifacts: any, repoFiles: Record<string, string | null>, manual?: any } & Record<string, unknown>} product
 * @param {{ bytes: (sha256: string) => Buffer }} io the bytes of a downloaded artifact
 */
export function interpret(product, { bytes }) {
  const { install, problems: installProblems, published } = readInstall(product, { bytes });
  const { data, problems: dataProblems } = sheetDataOf(product);
  return {
    fields: { install, hardwareLicense: hardwareLicenseOf(product.repoFiles?.[HARDWARE_LICENSE_FILE]), ...data },
    problems: [...dataProblems, ...installProblems, ...manualProblems(product)],
    published,
  };
}

/**
 * A product of the built catalog with the fields this organisation reads in it — the three data,
 * judged, in place of what the sheet wrote; `install`, `hardwareLicense` —, its three data checked
 * against the schema the pages read them with (src/lib/sheet-data.mjs, sheetDataSchema): a datum
 * off it fails, naming the product.
 * @template {{ slug: string, origin: string, repo: string, artifacts: any, repoFiles: Record<string, string | null> }} P
 * @param {P} product
 * @param {(sha256: string) => Buffer} bytes the bytes of a downloaded artifact: the file beside the
 *   snapshot (zurp-o-matic/catalog/loader.mjs, artifactFile)
 */
export function withInterpretation(product, bytes) {
  const { fields } = interpret(product, { bytes });
  return { ...product, ...fields, ...pageSheetData(fields, product.slug) };
}

/**
 * The three data of `fields` as the pages read them: parsed by the schema the pages read them with
 * (src/lib/sheet-data.mjs, sheetDataSchema — zod keeps the keys it declares, and only those). Throws,
 * naming the product and every key off the schema, when they do not satisfy it.
 * @param {Record<string, unknown>} fields
 * @param {string} slug
 */
export function pageSheetData(fields, slug) {
  const parsed = SHEET_DATA_SCHEMA.safeParse(Object.fromEntries(SHEET_DATA.map((k) => [k, fields[k]])));
  if (!parsed.success) throw new Error(`catalog: ${slug}: the data of the « Bureau of Measures » do not satisfy the schema of the pages — ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  return parsed.data;
}

/**
 * The values of this organisation's domain the README kit's guide shows (content/readme-kit/guide.md):
 * § 2, the provisional posters (their ids and the titles drawn on them, content/placeholders.yml;
 * their side in px); § 6, the ESP manifest's exact name, the ESP Web Tools version the site loads,
 * its chip families. The URLs are the templates'.
 */
const placeholderTitles = new Map(placeholderContent(process.cwd()).posters.map((p) => [p.id, p.title]));
export const readmeKitValues = Object.freeze({
  placeholders: PLACEHOLDER_IDS.map((id) => ({ id, title: placeholderTitles.get(id) })),
  placeholderSize: PLACEHOLDER_SIZE,
  espManifest: ESP_MANIFEST,
  espWebToolsVersion: ESP_WEB_TOOLS_VERSION,
  espChipFamilies: ESP_CHIP_FAMILIES.map((f) => `\`${f}\``).join(', '),
});
