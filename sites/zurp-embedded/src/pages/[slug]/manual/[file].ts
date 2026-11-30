// /<slug>/manual/<id>.webp: an image of a product's manual, re-encoded by the site, under a name that
// changes with its content.
//
// An image a file of the manual the site shows shows (9_Assets/…, src/lib/manual.mjs: manualImages),
// as the engine delivered it — its original bytes, kept in .zurp-catalog/manual/<file>
// (zurp-o-matic/catalog/loader.mjs, manualFile) — decoded and re-encoded as WebP under the 600 KB
// ceiling of scripts/check-dist.mjs (encodeManualImage: an original is never served as is). The name
// is the start of the SHA-256 of the original (Pages caches 10 minutes). No page of the site shows
// the manual (the « Bureau of Measures » template): the site serves its images at this route.
//
// NO ORIGINAL IN dist/. The engine's collection gives each image of a manual to Astro as an image
// import (`image` of each image, zurp-o-matic/catalog/schema.mjs), and Astro copies the original of
// an imported image into dist/_astro/ unless it goes through its own pipeline (getImage) and nothing
// else reads it. So every image the engine delivered — served here or not (an image only a file the
// site does not show shows) — is also given to Astro's pipeline (its WebP variant, the first encoding
// of encodeManualImage): the original is then dropped from dist/, and scripts/check-dist.mjs fails on
// one left (scripts/lib/check-manual.mjs, manualOriginalProblems).
import type { APIRoute, ImageMetadata } from 'astro';
import { getImage } from 'astro:assets';
import { readFileSync } from 'node:fs';
import { getCatalog } from '../../../data/catalog';
import { manualFile } from '../../../../zurp-o-matic/catalog/loader.mjs';
import { MANUAL_IMAGE_WIDTH, encodeManualImage, manualImages } from '../../../lib/manual.mjs';

type Imported = { image: ImageMetadata; width: number };

export async function getStaticPaths() {
  return (await getCatalog()).flatMap((p) =>
    manualImages(p).map((image) => ({
      params: { slug: p.slug, file: image.name },
      props: { file: image.file, where: `${p.slug}: ${image.source}`, imported: (p.manual?.images ?? []) as Imported[] },
    })),
  );
}

export const GET: APIRoute<{ file: string; where: string; imported: Imported[] }> = async ({ props }) => {
  // Every image of the product's manual through Astro's pipeline (above): its original out of dist/.
  // Astro records a variant when its URL is read (`src`), not when it is asked for.
  for (const { image, width } of props.imported) void (await getImage({ src: image, format: 'webp', quality: 80, width: Math.min(MANUAL_IMAGE_WIDTH, width) })).src;
  return new Response(await encodeManualImage(readFileSync(manualFile(process.cwd(), props.file)), props.where), { headers: { 'Content-Type': 'image/webp' } });
};
