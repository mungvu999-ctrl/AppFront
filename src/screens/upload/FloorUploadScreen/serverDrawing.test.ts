/** @vitest-environment node */
import { describe, expect, it, vi } from 'vitest';

import type { ApiError, ApiResult } from '@/api/client';
import { hashBlobSha256Hex } from '@/lib/upload';

import { removeServerDrawing } from './serverDrawing';

const PROJECT_ID = 'project-1';
const FILE = new Blob(['mat-bang-tang-2']);
const OK = { ok: true as const, data: undefined };
/** Lỗi dây rút gọn: bài chỉ cần `kind` để câu lỗi nói lỗi nào. */
const apiError = (kind: string): ApiError => ({ kind }) as unknown as ApiError;

/** Cổng có tầng `L2` mang `drawings`; mọi lệnh ghi là spy trả `OK`. */
function gatewayWith(drawings: readonly { readonly contentSha256?: string }[]) {
  return {
    readFloors: vi.fn(async () => ({ ok: true as const, data: [{ id: 'L2', drawings }] })),
    removeDrawing: vi.fn(async (): Promise<ApiResult<void>> => OK),
    cancelUpload: vi.fn(async (): Promise<ApiResult<unknown>> => OK),
    describeApiFailure: (error: unknown) => ({
      sentence: `hỏng: ${String((error as { kind?: string }).kind ?? error)}`,
    }),
  };
}

describe('removeServerDrawing — chỉ gỡ bản vẽ của chính tệp', () => {
  it('bản vẽ hiện tại cùng dấu băm với tệp → gỡ', async () => {
    const gateway = gatewayWith([{ contentSha256: await hashBlobSha256Hex(FILE) }]);
    const onFailure = vi.fn();

    await removeServerDrawing(
      gateway,
      PROJECT_ID,
      { floorId: 'L2', file: FILE, uploadId: 'up-1' },
      onFailure,
    );

    expect(gateway.removeDrawing).toHaveBeenCalledWith({ projectId: PROJECT_ID, floorId: 'L2' });
    expect(gateway.cancelUpload).not.toHaveBeenCalled();
    expect(onFailure).not.toHaveBeenCalled();
  });

  it('tầng chưa có bản vẽ → gỡ (dừng lượt chạy còn dở của tệp)', async () => {
    const gateway = gatewayWith([]);

    await removeServerDrawing(
      gateway,
      PROJECT_ID,
      { floorId: 'L2', file: FILE, uploadId: 'up-1' },
      vi.fn(),
    );

    expect(gateway.removeDrawing).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['dấu băm khác', [{ contentSha256: 'a'.repeat(64) }]],
    ['bản vẽ cũ không có dấu băm', [{}]],
  ])('bản vẽ của tệp khác (%s) → giữ, chỉ huỷ đúng lượt tải của tệp', async (_label, drawings) => {
    const gateway = gatewayWith(drawings);

    await removeServerDrawing(
      gateway,
      PROJECT_ID,
      { floorId: 'L2', file: FILE, uploadId: 'up-1' },
      vi.fn(),
    );

    expect(gateway.removeDrawing).not.toHaveBeenCalled();
    expect(gateway.cancelUpload).toHaveBeenCalledWith({ projectId: PROJECT_ID, uploadId: 'up-1' });
  });

  it('bản vẽ của tệp khác và tệp chưa có lượt tải → không gọi gì', async () => {
    const gateway = gatewayWith([{ contentSha256: 'a'.repeat(64) }]);

    await removeServerDrawing(gateway, PROJECT_ID, { floorId: 'L2', file: FILE }, vi.fn());

    expect(gateway.removeDrawing).not.toHaveBeenCalled();
    expect(gateway.cancelUpload).not.toHaveBeenCalled();
  });

  it('đọc lại tầng hỏng → không gỡ mò, báo câu lỗi', async () => {
    const gateway = {
      ...gatewayWith([]),
      readFloors: vi.fn(async () => ({ ok: false as const, error: apiError('network') })),
    };
    const onFailure = vi.fn();

    await removeServerDrawing(gateway, PROJECT_ID, { floorId: 'L2', file: FILE }, onFailure);

    expect(gateway.removeDrawing).not.toHaveBeenCalled();
    expect(onFailure).toHaveBeenCalledWith('hỏng: network');
  });

  it('lệnh gỡ trả lỗi, hay ném (mạng) → báo câu lỗi, lời hứa không bị từ chối', async () => {
    const answered = {
      ...gatewayWith([]),
      removeDrawing: vi.fn(async () => ({ ok: false as const, error: apiError('server') })),
    };
    const thrown = {
      ...gatewayWith([]),
      removeDrawing: vi.fn(async (): Promise<ApiResult<void>> => {
        throw { kind: 'offline' };
      }),
    };
    const onFailure = vi.fn();

    await removeServerDrawing(answered, PROJECT_ID, { floorId: 'L2', file: FILE }, onFailure);
    await expect(
      removeServerDrawing(thrown, PROJECT_ID, { floorId: 'L2', file: FILE }, onFailure),
    ).resolves.toBeUndefined();

    expect(onFailure.mock.calls).toEqual([['hỏng: server'], ['hỏng: offline']]);
  });

  it('cổng không có lệnh gỡ (fake, story) → không đọc tầng, không làm gì', async () => {
    const gateway = { ...gatewayWith([]), removeDrawing: undefined };

    await removeServerDrawing(gateway, PROJECT_ID, { floorId: 'L2', file: FILE }, vi.fn());

    expect(gateway.readFloors).not.toHaveBeenCalled();
  });
});
