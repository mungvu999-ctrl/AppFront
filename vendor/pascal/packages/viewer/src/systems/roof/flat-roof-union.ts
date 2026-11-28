/**
 * Flat roofs made of several overlapping slabs, built without boolean operations.
 *
 * `updateMergedRoofGeometry` unions the per-segment slabs with three-bvh-csg. Flat slabs at the same
 * height share their top and bottom planes, and that union is unstable on coplanar faces: a real
 * three-slab roof (drawing set DS-267) did not finish in three minutes, while the same slabs in another
 * order took one. The union of axis-aligned rectangles needs no CSG: cut the plan into the grid of all
 * rectangle edges, keep the cells that lie in any rectangle, and emit a wall only where a kept cell
 * meets an empty one.
 */

/** An axis-aligned rectangle in the roof's local XZ plane (metres). */
export type PlanRect = { minX: number; maxX: number; minZ: number; maxZ: number }

/** A quad as four `[x, y, z]` corners, wound so its normal points out of the solid. */
export type PrismFace = [number, number, number][]

/** Edges closer than this are one grid line: plan coordinates carry float noise, not real slivers. */
const SNAP = 1e-6

function gridLines(values: number[]): number[] {
  const lines: number[] = []
  for (const value of [...values].sort((a, b) => a - b)) {
    if (lines.length === 0 || value - lines[lines.length - 1]! > SNAP) lines.push(value)
  }
  return lines
}

/**
 * Faces of the solid over the UNION of `rects`, less the union of `holes`, between `y0` and `y1`: top,
 * bottom, and the walls of the outline (inner outlines included). Cells share whole edges, so the mesh
 * has no T-junctions.
 */
export function rectUnionPrismFaces(
  rects: readonly PlanRect[],
  y0: number,
  y1: number,
  holes: readonly PlanRect[] = [],
): PrismFace[] {
  const edges = [...rects, ...holes]
  const within = (list: readonly PlanRect[], x: number, z: number) =>
    list.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ)
  const xs = gridLines(edges.flatMap((rect) => [rect.minX, rect.maxX]))
  const zs = gridLines(edges.flatMap((rect) => [rect.minZ, rect.maxZ]))
  const columns = xs.length - 1
  const rows = zs.length - 1
  const filled: boolean[] = []
  for (let i = 0; i < columns; i++) {
    for (let k = 0; k < rows; k++) {
      const x = (xs[i]! + xs[i + 1]!) / 2
      const z = (zs[k]! + zs[k + 1]!) / 2
      filled.push(within(rects, x, z) && !within(holes, x, z))
    }
  }
  const inside = (i: number, k: number) =>
    i >= 0 && k >= 0 && i < columns && k < rows && filled[i * rows + k] === true

  const faces: PrismFace[] = []
  for (let i = 0; i < columns; i++) {
    for (let k = 0; k < rows; k++) {
      if (!inside(i, k)) continue
      const xa = xs[i]!
      const xb = xs[i + 1]!
      const za = zs[k]!
      const zb = zs[k + 1]!
      faces.push([
        [xa, y1, za],
        [xa, y1, zb],
        [xb, y1, zb],
        [xb, y1, za],
      ])
      faces.push([
        [xa, y0, za],
        [xb, y0, za],
        [xb, y0, zb],
        [xa, y0, zb],
      ])
      if (!inside(i + 1, k))
        faces.push([
          [xb, y0, za],
          [xb, y1, za],
          [xb, y1, zb],
          [xb, y0, zb],
        ])
      if (!inside(i - 1, k))
        faces.push([
          [xa, y0, za],
          [xa, y0, zb],
          [xa, y1, zb],
          [xa, y1, za],
        ])
      if (!inside(i, k + 1))
        faces.push([
          [xa, y0, zb],
          [xb, y0, zb],
          [xb, y1, zb],
          [xa, y1, zb],
        ])
      if (!inside(i, k - 1))
        faces.push([
          [xa, y0, za],
          [xa, y1, za],
          [xb, y1, za],
          [xb, y0, za],
        ])
    }
  }
  return faces
}

/** What `flatRoofLayers` reads of a roof segment (a `RoofSegmentNode` fits). */
export type FlatSlab = {
  roofType: string
  position: readonly [number, number, number]
  rotation?: number
  width: number
  depth: number
  wallHeight: number
  wallThickness: number
  deckThickness: number
  shingleThickness: number
  overhang: number
}

/** Plan rectangles (roof-local metres) and heights of the layers of a multi-slab flat roof. */
export type FlatRoofLayers = {
  /** The wall plate is `walls` less `rooms`, from `base` to `deckBase`. */
  walls: PlanRect[]
  rooms: PlanRect[]
  /** Deck (`deckBase` to `deckTop`) and shingles (`deckTop` to `shingleTop`). */
  slabs: PlanRect[]
  /** The fascia band is `boardFronts` less `boardBacks`, hanging from `deckTop`. */
  boardBacks: PlanRect[]
  boardFronts: PlanRect[]
  base: number
  deckBase: number
  deckTop: number
  shingleTop: number
}

const QUARTER_TURN = Math.PI / 2
/** Height of the wall plate under a flat deck, as `getRoofSegmentBrushes` builds it at wallHeight 0. */
const WALL_PLATE = 0.05
const sameLength = (a: number, b: number) => Math.abs(a - b) <= SNAP

/**
 * Layers of a roof whose segments are ALL plain flat slabs seated on the wall plate, or null when
 * the shape needs the CSG path: fewer than two segments, another form, a raised wall, an angle off
 * the quarter turns, or segments that differ in level, thickness or overhang.
 * `board` is the fascia board: how far its back sits inside the deck edge, and how thick it is.
 */
export function flatRoofLayers(
  segments: readonly FlatSlab[],
  board: { embed: number; thickness: number },
): FlatRoofLayers | null {
  const first = segments[0]
  if (!first || segments.length < 2) return null
  const { wallThickness, deckThickness, shingleThickness, overhang } = first
  if (!(deckThickness > WALL_PLATE && shingleThickness > 0)) return null
  const base = first.position[1]
  const deckExt = wallThickness / 2 + overhang
  const layers: FlatRoofLayers = {
    walls: [],
    rooms: [],
    slabs: [],
    boardBacks: [],
    boardFronts: [],
    base,
    deckBase: base + WALL_PLATE,
    deckTop: base + deckThickness,
    shingleTop: base + deckThickness + shingleThickness,
  }

  for (const segment of segments) {
    const turns = (segment.rotation ?? 0) / QUARTER_TURN
    if (
      segment.roofType !== 'flat' ||
      !sameLength(segment.wallHeight, 0) ||
      Math.abs(turns - Math.round(turns)) > SNAP ||
      !sameLength(segment.position[1], base) ||
      !sameLength(segment.wallThickness, wallThickness) ||
      !sameLength(segment.deckThickness, deckThickness) ||
      !sameLength(segment.shingleThickness, shingleThickness) ||
      !sameLength(segment.overhang, overhang)
    ) {
      return null
    }
    const sideways = Math.abs(Math.round(turns)) % 2 === 1
    const halfX = (sideways ? segment.depth : segment.width) / 2
    const halfZ = (sideways ? segment.width : segment.depth) / 2
    const grown = (by: number): PlanRect => ({
      minX: segment.position[0] - halfX - by,
      maxX: segment.position[0] + halfX + by,
      minZ: segment.position[2] - halfZ - by,
      maxZ: segment.position[2] + halfZ + by,
    })
    layers.walls.push(grown(wallThickness / 2))
    layers.rooms.push(grown(-wallThickness / 2))
    layers.slabs.push(grown(deckExt))
    layers.boardBacks.push(grown(deckExt - board.embed))
    layers.boardFronts.push(grown(deckExt - board.embed + board.thickness))
  }
  return layers
}
