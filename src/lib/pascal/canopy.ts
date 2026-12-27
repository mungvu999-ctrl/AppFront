/**
 * Mái che trên hàng cột đứng ngoài trời (COT-01): nhà xe, sảnh. Bộ đọc bản vẽ trả cột mà không trả tấm mái phẳng trên đầu
 * cột, nên suy ra lúc dựng cảnh. Là phần sinh ra (`roof_DRESS-canopy-…`) như trần sân thượng: dựng lại mỗi lần nạp, không
 * bao giờ lưu. Chạy trên cảnh đã khớp tầng, sau `lowerRailColumns`.
 * shortcut: sửa hay dời tấm mái trong Pascal không lưu, tải lại về như cũ; cần sửa được thì thêm mái phẳng vào `Roof`.
 */

import { FENCE_MAX_MM } from '@/domain/walls/parapet';

import { openSkyOf } from './atticCeilings';
import type { PascalColumnNode } from './columns';
import { bodyOfPascalId, toPascalId } from './ids';
import { flatRoofPaintOf } from './roofs';
import { clip, onWall } from './roofUnderside';
import { GENERATED_DRESS_PREFIX } from './sceneDressing';
import type { SceneStyle } from './sceneStyles';
import { insideOutline } from './swingDirection';
import type { PascalLevelNode, PascalNode, PascalNodeId, PascalPoint2 } from './types';

export type Outline = readonly PascalPoint2[];
/** Hình chữ nhật mặt bằng (m), theo trục toạ độ. */
export interface Box {
  readonly min: PascalPoint2;
  readonly max: PascalPoint2;
}

/** Hai cột cách nhau tới mức này (m, mép tới mép) là một mái. */
const SPAN_M = 6.5;
/** Mái một hàng cột vươn tới tường cách không quá mức này (m); cột lẻ xa tường hơn thì không có mái. */
const REACH_M = 4;
/** Mái hai chiều chỉ khép khe hẹp tới tường (m). */
const SNUG_M = 0.6;
/** Nhóm hẹp hơn mức này (m) là một hàng cột. */
const ROW_M = 1.2;
/** Mái chờm ra ngoài mặt cột (m). */
const EAVE_M = 0.1;
const THICKNESS_M = 0.2;
const MIN_AREA_M2 = 1;
/** Hai mép nhà gần nhau hơn mức này (m) coi là một đường khi chia ô. */
const GRID_M = 0.02;
/** Mái cùng tầng thấp hơn đỉnh cột quá mức này (m) là mái phụ cột đứng cạnh, không che đầu cột. */
const LOW_ROOF_M = 1;
/**
 * Pascal luôn đặt dưới tấm mái phẳng một vành tường cao 5 cm quanh mép (`WALL_PLATE`, `flat-roof-union.ts`): để vành mỏng
 * như gờ nhỏ nước và hạ mái chừng ấy, mặt dưới tấm vừa chạm đỉnh cột.
 */
const PLATE_M = 0.05;
const RIM_M = 0.02;

const boxOf = (node: PascalColumnNode): Box => {
  const [cos, sin] = [Math.abs(Math.cos(node.rotation)), Math.abs(Math.sin(node.rotation))];
  const [hx, hz] = [(node.width * cos + node.depth * sin) / 2, (node.width * sin + node.depth * cos) / 2];
  const [x, , z] = node.position;
  return { min: [x - hx, z - hz], max: [x + hx, z + hz] };
};

const gapOf = (a: Box, b: Box): number =>
  Math.hypot(...([0, 1] as const).map((k) => Math.max(0, a.min[k] - b.max[k], b.min[k] - a.max[k])));

const around = (boxes: readonly Box[], by = 0): Box => ({
  min: [Math.min(...boxes.map((b) => b.min[0])) - by, Math.min(...boxes.map((b) => b.min[1])) - by],
  max: [Math.max(...boxes.map((b) => b.max[0])) + by, Math.max(...boxes.map((b) => b.max[1])) + by],
});

/** Mặt bằng nhà của một tầng: phòng và tường cao hơn rào (lan can, rào không phải nhà). */
const planOf = (nodes: readonly PascalNode[], levelId: PascalNodeId): Outline[] =>
  nodes.flatMap((node): Outline[] => {
    if (node.parentId !== levelId) return [];
    if (node.type === 'zone') return [node.polygon];
    if (node.type !== 'wall' || node.visible === false || node.height * 1000 <= FENCE_MAX_MM) return [];
    const [length, half] = [Math.hypot(node.end[0] - node.start[0], node.end[1] - node.start[1]), node.thickness / 2];
    return length > 0 ? [[onWall(node, 0, half), onWall(node, length, half), onWall(node, length, -half), onWall(node, 0, -half)]] : [];
  });

export interface Side {
  readonly axis: 0 | 1;
  readonly end: 'min' | 'max';
}
export const SIDES: readonly Side[] = [{ axis: 0, end: 'min' }, { axis: 0, end: 'max' }, { axis: 1, end: 'min' }, { axis: 1, end: 'max' }];

/** Khoảng trống (m) từ một cạnh hộp thẳng ra tới mặt nhà, `Infinity` khi phía ấy không có nhà. */
const clearanceOf = (box: Box, { axis, end }: Side, plan: readonly Outline[]): number => {
  const [along, sign] = [axis === 0 ? 1 : 0, end === 'max' ? 1 : -1] as const;
  const beyond = (p: PascalPoint2): number => (p[axis] - box[end][axis]) * sign;
  return Math.min(
    Infinity,
    ...plan.flatMap((outline) => {
      const facing = clip(clip(clip(outline, beyond), (p) => p[along] - box.min[along] - GRID_M), (p) => box.max[along] - GRID_M - p[along]);
      return facing.length < 3 ? [] : facing.map(beyond);
    }),
  );
};

export const pushed = (box: Box, { axis, end }: Side, by: number): Box => {
  const corner: [number, number] = [...box[end]];
  corner[axis] += end === 'max' ? by : -by;
  return { ...box, [end]: corner };
};

/** Kéo hộp tới mặt nhà: hàng cột kéo cạnh dài phía gần nhà (cột lẻ: cạnh gần nhất), nhóm hai chiều chỉ khép khe hẹp. */
const reachHouse = (box: Box, single: boolean, plan: readonly Outline[]): Box => {
  const [width, depth] = [box.max[0] - box.min[0], box.max[1] - box.min[1]];
  const near = SIDES.map((side) => ({ side, clear: clearanceOf(box, side, plan) }));
  if (Math.min(width, depth) >= ROW_M) {
    return near.reduce((rest, { side, clear }) => (clear <= SNUG_M ? pushed(rest, side, clear) : rest), box);
  }
  const [first] = near.filter(({ side }) => single || side.axis === (width >= depth ? 1 : 0)).sort((a, b) => a.clear - b.clear);
  return first !== undefined && first.clear <= REACH_M ? pushed(box, first.side, first.clear) : box;
};

/** Phần của hộp thoả `keep`, chia thành các chữ nhật rời nhau theo lưới đỉnh của `outlines` (nhà xiên trục thì gần đúng theo ô). */
export const tilesOf = (box: Box, outlines: readonly Outline[], keep: (p: PascalPoint2) => boolean): Box[] => {
  const linesOf = (k: 0 | 1): number[] => {
    const inner = outlines.flatMap((outline) => outline.map((p) => p[k])).filter((v) => v > box.min[k] + GRID_M && v < box.max[k] - GRID_M);
    return [box.min[k], ...inner.sort((a, b) => a - b), box.max[k]].filter((v, i, all) => i === 0 || v - all[i - 1]! > GRID_M);
  };
  const [xs, zs] = [linesOf(0), linesOf(1)];
  const free = xs.slice(1).map((x, i) =>
    zs.slice(1).map((z, k) => keep([(x + xs[i]!) / 2, (z + zs[k]!) / 2])),
  );
  const pieces: Box[] = [];

  free.forEach((column, i) => column.forEach((open, k) => {
    if (!open) return;
    let [toI, toK] = [i + 1, k + 1];
    while (free[i]![toK] === true) toK += 1;
    while (free[toI]?.slice(k, toK).every(Boolean) === true) toI += 1;
    for (let a = i; a < toI; a += 1) free[a]!.fill(false, k, toK);
    pieces.push({ min: [xs[i]!, zs[k]!], max: [xs[toI]!, zs[toK]!] });
  }));
  return pieces;
};

/** Phần của hộp nằm ngoài mọi đa giác `taken`. */
const remainderOf = (box: Box, taken: readonly Outline[]): Box[] => {
  const outlines = taken.map((outline) => outline.map(([x, y]) => ({ x, y })));
  return tilesOf(box, taken, ([x, y]) => !outlines.some((outline) => insideOutline({ x, y }, outline)));
};

export const areaOf = ({ min, max }: Box): number => (max[0] - min[0]) * (max[1] - min[1]);

/**
 * Một tấm mái phẳng, mặt dưới ở `bottomM` trên sàn tầng. Mỗi chữ nhật một node mái: nhiều mặt mái phẳng trong một mái gặp
 * mái khác cùng tầng thì Pascal gộp bằng CSG mặt trùng nhau, có thể treo trang (`flat-roof-union.ts`).
 */
export const flatRoofNodes = (key: string, name: string, levelId: PascalNodeId, bottomM: number, { min, max }: Box, style: SceneStyle): PascalNode[] => {
  const roofId = toPascalId('roof', key);
  const common = { object: 'node', name, rotation: 0, metadata: { generated: 'part' } } as const;
  // Khai đủ trường hình học vì `setScene` không áp mặc định zod.
  const segment = {
    ...common,
    id: `rseg_${key}`,
    type: 'roof-segment',
    parentId: roofId,
    children: [],
    position: [0, 0, 0],
    roofType: 'flat',
    width: max[0] - min[0] - RIM_M,
    depth: max[1] - min[1] - RIM_M,
    wallHeight: 0,
    pitch: 0,
    wallThickness: RIM_M,
    deckThickness: PLATE_M + THICKNESS_M - 0.02,
    shingleThickness: 0.02,
    overhang: 0,
  };
  const roof = {
    ...common,
    ...flatRoofPaintOf(style),
    id: roofId,
    type: 'roof',
    parentId: levelId,
    children: [segment.id],
    position: [(min[0] + max[0]) / 2, bottomM - PLATE_M, (min[1] + max[1]) / 2],
  };
  return [roof, segment] as unknown as PascalNode[];
};

export const addCanopies = (
  nodes: Record<string, PascalNode>,
  style: SceneStyle,
  adopt: (parent: PascalNodeId, child: PascalNodeId) => void,
): void => {
  const all = Object.values(nodes);
  const levels = all.filter((node): node is PascalLevelNode => node.type === 'level');

  for (const level of levels) {
    const full = all.filter(
      (node): node is PascalColumnNode => node.type === 'column' && node.parentId === level.id && Math.abs(node.position[1] + node.height - level.height) < 1e-3,
    );
    if (full.length === 0) continue;
    const openSky = openSkyOf(nodes, level, level.height - LOW_ROOF_M);
    const columns = full.filter(({ position }) => openSky([position[0], position[2]])).map((node) => ({ node, box: boxOf(node) }));
    const plan = planOf(all, level.id);
    const taken = [...plan, ...levels.filter((other) => other.level > level.level).flatMap((other) => planOf(all, other.id))];

    while (columns.length > 0) {
      const group = columns.splice(0, 1);
      // Mảng dài thêm trong lúc duyệt: cột vừa nhận kéo theo cột gần nó.
      for (const { box } of group) {
        for (let i = columns.length - 1; i >= 0; i -= 1) if (gapOf(box, columns[i]!.box) <= SPAN_M) group.push(...columns.splice(i, 1));
      }
      const box = around(group.map((column) => column.box), EAVE_M);
      const single = group.length === 1;
      if (single && !SIDES.some((side) => clearanceOf(box, side, plan) <= REACH_M)) continue;
      const pieces = remainderOf(reachHouse(box, single, plan), taken);
      if (pieces.reduce((sum, piece) => sum + areaOf(piece), 0) < MIN_AREA_M2) continue;
      pieces.forEach((piece, i) => {
        const key = `${GENERATED_DRESS_PREFIX}canopy-${bodyOfPascalId(group[0]!.node.id)}-${i}`;
        for (const node of flatRoofNodes(key, 'Mái che', level.id, level.height, piece, style)) nodes[node.id] = node;
        adopt(level.id, toPascalId('roof', key));
      });
    }
  }
};
