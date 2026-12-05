/**
 * Bản vẽ đã nằm trên máy chủ rời một tầng (BUG-59/60): "Xoá bản vẽ" của tệp đã tải xong, và tầng cũ khi
 * "Gán cho tầng khác". Trước đây hai lối này chỉ đổi màn — F5 thì bản vẽ vẫn ở tầng cũ.
 *
 * `DELETE .../floors/{f}/drawing` gỡ bản vẽ HIỆN TẠI của tầng, không nhận mã lượt tải. Nên trước khi gọi,
 * đọc lại tầng và chỉ gỡ khi bản vẽ hiện tại đúng là tệp của phiên — không thì bản vẽ của người khác (tải
 * sau), hay bản cũ còn đó vì tệp của phiên chưa xử lý xong/hỏng, bị gỡ nhầm.
 *
 * Thuần (không React): hook màn gọi, rồi tự đọc lại danh sách tầng.
 */

import type { ApiResult } from '@/api/client';
import { createAppHttpClient } from '@/api/appClient';
import { ENDPOINTS } from '@/api/endpoints';
import { hashBlobSha256Hex } from '@/lib/upload';

/** DELETE gỡ bản vẽ, đi thẳng `createAppHttpClient` như `memberAccess.ts` (không nới `ApiClient` đã chạm trần độ dài). */
export async function sendRemoveDrawing(input: {
  readonly projectId: string;
  readonly floorId: string;
}): Promise<ApiResult<void>> {
  const result = await createAppHttpClient().delete<unknown>(
    ENDPOINTS.drawings.removeDrawing(input.projectId, input.floorId),
  );
  return result.ok ? { ok: true, data: undefined } : (result as ApiResult<void>);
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
  readonly readFloors: (input: {
    readonly projectId: string;
  }) => Promise<
    ApiResult<
      readonly {
        readonly id: string;
        readonly drawings: readonly { readonly contentSha256?: string }[];
      }[]
    >
  >;
  readonly removeDrawing?: typeof sendRemoveDrawing | undefined;
  readonly cancelUpload?:
    | ((input: {
        readonly projectId: string;
        readonly uploadId: string;
      }) => Promise<ApiResult<unknown>>)
    | undefined;
  readonly describeApiFailure: (error: unknown) => { readonly sentence: string };
}

/**
 * Gỡ khỏi máy chủ phần của `upload` ở tầng nó vừa rời; hỏng thì đưa câu lỗi tiếng Việt cho `onFailure`.
 *
 * - Bản vẽ hiện tại của tầng cùng `contentSha256` với tệp → của phiên → `DELETE`.
 * - Tầng chưa có bản vẽ → `DELETE`: chẳng có bản vẽ nào để gỡ nhầm; lệnh dừng lượt chạy của tệp đang xử
 *   dở và đánh dấu lượt tải đã gỡ, nên kết quả muộn hay "Xử lý lại" không đưa nó về tầng cũ.
 * - Bản vẽ khác (thiếu dấu băm cũng tính là khác) → giữ nguyên; chỉ huỷ lượt chạy của đúng `uploadId`
 *   để kết quả muộn của tệp không thay bản vẽ ấy.
 *
 * Cổng cũ không có `removeDrawing` (fake, story) thì không làm gì. Không ném: lỗi mạng cũng thành câu.
 */
export async function removeServerDrawing(
  gateway: ReleaseGateway,
  projectId: string,
  upload: SessionUpload,
  onFailure: (sentence: string) => void,
): Promise<void> {
  const remove = gateway.removeDrawing;
  if (remove === undefined) return;

  try {
    const floors = await gateway.readFloors({ projectId });
    if (!floors.ok) {
      onFailure(gateway.describeApiFailure(floors.error).sentence);
      return;
    }

    const current = floors.data.find((floor) => floor.id === upload.floorId)?.drawings[0];
    const isSessionDrawing =
      current === undefined ||
      (current.contentSha256 !== undefined &&
        current.contentSha256 === (await hashBlobSha256Hex(upload.file)));
    const result = isSessionDrawing
      ? await remove({ projectId, floorId: upload.floorId })
      : upload.uploadId === undefined
        ? undefined
        : await gateway.cancelUpload?.({ projectId, uploadId: upload.uploadId });

    if (result !== undefined && !result.ok)
      onFailure(gateway.describeApiFailure(result.error).sentence);
  } catch (error) {
    onFailure(gateway.describeApiFailure(error).sentence);
  }
}
