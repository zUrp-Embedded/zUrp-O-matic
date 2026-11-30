// SOURCE: zurp-astronomics-site — stable URL /brand/zurp-plate.webp: the zUrp Astronomics enamel plate, README footer size
// AUTHOR: engineer
// DATE: 2026-10-20
// STATUS: active — ticket #115
//
// Published at https://zurp-embedded.github.io/brand/zurp-plate.webp — 800 px wide WebP (a ~400 px
// display at double density), rendered at build time from src/assets/brand/zurp-embedded-plaque.png,
// the zUrp Embedded plate of the charter (2172 × 724, RGBA, never retouched) that heads every page
// (src/components/v2/SiteHeader.astro): scaled to the width, its proportions kept, nothing cropped,
// its transparency kept (WebP has an alpha channel: the plate's shape shows on GitHub's light and dark
// themes alike). Linked by the footer block pasted once in each product repository
// (content/readme-kit/product-footer.md) and by the organisation README's header
// (content/readme-kit/org-readme.md): never move or rename it. Convention: src/lib/brand-images.ts.
import type { APIRoute } from 'astro';
import plate from '../../assets/brand/zurp-embedded-plaque.png';
import { BRAND_PLATE_WIDTH, brandWebp } from '../../lib/brand-images';

export const GET: APIRoute = () => brandWebp(plate, BRAND_PLATE_WIDTH, 80);
