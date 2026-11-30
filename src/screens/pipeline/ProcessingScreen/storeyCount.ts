import { formatNumber } from '@/lib/format/number';

import type { ProcessingStageStatus } from './types';

/**
 * Ví dụ `"Đã xử lý xong 2/4 tầng"` — đếm trên các tầng đã có bản vẽ (aesthetic 2.5 #4: bỏ "đã" thứ hai).
 *
 * NO-628: chỉ đếm tầng thật. Mặt cắt (PATCH #34 `isSection`) vẫn chạy pipeline nên có lượt N7,
 * nhưng không phải tầng — như số đầu bảng màn Tầng (`FloorTable`). Toàn mặt cắt thì đếm cả,
 * khỏi câu "0/0 tầng".
 */
export function storeysDoneSentence(
  uploads: readonly { readonly floorId: string }[],
  statuses: readonly ProcessingStageStatus[],
  sectionIds: ReadonlySet<string>,
): string {
  const storeys = uploads.flatMap((upload, index) =>
    sectionIds.has(upload.floorId) ? [] : [index],
  );
  const counted = storeys.length > 0 ? storeys : uploads.map((_, index) => index);
  const done = counted.filter((index) => statuses[index] === 'done').length;
  const count = (value: number): string => formatNumber(value, { fractionDigits: 0 });

  return `Đã xử lý xong ${count(done)}/${count(counted.length)} tầng`;
}
