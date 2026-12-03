/**
 * Hai khối nhỏ của màn Tải bản vẽ — VIEW THUẦN, mọi chữ và con số đến sẵn từ hook:
 *
 * - {@link FloorUploadAddFloorForm}: "+ Thêm tầng" ngay tại chỗ, tên + cao độ (QA-05).
 * - {@link FloorUploadReplaceDialog}: hỏi trước khi thay bản vẽ của tầng đã có (QA-04, A9).
 */

import { InlineAlert } from '@/components/feedback/InlineAlert';
import { Modal } from '@/components/overlay/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

import type { FloorUploadAddFloorModel, FloorUploadReplaceConfirmModel } from './floorUploadFloorTypes';

const ADD_TITLE = 'Thêm tầng';
const NAME_LABEL = 'Tên tầng';
const ELEVATION_LABEL = 'Cao độ, m';
const ADD_CONFIRM = 'Thêm tầng';
const ADD_SAVING = 'Đang thêm…';
const CANCEL = 'Huỷ';

export interface FloorUploadAddFloorFormProps {
  readonly model: FloorUploadAddFloorModel;
  readonly onChange?: ((field: 'name' | 'elevation', value: string) => void) | undefined;
  readonly onConfirm?: (() => void) | undefined;
  readonly onCancel?: (() => void) | undefined;
}

export function FloorUploadAddFloorForm({
  model,
  onCancel,
  onChange,
  onConfirm,
}: FloorUploadAddFloorFormProps) {
  return (
    <form
      aria-label={ADD_TITLE}
      className="flex flex-col gap-3 rounded-lg border border-border-default p-4"
      onKeyDown={(event) => {
        // A12: Esc đóng lớp trên cùng.
        if (event.key === 'Escape') onCancel?.();
      }}
      onSubmit={(event) => {
        event.preventDefault();
        onConfirm?.();
      }}
    >
      <div className="flex flex-wrap gap-3">
        <Input
          autoFocus
          disabled={model.isSaving}
          label={NAME_LABEL}
          onChange={(event) => onChange?.('name', event.target.value)}
          value={model.name}
          wrapperClassName="min-w-48 flex-1"
        />
        <Input
          disabled={model.isSaving}
          inputMode="decimal"
          label={ELEVATION_LABEL}
          onChange={(event) => onChange?.('elevation', event.target.value)}
          value={model.elevation}
          wrapperClassName="w-36"
        />
      </div>
      {model.error !== null && <InlineAlert level="violation" message={model.error} role="alert" />}
      <div className="flex gap-2">
        <Button disabled={model.isSaving} size="sm" type="submit" variant="primary">
          {model.isSaving ? ADD_SAVING : ADD_CONFIRM}
        </Button>
        <Button onClick={onCancel} size="sm" type="button" variant="ghost">
          {CANCEL}
        </Button>
      </div>
    </form>
  );
}

export interface FloorUploadReplaceDialogProps {
  readonly model: FloorUploadReplaceConfirmModel | null;
  readonly onConfirm?: (() => void) | undefined;
  readonly onCancel?: (() => void) | undefined;
}

export function FloorUploadReplaceDialog({
  model,
  onCancel,
  onConfirm,
}: FloorUploadReplaceDialogProps) {
  return (
    <Modal.Root isOpen={model !== null} onClose={() => onCancel?.()} width={480}>
      <Modal.Header>{model?.title}</Modal.Header>
      <Modal.Body>
        <p>{model?.message}</p>
      </Modal.Body>
      <Modal.Footer>
        <Button onClick={onCancel} variant="ghost">
          {CANCEL}
        </Button>
        <Button onClick={onConfirm} variant="primary">
          {model?.confirmLabel}
        </Button>
      </Modal.Footer>
    </Modal.Root>
  );
}
