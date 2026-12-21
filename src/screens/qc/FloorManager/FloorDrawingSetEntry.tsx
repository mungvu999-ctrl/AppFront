/**
 * Lối vào "Tải cả bộ hồ sơ" — VIEW THUẦN, một thanh gọn dưới bảng đề xuất. Container chỉ dựng nó khi
 * công tắc bật và người dùng sửa được; không có biến thể "tắt" (R-69).
 */

import { Button } from '@/components/ui/Button';

const TITLE = 'Tải cả bộ hồ sơ';
const DESCRIPTION =
  'Chọn nhiều tệp hoặc một PDF nhiều trang một lần, không cần tạo tầng trước. Máy chia thành các hình và gợi ý loại; bạn sửa rồi xác nhận thì mới tạo tầng.';
/** K19 L5: dự án chưa chọn phong cách và loại nhà; màn bộ hồ sơ hỏi trước khi cho chọn tệp. */
export const NEEDS_CHOICE_DESCRIPTION = 'Dự án chưa chọn phong cách và loại nhà. Mở để chọn trước, rồi mới tải được bộ hồ sơ.';

export interface FloorDrawingSetEntryProps {
  readonly onOpen: () => void;
  /** K19 L5 — thiếu phong cách hoặc loại nhà: thay câu mô tả bằng câu nhắc chọn trước. */
  readonly needsChoice?: boolean;
}

export function FloorDrawingSetEntry({ needsChoice = false, onOpen }: FloorDrawingSetEntryProps) {
  return (
    <section aria-label={TITLE} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-border-default px-4 py-2">
      <p className="min-w-0 flex-1 basis-72 text-[14px] text-text-secondary">
        <span className="font-semibold text-text-primary">{TITLE}.</span> {needsChoice ? NEEDS_CHOICE_DESCRIPTION : DESCRIPTION}
      </p>
      <Button onClick={onOpen} size="sm" variant="secondary">
        {TITLE}
      </Button>
    </section>
  );
}
