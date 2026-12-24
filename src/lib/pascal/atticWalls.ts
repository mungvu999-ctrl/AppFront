/**
 * APMAI-01 — tường nằm dưới mái dốc dừng ở mặt dưới của mái. Bản vẽ ghi mọi tường cao hết tầng, nên ở tầng áp mái
 * (nhà chữ A, Mansard) tường chọc qua mái ra ngoài.
 *
 * Chạy trên node đã dựng xong ở cuối `toPascalScene`, chỉ để hiển thị: tường giữ nguyên `height` (lượt về đọc nó), phần
 * trên mái ghi vào `roofCut` cho `wall-system.tsx` của vendor cắt bỏ. Luật chỉ xét hình học của mái: tường nhô quá mặt
 * dưới mái không đến `POKE_M` (mép mái ngang đỉnh tường) thì node y nguyên.
 * shortcut: mái sửa hay thêm trong phiên thì tường cắt lại ở lần nạp sau; cần cắt ngay thì tính `roofCut` trong vendor.
 */

import { trimAtticCeilings } from './atticCeilings';
import { atticOpeningsOf } from './atticOpenings';
import { clip, contains, highestOf, insideOf, onWall, rawPatchesOf, yOn, type RoofPatch } from './roofUnderside';
import type { SceneStyle } from './sceneStyles';
import type { PascalNode, PascalPoint2, PascalVec3, PascalWallNode, PascalZoneNode } from './types';

/** Tường nhô khỏi mặt dưới mái quá mức này (m) mới cắt; dưới mức này là sai số cốt mái và bề dày tường ở diềm. */
export const POKE_M = 0.4;
/** Cạnh cao của mái một dốc và mép mái bằng hay tựa vào tường cao hơn nó: tường ở dải này không tính là dưới mái. */
const ABUT_M = 0.15;
const SAMPLE_M = 0.1;

/** Tường nhô hẳn qua mặt dưới một mái phủ lên nó (không phải mái thấp tựa vào tường). */
const pokes = (wall: PascalWallNode, patches: readonly RoofPatch[]): boolean => {
  const length = Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]);
  return patches.some(({ segment, origin, yaw, plane, outline }) =>
    Array.from({ length: Math.ceil(length / SAMPLE_M) + 1 }, (_, i) => onWall(wall, Math.min(length, i * SAMPLE_M))).some((p) => {
      if (wall.height - yOn(plane, p) < POKE_M || !contains(outline, p)) return false;
      const [dx, dz] = [p[0] - origin[0], p[1] - origin[2]];
      const [x, z] = [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)];
      if (segment.roofType === 'shed') return z > ABUT_M - segment.depth / 2 && Math.abs(x) < segment.width / 2;
      return segment.roofType !== 'flat' || (Math.abs(x) < segment.width / 2 - ABUT_M && Math.abs(z) < segment.depth / 2 - ABUT_M);
    }),
  );
};

/** Có phòng của tầng cao hơn ngay trên tường: mái ở đây là mái hiên, mái phụ, tường phải đỡ tầng trên. */
const carriesFloor = (wall: PascalWallNode, upper: readonly PascalZoneNode[]): boolean => {
  const middle = Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]) / 2;
  const inside = ([x, z]: PascalPoint2, polygon: readonly PascalPoint2[]): boolean =>
    polygon.reduce((odd, a, i) => {
      const b = polygon[(i + 1) % polygon.length]!;
      return a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd;
    }, false);
  return [1, -1].some((side) => upper.some((zone) => inside(onWall(wall, middle, side * (wall.thickness / 2 + 0.08)), zone.polygon)));
};

/**
 * Cắt tường tầng áp mái tại chỗ trên `nodes`: tường nhô qua mái nhận `roofCut`, bỏ phào trần và đai tầng (đỉnh tường đã
 * nằm dưới mái), ô cửa vướng mái thu nhỏ hoặc thành cửa sổ mái (`atticOpenings.ts`), trần của tầng thôi thò ra ngoài dốc.
 */
export const cutAtticWalls = (nodes: Record<string, PascalNode>, style: SceneStyle): void => {
  const levels = Object.values(nodes).filter((node) => node.type === 'level');

  for (const level of levels) {
    const raw = rawPatchesOf(nodes, level.id);
    if (raw.length === 0) continue;
    const above = new Set(levels.filter((other) => other.level > level.level).map((other) => other.id));
    const upper = Object.values(nodes).filter((node): node is PascalZoneNode => node.type === 'zone' && above.has(node.parentId ?? ''));
    const patches = highestOf(raw);
    let cut = false;

    for (const id of level.children) {
      const wall = nodes[id];
      if (wall?.type !== 'wall' || wall.visible === false || wall.curveOffset || !pokes(wall, patches) || carriesFloor(wall, upper)) continue;
      const roofCut = patches
        .filter(({ outline }) => overWall(wall, outline))
        .map(({ plane, outline }) => outline.map((p): PascalVec3 => [p[0], yOn(plane, p), p[1]]))
        .filter((patch) => patch.some(([, y]) => y < wall.height));

      cut = true;
      const trimmed: { -readonly [Key in keyof PascalWallNode]: PascalWallNode[Key] } = { ...wall, roofCut };
      delete trimmed.crown;
      delete trimmed.chairRail;
      nodes[id] = trimmed;
      for (const node of atticOpeningsOf(wall, patches, nodes, style)) nodes[node.id] = node;
    }
    if (cut) trimAtticCeilings(nodes, level, patches);
  }
};

/** Đa giác lồi có phủ lên thân tường (nới nửa bề dày ở hai đầu) không. */
const overWall = (wall: PascalWallNode, outline: readonly PascalPoint2[]): boolean => {
  const length = Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]);
  const half = wall.thickness / 2;
  const body = [onWall(wall, -half, half), onWall(wall, length + half, half), onWall(wall, length + half, -half), onWall(wall, -half, -half)];
  return insideOf(outline).reduce<PascalPoint2[]>((rest, side) => clip(rest, side), body).length >= 3;
};
