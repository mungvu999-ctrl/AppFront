import { describe, expect, it } from 'vitest';

import { createSampleBuilding, sampleLevelId } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial, type NormalizedSpatial } from '@/domain/spatial/normalize';

import { NO_UNREVIEWED, PENDING_EMPTY_LEVEL, pendingReviewTextOf, unreviewedTallyOf } from './reviewProgress';

/** Đồ thị mẫu với cờ duyệt đặt lại: mọi thực thể đã duyệt, trừ các id trong `pending`. */
function graphWith(pending: (id: string) => boolean): NormalizedSpatial {
  const graph = normalizeSpatial(createSampleBuilding());
  const byId = Object.fromEntries(
    Object.entries(graph.byId).map(([id, entity]) => [id, { ...entity, reviewed: !pending(id) }]),
  ) as NormalizedSpatial['byId'];

  return { ...graph, byId };
}

describe('unreviewedTallyOf (BUG-06/28/29)', () => {
  const level = sampleLevelId(1);

  it('không đồ thị hoặc không tầng: không còn gì', () => {
    expect(unreviewedTallyOf(null, [level])).toBe(NO_UNREVIEWED);
    expect(
      unreviewedTallyOf(
        graphWith(() => true),
        [],
      ),
    ).toBe(NO_UNREVIEWED);
  });

  it('duyệt hết mọi loại thì đếm 0', () => {
    expect(
      unreviewedTallyOf(
        graphWith(() => false),
        [level],
      ).count,
    ).toBe(0);
  });

  it('đếm cả kích thước và nội thất, không chỉ tường, loại nhiều nhất trước', () => {
    const graph = normalizeSpatial(createSampleBuilding());
    const onLevel = graph.byLevel[level] ?? [];
    const dimensions = onLevel.filter((id) => graph.byKind.dimension.includes(id)).slice(0, 2);
    const furniture = onLevel.filter((id) => graph.byKind.furniture.includes(id)).slice(0, 1);
    expect(dimensions).toHaveLength(2);
    expect(furniture).toHaveLength(1);

    const pending = new Set<string>([...dimensions, ...furniture]);
    const tally = unreviewedTallyOf(
      graphWith((id) => pending.has(id)),
      [level],
    );

    expect(tally.count).toBe(3);
    expect(tally.levelId).toBe(level);
    expect(tally.breakdown).toBe('2 kích thước, 1 nội thất');
  });
});

describe('pendingReviewTextOf (QA-12)', () => {
  it('tầng duyệt hết thì null, tầng không có đối tượng nào (AI hỏng) không phải "đã duyệt xong"', () => {
    const graph = graphWith(() => false);

    expect(pendingReviewTextOf(graph, sampleLevelId(1))).toBeNull();
    expect(pendingReviewTextOf({ ...graph, byLevel: { ...graph.byLevel, [sampleLevelId(1)]: [] } }, sampleLevelId(1))).toBe(
      PENDING_EMPTY_LEVEL,
    );
  });
});
