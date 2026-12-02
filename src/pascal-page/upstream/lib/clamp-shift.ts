/** AppFront addition (P55, G5-09): keep a floating bar inside the window. */
const EDGE = 8
const TOP_RESERVED = 64 // viewer top toolbar
const BOTTOM_RESERVED = 72 // bottom tool bar

/** Action bars rendered by drei <Html> next to the selection (node + quick-action menus, one or many objects). */
export const ACTION_BAR_SELECTOR = [
  'div.pointer-events-auto.flex.items-center.gap-1.rounded-lg.border.p-1.shadow-xl',
  'div.pointer-events-auto.mt-1.inline-flex.w-max.rounded-lg.border.shadow-md',
].join(',')

/** Pixel shift that brings `rect` inside the window margins (0 when it already fits). */
export function clampShift(
  rect: { left: number; right: number; top: number; bottom: number },
  width: number,
  height: number,
): { dx: number; dy: number } {
  const dx =
    rect.left < EDGE ? EDGE - rect.left : rect.right > width - EDGE ? width - EDGE - rect.right : 0
  const dy =
    rect.top < TOP_RESERVED
      ? TOP_RESERVED - rect.top
      : rect.bottom > height - BOTTOM_RESERVED
        ? height - BOTTOM_RESERVED - rect.bottom
        : 0
  return { dx, dy }
}

type Box = { left: number; right: number; top: number; bottom: number }

/**
 * AppFront addition (pascal-polish): shift that keeps `rect` clear of `obstacle` (with `gap`) when they
 * overlap on both axes. Prefer moving right; if that would leave the window (`width`), drop below instead.
 * Used to keep the centred help pill off the floor card.
 */
export function clearOfShift(rect: Box, obstacle: Box, width: number, gap = 12): { dx: number; dy: number } {
  const overlapY = rect.top < obstacle.bottom && rect.bottom > obstacle.top
  const overlapX = rect.left < obstacle.right + gap && rect.right > obstacle.left
  if (!overlapY || !overlapX) return { dx: 0, dy: 0 }
  const dx = obstacle.right + gap - rect.left
  return rect.right + dx <= width - EDGE ? { dx, dy: 0 } : { dx: 0, dy: obstacle.bottom + gap - rect.top }
}

/** Smallest box holding `box` and every `extra` (pascal-polish: floor card plus its outside "+" dots). */
export function unionBox(box: Box, extras: readonly Box[]): Box {
  return extras.reduce<Box>(
    (acc, r) => ({
      left: Math.min(acc.left, r.left),
      right: Math.max(acc.right, r.right),
      top: Math.min(acc.top, r.top),
      bottom: Math.max(acc.bottom, r.bottom),
    }),
    { left: box.left, right: box.right, top: box.top, bottom: box.bottom },
  )
}

/**
 * UX-R5 UX-01: how often the DOM overlays (action bars, help pill) are re-measured. Each pass reads
 * `getBoundingClientRect`, which forces a layout while drei `<Html>` labels move every frame;
 * doing it every frame made orbit/zoom stall on slow renderers. Five times a second is enough
 * for a bar to catch up after the camera stops.
 */
export const LAYOUT_POLL_MS = 200

/** Runs `fn` every `LAYOUT_POLL_MS` while the tab is visible; returns the stop function. */
export function pollLayout(fn: () => void, every = LAYOUT_POLL_MS): () => void {
  fn()
  const id = setInterval(() => {
    if (typeof document === 'undefined' || !document.hidden) fn()
  }, every)
  return () => clearInterval(id)
}

/**
 * BUG-11: which room labels stay visible — in order, a label that overlaps one already kept is dropped. Dropped labels
 * come back on the next poll once zooming in gives them room.
 */
export function keptLabels(boxes: readonly Box[]): boolean[] {
  const kept: Box[] = []
  return boxes.map((box) => {
    const clash = kept.some((k) => box.left < k.right && k.left < box.right && box.top < k.bottom && k.top < box.bottom)
    if (!clash) kept.push(box)
    return !clash
  })
}
