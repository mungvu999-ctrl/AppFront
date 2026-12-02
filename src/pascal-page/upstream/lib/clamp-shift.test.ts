import { describe, expect, it, vi } from 'vitest'
import { clampShift, clearOfShift, keptLabels, pollLayout, unionBox } from './clamp-shift'

describe('clampShift (G5-09)', () => {
  it('leaves a bar that fits alone', () => {
    expect(clampShift({ left: 100, right: 300, top: 200, bottom: 240 }, 1440, 900)).toEqual({
      dx: 0,
      dy: 0,
    })
  })
  it('pulls a bar back from the right and bottom edges', () => {
    expect(clampShift({ left: 1400, right: 1600, top: 860, bottom: 900 }, 1440, 900)).toEqual({
      dx: -168,
      dy: -72,
    })
  })
  it('pushes a bar off the left edge and below the top toolbar', () => {
    expect(clampShift({ left: -50, right: 150, top: 10, bottom: 50 }, 1024, 768)).toEqual({
      dx: 58,
      dy: 54,
    })
  })
})

describe('clearOfShift (pascal-polish)', () => {
  const card = { left: 356, right: 486, top: 56, bottom: 94 }
  it('pushes an overlapping pill right of the card plus the gap', () => {
    expect(clearOfShift({ left: 330, right: 690, top: 56, bottom: 88 }, card, 1024)).toEqual({ dx: 168, dy: 0 })
  })
  it('drops the pill below the card when moving right would leave the window', () => {
    expect(clearOfShift({ left: 330, right: 690, top: 56, bottom: 88 }, card, 768)).toEqual({ dx: 0, dy: 50 })
  })
  it('leaves a pill that is already clear or on another row', () => {
    expect(clearOfShift({ left: 540, right: 900, top: 56, bottom: 88 }, card, 1440)).toEqual({ dx: 0, dy: 0 })
    expect(clearOfShift({ left: 330, right: 690, top: 120, bottom: 150 }, card, 1440)).toEqual({ dx: 0, dy: 0 })
  })
})

describe('unionBox (pascal-polish)', () => {
  it('grows the floor card over its outside "+" dot so the 768 px banner clears it too', () => {
    const card = { left: 68, right: 200, top: 56, bottom: 94 }
    const plus = { left: 208, right: 232, top: 63, bottom: 87 }
    const grown = unionBox(card, [plus])
    expect(grown).toEqual({ left: 68, right: 232, top: 56, bottom: 94 })
    // banner at 768 px (left 212, right 596): the card alone misses the "+", the grown box does not
    const banner = { left: 212, right: 596, top: 56, bottom: 88 }
    expect(clearOfShift(banner, grown, 768)).toEqual({ dx: 32, dy: 0 })
  })
})

describe('pollLayout (UX-01)', () => {
  it('runs at once, then on each tick, and stops when told', () => {
    vi.useFakeTimers()
    const fn = vi.fn()
    const stop = pollLayout(fn, 100)
    expect(fn).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(350)
    expect(fn).toHaveBeenCalledTimes(4)
    stop()
    vi.advanceTimersByTime(500)
    expect(fn).toHaveBeenCalledTimes(4)
    vi.useRealTimers()
  })
})

describe('keptLabels (BUG-11)', () => {
  it('drops a label that overlaps one already kept, keeps the rest', () => {
    const box = (left: number, top: number) => ({ left, right: left + 60, top, bottom: top + 30 })
    expect(keptLabels([box(0, 0), box(30, 10), box(100, 0), box(0, 40)])).toEqual([true, false, true, true])
  })

  it('edges that only touch do not clash', () => {
    expect(keptLabels([{ left: 0, right: 10, top: 0, bottom: 10 }, { left: 10, right: 20, top: 0, bottom: 10 }])).toEqual([true, true])
  })
})
