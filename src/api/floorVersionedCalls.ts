/**
 * BUG-36: hai lượt gọi tầng biết phiên bản. Tách khỏi `client.ts` (trần độ dài file); `client.ts` vẫn giải mã.
 *
 * - GET danh sách tầng đọc header `X-Floor-Versions` và đưa cho nơi gọi (`onVersions`) — chỉ màn Quản lý tầng
 *   xin, xem `lib/versioning/floorVersions.ts` vì sao lượt đọc khác không được ghi số.
 * - PATCH tầng gửi `If-Match` khi tab đã biết số, và ghi số mới từ `ETag` của 200. Không biết số thì không
 *   gửi: máy chủ giữ kiểu ghi sau thắng như cũ.
 */
import type { HttpClient, HttpError, HttpRequestOptions, Result, TextWithHeaders } from '@/lib/http';
import {
  floorVersionOf,
  ifMatchHeaderOf,
  parseEtagVersion,
  parseFloorVersionsHeader,
  rememberFloorVersion,
} from '@/lib/versioning/floorVersions';

export { forgetFloorVersions } from '@/lib/versioning/floorVersions';

const FLOOR_VERSIONS_HEADER = 'X-Floor-Versions';

/** Thân không phải JSON → `null`; bộ giải mã của `client.ts` báo lỗi. */
const parseJsonOrNull = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

/**
 * Transport thật trả `{ headers, text }`; transport giả trong test trả thẳng thân đã đọc.
 * shortcut: nhận cả hai dạng thay vì sửa mọi transport giả; bỏ nhánh sau khi chúng trả `TextWithHeaders`.
 */
const splitResponse = (data: unknown): { readonly headers: Headers | null; readonly body: unknown } =>
  typeof data === 'object' && data !== null && (data as TextWithHeaders).headers instanceof Headers
    ? { headers: (data as TextWithHeaders).headers, body: parseJsonOrNull((data as TextWithHeaders).text) }
    : { headers: null, body: data };

export async function getFloorsWithVersions(
  http: HttpClient,
  path: string,
  signal: AbortSignal | undefined,
  onVersions: (versions: ReadonlyMap<string, number>) => void,
): Promise<Result<unknown, HttpError>> {
  const raw = await http.get<unknown>(path, { responseType: 'textWithHeaders', ...(signal === undefined ? {} : { signal }) });

  if (!raw.ok) return raw;
  const { headers, body } = splitResponse(raw.data);
  onVersions(parseFloorVersionsHeader(headers?.get(FLOOR_VERSIONS_HEADER) ?? null));
  return { ok: true, data: body };
}

export async function patchFloorVersioned<TBody>(
  http: HttpClient,
  target: { readonly projectId: string; readonly floorId: string; readonly path: string },
  body: TBody,
  options: Omit<HttpRequestOptions<TBody>, 'body' | 'headers' | 'responseType'>,
): Promise<Result<unknown, HttpError>> {
  const version = floorVersionOf(target.projectId, target.floorId);
  const raw = await http.patch<unknown, TBody>(target.path, {
    ...options,
    body,
    responseType: 'textWithHeaders',
    ...(version === undefined ? {} : { headers: { 'If-Match': ifMatchHeaderOf(version) } }),
  });

  if (!raw.ok) return raw;
  const { headers, body: data } = splitResponse(raw.data);
  const next = parseEtagVersion(headers?.get('ETag') ?? null);
  if (next !== undefined) rememberFloorVersion(target.projectId, target.floorId, next);
  return { ok: true, data };
}
