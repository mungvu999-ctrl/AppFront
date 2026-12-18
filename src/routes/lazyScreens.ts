/**
 * Các màn nạp lười (`React.lazy`) của router — tách khỏi `router.tsx` để file ấy dưới trần 400 dòng.
 */

import { isValidElement, lazy, type ComponentType, type ReactNode } from 'react';

import { matchesPublicRoute } from './publicRoutes';

interface ScreenModule<P> {
  default: ComponentType<P>;
}

/**
 * `lazy()` kèm `preload()`. Khi chunk đã về, hàm nạp trả một thenable gọi `then` NGAY (đồng bộ), nên
 * `lazyInitializer` của React 19 coi màn là đã xong trong chính lượt vẽ: không treo `Suspense`, không
 * vẽ vỏ chờ, và không dính nhịp hãm 300 ms (`FALLBACK_THROTTLE_MS`) trước khi lộ nội dung. Chunk chưa
 * về (hoặc nạp trước hỏng) thì đi đúng đường `import()` cũ.
 */
export function lazyScreen<P>(load: () => Promise<ScreenModule<P>>) {
  let loaded: ScreenModule<P> | undefined;
  const preload = (): Promise<ScreenModule<P>> =>
    load().then((module) => {
      loaded = module;
      return module;
    });

  const Screen = lazy((): Promise<ScreenModule<P>> => {
    const ready = loaded;
    return ready === undefined ? preload() : ({ then: (resolve: (module: ScreenModule<P>) => void) => resolve(ready) } as Promise<ScreenModule<P>>);
  });

  return Object.assign(Screen, { preload });
}

/** Các `preload()` của màn lười nằm trong một cây phần tử route (bọc `Suspense`, `AdminGate`…). */
export function screenPreloads(node: ReactNode): Array<() => Promise<unknown>> {
  if (Array.isArray(node)) return node.flatMap(screenPreloads);
  if (!isValidElement<{ children?: ReactNode }>(node)) return [];

  const { preload } = node.type as { preload?: () => Promise<unknown> };
  return preload === undefined ? screenPreloads(node.props.children) : [preload];
}

/**
 * Nạp ngay chunk của màn ở URL mở trang (chỉ màn ấy), song song với lượt mở phiên.
 *
 * Promise trả về là thứ cần chờ trước lượt vẽ đầu. Màn công khai được vẽ ngay khi mount
 * (`SessionGate` cho qua), nên chờ chunk ở đây — chữ chờ tĩnh của `index.html` vẫn hiện — thì màn
 * vẽ thẳng, không qua vỏ chờ + 300 ms. Màn cần phiên chỉ được vẽ sau khi phiên có câu trả lời, nên
 * KHÔNG chờ: chờ thì lượt mở phiên phải xếp sau chunk. Nạp hỏng cũng không chặn — `lazy` tự nạp lại
 * và ranh giới lỗi của route xử lý như trước.
 */
export function preloadFirstScreen(routeElements: ReactNode[], pathname: string): Promise<void> {
  const loading = Promise.all(screenPreloads(routeElements).map((preload) => preload())).then(
    () => undefined,
    () => undefined,
  );

  return matchesPublicRoute(pathname) ? loading : Promise.resolve();
}

export const RouteAuth = lazyScreen(() => import('../screens/auth/AuthScreen').then(m => ({ default: m.AuthRoute })));
export const RouteInvitationAccept = lazyScreen(() => import('../screens/auth/InvitationAccept').then(m => ({ default: m.InvitationAcceptRoute })));
export const RoutePasswordReset = lazyScreen(() => import('../screens/auth/PasswordReset').then(m => ({ default: m.PasswordResetRoute })));
export const RouteDashboard = lazyScreen(() => import('../screens/dashboard/ProjectDashboard').then(m => ({ default: m.ProjectDashboardRoute })));
export const RouteProjectSettings = lazyScreen(() => import('../screens/project/ProjectSettings').then(m => ({ default: m.ProjectSettingsRoute })));
export const RouteAccountSettings = lazyScreen(() => import('../screens/account/AccountSettings').then(m => ({ default: m.AccountSettingsRoute })));
export const RouteNotificationCenter = lazyScreen(() => import('../screens/system/NotificationCenter').then(m => ({ default: m.NotificationCenterRoute })));
export const RouteAccessDenied = lazyScreen(() => import('../screens/system/AccessDenied').then(m => ({ default: m.AccessDeniedRoute })));
export const RouteMobileViewer = lazyScreen(() => import('../screens/system/MobileViewer').then(m => ({ default: m.MobileViewerRoute })));
export const RouteNotFound = lazyScreen(() => import('../screens/system/NotFound').then(m => ({ default: m.NotFoundRoute })));
export const RouteOnboarding = lazyScreen(() => import('../screens/onboarding/WelcomeScreen').then(m => ({ default: m.WelcomeRoute })));
export const RouteFloorUpload = lazyScreen(() => import('../screens/upload/FloorUploadScreen').then(m => ({ default: m.FloorUploadRoute })));
export const RouteDrawingSet = lazyScreen(() => import('../screens/upload/DrawingSetReview').then(m => ({ default: m.DrawingSetRoute })));
export const RouteInputQualityGate = lazyScreen(() => import('../screens/upload/InputQualityGate').then(m => ({ default: m.InputQualityGateRoute })));
export const RouteProcessing = lazyScreen(() => import('../screens/pipeline/ProcessingScreen').then(m => ({ default: m.ProcessingScreenRoute })));
export const RouteScaleCalibration = lazyScreen(() => import('../screens/pipeline/ScaleCalibration').then(m => ({ default: m.ScaleCalibrationRoute })));
export const RouteOverlayComparison = lazyScreen(() => import('../screens/viewer/OverlayComparison').then(m => ({ default: m.OverlayComparisonRoute })));
export const RouteRules = lazyScreen(() => import('../screens/rules/RuleReport').then(m => ({ default: m.RulesRoute })));
export const RouteRuleSettings = lazyScreen(() => import('../screens/rules/RuleSettings').then(m => ({ default: m.RuleSettingsRoute })));
export const RouteExportPanel = lazyScreen(() => import('../screens/export/ExportPanel').then(m => ({ default: m.ExportPanelRoute })));
export const RoutePipelineGraph = lazyScreen(() => import('../screens/pipeline/PipelineGraph').then(m => ({ default: m.PipelineGraphRoute })));
export const RouteWallLayerReview = lazyScreen(() => import('../screens/qc/WallLayerReview').then(m => ({ default: m.WallLayerReviewRoute })));
export const RouteObjectLayerReview = lazyScreen(() => import('../screens/qc/ObjectLayerReview').then(m => ({ default: m.ObjectLayerReviewRoute })));
export const RouteDimensionOcrReview = lazyScreen(() => import('../screens/qc/DimensionOcrReview').then(m => ({ default: m.DimensionOcrReviewRoute })));
export const RouteAxisGridManager = lazyScreen(() => import('../screens/qc/AxisGridManager').then(m => ({ default: m.AxisGridManagerRoute })));
export const RouteRoomLabelReview = lazyScreen(() => import('../screens/qc/RoomLabelReview').then(m => ({ default: m.RoomLabelReviewRoute })));
export const RouteFloorManager = lazyScreen(() => import('../screens/qc/FloorManager').then(m => ({ default: m.FloorManagerRoute })));
export const RouteThicknessStandardization = lazyScreen(() => import('../screens/qc/ThicknessStandardization').then(m => ({ default: m.ThicknessStandardizationRoute })));
export const RouteSpatialJsonViewer = lazyScreen(() => import('../screens/export/SpatialJsonViewer').then(m => ({ default: m.SpatialJsonViewerRoute })));
export const RouteVersionHistory = lazyScreen(() => import('../screens/export/VersionHistory').then(m => ({ default: m.VersionHistoryRoute })));
export const RouteModelLibrary = lazyScreen(() => import('../screens/admin/ModelLibrary').then(m => ({ default: m.ModelLibraryRoute })));
export const RouteModelRegistry = lazyScreen(() => import('../screens/admin/ModelRegistry').then(m => ({ default: m.ModelRegistryRoute })));
export const RouteTrainingJobs = lazyScreen(() => import('../screens/admin/TrainingJobs').then(m => ({ default: m.TrainingJobsRoute })));
export const RouteUserManagement = lazyScreen(() => import('../screens/admin/UserManagement').then(m => ({ default: m.UserManagementRoute })));
// `/welcome` = bản kết hợp v6 (`landing-lab/combo`), chủ dự án chốt 24-10.
export const RouteLanding = lazyScreen(() => import('../screens/landing-lab/combo/index'));
export const RouteSharedModel = lazyScreen(() => import('../screens/share/SharedModelPage').then(m => ({ default: m.SharedModelPage })));
