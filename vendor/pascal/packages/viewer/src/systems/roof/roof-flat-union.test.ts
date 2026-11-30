import { afterEach, describe, expect, spyOn, test } from 'bun:test'
import {
  type AnyNode,
  LevelNode,
  nodeRegistry,
  RoofNode,
  RoofSegmentNode,
} from '@pascal-app/core'
import * as THREE from 'three'
import { Evaluator } from 'three-bvh-csg'
import { buildFlatRoofUnionGeometry } from './roof-system'

// Two 4 m × 4 m flat slabs side by side along X, seam at x = 0. Schema defaults: wall 0.1,
// deck 0.1, shingles 0.05, overhang 0.3 — so the deck reaches 0.35 past each footprint.
const SHINGLE_TOP = 0.15
const DECK_BASE = 0.05
const SLAB_AREA = 8.7 * 4.7
const CUTTER = 'test-roof-cutter'

type Fixture = {
  roof: RoofNode
  segments: RoofSegmentNode[]
  nodes: Record<string, AnyNode>
}

function flatRoof(
  segmentPatch: Partial<RoofSegmentNode> = {},
  cutters: { id: string; segment: 0 | 1; center: [number, number]; throws?: boolean }[] = [],
): Fixture {
  const level = LevelNode.parse({ id: 'level_flat', type: 'level', children: ['roof_flat'] })
  const roof = RoofNode.parse({
    id: 'roof_flat',
    type: 'roof',
    parentId: level.id,
    children: ['rseg_a', 'rseg_b'],
  })
  const segments = (['rseg_a', 'rseg_b'] as const).map((id, i) =>
    RoofSegmentNode.parse({
      id,
      type: 'roof-segment',
      parentId: roof.id,
      roofType: 'flat',
      width: 4,
      depth: 4,
      wallHeight: 0,
      pitch: 0,
      position: [i === 0 ? -2 : 2, 0, 0],
      children: cutters.filter((c) => c.segment === i).map((c) => c.id),
      ...segmentPatch,
    }),
  )
  const nodes: Record<string, AnyNode> = { [level.id]: level, [roof.id]: roof }
  for (const segment of segments) nodes[segment.id] = segment
  for (const c of cutters) {
    nodes[c.id] = {
      id: c.id,
      type: CUTTER,
      parentId: segments[c.segment]!.id,
      metadata: { center: c.center, throws: c.throws === true },
    } as unknown as AnyNode
  }
  return { roof, segments, nodes }
}

/** A registry kind cutting a 1 m box through the deck at `metadata.center` (segment frame). */
function registerCutter() {
  const get = nodeRegistry.get.bind(nodeRegistry)
  return spyOn(nodeRegistry, 'get').mockImplementation(((kind: string) => {
    if (kind !== CUTTER) return get(kind)
    return {
      capabilities: {
        roofAccessory: {
          buildCut: (child: { metadata: { center: [number, number]; throws: boolean } }) => {
            if (child.metadata.throws) throw new Error('cut failed')
            const [x, z] = child.metadata.center
            return new THREE.BoxGeometry(1, 1, 1).translate(x, 0.1, z)
          },
        },
      },
    }
  }) as typeof nodeRegistry.get)
}

const build = ({ roof, segments, nodes }: Fixture) =>
  buildFlatRoofUnionGeometry(roof, segments, nodes)

function triangles(geometry: THREE.BufferGeometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const position = flat.getAttribute('position')
  const groups = flat.groups.length
    ? flat.groups
    : [{ start: 0, count: position.count, materialIndex: 0 }]
  const out: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; material: number }[] = []
  for (const group of groups) {
    for (let i = group.start; i < group.start + group.count; i += 3) {
      out.push({
        a: new THREE.Vector3().fromBufferAttribute(position, i),
        b: new THREE.Vector3().fromBufferAttribute(position, i + 1),
        c: new THREE.Vector3().fromBufferAttribute(position, i + 2),
        material: group.materialIndex ?? 0,
      })
    }
  }
  if (flat !== geometry) flat.dispose()
  return out
}

const faceNormal = (t: { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3 }) =>
  new THREE.Vector3().subVectors(t.b, t.a).cross(new THREE.Vector3().subVectors(t.c, t.a))

/** Area of the upward faces at the shingle top: the visible roof surface. */
function topArea(geometry: THREE.BufferGeometry) {
  return triangles(geometry)
    .filter((t) => [t.a, t.b, t.c].every((v) => Math.abs(v.y - SHINGLE_TOP) < 1e-6))
    .reduce((sum, t) => {
      const n = faceNormal(t)
      return n.y > 0 ? sum + n.length() / 2 : sum
    }, 0)
}

function hitsRoof(geometry: THREE.BufferGeometry, x: number, z: number) {
  const materials = Array.from(
    { length: 4 },
    () => new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  )
  const mesh = new THREE.Mesh(geometry, materials)
  const ray = new THREE.Raycaster(new THREE.Vector3(x, 5, z), new THREE.Vector3(0, -1, 0))
  const hits = ray.intersectObject(mesh)
  for (const m of materials) m.dispose()
  return hits.length > 0
}

let restore: (() => void) | undefined
afterEach(() => {
  restore?.()
  restore = undefined
})

describe('buildFlatRoofUnionGeometry (NO-683)', () => {
  test('merges two flat slabs without CSG: bounds, outward normals and material groups', () => {
    const geometry = build(flatRoof())
    expect(geometry).not.toBeNull()
    if (!geometry) return
    try {
      geometry.computeBoundingBox()
      const box = geometry.boundingBox!
      expect(box.min.x).toBeCloseTo(-4.35, 6)
      expect(box.max.x).toBeCloseTo(4.35, 6)
      expect(box.min.z).toBeCloseTo(-2.35, 6)
      expect(box.max.z).toBeCloseTo(2.35, 6)
      expect(box.min.y).toBeCloseTo(0, 6) // the wall plate
      expect(box.max.y).toBeCloseTo(SHINGLE_TOP, 6)

      // Closed prisms with outward winding: the signed volume is the sum of the layers.
      // Shingles and deck: 40.89 m² × 0.05 m each; plate: (8.1×4.1 − 2×3.9×3.9) × 0.05.
      const tris = triangles(geometry)
      const volume = tris.reduce(
        (sum, t) => sum + t.a.dot(new THREE.Vector3().crossVectors(t.b, t.c)) / 6,
        0,
      )
      expect(volume).toBeCloseTo(2 * SLAB_AREA * 0.05 + (8.1 * 4.1 - 2 * 3.9 * 3.9) * 0.05, 6)

      // Slot 3 is exactly the upward shingle surface; the rest is slot 0 (underside, plate) or 1.
      const materials = new Set(tris.map((t) => t.material))
      expect([...materials].sort()).toEqual([0, 1, 3])
      for (const t of tris) {
        const n = faceNormal(t).normalize()
        if (t.material === 3) {
          expect(n.y).toBeCloseTo(1, 6)
          expect(t.a.y).toBeCloseTo(SHINGLE_TOP, 6)
        }
        // Slot 0 is the underside; it faces up only on the plate, hidden under the deck.
        if (t.material === 0 && n.y > 0.02) {
          expect(Math.max(t.a.y, t.b.y, t.c.y)).toBeLessThanOrEqual(DECK_BASE + 1e-6)
        }
        if (n.y > 0.5 && t.a.y > SHINGLE_TOP - 1e-6) expect(t.material).toBe(3)
      }
      expect(topArea(geometry)).toBeCloseTo(SLAB_AREA, 4)
    } finally {
      geometry.dispose()
    }
  })

  test('fascia boards join as slot 2 and widen the bounds by the board', () => {
    const geometry = build(flatRoof({ fascia: true }))
    expect(geometry).not.toBeNull()
    if (!geometry) return
    try {
      geometry.computeBoundingBox()
      expect(geometry.boundingBox!.max.x).toBeCloseTo(4.35 - 0.002 + 0.019, 6)
      expect(geometry.boundingBox!.min.y).toBeCloseTo(0.1 - 0.184, 6)
      expect(new Set(triangles(geometry).map((t) => t.material)).has(2)).toBe(true)
    } finally {
      geometry.dispose()
    }
  })

  test('falls back to the CSG path (null) for shapes the union does not cover', () => {
    const { roof, segments, nodes } = flatRoof()
    expect(buildFlatRoofUnionGeometry(roof, segments.slice(0, 1), nodes)).toBeNull()
    expect(build(flatRoof({ roofType: 'gable', pitch: 30 }))).toBeNull()

    const trimmed = flatRoof()
    trimmed.segments[1] = RoofSegmentNode.parse({ ...trimmed.segments[1], trim: { left: 1 } })
    expect(build(trimmed)).toBeNull()

    const mixedShell = flatRoof()
    mixedShell.segments[1] = { ...mixedShell.segments[1]!, wallShell: 'omit' }
    expect(build(mixedShell)).toBeNull()

    const mixedFascia = flatRoof()
    mixedFascia.segments[1] = { ...mixedFascia.segments[1]!, fascia: true }
    expect(build(mixedFascia)).toBeNull()
  })

  test('falls back when another roof on the level reaches it, not when it is far away', () => {
    const withNeighbour = (x: number) => {
      const fixture = flatRoof()
      const level = fixture.nodes.level_flat as LevelNode
      fixture.nodes.level_flat = { ...level, children: ['roof_flat', 'roof_other'] } as AnyNode
      fixture.nodes.roof_other = RoofNode.parse({
        id: 'roof_other',
        type: 'roof',
        parentId: level.id,
        position: [x, 0, 0],
        children: ['rseg_other'],
      })
      fixture.nodes.rseg_other = RoofSegmentNode.parse({
        id: 'rseg_other',
        type: 'roof-segment',
        parentId: 'roof_other',
        roofType: 'gable',
        width: 4,
        depth: 4,
      })
      return fixture
    }
    // 4.35 (deck) + 2 (half its width) + its eaves: 6.5 m apart still touches, 20 m does not.
    expect(build(withNeighbour(6.5))).toBeNull()
    const far = build(withNeighbour(20))
    expect(far).not.toBeNull()
    far?.dispose()
  })
})

describe('buildFlatRoofUnionGeometry accessory cuts (NO-684)', () => {
  test('a cut leaves a real hole: less top surface, and a ray through it misses', () => {
    const cutter = registerCutter()
    restore = () => cutter.mockRestore()
    const geometry = build(flatRoof({}, [{ id: 'cut_a', segment: 0, center: [0, 0] }]))
    expect(geometry).not.toBeNull()
    if (!geometry) return
    try {
      expect(topArea(geometry)).toBeCloseTo(SLAB_AREA - 1, 4)
      expect(hitsRoof(geometry, -2, 0)).toBe(false)
      expect(hitsRoof(geometry, -2, 1.2)).toBe(true)
      expect(hitsRoof(geometry, 2, 0)).toBe(true)
    } finally {
      geometry.dispose()
    }
  })

  test('a cut on the seam between two slabs goes through both', () => {
    const cutter = registerCutter()
    restore = () => cutter.mockRestore()
    // Segment A's frame is centred at x = −2: x = +2 there is the seam.
    const geometry = build(flatRoof({}, [{ id: 'cut_seam', segment: 0, center: [2, 0] }]))
    expect(geometry).not.toBeNull()
    if (!geometry) return
    try {
      expect(topArea(geometry)).toBeCloseTo(SLAB_AREA - 1, 4)
      expect(hitsRoof(geometry, -0.3, 0)).toBe(false)
      expect(hitsRoof(geometry, 0.3, 0)).toBe(false)
      expect(hitsRoof(geometry, 0.3, 1.2)).toBe(true)
    } finally {
      geometry.dispose()
    }
  })

  test('without a wall shell the plate is neither built nor carved', () => {
    const cutter = registerCutter()
    restore = () => cutter.mockRestore()
    const evaluate = spyOn(Evaluator.prototype, 'evaluate')
    try {
      const walled = build(flatRoof({}, [{ id: 'cut_a', segment: 0, center: [0, 0] }]))
      expect(evaluate).toHaveBeenCalledTimes(3) // shingles, deck, plate
      walled?.dispose()

      evaluate.mockClear()
      const bare = build(
        flatRoof({ wallShell: 'omit' }, [{ id: 'cut_a', segment: 0, center: [0, 0] }]),
      )
      expect(evaluate).toHaveBeenCalledTimes(2) // shingles, deck
      expect(bare).not.toBeNull()
      bare!.computeBoundingBox()
      expect(bare!.boundingBox!.min.y).toBeCloseTo(DECK_BASE, 6)
      bare!.dispose()
    } finally {
      evaluate.mockRestore()
    }
  })

  test('a cut that throws midway disposes every solid and CSG result it held', () => {
    const cutter = registerCutter()
    restore = () => cutter.mockRestore()
    const seen = new Set<THREE.BufferGeometry>()
    const disposed = new Set<THREE.BufferGeometry>()
    const evaluate = Evaluator.prototype.evaluate
    const evaluateSpy = spyOn(Evaluator.prototype, 'evaluate').mockImplementation(function (
      this: Evaluator,
      ...args: Parameters<Evaluator['evaluate']>
    ) {
      const result = evaluate.apply(this, args)
      seen.add(args[0].geometry as unknown as THREE.BufferGeometry)
      seen.add(result.geometry as unknown as THREE.BufferGeometry)
      // The evaluator disposes the fresh target geometry it writes into; count disposals from here.
      disposed.delete(result.geometry as unknown as THREE.BufferGeometry)
      return result
    } as Evaluator['evaluate'])
    const dispose = THREE.BufferGeometry.prototype.dispose
    const disposeSpy = spyOn(THREE.BufferGeometry.prototype, 'dispose')
    disposeSpy.mockImplementation(function (this: THREE.BufferGeometry) {
      disposed.add(this)
      dispose.call(this)
    })
    try {
      const fixture = flatRoof({}, [
        { id: 'cut_ok', segment: 0, center: [0, 0] },
        { id: 'cut_bad', segment: 0, center: [0, 1], throws: true },
      ])
      expect(() => build(fixture)).toThrow('cut failed')
      expect(seen.size).toBe(6) // three solids in, three carved results out
      expect([...seen].filter((g) => !disposed.has(g))).toEqual([])
    } finally {
      evaluateSpy.mockRestore()
      disposeSpy.mockRestore()
    }
  })
})
