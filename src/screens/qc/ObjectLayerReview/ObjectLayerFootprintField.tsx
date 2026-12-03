/**
 * Rộng × sâu của nội thất đứng tự do (B3): hai ô số (mm) gọi `furniture.resize`, nút "Xoay 90°"
 * gọi `furniture.rotate`. Lỗ mở dùng cùng hai ô cho rộng × cao, không nút xoay (BUG-51). Ghi khi rời ô hoặc Enter; số không hợp lệ
 * (chữ, ≤ 0, quá trần) thì báo ngay dưới ô (BUG-62, `checkMeasureInput`), lệnh vẫn là nơi phán quyết cuối (toast của hook).
 */

import { RotateCw } from 'lucide-react';
import { useEffect, useId, useState, type KeyboardEvent } from 'react';

import { Button } from '@/components/ui/Button';
import { FieldRow } from '@/components/ui/FieldRow';
import { checkMeasureInput, MAX_OBJECT_SIDE_MM } from '@/domain/units/inputCheck';

import type { FootprintLabels } from './objectLayerResize';

const ROTATE_LABEL = 'Xoay 90°';

const FURNITURE_SIZE_LABELS: FootprintLabels = {
  field: 'Rộng × Sâu (mm)',
  first: 'Chiều rộng (mm)',
  second: 'Chiều sâu (mm)',
};

export interface ObjectLayerFootprintFieldProps {
  readonly objectId: string;
  readonly widthMm: number;
  readonly depthMm: number;
  readonly onResize: (
    objectId: string,
    size: { readonly widthMm: number; readonly depthMm: number },
  ) => void;
  /** Vắng thì không có nút xoay (lỗ mở). */
  readonly onRotate?: ((objectId: string) => void) | undefined;
  readonly labels?: FootprintLabels;
}

const INPUT_CLASSES =
  'h-9 w-[84px] rounded-md border border-border-default bg-bg-surface px-2 font-mono text-[14px] text-text-primary tabular-nums outline-hidden focus-visible:ring-2 focus-visible:ring-accent';

export function ObjectLayerFootprintField({
  objectId,
  widthMm,
  depthMm,
  onResize,
  onRotate,
  labels = FURNITURE_SIZE_LABELS,
}: ObjectLayerFootprintFieldProps) {
  const [width, setWidth] = useState(String(widthMm));
  const [depth, setDepth] = useState(String(depthMm));
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();

  /* Số mới từ đồ thị (hoàn tác, đối tượng khác) thay chữ đang gõ. */
  useEffect(() => setWidth(String(widthMm)), [widthMm, objectId]);
  useEffect(() => setDepth(String(depthMm)), [depthMm, objectId]);
  useEffect(() => setError(null), [objectId]);

  const commit = () => {
    const first = checkMeasureInput(width, { maxMm: MAX_OBJECT_SIDE_MM });
    const second = checkMeasureInput(depth, { maxMm: MAX_OBJECT_SIDE_MM });

    /* BUG-62: số sai không bị nuốt im lặng — giữ chữ đang gõ và nói lý do ngay dưới ô. */
    if (!first.ok || !second.ok) {
      setError(!first.ok ? `${labels.first}: ${first.error}` : !second.ok ? `${labels.second}: ${second.error}` : null);

      return;
    }

    setError(null);
    const nextWidth = first.valueMm;
    const nextDepth = second.valueMm;

    if (nextWidth !== widthMm || nextDepth !== depthMm) {
      onResize(objectId, { widthMm: nextWidth, depthMm: nextDepth });
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    /* Enter ghi số, không lọt xuống phím tắt "nhận gợi ý" của canvas. */
    if (event.key === 'Enter') {
      event.stopPropagation();
      commit();
    }
  };

  return (
    /* Xếp chồng: cột giá trị 344px không đủ chỗ cho hai ô số và nút xoay trên một hàng. */
    <FieldRow isStacked label={labels.field}>
      <div className="flex flex-col items-start gap-2">
        <div className="flex items-center gap-1.5">
          <input
            aria-describedby={error === null ? undefined : errorId}
            aria-invalid={error !== null}
            aria-label={labels.first}
            className={INPUT_CLASSES}
            inputMode="numeric"
            min={1}
            onBlur={commit}
            onChange={(event) => setWidth(event.target.value)}
            onKeyDown={onKeyDown}
            type="number"
            value={width}
          />
          <span aria-hidden="true" className="text-text-muted">
            ×
          </span>
          <input
            aria-describedby={error === null ? undefined : errorId}
            aria-invalid={error !== null}
            aria-label={labels.second}
            className={INPUT_CLASSES}
            inputMode="numeric"
            min={1}
            onBlur={commit}
            onChange={(event) => setDepth(event.target.value)}
            onKeyDown={onKeyDown}
            type="number"
            value={depth}
          />
        </div>
        {error === null ? null : (
          <p className="text-caption text-state-violation" id={errorId} role="alert">
            {error}
          </p>
        )}
        {onRotate === undefined ? null : (
          <Button
            iconBefore={<RotateCw aria-hidden="true" className="h-4 w-4" />}
            onClick={() => onRotate(objectId)}
            size="sm"
            variant="secondary"
          >
            {ROTATE_LABEL}
          </Button>
        )}
      </div>
    </FieldRow>
  );
}
