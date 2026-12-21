/**
 * Nhãn và câu của màn Xuất — thứ duy nhất màn này tự viết. Tách khỏi `useExportPanel.ts` (K19) để tệp đó không dài thêm.
 */
import type { ExportFormatId } from './types';

/** Đuôi tệp của từng định dạng, hiện bằng chữ đều. */
export const EXTENSION_LABEL: Readonly<Record<ExportFormatId, string>> = Object.freeze({
  glb: 'Mô hình 3D, bản rút gọn (.glb)',
  pdf: 'Hồ sơ PDF (.pdf)',
  image: 'Ảnh mặt bằng (.png)',
  'spatial-json': 'Dữ liệu dự án (.json)',
});

/** K19: thẻ `.glb` khi có đường xuất đầy đủ ở trang 3D (`UseExportPanelOptions.onOpenFullGlb`). */
export const FULL_GLB_EXTENSION_LABEL = 'Mô hình 3D đầy đủ (.glb)';
export const FULL_GLB_AUDIENCE =
  'Mô hình ba chiều như bản xem 3D: vật liệu, mái, cầu thang và đồ nội thất thật. Tệp tải về từ trang 3D.';

/**
 * Mỗi định dạng dành cho ai, bằng tiếng thường.
 *
 * Một câu, nói về NGƯỜI nhận tệp chứ không nói về công nghệ: người đọc màn này
 * đang chọn gửi cho ai, không đang chọn một phần mở rộng.
 */
export const AUDIENCE_SENTENCE: Readonly<Record<ExportFormatId, string>> = Object.freeze({
  glb: 'Mô hình ba chiều không vật liệu, đồ nội thất là hộp. Cần mô hình đầy đủ thì xuất ở bước Mô hình 3D.',
  pdf: 'Hồ sơ in cho người duyệt hồ sơ và người mang bản vẽ ra công trường.',
  image: 'Ảnh mặt bằng cho người làm bản trình bày và người gửi kèm thư.',
  'spatial-json': 'Toàn bộ dữ liệu của dự án, cho người viết công cụ và người nối sang hệ khác.',
});

/** Tên bước, dịch từ pha thật của worker. Hai pha, đúng hai. */
export const PHASE_STEP_LABEL: Readonly<Record<'build' | 'encode', string>> = Object.freeze({
  build: 'Đang dựng hình',
  encode: 'Đang mã hoá',
});

/**
 * Đơn vị của số đếm, theo từng pha.
 *
 * Đặc tả ví dụ "12/40 phòng", nhưng worker **không** đếm phòng: pha dựng hình
 * đếm tường + phòng + nội thất, pha mã hoá đếm từng phần lưới. Viết "phòng" là
 * nói sai một con số đúng, nên đơn vị ở đây theo đúng thứ worker đếm.
 */
export const PHASE_COUNT_UNIT: Readonly<Record<'build' | 'encode', string>> = Object.freeze({
  build: 'đối tượng',
  encode: 'phần',
});

/**
 * Nơi tệp xuất hiện sau khi xuất xong. Không nhắc "danh sách dưới đây": trước lượt xuất đầu
 * tiên chưa có danh sách nào (BUG-446); giới hạn phiên làm việc do chính khối "Tệp đã xuất" nói.
 */
export const DESTINATION_CAPTION = 'Tệp tải về thư mục tải xuống của trình duyệt.';

/** UX-05: hồ sơ PDF là tệp .pdf thật, tải về như GLB và JSON. */
export const PDF_DESTINATION_CAPTION = DESTINATION_CAPTION;

/** Vì sao hồ sơ PDF mới đếm được trang mà chưa tải về được. */
export const PDF_NOTICE_CAPTION =
  'Chưa xuất được PDF lúc này. Hãy chọn mô hình 3D hoặc dữ liệu dự án.';

/** Vì sao chưa chụp được ảnh. */
export const IMAGE_NOTICE_CAPTION =
  'Chưa xuất được ảnh từ màn này. Mở mô hình 3D để chụp ảnh, hoặc chọn mô hình 3D hoặc dữ liệu dự án.';

/** Gợi ý duy nhất có thật khi một lượt xuất hỏng: hạ mức chi tiết rồi thử lại. */
export const ERROR_HINT = 'Thử hạ mức chi tiết xuống mức gọn hơn rồi xuất lại.';

/** Câu thay cho một lỗi không có mô tả riêng. */
export const ERROR_FALLBACK = 'Không xuất được tệp lần này.';
