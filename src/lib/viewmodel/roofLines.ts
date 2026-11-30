/**
 * Đường mái máy đọc từ PDF vector (NO-670) → chữ và nét cho thẻ hình của màn "Duyệt bộ hồ sơ" (NO-692).
 *
 * Thuần: không React. Đây là BẰNG CHỨNG của máy, chỉ để xem — không chỗ nào ở đây thành quyết định của người
 * duyệt, và view không bao giờ tô nó bằng xanh "đã xác minh" (A5).
 */

import type { RoofLines } from '@/api/schemas/drawingSet';
import { formatNumber } from '@/lib/format/number';

export type RoofLineKind = RoofLines['lines'][number]['kind'];

/** Một phần của câu tóm tắt, kèm loại để view vẽ mẫu nét cạnh chữ (chú giải). */
export interface RoofLinePart {
  readonly kind: RoofLineKind;
  readonly text: string;
}

export interface RoofLinesVm {
  /** "Đường mái máy đọc" — mở đầu câu và nhãn của hình phủ. */
  readonly title: string;
  readonly parts: readonly RoofLinePart[];
  /** Các phần nối bằng dấu phẩy; "không thấy đường nào" khi mọi số đếm bằng 0. */
  readonly summary: string;
  /** Câu phụ (máy đoán mái bốn dốc, chỉ vẽ một phần); rỗng khi không có. */
  readonly note: string;
  /** Câu đầy đủ cho trình đọc màn hình. */
  readonly label: string;
  /** Đầu mút theo tỉ lệ khung hình (0..1, gốc trên-trái), như trên dây. */
  readonly lines: RoofLines['lines'];
}

const KIND_NAMES: Readonly<Record<RoofLineKind, string>> = {
  hip: 'bờ chảy',
  valley: 'khe mái',
  ridge: 'bờ nóc',
};
const TITLE = 'Đường mái máy đọc';
const NONE = 'không thấy đường nào';

const count = (value: number): string => formatNumber(value, { fractionDigits: 0 });

export function roofLinesOf(roofLines: RoofLines | undefined): RoofLinesVm | null {
  if (roofLines === undefined) return null;
  const totals: readonly [RoofLineKind, number][] = [
    ['hip', roofLines.hips],
    ['valley', roofLines.valleys],
    ['ridge', roofLines.ridges],
  ];
  const parts = totals
    .filter(([, total]) => total > 0)
    .map(([kind, total]) => ({ kind, text: `${count(total)} ${KIND_NAMES[kind]}` }));
  const total = roofLines.hips + roofLines.valleys + roofLines.ridges;
  const notes = [
    roofLines.hint === 'hip' ? 'Máy đoán mái bốn dốc.' : '',
    // Máy chủ gửi tối đa 64 đường còn số đếm là tổng thật: nói ra để hình phủ không bị đọc là đủ.
    roofLines.lines.length < total ? `Chỉ vẽ ${count(roofLines.lines.length)} đường.` : '',
  ].filter((text) => text.length > 0);
  const note = notes.join(' ');
  const summary = parts.length === 0 ? NONE : parts.map((part) => part.text).join(', ');

  return {
    title: TITLE,
    parts,
    summary,
    note,
    label: `${TITLE}: ${summary}.${note.length === 0 ? '' : ` ${note}`}`,
    lines: roofLines.lines,
  };
}
