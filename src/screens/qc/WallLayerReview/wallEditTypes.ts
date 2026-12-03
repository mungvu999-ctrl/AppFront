/**
 * Hai mảnh hợp đồng thêm cho QA-17 (sửa chiều cao) và QA-18 (làm lại), tách khỏi `types.ts` (đóng
 * băng ở L1, đã chạm trần độ dài) — `types.ts` nối chúng bằng `extends`.
 */

import type { WallId } from '@/domain/spatial/types';

/** Ô "Chiều cao" sửa được trong thanh tra tường. */
export interface WallInspectorHeightEdit {
  /** Số theo đơn vị dự án; vắng = chỉ đọc. */
  readonly heightEdit?: { readonly valueText: string; readonly unit: 'mm' | 'm' } | null;
}

/** Hành động thêm của màn Tường. */
export interface WallEditActions {
  /** Đổi chiều cao tường (mm), hoàn tác được. */
  readonly onChangeHeight?: ((wallId: WallId, heightMm: number) => void) | undefined;
  /** Làm lại bước vừa hoàn tác (Ctrl+Shift+Z / Ctrl+Y). Vắng = màn không có nút Làm lại. */
  readonly onRedo?: () => void;
}
