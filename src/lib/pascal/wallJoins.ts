/**
 * Nối đầu tường hụt/thò (khối sạch để xuất) — chỉ cho HIỂN THỊ và tệp xuất, không ghi ngược về
 * đồ thị. Thuần, đơn vị mm, không nhập lúc chạy (đo được bằng `node` trần trên bench).
 *
 * Vendor chỉ nối góc khi đầu tường trùng đầu tường khác hoặc nằm TRÊN tim tường khác, sai số 1 mm.
 * Bản dò để đầu tường hụt trước mặt tường (khe hở) hoặc thò qua (đầu chìa ra): bench-3d r5 có
 * 371/3698 đầu hụt ≤ 600 mm, phần lớn ≤ 250 mm. `joinWallEnds` dời đầu ấy DỌC TRỤC CỦA CHÍNH NÓ tới
 * tim tường cắt ngang gần nhất (chữ T), hoặc kéo cả hai tường tới giao điểm khi đầu kia cũng tự do
 * (góc L). Hai tường thẳng hàng đứt khe < `BRIDGE_MAX_MM` thì nối liền: khe hẹp vậy không phải lối
 * đi (ô mở nằm TRÊN tường, không phải khe giữa hai tường). Song song lệch trục thì không nối.
 */

import type { Wall } from '@/domain/spatial/types';

/** Đầu tường dời tối đa chừng này dọc trục, mm. */
export const JOIN_MAX_MM = 500;
/** Hai tường thẳng hàng đứt khe ngắn hơn chừng này thì nối liền (lối đi hẹp nhất ~600), mm. */
export const BRIDGE_MAX_MM = 450;
/** Tường sau khi dời còn ngắn tối thiểu chừng này, mm. */
const MIN_WALL_MM = 50;
/** Góc giữa hai tường tối thiểu để nối (sin 30°): gần song song thì giao điểm không đáng tin. */
const JOIN_MIN_SIN = 0.5;
/** Dưới chừng này (sin ~3°) là thẳng hàng. */
const COLLINEAR_SIN = 0.05;
/** Đầu cách tim tường khác trong chừng này là đã chạm (sai số nối của vendor), mm. */
const TOUCH_MM = 1;

type Side = 'start' | 'end';
interface Pt {
  readonly x: number;
  readonly y: number;
}

const distToSegment = (p: Pt, a: Pt, b: Pt): number => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - a.x - dx * t, p.y - a.y - dy * t);
};

const other = (side: Side): Side => (side === 'start' ? 'end' : 'start');

/**
 * Tường đã nối (chỉ những bức thật sự đổi), theo id. Tham lam theo thứ tự tường: mỗi đầu chưa chạm
 * tường nào chọn cách dời ngắn nhất; kết quả dời trước được tính cho đầu sau.
 */
// ponytail: O(n²) mỗi đầu tường, như weldWallEnds; lưới băm nếu một tầng có hàng nghìn tường.
export const joinWallEnds = (walls: readonly Wall[]): ReadonlyMap<string, Wall> => {
  const current = new Map(walls.map((w) => [w.id as string, w]));
  const changed = new Map<string, Wall>();
  const put = (w: Wall, side: Side, p: Pt): void => {
    const next = { ...w, centreline: { ...w.centreline, [side]: { x: p.x, y: p.y } } } as Wall;
    current.set(w.id, next);
    changed.set(w.id, next);
  };
  const touches = (p: Pt, self: Wall): boolean =>
    [...current.values()].some(
      (o) => o.id !== self.id && o.levelId === self.levelId && distToSegment(p, o.centreline.start, o.centreline.end) <= TOUCH_MM,
    );

  for (const id of [...current.keys()]) {
    for (const side of ['start', 'end'] as const) {
      const w = current.get(id)!;
      const p = w.centreline[side];
      const q = w.centreline[other(side)];
      const len = Math.hypot(p.x - q.x, p.y - q.y);
      if (len === 0 || touches(p, w)) continue;
      const u = { x: (p.x - q.x) / len, y: (p.y - q.y) / len };

      let best: { move: number; at: Pt; extend?: { wall: Wall; side: Side } } | null = null;
      for (const o of current.values()) {
        if (o.id === w.id || o.levelId !== w.levelId) continue;
        const a = o.centreline.start;
        const v = { x: o.centreline.end.x - a.x, y: o.centreline.end.y - a.y };
        const lv = Math.hypot(v.x, v.y);
        const cross = u.x * v.y - u.y * v.x;
        if (lv === 0) continue;
        if (Math.abs(cross) / lv < COLLINEAR_SIN) {
          // Thẳng hàng: nối khe đầu-đầu ngắn về trung điểm, khi đầu đối diện của tường kia cũng tự do.
          const lateral = Math.abs((p.x - a.x) * v.y - (p.y - a.y) * v.x) / lv;
          if (lateral > Math.max(w.thicknessMm, o.thicknessMm) / 2) continue;
          for (const near of ['start', 'end'] as const) {
            const e = o.centreline[near];
            const gap = (e.x - p.x) * u.x + (e.y - p.y) * u.y;
            if (gap <= 0 || gap > BRIDGE_MAX_MM) continue;
            // Đầu kia đã nối chỗ khác thì đứng yên, chỉ đầu này kéo tới nó.
            const fixed = touches(e, o);
            const move = fixed ? gap : gap / 2;
            if (best !== null && move >= Math.abs(best.move)) continue;
            best = fixed
              ? { move, at: { x: e.x, y: e.y } }
              : { move, at: { x: (p.x + e.x) / 2, y: (p.y + e.y) / 2 }, extend: { wall: o, side: near } };
          }
          continue;
        }
        if (Math.abs(cross) / lv < JOIN_MIN_SIN) continue;
        // p + u·s = a + v·t
        const s = ((a.x - p.x) * v.y - (a.y - p.y) * v.x) / cross;
        const t = ((a.x - p.x) * u.y - (a.y - p.y) * u.x) / cross;
        if (Math.abs(s) > JOIN_MAX_MM || len + s < MIN_WALL_MM) continue;
        if (best !== null && Math.abs(s) >= Math.abs(best.move)) continue;
        const at = { x: p.x + u.x * s, y: p.y + u.y * s };
        if (t >= 0 && t <= 1) {
          best = { move: s, at };
          continue;
        }
        // Giao điểm ngoài tường kia: chỉ là góc L khi đầu gần của nó cũng đang tự do.
        const near: Side = t < 0 ? 'start' : 'end';
        const beyond = (t < 0 ? -t : t - 1) * lv;
        if (beyond > JOIN_MAX_MM || touches(o.centreline[near], o)) continue;
        best = { move: s, at, extend: { wall: o, side: near } };
      }
      if (best === null) continue;
      put(w, side, best.at);
      if (best.extend) put(current.get(best.extend.wall.id)!, best.extend.side, best.at);
    }
  }
  return changed;
};

/** Mẩu tường lủng lẳng ngắn hơn chừng này là rác dò (đầu thò qua góc), mm. */
export const STUB_MAX_MM = 300;
/** Tường thẳng hàng nằm trong tường khác ≥ chừng này chiều dài là bản trùng. */
const COVERED_FRACTION = 0.9;

/**
 * Tường nên ẩn để khối sạch (đã nối xong mới gọi): mẩu lủng lẳng (một đầu chạm, một đầu tự do,
 * ngắn hơn `STUB_MAX_MM`, không ô mở) và tường trùng (nằm gọn trong một tường thẳng hàng dày
 * bằng/hơn — hai mặt chồng nhau nhấp nháy). Node vẫn giữ, chỉ ẩn: thiếu node lượt lưu đọc thành xoá.
 */
export const hiddenWallIds = (walls: readonly Wall[], withOpenings: ReadonlySet<string>): ReadonlySet<string> => {
  const out = new Set<string>();
  const lengthOf = (w: Wall): number =>
    Math.hypot(w.centreline.end.x - w.centreline.start.x, w.centreline.end.y - w.centreline.start.y);
  const touches = (p: Pt, self: Wall): boolean =>
    walls.some(
      (o) => o.id !== self.id && o.levelId === self.levelId && !out.has(o.id) && distToSegment(p, o.centreline.start, o.centreline.end) <= TOUCH_MM,
    );

  // Trùng trước: tường dài/dày hơn thắng, hoà thì giữ bức đứng trước.
  walls.forEach((w, i) => {
    const lw = lengthOf(w);
    if (lw === 0) return;
    const ux = (w.centreline.end.x - w.centreline.start.x) / lw;
    const uy = (w.centreline.end.y - w.centreline.start.y) / lw;
    const covered = walls.some((o, j) => {
      if (o.id === w.id || o.levelId !== w.levelId || out.has(o.id)) return false;
      const lo = lengthOf(o);
      if (lo === 0 || o.thicknessMm < w.thicknessMm || (lo === lw && o.thicknessMm === w.thicknessMm && j > i) || lo < lw) return false;
      const a = o.centreline.start;
      const b = o.centreline.end;
      const sin = Math.abs(ux * (b.y - a.y) - uy * (b.x - a.x)) / lo;
      if (sin > COLLINEAR_SIN || Math.max(distToSegment(w.centreline.start, a, b), distToSegment(w.centreline.end, a, b)) > o.thicknessMm / 2) return false;
      const t1 = ((w.centreline.start.x - a.x) * (b.x - a.x) + (w.centreline.start.y - a.y) * (b.y - a.y)) / lo;
      const t2 = ((w.centreline.end.x - a.x) * (b.x - a.x) + (w.centreline.end.y - a.y) * (b.y - a.y)) / lo;
      const overlap = Math.min(lo, Math.max(t1, t2)) - Math.max(0, Math.min(t1, t2));
      return overlap >= COVERED_FRACTION * lw;
    });
    if (covered && !withOpenings.has(w.id)) out.add(w.id);
  });

  for (const w of walls) {
    if (out.has(w.id) || withOpenings.has(w.id) || lengthOf(w) >= STUB_MAX_MM) continue;
    const free = [w.centreline.start, w.centreline.end].filter((p) => !touches(p, w)).length;
    if (free === 1) out.add(w.id);
  }
  return out;
};

/**
 * Đầu `start` dời bao nhiêu dọc trục gốc, mm (dương = tiến về `end`). Ô mở đo từ `start`, nên
 * dời đầu thì ô mở phải trừ đi chừng này để đứng yên trong không gian.
 */
export const startShiftMm = (from: Wall['centreline'], to: Wall['centreline']): number => {
  const dx = from.end.x - from.start.x;
  const dy = from.end.y - from.start.y;
  const len = Math.hypot(dx, dy);
  return len === 0 ? 0 : ((to.start.x - from.start.x) * dx + (to.start.y - from.start.y) * dy) / len;
};
