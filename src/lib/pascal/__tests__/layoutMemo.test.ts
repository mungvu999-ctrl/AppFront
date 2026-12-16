/**
 * L7-07 — cổng đối chiếu ô nhớ `searchPlacement` (`layoutMemo.ts`): dò có nhớ phải cho kết quả TRÙNG 100 % bản dò lại mọi
 * lần (`?disable=layoutMemo`). Phần tổng hợp chạy mọi máy; phần 23 căn thật (toàn bộ `toPascalScene` gồm bộ chọn + thang
 * dời, chuỗi sửa → Ctrl+Z → Ctrl+Shift+Z khi ô nhớ đang ấm) chỉ chạy khi có sổ chụp (`replayGraphs.ts`, máy dev).
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

import type { Furniture, Point, SpatialGraph, Wall } from '@/domain/spatial/types';

import { registerServerLibrary } from '../furnitureCatalog';
import { clearLayoutMemo, layoutMemoStats, layoutSearchKeyOf, memoSearchPlacement, setLayoutMemoEnabled } from '../layoutMemo';
import { searchPlacement, type Block, type LayoutRoom, type Piece, type SearchOptions } from '../layoutSearch';
import { LIBRARY_QUALITY } from '../libraryQuality';
import LIBRARY from '../libraryRoles.json' with { type: 'json' };
import { classOf } from '../sceneLayer';
import { roomSetReport, roomSetUnplaced } from '../sceneVariety';
import { toPascalScene } from '../toPascal';
import { REPLAY_FLATS, replayAvailable, replayGraph } from './replayGraphs';

afterEach(() => {
  setLayoutMemoEnabled(true);
  clearLayoutMemo();
});

/** Phòng 4 × 3 m, tường dày 0,2 m, một cửa 0,9 m ở cạnh dưới. */
const room = (): LayoutRoom => {
  const outline: Point[] = [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 3 },
    { x: 0, y: 3 },
  ];
  const edges = outline.map((a, i) => {
    const b = outline[(i + 1) % 4] as Point;
    const lengthM = Math.hypot(b.x - a.x, b.y - a.y);
    const e = { x: (b.x - a.x) / lengthM, y: (b.y - a.y) / lengthM };
    return { a, b, lengthM, inward: { x: -e.y, y: e.x }, wallHalfM: 0.1, walled: [{ from: 0, to: lengthM }], openings: i === 0 ? [{ from: 1, to: 1.9 }] : [] };
  });
  const walls: Block[] = edges.map((g) => ({
    cx: (g.a.x + g.b.x) / 2,
    cy: (g.a.y + g.b.y) / 2,
    w: g.lengthM + 0.2,
    d: 0.2,
    rotationDeg: (Math.atan2(g.b.y - g.a.y, g.b.x - g.a.x) * 180) / Math.PI,
    origin: 'wall',
  }));
  return {
    id: 'R',
    outline,
    edges,
    doors: [{ at: { x: 1.45, y: 0 }, inward: { x: 0, y: 1 }, widthM: 0.9, wallHalfM: 0.1 }],
    blocks: [...walls, { cx: 1.45, cy: 0.55, w: 0.9, d: 0.9, rotationDeg: 0, origin: 'swing' }],
  };
};
const bed: Piece = { id: 'B', role: 'doubleBed', dims: [1.6, 0.5, 2.0], box: { cx: 1.5, cy: 0.6, w: 1.6, d: 2, rotationDeg: 0 }, wallBack: true, movable: true };
const cands = [
  { modelId: 'a', dims: [1.6, 0.5, 2.0] as const, cost: 0.2 },
  { modelId: 'b', dims: [1.4, 0.5, 1.9] as const, cost: 0.4 },
];
const sofa: Block = { cx: 3.2, cy: 2.4, w: 1.4, d: 0.8, rotationDeg: 0, origin: 'set', id: 'S' };

describe('L7-07 — ô nhớ searchPlacement: cùng kết quả, trúng khi lặp lại', () => {
  it('lần đầu dò thật, lần sau cùng đầu vào (đối tượng mới) trả đúng kết quả nhớ', () => {
    const direct = searchPlacement(room(), bed, cands, [sofa]);
    const first = memoSearchPlacement(room(), bed, cands, [sofa]);
    const again = memoSearchPlacement(room(), { ...bed }, cands.map((c) => ({ ...c })), [{ ...sofa }]);
    expect(first).toEqual(direct);
    expect(again).toBe(first);
    expect(layoutMemoStats).toEqual({ hits: 1, misses: 1 });
  });

  it('đổi bất kỳ đầu vào nào (vật chặn, tuỳ chọn, phòng) → dò lại, kết quả = dò thẳng', () => {
    const variants: [LayoutRoom, Piece, Block[], Parameters<typeof searchPlacement>[4]][] = [
      [room(), bed, [sofa], {}],
      [room(), bed, [{ ...sofa, cx: 3.1 }], {}],
      [room(), bed, [sofa], { far: true }],
      [room(), bed, [sofa], { relax: true }],
      [room(), { ...bed, box: { ...bed.box, cy: 1.2 } }, [sofa], {}],
      [{ ...room(), blocks: room().blocks.slice(0, 4) }, bed, [sofa], {}],
    ];
    for (const [r, p, placed, opts] of variants) expect(memoSearchPlacement(r, p, cands, placed, opts)).toEqual(searchPlacement(r, p, cands, placed, opts));
    expect(layoutMemoStats.misses).toBe(variants.length);
  });

  it('chữ ký phân biệt −0 / 0 và trường vắng / `undefined`', () => {
    const r = room();
    expect(layoutSearchKeyOf(r, bed, cands, [{ ...sofa, cx: -0 }])).not.toBe(layoutSearchKeyOf(r, bed, cands, [{ ...sofa, cx: 0 }]));
    expect(layoutSearchKeyOf(r, bed, cands, [sofa], { far: undefined } as unknown as SearchOptions)).not.toBe(layoutSearchKeyOf(r, bed, cands, [sofa], {}));
  });

  it('tắt ô nhớ (`?disable=layoutMemo`) → luôn dò thật', () => {
    setLayoutMemoEnabled(false);
    memoSearchPlacement(room(), bed, cands, [sofa]);
    memoSearchPlacement(room(), bed, cands, [sofa]);
    expect(layoutMemoStats).toEqual({ hits: 0, misses: 0 });
  });
});

type Edit = (g: SpatialGraph) => SpatialGraph | null;
const shift = (p: Point, dx: number, dy: number): Point => ({ x: p.x + dx, y: p.y + dy });
const moveWall =
  (k: number): Edit =>
  (g) => {
    const w = g.walls[Math.floor((k * g.walls.length) / 3)];
    if (w === undefined) return null;
    const { start, end } = w.centreline;
    const len = Math.hypot(end.x - start.x, end.y - start.y) || 1;
    const [nx, ny] = [(-(end.y - start.y) / len) * 300, ((end.x - start.x) / len) * 300];
    const moved = { ...w, centreline: { start: shift(start, nx, ny), end: shift(end, nx, ny) } } as Wall;
    return { ...g, walls: g.walls.map((x) => (x.id === w.id ? moved : x)) };
  };
const moveItem =
  (k: number): Edit =>
  (g) => {
    const ai = g.furniture.filter((f) => classOf(f) === 'ai');
    const f = ai[Math.floor((k * ai.length) / 2)];
    if (f === undefined) return null;
    const { min, max } = f.boundingBox;
    const moved = { ...f, centre: shift(f.centre, 400, -300), boundingBox: { min: shift(min, 400, -300), max: shift(max, 400, -300) }, edited: true } as Furniture;
    return { ...g, furniture: g.furniture.map((x) => (x.id === f.id ? moved : x)) };
  };
const EDITS: readonly Edit[] = [moveWall(0), moveWall(1), moveWall(2), moveItem(0), moveItem(1)];

/** Ảnh chụp đầy đủ một lượt dựng: node cảnh + sổ bộ chọn (quyết định, dời chỗ) + món chưa bố trí được. */
const snapshotOf = (g: SpatialGraph, furnish: 'off' | 'on'): string =>
  JSON.stringify([toPascalScene(g, { furnish }), roomSetReport(), roomSetUnplaced()]);

/** Chuỗi lượt dựng như phiên sửa thật: gốc, rồi mỗi sửa → Ctrl+Z (về gốc) → Ctrl+Shift+Z (lại bản sửa). */
const sequenceOf = (base: SpatialGraph): SpatialGraph[] =>
  [base, ...EDITS.flatMap((edit) => {
    const g = edit(base);
    return g === null ? [] : [g, base, g];
  })];

describe.skipIf(!replayAvailable())('L7-07 — 23 căn thật: dựng cảnh có ô nhớ trùng 100 % bản dò lại mọi lần', () => {
  beforeAll(() => {
    const ids = [...new Set(Object.values(LIBRARY.roles as Record<string, string[]>).flat())];
    registerServerLibrary(
      ids.flatMap((id) => {
        const u = LIBRARY_QUALITY.models[id]?.useMm;
        return u === undefined ? [] : [{ id, widthMm: u[0], heightMm: u[1], depthMm: u[2], modelUrl: `https://x.test/${id}.glb` }];
      }),
    );
  });

  it.each(REPLAY_FLATS.map((flat) => [flat]))('%s', (flat) => {
    const seq = sequenceOf(replayGraph(flat));
    for (const furnish of ['off', 'on'] as const) {
      setLayoutMemoEnabled(false);
      const expected = seq.map((g) => snapshotOf(g, furnish));
      setLayoutMemoEnabled(true);
      clearLayoutMemo();
      const actual = seq.map((g) => snapshotOf(g, furnish));
      for (const [i, snap] of actual.entries()) expect(snap, `${flat} furnish=${furnish} lượt ${i}`).toBe(expected[i]);
    }
    // Ô nhớ thật sự được dùng (Ctrl+Z / Ctrl+Shift+Z trúng) — không thì phép đối chiếu không chứng minh gì.
    expect(layoutMemoStats.hits).toBeGreaterThan(0);
  }, 300_000);
});
