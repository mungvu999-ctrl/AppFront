/**
 * Ranh phòng so với tường và so với phòng khác, cho màn Phòng: đường bao tràn ra ngoài tường bao (K10),
 * phòng hở (QA-24), phòng đè nhau (QA-21), phòng kề để gộp (QA-22). Tách khỏi `roomLabelReviewGateway.ts`.
 */

import { isRoomOpen, outlinesAdjacent, outlinesOverlap } from '@/domain/rooms/enclosure';
import type { Point, Room, RoomId, Wall } from '@/domain/spatial/types';

import { roomCodeLabel } from './roomLabelReviewGateway';
import type { RoomLabelMergeCandidate, RoomLabelNoticeViewModel } from './roomLabelTypes';

/** Đường bao vượt mặt ngoài tường bao quá ngưỡng này thì gắn cờ (sai số nét vẽ nằm dưới nó). */
const OUTLINE_SPILL_TOLERANCE_MM = 150;

/**
 * Phòng có tâm trong nhà nhưng có đỉnh nằm ngoài hộp bao mặt ngoài tường của tầng — đường bao tràn ra ngoài (K10).
 * Không có tường thì không có gì để so, trả tập rỗng.
 * ponytail: hộp bao chữ nhật, nhà hình chữ L lõm vào thì không bắt được; đổi sang đa giác tường bao khi cần.
 */
export function roomsSpillingOutside(rooms: readonly Room[], walls: readonly Wall[]): ReadonlySet<RoomId> {
  if (walls.length === 0) {
    return new Set();
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const wall of walls) {
    const half = wall.thicknessMm / 2;

    for (const point of [wall.centreline.start, wall.centreline.end]) {
      minX = Math.min(minX, point.x - half);
      minY = Math.min(minY, point.y - half);
      maxX = Math.max(maxX, point.x + half);
      maxY = Math.max(maxY, point.y + half);
    }
  }

  const t = OUTLINE_SPILL_TOLERANCE_MM;
  const outside = (p: Point): boolean => p.x < minX - t || p.x > maxX + t || p.y < minY - t || p.y > maxY + t;
  const centreOf = (outline: readonly Point[]): Point => {
    const xs = outline.map((p) => p.x);
    const ys = outline.map((p) => p.y);

    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  };

  /* Chỉ phòng THUỘC nhà (tâm nằm trong tường bao) mà có đỉnh chạy ra ngoài; phòng nằm hẳn ngoài là chuyện khác. */
  return new Set(
    rooms
      .filter((room) => room.outline.length > 0 && !outside(centreOf(room.outline)) && room.outline.some(outside))
      .map((room) => room.id),
  );
}

/* -------------------------------------------------------------------------- */
/* QA-21 / QA-24: ranh phòng so với tường hiện tại và với phòng khác.          */
/* -------------------------------------------------------------------------- */

export const ROOM_OPEN_RULE_CODE = 'ROOM-OPEN';
export const ROOM_OVERLAP_RULE_CODE = 'ROOM-OVERLAP';

/** Phòng mà ranh không còn tường khép kín (vd vừa xoá một tường bao) — diện tích lưu không còn đúng. */
export function openRoomIdsOf(rooms: readonly Room[], walls: readonly Wall[]): ReadonlySet<RoomId> {
  return new Set(rooms.filter((room) => isRoomOpen(room.outline, walls)).map((room) => room.id));
}

/**
 * Nhắc hình học của MỘT phòng: phòng hở (QA-24) và phòng đè lên phòng khác (QA-21). Cùng khuôn thẻ
 * nhắc luật nên panel và danh sách hiện chung một chỗ.
 */
export function roomGeometryNotices(
  room: Room,
  rooms: readonly Room[],
  openRoomIds: ReadonlySet<RoomId>,
  ruleRouteHref: string,
  codes?: ReadonlyMap<string, string>,
): readonly RoomLabelNoticeViewModel[] {
  const notices: RoomLabelNoticeViewModel[] = [];
  if (openRoomIds.has(room.id)) {
    notices.push({
      ruleCode: ROOM_OPEN_RULE_CODE,
      ruleName: 'Chưa đạt: phòng khép kín',
      severity: 'warning',
      message: 'Phòng hở: một đoạn ranh phòng không còn tường. Diện tích đang hiện là số cũ, chưa tính lại.',
      suggestion: 'Vẽ lại đoạn tường ở bước Tường, hoặc gộp với phòng bên cạnh nếu đã bỏ vách ngăn.',
      ruleRouteHref,
    });
  }
  const overlapping = rooms.filter((other) => other.id !== room.id && outlinesOverlap(room.outline, other.outline));
  if (overlapping.length > 0) {
    notices.push({
      ruleCode: ROOM_OVERLAP_RULE_CODE,
      ruleName: 'Chưa đạt: phòng không chồng nhau',
      severity: 'warning',
      message: `Vùng phòng đè lên ${overlapping.map((other) => roomCodeLabel(other.id, codes)).join(', ')} — diện tích hai phòng bị tính trùng.`,
      suggestion: 'Sửa đường bao cho đúng ranh tường, hoặc gộp hai phòng nếu thật ra là một.',
      ruleRouteHref,
    });
  }
  return notices;
}

/** QA-22: chỉ phòng kề (cách nhau không quá một tường) mới là ứng viên gộp. */
export const roomsAdjacent = (first: Room, second: Room): boolean => outlinesAdjacent(first.outline, second.outline);

const NO_CANDIDATES: readonly RoomLabelMergeCandidate[] = [];

/** Phòng khác của cùng tầng — nguyên liệu của danh sách "gộp với…". */
export function mergeCandidatesOf(
  rooms: readonly Room[],
  selectedRoomId: RoomId | null,
  codes?: ReadonlyMap<string, string>,
): readonly RoomLabelMergeCandidate[] {
  if (selectedRoomId === null) {
    return NO_CANDIDATES;
  }

  const selected = rooms.find((room) => room.id === selectedRoomId);
  return rooms
    /* QA-22: chỉ liệt kê phòng kề phòng đang chọn — phòng xa nhau không gộp được. */
    .filter((room) => room.id !== selectedRoomId && (selected === undefined || roomsAdjacent(selected, room)))
    .map((room) => ({ id: room.id, codeLabel: roomCodeLabel(room.id, codes), name: room.name }));
}
