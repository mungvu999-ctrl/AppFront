/**
 * K19: màu sàn trong tệp GLB. `tuneFloorFinish` đổi tông sàn bằng `colorNode` TSL (màu đích × độ sáng ảnh), mà bộ
 * xuất GLB của editor (`convertMaterial`, luật `scripts/realism/k19-glb-export.mjs`) chỉ chép `color` + ảnh → sàn ra
 * màu ảnh thô. Màu đích ghi vào `userData` của vật liệu (đi theo `material.clone()` của bản sao xuất), bộ xuất đọc lại.
 * Tệp nhẹ, chỉ nhập kiểu: bộ xuất nhập nó, không kéo theo TSL/store.
 */
import type { Color, Material, Texture } from 'three';

/** Khoá `userData` mang màu đích sàn (sRGB hex) sang bộ xuất GLB. */
export const EXPORT_BASE_COLOR = 'exportBaseColor';

/**
 * Vật liệu xuất của một sàn có màu đích: màu = màu đích, bỏ ảnh màu (glTF chỉ nhân màu × ảnh, không có phép
 * "độ sáng ảnh × màu" của shader). Ảnh normal/nhám giữ nguyên. Vật liệu không mang khoá: không đổi.
 * shortcut: tệp GLB mất vân gỗ/đá và ron (màu trung bình đúng), nâng cấp = nướng ảnh màu đã nhuộm lúc xuất.
 */
export function applyExportFloorTint(target: { color: Color; map: Texture | null }, source: Material): void {
  const hex: unknown = source.userData[EXPORT_BASE_COLOR];
  if (typeof hex !== 'string') return;
  target.color.set(hex);
  target.map = null;
}
