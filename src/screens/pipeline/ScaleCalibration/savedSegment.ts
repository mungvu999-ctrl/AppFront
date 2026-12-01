/**
 * Nhớ đoạn đo đã xác nhận của từng tầng trong trình duyệt (UX-49/UX-08). Tách từ
 * `useScaleCalibration.ts` (NHA-45); màn Nhãn phòng cũng đọc nó để vẽ lại đoạn đo.
 */

import type { ImageRatioPoint } from './types';

/**
 * UX-49/UX-08: đoạn đo đã xác nhận được giữ theo tầng (tỉ lệ 0..1 trên ảnh), để mở lại màn Tỷ lệ
 * thấy ngay đoạn đã đo và chỉ cần sửa số. ponytail: lưu ở trình duyệt này; máy chủ chưa có chỗ
 * giữ đoạn đo (cần trường mới trong hợp đồng N16 nếu muốn thấy trên máy khác).
 */
const SAVED_SEGMENT_PREFIX = 'scale-segment:';

export interface SavedSegment {
  readonly start: ImageRatioPoint;
  readonly end: ImageRatioPoint;
}

const isRatioPoint = (value: unknown): value is ImageRatioPoint =>
  typeof value === 'object' &&
  value !== null &&
  Number.isFinite((value as { x?: unknown }).x) &&
  Number.isFinite((value as { y?: unknown }).y);

export function readSavedSegment(floorId: string): SavedSegment | null {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(SAVED_SEGMENT_PREFIX + floorId) ?? 'null');
    const segment = parsed as Partial<SavedSegment> | null;
    return segment !== null && isRatioPoint(segment.start) && isRatioPoint(segment.end)
      ? { start: segment.start, end: segment.end }
      : null;
  } catch {
    return null;
  }
}

export function writeSavedSegment(floorId: string, segment: SavedSegment): void {
  try {
    window.localStorage.setItem(SAVED_SEGMENT_PREFIX + floorId, JSON.stringify(segment));
  } catch {
    // Trình duyệt chặn bộ nhớ: mất đoạn đo khi mở lại, tỷ lệ vẫn lưu trên máy chủ.
  }
}
