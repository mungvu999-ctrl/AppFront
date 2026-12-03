/** Nhãn cột của bảng tầng — tách khỏi `floorManagerTypes.ts` (trần độ dài file), nguyên văn; `floorManagerTypes.ts` tái xuất. */

/**
 * Tên mười cột: tiêu đề bảng (`FloorTable.tsx`) và nhãn ô của dòng xếp chồng (`FloorTableRow.tsx`)
 * đọc cùng một chỗ. Đặt ở đây vì file component chỉ được xuất hằng nguyên thuỷ (react-refresh).
 */
export const FLOOR_COLUMN_LABELS = {
  handle: 'Đổi thứ tự',
  name: 'Tầng',
  elevation: 'Cao độ',
  height: 'Chiều cao',
  progress: 'Tiến độ',
  /* Bản Z: không còn cột riêng — điểm luật đi trong dòng phụ dưới tên tầng. */
  qc: 'Điểm luật',
  actions: 'Hành động',
} as const;

/**
 * R-5: chú thích công thức của cột "Điểm luật" (tiêu đề cột đọc ở `title`) — trước nhãn là "Điểm chất lượng",
 * trùng với chất lượng ảnh / bước "Kiểm tra chất lượng", và 0% không nói được là điểm luật chạm sàn.
 */
export const FLOOR_QC_SCORE_HINT =
  'Điểm kiểm tra luật = 100 − 8 × lỗi nghiêm trọng − 3 × cảnh báo − 1 × gợi ý, thấp nhất 0. Không phải chất lượng ảnh.';
