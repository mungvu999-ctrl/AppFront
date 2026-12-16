/**
 * Cụm nổi góc trên phải bản vẽ (khe `status` của `QcWorkspace`) của màn Lớp đối tượng — đúng khuôn QC-SHELL
 * (`WallLayerStatusBar.tsx`, `.orca-notes/T3-qcshell.md` mục H): tự dựng
 * bằng `div` trần, KHÔNG dùng `src/components/shell/StatusBar` (component
 * đó tự `toFixed(2)` số thô bên trong, nằm trong sổ nợ `no-raw-number` đã
 * ghi ở `CLAUDE.md`, không phải khuôn để chép).
 *
 * `ObjectLayerStatusBarProps` (`objectLayerTypes.ts`, đóng băng) khác hẳn
 * `WallLayerStatusBarProps`: không có `cursorLabel`/`scaleLabel`/`saveLabel`
 * — thay vào đó mang thẳng trạng thái màn (`state`, các `*Notice`) và
 * hành động (`onUndo`). Vì vậy khuôn ba cột "toạ độ ·
 * tỷ lệ · lưu" của màn anh em không áp được nguyên văn; bố cục ở đây là bộ
 * đếm (trái) · ghi chú trạng thái đang hoạt động, nếu có (giữa) · hành
 * động (phải). Nút thu gọn hai panel ở cuối ray công cụ như màn Tường.
 *
 * ## A7 — không có trường "trạng thái tự lưu" riêng, dùng `aria-live`
 *
 * A7 đòi hệ thống "tự lưu và nói ra trạng thái đó cho trình đọc màn hình",
 * nhưng hợp đồng props ở đây không có một chuỗi `saveLabel` như màn anh em.
 * Bộ đếm `reviewProgressLabel` là thứ DUY NHẤT thay đổi ngay sau một thao
 * tác đã tự lưu (duyệt/gộp lệnh), nên bọc chính nó bằng `aria-live="polite"`
 * là cách nói ra trạng thái đó cho trình đọc màn hình mà không cần thêm một
 * trường mới vào hợp đồng đã đóng băng của T4.
 */

import { cn } from '@/lib/utils';

import type { ObjectLayerStatusBarProps } from './objectLayerTypes';

const STATUS_BAR_ARIA_LABEL = 'Thanh trạng thái';
/** Nút chữ cao 24 px: vùng chạm tối thiểu WCAG 2.5.8 trong thanh 32 px (BUG-325, trước đó 49×18). */
const UNDO_LABEL = 'Hoàn tác';

export function ObjectLayerStatusBar({
  saveLabel = null,
  reviewProgressLabel,
  errorMessage,
  viewerRoleNotice,
  furnitureAttentionNotice,
  onUndo,
}: ObjectLayerStatusBarProps) {
  /* Câu rỗng đã ở trạng thái rỗng của panel: không lặp lần thứ hai ở đây (BUG-422). */
  const notice = errorMessage ?? furnitureAttentionNotice ?? viewerRoleNotice;
  const isViewer = viewerRoleNotice !== null;

  const noticeTone =
    errorMessage !== null
      ? 'text-state-violation-text'
      : furnitureAttentionNotice !== null
        ? 'text-state-attention-text'
        : 'text-text-secondary';

  return (
    <div
      aria-label={STATUS_BAR_ARIA_LABEL}
      data-qc-status-bar=""
      className="flex h-8 w-fit max-w-full shrink-0 select-none items-center gap-2 whitespace-nowrap rounded-lg bg-bg-surface px-1 shadow-float"
      role="status"
    >
      {/* Tiến độ đã ở đầu panel và cổng (Z/S-16): thanh này giữ câu báo + hoàn tác, không lặp số lần ba. */}
      <span aria-live="polite" className="sr-only">
        {reviewProgressLabel}
      </span>

      {notice !== null && (
        <span className={cn('hidden min-w-0 max-w-[360px] truncate px-2 text-body 2xl:block', noticeTone)}>{notice}</span>
      )}

      <div className="flex shrink-0 items-center gap-2">
        {saveLabel === null ? null : (
          <span aria-live="polite" className="text-body font-medium text-text-secondary">
            {saveLabel}
          </span>
        )}
        {/* Người xem không hoàn tác được gì: không đưa nút chết (BUG-601). */}
        {isViewer ? null : (
        <button
          className="touch-44 inline-flex h-6 items-center rounded-sm px-1.5 text-body font-medium text-text-secondary outline-hidden hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          onClick={onUndo}
          type="button"
        >
          {UNDO_LABEL}
        </button>
        )}
      </div>
    </div>
  );
}
