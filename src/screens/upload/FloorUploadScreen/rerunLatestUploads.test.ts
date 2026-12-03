/** @vitest-environment node */
import { describe, expect, it, vi } from 'vitest';

import type { ApiClient } from '@/api/client';
import type { HttpError } from '@/lib/http';
import { createFloorUploadGateway } from './floorUploadGateway';

const conflict = (code: string): HttpError => ({
  kind: 'http',
  status: 409,
  code,
  raw: { code },
  requestId: 'r',
  retryable: false,
});

function gatewayWith(rerunCodes: readonly (string | null)[]) {
  const rerun = vi.fn(async ({ uploadId }: { uploadId: string }) => {
    const code = rerunCodes[Number(uploadId.slice(1))] ?? null;
    return code === null
      ? { ok: true as const, data: {} }
      : { ok: false as const, error: conflict(code) };
  });
  const latestUploads = async () => ({
    ok: true as const,
    data: rerunCodes.map((_, index) => ({
      floorId: `L${index}`,
      floorName: `Tầng ${index}`,
      uploadId: `u${index}`,
    })),
  });
  const client = { drawings: { latestUploads, rerun } } as unknown as ApiClient;

  return { gateway: createFloorUploadGateway(client, { locks: null }), rerun };
}

describe('rerunLatestUploads (QA-06)', () => {
  it('chạy lại lượt tải mới nhất của mọi tầng; tầng đang chạy coi như đã chạy lại', async () => {
    const { gateway, rerun } = gatewayWith([null, 'PIPELINE_RUNNING', null]);

    expect(await gateway.rerunLatestUploads?.({ projectId: 'p' })).toEqual({
      ok: true,
      data: undefined,
    });
    expect(rerun.mock.calls.map(([input]) => input.uploadId)).toEqual(['u0', 'u1', 'u2']);
  });

  it('dừng ở lỗi đầu tiên không phải "đang chạy" và trả lỗi ấy', async () => {
    const { gateway, rerun } = gatewayWith(['UPLOAD_SOURCE_GONE', null]);

    expect(await gateway.rerunLatestUploads?.({ projectId: 'p' })).toEqual({
      ok: false,
      error: conflict('UPLOAD_SOURCE_GONE'),
    });
    expect(rerun).toHaveBeenCalledTimes(1);
  });
});
