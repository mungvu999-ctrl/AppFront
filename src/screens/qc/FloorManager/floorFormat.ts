/**
 * Cách viết số của màn Quản lý tầng (S-19 bản Z), MỘT chỗ cho bảng, lát cắt và câu tóm tắt:
 * cao độ và chiều cao đều là mét, dấu phẩy thập phân (`+3,00 m`, `3,60 m`) qua bộ định dạng
 * chung `src/lib/format/measure.ts` (BUG-07: `+3.000` trong cột mét đọc thành ba nghìn).
 */

import { formatElevation, formatLength } from '@/lib/format/measure';

/** 3000 mm → "+3,00 m"; 0 → "±0,00 m". */
export const elevationSignedText = (valueMm: number): string => formatElevation(valueMm);

/** Chiều cao tầng bằng mét: 3600 → "3,60 m". */
export const heightText = (valueMm: number): string => formatLength(valueMm, { unit: 'm' });
