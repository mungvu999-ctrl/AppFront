/** Bộ lọc, cách sắp, chế độ xem của danh sách dự án và chỗ chúng được giữ — tách khỏi `useProjectDashboard.ts` (R-22). */

import type { DashboardProject } from './projectsGateway';

export type ProjectViewMode = 'grid' | 'table';
export type ProjectSortOption = 'updated' | 'name' | 'floors' | 'area';
export type ProjectStatusFilter = 'all' | 'noplan' | DashboardProject['status'];

export const PROJECT_STATUS_FILTER_OPTIONS: ReadonlyArray<{ value: ProjectStatusFilter; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'noplan', label: 'Chưa có bản vẽ' },
  { value: 'processing', label: 'Đang xử lý' },
  { value: 'qc', label: 'Cần duyệt' },
  { value: 'done', label: 'Hoàn thành' },
];

export const PROJECT_SORT_OPTIONS: ReadonlyArray<{ value: ProjectSortOption; label: string }> = [
  { value: 'updated', label: 'Cập nhật gần đây' },
  { value: 'name', label: 'Tên A–Z' },
  { value: 'floors', label: 'Số tầng nhiều nhất' },
  { value: 'area', label: 'Diện tích lớn nhất' },
];

/**
 * U23: chế độ xem, từ khoá, bộ lọc và cách sắp giữ trong phiên của thẻ trình duyệt, nên mở một dự án rồi bấm "Dự án"
 * quay về đúng danh sách vừa rời. `sessionStorage` có thể ném (chế độ riêng tư, chặn dữ liệu): khi đó bắt đầu trống.
 */
export const DASHBOARD_LIST_STATE_KEY = 'dashboard.listState';

interface StoredListState {
  readonly viewMode: ProjectViewMode;
  readonly searchQuery: string;
  readonly statusFilter: ProjectStatusFilter;
  readonly sortBy: ProjectSortOption;
}

const DEFAULT_LIST_STATE: StoredListState = { viewMode: 'grid', searchQuery: '', statusFilter: 'all', sortBy: 'updated' };

export function readListState(): StoredListState {
  try {
    const raw: unknown = JSON.parse(window.sessionStorage.getItem(DASHBOARD_LIST_STATE_KEY) ?? 'null');
    if (typeof raw !== 'object' || raw === null) return DEFAULT_LIST_STATE;
    const stored = raw as Partial<Record<keyof StoredListState, unknown>>;
    return {
      // Chế độ xem đi cùng bộ lọc: F5 không còn đưa "Bảng" về "Lưới" (BUG-16).
      viewMode: stored.viewMode === 'table' ? 'table' : 'grid',
      searchQuery: typeof stored.searchQuery === 'string' ? stored.searchQuery : '',
      statusFilter: PROJECT_STATUS_FILTER_OPTIONS.find((option) => option.value === stored.statusFilter)?.value ?? 'all',
      sortBy: PROJECT_SORT_OPTIONS.find((option) => option.value === stored.sortBy)?.value ?? 'updated',
    };
  } catch {
    return DEFAULT_LIST_STATE;
  }
}

export function writeListState(state: StoredListState): void {
  try {
    window.sessionStorage.setItem(DASHBOARD_LIST_STATE_KEY, JSON.stringify(state));
  } catch {
    // Không lưu được thì lần sau bắt đầu trống — không hỏng gì.
  }
}
