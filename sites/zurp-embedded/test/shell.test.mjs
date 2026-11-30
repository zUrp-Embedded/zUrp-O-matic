// The tests of the guard of the pages' shell (scripts/lib/check-shell.mjs): the header — the zUrp
// Embedded plate, the title, the motto on the brown ground, then the bands; the full header, framed,
// and its fading bar on the home page, the square sticky bar on a product page — and the footer of
// the « Bureau chaleureux » mock-up on every page; their grounds, textures and colours, the grounds
// that never fade, the frame the only rounded corners; the window of the bar's fade
// (src/lib/shell-fade.mjs); the textures of the shell, byte for byte the workshop's. Run with
// `npm test`; scripts/check-dist.mjs runs the same checks on the real dist/.
//
// The page and the CSS below are written as Astro builds them (compressed HTML, scope attributes on
// the footer's elements, minified CSS); the texts are those of content/site.yml, written here so
// that a test fails when the check stops reading them, not when someone edits a word.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

import { shellPageProblems, shellStyleProblems } from '../scripts/lib/check-shell.mjs';
import { FADE_SPAN, INERT_BELOW, fadeProgress, handsFocusBack } from '../src/lib/shell-fade.mjs';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const WANT = {
  home: true,
  name: 'zUrp Embedded',
  title: 'Bureau of Measures',
  motto: ['Measured.', 'Stamped.', 'Filed.'],
  homeLabel: 'zUrp Embedded — home',
  filed: 'Filed with zUrp Embedded',
  orgLink: 'zUrp Embedded',
  orgUrl: 'https://github.com/zUrp-Embedded',
  owner: 'A zUrp Industries subsidiary',
};
const PRODUCT = { ...WANT, home: false, filed: 'Basilisk & Co · filed with zUrp Embedded' };

const img = (w) =>
  `<img src="/_astro/zurp-embedded-plaque.Ab1x_Z${w}.webp" srcset="/_astro/zurp-embedded-plaque.Ab1x_Z${w}.webp ${w}w" alt="zUrp Embedded" sizes="${w}px" class="shell-plate" loading="eager" width="${w}" height="${w / 3}" decoding="async">`;
// The full header's bands: a cream rule, then orange, mustard, light brown, 10 px each, parted by 2 px cream rules.
const BANDS =
  '<div class="shell-bands" aria-hidden="true" data-shell="bands"> <div class="shell-band-cream shell-band-h10"></div> ' +
  '<div class="shell-band-orange shell-band-h10"></div> <div class="shell-band-cream shell-band-h2"></div> ' +
  '<div class="shell-band-mustard shell-band-h10"></div> <div class="shell-band-cream shell-band-h2"></div> ' +
  '<div class="shell-band-brown-light shell-band-h10"></div> </div>';
// The compact bar's: a 4 px cream band, then the three, 5 px each, touching.
const BAR_BANDS =
  '<div class="shell-bands" aria-hidden="true" data-shell="bands"> <div class="shell-band-cream shell-band-h4"></div> ' +
  '<div class="shell-band-orange shell-band-h5"></div> <div class="shell-band-mustard shell-band-h5"></div> ' +
  '<div class="shell-band-brown-light shell-band-h5"></div> </div>';
const TITLE = '<p class="shell-title" data-shell="title">Bureau of Measures</p>';
const line = (text) => `<span class="shell-motto-line" data-shell="motto-line">${text}</span>`;
const MOTTO = `<p class="shell-motto" data-shell="motto"> ${line('Measured.')} ${line('Stamped.')} ${line('Filed.')} </p>`;
const FULL =
  '<header class="shell-full" data-shell="header"> <div class="shell-ground shell-framed"> <div class="shell-full-inner"> <h1 class="shell-full-title"> ' +
  `<a class="shell-home" href="/" aria-current="page" data-shell="home">${img(1080).replace('class="shell-plate"', 'class="shell-plate" data-home-plate')}</a> </h1> ` +
  `${TITLE} ${MOTTO} </div> </div> ${BANDS} </header>`;
const compact = (tag, cls, more = '') =>
  `<${tag} class="shell-compact ${cls}" data-shell="${tag === 'header' ? 'header' : 'bar'}"${more}> <div class="shell-ground"> <div class="shell-compact-inner"> ` +
  `<a class="shell-home" href="/" aria-label="zUrp Embedded — home" data-shell="home">${img(336)}</a> ${TITLE} ${MOTTO} </div> </div> ${BAR_BANDS} </${tag}>`;
const BAR = compact('div', 'shell-fade', ' inert');
const STICK = compact('header', 'shell-stick');
const fb = (cls) => `<div class="${cls}" data-astro-cid-x7k2m></div>`;
const FOOT_BANDS =
  '<div class="shell-bands shell-foot-bands" aria-hidden="true" data-shell="foot-bands" data-astro-cid-x7k2m> ' +
  [fb('shell-band-brown-light shell-band-h10'), fb('shell-band-cream shell-band-h2'), fb('shell-band-mustard shell-band-h10'), fb('shell-band-cream shell-band-h2'), fb('shell-band-orange shell-band-h10'), fb('shell-band-cream shell-band-h10')].join(' ') +
  ' </div>';
const footer = (lead = 'Filed with') =>
  '<footer class="shell-ground shell-framed shell-foot" data-shell="footer" data-astro-cid-x7k2m> <div class="shell-inner" data-astro-cid-x7k2m> ' +
  `<span data-shell="filed" data-astro-cid-x7k2m>${lead} <a href="https://github.com/zUrp-Embedded" data-astro-cid-x7k2m>zUrp Embedded</a></span> ` +
  '<span data-shell="owner" data-astro-cid-x7k2m>A zUrp Industries subsidiary</span> </div> </footer>';
const MAIN = '<div class="hero"><p class="pitch">Pitch</p></div><main class="z2-container"><div class="x"><span>Catalog</span></div></main>';
const PRODUCT_MAIN = '<main class="z2-container"><h1>Basilisk</h1></main>';
const page = ({ header = FULL, bar = BAR, main = MAIN, footBands = FOOT_BANDS, foot = footer() } = {}) =>
  `<!DOCTYPE html><html lang="en"><head><title>zUrp Embedded</title></head><body> ${header} ${bar} <script type="module">1</script> ${main} ${footBands} ${foot} <script type="module">1</script> </body></html>`;
const productPage = ({ header = STICK, bar = '', main = PRODUCT_MAIN, foot = footer('Basilisk &amp; Co · filed with') } = {}) => page({ header, bar, main, foot });
const problems = (html, want = WANT) => shellPageProblems(html, 'p', want).join('\n');
const productProblems = (html) => problems(html, PRODUCT);

test('1. the shell of a page as the site builds it: no problem, on the home page and on a product page', () => {
  assert.equal(problems(page()), '');
  assert.equal(productProblems(productPage()), '');
});

test('2. a page without its header, or without its footer, fails', () => {
  assert.match(problems(page({ header: '' })), /0 shell header\(s\)/);
  assert.match(problems(page({ foot: '' })), /0 shell footer\(s\)/);
  assert.match(problems(page({ header: '', bar: '', footBands: '', foot: '' })), /0 shell header[\s\S]*0 shell footer/);
});

test('3. the header: on its brown ground the plate a link to / named by the site, the title, the motto on its lines; then the bands; nothing else; first in <body>', () => {
  for (const [header, bands, check] of [
    [FULL, BANDS, problems],
    [STICK, BAR_BANDS, (h) => productProblems(productPage({ header: h }))],
  ]) {
    const on = (h) => (header === FULL ? check(page({ header: h })) : check(h));
    assert.match(on(header.replace('href="/"', 'href="/basilisk/"')), /plate links to "\/basilisk\/", expected "\/"/);
    assert.match(on(header.replace(' data-shell="home"', '')), /0 plate link\(s\)/);
    assert.match(on(header.replace('alt="zUrp Embedded"', 'alt="logo"')), /plate's alt text is "logo", expected the site's name "zUrp Embedded"/);
    assert.match(on(header.replace(/<img [^>]*>/, '')), /plate link holds 0 image/);
    // The title: there, saying content/site.yml's, between the plate and the motto.
    assert.match(on(header.replace(TITLE, '')), /0 title\(s\) \[data-shell="title"\], expected 1/);
    assert.match(on(header.replace('>Bureau of Measures<', '>Bureau<')), /the title says "Bureau", expected "Bureau of Measures"/);
    assert.match(on(header.replace(`${TITLE} ${MOTTO}`, `${MOTTO} ${TITLE}`)), /not the plate, the title, the motto, then the bands, in this order/);
    // The motto: its words, and one element per line.
    assert.match(on(header.replace(` ${line('Filed.')}`, '')), /motto says "Measured\. Stamped\.", expected "Measured\. Stamped\. Filed\."/);
    assert.match(on(header.replace(MOTTO, '<p class="shell-motto" data-shell="motto">Measured. Stamped. Filed.</p>')), /motto's lines \[data-shell="motto-line"\] are \[\], expected \["Measured\.","Stamped\.","Filed\."\]/);
    assert.match(on(header.replace(MOTTO, '')), /0 motto\(s\)/);
    // The bands: last, under the ground.
    assert.match(on(header.replace(bands, '')), /0 band block\(s\)/);
    assert.match(on(header.replace(` ${bands}`, '').replace(MOTTO, `${MOTTO} ${bands}`)), /its bands are on its brown ground, expected under it/);
    assert.match(on(header.replace(bands, `${bands}<span>x</span>`)), /bands are not its last element/);
    // The brown ground: one, holding the plate, the title and the motto.
    assert.match(on(header.replace('class="shell-ground', 'class="x')), /0 brown ground\(s\) \(class shell-ground\), expected 1/);
    assert.match(on(header.replace(/<a class="shell-home"[^>]*>.*?<\/a>/, '').replace(/<div class="shell-ground[^"]*">/, (m) => `<a class="shell-home" href="/" aria-label="zUrp Embedded — home" data-shell="home">${img(336)}</a> ${m}`)), /plate, title and motto are not all on its brown ground|plate link is not inside an <h1>/);
    // Nothing else: the « ZE » badge, the retired title, in any case.
    assert.match(on(header.replace(/<header ([^>]*)>/, '<header $1><a class="shell-badge" href="/" data-shell="badge">ZE</a>')), /says ".*ZE.*", expected nothing but its title and its motto[\s\S]*retired « ZE » badge/);
    assert.match(on(header.replace(MOTTO, `<span>ZURP EMBEDDED · BUREAU OF MEASURES</span> ${MOTTO}`)), /expected nothing but its title and its motto[\s\S]*retired title "ZURP EMBEDDED · BUREAU OF MEASURES"/);
    assert.match(on(header.replace('>Bureau of Measures<', '>zUrp Embedded · Bureau of Measures<')), /title says "zUrp Embedded · Bureau of Measures"[\s\S]*retired title/);
  }
  assert.match(problems(page({ header: `<div>skip</div>${FULL}` })), /not the first element of <body>/);
  assert.match(problems(page({ header: FULL.replace('<header ', '<div ').replace('</header>', '</div>') })), /1 shell header\(s\) <header data-shell="header">, expected 1/);
});

test('3b. the home page: the plate in the <h1> of the framed full header, then the inert compact bar that fades in; a product page: the sticky bar, no <h1> in it, no second bar; the compact bar square', () => {
  assert.match(problems(page({ header: FULL.replace(/<\/?h1[^>]*>/g, '') })), /full header: the plate link is not inside an <h1>/);
  assert.match(problems(page({ bar: '' })), /0 compact bar\(s\) \[data-shell="bar"\], expected 1 on the home page/);
  assert.match(problems(page({ bar: BAR.replace(' inert', '') })), /compact bar is not inert at the top of the page/);
  assert.match(problems(page({ bar: BAR.replace('shell-fade', 'shell-stick') })), /compact bar has not the shell-fade class/);
  assert.match(problems(page({ bar: BAR.replace(' aria-label="zUrp Embedded — home"', '') })), /compact bar: the plate link is named null, expected "zUrp Embedded — home"/);
  assert.match(problems(page({ bar: BAR.replace(MOTTO, '') })), /compact bar: 0 motto/);
  assert.match(problems(page({ bar: BAR.replace(TITLE, '') })), /compact bar: 0 title/);
  assert.match(problems(page({ bar: `<p>x</p>${BAR}` })), /compact bar is not right after the full header/);
  // The full header framed (rounded, the worn frame); the compact bar square, on either page.
  assert.match(problems(page({ header: FULL.replace('shell-ground shell-framed', 'shell-ground') })), /full header: its brown ground is not framed/);
  assert.match(problems(page({ bar: BAR.replace('class="shell-ground"', 'class="shell-ground shell-framed"') })), /compact bar: its brown ground is framed \(class shell-framed\), expected square/);
  assert.match(productProblems(productPage({ header: STICK.replace('class="shell-ground"', 'class="shell-ground shell-framed"') })), /header: its brown ground is framed/);
  // The home page's shell on a product page, and the other way round.
  assert.match(productProblems(productPage({ header: FULL, bar: BAR })), /header: 1 <h1> in it, expected none[\s\S]*shell-stick class[\s\S]*1 compact bar/);
  assert.match(productProblems(productPage({ header: STICK.replace('shell-stick', 'shell-fade') })), /header has not the shell-stick class/);
  assert.match(productProblems(productPage({ header: STICK.replace(' aria-label="zUrp Embedded — home"', '') })), /header: the plate link is named null/);
  assert.match(problems(page({ header: STICK, bar: '' })), /full header: the plate link is not inside an <h1>/);
});

test('4. the bands: under the full header a cream rule then orange, mustard, light brown, 10 px, parted by 2 px cream rules; under the bar 4 px of cream then the three, 5 px, touching; reversed right over the footer', () => {
  // The full header's bands under the bar, and the other way round.
  assert.match(problems(page({ header: FULL.replace(BANDS, BAR_BANDS) })), /full header: its bands are \[\["cream",4\],\["orange",5\],\["mustard",5\],\["brown-light",5\]\], expected \[\["cream",10\],\["orange",10\],\["cream",2\]/);
  assert.match(problems(page({ bar: BAR.replace(BAR_BANDS, BANDS) })), /compact bar: its bands are \[\["cream",10\][\s\S]*expected \[\["cream",4\]/);
  assert.match(productProblems(productPage({ header: STICK.replace(BAR_BANDS, BANDS) })), /header: its bands are/);
  // A cream rule missing — two bands touching —, a cream rule made transparent (a gap), a band without its height.
  assert.match(problems(page({ header: FULL.replace(' <div class="shell-band-cream shell-band-h2"></div>', '') })), /full header: its bands are \[\["cream",10\],\["orange",10\],\["mustard",10\]/);
  assert.match(problems(page({ header: FULL.replace('<div class="shell-band-cream shell-band-h2">', '<div class="shell-band-h2">') })), /full header: its bands are \[\["cream",10\],\["orange",10\],\[null,2\]/);
  assert.match(problems(page({ bar: BAR.replace('shell-band-orange shell-band-h5', 'shell-band-orange') })), /compact bar: its bands are \[\["cream",4\],\["orange",null\]/);
  assert.match(problems(page({ bar: BAR.replace(' <div class="shell-band-cream shell-band-h4"></div>', '') })), /compact bar: its bands are \[\["orange",5\]/);
  // Over the footer: reversed, the same cream rules, the cream rule over the footer.
  assert.match(problems(page({ footBands: FOOT_BANDS.replace('shell-band-brown-light shell-band-h10', 'shell-band-x shell-band-h10').replace('shell-band-orange shell-band-h10', 'shell-band-brown-light shell-band-h10').replace('shell-band-x', 'shell-band-orange') })), /footer's bands are \[\["orange",10\],\["cream",2\],\["mustard",10\],\["cream",2\],\["brown-light",10\],\["cream",10\]\]/);
  assert.match(problems(page({ footBands: FOOT_BANDS.replace(` ${fb('shell-band-cream shell-band-h10')}`, '') })), /footer's bands are .*, expected \[\["brown-light",10\],\["cream",2\],\["mustard",10\],\["cream",2\],\["orange",10\],\["cream",10\]\]/);
  assert.match(problems(page({ footBands: '' })), /0 footer band block/);
  assert.match(problems(page({ footBands: `${FOOT_BANDS}<p>x</p>` })), /not right over the footer/);
});

test('5. the footer: the framed brown ground; the filing line with its one link to the organisation, same tab; the owner; last in <body>', () => {
  assert.match(problems(page({ foot: footer().replace('shell-ground shell-framed shell-foot', 'shell-foot') })), /shell footer is not the framed brown ground/);
  assert.match(problems(page({ foot: footer().replace('shell-ground shell-framed shell-foot', 'shell-ground shell-foot') })), /shell footer is not the framed brown ground/);
  assert.match(problems(page({ foot: footer('Filed by') })), /footer's line says "Filed by zUrp Embedded"/);
  // A product page whose line lacks the product's name.
  assert.match(problems(page(), { ...WANT, filed: 'Basilisk · filed with zUrp Embedded' }), /footer's line says "Filed with zUrp Embedded", expected "Basilisk · filed with zUrp Embedded"/);
  assert.match(problems(page({ foot: footer().replace('https://github.com/zUrp-Embedded"', 'https://github.com/zUrp"') })), /footer's link goes to "https:\/\/github\.com\/zUrp"/);
  assert.match(problems(page({ foot: footer().replace('<a href=', '<a target="_blank" rel="noopener" href=') })), /opens elsewhere/);
  assert.match(problems(page({ foot: footer().replace(/<a [^>]*>zUrp Embedded<\/a>/, 'zUrp Embedded') })), /0 link\(s\) in the footer's line/);
  assert.match(problems(page({ foot: footer().replace('A zUrp Industries subsidiary', 'zUrp Industries') })), /owner says "zUrp Industries"/);
  assert.match(problems(page({ foot: `${footer()}<div class="z2-stamp">abc</div>` })), /not the last element of <body>/);
});

// The CSS of a page, as Astro minifies it: the layout's palette and page ground, the header's global
// rules (those of src/components/v2/SiteHeader.astro that the check reads), the footer's scoped ones;
// a media query written either way the minifier may write it. Every value the check reads is broken
// by a case of tests 6, 7, 8 or 12.
const CSS =
  ":root{--cream:#efe6d0;--ink:#2b1a0e;--brown:#4a2e1b;--brown-light:#7a4a26;--orange:#e8641b;--mustard:#d29a2c;--font-display:'Archivo','IBM Plex Sans',sans-serif;--font-mono:'IBM Plex Mono',monospace}" +
  'html{font-family:var(--font-body);background-color:var(--cream);background-image:url(/texture/papier-creme.webp);color:var(--ink)}' +
  '.shell-ground{position:relative;isolation:isolate;background-color:var(--brown);background-image:url(/texture/brun-rouille.webp);color:var(--cream)}' +
  '.shell-framed{border-radius:18px}' +
  '.shell-framed:after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;border:22px solid transparent;border-image-source:url(/texture/cadre-use.webp);border-image-slice:55;border-image-repeat:stretch}' +
  '.shell-bands{display:flex;flex-direction:column}' +
  '.shell-band-cream{background:var(--cream)}.shell-band-orange{background:var(--orange)}.shell-band-mustard{background:var(--mustard)}.shell-band-brown-light{background:var(--brown-light)}' +
  '.shell-band-h2{height:2px}.shell-band-h4{height:4px}.shell-band-h5{height:5px}.shell-band-h10{height:10px}' +
  '.shell-home{display:block;margin:0 auto;line-height:0}' +
  '.shell-title{margin:0;color:var(--cream);font-family:var(--font-display);font-stretch:125%;font-weight:900;line-height:1;text-transform:uppercase}' +
  '.shell-motto{margin:0;color:var(--cream);font-family:var(--font-mono);text-transform:uppercase;border-left:2px solid var(--cream)}' +
  '.shell-full{display:block;padding:12px max(12px,env(safe-area-inset-right,0px)) 0 max(12px,env(safe-area-inset-left,0px))}' +
  '.shell-full-inner{max-width:1240px;margin:0 auto;display:grid;grid-template-columns:minmax(280px,540px) 1fr auto;gap:28px}.shell-full-inner>*{opacity:calc(1 - var(--shell-p,0))}' +
  '.shell-full .shell-plate{filter:drop-shadow(0 2px 1px rgba(0,0,0,.55))}' +
  '.shell-full .shell-title{font-size:clamp(26px,3.5vw,52px);background-color:var(--cream);background-image:url(/texture/usure-lettres.webp);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:drop-shadow(0 0 .8px var(--cream)) drop-shadow(2px 2px 0 var(--ink))}' +
  '.shell-compact{top:0;left:0;right:0;z-index:50}' +
  '.shell-compact .shell-home{flex:none;width:168px;margin:0}.shell-compact .shell-title{flex:1;font-size:clamp(16px,2.6vw,34px)}.shell-compact .shell-motto{font-size:12px}.shell-stick{position:sticky}' +
  '.shell-fade{position:fixed;opacity:var(--shell-p,0);transform:translateY(calc((var(--shell-p,0) - 1)*12px));visibility:hidden}' +
  '.shell-fade.is-shown{visibility:visible}' +
  '@media (max-width:860px){.shell-full-inner{grid-template-columns:1fr;gap:14px}.shell-full .shell-motto{border-left:0;border-top:2px solid var(--cream)}}' +
  '@media (width<=640px){.shell-compact .shell-home{width:120px}.shell-compact .shell-motto{display:none}}' +
  '@media (forced-colors:active){.shell-full .shell-title{background-image:none;-webkit-text-fill-color:currentColor}}' +
  '@media (prefers-reduced-motion:reduce){.shell-fade{transform:none}}' +
  '.shell-foot-bands[data-astro-cid-x7k2m],.shell-foot[data-astro-cid-x7k2m]{margin-left:max(12px,env(safe-area-inset-left,0px));margin-right:max(12px,env(safe-area-inset-right,0px))}' +
  '.shell-foot[data-astro-cid-x7k2m]{margin-bottom:12px}' +
  '.shell-foot[data-astro-cid-x7k2m] a[data-astro-cid-x7k2m]{color:var(--cream)}' +
  '.tile[data-astro-cid-t]{border:1.5px solid var(--brown)}';
const css = (more = '', base = CSS) => shellStyleProblems(base + more, 'p').join('\n');

test('6. the CSS of the shell: the page on the paper over the cream; the brown ground on the rusty tile over the brown; the frame rounded with the worn border; the worn title; each band its colour and height; the bar sticky on a product page, fixed on the home page', () => {
  assert.equal(css(), '');
  // The page's ground.
  assert.match(css('', CSS.replace('background-image:url(/texture/papier-creme.webp);', '')), /the page's ground \(`html` background-image\) is null, expected the texture \/texture\/papier-creme\.webp/);
  assert.match(css('', CSS.replace('html{font-family:var(--font-body);background-color:var(--cream)', 'html{font-family:var(--font-body);background-color:var(--paper)')), /the page's ground \(`html`\) is null, expected cream #efe6d0/);
  // The brown ground: the token under the tile.
  assert.match(css('', CSS.replace('background-image:url(/texture/brun-rouille.webp);', '')), /brown ground of the shell \(`\.shell-ground` background-image\) is null, expected the texture \/texture\/brun-rouille\.webp/);
  assert.match(css('.shell-ground{background-color:#15171c}'), /brown ground of the shell \(`\.shell-ground`\) is "#15171c", expected brown #4a2e1b/);
  assert.match(css('', CSS.replace('background-color:var(--brown);', '')), /brown ground of the shell \(`\.shell-ground`\) is null, expected brown/);
  // The frame: rounded, the worn border-image on its ::after (written `:after` or `::after`).
  assert.match(css('', CSS.replace('.shell-framed{border-radius:18px}', '')), /the frame \(`\.shell-framed`\) has the radius null, expected rounded corners/);
  assert.match(css('.shell-framed{border-radius:0}'), /the frame \(`\.shell-framed`\) has the radius "0", expected rounded corners/);
  assert.match(css('', CSS.replace('border-image-source:url(/texture/cadre-use.webp);', '')), /the worn frame \(`\.shell-framed::after` border-image-source\) is null, expected the texture \/texture\/cadre-use\.webp/);
  assert.equal(css('', CSS.replace('.shell-framed:after{', '.shell-framed::after{')), '');
  // The title's worn letters.
  assert.match(css('', CSS.replace('background-image:url(/texture/usure-lettres.webp);', '')), /full header's title \(`\.shell-full \.shell-title` background-image\) is null, expected the texture \/texture\/usure-lettres\.webp/);
  assert.match(css('', CSS.replace('-webkit-background-clip:text;background-clip:text;', '')), /full header's title .* clips its ground to null, expected its letters/);
  // The bands' colours and heights.
  assert.match(css('', CSS.replace('.shell-band-mustard{background:var(--mustard)}', '.shell-band-mustard{background:var(--orange)}')), /mustard band .* is "#e8641b", expected mustard #d29a2c/);
  assert.match(css('', CSS.replace('--brown-light:#7a4a26', '--brown-light:#4a2e1b')), /brown-light band .* is "#4a2e1b"/);
  assert.match(css('', CSS.replace('.shell-band-cream{background:var(--cream)}', '.shell-band-cream{background:transparent}')), /cream band \(`\.shell-band-cream`\) is null, expected cream #efe6d0/);
  assert.match(css('', CSS.replace('.shell-band-h10{height:10px}', '.shell-band-h10{height:6px}')), /bands of `\.shell-band-h10` are "6px" high, expected 10px/);
  assert.match(css('', CSS.replace('.shell-band-h2{height:2px}', '')), /bands of `\.shell-band-h2` are null high, expected 2px/);
  // The bars.
  assert.match(css('', CSS.replace('.shell-stick{position:sticky}', '')), /compact bar \(`\.shell-stick`\) is null, expected position sticky/);
  assert.match(css('.shell-fade{position:absolute}'), /compact bar \(`\.shell-fade`\) is "absolute", expected position fixed/);
});

test('7. no rounded corner in the shell but the frame\'s: the compact bar, its ground, the plate link, the bands, the bare elements are square', () => {
  assert.match(css('.shell-home{border-radius:4px}'), /`\.shell-home` rounds a corner of the shell/);
  assert.match(css('.shell-ground{border-radius:18px}'), /`\.shell-ground` rounds a corner of the shell/);
  assert.match(css('.shell-compact .shell-ground{border-bottom-left-radius:8px}'), /`\.shell-compact \.shell-ground` rounds/);
  assert.match(css('.shell-compact{border-radius:0 0 8px 8px}'), /`\.shell-compact` rounds/);
  assert.match(css('.shell-band-orange{border-radius:2px}'), /`\.shell-band-orange` rounds/);
  assert.match(css('.shell-foot[data-astro-cid-x7k2m]{border-top-left-radius:4px}'), /`\.shell-foot\[data-astro-cid-x7k2m\]` rounds/);
  assert.match(css('a{border-radius:2px}'), /`a` rounds/);
  // On the frame, only the frame: not what lies in it.
  assert.match(css('.shell-framed .shell-home{border-radius:4px}'), /`\.shell-framed \.shell-home` rounds/);
  // The frame is rounded, its pseudo-elements follow it; a rounded corner elsewhere on the page is not the shell's.
  assert.equal(css('.shell-framed{border-radius:18px 18px 18px 18px}.shell-framed:before{border-radius:inherit}.shell-full .shell-framed{border-radius:20px}'), '');
  assert.equal(css('.tile[data-astro-cid-t]{border-radius:6px}.shell-compact{border-radius:0 0}'), '');
});

test('8. the grounds of the shell never fade: no opacity nor filter on the full header, the brown ground (its pseudo-elements too), the bands, the footer; the plate, the title, the motto may, and the compact bar as a whole', () => {
  // The fade of the first try, the one the human saw make the header pale: the opacity on the ground.
  assert.match(css('.shell-full{opacity:calc(1 - var(--shell-p,0))}'), /`\.shell-full` changes a ground of the shell \(opacity: calc\(1 - var\(--shell-p,0\)\)\)/);
  assert.match(css('header.shell-full[data-astro-cid-x]{opacity:.5}'), /`header\.shell-full\[data-astro-cid-x\]` changes a ground of the shell/);
  assert.match(css('.shell-ground{filter:opacity(.4)}'), /`\.shell-ground` changes a ground of the shell \(filter/);
  assert.match(css('.shell-full .shell-ground:before{opacity:.8}'), /`\.shell-full \.shell-ground:before` changes a ground of the shell/);
  // The framed ground, by its other class: the full header's and the footer's.
  assert.match(css('.shell-framed{opacity:.5}'), /`\.shell-framed` changes a ground of the shell \(opacity: \.5\)/);
  assert.match(css('.shell-framed{filter:opacity(.3)}'), /`\.shell-framed` changes a ground of the shell \(filter: opacity\(\.3\)\)/);
  assert.match(css('.shell-framed:after{opacity:.6}'), /`\.shell-framed:after` changes a ground of the shell/);
  assert.match(css('@media (min-width:640px){.x>.shell-full{backdrop-filter:blur(2px)}}'), /`\.x>\.shell-full` changes/);
  assert.match(css('header{opacity:.9}'), /`header` changes a ground of the shell/);
  // The cream between the bands, the bands, the footer.
  assert.match(css('.shell-band-cream{opacity:.5}'), /`\.shell-band-cream` changes a ground of the shell/);
  assert.match(css('.shell-full .shell-bands{mix-blend-mode:multiply}'), /`\.shell-full \.shell-bands` changes a ground of the shell/);
  assert.match(css('.shell-foot-bands[data-astro-cid-x7k2m]{opacity:.9}'), /`\.shell-foot-bands\[data-astro-cid-x7k2m\]` changes/);
  assert.match(css('.shell-foot[data-astro-cid-x7k2m]{opacity:.9}'), /`\.shell-foot\[data-astro-cid-x7k2m\]` changes/);
  assert.match(css('footer{filter:blur(1px)}'), /`footer` changes a ground of the shell/);
  // What fades is on the ground: its plate, its title, its motto; the compact bar fades as a whole.
  assert.equal(css('.shell-full .shell-plate{opacity:.5}.shell-full>.shell-full-inner{opacity:.2}.shell-full-inner{opacity:1}header .x{opacity:0}.shell-full .shell-title{filter:drop-shadow(0 0 .8px var(--cream))}.shell-fade{opacity:.3}'), '');
});

test('9. the bar\'s fade: over 100 px of scroll, ending when its bottom edge meets the full header\'s; a switch under prefers-reduced-motion', () => {
  assert.equal(FADE_SPAN, 100);
  // A 300 px full header, a 112 px bar: the bar's bottom meets the header's at 188 px of scroll.
  const at = (y, reduce) => fadeProgress(y, 300, 112, reduce);
  assert.deepEqual([0, 88, 138, 188, 400].map((y) => at(y)), [0, 0, 0.5, 1, 1]);
  assert.equal(at(87), 0);
  assert.ok(at(89) > 0 && at(89) < 0.02, `${at(89)}`);
  // While it is translucent, the bar lies over the header: the header's bottom edge on the screen
  // (300 - y) is never above the bar's (112).
  for (let y = 0; y <= 400; y++) if (at(y) > 0 && at(y) < 1) assert.ok(300 - y > 112, `at ${y} px, translucent over the cream`);
  // Reduced motion: nothing in between.
  assert.deepEqual([0, 138, 187, 188, 400].map((y) => at(y, true)), [0, 0, 0, 1, 1]);
  // A header hardly taller than the bar: the fade starts at the top of the page, still ends at the meeting point.
  assert.deepEqual([0, 20, 40].map((y) => fadeProgress(y, 152, 112)), [0, 0.5, 1]);
  // Inert below half-way: the bar takes no focus while it is mostly transparent.
  assert.equal(INERT_BELOW, 0.5);
});

test('10. the focus never falls on <body> under the bar: turning inert while it holds the focus, the bar hands it to the full header\'s plate first', () => {
  // The decision: the bar turns inert (under INERT_BELOW) while the focus is inside it.
  assert.equal(handsFocusBack(0, true), true, 'back at the top of the page (Home), the focus in the bar');
  assert.equal(handsFocusBack(0.49, true), true, 'just under the inert threshold');
  assert.equal(handsFocusBack(INERT_BELOW, true), false, 'at the threshold the bar is not inert: the focus stays in it');
  assert.equal(handsFocusBack(1, true), false, 'the bar shown: the focus stays in it');
  assert.equal(handsFocusBack(0, false), false, 'the focus elsewhere on the page: it is not moved');
  assert.equal(handsFocusBack(0.3, false), false);
  // Along a scroll back to the top (a 300 px header, a 112 px bar), the focus in the bar is handed
  // back exactly where the bar turns inert, never while it may still hold it.
  for (let y = 400; y >= 0; y--) {
    const p = fadeProgress(y, 300, 112);
    assert.equal(handsFocusBack(p, true), p < INERT_BELOW, `at ${y} px`);
  }
  // The page's script: the decision taken before the bar is hidden or made inert, the focus given to
  // the full header's plate (the link of [data-shell="home"] inside .shell-full), without a scroll.
  const source = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src/components/v2/SiteHeader.astro'), 'utf8');
  const script = source.match(/<script>([\s\S]*?)<\/script>/)[1];
  const call = script.search(/if \(handsFocusBack\(p, bar\.contains\(document\.activeElement\)\)\) plate\?\.focus\(\{ preventScroll: true \}\)/);
  assert.ok(call > 0, 'the script hands the focus back to the plate when handsFocusBack says so');
  assert.ok(call < script.indexOf("bar.toggleAttribute('inert'") && call < script.indexOf("bar.classList.toggle('is-shown'"), 'before the bar turns inert or hidden');
  assert.match(script, /const plate = full\?\.querySelector<HTMLElement>\('\[data-shell="home"\]'\)/, 'the plate of the full header');
});

test('11. the textures of the matter, the shell\'s and the blocks\': byte for byte the workshop\'s files (design/matiere/ of 2026-11-30)', () => {
  // The sha256 of the files the human's mock-up « Bureau chaleureux » v11 was validated with, written
  // here by hand: a texture retouched, re-exported or swapped fails.
  const WORKSHOP = {
    'brun-rouille.png': '73c323b7c338da4d459bacd996ad33d621361917ba7d43dc4a704c25a427a5d4',
    'papier-creme.png': 'd076bd6e80074ba94f9be15211e98f14c4844b446cf7132cd1c5183876433167',
    'cadre-use.png': '5917311ceeb29ef2432910bcba08f2ee2613acd31807234a3f13247d7a1f3f12',
    'usure-lettres.png': '52b5273b12c9be46829299a2f4520199e8c399cd9491f5c6bb95dd20842e7e5f',
    // The blocks' (ticket #28): design/matiere/p0/bandeau.png (1063 × 84, RGBA) and papier-carte.png (627 × 627, RGB).
    'bandeau.png': '4d6ab2323406ddb01ff460ee34d3f5b588ae25ebcd4a4bf870318c98ad0713b7',
    'papier-carte.png': '08324078a8f210b575b704f7c3eb3552b9f786646d438b4296fbdcd1cb0dbc5e',
  };
  const dir = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'src/assets/matiere');
  for (const [file, sha256] of Object.entries(WORKSHOP)) {
    assert.equal(createHash('sha256').update(readFileSync(resolve(dir, file))).digest('hex'), sha256, `src/assets/matiere/${file}`);
  }
});

test('12. the CSS of the shell\'s layout: 12 px of cream around the full header and the footer; the full header\'s three columns, stacked under 860 px; the title in Archivo 900 at 125 %; the motto behind its cream rule; the compact bar\'s plate 168 px (120 px under 640 px), its title 16 to 34 px over its smaller motto, hidden under 640 px', () => {
  const without = (from, to = '') => {
    assert.equal(CSS.split(from).length, 2, `once in the fixture: ${from}`);
    return css('', CSS.replace(from, to));
  };
  // The margins: the full header's padding, the footer's margins, written `12px` or kept off a notch.
  assert.match(without('.shell-full{display:block;padding:12px max(12px,env(safe-area-inset-right,0px)) 0 max(12px,env(safe-area-inset-left,0px))}', '.shell-full{display:block}'), /full header \(`\.shell-full` padding-top\) is null, expected 12 px[\s\S]*padding-left[\s\S]*padding-right/);
  assert.match(without('padding:12px max(12px,env(safe-area-inset-right,0px)) 0', 'padding:12px 0 0'), /full header \(`\.shell-full` padding-right\) is "0", expected 12 px/);
  assert.match(css('.shell-full{padding-top:4px}'), /full header \(`\.shell-full` padding-top\) is "4px"/);
  assert.match(without('.shell-foot[data-astro-cid-x7k2m]{margin-bottom:12px}'), /the footer \(`\.shell-foot` margin-bottom\) is null, expected 12 px/);
  assert.match(without('margin-left:max(12px,env(safe-area-inset-left,0px));margin-right', 'margin-right'), /the footer \(`\.shell-foot` margin-left\) is null[\s\S]*the footer's bands \(`\.shell-foot-bands` margin-left\) is null/);
  assert.match(css('.shell-foot-bands[data-astro-cid-x7k2m]{margin-inline:0}'), /footer's bands \(`\.shell-foot-bands` margin-left\) is "0"[\s\S]*margin-right\) is "0"/);
  assert.match(css('.shell-foot[data-astro-cid-x7k2m]{margin:0 auto}'), /footer \(`\.shell-foot` margin-left\) is "auto"[\s\S]*margin-bottom\) is "0"/);
  assert.equal(css('.shell-foot[data-astro-cid-x7k2m]{margin:0 12px 12px}.shell-full{padding:12px}'), '');
  // The three columns, the plate's first, up to 540 px; one under 860 px.
  assert.match(without('display:grid;grid-template-columns:minmax(280px,540px) 1fr auto;', 'display:flex;'), /columns \(`\.shell-full-inner` display\) are "flex", expected a grid[\s\S]*grid-template-columns\) are null, expected three/);
  assert.match(without('minmax(280px,540px) 1fr auto', 'minmax(280px,540px) 1fr'), /grid-template-columns\) are "minmax\(280px,540px\) 1fr", expected three, the plate's first, up to 540px/);
  assert.match(without('minmax(280px,540px) 1fr auto', 'minmax(280px,720px) 1fr auto'), /grid-template-columns\) are "minmax\(280px,720px\) 1fr auto", expected three/);
  assert.match(without('.shell-full-inner{grid-template-columns:1fr;gap:14px}', '.shell-full-inner{gap:14px}'), /under 860 px the full header's columns .* are null, expected one, stacked/);
  assert.match(without('.shell-full-inner{grid-template-columns:1fr;', '.shell-full-inner{grid-template-columns:1fr 1fr;'), /under 860 px .* are "1fr 1fr"/);
  assert.match(without('@media (max-width:860px)', '@media (max-width:900px)'), /under 860 px the full header's columns .* are null/);
  // The title: Archivo, 900, 125 % (or `expanded`, as a minifier writes it), on both headers.
  assert.match(without('font-weight:900;'), /the title \(`\.shell-full \.shell-title`, or `\.shell-title`\) has the font-weight null, expected 900[\s\S]*`\.shell-compact \.shell-title`, or `\.shell-title`\) has the font-weight null/);
  assert.match(css('.shell-compact .shell-title{font-weight:800}'), /title \(`\.shell-compact \.shell-title`, or `\.shell-title`\) has the font-weight "800", expected 900/);
  assert.match(without('font-stretch:125%;', 'font-stretch:112%;'), /has the font-stretch "112%", expected 125%/);
  assert.match(css('.shell-full .shell-title{font-family:var(--font-mono)}'), /title \(`\.shell-full \.shell-title`, or `\.shell-title`\) has the font-family "'ibm plex mono',monospace", expected Archivo/);
  assert.equal(css('', CSS.replace('font-stretch:125%;', 'font-stretch:expanded;')), '');
  // The motto's cream rule, on its left.
  assert.match(without('border-left:2px solid var(--cream)}'), /motto \(`\.shell-full \.shell-motto`, or `\.shell-motto`\) has the border-left null, expected a cream rule, 2px solid #efe6d0/);
  assert.match(without('border-left:2px solid var(--cream)}', 'border-left:2px solid var(--mustard)}'), /border-left "2px solid #d29a2c", expected a cream rule/);
  assert.match(css('.shell-full .shell-motto{border:0}'), /border-left "0", expected a cream rule/);
  // The compact bar's plate: 168 px, 120 px under 640 px.
  assert.match(css('.shell-compact .shell-home{width:200px}'), /compact bar's plate \(`\.shell-compact \.shell-home` width\) is "200px", expected 168px/);
  assert.match(without('.shell-compact .shell-home{width:120px}'), /compact bar's plate \(`\.shell-compact \.shell-home` width\) under 640 px is null, expected 120px/);
  assert.match(css('@media (width<=640px){.shell-compact .shell-home{width:168px}}'), /under 640 px is "168px", expected 120px/);
  // Its title 16 to 34 px, larger than its motto; its motto hidden under 640 px only.
  assert.match(css('.shell-compact .shell-title{font-size:clamp(12px,2vw,28px)}'), /compact bar's title \(`\.shell-compact \.shell-title` font-size\) is "clamp\(12px,2vw,28px\)", expected 16 to 34 px/);
  assert.match(css('.shell-compact .shell-motto{font-size:18px}'), /compact bar's motto \(`\.shell-compact \.shell-motto` font-size "18px"\) is not smaller than its title/);
  assert.match(without('.shell-compact .shell-motto{display:none}'), /under 640 px the compact bar's motto \(`\.shell-compact \.shell-motto` display\) is null, expected none/);
  assert.match(css('@media (width<=640px){.shell-compact .shell-motto{display:block}}'), /under 640 px the compact bar's motto .* is "block", expected none/);
  assert.match(css('.shell-compact .shell-motto{display:none}'), /compact bar's motto \(`\.shell-compact \.shell-motto`\) is hidden on every screen/);
});

test('13. nothing between the bands, and the brown ground never anything but the brown under its tile: no gap, padding nor margin parting the bands; no rule, under any selector or media query, giving the ground another background', () => {
  // A gap between the bands: the page's paper would show through.
  assert.match(css('.shell-bands{gap:3px}'), /`\.shell-bands` parts the bands \(gap: 3px\)/);
  assert.match(css('.shell-full .shell-bands{row-gap:2px}'), /`\.shell-full \.shell-bands` parts the bands \(row-gap: 2px\)/);
  assert.match(css('.shell-foot-bands[data-astro-cid-x7k2m]{padding-top:4px}'), /`\.shell-foot-bands\[data-astro-cid-x7k2m\]` parts the bands \(padding-top: 4px\)/);
  assert.match(css('.shell-band-orange{margin-bottom:2px}'), /`\.shell-band-orange` parts the bands \(margin-bottom: 2px\)/);
  assert.match(css('.shell-compact .shell-band-h5{margin:1px 0}'), /`\.shell-compact \.shell-band-h5` parts the bands \(margin: 1px 0\)/);
  assert.match(css('@media (width<=640px){.shell-band-cream{margin-top:1px}}'), /`\.shell-band-cream` parts the bands/);
  // Nothing: a gap of 0 or normal, a margin of 0; the footer's bands set in the page by their own margin.
  assert.equal(css('.shell-bands{gap:0;row-gap:normal;padding:0}.shell-band-orange{margin:0}'), '');
  // The brown ground made transparent, or of another colour, or its tile dropped — by a more specific
  // selector, by its other class, under a media query.
  assert.match(css('.shell-full .shell-ground{background-color:transparent}'), /`\.shell-full \.shell-ground` changes the brown ground \(background-color: transparent\), expected the brown #4a2e1b/);
  assert.match(css('@media (max-width:860px){.shell-full .shell-ground{background-color:transparent}}'), /`\.shell-full \.shell-ground` \(@media \(max-width:860px\)\) changes the brown ground/);
  assert.match(css('.shell-framed{background-color:var(--orange)}'), /`\.shell-framed` changes the brown ground \(background-color: var\(--orange\)\)/);
  assert.match(css('.shell-foot[data-astro-cid-x7k2m]{background-image:none}'), /`\.shell-foot\[data-astro-cid-x7k2m\]` changes the brown ground \(background-image: none\)/);
  assert.match(css('.shell-ground{background:var(--brown)}'), /`\.shell-ground` changes the brown ground \(background: var\(--brown\)\)/);
  // The brown under the tile, written again; the frame's pseudo-element is not the ground.
  assert.equal(css('.shell-compact .shell-ground{background:var(--brown) url(/texture/brun-rouille.webp)}.shell-framed{background-color:var(--brown)}'), '');
});
