// @vitest-environment node
/** KHUNG-01: ô thông tầng, giếng trời không có sàn, trần tầng dưới khoét theo, mép hở có lan can. */

import { describe, expect, it } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { Room, SpatialGraph } from '@/domain/spatial/types';

import { toPascalScene } from '../toPascal';
import type { PascalCeilingNode, PascalPoint2 } from '../types';
import { isVoidRoom } from '../voidFloors';

const LOWER = sampleLevelId(0);
const UPPER = sampleLevelId(1);
type Corner = readonly [number, number];
const box = (x0: number, y0: number, x1: number, y1: number): Corner[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

const roomOf = (id: string, levelId: string, name: string, corners: readonly Corner[]): Room =>
  ({ source: 'ai', reviewed: false, confidence: 0.9, id, levelId, name, usage: 'other', outline: corners.map(([x, y]) => ({ x, y })), areaM2: 1, wallIds: [] }) as unknown as Room;
const sceneOf = (...rooms: readonly Room[]) => {
  const sample = createSampleBuilding();
  const levels = sample.levels.filter((level) => ([LOWER, UPPER] as string[]).includes(level.id));
  return toPascalScene({ ...sample, levels, walls: [], openings: [], furniture: [], roofs: [], rooms } as unknown as SpatialGraph).scene;
};

const HALL = roomOf('R-ROOM0000011', LOWER, 'phòng khách', box(0, 0, 10000, 7000));
const voidAt = (corners: readonly Corner[], levelId: string = UPPER, name = 'thông tầng') => roomOf('R-ROOM0000021', levelId, name, corners);
const railings = (scene: ReturnType<typeof sceneOf>) => Object.values(scene.nodes).filter((node) => JSON.stringify(node.metadata ?? {}).includes('R-ROOM0000021') && node.id.includes('ailing'));

it('chỉ nhận tên ô, không nhận phòng có khoảng thông bên trên', () => {
  const said = ['thông tầng', 'giếng trời 2', 'Ô thông tầng', 'sảnh thông tầng', 'phòng khách'].map((name) => isVoidRoom({ name }));
  expect([...said, isVoidRoom({})]).toEqual([true, true, true, false, false, false]);
});

it('không bày đồ vào ô thông tầng, phòng cùng cỡ thì có', () => {
  const placed = (name: string): number => {
    const sample = createSampleBuilding();
    const levels = sample.levels.filter((level) => level.id === LOWER || level.id === UPPER);
    const rooms = [HALL, { ...voidAt(box(0, 0, 6000, 5000), UPPER, name), usage: 'livingRoom' }];
    const { scene } = toPascalScene({ ...sample, levels, walls: [], openings: [], furniture: [], roofs: [], rooms } as unknown as SpatialGraph, { furnish: 'on' });
    return Object.values(scene.nodes).filter(({ id }) => /^item_DRESS-(?!railing).*R-ROOM0000021/.test(id)).length;
  };
  expect(placed('phòng sinh hoạt')).toBeGreaterThan(0);
  expect(placed('thông tầng')).toBe(0);
});

describe('ô thông tầng', () => {
  it('bỏ sàn, khoét lỗ nằm hẳn trong trần tầng dưới', () => {
    const { nodes } = sceneOf(HALL, voidAt(box(0, 0, 4000, 3000)));
    expect([nodes['slab_R-ROOM0000021']?.visible, nodes['slab_R-ROOM0000011']?.visible]).toEqual([false, undefined]);
    const { holes, visible } = nodes['ceiling_R-ROOM0000011'] as PascalCeilingNode;
    expect(visible).toBeUndefined();
    expect(holes).toHaveLength(1);
    for (const [x, z] of holes[0] as readonly PascalPoint2[]) expect(x > 0 && x < 4 && z > 0 && z < 3).toBe(true);
  });

  it('phủ kín trần tầng dưới thì bỏ cả trần lẫn đèn', () => {
    const { nodes } = sceneOf(HALL, voidAt(box(0, 0, 10000, 7000)));
    const ceiling = nodes['ceiling_R-ROOM0000011'] as PascalCeilingNode;
    expect([ceiling.visible, ...ceiling.children.map((id) => nodes[id]?.visible)]).toEqual([false, false]);
  });

  it('đèn treo đúng chỗ khoét thì tắt, đèn ngoài chỗ khoét giữ', () => {
    const lightOf = (corners: readonly Corner[]) => {
      const { nodes } = sceneOf(HALL, voidAt(corners));
      return nodes[(nodes['ceiling_R-ROOM0000011'] as PascalCeilingNode).children[0]!]?.visible;
    };
    expect([lightOf(box(3000, 2000, 7000, 5000)), lightOf(box(0, 0, 2000, 2000))]).toEqual([false, undefined]);
  });

  it('đỉnh thừa và gai trên cạnh không làm mất lỗ khoét; ô chữ L chỉ mất sàn', () => {
    const spiked: Corner[] = [[0, 0], [2000, 5], [4000, 0], [4000, 5000], [4000, 3000], [0, 3000]];
    const cornered: Corner[] = [[0, 0], [4000, 0], [4000, 1500], [2000, 1500], [2000, 3000], [0, 3000]];
    const holesOf = (corners: readonly Corner[]) => {
      const { nodes } = sceneOf(HALL, voidAt(corners));
      expect(nodes['slab_R-ROOM0000021']?.visible).toBe(false);
      return (nodes['ceiling_R-ROOM0000011'] as PascalCeilingNode).holes.length;
    };
    expect([holesOf(spiked), holesOf(cornered)]).toEqual([1, 0]);
  });

  it.each([
    ['tầng thấp nhất', [voidAt(box(0, 0, 4000, 3000), LOWER, 'giếng trời')]],
    ['dưới nó không có phòng', [HALL, voidAt(box(20000, 0, 24000, 3000))]],
  ])('giữ sàn khi %s', (_name, rooms) => {
    expect(sceneOf(...rooms).nodes['slab_R-ROOM0000021']?.visible).toBeUndefined();
  });

  it('mép hở trên tầng có lan can, tầng thấp nhất thì không', () => {
    expect(railings(sceneOf(HALL, voidAt(box(0, 0, 4000, 3000)))).length).toBeGreaterThanOrEqual(4);
    expect(railings(sceneOf(voidAt(box(0, 0, 4000, 3000), LOWER)))).toHaveLength(0);
  });

  it('dòng mặt cắt ở cao độ 0 không biến tầng thấp nhất ở +450 thành tầng trên', () => {
    const ground = { ...createSampleBuilding().levels.find((level) => level.id === LOWER)!, elevationMm: 450 };
    const levels = [ground, { ...ground, id: 'L-SECTION001', order: 9, elevationMm: 0, heightMm: 3000 }];
    const rooms = [voidAt(box(0, 0, 4000, 3000), LOWER)];
    const { scene } = toPascalScene({ ...createSampleBuilding(), levels, walls: [], openings: [], furniture: [], roofs: [], rooms } as unknown as SpatialGraph);
    expect(railings(scene)).toHaveLength(0);
  });

  it('một mặt bằng không mái (có thể là căn hộ trên cao): thêm dòng mặt cắt vẫn giữ lan can lô gia', () => {
    const ground = createSampleBuilding().levels.find((level) => level.id === LOWER)!;
    const section = { ...ground, id: 'L-SECTION001', order: 9, elevationMm: 0, heightMm: 3000 };
    const rooms = [{ ...voidAt(box(0, 0, 4000, 1500), LOWER, 'lô gia'), usage: 'loggia' }];
    const count = (levels: unknown[]) =>
      railings(toPascalScene({ ...createSampleBuilding(), levels, walls: [], openings: [], furniture: [], roofs: [], rooms } as unknown as SpatialGraph).scene).length;
    expect(count([ground])).toBeGreaterThan(0);
    expect(count([ground, section])).toBe(count([ground]));
  });
});
