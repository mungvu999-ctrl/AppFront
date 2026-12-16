/**
 * Bảng "Tệp đã xuất" của màn Xuất, tách khỏi `ExportPanel.tsx` vì file ấy chạm trần 400 dòng (R-22).
 */

import { Section } from '@/components/shell/Section';
import { Button } from '@/components/ui/Button';
import { Table } from '@/components/ui/Table';

import { SkeletonText } from './ExportPanelFormats';
import type { ExportedFileRow } from './types';

/** U51: bảng giữ thông tin tệp qua lượt tải lại trang, nhưng nội dung tệp chỉ còn trong phiên đã xuất. */
const HISTORY_CAPTION = 'Lưu 20 tệp gần nhất trên trình duyệt này. Tệp từ lần mở trước cần xuất lại để tải về.';
const RESTORED_ROW_NOTE = 'Tệp cũ, xuất lại để tải về';

interface ExportPanelHistoryProps {
  readonly files: readonly ExportedFileRow[];
  readonly isLoading: boolean;
  readonly canPersistHistory: boolean;
  readonly onDownload: (fileId: string) => void;
  readonly onPrint?: ((fileId: string) => void) | undefined;
}

/** Danh sách tệp đã xuất trong phiên làm việc — kèm thời điểm và dung lượng bằng chữ đều. */
export function ExportPanelHistory({ files, isLoading, canPersistHistory, onDownload, onPrint }: ExportPanelHistoryProps) {
  if (files.length === 0) {
    return null;
  }

  return (
    <Section
      flush
      aria-label="Tệp đã xuất"
      title="Tệp đã xuất"
      {...(canPersistHistory
        ? {}
        : { actions: <span className="text-[13px] text-text-secondary">{HISTORY_CAPTION}</span> })}
    >
      <Table.Root inSection>
        <Table.Header>
          <Table.Row>
            <Table.Head>Tệp</Table.Head>
            {/* Dưới `sm` bỏ cột thời điểm để "Tải về lại" còn trong khung. */}
            <Table.Head className="hidden sm:table-cell">Thời điểm</Table.Head>
            <Table.Head>Dung lượng</Table.Head>
            <Table.Head>
              <span className="sr-only">Tải về lại</span>
            </Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {files.map((file) => (
            <Table.Row key={file.id}>
              <Table.Cell className="w-full max-w-0 truncate font-mono text-xs" title={file.fileName}>
                {file.fileName}
              </Table.Cell>
              <Table.Cell className="hidden text-xs text-text-secondary sm:table-cell">
                {isLoading ? <SkeletonText className="h-3 w-16" /> : file.momentLabel}
              </Table.Cell>
              <Table.Cell className="font-mono text-xs tabular-nums text-text-secondary">
                {isLoading ? <SkeletonText className="h-3 w-12" /> : file.sizeLabel}
              </Table.Cell>
              <Table.Cell>
                {file.isRestored === true ? (
                  <span className="block text-xs text-text-secondary">{RESTORED_ROW_NOTE}</span>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Tải về lại ${file.fileName}`}
                    onClick={() => {
                      onDownload(file.id);
                    }}
                  >
                    Tải về lại
                  </Button>
                )}
                {file.isRestored !== true && file.formatId === 'pdf' && onPrint !== undefined && (
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`In ${file.fileName}`}
                    onClick={() => {
                      onPrint(file.id);
                    }}
                  >
                    In
                  </Button>
                )}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Section>
  );
}
