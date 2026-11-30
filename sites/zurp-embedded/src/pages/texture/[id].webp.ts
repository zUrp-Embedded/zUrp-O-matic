// The textures of the matter at `/texture/<id>.webp` (src/lib/shell-textures.mjs): each PNG of
// src/assets/matiere/ re-encoded as a WebP at its own size — not scaled, not cropped, not retouched —,
// with its own options (the repeatable tiles nearly lossless, quality 100: their grain and their
// seam stay their source's), its alpha channel kept when the source has a pixel that is not opaque (the
// frame's centre, the pits' and the band's ground stay transparent) and dropped when every pixel is
// (the slip's pieces: RGBA files, opaque). The PNG is read
// by its path from the repository root (the build's working directory, as content/ and the fonts of
// src/lib/placeholder-posters.mjs are), never imported: an imported image is copied to dist/_astro as
// it is, and the brown tile's PNG is over the weight ceiling of scripts/check-dist.mjs.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { SHELL_TEXTURES, textureSource } from '../../lib/shell-textures.mjs';

export function getStaticPaths() {
  return SHELL_TEXTURES.map(({ id }) => ({ params: { id } }));
}

export const GET: APIRoute = async ({ params }) => {
  const texture = SHELL_TEXTURES.find((t) => t.id === params.id);
  if (!texture) throw new Error(`texture: no texture ${JSON.stringify(params.id)}`);
  const source = await readFile(resolve(process.cwd(), textureSource(texture.id)));
  const { isOpaque } = await sharp(source).stats();
  const image = sharp(source);
  const data = await (isOpaque ? image.removeAlpha() : image).webp(texture.webp).toBuffer();
  return new Response(new Uint8Array(data), { headers: { 'Content-Type': 'image/webp' } });
};
