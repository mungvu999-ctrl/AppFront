/** @vitest-environment node */
import { describe, expect, it, vi } from 'vitest';

import type { ApiError, ApiResult } from '@/api/client';
import {
  DrawingRemovalPreviewSchema as Preview,
  ManualEditsUnconfirmedBodySchema as Unconfirmed,
} from '@/api/schemas/drawingRemoval';
import { hashBlobSha256Hex } from '@/lib/upload';

import { executeServerRelease, planServerRelease, unconfirmedEditCount } from './serverDrawing';
import type { ReleaseCallbacks, ReleasePlan, SessionUpload } from './serverDrawing';

const PROJECT_ID = 'project-1';
const FILE = new Blob(['mat-bang-tang-2']);
const UPLOAD: SessionUpload = { floorId: 'L2', file: FILE, uploadId: 'up-1' };
const OK = { ok: true as const, data: undefined };
/** Lỗi dây rút gọn: bài chỉ cần `kind` để câu lỗi nói lỗi nào. */
const apiError = (kind: string): ApiError => ({ kind }) as unknown as ApiError;
/** Đối số của lệnh gỡ ở `L2` với số chỗ sửa tay đã đồng ý bỏ. */
const removal = (manualEditCount: number) => ({
  projectId: PROJECT_ID,
  floorId: 'L2',
  manualEditCount,
});
const deletePlan = (manualEditCount: number): ReleasePlan => ({ kind: 'delete', manualEditCount });
/** 409 của NO-885 như `createHttpClient` trả: `status`, `code`, thân gốc ở `raw`. */
const unconfirmed = (count: number, extra: object = {}): ApiResult<void> => ({
  ok: false,
  error: {
    kind: 'http',
    status: 409,
    code: 'MANUAL_EDITS_UNCONFIRMED',
    requestId: 'req-1',
    retryable: false,
    raw: { code: 'MANUAL_EDITS_UNCONFIRMED', requestId: 'req-1', count, ...extra },
  },
});

/** Cổng có tầng `L2` mang `drawings`; xem trước trả `edits`; mọi lệnh ghi là spy trả `OK`. */
function gatewayWith(drawings: readonly { readonly contentSha256?: string }[], edits = 0) {
  return {
    readFloors: vi.fn(async () => ({ ok: true as const, data: [{ id: 'L2', drawings }] })),
    readRemovalPreview: vi.fn(async (): Promise<ApiResult<number>> => ({ ok: true, data: edits })),
    removeDrawing: vi.fn<(input: object) => Promise<ApiResult<void>>>(async () => OK),
    cancelUpload: vi.fn(async (): Promise<ApiResult<unknown>> => OK),
    describeApiFailure: (error: unknown) => ({
      sentence: `hỏng: ${String((error as { kind?: string }).kind ?? error)}`,
    }),
  };
}

/** Lời đáp của người dùng cho từng lần hỏi lại, theo thứ tự; hết thì "thôi". */
function callbacks(answers: readonly boolean[] = []) {
  const queue = [...answers];
  return {
    onFailure: vi.fn(),
    confirmLoss: vi.fn(async () => queue.shift() ?? false),
    onKept: vi.fn(),
  } satisfies ReleaseCallbacks;
}

/** Xem trước rồi thực hiện ngay, như màn làm khi không phải hỏi. */
async function release(gateway: Parameters<typeof planServerRelease>[0], upload = UPLOAD) {
  const answers = callbacks();
  const plan = await planServerRelease(gateway, PROJECT_ID, upload);
  await executeServerRelease(gateway, PROJECT_ID, upload.floorId, plan, answers);
  return { plan, answers };
}

describe('planServerRelease + executeServerRelease — chỉ gỡ bản vẽ của chính tệp', () => {
  it('bản vẽ hiện tại cùng dấu băm với tệp → gỡ, gửi đúng số sửa tay đã xem trước (0)', async () => {
    const gateway = gatewayWith([{ contentSha256: await hashBlobSha256Hex(FILE) }]);

    const { plan, answers } = await release(gateway);

    expect(plan).toEqual(deletePlan(0));
    expect(gateway.readRemovalPreview).toHaveBeenCalledWith({
      projectId: PROJECT_ID,
      floorId: 'L2',
    });
    expect(gateway.removeDrawing).toHaveBeenCalledWith(removal(0));
    expect(gateway.cancelUpload).not.toHaveBeenCalled();
    expect(answers.onFailure).not.toHaveBeenCalled();
  });

  it('tầng chưa có bản vẽ → gỡ (dừng lượt chạy còn dở của tệp)', async () => {
    const gateway = gatewayWith([]);

    await release(gateway);

    expect(gateway.removeDrawing).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['dấu băm khác', [{ contentSha256: 'a'.repeat(64) }]],
    ['bản vẽ cũ không có dấu băm', [{}]],
  ])('bản vẽ của tệp khác (%s) → giữ, chỉ huỷ đúng lượt tải của tệp', async (_label, drawings) => {
    const gateway = gatewayWith(drawings, 4);

    expect((await release(gateway)).plan).toEqual({ kind: 'cancel', uploadId: 'up-1' });
    // Không gỡ thì không mất sửa tay: không xem trước, không hỏi.
    expect(gateway.readRemovalPreview).not.toHaveBeenCalled();
    expect(gateway.removeDrawing).not.toHaveBeenCalled();
    expect(gateway.cancelUpload).toHaveBeenCalledWith({ projectId: PROJECT_ID, uploadId: 'up-1' });
  });

  it('bản vẽ của tệp khác và tệp chưa có lượt tải → không gọi gì', async () => {
    const gateway = gatewayWith([{ contentSha256: 'a'.repeat(64) }]);

    await release(gateway, { floorId: 'L2', file: FILE });

    expect(gateway.removeDrawing).not.toHaveBeenCalled();
    expect(gateway.cancelUpload).not.toHaveBeenCalled();
  });

  it('đọc lại tầng hỏng → không gỡ mò, báo câu lỗi', async () => {
    const gateway = {
      ...gatewayWith([]),
      readFloors: vi.fn(async () => ({ ok: false as const, error: apiError('network') })),
    };

    const { answers } = await release(gateway);

    expect(gateway.removeDrawing).not.toHaveBeenCalled();
    expect(answers.onFailure).toHaveBeenCalledWith('hỏng: network');
  });

  it('lệnh gỡ trả lỗi, hay ném (mạng) → báo câu lỗi, lời hứa không bị từ chối', async () => {
    const gateway = gatewayWith([]);
    gateway.removeDrawing
      .mockResolvedValueOnce({ ok: false, error: apiError('server') })
      .mockRejectedValueOnce({ kind: 'offline' });
    const answers = callbacks();

    await executeServerRelease(gateway, PROJECT_ID, 'L2', deletePlan(0), answers);
    await expect(
      executeServerRelease(gateway, PROJECT_ID, 'L2', deletePlan(0), answers),
    ).resolves.toBe(true);

    expect(answers.onFailure.mock.calls).toEqual([['hỏng: server'], ['hỏng: offline']]);
  });

  it('cổng không có lệnh gỡ (fake, story) → không đọc tầng, không làm gì', async () => {
    const gateway = { ...gatewayWith([]), removeDrawing: undefined };

    expect(await planServerRelease(gateway, PROJECT_ID, UPLOAD)).toEqual({ kind: 'none' });
    expect(gateway.readFloors).not.toHaveBeenCalled();
  });
});

describe('NO-888 — chỗ sửa tay sẽ mất', () => {
  it('xem trước có sửa tay → kế hoạch mang đúng số ấy, gỡ gửi `manualEditCount` ấy', async () => {
    const gateway = gatewayWith([], 3);

    expect((await release(gateway)).plan).toEqual(deletePlan(3));
    expect(gateway.removeDrawing).toHaveBeenCalledWith(removal(3));
  });

  it('xem trước hỏng → coi là 0: máy chủ vẫn chặn bằng 409 nếu thật ra có', async () => {
    const gateway = gatewayWith([]);
    gateway.readRemovalPreview.mockResolvedValue({ ok: false, error: apiError('network') });

    expect(await planServerRelease(gateway, PROJECT_ID, UPLOAD)).toEqual(deletePlan(0));
  });

  it('409 → hỏi lại với `count` mới; đồng ý → gửi lại với số ấy', async () => {
    const gateway = gatewayWith([]);
    gateway.removeDrawing.mockResolvedValueOnce(unconfirmed(5));
    const answers = callbacks([true]);

    await executeServerRelease(gateway, PROJECT_ID, 'L2', deletePlan(3), answers);

    expect(answers.confirmLoss).toHaveBeenCalledWith(5);
    expect(gateway.removeDrawing.mock.calls).toEqual([[removal(3)], [removal(5)]]);
    expect(answers.onFailure).not.toHaveBeenCalled();
    expect(answers.onKept).not.toHaveBeenCalled();
  });

  it('409 rồi người dùng thôi → không gửi lại, báo bản vẽ còn nguyên', async () => {
    const gateway = gatewayWith([]);
    gateway.removeDrawing.mockResolvedValueOnce(unconfirmed(5));
    const answers = callbacks([false]);

    // `false`: máy chủ không đổi gì, nên màn cũng không được đổi.
    expect(await executeServerRelease(gateway, PROJECT_ID, 'L2', deletePlan(0), answers)).toBe(
      false,
    );

    expect(gateway.removeDrawing).toHaveBeenCalledTimes(1);
    expect(answers.onKept).toHaveBeenCalledTimes(1);
    expect(answers.onFailure).not.toHaveBeenCalled();
  });

  it('409 liên tục → hỏi tối đa ba lần rồi báo lỗi, không hỏi mãi', async () => {
    const gateway = gatewayWith([]);
    gateway.removeDrawing.mockResolvedValue(unconfirmed(9));
    const answers = callbacks([true, true, true, true]);

    await executeServerRelease(gateway, PROJECT_ID, 'L2', deletePlan(0), answers);

    expect(answers.confirmLoss).toHaveBeenCalledTimes(3);
    expect(gateway.removeDrawing).toHaveBeenCalledTimes(4);
    expect(answers.onFailure).toHaveBeenCalledTimes(1);
  });

  it('409 sai hợp đồng (trường lạ) hay mã khác → lỗi thường, không hỏi', async () => {
    const gateway = gatewayWith([]);
    gateway.removeDrawing.mockResolvedValueOnce(unconfirmed(5, { extra: true }));
    const answers = callbacks([true]);

    await executeServerRelease(gateway, PROJECT_ID, 'L2', deletePlan(0), answers);

    expect(answers.confirmLoss).not.toHaveBeenCalled();
    expect(answers.onFailure).toHaveBeenCalledWith('hỏng: http');
    expect(
      unconfirmedEditCount({ status: 409, code: 'VERSION_CONFLICT', raw: {} }),
    ).toBeUndefined();
    expect(unconfirmedEditCount(null)).toBeUndefined();
  });

  it('schema strict: xem trước là số nguyên ≥ 0; 409 đúng mã, có requestId và count', () => {
    const body = { code: 'MANUAL_EDITS_UNCONFIRMED', requestId: 'req-1', count: 5 };
    expect(Preview.parse({ manualEditCount: 3 })).toEqual({ manualEditCount: 3 });
    expect(Unconfirmed.parse(body)).toEqual(body);
    for (const bad of [
      { manualEditCount: -1 },
      { manualEditCount: 1.5 },
      { manualEditCount: 1, x: 1 },
    ]) {
      expect(Preview.safeParse(bad).success).toBe(false);
    }
    for (const bad of [
      { ...body, code: 'VERSION_CONFLICT' },
      { code: body.code, count: 5 },
    ]) {
      expect(Unconfirmed.safeParse(bad).success).toBe(false);
    }
  });
});
