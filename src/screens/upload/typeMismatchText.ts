import type { UploadRejection } from '@/lib/upload/validate';

/** Phần mô tả của lỗi "nội dung không khớp đuôi tệp" (NO-1192), dùng chung cho màn tải một tệp và màn tải cả bộ. */
export function typeMismatchText({ actual, extension }: Extract<UploadRejection, { kind: 'typeMismatch' }>): string {
  if (actual === undefined) return `nội dung không phải ảnh PNG hay JPEG thật dù đuôi là ${extension}`;
  const right = { PNG: '.png', JPEG: '.jpg', PDF: '.pdf' }[actual];

  return `nội dung là ${actual === 'PDF' ? 'tệp PDF' : `ảnh ${actual}`} nhưng đuôi tệp là ${extension}. Hãy đổi đuôi thành ${right} rồi chọn lại`;
}
