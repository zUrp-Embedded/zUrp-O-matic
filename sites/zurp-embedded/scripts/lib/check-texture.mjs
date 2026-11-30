// What a repeatable tile of the site's matter must keep once served (src/lib/shell-textures.mjs,
// src/pages/texture/[id].webp.ts): its grain, and a seam no rougher than the rest of the tile.
//
// Pure measures, on decoded pixels: scripts/check-dist.mjs decodes each tile of dist/texture/ and its
// PNG source with sharp and calls them; test/texture.test.mjs tests them. No import: the tests run
// without the site's dependencies.
//
// THE MEASURE (ticket #28, C5), on the luminance of each pixel (Rec. 709 weights on the 8-bit sRGB
// values, in levels of 0 to 255):
//   - the gap between two neighbouring columns is the mean, over the rows, of the absolute difference
//     of their luminances; THE GRAIN, G, is the mean gap of the neighbouring columns inside the tile
//     (x and x + 1, for x from 0 to width − 2);
//   - THE SEAM is the gap of the two columns that meet when the tile repeats: its last and its first.
//     R, in columns, is the seam's gap divided by G; R in rows is the same, rows for columns;
//   - a served tile keeps its matter when R ≤ SEAM_MAX, in columns and in rows, and its G is at least
//     GRAIN_KEPT of its source's.
// A lossy encoding smooths the grain inside the tile and keeps the step at its edge: G falls, R rises
// (papier-creme at WebP quality 80: G 0.22 for 2.0, R 13.2).

/** The highest ratio of the seam's gap to the grain, in columns and in rows. */
export const SEAM_MAX = 2.0;

/** The share of its source's grain a served tile keeps, at least. */
export const GRAIN_KEPT = 0.7;

/**
 * The luminance of each pixel, row by row.
 * @param {{ data: Uint8Array, width: number, height: number, channels: number }} image raw pixels
 * @returns {Float64Array}
 */
export function luminance({ data, width, height, channels }) {
  const out = new Float64Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const p = i * channels;
    out[i] = channels >= 3 ? 0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2] : data[p];
  }
  return out;
}

/**
 * The grain and the seam of a repeatable tile (THE MEASURE, above).
 * @param {{ data: Uint8Array, width: number, height: number, channels: number }} image raw pixels
 * @returns {{ grain: number, columns: { seam: number, inside: number, ratio: number }, rows: { seam: number, inside: number, ratio: number } }}
 */
export function tileMeasure(image) {
  const { width, height } = image;
  const y = luminance(image);
  const at = (x, row) => y[row * width + x];
  // Columns: the gap of x and x + 1 over every row; the seam, the last column and the first.
  let inside = 0;
  let seam = 0;
  for (let row = 0; row < height; row++) {
    for (let x = 0; x < width - 1; x++) inside += Math.abs(at(x + 1, row) - at(x, row));
    seam += Math.abs(at(0, row) - at(width - 1, row));
  }
  const columns = { seam: seam / height, inside: inside / ((width - 1) * height) };
  inside = 0;
  seam = 0;
  for (let x = 0; x < width; x++) {
    for (let row = 0; row < height - 1; row++) inside += Math.abs(at(x, row + 1) - at(x, row));
    seam += Math.abs(at(x, 0) - at(x, height - 1));
  }
  const rows = { seam: seam / width, inside: inside / ((height - 1) * width) };
  columns.ratio = columns.seam / columns.inside;
  rows.ratio = rows.seam / rows.inside;
  return { grain: columns.inside, columns, rows };
}

/** The lightest pixel of an image, by its relative luminance (WCAG 2): its [r, g, b]. */
export function lightestPixel({ data, width, height, channels }) {
  let best = null;
  let most = -1;
  for (let p = 0; p < width * height * channels; p += channels) {
    const rgb = [data[p], data[p + 1], data[p + 2]];
    const l = relativeLuminance(rgb);
    if (l > most) [best, most] = [rgb, l];
  }
  return best;
}

/**
 * The problems of a served tile against its source (THE MEASURE, above).
 * @param {ReturnType<typeof tileMeasure>} served the tile as dist/ serves it, decoded
 * @param {ReturnType<typeof tileMeasure>} source its PNG source
 * @param {string} where the file, for the messages
 * @returns {string[]}
 */
export function tileProblems(served, source, where) {
  const problems = [];
  const f = (n) => n.toFixed(2);
  for (const axis of ['columns', 'rows']) {
    const m = served[axis];
    if (!(m.ratio <= SEAM_MAX)) {
      problems.push(`${where}: its seam in ${axis} is ${f(m.ratio)} times its grain (gap ${f(m.seam)} at the seam, ${f(m.inside)} inside; its source ${f(source[axis].ratio)}), expected at most ${SEAM_MAX}: a straight line shows each time the tile repeats`);
    }
  }
  if (!(served.grain >= GRAIN_KEPT * source.grain)) {
    problems.push(`${where}: its grain is ${f(served.grain)}, ${f((100 * served.grain) / source.grain)} % of its source's ${f(source.grain)}, expected at least ${GRAIN_KEPT * 100} %: the encoding smooths the matter away`);
  }
  return problems;
}

/** The relative luminance of an sRGB colour [r, g, b] (WCAG 2). */
function relativeLuminance([r, g, b]) {
  const lin = (c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
