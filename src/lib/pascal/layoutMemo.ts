/**
 * L7-07 — nhớ kết quả `searchPlacement` (thang dời chỗ T1–T3 của bộ chọn `roomSetOf`) qua các lượt dựng cảnh.
 *
 * Đo 24/11 (cảnh vừa 21 tường/57 món, bản dựng không nén tên): Ctrl+Z tốn ~330 ms ở `finishRoomSet`, trong đó
 * `searchPlacement` chiếm ~280 ms — các lần dò chỗ y hệt lượt dựng trước (Ctrl+Z trả đúng đồ thị đã dựng một lần; lượt thả
 * dò lại cả phòng không bị chạm). `layoutSearch.ts` là lõi THUẦN, tất định (chỉ đọc đối số + hằng; ô nhớ `INSIDE` cũng theo
 * đối số), nên kết quả là hàm của đúng các đối số: nhớ theo chữ ký đầy đủ của chúng là CHÍNH XÁC, không xấp xỉ.
 *
 * Chữ ký mã hoá trọn đối số (mọi trường, kể cả `undefined`; số giữ `-0`), phòng mã hoá một lần mỗi đối tượng (`layoutRoomOf`
 * tạo mới mỗi lượt dựng, không ai sửa). Kết quả trả lại là CÙNG đối tượng của lần dò đầu — kiểu chỉ đọc, bên gọi không sửa.
 *
 * Lùi: `?disable=layoutMemo` — dò lại mọi lần (bản trước). Test cổng `__tests__/layoutMemo.test.ts` đối chiếu hai đường.
 */
import { searchPlacement, type Block, type Candidate, type LayoutRoom, type Piece, type SearchOptions, type SearchResult } from './layoutSearch';

/** Cờ `?disable=` tắt ô nhớ. */
export const LAYOUT_MEMO_FLAG = 'layoutMemo';

const offOf = (search: string): boolean => (new URLSearchParams(search).get('disable') ?? '').split(',').includes(LAYOUT_MEMO_FLAG);
/** Đọc MỘT lần lúc nạp trang (như các cờ `?disable=` khác); test đổi bằng `setLayoutMemoEnabled`. */
let enabled = typeof location === 'undefined' ? true : !offOf(location.search);

/** Test: bật/tắt ô nhớ để đối chiếu với đường dò lại mọi lần. */
export const setLayoutMemoEnabled = (on: boolean): void => {
  enabled = on;
};

/** Mã hoá giá trị dữ liệu thuần thành chuỗi đơn nghĩa (khác `JSON.stringify`: giữ `undefined`, `-0`, `NaN`, `Infinity`). */
const enc = (v: unknown): string => {
  if (typeof v === 'number') return Object.is(v, -0) ? '-0' : String(v);
  if (typeof v === 'string') return JSON.stringify(v);
  if (typeof v === 'boolean') return v ? 't' : 'f';
  if (v === undefined) return 'u';
  if (v === null) return 'n';
  if (Array.isArray(v)) return `[${v.map(enc).join(',')}]`;
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .map((k) => `${JSON.stringify(k)}:${enc(o[k])}`)
      .join(',')}}`;
  }
  // Hàm / symbol / bigint: không mã hoá được đơn nghĩa → bên gọi dò thẳng, không nhớ.
  throw new TypeError(`layoutMemo: kiểu ${typeof v} không nhớ được`);
};

const roomKeys = new WeakMap<LayoutRoom, string>();
const roomKeyOf = (room: LayoutRoom): string => {
  const hit = roomKeys.get(room);
  if (hit !== undefined) return hit;
  const key = enc(room);
  roomKeys.set(room, key);
  return key;
};

/** Chữ ký đầy đủ đầu vào của một lần dò; hai lần dò cùng chữ ký cho cùng kết quả. */
export const layoutSearchKeyOf = (
  room: LayoutRoom,
  piece: Piece,
  candidates: readonly Candidate[],
  placed: readonly Block[],
  opts: SearchOptions = {},
): string => `${roomKeyOf(room)}\n${enc(piece)}\n${enc(candidates)}\n${enc(placed)}\n${enc(opts)}`;

/**
 * Ô nhớ dùng chung mọi lượt; bỏ mục cũ nhất khi đầy. Cảnh vừa đo ~100–200 lần dò mỗi lượt dựng; một lượt thả/Ctrl+Z dựng
 * 2–3 lần (lượt sửa, chip, đích hoàn tác) → 2 048 mục giữ đủ lượt dựng trước đó để Ctrl+Z/Ctrl+Shift+Z trúng hết.
 */
const MEMO_MAX = 2048;
const memo = new Map<string, SearchResult>();
/** Đếm trúng/trượt (test): trượt = lần dò thật sự chạy. */
export const layoutMemoStats = { hits: 0, misses: 0 };

/** `searchPlacement` có nhớ theo chữ ký đầu vào (cùng hợp đồng, cùng kết quả). */
export const memoSearchPlacement = (
  room: LayoutRoom,
  piece: Piece,
  candidates: readonly Candidate[],
  placed: readonly Block[],
  opts: SearchOptions = {},
): SearchResult => {
  if (!enabled) return searchPlacement(room, piece, candidates, placed, opts);
  let key: string;
  try {
    key = layoutSearchKeyOf(room, piece, candidates, placed, opts);
  } catch {
    return searchPlacement(room, piece, candidates, placed, opts);
  }
  const hit = memo.get(key);
  if (hit !== undefined) {
    layoutMemoStats.hits += 1;
    // Lên đầu hàng (mục vừa dùng bị bỏ sau cùng).
    memo.delete(key);
    memo.set(key, hit);
    return hit;
  }
  layoutMemoStats.misses += 1;
  const found = searchPlacement(room, piece, candidates, placed, opts);
  if (memo.size >= MEMO_MAX) memo.delete(memo.keys().next().value as string);
  memo.set(key, found);
  return found;
};

/** Test: xoá ô nhớ để đo/đối chiếu từ trạng thái nguội. */
export const clearLayoutMemo = (): void => {
  memo.clear();
  layoutMemoStats.hits = 0;
  layoutMemoStats.misses = 0;
};
