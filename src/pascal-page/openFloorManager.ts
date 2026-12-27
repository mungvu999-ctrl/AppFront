/**
 * NO-1178: trang 3D không thêm, xoá hay đổi thứ tự tầng được (không có lượt gọi máy chủ nào cho việc ấy) — chỗ của
 * các nút cũ mở màn Quản lý tầng. Chèn vào giao diện vendor bởi `scripts/pascal-vi/behaviour.mjs`.
 */
import { ROUTES } from '@/routes/paths';

export function openFloorManager(): void {
  const projectId = new URLSearchParams(window.location.search).get('project');
  if (projectId !== null) window.location.assign(ROUTES.project.floors(projectId));
}
