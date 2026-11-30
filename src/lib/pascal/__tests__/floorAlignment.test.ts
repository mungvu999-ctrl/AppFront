import { describe, expect, it } from 'vitest';

import { applyFloorTransform } from '@/domain/axes/alignFloors';
import type { SpatialGraph } from '@/domain/spatial/types';
import type { PointMm } from '@/domain/units/compare';

import { createSampleBuilding, sampleLevelId, sampleWallId } from '@/domain/spatial/__fixtures__/sampleBuilding';

import { floorDisplayTransformsOf, stackShiftsOf } from '../floorAlignment';
import { toPascalId } from '../ids';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalWallNode } from '../types';

interface P { x: number; y: number }
const XS = [0, 4000, 9000];
const YS = [0, 3000, 7000];

/** Lưới tường đầy đủ, mỗi trục chia đoạn tại điểm giao; `place` đưa điểm lưới gốc về toạ độ đã lưu. */
const gridWalls = (levelId: string, place: (p: P) => P) => {
  const segs: [P, P][] = [];
  for (const x of XS) for (let i = 0; i < YS.length - 1; i += 1) segs.push([{ x, y: YS[i]! }, { x, y: YS[i + 1]! }]);
  for (const y of YS) for (let i = 0; i < XS.length - 1; i += 1) segs.push([{ x: XS[i]!, y }, { x: XS[i + 1]!, y }]);
  return segs.map(([a, b], i) => ({
    id: `${levelId}-W${String(i)}`,
    levelId,
    centreline: { start: place(a), end: place(b) },
    thicknessMm: 200,
    heightMm: 3000,
    kind: 'loadBearing',
    openingIds: [],
    reviewed: false,
  }));
};

/** Bốn bức tường đơn lẻ (mỗi trục chỉ một tường nên không thành trục) quanh hộp (x0, y0)–(x1, y1). */
const boxWalls = (levelId: string, x0: number, y0: number, x1: number, y1: number) => {
  const corners: P[] = [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  return corners.map((start, i) => ({
    ...gridWalls(levelId, (p) => p)[0]!,
    id: `${levelId}-B${String(i)}`,
    centreline: { start, end: corners[(i + 1) % 4]! },
  }));
};

const level = (id: string, order: number) => ({ id, name: id, order, elevationMm: order * 3200, heightMm: 3000 });

describe('floorDisplayTransformsOf', () => {
  it('tầng trên lệch tịnh tiến + xoay 90° được đưa về khớp lưới tầng gốc', () => {
    // Đã lưu P sao cho xoay 90° rồi dời (1000, 2000) ra đúng lưới gốc Q: P = R270(Q - t).
    const stored = (q: P): P => ({ x: q.y - 2000, y: -(q.x - 1000) });
    const graph = {
      levels: [level('L1', 0), level('L2', 1)],
      walls: [...gridWalls('L1', (p) => p), ...gridWalls('L2', stored)],
    } as unknown as SpatialGraph;

    const transforms = floorDisplayTransformsOf(graph);
    const t = transforms.get('L2');

    expect(transforms.has('L1')).toBe(false);
    expect(t).toMatchObject({ rotationDeg: 90, translationMm: { x: 1000, y: 2000 } });
    const upper = graph.walls.filter((w) => (w.levelId as string) === 'L2');
    const lower = graph.walls.filter((w) => (w.levelId as string) === 'L1');
    upper.forEach((wall, i) => {
      expect(applyFloorTransform(wall.centreline.start as PointMm, t!)).toEqual(lower[i]!.centreline.start);
      expect(applyFloorTransform(wall.centreline.end as PointMm, t!)).toEqual(lower[i]!.centreline.end);
    });
  });

  it('tầng không có lưới trục thì giữ nguyên (không có mục)', () => {
    const graph = {
      levels: [level('L1', 0), level('L2', 1)],
      walls: gridWalls('L1', (p) => p),
    } as unknown as SpatialGraph;

    expect(floorDisplayTransformsOf(graph).size).toBe(0);
  });

  it('tầng có tường nhưng không có trục, nằm lệch hẳn, thì dời theo tâm khung bao tường', () => {
    const graph = {
      levels: [level('L1', 0), level('L2', 1)],
      walls: [...gridWalls('L1', (p) => p), ...boxWalls('L2', 5000, -3000, 9000, 1000)],
    } as unknown as SpatialGraph;

    expect(floorDisplayTransformsOf(graph).get('L2')).toMatchObject({ rotationDeg: 0, translationMm: { x: -2500, y: 4500 } });
  });

  it('tầng lùi (penthouse) đã nằm trong khung tầng gốc thì giữ nguyên', () => {
    const graph = {
      levels: [level('L1', 0), level('L2', 1)],
      walls: [...gridWalls('L1', (p) => p), ...boxWalls('L2', 1000, 1000, 5000, 5000)],
    } as unknown as SpatialGraph;

    expect(floorDisplayTransformsOf(graph).has('L2')).toBe(false);
  });
});

describe('toPascalScene + toSpatialGraph với tầng căn', () => {
  const stored = (q: P): P => ({ x: q.y - 2000, y: -(q.x - 1000) });
  const base = createSampleBuilding();
  const [l0, l1] = [sampleLevelId(0), sampleLevelId(1)];
  const walls = [...gridWalls(l0, (p) => p), ...gridWalls(l1, stored)].map((wall, i) => ({
    ...wall,
    id: sampleWallId(i),
  }));
  const graph = {
    ...base,
    levels: base.levels.slice(0, 2),
    walls,
    openings: [],
    furniture: [],
    rooms: [],
    axes: [],
    roofs: [],
  } as unknown as SpatialGraph;
  const scene = toPascalScene(graph).scene;
  const wallNodes = Object.values(scene.nodes).filter((n): n is PascalWallNode => n.type === 'wall');
  const ends = (levelNodeId: string) =>
    wallNodes
      .filter((n) => n.parentId === levelNodeId)
      .flatMap((n) => [n.start, n.end].map(([x, z]) => `${String(Math.round(x * 1000))},${String(Math.round(z * 1000))}`))
      .sort();

  it('cảnh 3D: tầng trên chồng khớp lưới tầng dưới', () => {
    expect(ends(toPascalId('level', l1))).toEqual(ends(toPascalId('level', l0)));
  });

  it('nạp rồi đọc ngược: toạ độ tường giữ nguyên bản đã lưu', () => {
    const back = toSpatialGraph(scene).graph;
    for (const wall of walls) {
      expect(back.walls.find((w) => w.id === wall.id)?.centreline).toEqual(wall.centreline);
    }
  });

  it('sửa một tường ở tầng đã căn: đọc về mang toạ độ gốc', () => {
    const target = wallNodes.find((n) => n.parentId === toPascalId('level', l1))!;
    // Dời 0,5 m theo x của cảnh (toạ độ đã căn) -> toạ độ gốc dời theo R270: (0, -500) mm.
    const moved = { ...target, start: [target.start[0] + 0.5, target.start[1]] as const };
    const back = toSpatialGraph({ ...scene, nodes: { ...scene.nodes, [target.id]: moved } }).graph;
    const original = walls.find((w) => toPascalId('wall', w.id) === target.id)!;
    const wall = back.walls.find((w) => w.id === original.id)!;
    expect(wall.centreline.start.x).toBeCloseTo(original.centreline.start.x, 6);
    expect(wall.centreline.start.y).toBeCloseTo(original.centreline.start.y - 500, 6);
    expect(wall.centreline.end).toEqual(original.centreline.end);
  });
});

describe('NHA-11b — độ dời chồng tầng của máy chủ làm căn ban đầu', () => {
  const view = (id: string, floorId?: string) => ({
    id,
    ...(floorId === undefined ? {} : { target: { mode: 'floor' as const, floorId } }),
  });
  const VIEWS = [view('v1', 'L1'), view('v2', 'L2'), { id: 'v3', target: { mode: 'newFloor' as const, floorId: 'L3', name: 'Tầng 3' } }];
  const sure = (lowerRef: string, x: number, y: number) =>
    ({ lowerRef, shiftMm: { x, y }, confidence: 0.8, trusted: true, hits: [], unchecked: ['X-04', 'X-05'] });

  it('stackShiftsOf: mọi tầng trên được phủ — độ dời chỉ khi `trusted` (làm tròn mm), không tin thì `null`', () => {
    const stacking = {
      v2: sure('v1', 0.4, 349.6),
      v3: { lowerRef: 'v2', shiftMm: { x: 70, y: 70 }, confidence: 0.4, trusted: false, hits: ['X-06'], unchecked: [] },
      v4: sure('v3', 10, 10), // hình không còn trong bộ
      v5: sure('v9', 10, 10), // hình mặt cắt
    };
    const views = [...VIEWS, { id: 'v5', target: { mode: 'section' as const, name: 'A-A' } }];

    expect([...stackShiftsOf(views, stacking)]).toEqual([
      ['L2', { lowerId: 'L1', shiftMm: { x: 0, y: 350 } }],
      ['L3', null], // có `shiftMm` mà không `trusted`: vẫn không áp
    ]);
    expect(stackShiftsOf(VIEWS, undefined).size).toBe(0);
    expect([...stackShiftsOf([view('v1'), view('v2', 'L2')], { v2: sure('v1', 5, 5) })]).toEqual([['L2', null]]);
    expect([...stackShiftsOf(VIEWS, { v2: { ...sure('v1', 5, 5), shiftMm: undefined } })]).toEqual([['L2', null]]);
  });

  it('độ dời tin được thay cho phép đoán theo khung bao; độ dời 0 thì tầng giữ nguyên', () => {
    const graph = {
      levels: [level('L1', 0), level('L2', 1)],
      walls: [...gridWalls('L1', (p) => p), ...boxWalls('L2', 5000, -3000, 9000, 1000)],
    } as unknown as SpatialGraph;
    const shift = (x: number, y: number) => new Map([['L2', { lowerId: 'L1', shiftMm: { x, y } }]]);

    expect(floorDisplayTransformsOf(graph, shift(120, -40)).get('L2')).toMatchObject({ rotationDeg: 0, translationMm: { x: 120, y: -40 } });
    expect(floorDisplayTransformsOf(graph, shift(0, 0)).has('L2')).toBe(false);
    // Tầng dưới không có trong đồ thị (đã xoá): bỏ độ dời, giữ phép đoán cũ.
    const orphan = new Map([['L2', { lowerId: 'L0', shiftMm: { x: 1, y: 1 } }]]);
    expect(floorDisplayTransformsOf(graph, orphan).get('L2')).toMatchObject({ translationMm: { x: -2500, y: 4500 } });
  });

  it('nối theo phép căn của tầng dưới: tầng 3 chồng lên tầng 2 đã xoay 90° + dời', () => {
    const stored = (q: P): P => ({ x: q.y - 2000, y: -(q.x - 1000) });
    const graph = {
      levels: [level('L3', 2), level('L1', 0), level('L2', 1)],
      walls: [...gridWalls('L1', (p) => p), ...gridWalls('L2', stored)],
    } as unknown as SpatialGraph;
    const lower = floorDisplayTransformsOf(graph).get('L2')!;
    const t = floorDisplayTransformsOf(graph, new Map([['L3', { lowerId: 'L2', shiftMm: { x: 0, y: 350 } }]])).get('L3');

    expect(t).toMatchObject({ rotationDeg: 90, translationMm: applyFloorTransform({ x: 0, y: 350 } as PointMm, lower) });
  });

  const shiftOf = (lowerId: string, x: number, y: number) => ({ lowerId, shiftMm: { x, y } });

  it('tầng không có mục (hay cặp không tin, đã lọc ở `stackShiftsOf`) giữ nguyên phép tự đoán cũ', () => {
    const graph = {
      levels: [level('L1', 0), level('L2', 1), level('L3', 2)],
      walls: [...gridWalls('L1', (p) => p), ...boxWalls('L2', 5000, -3000, 9000, 1000), ...boxWalls('L3', 5000, -3000, 9000, 1000)],
    } as unknown as SpatialGraph;
    const auto = floorDisplayTransformsOf(graph);
    const shifted = floorDisplayTransformsOf(graph, new Map([['L3', shiftOf('L1', 50, 50)]]));

    expect(shifted.get('L2')).toEqual(auto.get('L2'));
    expect(shifted.get('L3')).toMatchObject({ translationMm: { x: 50, y: 50 } });
  });

  it('chuỗi ba tầng: tầng 3 nối tầng 2 nối tầng 1, bất kể `order` hay thứ tự danh sách', () => {
    const graph = {
      levels: [level('L3', 0), level('L1', 5), level('L2', 1)],
      walls: gridWalls('L1', (p) => p),
    } as unknown as SpatialGraph;
    const shifts = new Map([['L3', shiftOf('L2', 10, 20)], ['L2', shiftOf('L1', 100, -200)]]);
    const t = floorDisplayTransformsOf(graph, shifts);

    expect(t.get('L2')).toMatchObject({ rotationDeg: 0, translationMm: { x: 100, y: -200 } });
    expect(t.get('L3')).toMatchObject({ rotationDeg: 0, translationMm: { x: 110, y: -180 } });
  });

  it('khoảng hở: tầng 3 tin được trên tầng 2 không tin — tầng 2 giữ phép tự đoán, tầng 3 nối theo chỗ tầng 2 đang hiện', () => {
    const graph = {
      levels: [level('L1', 0), level('L2', 1), level('L3', 2)],
      walls: [...gridWalls('L1', (p) => p), ...boxWalls('L2', 5000, -3000, 9000, 1000)],
    } as unknown as SpatialGraph;
    const t = floorDisplayTransformsOf(graph, new Map([['L3', shiftOf('L2', 0, 350)]]));

    expect(t.get('L2')).toMatchObject({ translationMm: { x: -2500, y: 4500 } });
    expect(t.get('L3')).toMatchObject({ rotationDeg: 0, translationMm: { x: -2500, y: 4850 } });
  });

  it('cảnh 3D (`toPascalScene`): tầng 3 dời đúng `shiftMm` nối trên phép căn xoay 90° + dời (1000, 2000) của tầng 2', () => {
    const stored = (q: P): P => ({ x: q.y - 2000, y: -(q.x - 1000) });
    const base = createSampleBuilding();
    const [l1, l2, l3] = [sampleLevelId(0), sampleLevelId(1), sampleLevelId(2)];
    const walls = [...gridWalls(l1, (p) => p), ...gridWalls(l2, stored), ...boxWalls(l3, 0, 0, 4000, 3000)].map((wall, i) => ({
      ...wall,
      id: sampleWallId(i),
    }));
    const graph = { ...base, levels: base.levels.slice(0, 3), walls, openings: [], furniture: [], rooms: [], axes: [], roofs: [] } as unknown as SpatialGraph;
    const startsOf = (scene: ReturnType<typeof toPascalScene>['scene']) =>
      Object.values(scene.nodes)
        .filter((n): n is PascalWallNode => n.type === 'wall' && n.parentId === toPascalId('level', l3))
        .map((n) => n.start.map((v) => Math.round(v * 1000)))
        .sort((a, b) => a[0]! - b[0]! || a[1]! - b[1]!);

    // Tầng 3 = R90(p) + R90(0, 350) + (1000, 2000) = R90(p) + (650, 2000): góc (0,0) → (650, 2000), (4000,0) → (650, 6000)…
    const shifted = toPascalScene(graph, { stackShifts: new Map([[l3, { lowerId: l2, shiftMm: { x: 0, y: 350 } }]]) }).scene;
    expect(startsOf(shifted)).toEqual([[-2350, 2000], [-2350, 6000], [650, 2000], [650, 6000]]);
    // Không có độ dời: tầng 3 (đã ở trong khung tầng gốc) đứng nguyên chỗ đã lưu.
    expect(startsOf(toPascalScene(graph).scene)).toEqual([[0, 0], [0, 3000], [4000, 0], [4000, 3000]]);
  });

  it('vòng (không thể có từ máy chủ) vẫn dừng', () => {
    const graph = { levels: [level('L1', 0), level('L2', 1)], walls: [] } as unknown as SpatialGraph;
    const t = floorDisplayTransformsOf(graph, new Map([['L1', shiftOf('L2', 1, 0)], ['L2', shiftOf('L1', 1, 0)]]));

    expect(t.get('L1')).toMatchObject({ translationMm: { x: 2, y: 0 } });
  });
});
