/**
 * K19 L5 — màn tải bản vẽ khoá vùng tải tới khi dự án có phong cách và loại nhà: view ẩn vùng kéo thả và bỏ qua
 * tệp thả vào; container nối thẻ "Trước khi tải bản vẽ" với cài đặt dự án, lưu xong thì vùng tải hiện.
 */

import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createMockApiClient } from '@/api/__mocks__/client';
import type { SeparateUnitsApi } from '@/hooks/useSeparateUnitsFlag';
import { createNetworkMonitor } from '@/lib/offline/networkMonitor';
import { renderWithProviders } from '@/lib/testing/render';

import { DROP_ZONE_TEST_ID } from './FloorUploadDropZone';
import { FloorUploadScreenView } from './FloorUploadScreen';
import { FloorUploadScreenContainer } from './FloorUploadScreen.container';
import { scenarioFor } from './FloorUploadScreen.stories';
import { createFloorUploadGateway } from './floorUploadGateway';

beforeEach(() => {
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
  vi.restoreAllMocks();
});

describe('FloorUploadScreenView — khoá vùng tải (K19 L5)', () => {
  const base = scenarioFor('empty');

  it('khoá: hiện thẻ chọn, không vùng kéo thả, thả tệp không làm gì', () => {
    const onFilesDropped = vi.fn();
    const { container } = renderWithProviders(
      <FloorUploadScreenView {...base} isUploadLocked onFilesDropped={onFilesDropped} preUploadChoice={<p>Thẻ chọn trước</p>} />,
    );
    expect(screen.getByText('Thẻ chọn trước')).toBeInTheDocument();
    expect(screen.queryByTestId(DROP_ZONE_TEST_ID)).toBeNull();
    fireEvent.drop(container.firstElementChild as Element, { dataTransfer: { files: [new File(['x'], 'mat-bang.png')] } });
    expect(onFilesDropped).not.toHaveBeenCalled();
  });

  it('mở khoá: vùng kéo thả như cũ', () => {
    renderWithProviders(<FloorUploadScreenView {...base} isUploadLocked={false} preUploadChoice={<p>Tóm tắt</p>} />);
    expect(screen.getByTestId(DROP_ZONE_TEST_ID)).toBeInTheDocument();
  });
});

describe('FloorUploadScreenContainer — chọn rồi mới tải (K19 L5)', () => {
  it('dự án chưa chọn: thẻ chọn thay vùng tải; lưu xong thì vùng tải hiện và tóm tắt ở trên', async () => {
    let stored: Record<string, unknown> = {
      buildingType: 'residential',
      confidenceThreshold: 0.75,
      defaultScaleMmPerPx: 1,
      lengthUnit: 'mm',
      snapToleranceMm: 50,
      revision: 2,
    };
    const settingsApi = {
      projectSettings: {
        read: vi.fn(async () => ({ ok: true, data: { ...stored } })),
        replace: vi.fn(async ({ body }: { body: Record<string, unknown> }) => {
          stored = { ...body, revision: 3 };
          return { ok: true, data: { ...stored } };
        }),
      },
    } as unknown as SeparateUnitsApi;
    const gateway = createFloorUploadGateway(createMockApiClient(), {
      networkMonitor: createNetworkMonitor({ ping: () => new Promise<boolean>(() => undefined) }),
    });

    renderWithProviders(<FloorUploadScreenContainer gateway={gateway} projectId="project-1" settingsApi={settingsApi} />);

    await screen.findByRole('radiogroup', { name: 'Phong cách' });
    expect(screen.queryByTestId(DROP_ZONE_TEST_ID)).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: 'Đông Dương' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Biệt thự' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Lưu và tiếp tục' }));
    });

    await waitFor(() => expect(screen.getByText('Phong cách: Đông Dương · Loại nhà: Biệt thự')).toBeInTheDocument());
    expect(stored).toMatchObject({ sceneStyle: 'dong-duong', houseType: 'biet-thu', buildingType: 'residential' });
    expect(screen.queryByRole('radiogroup', { name: 'Phong cách' })).toBeNull();
  });
});
