/**
 * Đoạn tham chiếu trên canvas: vẽ mới, kéo một tay cầm, bắt điểm, nhích bằng phím mũi tên, đặt
 * sẵn giữa ảnh, Esc huỷ, và vẽ lại đoạn đã đo lần trước (UX-49). Tách từ `useScaleCalibration.ts`
 * (NHA-45).
 *
 * Phiên kéo (`drag`) do hook màn giữ, vì tỷ lệ đang đề nghị đọc nó và bắt điểm lại đọc tỷ lệ ấy;
 * hook này nhận phiên kéo và trả mọi hành động lên nó.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

import { pixels, type MillimetresPerPixel } from '@/domain/units/scale';

import { readSavedSegment } from './savedSegment';
import type { ScaleRawSnapTarget } from './scaleCalibrationGateway';
import { segmentPixelLength, toPixelPoint, toRatioPoint, type ImageFrame, type PixelPoint } from './scaleGeometry';
import { resolveEndpoint, snapRadiusPxOf, type EndpointSnapContext } from './snapEndpoint';
import type {
  ImageRatioPoint,
  NudgeDirection,
  NudgeStep,
  ReferenceLineDraft,
  ReferenceLineEndpoint,
  ScaleCalibrationMethod,
  ScalePointerModifiers,
} from './types';
import type { ApplyOutcome } from './useScaleApply';

/**
 * Bước nhích một đầu đoạn bằng phím mũi tên, tính bằng pixel ảnh.
 *
 * Hai con số này viết ở đây theo đúng chỉ dẫn của `types.ts` (`NudgeStep`):
 * view không được viết hằng số, nên chúng nằm ở hook, một chỗ duy nhất.
 */
const NUDGE_PX: Readonly<Record<NudgeStep, number>> = { fine: 1, coarse: 10 };

/**
 * Đoạn tham chiếu, giữ theo PIXEL ẢNH.
 *
 * Pixel là đơn vị đoạn này được đo bằng, nên nó là đơn vị đúng để giữ; tỷ lệ
 * `0..1` mà view cần chỉ được dựng ra ở bước cuối, một lần, cho một khung ảnh
 * đã biết. Giữ theo tỷ lệ thì mỗi lần đo lại phải nhân ngược, và một tầng chưa
 * đo được độ phân giải sẽ khiến cả phiên kéo mất nghĩa giữa chừng.
 */
export interface DragSession {
  readonly start: PixelPoint;
  readonly end: PixelPoint;
  readonly isDragging: boolean;
  readonly isAxisLocked: boolean;
  readonly snappedKind: ReferenceLineDraft['snappedKind'];
  readonly snappedEndpoint: ReferenceLineEndpoint | null;
  /** Đầu đang đi theo con trỏ — `end` khi vẽ mới, đầu của tay cầm khi kéo tay cầm (BUG-587). */
  readonly movingEndpoint: ReferenceLineEndpoint;
  /**
   * Lệch từ con trỏ tới tâm đầu đoạn lúc nhấn tay cầm (G51b): tay cầm 24 px, nên nhấn lệch
   * tâm rồi thả mà dời đầu đoạn tới con trỏ là vẽ ra một đoạn vài px. Vẽ mới thì 0.
   */
  readonly grabOffset: PixelPoint;
}

export const NO_GRAB_OFFSET: PixelPoint = { x: pixels(0), y: pixels(0) };

/** Điểm con trỏ cộng lệch lúc nhấn tay cầm — đầu đoạn đi theo đúng quãng con trỏ đi. */
const grabbed = (moving: PixelPoint, offset: PixelPoint): PixelPoint => ({
  x: pixels(moving.x + offset.x),
  y: pixels(moving.y + offset.y),
});

/** Đầu kia của một đoạn. */
const otherEndpoint = (endpoint: ReferenceLineEndpoint): ReferenceLineEndpoint =>
  endpoint === 'start' ? 'end' : 'start';

/** Đầu đoạn phím mũi tên đang nhích. */
export type NudgeTarget = ReferenceLineEndpoint;

export interface ReferenceDragOptions {
  readonly floorId: string;
  readonly frame: ImageFrame | null;
  readonly drag: DragSession | null;
  readonly setDrag: Dispatch<SetStateAction<DragSession | null>>;
  readonly dragRef: { readonly current: DragSession | null };
  /** Điểm bắt máy dò (`detected-geometry`), px ảnh. */
  readonly snapTargets: readonly ScaleRawSnapTarget[];
  readonly canvasSize: { readonly width: number; readonly height: number };
  readonly zoom: number;
  /** Tỷ lệ để quy lưới mm khi bắt điểm; `null` thì không bắt vào lưới. */
  readonly workingRatio: MillimetresPerPixel | null;
  readonly setMethod: Dispatch<SetStateAction<ScaleCalibrationMethod>>;
  readonly setApplyOutcome: Dispatch<SetStateAction<ApplyOutcome>>;
  /** Kéo / đặt một đoạn là chọn nguồn tỷ lệ này: bỏ thẻ gợi ý, ô 1:N và ô diện tích. Phải ổn định. */
  readonly clearOtherSources: () => void;
}

/** Hành động lên đoạn tham chiếu, cùng bản vẽ của đoạn cho view (`draftForView`). */
export function useReferenceDrag({
  floorId,
  frame,
  drag,
  setDrag,
  dragRef,
  snapTargets,
  canvasSize,
  zoom,
  workingRatio,
  setMethod,
  setApplyOutcome,
  clearOtherSources,
}: ReferenceDragOptions) {
  const [nudgeTarget, setNudgeTarget] = useState<NudgeTarget>('end');

  const frameRef = useRef(frame);
  frameRef.current = frame;

  /** D1: bán kính bắt 8 px MÀN HÌNH, quy về px ảnh theo mức phóng hiện tại. */
  const snapRadiusPx = useMemo<number>(() => snapRadiusPxOf(frame, canvasSize, zoom), [canvasSize, frame, zoom]);
  /** Đầu đoạn bắt vào đâu — đổi đúng khi điểm bắt, bán kính hay tỷ lệ đổi. */
  const snapContext = useMemo<EndpointSnapContext>(
    () => ({ targets: snapTargets, radiusPx: snapRadiusPx, workingRatio }),
    [snapRadiusPx, snapTargets, workingRatio],
  );

  const onStartDrag = useCallback((point: ImageRatioPoint, endpoint?: ReferenceLineEndpoint) => {
    const currentFrame = frameRef.current;

    if (currentFrame === null) {
      return;
    }

    setMethod('referenceLine');
    clearOtherSources();

    // Nhấn lên tay cầm: kéo đúng đầu đó, đầu kia đứng yên — không vẽ lại cả đoạn (BUG-587).
    if (endpoint !== undefined) {
      const pressed = toPixelPoint(currentFrame, point);

      setNudgeTarget(endpoint);
      setDrag((session) =>
        session === null
          ? session
          : {
              ...session,
              isDragging: true,
              movingEndpoint: endpoint,
              grabOffset: { x: pixels(session[endpoint].x - pressed.x), y: pixels(session[endpoint].y - pressed.y) },
            },
      );
      return;
    }

    const at = toPixelPoint(currentFrame, point);
    // Đường mới: kết quả áp cũ không còn nói về đường này, để lời nhắc "chưa đủ dữ liệu" lên lại (G58, 14-09).
    setApplyOutcome(null);
    setNudgeTarget('end');
    setDrag({
      start: at,
      end: at,
      isDragging: true,
      isAxisLocked: false,
      snappedKind: null,
      snappedEndpoint: null,
      movingEndpoint: 'end',
      grabOffset: NO_GRAB_OFFSET,
    });
  }, [clearOtherSources, setApplyOutcome, setDrag, setMethod]);

  const onMoveDrag = useCallback(
    (point: ImageRatioPoint, modifiers: ScalePointerModifiers) => {
      const currentFrame = frameRef.current;

      if (currentFrame === null) {
        return;
      }

      const moving = toPixelPoint(currentFrame, point);

      setDrag((session) => {
        if (session === null) {
          return session;
        }

        const endpoint = session.movingEndpoint;
        const resolved = resolveEndpoint(
          session[otherEndpoint(endpoint)],
          grabbed(moving, session.grabOffset),
          modifiers.isAxisLocked,
          modifiers.isSnapDisabled === true,
          snapContext,
        );

        return {
          ...session,
          [endpoint]: resolved.point,
          isDragging: true,
          isAxisLocked: modifiers.isAxisLocked,
          snappedKind: resolved.kind,
          snappedEndpoint: resolved.kind === null ? null : endpoint,
        };
      });
    },
    [setDrag, snapContext],
  );

  const onEndDrag = useCallback(
    (point: ImageRatioPoint) => {
      const currentFrame = frameRef.current;

      if (currentFrame === null) {
        return;
      }

      const moving = toPixelPoint(currentFrame, point);

      setDrag((session) => {
        if (session === null) {
          return session;
        }

        const endpoint = session.movingEndpoint;

        // Nhấp không kéo: hai đầu trùng nhau và con trỏ đứng yên -> không có đoạn, đừng bắt điểm sang chỗ khác (G52, 14-C-016).
        if (
          session.start.x === session.end.x &&
          session.start.y === session.end.y &&
          moving.x === session[endpoint].x &&
          moving.y === session[endpoint].y
        ) {
          return { ...session, isDragging: false };
        }

        const resolved = resolveEndpoint(
          session[otherEndpoint(endpoint)],
          grabbed(moving, session.grabOffset),
          session.isAxisLocked,
          false,
          snapContext,
        );

        return {
          ...session,
          [endpoint]: resolved.point,
          isDragging: false,
          snappedKind: resolved.kind,
          snappedEndpoint: resolved.kind === null ? null : endpoint,
        };
      });
    },
    [setDrag, snapContext],
  );

  const onCancelDrag = useCallback(() => {
    setDrag((session) => (session === null || !session.isDragging ? session : null));
  }, [setDrag]);

  /*
   * Đang kéo đoạn thì Esc luôn huỷ kéo, kể cả khi tiêu điểm ở "Chiều dài thật" (14-E-004, QD-004). Bộ phím tắt giữ luật
   * "một phím, một hành động" của phase 05 (ô nhập đã xử lý Esc thì không chuyển tiếp), nên màn tự nghe ở pha capture,
   * chỉ trong lúc kéo.
   */
  const isDragging = drag?.isDragging === true;

  /* UX-49: mở lại màn Tỷ lệ — vẽ lại đoạn đo đã xác nhận lần trước; chỉ cần sửa số. */
  const restoredFloorRef = useRef<string | null>(null);
  useEffect(() => {
    if (frame === null || restoredFloorRef.current === floorId) {
      return;
    }
    restoredFloorRef.current = floorId;
    const saved = readSavedSegment(floorId);
    if (saved === null || dragRef.current !== null) {
      return;
    }
    setMethod('referenceLine');
    setDrag({
      start: toPixelPoint(frame, saved.start),
      end: toPixelPoint(frame, saved.end),
      isDragging: false,
      isAxisLocked: false,
      snappedKind: null,
      snappedEndpoint: null,
      movingEndpoint: 'end',
      grabOffset: NO_GRAB_OFFSET,
    });
  }, [dragRef, floorId, frame, setDrag, setMethod]);

  useEffect(() => {
    if (!isDragging) {
      return undefined;
    }

    const cancelOnEscape = (event: globalThis.KeyboardEvent): void => {
      if (event.key === 'Escape') {
        onCancelDrag();
      }
    };

    window.addEventListener('keydown', cancelOnEscape, { capture: true });

    return () => window.removeEventListener('keydown', cancelOnEscape, { capture: true });
  }, [isDragging, onCancelDrag]);

  const onNudgeEndpoint = useCallback(
    (endpoint: ReferenceLineEndpoint, direction: NudgeDirection, step: NudgeStep) => {
      const distance = NUDGE_PX[step];
      const acrossStep = direction === 'left' ? -distance : direction === 'right' ? distance : 0;
      const upStep = direction === 'up' ? -distance : direction === 'down' ? distance : 0;

      setNudgeTarget(endpoint);
      setDrag((session) => {
        if (session === null) {
          return session;
        }

        let moved: PixelPoint = {
          x: pixels(session[endpoint].x + acrossStep),
          y: pixels(session[endpoint].y + upStep),
        };
        const currentFrame = frameRef.current;

        // Nhích không được đẩy đầu đoạn ra ngoài ảnh (14-C-023): kẹp qua tỷ lệ 0..1 của khung.
        if (currentFrame !== null) {
          const ratio = toRatioPoint(currentFrame, moved);
          moved = toPixelPoint(currentFrame, {
            x: Math.min(1, Math.max(0, ratio.x)),
            y: Math.min(1, Math.max(0, ratio.y)),
          });
        }

        return { ...session, [endpoint]: moved, isDragging: false };
      });
    },
    [setDrag],
  );

  const onConfirmRealLength = useCallback(() => {
    setDrag((session) => (session === null ? session : { ...session, isDragging: false }));
  }, [setDrag]);

  /**
   * UX41 U04: không có chuột vẫn đo được — đặt một đoạn ngang giữa ảnh (30 %..70 % bề ngang);
   * người dùng Tab tới tay cầm hai đầu, nhích bằng mũi tên cho khớp một kích thước, rồi nhập số.
   */
  const onPlaceSegment = useCallback(() => {
    const currentFrame = frameRef.current;

    if (currentFrame === null) {
      return;
    }

    setMethod('referenceLine');
    clearOtherSources();
    setApplyOutcome(null);
    setNudgeTarget('end');
    setDrag({
      start: toPixelPoint(currentFrame, { x: 0.3, y: 0.5 }),
      end: toPixelPoint(currentFrame, { x: 0.7, y: 0.5 }),
      isDragging: false,
      isAxisLocked: false,
      snappedKind: null,
      snappedEndpoint: null,
      movingEndpoint: 'end',
      grabOffset: NO_GRAB_OFFSET,
    });
  }, [clearOtherSources, setApplyOutcome, setDrag, setMethod]);

  const nudgeTargetRef = useRef(nudgeTarget);
  nudgeTargetRef.current = nudgeTarget;

  const nudge = useCallback(
    (direction: NudgeDirection, step: NudgeStep) => {
      onNudgeEndpoint(nudgeTargetRef.current, direction, step);
    },
    [onNudgeEndpoint],
  );

  const draftForView = useMemo<ReferenceLineDraft | null>(() => {
    if (drag === null || frame === null) {
      return null;
    }

    return {
      start: toRatioPoint(frame, drag.start),
      end: toRatioPoint(frame, drag.end),
      pixelLength: segmentPixelLength(drag.start, drag.end),
      snappedKind: drag.snappedKind,
      snappedEndpoint: drag.snappedEndpoint,
      isDragging: drag.isDragging,
      isAxisLocked: drag.isAxisLocked,
    };
  }, [drag, frame]);

  return {
    isDragging,
    setNudgeTarget,
    draftForView,
    nudge,
    onStartDrag,
    onMoveDrag,
    onEndDrag,
    onCancelDrag,
    onNudgeEndpoint,
    onConfirmRealLength,
    onPlaceSegment,
  };
}
