/** Chữ cố định của màn Quản lý tầng và câu cho lỗi ghi tầng — tách khỏi `useFloorManager.ts` (trần độ dài file), nguyên văn. */
import { describeError, toAppError } from '@/lib/errors';
import { readWireError } from '@/lib/errors/wireError';

/* Chuỗi cố định của màn — một chỗ duy nhất (A6: thường, kiểu câu). */
export const FLOOR_MANAGER_TEXT = {
  emptyTitle: 'Chưa có tầng nào',
  emptyNotice: 'Thêm tầng đầu tiên, hoặc nhập số tầng từ màn hình tạo dự án.',
  /* Người xem không thêm được tầng, nên không mời họ thêm (BUG-522). */
  viewerEmptyNotice: 'Khi người có quyền sửa thêm tầng, ngăn xếp tầng sẽ hiện ở đây.',
  forbiddenNotice: 'Vai của bạn chỉ xem được ngăn xếp tầng; mọi thao tác sửa đã được ẩn.',
  drawingsMissing: 'Chưa có bản vẽ',
  heightRefusedTitle: 'Chưa đổi được chiều cao tầng',
  heightTooLow: 'Chiều cao tầng không nhỏ hơn 2 m. Nhập lại một giá trị từ 2 m trở lên.',
  persistFailedTitle: 'Chưa lưu được thay đổi tầng',
  persistRetryLabel: 'Thử lại',
  shortcutUndo: 'Hoàn tác thay đổi tầng gần nhất',
  uploadDrawingHint:
    'Tải bản vẽ lên ở màn hình bản vẽ của tầng này; danh sách tầng chỉ cho biết tầng nào còn thiếu.',
  duplicateSuffix: 'bản sao',
  newFloorPrefix: 'Tầng',
  addRefusedTitle: 'Chưa thêm được tầng',
  renameRefusedTitle: 'Chưa đổi được tên tầng',
  undoRefusedTitle: 'Chưa hoàn tác được thay đổi tầng',
  idTaken: 'Mã tầng đã có trong dự án, thao tác vừa rồi đã được huỷ.',
  limitReached: 'Dự án đã đủ 50 tầng, thao tác vừa rồi đã được huỷ.',
  listChangedElsewhere: 'Danh sách tầng vừa đổi ở nơi khác, thứ tự chưa được lưu.',
  idAmbiguous:
    'Mã tầng này trùng với một tầng ở dự án khác của bạn nên máy chủ chưa xử lý được; thao tác vừa rồi đã được huỷ.',
  floorGone: 'Tầng này không còn trên máy chủ.',
  undoExpired: 'Đã quá thời gian khôi phục tầng, tầng đã xoá không lấy lại được.',
  undoNotLatest:
    'Thay đổi này không còn là thay đổi gần nhất nên không hoàn tác được từ thông báo.',
} as const;

/** Bảng mã dây → câu, cùng khuôn `useUserManagement.ts` — mã không bao giờ tới người dùng. */
const FLOOR_ERROR_SENTENCE_BY_CODE: ReadonlyMap<string, string> = new Map([
  ['FLOOR_ID_TAKEN', FLOOR_MANAGER_TEXT.idTaken],
  ['FLOOR_LIMIT_REACHED', FLOOR_MANAGER_TEXT.limitReached],
  ['FLOOR_REORDER_MISMATCH', FLOOR_MANAGER_TEXT.listChangedElsewhere],
  ['FLOOR_ID_AMBIGUOUS', FLOOR_MANAGER_TEXT.idAmbiguous],
]);

/** Lỗi ghi tầng → câu người đọc. Mã lạ rơi về `describeError` như `reportPersist` từng làm. */
export function floorErrorSentence(error: unknown): string {
  const wire = readWireError(error);
  const byCode = wire?.code === undefined ? undefined : FLOOR_ERROR_SENTENCE_BY_CODE.get(wire.code);

  if (byCode !== undefined) {
    return byCode;
  }

  if (wire?.status === 404 && wire.resource === 'floor') {
    return FLOOR_MANAGER_TEXT.floorGone;
  }

  return describeError(toAppError(error)).description;
}
