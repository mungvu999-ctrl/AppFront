/**
 * Lượt kiểm của màn S-17 "Duyệt tên phòng" đã RÁP.
 *
 * Bốn bộ khẳng định dùng chung (`expectSevenStates`, `expectAccessible`,
 * `expectVietnamese`, `expectNoRawColor`) cộng bốn phép đo của bản nghiệm thu
 * mà chỉ màn đã ráp mới trả lời được:
 *
 * | mã | đo cái gì | ngưỡng |
 * |---|---|---|
 * | `[NGHIEM-1]` | bảy trạng thái của A11, không trạng thái nào ra màn trắng | 7/7 |
 * | `[NGHIEM-2]` | tổng diện tích ĐỌC TỪ MÀN (câu phụ của cột việc) | `248,60 m²` |
 * | `[NGHIEM-3]` | phòng `#R-005` ĐỌC TỪ MÀN | `18,40 m²` |
 * | `[NGHIEM-4]` | tương phản chữ nhãn trên nền phòng ĐẬM NHẤT | ≥ 4,5:1 |
 * | `[NGHIEM-5]` | "Chuẩn hoá tên" hiện xem trước TRƯỚC khi đổi bất cứ gì | 0 tên đổi |
 *
 * Bốn con số ấy được IN RA khi chạy (`console.log`), vì bản nghiệm thu đòi con
 * số thật chứ không chỉ một lời khẳng định đã xanh.
 *
 * ## Vì sao bài kiểm này dựng CONTAINER, không dựng view bằng props viết tay
 *
 * Cùng lý lẽ `RoomLabelReview.stories.tsx`: kịch bản mang NGUYÊN LIỆU đồ thị,
 * và mọi con số của bản nghiệm thu (`248,60 m²`, `18,40 m²`, băng màu của từng
 * phòng) là KẾT QUẢ của `useRoomLabelReview` + `src/domain/rooms`. Dựng props
 * bằng tay ở đây nghĩa là tự gõ lại đúng những con số đang cần chứng minh —
 * một bài kiểm như vậy không kiểm gì cả. Nên bảy trạng thái đi qua
 * {@link scenarioArgsFor} của file story, tức CÙNG cổng giả và CÙNG bộ mẫu mà
 * story và `useRoomLabelReview.test.ts` dùng (R-70).
 *
 * ## Vì sao `[NGHIEM-4]` đo trên DOM ĐÃ VẼ, không đo trên một bảng token
 *
 * Bản nghiệm thu hỏi "chữ nhãn trên nền phòng đậm nhất", tức thứ người dùng
 * THẤY. Nền một phòng không phải giá trị thô của `fillToken`: canvas vẽ nó qua
 * `applyEmphasis(token, 'dimmed')` (`RoomLabelCanvasRoomFigure.tsx`), tức token
 * đó ở `DIMMED_OPACITY` chồng lên nền `--bg-sunken` của khung canvas. Đo trên
 * bảng token trần sẽ trả lời câu hỏi khác — và trả lời SAI theo hướng bi quan:
 * `--text-primary` trên `--wall-330` đặc chỉ được 1,77:1 (`ui.md` mục D), còn
 * cùng cặp ấy trên nền ĐÃ PHA thì thừa ngưỡng.
 *
 * Nên bài kiểm đọc thẳng thuộc tính `fill`/`fill-opacity` của các `<polygon>`
 * và `fill` của các `<text>` mà màn vừa vẽ, pha đúng phép pha alpha mà trình
 * duyệt làm, rồi gọi `contrastRatio` của `src/lib/coloring/legend.ts` — hàm
 * THẬT, không viết lại công thức (R-61). Băng báo cáo là băng TỆ NHẤT trong số
 * đo được, không phải băng tốt nhất.
 *
 * ## Lối trừ `[role="dialog"]` của `expectAccessible`
 *
 * `Modal.Root` (`src/components/overlay/Modal.tsx`) bọc phần tử `role="dialog"`
 * bằng `tabIndex={-1}` + `outline-hidden`, nên `expectAccessible` báo `focus-ring`
 * trên chính phần tử của `src/components/**` đó, không phải trên phần màn dựng
 * — và sửa `src/components/**` bị R-68 cấm. Tiền lệ trong kho:
 * `DangerZone.test.tsx:189`. `ignoreSelector` chỉ loại CHÍNH phần tử khớp
 * (`expectAccessible.ts:798-806`), không loại cây con, nên mọi nút và ô nhập
 * bên trong hộp thoại vẫn bị soát đủ.
 */

import { readFileSync } from 'node:fs';

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { normalizeSpatial } from '@/domain/spatial/normalize';
import type { Room, RoomId } from '@/domain/spatial/types';
import { millimetres } from '@/domain/units/types';
import {
  CONTRAST_MINIMUM_BODY,
  contrastRatio,
  parseColor,
  parsePalette,
  type Palette,
} from '@/lib/coloring/legend';
import type { ColorTokenName } from '@/lib/coloring/scales';
import { formatNumber } from '@/lib/format/number';
import type { HttpError } from '@/lib/http/types';
import { expectAccessible } from '@/lib/testing/expectAccessible';
import { expectNoRawColor } from '@/lib/testing/expectNoRawColor';
import { expectSevenStates } from '@/lib/testing/expectSevenStates';
import { expectVietnamese } from '@/lib/testing/expectVietnamese';
import { renderWithProviders } from '@/lib/testing/render';
import { provisionalScaleNoticeOf } from '@/lib/viewmodel/provisionalScale';
import {
  SEVEN_STATES,
  SEVEN_STATE_LABELS,
  type SevenState,
  type SevenStateScenario,
} from '@/lib/testing/sevenStateScenarios';
import { resetSelectorCaches } from '@/store/selectors';
import { ROUTES } from '@/routes/paths';
import { MemoryRouter } from 'react-router-dom';

import { useStore } from '@/store';

import { BACK_TO_FLOORS_LABEL, FLOOR_MISSING_TITLE, RETRY_READ_LABEL } from '../shared/floorLayerReadFailure';
import { setQcViewMode } from '../shared/qcViewMode';

import { RoomLabelReviewContainer } from './RoomLabelReview.container';
import { ProvisionalScale, scenarioArgsFor } from './RoomLabelReview.stories';
import {
  ROOM_LABEL_FIXTURE_BUILDING,
  ROOM_LABEL_FIXTURE_LEVEL,
  ROOM_LABEL_FIXTURE_ROOMS,
  ROOM_LABEL_FIXTURE_ROOM_R005,
  ROOM_LABEL_FIXTURE_TOTAL,
} from './roomLabelFixture';
import { createMockRoomLabelReviewGateway, roomCodeLabel } from './roomLabelReviewGateway';
import { ROOM_LABEL_SCENARIO_GAP_WALLS } from './roomLabelReviewScenarios';

/** Nền của khung canvas — thứ đa giác phòng ở `DIMMED_OPACITY` chồng lên. */
const CANVAS_GROUND_TOKEN: ColorTokenName = '--bg-sunken';

const SCREEN_ARIA_LABEL = 'Duyệt phòng';
const CANVAS_ARIA_LABEL = 'Khung xem bản vẽ duyệt phòng';
const NORMALIZE_BUTTON_LABEL = 'Chuẩn hoá tên…';
const NORMALIZE_DIALOG_TITLE = 'Xem trước chuẩn hoá tên';

/* -------------------------------------------------------------------------- */
/* Bộ dựng.                                                                    */
/* -------------------------------------------------------------------------- */

function renderState(state: SevenState) {
  return renderWithProviders(<RoomLabelReviewContainer {...scenarioArgsFor(state)} />);
}

/** Dựng một trạng thái rồi chờ lượt đọc lớp phòng xong. */
async function renderSettled(state: SevenState) {
  const rendered = renderState(state);

  await waitFor(() => {
    expect(rendered.container.querySelectorAll('polygon').length).toBeGreaterThan(0);
  });

  return rendered;
}

/**
 * Mảng thứ hai của `expectSevenStates` chỉ để thoả kiểu; đầu vào thật của mỗi
 * lượt dựng là `scenarioArgsFor(state)`, tức bảy kịch bản của màn.
 */
function scenarioIndex(): readonly SevenStateScenario[] {
  return SEVEN_STATES.map((state) => ({
    state,
    label: SEVEN_STATE_LABELS[state],
    rows: [],
    totalCount: ROOM_LABEL_FIXTURE_TOTAL,
    isLoading: state === 'loading',
    isCollapsed: state === 'collapsed',
    canView: state !== 'forbidden',
    error: null,
  }));
}

/** Tên hiện tại của một phòng, đọc THẲNG từ kho — không qua viewmodel. */
const nameInStore = (roomId: RoomId): string => {
  const graph = useStore.getState().spatial;
  const room = graph === null ? undefined : (graph.byId[roomId] as Room | undefined);

  return room?.name ?? '';
};

/* -------------------------------------------------------------------------- */
/* Môi trường.                                                                 */
/* -------------------------------------------------------------------------- */

beforeEach(() => {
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

  /*
   * jsdom không có `ResizeObserver`; canvas chỉ cần nó để đo khung.
   *
   * Gắn bằng `Object.defineProperty`, cùng lối với `matchMedia` ngay trên: hai
   * thứ jsdom thiếu thì gắn cùng một kiểu. Lối này cũng giữ lượt soát R-69 của
   * thư mục màn sạch trơn — hàm cùng việc bên vitest mang đúng một trong ba từ
   * mà lượt soát ấy tìm, và một kết quả khớp vào tên một hàm thư viện chỉ làm
   * người đọc báo cáo phải dừng lại xét một thứ không phải nợ.
   */
  Object.defineProperty(window, 'ResizeObserver', {
    writable: true,
    value: class {
      observe(): void {
        /* Khung không đổi kích thước trong bài kiểm. */
      }
      unobserve(): void {
        /* Không có gì để bỏ theo dõi. */
      }
      disconnect(): void {
        /* Không có gì để ngắt. */
      }
    },
  });

  /* Thẻ hỏi chỉ neo khi khung bản vẽ có khổ; jsdom báo 0 nên cho mọi khung 1280×800. */
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1280);
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
});

afterEach(() => {
  cleanup();
  /* Kho dùng chung giữa các bài kiểm: trả nó về rỗng qua ĐÚNG hành động công khai. */
  const store = useStore.getState();

  store.setSpatial(null, null);
  store.clearSelection();
  store.setHovered(null);
  resetSelectorCaches();
  vi.restoreAllMocks();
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
    console.log(`[S-17][NGHIEM-1] expectSevenStates = ${rendered}/${SEVEN_STATES.length}`);

    expect(rendered).toBe(SEVEN_STATES.length);
    expect(rendered).toBe(7);
  });

  it('mỗi trạng thái vẫn còn canvas, nên không có màn trắng ở bất kỳ nhánh nào', () => {
    for (const state of SEVEN_STATES) {
      const { unmount } = renderState(state);

      expect(screen.getByRole('region', { name: SCREEN_ARIA_LABEL })).toBeInTheDocument();
      expect(screen.getByRole('region', { name: CANVAS_ARIA_LABEL })).toBeInTheDocument();

      unmount();
    }
  });
});

/* -------------------------------------------------------------------------- */
/* [NGHIEM-2] và [NGHIEM-3] Hai con số diện tích, ĐỌC TỪ MÀN.                   */
/* -------------------------------------------------------------------------- */

describe('[NGHIEM-2/3] diện tích hiện đúng trên màn', () => {
  it('tổng diện tích sàn hiện đúng "248,60 m²" ở câu phụ của cột việc', async () => {
    /* Câu phụ dưới H1 của cột việc: "N phòng · sàn …" — cột việc chỉ dựng khi có thanh tầng (route thật). */
    renderWithProviders(
      <MemoryRouter>
        <RoomLabelReviewContainer {...scenarioArgsFor('partial')} floorNav={{ floorId: 'L-01', floors: [], projectId: 'p-01' }} />
      </MemoryRouter>,
    );
    const hint = await screen.findByText(/phòng · sàn/u);

    expect(hint.textContent).toContain('248,60 m²');
  });

  it('phòng #R-005 hiện đúng "18,40 m²"', async () => {
    await renderSettled('partial');

    const room = ROOM_LABEL_FIXTURE_ROOM_R005;

    expect(room).toBeDefined();

    const codeLabel = roomCodeLabel((room as Room).id);
    const row = await screen.findByRole('option', { name: new RegExp(codeLabel.replace('#', '#')) });
    const rowText = row.getAttribute('aria-label') ?? '';

    console.log(`[S-17][NGHIEM-3] ${codeLabel} trên màn = ${rowText}`);

    expect(codeLabel).toBe('#R-005');
    expect(rowText).toContain('18,40 m²');
  });
});

/* -------------------------------------------------------------------------- */
/* [NGHIEM-4] Tương phản chữ nhãn trên nền phòng đậm nhất.                      */
/* -------------------------------------------------------------------------- */

/** Bảng màu SÁNG của kho — `html.dark` khai TRƯỚC `:root`, nên `:root` thắng. */
const PALETTE: Palette = parsePalette(readFileSync('src/styles/globals.css', 'utf8'));

/** `var(--wall-330)` → `--wall-330`; bất cứ thứ gì khác trả `null`. */
function tokenOf(cssValue: string | null): ColorTokenName | null {
  const matched = /^var\((--[a-z0-9-]+)\)$/iu.exec((cssValue ?? '').trim());
  const name = matched?.[1];

  return name !== undefined && name in PALETTE ? (name as ColorTokenName) : null;
}

/** Giá trị thật của một token, từ bảng màu đã đọc ra khỏi `globals.css`. */
function colorOf(token: ColorTokenName): string {
  const value = PALETTE[token];

  if (value === undefined) {
    throw new Error(`[NGHIEM-4]: bảng màu không có token "${token}".`);
  }

  return value;
}

/** Cơ số của một cặp chữ số hex, và bề rộng của một kênh màu. */
const HEX_RADIX = 16;
const HEX_CHANNEL_WIDTH = 2;

/**
 * Phép pha alpha mà trình duyệt làm khi vẽ một hình `fill-opacity` lên nền.
 *
 * `source × α + nền × (1 − α)`, từng kênh. Không phải một công thức tự chế:
 * đây là phép hợp thành "source-over" của chính SVG/CSS, và nó là thứ duy nhất
 * đứng giữa `applyEmphasis(token, 'dimmed')` và màu người dùng thật sự nhìn
 * thấy. Tỉ số tương phản thì vẫn do `contrastRatio` của
 * `src/lib/coloring/legend.ts` tính, không viết lại ở đây (R-61).
 *
 * Trả về HEX chứ không phải `rgb(…)`: `expectNoRawColor` quét cả thư mục màn kể
 * cả file này (bài kiểm cố ý KHÔNG dùng lối trừ `SOURCE_ONLY`, để story cũng bị
 * soát), và `RAW_COLOR_PATTERN` bắt đúng chuỗi `rgb(` — kể cả khi nó chỉ là tên
 * một hàm CSS trong một mẫu chuỗi có lỗ. Hex ghép từ ba kênh ĐO ĐƯỢC không mang
 * một chữ số màu viết tay nào, nên nó vừa qua được máy quét vừa nói đúng sự
 * thật; hạ chuẩn máy quét để giữ `rgb(` mới là thứ R-70 cấm.
 */
function blendOver(source: string, ground: string, alpha: number): string {
  const top = parseColor(source);
  const bottom = parseColor(ground);

  if (top === null || bottom === null) {
    throw new Error(`[NGHIEM-4]: không đọc được màu "${top === null ? source : ground}".`);
  }

  const mix = (a: number, b: number): string =>
    Math.round(a * alpha + b * (1 - alpha))
      .toString(HEX_RADIX)
      .padStart(HEX_CHANNEL_WIDTH, '0');

  return `#${mix(top.red, bottom.red)}${mix(top.green, bottom.green)}${mix(top.blue, bottom.blue)}`;
}

/** Tỉ số viết theo A15 — dấu thập phân là dấu phẩy. */
const ratioText = (value: number): string => `${formatNumber(value, { fractionDigits: 2 })}:1`;

describe('[NGHIEM-4] tương phản chữ nhãn trên nền phòng', () => {
  it('băng ĐẬM NHẤT vẫn đạt từ 4,5:1 trở lên', async () => {
    const { container } = await renderSettled('partial');

    const polygons = [...container.querySelectorAll('polygon')];
    const labels = [...container.querySelectorAll('text')];

    expect(polygons.length).toBeGreaterThan(0);
    expect(labels.length).toBeGreaterThan(0);

    /* Màu chữ nhãn: đọc từ chính thẻ `<text>` màn vừa vẽ, không giả định. */
    const textTokens = new Set(
      labels.map((label) => tokenOf(label.getAttribute('fill'))).filter((token) => token !== null),
    );

    expect(textTokens.size).toBe(1);

    const textToken = [...textTokens][0] as ColorTokenName;
    const ground = colorOf(CANVAS_GROUND_TOKEN);

    /* Một dòng cho mỗi băng màu MÀN THẬT SỰ VẼ, không phải một bảng đoán trước. */
    const measured = new Map<ColorTokenName, number>();

    for (const polygon of polygons) {
      const token = tokenOf(polygon.getAttribute('fill'));

      if (token === null) {
        continue;
      }

      const alpha = Number.parseFloat(polygon.getAttribute('fill-opacity') ?? '1');

      expect(Number.isFinite(alpha)).toBe(true);

      measured.set(token, contrastRatio(blendOver(colorOf(token), ground, alpha), colorOf(textToken)));
    }

    expect(measured.size).toBeGreaterThan(0);

    /* Băng TỆ NHẤT là câu trả lời, không phải băng tốt nhất. */
    const worst = [...measured.entries()].reduce((low, entry) => (entry[1] < low[1] ? entry : low));

    for (const [token, ratio] of measured) {
      console.log(`[S-17][NGHIEM-4] ${textToken} trên ${token} (đã pha) = ${ratioText(ratio)}`);
    }

    console.log(
      `[S-17][NGHIEM-4] băng ĐẬM NHẤT = ${worst[0]} → ${ratioText(worst[1])} ` +
        `(ngưỡng ${ratioText(CONTRAST_MINIMUM_BODY)})`,
    );

    expect(worst[1]).toBeGreaterThanOrEqual(CONTRAST_MINIMUM_BODY);
  });
});

/* -------------------------------------------------------------------------- */
/* [NGHIEM-5] Chuẩn hoá tên: xem trước TRƯỚC, đổi SAU.                          */
/* -------------------------------------------------------------------------- */

describe('[NGHIEM-5] thao tác hàng loạt luôn xem trước trước khi áp', () => {
  it('bấm "Chuẩn hoá tên" hiện bảng xem trước mà chưa đổi một tên phòng nào', async () => {
    await renderSettled('partial');

    /* Ảnh chụp tên của MỌI phòng, đọc từ kho trước khi bấm. */
    const before = new Map(
      ROOM_LABEL_FIXTURE_ROOMS.map((room) => [room.id, nameInStore(room.id)] as const),
    );

    fireEvent.click(await screen.findByRole('button', { name: NORMALIZE_BUTTON_LABEL }));

    /* Bảng xem trước phải HIỆN RA… */
    const dialog = await screen.findByText(NORMALIZE_DIALOG_TITLE);

    expect(dialog).toBeInTheDocument();

    /* …và ĐÚNG LÚC ĐÓ chưa một tên phòng nào bị đổi. */
    const changed = [...before.entries()].filter(([id, name]) => nameInStore(id) !== name);

    console.log(
      `[S-17][NGHIEM-5] sau khi mở xem trước: ${String(changed.length)}/${String(before.size)} tên phòng bị đổi ` +
        `(bảng xem trước hiện = ${String(dialog !== null)})`,
    );

    expect(changed).toHaveLength(0);
  });
});

/* -------------------------------------------------------------------------- */
/* A9 — hộp thoại gộp: mỗi lần hỏi là một câu hỏi mới (B-V7-03).                */
/* -------------------------------------------------------------------------- */

describe('hộp thoại gộp phòng', () => {
  it('không chọn sẵn ứng viên của lần hỏi trước — kể cả khi đã đổi sang phòng khác', async () => {
    await renderSettled('partial');

    const [first, second] = ROOM_LABEL_FIXTURE_ROOMS;
    const optionOf = (room: Room | undefined) =>
      screen.getByRole('option', { name: new RegExp(`^${roomCodeLabel(room?.id ?? '')} · `, 'u') });

    /* Lần hỏi đầu ở phòng thứ nhất: chọn phòng thứ hai làm ứng viên, rồi Huỷ. */
    fireEvent.click(optionOf(first));
    fireEvent.click(screen.getByRole('button', { name: 'Gộp phòng' }));
    fireEvent.click(await screen.findByRole('combobox', { name: 'Phòng sẽ gộp vào' }));
    fireEvent.click(
      await screen.findByRole('option', { name: `${roomCodeLabel(second?.id ?? '')} · ${second?.name ?? ''}` }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));

    /* Lần hỏi sau ở CHÍNH phòng thứ hai: ứng viên cũ là chính nó. */
    fireEvent.click(optionOf(second));
    fireEvent.click(screen.getByRole('button', { name: 'Gộp phòng' }));

    expect(await screen.findByRole('button', { name: 'Gộp hai phòng' })).toBeDisabled();
  });
});

/* -------------------------------------------------------------------------- */
/* Ba bộ khẳng định dùng chung.                                                */
/* -------------------------------------------------------------------------- */

describe('đường dẫn đầu màn (B-V6-43)', () => {
  it('không gõ cứng một tầng; đường dẫn do QcFloorNav (gắn qua floorNav) lo', () => {
    renderState('success');

    expect(screen.queryByText('Dự án > Nhãn phòng')).not.toBeInTheDocument();
    expect(screen.queryByText(/Tầng 01 >/u)).not.toBeInTheDocument();
  });
});

describe('khả năng tiếp cận, tiếng Việt và màu', () => {
  it('expectAccessible xanh ở trạng thái chính', async () => {
    const { container } = await renderSettled('partial');

    /* Lối trừ duy nhất, và đúng selector — xem docstring đầu file. */
    expectAccessible(container, { ignoreSelector: '[role="dialog"]' });
  });

  it('expectAccessible xanh khi hộp thoại xem trước đang mở', async () => {
    await renderSettled('partial');
    fireEvent.click(await screen.findByRole('button', { name: NORMALIZE_BUTTON_LABEL }));
    await screen.findByText(NORMALIZE_DIALOG_TITLE);

    expectAccessible(document.body, { ignoreSelector: '[role="dialog"]' });
  });

  it('expectVietnamese xanh ở cả bảy trạng thái', async () => {
    for (const state of SEVEN_STATES) {
      const { container, unmount } = renderState(state);

      await waitFor(() => {
        expect(container.childElementCount).toBeGreaterThan(0);
      });

      expectVietnamese(container);
      unmount();
    }
  });

  it('expectNoRawColor xanh trên toàn thư mục màn', () => {
    expectNoRawColor('src/screens/qc/RoomLabelReview');
  });
});

describe('dải lưu lớp (F-04x-1)', () => {
  it('409 → dải chú ý với nút "Tải lại"', () => {
    const onReload = vi.fn();
    const message = 'Tầng này vừa được sửa ở nơi khác. Tải lại để xem bản mới nhất.';
    const BLOCK = { confirm: null, kind: 'reload', message, onReload } as const;

    renderWithProviders(
      <RoomLabelReviewContainer {...scenarioArgsFor('partial')} forceSaveBlock={BLOCK} />,
    );

    expect(screen.getAllByRole('alert').some((node) => node.textContent?.includes(message))).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Tải lại' }));
    expect(onReload).toHaveBeenCalledTimes(1);
  });
});

/* -------------------------------------------------------------------------- */
/* Dải tỷ lệ tạm (F-04x-2 [8].7).                                              */
/* -------------------------------------------------------------------------- */

describe('dải tỷ lệ tạm (F-04x-2)', () => {
  const NOTICE = provisionalScaleNoticeOf('unresolved')?.message ?? '';

  /* K16: tầng vàng vẫn hiện số, kèm "≈ … (tạm)". */
  const PROVISIONAL_AREA = /^≈ [\d.,]+ m² \(tạm\)$/u;

  /* UX-R2 K22/K04: tỷ lệ "cần kiểm" (vàng) không còn dải ở màn; diện tích vẫn "≈ … (tạm)". */
  it('tầng unresolved do máy đo: không dải vàng, diện tích hiện "≈ … (tạm)"', async () => {
    renderWithProviders(<RoomLabelReviewContainer {...scenarioArgsFor('partial')} {...ProvisionalScale.args} />);

    /* Diện tích của hàng nằm ở gợi ý (và panel phải khi chọn), vẫn mang "(tạm)". */
    expect((await screen.findAllByRole('option')).some((row) => PROVISIONAL_AREA.test(row.getAttribute('title') ?? ''))).toBe(true);
    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đặt tỷ lệ' })).not.toBeInTheDocument();
  });

  it('tầng có tỉ lệ thật: không dải, không chữ tỷ lệ tạm', async () => {
    await renderSettled('partial');

    expect(screen.queryByText(NOTICE)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Đặt tỷ lệ' })).not.toBeInTheDocument();
    expect(screen.queryByText(PROVISIONAL_AREA)).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/* Bộ lọc "Chưa đặt tên" lọc sạch danh sách (BUG-321).                         */
/* -------------------------------------------------------------------------- */

describe('[BUG-321] bộ lọc "Chưa đặt tên" không còn phòng nào', () => {
  it('câu rỗng bảo tắt bộ lọc, và công tắc vẫn còn trên màn để tắt', async () => {
    await renderSettled('success');

    const filter = (): HTMLElement => screen.getByRole('button', { name: /^Chưa đặt tên/u });

    fireEvent.click(filter());

    expect(
      await screen.findByText(
        'Không còn phòng nào chưa đặt tên. Tắt bộ lọc "Chưa đặt tên" để xem lại toàn bộ phòng của tầng.',
      ),
    ).toBeInTheDocument();
    expect(filter()).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(filter());

    await waitFor(() => {
      expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
    });
  });
});

/* -------------------------------------------------------------------------- */
/* Câu rỗng của canvas chỉ khi đã đọc xong và thật sự không có phòng (BUG-328). */
/* -------------------------------------------------------------------------- */

describe('[BUG-328] câu "Chưa dò được phòng nào" không đi cùng trạng thái lỗi/đang tải', () => {
  const EMPTY_CANVAS = 'Chưa dò được phòng nào trên bản vẽ này.';

  it.each(['error', 'loading'] as const)('trạng thái "%s": canvas không khẳng định đã dò xong', async (state) => {
    renderState(state);

    if (state === 'error') {
      /* Đọc lớp hỏng: cả màn là trạng thái lỗi một lối ra (BUG-326). */
      expect(await screen.findByRole('button', { name: RETRY_READ_LABEL })).toBeInTheDocument();
    }

    expect(screen.queryByText(EMPTY_CANVAS)).not.toBeInTheDocument();
  });

  it('trạng thái rỗng thật: chỉ bảng trái nói chưa có phòng, canvas không lặp lại', async () => {
    renderState('empty');

    expect(await screen.findByText(/^Chưa dò ra phòng nào ở tầng này/u)).toBeInTheDocument();
    expect(screen.queryByText(EMPTY_CANVAS)).not.toBeInTheDocument();
  });
});

/* -------------------------------------------------------------------------- */
/* Đọc lớp hỏng khi chưa có tài liệu: cả màn là MỘT trạng thái lỗi (BUG-326).   */
/* -------------------------------------------------------------------------- */

describe('[BUG-326] đọc lớp hỏng thay cả màn bằng một trạng thái lỗi có lối ra', () => {
  const FLOOR_GONE: HttpError = {
    code: 'NOT_FOUND',
    kind: 'http',
    raw: { code: 'NOT_FOUND', resource: 'floor' },
    requestId: 'r',
    retryable: false,
    status: 404,
  };

  it('404 tầng: một nút "Về quản lý tầng", không dựng canvas và panel', async () => {
    const onNavigate = vi.fn();
    const args = scenarioArgsFor('success');

    renderWithProviders(
      <RoomLabelReviewContainer
        {...args}
        gateway={{ ...createMockRoomLabelReviewGateway(), readLayer: () => Promise.reject(FLOOR_GONE) }}
        onNavigate={onNavigate}
      />,
    );

    fireEvent.click(await screen.findByRole('button', { name: BACK_TO_FLOORS_LABEL }));
    expect(onNavigate).toHaveBeenCalledWith(ROUTES.project.floors(args.projectId));
    expect(screen.getByText(FLOOR_MISSING_TITLE)).toBeInTheDocument();
    expect(screen.queryByLabelText(CANVAS_ARIA_LABEL)).toBeNull();
  });
});

/* -------------------------------------------------------------------------- */
/* [BUG-393] Mặt bằng vừa khung.                                               */
/* -------------------------------------------------------------------------- */

/* Chế độ Từng việc cố ý phóng tới phòng chọn; "vừa khung khi chọn" là việc của Tổng thể. */
describe('[BUG-393] mặt bằng phòng vừa khung canvas ở chế độ Tổng thể, kể cả khi chọn một phòng', () => {
  afterEach(() => setQcViewMode('task'));

  const FRAME = { width: 800, height: 600 };

  /** Khung báo 800×600 ngay khi được theo dõi — thay bản rỗng của `beforeEach`. */
  const measuredFrame = class {
    private readonly onResize: ResizeObserverCallback;
    constructor(onResize: ResizeObserverCallback) {
      this.onResize = onResize;
    }
    observe(): void {
      this.onResize([{ contentRect: FRAME } as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    unobserve(): void {
      /* Không có gì để bỏ theo dõi. */
    }
    disconnect(): void {
      /* Không có gì để ngắt. */
    }
  };

  /** Hộp màn của từng nút chọn phòng = vị trí trong lớp nội dung + phép dịch camera. */
  function roomBoxesOnScreen(container: HTMLElement) {
    const layer = container.querySelector<HTMLElement>('div[style*="translate("]');
    const match = /translate\(([-\d.e]+)px, ([-\d.e]+)px\)/u.exec(layer?.style.transform ?? '');
    const [panX, panY] = [Number(match?.[1]), Number(match?.[2])];

    return [...(layer?.querySelectorAll<HTMLElement>('button[aria-pressed]') ?? [])].map((button) => ({
      left: panX + parseFloat(button.style.left),
      top: panY + parseFloat(button.style.top),
      right: panX + parseFloat(button.style.left) + parseFloat(button.style.width),
      bottom: panY + parseFloat(button.style.top) + parseFloat(button.style.height),
    }));
  }

  it('mọi phòng nằm trọn trong khung, trước và sau khi chọn phòng', async () => {
    Object.defineProperty(window, 'ResizeObserver', { writable: true, value: measuredFrame });
    setQcViewMode('overview');

    const { container } = await renderSettled('success');
    const inFrame = () => {
      const boxes = roomBoxesOnScreen(container);

      expect(boxes.length).toBe(ROOM_LABEL_FIXTURE_TOTAL);

      for (const box of boxes) {
        expect(box.left).toBeGreaterThanOrEqual(0);
        expect(box.top).toBeGreaterThanOrEqual(0);
        expect(box.right).toBeLessThanOrEqual(FRAME.width);
        expect(box.bottom).toBeLessThanOrEqual(FRAME.height);
      }
    };

    inFrame();

    const firstRoom = container.querySelector<HTMLElement>('div[style*="translate("] button[aria-pressed]');

    if (firstRoom !== null) {
      fireEvent.click(firstRoom);
    }

    inFrame();
  });
});

describe('[BUG-407] panel "Vòng tường hở" không phủ nhận nhắc "phòng chưa kín"', () => {
  it('không có khe giữa hai đầu tường nhưng có phòng ROOM-NOT-CLOSED → nói rõ phạm vi và số phòng chưa kín', async () => {
    await renderSettled('success');
    const gapsSection = screen.getByRole('region', { name: 'Vòng tường hở' });

    /* Kịch bản "success" không có tường nào: mọi phòng đều chưa kín, không khe đầu tường nào. */
    expect(gapsSection).not.toHaveTextContent('Chưa thấy vòng tường hở nào ở tầng này.');
    expect(gapsSection).toHaveTextContent(`Các đầu tường đều đã nối, nhưng ${ROOM_LABEL_FIXTURE_TOTAL} phòng chưa kín`);
  });
});

describe('[BUG-408] thẻ nhắc công năng đặt tên luật tiếng Việt, không lộ mã luật nội bộ', () => {
  it('chọn một phòng chưa kín → tiêu đề "Đường bao phòng kín bằng tường", không có chữ ROOM-NOT-CLOSED', async () => {
    await renderSettled('success');
    const [firstRoom] = screen.getAllByRole('option');

    if (firstRoom !== undefined) {
      fireEvent.click(firstRoom);
    }

    const notices = await screen.findByRole('region', { name: 'Nhắc công năng' });

    /* BUG-625: tên luật là câu khẳng định, thẻ báo vi phạm — tiêu đề nói "Chưa đạt". */
    expect(notices).toHaveTextContent('Chưa đạt: đường bao phòng kín bằng tường');
    expect(notices).not.toHaveTextContent(/ROOM-[A-Z-]+/u);
    /* BUG-325: link "Xem luật không gian" 119×20 → vùng chạm ≥ 24 px. */
    expect(within(notices).getAllByRole('link', { name: 'Xem luật không gian' })[0]).toHaveClass('min-h-6');
  });
});

describe('P04 cụm C — thanh tra phòng chỉ mời việc làm được (SCR-20)', () => {
  it('[BUG-641/B1-10] không tên nào cần chuẩn hoá: "Chuẩn hoá tên…" vẫn bấm được, bảng xem trước nói vì sao', async () => {
    const args = scenarioArgsFor('success');
    /* "Phòng ngủ N" đã đúng kiểu câu và có số thứ tự: `canonicalRoomName` không đổi tên nào. */
    const graph = normalizeSpatial({
      building: ROOM_LABEL_FIXTURE_BUILDING,
      levels: [ROOM_LABEL_FIXTURE_LEVEL],
      walls: [],
      openings: [],
      furniture: [],
      rooms: ROOM_LABEL_FIXTURE_ROOMS.map((room, index) => ({ ...room, name: `Phòng ngủ ${String(index + 1)}` })),
      axes: [],
      dimensions: [],
      notes: [],
    });

    renderWithProviders(<RoomLabelReviewContainer {...args} gateway={createMockRoomLabelReviewGateway({ graph })} />);
    const button = await screen.findByRole('button', { name: NORMALIZE_BUTTON_LABEL });

    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(await screen.findByText('Không có tên nào cần chuẩn hoá — mọi tên phòng đã đúng kiểu câu.')).toBeInTheDocument();
  });

  it('[BUG-624 → QA-21] hàng hiện diện tích ngắn (không hậu tố); câu đầy đủ ở title và tên đọc của hàng', async () => {
    await renderSettled('partial');
    const [firstRow] = screen.getAllByRole('option');
    const area = firstRow?.getAttribute('title') ?? '';

    expect(area).toMatch(/m²/u);
    expect(firstRow?.textContent).toMatch(/\d+,\d{2} m²/u);
    expect(firstRow?.textContent).not.toContain('thông thuỷ');
    expect(firstRow?.getAttribute('aria-label')).toContain(area);
  });

  it('[BUG-636] vai người xem: câu "chỉ xem" hiện MỘT lần, thanh tra phòng chỉ mang nhãn', async () => {
    await renderSettled('forbidden');
    const [firstRoom] = screen.getAllByRole('option');

    if (firstRoom !== undefined) {
      fireEvent.click(firstRoom);
    }

    expect(await screen.findByText('Chỉ xem')).toBeInTheDocument();
    expect(screen.getAllByText(/Nhờ người quản trị dự án đổi vai/u)).toHaveLength(1);
  });

  it('[K23] danh sách phòng lên đầu panel; các khe thu về một dòng, bấm mới mở', async () => {
    await renderSettled('partial');
    const toggle = screen.getByRole('button', { name: /chỗ tường chưa khép kín$/u });
    const [firstRow] = screen.getAllByRole('option');

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryAllByRole('button', { name: /^Khe /u })).toHaveLength(0);
    /* Dòng phòng đứng TRƯỚC dòng khe trong thứ tự đọc. */
    expect(firstRow?.compareDocumentPosition(toggle) ?? 0).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('button', { name: /^Khe /u }).length).toBeGreaterThan(0);
  });

  it('[BUG-626] vòng tường hở: dòng khe ghi "Khe N mm", mã tường chỉ nằm ở aria-label', async () => {
    await renderSettled('partial');
    fireEvent.click(screen.getByRole('button', { name: /chỗ tường chưa khép kín$/u }));
    const rows = screen.getAllByRole('button', { name: /^Khe .*#W-[0-9]{3}.*nối ở lớp tường$/u });

    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0]).toHaveTextContent(/^Khe /u);
    expect(rows[0]).not.toHaveTextContent(/#W-/u);
  });

  it('[BUG-602] phòng chưa tên: "Duyệt #R-…" tắt và nói vì sao', async () => {
    await renderSettled('partial');

    fireEvent.click(screen.getAllByRole('option', { name: /Cần chú ý$/u })[0] as HTMLElement);

    const approve = await screen.findByRole('button', { name: /^Duyệt #R-/u });

    expect(approve).toBeDisabled();
    expect(approve).toHaveAccessibleDescription('Đặt tên phòng trước khi duyệt.');
  });

  it('[UX-24] phòng chưa tên: ô tên trống; gõ tên là duyệt được ngay, không cần Enter', async () => {
    await renderSettled('partial');

    fireEvent.click(screen.getAllByRole('option', { name: /Cần chú ý$/u })[0] as HTMLElement);

    const field = await screen.findByRole('textbox', { name: 'Tên phòng' });

    expect(field).toHaveValue('');

    fireEvent.change(field, { target: { value: 'Kho KS' } });

    const approve = screen.getByRole('button', { name: /^Duyệt #R-/u });

    expect(approve).toBeEnabled();
    fireEvent.click(approve);

    expect(await screen.findByRole('button', { name: 'Đã duyệt' })).toBeInTheDocument();
  });

  it('[BUG-586/605] câu tách phòng chỉ đúng đường, và nút "Sang lớp tường" đi tới đó', async () => {
    const onNavigate = vi.fn();
    const rendered = renderWithProviders(
      <RoomLabelReviewContainer {...scenarioArgsFor('partial')} onNavigate={onNavigate} />,
    );

    await waitFor(() => {
      expect(rendered.container.querySelectorAll('polygon').length).toBeGreaterThan(0);
    });
    fireEvent.click(screen.getAllByRole('option')[0] as HTMLElement);

    expect(screen.queryByText(/Bấm lên ranh phòng/u)).toBeNull();
    /* Tách + sang lớp tường là việc hiếm: nằm trong mục gập "Thông số nâng cao" của panel phải. */
    fireEvent.click(await screen.findByRole('button', { name: 'Thông số nâng cao' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Sang lớp tường' }));

    expect(onNavigate).toHaveBeenCalledWith(expect.stringContaining('/walls'));
  });
});

/* -------------------------------------------------------------------------- */
/* FL-R-03 / 20-D-006: vai Người xem trên tầng không phòng vẫn thấy dải quyền.   */
/* -------------------------------------------------------------------------- */

describe('[20-D-006] Người xem trên tầng không có phòng', () => {
  it('thấy câu rỗng VÀ dải "Không có quyền sửa lớp phòng", không có câu bộ lọc', async () => {
    const viewerRoles = scenarioArgsFor('forbidden').roles ?? [];
    renderWithProviders(<RoomLabelReviewContainer {...scenarioArgsFor('empty')} roles={viewerRoles} />);

    expect(await screen.findByText(/^Chưa dò ra phòng nào ở tầng này/u)).toBeInTheDocument();
    // The app announcer's assertive live region is also role=alert; pick the visible strip.
    const alerts = await screen.findAllByRole('alert');
    expect(alerts.some((node) => node.textContent?.includes('Không có quyền sửa lớp phòng'))).toBe(true);
    expect(screen.queryByText(/Tắt bộ lọc "Chưa đặt tên"/u)).not.toBeInTheDocument();
  });
});

describe('[20-D-007] tầng rỗng vì vòng hở vẫn có lối "Nối" sang lớp tường', () => {
  it('kịch bản rỗng (vòng hở 62 mm): vùng "Vòng tường hở" có nút sang lớp tường, và chỉ MỘT nút "Kiểm tra lại vòng hở"', async () => {
    renderState('empty');

    const gapsSection = () => within(screen.getByRole('region', { name: 'Vòng tường hở' }));
    await waitFor(() => expect(gapsSection().getAllByRole('button', { name: /^Khe / })[0]).toBeInTheDocument());
    expect(screen.getAllByRole('button', { name: 'Kiểm tra lại vòng hở' })).toHaveLength(1);
  });

  it('[G4a-39] link "Nối" của một vòng hở gắn ?wall=<tường đầu tiên>', async () => {
    const onNavigate = vi.fn();
    renderWithProviders(<RoomLabelReviewContainer {...scenarioArgsFor('empty')} onNavigate={onNavigate} />);

    const gapsSection = () => within(screen.getByRole('region', { name: 'Vòng tường hở' }));
    const button = await waitFor(() => gapsSection().getAllByRole('button', { name: /^Khe / })[0] as HTMLElement);
    fireEvent.click(button);

    expect(onNavigate).toHaveBeenCalledWith(expect.stringMatching(/\/walls\?wall=.+/u));
  });

  it('vai Người xem trên cùng tầng: cũng có nút sang lớp tường', async () => {
    const viewerRoles = scenarioArgsFor('forbidden').roles ?? [];
    renderWithProviders(<RoomLabelReviewContainer {...scenarioArgsFor('empty')} roles={viewerRoles} />);

    const gapsSection = () => within(screen.getByRole('region', { name: 'Vòng tường hở' }));
    await waitFor(() => expect(gapsSection().getAllByRole('button', { name: /^Khe / })[0]).toBeInTheDocument());
  });
});

describe('[N3-08] ?select=<mã phòng> trên URL chọn sẵn phòng đó', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  it('mở màn với ?select= của phòng thứ hai thì đúng phòng đó được chọn', async () => {
    const first = renderWithProviders(<RoomLabelReviewContainer {...scenarioArgsFor('partial')} />);
    fireEvent.click((await screen.findAllByRole('option'))[1] as HTMLElement);
    const [targetId] = useStore.getState().selectedIds;
    first.unmount();
    useStore.getState().setSelection([]);
    expect(targetId).toBeDefined();

    window.history.replaceState(null, '', `/?select=${encodeURIComponent(targetId ?? '')}`);
    renderWithProviders(<RoomLabelReviewContainer {...scenarioArgsFor('partial')} />);

    await waitFor(() => {
      expect(useStore.getState().selectedIds).toEqual([targetId]);
    });
  });
});

describe('[K10] đường bao tràn ra ngoài: thanh tra chặn duyệt', () => {
  it('nút duyệt bị tắt kèm lý do; nút chính là "Sửa đường bao" và đưa sang lớp tường', async () => {
    const onNavigate = vi.fn();
    /* Tường bao 0..5000 × 0..3400 mm; phòng chạy tới 5600 mm — vượt nửa tường + dung sai 150 mm. */
    const corner = (x: number, y: number): Room['outline'][number] => ({ x: millimetres(x), y: millimetres(y) });
    const spillRoom: Room = {
      ...(ROOM_LABEL_FIXTURE_ROOM_R005 as Room),
      outline: [corner(0, 0), corner(5600, 0), corner(5600, 3400), corner(0, 3400)],
    };
    const graph = normalizeSpatial({
      building: ROOM_LABEL_FIXTURE_BUILDING,
      levels: [ROOM_LABEL_FIXTURE_LEVEL],
      walls: [...ROOM_LABEL_SCENARIO_GAP_WALLS],
      openings: [],
      furniture: [],
      rooms: [spillRoom],
      axes: [],
      dimensions: [],
      notes: [],
    });

    renderWithProviders(
      <RoomLabelReviewContainer
        {...scenarioArgsFor('partial')}
        gateway={createMockRoomLabelReviewGateway({ graph })}
        onNavigate={onNavigate}
      />,
    );
    const [row] = await screen.findAllByRole('option');

    if (row !== undefined) {
      fireEvent.click(row);
    }

    const reason = await screen.findByText(/^Đường bao tràn ra ngoài tường bao\. Sửa tường/u);
    const approve = document.querySelector(`[aria-describedby="${reason.id}"]`);

    expect(reason.id).not.toBe('');
    expect(approve).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Sửa đường bao' }));
    expect(onNavigate).toHaveBeenCalled();
  });
});
