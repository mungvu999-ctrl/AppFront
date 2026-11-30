/**
 * Hình học của màn: khung ảnh ↔ pixel ảnh, và các phép đọc hình từ tài liệu N16 của tầng.
 *
 * Hàm thuần, tách từ `useScaleCalibration.ts` (NHA-45). Phép đổi khung ↔ pixel đi qua
 * `createScale` của M-02 — xem "Không một phép chia nào" ở đầu file hook.
 */

import { createScale, pixels, type Pixels, type Scale } from '@/domain/units/scale';
import { millimetres } from '@/domain/units/types';

import type {
  ScaleCalibrationGateway,
  ScaleDrawingSnapshot,
  ScaleRawDimensionString,
} from './scaleCalibrationGateway';
import type { PlanSizeMm } from './scaleCheck';
import type { ImageRatioPoint } from './types';

/** Một khung ảnh, đơn vị lớn của {@link frameScaleOf}. */
const ONE_IMAGE_FRAME = 1;

export const EMPTY_ROWS: readonly ScaleRawDimensionString[] = [];

/* -------------------------------------------------------------------------- */
/* Quy đổi toạ độ — chỗ DUY NHẤT một phép chia xảy ra, và nó xảy ra ở domain.   */
/* -------------------------------------------------------------------------- */

/**
 * Khung ảnh, coi như một phép đo.
 *
 * Ảnh rộng `widthPx` pixel và rộng đúng một khung. Đó chính là hình dạng
 * `createScale` nhận: một chiều dài pixel cùng chiều dài thật nó ứng với. Nên
 * `pixelsToMillimetres` ở đây đọc là "pixel ảnh → tỷ lệ `0..1` của khung", và
 * `millimetresToPixels` đọc là chiều ngược lại. Phép chia nằm trong M-02, không
 * nằm ở màn — đúng luật màn này tồn tại để giữ.
 */
function frameScaleOf(edgePx: Pixels): Scale {
  return createScale({ pixelLength: edgePx, realLength: millimetres(ONE_IMAGE_FRAME) });
}

/**
 * Ảnh trong khung vuông, đã thành MỘT phép đổi cho cả hai trục. `null` khi tầng chưa được đo.
 *
 * Ảnh vẽ `object-contain` trong khung `aspect-square`: cạnh dài phủ kín khung, cạnh ngắn
 * nằm giữa với hai dải trống. Đổi riêng từng trục theo cạnh của nó (như trước) là kéo giãn
 * ảnh không vuông: cùng 0,6 khung ra 960 px theo ngang mà 720 px theo dọc (G52 14-C-026).
 */
export interface ImageFrame {
  readonly widthPx: Pixels;
  readonly heightPx: Pixels;
  /** Khung ↔ pixel ảnh, theo cạnh dài — chung hai trục. */
  readonly edgeScale: Scale;
  /** Dải trống trước ảnh trên mỗi trục, pixel ảnh. */
  readonly insetX: Pixels;
  readonly insetY: Pixels;
}

export function imageFrameOf(drawing: ScaleDrawingSnapshot | null): ImageFrame | null {
  if (drawing === null || drawing.widthPx === null || drawing.heightPx === null) {
    return null;
  }

  const edge = pixels(Math.max(drawing.widthPx, drawing.heightPx));

  return {
    widthPx: drawing.widthPx,
    heightPx: drawing.heightPx,
    edgeScale: frameScaleOf(edge),
    insetX: pixels((edge - drawing.widthPx) / 2),
    insetY: pixels((edge - drawing.heightPx) / 2),
  };
}

/** Một điểm trên ảnh, tính bằng pixel ảnh. */
export interface PixelPoint {
  readonly x: Pixels;
  readonly y: Pixels;
}

/** Tỷ lệ `0..1` của khung → pixel ảnh. Chỉ có phép nhân. */
export function toPixelPoint(frame: ImageFrame, point: ImageRatioPoint): PixelPoint {
  return {
    x: pixels(frame.edgeScale.millimetresToPixels(millimetres(point.x)) - frame.insetX),
    y: pixels(frame.edgeScale.millimetresToPixels(millimetres(point.y)) - frame.insetY),
  };
}

/** Pixel ảnh → tỷ lệ `0..1` của khung. Phép chia do M-02 làm. */
export function toRatioPoint(frame: ImageFrame, point: PixelPoint): ImageRatioPoint {
  return {
    x: frame.edgeScale.pixelsToMillimetres(pixels(point.x + frame.insetX)),
    y: frame.edgeScale.pixelsToMillimetres(pixels(point.y + frame.insetY)),
  };
}

/** Tài liệu N16 của tầng, đúng hình cổng trả (không import lớp API vào hook). */
export type FloorLayerDocument = Awaited<ReturnType<ScaleCalibrationGateway['readLayer']>>;

/**
 * Kích thước N16 của tầng thành hàng mốc tỷ lệ (K18): mm trên đồ thị ÷ tỷ lệ tầng đã dựng = pixel ảnh,
 * cùng cách màn Kích thước đặt chúng lên ảnh. Kích thước người đã sửa số dùng số người sửa.
 */
export function rowsFromLayerDimensions(document: FloorLayerDocument, frame: ImageFrame): readonly ScaleRawDimensionString[] {
  const ratio = document.level.scaleMillimetresPerPixel;

  if (ratio === undefined || ratio <= 0) {
    return EMPTY_ROWS;
  }

  const toPx = (point: { readonly x: number; readonly y: number }): PixelPoint => ({
    x: pixels(point.x / ratio),
    y: pixels(point.y / ratio),
  });

  return document.dimensions.flatMap((dimension) => {
    const start = toPx(dimension.line.start);
    const end = toPx(dimension.line.end);
    const pixelLength = segmentPixelLength(start, end);
    const realLength = millimetres(dimension.overrideValueMm ?? dimension.valueMm);

    if (!(pixelLength > 0) || !(realLength > 0)) {
      return [];
    }

    const min = toRatioPoint(frame, { x: pixels(Math.min(start.x, end.x)), y: pixels(Math.min(start.y, end.y)) });
    const max = toRatioPoint(frame, { x: pixels(Math.max(start.x, end.x)), y: pixels(Math.max(start.y, end.y)) });

    return [{ id: dimension.id, pixelLength, realLength, confidence: dimension.confidence, boundingBox: { min, max } }];
  });
}

/**
 * UX-02: máy không đọc được số — gợi sẵn đoạn đo dọc bức tường thẳng dài nhất (thường là tường
 * ngoài, nơi bản vẽ ghi số tổng). ponytail: dài nhất chưa chắc là tường ngoài; đủ làm gợi ý.
 */
export function longestWallPixels(document: FloorLayerDocument | undefined): { readonly start: PixelPoint; readonly end: PixelPoint } | null {
  const ratio = document?.level.scaleMillimetresPerPixel;

  if (document === undefined || ratio === undefined || ratio <= 0) {
    return null;
  }

  let best: { readonly start: PixelPoint; readonly end: PixelPoint } | null = null;
  let bestLength = 0;

  for (const wall of document.layer.walls) {
    const start = { x: pixels(wall.centreline.start.x / ratio), y: pixels(wall.centreline.start.y / ratio) };
    const end = { x: pixels(wall.centreline.end.x / ratio), y: pixels(wall.centreline.end.y / ratio) };
    const length = segmentPixelLength(start, end);

    if (length > bestLength) {
      best = { start, end };
      bestLength = length;
    }
  }

  return best;
}

/**
 * Cỡ căn (hộp bao tường) theo tỷ lệ `ratio`, để người dùng soi bằng mắt (K17): tường N16 tính
 * bằng mm theo tỷ lệ tầng đã dựng, đổi về pixel rồi nhân tỷ lệ đang xét.
 */
export function planSizeAt(document: FloorLayerDocument | undefined, ratio: number | null): PlanSizeMm | null {
  const built = document?.level.scaleMillimetresPerPixel;

  if (document === undefined || built === undefined || built <= 0 || ratio === null || ratio <= 0) {
    return null;
  }

  const xs: number[] = [];
  const ys: number[] = [];

  for (const wall of document.layer.walls) {
    xs.push(wall.centreline.start.x, wall.centreline.end.x);
    ys.push(wall.centreline.start.y, wall.centreline.end.y);
  }

  if (xs.length === 0) {
    return null;
  }

  const factor = ratio / built;

  return {
    widthMm: (Math.max(...xs) - Math.min(...xs)) * factor,
    heightMm: (Math.max(...ys) - Math.min(...ys)) * factor,
  };
}

/** Chiều dài một đoạn trên ảnh, tính bằng pixel. */
export function segmentPixelLength(start: PixelPoint, end: PixelPoint): Pixels {
  return pixels(Math.hypot(end.x - start.x, end.y - start.y));
}
