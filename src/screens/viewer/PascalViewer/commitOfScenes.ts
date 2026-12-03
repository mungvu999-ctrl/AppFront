/** Phần chênh giữa hai cảnh thành `PascalCommit` — tách khỏi `usePascalEdits.ts` (trần độ dài file), nguyên văn. */
import { diffScenes, isEmptyDiff } from '@/lib/pascal/diff';
import type { PascalCommit } from '@/lib/pascal/guard';
import { isAutoSurface } from '@/lib/pascal/toSpatial';
import type { PascalScene } from '@/lib/pascal/types';

/** Phần chênh thành lời khai của Pascal về những node đã đụng tới. */
export const commitOfScenes = (
  previous: PascalScene,
  next: PascalScene,
): PascalCommit | null => {
  const diff = diffScenes(previous, next);

  if (isEmptyDiff(diff)) return null;

  // Sàn/trần Pascal tự đặt theo tường (`isAutoSurface`) không phải phần sửa của người dùng.
  const auto = (nodeId: string) => isAutoSurface(previous.nodes[nodeId]) || isAutoSurface(next.nodes[nodeId]);
  const upserted = diff.upsert.map((node) => node.id).filter((nodeId) => !auto(nodeId));
  const removed = diff.remove.filter((nodeId) => !auto(nodeId));

  if (upserted.length === 0 && removed.length === 0) return null;

  return { origin: 'local', changedNodeIds: [...upserted, ...removed], removedNodeIds: removed };
};
