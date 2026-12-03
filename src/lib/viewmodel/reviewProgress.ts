/**
 * MỘT cách đếm "đối tượng chưa duyệt" cho mọi màn (BUG-06/28/29/62): Duyệt tầng, Xuất và mọi chỗ
 * nói "còn việc" phải ra cùng một số. Đếm trên đồ thị đã chuẩn hoá: mọi thực thể của tầng có
 * `reviewed === false` (tường, cửa, nội thất, phòng, trục, kích thước, mái), loại nhiều nhất trước.
 */

import { idsOnLevel, isEntityOfKind, type NormalizedSpatial } from '@/domain/spatial/normalize';
import type { EntityKind } from '@/domain/spatial/ids';
import type { LevelId } from '@/domain/spatial/types';
import { formatNumber } from '@/lib/format/number';

export interface UnreviewedTally {
  readonly count: number;
  /** Tầng của đối tượng chưa duyệt đầu tiên — nơi liên kết "đi sửa" dẫn tới. */
  readonly levelId: LevelId | null;
  /** "80 tường, 8 cửa, 2 phòng" — đối tượng chưa duyệt theo loại, loại nhiều nhất trước; rỗng khi không còn. */
  readonly breakdown: string;
}

export const NO_UNREVIEWED: UnreviewedTally = Object.freeze({
  count: 0,
  levelId: null,
  breakdown: '',
});

const KIND_NOUN: Readonly<Record<EntityKind, string>> = {
  level: 'tầng',
  wall: 'tường',
  opening: 'cửa',
  furniture: 'nội thất',
  room: 'phòng',
  axis: 'trục',
  dimension: 'kích thước',
  roof: 'mái',
};

const KINDS = Object.keys(KIND_NOUN) as EntityKind[];

/** Câu "còn duyệt" khi đồ thị chưa về: chưa biết còn gì, nên không báo "đã duyệt xong". */
const PENDING_UNKNOWN = 'tường, phòng';

/** Tầng có bản vẽ mà không có đối tượng nào (AI hỏng hay chưa đọc ra gì): chưa có gì để gọi là "đã duyệt" (QA-12). */
export const PENDING_EMPTY_LEVEL = 'bản vẽ — AI chưa đọc được đối tượng nào';

/** Phần còn chưa duyệt của MỘT tầng ("5 kích thước, 2 nội thất"); `null` khi đã duyệt hết. */
export function pendingReviewTextOf(graph: NormalizedSpatial | null, levelId: LevelId): string | null {
  if (graph === null) return PENDING_UNKNOWN;
  if (idsOnLevel(graph, levelId).length === 0) return PENDING_EMPTY_LEVEL;
  const tally = unreviewedTallyOf(graph, [levelId]);
  return tally.count > 0 ? tally.breakdown : null;
}

export function unreviewedTallyOf(
  graph: NormalizedSpatial | null,
  levelIds: readonly LevelId[],
): UnreviewedTally {
  if (graph === null || levelIds.length === 0) {
    return NO_UNREVIEWED;
  }

  let count = 0;
  let levelId: LevelId | null = null;
  const byKind = new Map<EntityKind, number>();

  for (const id of levelIds) {
    for (const entityId of idsOnLevel(graph, id)) {
      const entity = graph.byId[entityId];

      if (entity !== undefined && !entity.reviewed) {
        count += 1;
        levelId ??= id;
        const kind = KINDS.find((candidate) => isEntityOfKind(candidate, entity));

        if (kind !== undefined) {
          byKind.set(kind, (byKind.get(kind) ?? 0) + 1);
        }
      }
    }
  }

  const breakdown = [...byKind]
    .sort((left, right) => right[1] - left[1])
    .map(([kind, n]) => `${formatNumber(n)} ${KIND_NOUN[kind]}`)
    .join(', ');

  return { count, levelId, breakdown };
}
