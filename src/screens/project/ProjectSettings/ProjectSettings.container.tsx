/**
 * Route `ROUTE_PATTERNS.projectSettings`, nối với client thật, với bộ đệm query
 * và với router.
 *
 * Hai lớp, cố ý tách:
 *
 * - {@link ProjectSettingsContainer} nhận đủ mọi thứ qua props và **không** gọi
 *   `useToast` hay `useParams`. Nhờ vậy bất kỳ màn nào cũng mở được nó bằng một
 *   dòng — `<ProjectSettingsContainer projectId={id} />` — kể cả khi ở đó chưa
 *   có `Toast.Provider` nào (R-73). Cùng lý do `CreateProjectModal.container.tsx`
 *   nhận `onToast` làm prop thay vì tự đi tìm provider.
 * - {@link ProjectSettingsRoute} là nơi duy nhất biết tới router: nó đọc `:id`
 *   khỏi URL, đọc vai khỏi phiên làm việc, dựng `Toast.Provider`, và điều hướng
 *   về bảng dự án sau khi dự án bị xoá.
 *
 * Ranh giới lỗi là bản ở `@/components/feedback` — bản đang được `src/App.tsx`
 * gắn (R-62). Phần dự phòng dựng bằng `EmptyState` từ `report.description`,
 * cùng khuôn `ProjectDashboard.container.tsx`.
 */

import { useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { EmptyState } from '@/components/feedback/EmptyState';
import { InlineAlert } from '@/components/feedback/InlineAlert';
import { ScreenErrorBoundary, type ScreenErrorFallback } from '@/components/feedback/ScreenErrorBoundary';
import { Toast, useToast } from '@/components/feedback/Toast';
import { appNotificationBus } from '@/hooks/useNotifications';
import { useSession } from '@/hooks/useSession';
import { useUploadPrerequisites } from '@/hooks/useUploadPrerequisites';
import { ROUTES } from '@/routes/paths';
import { PreUploadChoice } from '@/screens/upload/PreUploadChoice';
import type { ProjectRole } from '@/types/project';

import { useMemberAccess } from './memberAccess';
import { ProjectSettingsView } from './ProjectSettings';
import { createAppProjectSettingsGateway } from './projectSettingsGateway';
import { useProjectSettings, type ProjectSettingsTabId } from './useProjectSettings';

/** Tên màn này với ranh giới lỗi, và với bất cứ ai đọc báo cáo của nó. */
const SCREEN_ID = 'project-settings';
/** Tiêu đề thẻ phong cách + loại nhà ở màn cài đặt (K19 L5). */
const DESIGN_CHOICE_TITLE = 'Phong cách và loại nhà';

export interface ProjectSettingsContainerProps {
  readonly projectId: string;
  readonly roles?: readonly ProjectRole[];
  /** Toast của A8. Tiêm vào bởi nơi đã dựng `Toast.Provider`. */
  readonly onToast?: (toast: { readonly message: string; readonly onUndo?: () => void; readonly state?: 'attention' | 'violation' }) => void;
  readonly onProjectDeleted?: (notice: string) => void;
  /** Mã người dùng đang đăng nhập; có nó thì nhận ra được việc tự gỡ mình khỏi dự án. */
  readonly currentUserId?: string;
  /** Gọi khi chính người dùng vừa bị gỡ khỏi dự án (sau đó #24 trả 404, nên phải rời màn). */
  readonly onSelfRemoved?: () => void;
  /** Lối về danh sách dự án khi dự án không tồn tại (BUG-078). */
  readonly onBackToProjects?: () => void;
  /** Ép cách xếp thu gọn — cho story hoặc test muốn một câu trả lời cố định. */
  readonly forceCollapsed?: boolean;
  readonly initialTab?: ProjectSettingsTabId;
  readonly onTabChange?: (tab: ProjectSettingsTabId) => void;
}

/** Cùng khuôn với `DashboardCrashFallback` — R-62. */
function ProjectSettingsCrashFallback({ report, retry }: ScreenErrorFallback) {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-bg-app">
      <EmptyState
        icon={<div className="h-8 w-8 rounded-full bg-state-violation-tint" aria-hidden="true" />}
        title={report.description.title}
        description={report.description.description}
        {...(report.retryable
          ? { action: { label: report.description.primaryButtonLabel, onClick: retry } }
          : {})}
      />
    </div>
  );
}

/**
 * Hook cộng view, không có provider nào ở giữa.
 *
 * Gọi thẳng `useProjectSettings` thay vì mượn `ProjectSettingsConnected`: bản
 * đó gọi `useToast()`, tức nó ném lỗi ở bất cứ đâu chưa có provider — đúng thứ
 * container này tồn tại để tránh.
 */
function WiredProjectSettings(props: ProjectSettingsContainerProps) {
  const gateway = useMemo(() => createAppProjectSettingsGateway(), []);

  const model = useProjectSettings({
    gateway,
    projectId: props.projectId,
    ...(props.roles !== undefined ? { roles: props.roles } : {}),
    ...(props.onToast !== undefined ? { onToast: props.onToast } : {}),
    ...(props.onProjectDeleted !== undefined ? { onProjectDeleted: props.onProjectDeleted } : {}),
    ...(props.currentUserId !== undefined ? { currentUserId: props.currentUserId } : {}),
    ...(props.onSelfRemoved !== undefined ? { onSelfRemoved: props.onSelfRemoved } : {}),
    ...(props.onBackToProjects !== undefined ? { onBackToProjects: props.onBackToProjects } : {}),
    ...(props.forceCollapsed !== undefined ? { forceCollapsed: props.forceCollapsed } : {}),
    ...(props.initialTab !== undefined ? { initialTab: props.initialTab } : {}),
    ...(props.onTabChange !== undefined ? { onTabChange: props.onTabChange } : {}),
  });

  const changeAccess = useMemberAccess({ projectId: props.projectId, onToast: props.onToast });

  const designChoice = useUploadPrerequisites(props.projectId, { canEdit: model.canEdit });

  return (
    <ProjectSettingsView
      {...model}
      designChoice={<PreUploadChoice model={designChoice} title={DESIGN_CHOICE_TITLE} />}
      onChangeAccess={changeAccess}
    />
  );
}

/** `<ProjectSettingsContainer projectId={...} />` — màn cài đặt thật, đã nối. */
export function ProjectSettingsContainer(props: ProjectSettingsContainerProps) {
  return (
    <ScreenErrorBoundary
      screenId={SCREEN_ID}
      renderFallback={({ report, retry }) => (
        <ProjectSettingsCrashFallback report={report} retry={retry} />
      )}
    >
      <WiredProjectSettings {...props} />
    </ScreenErrorBoundary>
  );
}

/** Bên trong `Toast.Provider`, nên `useToast` ở đây chắc chắn tìm được provider. */
function ProjectSettingsRouteBody({
  projectId,
  roles,
  currentUserId,
}: {
  projectId: string;
  roles: readonly ProjectRole[];
  currentUserId: string | undefined;
}) {
  const { addToast } = useToast();
  const navigate = useNavigate();
  // N4-01/N4-04: thẻ đang mở nằm trên địa chỉ (`?tab=members`), nên Back hay link vào thẳng đều mở đúng thẻ.
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const initialTab = SETTINGS_TAB_IDS.find((tab) => tab === tabParam);

  return (
    <ProjectSettingsContainer
      // Đổi dự án = tháo rồi gắn lại, để đường xả R13 lo phần dở của dự án cũ.
      key={projectId}
      projectId={projectId}
      roles={roles}
      {...(currentUserId !== undefined ? { currentUserId } : {})}
      onToast={addToast}
      {...(initialTab !== undefined ? { initialTab } : {})}
      onTabChange={(tab) => {
        setSearchParams(tab === 'general' ? {} : { tab }, { replace: true });
      }}
      onSelfRemoved={() => {
        navigate(ROUTES.dashboard);
      }}
      onBackToProjects={() => {
        navigate(ROUTES.dashboard);
      }}
      onProjectDeleted={(notice) => {
        // Bus của phiên, không `addToast`: provider của màn này rời cùng lượt điều
        // hướng, còn `NotificationHost` đứng cạnh `RouterProvider` thì ở lại.
        appNotificationBus.publish({ title: notice, description: '', type: 'project.deleted' });
        navigate(ROUTES.dashboard);
      }}
    />
  );
}

const SETTINGS_TAB_IDS: readonly ProjectSettingsTabId[] = ['general', 'units', 'members', 'danger'];

/** Route thật của màn cài đặt, đăng ký tại `src/routes/router.tsx`. */
export function ProjectSettingsRoute() {
  const { projectId: id } = useParams<{ projectId: string }>();
  const session = useSession();

  if (id === undefined || id.length === 0) {
    return (
      <div className="p-6">
        <InlineAlert
          level="violation"
          title="Không xác định được dự án"
          message="Đường dẫn thiếu mã dự án, nên không biết phải mở cài đặt của dự án nào."
        />
      </div>
    );
  }

  return (
    <Toast.Provider>
      <ProjectSettingsRouteBody projectId={id} roles={session.roles} currentUserId={session.user?.id} />
    </Toast.Provider>
  );
}
