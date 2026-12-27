/** Câu báo và đường dẫn của cầu trang 3D — tách khỏi `index.ts` (trần độ dài file); `index.ts` tái xuất nguyên. */
import { ROUTES } from '@/routes/paths';

export const BRIDGE_SESSION_ERROR = 'Phiên đăng nhập đã hết. Đăng nhập lại rồi mở lại mô hình 3D.';
export const BRIDGE_NOT_FOUND_ERROR = 'Không tìm thấy dự án này, hoặc bạn chưa được thêm vào dự án.';
export const BRIDGE_LOAD_ERROR = 'Không tải được mô hình của dự án. Bấm Thử lại hoặc tải lại trang.';
export const BRIDGE_EMPTY_ERROR = 'Dự án chưa có mô hình để mở trong 3D.';

/** Câu khi lượt gửi N16 hỏng mà không có dải khối nào nêu lý do. */
export const BRIDGE_SAVE_FAILED = 'Lưu thất bại. Kiểm tra mạng rồi sửa tiếp để thử lại.';

/** Trường tầng không bao giờ gửi được nữa (máy chủ từ chối hẳn, người khác đăng nhập): đã rút khỏi hàng chờ. */
export const floorChangeDroppedOf = (name: string): string =>
  `Chưa lưu được tên, chiều cao, cao độ của tầng "${name}" nên thay đổi này đã bỏ. Tải lại trang để xem bản trên máy chủ.`;

/** Mất mạng: bản sửa còn chờ trong bộ nhớ trang, cầu tự gửi khi có mạng — editor không được báo "đã lưu". */
export const BRIDGE_OFFLINE = 'Đang ngoại tuyến, sẽ lưu khi có mạng.';

/** Câu báo MỖI lần cho phần sửa máy chủ chưa nhận (`unsavedEditsOf`): phần ấy vừa được đặt về như cũ. */
export const unsavedNoticeOf = (labels: readonly string[]): string =>
  `Chưa lưu được: ${labels.join(', ')} — đã đặt về như cũ.`;

/** Câu ném cho editor khi tầng bị khối (409/422/403) — lý do đầy đủ + "Tải lại tầng" ở thẻ trang. */
export const BRIDGE_SAVE_BLOCKED = 'Tầng này chưa lưu được lên máy chủ. Xem thẻ ở góc trên để tải lại tầng.';

/** L3a-01: phiên hết giữa chừng — có sửa đang chờ thì nói rõ là CHƯA lưu. */
export const SESSION_LOST_UNSAVED = 'Phiên đăng nhập đã hết — thay đổi vừa rồi CHƯA được lưu. Đăng nhập lại rồi làm lại phần đó.';
export const SESSION_LOST = 'Phiên đăng nhập đã hết — sửa lúc này sẽ không được lưu. Đăng nhập lại để sửa tiếp.';

/** C4/A2-07: "Tải lại tầng" bỏ phần sửa chưa lưu — hỏi trước. */
export const RELOAD_CONFIRM_TITLE = 'Tải lại tầng từ máy chủ?';
export const RELOAD_CONFIRM_BODY = 'Các thay đổi chưa lưu của tầng này sẽ bị bỏ, mô hình quay về bản đang lưu trên máy chủ.';
/** C4/A2-02: xoá từ một phần năm số đối tượng của tầng trở lên — hỏi trước (cổng `PASCAL_MASS_DELETE`). */
export const MASS_DELETE_TITLE = 'Xoá nhiều đối tượng cùng lúc?';
export const massDeleteBodyOf = (count: number): string =>
  `${String(count)} đối tượng sẽ bị xoá khỏi tầng này và lưu lên máy chủ. Sau khi xoá không hoàn tác được bằng Ctrl+Z.`;

/** Đường đăng nhập lại, xong thì quay về đúng mô hình 3D của dự án (`/3d` chuyển sang trang này). */
export const loginHrefOf = (projectId: string): string =>
  `${ROUTES.login}?next=${encodeURIComponent(ROUTES.project.viewer(projectId))}`;
