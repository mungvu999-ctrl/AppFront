/**
 * Bắt điểm cho một đầu đoạn tham chiếu (M-03): khoá trục khi giữ Shift, rồi điểm máy dò trong
 * 8 px màn hình, rồi lưới mi-li-mét của `snapToTargets` khi đã có tỷ lệ. Giữ Alt thì không bắt.
 *
 * Hàm thuần, tách từ `useScaleCalibration.ts` (NHA-45) — lý do của từng nhánh nằm ở mục
 * "Bắt điểm" đầu file hook.
 */

import { ORTHOGONAL_LOCK_STEP_DEG } from '@/domain/measure/constraints';
import { pixels, scaleFromRatio, type MillimetresPerPixel } from '@/domain/units/scale';
import { snapAngle, snapToTargets } from '@/domain/units/snap';
import type { PointMm } from '@/domain/units/compare';
import { degrees, degreesToRadians, radians, radiansToDegrees } from '@/domain/units/types';

import type { ScaleRawSnapTarget } from './scaleCalibrationGateway';
import type { ImageFrame, PixelPoint } from './scaleGeometry';
import type { ReferenceLineDraft } from './types';

/** Bán kính bắt điểm, px màn hình (D1). */
const SNAP_RADIUS_SCREEN_PX = 8;

/** Điểm bắt gần nhất trong `radiusPx` (px ảnh); `null` khi không có. */
export function nearestSnapTarget(
  point: { readonly x: number; readonly y: number },
  targets: readonly ScaleRawSnapTarget[],
  radiusPx: number,
): ScaleRawSnapTarget | null {
  let best: ScaleRawSnapTarget | null = null;
  let bestDistance = radiusPx;

  for (const target of targets) {
    const distance = Math.hypot(target.xPx - point.x, target.yPx - point.y);

    if (distance <= bestDistance) {
      best = target;
      bestDistance = distance;
    }
  }

  return best;
}

/** D1: bán kính bắt 8 px MÀN HÌNH, quy về px ảnh theo mức phóng hiện tại. */
export function snapRadiusPxOf(
  frame: ImageFrame | null,
  canvasSize: { readonly width: number; readonly height: number },
  zoom: number,
): number {
  const edge = frame === null ? 0 : Math.max(frame.widthPx, frame.heightPx);
  const screenPerImage = edge > 0 ? (Math.min(canvasSize.width, canvasSize.height) * zoom) / edge : 0;

  return screenPerImage > 0 ? SNAP_RADIUS_SCREEN_PX / screenPerImage : SNAP_RADIUS_SCREEN_PX;
}

/** Thứ một đầu đoạn được bắt vào: điểm máy dò, bán kính bắt (px ảnh), tỷ lệ để quy lưới mm. */
export interface EndpointSnapContext {
  readonly targets: readonly ScaleRawSnapTarget[];
  readonly radiusPx: number;
  readonly workingRatio: MillimetresPerPixel | null;
}

/**
 * Một đầu đoạn sau khi đã khoá trục và đã bắt điểm.
 *
 * Khoá trục chạy trước và chạy được cả khi bản vẽ chưa có tỷ lệ, vì góc không
 * có đơn vị. Bắt điểm chạy sau và chỉ chạy khi đã có một tỷ lệ để quy đổi:
 * lưới 50 mm trên một bản vẽ chưa biết tỷ lệ không nói lên điều gì.
 */
export function resolveEndpoint(
  anchor: PixelPoint,
  moving: PixelPoint,
  isAxisLocked: boolean,
  isSnapDisabled: boolean,
  context: EndpointSnapContext,
): { readonly point: PixelPoint; readonly kind: ReferenceLineDraft['snappedKind'] } {
    let point = moving;

    if (isAxisLocked) {
      const across = point.x - anchor.x;
      const up = point.y - anchor.y;
      const heading = radiansToDegrees(radians(Math.atan2(up, across)));
      const locked = snapAngle(heading, ORTHOGONAL_LOCK_STEP_DEG);
      const alongRadians = degreesToRadians(degrees(locked));
      const length = Math.hypot(across, up);
      point = {
        x: pixels(anchor.x + Math.cos(alongRadians) * length),
        y: pixels(anchor.y + Math.sin(alongRadians) * length),
      };
    }

    // Giữ Alt: không bắt gì cả (D1).
    if (isSnapDisabled) {
      return { point, kind: null };
    }

    // Đầu tường / giao điểm máy dò trong 8 px màn hình thắng; chạy cả khi chưa có tỷ lệ.
    const target = nearestSnapTarget(point, context.targets, context.radiusPx);

    if (target !== null) {
      return { point: { x: target.xPx, y: target.yPx }, kind: target.kind };
    }

    if (context.workingRatio === null) {
      return { point, kind: null };
    }

    const scale = scaleFromRatio(context.workingRatio);
    const asMm: PointMm = {
      x: scale.pixelsToMillimetres(point.x),
      y: scale.pixelsToMillimetres(point.y),
    };
    const snapped = snapToTargets(asMm, []);

    return {
      point: {
        x: scale.millimetresToPixels(snapped.point.x),
        y: scale.millimetresToPixels(snapped.point.y),
      },
      kind: snapped.snapped ? snapped.kind : null,
    };
}
