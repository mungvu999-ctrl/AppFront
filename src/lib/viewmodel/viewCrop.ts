/**
 * Sửa khung cắt của một hình trên ảnh cả trang (NO-620) — thuần, không React.
 *
 * Khung là tỉ lệ của cả trang, gốc trên-trái (`CropRect`, như N59 nhận). Người duyệt dời từng cạnh hay góc;
 * mọi phép dời kẹp trong trang [0, 1] và giữ cạnh khung không nhỏ hơn {@link CROP_MIN_RATIO}.
 */

import type { CropRect } from '@/api/schemas/drawingSet';
import { formatPercent } from '@/lib/format/number';

/** Cạnh nhỏ nhất của khung: 0,1 × 0,1 = diện tích tối thiểu N59 nhận (BE `CROP_MIN_AREA` = 0,01). */
export const CROP_MIN_RATIO = 0.1;
/** Một lần bấm phím mũi tên; giữ Shift thì {@link CROP_STEP_LARGE}. */
export const CROP_STEP = 0.01;
export const CROP_STEP_LARGE = 0.1;

/** Tay nắm: `x`/`y` = cạnh nó dời (-1 trái/trên, 1 phải/dưới, 0 không dời theo trục đó). */
export interface CropHandle {
  readonly id: 'w' | 'n' | 'e' | 's' | 'nw' | 'ne' | 'se' | 'sw';
  readonly label: string;
  readonly x: -1 | 0 | 1;
  readonly y: -1 | 0 | 1;
}

/** Thứ tự Tab: bốn cạnh rồi bốn góc. */
export const CROP_HANDLES: readonly CropHandle[] = [
  { id: 'w', label: 'Cạnh trái', x: -1, y: 0 },
  { id: 'n', label: 'Cạnh trên', x: 0, y: -1 },
  { id: 'e', label: 'Cạnh phải', x: 1, y: 0 },
  { id: 's', label: 'Cạnh dưới', x: 0, y: 1 },
  { id: 'nw', label: 'Góc trên trái', x: -1, y: -1 },
  { id: 'ne', label: 'Góc trên phải', x: 1, y: -1 },
  { id: 'se', label: 'Góc dưới phải', x: 1, y: 1 },
  { id: 'sw', label: 'Góc dưới trái', x: -1, y: 1 },
];

/** Bốn chữ số thập phân: đủ mịn cho một trang, và thân N59 không mang nhiễu dấu phẩy động. */
const round = (value: number): number => Math.round(value * 10000) / 10000;

/** Dời các cạnh của `handle` thêm `dx`, `dy` (tỉ lệ trang); kẹp vào trang và giữ cạnh tối thiểu. */
export function moveCropHandle(
  crop: CropRect,
  handle: Pick<CropHandle, 'x' | 'y'>,
  dx: number,
  dy: number,
): CropRect {
  let left = crop.xRatio;
  let top = crop.yRatio;
  let right = Math.min(1, crop.xRatio + crop.widthRatio);
  let bottom = Math.min(1, crop.yRatio + crop.heightRatio);

  // Cận ngoài (0 hay 1) thắng cận cạnh tối thiểu: khung gốc nhỏ hơn tối thiểu thì không bao giờ ra khỏi trang.
  if (handle.x < 0) left = Math.max(0, Math.min(left + dx, right - CROP_MIN_RATIO));
  if (handle.x > 0) right = Math.min(1, Math.max(right + dx, left + CROP_MIN_RATIO));
  if (handle.y < 0) top = Math.max(0, Math.min(top + dy, bottom - CROP_MIN_RATIO));
  if (handle.y > 0) bottom = Math.min(1, Math.max(bottom + dy, top + CROP_MIN_RATIO));
  left = round(left);
  top = round(top);

  return {
    xRatio: left,
    yRatio: top,
    widthRatio: round(round(right) - left),
    heightRatio: round(round(bottom) - top),
  };
}

export const sameCrop = (left: CropRect, right: CropRect): boolean =>
  left.xRatio === right.xRatio &&
  left.yRatio === right.yRatio &&
  left.widthRatio === right.widthRatio &&
  left.heightRatio === right.heightRatio;

const percent = (ratio: number): string => formatPercent(ratio, { fractionDigits: 0 });

/** "Khung: trái 10%, trên 5%, rộng 80%, cao 90% của trang." — đọc cho trình đọc màn hình khi khung đổi. */
export const cropText = (crop: CropRect): string =>
  `Khung: trái ${percent(crop.xRatio)}, trên ${percent(crop.yRatio)}, rộng ${percent(crop.widthRatio)}, cao ${percent(crop.heightRatio)} của trang.`;
