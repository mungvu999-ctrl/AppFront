/**
 * Nhãn tiếng Việt của một dòng nhật ký.
 *
 * `UserActivity.kind` là MÃ máy đọc (`'floor.upload'`), và schema nói thẳng rằng câu tiếng
 * Việt là việc của tầng trình bày — nên bảng này sống ở đây chứ không ở `src/api`. Một mã
 * chưa có trong bảng rơi về `USER_MANAGEMENT_TEXT.activityFallback` thay vì in mã
 * máy ra cho người đọc.
 *
 * Đủ 29 `kind` của `ActivityKind` (`apps/api/access/kinds.py:21-47`) — FIX-098/NO-099.
 * Bảng cũ chỉ khai 11 mã và phần lớn không khớp `ActivityKind` nào (`'wall.edit'`,
 * `'room.edit'`… chưa từng là mã BE ghi), nên mọi dòng nhật ký thật rơi về
 * `USER_MANAGEMENT_TEXT.activityFallback` thay vì có nhãn riêng — đó là NO-099.
 */
export const ACTIVITY_KIND_LABELS: Readonly<Record<string, string>> = Object.freeze({
  'floor.upload': 'Tải bản vẽ',
  'floor.upload_complete': 'Hoàn tất tải bản vẽ',
  'floor.drawing_remove': 'Gỡ bản vẽ',
  'floor.create': 'Tạo tầng',
  'floor.delete': 'Xoá tầng',
  'floor.edit': 'Sửa tầng',
  'floor.reorder': 'Sắp lại thứ tự tầng',
  'project.create': 'Tạo dự án',
  'project.update': 'Sửa dự án',
  'project.delete': 'Xoá dự án',
  'project.settings_update': 'Sửa cài đặt dự án',
  'member.add': 'Thêm thành viên',
  'member.remove': 'Gỡ thành viên',
  'member.role_change': 'Đổi vai thành viên',
  'version.restore': 'Khôi phục phiên bản',
  'version.label': 'Đặt nhãn phiên bản',
  'rules.config_update': 'Sửa cấu hình luật',
  'user.role_change': 'Đổi vai người dùng',
  'user.disable': 'Vô hiệu hoá người dùng',
  'user.enable': 'Bật lại người dùng',
  'user.delete': 'Xoá người dùng',
  'user.invite': 'Mời người dùng',
  'user.invite_resend': 'Gửi lại lời mời',
  'model.activate': 'Kích hoạt mô hình',
  'model.upload': 'Tải lên mô hình',
  'dataset.create': 'Tạo bộ dữ liệu',
  'dataset.build': 'Dựng bộ dữ liệu',
  'training.create': 'Tạo lượt huấn luyện',
  'training.cancel': 'Huỷ lượt huấn luyện',
});
