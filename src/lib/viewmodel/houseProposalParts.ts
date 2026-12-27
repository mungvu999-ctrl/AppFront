/**
 * Phần phụ của `houseProposal.ts`: cách viết số, câu hỏi theo ô, nguồn số đọc, và luật xếp chồng tầng.
 *
 * Số viết như màn Quản lý tầng: cả hai đi qua `src/lib/format/measure.ts` (BUG-07).
 *
 * Luật xếp chồng chép từ `restack` (`src/lib/commands/business/roomFloorCommands.ts`, không xuất) đúng
 * như cổng màn gọi khi đổi chiều cao (`floorManagerGateway.ts`: tầng "Ghi đè" đọc TRƯỚC khi đổi);
 * `houseProposalParts.test.ts` ghim bản chép vào lệnh thật.
 */

import { compareNearly } from '@/domain/units/compare';
import { formatElevation, formatLength } from '@/lib/format/measure';
import { formatNumber } from '@/lib/format/number';

import type { ViewStatusCode } from './types';

const MINUS_SIGN = '−';

/* -------------------------------------------------------------------------- */
/* Số.                                                                         */
/* -------------------------------------------------------------------------- */

/** Có đơn vị, cho bảng đề xuất — cùng bộ định dạng với bảng tầng (BUG-07): "+6,90 m", "3,30 m". */
export const elevationWithUnit = (valueMm: number): string => formatElevation(valueMm);
// Dưới 1 m (độ đua, khe hở) giữ mm có nhãn, từ 1 m là mét — luật chung của `formatLength`.
export const heightWithUnit = (valueMm: number): string => formatLength(valueMm);
/** Chênh lệch có dấu: "+0,60 m", "−300 mm" (độ dịch nhỏ giữ mm, luôn kèm nhãn). */
export const elevationDeltaText = (deltaMm: number): string => elevationWithUnit(deltaMm);
export const mmDeltaText = (deltaMm: number): string =>
  `${deltaMm > 0 ? '+' : MINUS_SIGN}${formatNumber(Math.round(Math.abs(deltaMm)), { fractionDigits: 0 })} mm`;

/* -------------------------------------------------------------------------- */
/* Nguồn số đọc.                                                               */
/* -------------------------------------------------------------------------- */

/** `read`: đọc trên bản vẽ; `assumed`: giá trị thường gặp; `unknown`: nguồn lạ hoặc thiếu. */
export type HouseSourceKind = 'read' | 'assumed' | 'unknown';

const SOURCES: ReadonlyMap<string, { kind: HouseSourceKind; text: string }> = new Map([
  ['plan', { kind: 'read', text: 'mặt bằng' }],
  ['plan+section', { kind: 'read', text: 'mặt bằng và mặt cắt' }],
  ['section', { kind: 'read', text: 'mặt cắt' }],
  ['roofPlan', { kind: 'read', text: 'mặt bằng mái' }],
  ['elevation', { kind: 'read', text: 'mặt đứng' }],
  ['dims', { kind: 'read', text: 'kích thước ghi trên bản vẽ' }],
  ['convention', { kind: 'assumed', text: 'quy ước' }],
  ['default', { kind: 'assumed', text: 'giả định' }],
]);

export function sourceOf(source: string | undefined): { kind: HouseSourceKind; text: string } {
  return (source === undefined ? undefined : SOURCES.get(source)) ?? { kind: 'unknown', text: 'nguồn chưa rõ' };
}

/* -------------------------------------------------------------------------- */
/* Câu hỏi theo ô.                                                             */
/* -------------------------------------------------------------------------- */

export type HouseQuestionScope = 'row' | 'elevation' | 'height';

/** Phần của câu hỏi BE mà viewmodel cần; `HouseQuestion` của schema khớp cấu trúc. */
export interface HouseQuestionInput {
  readonly code: string;
  readonly reason?: string | undefined;
  readonly textStoreyNo?: number | undefined;
}

const KEEP_ORDER_TEXT = 'Máy giữ thứ tự của dự án.';

/** Số tầng đi theo thứ tự dự án; chữ hay cốt trên bản vẽ lệch thì máy giữ và hỏi. Lý do vắng/lạ như `title` không có số. */
function orderConflictText({ reason, textStoreyNo }: HouseQuestionInput): string {
  if (reason === 'level') {
    return `Thứ tự: cốt ghi trên bản vẽ không khớp vị trí của tầng này trong dự án. ${KEEP_ORDER_TEXT} Xem lại thứ tự các tầng hoặc cốt trên bản vẽ.`;
  }
  const what = reason === 'title' && textStoreyNo !== undefined ? `ghi tầng ${textStoreyNo}, khác` : 'không khớp';
  return `Thứ tự: tên trên bản vẽ ${what} vị trí của tầng này trong dự án. ${KEEP_ORDER_TEXT} Xem lại thứ tự các tầng hoặc bản vẽ đã gắn.`;
}

/**
 * Mã câu hỏi → ô nó chạm và câu cho người dùng (bắt đầu bằng tên ô, nói xem gì trên bản vẽ).
 * `row`: cả dòng không nhận được. `NO_TEXT` (máy không đọc được chữ) cũng là cả dòng: tầng không có căn cứ.
 */
export const HOUSE_QUESTIONS: ReadonlyMap<string, { scope: HouseQuestionScope; text: string | ((question: HouseQuestionInput) => string) }> = new Map(
  Object.entries({
  STOREY_UNSURE: {
    scope: 'row',
    text: ({ reason }) =>
      reason === 'manyStoreys'
        ? 'Tầng: tên bản vẽ ghi nhiều tầng, máy chỉ đề xuất một tầng. Kiểm tra tầng này và thêm các tầng còn lại.'
        : 'Tầng: máy chưa chắc đây là tầng nào. Xem tên tầng ghi dưới bản vẽ.',
  },
  STOREY_CONFLICT: { scope: 'row', text: 'Tầng: chữ trên bản vẽ chỉ về hai tầng khác nhau. Xem tên tầng và chọn tầng đúng.' },
  ORDER_TEXT_CONFLICT: { scope: 'row', text: orderConflictText },
  NOT_A_PLAN: { scope: 'row', text: 'Bản vẽ: có vẻ không phải mặt bằng. Xem đã gắn đúng bản vẽ cho tầng này chưa.' },
  NO_TEXT: {
    scope: 'row',
    text: ({ reason }) =>
      reason === 'notRead'
        ? 'Bản vẽ: máy chưa đọc được trang này. Bản vẽ không có lỗi; bạn có thể tự chọn loại hình và tầng.'
        : 'Bản vẽ: máy không đọc được chữ. Xem bản vẽ có rõ không, tải bản rõ hơn nếu cần.',
  },
  LEVEL_MISSING: { scope: 'elevation', text: 'Cao độ: bản vẽ không ghi cốt tầng này. Xem cốt ở mặt cắt hoặc mặt đứng.' },
  HEIGHT_ASSUMED: {
    scope: 'height',
    text: 'Chiều cao: bản vẽ không ghi cốt tầng trên, máy lấy giá trị thường gặp. Xem cốt ở mặt cắt.',
  },
  } satisfies Record<string, { scope: HouseQuestionScope; text: string | ((question: HouseQuestionInput) => string) }>),
);

export interface HouseQuestionsFor {
  readonly row: readonly string[];
  readonly elevation: readonly string[];
  readonly height: readonly string[];
}

/** Câu hỏi chia theo ô; mã lạ bị bỏ và được đếm. Mã lặp chỉ ra một câu. */
export function questionsOf(questions: readonly HouseQuestionInput[]): { questionsFor: HouseQuestionsFor; unknownQuestions: number } {
  const known = { row: [] as string[], elevation: [] as string[], height: [] as string[] };
  let unknownQuestions = 0;

  const seen = new Set<string>();

  for (const input of questions) {
    if (seen.has(input.code)) {
      continue;
    }
    seen.add(input.code);
    const question = HOUSE_QUESTIONS.get(input.code);

    if (question === undefined) {
      unknownQuestions += 1;
    } else {
      known[question.scope].push(typeof question.text === 'function' ? question.text(input) : question.text);
    }
  }
  return { questionsFor: known, unknownQuestions };
}

/* -------------------------------------------------------------------------- */
/* Xếp chồng (bản chép của `restack`).                                         */
/* -------------------------------------------------------------------------- */

export interface StackFloor {
  readonly id: string;
  readonly elevationMm: number;
  readonly heightMm: number;
}

/** Cờ "Ghi đè" của bảng tầng (`isElevationOverridden`): cao độ khác đỉnh tầng dưới. Tầng dưới cùng không bao giờ. */
export const isOverridden = (floor: StackFloor, below: StackFloor | undefined): boolean =>
  below !== undefined && compareNearly(floor.elevationMm, below.elevationMm + below.heightMm) !== 0;

/**
 * Cao độ từng tầng (thứ tự từ dưới lên) sau khi đổi chiều cao theo `newHeights`.
 *
 * Như cổng màn: tầng "Ghi đè" đọc trên chồng TRƯỚC khi đổi và giữ cao độ khi vẫn nằm trên hoặc
 * bằng đỉnh tầng dưới; mọi tầng khác đặt lên tầng dưới; chồng dựng từ cao độ thấp nhất.
 */
export function restackWithHeights(
  floors: readonly StackFloor[],
  newHeights: ReadonlyMap<string, number>,
): number[] {
  const kept = new Set(floors.filter((floor, index) => isOverridden(floor, floors[index - 1])).map((floor) => floor.id));
  let topBelowMm = floors.length === 0 ? 0 : Math.min(...floors.map((floor) => floor.elevationMm));

  return floors.map((floor, index) => {
    const keep = index > 0 && kept.has(floor.id) && compareNearly(floor.elevationMm, topBelowMm) >= 0;
    const elevationMm = keep ? floor.elevationMm : topBelowMm;

    topBelowMm = elevationMm + (newHeights.get(floor.id) ?? floor.heightMm);
    return elevationMm;
  });
}

/* -------------------------------------------------------------------------- */
/* Tên tầng máy đọc.                                                           */
/* -------------------------------------------------------------------------- */

export const UNKNOWN_STOREY_TEXT = 'Chưa rõ tầng';

const STOREY_TEXTS: ReadonlyMap<string, string> = new Map([
  ['ground', 'Tầng trệt'],
  ['basement', 'Tầng hầm'],
  ['mezzanine', 'Tầng lửng'],
  ['attic', 'Tầng áp mái'],
  ['tum', 'Tầng tum'],
  ['roof_terrace', 'Sân thượng'],
]);

export function storeyTextOf(label: string | undefined, storeyNo: number | undefined): string {
  if (label === 'floor') {
    return storeyNo === undefined || storeyNo < 1
      ? UNKNOWN_STOREY_TEXT
      : `Tầng ${formatNumber(storeyNo, { fractionDigits: 0, grouping: false })}`;
  }
  return (label === undefined ? undefined : STOREY_TEXTS.get(label)) ?? UNKNOWN_STOREY_TEXT;
}

/* Độ chắc và chữ — chuyển từ `houseProposal.ts` (trần độ dài file), nguyên văn; `houseProposal.ts` tái xuất. */

/** Từ mức này trở lên: máy khá chắc. */
export const HOUSE_CONFIDENCE_HIGH = 0.9;
/** Dưới mức này: dòng cần xem. */
export const HOUSE_CONFIDENCE_LOW = 0.7;

export function statusOfConfidence(confidence: number | null | undefined): ViewStatusCode {
  if (confidence === null || confidence === undefined || confidence >= HOUSE_CONFIDENCE_HIGH) {
    return 'neutral';
  }
  return confidence >= HOUSE_CONFIDENCE_LOW ? 'attention' : 'violation';
}

/**
 * Chữ của chip một ô số: lời lấy từ LOẠI NGUỒN, độ chắc chỉ chọn màu chip (`statusOfConfidence`) và
 * tách "Chưa chắc". "Hai nguồn khớp" chỉ khi máy đọc cả mặt bằng lẫn mặt cắt và khá chắc.
 */
export function confidenceLabelOf(confidence: number, source: string | undefined): string {
  const { kind } = sourceOf(source);

  if (kind === 'assumed') {
    return 'Giá trị thường gặp';
  }
  if (kind === 'unknown') {
    return 'Nguồn chưa rõ';
  }
  if (confidence < HOUSE_CONFIDENCE_LOW) {
    return 'Chưa chắc';
  }
  if (source === 'plan+section') {
    return confidence >= HOUSE_CONFIDENCE_HIGH ? 'Hai nguồn khớp' : 'Đọc trên hai nguồn';
  }
  return 'Một nguồn';
}

/** Chữ của chip ô tầng. Dây chỉ có `storeyConfidence` (không có nguồn), nên không bao giờ nói "hai nguồn". */
export function storeyConfidenceLabelOf(confidence: number, storeyText: string): string {
  return storeyText !== UNKNOWN_STOREY_TEXT && confidence >= HOUSE_CONFIDENCE_HIGH ? 'Máy khá chắc' : 'Chưa chắc';
}
