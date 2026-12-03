/**
 * Một phép kiểm chung cho mọi ô nhập số đo (QA-14, BUG-61, BUG-62): đọc số kiểu Việt bằng
 * `parseLength` (dấu phẩy thập phân, dấu chấm nghìn, có/không đơn vị), chặn chữ, số ≤ 0 và số quá
 * trần, và trả CÂU LỖI để ô hiện ngay dưới nó — không ô nào tự `Number(text)` rồi im lặng trả số cũ.
 */

import { parseLength, type LengthUnit } from '@/domain/units/parse';
import { millimetres } from '@/domain/units/types';
import { formatLength } from '@/lib/format/measure';

/** Trần chiều dài một đoạn tường: 100 m — dài hơn gần như chắc thừa số 0 (BUG-61: 999999 mm ≈ 1 km). */
export const MAX_WALL_LENGTH_MM = 100_000;
/** Trần chiều cao tường: 20 m (nhà xưởng cao nhất vẫn dưới mức này). */
export const MAX_WALL_HEIGHT_MM = 20_000;
/** Trần một cạnh cửa đi / cửa sổ / đồ đạc: 10 m. */
export const MAX_OBJECT_SIDE_MM = 10_000;

export type MeasureInputCheck =
  | { readonly ok: true; readonly valueMm: number }
  | { readonly ok: false; readonly error: string };

export interface MeasureInputOptions {
  /** Số lớn nhất còn nhận (mm). */
  readonly maxMm: number;
  /** Đơn vị khi chữ không ghi đơn vị; mặc định mm. */
  readonly defaultUnit?: LengthUnit;
}

export const MEASURE_UNREADABLE = 'Nhập một số, ví dụ 4200.';
export const MEASURE_NOT_POSITIVE = 'Nhập một số lớn hơn 0.';
export const measureTooLarge = (maxMm: number): string => `Số quá lớn — tối đa ${formatLength(millimetres(maxMm))}. Kiểm lại (thừa số 0?).`;

export function checkMeasureInput(text: string, { maxMm, defaultUnit = 'mm' }: MeasureInputOptions): MeasureInputCheck {
  const parsed = parseLength(text, { defaultUnit });
  if (!parsed.ok) {
    return { ok: false, error: MEASURE_UNREADABLE };
  }
  if (!(parsed.value > 0)) {
    return { ok: false, error: MEASURE_NOT_POSITIVE };
  }
  return parsed.value > maxMm ? { ok: false, error: measureTooLarge(maxMm) } : { ok: true, valueMm: parsed.value };
}
