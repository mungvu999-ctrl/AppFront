/**
 * Màn "Tải cả bộ hồ sơ" (K-32b) trên MOCK: cổng dựng trên `createMockApiClient()` (công tắc N52, tầng của
 * dự án) và `createMockDrawingSetClient()` (N54–N61), đúng phép ánh xạ mà bản sản phẩm dùng (R-70).
 */

import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createMockApiClient, MOCK_HOUSE_PROPOSAL_DISABLED_PROJECT_ID } from '@/api/__mocks__/client';
import { __resetMockDrawingSets, createMockDrawingSetClient, type MockDrawingSetOptions } from '@/api/__mocks__/drawingSetClient';
import type { DrawingSetClient } from '@/api/drawingSetClient';
import { expectVietnamese } from '@/lib/testing/expectVietnamese';
import { renderWithProviders } from '@/lib/testing/render';

import { DrawingSetContainer } from './DrawingSetReview.container';
import { createDrawingSetGateway, type DrawingSetGateway } from './drawingSetGateway';

const PROJECT = 'project-1';
/** Tầng có bản vẽ sẵn của dự án mẫu (`makeFloor('L1')`). */
const OCCUPIED_FLOOR = 'L-00000000L1';

const pdf = (name: string, pages: number): File =>
  new File([`%PDF-1.4\n${'<< /Type /Page >>\n'.repeat(pages)}`], name, { type: 'application/pdf' });
const png = (name: string): File => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0])], name, { type: 'image/png' });

function gatewayOf(options: MockDrawingSetOptions & { projectId?: string } = {}): { gateway: DrawingSetGateway; sets: DrawingSetClient } {
  const sets = createMockDrawingSetClient({ occupiedFloorIds: [OCCUPIED_FLOOR], ...options });
  const gateway = createDrawingSetGateway(sets, createMockApiClient());

  return { gateway, sets };
}

/** Một bộ đã tải xong ở máy chủ giả, sẵn sàng cho màn mở bằng `setId`. */
async function seedSet(sets: DrawingSetClient, fileName = 'bo-6-trang.pdf'): Promise<string> {
  const created = await sets.createSet({ projectId: PROJECT, body: { files: [{ fileName, mimeType: 'application/pdf', sizeBytes: 100 }] } });

  if (!created.ok) throw new Error('create');
  await sets.complete({ projectId: PROJECT, setId: created.data.id });

  return created.data.id;
}

/** Ô chọn tầng tắt tới khi danh sách tầng của dự án về; chờ nó bật rồi mới chọn. */
async function chooseNewFloor(ui: ReturnType<typeof userEvent.setup>, card: HTMLElement): Promise<void> {
  const select = within(card).getByLabelText('Tầng của hình này') as HTMLSelectElement;

  await waitFor(() => expect(select.disabled).toBe(false));
  await ui.selectOptions(select, 'Tạo tầng mới');
}

/** Bấm "Đã xem" cho mọi cảnh báo của khối "Ngôi nhà": còn cảnh báo chưa xem thì chưa xác nhận được (NHA-08b). */
async function seeAllWarnings(ui: ReturnType<typeof userEvent.setup>): Promise<void> {
  const block = await screen.findByRole('region', { name: 'Ngôi nhà' });
  const list = await within(block).findByRole('list', { name: 'Cảnh báo' });

  for (const button of within(list).getAllByRole('button', { name: /^Đã xem: /u })) {
    await ui.click(button);
  }
}

// K19 L5: ô chọn tệp chỉ hiện khi dự án đã có phong cách và loại nhà — dự án mẫu của client giả đã chọn đủ.
const renderScreen = (props: Partial<Parameters<typeof DrawingSetContainer>[0]> & { gateway: DrawingSetGateway }) =>
  renderWithProviders(
    <MemoryRouter>
      <DrawingSetContainer
        pollMs={10}
        projectId={PROJECT}
        roles={['engineer']}
        saveDelayMs={10}
        settingsApi={createMockApiClient()}
        {...props}
      />
    </MemoryRouter>,
  );

beforeEach(() => {
  __resetMockDrawingSets();
});
afterEach(cleanup);

describe('công tắc tắt / không có quyền: không affordance nào (R-69)', () => {
  it('công tắc tắt (N52 enabled: false): một câu và lối về, không ô chọn tệp, không nút tải', async () => {
    const { gateway } = gatewayOf();

    renderScreen({ gateway, projectId: MOCK_HOUSE_PROPOSAL_DISABLED_PROJECT_ID });
    expect(await screen.findByText(/đang tắt/u)).toBeTruthy();
    expect(screen.queryByTestId('drawing-set-file-input')).toBeNull();
    expect(screen.queryByRole('button', { name: /chọn tệp|tải lên|xác nhận/iu })).toBeNull();
    expect(screen.getByRole('button', { name: 'Về Duyệt tầng' })).toBeTruthy();
  });

  it('vai người xem: không tải được, không nút tải', async () => {
    const { gateway } = gatewayOf();

    renderScreen({ gateway, roles: ['viewer'] });
    expect(await screen.findByText(/không tải được bản vẽ/u)).toBeTruthy();
    expect(screen.queryByTestId('drawing-set-file-input')).toBeNull();
    expect(screen.queryByRole('button', { name: /chọn tệp|tải lên/iu })).toBeNull();
  });

  it('công tắc tắt giữa chừng (503 ở N54): màn chuyển sang pha tắt, nút rời DOM', async () => {
    const { gateway } = gatewayOf({ enabled: false });
    // N52 vẫn nói bật (đọc cũ), nhưng ghi trả 503 `DRAWING_SET_DISABLED`.
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway: { ...gateway, readEnabled: async () => ({ ok: true, data: true }) } });
    await ui.upload(await screen.findByTestId('drawing-set-file-input'), pdf('a.pdf', 2));
    await waitFor(() => expect((screen.getByRole('button', { name: 'Tải lên' }) as HTMLButtonElement).disabled).toBe(false));
    await ui.click(screen.getByRole('button', { name: 'Tải lên' }));
    expect(await screen.findByText(/đang tắt/u)).toBeTruthy();
    expect(screen.queryByTestId('drawing-set-file-input')).toBeNull();
  });
});

describe('chọn tệp: giới hạn nói rõ, không gửi byte nào khi vượt', () => {
  it('21 tệp → nói số tệp và cách gỡ, nút "Tải lên" tắt; bỏ bớt thì bật', async () => {
    const { gateway, sets } = gatewayOf();
    const create = vi.spyOn(sets, 'createSet');
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway });
    const input = await screen.findByTestId('drawing-set-file-input');

    await ui.upload(input, Array.from({ length: 21 }, (_, index) => png(`t${String(index)}.png`)));
    expect(await screen.findByText(/21 tệp, tối đa 20 tệp/u)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Tải lên' }) as HTMLButtonElement).disabled).toBe(true);
    await ui.click(screen.getByRole('button', { name: 'Bỏ t0.png' }));
    await waitFor(() => expect((screen.getByRole('button', { name: 'Tải lên' }) as HTMLButtonElement).disabled).toBe(false));
    expect(create).not.toHaveBeenCalled();
  });

  it('PDF 21 trang và .dwg bị từ chối đúng tên tệp; tệp tốt vẫn tải được', async () => {
    const { gateway } = gatewayOf();
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway });
    await ui.upload(await screen.findByTestId('drawing-set-file-input'), [
      pdf('dai.pdf', 21),
      new File([new Uint8Array(4)], 'ban-ve.dwg'),
      png('tot.png'),
    ]);
    expect(await screen.findByText(/dai\.pdf: 21 trang, mỗi PDF tối đa 20 trang/u)).toBeTruthy();
    expect(screen.getByText(/ban-ve\.dwg: Bản vẽ CAD/u)).toBeTruthy();
    await waitFor(() => expect((screen.getByRole('button', { name: 'Tải lên' }) as HTMLButtonElement).disabled).toBe(false));
  });

  it('BUG-56: 422 có `files` → đánh dấu đúng tệp máy chủ chỉ ra, lượt sau chỉ gửi tệp còn lại', async () => {
    const { gateway, sets } = gatewayOf();
    const raw = { code: 'FILE_TYPE_MISMATCH', requestId: 'r', files: [{ index: 1, name: 'b.png', code: 'NOT_AN_IMAGE' }] };
    const create = vi
      .spyOn(sets, 'createSet')
      .mockResolvedValueOnce({ ok: false, error: { kind: 'http', status: 422, code: 'FILE_TYPE_MISMATCH', requestId: 'r', retryable: false, raw } });
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway });
    await ui.upload(await screen.findByTestId('drawing-set-file-input'), [png('a.png'), png('b.png')]);
    await waitFor(() => expect((screen.getByRole('button', { name: 'Tải lên' }) as HTMLButtonElement).disabled).toBe(false));
    await ui.click(screen.getByRole('button', { name: 'Tải lên' }));
    expect(await screen.findByText(/^b\.png: nội dung không phải ảnh PNG hay JPEG thật/u)).toBeTruthy();
    expect(screen.queryByText(/^a\.png:/u)).toBeNull();
    await waitFor(() => expect((screen.getByRole('button', { name: 'Tải lên' }) as HTMLButtonElement).disabled).toBe(false));
    await ui.click(screen.getByRole('button', { name: 'Tải lên' }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    expect(create.mock.calls[1]?.[0].body.files.map((file) => file.fileName)).toEqual(['a.png']);
  });

  it('cả bộ 41 trang → câu nói số trang đang có; chữ không hứa điều chưa có', async () => {
    const { gateway } = gatewayOf();
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    const { container } = renderScreen({ gateway });
    await ui.upload(await screen.findByTestId('drawing-set-file-input'), [pdf('a.pdf', 20), pdf('b.pdf', 20), png('c.png')]);
    expect(await screen.findByText(/41 trang, tối đa 40 trang/u)).toBeTruthy();
    expectVietnamese(container);
  });

  it('tải xong → chuyển sang màn của bộ (setId trên đường dẫn)', async () => {
    const { gateway } = gatewayOf();
    const onNavigate = vi.fn();
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, onNavigate });
    await ui.upload(await screen.findByTestId('drawing-set-file-input'), pdf('bo-6-trang.pdf', 6));
    await waitFor(() => expect((screen.getByRole('button', { name: 'Tải lên' }) as HTMLButtonElement).disabled).toBe(false));
    await ui.click(screen.getByRole('button', { name: 'Tải lên' }));
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith(expect.stringMatching(/^\/projects\/project-1\/drawing-sets\/dws_/u)));
  });

  it('lối vào lại bộ đang dở: danh sách N58 hiện bộ đang duyệt', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const onNavigate = vi.fn();
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, onNavigate });
    // BUN-01: bộ đã tải nằm ở tab "Đã tải", cạnh tab "Chọn tệp".
    expect(
      (await screen.findByRole('tab', { name: /Chọn tệp/u })).getAttribute('aria-selected'),
    ).toBe('true');
    await ui.click(await screen.findByRole('tab', { name: /Đã tải/u }));
    await ui.click(await screen.findByRole('button', { name: 'Tiếp tục' }));
    expect(onNavigate).toHaveBeenCalledWith(`/projects/project-1/drawing-sets/${setId}`);
  });
});

describe('duyệt bộ hồ sơ', () => {
  it('máy đọc xong → lưới 6 hình; chip máy không xanh; chưa chọn tầng thì chưa xác nhận được', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);

    const { container } = renderScreen({ gateway, setId });
    expect(await screen.findByText(/Máy đang đọc bộ hồ sơ/u)).toBeTruthy();
    const grid = await screen.findByRole('list', { name: 'Các hình máy tách được' });

    expect(within(grid).getAllByRole('article')).toHaveLength(6);
    expect(screen.getByText(/đề xuất của máy, chưa có người duyệt/u)).toBeTruthy();
    expect(container.querySelector('.bg-state-verified-tint')).toBeNull();
    await waitFor(() => expect((screen.getByRole('button', { name: 'Xác nhận và dựng' }) as HTMLButtonElement).disabled).toBe(true));
    expect(screen.getAllByText(/Chọn tầng cho ít nhất một hình mặt bằng/u).length).toBeGreaterThan(0);
    // BUG-31: nút khoá tự nói lý do ngay cạnh nó.
    expect(screen.getByRole('button', { name: 'Xác nhận và dựng' })).toHaveAccessibleDescription(/^Chưa dựng được: /u);
  });

  it('K-65: số bản vẽ hiện cạnh hình, khung "Thông tin hồ sơ" hiện trường đọc được và gợi ý tên bộ', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);

    renderScreen({ gateway, setId });
    const grid = await screen.findByRole('list', { name: 'Các hình máy tách được' });
    const first = within(grid).getAllByRole('article')[0]!;

    expect(within(first).getByText('KT-01')).toBeTruthy();
    expect(within(first).queryByText(/Mã hình/u)).toBeNull();
    expect(within(grid).getByText('A-A')).toBeTruthy(); // NO-670: mã hình của mặt cắt hiện cạnh số bản vẽ
    const info = screen.getByRole('region', { name: 'Thông tin hồ sơ' });

    expect(within(info).getByText('Anh Nguyễn Văn An')).toBeTruthy();
    expect(within(info).getByText('Quận 7, TP. Hồ Chí Minh')).toBeTruthy();
    expect(within(info).queryByText('Ngày:')).toBeNull();
    expect((within(info).getByLabelText('Tên bộ hồ sơ') as HTMLInputElement).value).toBe('Nhà phố Nguyễn Văn An');
    expect(within(info).getByText(/Điền sẵn từ khung tên/u)).toBeTruthy();
    expectVietnamese(info);
  });

  it('NO-692: hình mái hiện đường mái máy đọc phủ đúng vùng ảnh, có nhãn, chip máy không xanh', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets, 'bo-co-mai.pdf');

    const { container } = renderScreen({ gateway, setId });
    const grid = await screen.findByRole('list', { name: 'Các hình máy tách được' });
    const card = within(grid).getAllByRole('article').find((article) => within(article).queryByText(/Đường mái máy đọc/u) !== null)!;

    expect(within(card).getByText(/Máy đoán mái bốn dốc/u)).toBeTruthy();
    expect(within(card).getByText('4 bờ chảy')).toBeTruthy();
    expect(within(card).getByText('1 bờ nóc')).toBeTruthy();
    expect(within(card).getByText('Máy đề xuất', { selector: 'span' })).toBeTruthy();
    // Chưa biết kích thước gốc thì chưa vẽ nét; ảnh tải xong (400×200) thì hình phủ lấy đúng khung ấy.
    expect(within(card).queryByRole('img', { name: /Đường mái máy đọc/u })).toBeNull();
    const image = within(card).getByRole('img', { name: /Hình cắt từ/u });

    Object.defineProperty(image, 'naturalWidth', { value: 400 });
    Object.defineProperty(image, 'naturalHeight', { value: 200 });
    fireEvent.load(image);
    const overlay = within(card).getByRole('img', { name: 'Đường mái máy đọc: 4 bờ chảy, 1 bờ nóc. Máy đoán mái bốn dốc.' });
    const lines = overlay.querySelectorAll('line');

    expect(overlay.getAttribute('viewBox')).toBe('0 0 400 200');
    expect(overlay.getAttribute('preserveAspectRatio')).toBeNull(); // mặc định xMidYMid meet = object-contain
    expect(lines).toHaveLength(5);
    expect(lines[0]?.getAttribute('x1')).toBe('40');
    expect(lines[0]?.getAttribute('y2')).toBe('100');
    expect(container.querySelector('[class*="state-verified"]')).toBeNull();
    expectVietnamese(within(card).getByText(/Đường mái máy đọc/u).parentElement!); // tên tệp là dữ liệu, không soát
  });

  it('NO-620: sửa khung bằng bàn phím — Esc huỷ không đổi gì; mũi tên, Shift, Enter áp dụng, tự lưu khung mới qua N59, ẩn nét mái', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets, 'bo-co-mai.pdf');
    const replace = vi.spyOn(sets, 'replaceViews');
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, setId });
    const grid = await screen.findByRole('list', { name: 'Các hình máy tách được' });
    const card = within(grid).getAllByRole('article').find((article) => within(article).queryByText(/Đường mái máy đọc/u) !== null)!;

    // Esc: đóng hộp, khung không đổi, không lượt lưu nào.
    await ui.click(within(card).getByRole('button', { name: 'Sửa khung' }));
    let dialog = await screen.findByRole('dialog', { name: 'Sửa khung cắt' });
    within(dialog).getByRole('button', { name: 'Cạnh trái' }).focus();
    await ui.keyboard('{ArrowRight}');
    expect(within(dialog).getByText('Khung: trái 1%, trên 0%, rộng 99%, cao 100% của trang.')).toBeTruthy();
    await ui.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Sửa khung cắt' })).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(replace).not.toHaveBeenCalled();
    expect(within(card).getByText(/Đường mái máy đọc/u)).toBeTruthy();

    // Bàn phím: mũi tên 0,01, Shift 0,1, cạnh dưới lên; Enter áp dụng.
    await ui.click(within(card).getByRole('button', { name: 'Sửa khung' }));
    dialog = await screen.findByRole('dialog', { name: 'Sửa khung cắt' });
    expect(within(dialog).getByText('Khung: trái 0%, trên 0%, rộng 100%, cao 100% của trang.')).toBeTruthy();
    within(dialog).getByRole('button', { name: 'Cạnh trái' }).focus();
    await ui.keyboard('{ArrowRight}{ArrowRight}{Shift>}{ArrowRight}{/Shift}');
    await ui.tab(); // Cạnh trên
    await ui.tab(); // Cạnh phải
    await ui.tab(); // Cạnh dưới
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Cạnh dưới');
    await ui.keyboard('{Shift>}{ArrowUp}{ArrowUp}{/Shift}{Enter}');
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Sửa khung cắt' })).toBeNull());

    expect(within(card).getByText('Đã sửa khung cắt. Đường mái máy đọc theo khung cũ nên đã ẩn.')).toBeTruthy();
    expect(within(card).queryByText(/Đường mái máy đọc:/u)).toBeNull();
    await waitFor(() => expect(replace).toHaveBeenCalled());
    const crops = replace.mock.calls.at(-1)?.[0].views.map((edit) => edit.crop);

    expect(crops).toContainEqual({ xRatio: 0.12, yRatio: 0, widthRatio: 0.88, heightRatio: 0.8 });
    expect(crops?.filter((crop) => crop.widthRatio === 1)).toHaveLength((crops?.length ?? 0) - 1);
  });

  it('NO-620: kéo góc bằng chuột dời hai cạnh theo tỉ lệ ảnh; nút "Áp dụng" đóng hộp', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets, 'bo-co-mai.pdf');
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, setId });
    const grid = await screen.findByRole('list', { name: 'Các hình máy tách được' });
    const card = within(grid).getAllByRole('article').find((article) => within(article).queryByText(/Đường mái máy đọc/u) !== null)!;

    await ui.click(within(card).getByRole('button', { name: 'Sửa khung' }));
    const dialog = await screen.findByRole('dialog', { name: 'Sửa khung cắt' });
    const corner = within(dialog).getByRole('button', { name: 'Góc trên trái' });
    const frame = within(dialog).getByTestId('crop-box').parentElement!;

    frame.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 400, bottom: 200, width: 400, height: 200, toJSON: () => ({}) });
    corner.setPointerCapture = () => undefined;
    fireEvent.pointerDown(corner, { pointerId: 1, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(corner, { pointerId: 1, clientX: 100, clientY: 50 });
    fireEvent.pointerUp(corner, { pointerId: 1 });
    fireEvent.pointerMove(corner, { pointerId: 1, clientX: 300, clientY: 150 }); // đã thả: không dời nữa
    expect(within(dialog).getByText('Khung: trái 25%, trên 25%, rộng 75%, cao 75% của trang.')).toBeTruthy();
    expectVietnamese(within(dialog).getByText(/^Kéo cạnh hoặc góc/u)); // ảnh mang tên tệp là dữ liệu, không soát
    await ui.click(within(dialog).getByRole('button', { name: 'Áp dụng' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Sửa khung cắt' })).toBeNull());
    expect(within(card).getByText(/Đã sửa khung cắt/u)).toBeTruthy();
  });

  it('K-65: sửa tên bộ tự lưu qua N59 cùng baseVersion; gợi ý điền sẵn không tự lưu; tên trống không gửi', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const replace = vi.spyOn(sets, 'replaceViews');
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, setId });
    const input = (await screen.findByLabelText('Tên bộ hồ sơ')) as HTMLInputElement;

    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(replace).not.toHaveBeenCalled();
    await ui.clear(input);
    await ui.type(input, '  Biệt thự Lan  ');
    await waitFor(() => expect(replace).toHaveBeenCalled());
    const last = replace.mock.calls.at(-1)?.[0];

    expect(last?.name).toBe('Biệt thự Lan');
    expect(last?.baseVersion).toBe(0);
    await ui.clear(input);
    await new Promise((resolve) => setTimeout(resolve, 60));
    const after = replace.mock.calls.at(-1)?.[0];

    expect(after?.name).toBe('Biệt thự Lan');
    const read = await sets.read({ projectId: PROJECT, setId });

    expect(read.ok && read.data.name).toBe('Biệt thự Lan');
  });

  it('chọn tầng cho từng mặt bằng, tự lưu, xác nhận qua hộp hỏi → "đã xác nhận" kèm dòng mặt cắt và kết quả ráp mái', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });
    const readBuilding = sets.readBuilding.bind(sets);

    // NHA-34: máy chủ giả trả thêm kết quả ráp mái (chỉ bộ đã xác nhận mới có).
    vi.spyOn(sets, 'readBuilding').mockImplementation(async (args) => {
      const read = await readBuilding(args);

      return read.ok ? { ...read, data: { ...read.data, assembly: { dsv_x: { code: 'NO_WALLS', hits: [] } } } } : read;
    });

    renderScreen({ gateway, setId });
    const grid = await screen.findByRole('list', { name: 'Các hình máy tách được' });
    const cards = within(grid).getAllByRole('article');

    for (const card of cards.slice(0, 3)) {
      await chooseNewFloor(ui, card);
    }
    expect(within(cards[0] as HTMLElement).getByLabelText('Tên tầng mới')).toHaveProperty('value', 'Tầng trệt');
    const section = cards[3] as HTMLElement;

    expect(within(section).getByText(/dòng mặt cắt, ẩn khỏi 3D/u)).toBeTruthy();
    // Hình thứ 6 máy không đoán được loại: bỏ đi.
    await ui.click(within(cards[5] as HTMLElement).getByRole('button', { name: 'Bỏ hình này' }));
    await seeAllWarnings(ui);
    await waitFor(() => expect(screen.getByText('Đã lưu bản duyệt')).toBeTruthy());
    const confirm = screen.getByRole('button', { name: 'Xác nhận và dựng' }) as HTMLButtonElement;

    expect(confirm.disabled).toBe(false);
    await ui.click(confirm);
    const dialog = await screen.findByRole('dialog');

    expect(within(dialog).getByText(/tạo 3 tầng mới, thêm 1 dòng mặt cắt/u)).toBeTruthy();
    await ui.click(within(dialog).getByRole('button', { name: 'Xác nhận và dựng' }));
    expect(await screen.findByText('Đã xác nhận bộ hồ sơ')).toBeTruthy();
    expect(screen.getByText(/Mặt cắt A-A: dòng mặt cắt/u)).toBeTruthy();
    expect(await screen.findByText('Tầng chưa rõ: Chưa có tường để dựng mái.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Xem tiến độ xử lý' })).toBeTruthy();
    // Bộ đã xác nhận: màn không còn nút xác nhận.
    expect(screen.queryByRole('button', { name: 'Xác nhận và dựng' })).toBeNull();
  });

  it('tầng đã có bản vẽ: chặn tới khi tick "Thay bản vẽ cũ", kèm câu tầng phải duyệt lại', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets, 'bo-1-trang.pdf');
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, setId });
    const card = within(await screen.findByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article')[0] as HTMLElement;
    const select = within(card).getByLabelText('Tầng của hình này');

    await waitFor(() => expect(within(select).getByRole('option', { name: /Tầng 1 \(đã có bản vẽ\)/u })).toBeTruthy());
    await ui.selectOptions(select, within(select).getByRole('option', { name: /Tầng 1 \(đã có bản vẽ\)/u }));
    expect(within(card).getByText(/đã có bản vẽ\. Chọn “Thay bản vẽ cũ”/u)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Xác nhận và dựng' }) as HTMLButtonElement).disabled).toBe(true);
    await seeAllWarnings(ui);
    await ui.click(within(card).getByRole('checkbox', { name: 'Thay bản vẽ cũ' }));
    expect(within(card).getByText('Tầng này sẽ phải duyệt lại sau khi thay bản vẽ.')).toBeTruthy();
    await waitFor(() => expect((screen.getByRole('button', { name: 'Xác nhận và dựng' }) as HTMLButtonElement).disabled).toBe(false));
    await ui.click(screen.getByRole('button', { name: 'Xác nhận và dựng' }));
    expect(within(await screen.findByRole('dialog')).getByText(/phải duyệt lại/u)).toBeTruthy();
  });

  it('thoát ra vào lại vẫn giữ phần đã sửa (tự lưu N59)', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });
    const first = renderScreen({ gateway, setId });
    const card = within(await screen.findByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article')[0] as HTMLElement;

    await chooseNewFloor(ui, card);
    await ui.clear(within(card).getByLabelText('Tên tầng mới'));
    await ui.type(within(card).getByLabelText('Tên tầng mới'), 'Tầng trệt A');
    await waitFor(() => expect(screen.getByText('Đã lưu bản duyệt')).toBeTruthy());
    first.unmount();

    renderScreen({ gateway, setId });
    const again = within(await screen.findByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article')[0] as HTMLElement;

    expect(within(again).getByLabelText('Tên tầng mới')).toHaveProperty('value', 'Tầng trệt A');
  });

  it('bộ đã đổi ở nơi khác (VERSION_CONFLICT): không đè, tải lại bản mới và nói rõ', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, setId });
    const card = within(await screen.findByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article')[0] as HTMLElement;
    // Nơi khác lưu trước một lượt.
    const current = await sets.read({ projectId: PROJECT, setId });

    if (!current.ok) throw new Error('read');
    await sets.replaceViews({ projectId: PROJECT, setId, baseVersion: current.data.revision, views: [] });
    await chooseNewFloor(ui, card);
    expect(await screen.findByText(/Bộ hồ sơ vừa đổi ở nơi khác/u)).toBeTruthy();
  });

  it('bộ hỏng toàn bộ: nói tệp nào bị từ chối ở pha lỗi, tải bộ khác', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets, 'hong.pdf');

    renderScreen({ gateway, setId });
    expect(await screen.findByText(/Máy không nhận tệp nào của bộ này/u)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tải bộ khác' })).toBeTruthy();
  });

  it('tệp hỏng một phần: báo đúng tên tệp, các tệp còn lại vẫn có hình', async () => {
    const { gateway, sets } = gatewayOf();
    const created = await sets.createSet({
      projectId: PROJECT,
      body: {
        files: [
          { fileName: 'hong.pdf', mimeType: 'application/pdf', sizeBytes: 10 },
          { fileName: 'tot-2-trang.pdf', mimeType: 'application/pdf', sizeBytes: 10 },
        ],
      },
    });

    if (!created.ok) throw new Error('create');
    await sets.complete({ projectId: PROJECT, setId: created.data.id });
    renderScreen({ gateway, setId: created.data.id });
    expect(await screen.findByText(/hong\.pdf: Tệp bị hỏng/u)).toBeTruthy();
    expect(within(await screen.findByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article')).toHaveLength(2);
  });

  it('"Bỏ bộ này" hỏi trước rồi quay về màn chọn tệp', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const onNavigate = vi.fn();
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, onNavigate, setId });
    await ui.click(await screen.findByRole('button', { name: 'Bỏ bộ này' }));
    await ui.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Bỏ bộ này' }));
    await waitFor(() => expect(onNavigate).toHaveBeenCalledWith('/projects/project-1/drawing-sets'));
  });
});

describe('khối "Ngôi nhà" (NHA-08a, 08b): đề xuất của máy và quyết định của người duyệt', () => {
  it('nằm phía trên danh sách hình: mỗi mặt bằng một hàng tầng, có thẻ mái; chip máy không xanh', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);

    const { container } = renderScreen({ gateway, setId });
    const block = await screen.findByRole('region', { name: 'Ngôi nhà' });
    const table = await within(block).findByRole('table', { name: 'Các tầng máy đề xuất' });
    const grid = screen.getByRole('list', { name: 'Các hình máy tách được' });

    expect(block.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(table).getAllByRole('row')).toHaveLength(4);
    expect(within(table).getByText('Tầng trệt')).toBeTruthy();
    expect(within(block).getByRole('group', { name: /^Mái của /u })).toBeTruthy();
    expect(container.querySelector('.bg-state-verified-tint')).toBeNull();
    // "bitum" là tên vật liệu đã thành từ tiếng Việt (lựa chọn "Tấm lợp bitum" của thẻ mái).
    expectVietnamese(block, { allowWords: ['bitum'] });
  });

  it('bản duyệt vừa lưu thì khối đọc lại: bỏ một mặt bằng là bớt một hàng tầng', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const read = vi.spyOn(sets, 'readBuilding');
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, setId });
    const block = await screen.findByRole('region', { name: 'Ngôi nhà' });

    await waitFor(() => expect(within(block).getAllByRole('row')).toHaveLength(4));
    const cards = within(screen.getByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article');

    await ui.click(within(cards[0] as HTMLElement).getByRole('button', { name: 'Bỏ hình này' }));
    await waitFor(() => expect(within(block).getAllByRole('row')).toHaveLength(3));
    expect(read.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('cảnh báo chưa xem chặn xác nhận và nói rõ; xem hết thì nút bật và bản duyệt gửi kèm quyết định', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });
    const save = vi.spyOn(sets, 'replaceViews');

    renderScreen({ gateway, setId });
    await screen.findByRole('region', { name: 'Ngôi nhà' });
    const cards = within(screen.getByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article');

    for (const card of cards.slice(0, 3)) {
      await chooseNewFloor(ui, card);
    }
    expect(await screen.findByText(/^Khối “Ngôi nhà” còn 2 cảnh báo chưa xem\./u)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Xác nhận và dựng' }) as HTMLButtonElement).disabled).toBe(true);
    await waitFor(() => expect(screen.getByText('Đã lưu bản duyệt')).toBeTruthy());
    // Chưa đụng vào khối thì không gửi `building`: bộ cũ xác nhận như trước.
    expect(save.mock.calls.every(([input]) => input.building === undefined)).toBe(true);
    await seeAllWarnings(ui);
    await waitFor(() => expect((screen.getByRole('button', { name: 'Xác nhận và dựng' }) as HTMLButtonElement).disabled).toBe(false));
    await waitFor(() => expect(save.mock.calls.at(-1)?.[0].building?.seen).toHaveLength(2));
  });

  it('đề xuất có vi phạm mức lỗi: chặn xác nhận, câu báo nói phải sửa gì', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    vi.spyOn(sets, 'readBuilding').mockResolvedValue({
      ok: true,
      data: {
        enabled: true,
        proposal: {
          unitSystem: { value: 'metric', confidence: 0.9, source: 'plan', viewIds: [] },
          floors: [],
          levels: [],
          roofs: [],
          conflicts: [],
          violations: [{ key: 'T-01|a|b|-100', code: 'T-01', level: 'error', floorRefs: [], values: [-100] }],
        },
      },
    });
    renderScreen({ gateway, setId });
    const block = await screen.findByRole('region', { name: 'Ngôi nhà' });

    expect(await within(block).findByRole('list', { name: 'Lỗi' })).toBeTruthy();
    const cards = within(screen.getByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article');

    for (const card of cards.slice(0, 3)) {
      await chooseNewFloor(ui, card);
    }
    expect(await screen.findByText(/^Khối “Ngôi nhà” còn 1 lỗi\. Hãy sửa cốt, chiều cao hoặc mái\./u)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Xác nhận và dựng' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('sửa chiều cao tầng trên cùng: số người duyệt nhập thay giả định của máy, cảnh báo của ô đó hết', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, setId });
    const block = await screen.findByRole('region', { name: 'Ngôi nhà' });
    const table = await within(block).findByRole('table', { name: 'Các tầng máy đề xuất' });

    expect(within(within(block).getByRole('list', { name: 'Cảnh báo' })).getAllByRole('listitem')).toHaveLength(2);
    await ui.click(within(table).getAllByRole('button', { name: /^Sửa chiều cao của /u }).at(-1) as HTMLElement);
    await ui.type(within(table).getByRole('textbox'), '3600{Enter}');
    expect(await within(table).findByText('Người duyệt nhập')).toBeTruthy();
    expect(within(table).getByText('3,60 m')).toBeTruthy();
    await waitFor(() => expect(within(within(block).getByRole('list', { name: 'Cảnh báo' })).getAllByRole('listitem')).toHaveLength(1));
  });

  it('NHA-08c — sửa dạng mái và độ dốc trên thẻ mái: hiện ngay "Người duyệt nhập", lượt lưu mang quyết định mái, cảnh báo dạng mái hết', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });
    const save = vi.spyOn(sets, 'replaceViews');

    renderScreen({ gateway, setId });
    const block = await screen.findByRole('region', { name: 'Ngôi nhà' });
    const card = await within(block).findByRole('group', { name: /^Mái của /u });

    expect(within(within(block).getByRole('list', { name: 'Cảnh báo' })).getAllByRole('listitem')).toHaveLength(2);
    await ui.click(within(within(card).getByRole('radiogroup', { name: 'Dạng mái:' })).getByRole('radio', { name: 'Mái bốn dốc' }));
    await ui.click(within(card).getByRole('button', { name: /^Sửa độ dốc — /u }));
    await ui.type(within(card).getByRole('textbox'), '6:12{Enter}');
    expect(within(card).getByText('26,6°')).toBeTruthy();
    expect(within(card).getAllByText('Người duyệt nhập')).toHaveLength(2);
    await waitFor(() =>
      expect(save.mock.calls.at(-1)?.[0].building?.roofs).toEqual([
        expect.objectContaining({ skip: false, form: 'hip', pitchDeg: 26.6 }),
      ]),
    );
    await waitFor(() => expect(within(within(block).getByRole('list', { name: 'Cảnh báo' })).getAllByRole('listitem')).toHaveLength(1));
  });

  it('bỏ các mặt bằng đã có số nhập: lượt lưu không còn quyết định của hình đã bỏ (N59 sẽ từ chối nếu còn)', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });
    const save = vi.spyOn(sets, 'replaceViews');

    renderScreen({ gateway, setId });
    const table = await within(await screen.findByRole('region', { name: 'Ngôi nhà' })).findByRole('table', { name: 'Các tầng máy đề xuất' });

    await ui.click(within(table).getAllByRole('button', { name: /^Sửa chiều cao của /u })[0] as HTMLElement);
    await ui.type(within(table).getByRole('textbox'), '3000{Enter}');
    await waitFor(() => expect(save.mock.calls.at(-1)?.[0].building?.levels).toHaveLength(1));
    const cards = within(screen.getByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article');

    for (const card of cards.slice(0, 3)) {
      await ui.click(within(card).getByRole('button', { name: 'Bỏ hình này' }));
    }
    await waitFor(() => {
      const last = save.mock.calls.at(-1)?.[0];

      expect(last?.views.filter((view) => view.excluded)).toHaveLength(3);
      expect(last?.building?.levels).toEqual([]);
    });
  });

  it('PR 114 P1 — tải lại trang rồi bỏ mặt bằng đã có số nhập mà KHÔNG chạm khối: lượt lưu vẫn gỡ quyết định của hình đã bỏ', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });
    const save = vi.spyOn(sets, 'replaceViews');
    const first = renderScreen({ gateway, setId });
    const table = await within(await screen.findByRole('region', { name: 'Ngôi nhà' })).findByRole('table', { name: 'Các tầng máy đề xuất' });

    await ui.click(within(table).getAllByRole('button', { name: /^Sửa chiều cao của /u })[0] as HTMLElement);
    await ui.type(within(table).getByRole('textbox'), '3000{Enter}');
    await waitFor(() => expect(save.mock.calls.at(-1)?.[0].building?.levels).toHaveLength(1));
    await waitFor(() => expect(screen.getByText('Đã lưu bản duyệt')).toBeTruthy());
    // Tải lại trang: khối chưa được chạm, quyết định chỉ còn ở máy chủ.
    first.unmount();
    save.mockClear();
    renderScreen({ gateway, setId });
    await within(await screen.findByRole('region', { name: 'Ngôi nhà' })).findByText('Người duyệt nhập');
    const cards = within(screen.getByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article');

    for (const card of cards.slice(0, 3)) {
      await ui.click(within(card).getByRole('button', { name: 'Bỏ hình này' }));
    }
    await waitFor(() => {
      const last = save.mock.calls.at(-1)?.[0];

      expect(last?.views.filter((view) => view.excluded)).toHaveLength(3);
      expect(last?.building?.levels).toEqual([]);
    });
  });

  it('bộ đổi ở nơi khác khi khối còn lựa chọn chưa lưu: câu báo nói thêm lựa chọn của khối đã mất', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    renderScreen({ gateway, setId });
    const block = await screen.findByRole('region', { name: 'Ngôi nhà' });
    const warnings = await within(block).findByRole('list', { name: 'Cảnh báo' });
    const current = await sets.read({ projectId: PROJECT, setId });

    if (!current.ok) throw new Error('read');
    await sets.replaceViews({ projectId: PROJECT, setId, baseVersion: current.data.revision, views: [] });
    await ui.click(within(warnings).getAllByRole('button', { name: /^Đã xem: /u })[0] as HTMLElement);
    expect(await screen.findByText(/Bộ hồ sơ vừa đổi ở nơi khác.*Lựa chọn chưa lưu trong khối “Ngôi nhà” đã mất\./u)).toBeTruthy();
  });

  it('route báo tắt: không có khối, lưới hình vẫn đủ', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);

    vi.spyOn(sets, 'readBuilding').mockResolvedValue({ ok: true, data: { enabled: false } });
    renderScreen({ gateway, setId });
    const grid = await screen.findByRole('list', { name: 'Các hình máy tách được' });

    expect(within(grid).getAllByRole('article')).toHaveLength(6);
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Ngôi nhà' })).toBeNull());
  });

  it('đọc đề xuất lỗi: câu báo nằm trong khối, lưới hình vẫn dùng được; thử lại thì có bảng', async () => {
    const { gateway, sets } = gatewayOf();
    const setId = await seedSet(sets);
    const failed = { ok: false, error: { kind: 'network' } } as unknown as Awaited<ReturnType<DrawingSetClient['readBuilding']>>;
    const ui = userEvent.setup({ delay: null, applyAccept: false });

    vi.spyOn(sets, 'readBuilding').mockResolvedValueOnce(failed);
    renderScreen({ gateway, setId });
    const block = await screen.findByRole('region', { name: 'Ngôi nhà' });

    expect(await within(block).findByText('Chưa đọc được đề xuất ngôi nhà.')).toBeTruthy();
    expect(within(screen.getByRole('list', { name: 'Các hình máy tách được' })).getAllByRole('article')).toHaveLength(6);
    await ui.click(within(block).getByRole('button', { name: 'Thử lại' }));
    expect(await within(block).findByRole('table', { name: 'Các tầng máy đề xuất' })).toBeTruthy();
  });
});
