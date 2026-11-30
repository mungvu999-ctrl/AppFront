/**
 * Khung nhìn của canvas: kích thước khung, phóng / kéo / vừa khung, bản đồ nhỏ, toạ độ con trỏ.
 * Tách từ `useScaleCalibration.ts` (NHA-45).
 */

import { useCallback, useMemo, useRef, useState } from 'react';

import { pixels } from '@/domain/units/scale';
import { useCanvasViewport } from '@/hooks/useCanvasViewport';

import { toPixelPoint, type ImageFrame, type PixelPoint } from './scaleGeometry';
import type { ImageRatioPoint } from './types';

/** Bước nút "Phóng to"/"Thu nhỏ" — số tương tác giao diện, không phải tỷ lệ mm/px. */
const ZOOM_BUTTON_STEP = 1.25;
/** Phần trăm đầy đủ: `zoom` 1 là 100% của `ZoomCluster`, cả khung ảnh là 100% của bản đồ nhỏ. */
export const FULL_PERCENT = 100;

/**
 * Vùng đang thấy của khung, phần trăm khung ảnh — phép ngược của `translate(x, y) scale(zoom)`
 * mà canvas đặt lên lớp ảnh. Chưa đo khung thì cả ảnh.
 */
export function miniMapViewportOf(
  viewport: { readonly x: number; readonly y: number; readonly zoom: number },
  size: { readonly width: number; readonly height: number },
): { readonly x: number; readonly y: number; readonly width: number; readonly height: number } {
  if (size.width <= 0 || size.height <= 0) {
    return { x: 0, y: 0, width: FULL_PERCENT, height: FULL_PERCENT };
  }

  return {
    x: (-viewport.x / (size.width * viewport.zoom)) * FULL_PERCENT,
    y: (-viewport.y / (size.height * viewport.zoom)) * FULL_PERCENT,
    width: FULL_PERCENT / viewport.zoom,
    height: FULL_PERCENT / viewport.zoom,
  };
}

/** Khung nhìn của canvas cho một khung ảnh (`null` khi tầng chưa được đo). */
export function useCalibrationViewport(frame: ImageFrame | null) {
  const [canvasSize, setCanvasSize] = useState<{ readonly width: number; readonly height: number }>({
    width: 0,
    height: 0,
  });
  const [cursorPoint, setCursorPoint] = useState<ImageRatioPoint | null>(null);

  const { viewport, pan, zoomTo, flyToBounds } = useCanvasViewport();

  const frameRef = useRef(frame);
  frameRef.current = frame;
  const canvasSizeRef = useRef(canvasSize);
  canvasSizeRef.current = canvasSize;

  const onPan = useCallback(
    (dx: number, dy: number) => {
      pan(dx, dy);
    },
    [pan],
  );

  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;

  const onZoom = useCallback(
    (nextZoom: number, focus: ImageRatioPoint | null) => {
      const currentFrame = frameRef.current;

      if (focus === null || currentFrame === null) {
        zoomTo(nextZoom);
        return;
      }

      // Con trỏ nằm ở đâu trên canvas: gốc khung nhìn cộng vị trí trên ảnh đã
      // phóng. Chỉ có phép nhân, và nó là phép biến đổi ngược của chính cách
      // canvas vẽ ảnh.
      const at = toPixelPoint(currentFrame, focus);
      const current = viewportRef.current;
      zoomTo(nextZoom, current.x + at.x * current.zoom, current.y + at.y * current.zoom);
    },
    [zoomTo],
  );

  /** Phóng quanh TÂM khung (pixel CSS của khung, cùng hệ với `viewport.x/y`). */
  const zoomAroundCentre = useCallback(
    (factor: number) => {
      const size = canvasSizeRef.current;
      zoomTo(viewportRef.current.zoom * factor, size.width / 2, size.height / 2);
    },
    [zoomTo],
  );

  const onZoomIn = useCallback(() => zoomAroundCentre(ZOOM_BUTTON_STEP), [zoomAroundCentre]);
  const onZoomOut = useCallback(() => zoomAroundCentre(1 / ZOOM_BUTTON_STEP), [zoomAroundCentre]);

  /** Về toàn cảnh: khung vuông khớp ảnh vuông ở `zoom` 1, gốc (0; 0) — không cần đo gì thêm. */
  const onFitView = useCallback(() => {
    const current = viewportRef.current;
    zoomTo(1);
    pan(-current.x, -current.y);
  }, [pan, zoomTo]);

  /** Bản đồ nhỏ báo vùng (phần trăm khung ảnh): gốc khung nhìn đi theo góc trên trái của vùng. */
  const onMiniMapViewportChange = useCallback(
    (rect: { readonly x: number; readonly y: number }) => {
      const current = viewportRef.current;
      const size = canvasSizeRef.current;
      pan(
        (-rect.x / FULL_PERCENT) * size.width * current.zoom - current.x,
        (-rect.y / FULL_PERCENT) * size.height * current.zoom - current.y,
      );
    },
    [pan],
  );

  const onMoveCursor = useCallback((point: ImageRatioPoint | null) => {
    // `null` giữ nguyên điểm cuối cùng biết được: thanh trạng thái nói toạ độ
    // con trỏ vừa rời khỏi, không nháy về gốc toạ độ.
    setCursorPoint((previous) => point ?? previous);
  }, []);

  const onCanvasSizeChange = useCallback((widthPx: number, heightPx: number) => {
    setCanvasSize((size) =>
      size.width === widthPx && size.height === heightPx
        ? size
        : { width: widthPx, height: heightPx },
    );
  }, []);

  const cursorPixels = useMemo<PixelPoint>(() => {
    if (frame === null || cursorPoint === null) {
      return { x: pixels(0), y: pixels(0) };
    }

    return toPixelPoint(frame, cursorPoint);
  }, [cursorPoint, frame]);

  return {
    viewport,
    flyToBounds,
    canvasSize,
    canvasSizeRef,
    cursorPixels,
    onPan,
    onZoom,
    onZoomIn,
    onZoomOut,
    onFitView,
    onMiniMapViewportChange,
    onMoveCursor,
    onCanvasSizeChange,
  };
}
