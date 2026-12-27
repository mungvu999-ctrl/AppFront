/**
 * Câu chữ và vị ngữ thuần của màn Tải bản vẽ — không React, không store. Tách khỏi
 * `useFloorUploadScreen.ts` để hook giữ dưới trần độ dài (R-22); nơi gọi duy nhất là hook đó.
 */

import type { Floor } from '@/api/client';
import { PROJECT_LIMITS } from '@/domain/project/limits';
import { millimetresToMetres, type Millimetres } from '@/domain/units/types';
import { BYTES_PER_UNIT, formatFileSize } from '@/lib/format/bytes';
import { formatNumber } from '@/lib/format/number';
import { hashBlobSha256Hex } from '@/lib/upload';
import type { UploadRejection } from '@/lib/upload';

import { typeMismatchText } from '../typeMismatchText';
import { CAD_NOT_SUPPORTED_SENTENCE } from './floorUploadGateway';
import type { FloorUploadReplaceConfirmModel } from './floorUploadFloorTypes';

/** `null` khi cao độ dùng được; câu tiếng Việt khi không. */
export function elevationProblemFor(elevationMm: Millimetres | null): string | null {
  if (elevationMm === null) {
    return null;
  }

  const elevationM = millimetresToMetres(elevationMm);

  if (elevationM < PROJECT_LIMITS.elevationMinM || elevationM > PROJECT_LIMITS.elevationMaxM) {
    return (
      `Cao độ vượt giới hạn cho phép (${formatNumber(PROJECT_LIMITS.elevationMinM)} ` +
      `đến ${formatNumber(PROJECT_LIMITS.elevationMaxM)} mét).`
    );
  }

  return null;
}

/** Một chữ số lẻ — đúng độ chính xác `formatFileSize` hiện từ KB trở lên. */
const SHOWN_DECIMAL_STEPS = 10;

/**
 * Dung lượng của một tệp vượt trần. Tệp chỉ hơn trần vài byte thì hai số làm tròn trùng nhau và câu
 * "vượt trần" tự mâu thuẫn, nên làm tròn LÊN tới chữ số lẻ đang hiện — hơn trần đúng một bậc (BUG-302).
 */
export function sizeOverCap(sizeBytes: number, maxSizeBytes: number): string {
  const label = formatFileSize(sizeBytes);

  if (label !== formatFileSize(maxSizeBytes)) {
    return label;
  }

  let unitBytes = 1;

  while (unitBytes * BYTES_PER_UNIT <= sizeBytes) {
    unitBytes *= BYTES_PER_UNIT;
  }

  const stepBytes = unitBytes / SHOWN_DECIMAL_STEPS;

  return formatFileSize(Math.ceil(sizeBytes / stepBytes) * stepBytes);
}

/** Câu cho một tệp bị từ chối. Số lấy từ chính lời từ chối, không viết tay (R-71). */
export function rejectionSentence(reason: UploadRejection): string {
  switch (reason.kind) {
    case 'tooLarge':
      return (
        `Tệp nặng ${sizeOverCap(reason.sizeBytes, reason.maxSizeBytes)}, vượt trần ` +
        `${formatFileSize(reason.maxSizeBytes)} của một tệp. Hãy giảm độ phân giải ảnh hoặc xuất lại ` +
        `thành PDF rồi chọn lại.`
      );
    case 'unsupportedFormat':
      // `.dwg` bị từ chối ngay ở bước kiểm tệp (FIX-P0-13): cùng câu BE trả cho `CAD_NOT_SUPPORTED`.
      if (reason.extension === '.dwg') return CAD_NOT_SUPPORTED_SENTENCE;
      return (
        `Định dạng ${reason.extension === '' ? 'chưa rõ' : reason.extension} chưa nhận được. ` +
        `Định dạng hỗ trợ: ${reason.acceptedExtensions.join(', ')}.`
      );
    case 'tooManyPages':
      return `Tệp có ${formatNumber(reason.pageCount, { grouping: false })} trang, vượt trần ${formatNumber(reason.maxPageCount, { grouping: false })} trang.`;
    case 'unreadable':
      return `Không đọc được nội dung tệp ${reason.extension === '' ? 'này' : reason.extension}.`;
    case 'empty': return 'Tệp rỗng (0 B). Hãy chọn tệp khác.';
    case 'typeMismatch': return `Tệp này có ${typeMismatchText(reason)}.${reason.actual === undefined ? ' Hãy chọn tệp khác.' : ''}`;
  }
}

/** Câu báo khi một tệp bị đẩy về khay vì tầng của nó nhận tệp khác (NO-393). */
/** Tên tệp máy chủ lưu dạng mã băm (`4ea5b72d….jpg`): không nói gì với người dùng, thay bằng "Bản vẽ tầng N". */
const HASHED_FILE_NAME = /^[0-9a-f-]{16,}(\.[a-z0-9]+)?$/iu;

export function drawingDisplayName(fileName: string, floorName: string): string {
  return HASHED_FILE_NAME.test(fileName) ? `Bản vẽ ${floorName.toLocaleLowerCase('vi')}` : fileName;
}

/** Cùng tệp vừa được đưa vào lần nữa (P01). */
export function sameContentSentence(floorName: string): string {
  return `Tệp này giống hệt bản vẽ đang dùng của ${floorName}. Gán tầng nếu vẫn muốn tải lại.`;
}

/**
 * Tầng có bản vẽ đang dùng giống hệt `file` theo SHA-256 (P01), hoặc `null`.
 *
 * Chỉ băm khi máy chủ có dấu băm để so (`contentSha256`, lượt tải cũ không có); lỗi đọc
 * tệp thì coi như không trùng — báo trùng là gợi ý, không được chặn việc tải.
 */
export async function sameContentFloor(file: File, floors: readonly Floor[]): Promise<Floor | null> {
  const hashed = floors.filter((floor) => floor.drawings.some((drawing) => drawing.contentSha256 !== undefined));

  if (hashed.length === 0) {
    return null;
  }

  try {
    const sha256 = await hashBlobSha256Hex(file);

    return hashed.find((floor) => floor.drawings.some((drawing) => drawing.contentSha256 === sha256)) ?? null;
  } catch {
    return null;
  }
}

export function duplicateSentence(fileName: string): string {
  return `${fileName} đã có trong danh sách; bỏ qua bản trùng.`;
}

/** Tệp mới trùng tên với bản vẽ máy chủ đang giữ của một tầng (P01). */
export function sameNameSentence(fileName: string, floorName: string): string {
  return `${fileName} trùng tên với bản vẽ đang có của ${floorName}; gán vào tầng ấy sẽ thay bản cũ.`;
}

export function displacedSentence(fileName: string): string {
  return `${fileName} đã về khay tệp chưa gán tầng vì tầng ấy đã có tệp khác`;
}

/** Toast hoàn tác của "Gán cho tầng khác" (A8): tệp sang tầng `floorName`, hay về khay khi `null`. */
export function movedSentence(fileName: string, floorName: string | null): string {
  return floorName === null
    ? `Đã đưa ${fileName} về khay tệp chưa gán tầng`
    : `Đã chuyển ${fileName} sang ${floorName}`;
}

/** Câu báo khi tầng của một tệp đã bị xoá ở nơi khác: tệp về khay chờ gán lại (BUG-572). */
export function floorGoneSentence(floorName: string | undefined, fileName: string): string {
  const floor = floorName === undefined ? 'Tầng đã chọn' : floorName;

  return `${floor} đã bị xoá ở nơi khác; ${fileName} đã về khay tệp chưa gán tầng, hãy gán cho tầng khác.`;
}

/** Lượt thay bản vẽ đang chờ đồng ý (QA-04): gán lại một tệp, hay chọn/thả tệp thẳng vào một tầng. */
export type PendingReplace =
  | { readonly kind: 'reassign'; readonly fileId: string; readonly floorId: string }
  | { readonly kind: 'floorFiles'; readonly floorId: string; readonly files: readonly File[] };

/**
 * Gán tệp `fileId` (null = tệp mới) vào tầng này có THAY một bản vẽ không: tầng đã có bản vẽ trên máy
 * chủ, hoặc đang giữ một tệp khác còn dùng được trong màn (tệp hỏng thì thay không mất gì). Thay thì phải
 * hỏi trước (QA-04, A9) — bản cũ không hoàn tác lại được.
 */
export function replacesDrawing(
  floor: Pick<Floor, 'drawings'> | undefined,
  occupant: { readonly id: string; readonly status: string } | undefined,
  fileId: string | null,
): boolean {
  return (
    (floor?.drawings.length ?? 0) > 0 ||
    (occupant !== undefined && occupant.id !== fileId && occupant.status !== 'error')
  );
}

/** Chữ của hộp thoại hỏi thay bản vẽ. */
export function replaceConfirmOf(
  floorName: string,
  fileName: string,
): FloorUploadReplaceConfirmModel {
  return {
    title: `Thay bản vẽ của ${floorName}?`,
    message: `${floorName} đã có bản vẽ. Dùng "${fileName}" thay cho bản đang có? Kết quả AI của tầng này sẽ được dựng lại từ bản vẽ mới; phần đã duyệt cần kiểm lại sau khi xử lý xong.`,
    confirmLabel: 'Thay bản vẽ',
  };
}

/** NO-888: hỏi trước khi gỡ bản vẽ làm mất `count` chỗ sửa tay trên tầng (A9 — không hoàn tác được). */
export function manualEditLossConfirmOf(
  floorName: string,
  fileName: string,
  count: number,
): FloorUploadReplaceConfirmModel {
  return {
    title: `Gỡ bản vẽ của ${floorName}?`,
    message: `${formatNumber(count)} chỗ sửa tay trên ${floorName} sẽ mất khi gỡ "${fileName}". Việc này không hoàn tác được: Hoàn tác chỉ đưa bản vẽ về, không đưa lại các chỗ sửa tay.`,
    confirmLabel: 'Gỡ bản vẽ',
  };
}

/** Người dùng thôi ở lần hỏi lại (409): máy chủ chưa gỡ gì. */
export function drawingKeptSentence(floorName: string): string {
  return `Chưa gỡ bản vẽ của ${floorName}: bản vẽ và các chỗ sửa tay vẫn còn nguyên.`;
}
