import type { PascalScene } from '@/lib/pascal/types';

/** NO-1178 — câu khi một lượt sửa 3D (hoàn tác, dán, công cụ…) đổi danh sách tầng: từ chối cả lượt. */
export const FLOOR_LIST_BLOCKED =
  'Không thêm, xoá hay đổi thứ tự tầng trong 3D được. Mô hình đã trở về như cũ. Mở Quản lý tầng để làm việc này.';

const floorListOf = (scene: PascalScene): string =>
  Object.values(scene.nodes)
    .flatMap((node) => (node.type === 'level' ? [`${node.id}:${node.level}`] : []))
    .sort()
    .join();

/**
 * Có tầng thêm, mất hay đổi thứ tự. Tên, chiều cao, cao độ không tính: chúng có đường lưu riêng.
 * Xét trước mọi cổng khác: xoá tầng kéo theo mọi thứ trên nó, câu của món đồ hay hộp "xoá nhiều" sẽ nói sai chuyện.
 */
export const floorListChanged = (previous: PascalScene, next: PascalScene): boolean => floorListOf(previous) !== floorListOf(next);
