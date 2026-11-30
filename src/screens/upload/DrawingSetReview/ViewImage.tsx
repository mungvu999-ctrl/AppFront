/**
 * Ảnh của một hình trên thẻ duyệt, cùng đường mái máy đọc vẽ phủ lên (NO-692) — VIEW THUẦN.
 *
 * Ảnh dùng `object-contain` trong hộp cao cố định nên có viền thừa hai bên hoặc trên dưới. Hình phủ SVG lấy
 * `viewBox` theo kích thước gốc của ảnh và mặc định `xMidYMid meet` — đúng phép đặt của `object-contain` — nên
 * nét trùng vùng ảnh thật chứ không trùng cả hộp. Chưa biết kích thước gốc (ảnh chưa tải) thì chưa vẽ nét.
 *
 * Đây là đầu ra của máy, chỉ để xem: không tương tác, không bao giờ xanh "đã xác minh" (A5), không màu nhấn (A2).
 */

import { Fragment, useState } from 'react';

import { Badge } from '@/components/ui/Badge';
import type { RoofLineKind, RoofLinesVm } from '@/lib/viewmodel/roofLines';

const MACHINE_MARK = 'Máy đề xuất';

/** Màu theo loại nét; khe mái thêm nét đứt để không chỉ phân biệt bằng màu. */
const LINE_STYLE: Readonly<
  Record<RoofLineKind, { readonly className: string; readonly dash?: string }>
> = {
  hip: { className: 'stroke-state-attention' },
  valley: { className: 'stroke-text-secondary', dash: '4 3' },
  ridge: { className: 'stroke-text-primary' },
};

interface Size {
  readonly width: number;
  readonly height: number;
}

export interface ViewImageProps {
  readonly alt: string;
  readonly src: string;
  readonly roof: RoofLinesVm | null;
}

export function ViewImage({ alt, roof, src }: ViewImageProps) {
  const [size, setSize] = useState<Size | null>(null);

  return (
    <div className="relative h-40 w-full">
      <img
        alt={alt}
        className="h-full w-full rounded-md bg-bg-sunken object-contain"
        onLoad={(event) => {
          const { naturalHeight, naturalWidth } = event.currentTarget;

          setSize(
            naturalWidth > 0 && naturalHeight > 0
              ? { width: naturalWidth, height: naturalHeight }
              : null,
          );
        }}
        src={src}
      />
      {roof === null || size === null || roof.lines.length === 0 ? null : (
        <svg
          aria-label={roof.label}
          className="pointer-events-none absolute inset-0 h-full w-full"
          role="img"
          viewBox={`0 0 ${String(size.width)} ${String(size.height)}`}
        >
          {roof.lines.map((line, index) => (
            <line
              className={LINE_STYLE[line.kind].className}
              // Thứ tự đường do máy chủ cố định và danh sách chỉ đọc: chỉ số là khoá ổn định.
              key={index}
              strokeDasharray={LINE_STYLE[line.kind].dash}
              strokeLinecap="round"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
              x1={line.x1 * size.width}
              x2={line.x2 * size.width}
              y1={line.y1 * size.height}
              y2={line.y2 * size.height}
            />
          ))}
        </svg>
      )}
    </div>
  );
}

/** Mẫu nét nhỏ cạnh chữ, làm chú giải cho màu của hình phủ. */
function Swatch({ kind }: { readonly kind: RoofLineKind }) {
  const style = LINE_STYLE[kind];

  return (
    <svg aria-hidden="true" className="inline-block h-2 w-4 align-middle" viewBox="0 0 16 8">
      <line
        className={style.className}
        strokeDasharray={style.dash}
        strokeWidth={2}
        x1={1}
        x2={15}
        y1={4}
        y2={4}
      />
    </svg>
  );
}

/** "Đường mái máy đọc: 2 bờ chảy, 1 bờ nóc" kèm chip "Máy đề xuất". */
export function RoofLinesText({ roof }: { readonly roof: RoofLinesVm }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-[13px] text-text-secondary">
      <p>
        {roof.title}:{' '}
        {roof.parts.length === 0
          ? roof.summary
          : roof.parts.map((part, index) => (
              <Fragment key={part.kind}>
                {index === 0 ? null : ', '}
                <span className="whitespace-nowrap">
                  <Swatch kind={part.kind} /> {part.text}
                </span>
              </Fragment>
            ))}
        {roof.note.length === 0 ? null : <span> {roof.note}</span>}
      </p>
      <Badge variant="neutral">{MACHINE_MARK}</Badge>
    </div>
  );
}
