import { AlertTriangle, FolderX } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';

import { useProjectSpatial, type ProjectSpatialApi } from '@/hooks/useProjectSpatial';
import { ROUTES } from '@/routes/paths';

import { EmptyState } from './EmptyState';
import { InlineAlert } from './InlineAlert';

/**
 * Cổng nạp kho dự án — B-V12-01. Bọc một route đọc `store.spatial`/`floors`
 * (luật, xuất, dữ liệu, 3D, điện thoại) để kho được nạp từ máy chủ khi người
 * dùng đi bằng đường sản phẩm.
 *
 * Không vẽ `loading` của riêng nó: màn con đọc `spatialLoading` và vẽ trạng thái
 * tải của chính mình. Cổng chỉ thay màn con khi #24 hỏng, hoặc N15 hỏng mà kho chưa
 * có đồ thị — khi ấy màn con sẽ nói "chưa có mô hình", và đó là câu sai (A11). N15
 * hỏng khi kho đã có đồ thị thì màn con còn, kèm dải "Thử lại" trên nó (F-04x-2).
 */
export interface ProjectSpatialGateProps {
  /** Vắng (route thiếu mã) thì cổng không làm gì; màn con tự nói thiếu mã. */
  readonly projectId: string | undefined;
  readonly children: ReactNode;
  readonly api?: ProjectSpatialApi;
  /**
   * Bọc hai nhánh thay màn (404, lỗi) trong `<main>` — FIX-381. Chỉ bốn route
   * ngoài nhóm `ScreenMain` của bảng route truyền `true` (3D, tách tầng, đo, di
   * động): `<main>` của chúng nằm DƯỚI cổng, nên khi cổng thay màn con thì trang
   * mất landmark. Các route trong nhóm đã có `<main>` bọc ngoài; truyền `true`
   * ở đó là lồng hai `<main>`.
   */
  readonly wrapFallbackInMain?: boolean;
}

/** Chữ của 404 dự án — một nguồn, `FloorManager` dùng lại cho 404 của danh sách tầng (BUG-032). */
export const PROJECT_NOT_FOUND_TITLE = 'Không tìm thấy dự án này';
export const PROJECT_NOT_FOUND_DESCRIPTION =
  'Dự án có thể đã bị xoá, đường dẫn chưa đúng, hoặc bạn chưa được thêm vào dự án.';
export const BACK_TO_PROJECTS_LABEL = 'Về danh sách dự án';

/**
 * 404 của dự án — B-V1-43. Một câu cố định cho mọi 404 (K08: không tiết lộ là
 * "không có" hay "không có quyền") và một lối ra. Nhãn nút cố ý trùng
 * `useNotFound.ts` (`dashboardLabel`). `useNavigate` chỉ sống ở đây để cổng vẫn
 * dựng được không cần router khi không có 404.
 */
function ProjectNotFound() {
  const navigate = useNavigate();

  return (
    <div role="alert" className="flex h-full w-full items-center justify-center bg-bg-app p-6">
      <EmptyState
        headingLevel="h1"
        icon={<FolderX aria-hidden="true" className="text-state-violation-text" />}
        title={PROJECT_NOT_FOUND_TITLE}
        description={PROJECT_NOT_FOUND_DESCRIPTION}
        action={{ label: BACK_TO_PROJECTS_LABEL, onClick: () => navigate(ROUTES.dashboard) }}
      />
    </div>
  );
}

export function ProjectSpatialGate({
  api,
  children,
  projectId,
  wrapFallbackInMain = false,
}: ProjectSpatialGateProps) {
  const { refreshFailed, report, retry, status } = useProjectSpatial({ api, projectId });

  const inLandmark = (node: ReactNode): ReactNode =>
    wrapFallbackInMain ? <main className="contents">{node}</main> : node;

  if (status === 'notFound') {
    return inLandmark(<ProjectNotFound />);
  }

  if (status === 'error' && report !== null) {
    return inLandmark(
      <div role="alert" className="flex h-full w-full items-center justify-center bg-bg-app p-6">
        <EmptyState
          headingLevel="h1"
          icon={<AlertTriangle aria-hidden="true" className="text-state-violation-text" />}
          title={report.description.title}
          description={report.description.description}
          {...(report.retryable
            ? { action: { label: report.description.primaryButtonLabel, onClick: retry } }
            : {})}
        />
      </div>,
    );
  }

  /* Một lối trả, vị trí cố định: dải hiện/mất không gỡ rồi gắn lại màn con (review-1 P1-1). */
  return (
    <>
      {refreshFailed ? (
        <InlineAlert
          level="violation"
          message="Không tải lại được mô hình."
          action={{ label: 'Thử lại', onClick: retry }}
        />
      ) : null}
      {children}
    </>
  );
}
