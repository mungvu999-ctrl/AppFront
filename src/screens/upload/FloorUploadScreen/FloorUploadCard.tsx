/**
 * Một thẻ tầng — đơn vị mà danh sách lặp qua.
 *
 * ## Lỗi của một tệp dừng lại trong thẻ của nó
 *
 * `row.error` vẽ ra một `InlineAlert` **bên trong** thẻ. Không có hộp thoại nào
 * cho một tệp hỏng, và không có nhánh nào để lỗi ấy leo lên trạng thái của cả
 * màn: bảy trạng thái của A11 đến qua `props.state`, không qua đây.
 *
 * ## Không tự chọn màu theo `status`
 *
 * Huy hiệu lấy `row.statusVariant`. Một tệp ghép tự động từ tên tệp là đầu ra
 * của máy, nên hook trả `'attention'` chứ không phải xanh — A5 nói xanh "đã xác
 * minh" chỉ đánh dấu việc người duyệt. Thẻ này không được đoán lại điều đó.
 *
 * ## Hai con số thô duy nhất
 *
 * `row.percent` cho chiều rộng thanh 2px, và `row.revealDelayMs` cùng
 * `row.revealDurationMs` cho lúc thẻ hiện ra. Mọi thứ khác đã là chuỗi tiếng
 * Việt dựng sẵn ở hook (A15).
 */

import { useEffect, useRef, useState } from 'react';
import { clsx } from 'clsx';
import { MoreHorizontal, RotateCcw, Trash2, X } from 'lucide-react';

import { InlineAlert } from '@/components/feedback/InlineAlert';
import { motion } from '@/components/motion';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Checkbox } from '@/components/ui/Checkbox';
import { IconButton } from '@/components/ui/IconButton';
import { Select } from '@/components/ui/Select';

import { FloorUploadCropThumb } from './FloorUploadCropThumb';
import { SheetGlyph } from './FloorUploadGlyphs';
import type { FloorUploadActions, FloorUploadRowModel } from './types';

/** Nhãn trường. Chiều cao tầng = sàn đến sàn (`heightMm`: tầng trên đứng ở cao độ + chiều cao này). */
const LABEL_ELEVATION = 'Cao độ sàn';
const LABEL_HEIGHT = 'Chiều cao tầng';
const LABEL_HEIGHT_NOTE = '(sàn đến sàn)';
const LABEL_CONFIRM_PREFIX = 'Đã xác nhận là';
const LABEL_REASSIGN = 'Gán cho tầng khác';
const LABEL_PAGE_PICKER = 'Chọn trang';
const LABEL_CAD_PILL = 'Bản vẽ CAD · độ chính xác cao';
const LABEL_MENU_PREFIX = 'Tuỳ chọn của tầng';
const LABEL_UPLOAD_FOR_FLOOR = 'Tải bản vẽ cho tầng này';
const LABEL_PICK_OTHER = 'Chọn tệp khác';
const LABEL_CANCEL = 'Huỷ';
const LABEL_RETRY = 'Thử lại';
const LABEL_DISMISS = 'Đóng';

/** Lớp dùng chung của một mục trong bảng tuỳ chọn. */
const MENU_ITEM_CLASSES =
  'flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] ' +
  'hover:bg-bg-hover focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2';

export interface FloorUploadCardProps {
  readonly row: FloorUploadRowModel;
  readonly isCollapsed: boolean;
  readonly isReadOnly: boolean;
  readonly actions: FloorUploadActions;
  /** Giá trị `accept` của ô chọn tệp. */
  readonly acceptAttribute?: string;
  /** Danh sách giữ tham chiếu tới từng thẻ để cuộn tới đúng tầng bị chặn. */
  readonly registerCard: (floorId: string, element: HTMLElement | null) => void;
}

/** Chip "Bản vẽ CAD" — hiện theo cờ của hook, thẻ không bao giờ tự đọc đuôi tệp. */
function CadPill() {
  return (
    <span className="inline-flex h-[22px] items-center rounded-md bg-bg-sunken px-2 text-[12px] text-text-secondary">
      {LABEL_CAD_PILL}
    </span>
  );
}

/**
 * Bảng tuỳ chọn của một thẻ.
 *
 * Esc đóng nó (A12). Phím bắt bằng `onKeyDown` trên chính khối này chứ không
 * phải `addEventListener` toàn cục — R-72 cấm cái sau, và một lớp phủ gọn trong
 * một thẻ thì chưa tới mức cần sổ đăng ký phím tắt.
 */
function CardMenu({
  row,
  actions,
  isOpen,
  setOpen,
}: {
  row: FloorUploadRowModel;
  actions: FloorUploadActions;
  isOpen: boolean;
  setOpen: (update: (open: boolean) => boolean) => void;
}) {
  const fileId = row.file === null ? null : row.file.id;
  const canRemove = row.canRemoveFile && row.removeLabel !== null;

  // Không mục nào để chọn (bản vẽ có sẵn trên máy chủ) thì không có nút: một nút
  // mở ra bảng rỗng là lời hứa không giữ (B-V4-07).
  if (fileId === null || !(row.canCancelUpload || row.canRetryUpload || canRemove)) {
    return null;
  }

  const close = (): void => setOpen(() => false);

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && isOpen) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <IconButton
        // Trình đọc màn hình nghe được bảng đang mở hay đóng (B-V4-07).
        aria-expanded={isOpen}
        aria-label={`${LABEL_MENU_PREFIX} ${row.name}`}
        icon={<MoreHorizontal />}
        isActive={isOpen}
        onClick={() => setOpen((open) => !open)}
        size="sm"
      />

      {isOpen && (
        <div className="absolute right-0 top-full z-10 mt-1 flex min-w-[180px] flex-col rounded-lg border border-border-default bg-bg-surface p-1">
          {row.canCancelUpload && (
            <button
              className={clsx(MENU_ITEM_CLASSES, 'text-text-primary')}
              onClick={() => {
                actions.onCancelUpload(fileId);
                close();
              }}
              type="button"
            >
              <X aria-hidden="true" className="h-4 w-4" />
              {LABEL_CANCEL}
            </button>
          )}
          {row.canRetryUpload && (
            <button
              className={clsx(MENU_ITEM_CLASSES, 'text-text-primary')}
              onClick={() => {
                actions.onRetryUpload(fileId);
                close();
              }}
              type="button"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              {LABEL_RETRY}
            </button>
          )}
          {canRemove && (
            <button
              className={clsx(MENU_ITEM_CLASSES, 'text-state-violation-text')}
              onClick={() => {
                actions.onRemoveFile(fileId);
                close();
              }}
              type="button"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
              {row.removeLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Thanh 2px chạy dọc mép dưới thẻ — tiến trình có số đo, không phải vòng xoay. */
function ProgressRail({ row }: { row: FloorUploadRowModel }) {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden bg-bg-sunken"
      >
        <div
          className="h-full origin-left bg-accent transition-transform duration-instant"
          style={{ transform: `scaleX(${String(row.percent / 100)})` }}
        />
      </div>
      {/* Thanh tiến độ phải mang giá trị (ARIA 1.2, BUG-533), không chỉ một nhãn. */}
      <span
        aria-label={row.progressAriaLabel}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={row.percent}
        className="sr-only"
        role="progressbar"
      >
        {row.percentLabel}
      </span>
    </>
  );
}

export function FloorUploadCard({
  row,
  isCollapsed,
  isReadOnly,
  actions,
  acceptAttribute,
  registerCard,
}: FloorUploadCardProps) {
  const cardRef = useRef<HTMLLIElement | null>(null);
  const pickerRef = useRef<HTMLInputElement | null>(null);
  // Bảng tuỳ chọn mở thì hàng nổi trên hàng kế: hàng là một ngữ cảnh xếp chồng (`panel-rise` giữ
  // `transform`), nên `z-10` của bảng không thoát ra được (BUG-526).
  const [isMenuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    registerCard(row.floorId, cardRef.current);

    return () => {
      registerCard(row.floorId, null);
    };
  }, [registerCard, row.floorId]);

  const file = row.file;
  const canPickPage = file !== null && file.pageOptions.length > 0 && !isReadOnly;
  // Tệp hỏng: thẻ mời chọn tệp khác ngay tại tầng, tệp mới thay tệp hỏng (U29).
  const isFileBroken = file !== null && row.status === 'error';
  const pickerLabel = isFileBroken ? LABEL_PICK_OTHER : LABEL_UPLOAD_FOR_FLOOR;

  return (
    <li
      className={clsx(
        // Một hàng trong khung "Bản vẽ theo tầng", không phải thẻ nổi: khung đã là cái hộp duy nhất.
        'animate-panel-rise motion-reduce:animate-none relative bg-bg-surface py-4',
        isMenuOpen && 'z-30',
        'flex flex-col gap-3',
      )}
      data-floor-id={row.floorId}
      ref={cardRef}
      style={{
        animationDelay: `${String(row.revealDelayMs)}ms`,
        animationDuration: `${String(row.revealDurationMs)}ms`,
      }}
    >
      {/* Wraps, and the text keeps a floor: at 375 px the badge drops under the thumbnail instead of
          squeezing the floor name to "Tầng t…" and the subtitle to five lines (BUG-261). */}
      <div className="flex w-full min-w-0 items-start gap-4">
        <motion.div
          className={clsx(
            'flex shrink-0 items-center justify-center rounded-lg border border-border-default bg-bg-sunken',
            isCollapsed ? 'h-[72px] w-24' : 'h-20 w-28',
          )}
          {...(file === null ? {} : { layoutId: `floor-upload-thumb-${file.id}` })}
        >
          {/* Tệp lỗi (rỗng, không phải ảnh thật) không vẽ <img>: trình duyệt chỉ hiện biểu tượng ảnh vỡ (BUG-35). */}
          {file?.previewUrl && file.crop && !isFileBroken ? (
            <FloorUploadCropThumb boxAspect={isCollapsed ? 96 / 72 : 112 / 80} crop={file.crop} src={file.previewUrl} />
          ) : file?.previewUrl && !isFileBroken ? (
            <img alt="" className="h-full w-full rounded-lg bg-bg-surface object-contain" src={file.previewUrl} />
          ) : (
            <SheetGlyph />
          )}
        </motion.div>

        {/* Tên + trạng thái trên một dòng, thông số và nút xếp dưới: hàng không vỡ ở 1024/768. */}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="truncate text-heading text-text-primary" title={row.name}>{row.name}</h3>
            <Badge className="shrink-0" variant={row.statusVariant}>
              {row.status === 'uploading' ? `${row.statusLabel} ${row.percentLabel}` : row.statusLabel}
            </Badge>
            <div className="ml-auto shrink-0">
              <CardMenu actions={actions} isOpen={isMenuOpen} row={row} setOpen={setMenuOpen} />
            </div>
          </div>
          <p className="flex flex-wrap gap-x-4 text-body-sm text-text-secondary">
            <span className="whitespace-nowrap">
              {LABEL_ELEVATION} <span className="text-text-primary">{row.elevationLabel}</span>
            </span>
            <span className="whitespace-nowrap">
              {LABEL_HEIGHT} <span className="text-text-primary">{row.storeyHeightLabel}</span>{' '}
              {LABEL_HEIGHT_NOTE}
            </span>
          </p>
          {file !== null && (
            <p className="truncate text-body-sm text-text-secondary" title={file.summaryLine}>{file.summaryLine}</p>
          )}
          {(file === null || isFileBroken) && !isReadOnly && actions.onFilesForFloor !== undefined && (
            <div className="pt-1">
              <input
                accept={acceptAttribute}
                aria-label={`${pickerLabel} ${row.name}`}
                className="sr-only"
                onChange={(event) => {
                  const chosen = event.target.files;

                  if (chosen !== null && chosen.length > 0) {
                    actions.onFilesForFloor?.(row.floorId, [...chosen]);
                  }

                  event.target.value = '';
                }}
                ref={pickerRef}
                tabIndex={-1}
                type="file"
              />
              <Button onClick={() => pickerRef.current?.click()} size="sm" type="button" variant="secondary">
                {pickerLabel}
              </Button>
            </div>
          )}
        </div>
      </div>

      {(row.autoMatchHint !== null ||
        (file !== null && file.isCadBranch) ||
        row.reassignOptions.length > 0 ||
        row.canSplitSheet === true ||
        canPickPage) && (
        <div className={clsx('flex w-full max-w-[400px] flex-col gap-2', !isCollapsed && 'pl-32')}>
          {file !== null && file.isCadBranch && <CadPill />}

          {row.autoMatchHint !== null && (
            <p className="text-caption text-state-attention-text">{row.autoMatchHint}</p>
          )}

          {/* Cảnh báo "đúng tầng" được gỡ ngay tại tầng: tích là xác nhận, không tải lại tệp. */}
          {row.isAutoMatched && file !== null && !isReadOnly && actions.onConfirmMatch !== undefined && (
            <Checkbox
              label={`${LABEL_CONFIRM_PREFIX} ${row.name}`}
              onChange={(checked) => {
                if (checked) actions.onConfirmMatch?.(file.id);
              }}
              size="sm"
            />
          )}

          {file !== null && row.canSplitSheet === true && actions.onOpenSheetRegions !== undefined && (
            <Button
              className="self-start"
              onClick={() => actions.onOpenSheetRegions?.(file.id)}
              size="sm"
              type="button"
              variant="ghost"
            >
              Tờ này có nhiều tầng
            </Button>
          )}

          {file !== null && row.reassignOptions.length > 0 && (
            <Select.Root
              onChange={(next) => actions.onReassign(file.id, next)}
              options={[...row.reassignOptions]}
              value={row.floorId}
            >
              <Select.Label className="sr-only">{LABEL_REASSIGN}</Select.Label>
              <Select.Trigger options={[...row.reassignOptions]} placeholder={LABEL_REASSIGN} />
              <Select.Content>
                {row.reassignOptions.map((option, index) => (
                  <Select.Item index={index} key={option.value} value={option.value}>
                    {option.label}
                  </Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
          )}

          {canPickPage && file !== null && (
            <Select.Root
              onChange={(next) => actions.onPickPdfPage(file.id, next)}
              options={[...file.pageOptions]}
              {...(file.selectedPage === null ? {} : { value: file.selectedPage })}
            >
              <Select.Label className="sr-only">{LABEL_PAGE_PICKER}</Select.Label>
              <Select.Trigger options={[...file.pageOptions]} placeholder={LABEL_PAGE_PICKER} />
              <Select.Content>
                {file.pageOptions.map((option, index) => {
                  const thumbnail = file.pageThumbnails?.[index];

                  return thumbnail === undefined ? (
                    <Select.Item index={index} key={option.value} value={option.value}>
                      {option.label}
                    </Select.Item>
                  ) : (
                    <Select.Item className="h-auto py-1.5" index={index} key={option.value} value={option.value}>
                      <span className="flex items-center gap-3">
                        <img
                          alt={option.label}
                          // Đủ lớn để nhận ra mặt bằng (U58); 64×80 chỉ thấy vài nét mờ. Cao 128 px để hai
                          // trang trọn vẹn trong trần 300 px của menu, không cắt ảnh trang 2 (UX-36).
                          className="h-32 w-28 shrink-0 rounded border border-border-default bg-bg-surface object-contain"
                          loading="lazy"
                          src={thumbnail}
                        />
                        <span aria-hidden="true">{option.label}</span>
                      </span>
                    </Select.Item>
                  );
                })}
              </Select.Content>
            </Select.Root>
          )}
        </div>
      )}

      {row.error !== null && file !== null && (
        <div className="w-full basis-full">
          <InlineAlert
            action={{
              label: LABEL_DISMISS,
              onClick: () => actions.onDismissError(file.id),
              variant: 'secondary',
            }}
            level="violation"
            message={row.error.sentence}
          />
        </div>
      )}

      {row.status === 'uploading' && <ProgressRail row={row} />}
    </li>
  );
}
