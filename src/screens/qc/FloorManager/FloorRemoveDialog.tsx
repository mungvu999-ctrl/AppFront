/**
 * Hỏi lại trước khi xoá một tầng ĐÃ CÓ bản vẽ (BUG-48) — VIEW THUẦN. Tầng trống vẫn xoá ngay kèm
 * toast hoàn tác (A8); tầng có bản vẽ mang theo bản vẽ và kết quả duyệt, bấm nhầm thì mất nhiều,
 * nên hỏi một lần như "Vùng nguy hiểm" của Cài đặt dự án.
 */

import { Modal } from '@/components/overlay/Modal';
import { Button } from '@/components/ui/Button';

import type { FloorRowVm } from './floorManagerTypes';

const TITLE_ID = 'floor-remove-title';

export interface FloorRemoveDialogProps {
  /** Tầng đang chờ xác nhận; `null` thì hộp đóng. */
  readonly row: FloorRowVm | null;
  readonly onCancel: () => void;
  readonly onConfirm: (floorId: string) => void;
}

export function FloorRemoveDialog({ row, onCancel, onConfirm }: FloorRemoveDialogProps) {
  return (
    <Modal.Root isOpen={row !== null} onClose={onCancel} titleId={TITLE_ID} width={480}>
      <Modal.Header>
        <span id={TITLE_ID}>Xoá tầng?</span>
      </Modal.Header>
      <Modal.Body className="pb-6">
        <p className="text-sm text-text-primary">
          {row === null
            ? ''
            : `"${row.name}" đang có ${row.drawingCountText}. Xoá tầng sẽ xoá cả bản vẽ và kết quả duyệt của tầng này. Bạn vẫn hoàn tác được ngay sau khi xoá.`}
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Button onClick={onCancel} variant="ghost">
          Để nguyên
        </Button>
        <Button
          onClick={() => {
            if (row !== null) onConfirm(row.id);
          }}
          variant="danger"
        >
          Xoá tầng
        </Button>
      </Modal.Footer>
    </Modal.Root>
  );
}

