/**
 * K19: màu sàn trong tệp GLB. `tuneFloorFinish` đổi tông sàn bằng `colorNode` TSL, mà bộ xuất GLB của editor
 * (`convertMaterial`, luật `scripts/realism/k19-glb-export.mjs`) chỉ chép `color` + ảnh → sàn ra màu ảnh thô.
 * Hệ số màu tính sẵn lúc chỉnh sàn, ghi vào `userData` của vật liệu (đi theo `material.clone()` của bản sao xuất),
 * bộ xuất đọc lại. Tệp nhẹ, chỉ nhập kiểu: bộ xuất nhập nó, không kéo theo TSL/store.
 */
import type { Color, Material } from 'three';

/** Khoá `userData` mang hệ số màu sàn (RGB tuyến tính, chưa cắt) sang bộ xuất GLB. */
export const EXPORT_BASE_COLOR = 'exportBaseColor';
/**
 * Khoá `extras` của vật liệu glTF: hệ số vượt 1 — `compactGlb` nướng nó vào ảnh vân (`../glbFloorBake`) rồi đặt màu
 * trắng. Tệp không qua bước nướng (lỗi, hoặc lượt không tải) vẫn có màu đã cắt về ≤ 1.
 */
export const FLOOR_TINT_EXTRAS = 'appfrontFloorTint';

export type Rgb = readonly [number, number, number];

/**
 * Hệ số nhân ảnh vân cho sàn có màu đích (glTF: màu = hệ số × ảnh).
 *
 * Màn xem: màu = đích × (1 + (độ sáng ảnh / độ sáng TB − 1) · contrast) — trung bình ≈ đích.
 * Tệp: màu = hệ số × ảnh — trung bình ≈ hệ số × độ sáng TB của ảnh (`meanLum`, tuyến tính, có sẵn trong bảng sàn).
 * Nên hệ số = đích / độ sáng TB, từng kênh; có thể vượt 1. Gần đúng: tệp giữ sắc của ảnh nhân sắc đích và độ đậm
 * vân như ảnh gốc (bản xem làm phẳng vân theo `contrast`; ron đá vẽ bằng shader không có trong tệp).
 */
export function floorTintFactor(target: Rgb, meanLum: number): Rgb {
  return [target[0] / meanLum, target[1] / meanLum, target[2] / meanLum];
}

/** Hệ số có kênh vượt 1 (`baseColorFactor` của glTF không chở được) → phải nướng vào ảnh. */
export const needsBake = (factor: Rgb): boolean => Math.max(...factor) > 1;

/** Cắt về ≤ 1, giữ sắc độ (chia cả ba kênh cho kênh lớn nhất). */
export function clampFactor(factor: Rgb): Rgb {
  const peak = Math.max(1, ...factor);
  return [factor[0] / peak, factor[1] / peak, factor[2] / peak];
}

/** Vật liệu xuất mang hệ số màu sàn (đã cắt); vượt 1 thì thêm khoá nướng. Ảnh vân giữ nguyên. */
export function applyExportFloorTint(target: { color: Color; userData: Record<string, unknown> }, source: Material): void {
  const rgb: unknown = source.userData[EXPORT_BASE_COLOR];
  if (!Array.isArray(rgb) || rgb.length !== 3) return;
  const factor: Rgb = [Number(rgb[0]), Number(rgb[1]), Number(rgb[2])];
  target.color.setRGB(...clampFactor(factor));
  if (needsBake(factor)) target.userData[FLOOR_TINT_EXTRAS] = [...factor];
}
