/**
 * Lượt kiểm của màn S-13 "Lớp đối tượng".
 *
 * Bốn bộ khẳng định dùng chung (`expectSevenStates`, `expectAccessible`,
 * `expectVietnamese`, `expectNoRawColor`) cộng ba phép đo của bản nghiệm thu mà
 * chỉ màn ĐÃ RÁP mới trả lời được:
 *
 * | mã | đo cái gì | ngưỡng |
 * |---|---|---|
 * | `[NGHIEM-1]` | bảy trạng thái của A11, không trạng thái nào ra màn trắng | 7/7 |
 * | `[NGHIEM-2]` | tổng số đối tượng ở BỐN NƠI trên màn thật | 21 / 21 / 21 / 21 |
 * | `[NGHIEM-3]` | thu gọn và không có quyền vẫn còn canvas + thanh trạng thái | không màn trắng |
 *
 * Hai phép đo còn lại của bản nghiệm thu — "kéo 20 lần → 1 bước lịch sử" (D-06)
 * và "bật ba lớp → đúng 3 màu dữ liệu" (P-06) — sống ở
 * `useObjectLayerReview.test.ts`, nơi lái được hook mà không phải dựng chuột
 * giả trên jsdom. Không đo lại ở đây để hai chỗ không trả lời lệch nhau.
 *
 * ## Một lớp render, cố ý
 *
 * Cả bảy trạng thái đi qua `ObjectLayerReviewContainer` THẬT với cổng giả, và
 * `scenarioArgsFor` đến từ `ObjectLayerReview.stories.tsx` — một bộ dữ liệu cho
 * cả story lẫn bài kiểm (R-70). Viết tay props view cho bảy trạng thái nghĩa là
 * dựng lại viewmodel bằng tay, đúng thứ R-61 cấm.
 *
 * ## Bốn nơi con số 21 xuất hiện — vì sao đọc từ DOM chứ không từ mô hình
 *
 * `useObjectLayerReview.test.ts` đã khẳng định mô hình mang đúng 21. Phép kiểm
 * ở đây trả lời một câu khác: con số ấy có tới được MÀN HÌNH ở cả bốn chỗ
 * không. Nên nó đọc từ cây DOM đã render — cây lớp, bộ đếm, danh sách, chú giải
 * canvas — chứ không đọc lại `model.counts.total` bốn lần.
 */

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { expectAccessible } from '@/lib/testing/expectAccessible';
import { expectNoRawColor } from '@/lib/testing/expectNoRawColor';
import { expectSevenStates } from '@/lib/testing/expectSevenStates';
import { expectVietnamese } from '@/lib/testing/expectVietnamese';
import { renderWithProviders } from '@/lib/testing/render';
import {
  SEVEN_STATES,
  SEVEN_STATE_LABELS,
  type SevenStateScenario,
} from '@/lib/testing/sevenStateScenarios';
import { resetSelectorCaches } from '@/store/selectors';
import { useStore } from '@/store';

import { setQcViewMode } from '../shared/qcViewMode';

import { ObjectLayerReviewContainer } from './ObjectLayerReview.container';
import { scenarioArgsFor } from './ObjectLayerReview.stories';
import { OBJECT_LAYER_FIXTURE_COUNTS } from './objectLayerFixture';

const SCREEN_DIRECTORY = 'src/screens/qc/ObjectLayerReview';

/** 21 — đọc ra từ bộ mẫu, không gõ tay lại (R-71). */
const TOTAL_OBJECTS = OBJECT_LAYER_FIXTURE_COUNTS.total;

/* Nhãn tra cứu — chép từ chính các view con, một chỗ viết duy nhất. */
const LAYER_FILTER_LABEL = 'Lọc theo loại';
const LIST_LABEL = 'Danh sách đối tượng';
/* Chú giải nổi trên canvas đã bỏ có chủ ý: canvas giờ nhận diện bằng nhóm này. */
const CANVAS_LABEL = 'Mặt bằng lớp đối tượng';
const STATUS_BAR_LABEL = 'Thanh trạng thái';
const TOOL_RAIL_LABEL = 'Công cụ lớp đối tượng';
const EMPTY_ACTION = 'Thêm thủ công';

/* -------------------------------------------------------------------------- */
/* Bộ dựng.                                                                    */
/* -------------------------------------------------------------------------- */

function renderState(state: SevenStateScenario['state']) {
  return renderWithProviders(
    <MemoryRouter>
      <ObjectLayerReviewContainer {...scenarioArgsFor(state)} />
    </MemoryRouter>,
  );
}

/** Mảng thứ hai của `expectSevenStates` chỉ để thoả kiểu; props thật từ `scenarioArgsFor`. */
function scenarioIndex(): readonly SevenStateScenario[] {
  return SEVEN_STATES.map((state) => ({
    state,
    label: SEVEN_STATE_LABELS[state],
    rows: [],
    totalCount: TOTAL_OBJECTS,
    isLoading: state === 'loading',
    isCollapsed: state === 'collapsed',
    canView: state !== 'forbidden',
    error: null,
  }));
}

/** Con số đầu tiên trong một chuỗi, hoặc `NaN` khi chuỗi không có số nào. */
function firstNumberIn(text: string): number {
  const found = /\d+/u.exec(text);

  return found === null ? Number.NaN : Number.parseInt(found[0], 10);
}

/* -------------------------------------------------------------------------- */
/* Môi trường.                                                                 */
/* -------------------------------------------------------------------------- */

beforeEach(() => {
  stubCanvasFrame();
  resetSelectorCaches();
  /* jsdom không có `matchMedia`; `matches: false` là "không giảm chuyển động". */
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

/* Thẻ hỏi (chi tiết mục chọn) neo trên bản vẽ chỉ hiện khi đo được khung: jsdom không bố trí, nên giả khổ khung. */
class StubResizeObserver {
  observe(): void {
    /* Khung không đổi kích thước trong bài kiểm. */
  }
  disconnect(): void {
    /* Không có gì để ngắt. */
  }
}

function stubCanvasFrame() {
  vi.stubGlobal('ResizeObserver', StubResizeObserver);
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1200);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
}

afterEach(() => {
  cleanup();
  /* Kho dùng chung giữa các bài kiểm: trả nó về rỗng qua ĐÚNG hành động công khai. */
  const store = useStore.getState();

  store.setSpatial(null, null);
  store.clearSelection();
  store.setHovered(null);
  resetSelectorCaches();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/* -------------------------------------------------------------------------- */
/* [NGHIEM-1] Bảy trạng thái.                                                  */
/* -------------------------------------------------------------------------- */

describe('[NGHIEM-1] bảy trạng thái của A11', () => {
  it('dựng đủ 7/7 trạng thái, không trạng thái nào ra màn trắng', () => {
    let rendered = 0;

    expectSevenStates((scenario) => {
      const { container, unmount } = renderState(scenario.state);

      rendered += 1;

      return { container, unmount };
    }, scenarioIndex());

    /* Bản nghiệm thu đòi IN con số thật, không chỉ khẳng định nó. */
    console.log(`expectSevenStates: ${rendered}/${SEVEN_STATES.length}`);

    expect(rendered).toBe(SEVEN_STATES.length);
    expect(rendered).toBe(7);
  });
});

/* -------------------------------------------------------------------------- */
/* [NGHIEM-2] Tổng số đối tượng ở bốn nơi.                                     */
/* -------------------------------------------------------------------------- */

describe('[NGHIEM-2] tổng số đối tượng trên màn đã ráp', () => {
  it('cây lớp, bộ đếm, danh sách và canvas cùng nói 21', async () => {
    /*
     * Trạng thái `success` là chỗ cả 21 đối tượng cùng hiện: ở `partial` thì
     * năm mục dưới ngưỡng đang được LỌC SẴN (đúng đặc tả), nên danh sách và
     * canvas cố ý hiện ít hơn tổng. Bộ lọc là một câu trả lời khác, không phải
     * một con số lệch.
     */
    renderState('success');

    /* Lượt đọc của cổng là bất đồng bộ: trước khi nó lắng, màn ở `loading`. */
    const list = await screen.findByRole('group', { name: LIST_LABEL });

    /* 1. Lọc theo loại (Z/S-16) — ba nút loại, mỗi nút một số đếm. */
    const tree = screen.getByRole('group', { name: LAYER_FILTER_LABEL });
    /* A6 · B-V6-04: nút con mắt ghép tiền tố viết thường với tên lớp viết thường. */
    /* K07: chip đếm chỉ là bộ lọc — "Chỉ hiện cửa đi", không bật/ẩn lớp. */
    expect(screen.getByRole('button', { name: 'Chỉ hiện cửa đi' })).toHaveAttribute('aria-pressed', 'false');
    const layerCounts = within(tree)
      .getAllByRole('button')
      .map((item) => firstNumberIn(item.textContent ?? ''));
    const treeTotal = layerCounts.reduce((sum, count) => sum + count, 0);

    /* 2. Bộ đếm — "21/21 đối tượng đã duyệt", đọc từ nhãn của chính bộ đếm. */
    const counter = screen.getAllByText(/đối tượng đã duyệt$/u)[0] as HTMLElement;
    const counterTotal = Number.parseInt(
      (/\d+\/(\d+)/u.exec(counter.textContent ?? '') ?? ['', ''])[1] ?? '',
      10,
    );

    /* 3. Danh sách — đếm chính số dòng đang vẽ, không đọc một con số truyền riêng. */
    const listTotal = within(list).getAllByRole('option').length;

    /* 4. Canvas — đếm chính số ký hiệu đối tượng đang vẽ trong <svg>. */
    const canvasTotal = screen
      .getByRole('group', { name: CANVAS_LABEL })
      .querySelectorAll('svg > g[role="presentation"]').length;

    /* Bản nghiệm thu đòi IN cả bốn con số, không chỉ khẳng định chúng. */
    console.log(`tổng đối tượng — cây lớp:  ${treeTotal} (${layerCounts.join(' + ')})`);
    console.log(`tổng đối tượng — bộ đếm:   ${counterTotal}`);
    console.log(`tổng đối tượng — danh sách: ${listTotal}`);
    console.log(`tổng đối tượng — canvas:   ${canvasTotal}`);

    expect(layerCounts).toEqual([
      OBJECT_LAYER_FIXTURE_COUNTS.doorCount,
      OBJECT_LAYER_FIXTURE_COUNTS.windowCount,
      OBJECT_LAYER_FIXTURE_COUNTS.furnitureCount,
    ]);
    expect(treeTotal).toBe(TOTAL_OBJECTS);
    expect(counterTotal).toBe(TOTAL_OBJECTS);
    expect(listTotal).toBe(TOTAL_OBJECTS);
    expect(canvasTotal).toBe(TOTAL_OBJECTS);
    expect(TOTAL_OBJECTS).toBe(21);
  });

  it('[BUG-417] màn có đúng một H1 động từ "Duyệt cửa và nội thất"; nhãn panel phải viết hoa (A6)', async () => {
    renderState('success');

    const list = await screen.findByRole('group', { name: LIST_LABEL });

    /* H1 là câu việc của cột việc, mở bằng động từ. */
    const headings = screen.getAllByRole('heading', { level: 1 });

    expect(headings).toHaveLength(1);
    expect(headings[0]?.textContent).toMatch(/^Duyệt cửa và nội thất/u);

    fireEvent.click(within(list).getAllByRole('option')[0] as HTMLElement);

    expect(await screen.findByText('Rộng × Cao (mm)')).toBeInTheDocument();
    expect(screen.queryByText('rộng × cao (mm)')).toBeNull();
  });

  it('[BUG-640] hai số của "Vị trí trên tường" nói rõ đầu nào của tường', async () => {
    renderState('success');

    const list = await screen.findByRole('group', { name: LIST_LABEL });
    /* Hàng đợi xếp theo tin cậy (Z/S-16): chọn một cửa đi ĐÃ gắn tường — dòng đầu có thể là nội thất hay cửa mồ côi (#D-009). */
    const door = within(list)
      .getAllByRole('option')
      .find(
        (option) =>
          option.getAttribute('aria-label')?.startsWith('#D-') === true &&
          !(option.textContent ?? '').includes('Gắn tường'),
      );

    fireEvent.click(door as HTMLElement);

    expect(await screen.findByText('Cách đầu tường')).toBeInTheDocument();
    expect(screen.getByText('Cách cuối tường')).toBeInTheDocument();
  });

  it('[BUG-618] đang tải: không bộ đếm 0/0, không "Tổng 0", không "chưa có đối tượng nào để vẽ"', () => {
    renderState('loading');

    expect(screen.queryByText('Chưa có đối tượng nào để vẽ trên mặt bằng.')).toBeNull();
    expect(screen.queryByText(/0\/0/u)).toBeNull();
    expect(screen.queryByText(/^Tổng 0/u)).toBeNull();
  });

  it('[17-F-015] đang tải: bốn dòng khung xương cho danh sách (bộ đếm nằm ở dòng trạng thái đầu panel)', () => {
    const { container } = renderState('loading');

    expect(container.querySelectorAll('div.flex.items-center.gap-4.p-3:has(> .animate-pulse)')).toHaveLength(4);
  });
});

/* -------------------------------------------------------------------------- */
/* [NGHIEM-3] Hai trạng thái dễ thành màn trắng nhất.                          */
/* -------------------------------------------------------------------------- */

describe('K07 — nút rail "Vẽ …" bật chế độ vẽ thật', () => {
  it('ba nút vẽ bấm được; bấm "Thêm nội thất" bật chế độ vẽ, bấm lại thì tắt; không còn nút "Thêm" ở chân panel', async () => {
    renderState('success');
    await screen.findByRole('group', { name: LIST_LABEL });

    const rail = screen.getByRole('toolbar', { name: TOOL_RAIL_LABEL });

    for (const name of ['Vẽ cửa đi', 'Vẽ cửa sổ', 'Thêm nội thất']) {
      expect(within(rail).getByRole('button', { name })).toBeEnabled();
    }

    const furniture = within(rail).getByRole('button', { name: 'Thêm nội thất' });

    fireEvent.click(furniture);
    await waitFor(() => {
      expect(furniture).toHaveAttribute('aria-pressed', 'true');
    });

    fireEvent.click(furniture);
    await waitFor(() => {
      expect(furniture).toHaveAttribute('aria-pressed', 'false');
    });
    expect(screen.queryByRole('button', { name: /^Thêm cửa/u })).toBeNull();
  });
});

describe('Codex P2 — popover "Hiển thị" ẩn/hiện lớp trên bản vẽ', () => {
  it('bỏ chọn "Cửa đi" thì lớp ấy tắt, "Cửa sổ" còn bật; chip lọc danh sách không đổi', async () => {
    renderState('success');
    await screen.findByRole('group', { name: LIST_LABEL });

    fireEvent.click(screen.getByRole('button', { name: 'Hiển thị' }));
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Cửa đi' }));

    await waitFor(() => {
      expect(screen.getByRole('checkbox', { name: 'Cửa đi' })).not.toBeChecked();
    });
    expect(screen.getByRole('checkbox', { name: 'Cửa sổ' })).toBeChecked();
    expect(
      within(screen.getByRole('group', { name: LAYER_FILTER_LABEL })).getByRole('button', { name: 'Chỉ hiện cửa đi' }),
    ).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('[NGHIEM-3] thu gọn và không có quyền', () => {
  it('trạng thái thu gọn: hai panel ẩn, canvas và thanh trạng thái vẫn còn', () => {
    renderState('collapsed');

    expect(screen.getByRole('toolbar', { name: TOOL_RAIL_LABEL })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: STATUS_BAR_LABEL })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: LAYER_FILTER_LABEL })).not.toBeInTheDocument();
    expect(screen.getByRole('group', { name: CANVAS_LABEL })).toBeInTheDocument();
  });

  it('trạng thái không có quyền: xem được, chỉ mất nút sửa — KHÔNG khoá mờ cả màn', async () => {
    renderState('forbidden');

    /* Người xem đang tải thấy khung chờ trước (17-D-010); bộ lọc loại có khi dữ liệu tới. */
    expect(await screen.findByRole('group', { name: LAYER_FILTER_LABEL })).toBeInTheDocument();
    expect(screen.getByRole('status', { name: STATUS_BAR_LABEL })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: CANVAS_LABEL })).toBeInTheDocument();
  });

  it('trạng thái lỗi: một trạng thái lỗi có lối ra, không dựng bộ lọc và số đếm 0/0 giả (BUG-326)', async () => {
    renderState('error');

    await waitFor(() => {
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: CANVAS_LABEL })).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/* Trạng thái rỗng — nút "Thêm thủ công" phải LÀM một việc thật.               */
/* -------------------------------------------------------------------------- */

describe('trạng thái rỗng', () => {
  it('nút "Thêm thủ công" thêm thật một đối tượng, qua lệnh của S-07', async () => {
    renderState('empty');

    const button = await screen.findByRole('button', { name: EMPTY_ACTION });

    /* Trước khi bấm: bộ mẫu rỗng, ba nút loại nói 0. */
    expect(within(screen.getByRole('group', { name: LAYER_FILTER_LABEL })).getAllByRole('button')
      .map((item) => firstNumberIn(item.textContent ?? ''))).toEqual([0, 0, 0]);

    fireEvent.click(button);

    const list = await screen.findByRole('group', { name: LIST_LABEL });

    await waitFor(() => {
      expect(within(list).getAllByRole('option')).toHaveLength(1);
    });

    /*
     * A5: lượt thêm KHÔNG đặt cờ duyệt — bộ đếm nhảy lên 0/1, không phải 1/1.
     * Chỉ lệnh duyệt của người mới bật cờ xanh.
     */
    const counter = screen.getAllByText(/đối tượng đã duyệt$/u)[0] as HTMLElement;

    expect(counter.textContent).toBe('0/1 đối tượng đã duyệt');
  });
});

/* -------------------------------------------------------------------------- */
/* Ba bộ soát dùng chung.                                                      */
/* -------------------------------------------------------------------------- */

describe('ba bộ soát dùng chung', () => {
  it.each(SEVEN_STATES)('R-72 expectAccessible — trạng thái %s', (state) => {
    const { container } = renderState(state);

    expectAccessible(container);
  });

  it.each(SEVEN_STATES)('R-72 expectVietnamese — trạng thái %s', (state) => {
    const { container } = renderState(state);

    expectVietnamese(container);
  });

  it('expectNoRawColor — không một mã màu thô nào trong cả thư mục màn', () => {
    /* Nhận thẳng một thư mục và tự đi hết `.ts`/`.tsx` bên trong. */
    expectNoRawColor(SCREEN_DIRECTORY);
  });
});

describe('dải lưu lớp (F-04x-1)', () => {
  it('409 → dải chú ý với nút "Tải lại"', () => {
    const onReload = vi.fn();
    const message = 'Tầng này vừa được sửa ở nơi khác. Tải lại để xem bản mới nhất.';
    const BLOCK = { confirm: null, kind: 'reload', message, onReload } as const;

    renderWithProviders(
      <MemoryRouter>
      <ObjectLayerReviewContainer {...scenarioArgsFor('partial')} forceSaveBlock={BLOCK} />
    </MemoryRouter>,
    );

    expect(screen.getAllByRole('alert').some((node) => node.textContent?.includes(message))).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });
});

describe('chế độ nhìn (Từng việc / Tổng thể)', () => {
  afterEach(() => {
    setQcViewMode('task');
  });

  const renderScreen = () =>
    renderWithProviders(
      <MemoryRouter>
        <ObjectLayerReviewContainer {...scenarioArgsFor('partial')} floorNav={{ floorId: 'f-1', projectId: 'p-1' }} />
      </MemoryRouter>,
    );

  it('Tổng thể: ghim số 1..N trên mục chưa duyệt', async () => {
    setQcViewMode('overview');
    renderScreen();

    const pins = await screen.findAllByRole('button', { name: /^Mục cần xem số / });

    expect(pins.length).toBeGreaterThan(0);
    expect(pins.map((pin) => pin.textContent)).toEqual(pins.map((_, index) => String(index + 1)));
  });

  it('dòng chưa duyệt mang số hàng đợi 1..N theo thứ tự danh sách', async () => {
    renderScreen();
    const list = await screen.findByRole('group', { name: LIST_LABEL });
    const numbers = Array.from(list.querySelectorAll('[data-queue-number]'));

    expect(numbers.length).toBeGreaterThan(0);
    expect(numbers.map((item) => item.textContent)).toEqual(numbers.map((_, index) => String(index + 1)));
  });
});
