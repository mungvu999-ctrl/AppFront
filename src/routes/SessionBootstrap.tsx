/**
 * Cái cổng mọi màn đi qua trước khi biết mình đang phục vụ ai.
 *
 * Hai nửa, đúng khuôn mục D của `CLAUDE.md`: {@link SessionGate} là view thuần
 * — test được chỉ từ props, không chạm store, không chạm mạng — còn
 * {@link SessionBootstrap} là nửa có trạng thái, nơi duy nhất đọc `useSession()`
 * và gọi `startAppSession()`.
 *
 * ## Vì sao nó phải là một cổng chứ không phải một hiệu ứng phụ
 *
 * Trước lượt này phiên chỉ mở khi ai đó bấm nút đăng nhập, nên tải lại trang ở
 * bất cứ màn nào cũng vào với `roles: []`. Màn con vẫn mount, vẫn hỏi quyền,
 * vẫn nhận câu trả lời sai, rồi vài trăm mili giây sau câu trả lời đổi — người
 * dùng thấy màn nháy "không có quyền" trước khi thấy dữ liệu của chính mình.
 * Cách duy nhất chặn được cái nháy ấy là **không mount màn con** cho tới khi
 * phiên có câu trả lời. Đó là thứ `status === 'unknown'` làm ở đây.
 */

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { Navigate, matchPath, useLocation } from 'react-router-dom';

import { AlertCircle, Loader2, WifiOff } from 'lucide-react';

import { EmptyState } from '@/components/feedback/EmptyState';
import { OfflineBanner } from '@/components/feedback/OfflineBanner';
import { ScreenMain } from '@/components/shell/ScreenMain';
import { Button } from '@/components/ui/Button';
import {
  getOptionalAuthConfig,
  getSessionSnapshot,
  hadDeviceSession,
  isSessionRevoked,
  subscribeSession,
} from '@/lib/auth/state';
import type { SessionStatus } from '@/lib/auth/types';
import { cssDurationMs } from '@/lib/motion/tokens';

import { ConnectionStrip } from './ConnectionStrip';
import { DEV_PUBLIC_ROUTE_PATTERNS, PUBLIC_ROUTE_PATTERNS, ROUTES } from './paths';

export interface SessionGateProps {
  /** Màn con. Chỉ được vẽ khi cổng mở. */
  children: ReactNode;
  /** Đường về màn đăng nhập, đã mang sẵn chỗ người dùng định tới. */
  loginHref: string;
  /** Đường hiện tại có nằm ngoài vòng kiểm soát của phiên không. */
  isPublic: boolean;
  /** Người dùng bấm "thử lại". */
  onRetry: () => void;
  /** Đường hiện tại (không kèm tham số): khách chỉ mở trang chủ thì không có gì để giải thích (BUG-007). */
  pathname: string;
  /** Phiên vừa đi từ đã-đăng-nhập sang ẩn danh (F-09a đọc để nói vì sao). */
  sessionEnded: boolean;
  /**
   * Máy chủ không trả lời lượt gia hạn gần nhất.
   *
   * Nhận cả `undefined` chứ không chỉ khuyết: cờ này là tuỳ chọn trên
   * `SessionSnapshot` (lý do ghi trong docblock của nó), nên nơi truyền xuống
   * truyền thẳng giá trị đọc được. Vì vậy mọi chỗ đọc ở đây viết `=== true`.
   */
  serverUnreachable?: boolean | undefined;
  /**
   * G4b-31: lượt gia hạn hỏng vì máy chủ trả 5xx (có trả lời nhưng lỗi), khác với mất mạng.
   * Chỉ đọc cùng `serverUnreachable`; `lib/auth/refresh.ts` đặt cờ khi `/auth/refresh` trả ≥ 500.
   */
  serverError?: boolean | undefined;
  /** Lượt mở phiên hỏng ngay ở bước dựng, trước cả khi có gì để hỏi máy chủ. */
  setupFailed: boolean;
  status: SessionStatus;
  /** Ai đang đăng nhập; đổi giá trị này là gắn lại toàn bộ màn con. */
  userId: string | null;
}

/**
 * Màn chặn lúc mở app, khi chưa có màn con nào để giữ: một khối giữa màn nói chuyện gì
 * xảy ra và cần làm gì, thay cho một dải nhỏ trên màn trống (BUG-020).
 */
function GateScreen({
  action,
  description,
  icon,
  title,
}: {
  action: { label: string; onClick: () => void };
  description: string;
  icon: ReactNode;
  title: string;
}) {
  return (
    <ScreenMain>
      <div className="flex min-h-screen w-full items-center justify-center bg-bg-app p-6">
        <EmptyState
          icon={icon}
          title={title}
          description={description}
          action={action}
          // Khối này là cả màn: `main` phải có tiêu đề cấp 1 (BUG-020).
          headingLevel="h1"
        />
      </div>
    </ScreenMain>
  );
}

/** Chữ của vỏ chờ ẩn trong lúc trễ (`both`), rồi mới hiện — xem chú thích trong {@link PendingShell}. */
const LABEL_REVEAL_STYLE = { animationDelay: cssDurationMs('fast'), animationFillMode: 'both' } as const;

/**
 * Vỏ chờ toàn màn: thanh tiến độ mảnh trên nền ứng dụng, và một câu nói ra thành lời
 * cho trình đọc màn hình (A11 — chờ không phải màn trắng).
 *
 * Dùng chung với vỏ chờ chunk route của `router.tsx` (B-G-04), để từ "đang mở
 * phiên" sang "đang tải màn hình" màn không nháy: cùng khối, chỉ đổi câu.
 */
export function PendingShell({ label, action }: { label: string; action?: ReactNode }) {
  return (
    <div
      aria-busy="true"
      aria-label={label}
      className="relative flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-bg-app p-6"
      role="status"
    >
      {/* Thanh tiến độ mảnh ở mép trên thay cho thẻ khung xương ~770×440 giữa màn: thẻ ấy không giống
          bố cục thật của màn nào (toàn màn, cột trái, thanh bước), nên tải xong là bố cục nhảy (BUG-99).
          Câu hiện ra bằng chữ — trước đây chỉ trình đọc màn hình biết đang chờ gì (BUG-027).
          `aria-hidden`: câu đã là tên của vùng `status`, không đọc hai lần.
          Câu hiện trễ một nhịp `fast`: vỏ này cũng là fallback Suspense của mọi route lười,
          và chunk đã có sẵn thì Suspense chỉ chớp qua — không trễ thì mỗi lần chuyển màn
          nháy chữ "Đang tải…". Giảm chuyển động: vẫn trễ, nhưng hiện bật ra (`step-start`),
          không mờ dần, không trồi. Vòng quay cùng màu chữ phụ (≥ 4,5:1 trên nền): khung trắng và
          vài khối xám nhạt vẫn đọc ra như "trang trống", vòng quay mới nói "đang chạy" (BUG-027);
          giảm chuyển động thì nó đứng yên, câu vẫn nói thay. */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 overflow-hidden bg-border-default">
        <div className="h-full w-1/3 bg-text-secondary animate-pipeline-sweep motion-reduce:animate-none" />
      </div>
      <p
        aria-hidden="true"
        className="flex animate-dropdown-open items-center gap-2 text-[14px] leading-5 text-text-secondary motion-reduce:[animation-timing-function:step-start]"
        style={LABEL_REVEAL_STYLE}
      >
        <Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" strokeWidth={2} />
        {label}…
      </p>
      {action}
    </div>
  );
}

/** Phiên chưa mở sau chừng này (mạng chậm) thì câu chờ nói rõ là đang thử lại, không trông như treo (U25, UX-42). */
export const SESSION_SLOW_MS = 3_000;
export const SESSION_SLOW_LABEL = 'Mạng chậm, đang thử lại';
/** Sau chừng này vẫn chưa mở được thì đưa nút "Thử lại" — người dùng không phải chờ mãi (UX-42). */
export const SESSION_RETRY_MS = 10_000;
export const SESSION_RETRY_LABEL = 'Thử lại';

function SessionPendingShell({ onRetry }: { onRetry: () => void }) {
  const [elapsed, setElapsed] = useState<'start' | 'slow' | 'retry'>('start');

  useEffect(() => {
    const slow = setTimeout(() => setElapsed('slow'), SESSION_SLOW_MS);
    const retry = setTimeout(() => setElapsed('retry'), SESSION_RETRY_MS);

    return () => {
      clearTimeout(slow);
      clearTimeout(retry);
    };
  }, []);

  return (
    <PendingShell
      label={elapsed === 'start' ? 'Đang mở phiên' : SESSION_SLOW_LABEL}
      action={
        elapsed === 'retry' ? (
          <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
            {SESSION_RETRY_LABEL}
          </Button>
        ) : undefined
      }
    />
  );
}

/**
 * Năm nhánh, theo đúng thứ tự này — thứ tự là một phần của hợp đồng.
 *
 * `isPublic` đứng trước mọi thứ khác vì màn đăng nhập phải vẽ được kể cả khi
 * phiên đang hỏng, và phải vẽ được **kể cả khi đã đăng nhập**: người vừa đăng
 * nhập xong còn đang đứng trên `/login` trong lúc màn ấy hẹn giờ chuyển trang.
 *
 * Nhánh công khai cố ý **không** bọc `key` quanh màn con. Một lần gắn lại ở đây
 * huỷ đúng cái hẹn giờ vừa nói (`useAuthScreen.ts`), và người dùng kẹt lại ở
 * biểu mẫu sau khi đã đăng nhập thành công.
 */
export function SessionGate({
  children,
  isPublic,
  loginHref,
  onRetry,
  pathname,
  serverError,
  serverUnreachable,
  sessionEnded,
  setupFailed,
  status,
  userId,
}: SessionGateProps) {
  if (isPublic) {
    return <>{children}</>;
  }

  if (status === 'unknown') {
    if (setupFailed) {
      return (
        <GateScreen
          icon={<AlertCircle />}
          title="Chưa mở được ứng dụng"
          description="Tải lại trang để thử mở lại."
          action={{ label: 'Tải lại trang', onClick: () => globalThis.location.reload() }}
        />
      );
    }

    if (serverUnreachable === true && serverError === true) {
      return (
        <GateScreen
          icon={<AlertCircle />}
          title="Máy chủ đang gặp sự cố"
          description="Máy chủ chưa xử lý được yêu cầu. Thử lại sau ít phút."
          action={{ label: 'Thử lại', onClick: onRetry }}
        />
      );
    }

    if (serverUnreachable === true) {
      // Cùng lời khuyên với `errors.network` của `vi.json` ("… Kiểm tra mạng rồi thử lại.").
      return (
        <GateScreen
          icon={<WifiOff />}
          title="Mất kết nối máy chủ"
          description="Kiểm tra mạng rồi thử lại."
          action={{ label: 'Thử lại', onClick: onRetry }}
        />
      );
    }

    return (
      <ScreenMain>
        <SessionPendingShell onRetry={onRetry} />
      </ScreenMain>
    );
  }

  if (status === 'anonymous') {
    // Khách lần đầu (máy chưa từng có phiên) mở trang chủ → trang giới thiệu; máy từng đăng nhập
    // hay link sâu vẫn sang /login (kèm `next`) như cũ.
    if (!sessionEnded && pathname === ROUTES.dashboard) {
      return <Navigate replace to={ROUTES.welcome} />;
    }
    return (
      <Navigate
        replace
        to={loginHref}
        // Lý do đi cùng lượt chuyển hướng, không để `/login` đoán từ `?next=` (link thư cũng mang
        // nó); khách chỉ mở trang chủ thì không có gì để giải thích (BUG-007).
        {...(sessionEnded
          ? { state: { notice: 'sessionEnded' } }
          : pathname === ROUTES.dashboard
            ? {}
            : { state: { notice: 'signInRequired' } })}
      />
    );
  }

  /*
   * Mất kết nối KHÔNG phải lý do để giấu màn đi: phiên vẫn đúng là phiên nó
   * đang là, và người dùng có thể đang gõ dở. Dải báo đứng trên, màn con vẫn
   * chạy dưới.
   *
   * Hai chỗ ở đây là cấu trúc chứ không phải thẩm mỹ. `<Fragment key={userId}>`
   * là chỗ đổi người thì màn con gắn lại, để dữ liệu người cũ không theo sang.
   * Và nó đứng ở **cùng một vị trí** trong cây dù dải có hiện hay không — bọc
   * thêm một `div` lúc có dải là gắn lại cả màn, làm mất phần sửa chưa lưu,
   * đúng lúc mất kết nối nên chưa lưu lên được.
   */
  return (
    <>
      <Fragment key={userId ?? ''}>{children}</Fragment>
      {/* SAU màn con trong DOM (dải là `fixed`, nhìn không đổi): Tab đi hết màn rồi mới tới dải,
          không chặn đầu mọi lượt Tab (review QA-01c #1). */}
      {serverUnreachable === true ? <ConnectionStrip onRetry={onRetry} /> : null}
      {/* UX-40: mất mạng (trình duyệt báo offline) — dải trên cùng kèm số thao tác chờ gửi. */}
      <OfflineBanner />
    </>
  );
}

/** Đường hiện tại có phải một màn ai cũng vào được không. */
function matchesPublicRoute(pathname: string): boolean {
  const patterns: readonly string[] = import.meta.env.DEV
    ? [...PUBLIC_ROUTE_PATTERNS, ...DEV_PUBLIC_ROUTE_PATTERNS]
    : PUBLIC_ROUTE_PATTERNS;

  return patterns.some((path) => matchPath({ path, end: true }, pathname) !== null);
}

/**
 * Nửa có trạng thái: đọc phiên, mở phiên, và đưa mọi thứ xuống cổng.
 *
 * ## Vì sao KHÔNG dùng `useSession()` và KHÔNG nhập `./sessionSetup` tĩnh
 *
 * Route gốc nhập tĩnh module này, nên **mọi thứ module này nhập tĩnh đều nằm
 * trong chunk vào** — thứ người dùng tải về trước khi thấy một điểm ảnh nào.
 * `useSession` (`@/hooks/useSession`) nhập `@/lib/auth/session`, mà `session.ts`
 * kéo theo `@/lib/http` và `./refresh` (zod); `./sessionSetup` kéo thêm store,
 * `queryClient` và sổ theo dõi nền. Đã **đo**: cả khối ấy là **21,5 KiB gzip**
 * trên chunk vào, đủ làm hỏng cổng ngân sách (182,0 / 175 KiB).
 *
 * Nên phiên được đọc thẳng từ `@/lib/auth/state` — file chỉ có đúng một dòng
 * `import type`, không kéo theo mã chạy nào — và hành vi y hệt, vì
 * `getSession`/`subscribeToSession` của `session.ts` chỉ là lớp bọc gọi thẳng
 * `getSessionSnapshot`/`subscribeSession`. Còn `./sessionSetup` được nạp bằng
 * `import()` **động**, đúng cách chính nó đã làm với `@/api/appClient`.
 */
export function SessionBootstrap({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(subscribeSession, getSessionSnapshot, getSessionSnapshot);
  const location = useLocation();
  const [setupFailed, setSetupFailed] = useState(false);
  const previousStatus = useRef(session.status);
  const sessionEnded = useRef(false);

  /*
   * "Phiên vừa kết thúc" tính NGAY trong lượt vẽ, không đợi một effect.
   *
   * Lượt chuyển hướng xảy ra ở đúng lượt vẽ đầu tiên thấy `anonymous`; một
   * effect chạy sau đó, nên `<Navigate>` đã đi rồi và đi tay không. Đây là một
   * giá trị suy từ lượt vẽ trước chứ không phải một trạng thái riêng, nên nó là
   * `useRef` chứ không phải `useState` — không có lượt vẽ thừa nào.
   */
  // FL-11U-05: a boot refresh refused with SESSION_REVOKED also ended a session (never authenticated here).
  // U59: cookie hết hạn/bị xoá chỉ cho 401 trơn; máy này từng có phiên thì vẫn là "phiên đã kết thúc".
  if (
    session.status === 'anonymous' &&
    (previousStatus.current === 'authenticated' || isSessionRevoked() || hadDeviceSession())
  ) {
    sessionEnded.current = true;
  } else if (session.status === 'authenticated') {
    sessionEnded.current = false;
  }

  previousStatus.current = session.status;

  // /welcome (trang giới thiệu) không hỏi máy chủ: khách chưa có gì để mở, và mỗi lượt gia hạn
  // hỏng là một dòng lỗi mạng trên trang mặt tiền. Rời khỏi đó (sang /login) thì effect chạy lại.
  const skipProbe = location.pathname === ROUTES.welcome;

  useEffect(() => {
    if (skipProbe) {
      return undefined;
    }

    let cancelled = false;

    void import('./sessionSetup')
      .then(({ startAppSession }) => startAppSession())
      .catch(() => {
        if (!cancelled) {
          setSetupFailed(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [skipProbe]);

  const onRetry = useCallback(() => {
    setSetupFailed(false);
    void import('./sessionSetup')
      .then(({ retryAppSession }) => retryAppSession())
      .catch(() => setSetupFailed(true));
  }, []);

  return (
    <SessionGate
      isPublic={matchesPublicRoute(location.pathname)}
      loginHref={`${ROUTES.login}?next=${encodeURIComponent(location.pathname + location.search + location.hash)}`}
      onRetry={onRetry}
      pathname={location.pathname}
      sessionEnded={sessionEnded.current}
      serverError={session.serverError}
      serverUnreachable={session.serverUnreachable}
      // "Chưa mở được ứng dụng" chỉ đúng khi tầng phiên vẫn chưa cấu hình: màn khác thử lại
      // cấu hình được rồi thì cổng rơi về nhánh `serverUnreachable` → "Thử lại" (NO-372).
      setupFailed={setupFailed && getOptionalAuthConfig() === null}
      status={session.status}
      userId={session.user?.id ?? null}
    >
      {children}
    </SessionGate>
  );
}
