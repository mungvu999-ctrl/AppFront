/**
 * BUG-36: phiên bản đã biết của từng tầng, trong MỘT tab. Hai tab là hai bản đồ riêng — đúng điều cần để
 * máy chủ bắt được tab cũ ghi đè tab mới (`If-Match` → 409 `VERSION_CONFLICT`).
 *
 * Chỉ hai nguồn được ghi: lượt đọc danh sách của màn Quản lý tầng (header `X-Floor-Versions`, khi màn
 * thật sự dựng lại từ lượt đọc ấy) và `ETag` của mỗi PATCH thành công trong tab này. Lượt đọc nền của màn
 * khác KHÔNG ghi: nó làm mới số mà màn đang giữ dữ liệu cũ, và tab cũ lại ghi đè được.
 * Thuần (không React) — `src/api` đọc/ghi ở đây.
 */

const versions = new Map<string, number>();
const keyOf = (projectId: string, floorId: string): string => `${projectId}/${floorId}`;

export const floorVersionOf = (projectId: string, floorId: string): number | undefined => versions.get(keyOf(projectId, floorId));

export function rememberFloorVersion(projectId: string, floorId: string, version: number): void {
  versions.set(keyOf(projectId, floorId), version);
}

/** Thay toàn bộ số của một dự án bằng bản vừa đọc. */
export function rememberProjectFloorVersions(projectId: string, read: ReadonlyMap<string, number>): void {
  for (const key of [...versions.keys()]) if (key.startsWith(`${projectId}/`)) versions.delete(key);
  for (const [floorId, version] of read) rememberFloorVersion(projectId, floorId, version);
}

/** Quên số của các tầng (theo mã, mọi dự án): sau sắp xếp, tạo, xoá — máy chủ đã đổi số mà không gửi số mới. */
export function forgetFloorVersions(floorIds: readonly string[]): void {
  for (const key of [...versions.keys()]) if (floorIds.some((floorId) => key.endsWith(`/${floorId}`))) versions.delete(key);
}

/** `"L-1=3, L-2=7"` → {L-1: 3, L-2: 7}. Mục hỏng bị bỏ. */
export function parseFloorVersionsHeader(header: string | null): ReadonlyMap<string, number> {
  const read = new Map<string, number>();

  for (const part of (header ?? '').split(',')) {
    const [floorId, value] = part.split('=').map((piece) => piece.trim());
    const version = Number(value);
    if (floorId !== undefined && floorId !== '' && Number.isInteger(version) && version >= 0) read.set(floorId, version);
  }
  return read;
}

/** `"3"` hoặc `W/"3"` → 3; vắng hay hỏng → `undefined`. */
export function parseEtagVersion(etag: string | null): number | undefined {
  const match = /^(?:W\/)?"(\d+)"$/.exec(etag?.trim() ?? '');
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

export const ifMatchHeaderOf = (version: number): string => `"${String(version)}"`;
