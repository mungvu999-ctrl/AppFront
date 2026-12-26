/** COT-01 — mái che suy ra trên cột đứng ngoài trời. */

import { describe, expect, it } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial } from '@/domain/spatial/normalize';
import type { Furniture, Point, Room, SpatialGraph, Wall } from '@/domain/spatial/types';

import { createPascalEditCommand } from '../fromPascal';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalNode } from '../types';

const sample = createSampleBuilding();
const LEVEL_MM = sample.levels[0]!.heightMm;

/** Cột vuông 200 tâm (x, y). */
const columnsAt = (level: number, ...centres: readonly (readonly [number, number])[]): Furniture[] =>
  centres.map(
    ([x, y], i) =>
      ({
        id: `F-COLUMN000${i}`,
        levelId: sampleLevelId(level),
        kind: 'column',
        centre: { x, y },
        boundingBox: { min: { x: x - 100, y: y - 100 }, max: { x: x + 100, y: y + 100 } },
        rotationDeg: 0,
        source: 'ai',
        reviewed: false,
        confidence: 0.9,
      }) as unknown as Furniture,
  );

const roomOf = (level: number, id: string, outline: readonly Point[]): Room =>
  ({ ...(sample.rooms[0] as Room), id, levelId: sampleLevelId(level), outline }) as Room;

/** Nhà một phòng ở y ≥ 0, tường ngoài dày 200 dọc y = 0 (mặt ngoài y = −100); cột đứng phía y âm. */
const houseWith = (level: number, columns: Furniture[], upper: readonly Room[] = []): SpatialGraph => ({
  ...sample,
  axes: [],
  dimensions: [],
  notes: [],
  openings: [],
  walls: [
    {
      ...(sample.walls[0] as Wall),
      levelId: sampleLevelId(level),
      kind: 'envelope',
      heightMm: LEVEL_MM,
      thicknessMm: 200,
      centreline: { start: { x: 0, y: 0 }, end: { x: 8000, y: 0 } },
      openingIds: [],
    } as unknown as Wall,
  ],
  rooms: [roomOf(level, 'R-HOUSE00001', [{ x: 0, y: 0 }, { x: 8000, y: 0 }, { x: 8000, y: 6000 }, { x: 0, y: 6000 }]), ...upper],
  furniture: columns,
});

/** Các tấm mái che: [x đầu, x cuối, y đầu, y cuối, đáy, đỉnh], mm. */
const canopiesOf = (graph: SpatialGraph): number[][] => {
  const { nodes } = toPascalScene(graph).scene;

  return Object.values(nodes).flatMap((node) => {
    if (node.type !== 'roof' || !node.id.startsWith('roof_DRESS-canopy-')) return [];
    const [x, y, z] = (node as unknown as { readonly position: readonly [number, number, number] }).position;
    const s = nodes[node.children[0]!] as unknown as Record<'width' | 'depth' | 'wallThickness' | 'deckThickness' | 'shingleThickness', number>;
    const [hw, hd] = [(s.width + s.wallThickness) / 2, (s.depth + s.wallThickness) / 2];
    // Pascal đặt vành tường 50 mm dưới tấm mái phẳng: mặt dưới tấm cao hơn gốc mái chừng ấy.
    return [[x - hw, x + hw, z - hd, z + hd, y + 0.05, y + s.deckThickness + s.shingleThickness].map((v) => Math.round(v * 1000))];
  });
};

describe('mái che trên hàng cột', () => {
  const carport = [[1000, -5500], [5000, -5500], [1000, -600], [5000, -600]] as const;

  it('nhà xe 2 × 2 cột: một tấm chờm 0,1 m, khép khe hẹp tới mặt tường, mặt dưới ở đỉnh cột', () => {
    expect(canopiesOf(houseWith(3, columnsAt(3, ...carport)))).toEqual([[800, 5200, -5700, -100, LEVEL_MM, LEVEL_MM + 200]]);
  });

  it('một hàng cột trước cửa: kéo tới mặt tường; tường xa hơn 4 m thì không kéo', () => {
    expect(canopiesOf(houseWith(3, columnsAt(3, [1000, -2500], [5000, -2500])))).toEqual([[800, 5200, -2700, -100, LEVEL_MM, LEVEL_MM + 200]]);
    expect(canopiesOf(houseWith(3, columnsAt(3, [1000, -5000], [5000, -5000])))[0]?.slice(2, 4)).toEqual([-5200, -4800]);
  });

  it('phòng tầng trên phủ hết cột: không có mái; phủ một phần thì tấm trừ phần ấy', () => {
    const upper = (y: number): Room => roomOf(1, 'R-UPPER00001', [{ x: 0, y }, { x: 8000, y }, { x: 8000, y: 6000 }, { x: 0, y: 6000 }]);
    expect(canopiesOf(houseWith(0, columnsAt(0, ...carport), [upper(-7000)]))).toEqual([]);
    expect(canopiesOf(houseWith(0, columnsAt(0, ...carport), [upper(-300)]))[0]?.slice(0, 4)).toEqual([800, 5200, -5700, -300]);
  });

  it('cột lẻ xa nhà và cột thấp hơn tầng: không có mái', () => {
    expect(canopiesOf(houseWith(3, columnsAt(3, [1000, -6000])))).toEqual([]);
    expect(canopiesOf(houseWith(3, columnsAt(3, ...carport).map((f) => ({ ...f, heightMm: 1000 }) as Furniture)))).toEqual([]);
  });

  it('là phần suy ra: lượt về không thành mái, phòng hay đồ, không báo bỏ qua', () => {
    const graph = houseWith(3, columnsAt(3, ...carport));
    const back = toSpatialGraph(toPascalScene(graph).scene);

    expect(back.skipped).toEqual([]);
    expect(back.graph.roofs ?? []).toEqual([]);
    expect(back.graph.furniture).toEqual(graph.furniture);
    expect(back.graph.rooms).toHaveLength(1);
  });

  it('dời hay xoá tấm mái không sinh lệnh lưu, cũng không thành lỗi nút lạ', () => {
    const graph = houseWith(3, columnsAt(3, ...carport));
    const { scene } = toPascalScene(graph);
    const [roof, segment] = Object.values(scene.nodes).filter((node) => node.id.includes('_DRESS-canopy-')) as [PascalNode, PascalNode];
    const ids = [roof.id, segment.id];
    const save = (nodes: Record<string, PascalNode>, removedNodeIds: string[] = []): string => {
      const edit = createPascalEditCommand({ graph: normalizeSpatial(graph), scene: { ...scene, nodes }, commit: { origin: 'local', changedNodeIds: ids, removedNodeIds }, actorId: 'U-1' });
      return edit.ok ? 'saved' : edit.error.code;
    };

    expect(save({ ...scene.nodes, [roof.id]: { ...roof, position: [9, 3, 9] } as unknown as PascalNode })).toBe('PASCAL_NO_CHANGE');
    expect(save(Object.fromEntries(Object.entries(scene.nodes).filter(([id]) => !ids.includes(id))), ids)).toBe('PASCAL_NO_CHANGE');
  });
});
