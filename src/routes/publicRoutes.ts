/**
 * Màn nào ai cũng vào được — tách khỏi `SessionBootstrap.tsx` để `lazyScreens.ts` dùng chung
 * mà file component không phải xuất một hàm thường (`react-refresh/only-export-components`).
 */

import { matchPath } from 'react-router-dom';

import { DEV_PUBLIC_ROUTE_PATTERNS, PUBLIC_ROUTE_PATTERNS } from './paths';

/** Đường hiện tại có phải một màn ai cũng vào được không. */
export function matchesPublicRoute(pathname: string): boolean {
  const patterns: readonly string[] = import.meta.env.DEV
    ? [...PUBLIC_ROUTE_PATTERNS, ...DEV_PUBLIC_ROUTE_PATTERNS]
    : PUBLIC_ROUTE_PATTERNS;

  return patterns.some((path) => matchPath({ path, end: true }, pathname) !== null);
}
