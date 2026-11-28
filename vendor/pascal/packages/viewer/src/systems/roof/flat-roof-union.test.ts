// @ts-expect-error - bun:test is provided by the Bun runtime; viewer does not
// include Bun globals in its package tsconfig.
import { describe, expect, test } from 'bun:test'
import { type PlanRect, type PrismFace, rectUnionPrismFaces } from './flat-roof-union'

const HEIGHT = 0.1

/** Outward normal of a quad (not normalized): its length is the quad's area. */
function normal(face: PrismFace): [number, number, number] {
  const [a, b, , d] = face as [
    PrismFace[number],
    PrismFace[number],
    PrismFace[number],
    PrismFace[number],
  ]
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const
  const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
}

/** Areas of the faces looking up, looking down, and sideways. */
function areas(rects: PlanRect[], holes: PlanRect[] = []) {
  let top = 0
  let bottom = 0
  let side = 0
  for (const face of rectUnionPrismFaces(rects, 0, HEIGHT, holes)) {
    const [nx, ny, nz] = normal(face)
    if (ny > 1e-9) top += ny
    else if (ny < -1e-9) bottom -= ny
    else side += Math.hypot(nx, nz)
  }
  return { top, bottom, side }
}

describe('rectUnionPrismFaces', () => {
  test('an L of two overlapping rectangles is one solid', () => {
    const body = { minX: 0, maxX: 10, minZ: 0, maxZ: 4 }
    const wing = { minX: 0, maxX: 4, minZ: 0, maxZ: 9 }
    const { top, bottom, side } = areas([body, wing])

    // 40 + 36 - 16 shared; the outline is 10 + 4 + 6 + 5 + 4 + 9 = 38 long.
    expect(top).toBeCloseTo(60, 9)
    expect(bottom).toBeCloseTo(60, 9)
    // Exactly the outline: no wall is left standing inside the overlap.
    expect(side).toBeCloseTo(38 * HEIGHT, 9)
  })

  test('rectangles that only touch leave no wall between them', () => {
    const left = { minX: 0, maxX: 4, minZ: 0, maxZ: 4 }
    const right = { minX: 4, maxX: 8, minZ: 0, maxZ: 4 }

    expect(areas([left, right]).side).toBeCloseTo(24 * HEIGHT, 9)
  })

  test('a courtyard keeps its inner walls', () => {
    const ring = [
      { minX: 0, maxX: 10, minZ: 0, maxZ: 4 },
      { minX: 0, maxX: 10, minZ: 6, maxZ: 10 },
      { minX: 0, maxX: 4, minZ: 0, maxZ: 10 },
      { minX: 6, maxX: 10, minZ: 0, maxZ: 10 },
    ]
    const { top, side } = areas(ring)

    expect(top).toBeCloseTo(96, 9)
    expect(side).toBeCloseTo((40 + 8) * HEIGHT, 9)
  })

  test('holes carve a band around the outline', () => {
    const outer = { minX: 0, maxX: 10, minZ: 0, maxZ: 10 }
    const inner = { minX: 1, maxX: 9, minZ: 1, maxZ: 9 }
    const { top, side } = areas([outer], [inner])

    expect(top).toBeCloseTo(36, 9)
    expect(side).toBeCloseTo((40 + 32) * HEIGHT, 9)
  })

  test('edges a hair apart are one grid line', () => {
    const first = { minX: 0, maxX: 4, minZ: 0, maxZ: 4 }
    const second = { minX: 4 + 1e-9, maxX: 8, minZ: 1e-9, maxZ: 4 }

    expect(areas([first, second]).side).toBeCloseTo(24 * HEIGHT, 6)
  })

  test('the real three-slab roof that froze the CSG union builds at once', () => {
    // Drawing set DS-267, roof-local metres, slabs already grown by wallThickness / 2.
    const slabs = [
      { minX: -9.1135, maxX: 9.1135, minZ: 1.787, maxZ: 5.696 },
      { minX: -0.4835, maxX: 2.4245, minZ: -2.528, maxZ: 5.696 },
      { minX: -0.4835, maxX: 1.2355, minZ: -5.696, maxZ: 5.696 },
    ]
    const started = performance.now()
    const { top, bottom } = areas(slabs)

    expect(performance.now() - started).toBeLessThan(100)
    expect(top).toBeGreaterThan(18.227 * 3.909)
    expect(top).toBeCloseTo(bottom, 9)
  })

  test('no rectangles, no faces', () => {
    expect(rectUnionPrismFaces([], 0, HEIGHT)).toEqual([])
  })
})
