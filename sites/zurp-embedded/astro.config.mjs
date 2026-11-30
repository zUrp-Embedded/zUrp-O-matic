import { defineConfig } from 'astro/config';

// The catalog report (ticket #72, src/lib/catalog/report.mjs): at the end of every build, the catalog
// that was built — each product with its origin and « Source » link, each product skipped and release
// ignored with its reason — in the build log and, on GitHub Actions, in the job summary.
const catalogReport = {
  name: 'zurp-catalog-report',
  hooks: {
    'astro:build:done': async () => {
      const { loadBuiltCatalog } = await import('./scripts/lib/catalog.mjs');
      const { catalogReport: report, publishCatalogReport } = await import('./src/lib/catalog/report.mjs');
      publishCatalogReport(report(await loadBuiltCatalog()));
    },
  },
};

export default defineConfig({
  site: 'https://zurp-embedded.github.io',
  integrations: [catalogReport],
  // Astro 7 defaults to 'jsx': JSX whitespace rules, which drop the whitespace around elements at a
  // line break — in running text too: a sentence whose link starts a new line read "…firmware
  // underGPL-3.0" (measured in ticket #43 on the licence sentence of the product pages, removed in
  // ticket #66). `true` is the lossless compression Astro 4 applied by default: the pages render as
  // they did, templates untouched.
  compressHTML: true,
  // Astro's and Vite's caches stay out of node_modules: on the CI's Node chain, node_modules is a link
  // to an immutable entry that a build must not write into (scripts/ci/README.md, § 4.9).
  cacheDir: './.cache/astro/',
  vite: {
    cacheDir: './.cache/vite/',
  },
});
