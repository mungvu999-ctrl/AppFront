/** @vitest-environment node */
import { describe, expect, it, vi } from 'vitest';

import type { DrawingSetClient } from '@/api/drawingSetClient';

import { readStackShifts } from '../stackShifts';

type Sets = Pick<DrawingSetClient, 'list' | 'read' | 'readBuilding'>;

const summary = (id: string, status: string) => ({ id, status, createdAt: '2026-11-01T00:00:00.000Z', fileCount: 1, viewCount: 2 });
const views = (prefix: string, lower: string, upper: string) => [
  { id: `${prefix}1`, target: { mode: 'floor', floorId: lower } },
  { id: `${prefix}2`, target: { mode: 'floor', floorId: upper } },
];
const stacking = (prefix: string, x: number) => ({
  [`${prefix}2`]: { lowerRef: `${prefix}1`, shiftMm: { x, y: 0 }, confidence: 0.8, trusted: true, hits: [], unchecked: [] },
});

/** Client giả: `sets` theo id → hình + kết quả chồng tầng; `failRead` cho N57 lỗi ở bộ đó. */
const fakeSets = (items: ReturnType<typeof summary>[], data: Record<string, { views: unknown; stacking: unknown }>, failRead = '') =>
  ({
    list: vi.fn().mockResolvedValue({ ok: true, data: { items } }),
    read: vi.fn(async ({ setId }: { setId: string }) =>
      setId === failRead ? { ok: false, error: { kind: 'network' } } : { ok: true, data: { id: setId, views: data[setId]?.views } },
    ),
    readBuilding: vi.fn(async ({ setId }: { setId: string }) => ({ ok: true, data: { enabled: true, stacking: data[setId]?.stacking } })),
  }) as unknown as Sets;

describe('readStackShifts — trang 3D đọc độ dời chồng tầng của các bộ đã xác nhận', () => {
  it('chỉ bộ `confirmed`; hai bộ cùng nhắm một tầng thì bộ mới nhất (đứng đầu N58) thắng', async () => {
    const sets = fakeSets([summary('s-new', 'confirmed'), summary('s-review', 'review'), summary('s-old', 'confirmed')], {
      's-new': { views: views('a', 'L1', 'L2'), stacking: stacking('a', 100) },
      's-old': { views: views('b', 'L1', 'L2'), stacking: stacking('b', 999) },
      's-review': { views: views('c', 'L1', 'L3'), stacking: stacking('c', 5) },
    });

    expect([...(await readStackShifts(sets, 'p1'))]).toEqual([['L2', { lowerId: 'L1', shiftMm: { x: 100, y: 0 } }]]);
    expect(vi.mocked(sets.readBuilding).mock.calls.map(([input]) => input.setId)).toEqual(['s-new', 's-old']);
  });

  it('đọc hỏng không chặn trang: N58 lỗi → rỗng; một bộ lỗi thì chỉ bỏ bộ đó', async () => {
    const broken = { ...fakeSets([], {}), list: vi.fn().mockResolvedValue({ ok: false, error: { kind: 'network' } }) } as unknown as Sets;
    expect((await readStackShifts(broken, 'p1')).size).toBe(0);

    const sets = fakeSets(
      [summary('s1', 'confirmed'), summary('s2', 'confirmed')],
      { s1: { views: views('a', 'L1', 'L2'), stacking: stacking('a', 7) }, s2: { views: views('b', 'L2', 'L3'), stacking: stacking('b', 9) } },
      's1',
    );
    expect([...(await readStackShifts(sets, 'p1'))]).toEqual([['L3', { lowerId: 'L2', shiftMm: { x: 9, y: 0 } }]]);
  });
});
