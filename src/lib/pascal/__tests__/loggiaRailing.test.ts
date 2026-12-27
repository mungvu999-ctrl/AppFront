/** Chọn đoạn mép lô gia cần lan can: chỉ đoạn không có tường dọc theo và phía ngoài không có phòng. */

import { describe, expect, it } from 'vitest';

import type { DocumentLook } from '@/api/schemas/documentLook';
import { createSampleBuilding } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { Room, SpatialGraph, Wall } from '@/domain/spatial/types';

import { styleWithDocumentLook } from '../documentLook';
import { isLoggiaRailing, loggiaOpenSpansOf } from '../loggiaRailing';
import { sceneStyleOf } from '../sceneStyles';
import { toPascalScene } from '../toPascal';

type Xy = readonly [number, number];

const room = (usage: Room['usage'], ...points: Xy[]): Room =>
  ({ id: `R-${usage}`, levelId: 'L-1', usage, outline: points.map(([x, y]) => ({ x, y })) }) as unknown as Room;
const wall = (from: Xy, to: Xy, levelId = 'L-1'): Wall =>
  ({
    id: `W-${from.join()}-${to.join()}`,
    levelId,
    thicknessMm: 220,
    centreline: { start: { x: from[0], y: from[1] }, end: { x: to[0], y: to[1] } },
  }) as unknown as Wall;
const box = (usage: Room['usage'], x0: number, y0: number, x1: number, y1: number): Room =>
  room(usage, [x0, y0], [x1, y0], [x1, y1], [x0, y1]);
const spans = (target: Room, walls: Wall[], others: Room[] = []) =>
  loggiaOpenSpansOf(target, walls, [target, ...others]).map(({ start, end }) => [start.x, start.y, end.x, end.y]);

const LOGGIA = box('loggia', 0, 0, 3000, 1500);
const LIVING = box('livingRoom', 0, 1720, 3000, 5000);
const SIDES = [wall([0, 0], [0, 1500]), wall([3000, 0], [3000, 1500])];
const INNER = wall([0, 1610], [3000, 1610]);

describe('loggiaOpenSpansOf', () => {
  it('mép ngoài không tường, không phòng: một đoạn đúng bằng cạnh', () => {
    expect(spans(LOGGIA, [...SIDES, INNER], [LIVING])).toEqual([[0, 0, 3000, 0]]);
  });

  it('cạnh đã có tường dọc theo (bám tim hoặc mặt tường): không dựng', () => {
    expect(spans(LOGGIA, [...SIDES, INNER, wall([0, -110], [3000, -110])], [LIVING])).toEqual([]);
  });

  it('cạnh giáp phòng khác mà không có tường giữa: không dựng', () => {
    const below = box('bedroom', 0, -3000, 3000, 0);
    expect(spans(LOGGIA, [...SIDES, INNER], [LIVING, below])).toEqual([]);
  });

  it('tường chỉ phủ một phần: chỉ dựng phần còn hở, bỏ khe dưới 300 mm', () => {
    expect(spans(LOGGIA, [...SIDES, INNER, wall([0, 0], [1000, 0])], [LIVING])).toEqual([[1000, 0, 3000, 0]]);
    expect(spans(LOGGIA, [...SIDES, INNER, wall([0, 0], [2800, 0])], [LIVING])).toEqual([]);
  });

  it('tường và phòng ở tầng khác không tính; tường vuông góc không che cạnh', () => {
    expect(spans(LOGGIA, [...SIDES, INNER, wall([0, 0], [3000, 0], 'L-2')], [LIVING])).toEqual([[0, 0, 3000, 0]]);
    expect(spans(LOGGIA, [...SIDES, INNER, wall([1500, 0], [1500, 900])], [LIVING])).toEqual([[0, 0, 3000, 0]]);
  });

  it('đa giác chiều ngược vẫn dò đúng phía ngoài', () => {
    const reversed = room('loggia', [0, 0], [0, 1500], [3000, 1500], [3000, 0]);
    expect(spans(reversed, [...SIDES, INNER], [LIVING])).toEqual([[3000, 0, 0, 0]]);
  });

  it('đa giác chữ L: hai cạnh của phần khuyết vẫn là mép ngoài', () => {
    const ell = room('loggia', [0, 0], [3000, 0], [3000, 1000], [1000, 1000], [1000, 3000], [0, 3000]);
    const walls = [
      wall([0, 0], [3000, 0]),
      wall([3000, 0], [3000, 1000]),
      wall([1000, 3000], [0, 3000]),
      wall([0, 3000], [0, 0]),
    ];
    expect(spans(ell, walls)).toEqual([
      [3000, 1000, 1000, 1000],
      [1000, 1000, 1000, 3000],
    ]);
  });
});

describe('tường lan can thấp theo loại lan can hồ sơ ghi', () => {
  const low = (patch: object = {}): Wall => ({ ...wall([0, -110], [3000, -110]), kind: 'partition', heightMm: 1100, ...patch }) as unknown as Wall;

  it('chỉ thành lan can khi hồ sơ ghi loại, tường đủ thấp và một phía ngoài nhà', () => {
    expect(isLoggiaRailing(low(), [LOGGIA], false, true)).toBe(true);
    expect(isLoggiaRailing(low(), [LOGGIA], false)).toBe(false);
    expect(isLoggiaRailing(low({ heightMm: 1800 }), [LOGGIA], false, true)).toBe(false);
    expect(isLoggiaRailing(low(), [LOGGIA, box('bedroom', 0, -3000, 3000, -220)], false, true)).toBe(false);
  });

  it('`railingRead` chỉ bật khi hồ sơ ghi loại lan can', () => {
    const base = sceneStyleOf(undefined);
    expect(styleWithDocumentLook(base, { railing: 'glass' } as DocumentLook).exterior?.railingRead).toBe(true);
    expect(styleWithDocumentLook(base, {} as DocumentLook).exterior?.railingRead).toBe(false);
  });
});

describe('hiên hở ở tầng trệt', () => {
  /** Hiên 4 × 2 m không tường ở mỗi tầng, các tầng cao `elevations` mm. */
  const railsOf = (elevations: readonly number[], roofs: SpatialGraph['roofs'] = []): string[] => {
    const sample = createSampleBuilding();
    const levels = elevations.map((elevationMm, i) => ({ ...sample.levels[i]!, elevationMm }));
    const porch = (levelId: string, i: number) => ({ ...box('loggia', 0, 0, 4000, 2000), id: `R-HIEN00000${i}`, levelId, name: 'Hiên', wallIds: [] }) as unknown as Room;
    const graph = { ...sample, levels, rooms: levels.map((level, i) => porch(level.id, i)), walls: [], openings: [], furniture: [], roofs } as SpatialGraph;
    const { nodes } = toPascalScene(graph).scene;
    const lowest = Object.values(nodes).filter((node) => node.id.includes('DRESS-railing-')).map((node) => String(node.parentId).slice('level_'.length));
    return levels.filter((level) => lowest.includes(level.id)).map((level) => String(level.elevationMm));
  };
  const ROOF = [{ id: 'RF-ROOF000001', levelId: 'L-LEVEL000001', nodes: [] }] as unknown as SpatialGraph['roofs'];

  it.each([
    ['nhà hai tầng: trệt không, tầng trên có', [0, 3300], [], ['3300']],
    ['trệt kê bậc thềm 450 mm: vẫn không', [450, 3750], [], ['3750']],
    ['có tầng hầm: hầm và trệt đều không', [-3000, 0, 3300], [], ['3300']],
    ['sàn thấp nhất cao hẳn trên đất (nhà sàn): có', [2200, 5500], [], ['2200', '5500']],
    ['nhà một tầng có mái: không', [0], ROOF, []],
    ['một mặt bằng không mái (căn hộ): giữ', [0], [], ['0']],
  ] as const)('%s', (_, elevations, roofs, expected) => {
    expect(railsOf(elevations, roofs)).toEqual(expected);
  });
});
