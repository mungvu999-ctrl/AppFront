import { createAppHttpClient } from '@/api/appClient';
import { ENDPOINTS } from '@/api/endpoints';
import type { HttpClient, HttpError, Result } from '@/lib/http';
import { encodeChunkBase64 } from '@/lib/upload/chunk';

/** Tạo ảnh lâu hơn mọi lời gọi khác; trần này dài hơn lượt gọi Google của máy chủ. */
const RENDER_TIMEOUT_MS = 180_000;

export interface RenderScenePhotoInput {
  readonly projectId: string;
  /** JPEG hoặc PNG, tối đa 6 MB, cạnh dài tối đa 4096 px. */
  readonly image: Blob;
  /** 1–1000 ký tự. */
  readonly prompt: string;
  readonly signal: AbortSignal;
}

/**
 * GEMINI-01 — `POST /projects/{projectId}/scene-photo`: ảnh chụp góc nhìn 3D + câu mô tả → byte ảnh AI tạo.
 * Đứng riêng, không vào `ApiClient`, như `drawingSetClient.ts`: chỉ trang 3D gọi. Không có bản mock: N47 mock không
 * báo `photoEnabled` nên nút gọi hàm này không hiện.
 */
export const renderScenePhoto = async (
  { projectId, image, prompt, signal }: RenderScenePhotoInput,
  http: HttpClient = createAppHttpClient(),
): Promise<Result<Blob, HttpError>> =>
  http.post<Blob, { image: string; prompt: string }>(ENDPOINTS.scenePhoto(projectId), {
    body: { image: await encodeChunkBase64(image), prompt },
    // Hết lượt trong ngày: báo ngay, không thử lại.
    failFastOnRateLimit: true,
    responseType: 'blob',
    signal,
    timeoutMs: RENDER_TIMEOUT_MS,
  });
