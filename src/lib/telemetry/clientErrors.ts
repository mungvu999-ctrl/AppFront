/**
 * LOG-01: lỗi phía client tới `/api/telemetry`.
 *
 * `bindErrorReportsToTelemetry` có từ trước nhưng chưa ai gọi, và lỗi JS không ai bắt
 * (`window.onerror`, promise bị reject) không bao giờ tới `reportError`. File này nối cả hai,
 * một lần cho cả ứng dụng. Chỉ bốn mã đi qua dây (`toScreenErrorEvent`) — không thông điệp,
 * không stack, không token — nên không có gì nhạy cảm để lọc. Tắt theo `VITE_TELEMETRY_ENABLED`
 * như mọi sender.
 */
import { ENDPOINTS } from '@/api/endpoints';
import { reportError } from '@/lib/errors';
import { createUuid } from '@/lib/http/ids';

import {
  bindErrorReportsToTelemetry,
  bindTelemetryLifecycle,
  createBeaconTransport,
  createTelemetrySender,
  UNKNOWN_SCREEN_CODE,
  type TelemetrySender,
} from './sender';

/** Mã màn từ đường dẫn: đoạn cuối trông như một từ (`/projects/prj_01…/export` → `export`), không bao giờ là id. */
export function screenCodeOf(pathname: string): string {
  const words = pathname.split('/').filter((part) => /^[a-z][a-z0-9-]*$/.test(part));
  return words.at(-1) ?? (pathname === '/' ? 'dashboard' : UNKNOWN_SCREEN_CODE);
}

/** Gắn bắt lỗi toàn cục; trả hàm gỡ. `sender` tiêm được cho test. */
export function installClientErrorReporting(
  win: Window = window,
  sender: TelemetrySender = createTelemetrySender({
    transport: createBeaconTransport({ url: ENDPOINTS.telemetry }),
    sessionId: createUuid(),
  }),
): () => void {
  if (!sender.enabled) return () => undefined;

  const unbindReports = bindErrorReportsToTelemetry(sender, {
    eventTarget: win,
    screenCode: () => screenCodeOf(win.location.pathname),
  });
  const unbindLifecycle = bindTelemetryLifecycle(sender, {
    windowObject: win,
    documentObject: win.document,
  });
  const onError = (event: ErrorEvent): void => reportError(event.error ?? event.message);
  const onRejection = (event: PromiseRejectionEvent): void => reportError(event.reason);

  win.addEventListener('error', onError);
  win.addEventListener('unhandledrejection', onRejection);

  return () => {
    win.removeEventListener('error', onError);
    win.removeEventListener('unhandledrejection', onRejection);
    unbindReports();
    unbindLifecycle();
  };
}
