/**
 * QA-34/QA-35: "Cao độ nền" sửa trong 3D phải thành lượt PATCH tầng (lượt PUT lớp không mang trường tầng), và mọi tầng
 * xếp trên nó dời theo trong cùng lệnh — chỉ ghi tầng vừa sửa thì lần nạp sau tầng trên chồng vào nó.
 */
/** @vitest-environment node */
import { describe, expect, it } from 'vitest';

import { normalizeSpatial } from '@/domain/spatial/normalize';
import type { SpatialGraph } from '@/domain/spatial/types';
import { createPascalEditCommand } from '@/lib/pascal/fromPascal';
import { toPascalId } from '@/lib/pascal/ids';
import { toPascalScene } from '@/lib/pascal/toPascal';
import type { PascalNode } from '@/lib/pascal/types';

import { type FloorPatch, queueFloorPatches } from '../floorPatches';

const HUMAN = { source: 'human', reviewed: true, confidence: 1 } as const;
const B1 = 'L-00000000QB01';
const T1 = 'L-00000000QT01';
const T2 = 'L-00000000QT02';
const graph = {
  building: { ...HUMAN, name: 'b', datumElevationMm: 0 },
  levels: [
    { ...HUMAN, id: B1, name: 'Tầng hầm', order: -1, elevationMm: -3000, heightMm: 3000 },
    { ...HUMAN, id: T1, name: 'Tầng 1', order: 0, elevationMm: 0, heightMm: 3300 },
    { ...HUMAN, id: T2, name: 'Tầng 2', order: 1, elevationMm: 3300, heightMm: 3300 },
  ],
  walls: [],
  openings: [],
  rooms: [],
  furniture: [],
  axes: [],
  dimensions: [],
  notes: [],
} as unknown as SpatialGraph;

/** Như ô "Cao độ nền" của bảng tầng: `updateNode(level.id, { baseElevation })`. */
function raiseTier1By(metres: number) {
  const scene = toPascalScene(graph).scene;
  const id = toPascalId('level', T1);
  const node = scene.nodes[id] as PascalNode & { baseElevation: number };
  const edited = {
    ...scene,
    nodes: {
      ...scene.nodes,
      [id]: { ...node, baseElevation: node.baseElevation + metres } as PascalNode,
    },
  };
  const result = createPascalEditCommand({
    graph: normalizeSpatial(graph),
    scene: edited,
    commit: { origin: 'local', changedNodeIds: [id] },
    actorId: 'U-1',
    idBook: new Map(),
  });
  if (!result.ok) throw new Error(result.error.reasons.join(' '));
  return result.data;
}

describe('QA-34: cao độ nền sửa trong 3D', () => {
  it('nạp rồi không sửa gì thì không có lệnh tầng nào', () => {
    const scene = toPascalScene(graph).scene;
    const result = createPascalEditCommand({
      graph: normalizeSpatial(graph),
      scene,
      commit: { origin: 'local', changedNodeIds: [toPascalId('level', T1)] },
      actorId: 'U-1',
      idBook: new Map(),
    });
    expect(result.ok).toBe(false);
  });

  it('nâng Tầng 1 thêm 0,30 m: lệnh mang Tầng 1 và Tầng 2 (dời theo), tầng hầm đứng yên', () => {
    const command = raiseTier1By(0.3);
    const queue = new Map<string, FloorPatch>();
    queueFloorPatches(queue, command);
    expect([...queue.values()]).toEqual([
      { floorId: T1, userId: '', body: { name: 'Tầng 1', elevationMm: 300, heightMm: 3300 } },
      { floorId: T2, userId: '', body: { name: 'Tầng 2', elevationMm: 3600, heightMm: 3300 } },
    ]);
  });

  it('lượt sửa sau của cùng tầng thắng; thân PATCH không mang `drawings` hay `order`', () => {
    const queue = new Map<string, FloorPatch>();
    queueFloorPatches(queue, raiseTier1By(0.3));
    queueFloorPatches(queue, raiseTier1By(0.5));
    expect(queue.get(T1)?.body).toEqual({ name: 'Tầng 1', elevationMm: 500, heightMm: 3300 });
    expect(Object.keys(queue.get(T2)?.body ?? {}).sort()).toEqual([
      'elevationMm',
      'heightMm',
      'name',
    ]);
  });
});
