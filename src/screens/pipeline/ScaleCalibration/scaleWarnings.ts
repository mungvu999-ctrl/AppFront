/**
 * Hai khối kiểm của panel: cảnh báo của tỷ lệ (chỉ cảnh báo, không hạ `canApply`) và ba dòng
 * kiểm chứng (luôn đủ ba). Hàm thuần, tách từ `useScaleCalibration.ts` (NHA-45); hook gọi chúng
 * trong `useMemo` với đúng các phụ thuộc cũ.
 */

import {
  MAX_WALL_THICKNESS_MM,
  MIN_DOOR_WIDTH_MM,
  MIN_ROOM_AREA_M2,
  MIN_WALL_THICKNESS_MM,
} from '@/domain/rules/registry';
import {
  classifyScaleRange,
  compareScaleToAiEstimate,
  inferWallThicknessFromScale,
  scaleFromRatio,
  type MillimetresPerPixel,
  type Pixels,
} from '@/domain/units/scale';
import { millimetres, rectangleArea } from '@/domain/units/types';
import { formatArea, formatLength } from '@/lib/format/measure';
import { MISSING_VALUE } from '@/lib/format/number';
import { TINY_FOOTPRINT_MM } from '@/lib/viewmodel/provisionalScale';

import { COPY, formatScaleDensity, millimetreLabel, signedPercentLabel } from './scaleCalibrationCopy';
import type { ScaleRoomBoxPx } from './scaleCalibrationGateway';
import { isFlatAreaImplausible, isPlanSizeImplausible, planSizeText } from './scaleCheck';
import { planSizeAt, type FloorLayerDocument } from './scaleGeometry';
import type { ScaleCrossCheckRow, ScaleWarning, ScaleWarningNotice } from './types';

/** Ví dụ `"khoảng hợp lý 60 mm – 400 mm"`. */
const expectedRange = (min: string, max: string): string => `khoảng hợp lý ${min} – ${max}`;

/** Ví dụ `"khoảng hợp lý từ 700 mm trở lên"` — khoảng chỉ có một đầu, và nói thật là vậy. */
const expectedRangeFrom = (min: string): string => `khoảng hợp lý từ ${min} trở lên`;

/** Ví dụ `"Giá trị này cho ra bức tường dày 3 m. Kiểm tra lại đơn vị hoặc chiều dài tham chiếu."`. */
const implausibleMessage = (thickness: string): string =>
  `Giá trị này cho ra bức tường dày ${thickness}. Kiểm tra lại đơn vị hoặc chiều dài tham chiếu.`;

/**
 * UX41 U34: cạnh dài khối tường quá mức này thì gần như chắc nhập sai (thừa một số 0, sai đơn vị):
 * căn hộ một tầng hiếm khi dài hơn 40 m. ponytail: ngưỡng cố định; nhà đất/nhiều căn thì nới.
 */
const HUGE_FOOTPRINT_MM = 40_000;

const planSizeMessage = (size: string): string =>
  `Tỷ lệ này cho căn ${size}, không giống một căn hộ. Kiểm lại số đã nhập (thừa hay thiếu số 0?) rồi mới xác nhận.`;

/** Ví dụ `"Tỷ lệ này lệch +25% so với ước tính 12 mm/px của AI. …"`. */
const deviationMessage = (percent: string, estimated: string): string =>
  `Tỷ lệ này lệch ${percent} so với ước tính ${estimated} của AI. ` +
  'Bạn vẫn áp được, nhưng nên kiểm lại chiều dài tham chiếu.';

/** D1: cửa đi chính (cửa rộng nhất máy dò) thường 700–1 000 mm; ngoài khoảng → tỷ lệ đáng ngờ. */
const DOOR_WIDTH_TYPICAL_MM = { min: 700, max: 1000 } as const;

export function isDoorWidthOdd(widthMm: number): boolean {
  return widthMm < DOOR_WIDTH_TYPICAL_MM.min || widthMm > DOOR_WIDTH_TYPICAL_MM.max;
}

/* -------------------------------------------------------------------------- */
/* Ngưỡng "khoảng hợp lý" của ba dòng kiểm chứng.                               */
/* -------------------------------------------------------------------------- */

/**
 * Diện tích phòng nhỏ nhất mà sổ luật còn coi là dùng được.
 *
 * `MIN_ROOM_AREA_M2` là một bảng theo công năng, không phải một con số, và số
 * `0` trong bảng nghĩa là "công năng này không có mức tối thiểu nào" chứ không
 * phải "không mét vuông nào cũng được". Nên mức nền chung là giá trị dương nhỏ
 * nhất trong bảng, tính ra chứ không chép lại.
 */
const SMALLEST_ROOM_MINIMUM_M2 = Math.min(
  ...Object.values(MIN_ROOM_AREA_M2).filter((value) => value > 0),
);

/** Thứ cảnh báo cần đọc: tỷ lệ đang đề nghị / đã lưu, ước tính AI, và hình của tầng. */
export interface ScaleWarningsInput {
  readonly proposedRatio: MillimetresPerPixel | null;
  readonly storedRatio: MillimetresPerPixel | null;
  readonly referenceWallWidthPx: Pixels | null;
  readonly aiSuggestion: MillimetresPerPixel | null;
  readonly layerDocument: FloorLayerDocument | undefined;
  readonly builtAreaM2: number | null;
}

/** Cảnh báo của tỷ lệ — cả ba CHỈ cảnh báo, không hạ `canApply`. */
export function buildScaleWarnings({
  proposedRatio,
  storedRatio,
  referenceWallWidthPx,
  aiSuggestion,
  layerDocument,
  builtAreaM2,
}: ScaleWarningsInput): readonly ScaleWarningNotice[] {
  // UX-09: tỷ lệ đã xác nhận mà cỡ căn vô lý vẫn phải nhắc — không chỉ lúc đang đề nghị.
  const checkRatio = proposedRatio ?? storedRatio;

  if (checkRatio === null) {
    return [];
  }

  const notices: ScaleWarningNotice[] = [];

  if (proposedRatio !== null && referenceWallWidthPx !== null) {
    const implied = inferWallThicknessFromScale(proposedRatio, referenceWallWidthPx);
    const rangeStatus = classifyScaleRange(proposedRatio);

    if (implied.implausible || rangeStatus !== 'inRange') {
      const warning: ScaleWarning = {
        kind: 'implausible',
        proposed: proposedRatio,
        impliedWallThickness: implied.thicknessMm,
      };
      notices.push({
        warning,
        message: implausibleMessage(formatLength(implied.thicknessMm)),
        statusCode: 'attention',
      });
    }
  }

  if (proposedRatio !== null && aiSuggestion !== null) {
    const deviation = compareScaleToAiEstimate(proposedRatio, aiSuggestion);

    if (deviation.exceedsLimit) {
      const warning: ScaleWarning = {
        kind: 'deviatesFromEstimate',
        proposed: proposedRatio,
        estimated: aiSuggestion,
        // Bất biến của `types.ts`: `0..1`. Dấu của lệch nằm trong CÂU, chỗ nó
        // nói được điều gì, chứ không nằm trong con số đo độ lớn.
        relativeDifference: Math.abs(deviation.relativeDeviation),
      };
      notices.push({
        warning,
        message: deviationMessage(
          signedPercentLabel(deviation.relativeDeviation),
          formatScaleDensity(aiSuggestion),
        ),
        statusCode: 'attention',
      });
    }
  }

  const planSize = planSizeAt(layerDocument, checkRatio);
  const built = layerDocument?.level.scaleMillimetresPerPixel;
  const flatAreaM2 =
    builtAreaM2 === null || built === undefined || built <= 0 ? null : builtAreaM2 * (checkRatio / built) ** 2;

  if (
    planSize !== null &&
    (isPlanSizeImplausible(planSize, TINY_FOOTPRINT_MM, HUGE_FOOTPRINT_MM) || isFlatAreaImplausible(flatAreaM2))
  ) {
    notices.push({
      warning: { kind: 'implausiblePlanSize', proposed: checkRatio, ...planSize },
      message: planSizeMessage(planSizeText(planSize)),
      statusCode: 'attention',
    });
  }

  return notices;
}

/** Ba số đo pixel máy dò mà ba dòng kiểm chứng quy ra mm. */
export interface CrossCheckMeasures {
  readonly referenceWallWidthPx: Pixels | null;
  readonly typicalDoorWidthPx: Pixels | null;
  readonly largestRoomBoxPx: ScaleRoomBoxPx | null;
}

/** Ba dòng kiểm chứng — luôn đủ ba. */
export function buildCrossChecks(
  workingRatio: MillimetresPerPixel | null,
  measures: CrossCheckMeasures,
): readonly ScaleCrossCheckRow[] {
  const ratio = workingRatio;
  const scale = ratio === null ? null : scaleFromRatio(ratio);
  const wallWidthPx = measures.referenceWallWidthPx;
  const doorWidthPx = measures.typicalDoorWidthPx;
  const roomBoxPx = measures.largestRoomBoxPx;

  const wallThickness =
    ratio === null || wallWidthPx === null
      ? null
      : inferWallThicknessFromScale(ratio, wallWidthPx).thicknessMm;
  const doorWidth = scale === null || doorWidthPx === null ? null : scale.pixelsToMillimetres(doorWidthPx);
  const roomArea =
    scale === null || roomBoxPx === null
      ? null
      : rectangleArea(
          scale.pixelsToMillimetres(roomBoxPx.widthPx),
          scale.pixelsToMillimetres(roomBoxPx.heightPx),
        );

  return [
    {
      id: 'wallThickness',
      label: COPY.crossCheckWallThickness,
      valueLabel: millimetreLabel(wallThickness),
      expectedRangeLabel: expectedRange(
        formatLength(MIN_WALL_THICKNESS_MM, { unit: 'mm' }),
        formatLength(MAX_WALL_THICKNESS_MM, { unit: 'mm' }),
      ),
      statusCode:
        wallThickness !== null &&
        (wallThickness < MIN_WALL_THICKNESS_MM || wallThickness > MAX_WALL_THICKNESS_MM)
          ? 'attention'
          : 'neutral',
    },
    {
      id: 'doorWidth',
      label: COPY.crossCheckDoorWidth,
      valueLabel: millimetreLabel(doorWidth),
      // Sổ luật chỉ có mức tối thiểu cho cửa đi, nên khoảng chỉ có một đầu và
      // câu chữ nói đúng như vậy — không bịa một biên trên không tồn tại.
      expectedRangeLabel: expectedRangeFrom(formatLength(MIN_DOOR_WIDTH_MM, { unit: 'mm' })),
      statusCode: doorWidth !== null && isDoorWidthOdd(doorWidth) ? 'attention' : 'neutral',
      ...(doorWidth !== null && isDoorWidthOdd(doorWidth)
        ? { warning: COPY.doorWidthOdd(formatLength(millimetres(Math.round(doorWidth)), { unit: 'mm' })) }
        : {}),
    },
    {
      id: 'largestRoomArea',
      label: COPY.crossCheckLargestRoomArea,
      valueLabel: roomArea === null ? MISSING_VALUE : formatArea(roomArea),
      expectedRangeLabel: expectedRangeFrom(formatArea(SMALLEST_ROOM_MINIMUM_M2)),
      statusCode:
        roomArea !== null && roomArea < SMALLEST_ROOM_MINIMUM_M2 ? 'attention' : 'neutral',
    },
  ];
}
