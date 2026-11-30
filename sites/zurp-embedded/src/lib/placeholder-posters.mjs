// The provisional posters: « failed engineering drawings », original drawings of a technical object
// designed wrong and presented as a serious plan, served at stable URLs for the product repositories
// that do not have their own poster yet:
//
//   https://zurp-embedded.github.io/brand/placeholders/<id>.webp     one per drawing below (DRAWINGS)
//
// A product sheet requires a poster (`poster:`, the engine's zurp-o-matic/catalog/schema.mjs) and the
// README kit shows it at the head of each product README (the file `poster:` names in 9_Assets/). Until the human decides the style of the
// posters, a repository downloads one of these, puts it in its 9_Assets/ and names it in `poster:`
// (content/readme-kit/guide.md, § 2). ⚠ A README and a repository may link these URLs: once
// published, an id is never renamed (the rule of every stable URL of src/lib/brand-images.ts).
//
// WHAT IS WHERE. The drawings are this code; every word written on them comes from
// content/placeholders.yml (the slogan, the title block, the notes, the stamp, and each drawing's
// dimensions and callouts by key). A drawing reads its texts with `s.dim(key)`: a key missing from
// the content fails the build, and so does a key of the content no drawing places (a stale text).
//
// THE SHEET (1200 × 1200 px, a WebP well under the 614 400-byte ceiling of scripts/check-dist.mjs):
// the frame with its zone markers, a strip (the office, the banner), the drawing on a faint grid,
// the slogan on an orange band, the notes and the title block (title, drawn by, checked by, scale,
// date, drawing number, sheet), and the « APPROVED » stamp, tilted in the image itself (never by CSS:
// scripts/lib/check-style.mjs keeps the site's styles straight).
//
// COLOURS. Only the tokens of :root in src/layouts/V2Layout.astro (C below): the paper cream, paper
// and manila, the lines browns, the accent (what is wrong, the flow) orange, the stamp vermilion.
//
// TEXT. Set by sharp (Pango) from two font files vendored in src/assets/fonts/ — Black Ops One (the
// engine's display face: the slogan, the title, the stamp) and DejaVu Sans Mono (Bitstream Vera
// licence, next to it: everything else) — and baked into pixels: the build machine's fonts and the
// network play no part. Drawn deterministically: the same content gives the same bytes.
//
// Plain JavaScript, so that the site (src/pages/brand/placeholders/[name].webp.ts), scripts/check-dist.mjs,
// the site's interpretation (src/lib/interpretation.mjs: the guide's `placeholders`) and the tests
// share it.

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { readYaml } from './content.mjs';

/** The folder of the published files, relative to the site root. */
export const PLACEHOLDER_DIR = 'brand/placeholders';
/** Published path of one poster, relative to the site root. */
export const placeholderPath = (id) => `${PLACEHOLDER_DIR}/${id}.webp`;
/** px, the side of the square. */
export const PLACEHOLDER_SIZE = 1200;
const WEBP_QUALITY = 90;

// The build and the tests run from the repository root (`npm run …`); the bundled endpoint does not
// live next to its source: resolve from the working directory, as src/lib/social-card.ts does.
const DISPLAY = { family: 'Black Ops One', file: 'src/assets/fonts/BlackOpsOne-Regular.ttf' };
const MONO = { family: 'DejaVu Sans Mono', file: 'src/assets/fonts/DejaVuSansMono.ttf' };

// Palette: the values of :root in src/layouts/V2Layout.astro, and nothing else.
const C = {
  cream: '#efe6d0',
  ink: '#2b1a0e',
  brown: '#4a2e1b',
  brownLight: '#7a4a26',
  orange: '#e8641b',
  mustard: '#d29a2c',
  manila: '#e3c98f',
  paper: '#f4ecd8',
  row: '#e9ddc0',
  inkSoft: '#6b5236',
  vermilion: '#a33d0a',
};

// --- The sheet's layout (px) ----------------------------------------------------------------------
const S = PLACEHOLDER_SIZE;
const OUT = 20; // the outer border
const IN = 44; // the inner border; the zone markers sit between the two
const END = S - IN; // 1156
const STRIP_B = 92; // bottom of the top strip
const BAND_T = 800; // the slogan band
const BAND_B = 868;
const SPLIT = 560; // notes | title block
const COL = 858; // the two columns of the title block
const ROWS = [BAND_B, 960, 1025, 1090, END];
const ZONES = 6;
const STAMP_ANGLE = -12; // degrees, counter-clockwise
const STAMP_AT = [918, 680]; // its centre, over the drawing's lower right corner

/** The texts of the title block, in the order of its cells after the title. */
const CELLS = ['drawnBy', 'checkedBy', 'scale', 'date', 'drawing', 'sheet'];
const LABELS = ['title', ...CELLS, 'notes'];

// --- Drawing helpers: SVG strings -----------------------------------------------------------------
const f = (n) => Math.round(n * 10) / 10;
const OBJ = `stroke="${C.brown}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
const THIN = `stroke="${C.brownLight}" stroke-width="2"`;
const HIDDEN = `stroke="${C.brown}" stroke-width="3" stroke-dasharray="16 10"`;
const CENTRE = `stroke="${C.brownLight}" stroke-width="2" stroke-dasharray="30 8 6 8"`;

const seg = (x1, y1, x2, y2, style = OBJ) => `<line x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}" ${style}/>`;
const poly = (points, style) => `<polyline points="${points.map(f).join(' ')}" fill="none" ${style}/>`;
const polygon = (points, fill, style = OBJ) => `<polygon points="${points.map(f).join(' ')}" fill="${fill}" ${style}/>`;
const circle = (cx, cy, r, fill, style = OBJ) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" ${style}/>`;
const rect = (x, y, w, h, fill, style = OBJ) => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${fill}" ${style}/>`;
const path = (d, fill, style = OBJ) => `<path d="${d}" fill="${fill}" ${style}/>`;
const polar = (cx, cy, r, deg) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];

/** An arrowhead whose tip is at (x, y), pointing along `ang` (radians, SVG axes: y down). */
function arrowhead(x, y, ang, color = C.brownLight, len = 18, half = 6) {
  const bx = x - Math.cos(ang) * len;
  const by = y - Math.sin(ang) * len;
  const px = -Math.sin(ang) * half;
  const py = Math.cos(ang) * half;
  return `<polygon points="${f(x)},${f(y)} ${f(bx + px)},${f(by + py)} ${f(bx - px)},${f(by - py)}" fill="${color}"/>`;
}

/** A centre mark: two dash-dot lines through (cx, cy). */
const centreMark = (cx, cy, half) => seg(cx - half, cy, cx + half, cy, CENTRE) + seg(cx, cy - half, cx, cy + half, CENTRE);

/** An arc of radius r around (cx, cy), from `a1` to `a2` degrees, its arrowhead at `a2`. */
function arcArrow(cx, cy, r, a1, a2, color = C.orange) {
  const [x1, y1] = polar(cx, cy, r, a1);
  const [x2, y2] = polar(cx, cy, r, a2);
  const cw = a2 > a1; // increasing angles turn clockwise on screen
  const large = Math.abs(a2 - a1) > 180 ? 1 : 0;
  const tangent = ((a2 + (cw ? 90 : -90)) * Math.PI) / 180;
  return (
    path(`M${f(x1)} ${f(y1)} A${f(r)} ${f(r)} 0 ${large} ${cw ? 1 : 0} ${f(x2)} ${f(y2)}`, 'none', `stroke="${color}" stroke-width="5" stroke-linecap="round"`) +
    arrowhead(x2, y2, tangent, color, 24, 10)
  );
}

/** A gear outline: `teeth` trapezoid teeth between the root radius `ri` and the tip radius `ro`. */
function gear(cx, cy, ri, ro, teeth, phase = 0) {
  const step = 360 / teeth;
  const pts = [];
  for (let i = 0; i < teeth; i++) {
    const a = phase + i * step;
    for (const [r, k] of [[ri, 0], [ro, 0.15], [ro, 0.45], [ri, 0.6]]) pts.push(...polar(cx, cy, r, a + k * step));
  }
  return polygon(pts, C.paper, `stroke="${C.brown}" stroke-width="4" stroke-linejoin="round"`);
}

// --- The sheet being drawn: its SVG, its texts, its content ---------------------------------------
class Sheet {
  constructor(id, dims) {
    this.id = id;
    this.dims = dims ?? {};
    this.used = new Set();
    this.svg = [];
    this.texts = [];
  }

  add(...parts) {
    this.svg.push(...parts);
  }

  /** The text of key `key` of this poster's `dims` (content/placeholders.yml). */
  dim(key) {
    const v = this.dims[key];
    if (typeof v !== 'string' || v.trim() === '') {
      throw new Error(`placeholder poster ${this.id}: content/placeholders.yml gives no \`dims.${key}\`, which its drawing places`);
    }
    this.used.add(key);
    return v;
  }

  /**
   * A text, placed by its box: `align` (left, centre, right) on x, `valign` (top, middle, bottom) on
   * y; `rotate` (degrees, a multiple of 90) turns it before it is placed.
   */
  text(text, x, y, opts = {}) {
    this.texts.push({ text, x, y, font: MONO, size: 18, color: C.ink, align: 'left', valign: 'top', ...opts });
  }
}

/** A horizontal dimension from x1 to x2 on line y; its extension lines start at the object (from1, from2). */
function dimH(s, x1, x2, y, label, { from1 = y, from2 = from1, below = false } = {}) {
  for (const [x, from] of [[x1, from1], [x2, from2]]) {
    if (from === y) continue;
    const dir = Math.sign(y - from);
    s.add(seg(x, from + dir * 6, x, y + dir * 12, THIN));
  }
  s.add(seg(x1, y, x2, y, THIN), arrowhead(x1, y, Math.PI), arrowhead(x2, y, 0));
  s.text(label, (x1 + x2) / 2, below ? y + 6 : y - 6, { align: 'centre', valign: below ? 'top' : 'bottom' });
}

/** A vertical dimension from y1 to y2 on line x, its text along it on the left. */
function dimV(s, y1, y2, x, label, { from1 = x, from2 = from1 } = {}) {
  for (const [y, from] of [[y1, from1], [y2, from2]]) {
    if (from === x) continue;
    const dir = Math.sign(x - from);
    s.add(seg(from + dir * 6, y, x + dir * 12, y, THIN));
  }
  s.add(seg(x, y1, x, y2, THIN), arrowhead(x, y1, -Math.PI / 2), arrowhead(x, y2, Math.PI / 2));
  s.text(label, x - 6, (y1 + y2) / 2, { align: 'right', valign: 'middle', rotate: -90 });
}

/** A leader: an arrow on the point (px, py), an elbow at (ex, ey), the text on the given side. */
function leader(s, px, py, ex, ey, label, side = 'right') {
  const end = side === 'right' ? ex + 26 : ex - 26;
  s.add(poly([px, py, ex, ey, end, ey], THIN), arrowhead(px, py, Math.atan2(py - ey, px - ex)));
  s.text(label, side === 'right' ? end + 8 : end - 8, ey, { align: side === 'right' ? 'left' : 'right', valign: 'middle' });
}

/** What is wrong: a dashed orange ring around it, and the balloon of note 1 at (bx, by). */
function flaw(s, cx, cy, r, bx, by) {
  const a = Math.atan2(by - cy, bx - cx);
  s.add(
    circle(cx, cy, r, 'none', `stroke="${C.orange}" stroke-width="4" stroke-dasharray="14 8"`),
    seg(cx + r * Math.cos(a), cy + r * Math.sin(a), bx - 24 * Math.cos(a), by - 24 * Math.sin(a), `stroke="${C.orange}" stroke-width="3"`),
    circle(bx, by, 24, C.paper, `stroke="${C.orange}" stroke-width="3"`),
  );
  s.text(s.dim('flaw'), bx, by, { align: 'centre', valign: 'middle', color: C.orange, size: 24 });
}

/** A ground line from x1 to x2 at y, hatched below. */
const ground = (x1, x2, y, depth = 22) => rect(x1, y, x2 - x1, depth, 'url(#hatch)', 'stroke="none"') + seg(x1, y, x2, y);

// --- The drawings, by id: each one the stable name of its file ------------------------------------

/** A bicycle with square wheels. */
function squareWheelBicycle(s) {
  const GROUND = 540;
  const SIDE = 230;
  const R = [320, GROUND - SIDE / 2];
  const F = [800, GROUND - SIDE / 2];
  s.add(ground(90, 1110, GROUND));
  for (const [cx, cy] of [R, F]) {
    const h = SIDE / 2;
    const r = h - 18;
    s.add(rect(cx - h, cy - h, SIDE, SIDE, C.paper), rect(cx - r, cy - r, 2 * r, 2 * r, 'none', `stroke="${C.brown}" stroke-width="3"`));
    for (const [dx, dy] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [1, 0], [0, 1], [-1, 0]]) {
      s.add(seg(cx, cy, cx + dx * r, cy + dy * r, `stroke="${C.brownLight}" stroke-width="2"`));
    }
    s.add(centreMark(cx, cy, 140), circle(cx, cy, 16, C.cream));
  }
  const BB = [540, 440];
  const SEAT = [500, 250];
  const HEAD = [735, 245];
  const HEAD_B = [750, 300];
  const tube = `stroke="${C.brown}" stroke-width="9" stroke-linecap="round"`;
  s.add(
    circle(R[0], R[1], 20, 'none', `stroke="${C.brown}" stroke-width="3"`),
    seg(BB[0], BB[1] - 42, R[0], R[1] - 20, `stroke="${C.brownLight}" stroke-width="3" stroke-dasharray="5 3"`),
    seg(BB[0], BB[1] + 42, R[0], R[1] + 20, `stroke="${C.brownLight}" stroke-width="3" stroke-dasharray="5 3"`),
    seg(R[0], R[1], BB[0], BB[1], tube),
    seg(R[0], R[1], 505, 280, tube),
    seg(BB[0], BB[1], SEAT[0], SEAT[1], tube),
    seg(503, 265, HEAD[0], HEAD[1], tube),
    seg(BB[0], BB[1], HEAD_B[0], HEAD_B[1], tube),
    seg(HEAD[0], HEAD[1], HEAD_B[0], HEAD_B[1], `stroke="${C.brown}" stroke-width="12" stroke-linecap="round"`),
    seg(HEAD_B[0], HEAD_B[1], F[0], F[1], `stroke="${C.brown}" stroke-width="7" stroke-linecap="round"`),
    seg(SEAT[0], SEAT[1], 493, 215, `stroke="${C.brown}" stroke-width="6"`),
    path('M450 212 L535 206 L538 218 Q500 226 462 224 Z', C.brown, `stroke="${C.brown}" stroke-width="3"`),
    seg(HEAD[0], HEAD[1], 728, 215, `stroke="${C.brown}" stroke-width="7"`),
    path('M700 212 L765 205 Q790 204 792 230', 'none', `stroke="${C.brown}" stroke-width="7" stroke-linecap="round"`),
    circle(BB[0], BB[1], 42, 'none', `stroke="${C.brown}" stroke-width="4"`),
    seg(BB[0], BB[1], 575, 500, `stroke="${C.brown}" stroke-width="8" stroke-linecap="round"`),
    rect(555, 496, 44, 12, C.brown, 'stroke="none"'),
    circle(BB[0], BB[1], 10, C.cream),
  );
  dimH(s, R[0] - SIDE / 2, R[0] + SIDE / 2, 275, s.dim('wheel'), { from1: R[1] - SIDE / 2 });
  dimV(s, GROUND - SIDE, GROUND, 160, s.dim('height'), { from1: R[0] - SIDE / 2 });
  dimH(s, R[0], F[0], 610, s.dim('wheelbase'), { from1: GROUND + 22, below: true });
  leader(s, F[0] + SIDE / 2, F[1] - SIDE / 2, 900, 165, s.dim('corner'));
  flaw(s, R[0] - SIDE / 2, GROUND, 44, 130, 650);
}

/** A bridge that stops halfway across. */
function halfBridge(s) {
  const TOP = 380; // the banks
  const DECK = 350;
  const BOTTOM = 600;
  const LEFT = 250; // the left bank's edge
  const RIGHT = 950; // the right bank's edge
  const CUT = 610; // where the bridge stops
  s.add(
    polygon([60, TOP, LEFT, TOP, LEFT + 20, BOTTOM, 60, BOTTOM], 'url(#hatch)', 'stroke="none"'),
    poly([60, TOP, LEFT, TOP, LEFT + 20, BOTTOM], OBJ),
    polygon([1140, TOP, RIGHT, TOP, RIGHT - 20, BOTTOM, 1140, BOTTOM], 'url(#hatch)', 'stroke="none"'),
    poly([1140, TOP, RIGHT, TOP, RIGHT - 20, BOTTOM], OBJ),
  );
  for (const [y, from, to] of [[520, 280, 920], [545, 290, 910], [570, 300, 900]]) {
    let d = `M${from} ${y}`;
    for (let x = from; x + 30 <= to; x += 30) d += ' q15 -9 30 0';
    s.add(path(d, 'none', `stroke="${C.brownLight}" stroke-width="2"`));
  }
  s.add(rect(410, TOP, 40, BOTTOM - TOP, C.paper, `stroke="${C.brown}" stroke-width="4"`));
  s.add(rect(LEFT, DECK, CUT - LEFT, TOP - DECK, C.manila, `stroke="${C.brown}" stroke-width="4"`));
  const truss = `stroke="${C.brown}" stroke-width="4" stroke-linecap="round"`;
  s.add(seg(LEFT + 30, 290, CUT - 30, 290, truss));
  for (let i = 0; i < 6; i++) {
    const x = LEFT + 60 * i;
    s.add(seg(x, DECK, x + 30, 290, truss), seg(x + 30, 290, x + 60, DECK, truss));
  }
  s.add(seg(CUT, DECK, RIGHT, DECK, HIDDEN), seg(CUT, TOP, RIGHT, TOP, HIDDEN));
  dimH(s, LEFT, RIGHT, 180, s.dim('required'), { from1: TOP });
  dimH(s, LEFT, CUT, 232, s.dim('built'), { from1: DECK });
  leader(s, 720, DECK - 4, 680, 300, s.dim('phase2'));
  leader(s, CUT + 4, TOP - 6, 650, 490, s.dim('sign'));
  flaw(s, CUT, (DECK + TOP) / 2, 50, 540, 470);
}

/** Three gears meshing in a triangle: none can turn. */
function lockedGearTrain(s) {
  const PITCH = 140;
  const A = [400, 330];
  const B = [A[0] + 2 * PITCH, 330];
  const Cg = [(A[0] + B[0]) / 2, 330 + Math.sqrt(3) * PITCH];
  const RO = 156;
  for (const [[cx, cy], phase] of [[A, 0], [B, 11.25], [Cg, 5]]) {
    s.add(
      gear(cx, cy, 126, RO, 16, phase),
      circle(cx, cy, PITCH, 'none', CENTRE),
      centreMark(cx, cy, RO + 20),
      circle(cx, cy, 34, C.cream, `stroke="${C.brown}" stroke-width="4"`),
      circle(cx, cy, 14, C.paper, `stroke="${C.brown}" stroke-width="3"`),
      rect(cx - 5, cy - 20, 10, 8, C.brown, 'stroke="none"'),
    );
  }
  // The turns they are told to make: A clockwise, B anticlockwise, C both.
  s.add(arcArrow(A[0], A[1], 190, 160, 200), arcArrow(B[0], B[1], 190, 20, -20));
  s.add(arcArrow(Cg[0], Cg[1], 185, 50, 82), arcArrow(Cg[0], Cg[1], 185, 130, 98));
  s.text(s.dim('unknown'), Cg[0], Cg[1] + 190, { align: 'centre', valign: 'middle', font: DISPLAY, size: 40, color: C.orange });
  dimH(s, A[0], B[0], 128, s.dim('centres'), { from1: A[1] - RO - 20 });
  const [tx, ty] = polar(A[0], A[1], RO, 235);
  leader(s, tx, ty, 230, 150, s.dim('teeth'), 'left');
  const [ox, oy] = polar(Cg[0], Cg[1], RO, 150);
  leader(s, ox, oy, 300, 690, s.dim('output'), 'left');
  flaw(s, (A[0] + B[0]) / 2, A[1], 40, (A[0] + B[0]) / 2, 205);
}

/** A rocket mounted upside down on its pad, its flame towards the sky. */
function upsideDownRocket(s) {
  const GROUND = 640;
  const X = 540;
  s.add(ground(90, 760, GROUND), rect(420, 615, 240, 25, C.manila));
  // The tower, far to the left, and its arm.
  const tower = `stroke="${C.brown}" stroke-width="4"`;
  s.add(seg(120, 180, 120, GROUND, tower), seg(160, 180, 160, GROUND, tower));
  for (let y = 180; y < GROUND; y += 46) s.add(seg(120, y, 160, y + 46, `stroke="${C.brownLight}" stroke-width="2"`), seg(120, y, 160, y, tower));
  s.add(seg(160, 400, 480, 400, `stroke="${C.brown}" stroke-width="6"`));
  // The flame, upwards, from the nozzle at the top.
  s.add(
    path('M500 170 Q505 140 520 130 Q515 115 540 98 Q565 115 560 130 Q575 140 580 170 Z', C.orange, `stroke="${C.brown}" stroke-width="3"`),
    path('M520 170 Q525 150 540 128 Q555 150 560 170 Z', C.mustard, 'stroke="none"'),
    polygon([510, 210, 570, 210, 585, 170, 495, 170], C.paper),
  );
  // The fins, at the top, flaring upwards; the body; the nose cone on the pad.
  s.add(
    polygon([480, 300, 480, 230, 420, 170, 420, 240], C.manila, `stroke="${C.brown}" stroke-width="4"`),
    polygon([600, 300, 600, 230, 660, 170, 660, 240], C.manila, `stroke="${C.brown}" stroke-width="4"`),
    rect(480, 210, 120, 310, C.paper),
    rect(480, 440, 120, 30, C.mustard, `stroke="${C.brown}" stroke-width="3"`),
    seg(480, 300, 600, 300, `stroke="${C.brown}" stroke-width="3"`),
    circle(X, 360, 22, C.cream, `stroke="${C.brown}" stroke-width="4"`),
    circle(X, 360, 14, 'none', `stroke="${C.brownLight}" stroke-width="2"`),
    path('M480 520 Q490 585 540 612 Q590 585 600 520 Z', C.paper),
    seg(X, 90, X, 630, CENTRE),
  );
  // Where it should go.
  s.add(seg(880, 520, 880, 230, `stroke="${C.orange}" stroke-width="7"`), arrowhead(880, 200, -Math.PI / 2, C.orange, 36, 16));
  s.text(s.dim('direction'), 880, 532, { align: 'centre', valign: 'top' });
  dimV(s, 170, 612, 720, s.dim('height'), { from1: 585, from2: 560 });
  leader(s, 522, 604, 420, 560, s.dim('nose'), 'left');
  flaw(s, X, 612, 40, 600, 712);
}

/** A coolant loop whose pump feeds its own inlet. */
function selfFedPipe(s) {
  const TOP = 260; // the top run
  const Y = 530; // the bottom run, through the pump
  const MID = (TOP + Y) / 2;
  const PUMP = [400, Y];
  const loop = `M470 ${Y} H860 V${TOP} H250 V${Y} H330`;
  s.add(
    path(loop, 'none', `stroke="${C.brown}" stroke-width="44" stroke-linejoin="miter"`),
    path(loop, 'none', `stroke="${C.paper}" stroke-width="32" stroke-linejoin="miter"`),
  );
  // Flanges at the joints.
  for (const [x, y, w, h] of [[594, Y - 30, 12, 60], [830, MID - 6, 60, 12], [514, TOP - 30, 12, 60], [220, MID - 6, 60, 12]]) {
    s.add(rect(x, y, w, h, C.brown, 'stroke="none"'));
  }
  // The flow, all the way round.
  for (const [x, y, a] of [[700, Y, 0], [860, MID - 40, -Math.PI / 2], [400, TOP, Math.PI], [250, MID - 40, Math.PI / 2]]) {
    s.add(arrowhead(x, y, a, C.orange, 24, 10));
  }
  // The pump and its impeller.
  s.add(circle(PUMP[0], PUMP[1], 70, C.manila));
  for (let a = 0; a < 360; a += 60) {
    const [x1, y1] = polar(PUMP[0], PUMP[1], 16, a);
    const [x2, y2] = polar(PUMP[0], PUMP[1], 56, a + 40);
    const [qx, qy] = polar(PUMP[0], PUMP[1], 44, a + 5);
    s.add(path(`M${f(x1)} ${f(y1)} Q${f(qx)} ${f(qy)} ${f(x2)} ${f(y2)}`, 'none', `stroke="${C.brown}" stroke-width="4" stroke-linecap="round"`));
  }
  s.add(circle(PUMP[0], PUMP[1], 12, C.cream, `stroke="${C.brown}" stroke-width="3"`));
  // The gauge on the top run.
  const G = [700, TOP - 70];
  s.add(
    seg(G[0], G[1] + 26, G[0], TOP - 20, `stroke="${C.brown}" stroke-width="6"`),
    circle(G[0], G[1], 26, C.paper, `stroke="${C.brown}" stroke-width="4"`),
  );
  for (let a = 150; a <= 390; a += 30) {
    const [x1, y1] = polar(G[0], G[1], 18, a);
    const [x2, y2] = polar(G[0], G[1], 23, a);
    s.add(seg(x1, y1, x2, y2, `stroke="${C.brownLight}" stroke-width="2"`));
  }
  const [nx, ny] = polar(G[0], G[1], 19, 300);
  s.add(seg(G[0], G[1], nx, ny, `stroke="${C.orange}" stroke-width="3" stroke-linecap="round"`));
  leader(s, G[0] + 26, G[1], 740, G[1], s.dim('pressure'));
  leader(s, 326, Y - 26, 300, TOP + 100, s.dim('inlet'));
  leader(s, 476, Y - 26, 540, TOP + 100, s.dim('outlet'));
  leader(s, 452, Y - 46, 600, TOP + 180, s.dim('pump'));
  dimH(s, 250, 860, Y + 90, s.dim('length'), { from1: Y + 22, below: true });
  flaw(s, 300, Y, 48, 160, Y + 140);
}

const DRAWINGS = {
  'square-wheel-bicycle': squareWheelBicycle,
  'half-bridge': halfBridge,
  'locked-gear-train': lockedGearTrain,
  'upside-down-rocket': upsideDownRocket,
  'self-fed-pipe': selfFedPipe,
};

/** The ids of the posters, the names of their files: stable URLs, never renamed. */
export const PLACEHOLDER_IDS = Object.freeze(Object.keys(DRAWINGS));

// --- The content: content/placeholders.yml, checked ----------------------------------------------
const isText = (v) => typeof v === 'string' && v.trim() !== '';

/**
 * The texts of the posters (content/placeholders.yml under `root`), checked against the drawings:
 * one entry per drawing, each with its title block, its notes and its `dims`. Throws on any problem.
 */
export function placeholderContent(root) {
  const c = readYaml('placeholders.yml', root) ?? {};
  const problems = [];
  for (const k of ['slogan', 'office', 'banner']) if (!isText(c[k])) problems.push(`\`${k}\` is missing or empty`);
  for (const k of ['word', 'line']) if (!isText(c.stamp?.[k])) problems.push(`\`stamp.${k}\` is missing or empty`);
  for (const k of LABELS) if (!isText(c.labels?.[k])) problems.push(`\`labels.${k}\` is missing or empty`);
  const posters = Array.isArray(c.posters) ? c.posters : [];
  if (!Array.isArray(c.posters)) problems.push('`posters` must be a list');
  const seen = new Set();
  for (const [i, p] of posters.entries()) {
    const where = `posters[${i}]${isText(p?.id) ? ` (${p.id})` : ''}`;
    if (!isText(p?.id)) {
      problems.push(`${where}: \`id\` is missing`);
      continue;
    }
    if (!(p.id in DRAWINGS)) problems.push(`${where}: no drawing has this id (${PLACEHOLDER_IDS.join(', ')})`);
    if (seen.has(p.id)) problems.push(`${where}: the id comes twice`);
    seen.add(p.id);
    for (const k of ['title', ...CELLS]) if (!isText(p[k])) problems.push(`${where}: \`${k}\` is missing or empty`);
    if (!Array.isArray(p.notes) || p.notes.length === 0 || !p.notes.every(isText)) problems.push(`${where}: \`notes\` must be a non-empty list of texts`);
    if (!p.dims || typeof p.dims !== 'object' || Array.isArray(p.dims) || !Object.values(p.dims).every(isText)) {
      problems.push(`${where}: \`dims\` must map keys to texts`);
    }
  }
  for (const id of PLACEHOLDER_IDS) if (!seen.has(id)) problems.push(`no entry for the drawing ${id}`);
  if (problems.length) throw new Error(`content/placeholders.yml: ${problems.join('; ')}`);
  return c;
}

// --- Rendering ------------------------------------------------------------------------------------
const escapeMarkup = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * A text as a transparent PNG: set at `size` px (72 dpi), wrapped at `wrap` px if given; shrunk to fit
 * when it is wider than `maxWidth` or taller than `maxHeight`; then turned by `rotate`.
 */
async function textImage({ text, font, size, color, wrap, maxWidth, maxHeight, spacing, rotate }) {
  const fontfile = resolve(font.file);
  const markup = `<span foreground="${color}"${spacing ? ` letter_spacing="${spacing}"` : ''}>${escapeMarkup(text)}</span>`;
  const render = (o) =>
    sharp({ text: { text: markup, fontfile, rgba: true, align: 'left', ...o } })
      .png()
      .toBuffer({ resolveWithObject: true });
  let r = await render({ font: `${font.family} ${size}`, dpi: 72, ...(wrap ? { width: wrap } : {}) });
  if ((maxWidth && r.info.width > maxWidth) || (maxHeight && r.info.height > maxHeight)) {
    r = await render({ font: font.family, width: maxWidth ?? r.info.width, height: Math.min(maxHeight ?? r.info.height, r.info.height) });
  }
  let { data, info } = r;
  if (rotate) ({ data, info } = await sharp(data).rotate(rotate).png().toBuffer({ resolveWithObject: true }));
  return { data, width: info.width, height: info.height };
}

/** The composite layer of a placed text (see Sheet.text). */
async function placed(item) {
  const img = await textImage(item);
  const dx = item.align === 'centre' ? img.width / 2 : item.align === 'right' ? img.width : 0;
  const dy = item.valign === 'middle' ? img.height / 2 : item.valign === 'bottom' ? img.height : 0;
  const left = Math.max(0, Math.min(S - img.width, Math.round(item.x - dx)));
  const top = Math.max(0, Math.min(S - img.height, Math.round(item.y - dy)));
  return { input: img.data, left, top };
}

/** The « APPROVED » stamp, framed twice, tilted: a transparent PNG and its size. */
async function stampImage(stamp) {
  const word = await textImage({ text: stamp.word.toUpperCase(), font: DISPLAY, size: 54, color: C.vermilion });
  const line = await textImage({ text: stamp.line.toUpperCase(), font: MONO, size: 16, color: C.vermilion, spacing: 2048, maxWidth: word.width });
  const PAD_X = 30;
  const PAD_Y = 22;
  const GAP = 4;
  const w = Math.max(word.width, line.width) + 2 * PAD_X;
  const h = word.height + GAP + line.height + 2 * PAD_Y;
  const frame = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <rect x="3" y="3" width="${w - 6}" height="${h - 6}" fill="none" stroke="${C.vermilion}" stroke-width="6"/>
  <rect x="12" y="12" width="${w - 24}" height="${h - 24}" fill="none" stroke="${C.vermilion}" stroke-width="2"/>
</svg>`);
  const flat = await sharp(frame)
    .composite([
      { input: word.data, left: Math.round((w - word.width) / 2), top: PAD_Y },
      { input: line.data, left: Math.round((w - line.width) / 2), top: PAD_Y + word.height + GAP },
    ])
    .png()
    .toBuffer();
  const { data, info } = await sharp(flat)
    .rotate(STAMP_ANGLE, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** The frame, the strip, the grid, the band, the notes panel and the title block, around `body`. */
function sheetSvg(body) {
  const inner = END - IN;
  const zones = [];
  for (let i = 1; i < ZONES; i++) {
    const t = IN + (inner * i) / ZONES;
    zones.push(seg(t, OUT, t, IN, THIN), seg(t, END, t, S - OUT, THIN), seg(OUT, t, IN, t, THIN), seg(END, t, S - OUT, t, THIN));
  }
  const rule = `stroke="${C.brown}" stroke-width="3"`;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <pattern id="grid" x="${IN}" y="${STRIP_B}" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M40 0H0V40" fill="none" stroke="${C.row}" stroke-width="2"/>
    </pattern>
    <pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <line x1="0" y1="0" x2="0" y2="14" stroke="${C.brownLight}" stroke-width="2"/>
    </pattern>
  </defs>
  <rect width="${S}" height="${S}" fill="${C.cream}"/>
  <rect x="${IN}" y="${STRIP_B}" width="${inner}" height="${BAND_T - STRIP_B}" fill="url(#grid)"/>
  ${body}
  ${rect(IN, BAND_T, inner, BAND_B - BAND_T, C.orange, rule)}
  ${rect(IN, BAND_B, SPLIT - IN, END - BAND_B, C.paper, rule)}
  ${rect(SPLIT, ROWS[0], END - SPLIT, ROWS[1] - ROWS[0], C.manila, rule)}
  ${rect(SPLIT, ROWS[1], END - SPLIT, END - ROWS[1], C.paper, rule)}
  ${ROWS.slice(2, -1).map((y) => seg(SPLIT, y, END, y, rule)).join('')}
  ${seg(COL, ROWS[1], COL, END, rule)}
  ${seg(IN, STRIP_B, END, STRIP_B, rule)}
  ${rect(IN, IN, inner, inner, 'none', rule)}
  ${rect(OUT, OUT, S - 2 * OUT, S - 2 * OUT, 'none', `stroke="${C.brown}" stroke-width="6"`)}
  ${zones.join('')}
</svg>`);
}

/**
 * One provisional poster, as WebP bytes: PLACEHOLDER_SIZE px square.
 * @param {string} id  one of PLACEHOLDER_IDS
 * @param {object} content  placeholderContent()
 */
export async function placeholderWebp(id, content) {
  const draw = DRAWINGS[id];
  if (!draw) throw new Error(`placeholder poster: no drawing ${JSON.stringify(id)} (${PLACEHOLDER_IDS.join(', ')})`);
  const poster = content.posters.find((p) => p.id === id);
  if (!poster) throw new Error(`placeholder poster ${id}: no entry in content/placeholders.yml`);
  for (const font of [DISPLAY, MONO]) {
    if (!existsSync(resolve(font.file))) throw new Error(`placeholder poster: font not found at ${resolve(font.file)} — run from the repository root`);
  }

  const s = new Sheet(id, poster.dims);
  draw(s);
  const unused = Object.keys(s.dims).filter((k) => !s.used.has(k));
  if (unused.length) throw new Error(`placeholder poster ${id}: content/placeholders.yml gives \`dims.${unused.join('`, `dims.')}\`, which its drawing does not place`);

  const L = content.labels;
  const small = { size: 13, color: C.inkSoft, spacing: 1024 };
  // The zone markers, the strip, the slogan.
  const inner = END - IN;
  for (let i = 0; i < ZONES; i++) {
    const t = IN + (inner * (i + 0.5)) / ZONES;
    const letter = String.fromCharCode(65 + i);
    const marker = { align: 'centre', valign: 'middle', size: 14, color: C.brown };
    s.text(letter, t, (OUT + IN) / 2, marker);
    s.text(letter, t, (END + S - OUT) / 2, marker);
    s.text(String(i + 1), (OUT + IN) / 2, t, marker);
    s.text(String(i + 1), (END + S - OUT) / 2, t, marker);
  }
  s.text(content.office, IN + 16, (IN + STRIP_B) / 2, { valign: 'middle', size: 17, spacing: 1024, maxWidth: 520 });
  s.text(content.banner, END - 16, (IN + STRIP_B) / 2, { align: 'right', valign: 'middle', size: 17, spacing: 1024, maxWidth: 540 });
  s.text(content.slogan.toUpperCase(), S / 2, (BAND_T + BAND_B) / 2, { align: 'centre', valign: 'middle', font: DISPLAY, size: 44, maxWidth: inner - 60 });
  // The notes.
  s.text(L.notes, IN + 16, BAND_B + 12, small);
  let y = BAND_B + 40;
  for (const [i, note] of poster.notes.entries()) {
    s.text(`${i + 1}. ${note}`, IN + 16, y, { size: 18, wrap: SPLIT - IN - 32, maxHeight: 70 });
    y += 72;
  }
  // The title block.
  s.text(L.title, SPLIT + 12, ROWS[0] + 9, small);
  s.text(poster.title.toUpperCase(), SPLIT + 12, ROWS[0] + 30, { font: DISPLAY, size: 32, maxWidth: END - SPLIT - 24, maxHeight: 54 });
  CELLS.forEach((k, i) => {
    const x = (i % 2 === 0 ? SPLIT : COL) + 12;
    const top = ROWS[1 + Math.floor(i / 2)];
    s.text(L[k], x, top + 9, small);
    s.text(poster[k], x, top + 30, { size: 20, maxWidth: (i % 2 === 0 ? COL - SPLIT : END - COL) - 24 });
  });

  const layers = await Promise.all(s.texts.map(placed));
  const stamp = await stampImage(content.stamp);
  layers.push({
    input: stamp.data,
    left: Math.round(STAMP_AT[0] - stamp.width / 2),
    top: Math.round(STAMP_AT[1] - stamp.height / 2),
  });
  const png = await sharp(sheetSvg(s.svg.join('\n  '))).composite(layers).png().toBuffer();
  return sharp(png).removeAlpha().webp({ quality: WEBP_QUALITY }).toBuffer();
}
