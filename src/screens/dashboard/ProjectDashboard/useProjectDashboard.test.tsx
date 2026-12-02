import { act, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import type { HttpError } from '@/lib/http';
import { queryKeys } from '@/lib/query/queryKeys';
import { renderWithProviders } from '@/lib/testing/render';
import type { ProjectRole } from '@/types/project';

import type { DashboardProject, DashboardProjectList, DashboardProjectsGateway } from './projectsGateway';
import {
  DASHBOARD_LIST_STATE_KEY,
  readListState,
  useProjectDashboard,
  type ProjectDashboardActions,
  type ProjectDashboardModel,
  type UseProjectDashboardOptions,
} from './useProjectDashboard';

beforeAll(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
});

const NAME_HQ = 'Toà nhà HQ';

function project(patch: Partial<DashboardProject> = {}): DashboardProject {
  return {
    id: 'prj-1',
    name: NAME_HQ,
    floorCount: 2,
    areaM2: 100,
    status: 'qc',
    wallsReviewedCount: 1,
    wallsTotalCount: 10,
    updatedAtMs: Date.parse('2026-01-01T00:00:00.000Z'),
    members: [],
    planVariant: 0,
    defaultFloorId: 'floor-1',
    ...patch,
  };
}

function httpError(status: number, code: string): HttpError {
  return { kind: 'http', status, code, requestId: 'req-1', retryable: false, raw: {} };
}

interface FakeServer {
  readonly gateway: DashboardProjectsGateway;
  readonly rename: ReturnType<typeof vi.fn<(id: string, name: string) => Promise<void>>>;
  readonly remove: ReturnType<typeof vi.fn<(id: string) => Promise<void>>>;
  /** Deletes a row behind the gateway's back, as the server would. */
  readonly drop: (id: string) => void;
}

/** A server that remembers: a refetch after a write reads what the write left behind. */
function fakeServer(initial: DashboardProject[], droppedCount = 0): FakeServer {
  let rows = initial;
  const rename = vi.fn<(id: string, name: string) => Promise<void>>((id, name) => {
    rows = rows.map((row) => (row.id === id ? { ...row, name } : row));
    return Promise.resolve();
  });
  const remove = vi.fn<(id: string) => Promise<void>>((id) => {
    rows = rows.filter((row) => row.id !== id);
    return Promise.resolve();
  });
  return {
    rename,
    remove,
    drop: (id) => {
      rows = rows.filter((row) => row.id !== id);
    },
    gateway: {
      listSummaries: () => Promise.resolve<DashboardProjectList>({ projects: rows, droppedCount }),
      rename,
      remove,
    },
  };
}

let observed: { model: ProjectDashboardModel; actions: ProjectDashboardActions } | null = null;

function Probe({ options }: { readonly options: UseProjectDashboardOptions }) {
  observed = useProjectDashboard(options);
  return null;
}

function mount(options: UseProjectDashboardOptions) {
  observed = null;
  return renderWithProviders(
    <MemoryRouter>
      <Probe options={options} />
    </MemoryRouter>,
  );
}

function dash() {
  if (observed === null) throw new Error('hook did not run');
  return observed;
}

const names = (): string[] => dash().model.rows.map((row) => row.name);

describe('useProjectDashboard delete rule', () => {
  // [9P-C-003] rename needs project.settings.edit (engineer ok); delete is admin-only like the settings danger zone.
  it.each([
    ['engineer', true, false],
    ['admin', true, true],
    ['viewer', false, false],
  ] as const)('[9P-C-003] %s: canDelete=%s canDeleteProject=%s', (role, canDelete, canDeleteProject) => {
    mount({ role, fetchList: () => new Promise(() => undefined) });

    expect([dash().model.canDelete, dash().model.canDeleteProject]).toEqual([canDelete, canDeleteProject]);
  });
});

describe('useProjectDashboard states', () => {
  it('does not say forbidden for a viewer while the list is still loading', () => {
    mount({ role: 'viewer', fetchList: () => new Promise(() => undefined) });

    expect(dash().model.state).toBe('loading');
  });

  it('says forbidden for a viewer once data has arrived, and keeps the rows', async () => {
    mount({ role: 'viewer', gateway: fakeServer([project()]).gateway });

    await waitFor(() => expect(dash().model.state).toBe('forbidden'));
    expect(names()).toEqual([NAME_HQ]);
    expect(dash().model.canDelete).toBe(false);
  });

  it('UX41 U46: a viewer is offered "Xem 3D" on a project awaiting review, never "Duyệt tường"', async () => {
    mount({ role: 'viewer', gateway: fakeServer([project()]).gateway });

    await waitFor(() => expect(names()).toEqual([NAME_HQ]));
    expect(dash().model.rows[0]?.actionLabel).toBe('Xem 3D');
  });

  // BUG-210: the query was only trimmed and lower-cased, so a pasted NFD "Đông Á" (letter + separate mark) matched nothing.
  it.each([
    ['NFD query, NFC name', 'Nhà Đông Á', 'mv3njh1u-Nhà Đông Á'.normalize('NFD')],
    ['NFC query, NFD name', 'Nhà Đông Á'.normalize('NFD'), 'nhà đông á'],
  ])('finds a project whatever the Unicode form — %s', async (_case, name, query) => {
    mount({ gateway: fakeServer([project({ name: `qa-run-15-dau-mv3njh1u-${name}` })]).gateway });
    await waitFor(() => expect(names()).toHaveLength(1));

    act(() => dash().actions.setSearchQuery(query));

    expect(names()).toHaveLength(1);
  });

  // BUG-42: typed without diacritics, as most people type Vietnamese, the query still finds the name.
  it.each([['nha'], ['NHA PHO'], ['tang'], ['dong']])('finds "Nhà phố 4 tầng Đông" for "%s"', async (query) => {
    mount({ gateway: fakeServer([project({ name: 'Nhà phố 4 tầng Đông' }), project({ id: 'prj-2', name: 'Kho' })]).gateway });
    await waitFor(() => expect(names()).toHaveLength(2));

    act(() => dash().actions.setSearchQuery(query));

    expect(names()).toEqual(['Nhà phố 4 tầng Đông']);
  });

  it('is partial with a notice when rows were dropped', async () => {
    mount({ gateway: fakeServer([project()], 2).gateway });

    await waitFor(() => expect(dash().model.state).toBe('partial'));
    expect(dash().model.unreadNotice).toBe('Có 2 dự án chưa đọc được');
    expect(names()).toEqual([NAME_HQ]);
  });

  it('marks the area as provisional when the floor has no scale (U07, U03)', async () => {
    mount({ gateway: fakeServer([project({ hasScale: false }), project({ id: 'prj-2', name: 'B' })]).gateway });

    await waitFor(() => expect(names()).toHaveLength(2));
    const labels = dash().model.rows.map((row) => row.statsLabel);
    expect(labels.filter((label) => /^2 tầng, ~.+m² tạm tính, chưa đặt tỷ lệ$/u.test(label))).toHaveLength(1);
    expect(labels.filter((label) => label.includes('tạm tính'))).toHaveLength(1);
  });

  it('U39: "Cập nhật gần đây" puts the last edited project first, whatever its status', async () => {
    mount({
      gateway: fakeServer([
        project({ id: 'old-qc', name: 'Cũ cần duyệt', updatedAtMs: Date.parse('2026-10-30T00:00:00.000Z') }),
        project({ id: 'new-done', name: 'Mới xong', wallsReviewedCount: 10, updatedAtMs: Date.parse('2026-10-31T00:00:00.000Z') }),
      ]).gateway,
    });

    await waitFor(() => expect(names()).toEqual(['Mới xong', 'Cũ cần duyệt']));
  });

  it('U39: a running job with no wall yet is flagged processing for the card, an idle one is not', async () => {
    mount({
      gateway: fakeServer([
        project({ id: 'run', name: 'Đang chạy', status: 'processing', wallsTotalCount: 0, wallsReviewedCount: 0, jobActive: true }),
        project({ id: 'idle', name: 'Chưa tải', status: 'processing', wallsTotalCount: 0, wallsReviewedCount: 0 }),
      ]).gateway,
    });

    await waitFor(() => expect(names()).toHaveLength(2));
    expect(dash().model.rows.map((row) => [row.name, row.isProcessing, row.statusLabel])).toEqual([
      ['Đang chạy', true, 'Đang xử lý'],
      ['Chưa tải', false, 'Chưa có bản vẽ'],
    ]);
  });

  it('U23: keeps the search, filter and sort when the list is opened again', async () => {
    const server = fakeServer([project()]);
    const first = mount({ gateway: server.gateway });
    await waitFor(() => expect(names()).toHaveLength(1));
    act(() => {
      dash().actions.setSearchQuery('HQ');
      dash().actions.setStatusFilter('qc');
      dash().actions.setSortBy('name');
      dash().actions.setViewMode('table');
    });
    first.unmount();

    mount({ gateway: server.gateway });
    expect([dash().model.searchQuery, dash().model.statusFilter, dash().model.sortBy]).toEqual(['HQ', 'qc', 'name']);
    // BUG-16: "Bảng" survives a reload too, the same way the filter does.
    expect(dash().model.viewMode).toBe('table');
  });

  it('U23: a broken or unknown saved state starts empty', () => {
    window.sessionStorage.setItem(DASHBOARD_LIST_STATE_KEY, '{"statusFilter":"bogus","sortBy":3');
    expect(readListState()).toEqual({ viewMode: 'grid', searchQuery: '', statusFilter: 'all', sortBy: 'updated' });
    window.sessionStorage.setItem(DASHBOARD_LIST_STATE_KEY, '{"searchQuery":"a","statusFilter":"bogus"}');
    expect(readListState()).toEqual({ viewMode: 'grid', searchQuery: 'a', statusFilter: 'all', sortBy: 'updated' });
  });

  it('U33: "Chia sẻ" opens the share dialog where one is wired, else the export page', async () => {
    const onShareProject = vi.fn();
    const onOpenProject = vi.fn();
    mount({ gateway: fakeServer([project()]).gateway, onShareProject, onOpenProject });
    await waitFor(() => expect(names()).toHaveLength(1));
    act(() => dash().actions.openProjectPage('prj-1', 'share'));
    expect(onShareProject).toHaveBeenCalledWith('prj-1');
    expect(onOpenProject).not.toHaveBeenCalled();
  });

  it('calls a project with a running job "Đang xử lý" even before any wall exists (U10)', async () => {
    mount({
      gateway: fakeServer([project({ status: 'processing', wallsTotalCount: 0, wallsReviewedCount: 0, jobActive: true })]).gateway,
    });

    await waitFor(() => expect(names()).toHaveLength(1));
    expect(dash().model.rows[0]?.statusLabel).toBe('Đang xử lý');
    expect(dash().model.rows[0]?.actionLabel).toBe('Xem tiến độ');
  });

  it('is empty only when nothing was read and nothing dropped', async () => {
    mount({ gateway: fakeServer([]).gateway });

    await waitFor(() => expect(dash().model.state).toBe('empty'));
    expect(dash().model.unreadNotice).toBeNull();
    expect(dash().model.canDuplicate).toBe(false);
  });

  it('is error with the error message when the read fails', async () => {
    mount({ fetchList: () => Promise.reject(new Error('mạng hỏng')) });

    await waitFor(() => expect(dash().model.state).toBe('error'));
  });

  // BUG-209: a 500 on opening the page read "Hãy thử lại thao tác vừa làm" — the person had done nothing.
  it('explains a failed read with its next step, never the heading again nor an action never taken (BUG-130, BUG-209)', async () => {
    mount({ fetchList: () => Promise.reject(httpError(500, 'INTERNAL')) });

    await waitFor(() => expect(dash().model.state).toBe('error'));
    expect(dash().model.errorMessage).toBe('Máy chủ gặp lỗi khi đọc danh sách. Bấm "Thử lại" để tải lại.');
    expect(dash().model.canRetry).toBe(true);
  });

  it('keeps the shared sentence for a lost connection, which is just as true of a page load', async () => {
    mount({ fetchList: () => Promise.reject({ kind: 'network', code: 'NETWORK', requestId: 'req-1', retryable: true, raw: {} }) });

    await waitFor(() => expect(dash().model.state).toBe('error'));
    expect(dash().model.errorMessage).toBe('Không liên lạc được với máy chủ. Kiểm tra mạng rồi thử lại.');
  });

  it('tells a 403 it may not see the list, not that the server failed or that it did something (BUG-209)', async () => {
    mount({ fetchList: () => Promise.reject(httpError(403, 'FORBIDDEN')) });

    await waitFor(() => expect(dash().model.state).toBe('error'));
    expect(dash().model.errorMessage).toBe('Tài khoản của bạn chưa được phép xem danh sách dự án. Liên hệ quản trị dự án.');
    // A retry is refused just the same (review-1 #10): no "Thử lại" to offer.
    expect(dash().model.canRetry).toBe(false);
  });

  it('narrow: a failed read still wins over collapsed (BUG-072)', async () => {
    mount({ fetchList: () => Promise.reject(new Error('mạng hỏng')), forceNarrow: true });

    await waitFor(() => expect(dash().model.state).toBe('error'));
  });

  it('says which projects have a traced plan to draw: walls detected, not floors promised (BUG-119)', async () => {
    mount({ gateway: fakeServer([project(), project({ id: 'prj-2', name: 'Chưa dò', floorCount: 4, wallsTotalCount: 0, wallsReviewedCount: 0 })]).gateway });

    await waitFor(() => expect(dash().model.rows).toHaveLength(2));
    expect(dash().model.rows.map((row) => [row.name, row.hasPlan])).toEqual([
      [NAME_HQ, true],
      ['Chưa dò', false],
    ]);
  });

  it('narrow: a successful read is collapsed', async () => {
    mount({ gateway: fakeServer([project()]).gateway, forceNarrow: true });

    await waitFor(() => expect(dash().model.state).toBe('collapsed'));
  });

  // BUG-225: at 110/125/175 % zoom the viewport is 1023.x px wide. `(width < 1024px)` is false there
  // while Tailwind's `lg:` (min-width: 1024px) is off too, so the stacked layout got the desktop list.
  it('narrow: collapsed in the 1023-1024 px sliver a fractional zoom leaves (BUG-225)', async () => {
    const width = 1023.5;
    const original = window.matchMedia;
    window.matchMedia = ((query: string) => {
      const max = /\(max-width:\s*([\d.]+)px\)/.exec(query);
      const below = /\(width\s*<\s*([\d.]+)px\)/.exec(query);
      const matches = max ? width <= Number(max[1]) : below ? width < Number(below[1]) : false;
      return { ...original(query), matches };
    }) as typeof window.matchMedia;
    try {
      mount({ gateway: fakeServer([project()]).gateway });

      await waitFor(() => expect(dash().model.state).toBe('collapsed'));
    } finally {
      window.matchMedia = original;
    }
  });
});

describe('useProjectDashboard navigation', () => {
  it('opens the floors page for a qc project that has no floor yet', async () => {
    const onOpenProject = vi.fn();
    const { defaultFloorId: _unused, ...rest } = project();
    void _unused;
    mount({ gateway: fakeServer([rest]).gateway, onOpenProject });

    await waitFor(() => expect(dash().model.rows).toHaveLength(1));
    act(() => dash().actions.openProject('prj-1', 'card'));

    expect(onOpenProject).toHaveBeenCalledWith('/projects/prj-1/floors');
  });

  it('opens the walls page of the default floor for a qc project', async () => {
    const onOpenProject = vi.fn();
    mount({ gateway: fakeServer([project()]).gateway, onOpenProject });

    await waitFor(() => expect(dash().model.rows).toHaveLength(1));
    act(() => dash().actions.openProject('prj-1', 'card'));

    expect(onOpenProject).toHaveBeenCalledWith(expect.stringContaining('/floors/floor-1/'));
  });
});

const roleEngineer: ProjectRole = 'engineer';

describe('useProjectDashboard rename', () => {
  async function startRename(server: FakeServer, onToast = vi.fn()) {
    mount({ role: roleEngineer, gateway: server.gateway, onToast });
    await waitFor(() => expect(dash().model.rows).toHaveLength(1));
    act(() => dash().actions.startRename('prj-1'));
    return onToast;
  }

  it('shows the new name at once, calls #26, and offers an undo that calls #26 with the old name', async () => {
    const server = fakeServer([project()]);
    const onToast = await startRename(server);

    act(() => dash().actions.setRenameDraft('  Tên mới  '));
    act(() => dash().actions.commitRename());

    await waitFor(() => expect(names()).toEqual(['Tên mới']));
    await waitFor(() => expect(onToast).toHaveBeenCalledTimes(1));
    expect(server.rename).toHaveBeenCalledWith('prj-1', 'Tên mới');
    const toast = onToast.mock.calls[0]?.[0] as { message: string; onUndo?: () => void };
    expect(toast.message).toBe('Đã đổi tên thành "Tên mới"');

    act(() => toast.onUndo?.());
    await waitFor(() => expect(server.rename).toHaveBeenLastCalledWith('prj-1', NAME_HQ));
    await waitFor(() => expect(names()).toEqual([NAME_HQ]));
  });

  it('quotes a long new name whole in the toast — Toast wraps it (BUG-131)', async () => {
    const server = fakeServer([project()]);
    const onToast = await startRename(server);
    const longName = `qa-run-11-b80-${'y'.repeat(66)}`;

    act(() => dash().actions.setRenameDraft(longName));
    act(() => dash().actions.commitRename());

    await waitFor(() => expect(onToast).toHaveBeenCalledWith(expect.objectContaining({ message: `Đã đổi tên thành "${longName}"` })));
    expect(names()).toEqual([longName]);
  });

  it('cancels in-flight summaries reads before the optimistic patch', async () => {
    const server = fakeServer([project()]);
    const { queryClient } = mount({ role: roleEngineer, gateway: server.gateway, onToast: vi.fn() });
    await waitFor(() => expect(dash().model.rows).toHaveLength(1));
    const cancel = vi.spyOn(queryClient, 'cancelQueries');
    act(() => dash().actions.startRename('prj-1'));
    act(() => dash().actions.setRenameDraft('Tên mới'));
    act(() => dash().actions.commitRename());

    expect(cancel).toHaveBeenCalledWith({ queryKey: queryKeys.project.summaries() });
    await waitFor(() => expect(names()).toEqual(['Tên mới']));
  });

  // BUG-207: failures went out without a state, so Toast drew them with the verified green dot (A5).
  it('puts the old name back and says why when #26 fails, as a violation', async () => {
    const server = fakeServer([project()]);
    server.rename.mockRejectedValueOnce(httpError(403, 'FORBIDDEN'));
    const onToast = await startRename(server);

    act(() => dash().actions.setRenameDraft('Tên mới'));
    act(() => dash().actions.commitRename());

    await waitFor(() => expect(onToast).toHaveBeenCalledWith({ message: 'Bạn không có quyền đổi tên dự án này.', state: 'violation' }));
    expect(names()).toEqual([NAME_HQ]);
  });

  it('names the characters, not the length, when #26 refuses a name of valid length (BUG-168)', async () => {
    const server = fakeServer([project()]);
    server.rename.mockRejectedValueOnce(httpError(422, 'VALIDATION'));
    const onToast = await startRename(server);

    act(() => dash().actions.setRenameDraft('qa\u202Eedge'));
    act(() => dash().actions.commitRename());

    await waitFor(() =>
      expect(onToast).toHaveBeenCalledWith({
        message: 'Tên dự án có ký tự không dùng được, như ký tự điều khiển hoặc ký tự đảo chiều chữ. Tên cũ đã được giữ lại.',
        state: 'violation',
      }),
    );
    expect(names()).toEqual([NAME_HQ]);
  });

  it('falls back to a generic sentence for an unknown code, never printing the code', async () => {
    const server = fakeServer([project()]);
    server.rename.mockRejectedValueOnce(httpError(500, 'SOMETHING_NEW'));
    const onToast = await startRename(server);

    act(() => dash().actions.setRenameDraft('Tên mới'));
    act(() => dash().actions.commitRename());

    await waitFor(() => expect(onToast).toHaveBeenCalledWith({ message: 'Không đổi được tên dự án. Hãy thử lại.', state: 'violation' }));
  });

  it('refuses a name outside 3-80 characters without calling the server', async () => {
    const server = fakeServer([project()]);
    const onToast = await startRename(server);

    act(() => dash().actions.setRenameDraft('ab'));
    act(() => dash().actions.commitRename());

    expect(server.rename).not.toHaveBeenCalled();
    // BUG-27: the field stays open with "ab" and says why under itself; typing on clears the complaint.
    expect(onToast).not.toHaveBeenCalled();
    expect([dash().model.renamingId, dash().model.renameDraft]).toEqual(['prj-1', 'ab']);
    expect(dash().model.renameError).toBe('Tên dự án cần từ 3 đến 80 ký tự.');
    expect(names()).toEqual([NAME_HQ]);
    act(() => dash().actions.setRenameDraft('abc'));
    expect(dash().model.renameError).toBeNull();
  });
});

describe('useProjectDashboard delete', () => {
  it('removes the row only after #27 succeeded, and confirms with a toast that has no undo (G1-32)', async () => {
    const server = fakeServer([project()]);
    let finish: () => void = () => undefined;
    server.remove.mockImplementationOnce(() => new Promise<void>((resolve) => {
        finish = () => {
          server.drop('prj-1');
          resolve();
        };
      }));
    const onToast = vi.fn();
    mount({ gateway: server.gateway, onToast });
    await waitFor(() => expect(dash().model.rows).toHaveLength(1));

    act(() => dash().actions.requestDelete('prj-1'));
    act(() => dash().actions.confirmDelete());

    expect(names()).toEqual([NAME_HQ]);
    expect(dash().model.pendingDeleteId).toBe('prj-1');

    await act(async () => {
      finish();
      await Promise.resolve();
    });
    await waitFor(() => expect(dash().model.rows).toHaveLength(0));
    expect(dash().model.pendingDeleteId).toBeNull();
    expect(onToast).toHaveBeenCalledTimes(1);
    expect(onToast.mock.calls[0]?.[0]).toMatchObject({ message: expect.stringContaining('Đã xoá dự án') });
    expect(onToast.mock.calls[0]?.[0]).not.toHaveProperty('onUndo');
  });

  it('sends one #27 for a double click on "Xoá dự án", and says it is busy meanwhile (BUG-146)', async () => {
    const server = fakeServer([project()]);
    let finish: () => void = () => undefined;
    server.remove.mockImplementationOnce(() => new Promise<void>((resolve) => {
        finish = resolve;
      }));
    mount({ gateway: server.gateway });
    await waitFor(() => expect(dash().model.rows).toHaveLength(1));

    act(() => dash().actions.requestDelete('prj-1'));
    const { confirmDelete } = dash().actions;
    act(() => {
      confirmDelete();
      confirmDelete();
    });

    expect(server.remove).toHaveBeenCalledTimes(1);
    expect(dash().model.isDeleting).toBe(true);
    await act(async () => {
      finish();
      await Promise.resolve();
    });
    await waitFor(() => expect(dash().model.isDeleting).toBe(false));
  });

  it('keeps the dialog and the row, and explains, when #27 fails', async () => {
    const server = fakeServer([project()]);
    server.remove.mockRejectedValueOnce(httpError(500, 'SOMETHING_NEW'));
    mount({ gateway: server.gateway });
    await waitFor(() => expect(dash().model.rows).toHaveLength(1));

    act(() => dash().actions.requestDelete('prj-1'));
    act(() => dash().actions.confirmDelete());

    await waitFor(() => expect(dash().model.deleteErrorMessage).toBe('Không xoá được dự án. Hãy thử lại.'));
    expect(dash().model.pendingDeleteId).toBe('prj-1');
    expect(names()).toEqual([NAME_HQ]);

    act(() => dash().actions.cancelDelete());
    expect(dash().model.deleteErrorMessage).toBeNull();
  });

  it('treats 404 as already deleted', async () => {
    const server = fakeServer([project()]);
    server.remove.mockImplementationOnce(() => {
      server.drop('prj-1');
      return Promise.reject(httpError(404, 'NOT_FOUND'));
    });
    mount({ gateway: server.gateway });
    await waitFor(() => expect(dash().model.rows).toHaveLength(1));

    act(() => dash().actions.requestDelete('prj-1'));
    act(() => dash().actions.confirmDelete());

    await waitFor(() => expect(dash().model.pendingDeleteId).toBeNull());
    expect(dash().model.rows).toHaveLength(0);
  });
});
