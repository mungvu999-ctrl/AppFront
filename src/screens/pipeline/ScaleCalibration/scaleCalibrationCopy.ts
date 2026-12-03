/**
 * Chữ người đọc của màn Hiệu chỉnh tỷ lệ, và cách màn viết số thành chữ (A15).
 *
 * Tách từ `useScaleCalibration.ts` (NHA-45): không React, không store — chỉ chuỗi và định dạng,
 * để mọi hook con của màn nói cùng một câu.
 */

import type { MillimetresPerPixel, Pixels } from '@/domain/units/scale';
import type { Millimetres } from '@/domain/units/types';
import { describeError, toAppError } from '@/lib/errors';
import {
  formatDrawingScaleRatio as formatDrawingScaleRatioBase,
  formatLength,
  formatScaleDensity as formatScaleDensityBase,
} from '@/lib/format/measure';
import { formatNumber, formatPercent, MISSING_VALUE } from '@/lib/format/number';

import type { ScaleFloorTarget } from './scaleCalibrationGateway';

/* -------------------------------------------------------------------------- */
/* Chuỗi tiếng Việt của riêng hook.                                            */
/* Bản sao khai báo nằm ở notes/scale-calibration/i18n-keys.fragment.json.      */
/* -------------------------------------------------------------------------- */

export const COPY = {
  canvasAltPrefix: 'Bản vẽ đã nắn của ',
  canvasAltEmpty: 'Chưa có bản vẽ nào để hiệu chỉnh.',
  currentScaleUnknown: 'Chưa có',
  derivedLineUnknown: 'chưa đủ dữ liệu để suy ra tỷ lệ nguyên đồ',
  // G3-31: màn tường đang dùng tỷ lệ tạm này; nói ra để hai màn không nói hai điều khác nhau.
  derivedLineProvisional: (density: string): string => `đang dùng tạm ${density} do máy ước, chưa được duyệt`,
  methodDimensionString: 'Từ chuỗi kích thước',
  methodReferenceLine: 'Vẽ đường tham chiếu',
  // UX-R3 U06/U11: số nhỏ thì phóng to; không có số thì đo cửa/giường cỡ chuẩn.
  // UX-R2 K27/K29: nói máy chưa đọc được, không nói bản vẽ thiếu số; chỉ cho người dùng làm gì.
  dimensionEmpty:
    'Máy chưa đọc được số kích thước nào để làm mốc. Phóng to bản vẽ cho rõ số, kéo dọc một đoạn có ghi số (ví dụ một số ở cạnh dưới) rồi nhập số đó. Bản vẽ không ghi số? Kéo dọc bề rộng cửa đi chính rồi nhập 900, hoặc chiều dài giường đôi rồi nhập 2000.',
  tooFewSamples: 'Chưa đủ chuỗi kích thước để suy ra tỷ lệ, nên phải đặt bằng tay.',
  lowConfidenceInference: 'Độ tin cậy chung còn thấp, nên tỷ lệ phải được xác nhận bằng tay.',
  realLengthPlaceholder: 'Số ghi trên đoạn',
  realLengthInvalid: 'Chiều dài thật phải là một số lớn hơn 0, ví dụ 4800.',
  referenceTooShort:
    'Đoạn quá ngắn — kéo giữa hai đầu một kích thước đã biết, hoặc dời đầu cuối bằng phím mũi tên.',
  shortcutFitView: 'Vừa khung',
  crossCheckWallThickness: 'Độ dày tường điển hình',
  crossCheckDoorWidth: 'Bề rộng cửa đi điển hình',
  chipsNone:
    'Máy không đọc được số kích thước trên bản vẽ này. Dùng ô Căn rộng × dài ở trên, hoặc kéo một đoạn rồi nhập chiều dài.',
  chipDragHint: (text: string): string =>
    `Kéo từ đầu đến cuối đường kích thước có số ${text}. Đoạn sẽ tự bắt vào đầu tường hoặc giao điểm gần nhất.`,
  liveMeasure: (pixelText: string, densityText: string): string => `Đo được ${pixelText} → ${densityText}`,
  doorWidthOdd: (width: string): string =>
    `Cửa đi theo tỷ lệ này rộng ${width}, bất thường (thường 700–1 000). Kiểm lại số đã nhập.`,
  crossCheckLargestRoomArea: 'Diện tích phòng lớn nhất',
  recalculationCaption: 'Đổi tỷ lệ sẽ tính lại mọi kích thước dẫn xuất của bản vẽ này.',
  scopeAllFloors: 'Mọi tầng',
  scopeThisFloor: 'Tầng này',
  shortcutCancelDrag: 'Huỷ đoạn đang kéo',
  shortcutUndoApplying: 'Hoàn tác lần áp đang gửi',
  shortcutRemeasure: 'Đo lại',
  shortcutConfirm: 'Xác nhận',
  shortcutNudgeFine: 'Nhích đầu đoạn một pixel',
  shortcutNudgeCoarse: 'Nhích đầu đoạn mười pixel',
  shortcutAxisLock: 'Khoá đoạn theo trục',
  // UX41 U04: đường bàn phím — đặt sẵn một đoạn giữa bản vẽ, rồi Tab tới hai đầu đoạn và nhích bằng mũi tên.
  shortcutPlaceSegment: 'Đặt đoạn đo giữa bản vẽ',
  noDrawingTitle: 'Tầng này chưa có bản vẽ',
  noDrawingNotice:
    'Chưa có bản vẽ nào được tải lên cho tầng này. Tải bản vẽ lên và chờ bước tiền xử lý xong rồi mới hiệu chỉnh tỷ lệ.',
  // Tiêu đề "Nắn ảnh thất bại nên bản vẽ có thể méo" là của view; câu này chỉ nói hậu quả và lối ra,
  // không nhắc lại tiêu đề (BUG-341). Khớp khoá `scaleCalibration.state.errorDescription`.
  // G3-31: tiền xử lý KHÔNG thất bại (màn Xử lý đánh ✓ đúng) — BE chỉ báo FRAME_NOT_FOUND mức cần chú ý.
  warpingNotice:
    'Bước tiền xử lý đã xong nhưng máy không tìm thấy khung bản vẽ, nên ảnh có thể chưa được nắn thẳng. Nếu thấy ảnh méo, quay lại bước tiền xử lý để nắn lại, vì tỷ lệ đo trên ảnh méo sẽ sai theo.',
  emptyNotice:
    'Máy chưa đọc được số kích thước nào để làm mốc. Phóng to bản vẽ cho rõ số, kéo dọc một đoạn có ghi số (ví dụ một số ở cạnh dưới) rồi nhập số đó. Bản vẽ không ghi số? Kéo dọc bề rộng cửa đi chính rồi nhập 900, hoặc chiều dài giường đôi rồi nhập 2000.',
  partialNotice:
    'Đã có đoạn tham chiếu nhưng chưa có chiều dài thật, hoặc một số chuỗi kích thước đọc được với độ tin cậy thấp.',
  forbiddenNotice:
    'Bản vẽ vẫn xem và phóng to được, nhưng không kéo được đường tham chiếu. Nhờ người có quyền sửa dự án đặt tỷ lệ giúp.',
  successNotice: 'Mọi kích thước dẫn xuất đã được tính lại theo tỷ lệ mới.',
  // K18: tầng có số kích thước máy đã đọc — mời chọn một số làm mốc thay vì nói "chưa đủ dữ liệu".
  pickDimensionNotice: (count: string): string =>
    `Máy đã đọc ${count} số kích thước trên bản vẽ. Chọn một số làm mốc, soi đoạn được tô rồi bấm Xác nhận tỷ lệ.`,
  // UX-R2 K05: máy đã chọn sẵn mốc tốt nhất — một câu dẫn duy nhất, một nút.
  preselectedNotice: (value: string): string =>
    `Máy chọn sẵn mốc ${value} mm (đoạn được tô). Thấy đúng thì bấm Xác nhận tỷ lệ.`,
  suggestionNotice: 'Đang dùng tỷ lệ máy ước lượng từ độ dày tường. Soi cỡ căn bên phải rồi bấm Xác nhận tỷ lệ.',
  suggestionOffer: (density: string): string => `Máy ước lượng từ độ dày tường: 1 px ≈ ${density} mm.`,
  suggestionUse: 'Dùng tỷ lệ này',
  // UX41 U01: máy đã đặt tạm một tỷ lệ (độ dày tường hoặc ghi chú tỷ lệ) — chọn sẵn, một nút, nói thật là ước lượng.
  autoSuggestionNotice: (density: string, size: string): string =>
    `Máy ước lượng sẵn 1 px ≈ ${density} mm${size}. Đây chỉ là ước lượng: cỡ căn đúng thì bấm Xác nhận tỷ lệ máy đề xuất, sai thì đo theo một cách bên dưới.`,
  // UX-02: tỷ lệ máy đặt khớp đúng ghi chú "TL 1:N" in trên PDF.
  noteSuggestionNotice: (ratio: string, density: string, size: string): string =>
    `Tỷ lệ lấy từ ghi chú TL 1:${ratio} trên bản vẽ: 1 px ≈ ${density} mm${size}. Thấy đúng thì bấm Xác nhận tỷ lệ máy đề xuất.`,
  // UX-02: máy đọc được chuỗi kích thước và chọn sẵn tỷ lệ — nói số đọc được, tỷ lệ và cỡ căn, một nút.
  machineProposalNotice: (count: string, density: string, size: string): string =>
    `Máy đọc được ${count} số kích thước, tỷ lệ đề xuất 1 px = ${density} mm${size}. Thấy đúng thì bấm Xác nhận tỷ lệ máy đề xuất; muốn tự đo thì chọn số khác hoặc kéo đoạn.`,
  machineApplyLabel: 'Xác nhận tỷ lệ máy đề xuất',
  // UX41 U01: nhập thẳng tỷ lệ ghi trên bản vẽ khi máy chủ biết DPI của ảnh.
  ratioEntryLabel: 'Hoặc nhập tỷ lệ ghi trên bản vẽ',
  ratioEntryPlaceholder: '1:100',
  ratioEntryInvalid: 'Nhập dạng 1:100 hoặc 100.',
  ratioEntryNotice: (ratio: string, density: string): string =>
    `Tỷ lệ 1:${ratio} ứng với 1 px ≈ ${density} mm. Bấm Xác nhận tỷ lệ để lưu.`,
  // UX-R4 U11: brochure không ghi số kích thước nhưng in diện tích căn — suy tỷ lệ từ diện tích.
  scaleAbsurd: 'Số này cho ra căn dài hàng trăm mét — chắc chắn nhập sai. Kiểm lại số (thừa số 0? sai đơn vị?).',
  applyMissingHint: 'Thiếu: nhập rộng × dài của căn, hoặc kéo một đoạn rồi nhập chiều dài.',
  // BUG-38: cùng lời với ô độ dài tường.
  sizeEntryInvalid: 'Nhập số mm lớn hơn 0.',
  sizeEntryMismatch: (percent: string): string =>
    `Hai cạnh cho hai tỷ lệ khác nhau (lệch ${percent} %). Kiểm lại số đã nhập hoặc đo một đoạn.`,
  areaEntryLabel: 'Theo diện tích căn (m², số in trên brochure)',
  // UX-21: không gợi một con số — người dùng tưởng là số máy đo được.
  areaEntryPlaceholder: 'Số m² in trên brochure',
  areaEntryInvalid: 'Nhập diện tích bằng m², chỉ gồm số (dấu phẩy cho phần lẻ).',
  areaEntryHint: (size: string, density: string): string => `Căn rộng ${size}, 1 px ≈ ${density} mm.`,
  areaEntryNotice: (area: string, size: string): string =>
    `Căn ${area} m² thì rộng ${size}. Thấy đúng thì bấm Xác nhận tỷ lệ.`,
  // UX-R4 U06: ảnh chụp/JPG không mang cỡ in, nên ghi chú "TL 1/100" trên khung tên không đổi ra mm/px được.
  ratioPhotoNotice:
    'Ghi chú "TL 1/100" trên khung tên chỉ dùng được cho PDF: ảnh chụp hoặc JPG không biết cỡ in thật, nên hãy đo theo một số kích thước.',
  allFloorsOffline: 'Mất mạng nên một số tầng chưa lưu. Có mạng lại sẽ tự gửi, không cần bấm lại.',
  applyCommitLabel: 'Xác nhận tỷ lệ',
  applyNoSpatial: 'Chưa nạp dữ liệu không gian của tầng này, nên chưa áp được tỷ lệ.',
  applyFailed: 'Chưa lưu được tỷ lệ lên máy chủ, tầng giữ tỷ lệ cũ.',
  // UX41 U56: mất mạng thì không bắt người dùng bấm lại — tự gửi khi có mạng.
  applyOffline: 'Chưa lưu được tỷ lệ lên máy chủ vì mất mạng. Có mạng lại sẽ tự gửi, không cần bấm lại.',
  scaleConflict: 'Tầng này vừa được sửa ở nơi khác. Tải lại để xem bản mới nhất rồi áp lại tỷ lệ.',
  allFloorsReadFailed: 'Không tải được danh sách tầng để áp tỷ lệ.',
  allFloorsMessage:
    'Tầng chưa có bản vẽ sẽ không được áp. Sau khi áp, bước nắn và cắt bản vẽ của các tầng này sẽ khoá lại; muốn nắn lại thì tải bản vẽ mới.',
  allFloorsConfirm: 'Áp cho mọi tầng',
  allFloorsCancel: 'Huỷ',
  undoProvisional: 'Đã đặt lại tỷ lệ máy; tầng ghi là bạn chấp nhận số máy, độ tin giữ như máy báo.',
} as const;

/** G4b-14: toast nói tỷ lệ vừa lưu, không lặp tên nút. Ví dụ `"Đã áp tỷ lệ 12 mm/px cho 2 tầng"`. */
export const appliedToastTitle = (ratioLabel: string, floorCount: number): string =>
  floorCount > 1 ? `Đã áp tỷ lệ ${ratioLabel} cho ${floorCount} tầng` : `Đã áp tỷ lệ ${ratioLabel} cho tầng này`;

/** Ví dụ `"Áp tỷ lệ này cho 3 tầng có bản vẽ?"`. */
export const allFloorsTitle = (count: string): string => `Áp tỷ lệ này cho ${count} tầng có bản vẽ?`;

/** Báo cáo một lượt "áp mọi tầng": mỗi nhóm một câu, nhóm rỗng thì không nói. */
export function allFloorsReport(report: AllFloorsReport): string {
  const names = (floors: readonly string[]): string => floors.join(', ');

  return [
    report.saved.length > 0 ? `Đã áp tỷ lệ cho ${formatNumber(report.saved.length)} tầng.` : null,
    report.failed.length > 0 ? `Không lưu được tỷ lệ cho: ${names(report.failed)}.` : null,
    report.blocked.length > 0 ? `Chưa gửi vì tầng đang bị khoá lưu: ${names(report.blocked)}.` : null,
    report.skipped.length > 0 ? `Bỏ qua vì chưa có bản vẽ: ${names(report.skipped)}.` : null,
  ]
    .filter((sentence) => sentence !== null)
    .join(' ');
}

export interface AllFloorsReport {
  readonly saved: readonly string[];
  readonly failed: readonly string[];
  readonly blocked: readonly string[];
  readonly skipped: readonly string[];
}

/** Câu người đọc của một lượt PUT hỏng. */
export const failureText = (error: unknown): string => `${COPY.applyFailed} ${describeError(toAppError(error)).description}`;

/** Tỷ lệ dưới 1 mm/px vẫn phải đọc được (0,1 mm trên 400 px = 0,00025), không làm tròn về "0 mm/px" (14-C-019). */
export const formatScaleDensity = (value: number): string =>
  formatScaleDensityBase(value, value > 0 && value < 1 ? { maxFractionDigits: 6 } : {});

/**
 * UX-R2 K32: tỷ lệ cũ → mới của từng tầng có bản vẽ. Tỷ lệ cũ lấy từ N15 mà
 * `readAllFloors` vừa đọc (`currentScale`), không từ kho — kho có thể chỉ giữ tầng đang mở.
 * Ví dụ `"ch-01: 1 mm/px → 13,9 mm/px"`; tầng chưa có tỷ lệ ghi "chưa có".
 */
export function allFloorsChanges(targets: readonly ScaleFloorTarget[], ratio: MillimetresPerPixel): readonly string[] {
  const next = formatScaleDensity(ratio);

  return targets
    .filter((target) => target.hasDrawing)
    .map(
      ({ name, currentScale }) =>
        `${name}: ${currentScale === undefined ? 'chưa có' : formatScaleDensity(currentScale)} → ${next}`,
    );
}

/** "1:0" là vô nghĩa: tỷ lệ nguyên đồ làm tròn về 0 thì coi như chưa có (14-C-019). */
export const formatDrawingScaleRatio = (value: number, shortEdgePx: number): string => {
  const label = formatDrawingScaleRatioBase(value, shortEdgePx);
  return label === '1:0' ? MISSING_VALUE : label;
};

/** Ví dụ `"1 pixel = 12 mm · bản vẽ ở tỷ lệ khoảng 1:100"`. */
export const derivedLine = (millimetresLabel: string, ratioLabel: string): string =>
  `1 pixel = ${millimetresLabel} · bản vẽ ở tỷ lệ khoảng ${ratioLabel}`;

/** Ví dụ `"Có 2 chuỗi đọc được với độ tin cậy thấp, đã đánh dấu mức cần chú ý."`. */
export const lowConfidenceNotice = (count: string): string =>
  `Có ${count} chuỗi đọc được với độ tin cậy thấp, đã đánh dấu mức cần chú ý.`;

/** Ví dụ `"OCR đọc được 4.800 ngay cạnh đoạn này."`. */
export const realLengthHint = (value: string): string => `Máy đọc được ${value} ngay cạnh đoạn này.`;

/** Đơn vị của con số pixel khi in ra. */
const PIXEL_SUFFIX = ' px';

/* -------------------------------------------------------------------------- */
/* Định dạng — mọi con số thành chữ ở đây (A15).                                */
/* -------------------------------------------------------------------------- */

/** Ví dụ `"400 px"`. Số do `formatNumber` viết, hook không chọn số chữ số. */
export function pixelLabel(value: Pixels | null): string {
  return value === null ? MISSING_VALUE : `${formatNumber(value)}${PIXEL_SUFFIX}`;
}

/** Ví dụ `"4.800 mm"`. */
export function millimetreLabel(value: Millimetres | null): string {
  return value === null ? MISSING_VALUE : formatLength(value, { unit: 'mm' });
}

/** Ví dụ `"+25%"` / `"-4,5%"`. Dấu cộng phải ghép tay: `formatPercent` chỉ tự thêm dấu trừ. */
export function signedPercentLabel(value: number): string {
  const written = formatPercent(value);
  return value > 0 ? `+${written}` : written;
}
