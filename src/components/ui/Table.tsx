import React, { createContext, useContext, useRef, useCallback } from 'react';
import { clsx } from 'clsx';
import { twMerge } from '../../lib/utils';
import { motion } from '../motion';
import { ChevronUp, ChevronDown, AlertCircle, Inbox } from 'lucide-react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { TableCheckboxCell, TableCheckboxHead } from './TableCheckbox';
import { EmptyState } from '../feedback/EmptyState';
import { durationSeconds } from '../../lib/motion';
import { Skeleton } from '../feedback/Skeleton';
import { useScrollEdgeShadow } from '../../hooks/useScrollEdgeShadow';

// ─── Context ──────────────────────────────────────────────────────────────────

interface TableContextValue {
  sortKey: string | undefined;
  sortDir: 'asc' | 'desc' | null | undefined;
  onSort: ((key: string) => void) | undefined;
}

const TableContext = createContext<TableContextValue>({
  sortKey: undefined,
  sortDir: undefined,
  onSort: undefined,
});

// ─── Table.Root ───────────────────────────────────────────────────────────────

export interface TableRootProps extends React.HTMLAttributes<HTMLDivElement> {
  sortKey?: string | undefined;
  sortDir?: 'asc' | 'desc' | null | undefined;
  onSort?: ((key: string) => void) | undefined;
  /** The table fills a `Section` edge to edge: first/last column line up with its 20 px header padding. */
  inSection?: boolean;
}

const IN_SECTION = '[&_tr>:first-child]:pl-5 [&_tr>:last-child]:pr-5';

function TableRoot({ className, children, sortKey, sortDir, onSort, inSection = false, style, ...props }: TableRootProps) {
  const ref = useRef<HTMLDivElement>(null);
  const boxShadow = useScrollEdgeShadow(ref);

  return (
    <TableContext.Provider value={{ sortKey, sortDir, onSort }}>
      <div
        className={twMerge('w-full h-full overflow-auto relative', inSection && IN_SECTION, className)}
        ref={ref}
        style={boxShadow === undefined ? style : { boxShadow, ...style }}
        {...props}
      >
        <table className="w-full text-left border-collapse text-sm">
          {children}
        </table>
      </div>
    </TableContext.Provider>
  );
}
TableRoot.displayName = 'Table.Root';

// ─── Table.Header ─────────────────────────────────────────────────────────────

function TableHeader({ className, children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className={twMerge('sticky top-0 z-10 bg-bg-sunken', className)} {...props}>
      {children}
    </thead>
  );
}
TableHeader.displayName = 'Table.Header';

// ─── Table.Body ───────────────────────────────────────────────────────────────

function TableBody({ className, children, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={className} {...props}>
      {children}
    </tbody>
  );
}
TableBody.displayName = 'Table.Body';

// ─── Table.Row ────────────────────────────────────────────────────────────────

interface TableRowProps extends React.HTMLAttributes<HTMLTableRowElement> {
  selected?: boolean;
  focused?: boolean;
  isAttention?: boolean;
  isFlash?: boolean;
  layoutId?: string;
}

const TableRow = React.forwardRef<HTMLTableRowElement, TableRowProps>((
  { selected, focused, isAttention, isFlash, layoutId, className, children, ...props },
  ref
) => {
  const rowClassName = twMerge(
    'group h-10 border-b border-border-default-50 last:border-0 outline-hidden transition-colors duration-120',
    'hover:bg-bg-hover focus-visible:bg-bg-hover',
    'focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent focus-visible:ring-offset-2',
    selected && 'bg-bg-selected hover:bg-bg-selected',
    isFlash && 'bg-bg-flash hover:bg-bg-flash',
    isAttention && 'bg-state-attention-tint',
    focused && 'ring-2 ring-inset ring-accent',
    // Accent 2px left edge via a ::before on the first td: `row-edge` (globals.css), shown when selected or hovered.
    selected ? 'row-edge row-edge-on' : 'row-edge',
    className
  );

  if (layoutId) {
    // KHÔNG ép về `React.ElementType`. Phép ép ấy gom MỌI loại phần tử thành
    // một hợp, nên prop của thẻ co về `never` — và từ khi `@react-three/fiber`
    // có mặt trong repo, hợp ấy còn gồm cả trăm phần tử three, nên nó vỡ thật
    // chứ không còn vô hại. `motion.tr` vốn đã có kiểu đúng.
    const MotionTableRow = motion.tr;

    return (
      <MotionTableRow
        ref={ref}
        layout
        layoutId={layoutId}
        transition={{ duration: durationSeconds('standard'), ease: 'easeOut' }}
        aria-selected={selected}
        className={rowClassName}
        tabIndex={-1}
        // `exactOptionalPropertyTypes` của AppFront coi `foo?: T` và
        // `foo?: T | undefined` là hai kiểu khác nhau; `props` mang dạng thứ
        // hai còn framer-motion khai dạng thứ nhất. Ép đúng vào kiểu của
        // CHÍNH thẻ này, không ép rộng ra cả họ phần tử.
        {...(props as unknown as React.ComponentProps<typeof MotionTableRow>)}
      >
        {children}
      </MotionTableRow>
    );
  }

  return (
    <tr
      ref={ref}
      aria-selected={selected}
      className={rowClassName}
      tabIndex={-1}
      {...props}
    >
      {children}
    </tr>
  );
});
TableRow.displayName = 'Table.Row';

// ─── Table.Head ───────────────────────────────────────────────────────────────

interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  sortable?: boolean;
  sortKey?: string;
  sortDirection?: 'asc' | 'desc' | null;
  onSort?: () => void;
  sticky?: boolean;
}

function TableHead({
  className,
  children,
  sortable,
  sortKey: colKey,
  sortDirection,
  onSort,
  sticky,
  ...props
}: TableHeadProps) {
  const ctx = useContext(TableContext);

  const handleSort = onSort ?? (ctx.onSort && colKey ? () => ctx.onSort!(colKey) : undefined);
  const activeDir = sortDirection ?? (ctx.sortKey === colKey ? ctx.sortDir : null);
  const isSortable = sortable || (!!ctx.onSort && !!colKey);

  const ariaSort = activeDir === 'asc' ? 'ascending' : activeDir === 'desc' ? 'descending' : isSortable ? 'none' : undefined;

  return (
    <th
      className={twMerge(
        // "section-label" style: normal sentence case, NOT uppercase
        'h-10 px-3 align-middle font-semibold text-[13px] leading-[18px] text-text-secondary whitespace-nowrap bg-bg-sunken',
        isSortable && 'cursor-pointer select-none hover:bg-bg-hover-50 group',
        sticky && 'sticky left-0 z-20',
        className
      )}
      aria-sort={ariaSort}
      onClick={isSortable ? handleSort : undefined}
      // Keyboard sort (BUG-P08-004): focusable + Enter/Space, same handler as the click.
      tabIndex={isSortable ? 0 : undefined}
      onKeyDown={
        isSortable
          ? (event) => {
              props.onKeyDown?.(event);
              if (!event.defaultPrevented && (event.key === 'Enter' || event.key === ' ')) {
                event.preventDefault();
                handleSort?.();
              }
            }
          : undefined
      }
      // Every `Table.Head` sits in a `thead`: `scope` makes it a columnheader for every reader, not
      // only the ones that infer it from the position (BUG-115). A row header passes `scope="row"`.
      scope="col"
      {...props}
    >
      <div className="flex items-center gap-1">
        {children}
        {isSortable && (
          <span className={clsx(
            'flex flex-col opacity-0 group-hover:opacity-50 transition-opacity duration-120',
            activeDir && 'opacity-100 group-hover:opacity-100 text-accent'
          )}>
            {activeDir === 'desc' ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </span>
        )}
      </div>
    </th>
  );
}
TableHead.displayName = 'Table.Head';

// ─── Table.Cell ───────────────────────────────────────────────────────────────

interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  sticky?: boolean;
}

function TableCell({ className, children, sticky, ...props }: TableCellProps) {
  return (
    <td
      className={twMerge(
        'h-10 px-3 align-middle text-text-primary whitespace-nowrap',
        sticky && 'sticky left-0 z-10 bg-inherit',
        className
      )}
      {...props}
    >
      {children}
    </td>
  );
}
TableCell.displayName = 'Table.Cell';

// ─── Table.Skeleton ───────────────────────────────────────────────────────────

interface TableSkeletonProps {
  columns: number;
  rows?: number;
}

function TableSkeleton({ columns, rows = 8 }: TableSkeletonProps) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} className="border-b border-border-default-50">
          <td colSpan={columns} className="p-0">
            <Skeleton preset="table-row" className="h-10" />
          </td>
        </tr>
      ))}
    </>
  );
}
TableSkeleton.displayName = 'Table.Skeleton';

// ─── Table.Empty ──────────────────────────────────────────────────────────────

interface TableEmptyProps {
  colSpan: number;
  message?: string;
}

function TableEmpty({ colSpan, message = 'Không có dữ liệu' }: TableEmptyProps) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-12">
        <EmptyState
          icon={<Inbox className="text-text-tertiary" />}
          title="Không có dữ liệu"
          description={message}
        />
      </td>
    </tr>
  );
}
TableEmpty.displayName = 'Table.Empty';

// ─── Table.Error ──────────────────────────────────────────────────────────────

interface TableErrorProps {
  colSpan: number;
  message?: string;
  onRetry?: () => void;
}

function TableError({ colSpan, message = 'Đã xảy ra lỗi', onRetry }: TableErrorProps) {
  return (
    <tr>
      <td colSpan={colSpan} className="py-4">
        <EmptyState
          icon={<AlertCircle className="text-state-violation-text" />}
          title="Đã xảy ra lỗi"
          description={message}
          {...(onRetry ? { action: { label: 'Thử lại', onClick: onRetry, variant: 'secondary' } } : {})}
        />
      </td>
    </tr>
  );
}
TableError.displayName = 'Table.Error';

// ─── Table.Virtual ────────────────────────────────────────────────────────────
// Virtualized body — enables when rows > 100

interface TableVirtualProps<TRow extends { id: string }> {
  rows: TRow[];
  estimateSize?: number;
  renderRow: (row: TRow, virtualIndex: number) => React.ReactNode;
  colSpan: number;
}

function TableVirtual<TRow extends { id: string }>({
  rows,
  estimateSize = 40,
  renderRow,
  colSpan,
}: TableVirtualProps<TRow>) {
  const parentRef = useRef<HTMLTableSectionElement>(null);

  const rowVirtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: useCallback(() => {
      // Scroll on the nearest scrolling ancestor (Table.Root wrapper)
      let el: HTMLElement | null = parentRef.current;
      while (el) {
        const overflow = getComputedStyle(el).overflow + getComputedStyle(el).overflowY;
        if (/auto|scroll/.test(overflow)) return el;
        el = el.parentElement;
      }
      return document.scrollingElement as HTMLElement;
    }, []),
    estimateSize: () => estimateSize,
    overscan: 5,
  });

  const totalHeight = rowVirtualizer.getTotalSize();
  const virtualItems = rowVirtualizer.getVirtualItems();
  const firstItem = virtualItems[0];
  const lastItem = virtualItems[virtualItems.length - 1];
  const paddingTop = firstItem ? firstItem.start : 0;
  const paddingBottom = lastItem ? totalHeight - lastItem.end : 0;

  return (
    <tbody ref={parentRef}>
      {paddingTop > 0 && (
        <tr>
          <td colSpan={colSpan} style={{ height: `${paddingTop}px`, padding: 0 }} />
        </tr>
      )}
      {virtualItems.map((virtualRow) => {
        const row = rows[virtualRow.index];
        if (!row) return null;
        return (
          <React.Fragment key={row.id}>
            {renderRow(row, virtualRow.index)}
          </React.Fragment>
        );
      })}
      {paddingBottom > 0 && (
        <tr>
          <td colSpan={colSpan} style={{ height: `${paddingBottom}px`, padding: 0 }} />
        </tr>
      )}
    </tbody>
  );
}

// ─── Namespace ────────────────────────────────────────────────────────────────

export const Table = Object.assign(
  function TableLegacy({ className, children, ...props }: React.TableHTMLAttributes<HTMLTableElement>) {
    return (
      <div className="w-full h-full overflow-auto relative">
        <table className={twMerge('w-full text-left border-collapse text-sm', className)} {...props}>
          {children}
        </table>
      </div>
    );
  },
  {
    Root: TableRoot,
    Header: TableHeader,
    Body: TableBody,
    Row: TableRow,
    Head: TableHead,
    Cell: TableCell,
    Skeleton: TableSkeleton,
    Empty: TableEmpty,
    Error: TableError,
    CheckboxHead: TableCheckboxHead,
    CheckboxCell: TableCheckboxCell,
    Virtual: TableVirtual,
  }
);

// ─── Legacy named exports ─────────────────────────────────────────────────────

export { TableHeader, TableRow, TableHead, TableCell, TableBody, TableSkeleton, TableEmpty, TableError };
