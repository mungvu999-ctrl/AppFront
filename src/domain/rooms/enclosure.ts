/**
 * Ranh phòng so với tường và so với phòng khác (QA-21, QA-22, QA-24).
 *
 * Phòng lưu trong đồ thị là đường bao máy dựng một lần; xoá một tường không tự sửa nó. Ba câu
 * hỏi ở đây đọc lại đường bao với tường hiện tại để màn nói thật: phòng còn khép kín không, hai
 * phòng có đè lên nhau không, hai phòng có kề nhau (gộp được) không. Hàm thuần, đơn vị mm.
 */

import type { PointMm } from '../units/compare';

import { outlineContains } from './area';

interface XY {
  readonly x: number;
  readonly y: number;
}

/** Đủ cho câu hỏi khép kín: tim tường và độ dày. */
export interface EnclosingWall {
  readonly centreline: { readonly start: XY; readonly end: XY };
  readonly thicknessMm: number;
}

/** Điểm ranh cách mặt tường quá mức này thì coi là không có tường (sai số nét vẽ nằm dưới nó). */
export const ENCLOSURE_TOLERANCE_MM = 80;

/** Đoạn ranh không tường dài hơn mức này thì phòng hở (khe nhỏ hơn là sai số đỉnh góc). */
export const OPEN_ROOM_MIN_GAP_MM = 300;

/** Hai phòng cách nhau không quá một tường dày nhất (400 mm) cộng sai số thì coi là kề nhau. */
export const ADJACENT_GAP_MM = 500;

/** Mỗi cạnh lấy mẫu ít nhất cách nhau chừng này (mm) — đủ mịn để bắt khe 300 mm. */
const SAMPLE_STEP_MM = 50;
/** Trần số mẫu một cạnh, để cạnh rất dài không làm chậm lượt vẽ. */
const MAX_SAMPLES_PER_EDGE = 400;
/** Đỉnh dịch vào trong phòng chừng này trước khi hỏi "có nằm trong phòng kia không". */
const OVERLAP_INSET_MM = 100;

function distanceToSegment(point: XY, start: XY, end: XY): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}

const edgesOf = (outline: readonly XY[]): readonly (readonly [XY, XY])[] =>
  outline.map((point, index) => [point, outline[(index + 1) % outline.length] as XY] as const);

/**
 * Tổng chiều dài ranh phòng KHÔNG có tường nào chạy dọc (mm). Đường bao theo tim tường hay theo
 * mặt trong đều đọc được: điểm ranh nằm trong nửa độ dày tường cộng {@link ENCLOSURE_TOLERANCE_MM}
 * là có tường. Cửa đi, cửa sổ nằm trong tường nên không tính là hở.
 * shortcut: lấy mẫu theo bước, sai số tới một bước (50 mm); đổi sang cắt đoạn chính xác nếu cần.
 */
export function openBoundaryLengthMm(outline: readonly XY[], walls: readonly EnclosingWall[]): number {
  if (outline.length < 3) {
    return 0;
  }

  let open = 0;

  for (const [start, end] of edgesOf(outline)) {
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    const count = Math.min(MAX_SAMPLES_PER_EDGE, Math.max(1, Math.ceil(length / SAMPLE_STEP_MM)));
    const step = length / count;

    for (let index = 0; index < count; index += 1) {
      const t = (index + 0.5) / count;
      const point = { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t };
      const covered = walls.some(
        (wall) => distanceToSegment(point, wall.centreline.start, wall.centreline.end) <= wall.thicknessMm / 2 + ENCLOSURE_TOLERANCE_MM,
      );

      if (!covered) {
        open += step;
      }
    }
  }

  return open;
}

/** Khe không tường chiếm quá phần này của chu vi thì không phải "phòng hở" mà là đường bao lệch hẳn tường (chuyện khác). */
export const OPEN_ROOM_MAX_GAP_RATIO = 0.5;

/**
 * QA-24: phòng gần như khép kín nhưng có một khe không tường dài hơn {@link OPEN_ROOM_MIN_GAP_MM} — đúng
 * cảnh vừa xoá một tường bao; diện tích lưu không còn tin được.
 * shortcut: khe > nửa chu vi coi là đường bao không bám tường (dữ liệu lệch), không báo hở; đổi khi có cờ "tường bao" tin được trên phòng.
 */
export function isRoomOpen(outline: readonly XY[], walls: readonly EnclosingWall[]): boolean {
  if (walls.length === 0 || outline.length < 3) {
    return false;
  }
  const perimeter = edgesOf(outline).reduce((sum, [start, end]) => sum + Math.hypot(end.x - start.x, end.y - start.y), 0);
  const open = openBoundaryLengthMm(outline, walls);
  return open > OPEN_ROOM_MIN_GAP_MM && open < perimeter * OPEN_ROOM_MAX_GAP_RATIO;
}

const centreOf = (outline: readonly XY[]): XY => ({
  x: outline.reduce((sum, point) => sum + point.x, 0) / outline.length,
  y: outline.reduce((sum, point) => sum + point.y, 0) / outline.length,
});

/** Các đỉnh của `outline` dịch vào phía tâm một đoạn — để hai phòng chung ranh không bị coi là đè nhau. */
function insetVertices(outline: readonly XY[]): readonly XY[] {
  const centre = centreOf(outline);
  return outline.map((point) => {
    const distance = Math.hypot(centre.x - point.x, centre.y - point.y);
    const move = distance === 0 ? 0 : Math.min(OVERLAP_INSET_MM, distance / 2) / distance;
    return { x: point.x + (centre.x - point.x) * move, y: point.y + (centre.y - point.y) * move };
  });
}

/**
 * QA-21: hai đường bao đè lên nhau — một đỉnh (dịch vào trong) hay tâm của phòng này nằm trong phòng kia.
 * shortcut: chỉ hỏi đỉnh và tâm, hai hình chữ thập cắt nhau mà không đỉnh nào lọt thì bỏ sót; đổi sang giao đa giác nếu gặp.
 */
export function outlinesOverlap(first: readonly XY[], second: readonly XY[]): boolean {
  if (first.length < 3 || second.length < 3) {
    return false;
  }
  const inside = (points: readonly XY[], outline: readonly XY[]): boolean => points.some((point) => outlineContains(outline as readonly PointMm[], point as PointMm));
  return (
    inside([...insetVertices(first), centreOf(first)], second) ||
    inside([...insetVertices(second), centreOf(second)], first)
  );
}

/** QA-22: hai phòng kề nhau (cách nhau không quá một bức tường) — chỉ những phòng này mới gộp được. */
export function outlinesAdjacent(first: readonly XY[], second: readonly XY[], gapMm: number = ADJACENT_GAP_MM): boolean {
  const near = (points: readonly XY[], outline: readonly XY[]): boolean =>
    points.some((point) => edgesOf(outline).some(([start, end]) => distanceToSegment(point, start, end) <= gapMm));
  return near(first, second) || near(second, first) || outlinesOverlap(first, second);
}
