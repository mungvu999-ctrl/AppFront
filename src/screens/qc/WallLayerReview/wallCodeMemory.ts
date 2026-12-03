/*
 * U07: nhãn `#W-xxx` đã hiện của một tầng, giữ qua lần tải lại (localStorage, theo dự án + tầng).
 * Nguồn chính là `displayCodesOf` đọc từ mã (giống nhau trên mọi máy, thêm tường không đánh lại
 * số); bộ nhớ này chỉ đỡ trường hợp XOÁ tường, khi thứ tự làm các tường sau lùi một số.
 * ponytail: chỉ trên trình duyệt này — máy khác vẫn lùi số sau khi xoá. Đường nâng cấp: máy chủ cấp mã hiển thị.
 */
const wallCodeMemoryKey = (projectId: string, levelId: string): string => `wall-codes:${projectId}:${levelId}`;

export function readWallCodeMemory(projectId: string, levelId: string | null): ReadonlyMap<string, string> {
  if (levelId === null) {
    return new Map();
  }

  try {
    const raw = localStorage.getItem(wallCodeMemoryKey(projectId, levelId));
    const parsed: unknown = raw === null ? null : JSON.parse(raw);

    return Array.isArray(parsed)
      ? new Map(parsed.filter((pair): pair is [string, string] => Array.isArray(pair) && typeof pair[0] === 'string' && typeof pair[1] === 'string'))
      : new Map();
  } catch {
    return new Map();
  }
}

export function writeWallCodeMemory(projectId: string, levelId: string | null, codes: ReadonlyMap<string, string>): void {
  if (levelId === null || codes.size === 0) {
    return;
  }

  try {
    localStorage.setItem(wallCodeMemoryKey(projectId, levelId), JSON.stringify([...codes]));
  } catch {
    /* Hết chỗ hoặc bị chặn: nhãn chỉ ổn định trong phiên, như trước. */
  }
}
