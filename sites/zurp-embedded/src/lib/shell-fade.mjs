// The fade of the home page's compact bar (src/components/v2/SiteHeader.astro): how far it has come
// in, from 0 (invisible, inert) to 1 (shown, fixed on top), for a scroll position.
//
// THE WINDOW. The bar fades in over FADE_SPAN px of scroll, and the fade ENDS when the bar's bottom
// edge meets the full header's: at `fullHeight - barHeight`. Before that point the full header's
// bottom is lower on the screen than the bar's, so the bar, translucent while it fades, only ever lies
// over the header's brown, never over the cream of the page (the full header is the first thing of
// the page, its top at the top of the document). Under prefers-reduced-motion it switches at that same
// point, with no fade.
//
// THE FOCUS. The bar holds no focus while it is inert. When it turns inert again while it holds the
// focus — back at the top of the page by the `Home` key or a scroll —, the browser would drop the
// focus on <body> and the next Tab would skip the full header's plate (WCAG 2.4.3, the linbench audit
// of 2026-11-30): the page's script first hands the focus to that plate, the link to the same place
// (`handsFocusBack`), then makes the bar inert.
//
// No import, no DOM: the page's script passes the measures, and test/shell.test.mjs calls it as is.

/** The length of the fade, in px of scroll. */
export const FADE_SPAN = 100;

/** Under this progress the bar is inert: no focus, no pointer (the full header's plate is still the link). */
export const INERT_BELOW = 0.5;

/**
 * The bar's progress, 0 to 1, rounded to the thousandth.
 * @param {number} scrollY the page's scroll position, px
 * @param {number} fullHeight the full header's height (bands included), px
 * @param {number} barHeight the compact bar's height (bands included), px
 * @param {boolean} [reduce] prefers-reduced-motion: a switch, not a fade
 * @returns {number}
 */
export function fadeProgress(scrollY, fullHeight, barHeight, reduce = false) {
  const end = Math.max(1, fullHeight - barHeight);
  if (reduce) return scrollY >= end ? 1 : 0;
  const start = Math.max(0, end - FADE_SPAN);
  const p = Math.min(1, Math.max(0, (scrollY - start) / (end - start)));
  return Math.round(p * 1000) / 1000;
}

/**
 * Whether painting `progress` must first hand the focus back to the full header's plate: the bar
 * turns inert (under INERT_BELOW) while it holds the focus.
 * @param {number} progress the bar's progress about to be painted (fadeProgress)
 * @param {boolean} barHoldsFocus the focused element is inside the bar
 * @returns {boolean}
 */
export function handsFocusBack(progress, barHoldsFocus) {
  return barHoldsFocus === true && progress < INERT_BELOW;
}
