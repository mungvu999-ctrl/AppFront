/** @vitest-environment node */
import { describe, expect, it, vi } from 'vitest';

import type { HttpClient, HttpError, Result } from '@/lib/http';
import { floorVersionOf, rememberFloorVersion } from '@/lib/versioning/floorVersions';

import { createApiClient } from '../client';
import { ENDPOINTS } from '../endpoints';

const wireFloor = { drawings: [], elevationMm: 0, heightMm: 3600, id: 'L-1', name: 'Tầng 1', order: 0 };
const withHeaders = (body: unknown, headers: Record<string, string>): Result<unknown, HttpError> => ({
  ok: true,
  data: { headers: new Headers(headers), text: JSON.stringify(body) },
});

const httpWith = (get: HttpClient['get'], patch: HttpClient['patch']): HttpClient =>
  ({ get, patch, post: vi.fn(), put: vi.fn(), delete: vi.fn(), events: { emit: () => undefined, on: () => () => undefined }, getRecentRequests: () => [] }) as unknown as HttpClient;

describe('BUG-36: phiên bản tầng qua lớp client', () => {
  it('GET danh sách đọc X-Floor-Versions khi nơi gọi xin; PATCH gửi If-Match và ghi số từ ETag', async () => {
    const get = vi.fn(async () => withHeaders([wireFloor], { 'X-Floor-Versions': 'L-1=4' })) as unknown as HttpClient['get'];
    const patch = vi.fn(async () => withHeaders(wireFloor, { ETag: '"5"' })) as unknown as HttpClient['patch'];
    const client = createApiClient(httpWith(get, patch));
    const onVersions = vi.fn();

    const listed = await client.floors.list({ projectId: 'p-v', onVersions });
    expect(listed.ok && listed.data.map((floor) => floor.id)).toEqual(['L-1']);
    expect([...(onVersions.mock.calls[0]?.[0] as Map<string, number>)]).toEqual([['L-1', 4]]);

    rememberFloorVersion('p-v', 'L-1', 4);
    const patched = await client.spatial.patchFloor({ body: { heightMm: 3900 }, floorId: 'L-1', projectId: 'p-v' });

    expect(patched.ok).toBe(true);
    expect(patch).toHaveBeenCalledWith(
      ENDPOINTS.spatial.floor('p-v', 'L-1'),
      expect.objectContaining({ headers: { 'If-Match': '"4"' }, responseType: 'textWithHeaders' }),
    );
    expect(floorVersionOf('p-v', 'L-1')).toBe(5);
  });

  it('chưa biết số thì không gửi If-Match (máy chủ giữ ghi sau thắng)', async () => {
    const patch = vi.fn(async () => withHeaders(wireFloor, {})) as unknown as HttpClient['patch'];
    const client = createApiClient(httpWith(vi.fn() as unknown as HttpClient['get'], patch));

    await client.spatial.patchFloor({ body: { name: 'A' }, floorId: 'L-new', projectId: 'p-v' });
    expect(patch).toHaveBeenCalledWith(expect.any(String), expect.not.objectContaining({ headers: expect.anything() }));
  });
});
