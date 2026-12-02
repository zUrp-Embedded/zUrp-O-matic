// What a product's install folders must be in dist/ after the build is the guard of the engine's
// install tool (zurp-o-matic/install/check-dist.mjs): the firmware/ and bench/ folders, no stray
// bench. The product page shows no install block (the « Bureau of Measures » page): the site serves
// the files of an install at their routes, and the guard checks them there. textOf and attributesOf,
// the guard's readers of a page, serve scripts/lib/check-page.mjs and scripts/lib/check-a11y.mjs.

export * from '../../zurp-o-matic/install/check-dist.mjs';
