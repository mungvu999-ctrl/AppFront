/** @vitest-environment node */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { DrawingSetClient } from '@/api/drawingSetClient';
import { reportError } from '@/lib/errors';

import { loadStackShifts, readStackShifts, STACK_READ_BUDGET_MS } from '../stackShifts';

vi.mock('@/lib/errors', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  reportError: vi.fn(),
}));
const appClient = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock('@/api/drawingSetClient', () => ({ createAppDrawingSetClient: appClient.create }));

type Sets = Pick<DrawingSetClient, 'list' | 'read' | 'readBuilding'>;
interface SetData {
  readonly views: unknown;
  readonly stacking?: unknown;
}

const summary = (id: string, status = 'confirmed', createdAt = '2026-11-01T00:00:00.000Z') => ({
  id,
  status,
  createdAt,
  fileCount: 1,
  viewCount: 2,
});
const views = (prefix: string, lower: string, upper: string) => [
  { id: `${prefix}1`, target: { mode: 'floor', floorId: lower } },
  { id: `${prefix}2`, target: { mode: 'floor', floorId: upper } },
];
const entry = (lowerRef: string, x: number, trusted = true) => ({
  lowerRef,
  shiftMm: { x, y: 0 },
  confidence: 0.8,
  trusted,
  hits: trusted ? [] : ['X-06'],
  unchecked: [],
});
const stacking = (prefix: string, x: number, trusted = true) => ({
  [`${prefix}2`]: entry(`${prefix}1`, x, trusted),
});
const NETWORK = { ok: false, error: { kind: 'network' } };

/** Client giả: `data` theo id bộ; `broken` cho N57/`building` của bộ đó trả lỗi hay ném. */
const fakeSets = (
  items: ReturnType<typeof summary>[],
  data: Record<string, SetData>,
  broken: Record<string, 'read' | 'building' | 'throw'> = {},
) =>
  ({
    list: vi.fn().mockResolvedValue({ ok: true, data: { items } }),
    read: vi.fn(async ({ setId }: { setId: string }) => {
      if (broken[setId] === 'throw') throw new Error('hỏng');
      return broken[setId] === 'read'
        ? NETWORK
        : { ok: true, data: { id: setId, views: data[setId]?.views } };
    }),
    readBuilding: vi.fn(async ({ setId }: { setId: string }) =>
      broken[setId] === 'building'
        ? NETWORK
        : { ok: true, data: { enabled: true, stacking: data[setId]?.stacking } },
    ),
  }) as unknown as Sets;

const contexts = () => vi.mocked(reportError).mock.calls.map(([, context]) => context);

beforeEach(() => {
  vi.mocked(reportError).mockClear();
});

describe('readStackShifts — trang 3D đọc độ dời chồng tầng của các bộ đã xác nhận', () => {
  it('chỉ bộ `confirmed`; bộ mới nhất (đứng đầu N58) thắng', async () => {
    const sets = fakeSets([summary('s-new'), summary('s-review', 'review'), summary('s-old')], {
      's-new': { views: views('a', 'L1', 'L2'), stacking: stacking('a', 100) },
      's-old': { views: views('b', 'L1', 'L2'), stacking: stacking('b', 999) },
      's-review': { views: views('c', 'L1', 'L3'), stacking: stacking('c', 5) },
    });

    expect([...(await readStackShifts(sets, 'p1'))]).toEqual([
      ['L2', { lowerId: 'L1', shiftMm: { x: 100, y: 0 } }],
    ]);
    expect(vi.mocked(sets.readBuilding).mock.calls.map(([input]) => input.setId)).toEqual([
      's-new',
      's-old',
    ]);
  });

  it('bộ mới nhất theo `createdAt` thắng kể cả khi N58 trả bộ cũ trước', async () => {
    const sets = fakeSets(
      [
        summary('s-old', 'confirmed', '2026-11-01T00:00:00.000Z'),
        summary('s-new', 'confirmed', '2026-11-20T00:00:00.000Z'),
      ],
      {
        's-new': { views: views('a', 'L1', 'L2'), stacking: stacking('a', 100) },
        's-old': { views: views('b', 'L1', 'L2'), stacking: stacking('b', 999) },
      },
    );

    expect([...(await readStackShifts(sets, 'p1'))]).toEqual([
      ['L2', { lowerId: 'L1', shiftMm: { x: 100, y: 0 } }],
    ]);
  });

  it('bộ mới hơn phủ tầng bằng cặp không tin (hay không có độ dời) → bộ cũ hơn không lấp tầng đó', async () => {
    const oldViews = [
      ...views('c', 'L1', 'L2'),
      { id: 'c3', target: { mode: 'floor', floorId: 'L4' } },
    ];
    const sets = fakeSets([summary('s-new'), summary('s-mid'), summary('s-old')], {
      's-new': { views: views('a', 'L1', 'L2'), stacking: stacking('a', 70, false) },
      's-mid': {
        views: views('b', 'L2', 'L3'),
        stacking: { b2: { ...entry('b1', 1, false), shiftMm: undefined } },
      },
      's-old': { views: oldViews, stacking: { c2: entry('c1', 999), c3: entry('c2', 4) } },
    });

    // L2 do s-new phủ (không tin): s-old không lấp. L4 không bộ mới nào phủ → lấy từ s-old.
    expect([...(await readStackShifts(sets, 'p1'))]).toEqual([
      ['L4', { lowerId: 'L2', shiftMm: { x: 4, y: 0 } }],
    ]);
  });

  it('N58 lỗi → rỗng, báo một lần; bộ đọc lỗi hay ném chỉ mất phần của nó, mỗi chỗ hỏng báo một lần', async () => {
    const broken = {
      ...fakeSets([], {}),
      list: vi.fn().mockResolvedValue(NETWORK),
    } as unknown as Sets;
    expect((await readStackShifts(broken, 'p1')).size).toBe(0);
    expect(contexts()).toEqual([{ source: 'stackShifts', projectId: 'p1', step: 'list' }]);
    vi.mocked(reportError).mockClear();

    const sets = fakeSets(
      [summary('s1'), summary('s2'), summary('s3'), summary('s4')],
      {
        s1: { views: views('a', 'L1', 'L2'), stacking: stacking('a', 7) },
        s2: { views: views('b', 'L2', 'L3'), stacking: stacking('b', 9) },
        s3: { views: views('c', 'L3', 'L4'), stacking: stacking('c', 3) },
        s4: { views: views('d', 'L4', 'L5'), stacking: stacking('d', 1) },
      },
      { s1: 'read', s3: 'building', s4: 'throw' },
    );
    expect([...(await readStackShifts(sets, 'p1'))]).toEqual([
      ['L3', { lowerId: 'L2', shiftMm: { x: 9, y: 0 } }],
    ]);
    expect(contexts()).toEqual([
      // `building` đọc trước N57 nên lỗi `building` báo trước.
      { source: 'stackShifts', projectId: 'p1', setId: 's3', step: 'building' },
      { source: 'stackShifts', projectId: 'p1', setId: 's1', step: 'read' },
      { source: 'stackShifts', projectId: 'p1', setId: 's4', step: 'set' },
    ]);
  });

  it('công tắc tắt (`building.enabled: false`) hay bộ chưa chồng tầng → không đọc N57 (NO-687 d)', async () => {
    const sets = fakeSets([summary('s-off'), summary('s-flat')], {
      's-off': { views: views('a', 'L1', 'L2'), stacking: stacking('a', 100) },
      's-flat': { views: views('b', 'L1', 'L2') },
    });
    vi.mocked(sets.readBuilding).mockImplementation(
      async ({ setId }) =>
        ({ ok: true, data: setId === 's-off' ? { enabled: false } : { enabled: true } }) as never,
    );

    expect((await readStackShifts(sets, 'p1')).size).toBe(0);
    expect(sets.readBuilding).toHaveBeenCalledTimes(2);
    expect(sets.read).not.toHaveBeenCalled();
    expect(reportError).not.toHaveBeenCalled();
  });

  it('huỷ (rời trang, hết ngân sách) thì im lặng', async () => {
    const aborted = {
      ...fakeSets([], {}),
      list: vi.fn().mockResolvedValue({ ok: false, error: { kind: 'aborted' } }),
    } as unknown as Sets;

    expect((await readStackShifts(aborted, 'p1')).size).toBe(0);
    expect(reportError).not.toHaveBeenCalled();
  });
});

describe('loadStackShifts — lối của trang 3D, không bao giờ ném', () => {
  afterEach(() => {
    vi.useRealTimers();
    appClient.create.mockReset();
  });

  it('đọc xong trong ngân sách → độ dời', async () => {
    appClient.create.mockReturnValue(
      fakeSets([summary('s1')], {
        s1: { views: views('a', 'L1', 'L2'), stacking: stacking('a', 5) },
      }),
    );

    expect([...(await loadStackShifts('p1'))]).toEqual([
      ['L2', { lowerId: 'L1', shiftMm: { x: 5, y: 0 } }],
    ]);
  });

  it('client hỏng (ném) → rỗng, báo lỗi; trang vẫn mở', async () => {
    appClient.create.mockImplementation(() => {
      throw new Error('không dựng được client');
    });

    expect((await loadStackShifts('p1')).size).toBe(0);
    expect(contexts()).toEqual([{ source: 'stackShifts', projectId: 'p1', step: 'load' }]);
  });

  it('quá ngân sách → rỗng ngay (không chờ, không áp muộn), huỷ lượt đọc đang treo', async () => {
    vi.useFakeTimers();
    let signal: AbortSignal | undefined;
    appClient.create.mockReturnValue({
      list: vi.fn((input: { signal?: AbortSignal }) => {
        signal = input.signal;
        return new Promise(() => undefined);
      }),
    });
    const loaded = loadStackShifts('p1');
    await vi.advanceTimersByTimeAsync(STACK_READ_BUDGET_MS);

    expect((await loaded).size).toBe(0);
    expect(signal?.aborted).toBe(true);
    expect(contexts()).toEqual([{ source: 'stackShifts', projectId: 'p1', step: 'budget' }]);
  });

  it('trang đóng trước khi đọc xong → rỗng, im lặng', async () => {
    appClient.create.mockReturnValue({ list: vi.fn(() => new Promise(() => undefined)) });
    const page = new AbortController();
    const loaded = loadStackShifts('p1', page.signal);
    page.abort();

    expect((await loaded).size).toBe(0);
    expect(reportError).not.toHaveBeenCalled();
  });
});
