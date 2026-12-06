import { wallStrokeToken } from '@/components/canvas/materialMap';
import { STANDARD_THICKNESSES_MM } from '@/domain/walls/cleanup';

import type { ThicknessGroup } from './thicknessTypes';

/** Phần chữ-chính của bậc mỏng nhất và bước tăng mỗi bậc: 40 → 95 % qua sáu bậc chuẩn. */
const RAMP_START_PERCENT = 40;
const RAMP_STEP_PERCENT = 11;

/**
 * Màu một nhóm độ dày: thang tuần tự (BUG-85) — tường càng dày càng gần chữ-chính và xa nền bản vẽ, nên
 * đậm dần ở chủ đề sáng, sáng dần ở chủ đề tối, chỉ từ token. Bậc = số bậc chuẩn mỏng hơn nhóm, nên số lẻ
 * (vd 180) đứng giữa hai bậc chuẩn. Cột bê tông cốt thép giữ màu vật liệu của nó.
 */
export function thicknessGroupToken(group: ThicknessGroup): string {
  if (typeof group !== 'number' || !Number.isFinite(group)) return wallStrokeToken(group);
  const rank = Math.min(
    STANDARD_THICKNESSES_MM.filter((standard) => standard < group).length,
    STANDARD_THICKNESSES_MM.length - 1,
  );
  return `color-mix(in srgb, var(--text-primary) ${String(RAMP_START_PERCENT + rank * RAMP_STEP_PERCENT)}%, var(--canvas-2d))`;
}
