// The site's full catalog: the products read from their repositories, in display order.
//
// A PRODUCT IS THE ENGINE'S SCHEMA. Its type is the type of an entry of the collection
// `repoProducts`, whose schema is the engine's schema of a product (src/content.config.ts,
// zurp-o-matic/catalog/schema.mjs): the engine's base (name, section, status, poster, slug, repo,
// release, software licence, artifacts of its release, files of its root, manual) and the
// organisation's own fields (`sheetFields` of zurp-o-matic.yml) — the three data of the « Bureau of
// Measures » as the sheet writes them (opaque).
//
// WHAT THE SITE READS IN IT. The engine knows no format: the site's interpretation
// (src/lib/interpretation.mjs, the module zurp-o-matic.yml names, `withInterpretation`) adds
// to each product what zUrp Embedded makes of it — its three data judged (`measurements`,
// `fileStatus`, `installCommand`: src/lib/sheet-data.mjs, each left out alone when it is wrong, and
// checked against the schema the pages read them with, sheetDataSchema), `install` (the ESP Web
// Tools manifest, the .hex / .img.xz links, the web bench: src/lib/install.mjs) and
// `hardwareLicense` — the same function the engine called while reading, on the same product, the
// bytes read beside the snapshot.
//
// Every page and endpoint that lists products reads `getCatalog()`: src/pages/index.astro,
// src/pages/[slug]/index.astro and the routes of its files (firmware/, bench/, manual/), the brand
// files (src/pages/brand/…). The scripts that run after the build assemble the same catalog from the
// same snapshot (zurp-o-matic/catalog/built.mjs), with the same function
// (zurp-o-matic/catalog/assemble.mjs) and the same order: sections in the configuration's order,
// inside a section the engine's default (the latest release first, then by name) — zUrp Embedded's
// interpretation declares no order of its own. The catalog report (what was found, skipped, left
// out) is written once, at the end of the build (astro.config.mjs, zurp-o-matic/catalog/report.mjs).
import { getCollection, type CollectionEntry } from 'astro:content';
import { readFileSync } from 'node:fs';
import { assembleCatalog } from '../../zurp-o-matic/catalog/assemble.mjs';
import { loadInterpretation } from '../../zurp-o-matic/catalog/interpretation.mjs';
import { artifactFile } from '../../zurp-o-matic/catalog/loader.mjs';
import { readConfig } from '../../zurp-o-matic/config.mjs';
import { catalogContent } from '../lib/content.mjs';
import { withInterpretation } from '../lib/interpretation.mjs';

export type ProductStatus = 'wip' | 'future' | 'released';

/** A file the site copies from a release, as is (src/lib/install.mjs). */
export interface InstallFile {
  /** Its name, as attached to the release. */
  name: string;
  size: number;
  /** SHA-256 of its bytes. */
  sha256: string;
}

/**
 * A product's ESP Web Tools publication: its release's manifest.json, copied as is with the files
 * it names under <slug>/firmware/<id>/ (src/lib/install.mjs).
 */
export interface EspInstall {
  /** Changes as soon as the manifest or one of its files does: the folder's name. */
  id: string;
  /** The manifest's `name` and `version`, as ESP Web Tools shows them. */
  name: string;
  version: string;
  /** Its builds, in its order: ESP Web Tools picks one by chip family and serial type. */
  builds: Array<{ chipFamily: string; serialType: string | null }>;
  manifest: InstallFile;
  /** The files it names, each once. */
  files: InstallFile[];
}

/** A file linked where GitHub serves it, never copied: an STM32 `.hex`, an RPi `.img.xz`. */
export interface InstallDownload {
  kind: 'hex' | 'img';
  name: string;
  size: number;
  /** GitHub's `browser_download_url` of the asset. */
  url: string | null;
}

/**
 * What a product publishes to install: the latest release carrying an installable file
 * (manifest.json, *.hex, *.img.xz), its ESP Web Tools manifest, its downloads and its web bench.
 */
export interface Install {
  /** Tag of ITS release: may be older than the product's `release`. */
  tag: string;
  publishedAt: string;
  /** null: no manifest.json in that release, or one that was rejected (the catalog report says why). */
  esp: EspInstall | null;
  downloads: InstallDownload[];
  /**
   * The web bench of that same release: its `*_bench.html`, copied as is under <slug>/bench/<id>/
   * (src/lib/install.mjs); null: none, or more than one (the catalog report says so).
   */
  bench: (InstallFile & { id: string }) | null;
}

/** The conditions a set of measurements was measured in (src/lib/sheet-data.mjs). */
export interface MeasurementConditions {
  machine: string;
  /** The number of runs, ≥ 1. */
  runs: number;
  /** The statistic kept over the runs (« median »). */
  statistic: string;
  /** YYYY-MM-DD. */
  date: string;
  /** The commit measured, as the sheet writes it (7 to 40 hexadecimal digits). */
  commit: string;
}

/**
 * The comparison of a measurement to a reference project: the two values the sheet declares, and the
 * gap the catalog DEDUCES from them — never declared, so it never contradicts them.
 */
export interface MeasurementComparison {
  /** The reference project. */
  name: string;
  /** Its value, in the unit of the measurement. */
  value: number;
  /** Which way wins. */
  better: 'lower' | 'higher';
  /** Deduced: the larger value over the smaller, ≥ 1 (unrounded). */
  factor: number;
  /** Deduced: the side that wins; `tie` when the two values are equal (factor 1). */
  winner: 'product' | 'reference' | 'tie';
}

/** One measurement of a product (a row of « Measurements »). */
export interface Measurement {
  /** What is measured. */
  quantity: string;
  value: number;
  unit: string;
  /**
   * Its protocol: `ref` as the sheet writes it (a path in the product's repository or an https://
   * URL), `url` the link it becomes (the file on GitHub, or the URL). The site never reads it.
   */
  protocol: { ref: string; url: string };
  /** null: no comparison — the normal case of a library without an upstream. */
  comparison: MeasurementComparison | null;
}

/** The state of one entry of a product's file (« File status »). */
export type FileState = 'done' | 'in-progress' | 'not-started' | 'out-of-scope';

/**
 * A product of the catalog, as the pages read them: an entry of the collection (its poster an image
 * import, the three data as written left behind), and what the site's interpretation reads in it.
 */
export type CatalogProduct = Omit<CollectionEntry<'repoProducts'>['data'], 'measurements' | 'fileStatus' | 'installCommand'> & {
  /** What it publishes to install; null: nothing. Served at its routes, never shown on its page. */
  install: Install | null;
  /** Hardware licence of its repository: the first non-empty line of its LICENSE-HARDWARE; null: none. */
  hardwareLicense: { title: string } | null;
  /**
   * Its measurements and their conditions, from its sheet; null: none declared, or none valid.
   * `illustrative`: the sheet declares them test data, not measurements (false when it does not say).
   */
  measurements: { illustrative: boolean; conditions: MeasurementConditions; results: Measurement[] } | null;
  /** The state of its file, entry by entry, from its sheet; null: none declared, or none valid. */
  fileStatus: Array<{ state: FileState; text: string }> | null;
  /** Its install command, from its sheet (not what a release installs: that is `install`); null: none. */
  installCommand: string | null;
};

/** The bytes of a downloaded artifact, beside the snapshot (the build's working directory is the site's root). */
const artifactBytes = (sha256: string) => readFileSync(artifactFile(process.cwd(), sha256));

let catalog: Promise<CatalogProduct[]> | undefined;

export function getCatalog(): Promise<CatalogProduct[]> {
  catalog ??= (async () => {
    const { sections } = catalogContent();
    // The configuration of the site's root: the working directory, as in src/content.config.ts.
    const interpretation = await loadInterpretation(readConfig(process.cwd()));
    const products = (await getCollection('repoProducts')).map((entry) => entry.data);
    return assembleCatalog({ products, sections, order: interpretation?.compareInSection }).map((product) => withInterpretation(product, artifactBytes) as CatalogProduct);
  })();
  return catalog;
}
