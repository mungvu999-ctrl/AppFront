import { describe, expect, it, vi } from 'vitest';

import { createHttpClient } from '@/lib/http';
import { readWireError } from '@/lib/errors/wireError';

import { renderScenePhoto } from '../scenePhotoClient';

const clientOf = (response: Response) => {
  const fetchImpl = vi.fn<typeof fetch>(async () => response);
  return { fetchImpl, http: createHttpClient({ baseUrl: 'https://app.test/api', fetchImpl }) };
};
const input = () => ({ projectId: 'p1', image: new Blob(['anh'], { type: 'image/jpeg' }), prompt: 'Phòng khách', signal: new AbortController().signal });

describe('renderScenePhoto (GEMINI-01)', () => {
  it('gửi base64 trần + câu mô tả, trả byte ảnh', async () => {
    const { fetchImpl, http } = clientOf(new Response('png', { status: 200, headers: { 'Content-Type': 'image/png' } }));
    const result = await renderScenePhoto(input(), http);

    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(String(url)).toMatch(/\/projects\/p1\/scene-photo$/);
    expect(init?.method).toBe('POST');
    expect(JSON.parse(String(init?.body))).toEqual({ image: btoa('anh'), prompt: 'Phòng khách' });
    expect(result.ok && result.data.type).toBe('image/png');
  });

  it('hết lượt: trả lỗi ngay, đọc được mã, không gửi lại', async () => {
    const { fetchImpl, http } = clientOf(Response.json({ code: 'DESIGN_DIRECTOR_QUOTA' }, { status: 429 }));
    const result = await renderScenePhoto(input(), http);
    expect(result.ok ? null : readWireError(result.error)).toMatchObject({ status: 429, code: 'DESIGN_DIRECTOR_QUOTA' });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});
