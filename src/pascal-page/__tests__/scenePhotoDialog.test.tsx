/** GEMINI-01: hộp thoại "Tạo ảnh đẹp" — gửi một lần, trước/sau, tải về, câu lỗi, huỷ khi đóng, thu hồi URL. */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderScenePhoto } from '@/api/scenePhotoClient';

import { ScenePhotoDialog } from '../ScenePhotoDialog';

vi.mock('@/api/scenePhotoClient', () => ({ renderScenePhoto: vi.fn() }));

type Answer = Awaited<ReturnType<typeof renderScenePhoto>>;
const send = vi.mocked(renderScenePhoto);
const image = new Blob(['truoc'], { type: 'image/jpeg' });
const photo: Answer = { ok: true, data: new Blob(['sau'], { type: 'image/png' }) };
const failure = (status: number, code?: string): Answer => ({
  ok: false,
  error: { kind: 'http', status, requestId: 'r', retryable: false, raw: null, ...(code === undefined ? {} : { code }) },
});

const urls = new Set<string>();
let made = 0;
const open = (onClose = vi.fn()) => ({
  onClose,
  ...render(<ScenePhotoDialog image={image} initialPrompt="Phòng khách, phong cách Japandi" onClose={onClose} projectId="p1" projectName="Nhà A" />),
});
const button = (name: string) => screen.getByRole('button', { name });

describe('ScenePhotoDialog', () => {
  beforeEach(() => {
    send.mockReset();
    urls.clear();
    made = 0;
    vi.stubGlobal('URL', Object.assign(URL, {
      createObjectURL: () => {
        made += 1;
        urls.add(`blob:${made}`);
        return `blob:${made}`;
      },
      revokeObjectURL: (url: string) => urls.delete(url),
    }));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('mở ra: ảnh vừa chụp, câu mô tả điền sẵn đang có tiêu điểm, hai câu cố định', () => {
    open();
    expect(screen.getByRole('dialog', { name: 'Tạo ảnh đẹp' })).toBeInTheDocument();
    expect(screen.getByAltText('Góc nhìn vừa chụp từ mô hình 3D')).toHaveAttribute('src', 'blob:1');
    expect(screen.getByLabelText('Mô tả ảnh muốn có')).toHaveValue('Phòng khách, phong cách Japandi');
    expect(screen.getByLabelText('Mô tả ảnh muốn có')).toHaveFocus();
    expect(screen.getByText('Ảnh minh hoạ do AI tạo, có thể khác bản vẽ. Mô hình 3D mới là bản đúng.')).toBeInTheDocument();
    expect(screen.getByText(/gửi tới Google/)).toBeInTheDocument();
    expect(send).not.toHaveBeenCalled();
  });

  it('bấm hai lần chỉ gửi một lượt; xong thì trước và sau cạnh nhau, tải về, làm lại với câu đã sửa', async () => {
    let answer: (value: Answer) => void = () => undefined;
    send.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const { unmount } = open();
    fireEvent.change(screen.getByLabelText('Mô tả ảnh muốn có'), { target: { value: '  Buổi chiều  ' } });
    fireEvent.click(button('Tạo ảnh'));
    fireEvent.click(button('Tạo ảnh'));
    expect(send).toHaveBeenCalledTimes(1);
    expect(send.mock.calls[0]?.[0]).toMatchObject({ projectId: 'p1', image, prompt: 'Buổi chiều' });
    expect(button('Tạo ảnh')).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Đang tạo ảnh');

    await act(async () => answer(photo));
    expect(screen.getByAltText('Ảnh minh hoạ do AI tạo từ góc nhìn này')).toHaveAttribute('src', 'blob:2');
    expect(screen.getByAltText('Góc nhìn vừa chụp từ mô hình 3D')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Đã tạo xong ảnh.');

    const saved: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      saved.push(this.download);
    });
    fireEvent.click(button('Tải ảnh về'));
    expect(saved).toEqual(['Nhà A-anh-dep.png']);
    click.mockRestore();

    // Lượt làm lại hỏng: báo lỗi, vẫn giữ ảnh đã có.
    send.mockResolvedValueOnce(failure(502));
    fireEvent.click(button('Làm lại'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Chưa tạo được ảnh');
    expect(screen.getByAltText('Ảnh minh hoạ do AI tạo từ góc nhìn này')).toBeInTheDocument();

    urls.delete('blob:3'); // URL của lượt tải về tự thu hồi sau 10 giây
    unmount();
    expect(urls.size).toBe(0);
  });

  it.each([
    ['tắt', failure(503, 'DESIGN_DIRECTOR_DISABLED'), 'đang tắt'],
    ['hết lượt', failure(429, 'DESIGN_DIRECTOR_QUOTA'), 'hết lượt'],
    ['ảnh hoặc câu không hợp lệ', failure(422, 'VALIDATION_FAILED'), 'không nhận'],
    ['AI từ chối', failure(503, 'DESIGN_DIRECTOR_PHOTO_REFUSED'), 'từ chối'],
    ['AI hỏng', failure(503, 'DESIGN_DIRECTOR_PHOTO_FAILED'), 'thử lại'],
    ['trả về không phải ảnh', { ok: true, data: new Blob(['<html>'], { type: 'text/html' }) } as Answer, 'thử lại'],
  ])('%s: có câu báo, bấm lại được', async (_name, answer, text) => {
    send.mockResolvedValue(answer);
    open();
    fireEvent.click(button('Tạo ảnh'));
    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    await waitFor(() => expect(button('Tạo ảnh')).toHaveAttribute('aria-disabled', 'false'));
  });

  it('câu mô tả trống thì không gửi', () => {
    open();
    fireEvent.change(screen.getByLabelText('Mô tả ảnh muốn có'), { target: { value: '   ' } });
    fireEvent.click(button('Tạo ảnh'));
    expect(send).not.toHaveBeenCalled();
  });

  it('Esc đóng; phím gõ trong hộp thoại không lọt ra trình dựng; đóng giữa chừng thì huỷ yêu cầu', () => {
    send.mockImplementation(() => new Promise(() => undefined));
    const leaked = vi.fn();
    window.addEventListener('keydown', leaked);
    const { onClose, unmount } = open();
    fireEvent.click(button('Tạo ảnh'));
    fireEvent.keyDown(button('Tạo ảnh'), { key: 'Delete' });
    fireEvent.keyDown(button('Tạo ảnh'), { key: 'Escape' });
    window.removeEventListener('keydown', leaked);
    expect(leaked).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);

    const { signal } = send.mock.calls[0]![0];
    expect(signal.aborted).toBe(false);
    unmount();
    expect(signal.aborted).toBe(true);
  });
});
