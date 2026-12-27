/** @vitest-environment node */
// Lỗ sàn trên thang hai vế, đo bằng `syncAutoStairOpenings` thật của Pascal. Nằm ở đây vì bài `bun:test` của vendor chỉ chạy trong job `test-pascal`.
import { type AnyNode, type CeilingNode, syncAutoStairOpenings } from '@pascal-app/core';
import { describe, expect, it } from 'vitest';

import { createSampleBuilding } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { Furniture, SpatialGraph } from '@/domain/spatial/types';
import { stairGuardSpansOf, type StairLink, stairNodesOf, stairWellOf, WELL_HEADROOM_M } from '@/lib/pascal/stairs';
import { toPascalScene } from '@/lib/pascal/toPascal';

import { STAIR_WELL_HEADROOM } from '../../../vendor/pascal/packages/core/src/systems/stair/stair-opening-sync';
import { generateCeilingGeometry } from '../../../vendor/pascal/packages/viewer/src/systems/ceiling/ceiling-system';

type Ring = [number, number][];
const rect = (x0: number, z0: number, x1: number, z1: number): Ring => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const areaOf = (ring: Ring): number =>
  Math.abs(ring.reduce((sum, [x, z], i) => sum + x * ring[(i + 1) % ring.length]![1] - ring[(i + 1) % ring.length]![0] * z, 0)) / 2;

/** Thang hộp `width` × 3,8 m ở (1, 1), nối tầng dưới lên tầng trên cách `riseMm`; sàn trên và trần dưới 10 × 10 m. */
const build = (width: number, riseMm: number, manual: Ring[] = []) => {
  const boundingBox = { min: { x: 1000, y: 1000 }, max: { x: 1000 + width * 1000, y: 4800 } } as Furniture['boundingBox'];
  const furniture = { id: 'F', levelId: 'L0', kind: 'stair', rotationDeg: 0, boundingBox, centre: { x: 1000 + width * 500, y: 2900 } } as unknown as Furniture;
  const link: StairLink = { to: { levelId: 'L1', riseMm } };
  const stair = stairNodesOf(furniture, 'level_0', riseMm, 'library:x', () => ({ confidence: 1, source: 'ai', reviewed: false }), link, [], 'level_1');
  const level = (n: number, children: string[]) => ({ id: `level_${n}`, type: 'level', level: n, parentId: 'building_B', height: riseMm / 1000, children });
  const holeMetadata = manual.map(() => ({ source: 'manual' }));
  const nodes = Object.fromEntries(
    [
      { id: 'building_B', type: 'building', parentId: null, children: ['level_0', 'level_1'] },
      level(0, ['ceiling_C', stair[0].id]),
      level(1, ['slab_S']),
      { id: 'slab_S', type: 'slab', parentId: 'level_1', polygon: rect(0, 0, 10, 10), holes: manual, holeMetadata, elevation: 0 },
      { id: 'ceiling_C', type: 'ceiling', parentId: 'level_0', polygon: rect(0, 0, 10, 10), holes: [], height: riseMm / 1000 - 0.2 },
      ...stair,
    ].map((node) => [node.id, node]),
  ) as unknown as Record<string, AnyNode>;
  const holes = (id: string) => syncAutoStairOpenings(nodes).find((u) => u.id === id)?.data.holes as Ring[] | undefined;
  const well = stairWellOf(stair, link);
  const guards = well === null ? [] : stairGuardSpansOf(well, 'L1' as Furniture['levelId'], false, [], []);
  return { slab: holes('slab_S'), ceiling: holes('ceiling_C'), guards };
};

/** Nhà hai tầng dựng bằng `toPascalScene`: sàn, trần có mở hết ô thang không, mấy lan can, đèn trên ô thang còn hiện không. */
const production = (riseMm: number) => {
  const sample = createSampleBuilding();
  const levels = sample.levels.slice(0, 2).map((level, i) => ({ ...level, heightMm: riseMm, elevationMm: i * riseMm }));
  const meta = { source: 'human', reviewed: true, confidence: 1 };
  const corners = (x0: number, y0: number, x1: number, y1: number) => [{ x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 }];
  const rooms = levels.map((level, i) => ({ ...meta, id: `R-ROOM000000${i}`, levelId: level.id, name: 'Sảnh', usage: 'other', outline: corners(0, 0, 4200, 5800), areaM2: 24, wallIds: [] }));
  const stair = { ...meta, id: 'F-STAIR00001', levelId: levels[0]!.id, kind: 'stair', rotationDeg: 0, centre: { x: 2100, y: 2900 }, boundingBox: { min: { x: 1000, y: 1000 }, max: { x: 3200, y: 4800 } } };
  const graph = { ...sample, levels, rooms, furniture: [stair], walls: [], openings: [], axes: [], dimensions: [], notes: [], roofs: [] } as unknown as SpatialGraph;
  const nodes = toPascalScene(graph).scene.nodes as unknown as Record<string, AnyNode>;
  const updates = syncAutoStairOpenings(nodes);
  const whole = (id: string) => ((updates.find((u) => u.id === id)?.data.holes ?? []) as Ring[]).some((ring) => areaOf(ring) > 2.2 * 3.8 - 0.01);
  const ceiling = nodes['ceiling_R-ROOM0000000'] as CeilingNode;
  const light = nodes[ceiling.children[0]!];
  expect(light).toBeDefined();
  return {
    slab: whole('slab_R-ROOM0000001'),
    ceiling: whole(ceiling.id),
    rails: Object.keys(nodes).filter((id) => id.includes('railing-F-STAIR00001')).length,
    lit: light!.visible !== false,
  };
};

describe('lỗ sàn trên thang', () => {
  it('thang hai vế: sàn trên và trần dưới mở hết ô thang, kể cả chiếu nghỉ', () => {
    const { slab, ceiling } = build(2.2, 3300);
    for (const holes of [slab, ceiling]) {
      expect(holes).toHaveLength(1);
      expect(areaOf(holes![0]!)).toBeCloseTo(2.2 * 3.8, 4);
    }
  });

  it('thang thẳng: lỗ như cũ, chừa phần sàn trên chân thang', () => {
    const { slab, guards } = build(1, 3300);
    expect(slab).toHaveLength(1);
    expect(areaOf(slab![0]!)).toBeCloseTo(3.04, 4);
    expect(guards).toEqual([]);
  });

  it('lỗ người dùng vẽ giữ nguyên, trùm cả ô thang thì không thêm lỗ máy', () => {
    const hand = rect(0.5, 0.5, 4, 5.5);
    expect(build(2.2, 3300, [hand]).slab).toBeUndefined();
    const elsewhere = rect(7, 7, 8, 8);
    expect(build(2.2, 3300, [elsewhere]).slab).toEqual([elsewhere, expect.anything()]);
  });

  it.each([[3000, true], [3300, true], [3900, true], [4100, true], [4150, true], [4200, false], [4250, false], [4300, true], [4400, false], [5000, false]])(
    'cao tầng %i mm: có lan can quanh lỗ đúng khi sàn mở hết ô thang',
    (riseMm, open) => {
      const { slab, guards } = build(2.2, riseMm);
      expect(areaOf(slab![0]!) > 2.2 * 3.8 - 0.01).toBe(open);
      // Cạnh chân vế đi và ba cạnh quanh; đầu vế về là lối bước ra.
      expect(guards.map(({ key }) => key)).toEqual(open ? ['0-0', '2-0', '3-0', '4-0'] : []);
    },
  );

  it('hai phía dùng cùng một ngưỡng chỗ đứng', () => {
    expect(WELL_HEADROOM_M).toBe(STAIR_WELL_HEADROOM);
  });

  it.each(Array.from({ length: 31 }, (_, i) => 3900 + i * 20))('cảnh thật, cao tầng %i mm: sàn, trần, lan can và đèn trong ô khớp nhau', (riseMm) => {
    const { slab, ceiling, rails, lit } = production(riseMm);
    expect(ceiling).toBe(slab);
    expect(rails).toBe(slab ? 4 : 0);
    expect(lit).toBe(!slab);
  });
});

describe('trần có lỗ chạm mép', () => {
  const surfaceOf = (holes: Ring[]) => {
    const geometry = generateCeilingGeometry({ polygon: rect(0, 0, 4, 4), holes } as unknown as CeilingNode);
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const at = flat.getAttribute('position');
    let area = 0;
    for (let i = 0; i < at.count; i += 3) area += areaOf([0, 1, 2].map((k) => [at.getX(i + k), at.getZ(i + k)]) as Ring);
    return { area, count: at.count };
  };

  it.each([
    ['nằm trong', rect(1, 1, 2, 2), 15],
    ['trùng mép', rect(0, 1, 2, 3), 12],
    ['chờm ra ngoài', rect(-1, 1, 2, 3), 12],
  ])('lỗ %s: diện tích còn lại đúng', (_, hole, left) => {
    expect(surfaceOf([hole]).area).toBeCloseTo(left, 4);
  });

  it('lỗ nuốt cả trần: vẫn có đỉnh (WebGPU cấm bộ đệm rỗng), không còn mặt nào', () => {
    expect(surfaceOf([rect(-1, -1, 5, 5)])).toEqual({ area: 0, count: 3 });
  });
});
