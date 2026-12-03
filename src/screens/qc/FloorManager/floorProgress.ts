/**
 * Tiến độ và "Việc tiếp" của màn Quản lý tầng (S-19, bản Z) — phép suy THUẦN từ các dòng
 * `FloorRowVm` mà `useFloorManager` đã dựng. Một nguồn trạng thái: không đọc gì ngoài `rows`.
 *
 * App hiện chỉ biết một tầng CÓ hay CHƯA CÓ bản vẽ. Các bước "AI đang đọc", "Đang duyệt",
 * "Duyệt xong", "Xử lý lỗi" của demo cần BE trả tiến độ theo tầng (GHI-CHU §CẦN BE 1) —
 * ở đây không bịa chúng.
 *
 * File `.ts` (không phải view) nên được định dạng số qua `src/lib/format` (A15).
 */

import { formatNumber } from '@/lib/format/number';
import { SCALE_MEASURE_SUFFIX, SCALE_STATE_VIEWS } from '@/lib/viewmodel/provisionalScale';

import type { FloorRowVm } from './floorManagerTypes';
import { elevationSignedText, heightText } from './floorFormat';

const MAX_CONDITIONS = 3;

export { elevationSignedText, heightText };

export type FloorStepTone = 'attention' | 'neutral' | 'violation';

export interface FloorStepVm {
  readonly label: string;
  readonly tone: FloorStepTone;
  readonly nextText: string;
  /** Dòng phụ dưới tên tầng; rỗng khi chip đã nói đủ (không lặp "Chưa có bản vẽ", BUG-250). */
  readonly summaryText: string;
}

export function floorStepOf(row: FloorRowVm): FloorStepVm {
  if (row.needsDrawing) {
    return { label: 'Chưa có bản vẽ', tone: 'attention', nextText: 'tải bản vẽ mặt bằng', summaryText: '' };
  }

  /* Chip dùng tên + màu chung của trạng thái tỷ lệ (UX-R2 K46). Chưa có tỷ lệ: diện tích theo tỷ lệ
     mặc định là số sai, nên không in (K12); tỷ lệ cần kiểm: số tạm, ghi rõ "≈ … (tạm)". */
  if (row.isScaleMissing) {
    return {
      label: SCALE_STATE_VIEWS.missing.name,
      tone: SCALE_STATE_VIEWS.missing.statusCode,
      nextText: 'đặt tỷ lệ',
      summaryText: `${row.wallCountText} tường, ${row.roomCountText} phòng, diện tích: Chưa có`,
    };
  }

  const suffix = SCALE_MEASURE_SUFFIX[row.scaleState];
  if (suffix !== '') {
    const view = SCALE_STATE_VIEWS[row.scaleState];
    return {
      label: view.name,
      tone: 'attention',
      nextText: `${(view.action ?? '').toLowerCase()}${row.pendingReviewText === null ? '' : `, rồi duyệt ${row.pendingReviewText}`}`,
      // `areaText` đã mang "≈ … (tạm)" từ `measureTextOfState` — ghép lại là lặp chữ (BUG-32).
      summaryText: `${row.wallCountText} tường, ${row.roomCountText} phòng, ${row.areaText}`,
    };
  }

  const summaryText = `${row.wallCountText} tường, ${row.roomCountText} phòng, ${row.areaText}`;

  // BUG-28/62: "việc tiếp" nói đúng phần còn chưa duyệt (cùng cách đếm với trang Xuất), không đòi duyệt lại tầng đã xong.
  if (row.pendingReviewText === null) {
    return { label: DONE_LABEL, tone: 'neutral', nextText: 'sang Mô hình 3D', summaryText };
  }

  return { label: 'Đã có bản vẽ', tone: 'neutral', nextText: `duyệt ${row.pendingReviewText}`, summaryText };
}

const DONE_LABEL = 'Đã duyệt xong';

/** Trình duyệt tường mở ở bước 1 Tỷ lệ khi tỷ lệ chưa được người xác nhận (DT-08). */
const screenOf = (row: FloorRowVm): 'scale' | 'walls' => (row.scaleState === 'confirmed' ? 'walls' : 'scale');

export interface NextTaskVm {
  readonly floorId: string;
  readonly kind: 'upload' | 'scale' | 'review';
  readonly title: string;
  readonly reason: string;
  readonly conditions: readonly string[];
  readonly actionLabel: string;
  /** Màn nút mở: tỷ lệ chưa được người xác nhận thì vào bước 1 Tỷ lệ, không thẳng bước Tường (DT-08). */
  readonly screen: 'scale' | 'walls';
  readonly doneCount: number;
  readonly totalCount: number;
  readonly meterText: string;
}

/**
 * Tầng cần làm nhất: tầng đầu tiên chưa có bản vẽ; rồi tầng đầu tiên máy không đo được tỷ lệ
 * (duyệt tường trên tỷ lệ sai là làm lại từ đầu, K06); đủ cả thì tầng đầu tiên để duyệt.
 */
export function nextTaskOf(rows: readonly FloorRowVm[], canEdit = true): NextTaskVm | null {
  const first = rows[0];

  if (first === undefined) {
    return null;
  }

  const missing = rows.filter((row) => row.needsDrawing);
  const doneCount = rows.length - missing.length;
  const meterText = `${formatNumber(doneCount, { fractionDigits: 0 })}/${formatNumber(rows.length, { fractionDigits: 0 })} tầng có bản vẽ`;
  const target = missing[0];

  if (target !== undefined) {
    return {
      floorId: target.id,
      kind: 'upload',
      title: `Tải bản vẽ mặt bằng ${target.name}`,
      reason: `${target.name} ở cao độ ${elevationSignedText(target.elevationMm)}. Tải bản vẽ để AI đọc tường, phòng của tầng này.`,
      conditions: missing.slice(0, MAX_CONDITIONS).map((row) => `${row.name}: tải bản vẽ`),
      actionLabel: `Tải bản vẽ ${target.name}`,
      screen: 'walls',
      doneCount,
      totalCount: rows.length,
      meterText,
    };
  }

  const scaleMissing = rows.filter((row) => row.isScaleMissing);
  const scaleTarget = scaleMissing[0];

  // UX-46: người chỉ xem không được mời duyệt hay đặt tỷ lệ; chỉ được mời xem.
  if (!canEdit) {
    return {
      floorId: first.id,
      kind: 'review',
      title: 'Xem tường, phòng từng tầng',
      reason: 'Bạn chỉ có quyền xem dự án này. Mở từng tầng để xem tường, phòng máy đọc được.',
      conditions: [],
      actionLabel: `Xem tường ${first.name}`,
      screen: 'walls',
      doneCount,
      totalCount: rows.length,
      meterText,
    };
  }

  if (scaleTarget !== undefined) {
    const scaledCount = rows.length - scaleMissing.length;

    return {
      floorId: scaleTarget.id,
      kind: 'scale',
      title: `Đặt tỷ lệ ${scaleTarget.name}`,
      reason: `Máy không đo được tỷ lệ của ${formatNumber(scaleMissing.length, { fractionDigits: 0 })} tầng, nên kích thước đang sai. Đặt tỷ lệ trước, rồi mới duyệt tường.`,
      conditions: scaleMissing.slice(0, MAX_CONDITIONS).map((row) => `${row.name}: đặt tỷ lệ`),
      actionLabel: `Đặt tỷ lệ ${scaleTarget.name} (còn ${formatNumber(scaleMissing.length, { fractionDigits: 0 })} tầng)`,
      screen: 'scale',
      doneCount: scaledCount,
      totalCount: rows.length,
      meterText: `${formatNumber(scaledCount, { fractionDigits: 0 })}/${formatNumber(rows.length, { fractionDigits: 0 })} tầng có tỷ lệ`,
    };
  }

  const pending = rows.filter((row) => row.pendingReviewText !== null);
  const reviewTarget = pending[0];
  const reviewedCount = rows.length - pending.length;
  const reviewMeterText = `${formatNumber(reviewedCount, { fractionDigits: 0 })}/${formatNumber(rows.length, { fractionDigits: 0 })} tầng đã duyệt xong`;

  if (reviewTarget === undefined) {
    return {
      floorId: first.id,
      kind: 'review',
      title: 'Mọi tầng đã duyệt xong',
      reason: 'Không còn đối tượng nào chưa duyệt. Sang Mô hình 3D để xem lại và xuất.',
      conditions: [],
      actionLabel: `Xem lại ${first.name}`,
      screen: screenOf(first),
      doneCount: rows.length,
      totalCount: rows.length,
      meterText: reviewMeterText,
    };
  }

  return {
    floorId: reviewTarget.id,
    kind: 'review',
    title: 'Duyệt tường, phòng từng tầng',
    reason: 'Mọi tầng đã có bản vẽ. Duyệt những gì AI đọc được trước khi sang Mô hình 3D.',
    conditions: pending.slice(0, MAX_CONDITIONS).map((row) => `${row.name}: duyệt ${row.pendingReviewText ?? ''}`),
    actionLabel: `Duyệt tường ${reviewTarget.name}`,
    screen: screenOf(reviewTarget),
    doneCount: reviewedCount,
    totalCount: rows.length,
    meterText: reviewMeterText,
  };
}

/** Câu trạng thái dưới tiêu đề, ví dụ "4 tầng, từ cao độ −3,00 m đến +10,20 m, cao tổng 13,20 m." */
export function stackSummaryText(rows: readonly FloorRowVm[]): string | null {
  if (rows.length === 0) {
    return null;
  }

  const bottom = Math.min(...rows.map((row) => row.elevationMm));
  const top = Math.max(...rows.map((row) => row.elevationMm + row.heightMm));

  return `${formatNumber(rows.length, { fractionDigits: 0 })} tầng, từ cao độ ${elevationSignedText(bottom)} đến ${elevationSignedText(top)}, cao tổng ${heightText(top - bottom)}.`;
}
