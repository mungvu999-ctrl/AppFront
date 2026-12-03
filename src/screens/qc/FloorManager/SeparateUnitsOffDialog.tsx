/**
 * Hỏi trước khi tắt "Các tầng là các căn hộ riêng" (APT-02) — VIEW THUẦN, cùng khuôn `FloorRemoveDialog`.
 * Tắt thì các căn chồng lại thành một nhà: cao độ và lát cắt áp lại, 3D dựng lại. Kết quả duyệt giữ nguyên.
 */

import { Modal } from '@/components/overlay/Modal';
import { Button } from '@/components/ui/Button';

const TITLE_ID = 'separate-units-off-title';

export interface SeparateUnitsOffDialogProps {
  readonly isOpen: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export function SeparateUnitsOffDialog({ isOpen, onCancel, onConfirm }: SeparateUnitsOffDialogProps) {
  return (
    <Modal.Root isOpen={isOpen} onClose={onCancel} titleId={TITLE_ID} width={480}>
      <Modal.Header>
        <span id={TITLE_ID}>Chồng các căn thành một nhà?</span>
      </Modal.Header>
      <Modal.Body className="pb-6">
        <p className="text-sm text-text-primary">
          Các tầng sẽ xếp chồng theo cao độ, lát cắt hiện lại và mô hình 3D dựng lại thành một nhà. Kết quả duyệt
          của từng tầng giữ nguyên.
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Button onClick={onCancel} variant="ghost">
          Để nguyên
        </Button>
        <Button onClick={onConfirm} variant="primary">
          Chồng thành một nhà
        </Button>
      </Modal.Footer>
    </Modal.Root>
  );
}
