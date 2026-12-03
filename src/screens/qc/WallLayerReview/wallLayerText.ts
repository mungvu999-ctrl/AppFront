/**
 * Mọi câu người dùng đọc, gom một chỗ.
 *
 * Viết thẳng tiếng Việt như mọi màn khác của repo (`src/i18n/vi.json` là từ
 * điển kiểm tra, không phải bảng dịch lúc chạy). Chữ thường kiểu câu theo A6,
 * trừ mã tường và tên phím — hai ngoại lệ A6 cho phép.
 */
export const WALL_LAYER_TEXT = {
  /*
   * Bốn câu dưới đây từng TRÔI khỏi `src/i18n/vi.json`: mã nói một đằng, từ
   * điển kiểm tra nói một nẻo, và không cổng nào bắt được vì `vi.json` không
   * phải bảng dịch lúc chạy. Bản trong từ điển là bản khớp đặc tả, nên mã đi
   * theo từ điển — xem `vi.json#wallLayerReview.state`.
   */
  emptyNotice:
    'Chưa phát hiện được đoạn tường nào ở tầng này. Bạn có thể vẽ tường thủ công bằng phím W, hoặc quay lại bước Xử lý để chạy nhận dạng lại.',
  viewerRoleNotice:
    'Bạn đang xem với vai người xem, nên không duyệt hay sửa được đoạn tường nào. Nhờ người có quyền sửa dự án duyệt giúp.',
  mergeLabel: 'Nối đoạn',
  mergeDescription: 'Nối hai đoạn tường đang chọn thành một.',
  /** Nhãn ô đánh dấu bật/tắt tim tường (BC-17). */
  /** Nhãn khối điều hướng tầng của panel trái (BC-05). */
  floorNavLabel: 'Tầng của bản vẽ',
  /** Nhãn nút thu gọn / mở lại hai panel (BT-16). */
  collapsePanelsLabel: 'Thu gọn hai panel',
  expandPanelsLabel: 'Mở lại hai panel',
  shortcutNext: 'Xuống tường tiếp theo.',
  shortcutPrevious: 'Lên tường phía trên.',
  /*
   * `shortcutApprove` đã BỊ XOÁ, không phải bỏ quên.
   *
   * Nó mô tả một phím duyệt chưa từng được đăng ký: `rg 'shortcutApprove'`
   * chỉ ra đúng một chỗ khai và không một `useShortcut` nào dùng. Đặc tả không
   * đòi phím duyệt, và `Enter` trên nút "Duyệt đoạn này" đang có tiêu điểm đã
   * là đường bàn phím đúng (xem ghi chú "Bàn phím" ở đầu file) — nên chỗ sửa
   * là xoá câu mô tả, không phải dựng thêm một phím để câu mô tả có việc.
   * Khoá `wallLayerReview.shortcuts.approve` trong `vi.json` để nguyên: lượt
   * này chỉ được THÊM khoá vào từ điển, không được xoá.
   */
  shortcutDelete: 'Xoá đoạn tường đang chọn.',
  shortcutUndo: 'Hoàn tác thao tác gần nhất.',
  shortcutRedo: 'Làm lại thao tác vừa hoàn tác.',
  /** U43: mỗi phím 1/2/3 ghi đúng số mm của nó, không ba dòng giống nhau. */
  shortcutThickness: (mm: number): string => `Đặt độ dày ${mm} mm cho đoạn tường đang chọn, hoặc cho nét đang vẽ.`,
  shortcutTool: 'Vẽ tường.',
  shortcutToolSelect: 'Công cụ chọn.',
  shortcutToolMeasure: 'Công cụ đo.',
  shortcutToolSplit: 'Tách đoạn tường.',
  shortcutArrowNext: 'Chọn dòng kế tiếp trong danh sách.',
  shortcutArrowPrevious: 'Chọn dòng phía trên trong danh sách.',
  shortcutApproveNext: 'Duyệt đoạn đang chọn rồi sang đoạn chưa duyệt kế tiếp.',
} as const;
