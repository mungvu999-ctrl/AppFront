/**
 * Hiên vòm (K19 L3): tường bao mép ngoài lô gia thành dãy cột vuông 450 mm và vòm bán nguyệt, khi phong
 * cách bật `exterior.arcade` (Đông Dương). Tệp này là phần THUẦN: chọn tường nào, chia nhịp ra sao.
 * `toPascal.ts` dựng node từ kết quả: một tường dày 450 `wall_DRESS-arcade-…` (cột = phần tường giữa hai
 * vòm), mỗi nhịp một ô vòm không cánh, và lan can mỗi nhịp. Tường gốc giữ nguyên số đo nhưng ẩn, như tường
 * lan can lô gia: lượt về đọc tường gốc, không đọc phần sinh ra.
 *
 * Bộ dò ảnh hay đọc ô vòm thành cửa sổ hay cửa đi rộng trên tường ấy (căn 04: cửa sổ 1,87 m bệ 0,9). Ô mở từ
 * `BAY_HINT_MIN_MM` trở lên vì thế là gợi ý nhịp: bước nhịp và pha lấy theo chúng, để hiên tầng trên và tầng
 * dưới vẫn thẳng trục khi tầng dưới dò thiếu nhịp. Không có gợi ý thì chia đều, bước gần `ARCADE_PITCH_MM` nhất.
 */

import { nearestOnWall } from '@/domain/spatial/arc';
import type { Opening, Point, Room, Wall } from '@/domain/spatial/types';
import { isGlassWall } from '@/domain/walls/glass';

import { insideOutline } from './swingDirection';

/** Cạnh cột vuông (mô tả căn 04: cột vòm 450 × 450). */
export const ARCADE_COLUMN_MM = 450;
/** Bước nhịp mong muốn khi không có gợi ý (căn 04: 2,2–2,35 m). */
export const ARCADE_PITCH_MM = 2200;
/** Tường ngắn hơn chừng này không thành hiên vòm. */
export const ARCADE_MIN_LENGTH_MM = 3000;
/** Ô mở từ chừng này trở lên là gợi ý nhịp. */
const BAY_HINT_MIN_MM = 1000;
/** Lòng vòm hẹp hơn chừng này (sau khi kẹp vào đầu tường) thì bỏ nhịp. */
const MIN_CLEAR_MM = 600;
/** Tường trên đỉnh vòm (dầm + phào), tính từ đỉnh tầng. */
const SPANDREL_MM = 450;
/** Chân vòm không thấp hơn chừng này: nhịp rộng ở tầng thấp thành vòm dẹt thay vì vòm chạm đầu người. */
const MIN_SPRING_MM = 1800;
/** Đầu tường hiên phải tựa vào tim một tường khác trong chừng này. */
const END_TOUCH_MM = 50;
/** Tường hiên lùi khỏi hai đầu chừng này: Pascal nối tường trong 1 mm, nối với tường gốc đã ẩn sẽ vát đầu cột. */
export const ARCADE_END_GAP_MM = 2;

/** Một nhịp: lòng vòm dọc tường (mm từ đầu tường); `passage` = nhịp có cửa đi gốc, để trống lối đi (không lan can). */
export interface ArcadeBay {
  readonly startMm: number;
  readonly endMm: number;
  readonly passage: boolean;
}

const lengthOf = (wall: Pick<Wall, 'centreline'>): number =>
  Math.hypot(wall.centreline.end.x - wall.centreline.start.x, wall.centreline.end.y - wall.centreline.start.y);

/**
 * Tường thành hiên vòm: tường bao thẳng, không kính, dài ≥ 3 m; ở 10 %, 50 %, 90 % chiều dài, một phía là
 * lô gia và phía kia không phòng nào (cả tường là mép ngoài lô gia, không lấn sang phòng khác); hai đầu tựa
 * vào tường khác cùng tầng (có chỗ cho chân vòm). Khác `isLoggiaRailing`: tường có ô mở vẫn nhận.
 */
export const isArcadeWall = (wall: Wall, walls: readonly Wall[], rooms: readonly Room[]): boolean => {
  if (wall.kind !== 'envelope' || wall.curveOffsetMm || isGlassWall(wall)) return false;
  const length = lengthOf(wall);
  if (length < ARCADE_MIN_LENGTH_MM) return false;
  const { start, end } = wall.centreline;
  const normal = { x: -(end.y - start.y) / length, y: (end.x - start.x) / length };
  const reach = wall.thicknessMm / 2 + 80;
  const onLevel = rooms.filter((room) => room.levelId === wall.levelId);
  const usagesAt = (t: number, sign: number): Room['usage'][] => {
    const p = {
      x: start.x + (end.x - start.x) * t + normal.x * reach * sign,
      y: start.y + (end.y - start.y) * t + normal.y * reach * sign,
    };
    return onLevel.filter((room) => insideOutline(p, room.outline)).map((room) => room.usage);
  };
  const edge = [0.1, 0.5, 0.9].every((t) => {
    const [front, back] = [usagesAt(t, 1), usagesAt(t, -1)];
    return (front.includes('loggia') && back.length === 0) || (back.includes('loggia') && front.length === 0);
  });
  const others = walls.filter((other) => other.id !== wall.id && other.levelId === wall.levelId);
  const touches = (p: Point): boolean =>
    others.some(
      (other) => nearestOnWall(other.centreline.start, other.centreline.end, other.curveOffsetMm, p).distance <= END_TOUCH_MM,
    );
  return edge && touches(start) && touches(end);
};

/**
 * Tường lô gia ngắn thẳng hàng, chung đầu với một tường hiên vòm: là trụ góc của hiên (căn 04 tầng 1: đoạn
 * 1,1 m dày 400 cạnh dãy vòm), dựng đặc như tường thường thay vì lan can.
 */
export const isArcadePier = (wall: Wall, arcades: readonly Wall[]): boolean => {
  if (lengthOf(wall) >= ARCADE_MIN_LENGTH_MM) return false;
  const { start, end } = wall.centreline;
  const ends = [start, end];
  const same = (a: Point, b: Point): boolean => Math.hypot(a.x - b.x, a.y - b.y) <= END_TOUCH_MM;
  const cross = (a: Wall): number => {
    const [u, v] = [a.centreline.end, a.centreline.start];
    return Math.abs((u.x - v.x) * (end.y - start.y) - (u.y - v.y) * (end.x - start.x)) / (lengthOf(a) * lengthOf(wall));
  };
  return arcades.some(
    (arcade) =>
      arcade.levelId === wall.levelId &&
      cross(arcade) < 0.01 &&
      ends.some((p) => same(p, arcade.centreline.start) || same(p, arcade.centreline.end)),
  );
};

/**
 * Các nhịp vòm dọc một tường dài `lengthMm`. Bước + pha theo ô mở gợi ý (≥ 2 ô: trung bình khoảng tâm; 1 ô:
 * rộng ô + một cột), không thì chia đều. Nhịp có thể tràn quá đầu tường nửa cột rồi bị kẹp lại, để mỗi đầu còn
 * ít nhất nửa cột tường làm chân vòm.
 */
export const arcadeBaysOf = (
  lengthMm: number,
  openings: readonly Pick<Opening, 'kind' | 'offsetMm' | 'widthMm'>[],
): ArcadeBay[] => {
  const half = ARCADE_COLUMN_MM / 2;
  const hints = openings.filter((o) => o.widthMm >= BAY_HINT_MIN_MM).sort((a, b) => a.offsetMm - b.offsetMm);
  const centres = hints.map((o) => o.offsetMm + o.widthMm / 2);
  const hinted =
    centres.length >= 2
      ? ((centres.at(-1) ?? 0) - (centres[0] ?? 0)) / (centres.length - 1)
      : (hints[0]?.widthMm ?? 0) + ARCADE_COLUMN_MM;
  const even = (lengthMm - ARCADE_COLUMN_MM) / Math.max(1, Math.round((lengthMm - ARCADE_COLUMN_MM) / ARCADE_PITCH_MM));
  const useHints = hints.length > 0 && hinted - ARCADE_COLUMN_MM >= MIN_CLEAR_MM;
  const pitch = useHints ? hinted : even;
  const phase = useHints ? (centres[0] ?? 0) : half + pitch / 2;
  const clear = pitch - ARCADE_COLUMN_MM;
  const doors = openings.filter((o) => o.kind === 'door');
  const bays: ArcadeBay[] = [];

  for (let k = -Math.ceil(lengthMm / pitch); k <= Math.ceil(lengthMm / pitch); k += 1) {
    const centre = phase + k * pitch;
    const [rawStart, rawEnd] = [centre - clear / 2, centre + clear / 2];
    if (rawStart < -half || rawEnd > lengthMm + half) continue;
    const [startMm, endMm] = [Math.max(rawStart, half), Math.min(rawEnd, lengthMm - half)];
    if (endMm - startMm < MIN_CLEAR_MM) continue;
    const mid = (startMm + endMm) / 2;
    bays.push({ startMm, endMm, passage: doors.some((d) => mid >= d.offsetMm && mid <= d.offsetMm + d.widthMm) });
  }
  return bays;
};

/** Cao ô vòm (từ sàn tới đỉnh vòm) và cao phần vòm, mm, cho một nhịp rộng `clearMm` trong tường cao `wallHeightMm`. */
export const arcadeArchOf = (clearMm: number, wallHeightMm: number): { heightMm: number; archHeightMm: number } => {
  const heightMm = wallHeightMm - SPANDREL_MM;
  return { heightMm, archHeightMm: Math.max(0, Math.min(clearMm / 2, heightMm - MIN_SPRING_MM)) };
};
