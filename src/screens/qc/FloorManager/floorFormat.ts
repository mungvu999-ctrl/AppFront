/**
 * Cách viết số của màn Quản lý tầng (S-19 bản Z), MỘT chỗ cho bảng, lát cắt và câu tóm tắt:
 * cao độ và chiều cao đều là mét, dấu phẩy thập phân (`+3,00 m`, `3,60 m`) qua bộ định dạng
 * chung `src/lib/format/measure.ts` (BUG-07: `+3.000` trong cột mét đọc thành ba nghìn).
 */

import { formatElevation, formatLength } from '@/lib/format/measure';
import { formatNumber, MISSING_VALUE } from '@/lib/format/number';

/** 3000 mm → "+3,00 m"; 0 → "±0,00 m". */
export const elevationSignedText = (valueMm: number): string => formatElevation(valueMm);

/** Chiều cao tầng bằng mét: 3600 → "3,60 m". */
export const heightText = (valueMm: number): string => formatLength(valueMm, { unit: 'm' });

/** BUG-47: ô cao độ bị chặn gọi tên tầng vướng (trùng hay chạm); câu đầy đủ nằm ở dải báo trên bảng. */
export const elevationRefusedLabelOf = (violation: { readonly firstFloorName: string; readonly secondFloorName: string }): { readonly elevationRefusedLabel?: string } =>
  violation.secondFloorName === violation.firstFloorName ? {} : { elevationRefusedLabel: `Vướng ${violation.secondFloorName}` };

/** Một phép đếm viết thành chữ; `"—"` khi chưa đếm được (`MISSING_VALUE`). */
export const countText = (value: number | null): string =>
  value === null ? MISSING_VALUE : formatNumber(value, { fractionDigits: 0 });

/** Ví dụ `"4 tầng"`. */
export const floorCountText = (count: number): string =>
  `${formatNumber(count, { fractionDigits: 0 })} tầng`;

/** Nhãn của một dải lát cắt, ví dụ `"Tầng trệt · 3,90 m"` — hook nối, view không nối. */
export const bandLabel = (name: string, heightMm: number): string =>
  `${name} · ${heightText(heightMm)}`;
