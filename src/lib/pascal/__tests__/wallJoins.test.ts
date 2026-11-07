/**
 * Khối sạch để xuất: đầu tường hụt/thò nối vào tường cắt ngang, khe thẳng hàng ngắn nối liền,
 * mẩu lủng lẳng và tường trùng ẩn đi; ô mở đứng yên khi đầu `start` dời.
 */

import { describe, expect, it } from 'vitest';

import { createSampleBuilding } from '@/domain/spatial/__fixtures__/sampleBuilding';
import type { Opening, OpeningId, Wall, WallId } from '@/domain/spatial/types';

import { toPascalScene } from '../toPascal';
import { toSpatialGraph } from '../toSpatial';
import { hiddenWallIds, joinWallEnds, startShiftMm } from '../wallJoins';

const base = createSampleBuilding().walls[0]!;
const wallOf = (id: string, sx: number, sy: number, ex: number, ey: number, thicknessMm = 100): Wall => ({
  ...base,
  id: `W-${id.padEnd(10, '0')}` as WallId,
  openingIds: [],
  thicknessMm,
  centreline: { start: { x: sx, y: sy }, end: { x: ex, y: ey } },
});
const endsOf = (walls: readonly Wall[], changed: ReadonlyMap<string, Wall>) =>
  walls.map((w) => (changed.get(w.id) ?? w).centreline);

describe('joinWallEnds', () => {
  const host = wallOf('HOST', 0, 0, 5000, 0, 200);

  it('chữ T: đầu hụt kéo tới tim tường, đầu thò cắt về tim tường', () => {
    const short = wallOf('SHORT', 2000, 3000, 2000, 150);
    const over = wallOf('OVER', 3000, 3000, 3000, -120);
    const [, a, b] = endsOf([host, short, over], joinWallEnds([host, short, over]));
    expect(a!.end).toEqual({ x: 2000, y: 0 });
    expect(b!.end).toEqual({ x: 3000, y: 0 });
  });

  it('góc L: cả hai đầu tự do dời tới giao điểm', () => {
    const a = wallOf('LA', 0, 0, 4800, 0);
    const b = wallOf('LB', 5000, 200, 5000, 4000);
    const [ea, eb] = endsOf([a, b], joinWallEnds([a, b]));
    expect(ea!.end).toEqual({ x: 5000, y: 0 });
    expect(eb!.start).toEqual({ x: 5000, y: 0 });
  });

  it('thẳng hàng: khe ngắn nối về trung điểm, khe rộng (lối đi) và song song lệch trục để nguyên', () => {
    const a = wallOf('CA', 0, 0, 2000, 0);
    const b = wallOf('CB', 2080, 0, 4000, 0);
    const [ea, eb] = endsOf([a, b], joinWallEnds([a, b]));
    expect(ea!.end).toEqual({ x: 2040, y: 0 });
    expect(eb!.start).toEqual({ x: 2040, y: 0 });

    const wide = wallOf('CW', 2900, 0, 5000, 0);
    expect(joinWallEnds([a, wide]).size).toBe(0);
    const offset = wallOf('CO', 2080, 400, 4000, 400);
    expect(joinWallEnds([a, offset]).size).toBe(0);
  });

  it('quá xa (> 500 mm) hoặc khác tầng thì không nối', () => {
    expect(joinWallEnds([host, wallOf('FAR', 2000, 3000, 2000, 700)]).size).toBe(0);
    const other = { ...wallOf('LVL', 2000, 3000, 2000, 150), levelId: 'L-OTHER0010' as Wall['levelId'] };
    expect(joinWallEnds([host, other]).size).toBe(0);
  });
});

describe('hiddenWallIds', () => {
  const host = wallOf('HOST', 0, 0, 5000, 0, 200);

  it('ẩn mẩu lủng lẳng ngắn và tường nằm gọn trong tường thẳng hàng dày hơn', () => {
    const stub = wallOf('STUB', 5000, 0, 5200, 0);
    const twin = wallOf('TWIN', 1000, 10, 3000, 10);
    const keep = wallOf('KEEP', 2500, 0, 2500, 3000);
    expect([...hiddenWallIds([host, stub, twin, keep], new Set())].sort()).toEqual([stub.id, twin.id].sort());
  });

  it('tường mang ô mở không bao giờ ẩn', () => {
    const stub = wallOf('STUB', 5000, 0, 5200, 0);
    expect(hiddenWallIds([host, stub], new Set([stub.id])).size).toBe(0);
  });
});

describe('ô mở đứng yên khi đầu start dời', () => {
  it('startShiftMm đo dọc trục gốc', () => {
    const from = { start: { x: 0, y: 0 }, end: { x: 1000, y: 0 } };
    expect(startShiftMm(from, { start: { x: -150, y: 0 }, end: from.end })).toBe(-150);
  });

  it('toPascal trừ độ dời, toSpatial cộng lại: offset lưu không đổi', () => {
    const graph = createSampleBuilding();
    const sample = graph.openings[0]!;
    const far = 500000;
    const hostWall = wallOf('RTHOST', far, far, far + 6000, far, 200);
    // Đầu start hụt 150 mm trước tường chủ → kéo tới tim tường, ô mở phải lùi theo.
    const wall = { ...wallOf('RTWALL', far + 3000, far + 150, far + 3000, far + 4000), openingIds: ['O-RTOPEN0000' as OpeningId] };
    const opening: Opening = { ...sample, id: 'O-RTOPEN0000' as OpeningId, wallId: wall.id };
    graph.walls = [...graph.walls, hostWall, wall];
    graph.openings = [...graph.openings, opening];

    const { scene } = toPascalScene(graph);
    const node = scene.nodes[`wall_${wall.id}`];
    if (node?.type !== 'wall') throw new Error('thiếu tường');
    expect(node.start[1]).toBeCloseTo(far / 1000, 6);
    const back = toSpatialGraph(scene).graph.openings.find((o) => o.wallId === wall.id);
    expect(back?.offsetMm).toBe(opening.offsetMm);
  });
});
