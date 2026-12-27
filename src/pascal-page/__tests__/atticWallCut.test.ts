/** @vitest-environment node */
// APMAI-01: `roofCut` trên lưới tường thật của Pascal. Nằm ở đây vì bài `bun:test` của vendor chỉ chạy trong job `test-pascal`.
import { calculateLevelMiters, sceneRegistry, type AnyNode, type WallNode } from '@pascal-app/core';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';

import { generateExtrudedWall } from '../../../vendor/pascal/packages/viewer/src/systems/wall/wall-system';

const wall = (rest: Partial<WallNode> = {}): WallNode =>
  ({ object: 'node', id: 'wall_W-1', type: 'wall', parentId: 'level_L-1', children: [], start: [0, 0], end: [6, 0], thickness: 0.2, height: 3, frontSide: 'unknown', backSide: 'unknown', ...rest }) as unknown as WallNode;
/** Dốc 45° hai phía, nóc cao 3 m ở x = 3: hai mảng lồi như `atticWalls.ts` ghi ra. */
const GABLE: WallNode['roofCut'] = [
  [[-0.3, -0.3, -1], [3.001, 3.001, -1], [3.001, 3.001, 1], [-0.3, -0.3, 1]],
  [[2.999, 3.001, -1], [6.3, -0.3, -1], [6.3, -0.3, 1], [2.999, 3.001, 1]],
];

const build = (node: WallNode, children: AnyNode[] = []) => {
  const geometry = generateExtrudedWall(node, children, calculateLevelMiters([node]), 0, 0, undefined, 3);
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  const at = flat.getAttribute('position');
  const points = Array.from({ length: at.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(at, i));
  // Thể tích khối kín (định lý phân kỳ): lưới hở hay lộn mặt là ra số khác ngay.
  let volume = 0;
  for (let i = 0; i < points.length; i += 3) volume += points[i]!.dot(points[i + 1]!.clone().cross(points[i + 2]!)) / 6;
  return { points, volume };
};

describe('generateExtrudedWall + roofCut', () => {
  it('không có `roofCut`: khối hộp như cũ', () => {
    expect(build(wall()).volume).toBeCloseTo(6 * 3 * 0.2, 6);
  });

  it('tường hồi thành tam giác kín sát mặt dưới mái, không đỉnh nào nằm trên mái', () => {
    const { points, volume } = build(wall({ roofCut: GABLE }));
    expect(volume).toBeCloseTo(((6 * 3) / 2) * 0.2, 2);
    for (const { x, y } of points) expect(y).toBeLessThanOrEqual(Math.max(0, Math.min(x, 6 - x)) + 0.003);
    expect(Math.max(...points.map(({ y }) => y))).toBeCloseTo(3, 2);
  });

  it('`roofTop` dựng thân cao hơn `height` rồi cắt theo mái: khối kín tới sát mái, phần ngoài mái giữ đỉnh cũ', () => {
    // Mái phẳng nghiêng cao dần 3 → 4 m trên nửa đầu; nửa sau không có mái, dải chặn ở đúng 3 m.
    const slope: WallNode['roofCut'] = [
      [[-0.3, 2.9, -1], [3, 4, -1], [3, 4, 1], [-0.3, 2.9, 1]],
      [[3, 3, -1], [6.3, 3, -1], [6.3, 3, 1], [3, 3, 1]],
    ];
    const { points, volume } = build(wall({ roofCut: slope, roofTop: 4.02 }));
    expect(volume).toBeCloseTo((3 * 3.5 + 3 * 3) * 0.2, 2);
    for (const { x, y } of points) if (x > 3.01) expect(y).toBeLessThanOrEqual(3.003);
  });

  it('tường bị mái thấp hơn chân nó phủ hết thì không còn thân, không ném lỗi', () => {
    const under: WallNode['roofCut'] = [[[-1, -0.1, -1], [7, -0.1, -1], [7, -0.1, 1], [-1, -0.1, 1]]];
    expect(build(wall({ roofCut: under })).volume).toBeCloseTo(0, 6);
  });
});

it('cổng cao hơn tường rào: tường đứt hẳn ở chỗ cổng, hai đoạn còn lại nguyên khối', () => {
  const fence = wall({ height: 1.1, thickness: 0.1, children: ['door_D-1'] as never });
  const gate = { object: 'node', id: 'door_D-1', type: 'door', parentId: fence.id, wallId: fence.id, position: [3, 1, 0], rotation: [0, 0, 0], width: 1.5, height: 2 } as unknown as AnyNode;
  sceneRegistry.nodes.set(fence.id, new THREE.Mesh());
  try {
    const { points, volume } = build(fence, [gate]);
    expect(volume).toBeCloseTo((6 - 1.5) * 1.1 * 0.1, 3);
    expect(points.some(({ x }) => x > 2.26 && x < 3.74)).toBe(false);
  } finally {
    sceneRegistry.nodes.delete(fence.id);
  }
});
