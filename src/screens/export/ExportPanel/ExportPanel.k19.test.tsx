/** K19 — "Xuất .glb" ra bản đầy đủ ở trang 3D; worker chỉ chạy khi chọn "GLB nhẹ". */
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { createSampleBuilding } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial } from '@/domain/spatial/normalize';
import { createTestQueryClient } from '@/lib/testing/render';
import { useStore } from '@/store';

import { createExportPanelGateway } from './exportPanelGateway';
import { useExportPanel } from './useExportPanel';

function mount(onOpenFullGlb?: () => void) {
  const graph = createSampleBuilding();
  const store = useStore.getState();
  store.setUserRoles(['engineer']);
  store.setFloors(graph.levels);
  store.setSpatial(normalizeSpatial(graph), 'v-test');
  const startGlbExport = vi.fn(() => new Promise<never>(() => undefined));
  const gateway = { ...createExportPanelGateway({ deliver: vi.fn() }), startGlbExport };
  const client = createTestQueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const hook = renderHook(
    () =>
      useExportPanel({
        projectId: 'P-000000001',
        gateway,
        exportAlreadyConfirmed: true,
        ...(onOpenFullGlb !== undefined ? { onOpenFullGlb } : {}),
      }),
    { wrapper },
  );
  return { ...hook, startGlbExport };
}

describe('K19 — GLB đầy đủ là đường chính', () => {
  it('nút Xuất .glb mở trang 3D, không chạy worker', async () => {
    const onOpenFullGlb = vi.fn();
    const { result, startGlbExport } = mount(onOpenFullGlb);
    act(() => result.current.onSelectFormat('glb'));
    act(() => result.current.onExport());
    expect(onOpenFullGlb).toHaveBeenCalledTimes(1);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(startGlbExport).not.toHaveBeenCalled();
    expect(result.current.formats.find((f) => f.id === 'glb')?.extensionLabel).toBe('Mô hình 3D đầy đủ (.glb)');
  });

  it('GLB nhẹ chạy worker, không mở trang 3D', async () => {
    const onOpenFullGlb = vi.fn();
    const { result, startGlbExport } = mount(onOpenFullGlb);
    act(() => result.current.onSelectFormat('glb'));
    act(() => result.current.onExportLite?.());
    await waitFor(() => expect(startGlbExport).toHaveBeenCalledTimes(1));
    expect(onOpenFullGlb).not.toHaveBeenCalled();
  });

  it('chọn định dạng khác thì không có GLB nhẹ', () => {
    const { result } = mount(vi.fn());
    act(() => result.current.onSelectFormat('spatial-json'));
    expect(result.current.onExportLite).toBeUndefined();
  });

  it('không có đường đầy đủ thì Xuất .glb vẫn chạy worker (nhãn bản rút gọn)', async () => {
    const { result, startGlbExport } = mount();
    act(() => result.current.onSelectFormat('glb'));
    expect(result.current.onExportLite).toBeUndefined();
    act(() => result.current.onExport());
    await waitFor(() => expect(startGlbExport).toHaveBeenCalledTimes(1));
    expect(result.current.formats.find((f) => f.id === 'glb')?.extensionLabel).toBe('Mô hình 3D, bản rút gọn (.glb)');
  });
});
