/**
 * Mô hình một tệp của màn tải bản vẽ và các hàm thuần trên nó, tách khỏi `useFloorUploadScreen.ts` (R-22).
 */
import type { DrawingCrop } from '@/api/client';
import { parseNumber } from '@/lib/format/number';
import type { UploadBranch, UploadTaskState } from '@/lib/upload';

import type { FloorUploadInlineError, FloorUploadStatus } from './types';

/** Một tệp người dùng vừa đưa vào, cùng mọi thứ màn biết về nó. */
export interface Attachment {
  readonly id: string;
  readonly file: File;
  /** `null` nghĩa là đang nằm trong khay chưa gán tầng. */
  readonly floorId: string | null;
  readonly branch: UploadBranch | null;
  readonly pageCount: number | null;
  readonly selectedPage: string | null;
  /** Tầng do `guessFloorFromFileName` chọn, chưa ai xác nhận. */
  readonly isAutoMatched: boolean;
  readonly status: FloorUploadStatus;
  readonly percent: number;
  readonly problem: FloorUploadInlineError | null;
  /**
   * Đã gán tầng nhưng chọn lúc ngoại tuyến: chờ mạng về để tự tải (NO-389).
   * `File` chỉ sống trong bộ nhớ của màn — tải lại trang là mất, nên câu báo
   * nói rõ điều đó.
   */
  readonly awaitingNetwork: boolean;
  /** Người dùng vừa bấm "Huỷ" lượt tải này: thẻ mở "Thử lại" thay vì bắt xoá rồi chọn lại (BUG-534). */
  readonly wasCancelled?: boolean;
  /**
   * Lỗi người dùng đã bấm "Đóng": câu ẩn đi, nhưng lỗi vẫn là lỗi — "Thử lại" còn nguyên (BUG-535).
   * So bằng tham chiếu: lượt tải sau dựng `problem` mới, nên lỗi mới lại hiện ra.
   */
  readonly dismissedProblem?: FloorUploadInlineError | null;
  /** Vùng của tầng này trên tờ nhiều tầng; vắng = cả trang. */
  readonly crop?: DrawingCrop;
  /** Lượt tải máy chủ cấp cho lần tải gần nhất; để huỷ đúng lượt chạy của nó khi tệp rời tầng. */
  readonly uploadId?: string;
}

/** Lỗi còn hiện trên thẻ/khay: mọi lỗi trừ đúng lỗi người dùng đã đóng. */
export function visibleProblem(attachment: Attachment | null): FloorUploadInlineError | null {
  return attachment === null || attachment.problem === attachment.dismissedProblem
    ? null
    : attachment.problem;
}

/** Trang PDF người dùng chọn (đếm từ 1) thành `pageIndex` (đếm từ 0); vắng thì `undefined`. */
export function pageIndexOf(attachment: Attachment): number | undefined {
  if (attachment.branch !== 'pdf' || attachment.selectedPage === null) {
    return undefined;
  }

  const page = parseNumber(attachment.selectedPage);

  return page === undefined ? undefined : page - 1;
}

/** Tệp tự gán đang chờ người xác nhận đúng tầng, chưa tải lần nào (UPL-001). */
export function awaitsConfirm(attachment: Attachment): attachment is Attachment & { readonly floorId: string } {
  return (
    attachment.isAutoMatched &&
    attachment.status === 'waiting' &&
    attachment.floorId !== null &&
    !attachment.awaitingNetwork &&
    !attachment.wasCancelled
  );
}

/** PDF nhiều trang chưa chọn trang: ghép tầng được, nhưng chưa tải. */
export function isAwaitingPage(attachment: Attachment): boolean {
  return (
    attachment.branch === 'pdf' &&
    (attachment.pageCount ?? 0) > 1 &&
    pageIndexOf(attachment) === undefined
  );
}

/** Trạng thái hàng suy ra từ trạng thái một lượt tải. */
export function statusOfTask(taskState: UploadTaskState): FloorUploadStatus {
  switch (taskState.status) {
    case 'done':
      return 'attached';
    case 'failed':
      return 'error';
    case 'uploading':
      return 'uploading';
    case 'queued':
    case 'cancelled':
      return 'waiting';
  }
}

/** Một tệp rời tầng về khay: thôi tải, thôi chờ mạng, chờ người gán lại. */
export function toTray(): Partial<Attachment> {
  return {
    floorId: null,
    isAutoMatched: false,
    status: 'waiting',
    percent: 0,
    problem: null,
    awaitingNetwork: false,
    wasCancelled: false,
  };
}

/** Khung một tệp vừa nhận, trước khi lượt kiểm tra trả lời. */
export function emptyAttachment(id: string, file: File): Attachment {
  return {
    id,
    file,
    floorId: null,
    branch: null,
    pageCount: null,
    selectedPage: null,
    isAutoMatched: false,
    status: 'waiting',
    percent: 0,
    problem: null,
    awaitingNetwork: false,
  };
}
