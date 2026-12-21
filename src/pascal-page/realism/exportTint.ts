/**
 * K19: màu sàn trong tệp GLB. `tuneFloorFinish` đổi tông sàn bằng `colorNode` TSL, mà bộ xuất GLB của editor
 * (`convertMaterial`, luật `scripts/realism/k19-glb-export.mjs`) chỉ chép `color` + ảnh → sàn ra màu ảnh thô.
 * Hệ số màu tính sẵn lúc chỉnh sàn, ghi vào `userData` của vật liệu (đi theo `material.clone()` của bản sao xuất),
 * bộ xuất đọc lại. Tệp nhẹ, chỉ nhập kiểu: bộ xuất nhập nó, không kéo theo TSL/store.
 */
import type { Color, Material } from 'three';

/** Khoá `userData` mang hệ số màu sàn (RGB tuyến tính, 0..1) sang bộ xuất GLB. */
export const EXPORT_BASE_COLOR = 'exportBaseColor';

type Rgb = readonly [number, number, number];

/**
 * Hệ số `baseColorFactor` cho sàn có màu đích, giữ nguyên ảnh vân (glTF: màu = hệ số × ảnh).
 *
 * Màn xem: màu = đích × (1 + (độ sáng ảnh / độ sáng TB − 1) · contrast) — trung bình ≈ đích.
 * Tệp: màu = hệ số × ảnh — trung bình ≈ hệ số × độ sáng TB của ảnh (`meanLum`, tuyến tính, có sẵn trong bảng sàn).
 * Nên hệ số = đích / độ sáng TB, từng kênh. glTF giới hạn hệ số ≤ 1: kênh lớn nhất vượt 1 thì chia cả ba cho nó
 * (giữ sắc độ, sàn tối hơn bản xem). Gần đúng: tệp giữ sắc của ảnh nhân sắc đích và độ đậm vân như ảnh gốc
 * (bản xem làm phẳng vân theo `contrast`; ron đá vẽ bằng shader không có trong tệp).
 */
export function floorTintFactor(target: Rgb, meanLum: number): Rgb {
  const raw = target.map((c) => c / meanLum);
  const peak = Math.max(1, ...raw);
  return [raw[0]! / peak, raw[1]! / peak, raw[2]! / peak];
}

/** Vật liệu xuất mang hệ số màu sàn; ảnh màu (vân) giữ nguyên. Vật liệu không mang khoá: không đổi. */
export function applyExportFloorTint(target: { color: Color }, source: Material): void {
  const rgb: unknown = source.userData[EXPORT_BASE_COLOR];
  if (!Array.isArray(rgb) || rgb.length !== 3) return;
  target.color.setRGB(Number(rgb[0]), Number(rgb[1]), Number(rgb[2]));
}
