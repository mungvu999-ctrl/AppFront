/**
 * Nửa "suy nghĩ" của màn Hiệu chỉnh tỷ lệ — mọi thứ ba file view cần, đã xong.
 *
 * `types.ts` là hợp đồng props DUY NHẤT của màn; hook này trả về đúng
 * {@link UseScaleCalibrationResult}, không hơn không kém. Mọi chuỗi người đọc
 * được ghép và định dạng ở đây (A15), nên view không còn con số thô nào phải làm
 * tròn, chia, hay đổi đơn vị.
 *
 * ## Không một phép chia nào trong file này
 *
 * Tỷ lệ là thứ màn này tồn tại để tìm, nên nó là thứ màn này TUYỆT ĐỐI không
 * được tự tính. `4800` và `400` đi vào `createScale` của `src/domain/units/scale`
 * (M-02), `12 mm/px` đi ra. Cùng lý lẽ đó áp cho mọi phép chia khác: quy một
 * toạ độ pixel về tỷ lệ `0..1` của khung ảnh cũng là một phép đổi đơn vị, và nó
 * đi qua {@link frameScaleOf} — một `Scale` thật, dựng bằng chính `createScale`,
 * trong đó "một khung ảnh" đóng vai đơn vị lớn và "một pixel ảnh" đóng vai đơn
 * vị nhỏ. Không có ký tự `/` làm phép chia ở bất kỳ đâu trong file này.
 *
 * ## Bắt điểm: `snapToTargets`, và chỉ nó
 *
 * M-03 có ba cửa vào; cửa đúng cho một con trỏ là `snapToTargets`, vì chính nó
 * giữ bảng ưu tiên `SNAP_PRIORITY` (đỉnh tường → giao điểm → trung điểm → chân
 * vuông góc → **lưới**). Gọi thêm `snapToGrid` bên cạnh nó là dựng lại nhánh
 * cuối của bảng đó ở ngoài, tức mở đường cho hai câu trả lời khác nhau cho cùng
 * một con trỏ. Lưới 50 mm, bán kính bắt 120 mm là **mặc định của chính hàm**
 * (`SNAP_THRESHOLDS`), nên không con số nào được viết ở đây (R-71).
 *
 * `snapAngle` thì gọi thẳng: nó là thứ khoá đoạn theo trục khi giữ Shift, và
 * bước khoá lấy từ `ORTHOGONAL_LOCK_STEP_DEG` của `src/domain/measure`. Góc là
 * đại lượng không đơn vị nên nhánh này chạy được cả khi bản vẽ chưa có tỷ lệ —
 * còn bắt điểm vào lưới mi-li-mét thì không, và hook nói ra điều đó bằng cách
 * đơn giản là không bắt: một lưới 50 mm trên bản vẽ chưa biết tỷ lệ là một con
 * số không có nghĩa.
 *
 * ## Chạy số: 260 ms ở đây, 120 ms ở view
 *
 * `useCountUp` chạy đúng một tốc độ — `standard`, 260 ms — và chính chú thích
 * của nó (`lib/motion/useCountUp.ts:28-34`) giải thích vì sao 240 ms của đặc tả
 * không tồn tại. Đó đúng là quyết định C2, nên nhãn tỷ lệ sau khi áp chạy số
 * qua hook. Con số pixel lúc ĐANG KÉO thì không: nó phải bám con trỏ, và một
 * lượt chạy 260 ms sẽ hiện một con số không phải chỗ con trỏ đang đứng. Slot
 * 120 ms của nó là một chuyển tiếp CSS ở canvas (`cssDurationMs('instant')`),
 * đúng như bảng 1.2 của hợp đồng props phân công.
 *
 * ## Trạng thái máy chủ (R-64)
 *
 * Không một ô trạng thái tự viết nào cho việc đang tải, cũng không cho lỗi đọc:
 * cả hai thuộc về tầng query. `useState` ở đây chỉ giữ trạng thái của riêng giao diện: cách xác định đang chọn, hàng
 * đang chọn/đang rê, đoạn đang vẽ, nội dung ô nhập, phạm vi áp, panel thu gọn,
 * kích thước canvas, toạ độ con trỏ.
 *
 * ## Thứ tự bảy trạng thái
 *
 * `types.ts` viết bảy bất biến dưới dạng "⟺". Hai trong số đó không thể cùng
 * đúng theo nghĩa hai chiều tuyệt đối: khi chưa đọc được chuỗi kích thước nào
 * mà người dùng đã kéo một đoạn, màn vừa "rỗng" (bất biến 3) vừa "dở dang"
 * (bất biến 4). Thứ tự ở đây chọn nghĩa dùng được: `loading` → `error` →
 * `forbidden` → `collapsed` → `success` → `partial` (đã bắt tay vào làm) →
 * `empty`. Mọi cờ mà bất biến nhắc tới (`canvas.isImageLoading`,
 * `canvas.isInteractive`, `panel.areActionsHidden`,
 * `panel.statusCode`, `errorMessage`) được suy NGƯỢC từ trạng thái đã chọn, nên
 * chiều còn lại của mỗi "⟺" luôn đúng theo cấu trúc.
 *
 * ## Tách theo việc (NHA-45)
 *
 * File này nối các phần lại và giữ hai việc không tách được khỏi nhau: tỷ lệ đang đề nghị
 * (hai vế của phép tính, mốc máy chọn sẵn, gợi ý của máy) và viewmodel. Mỗi việc còn lại ở một
 * file anh em: lượt đọc bản ghi `useScaleCalibrationRecord`, khung nhìn `useCalibrationViewport`,
 * ba ô nhập thẳng tỷ lệ `useTypedRatioEntries`, đoạn tham chiếu `useReferenceDrag` (bắt điểm ở
 * `snapEndpoint`), tự lưu `useScaleAutosave`, lượt áp `useScaleApply` (mốc hoàn tác ở `ratioMarks`,
 * đoạn đã đo ở `savedSegment`), phím tắt `useScaleShortcuts`, cảnh báo và kiểm chứng
 * `scaleWarnings`, hình học `scaleGeometry`, chữ người đọc `scaleCalibrationCopy`.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { parseLength } from '@/domain/units/parse';
import {
  createScale,
  inferScale,
  millimetresPerPixel,
  pixels,
  scaleFromRatio,
  type MillimetresPerPixel,
  type Pixels,
  type Scale,
  type ScaleInference,
  type ScaleMeasurement,
} from '@/domain/units/scale';
import { millimetres, type Millimetres } from '@/domain/units/types';
import { useFloorLayerAutosave, type ScaleEvidence } from '@/hooks/useAutosave';
import { useFloorLayer } from '@/hooks/useFloorLayer';
import { useFloorLayerReadFailure } from '../../qc/shared/floorLayerReadFailure';
import { useProjectConfidenceThreshold } from '@/hooks/useProjectConfidenceThreshold';
import { useSeparateUnitsFlag } from '@/hooks/useSeparateUnitsFlag';
import { useCountUp } from '@/hooks/useCountUp';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { can } from '@/lib/auth/permissions';
import { describeError, toAppError } from '@/lib/errors';
import { readWireError } from '@/lib/errors/wireError';
import { formatLength } from '@/lib/format/measure';
import { formatNumber, MISSING_VALUE } from '@/lib/format/number';
import { isScaleAbsurd, isScaleMissing, provisionalScaleNoticeOf, scaleStateOf } from '@/lib/viewmodel/provisionalScale';
import {
  ACCEPT_MACHINE_CONFIRM,
  ACCEPT_MACHINE_LABEL,
  machineScaleGateOf,
  MEASURE_FIRST_HINT,
  MEASURE_FIRST_LABEL,
  MEASURE_FIRST_NOTICE,
} from './machineScaleGate';
import { ROUTES } from '@/routes/paths';
import { useStore } from '@/store';
import type { ProjectRole } from '@/types/project';

import { levelIn, USER_ACCEPTED } from './ratioMarks';
import {
  allFloorsTitle,
  COPY,
  derivedLine,
  formatDrawingScaleRatio,
  formatScaleDensity,
  lowConfidenceNotice,
  millimetreLabel,
  pixelLabel,
  realLengthHint,
} from './scaleCalibrationCopy';
import type { ScaleCalibrationGateway, ScaleRawDimensionString } from './scaleCalibrationGateway';
import { buildScaleCheck, noteRatioOf, planSizeText, FLAT_SIZE_MISMATCH_PERCENT } from './scaleCheck';
import {
  EMPTY_ROWS,
  imageFrameOf,
  longestWallPixels,
  planSizeAt,
  rowsFromLayerDimensions,
  segmentPixelLength,
  toPixelPoint,
} from './scaleGeometry';
import { buildCrossChecks, buildScaleWarnings } from './scaleWarnings';
import type {
  DimensionStringRow,
  ImageRatioPoint,
  ScaleApplyScope,
  ScaleApplyScopeOption,
  ScaleCalibrationActions,
  ScaleCalibrationMethod,
  ScaleCalibrationState,
  ScaleCalibrationViewModel,
  ScaleComputationViewModel,
  ScaleCrossCheckRow,
  ScaleMethodOption,
  ScaleReferenceStep,
  ScaleWarningNotice,
  UseScaleCalibrationOptions,
  UseScaleCalibrationResult,
} from './types';
import { FULL_PERCENT, miniMapViewportOf, useCalibrationViewport } from './useCalibrationViewport';
import { NO_GRAB_OFFSET, useReferenceDrag, type DragSession } from './useReferenceDrag';
import { useScaleApply, type ApplyOutcome } from './useScaleApply';
import { useScaleAutosave } from './useScaleAutosave';
import {
  EMPTY_CHIPS,
  EMPTY_SNAP_TARGETS,
  useResolvedGateway,
  useScaleCalibrationRecord,
} from './useScaleCalibrationRecord';
import { useScaleShortcuts } from './useScaleShortcuts';
import { isBadMmText, useTypedRatioEntries } from './useTypedRatioEntries';

/* -------------------------------------------------------------------------- */
/* Hằng của riêng màn.                                                          */
/* -------------------------------------------------------------------------- */

/** `< 1024px` — cùng mốc `InputQualityGate`, `FloorUploadScreen`, `ProcessingScreen`. */
const NARROW_VIEWPORT_QUERY = '(width < 1024px)';

const DEFAULT_ROLES: readonly ProjectRole[] = ['engineer'];

/** Hai đầu đoạn kéo cách hai đầu một số máy đọc không quá 2% khung thì coi là trùng (UX-R2 K29). */
const OCR_END_TOLERANCE = 0.02;

/* -------------------------------------------------------------------------- */
/* Tham số vào.                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Tham số thật của hook.
 *
 * `types.ts` đóng băng trước khi `scaleCalibrationGateway.ts` tồn tại, nên cổng
 * dữ liệu được thêm bằng cách MỞ RỘNG ở đây — đúng cách hợp lệ duy nhất mà
 * chính `types.ts` chỉ ra.
 */
export interface UseScaleCalibrationHookOptions extends UseScaleCalibrationOptions {
  /** Cổng dữ liệu. Có mặc định thật bên trong; test và story cắm bản giả vào. */
  readonly gateway?: ScaleCalibrationGateway;
}

function useNarrowViewport(): boolean {
  const [isNarrow, setIsNarrow] = useState(() =>
    typeof window === 'undefined' ? false : window.matchMedia(NARROW_VIEWPORT_QUERY).matches,
  );

  useEffect(() => {
    const media = window.matchMedia(NARROW_VIEWPORT_QUERY);
    setIsNarrow(media.matches);
    const listener = (event: MediaQueryListEvent): void => {
      setIsNarrow(event.matches);
    };
    media.addEventListener('change', listener);
    return () => {
      media.removeEventListener('change', listener);
    };
  }, []);

  return isNarrow;
}

/* -------------------------------------------------------------------------- */
/* Hook.                                                                        */
/* -------------------------------------------------------------------------- */

/** `(options) => UseScaleCalibrationResult` cho `ScaleCalibration.container.tsx`. */
export function useScaleCalibration(
  options: UseScaleCalibrationHookOptions,
): UseScaleCalibrationResult {
  const { floorId, projectId } = options;
  const roles = options.roles ?? DEFAULT_ROLES;
  const gateway = useResolvedGateway(options.gateway);

  const prefersReducedMotion = useReducedMotion();
  const detectedNarrow = useNarrowViewport();

  const query = useScaleCalibrationRecord(gateway, floorId, projectId);
  const record = query.data ?? null;
  const drawing = record?.drawing ?? null;

  /*
   * Đồ thị của tầng qua N16, cùng khoá và cùng khuôn nạp với các màn QC
   * (`useWallLayerReview.ts`): kho rỗng thì nạp vào kho, kho có đồ thị thì kho
   * thắng. `:floorId` của route là mã tầng API, đồ thị khoá theo mã `Level`. Trên
   * BE hai mã trùng; bộ mẫu API thì không (`L2` không phải `LevelId` hợp lệ), nên
   * `levelId` lấy từ chính tầng N16 trả (B-V5-01). Lượt đọc hỏng không chặn
   * khung vẽ; "Áp dụng tỷ lệ" khi ấy nói lý do tại chỗ.
   */
  const floorLayer = useFloorLayer({ projectId, floorId, read: gateway.readLayer });
  /* Gạch "độ tin cậy thấp" theo ngưỡng của dự án, không hằng 0,70 (BUG-354, như FIX-1603). */
  const confidenceThreshold = useProjectConfidenceThreshold(projectId, gateway.readConfidenceThreshold);
  /* Dự án "các tầng là căn hộ riêng" (K34): mỗi tầng một bản vẽ riêng, không áp một tỷ lệ cho mọi tầng. */
  const separateUnits = useSeparateUnitsFlag(projectId);
  const levelId: string = floorLayer.data?.level.id ?? floorId;
  /** `'unresolved'`: tỷ lệ trong `Level` là tỷ lệ tạm của pipeline, chưa ai chốt. */
  /** K4: tỷ lệ người là số máy được chấp nhận (`userAccepted`) — độ tin vẫn là của máy. */
  const isAcceptedMachine = floorLayer.scaleReasons?.includes(USER_ACCEPTED) === true;
  const isProvisional =
    floorLayer.scaleStatus === 'unresolved' ||
    // Chấp nhận số ước lượng / chưa xác định không biến nó thành "đã xác nhận": màn vẫn coi là tỷ lệ tạm.
    (isAcceptedMachine && (floorLayer.scaleState === 'estimated' || floorLayer.scaleState === 'unresolved'));
  /** Tỷ lệ trong `Level` là số máy (pipeline, hoặc số máy người đã chấp nhận). */
  const isMachineRatio = floorLayer.scaleSource === 'pipeline' || isAcceptedMachine;
  const floorAutosave = useFloorLayerAutosave({
    projectId,
    floorId: levelId,
    ...(gateway.apiClient !== undefined ? { apiClient: gateway.apiClient } : {}),
  });
  const frame = useMemo(() => imageFrameOf(drawing), [drawing]);

  /* ---------------------------------------------------------------------- */
  /* Trạng thái của riêng giao diện.                                         */
  /* ---------------------------------------------------------------------- */

  const [method, setMethod] = useState<ScaleCalibrationMethod>('dimensionString');
  /** Mốc người dùng tự chọn; `null` = chưa chọn, màn dùng mốc máy chọn sẵn (UX-R2 K05). */
  const [pickedRowId, setSelectedRowId] = useState<string | null>(null);
  /** Tầng mà người dùng đã bấm "Dùng tỷ lệ này" (UX-R2); gắn theo tầng để đổi tầng không mang lựa chọn sang. */
  const [suggestionFloorId, setSuggestionFloorId] = useState<string | null>(null);
  const isSuggestionChosen = suggestionFloorId === floorId;
  const [highlightedRowId, setHighlightedRowId] = useState<string | null>(null);
  const [drag, setDrag] = useState<DragSession | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;
  const [realLengthText, setRealLengthText] = useState('');
  /**
   * K4: số mm trong ô là số MÁY đọc (đặt sẵn khi bấm một chip kích thước OCR), người dùng chưa sửa.
   * Kéo một đoạn với số đặt sẵn này thì người dùng không hề đưa vào kích thước thật nào — đó vẫn là
   * chấp nhận số máy, không phải hiệu chỉnh.
   */
  const [isRealLengthFromChip, setIsRealLengthFromChip] = useState(false);
  const [applyScope, setApplyScope] = useState<ScaleApplyScope>('thisFloor');
  const [isCollapsedByUser, setIsCollapsedByUser] = useState(false);
  /** Kết quả lượt áp gần nhất: `success` chỉ khi MỌI `saveScale` của lượt ấy thành công (A5). */
  const [applyOutcome, setApplyOutcome] = useState<ApplyOutcome>(null);
  /** Câu của lượt áp/hoàn tác gần nhất — `applyBlockedNotice` của panel. */
  const [applyNotice, setApplyNotice] = useState<string | null>(null);

  const {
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
  } = useCalibrationViewport(frame);

  /* ---------------------------------------------------------------------- */
  /* Tỷ lệ đã áp — nguồn sự thật là store, không phải một bản sao ở đây.      */
  /* ---------------------------------------------------------------------- */

  const levelRatio = useStore((state) => levelIn(state.spatial, levelId)?.scaleMillimetresPerPixel ?? null);
  /** Tầng tỷ lệ tạm coi như chưa hiệu chỉnh (`spatialLayer.ts`); tỷ lệ tạm chỉ còn nuôi `workingRatio`. */
  const storedRatio = isProvisional ? null : levelRatio;
  const provisionalRatio = isProvisional ? levelRatio : null;

  const appliedScale = useMemo<Scale | null>(
    () => (storedRatio === null ? null : scaleFromRatio(storedRatio)),
    [storedRatio],
  );

  /* ---------------------------------------------------------------------- */
  /* Ước tính của AI.                                                        */
  /* ---------------------------------------------------------------------- */

  /*
   * K18/K34: máy chủ chưa có lượt đọc chuỗi kích thước riêng (`readDimensionStrings` chưa hỗ trợ),
   * nhưng N16 đã mang các kích thước máy đọc — cùng nguồn màn Kích thước (#M-…). Đổi đường kích
   * thước (mm, theo tỷ lệ tầng đã dựng) về pixel ảnh để dùng làm mốc, thay vì báo "không đọc được số".
   * Đường và tỷ lệ lấy cùng một tài liệu N16 nên luôn khớp nhau, kể cả sau khi áp tỷ lệ mới.
   */
  const layerDocument = floorLayer.data;
  const layerRows = useMemo<readonly ScaleRawDimensionString[]>(
    () => (layerDocument === undefined || frame === null ? EMPTY_ROWS : rowsFromLayerDimensions(layerDocument, frame)),
    [frame, layerDocument],
  );
  const recordRows = record?.dimensionStrings ?? EMPTY_ROWS;
  const rawRows = recordRows.length > 0 ? recordRows : layerRows;

  const aiInference = useMemo<ScaleInference | null>(() => {
    if (rawRows.length === 0) {
      return null;
    }

    const measurements: readonly ScaleMeasurement[] = rawRows.map((row) => ({
      id: row.id,
      pixelLength: row.pixelLength,
      realLength: row.realLength,
    }));

    return inferScale(measurements);
  }, [rawRows]);

  const aiSuggestion = aiInference?.suggestedMillimetresPerPixel ?? null;

  /* ---------------------------------------------------------------------- */
  /* Hai vế của phép tính.                                                   */
  /* ---------------------------------------------------------------------- */

  /*
   * UX-R2 K05: tầng chưa xác nhận tỷ lệ thì chọn sẵn mốc tốt nhất (đọc chắc nhất, rồi dài nhất), để
   * người dùng chốt bằng một cú bấm. Tầng đã xác nhận thì không đề nghị gì khi người dùng chưa chạm.
   */
  const bestRowId = useMemo(() => {
    if (storedRatio !== null) {
      return null;
    }

    const best = rawRows
      .filter((row) => row.confidence >= confidenceThreshold)
      .reduce<ScaleRawDimensionString | null>(
        (top, row) =>
          top === null ||
          row.confidence > top.confidence ||
          (row.confidence === top.confidence && row.pixelLength > top.pixelLength)
            ? row
            : top,
        null,
      );

    return best?.id ?? null;
  }, [confidenceThreshold, rawRows, storedRatio]);
  const selectedRowId = pickedRowId ?? bestRowId;
  const selectedRow = rawRows.find((row) => row.id === selectedRowId) ?? null;

  const draftPixelLength = useMemo<Pixels | null>(
    () => (drag === null ? null : segmentPixelLength(drag.start, drag.end)),
    [drag],
  );

  const typedLength = useMemo<Millimetres | null>(() => {
    const parsed = parseLength(realLengthText, { defaultUnit: 'mm' });
    return parsed.ok ? parsed.value : null;
  }, [realLengthText]);

  /** Hai vế đang xét: hàng đã chọn thắng (câu trả lời dứt khoát); đoạn vẽ tay chỉ có nghĩa khi đã có chiều dài. */
  /* Không có chuỗi kích thước thì chỉ còn đoạn tham chiếu — cùng luật `effectiveMethod` của panel (G52 14-C-016). */
  const computedMethod: ScaleCalibrationMethod = rawRows.length === 0 ? 'referenceLine' : method;
  const numerator: Millimetres | null =
    computedMethod === 'dimensionString' ? (selectedRow?.realLength ?? null) : typedLength;
  const denominator: Pixels | null =
    computedMethod === 'dimensionString' ? (selectedRow?.pixelLength ?? null) : draftPixelLength;

  /** Tỷ lệ đang đề nghị — do M-02 tính, không do màn chia. */
  const proposedScale = useMemo<Scale | null>(() => {
    if (numerator === null || denominator === null || numerator <= 0 || denominator <= 0) {
      return null;
    }

    return createScale({ pixelLength: denominator, realLength: numerator });
  }, [denominator, numerator]);

  /* UX-R2: tỷ lệ máy ước từ độ dày tường (N16 `suggestedScaleMmPerPx`), chỉ đề nghị khi chưa xác nhận. */
  const suggestedRatio = useMemo<MillimetresPerPixel | null>(() => {
    const value = floorLayer.data?.suggestedScaleMmPerPx;

    return value === undefined || storedRatio !== null ? null : millimetresPerPixel(value);
  }, [floorLayer.data?.suggestedScaleMmPerPx, storedRatio]);
  /*
   * UX41 U01: máy chủ đặt tạm tỷ lệ của pipeline (độ dày tường hoặc ghi chú tỷ lệ) vào `Level` dù
   * không đọc được số kích thước nào. Không có mốc nào khác thì chọn sẵn tỷ lệ ấy: một nút Xác nhận.
   * Tỷ lệ mặc định của dự án (`project_default`) là số sai, không chọn sẵn.
   */
  const pipelineRatio =
    suggestedRatio ?? (provisionalRatio !== null && isMachineRatio ? provisionalRatio : null);
  const {
    sourceDpi,
    ratioText,
    ratioDenominator,
    ratioEntryRatio,
    areaText,
    areaM2,
    builtAreaM2,
    areaEntryRatio,
    areaPlanSize,
    sizeState,
    sizeEntryResult,
    typedRatio,
    onChangeDrawingRatio,
    onChangeFlatArea,
    onChangeFlatSize,
    clearRatioAndAreaEntries,
  } = useTypedRatioEntries({ floorId, layerDocument, setSuggestionFloorId, setApplyOutcome });
  const isAutoSuggestion =
    isMachineRatio &&
    pipelineRatio !== null &&
    !isSuggestionChosen &&
    // UX-02: có số đọc được nhưng không số nào đủ chắc để chọn sẵn thì vẫn đề xuất tỷ lệ máy, không khoá nút.
    selectedRow === null &&
    drag === null &&
    proposedScale === null &&
    typedRatio === null;
  const isSuggestionActive = pipelineRatio !== null && (isSuggestionChosen || isAutoSuggestion);
  const proposedRatio =
    typedRatio ?? (isSuggestionActive ? pipelineRatio : (proposedScale?.millimetresPerPixel ?? null));
  /**
   * K4: `measured` chỉ khi người dùng đưa một kích thước thật — gõ 1:N / diện tích / rộng × dài, hoặc kéo
   * đoạn + gõ mm. Chọn một hàng kích thước máy đọc, thẻ gợi ý, số máy đặt sẵn = `machineAccepted`.
   */
  const proposalEvidence: ScaleEvidence =
    typedRatio !== null ||
    (computedMethod === 'referenceLine' &&
      proposedScale !== null &&
      !isSuggestionActive &&
      /* Số mm là số máy đọc đặt sẵn từ chip kích thước: kéo đoạn trùng chính chữ số đó không phải
         là đưa vào một kích thước thật, nên không được nâng lên "người dùng hiệu chỉnh". */
      !isRealLengthFromChip)
      ? 'measured'
      : 'machineAccepted';
  /** Đang đề nghị một số máy — chỉ áp cho tầng này (K4). Chưa có đề nghị thì chưa ẩn gì. */
  const isMachineNumber = proposedRatio !== null && proposalEvidence === 'machineAccepted';

  /** Tỷ lệ dùng để bắt điểm và để suy ra ba dòng kiểm chứng, theo thứ tự tin cậy. */
  const workingRatio: MillimetresPerPixel | null = proposedRatio ?? storedRatio ?? provisionalRatio ?? aiSuggestion;

  /* ---------------------------------------------------------------------- */
  /* Tự lưu (D-07 / A7) — 800 ms là mặc định của chính `useAutosave`.         */
  /* ---------------------------------------------------------------------- */

  const saveLabel = useScaleAutosave({
    projectId,
    saveScale: floorAutosave.saveScale,
    setApplyOutcome,
    setApplyNotice,
  });

  /* ---------------------------------------------------------------------- */
  /* Đoạn tham chiếu, bắt điểm (M-03).                                       */
  /* ---------------------------------------------------------------------- */

  /** Kéo / đặt một đoạn là chọn nguồn tỷ lệ này: bỏ thẻ gợi ý, ô 1:N và ô diện tích. */
  const clearOtherSources = useCallback(() => {
    setSuggestionFloorId(null);
    clearRatioAndAreaEntries();
  }, [clearRatioAndAreaEntries]);

  const {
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
  } = useReferenceDrag({
    floorId,
    frame,
    drag,
    setDrag,
    dragRef,
    snapTargets: record?.snapTargets ?? EMPTY_SNAP_TARGETS,
    canvasSize,
    zoom: viewport.zoom,
    workingRatio,
    setMethod,
    setApplyOutcome,
    clearOtherSources,
  });

  /* ---------------------------------------------------------------------- */
  /* Hành động.                                                              */
  /* ---------------------------------------------------------------------- */

  const onNavigateRef = useRef(options.onNavigate);
  onNavigateRef.current = options.onNavigate;

  const navigate = useCallback((path: string) => {
    onNavigateRef.current?.(path);
  }, []);

  const frameRef = useRef(frame);
  frameRef.current = frame;

  const onChangeMethod = useCallback((next: ScaleCalibrationMethod) => {
    setMethod(next);
  }, []);

  const onHoverDimensionRow = useCallback((rowId: string | null) => {
    setHighlightedRowId(rowId);
  }, []);

  const rowsRef = useRef(rawRows);
  rowsRef.current = rawRows;

  /**
   * Chọn một chuỗi kích thước: tính ngay, rồi bay khung nhìn tới hộp bao của nó
   * trong 340 ms (R-07). `flyToBounds` tự đọc mức "giảm chuyển động" của hệ
   * điều hành, nên khung nhìn nhảy thẳng tới đích khi người dùng đã tắt hiệu ứng.
   */
  const flyToRow = useCallback(
    (rowId: string) => {
      const row = rowsRef.current.find((entry) => entry.id === rowId);
      const currentFrame = frameRef.current;
      const size = canvasSizeRef.current;

      if (row === undefined || currentFrame === null || size.width <= 0 || size.height <= 0) {
        return;
      }

      const min = toPixelPoint(currentFrame, row.boundingBox.min);
      const max = toPixelPoint(currentFrame, row.boundingBox.max);

      flyToBounds(
        { minX: min.x, minY: min.y, maxX: max.x, maxY: max.y },
        size.width,
        size.height,
      );
    },
    [canvasSizeRef, flyToBounds],
  );

  const onSelectDimensionRow = useCallback(
    (rowId: string) => {
      setSelectedRowId(rowId);
      setSuggestionFloorId(null);
      clearRatioAndAreaEntries();
      setMethod('dimensionString');
      flyToRow(rowId);
    },
    [clearRatioAndAreaEntries, flyToRow],
  );

  /** UX-R4 U06: số trên bản vẽ nhỏ — một cú bấm phóng tới số đang chọn (hoặc số đầu), không đổi lựa chọn. */
  const selectedRowIdRef = useRef(selectedRowId);
  selectedRowIdRef.current = selectedRowId;
  const layerDocumentRef = useRef(layerDocument);
  layerDocumentRef.current = layerDocument;
  const onZoomToNumbers = useCallback(() => {
    const rowId = selectedRowIdRef.current ?? rowsRef.current[0]?.id;

    if (rowId !== undefined) {
      flyToRow(rowId);
      return;
    }

    // UX-02: không có số nào — đặt sẵn đoạn đo dọc tường dài nhất và phóng tới đó để đọc số in cạnh nó.
    const wall = longestWallPixels(layerDocumentRef.current);
    const size = canvasSizeRef.current;

    if (wall === null || frameRef.current === null || size.width <= 0 || size.height <= 0) {
      return;
    }

    setMethod('referenceLine');
    setSuggestionFloorId(null);
    clearRatioAndAreaEntries();
    setApplyOutcome(null);
    setNudgeTarget('end');
    if (dragRef.current === null) {
      setDrag({
        start: wall.start,
        end: wall.end,
        isDragging: false,
        isAxisLocked: false,
        snappedKind: null,
        snappedEndpoint: null,
        movingEndpoint: 'end',
        grabOffset: NO_GRAB_OFFSET,
      });
    }
    // Lề quanh đoạn: số kích thước thường nằm ngoài tường một khoảng.
    const pad = Math.max(Math.abs(wall.end.x - wall.start.x), Math.abs(wall.end.y - wall.start.y)) * 0.15;
    flyToBounds(
      {
        minX: pixels(Math.min(wall.start.x, wall.end.x) - pad),
        minY: pixels(Math.min(wall.start.y, wall.end.y) - pad),
        maxX: pixels(Math.max(wall.start.x, wall.end.x) + pad),
        maxY: pixels(Math.max(wall.start.y, wall.end.y) + pad),
      },
      size.width,
      size.height,
    );
  }, [canvasSizeRef, clearRatioAndAreaEntries, flyToBounds, flyToRow, setNudgeTarget]);

  /** D1: chip đang chọn, gắn theo tầng. */
  const [pickedChip, setPickedChip] = useState<{ readonly floorId: string; readonly id: string } | null>(null);
  const dimensionChips = record?.dimensionChips ?? EMPTY_CHIPS;
  const chip =
    pickedChip?.floorId === floorId ? (dimensionChips.find((entry) => entry.id === pickedChip.id) ?? null) : null;

  const onPickDimensionChip = useCallback(
    (chipId: string) => {
      const target = dimensionChips.find((entry) => entry.id === chipId);
      const currentFrame = frameRef.current;
      const size = canvasSizeRef.current;

      if (target === undefined) {
        return;
      }

      setPickedChip({ floorId, id: chipId });
      setMethod('referenceLine');
      setRealLengthText(String(target.valueMm));
      setIsRealLengthFromChip(true);

      if (currentFrame !== null && size.width > 0 && size.height > 0) {
        const min = toPixelPoint(currentFrame, target.box.min);
        const max = toPixelPoint(currentFrame, target.box.max);

        flyToBounds({ minX: min.x, minY: min.y, maxX: max.x, maxY: max.y }, size.width, size.height);
      }
    },
    [canvasSizeRef, dimensionChips, floorId, flyToBounds],
  );

  const onChangeRealLength = useCallback((text: string) => {
    setRealLengthText(text);
    // Người dùng tự gõ thì số không còn là số máy đặt sẵn nữa.
    setIsRealLengthFromChip(false);
  }, []);

  const onRemeasure = useCallback(() => {
    setDrag(null);
    setRealLengthText('');
    setIsRealLengthFromChip(false);
    setNudgeTarget('end');
  }, [setNudgeTarget]);

  /** UX-R2: dùng tỷ lệ máy ước từ độ dày tường làm đề nghị; người dùng vẫn phải bấm Xác nhận tỷ lệ. */
  const onUseSuggestedScale = useCallback(() => {
    setSuggestionFloorId(floorId);
    clearRatioAndAreaEntries();
    setDrag(null);
  }, [clearRatioAndAreaEntries, floorId]);

  const onChangeApplyScope = useCallback((scope: ScaleApplyScope) => {
    setApplyScope(scope);
  }, []);

  const onToggleCollapsed = useCallback(() => {
    setIsCollapsedByUser((collapsed) => !collapsed);
  }, []);

  const onGoToPreprocessing = useCallback(() => {
    navigate(ROUTES.project.quality(projectId));
  }, [navigate, projectId]);

  const onRetry = useCallback(() => {
    void query.refetch();
  }, [query]);

  const onGoToUpload = useCallback(() => {
    navigate(ROUTES.project.upload(projectId));
  }, [navigate, projectId]);

  const onGoToViewer3d = useCallback(() => {
    navigate(ROUTES.project.viewer(projectId));
  }, [navigate, projectId]);

  // K4: số máy chỉ áp cho tầng này — số ước của tầng A không được thành tỷ lệ của mọi tầng.
  const effectiveApplyScope: ScaleApplyScope =
    separateUnits || isMachineNumber ? 'thisFloor' : applyScope;

  /* ---------------------------------------------------------------------- */
  /* Cảnh báo — cả hai CHỈ cảnh báo, không hạ `canApply`.                    */
  /* ---------------------------------------------------------------------- */

  const warnings = useMemo<readonly ScaleWarningNotice[]>(
    () =>
      buildScaleWarnings({
        proposedRatio,
        storedRatio,
        referenceWallWidthPx: record?.referenceWallWidthPx ?? null,
        aiSuggestion,
        layerDocument,
        builtAreaM2,
      }),
    [aiSuggestion, builtAreaM2, layerDocument, proposedRatio, record?.referenceWallWidthPx, storedRatio],
  );

  /* ---------------------------------------------------------------------- */
  /* Áp tỷ lệ — PUT trước, `commit` sau (A5).                                */
  /* ---------------------------------------------------------------------- */

  const {
    saveBlock,
    isApplying,
    allFloors,
    isAcceptMachineOpen,
    onApply,
    onRequestAcceptMachine,
    onCancelAcceptMachine,
    onConfirmAcceptMachine,
    onConfirmAllFloors,
    onCancelAllFloors,
    onUndoWhileApplying,
  } = useScaleApply({
    projectId,
    floorId,
    levelId,
    gateway,
    floorAutosave,
    proposedRatio,
    proposalEvidence,
    applyScope: effectiveApplyScope,
    hasPlanSizeWarning: warnings.some((notice) => notice.warning.kind === 'implausiblePlanSize'),
    frame,
    dragRef,
    setApplyOutcome,
    setApplyNotice,
    navigate,
  });

  const canEdit = can('edit', 'layer', { roles });
  const shortcutHints = useScaleShortcuts({
    onCancelDrag,
    onUndoWhileApplying,
    isApplying,
    onRemeasure,
    onFitView,
    onConfirmRealLength,
    nudge,
    onPlaceSegment,
    canPlaceSegment: canEdit && drag === null,
  });

  /* ---------------------------------------------------------------------- */
  /* Hàng chuỗi kích thước.                                                  */
  /* ---------------------------------------------------------------------- */

  const rows = useMemo<readonly DimensionStringRow[]>(
    () =>
      rawRows.map((row) => {
        const isLowConfidence = row.confidence < confidenceThreshold;

        return {
          id: row.id,
          pixelLength: row.pixelLength,
          realLength: row.realLength,
          confidence: row.confidence,
          isLowConfidence,
          boundingBox: row.boundingBox,
          valueLabel: formatNumber(row.realLength),
          pixelLengthLabel: pixelLabel(row.pixelLength),
          // A5: đây là đầu ra của AI, nên không bao giờ mang màu "đã xác minh".
          statusCode: isLowConfidence ? 'attention' : 'neutral',
        };
      }),
    [confidenceThreshold, rawRows],
  );

  const lowConfidenceCount = rows.filter((row) => row.isLowConfidence).length;

  /* ---------------------------------------------------------------------- */
  /* Ba dòng kiểm chứng — luôn đủ ba.                                        */
  /* ---------------------------------------------------------------------- */

  const crossChecks = useMemo<readonly ScaleCrossCheckRow[]>(
    () =>
      buildCrossChecks(workingRatio, {
        referenceWallWidthPx: record?.referenceWallWidthPx ?? null,
        typicalDoorWidthPx: record?.typicalDoorWidthPx ?? null,
        largestRoomBoxPx: record?.largestRoomBoxPx ?? null,
      }),
    [record?.largestRoomBoxPx, record?.referenceWallWidthPx, record?.typicalDoorWidthPx, workingRatio],
  );

  /* ---------------------------------------------------------------------- */
  /* Bảy trạng thái.                                                         */
  /* ---------------------------------------------------------------------- */

  const isCompact = detectedNarrow;
  const isPanelCollapsed = options.forceCollapsed ?? isCollapsedByUser;
  // Tỷ lệ ước từ độ dày tường không có phép chia nào để bày ra.
  const isComputationComplete = numerator !== null && denominator !== null && !isSuggestionActive;
  // Mốc máy chọn sẵn chưa phải việc người dùng làm (UX-R2 K05).
  const hasStartedWork = drag !== null || pickedRowId !== null || isSuggestionActive || typedRatio !== null;

  const state = useMemo<ScaleCalibrationState>(() => {
    if (query.isPending) {
      return 'loading';
    }

    if (query.isError) {
      return 'error';
    }

    // Vai xem không sửa được tỷ lệ dù ảnh méo: câu "không có quyền" đứng trước lời nhắc méo (G44, R-06).
    if (!canEdit) {
      return 'forbidden';
    }

    // Không tìm thấy khung chỉ là cảnh báo của BE (FRAME_NOT_FOUND, mức attention): người dùng vẫn
    // đo và áp được. Áp xong thì lời nhắc "có thể méo" nhường chỗ cho câu thành công (BUG-567).
    if (drawing?.isWarped === true && applyOutcome !== 'success') {
      return 'error';
    }

    if (!canEdit) {
      return 'forbidden';
    }

    if (isPanelCollapsed) {
      return 'collapsed';
    }

    if (applyOutcome === 'success') {
      return 'success';
    }

    if (hasStartedWork || lowConfidenceCount > 0 || applyOutcome === 'failed') {
      return 'partial';
    }

    if (rows.length === 0) {
      return 'empty';
    }

    return 'partial';
  }, [
    canEdit,
    applyOutcome,
    drawing?.isWarped,
    hasStartedWork,
    isPanelCollapsed,
    lowConfidenceCount,
    query.isError,
    query.isPending,
    rows.length,
  ]);

  /* 404 dự án/tầng (người ngoài dự án, tầng đã xoá): cả màn là một lối ra, không "Mã lỗi: NOT_FOUND" (G45). */
  const floorLayerFailure = useFloorLayerReadFailure(floorLayer, projectId, navigate);
  const readFailure = readWireError(floorLayer.error)?.status === 404 ? floorLayerFailure : null;

  const errorDescription = useMemo(() => {
    if (state !== 'error') {
      return null;
    }

    if (query.isError) {
      const wire = readWireError(query.error);

      // Tầng chưa có bản vẽ: BE trả 404 `upload` (cùng khuôn `useInputQualityGate`). Nói đúng
      // nguyên nhân và không kèm mã máy — "Không tìm thấy… NOT_FOUND" đổ lỗi sai chỗ (BUG-337).
      if (wire?.status === 404 && wire.resource === 'upload') {
        return { title: COPY.noDrawingTitle, description: COPY.noDrawingNotice, code: null, isNoDrawing: true };
      }

      const appError = toAppError(query.error);
      return { ...describeError(appError), code: appError.code };
    }

    // Nắn ảnh hỏng không phải lỗi mạng và không có mã máy nào: "Mã lỗi: UNKNOWN" chỉ là
    // nhiễu (BUG-341). Tiêu đề do view đặt (`errorTitle` vắng ở nhánh này).
    return { title: undefined, description: COPY.warpingNotice, code: null };
  }, [query.error, query.isError, state]);
  const isNoDrawing = errorDescription !== null && 'isNoDrawing' in errorDescription;

  const errorCode = errorDescription?.code ?? null;

  /* ---------------------------------------------------------------------- */
  /* Chạy số 260 ms cho nhãn tỷ lệ sau khi áp (C2).                          */
  /* ---------------------------------------------------------------------- */

  // G4b-13: "Tỷ lệ hiện tại" and the status bar show only the SAVED ratio; the proposal stays in step 3 until applied.
  const displayRatio = storedRatio;
  const countedScale = useCountUp(displayRatio ?? 0, { reducedMotion: prefersReducedMotion });
  const currentScaleLabel =
    displayRatio === null
      ? COPY.currentScaleUnknown
      : formatScaleDensity(countedScale.done ? displayRatio : countedScale.value);

  /* ---------------------------------------------------------------------- */
  /* Viewmodel.                                                              */
  /* ---------------------------------------------------------------------- */

  const shortEdgePx =
    frame === null ? null : Math.min(frame.widthPx, frame.heightPx);

  const scaleRatioLabel =
    displayRatio === null || shortEdgePx === null
      ? MISSING_VALUE
      : formatDrawingScaleRatio(displayRatio, shortEdgePx);

  const scaleDensityLabel =
    displayRatio === null ? MISSING_VALUE : formatScaleDensity(displayRatio);

  const computation = useMemo<ScaleComputationViewModel>(
    () => ({
      numeratorLabel: millimetreLabel(numerator),
      denominatorLabel: pixelLabel(denominator),
      resultLabel: proposedRatio === null ? MISSING_VALUE : formatScaleDensity(proposedRatio),
      isComplete: isComputationComplete,
    }),
    [denominator, isComputationComplete, numerator, proposedRatio],
  );

  const methodOptions = useMemo<readonly ScaleMethodOption[]>(
    () => [
      {
        value: 'dimensionString',
        label: COPY.methodDimensionString,
        isDisabled: rows.length === 0,
      },
      { value: 'referenceLine', label: COPY.methodReferenceLine, isDisabled: false },
    ],
    [rows.length],
  );

  const applyScopeOptions = useMemo<readonly ScaleApplyScopeOption[]>(
    () => [
      ...(separateUnits || isMachineNumber
        ? []
        : [{ value: 'allFloors', label: COPY.scopeAllFloors } as const]),
      { value: 'thisFloor', label: COPY.scopeThisFloor },
    ],
    [isMachineNumber, separateUnits],
  );

  const activeStep: ScaleReferenceStep =
    draftForView === null ? 'draw' : isComputationComplete ? 'result' : 'enterLength';

  /*
   * UX-R2 K29: chỉ gợi ý một số cụ thể khi đoạn vừa kéo trùng hai đầu một số máy đã đọc.
   * ponytail: so hai đầu với hai góc hộp bao (kích thước luôn ngang/dọc), sai số 2% khung.
   */
  const nearestOcrValue = useMemo(() => {
    if (draftForView === null) {
      return null;
    }

    const near = (a: ImageRatioPoint, b: ImageRatioPoint): boolean =>
      Math.abs(a.x - b.x) <= OCR_END_TOLERANCE && Math.abs(a.y - b.y) <= OCR_END_TOLERANCE;
    const { start, end } = draftForView;
    const match = rawRows.find(
      ({ boundingBox: { min, max } }) =>
        (near(start, min) && near(end, max)) || (near(start, max) && near(end, min)),
    );

    return match?.realLength ?? null;
  }, [draftForView, rawRows]);

  const isEmptyState = state === 'empty';
  // K12: máy không đo được tỷ lệ (`project_default`) thì câu đỏ — đúng màn người dùng phải đặt tỷ lệ.
  // R9: có `scaleState` thì câu nói trạng thái + lý do; đọc từ bản vẽ thì không nhắc.
  const provisionalNotice = provisionalScaleNoticeOf(
    floorLayer.scaleStatus,
    floorLayer.scaleSource,
    floorLayer.scaleState,
    floorLayer.scaleReasons,
  );
  const effectiveMethod: ScaleCalibrationMethod = rows.length === 0 ? 'referenceLine' : method;

  const model = useMemo<ScaleCalibrationViewModel>(() => {
    const oneDecimal = (ratio: number): string => formatNumber(ratio, { maxFractionDigits: 1 });
    const sizeSuffix = (ratio: number): string => {
      const size = planSizeAt(layerDocument, ratio);
      return size === null ? '' : ` (căn ${planSizeText(size)})`;
    };
    /* UX-02: tỷ lệ máy đặt từ ghi chú "TL 1:N" của PDF (khớp đúng 1:N ở DPI nguồn). */
    const noteRatio = noteRatioOf(pipelineRatio, sourceDpi);
    /* UX-02: máy chọn sẵn mốc từ chuỗi kích thước, người dùng chưa chạm gì. */
    const isRowProposal = !hasStartedWork && applyOutcome === null && selectedRow !== null;
    const isMachineProposal = proposedRatio !== null && (isAutoSuggestion || isRowProposal);
    // R9 (phản biện X F5): số máy chỉ ước / chưa xác định không áp bằng nút chính.
    const machineGate = machineScaleGateOf(isMachineProposal, floorLayer.scaleState, floorLayer.scaleReasons);
    const isAbsurd = proposedRatio !== null && isScaleAbsurd(planSizeAt(layerDocument, proposedRatio)); // QA-14
    const canApply = proposedRatio !== null && machineGate === null && !isAbsurd;

    return {
      state,
      canvas: {
        imageUrl: state === 'loading' ? null : (drawing?.imageUrl ?? null),
        altText:
          drawing === null ? COPY.canvasAltEmpty : `${COPY.canvasAltPrefix}${drawing.floorName}`,
        viewport,
        dimensionRows: rows,
        highlightedRowId,
        selectedRowId,
        focusBox: chip?.box ?? rows.find((row) => row.id === selectedRowId)?.boundingBox ?? null,
        referenceLine: draftForView,
        liveLengthLabel:
          draftForView === null || !draftForView.isDragging
            ? null
            : pixelLabel(draftForView.pixelLength),
        // Theo vai, không theo trạng thái: tầng lỗi/chưa bản vẽ đứng trước `forbidden` (BUG-601).
        isInteractive: canEdit,
        isImageLoading: state === 'loading',
        zoomPercent: Math.round(viewport.zoom * FULL_PERCENT),
        miniMapViewport: miniMapViewportOf(viewport, canvasSize),
      },
      panel: {
        currentScaleLabel,
        derivedLine:
          displayRatio === null
            ? provisionalRatio === null
              ? COPY.derivedLineUnknown
              : COPY.derivedLineProvisional(formatScaleDensity(provisionalRatio))
            : derivedLine(
                formatLength(millimetres(displayRatio), { unit: 'mm' }),
                scaleRatioLabel,
              ),
        method: effectiveMethod,
        methodOptions,
        // Banner trống đã nói "không đọc được kích thước": không nhắc lại ở khối phương pháp.
        methodNotice: null,
        dimension: {
          rows,
          selectedRowId,
          emptyNotice: rows.length === 0 ? COPY.dimensionEmpty : null,
          lowConfidenceNotice:
            lowConfidenceCount === 0 ? null : lowConfidenceNotice(formatNumber(lowConfidenceCount)),
          // UX-R2 K05: đã có mốc đang dùng thì "phải đặt bằng tay" là câu sai.
          // UX-50: vừa xác nhận xong thì câu "phải đặt bằng tay" mâu thuẫn với dòng "Lệch 0 mm".
          manualCalibrationReason:
            selectedRow === null &&
            state !== 'success' &&
            applyOutcome !== 'success' &&
            aiInference !== null &&
            aiInference.status === 'needsManualCalibration'
              ? aiInference.reason
              : null,
        },
        reference: {
          draft: draftForView,
          activeStep,
          livePixelLengthLabel:
            draftForView === null ? null : pixelLabel(draftForView.pixelLength),
          realLengthText,
          realLengthPlaceholder: COPY.realLengthPlaceholder,
          realLengthError:
            realLengthText.trim() !== '' && (typedLength === null || typedLength <= 0)
              ? COPY.realLengthInvalid
              : isAbsurd ? COPY.scaleAbsurd : null,
          realLengthHint:
            nearestOcrValue === null ? null : realLengthHint(formatNumber(nearestOcrValue)),
          resultLabel: proposedRatio === null ? null : formatScaleDensity(proposedRatio),
          // Cùng một cảnh báo với khối dưới, đặt cạnh ô nhập: nó hiện NGAY KHI
          // GÕ vì `realLengthText` là thứ nuôi `proposedRatio`, không đợi rời ô.
          inlineWarning: warnings[0] ?? null,
          chips: dimensionChips.map((entry) => ({ id: entry.id, label: entry.text, isSelected: entry.id === chip?.id })),
          chipNotice:
            dimensionChips.length === 0 ? COPY.chipsNone : chip === null ? null : COPY.chipDragHint(chip.text),
          liveMeasureLine:
            draftForView === null || draftForView.pixelLength <= 0 || proposedRatio === null
              ? null
              : COPY.liveMeasure(pixelLabel(draftForView.pixelLength), formatScaleDensity(proposedRatio)),
          canRemeasure: draftForView !== null,
          canPlaceSegment: draftForView === null && frame !== null,
          tooShortNotice:
            draftForView !== null && !draftForView.isDragging && draftForView.pixelLength <= 0
              ? COPY.referenceTooShort
              : null,
        },
        computation,
        crossChecks,
        warnings,
        applyScope: effectiveApplyScope,
        applyScopeOptions,
        canApply,
        ...(canApply ? {} : { applyMissingHint: isAbsurd ? COPY.scaleAbsurd : machineGate === null ? COPY.applyMissingHint : MEASURE_FIRST_HINT }),
        ...(isMachineProposal && machineGate === null ? { applyLabel: COPY.machineApplyLabel } : {}),
        ...(machineGate === null
          ? {}
          : {
              measureFirst: {
                label: MEASURE_FIRST_LABEL,
                ...(machineGate.allowAcceptMachine ? { acceptLabel: ACCEPT_MACHINE_LABEL } : {}),
              },
            }),
        ...(applyNotice !== null ? { applyBlockedNotice: applyNotice } : {}),
        canOpenViewer3d: applyOutcome === 'success',
        isApplying,
        areActionsHidden: !canEdit,
        recalculationCaption: COPY.recalculationCaption,
        statusCode: state === 'success' ? 'verified' : 'neutral',
        /* Tầng chưa có bản vẽ: không có gì để kéo hay đo — quy trình mờ đi, bảng phím ẩn (BUG-411). */
        isMethodLocked: isNoDrawing,
        isCurrentScaleKnown: displayRatio !== null,
        scaleCheck: buildScaleCheck({
          mmPerPx: proposedRatio ?? storedRatio ?? provisionalRatio,
          // UX41 U38: đề nghị vừa lưu xong chính là tỷ lệ của tầng — nói "Đã xác nhận", không "Chưa xác nhận".
          source:
            proposedRatio !== null && !(applyOutcome === 'success' && proposedRatio === levelRatio)
              ? 'proposed'
              : storedRatio !== null
                ? 'stored'
                : provisionalRatio === null
                  ? null
                  : isScaleMissing(floorLayer.scaleSource)
                    ? 'missing'
                    : 'provisional',
          shortEdgePx,
          // Kích thước đã biết để kiểm chéo: một chuỗi OCR KHÁC chuỗi đang dùng để đo, không tự kiểm chính nó.
          knownDimension: rows.find((row) => row.id !== selectedRowId) ?? null,
          planSizeMm: planSizeAt(layerDocument, proposedRatio ?? storedRatio ?? provisionalRatio),
          dimensionCount: layerDocument?.dimensions.length ?? 0,
          isGuess: storedRatio === null && typedRatio === null && proposedScale === null && drag === null && selectedRow === null,
          // R9: chỉ khi số đang hiện vẫn là của máy — chưa ai gõ / kéo / chọn, hoặc máy chọn sẵn mốc / ước lượng
          // (không thì thẻ nói "Đo được tỷ lệ…" ở tầng chưa xác định — e2e R9 mục 4).
          ...(floorLayer.scaleState === undefined ||
          !(
            (storedRatio === null && typedRatio === null && proposedScale === null && drag === null && selectedRow === null) ||
            (storedRatio === null && isMachineProposal)
          )
            ? {}
            : { scaleState: scaleStateOf(floorLayer.scaleStatus, floorLayer.scaleSource, floorLayer.scaleState) }),
          ...(floorLayer.scaleReasons === undefined ? {} : { scaleReasons: floorLayer.scaleReasons }),
        }),
        ...(layerDocument !== undefined &&
        layerDocument.layer.walls.length > 0 &&
        (layerDocument.level.scaleMillimetresPerPixel ?? 0) > 0 &&
        canEdit
          ? {
              sizeEntry: {
                widthText: sizeState.widthText,
                lengthText: sizeState.lengthText,
                isSwapped: sizeState.isSwapped,
                isOuter: sizeState.isOuter,
                error: [sizeState.widthText, sizeState.lengthText].some(isBadMmText) ? COPY.sizeEntryInvalid // BUG-38
                  : sizeEntryResult !== null && sizeEntryResult.mismatchPercent > FLAT_SIZE_MISMATCH_PERCENT
                    ? COPY.sizeEntryMismatch(formatNumber(sizeEntryResult.mismatchPercent, { fractionDigits: 1 }))
                    : null,
              },
            }
          : {}),
        shortcutHints: isNoDrawing ? [] : shortcutHints,
        ...(sourceDpi !== null && canEdit
          ? {
              ratioEntry: {
                label: COPY.ratioEntryLabel,
                text: ratioText,
                placeholder: COPY.ratioEntryPlaceholder,
                error: ratioText.trim() !== '' && ratioDenominator === null ? COPY.ratioEntryInvalid : null,
              },
            }
          : {}),
        ...(builtAreaM2 !== null && canEdit
          ? {
              areaEntry: {
                label: COPY.areaEntryLabel,
                text: areaText,
                placeholder: COPY.areaEntryPlaceholder,
                error: areaText.trim() !== '' && areaEntryRatio === null ? COPY.areaEntryInvalid : null,
                ...(areaPlanSize !== null && areaEntryRatio !== null
                  ? { hint: COPY.areaEntryHint(planSizeText(areaPlanSize), formatScaleDensity(areaEntryRatio)) }
                  : {}),
              },
            }
          : {}),
        ...(sourceDpi === null && canEdit && !isNoDrawing ? { ratioPhotoNotice: COPY.ratioPhotoNotice } : {}),
        ...(suggestedRatio !== null && canEdit
          ? {
              suggestion: {
                text: COPY.suggestionOffer(formatNumber(suggestedRatio, { maxFractionDigits: 1 })),
                actionLabel: COPY.suggestionUse,
                isActive: isSuggestionActive,
              },
            }
          : {}),
      },
      statusBar: {
        x: cursorPixels.x,
        y: cursorPixels.y,
        scaleRatio: scaleRatioLabel,
        scaleDensity: scaleDensityLabel,
        saveText: saveLabel ?? '',
      },
      isCompact,
      // Theo nút, không theo trạng thái: `error`/`forbidden` đứng trước `collapsed` trong thứ tự
      // bảy trạng thái, nên suy từ `state` làm nút "Thu gọn bảng" chết ở đó (BUG-322).
      isPanelCollapsed,
      prefersReducedMotion,
      errorMessage: errorDescription?.description ?? null,
      errorCode,
      // Ảnh méo không đặt tiêu đề: view dùng tiêu đề "nắn ảnh thất bại" của chính nó (B-V5-04).
      ...(errorDescription?.title !== undefined ? { errorTitle: errorDescription.title } : {}),
      ...(isNoDrawing ? { isNoDrawing: true } : {}),
      emptyNotice: isEmptyState ? COPY.emptyNotice : null,
      partialNotice:
        state !== 'partial'
          ? null
          : ratioEntryRatio !== null && ratioDenominator !== null
            ? COPY.ratioEntryNotice(formatNumber(ratioDenominator), formatScaleDensity(ratioEntryRatio))
          : areaEntryRatio !== null && areaM2 !== null && areaPlanSize !== null
            ? COPY.areaEntryNotice(formatNumber(areaM2), planSizeText(areaPlanSize))
          : machineGate !== null
            ? MEASURE_FIRST_NOTICE
          : isAutoSuggestion && pipelineRatio !== null
            ? noteRatio !== null
              ? COPY.noteSuggestionNotice(formatNumber(noteRatio), oneDecimal(pipelineRatio), sizeSuffix(pipelineRatio))
              : COPY.autoSuggestionNotice(oneDecimal(pipelineRatio), sizeSuffix(pipelineRatio))
          : isSuggestionActive
            ? COPY.suggestionNotice
            : isRowProposal && proposedRatio !== null
              ? COPY.machineProposalNotice(formatNumber(rows.length), oneDecimal(proposedRatio), sizeSuffix(proposedRatio))
            : !hasStartedWork && applyOutcome === null && selectedRow !== null
              ? COPY.preselectedNotice(formatNumber(selectedRow.realLength))
              : !hasStartedWork && lowConfidenceCount === 0 && applyOutcome === null && rows.length > 0
                ? COPY.pickDimensionNotice(formatNumber(rows.length))
                : COPY.partialNotice,
      forbiddenNotice: state === 'forbidden' ? COPY.forbiddenNotice : null,
      successNotice: state === 'success' ? COPY.successNotice : null,
      ...(provisionalNotice !== null ? { provisionalScaleNotice: provisionalNotice.message } : {}),
      ...(provisionalNotice?.level === 'violation' ? { missingScaleNotice: provisionalNotice.message } : {}),
      saveBlock,
      readFailure,
      ...(isAcceptMachineOpen && machineGate?.allowAcceptMachine === true
        ? { acceptMachineConfirm: ACCEPT_MACHINE_CONFIRM }
        : {}),
      ...(allFloors !== null
        ? {
            allFloorsConfirm: {
              title: allFloorsTitle(formatNumber(allFloors.targets.filter((entry) => entry.hasDrawing).length)),
              message: COPY.allFloorsMessage,
              confirmLabel: COPY.allFloorsConfirm,
              cancelLabel: COPY.allFloorsCancel,
              changes: allFloors.changes,
            },
          }
        : {}),
    };
  }, [
    activeStep,
    chip,
    dimensionChips,
    allFloors,
    applyNotice,
    applyOutcome,
    canEdit,
    canvasSize,
    saveBlock,
    readFailure,
    isApplying,
    provisionalNotice,
    provisionalRatio,
    floorLayer.scaleReasons,
    floorLayer.scaleSource,
    floorLayer.scaleState,
    floorLayer.scaleStatus,
    isAcceptMachineOpen,
    isSuggestionActive,
    isAutoSuggestion,
    pipelineRatio,
    ratioDenominator,
    ratioEntryRatio,
    ratioText,
    areaEntryRatio,
    sizeState,
    sizeEntryResult,
    typedRatio,
    proposedScale,
    drag,
    areaM2,
    areaPlanSize,
    areaText,
    builtAreaM2,
    sourceDpi,
    selectedRow,
    suggestedRatio,
    aiInference,
    effectiveApplyScope,
    applyScopeOptions,
    computation,
    crossChecks,
    currentScaleLabel,
    cursorPixels,
    displayRatio,
    draftForView,
    drawing,
    effectiveMethod,
    errorCode,
    frame,
    levelRatio,
    errorDescription,
    highlightedRowId,
    isCompact,
    isNoDrawing,
    isPanelCollapsed,
    isEmptyState,
    hasStartedWork,
    layerDocument,
    lowConfidenceCount,
    methodOptions,
    nearestOcrValue,
    prefersReducedMotion,
    proposedRatio,
    realLengthText,
    rows,
    typedLength,
    saveLabel,
    scaleDensityLabel,
    scaleRatioLabel,
    selectedRowId,
    shortEdgePx,
    storedRatio,
    shortcutHints,
    state,
    viewport,
    warnings,
  ]);

  const actions = useMemo<ScaleCalibrationActions>(
    () => ({
      onChangeMethod,
      onSelectDimensionRow,
      onHoverDimensionRow,
      onStartDrag,
      onMoveDrag,
      onEndDrag,
      onCancelDrag,
      onNudgeEndpoint,
      onChangeRealLength,
      onConfirmRealLength,
      onPickDimensionChip,
      onRemeasure,
      onPlaceSegment,
      onPan,
      onZoom,
      onZoomIn,
      onZoomOut,
      onFitView,
      onMiniMapViewportChange,
      onMoveCursor,
      onCanvasSizeChange,
      onApply,
      onUseSuggestedScale,
      onChangeDrawingRatio,
      onChangeFlatArea,
      onChangeFlatSize,
      onZoomToNumbers,
      onChangeApplyScope,
      onConfirmAllFloors,
      onCancelAllFloors,
      onRequestAcceptMachine,
      onConfirmAcceptMachine,
      onCancelAcceptMachine,
      onToggleCollapsed,
      onGoToPreprocessing,
      onRetry,
      onGoToUpload,
      onGoToViewer3d,
    }),
    [
      onPickDimensionChip,
      onApply,
      onCancelAcceptMachine,
      onConfirmAcceptMachine,
      onRequestAcceptMachine,
      onCancelAllFloors,
      onChangeDrawingRatio,
      onChangeFlatArea,
      onChangeFlatSize,
      onZoomToNumbers,
      onConfirmAllFloors,
      onCancelDrag,
      onCanvasSizeChange,
      onChangeApplyScope,
      onChangeMethod,
      onChangeRealLength,
      onConfirmRealLength,
      onEndDrag,
      onFitView,
      onGoToPreprocessing,
      onGoToUpload,
      onGoToViewer3d,
      onHoverDimensionRow,
      onMiniMapViewportChange,
      onMoveCursor,
      onMoveDrag,
      onNudgeEndpoint,
      onPan,
      onRemeasure,
      onPlaceSegment,
      onRetry,
      onSelectDimensionRow,
      onStartDrag,
      onToggleCollapsed,
      onUseSuggestedScale,
      onZoom,
      onZoomIn,
      onZoomOut,
    ],
  );

  return { model, actions, appliedScale, aiInference };
}
