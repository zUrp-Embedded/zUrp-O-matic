// SOURCE: zurp-astronomics-site — stable-URL brand images for the GitHub READMEs: convention + renderer
// AUTHOR: engineer
// DATE: 2026-10-03
// STATUS: active
// REVISED: 2026-10-20 (ticket #115) — the footer of the product READMEs: the enamel plate
//   (brand/zurp-plate.webp) and the signature (brand/signature.png, src/lib/signature-image.mjs)
//
// WHY. Astro serves optimised images under /_astro/<name>.<hash>.webp: the address changes every
// time the image does. The READMEs of the GitHub organisation and of the product repositories
// link brand images BY URL, so they need addresses that never depend on the content.
//
// THE CONVENTION (what the READMEs link to — keep it stable, a README link is never updated):
//
//   https://zurp-embedded.github.io/brand/posters/<slug>.webp      series 2 poster of one product
//                                                                     600 × 600 px, <slug> = the
//                                                                     product's `slug` in the catalog
//                                                                     (src/data/catalog.ts)
//   https://zurp-embedded.github.io/brand/social/<slug>.jpg        GitHub "Social preview" card of
//                                                                     one product's repository,
//                                                                     1280 × 640 px JPEG (GitHub's
//                                                                     recommended size, < 1 MB)
//
// One more stable URL lives with the site icons, from the same drawing (src/lib/site-icons.ts):
//   https://zurp-embedded.github.io/brand/avatar.png               the GitHub organisation avatar
//                                                                     480 × 480 px PNG
// And one, not an image, with the status badge of the product READMEs (src/lib/status-badge.mjs):
//   https://zurp-embedded.github.io/brand/status/<slug>.json       shields.io endpoint JSON, the
//                                                                     product's status (ticket #53)
// And two, SVG badges drawn by the site, with the licence badges of the product READMEs
// (src/lib/license-badge.mjs, ticket #75):
//   https://zurp-embedded.github.io/brand/badges/<slug>/software.svg   the software licence badge
//   https://zurp-embedded.github.io/brand/badges/<slug>/hardware.svg   the hardware licence badge
//                                                                     (an empty SVG when the
//                                                                     repository declares none)
// And two with the footer block of the product READMEs (content/readme-kit/product-footer.md, ticket #115):
//   https://zurp-embedded.github.io/brand/zurp-plate.webp          the zUrp Embedded plate (the one
//                                                                     heading every page), 800 px wide
//                                                                     WebP (~400 px displayed, 2×), its
//                                                                     proportions and its transparency
//                                                                     kept; also the image of the org
//                                                                     README's header
//   https://zurp-embedded.github.io/brand/signature.png            the signature, drawn from
//                                                                     content/site.yml (`signature`,
//                                                                     `header.subtitle`), 800 px wide
//                                                                     opaque PNG (src/lib/signature-image.mjs)
// And one per provisional poster, the « failed engineering drawings » a product repository copies
// into its 9_Assets/ until it has its own poster (src/lib/placeholder-posters.mjs, its texts
// content/placeholders.yml; content/readme-kit/guide.md, § 2):
//   https://zurp-embedded.github.io/brand/placeholders/<id>.webp   1200 × 1200 px WebP, <id> one of
//                                                                     PLACEHOLDER_IDS (never renamed)
//
// And one for the site itself, not linked by a README: the social card of the home page, and of any
// page passing none (src/layouts/V2Layout.astro's default):
//   https://zurp-embedded.github.io/brand/site-card.jpg            the whole plate on the page's
//                                                                     cream, 1200 × 630 px JPEG (no
//                                                                     transparency in JPEG: the cream
//                                                                     is the ground)
//
// Plate and posters are WebP; the social cards are JPEG (GitHub's upload form takes PNG, JPG or
// GIF). All well under the 614 400-byte ceiling of scripts/check-dist.mjs.
//
// HOW. Static endpoints write them at build time, from the SAME sources as the site, so they
// follow the next poster change on their own (nothing is copied by hand):
//   src/pages/brand/posters/[slug].webp.ts      ← each catalog product's `poster` (src/data/catalog.ts:
//                                                 the product repository's sheet)
//   src/pages/brand/social/[slug].jpg.ts        ← each product's `poster`, `name`, `slogan`
//                                                 (composition: src/lib/social-card.ts)
//   src/pages/brand/zurp-plate.webp.ts          ← src/assets/brand/zurp-embedded-plaque.png
//   src/pages/brand/site-card.jpg.ts            ← src/assets/brand/zurp-embedded-plaque.png
//   src/pages/brand/signature.png.ts            ← content/site.yml (src/lib/signature-image.mjs)
//   src/pages/brand/placeholders/[name].webp.ts ← src/lib/placeholder-posters.mjs + content/placeholders.yml
// The README kit (its templates, content/readme-kit/, rendered by zurp-o-matic/readme-kit.mjs) links the
// README URLs; it mirrors the paths below — change both together, or never (zurp-o-matic/kit-urls.mjs
// fails when a URL the kit cites is not a file of dist/).
// The pixels go through Astro's own configured image service (sharp), the one the pages use.
// scripts/check-dist.mjs fails the build when one of these files is missing from dist/, with the
// slugs of the full catalog built (zurp-o-matic/catalog/built.mjs): a broken README link turns CI red.
// A poster read from a product repository is a local file too (.zurp-catalog/posters/<slug>.<ext>,
// imported by the content layer's image()): it has the same `fsPath`, and the same rule holds.

import { readFile } from 'node:fs/promises';
import type { ImageMetadata } from 'astro';
import { getConfiguredImageService, imageConfig } from 'astro:assets';
import sharp from 'sharp';

/** Published paths, relative to the site root. */
export const brandPosterPath = (slug: string) => `brand/posters/${slug}.webp`;
export const brandSocialPath = (slug: string) => `brand/social/${slug}.jpg`;
export const BRAND_PLATE_PATH = 'brand/zurp-plate.webp';
export const SITE_CARD_PATH = 'brand/site-card.jpg';

/** README sizes: posters ~600 px (a README column). */
export const BRAND_POSTER_WIDTH = 600;
/** The READMEs' plate (the 2172 × 724 plate, 3:1): ~400 px displayed, at double density. */
export const BRAND_PLATE_WIDTH = 800;
/** The site's social card: the usual 1200 × 630 of link unfurlers, the plate 1040 px wide in its middle. */
export const SITE_CARD_SIZE = { width: 1200, height: 630 } as const;
export const SITE_CARD_PLATE_WIDTH = 1040;
/** The ground of the site's card: the page's cream (--cream, src/layouts/V2Layout.astro). */
const CREAM = '#efe6d0';

/** The original file of an imported image (see brandWebp: `fsPath` is the one property to read). */
function sourcePath(image: ImageMetadata): string {
  const fsPath = (image as ImageMetadata & { fsPath?: string }).fsPath;
  if (!fsPath) {
    throw new Error('brand image: no fsPath on the imported image — Astro internals changed?');
  }
  return fsPath;
}

/**
 * Re-encodes an imported image (src/assets/…) as a WebP of the given width, as an endpoint
 * Response. Reads the original file through the import's `fsPath`, which Astro exposes on image
 * imports evaluated server-side (static endpoints are). No fallback: if it is ever missing, the
 * build fails here rather than publishing a wrong or empty file.
 *
 * ⚠ Touch nothing else on `image` (not even `image.src`): on a static build, reading a property of
 * an image import marks the ORIGINAL file as used, and Astro then copies it to dist/_astro as is
 * (the plate's source is ~3.7 MB, far over the weight ceiling). `fsPath` is the one property
 * that does not.
 */
export async function brandWebp(image: ImageMetadata, width: number, quality: number): Promise<Response> {
  const fsPath = sourcePath(image);
  const service = await getConfiguredImageService();
  if (!('transform' in service) || typeof service.transform !== 'function') {
    throw new Error('brand image: the configured image service cannot transform local images');
  }
  const source = await readFile(fsPath);
  const { data } = await service.transform(
    new Uint8Array(source),
    { src: fsPath, width, format: 'webp', quality },
    imageConfig,
  );
  return new Response(data, { headers: { 'Content-Type': 'image/webp' } });
}

/**
 * The site's social card: `image` (the plate) whole, scaled to SITE_CARD_PLATE_WIDTH, its proportions
 * kept, centred on the page's cream, as a JPEG Response. JPEG has no transparency: the plate's shape
 * lies on the cream, which is the ground the human chose for this card.
 */
export async function siteCardJpeg(image: ImageMetadata): Promise<Response> {
  const plate = await sharp(await readFile(sourcePath(image))).resize({ width: SITE_CARD_PLATE_WIDTH }).png().toBuffer();
  const { height = 0 } = await sharp(plate).metadata();
  const data = await sharp({ create: { ...SITE_CARD_SIZE, channels: 3, background: CREAM } })
    .composite([
      {
        input: plate,
        left: Math.round((SITE_CARD_SIZE.width - SITE_CARD_PLATE_WIDTH) / 2),
        top: Math.round((SITE_CARD_SIZE.height - height) / 2),
      },
    ])
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/jpeg' } });
}
