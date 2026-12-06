/**
 * Bản vẽ đã nằm trên máy chủ rời một tầng (BUG-59/60): "Xoá bản vẽ" của tệp đã tải xong, và tầng cũ khi
 * "Gán cho tầng khác". Trước đây hai lối này chỉ đổi màn — F5 thì bản vẽ vẫn ở tầng cũ.
 *
 * `DELETE .../floors/{f}/drawing` gỡ bản vẽ HIỆN TẠI của tầng, không nhận mã lượt tải. Nên trước khi gọi,
 * đọc lại tầng và chỉ gỡ khi bản vẽ hiện tại đúng là tệp của phiên — không thì bản vẽ của người khác (tải
 * sau), hay bản cũ còn đó vì tệp của phiên chưa xử lý xong/hỏng, bị gỡ nhầm.
 *
 * Gỡ cũng xoá mọi chỗ người đã sửa tay trên tầng, không hoàn tác được (NO-885). Nên chia hai bước:
 * {@link planServerRelease} xem trước số chỗ ấy để màn hỏi (A9) TRƯỚC khi đổi gì, rồi
 * {@link executeServerRelease} gửi `DELETE ?manualEditCount=N` với đúng số đã hỏi; máy chủ đếm được
 * nhiều hơn (vừa có người sửa) thì trả 409 với số mới — hỏi lại. Cả hai bước chạy TRƯỚC khi màn đổi.
 *
 * Thuần (không React): hook màn gọi, rồi tự đọc lại danh sách tầng.
 */

import type { ApiResult } from '@/api/client';
import { createAppHttpClient } from '@/api/appClient';
import { ENDPOINTS } from '@/api/endpoints';
import { decode } from '@/api/schemas/decode';
import {
  DrawingRemovalPreviewSchema,
  MANUAL_EDITS_UNCONFIRMED,
  ManualEditsUnconfirmedBodySchema,
} from '@/api/schemas/drawingRemoval';
import { hashBlobSha256Hex } from '@/lib/upload';

interface FloorRef {
  readonly projectId: string;
  readonly floorId: string;
}

/** DELETE gỡ bản vẽ, đi thẳng `createAppHttpClient` như `memberAccess.ts` (không nới `ApiClient` đã chạm trần độ dài). */
export async function sendRemoveDrawing(
  input: FloorRef & { readonly manualEditCount?: number },
): Promise<ApiResult<void>> {
  const result = await createAppHttpClient().delete<unknown>(
    ENDPOINTS.drawings.removeDrawing(input.projectId, input.floorId),
    input.manualEditCount === undefined
      ? {}
      : { query: { manualEditCount: input.manualEditCount } },
  );
  return result.ok ? { ok: true, data: undefined } : (result as ApiResult<void>);
}

/** NO-885 xem trước: số chỗ sửa tay sẽ mất nếu gỡ bản vẽ của tầng (`GET .../drawing/removal`). */
export async function readRemovalPreview(input: FloorRef): Promise<ApiResult<number>> {
  const path = `${ENDPOINTS.drawings.removeDrawing(input.projectId, input.floorId)}/removal`;
  const result = await createAppHttpClient().get<unknown>(path);
  if (!result.ok) return result;
  const preview = decode(DrawingRemovalPreviewSchema, result.data, 'drawings_read_removal');
  return preview.ok ? { ok: true, data: preview.data.manualEditCount } : preview;
}

/** 409 `MANUAL_EDITS_UNCONFIRMED` của lệnh gỡ → số chỗ sửa tay mới nhất; lỗi khác (hay thân sai hợp đồng) → `undefined`. */
export function unconfirmedEditCount(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  const { status, code, raw } = error as { status?: unknown; code?: unknown; raw?: unknown };
  if (status !== 409 || code !== MANUAL_EDITS_UNCONFIRMED) return undefined;
  const body = ManualEditsUnconfirmedBodySchema.safeParse(raw);
  return body.success ? body.data.count : undefined;
}

/** Tệp của phiên đã tải xong lên một tầng: máy chủ đang giữ nó làm bản vẽ của tầng đó. */
export function isOnServer(attachment: {
  readonly floorId: string | null;
  readonly status: string;
}): boolean {
  return attachment.floorId !== null && attachment.status === 'attached';
}

/** Tệp của phiên rời một tầng: tầng ấy, tệp gốc (để so dấu băm) và lượt tải của nó, nếu máy chủ đã cấp. */
export interface SessionUpload {
  readonly floorId: string;
  readonly file: Blob;
  readonly uploadId?: string | undefined;
}

// Kiểu cấu trúc, không nhập `FloorUploadGateway`: cổng đó nhập `sendRemoveDrawing` của file này (tránh vòng import).
interface ReleaseGateway {
  readonly readFloors: (input: { readonly projectId: string }) => Promise<
    ApiResult<
      readonly {
        readonly id: string;
        readonly drawings: readonly { readonly contentSha256?: string }[];
      }[]
    >
  >;
  readonly removeDrawing?: typeof sendRemoveDrawing | undefined;
  readonly readRemovalPreview?: typeof readRemovalPreview | undefined;
  readonly cancelUpload?:
    | ((input: {
        readonly projectId: string;
        readonly uploadId: string;
      }) => Promise<ApiResult<unknown>>)
    | undefined;
  readonly describeApiFailure: (error: unknown) => { readonly sentence: string };
}

/** Việc phải làm ở máy chủ khi tệp rời tầng. `failed`: chưa biết — màn vẫn đổi, câu lỗi báo sau. */
export type ReleasePlan =
  | { readonly kind: 'delete'; readonly manualEditCount: number }
  | { readonly kind: 'cancel'; readonly uploadId: string }
  | { readonly kind: 'none' }
  | { readonly kind: 'failed'; readonly sentence: string };

/**
 * Quyết định phần của `upload` ở tầng nó vừa rời:
 *
 * - Bản vẽ hiện tại của tầng cùng `contentSha256` với tệp → của phiên → `delete`, kèm số chỗ sửa tay
 *   sẽ mất. Xem trước hỏng thì coi là 0: lệnh gỡ vẫn an toàn, máy chủ trả 409 nếu thật ra có.
 * - Tầng chưa có bản vẽ → `delete`: chẳng có bản vẽ nào để gỡ nhầm; lệnh dừng lượt chạy của tệp đang xử
 *   dở và đánh dấu lượt tải đã gỡ, nên kết quả muộn hay "Xử lý lại" không đưa nó về tầng cũ.
 * - Bản vẽ khác (thiếu dấu băm cũng tính là khác) → giữ nguyên; chỉ huỷ lượt chạy của đúng `uploadId`
 *   để kết quả muộn của tệp không thay bản vẽ ấy.
 *
 * Cổng cũ không có `removeDrawing` (fake, story) thì `none`. Không ném: lỗi mạng cũng thành câu.
 */
export async function planServerRelease(
  gateway: ReleaseGateway,
  projectId: string,
  upload: SessionUpload,
): Promise<ReleasePlan> {
  if (gateway.removeDrawing === undefined) return { kind: 'none' };

  try {
    const floors = await gateway.readFloors({ projectId });
    if (!floors.ok)
      return { kind: 'failed', sentence: gateway.describeApiFailure(floors.error).sentence };

    const current = floors.data.find((floor) => floor.id === upload.floorId)?.drawings[0];
    const isSessionDrawing =
      current === undefined ||
      (current.contentSha256 !== undefined &&
        current.contentSha256 === (await hashBlobSha256Hex(upload.file)));

    if (isSessionDrawing) {
      const preview = await gateway.readRemovalPreview?.({ projectId, floorId: upload.floorId });
      return { kind: 'delete', manualEditCount: preview?.ok === true ? preview.data : 0 };
    }
    return upload.uploadId === undefined
      ? { kind: 'none' }
      : { kind: 'cancel', uploadId: upload.uploadId };
  } catch (error) {
    return { kind: 'failed', sentence: gateway.describeApiFailure(error).sentence };
  }
}

/** Nơi gọi trả lời: câu lỗi, câu hỏi lại khi máy chủ đếm được nhiều chỗ sửa tay hơn, và lúc người dùng thôi. */
export interface ReleaseCallbacks {
  readonly onFailure: (sentence: string) => void;
  /** Hỏi lại với số mới của 409; `true` = đồng ý bỏ chừng ấy chỗ. */
  readonly confirmLoss: (count: number) => Promise<boolean>;
  /** Người dùng thôi ở lần hỏi lại: bản vẽ (và các chỗ sửa tay) còn nguyên trên máy chủ. */
  readonly onKept: () => void;
}

/** Hỏi lại tối đa chừng này lần: người khác cứ sửa liên tục thì dừng, báo lỗi, thay vì hỏi mãi. */
const MAX_CONFIRM_ROUNDS = 3;

/**
 * Thực hiện `plan` ở tầng `floorId`. Không ném. `false` đúng một trường hợp: người dùng thôi ở lần hỏi lại
 * (409) — máy chủ không đổi gì, nên màn cũng không được đổi. Lỗi vẫn là `true`: màn đổi, câu lỗi báo.
 */
export async function executeServerRelease(
  gateway: ReleaseGateway,
  projectId: string,
  floorId: string,
  plan: ReleasePlan,
  callbacks: ReleaseCallbacks,
): Promise<boolean> {
  try {
    if (plan.kind === 'failed') callbacks.onFailure(plan.sentence);
    if (plan.kind === 'cancel') {
      const cancelled = await gateway.cancelUpload?.({ projectId, uploadId: plan.uploadId });
      if (cancelled !== undefined && !cancelled.ok)
        callbacks.onFailure(gateway.describeApiFailure(cancelled.error).sentence);
    }
    if (plan.kind !== 'delete') return true;

    let manualEditCount = plan.manualEditCount;
    for (let round = 0; ; round += 1) {
      const result = await gateway.removeDrawing?.({ projectId, floorId, manualEditCount });
      if (result === undefined || result.ok) return true;
      const newer = unconfirmedEditCount(result.error);
      if (newer === undefined || round >= MAX_CONFIRM_ROUNDS) {
        callbacks.onFailure(gateway.describeApiFailure(result.error).sentence);
        return true;
      }
      if (!(await callbacks.confirmLoss(newer))) {
        callbacks.onKept();
        return false;
      }
      manualEditCount = newer;
    }
  } catch (error) {
    callbacks.onFailure(gateway.describeApiFailure(error).sentence);
    return true;
  }
}
