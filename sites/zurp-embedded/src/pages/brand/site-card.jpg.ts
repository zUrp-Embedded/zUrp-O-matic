// Published at https://zurp-embedded.github.io/brand/site-card.jpg — the social card of the home page,
// and of any page that passes none (src/layouts/V2Layout.astro's default): the whole zUrp Embedded
// plate (src/assets/brand/zurp-embedded-plaque.png) on the page's cream, 1200 × 630 px JPEG. A JPEG
// has no transparency: the cream is the plate's ground here. Product pages keep their poster's card.
// Convention: src/lib/brand-images.ts.
import type { APIRoute } from 'astro';
import plate from '../../assets/brand/zurp-embedded-plaque.png';
import { siteCardJpeg } from '../../lib/brand-images';

export const GET: APIRoute = () => siteCardJpeg(plate);
