/**
 * QA-16: "Duyệt hết" — duyệt mọi đoạn còn chờ trong MỘT bước hoàn tác. Còn đoạn máy chưa chắc
 * (độ dày lạ, nghi hình) thì hỏi lại trước, vì bấm nhầm là duyệt luôn những đoạn chưa ai soi.
 * VIEW THUẦN: số đếm và hành động đến từ `WallReviewQueue`.
 */

import { useState } from 'react';

import { Modal } from '@/components/overlay/Modal';
import { Button } from '@/components/ui/Button';

const TITLE_ID = 'wall-approve-all-title';

export interface WallApproveAllButtonProps {
  readonly label: string;
  /** Câu hỏi lại; `null` = không còn đoạn nghi, duyệt ngay. */
  readonly confirmText: string | null;
  readonly onApproveAll: () => void;
}

export function WallApproveAllButton({ label, confirmText, onApproveAll }: WallApproveAllButtonProps) {
  const [isAsking, setAsking] = useState(false);

  return (
    <>
      <Button fullWidth onClick={() => (confirmText === null ? onApproveAll() : setAsking(true))} size="sm" variant="secondary">
        {label}
      </Button>
      <Modal.Root isOpen={isAsking} onClose={() => setAsking(false)} titleId={TITLE_ID} width={480}>
        <Modal.Header>
          <span id={TITLE_ID}>Duyệt hết tường?</span>
        </Modal.Header>
        <Modal.Body className="pb-6">
          <p className="text-sm text-text-primary">{confirmText}</p>
        </Modal.Body>
        <Modal.Footer>
          <Button onClick={() => setAsking(false)} variant="ghost">
            Xem lại từng đoạn
          </Button>
          <Button
            onClick={() => {
              setAsking(false);
              onApproveAll();
            }}
            variant="primary"
          >
            {label}
          </Button>
        </Modal.Footer>
      </Modal.Root>
    </>
  );
}
