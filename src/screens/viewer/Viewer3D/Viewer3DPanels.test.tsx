/**
 * [VP] Cột panel phụ của `Viewer3D` — bài kiểm chứng minh panel THẬT SỰ hiện ra.
 *
 * Không phải "biên dịch được": mỗi ca dưới đây dựng `Viewer3DPanels` với đúng
 * điều kiện của một panel rồi đòi thấy VÙNG của chính panel ấy trong DOM, bằng
 * nhãn mà panel tự khai (`PropertyInspector.tsx:66`,
 * `RoomAreaPanel.chrome.tsx:43`, `FurnitureLibraryPanel.tsx:74`,
 * `HistoryPanel.chrome.tsx:49`) chứ không bằng một `data-testid` do bài kiểm
 * tự cắm vào.
 *
 * `Viewer3DPanels` thuần từ props (R-70), nên không màn 3D nào phải dựng ở đây:
 * bốn container panel bên dưới tự đọc phiên và kho của chúng, và
 * `renderWithProviders` cấp đúng hai thứ ấy.
 */

import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createSampleBuilding } from '@/domain/spatial/__fixtures__/sampleBuilding';
import { normalizeSpatial } from '@/domain/spatial/normalize';
import { renderWithProviders } from '@/lib/testing/render';
import { useStore } from '@/store';

import {
  Viewer3DPanels,
  VIEWER_3D_ENTER_WALL_EDIT_LABEL,
  VIEWER_3D_EXIT_WALL_EDIT_LABEL,
  VIEWER_3D_FURNITURE_PANEL_LABEL,
  VIEWER_3D_HISTORY_PANEL_LABEL,
  VIEWER_3D_EXPLODED_LINK_LABEL,
  VIEWER_3D_MEASURE_LINK_LABEL,
  VIEWER_3D_OVERLAY_LINK_LABEL,
  VIEWER_3D_ROOMS_PANEL_LABEL,
  VIEWER_3D_SIBLINGS_LABEL,
  type Viewer3DPanelId,
  type Viewer3DPanelsProps,
} from './Viewer3DPanels';

/*
 * Nạp trước bốn module mà `Viewer3DPanels` nhập bằng `lazy()` (`Viewer3DPanels.tsx:57-68`).
 *
 * `LAZY_WAIT` dưới đây là 4 000 ms và đã kẹt trần: nó phải nằm dưới `testTimeout` 5 000 ms
 * (mặc định của vitest — `vitest.config.ts` không khai nó). Khi bài này chạy cùng cả bộ 341 tệp,
 * 4 000 ms ấy phải gánh cả lượt resolve/transform/nạp bốn cây module panel, nên nó hết hạn ở
 * `:161` — cùng một bài, cùng một khẳng định, chỉ khác chỗ tốn thời gian. Nạp trước ở đây đưa
 * việc biên dịch sang pha `collect`, pha không bị `testTimeout` chặn, nên 4 000 ms chỉ còn đo
 * việc render: một panel hỏng THẬT báo đỏ nhanh hơn, không chậm hơn.
 *
 * `lazy()` trong mã sản phẩm KHÔNG đổi — promise của nó chỉ phân giải từ cache module.
 */
import '@/screens/viewer/FurnitureLibraryPanel';
import '@/screens/viewer/HistoryPanel';
import { HISTORY_PANEL_TEST_IDS } from '@/screens/viewer/HistoryPanel/historyPanelTypes';
import '@/screens/viewer/RoomAreaPanel';

/** `window.matchMedia` thật của môi trường, trả lại nguyên vẹn sau mỗi lượt. */
let originalMatchMedia: typeof window.matchMedia;

/**
 * Khung nhìn máy để bàn cho mọi lượt kiểm — cùng khuôn giả lập đã chốt ở
 * `FurnitureLibraryPanel.test.tsx:296-314` và `ViewerShell.test.tsx:405-431`.
 *
 * jsdom KHÔNG cài `window.matchMedia`, mà `useAppShell` (qua `useBreakpoint`)
 * hỏi nó ngay lượt dựng đầu của thư viện đồ nội thất. Thiếu bản giả này thì panel
 * ném lỗi và ranh giới lỗi của chính nó nuốt mất — đúng thứ ranh giới ấy sinh
 * ra để làm, nên bài kiểm sẽ thấy "Có trục trặc" chứ không thấy một lỗi.
 */
function installDesktopViewport(): void {
  originalMatchMedia = window.matchMedia;

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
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
}

beforeEach(() => {
  vi.stubEnv('VITE_USE_MOCK_API', 'true');
  installDesktopViewport();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
});

/** Một mã tường hợp lệ theo `domain/spatial/ids.ts` — tiền tố `W`, thân base36. */
/**
 * Hạn chờ cho các panel nạp bằng `lazy` (xem đầu `Viewer3DPanels.tsx`).
 *
 * Hạn mặc định của `waitFor` là 1000 ms, và lượt `import()` ĐẦU TIÊN của một
 * panel trong vitest phải biên dịch cả cây module nên thường vượt mốc đó — bài
 * đầu tiên đo được 1043 ms. Đây là chi phí của lần nạp đầu trong môi trường
 * test, không phải dấu hiệu panel chậm: sau khi chunk đã nằm trong bộ nhớ đệm
 * của vitest, mọi lượt sau về gần như tức thì.
 *
 * Con số nằm dưới `testTimeout` 5000 ms của vitest, nên một panel thật sự hỏng
 * vẫn làm bài kiểm đỏ chứ không treo.
 */
const LAZY_WAIT = { timeout: 4000 } as const;

const WALL_ID = 'W-0000000000A';
/** Một mã tầng hợp lệ; thư viện đồ nội thất lọc "Đã phát hiện" theo tầng. */
const FLOOR_ID = 'L-0000000000A';
const PROJECT_ID = 'P-VIEWER3D';

const noop = (): void => {
  /* không có màn nào ở phía bên kia trong bài kiểm này. */
};

/** Cột panel với trạng thái đóng/mở thật, đúng như container giữ nó. */
function StatefulPanels(
  overrides: Partial<Viewer3DPanelsProps> & { readonly initialPanelId?: Viewer3DPanelId | null },
) {
  const [openPanelId, setOpenPanelId] = useState<Viewer3DPanelId | null>(
    overrides.initialPanelId ?? null,
  );

  return (
    <Viewer3DPanels
      canEditWallGeometry={false}
      floorId={FLOOR_ID}
      isWallEditing={false}
      onToggleWallEditing={noop}
      onCheckWallGaps={noop}
      onDismissInspector={noop}
      onModelDropped={noop}
      onNavigateToObject={noop}
      onOpenExport={noop}
      onOpenRuleScreen={noop}
      onOpenScreen={noop}
      projectId={PROJECT_ID}
      saveLabel={null}
      selectedEntityId={null}
      selectedEntityIds={[]}
      {...overrides}
      onTogglePanel={(panelId) => {
        setOpenPanelId(panelId);
        overrides.onTogglePanel?.(panelId);
      }}
      openPanelId={openPanelId}
    />
  );
}

function renderPanels(
  overrides: Partial<Viewer3DPanelsProps> & { readonly initialPanelId?: Viewer3DPanelId | null } = {},
) {
  return renderWithProviders(<StatefulPanels {...overrides} />);
}

/* -------------------------------------------------------------------------- */
/* [VP-2] Ba bảng phụ — bấm nút bật thì bảng hiện ra.                           */
/* -------------------------------------------------------------------------- */

describe('[VP-2] ba bảng phụ bật/tắt được', () => {
  it('bấm "Diện tích phòng" thì bảng diện tích hiện ra', async () => {
    renderPanels();

    fireEvent.click(screen.getByRole('button', { name: VIEWER_3D_ROOMS_PANEL_LABEL }));

    await waitFor(() => {
      expect(screen.getByRole('region', { name: /diện tích phòng/i })).toBeInTheDocument();
    }, LAZY_WAIT);
  });

  it('cổng nạp kho đang nạp thì bảng diện tích ở "đang tải"; nạp xong thì rời trạng thái ấy (B-V8-04)', async () => {
    act(() => {
      useStore.getState().setSpatial(normalizeSpatial(createSampleBuilding()), null);
      useStore.getState().setSpatialLoading(true);
    });

    try {
      renderWithProviders(<StatefulPanels />, { keepStore: true });
      fireEvent.click(screen.getByRole('button', { name: VIEWER_3D_ROOMS_PANEL_LABEL }));

      const busy = await screen.findByLabelText('Đang tính diện tích…', {}, LAZY_WAIT);
      expect(busy).toHaveAttribute('aria-busy', 'true');

      act(() => {
        useStore.getState().setSpatialLoading(false);
      });
      await waitFor(() => {
        expect(screen.queryByLabelText('Đang tính diện tích…')).toBeNull();
      });
    } finally {
      act(() => {
        useStore.getState().setSpatial(null, null);
      });
    }
  });

  it('bấm "Thư viện đồ nội thất" thì thư viện nội thất hiện ra', async () => {
    renderPanels();

    fireEvent.click(screen.getByRole('button', { name: VIEWER_3D_FURNITURE_PANEL_LABEL }));

    await waitFor(() => {
      expect(screen.getByRole('region', { name: 'Thư viện nội thất' })).toBeInTheDocument();
    }, LAZY_WAIT);
  });

  it('bấm "Lịch sử thao tác" thì bảng lịch sử chỉnh sửa hiện ra', async () => {
    renderPanels();

    fireEvent.click(screen.getByRole('button', { name: VIEWER_3D_HISTORY_PANEL_LABEL }));

    await waitFor(() => {
      expect(screen.getByTestId(HISTORY_PANEL_TEST_IDS.root)).toBeInTheDocument();
    }, LAZY_WAIT);
  });

  it('mở bảng thứ hai thì bảng thứ nhất đóng lại — cột 344 chỉ chứa nổi một bảng', async () => {
    renderPanels();

    fireEvent.click(screen.getByRole('button', { name: VIEWER_3D_ROOMS_PANEL_LABEL }));
    await waitFor(() => {
      expect(screen.getByRole('region', { name: /diện tích phòng/i })).toBeInTheDocument();
    }, LAZY_WAIT);

    fireEvent.click(screen.getByRole('button', { name: VIEWER_3D_HISTORY_PANEL_LABEL }));

    await waitFor(() => {
      expect(screen.getByTestId(HISTORY_PANEL_TEST_IDS.root)).toBeInTheDocument();
    }, LAZY_WAIT);
    expect(screen.queryByRole('region', { name: /diện tích phòng/i })).toBeNull();
  });

  it('chưa biết tầng thì nút "Thư viện đồ nội thất" KHÔNG được dựng (R-73, không nút chết)', () => {
    renderPanels({ floorId: null });

    expect(screen.queryByRole('button', { name: VIEWER_3D_FURNITURE_PANEL_LABEL })).toBeNull();
    expect(screen.getByRole('button', { name: VIEWER_3D_ROOMS_PANEL_LABEL })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: VIEWER_3D_HISTORY_PANEL_LABEL })).toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/* [VP-3] A12 — Esc đóng bảng đang mở.                                         */
/* -------------------------------------------------------------------------- */

describe('[VP-3] A12 — Esc đóng lớp trên cùng', () => {
  it('Esc đóng bảng phụ đang mở', async () => {
    const onTogglePanel = vi.fn();
    renderPanels({ initialPanelId: 'history', onTogglePanel });

    await waitFor(() => {
      expect(screen.getByTestId(HISTORY_PANEL_TEST_IDS.root)).toBeInTheDocument();
    }, LAZY_WAIT);

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onTogglePanel).toHaveBeenCalledWith(null);
    await waitFor(() => {
      expect(screen.queryByTestId(HISTORY_PANEL_TEST_IDS.root)).toBeNull();
    }, LAZY_WAIT);
  });

  it('không bảng nào mở thì Esc KHÔNG bị cột panel nuốt mất', () => {
    const onTogglePanel = vi.fn();
    renderPanels({ onTogglePanel });

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onTogglePanel).not.toHaveBeenCalled();
  });
});

/* -------------------------------------------------------------------------- */
/* [VP-4] Cửa vào CHẾ ĐỘ sửa hình học tường.                                    */
/* -------------------------------------------------------------------------- */

describe('[VP-4] cửa vào chế độ sửa hình học tường', () => {
  it('vùng chọn không phải tường thì nút KHÔNG được dựng (R-73, không nút chết)', () => {
    renderPanels({ selectedEntityId: WALL_ID, selectedEntityIds: [WALL_ID] });

    expect(screen.queryByRole('button', { name: VIEWER_3D_ENTER_WALL_EDIT_LABEL })).toBeNull();
  });

  it('đang chọn tường thì nút hiện ra và bấm được', () => {
    const onToggleWallEditing = vi.fn();
    renderPanels({
      canEditWallGeometry: true,
      onToggleWallEditing,
      selectedEntityId: WALL_ID,
      selectedEntityIds: [WALL_ID],
    });

    const enter = screen.getByRole('button', { name: VIEWER_3D_ENTER_WALL_EDIT_LABEL });
    expect(enter).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(enter);

    expect(onToggleWallEditing).toHaveBeenCalledTimes(1);
  });

  it('chế độ đang bật thì cùng nút ấy đổi thành lối ra', () => {
    renderPanels({
      canEditWallGeometry: true,
      isWallEditing: true,
      selectedEntityId: WALL_ID,
      selectedEntityIds: [WALL_ID],
    });

    const exit = screen.getByRole('button', { name: VIEWER_3D_EXIT_WALL_EDIT_LABEL });
    expect(exit).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: VIEWER_3D_ENTER_WALL_EDIT_LABEL })).toBeNull();
  });
});

describe('[VP-9] lối vào ba màn 3D anh em (B-V9-01)', () => {
  it('mỗi nút gọi onOpenScreen với đúng màn của nó', () => {
    const onOpenScreen = vi.fn();
    renderPanels({ onOpenScreen });

    const siblings = within(screen.getByRole('navigation', { name: VIEWER_3D_SIBLINGS_LABEL }));
    fireEvent.click(siblings.getByRole('button', { name: VIEWER_3D_EXPLODED_LINK_LABEL }));
    fireEvent.click(siblings.getByRole('button', { name: VIEWER_3D_MEASURE_LINK_LABEL }));
    fireEvent.click(siblings.getByRole('button', { name: VIEWER_3D_OVERLAY_LINK_LABEL }));

    expect(onOpenScreen.mock.calls).toEqual([['exploded'], ['measure'], ['overlay']]);
  });

  it('chưa có tầng thì không dựng nút đối chiếu — không có tầng nào ở đầu bên kia', () => {
    renderPanels({ floorId: null });

    expect(screen.queryByRole('button', { name: VIEWER_3D_OVERLAY_LINK_LABEL })).toBeNull();
    expect(screen.getByRole('button', { name: VIEWER_3D_EXPLODED_LINK_LABEL })).toBeTruthy();
  });
});
