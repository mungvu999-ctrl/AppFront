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

import type { CropRect } from '@/api/schemas/drawingSet';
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

/** Vùng `crop` theo điểm ảnh gốc, và `viewBox` SVG chỉ lộ đúng vùng ấy (mặc định `xMidYMid meet` = `object-contain`). */
function cropBoxOf(crop: CropRect, size: Size) {
  const x = crop.xRatio * size.width;
  const y = crop.yRatio * size.height;
  const width = crop.widthRatio * size.width;
  const height = crop.heightRatio * size.height;

  return { x, y, width, height, viewBox: `${String(x)} ${String(y)} ${String(width)} ${String(height)}` };
}

export interface ViewImageProps {
  readonly alt: string;
  /** Ảnh `src` là CẢ trang; thẻ chỉ hiện vùng `crop` của hình (QA-07: mọi hình cắt từ một tờ trông như thẻ trùng). */
  readonly src: string;
  readonly crop: CropRect;
  readonly roof: RoofLinesVm | null;
}

export function ViewImage({ alt, crop, roof, src }: ViewImageProps) {
  const [size, setSize] = useState<Size | null>(null);
  const box = size === null ? null : cropBoxOf(crop, size);

  return (
    <div className="relative h-40 w-full overflow-hidden rounded-md bg-bg-sunken">
      {/* Ảnh gốc giữ tên cho trình đọc màn hình và báo kích thước; khi đã biết khung thì hình cắt bên dưới thay nó. */}
      <img
        alt={alt}
        className={box === null ? 'h-full w-full object-contain' : 'h-full w-full object-contain opacity-0'}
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
      {box === null || size === null ? null : (
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" viewBox={box.viewBox}>
          <image height={size.height} href={src} width={size.width} />
        </svg>
      )}
      {roof === null || box === null || roof.lines.length === 0 ? null : (
        <svg
          aria-label={roof.label}
          className="pointer-events-none absolute inset-0 h-full w-full"
          role="img"
          viewBox={box.viewBox}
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
              // Nét mái theo tỉ lệ khung của hình (máy đọc trong `crop`), không theo cả trang.
              x1={box.x + line.x1 * box.width}
              x2={box.x + line.x2 * box.width}
              y1={box.y + line.y1 * box.height}
              y2={box.y + line.y2 * box.height}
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
