/**
 * Dãy chip tầng của màn Xử lý — một hàng chip ngang trên đầu hai cột.
 *
 * CHỈ ĐỌC. Không có `onSelectFloor` và sẽ không có: ở màn này tầng nào đang
 * chạy là do hệ thống quyết, không phải người dùng bấm chọn (xem ghi chú "Vì
 * sao chưa có `onSelectFloor`" ở đầu `types.ts`). Vì vậy mỗi chip là một `<li>`,
 * không phải một `<button>` — và không chip nào mang màu nhấn, đúng A2: màu nhấn
 * dành cho thứ tương tác được, và chỉ nhờ nó mà biết là tương tác được.
 *
 * Chấm trạng thái lấy màu từ `processingStatusTokens.ts` (A1, A4). `statusLabel`
 * là câu chữ cho trình đọc màn hình và cho mắt thường đọc cùng lúc — chấm màu
 * không bao giờ là kênh thông tin duy nhất.
 */

import { clsx } from 'clsx';

import { Skeleton } from '@/components/feedback/Skeleton';
import { Badge } from '@/components/ui/Badge';

import { STAGE_DOT_CLASS } from './processingStatusTokens';
import type { ProcessingFloorChipsProps } from './types';

const FLOORS_ARIA_LABEL = 'Tiến độ theo tầng';
/** Cùng nhãn dòng mặt cắt của màn Tầng (`FloorTableRowCells`). */
const SECTION_LABEL = 'Mặt cắt';

export function ProcessingFloorChips({ floors }: ProcessingFloorChipsProps) {
  if (floors.length === 0) {
    return null;
  }

  return (
    <ul aria-label={FLOORS_ARIA_LABEL} className="flex flex-wrap items-center gap-2">
      {floors.map((floor) => (
        <li
          aria-current={floor.isActive ? 'true' : undefined}
          className={clsx(
            'flex items-center gap-2 rounded-lg border border-border-default px-3 py-1.5 text-[13px]',
            'transition-colors duration-standard',
            floor.isActive ? 'bg-bg-sunken' : 'bg-bg-surface',
          )}
          key={floor.id}
        >
          <span aria-hidden="true" className={clsx('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT_CLASS[floor.status])} />
          <span className="font-medium text-text-primary">{floor.label}</span>
          {floor.isSection === true ? <Badge variant="neutral">{SECTION_LABEL}</Badge> : null}
          <span className="text-text-secondary">{floor.statusLabel}</span>
          {/* Giữ chỗ số mục: chip giãn dần theo từng tầng sẽ đẩy cả trang xuống nhiều lần. */}
          {floor.isCounting === true ? <Skeleton aria-hidden="true" className="h-3 w-48" preset="block" /> : null}
          {floor.objectCountLabel !== undefined ? (
            <>
              <span aria-hidden="true" className="text-text-muted">
                ·
              </span>
              <span className="text-text-secondary">{floor.objectCountLabel}</span>
            </>
          ) : null}
          {floor.reviewLabel !== undefined ? (
            <span
              className={clsx(
                'font-medium',
                floor.isScaleMissing === true ? 'text-state-violation-text' : 'text-state-attention-text',
              )}
            >
              {floor.reviewLabel}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
