/**
 * STAIR-U: thang nối hai tầng — hai vế đổi chiều khi hộp đủ rộng, hộp tầng trên là cùng một thang, lỗ sàn tầng
 * tới, chân thang ở đầu có sàn trống; đi về vẫn ra đúng món đồ gốc.
 */

import { describe, expect, it } from 'vitest';

import type { FloorTransform } from '@/domain/axes/alignFloors';
import { createSampleBuilding } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { Furniture, Room, SpatialGraph } from '@/domain/spatial/types';

import { isStrayStair, stairLinksOf, stairNodesOf } from '../stairs';
import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import type { PascalStairNode, PascalStairSegmentNode } from '../types';

const boxOf = (x0: number, y0: number, x1: number, y1: number) =>
  ({ min: { x: x0, y: y0 }, max: { x: x1, y: y1 } }) as Furniture['boundingBox'];

/** Thang trên tầng `level` (0 = dưới cùng của mẫu chuẩn), tâm theo hộp. */
const stairOn = (graph: SpatialGraph, level: number, box: Furniture['boundingBox'], patch: Partial<Furniture> = {}): Furniture => {
  const base = graph.furniture.find((f) => f.levelId === graph.levels[level]?.id);
  if (base === undefined) throw new Error('mẫu chuẩn phải có đồ ở tầng này');
  const stair: Furniture = {
    ...base,
    kind: 'stair',
    boundingBox: box,
    centre: { x: (box.min.x + box.max.x) / 2, y: (box.min.y + box.max.y) / 2 } as Furniture['centre'],
    rotationDeg: 0,
    ...patch,
  };
  graph.furniture = graph.furniture.map((f) => (f.id === base.id ? stair : f));
  return stair;
};

/** Mẫu chuẩn cắt còn hai tầng dưới: thang tầng 1 vẽ tới nét cắt, tầng 2 vẽ trọn (cùng chỗ). */
const twoStoreys = (): { graph: SpatialGraph; lower: Furniture; upper: Furniture } => {
  const full = createSampleBuilding();
  const keep = new Set(full.levels.slice(0, 2).map((l) => l.id));
  const graph: SpatialGraph = {
    ...full,
    levels: full.levels.filter((l) => keep.has(l.id)),
    walls: full.walls.filter((w) => keep.has(w.levelId)),
    openings: full.openings.filter((o) => full.walls.some((w) => w.id === o.wallId && keep.has(w.levelId))),
    rooms: full.rooms.filter((r) => keep.has(r.levelId)),
    furniture: full.furniture.filter((f) => keep.has(f.levelId)),
  };
  const lower = stairOn(graph, 0, boxOf(1000, 300, 3200, 3050));
  const upper = stairOn(graph, 1, boxOf(1000, 300, 3200, 4100));
  return { graph, lower, upper };
};

/** Hộp bao mặt bằng (mm) của mọi đoạn thang, tính như `computeSegmentTransforms` của Pascal. */
const footprintOf = (stair: PascalStairNode, segments: readonly PascalStairSegmentNode[]) => {
  let [x, z, rot] = [0, 0, 0];
  const pts: [number, number][] = [];
  const turn = (px: number, pz: number, a: number): [number, number] => [px * Math.cos(a) + pz * Math.sin(a), -px * Math.sin(a) + pz * Math.cos(a)];
  segments.forEach((s, i) => {
    const prev = segments[i - 1];
    if (prev !== undefined) {
      const side = s.attachmentSide === 'front' ? 0 : s.attachmentSide === 'left' ? 1 : -1;
      const [dx, dz] = turn((side * prev.width) / 2, side === 0 ? prev.length : prev.length / 2, rot);
      [x, z, rot] = [x + dx, z + dz, rot + (side * Math.PI) / 2];
    }
    for (const [lx, lz] of [[-s.width / 2, 0], [s.width / 2, 0], [s.width / 2, s.length], [-s.width / 2, s.length]] as const) {
      const [ox, oz] = turn(lx, lz, rot);
      const [wx, wz] = turn(x + ox, z + oz, stair.rotation);
      pts.push([Math.round((stair.position[0] + wx) * 1000), Math.round((stair.position[2] + wz) * 1000)]);
    }
  });
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return { min: { x: Math.min(...xs), y: Math.min(...ys) }, max: { x: Math.max(...xs), y: Math.max(...ys) } };
};

const nodesOf = (graph: SpatialGraph, id: string) => {
  const { scene } = toPascalScene(graph);
  const stair = scene.nodes[`stair_${id}`];
  if (stair?.type !== 'stair') throw new Error('thiếu thang');
  const segments = stair.children.map((c) => scene.nodes[c]).filter((n): n is PascalStairSegmentNode => n?.type === 'stair-segment');
  return { scene, stair, segments };
};

describe('thang nối tầng (STAIR-U)', () => {
  it('hộp rộng 2,2 m: hai vế đổi chiều phủ đúng hộp tầng trên, nối tầng kế và cắt lỗ sàn tầng ấy', () => {
    const { graph, lower, upper } = twoStoreys();
    const { scene, stair, segments } = nodesOf(graph, lower.id);

    expect(segments.map((s) => [s.segmentType, s.attachmentSide])).toEqual([
      ['stair', 'front'],
      ['landing', 'front'],
      ['landing', 'left'],
      ['stair', 'left'],
    ]);
    expect(footprintOf(stair, segments)).toEqual(upper.boundingBox);
    expect(stair.toLevelId).toBe(scene.nodes[`stair_${upper.id}`]?.parentId);
    expect(stair.slabOpeningMode).toBe('destination');
    expect(stair.totalRise).toBe(3.6);
    expect(stair.width).toBeCloseTo(1.1, 6);
    expect(stair.railingMode).toBe('left');
    // 3,6 m / 0,175 ≈ 21 bậc: vế đi 11, vế về 10, tổng độ cao hai vế đúng bằng độ cao tầng.
    const flights = segments.filter((s) => s.segmentType === 'stair');
    expect(flights.map((s) => s.stepCount)).toEqual([11, 10]);
    expect(flights.reduce((sum, s) => sum + s.height, 0)).toBeCloseTo(3.6, 9);
    // Hộp "thang tới" ở tầng trên cùng không dựng thang thứ hai lên mái.
    expect(scene.nodes[`stair_${upper.id}`]?.visible).toBe(false);
  });

  it.each([0, 450, 'giữa tờ'] as const)('dòng mặt cắt và tầng trệt trống ở cao độ 0 không chen vào giữa hai tầng nhà, nền tầng 1 ở %s', (at) => {
    const { graph, lower } = twoStoreys();
    // 'giữa tờ': có hầm, sàn tầng trên rơi đúng giữa tờ mặt cắt cao 3 m nên mỗi tầng chỉ phủ một nửa tờ.
    const base = at === 'giữa tờ' ? 1500 - graph.levels[1]!.elevationMm : at;
    const house = { ...graph, levels: graph.levels.map((level) => ({ ...level, elevationMm: level.elevationMm + base })) } as SpatialGraph;
    const extra = (id: string, order: number) => ({ ...graph.levels[0]!, id, order, elevationMm: 0, heightMm: 3000 }) as SpatialGraph['levels'][number];
    const withSection = { ...house, levels: [extra('L-EMPTY00001', -1), ...house.levels, extra('L-SECTION001', 9)] };
    const [before, after] = [nodesOf(house, lower.id), nodesOf(withSection, lower.id)];
    expect(before.stair.toLevelId).toBeTruthy();
    expect(after.stair).toEqual(before.stair);
    expect(after.segments).toEqual(before.segments);
  });

  it('tầng giữa chưa có bản vẽ vẫn là một tầng: thang không nhảy qua nó', () => {
    const { graph, lower } = twoStoreys();
    const [ground, upper] = [graph.levels[0]!, graph.levels[1]!];
    const middle = { ...upper, id: 'L-MIDDLE0001', order: 1 } as typeof upper;
    const levels = [ground, middle, { ...upper, order: 2, elevationMm: upper.elevationMm * 2 }] as SpatialGraph['levels'];
    expect(nodesOf({ ...graph, levels }, lower.id).stair.toLevelId).toBe('level_L-MIDDLE0001');
  });

  it('đi về ra đúng hai món đồ gốc; dời node thì món đồ dời theo, cỡ hộp giữ nguyên', () => {
    const { graph, lower, upper } = twoStoreys();
    const { scene, stair } = nodesOf(graph, lower.id);
    const back = toSpatialGraph(scene).graph.furniture;
    for (const original of [lower, upper]) {
      const found = back.find((f) => f.id === original.id);
      expect(found && [found.centre, found.boundingBox, found.rotationDeg]).toEqual([original.centre, original.boundingBox, original.rotationDeg]);
    }
    const moved = { ...stair, position: [stair.position[0] + 1, 0, stair.position[2] - 0.5] as const };
    const after = toSpatialGraph({ ...scene, nodes: { ...scene.nodes, [stair.id]: moved } }).graph.furniture.find((f) => f.id === lower.id);
    expect(after?.centre).toEqual({ x: lower.centre.x + 1000, y: lower.centre.y - 500 });
    expect(after?.boundingBox).toEqual(boxOf(2000, -200, 4200, 2550));
    expect(after?.rotationDeg).toBe(0);
  });

  it('chân thang ở đầu có sàn trống của một phòng; không có căn cứ thì giữ đầu "−" như trước', () => {
    const stair = twoStoreys().upper;
    const room = (y0: number, y1: number) => ({ outline: [{ x: 0, y: y0 }, { x: 4000, y: y0 }, { x: 4000, y: y1 }, { x: 0, y: y1 }] }) as unknown as Room;
    const build = (rooms: readonly Room[]) => stairNodesOf(stair, 'level_L-1', 3600, 'library:x', () => ({ confidence: 1, source: 'ai', reviewed: false }), {}, rooms)[0];
    const beyondPlus = build([room(4100, 6000)]);
    expect(beyondPlus.rotation).toBeCloseTo(Math.PI, 9);
    expect(beyondPlus.position.map((v) => Math.round(v * 1000))).toEqual([2650, 0, 4100]);
    for (const rooms of [[], [room(-2000, 300)], [room(-2000, 6000)]]) {
      const kept = build(rooms);
      expect(kept.rotation).toBe(0);
      expect(kept.position.map((v) => Math.round(v * 1000))).toEqual([1550, 0, 300]);
    }
  });

  it('vế đi của tầng dưới quyết chân thang và chiều rẽ; chiếu nghỉ ra ngoài hộp bậc khi phía ấy còn sàn', () => {
    // Như bộ can01: tầng trên khoanh ô bậc hai vế 1,92 × 2,21 m, tầng dưới chỉ thấy vế đi (tới nét cắt).
    const build = (lowerBox: Furniture['boundingBox']) => {
      const { graph } = twoStoreys();
      const lower = stairOn(graph, 0, lowerBox);
      const upper = stairOn(graph, 1, boxOf(1000, 1000, 2920, 3210));
      return { ...nodesOf(graph, lower.id), upper };
    };
    const east = build(boxOf(1960, 1900, 2850, 3250));
    expect(east.stair.rotation).toBeCloseTo(Math.PI, 9);
    expect(east.stair.position.map((v) => Math.round(v * 1000))).toEqual([2440, 0, 3210]);
    expect(east.segments.map((s) => s.attachmentSide)).toEqual(['front', 'front', 'left', 'left']);
    expect(east.stair.railingMode).toBe('left');
    // Hai vế chạy hết ô bậc, chiếu nghỉ vuông bằng bề rộng vế nằm ngoài đầu xa (phòng còn sàn tới y = 0).
    expect(east.segments.map((s) => Math.round(s.length * 1000))).toEqual([2210, 960, 960, 2210]);
    expect(footprintOf(east.stair, east.segments)).toEqual(boxOf(1000, 40, 2920, 3210));

    const west = build(boxOf(1070, 1900, 1960, 3250));
    expect(west.stair.position.map((v) => Math.round(v * 1000))).toEqual([1480, 0, 3210]);
    expect(west.segments.map((s) => s.attachmentSide)).toEqual(['front', 'front', 'right', 'right']);
    expect(west.stair.railingMode).toBe('right');
    expect(footprintOf(west.stair, west.segments)).toEqual(boxOf(1000, 40, 2920, 3210));
  });

  it('thang không có hộp trùng ở tầng trên vẫn nối tầng kế; gợi ý của máy và thang tầng trên cùng thì không', () => {
    const { graph, lower, upper } = twoStoreys();
    expect(stairLinksOf(graph).get(lower.id)).toEqual({ to: { levelId: graph.levels[1]?.id, riseMm: 3600 }, box: upper.boundingBox });
    expect(stairLinksOf(graph).get(upper.id)).toEqual({ arrival: true });

    const apart = { ...graph, furniture: graph.furniture.map((f) => (f.id === upper.id ? { ...f, boundingBox: boxOf(5000, 300, 7200, 4100) } : f)) };
    expect(stairLinksOf(apart).get(lower.id)).toEqual({ to: { levelId: graph.levels[1]?.id, riseMm: 3600 } });
    expect(stairLinksOf(apart).get(upper.id)).toBeUndefined();

    const guessed = { ...graph, furniture: graph.furniture.map((f) => (f.id === lower.id ? { ...f, suggested: true } : f)) };
    expect(stairLinksOf(guessed).size).toBe(0);
  });
});

describe('mở hết ô thang hai vế', () => {
  const threeStoreys = () => {
    const full = createSampleBuilding();
    const graph: SpatialGraph = { ...full, levels: full.levels.slice(0, 3) };
    const box = boxOf(1000, 300, 3200, 4100);
    const stairs = [0, 1, 2].map((level) => stairOn(graph, level, box));
    return { graph: { ...graph, walls: [], openings: [] } as SpatialGraph, stairs };
  };

  it('thang chồng thang: vế đi đứng trên lỗ sàn không đặc tới sàn, tầng dưới cùng vẫn đặc', () => {
    const { graph, stairs } = threeStoreys();
    const fills = stairs.slice(0, 2).map((s) => nodesOf(graph, s.id).segments[0]?.fillToFloor);
    expect(fills).toEqual([true, false]);
  });

  it('lan can theo mép lỗ mới ở tầng tới; chừa lối bước ra và lối bước sang thang đi tiếp', () => {
    const { graph, stairs } = threeStoreys();
    const { scene } = toPascalScene(graph);
    const railsOf = (id: string) =>
      Object.values(scene.nodes).filter((n) => n.id.startsWith(`item_DRESS-railing-${id}-`)).map((n) => [n.id.slice(-3), n.parentId]);
    const level = (i: number) => `level_${graph.levels[i]?.id}`;
    expect(railsOf(stairs[0]!.id)).toEqual(['2-0', '3-0', '4-0'].map((key) => [key, level(1)]));
    expect(railsOf(stairs[1]!.id)).toEqual(['0-0', '2-0', '3-0', '4-0'].map((key) => [key, level(2)]));
  });

  it('đèn trần và "tủ" máy dò nằm trong ô thì ẩn (node vẫn còn để lưu); món đã duyệt giữ nguyên', () => {
    const { graph } = threeStoreys();
    const [ground, upper] = [graph.levels[0]!.id, graph.levels[1]!.id];
    const spare = graph.furniture.find((f) => f.levelId === upper && f.kind !== 'stair')!;
    const wardrobe = (id: string, patch: Partial<Furniture>) =>
      ({ ...spare, id, kind: 'wardrobe', boundingBox: boxOf(1100, 400, 3100, 1000), centre: { x: 2100, y: 700 }, source: 'ai', reviewed: false, ...patch }) as Furniture;
    const room = { ...graph.rooms.find((r) => r.levelId === ground)!, usage: 'living', outline: [{ x: 0, y: 0 }, { x: 4200, y: 0 }, { x: 4200, y: 4400 }, { x: 0, y: 4400 }] } as unknown as Room;
    const { scene } = toPascalScene({ ...graph, rooms: [room], furniture: [...graph.furniture, wardrobe('F-NHAM', {}), wardrobe('F-THAT', { reviewed: true })] });
    expect(scene.nodes['item_F-NHAM']?.visible).toBe(false);
    expect(scene.nodes['item_F-THAT']?.visible).not.toBe(false);
    const lights = Object.values(scene.nodes).filter((n) => n.id.startsWith('item_LIGHT-'));
    expect(lights.map((n) => n.visible)).toEqual([false]);
  });
});

describe('chuỗi thang xuyên tầng, hộp dò nhầm', () => {
  const at = (id: string, levelId: string, box: Furniture['boundingBox'], patch: Partial<Furniture> = {}): Furniture =>
    ({ id, levelId, kind: 'stair', source: 'ai', reviewed: false, rotationDeg: 0, boundingBox: box, ...patch }) as unknown as Furniture;
  const houseOf = (levels: number, furniture: Furniture[], usage?: Room['usage']): SpatialGraph =>
    ({
      levels: Array.from({ length: levels }, (_, i) => ({ id: `L${i}`, elevationMm: i * 3300, heightMm: 3300 })),
      rooms: usage === undefined ? [] : [{ id: 'R', usage }],
      furniture,
    }) as unknown as SpatialGraph;
  const FULL = boxOf(0, 0, 2200, 2200);
  const CUT = boxOf(0, 0, 1000, 1100);

  it('tầng nào cũng vẽ tới nét cắt: hộp đầy đủ ở tầng trên cùng dựng thang cho mọi tầng', () => {
    const links = stairLinksOf(houseOf(4, [at('a', 'L0', CUT), at('b', 'L1', CUT), at('c', 'L2', CUT), at('d', 'L3', FULL)]));
    expect(['a', 'b', 'c'].map((id) => [links.get(id)?.to?.levelId, links.get(id)?.box])).toEqual([['L1', FULL], ['L2', FULL], ['L3', FULL]]);
    expect(links.get('d')).toEqual({ arrival: true });
  });

  it.each([
    [540, true],
    [970, false],
  ])('vế đi nằm cạnh hộp tầng trên, cách %i mm: cùng một thang = %s', (gap, same) => {
    const links = stairLinksOf(houseOf(2, [at('a', 'L0', boxOf(2200 + gap, 0, 3200 + gap, 1100)), at('b', 'L1', FULL)]));
    expect(links.get('a')?.box).toEqual(same ? FULL : undefined);
    expect(links.has('b')).toBe(same);
  });

  it.each(['bathroom', 'loggia'] as const)('hộp máy dò trong phòng %s không thành thang; người đã duyệt thì giữ', (usage) => {
    const pair = (reviewed: boolean) => houseOf(2, [at('a', 'L0', FULL, { roomId: 'R' as Furniture['roomId'], reviewed } as Partial<Furniture>)], usage);
    expect(stairLinksOf(pair(false)).has('a')).toBe(false);
    expect(stairLinksOf(pair(true)).get('a')?.to?.levelId).toBe('L1');
  });

  it('tầng đã ghép được thang thật: hộp máy dò lẻ là dò nhầm', () => {
    const links = stairLinksOf(houseOf(2, [at('a', 'L0', CUT), at('lam', 'L0', boxOf(9000, 0, 11000, 2000)), at('b', 'L1', FULL)]));
    expect([links.has('a'), links.has('lam')]).toEqual([true, false]);
  });

  it('thang lẻ ở tầng trên cùng không chọc lên mái; nhà một tầng và thang đã duyệt vẫn dựng', () => {
    const lone = at('a', 'L1', FULL);
    expect(isStrayStair(lone, undefined, houseOf(2, [lone]))).toBe(true);
    expect(isStrayStair(lone, undefined, houseOf(1, [lone]))).toBe(false);
    expect(isStrayStair({ ...lone, reviewed: true }, undefined, houseOf(2, [lone]))).toBe(false);
    expect(isStrayStair(lone, { arrival: true }, houseOf(2, [lone]))).toBe(false);
  });

  it.each([
    ['bathroom', true],
    ['loggia', true],
    ['livingRoom', false],
  ] as const)('nhà một tầng, hộp máy dò trong phòng %s: dò nhầm = %s; đã duyệt thì giữ', (usage, stray) => {
    const lone = at('a', 'L0', FULL, { roomId: 'R' as Furniture['roomId'] } as Partial<Furniture>);
    expect(isStrayStair(lone, undefined, houseOf(1, [lone], usage))).toBe(stray);
    expect(isStrayStair({ ...lone, reviewed: true }, undefined, houseOf(1, [lone], usage))).toBe(false);
  });

  it('hai tờ lệch nhau (KHUNG-02): so ở toạ độ chung, hộp trả về theo toạ độ riêng của tầng dưới', () => {
    const [dx, dy] = [1435, -2400];
    const shifted = boxOf(FULL.min.x - dx, FULL.min.y - dy, FULL.max.x - dx, FULL.max.y - dy);
    const house = houseOf(2, [at('a', 'L0', CUT), at('b', 'L1', shifted)]);
    const shift = { rotationDeg: 0, translationMm: { x: dx, y: dy }, scale: 1 } as unknown as FloorTransform;
    expect(stairLinksOf(house).get('a')?.box).toBeUndefined();
    const links = stairLinksOf(house, new Map([['L1', shift]]));
    expect(links.get('a')?.box).toEqual(FULL);
    expect(links.get('b')).toEqual({ arrival: true });
  });

  it('hộp khoanh trọn thang (KHUNG-02): chiếu nghỉ nằm trong hộp dù ngoài đầu xa còn sàn', () => {
    const stair = at('a', 'L0', boxOf(1000, 1000, 3200, 4800), { centre: { x: 2100, y: 2900 } } as Partial<Furniture>);
    const outline = [{ x: 500, y: 500 }, { x: 3700, y: 500 }, { x: 3700, y: 9000 }, { x: 500, y: 9000 }];
    const rooms = [{ outline }] as unknown as Room[];
    const [node, ...segments] = stairNodesOf(stair, 'level_L0', 3600, 'library:x', () => ({ confidence: 1, source: 'ai', reviewed: false }), {}, rooms);
    expect(footprintOf(node, segments)).toEqual(stair.boundingBox);
  });
});
