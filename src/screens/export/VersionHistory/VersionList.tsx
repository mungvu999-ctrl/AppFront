/**
 * Cột trái của S-33: danh sách phiên bản, mới nhất trên cùng, hàng cao 48.
 *
 * Ba chấm màu diff dùng `DIFF_TONE_TOKENS` (types.ts) qua `style.backgroundColor` — CHẤM là
 * màu ĐẶC, không phải nền 8% (đó là việc của vùng so sánh). Lớp Tailwind alpha kiểu
 * "bg-state-verified slash 8" và "bg-opacity 10" biên dịch ra class chết trên Tailwind 3.4.6
 * của repo này (không alpha-value trong theme), nên mọi màu trạng thái ở đây đi qua `style`,
 * không qua className — xem docblock types.ts.
 */
import { Avatar } from '@/components/ui/Avatar';
import { Badge } from '@/components/ui/Badge';
import { AnimatePresence, motion } from '@/components/motion';
import { durationSeconds } from '@/lib/motion';
import type { MouseEvent } from 'react';

import {
  DIFF_TONE_TOKENS,
  type DiffTone,
  type VersionGroupModel,
  type VersionRowModel,
} from './types';
import { SNAPSHOT_RETRY_LABEL } from './versionHistoryModel';

export interface VersionListProps {
  readonly groups: readonly VersionGroupModel[];
  /** Nạp lại N18 của một hàng hỏng tạm thời; vắng thì không có nút. */
  readonly onRetrySnapshot?: ((versionId: string) => void) | undefined;
  /** Tầng đã sửa sau bản mới nhất — một dòng "Hiện tại" ở đầu danh sách thay cho hàng hiện tại. */
  readonly unsavedNotice?: string | undefined;
}

/** Tên vùng `aria-live` của danh sách — một vùng cho cả danh sách, luôn gắn sẵn. */
const SNAPSHOT_STATUS_LABEL = 'Trạng thái nạp nội dung phiên bản';

const DIFF_DOT_TONES: readonly DiffTone[] = ['added', 'removed', 'changed'];

function VersionDiffDots({ row }: { row: VersionRowModel }) {
  if (row.isCountsLoading === true) {
    return (
      <span
        role="status"
        aria-label="Đang tính số thay đổi"
        className="h-4 w-24 animate-pulse rounded-sm bg-bg-sunken"
      />
    );
  }

  if (row.countsUnavailableLabel !== undefined) {
    return <span className="text-[13px] text-text-tertiary">{row.countsUnavailableLabel}</span>;
  }

  const counts = row.counts;
  const labelByTone: Readonly<Record<DiffTone, string>> = {
    added: counts.addedLabel,
    removed: counts.removedLabel,
    changed: counts.changedLabel,
  };

  return (
    <span
      className="flex flex-wrap items-center gap-x-2 tabular-nums text-[13px] text-text-secondary"
      aria-hidden="true"
    >
      {DIFF_DOT_TONES.map((tone) => (
        <span key={tone} className="flex items-center gap-1">
          <span
            className="h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: DIFF_TONE_TOKENS[tone] }}
          />
          {labelByTone[tone]}
        </span>
      ))}
    </span>
  );
}

function VersionListRow({
  row,
  onRetrySnapshot,
}: {
  readonly row: VersionRowModel;
  readonly onRetrySnapshot?: ((versionId: string) => void) | undefined;
}) {
  const retry = (event: MouseEvent<HTMLButtonElement>): void => {
    // Nút rời DOM khi nạp xong: đưa tiêu điểm về hàng trước, không rơi về `body`.
    event.currentTarget.closest('li')?.focus();
    onRetrySnapshot?.(row.id);
  };

  return (
    <motion.li
      tabIndex={-1}
      layout
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: durationSeconds('fast') }}
      className="flex min-h-12 items-center gap-3 border-b py-1.5 border-border-default px-3"
    >
      <Avatar
        {...(row.avatarUrl !== null ? { src: row.avatarUrl } : {})}
        initials={row.authorInitials}
        alt={row.authorName}
      />
      {/* Two rows, not a right-hand column: the counts beside the note left it ~116 px and it broke onto
          2-3 lines (BUG-100). Time on the label line, counts on their own line under the note. */}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <span className="font-medium tabular-nums text-text-primary">{row.label}</span>
          {row.isCurrent && <Badge variant="neutral">Hiện tại</Badge>}
          {row.tagLabel !== null && <Badge variant="neutral">{row.tagLabel}</Badge>}
          <span className="ml-auto shrink-0 text-[13px] text-text-secondary" title={row.absoluteTimeLabel}>
            {row.relativeTimeLabel}
          </span>
        </div>
        {row.snapshotError !== undefined && onRetrySnapshot !== undefined ? (
          <p className="flex items-center gap-2 truncate text-[13px] text-text-secondary">
            {row.snapshotError}
            <button
              type="button"
              className="shrink-0 text-[13px] font-medium text-text-primary underline"
              aria-label={`${SNAPSHOT_RETRY_LABEL} tải nội dung ${row.label}`}
              onClick={retry}
            >
              {SNAPSHOT_RETRY_LABEL}
            </button>
          </p>
        ) : (
          <p className="line-clamp-2 text-[13px] text-text-secondary" title={row.description}>
            {row.description}
          </p>
        )}
        {row.isMetadataOnly && row.retentionNotice !== null && (
          <p className="text-[12px] text-text-tertiary">{row.retentionNotice}</p>
        )}
        <VersionDiffDots row={row} />
        {row.isCountsLoading === true || row.countsUnavailableLabel !== undefined ? null : (
          <span className="sr-only">{row.counts.ariaLabel}</span>
        )}
      </div>
    </motion.li>
  );
}

export function VersionList({
  groups,
  onRetrySnapshot,
  unsavedNotice,
}: VersionListProps) {
  const failures = groups
    .flatMap((group) => group.rows)
    .flatMap((row) =>
      row.snapshotError === undefined ? [] : [`${row.label}: ${row.snapshotError}`],
    )
    .join('; ');

  return (
    <nav aria-label="Danh sách phiên bản" className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <p role="status" aria-live="polite" aria-label={SNAPSHOT_STATUS_LABEL} className="sr-only">
        {failures}
      </p>
      {unsavedNotice !== undefined && (
        <p className="flex items-start gap-2 border-b border-border-default px-3 py-2 text-[13px] text-text-secondary">
          <Badge variant="neutral" className="shrink-0">Hiện tại</Badge>
          <span>{unsavedNotice}</span>
        </p>
      )}
      {groups.map((group) => (
        <div key={group.id}>
          <h3 className="sticky top-0 z-10 bg-bg-surface px-5 pb-1 pt-3 text-[13px] font-medium text-text-secondary">
            {group.heading}
          </h3>
          <ul>
            <AnimatePresence initial={false}>
              {group.rows.map((row) => (
                <VersionListRow
                  key={row.id}
                  row={row}
                  onRetrySnapshot={onRetrySnapshot}
                />
              ))}
            </AnimatePresence>
          </ul>
        </div>
      ))}
    </nav>
  );
}
