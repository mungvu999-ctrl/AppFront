/** GEMINI-01: chụp góc nhìn qua lệnh của Pascal, phòng đang đứng, câu mô tả điền sẵn. */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { captureView, photoPromptOf, PHOTO_PROMPT_MAX, roomNameAt, SHOT_TIMEOUT_MS, takePhotoShot } from '../scenePhoto';

type Bus = Parameters<typeof captureView>[0];
const busOf = () => {
  const failed = new Set<(event: unknown) => void>();
  const requests: { requestId: string; captureMode: string; projectId: string }[] = [];
  const bus = {
    emit: (_name: string, event: (typeof requests)[number]) => requests.push(event),
    on: (_name: string, handler: (event: unknown) => void) => failed.add(handler),
    off: (_name: string, handler: (event: unknown) => void) => failed.delete(handler),
  } as unknown as Bus;
  return { bus, failed, requests };
};
const position = [1, 1.6, 1] as const;

describe('captureView', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('xin khung đang nhìn, nhận đúng ảnh của lượt mình; ảnh của nút "Ảnh" không bị giữ lại', async () => {
    const { bus, failed, requests } = busOf();
    const shot = captureView(bus, 'p1');
    expect(requests[0]).toMatchObject({ projectId: 'p1', captureMode: 'viewport' });
    const blob = new Blob(['x']);
    expect(takePhotoShot(blob, { position })).toBe(false);
    expect(takePhotoShot(blob, { requestId: 'appfront-quick-shot', position })).toBe(false);
    expect(takePhotoShot(blob, { requestId: requests[0]!.requestId, position })).toBe(true);
    await expect(shot).resolves.toEqual({ blob, position });
    expect(failed.size).toBe(0);
  });

  it('Pascal báo hỏng, ảnh rỗng, quá giờ: đều ném; ảnh về muộn không bị tải xuống máy', async () => {
    vi.useFakeTimers();
    const { bus, failed, requests } = busOf();
    const broken = captureView(bus, 'p1');
    failed.forEach((handler) => handler({ requestId: requests[0]!.requestId, error: 'x' }));
    await expect(broken).rejects.toThrow();

    const empty = captureView(bus, 'p1');
    takePhotoShot(new Blob([]), { requestId: requests[1]!.requestId, position });
    await expect(empty).rejects.toThrow();

    const late = captureView(bus, 'p1');
    const lateFails = expect(late).rejects.toThrow();
    await vi.advanceTimersByTimeAsync(SHOT_TIMEOUT_MS);
    await lateFails;
    expect(takePhotoShot(new Blob(['x']), { requestId: requests[2]!.requestId, position })).toBe(true);
    expect(failed.size).toBe(0);
  });
});

describe('phòng đang đứng và câu mô tả', () => {
  const square = [[0, 0], [4, 0], [4, 4], [0, 4]] as const;
  const rooms = [
    { name: 'Phòng khách', polygon: square, floorY: 0 },
    { name: 'Phòng ngủ', polygon: square, floorY: 3.3 },
  ];

  it('đúng tầng theo độ cao mắt; ngoài nhà hoặc nhìn từ trên cao là không phòng nào', () => {
    expect(roomNameAt([2, 1.6, 2], rooms)).toBe('Phòng khách');
    expect(roomNameAt([2, 4.9, 2], rooms)).toBe('Phòng ngủ');
    expect(roomNameAt([9, 1.6, 2], rooms)).toBeNull();
    expect(roomNameAt([2, 20, 2], rooms)).toBeNull();
  });

  it('câu mô tả theo phòng hoặc mặt ngoài nhà, không quá trần của máy chủ', () => {
    expect(photoPromptOf('Phòng khách', 'Japandi')).toMatch(/^Phòng khách, phong cách Japandi,/);
    expect(photoPromptOf(null, 'Japandi')).toMatch(/^Mặt ngoài nhà, phong cách Japandi,/);
    expect(photoPromptOf('x'.repeat(2000), 'Japandi')).toHaveLength(PHOTO_PROMPT_MAX);
  });
});
