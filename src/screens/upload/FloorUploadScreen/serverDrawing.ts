/**
 * Bản vẽ đã nằm trên máy chủ rời một tầng (BUG-59/60): "Xoá bản vẽ" của tệp đã tải xong, và tầng cũ khi
 * "Gán cho tầng khác". Trước đây hai lối này chỉ đổi màn — F5 thì bản vẽ vẫn ở tầng cũ.
 *
 * Thuần (không React): hook màn gọi, rồi tự đọc lại danh sách tầng.
 */

import type { ApiResult } from '@/api/client';
import { createAppHttpClient } from '@/api/appClient';
import { ENDPOINTS } from '@/api/endpoints';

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

/**
 * Gỡ bản vẽ của `floorId` ở máy chủ; hỏng thì đưa câu lỗi tiếng Việt cho `onFailure`.
 * Cổng cũ không có `removeDrawing` (fake, story) thì không làm gì.
 */
export async function removeServerDrawing(
  // Kiểu cấu trúc, không nhập `FloorUploadGateway`: cổng đó nhập `sendRemoveDrawing` của file này (tránh vòng import).
  gateway: {
    readonly removeDrawing?: typeof sendRemoveDrawing | undefined;
    readonly describeApiFailure: (error: unknown) => { readonly sentence: string };
  },
  projectId: string,
  floorId: string,
  onFailure: (sentence: string) => void,
): Promise<void> {
  const result = await gateway.removeDrawing?.({ projectId, floorId });
  if (result !== undefined && !result.ok)
    onFailure(gateway.describeApiFailure(result.error).sentence);
}
