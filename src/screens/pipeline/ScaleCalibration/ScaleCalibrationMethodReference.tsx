/**
 * Khối "vẽ đường tham chiếu" của panel Hiệu chỉnh tỷ lệ — phương pháp 2, ba
 * bước rõ ràng: kéo đoạn, nhập chiều dài thật, xem kết quả.
 *
 * ## Vì sao ô "Chiều dài thật" dùng `Input`, không dùng `NumericField`
 *
 * `NumericField` (`src/components/ui/NumericField.tsx`) bọc
 * `useNumericField()`, hàm này gom phím gõ lại và chỉ bắn `onChange` ra ngoài
 * sau khi ngừng gõ 800 ms (`COMMIT_DEBOUNCE_MS`,
 * `src/hooks/useNumericField.ts:14`) — cùng 800 ms của A7, cố ý cho việc tự
 * lưu, không hợp cho một cảnh báo phải hiện NGAY KHI GÕ. Kiểu của nó cũng
 * không khớp: `value?: number` / `onChange?: (number|undefined) => void`,
 * còn hợp đồng ở đây là `realLengthText: string` /
 * `onChangeRealLength: (text: string) => void` — văn bản thô, không phải số
 * đã phân tích. Ép qua `NumericField` cần một bước đổi kiểu số → chuỗi, tức
 * đúng phép "định dạng số trong view" mà A15 cấm.
 *
 * `Input` (`src/components/ui/Input.tsx`) là primitive `NumericField` tự dựng
 * lên (`NumericField.tsx:2-3,50`) nên dùng thẳng nó không phải tạo component
 * mới: cùng khung nhãn/hint/suffix, cùng viền lỗi, chỉ khác là không có tầng
 * gom phím ở giữa. `className` chép nguyên văn từ `NumericField.tsx:64` để ô
 * số vẫn đứng chữ đều, căn phải, giống hệt mọi ô số khác trong sản phẩm.
 */

import { clsx } from 'clsx';

import { InlineAlert, type InlineAlertLevel } from '@/components/feedback/InlineAlert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

import type { ScaleCalibrationMethodReferenceProps, ScaleReferenceStep } from './types';
import type { ViewStatusCode } from '@/lib/viewmodel/types';

const STEP_DRAW_TITLE = 'Kéo một đoạn dọc cạnh đã biết';
const STEP_ENTER_LENGTH_TITLE = 'Nhập chiều dài thật của đoạn đó';
const STEP_RESULT_TITLE = 'Kết quả';
const DRAW_HINT = 'Giữ Shift để khoá đoạn theo trục ngang hoặc dọc.';
const REAL_LENGTH_LABEL = 'Chiều dài thật';
const REAL_LENGTH_UNIT = 'mm';
const REMEASURE_LABEL = 'Đo lại';
/* UX41 U04: lối bàn phím — đặt sẵn đoạn, Tab tới hai đầu đoạn, nhích bằng mũi tên. */
const PLACE_SEGMENT_LABEL = 'Đặt đoạn đo giữa bản vẽ';
const PLACE_SEGMENT_HINT = 'Không dùng chuột: bấm nút này (phím N), Tab tới đầu đoạn rồi nhích bằng mũi tên.';
const MISSING_VALUE = '—';

/** Cùng bảng ánh xạ `ViewStatusCode` → mức `InlineAlert` mà panel dùng — cảnh báo ở đây luôn `'attention'`. */
function toAlertLevel(statusCode: ViewStatusCode): InlineAlertLevel {
  return statusCode === 'neutral' ? 'attention' : statusCode;
}

function StepHeading({
  index,
  isActive,
  title,
}: {
  readonly index: number;
  readonly isActive: boolean;
  readonly title: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={clsx(
          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold',
          isActive ? 'bg-accent text-bg-surface' : 'bg-bg-sunken text-text-muted',
        )}
      >
        {index}
      </span>
      <h3 className={clsx('text-[13px] font-medium', isActive ? 'text-text-primary' : 'text-text-muted')}>
        {title}
      </h3>
    </div>
  );
}

const CHIPS_TITLE = 'Hoặc chọn một số máy đọc được';

function isStepActive(activeStep: ScaleReferenceStep, step: ScaleReferenceStep): boolean {
  return activeStep === step;
}

export function ScaleCalibrationMethodReference({ actions, reference }: ScaleCalibrationMethodReferenceProps) {
  return (
    <div className="flex flex-col gap-5">
      {reference.chips !== undefined && (
        <section aria-label={CHIPS_TITLE} className="flex flex-col gap-2">
          <h3 className="text-[13px] font-medium text-text-secondary">{CHIPS_TITLE}</h3>
          {reference.chips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {reference.chips.map((chip) => (
                <button
                  aria-pressed={chip.isSelected}
                  className={clsx(
                    'touch-44 rounded-full border px-2.5 py-1 font-mono text-[13px] tabular-nums text-text-primary outline-hidden transition-colors duration-standard',
                    'hover:bg-bg-hover focus-visible:ring-2 focus-visible:ring-accent',
                    chip.isSelected ? 'border-accent bg-accent-wash' : 'border-border-default',
                  )}
                  key={chip.id}
                  onClick={() => actions.onPickDimensionChip?.(chip.id)}
                  type="button"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}
          {reference.chipNotice != null && <p className="text-[13px] text-text-secondary">{reference.chipNotice}</p>}
        </section>
      )}
      <div className="flex flex-col gap-2">
        <StepHeading index={1} isActive={isStepActive(reference.activeStep, 'draw')} title={STEP_DRAW_TITLE} />
        <p className="text-[13px] text-text-secondary">{DRAW_HINT}</p>
        <p className="font-mono text-[16px] font-semibold tabular-nums text-text-primary">
          {reference.livePixelLengthLabel ?? MISSING_VALUE}
        </p>
        {reference.liveMeasureLine != null && (
          <p className="text-[13px] tabular-nums text-text-primary" role="status">
            {reference.liveMeasureLine}
          </p>
        )}
        {reference.tooShortNotice !== null && <InlineAlert level="attention" message={reference.tooShortNotice} />}
        {/* Hàng phím trần không lời đã bỏ: danh sách "Phím tắt" có mô tả ngay dưới phương pháp (BUG-632). */}
        {reference.canPlaceSegment ? (
          <>
            <Button onClick={actions.onPlaceSegment} size="sm" variant="secondary">
              {PLACE_SEGMENT_LABEL}
            </Button>
            <p className="text-[12px] text-text-muted">{PLACE_SEGMENT_HINT}</p>
          </>
        ) : (
          <Button
            disabled={!reference.canRemeasure}
            onClick={actions.onRemeasure}
            size="sm"
            variant="secondary"
          >
            {REMEASURE_LABEL}
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <StepHeading
          index={2}
          isActive={isStepActive(reference.activeStep, 'enterLength')}
          title={STEP_ENTER_LENGTH_TITLE}
        />
        <Input
          className="text-right font-mono text-[13px] leading-5"
          inputMode="decimal"
          label={REAL_LENGTH_LABEL}
          error={reference.realLengthError ?? undefined}
          hint={reference.realLengthHint ?? undefined}
          onChange={(event) => {
            actions.onChangeRealLength(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              actions.onConfirmRealLength();
            }
          }}
          placeholder={reference.realLengthPlaceholder}
          suffix={REAL_LENGTH_UNIT}
          value={reference.realLengthText}
        />
        {reference.inlineWarning && (
          <InlineAlert
            level={toAlertLevel(reference.inlineWarning.statusCode)}
            message={reference.inlineWarning.message}
          />
        )}
      </div>

      <div className="flex flex-col gap-1">
        <StepHeading index={3} isActive={isStepActive(reference.activeStep, 'result')} title={STEP_RESULT_TITLE} />
        <p className="font-mono text-[24px] font-semibold tabular-nums text-text-primary">
          {reference.resultLabel ?? MISSING_VALUE}
        </p>
      </div>
    </div>
  );
}
