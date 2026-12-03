/** UX-03: xuất xong thì trang báo bằng toast, không chỉ thanh tải của trình duyệt. */
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createTestQueryClient } from '@/lib/testing/render';

import type { ExportedFileRow } from './types';

const files = vi.hoisted(() => ({ value: [] as readonly ExportedFileRow[] }));

vi.mock('./useExportPanel', () => ({
  useExportPanel: () => ({ status: 'success', exportedFiles: files.value }),
}));
vi.mock('./ExportPanel', () => ({ ExportPanel: () => null }));
vi.mock('@/screens/system/EditorTour', () => ({ EditorTourContainer: () => null }));

const { ExportPanelContainer } = await import('./ExportPanel.container');

const row = (id: string, extra: Partial<ExportedFileRow> = {}): ExportedFileRow => ({
  id,
  fileName: `${id}.glb`,
  sizeLabel: '1 KB',
  momentLabel: 'vừa xong',
  formatId: 'glb',
  ...extra,
});

afterEach(cleanup);

describe('ExportPanelContainer — toast sau khi xuất (UX-03)', () => {
  it('chỉ báo tệp mới, không báo lịch sử có sẵn lúc mở hay hàng khôi phục', () => {
    const onToast = vi.fn();
    const client = createTestQueryClient();
    const view = () => (
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <ExportPanelContainer projectId="p1" onToast={onToast} />
        </MemoryRouter>
      </QueryClientProvider>
    );
    files.value = [row('cu')];
    const { rerender } = render(view());
    expect(onToast).not.toHaveBeenCalled();

    files.value = [row('khoi-phuc', { isRestored: true }), row('cu')];
    rerender(view());
    expect(onToast).not.toHaveBeenCalled();

    files.value = [row('moi'), row('cu')];
    rerender(view());
    expect(onToast).toHaveBeenCalledTimes(1);
    expect(onToast.mock.calls[0]?.[0]).toMatchObject({ message: expect.stringContaining('Đã xuất moi.glb') });
  });
});
