/**
 * The horizontal frame of every project page under the app header: content 1280 px wide at most, centred,
 * with a 16 / 24 / 32 px side gutter (BUG-90).
 *
 * Each page used to set its own `max-w-[1280px]` or `max-w-[1344px]` with `px-4`/`px-6`/`px-8`, and `mx-auto`
 * centres in the scroll box, which is 15 px narrower when the page scrolls. So the title sat 73-120 px from
 * the window edge depending on the step, and jumped on every step change. The centring here measures `100vw`
 * (the window, scrollbar included), so the left edge is the same with or without a scrollbar.
 * Vertical padding stays with each page.
 */
export const PAGE_FRAME = 'w-full px-4 sm:px-6 lg:px-[max(2rem,calc((100vw_-_1280px)/2_+_2rem))]';
