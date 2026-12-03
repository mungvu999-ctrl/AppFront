/** UX-07 và QA-06: câu "đã xử lý" của màn Tải bản vẽ, và lượt "Xử lý lại" không kèm tệp mới. */

import type { Floor } from '@/api/client';

import type { FloorUploadGateway } from './floorUploadGateway';

/**
 * UX-07: dự án đã có tầng xử lý xong (`areaM2` chỉ có sau khi AI dựng) thì màn nói rõ, không như dự án mới.
 * Đang thả tệp mới (xử lý lại) thì im, để khối điều kiện bên phải dẫn lượt đó.
 * ponytail: #24 không có số mục đã duyệt từng tầng, nên chỉ nói số tầng đã xử lý — không "đang chờ duyệt" (BUG-62).
 */
export function processedNoticeOf(floors: readonly Floor[], pendingFiles: number, isReviewDone = false): string | null {
  if (pendingFiles > 0) return null;
  const processed = floors.filter((floor) => floor.drawings.length > 0 && (floor.areaM2 ?? 0) > 0).length;
  if (processed === 0) return null;
  // HT-01: dự án đã duyệt thì không còn "chờ duyệt" — việc tiếp là Mô hình 3D.
  if (isReviewDone) return `Đã xử lý và duyệt ${processed}/${floors.length} tầng; việc tiếp là Mô hình 3D. Muốn xử lý lại thì bấm Xử lý lại, hoặc thả bản vẽ mới vào tầng; máy sẽ hỏi trước.`;
  return `Đã xử lý ${processed}/${floors.length} tầng; tiến độ duyệt xem ở Duyệt tầng. Muốn xử lý lại (vd. sau khi đổi cài đặt nhận diện) thì bấm Xử lý lại, hoặc thả bản vẽ mới vào tầng; máy sẽ hỏi trước.`;
}

/** QA-06: nhờ máy chủ chạy lại mọi tầng; `null` khi xong, câu lỗi tiếng Việt khi hỏng. Cổng cũ không có thì coi như xong. */
export async function rerunProblemOf(gateway: FloorUploadGateway, projectId: string): Promise<string | null> {
  const result = await gateway.rerunLatestUploads?.({ projectId });
  return result === undefined || result.ok ? null : gateway.describeApiFailure(result.error).sentence;
}
