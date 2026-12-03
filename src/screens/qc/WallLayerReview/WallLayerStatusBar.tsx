/**
 * Cụm trạng thái nổi trên bản vẽ của màn Duyệt lớp tường: Hoàn tác, chỉ dẫn công cụ, phím, trạng thái lưu.
 *
 * {@link WallLayerStatusBarProps} là phần MỞ RỘNG ngoài `types.ts` (đóng băng):
 * `WallLayerViewProps` và `WallLayerCanvasProps` không mang toạ độ con trỏ, tỷ lệ
 * hay trạng thái lưu — ba thứ này đến từ theo dõi chuột trên canvas và từ
 * autosave (A7), không phải dữ liệu nghiệp vụ của lớp tường. Quyết định của
 * điều phối viên: khai props riêng ở đây, T8/hook cấp đủ ba chuỗi khi ghép màn.
 *
 * Không dùng `StatusBar` (`src/components/shell/StatusBar.tsx`) trực tiếp vì
 * component đó nhận toạ độ THÔ (`x: number, y: number`) rồi tự làm tròn/định
 * dạng lấy — đúng việc `local/no-raw-number` cấm ở tầng giao diện (component đó nằm trong
 * sổ nợ đã ghi ở CLAUDE.md, không phải khuôn để chép). Ba trường dưới đây là
 * CHUỖI ĐÃ ĐỊNH DẠNG SẴN (A15) — view chỉ hiển thị.
 */

import { AlertCircle, Check } from 'lucide-react';

import { Kbd } from '@/components/ui/Kbd';

import { QcStatusBar } from '../shared/QcScreenFrame';

export interface WallLayerStatusBarProps {
  /** Toạ độ con trỏ, đã định dạng sẵn — ví dụ "X: 124,50 · Y: 89,12". */
  readonly cursorLabel: string;
  /** Tỷ lệ, đã định dạng sẵn — ví dụ "12 mm/px". */
  readonly scaleLabel: string;
  /** Trạng thái lưu, đã định dạng sẵn — ví dụ "Đã lưu lúc 14:32". */
  readonly saveLabel: string;
  /** Lượt lưu gần nhất thất bại — nhãn đổi sang màu vi phạm kèm biểu tượng (BUG-616). */
  readonly saveFailed: boolean;
  /** Hoàn tác thao tác gần nhất (khe chung của thanh trạng thái). */
  readonly onUndo?: (() => void) | undefined;
  /** QA-18: làm lại bước vừa hoàn tác. */
  readonly onRedo?: (() => void) | undefined;
  /** Vai người xem: thanh phím chỉ còn phím đi tới đoạn kế (không có phím sửa). */
  readonly readOnly?: boolean | undefined;
  /** Chỉ dẫn của công cụ đang bật (Vẽ tường/Tách/Đo), một dòng; rỗng khi đang Chọn. */
  readonly toolHint?: string | undefined;
  /** Phím và thao tác phụ của công cụ, hiện khi rê lên chỉ dẫn — chỉ dẫn chỉ giữ ý chính. */
  readonly toolHintTitle?: string | undefined;
}

/** Thanh phím: tối đa 3 phím việc lặp lại + "?" mở bảng mọi phím (NGUYEN-TAC §5, demo Z/S-15). */
const KEY_HINTS: readonly { readonly key: string; readonly label: string; readonly edit: boolean }[] = [
  { key: 'A', label: 'duyệt', edit: true },
  { key: 'J', label: 'kế tiếp', edit: false },
];
const ALL_KEYS_LABEL = 'Phím tắt';
const ALL_KEYS_TITLE = 'Bấm ? để xem mọi phím tắt: S để sau, F đổi Từng việc / Tổng thể, 1 2 3 đặt độ dày, K đoạn trước.';

/** G4a-19: gợi ý kéo/phóng bản vẽ — khớp `wallLayerReview.statusBar.panHint`. */
const PAN_HINT = 'Kéo nền hoặc giữ Space để di chuyển · lăn chuột để phóng';
const SAVED_PREFIX = 'Đã lưu';

export function WallLayerStatusBar({ saveLabel, saveFailed, onUndo, onRedo, readOnly = false, toolHint = '', toolHintTitle }: WallLayerStatusBarProps) {
  return (
    /* Trạng thái tự lưu (A7) nằm ở thanh này: bố cục L23 không còn đầu panel. */
    <QcStatusBar floating onRedo={onRedo} onUndo={onUndo} saveFailed={saveFailed} saveLabel={saveLabel}>
      {/*
        Sans + tabular-nums, không mono: nhãn này cũng là câu ("Chưa rê chuột lên bản vẽ") — BUG-612.
        Dưới 640 chỉ giữ trạng thái lưu, hai mục kia không gãy thành nhiều dòng (BUG-324).
      */}
      {/* Công cụ đang bật thì chỉ dẫn của nó thay gợi ý kéo/phóng — luôn hiện, một dòng. */}
      {toolHint === '' ? null : (
        <span aria-live="polite" className="min-w-0 truncate text-caption font-medium text-text-primary" data-testid="wall-tool-hint" title={toolHintTitle}>
          {toolHint}
        </span>
      )}
      <span aria-label="Phím tắt" className="hidden shrink-0 items-center gap-3 text-caption text-text-secondary 2xl:flex" role="group" title={PAN_HINT}>
        {KEY_HINTS.filter((hint) => !readOnly || !hint.edit).map((hint) => (
          <span className="flex items-center gap-1" key={hint.key}>
            <Kbd>{hint.key}</Kbd>
            {hint.label}
          </span>
        ))}
        <span className="flex items-center gap-1" title={ALL_KEYS_TITLE}>
          <Kbd>?</Kbd>
          {ALL_KEYS_LABEL}
        </span>
      </span>
      {/* G4a-14 (A7): không thêm nút lưu — chỉ báo tự lưu đậm hơn, có biểu tượng. */}
      {saveFailed ? (
        <AlertCircle aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-state-violation" />
      ) : saveLabel.startsWith(SAVED_PREFIX) ? (
        <Check aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-state-verified-text" />
      ) : null}
    </QcStatusBar>
  );
}
