/**
 * K19: thay `ndarray`, `ndarray-pixels`, `ndarray-lanczos` trên trang 3D (alias `NDARRAY_STUB_ALIAS` ở
 * `vite.pascal.aliases.ts`). `@gltf-transform/functions` nhập chúng cho các bước xử lý ảnh; `ndarray-ops` (qua
 * `ndarray-pixels`) dựng hàm bằng `new Function` ngay lúc nạp, mà CSP của editor3d.html cấm (`script-src` không có
 * `unsafe-eval`) → nạp gói ném EvalError, `compactGlb` rơi về tệp chưa thu gọn (151 MB, đo trên f14 21/12).
 * Thu gọn chỉ dùng dedup/weld/quantize/prune, không đụng ảnh; gọi tới các hàm dưới đây là lỗi nói rõ lý do.
 */
const unavailable = (): never => {
  throw new Error('ndarray không có trên trang 3D (gói này sinh mã từ chuỗi, CSP chặn)');
};

export default unavailable;
export const getPixels = unavailable;
export const savePixels = unavailable;
export const lanczos2 = unavailable;
export const lanczos3 = unavailable;
