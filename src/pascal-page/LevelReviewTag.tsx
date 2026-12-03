/**
 * 3D-03 (nghiệm thu 02/12): bảng tầng góc trái chưa nói tầng nào đã duyệt. Nhãn "Đã duyệt" / "Chưa duyệt" cạnh tên
 * tầng, đếm bằng đúng hàm của Duyệt tầng và Xuất (`pendingReviewTextOf`) trên kho — sửa trong 3D bỏ dấu duyệt (C2) thì
 * nhãn đổi ngay. Chèn vào `floating-level-selector.tsx` bởi `scripts/pascal-ui-patch.mjs`.
 */
import { appFrontIdOf } from '@/lib/pascal/ids';
import { pendingReviewTextOf } from '@/lib/viewmodel/reviewProgress';
import { useStore } from '@/store';

import { levelReviewLabel } from './levelReviewLabel';

export function LevelReviewTag({ levelId }: { readonly levelId: string }) {
  const floorId = appFrontIdOf('level', levelId);
  const pending = useStore((state) =>
    floorId === null || state.spatial === null
      ? undefined
      : pendingReviewTextOf(state.spatial, floorId),
  );
  const label = levelReviewLabel(pending);
  if (label === undefined) return null;
  return (
    // Nằm TRONG nút tầng: chữ nhãn không được đổi tên truy cập của nút ("Tầng 1", không phải "Tầng 1 Chưa duyệt").
    <span
      aria-hidden="true"
      data-level-not-built-tag=""
      data-level-review-tag={pending === null ? 'done' : 'pending'}
      title={label.title}
    >
      {label.text}
    </span>
  );
}
