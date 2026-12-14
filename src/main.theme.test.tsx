/**
 * BUG-P07-006 / catalog-C2 33R-A-024 — chủ đề đã lưu phải áp ở GỐC ứng dụng.
 *
 * Dựng đúng `src/main.tsx` (không mount màn `/tai-khoan`), với router thay bằng một route rỗng:
 * `<html class="dark">` phải có chỉ vì `app-theme-mode=dark`, trên bất kỳ route nào.
 */

import { act, waitFor } from '@testing-library/react';
import type * as ReactDOMClient from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

// main.tsx không gỡ gốc React; còn gốc sống thì việc render có thể chạy sau khi môi trường bị dọn
// ("window is not defined" ngoài mọi ca). Giữ lại từng gốc để gỡ sau mỗi ca.
const roots = vi.hoisted((): ReactDOMClient.Root[] => []);
vi.mock('react-dom/client', async (importOriginal) => {
  const original = await importOriginal<typeof ReactDOMClient>();
  const createRoot: typeof original.createRoot = (...args) => {
    const root = original.createRoot(...args);
    roots.push(root);
    return root;
  };

  return { ...original, default: { ...original, createRoot }, createRoot };
});

vi.mock('./routes', async () => {
  const { createMemoryRouter } = await import('react-router-dom');

  return { router: createMemoryRouter([{ path: '/', element: null }]) };
});
vi.mock('./components/shell/ServerFeatureFlagSync', () => ({ ServerFeatureFlagSync: () => null }));

afterEach(() => {
  act(() => roots.splice(0).forEach((root) => root.unmount()));
  document.documentElement.classList.remove('dark');
  window.localStorage.clear();
});

describe('[33R-A-024] chủ đề đã lưu áp ở gốc app khi tải đầy đủ một route', () => {
  it('app-theme-mode=dark thì <html> mang lớp dark mà không cần mở /tai-khoan', async () => {
    window.localStorage.setItem('app-theme-mode', 'dark');
    document.body.innerHTML = '<div id="root"></div>';

    await import('./main');

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });
    expect(window.localStorage.getItem('app-theme-mode')).toBe('dark');
  });

  // Q2 (questions.md, 2026-10-15 = YES): ThemeSync áp cùng cách giải 'system' ở mọi route.
  it('[33R-C-001] app-theme-mode=system + hệ điều hành tối thì <html> tối, khoá vẫn là "system"', async () => {
    vi.resetModules();
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    window.localStorage.setItem('app-theme-mode', 'system');
    document.body.innerHTML = '<div id="root"></div>';

    await import('./main');

    await waitFor(() => {
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });
    expect(window.localStorage.getItem('app-theme-mode')).toBe('system');
    vi.unstubAllGlobals();
  });
});
