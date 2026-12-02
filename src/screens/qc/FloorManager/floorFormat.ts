/**
 * Cách viết số của màn Quản lý tầng (S-19 bản Z), MỘT chỗ cho bảng, lát cắt và câu tóm tắt:
 * cao độ là mét theo thói quen bản vẽ (`+3.000`, `±0.000`), chiều cao là mm tách nghìn (`3.600`).
 */

import { formatNumber, MISSING_VALUE } from '@/lib/format/number';

const ZERO_ELEVATION = '±0.000';
const MINUS_SIGN = '−';

/** Viết số mm có tách nghìn bằng dấu chấm thì ra đúng chuỗi mét 3 chữ số (3000 mm → "3.000"). */
export function elevationSignedText(valueMm: number): string {
  const rounded = Math.round(valueMm);

  if (rounded === 0) {
    return ZERO_ELEVATION;
  }

  const absolute = Math.abs(rounded);
  // ponytail: dưới 1 m tự đệm "0."; cao độ trên 999 m sẽ sai nhóm.
  const body = absolute < 1000 ? `0.${String(absolute).padStart(3, '0')}` : formatNumber(absolute, { fractionDigits: 0 });

  return `${rounded > 0 ? '+' : MINUS_SIGN}${body}`;
}

/** Chiều cao tầng bằng mm, tách nghìn: 3600 → "3.600". */
export const heightMmText = (valueMm: number): string => formatNumber(Math.round(valueMm), { fractionDigits: 0 });

/** BUG-47: ô cao độ bị chặn gọi tên tầng vướng (trùng hay chạm); câu đầy đủ nằm ở dải báo trên bảng. */
export const elevationRefusedLabelOf = (violation: { readonly firstFloorName: string; readonly secondFloorName: string }): { readonly elevationRefusedLabel?: string } =>
  violation.secondFloorName === violation.firstFloorName ? {} : { elevationRefusedLabel: `Vướng ${violation.secondFloorName}` };

/** Một phép đếm viết thành chữ; `"—"` khi chưa đếm được (`MISSING_VALUE`). */
export const countText = (value: number | null): string =>
  value === null ? MISSING_VALUE : formatNumber(value, { fractionDigits: 0 });

/** Ví dụ `"4 tầng"`. */
export const floorCountText = (count: number): string =>
  `${formatNumber(count, { fractionDigits: 0 })} tầng`;

/** Nhãn của một dải lát cắt, ví dụ `"Tầng trệt · 3,9 m"` — hook nối, view không nối. */
export const bandLabel = (name: string, heightMm: number): string =>
  `${name} · ${heightMmText(heightMm)} mm`;
