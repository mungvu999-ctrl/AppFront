/**
 * KHUNG-01 — ô thông tầng, giếng trời không có sàn: đứng ở tầng trên nhìn thẳng xuống tầng dưới. Bản vẽ ghi tên ô như ghi
 * tên phòng nên máy chủ trả về một phòng; không mở ra thì nhà có sàn đặc bịt kín khoảng thông.
 */

import { clip, contains, insideOf } from './roofUnderside';
import { interiorPointOf } from './sceneDressing';
import { insideOutline } from './swingDirection';
import type { PascalCeilingNode, PascalNode, PascalPoint2, PascalZoneNode } from './types';

/** Chỉ tên ô, không phải phòng có khoảng thông bên trên ("sảnh thông tầng" vẫn có sàn). */
const VOID_NAME = /^(ô )?(thông tầng|giếng trời)( \d+)?$/i;
/** Ô phủ từ phần này của trần tầng dưới thì bỏ cả tấm trần. */
const WHOLE = 0.9;
/** Lỗ lùi vào mép trần (m): lỗ trùng mép làm hỏng phép chia tam giác của tấm trần. */
const RIM_M = 0.02;
/** Phần chung nhỏ hơn mức này (m²) là hai mép chạm nhau. */
const TOUCH_M2 = 0.1;

export const isVoidRoom = ({ name }: { readonly name?: string }): boolean => VOID_NAME.test((name ?? '').trim());

/** Nhà vẽ vuông nhưng góc lệch vài mm vẫn là ô lồi (m). */
const SQUARE_M = 0.03;

/** Bỏ đỉnh nằm trên đường thẳng nối hai đỉnh kề và gai (đi ra rồi quay lại theo chính cạnh ấy). */
const tidy = (outline: readonly PascalPoint2[]): readonly PascalPoint2[] => {
  const at = outline.findIndex((p, i) => {
    const [a, b] = [outline.at(i - 1)!, outline[(i + 1) % outline.length]!];
    const [ux, uz, vx, vz] = [p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]];
    return Math.abs(ux * vz - uz * vx) <= SQUARE_M * Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz));
  });
  return at < 0 || outline.length <= 3 ? outline : tidy(outline.filter((_, i) => i !== at));
};

const areaOf = (outline: readonly PascalPoint2[]): number =>
  Math.abs(outline.reduce((sum, [x, z], i) => sum + x * outline[(i + 1) % outline.length]![1] - outline[(i + 1) % outline.length]![0] * z, 0)) / 2;

const hide = (nodes: Record<string, PascalNode>, ids: readonly string[]): void => {
  for (const id of ids) if (nodes[id] !== undefined) nodes[id] = { ...nodes[id], visible: false };
};

/** Khoét `hole` khỏi một tấm trần; đèn treo đúng chỗ khoét thì tắt. */
const cutCeiling = (nodes: Record<string, PascalNode>, ceiling: PascalCeilingNode, hole: readonly PascalPoint2[]): void => {
  const shared = insideOf(hole).reduce<readonly PascalPoint2[]>((rest, side) => clip(rest, side), ceiling.polygon);
  if (shared.length < 3 || areaOf(shared) < TOUCH_M2) return;
  if (areaOf(shared) >= WHOLE * areaOf(ceiling.polygon)) return hide(nodes, [ceiling.id, ...ceiling.children]);

  const centre = shared.reduce<PascalPoint2>(([x, z], p) => [x + p[0] / shared.length, z + p[1] / shared.length], [0, 0]);
  const inset = shared.map(([x, z]): PascalPoint2 => {
    const reach = Math.hypot(centre[0] - x, centre[1] - z) || 1;
    return [x + ((centre[0] - x) * RIM_M * 2) / reach, z + ((centre[1] - z) * RIM_M * 2) / reach];
  });
  nodes[ceiling.id] = { ...ceiling, holes: [...ceiling.holes, inset] };
  hide(nodes, ceiling.children.filter((id) => {
    const light = nodes[id];
    return light?.type === 'item' && contains(shared, [light.position[0], light.position[2]]);
  }));
};

/**
 * Ẩn sàn của ô thông tầng, giếng trời có phòng ngay bên dưới, và khoét trần tầng dưới tại đó. Giếng trời ở tầng thấp nhất
 * giữ nền.
 * shortcut: ô không lồi (chữ L) chỉ mất sàn, chưa khoét trần tầng dưới; cần thì chia ô thành các phần lồi.
 */
export const openVoidFloors = (nodes: Record<string, PascalNode>): void => {
  const levels = Object.values(nodes).filter((node) => node.type === 'level').sort((a, b) => b.level - a.level);
  const zones = Object.values(nodes).filter((node): node is PascalZoneNode => node.type === 'zone');

  levels.forEach((level, at) => {
    const below = levels[at + 1];
    if (below === undefined) return;
    const under = zones.filter((zone) => zone.parentId === below.id);

    for (const zone of zones.filter((other) => other.parentId === level.id && isVoidRoom(other))) {
      const [x, y] = interiorPointOf(zone.polygon);
      if (!under.some(({ polygon }) => insideOutline({ x, y }, polygon.map(([px, py]) => ({ x: px, y: py }))))) continue;
      hide(nodes, [zone.id.replace(/^zone_/, 'slab_')]);
      const hole = tidy(zone.polygon);
      if (!hole.every((corner) => contains(hole, corner))) continue;
      for (const id of below.children) {
        const ceiling = nodes[id];
        if (ceiling?.type === 'ceiling' && ceiling.visible !== false) cutCeiling(nodes, ceiling, hole);
      }
    }
  });
};
