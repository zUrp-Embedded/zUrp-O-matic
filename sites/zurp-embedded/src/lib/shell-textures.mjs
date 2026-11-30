// The textures of the site's matter: the shell's (src/components/v2/SiteHeader.astro, Footer.astro,
// src/layouts/V2Layout.astro) and the blocks' (src/components/v2/Block.astro) — the matter of the
// « Bureau chaleureux » mock-up the human validated on 2026-11-30, six files of the workshop
// (design/matiere/p0/) kept in src/assets/matiere/ byte for byte — never retouched; their sha256 are
// written in test/shell.test.mjs.
//   - brun-rouille: the repeatable tile of the brown surfaces (the headers' and the footer's ground);
//   - papier-creme: the repeatable tile of the page's ground;
//   - papier-carte: the repeatable tile of a block's paper card;
//   - cadre-use: the worn frame, in 9 parts (`border-image`), its centre transparent;
//   - usure-lettres: the pits of the letters of the full header's title, on transparency;
//   - bandeau: the brown band with a wavy lower edge capping a block, in 9 parts (`border-image`).
// And the pieces of the measurement slip (src/components/v2/MeasurementSlip.astro, ticket #29), cut by
// the human in the perforated panel of the workshop (design/matiere/fiche/), kept byte for byte in
// src/assets/matiere/fiche/ — their sha256 are written in test/slip.test.mjs:
//   - fiche-perfo-haut, fiche-perfo-pas, fiche-perfo-bas: the perforated strip on the slip's left
//     edge — its top, one perforation (the panel's period, 112 px), its bottom;
//   - fiche-papier: the slip's sheet (and the shadow sheet behind it); fiche-titre: the orange strip
//     under the slip's title, stretched;
//   - fiche-barre-brune, fiche-barre-orange: the bars of the reference and of the product.
// The pieces are opaque (RGBA, every pixel at 255): served without an alpha channel (src/pages/
// texture/[id].webp.ts drops the alpha of an opaque source), drawn once each, quality 90.
// src/pages/texture/[id].webp.ts serves each one re-encoded as a WebP at `texture/<id>.webp`, at its own
// size (nothing cropped nor scaled), its transparency kept, its PNG read by its path, never imported:
// the brown tile's PNG (615 125 bytes) is over the weight ceiling of scripts/check-dist.mjs, which
// checks every one of them in dist/ (present, the size of its source, with an alpha channel exactly
// when its source has one). The CSS names them by these URLs (scripts/lib/check-shell.mjs,
// SHELL_TEXTURES; scripts/lib/check-block.mjs, BLOCK_TEXTURES).
//
// THE ENCODING OF THE TILES (`tile: true`, ticket #28): a repeatable tile keeps its grain, and its seam
// stays as smooth as the rest of it. A lossy WebP smooths the grain inside the tile and keeps the step
// at its edge: at quality 80 the paper's grain (the mean gap of neighbouring columns) fell from 1.74
// to 0.21 levels and its seam rose to 12 times the grain, a straight line every 627 px. The tiles are
// encoded at quality 100, nearly lossless: seam/grain 1.80/1.32 (columns/rows) for the cream paper
// (its PNG 1.74/1.30), 1.24/1.27 for the rust (1.21/1.25), 1.78/1.32 for the card (1.75/1.29), the
// grain at 99 % of the source's, 106 to 134 KB each (lossless: 390 to 457 KB; quality 95 brings the
// paper's seam to 2.0). scripts/check-dist.mjs measures each tile served (scripts/lib/check-texture.mjs:
// its seam at most twice its grain, its grain at least 70 % of its source's). The frame, the pits and
// the band are drawn once, not repeated edge to edge: quality 90.
//
// No import: scripts/check-dist.mjs reads it.

const PIECE = { quality: 90 };

/**
 * The textures, by id: the file name in src/assets/matiere/ (PNG; in its sub-folder `dir` when it has
 * one) and in dist/texture/ (WebP), and its WebP options.
 */
export const SHELL_TEXTURES = [
  { id: 'brun-rouille', tile: true, webp: { quality: 100 } },
  { id: 'papier-creme', tile: true, webp: { quality: 100 } },
  { id: 'papier-carte', tile: true, webp: { quality: 100 } },
  { id: 'cadre-use', tile: false, webp: { quality: 90, alphaQuality: 100 } },
  { id: 'usure-lettres', tile: false, webp: { quality: 90, alphaQuality: 100 } },
  { id: 'bandeau', tile: false, webp: { quality: 90, alphaQuality: 100 } },
  { id: 'fiche-perfo-haut', dir: 'fiche', tile: false, webp: PIECE },
  { id: 'fiche-perfo-pas', dir: 'fiche', tile: false, webp: PIECE },
  { id: 'fiche-perfo-bas', dir: 'fiche', tile: false, webp: PIECE },
  { id: 'fiche-titre', dir: 'fiche', tile: false, webp: PIECE },
  { id: 'fiche-papier', dir: 'fiche', tile: false, webp: PIECE },
  { id: 'fiche-barre-brune', dir: 'fiche', tile: false, webp: PIECE },
  { id: 'fiche-barre-orange', dir: 'fiche', tile: false, webp: PIECE },
];

/** The source of a texture, relative to the repository. */
export const textureSource = (id) => {
  const dir = SHELL_TEXTURES.find((t) => t.id === id)?.dir;
  return `src/assets/matiere/${dir ? `${dir}/` : ''}${id}.png`;
};

/** The published path of a texture, relative to the site root. */
export const texturePath = (id) => `texture/${id}.webp`;
