// @vitest-environment node
/** DIEU-TRA-2712: tum trên sân thượng không có mái trong bản vẽ thì cảnh thêm mái bằng; không lưu, xoá thì nhớ. */

import { describe, expect, it } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial } from '@/domain/spatial/normalize';
import type { SpatialGraph } from '@/domain/spatial/types';

import { createPascalEditCommand } from '../fromPascal';
import { toPascalScene } from '../toPascal';
import { dismissableNodeIdsOf, toSpatialGraph } from '../toSpatial';
import type { PascalNode, PascalScene } from '../types';

const [GROUND, TOP] = [sampleLevelId(0), sampleLevelId(1)];
const meta = { source: 'ai', reviewed: false, confidence: 0.9 } as const;
const HUT = 'R-ROOM0000021';

type Box = readonly [x0: number, y0: number, x1: number, y1: number];
const cornersOf = ([x0, y0, x1, y1]: Box) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
const room = (id: string, levelId: string, box: Box, rest: object = {}) =>
  ({ ...meta, id, levelId, name: 'Phòng giặt', usage: 'other', outline: cornersOf(box), areaM2: 1, wallIds: [], ...rest });
/** Bốn tường quanh hộp, dày 200, tim trên mép hộp. */
const wallsOf = (tag: number, levelId: string, box: Box, heightMm = 3300) =>
  cornersOf(box).map((start, i, all) => ({
    ...meta, id: `W-WALL00000${tag}${i}`, levelId, kind: 'envelope', thicknessMm: 200, heightMm, openingIds: [], centreline: { start, end: all[(i + 1) % 4] },
  }));
/** Tấm mái bằng phủ hộp, đáy trên đỉnh tường của tầng. */
const roof = (id: string, levelId: string, [x0, y0, x1, y1]: Box) => ({
  ...meta, id, levelId,
  nodes: [
    { object: 'node', id: `roof_${id}`, type: 'roof', position: [(x0 + x1) / 2000, 3.3, (y0 + y1) / 2000], rotation: 0, metadata: {} },
    { object: 'node', id: `rseg_${id}_1`, type: 'roof-segment', roofType: 'flat', position: [0, 0, 0], rotation: 0, width: (x1 - x0) / 1000, depth: (y1 - y0) / 1000, wallHeight: 0, pitch: 40, wallThickness: 0.1, deckThickness: 0.1, shingleThickness: 0.05, overhang: 0, metadata: {} },
  ],
});

const HOUSE: Box = [0, 0, 10000, 8000];
const HUT_BOX: Box = [0, 0, 4000, 3000];
/** Tầng trệt 10 × 8 m có mái bằng; tầng trên là sân thượng quanh một tum 4 × 3 m. */
const house = (patch: { hut?: object; hutWallMm?: number; roofs?: readonly object[] } = {}): SpatialGraph => {
  const sample = createSampleBuilding();
  return {
    ...sample,
    levels: sample.levels.slice(0, 2).map((level, i) => ({ ...level, heightMm: 3300, elevationMm: i * 3300 })),
    furniture: [], openings: [], axes: [], dimensions: [], notes: [],
    walls: [...wallsOf(1, GROUND, HOUSE), ...wallsOf(2, TOP, HUT_BOX, patch.hutWallMm), ...wallsOf(3, TOP, HOUSE, 1100)],
    rooms: [
      room('R-ROOM0000011', GROUND, HOUSE),
      room(HUT, TOP, HUT_BOX, patch.hut),
      room('R-ROOM0000022', TOP, [4000, 0, 10000, 8000], { name: 'Sân thượng', usage: 'loggia' }),
    ],
    roofs: patch.roofs ?? [roof('RF-ROOF000001', GROUND, HOUSE)],
  } as unknown as SpatialGraph;
};

/** Nhà ba tầng: chỉ tầng trệt có mái, phòng tầng ba đứng trên tầng hai không mái. */
const threeStoreys = (): SpatialGraph => {
  const base = house();
  const [mid, top] = [TOP, sampleLevelId(2)];
  return {
    ...base,
    levels: createSampleBuilding().levels.slice(0, 3).map((level, i) => ({ ...level, heightMm: 3300, elevationMm: i * 3300 })),
    walls: [...wallsOf(1, GROUND, HOUSE), ...wallsOf(2, mid, HUT_BOX), ...wallsOf(3, top, HUT_BOX)],
    rooms: [room('R-ROOM0000011', GROUND, HOUSE), room('R-ROOM0000022', mid, HUT_BOX), room(HUT, top, HUT_BOX)],
  } as unknown as SpatialGraph;
};

/** Các tấm sinh ra: [x đầu, x cuối, y đầu, y cuối, đáy], mm. */
const slabsOf = ({ nodes }: PascalScene): number[][] =>
  Object.values(nodes).flatMap((node) => {
    if (!node.id.startsWith('roof_DRESS-flatRoof-')) return [];
    const { position: [x, y, z], children } = node as unknown as { position: number[]; children: string[] } as { position: [number, number, number]; children: [string] };
    const s = nodes[children[0]] as unknown as { width: number; depth: number; wallThickness: number };
    const [hw, hd] = [(s.width + s.wallThickness) / 2, (s.depth + s.wallThickness) / 2];
    // Pascal đặt vành 50 mm dưới tấm mái phẳng.
    return [[x - hw, x + hw, z - hd, z + hd, y + 0.05].map((v) => Math.round(v * 1000))];
  });
const without = (scene: PascalScene, prefix: string): PascalScene => ({
  ...scene,
  nodes: Object.fromEntries(Object.entries(scene.nodes).filter(([id]) => !id.startsWith(prefix))) as Record<string, PascalNode>,
});
/** Lưu cảnh rồi nạp lại. */
const reload = (scene: PascalScene): PascalScene => toPascalScene(toSpatialGraph(scene).graph).scene;

describe('mái bằng của tum', () => {
  it('phủ tum tới mép ngoài tường (chờm 50 mm), đáy trên đỉnh tường; sân thượng để trống', () => {
    expect(slabsOf(toPascalScene(house()).scene)).toEqual([[-150, 4150, -150, 3150, 3300]]);
  });

  it.each([0, 1800])('bộ hồ sơ có tờ mặt cắt (dòng tầng trống ở cao độ 0, xếp cuối), nền nhà ở +%i: tum vẫn có mái', (raise) => {
    const flat = house();
    const base = { ...flat, levels: flat.levels.map((level) => ({ ...level, elevationMm: level.elevationMm + raise })) } as SpatialGraph;
    const section = { ...base.levels[0]!, id: 'L-SECTION001', order: 9, elevationMm: 0, heightMm: 3000 } as SpatialGraph['levels'][number];
    expect(slabsOf(toPascalScene({ ...base, levels: [...base.levels, section] }).scene)).toEqual(slabsOf(toPascalScene(base).scene));
  });

  it.each([
    ['tường lửng 1,1 m', house({ hutWallMm: 1100 })],
    ['sân thượng', house({ hut: { usage: 'loggia', name: 'Sân phơi' } })],
    ['giếng trời', house({ hut: { name: 'Giếng trời' } })],
    ['bản vẽ không có mái nào', house({ roofs: [] })],
    ['sân trong lát decking, quây kín', house({ hut: { finish: 'decking' } })],
    ['mái ở cách hai tầng, tầng giữa không có mái', threeStoreys()],
    ['mái của bản vẽ đã che', house({ roofs: [roof('RF-ROOF000001', GROUND, HOUSE), roof('RF-ROOF000002', TOP, HUT_BOX)] })],
  ])('không thêm: %s', (_, graph) => {
    expect(slabsOf(toPascalScene(graph).scene)).toEqual([]);
  });

  it('không lưu thành mái của bản vẽ; mở rồi lưu ngay không ra sửa nào', () => {
    const graph = house();
    const { scene } = toPascalScene(graph);
    expect(toSpatialGraph(scene).graph.roofs?.map(({ id }) => id)).toEqual(['RF-ROOF000001']);
    const edit = createPascalEditCommand({
      graph: normalizeSpatial(graph), scene, commit: { origin: 'local', changedNodeIds: Object.keys(scene.nodes), removedNodeIds: [] }, actorId: 'U-1',
    });
    expect(edit.ok ? 'saved' : edit.error.code).toBe('PASCAL_NO_CHANGE');
  });

  it('người dùng xoá tấm sinh ra: được phép, và lượt mở sau không hiện lại', () => {
    const { scene } = toPascalScene(house());
    const id = Object.keys(scene.nodes).find((key) => key.startsWith('roof_DRESS-flatRoof-'));
    expect(id !== undefined && dismissableNodeIdsOf(scene).has(id as PascalNode['id'])).toBe(true);
    expect(slabsOf(reload(scene))).toHaveLength(1);
    expect(slabsOf(reload(without(scene, 'roof_DRESS-flatRoof-')))).toEqual([]);
  });

  it('người dùng xoá mái của bản vẽ trên tum: không dựng tấm khác vào chỗ ấy', () => {
    const { scene } = toPascalScene(house({ roofs: [roof('RF-ROOF000001', GROUND, HOUSE), roof('RF-ROOF000002', TOP, HUT_BOX)] }));
    const bare = without(without(scene, 'roof_RF-ROOF000002'), 'rseg_RF-ROOF000002');
    expect(toSpatialGraph(bare).graph.rooms.find((r) => r.id === HUT)?.dressingOff).toEqual([`DRESS-flatRoof-${HUT}`]);
    expect(slabsOf(reload(bare))).toEqual([]);
  });
});
