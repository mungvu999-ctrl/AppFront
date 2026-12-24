import type { SpatialGraph } from '@/domain/spatial/types';
import type { EntityChange } from '@/lib/commands/types';
import { formatLength } from '@/lib/format/measure';

/**
 * #20 (A9) — tường không được thấp hơn đỉnh ô mở cao nhất trên nó.
 *
 * Chỉ soát những tường mà lượt này chạm tới: tường đổi, và tường chứa ô mở
 * đổi. Câu trả về là lời từ chối; `validateCommit` hoàn lại lượt sửa và nói
 * câu ấy cho người dùng, nên không có gì đã ghi phải hoàn tác bằng tay.
 * Tách khỏi `fromPascal.ts` (trần độ dài file) — nguyên văn.
 */
export const wallBelowOpening = (
  changes: readonly EntityChange[],
  after: Pick<SpatialGraph, 'walls' | 'openings'>,
): string | null => {
  const touched = new Set<string>();

  for (const change of changes) {
    const entity = change.after;

    if (entity === null || entity === undefined) continue;
    // Cổng cao hơn tường rào có sẵn từ bản vẽ: sơn hay dời tường ấy không bị từ chối, chỉ đổi chiều cao mới soát.
    if (change.kind === 'wall' && change.after?.heightMm !== change.before?.heightMm) touched.add(entity.id);
    if (change.kind === 'opening' && 'wallId' in entity) touched.add(entity.wallId);
  }

  for (const wall of after.walls) {
    if (!touched.has(wall.id)) continue;

    const tops = after.openings
      .filter((opening) => opening.wallId === wall.id)
      .map((opening) => opening.sillHeightMm + opening.heightMm);
    const highest = Math.max(...tops);

    if (tops.length > 0 && wall.heightMm < highest) {
      return `Tường cao ${formatLength(wall.heightMm)}, thấp hơn đỉnh ô mở cao nhất trên nó (${formatLength(highest)}). Hạ ô mở trước, hoặc giữ tường cao ít nhất ${formatLength(highest)}.`;
    }
  }

  return null;
};
