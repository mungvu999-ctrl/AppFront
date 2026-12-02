/**
 * BUG-78: dưới 1024 px các bảng của trình dựng 3D chen nhau. Khuyên mở trên máy tính; đóng được, không lưu
 * (mở lại trang thì nhắc lại). Ẩn hiện bằng CSS nên không đọc kích thước cửa sổ.
 */
import { useState } from 'react';

export function SmallScreenHint() {
  const [closed, setClosed] = useState(false);
  if (closed) return null;
  return (
    <div
      className="fixed inset-x-3 top-16 z-50 hidden items-center gap-3 rounded-xl border border-[var(--pa-border)] bg-[var(--pa-surface)] p-3 text-[13px] text-[var(--pa-text)] shadow-[var(--pa-shadow-overlay)] max-[1023px]:flex"
      role="note"
    >
      <p className="m-0 flex-1">
        Màn hình này hẹp nên các bảng của trình dựng 3D sẽ chen nhau. Mở trên máy tính (cửa sổ rộng từ 1024 px) để
        sửa mô hình dễ hơn.
      </p>
      <button
        className="min-h-8 shrink-0 rounded-lg border border-[var(--pa-border)] px-3 font-medium hover:bg-[var(--pa-sunken)]"
        onClick={() => setClosed(true)}
        type="button"
      >
        Đã hiểu
      </button>
    </div>
  );
}
