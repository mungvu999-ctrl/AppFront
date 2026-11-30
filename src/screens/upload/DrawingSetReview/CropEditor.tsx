/**
 * Hộp "Sửa khung cắt" của một hình (NO-620) — VIEW THUẦN: ảnh cả trang và khung cắt có tám tay nắm.
 *
 * Chuột kéo cạnh hay góc. Bàn phím (A12): Tab chọn tay nắm, mũi tên dời, Shift dời xa hơn, Enter áp dụng; Esc
 * huỷ qua bẫy tiêu điểm của `Modal`. Phép dời, kẹp vào trang và cạnh tối thiểu nằm ở `lib/viewmodel/viewCrop`.
 * Ảnh hiện đúng tỉ lệ gốc (không `object-contain`), nên lớp phủ trùng khít ảnh và tỉ lệ khung là tỉ lệ ảnh.
 */

import { useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';

import type { CropRect } from '@/api/schemas/drawingSet';
import { Modal } from '@/components/overlay/Modal';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import {
  CROP_HANDLES,
  CROP_STEP,
  CROP_STEP_LARGE,
  cropText,
  moveCropHandle,
  type CropHandle,
} from '@/lib/viewmodel/viewCrop';

const TEXT = {
  title: 'Sửa khung cắt',
  help: 'Kéo cạnh hoặc góc của khung. Bàn phím: Tab chọn cạnh, phím mũi tên dời cạnh, giữ Shift để dời xa hơn, Enter để áp dụng, Esc để huỷ.',
  apply: 'Áp dụng',
  cancel: 'Huỷ',
} as const;

const ARROWS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

const CURSOR: Readonly<Record<CropHandle['id'], string>> = {
  w: 'cursor-ew-resize',
  e: 'cursor-ew-resize',
  n: 'cursor-ns-resize',
  s: 'cursor-ns-resize',
  nw: 'cursor-nwse-resize',
  se: 'cursor-nwse-resize',
  ne: 'cursor-nesw-resize',
  sw: 'cursor-nesw-resize',
};

const pct = (ratio: number): string => `${String(ratio * 100)}%`;

interface Drag {
  readonly handle: CropHandle;
  readonly x: number;
  readonly y: number;
  readonly start: CropRect;
}

export interface CropEditorProps {
  readonly alt: string;
  /** Ảnh cả trang (`imageUrl`). */
  readonly src: string;
  readonly crop: CropRect;
  readonly onApply: (crop: CropRect) => void;
  readonly onCancel: () => void;
}

export function CropEditor({ alt, crop, onApply, onCancel, src }: CropEditorProps) {
  const [draft, setDraft] = useState(crop);
  const frameRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const helpId = useId();

  const onKeyDown = (handle: CropHandle, event: KeyboardEvent<HTMLButtonElement>): void => {
    if (event.key === 'Enter') {
      event.preventDefault();
      onApply(draft);

      return;
    }
    const arrow = ARROWS[event.key];

    if (arrow === undefined) return;
    event.preventDefault();
    const step = event.shiftKey ? CROP_STEP_LARGE : CROP_STEP;

    setDraft((current) => moveCropHandle(current, handle, arrow[0] * step, arrow[1] * step));
  };

  const onPointerMove = (event: PointerEvent<HTMLButtonElement>): void => {
    const drag = dragRef.current;
    const frame = frameRef.current?.getBoundingClientRect();

    if (drag === null || frame === undefined || frame.width === 0 || frame.height === 0) return;
    setDraft(
      moveCropHandle(
        drag.start,
        drag.handle,
        (event.clientX - drag.x) / frame.width,
        (event.clientY - drag.y) / frame.height,
      ),
    );
  };
  const endDrag = (): void => {
    dragRef.current = null;
  };

  return (
    <Modal.Root isOpen onClose={onCancel} width={720}>
      <Modal.Header>{TEXT.title}</Modal.Header>
      <Modal.Body>
        <p className="pb-2 text-[13px] text-text-secondary" id={helpId}>
          {TEXT.help}
        </p>
        <div className="relative mx-auto w-fit touch-none select-none" ref={frameRef}>
          <img
            alt={alt}
            className="block max-h-[60vh] max-w-full rounded-md bg-bg-sunken"
            draggable={false}
            src={src}
          />
          <div
            className="absolute border-2 border-accent"
            data-testid="crop-box"
            style={{
              left: pct(draft.xRatio),
              top: pct(draft.yRatio),
              width: pct(draft.widthRatio),
              height: pct(draft.heightRatio),
            }}
          >
            {CROP_HANDLES.map((handle) => (
              <button
                aria-describedby={helpId}
                aria-label={handle.label}
                className={cn(
                  'absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-bg-surface bg-accent',
                  'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  CURSOR[handle.id],
                )}
                key={handle.id}
                onKeyDown={(event) => {
                  onKeyDown(handle, event);
                }}
                onLostPointerCapture={endDrag}
                onPointerCancel={endDrag}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  dragRef.current = { handle, x: event.clientX, y: event.clientY, start: draft };
                }}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                style={{ left: pct((handle.x + 1) / 2), top: pct((handle.y + 1) / 2) }}
                type="button"
              />
            ))}
          </div>
        </div>
        <p aria-live="polite" className="pt-2 text-[13px] text-text-secondary">
          {cropText(draft)}
        </p>
      </Modal.Body>
      <Modal.Footer>
        <Button onClick={onCancel} variant="ghost">
          {TEXT.cancel}
        </Button>
        <Button
          onClick={() => {
            onApply(draft);
          }}
          variant="primary"
        >
          {TEXT.apply}
        </Button>
      </Modal.Footer>
    </Modal.Root>
  );
}
