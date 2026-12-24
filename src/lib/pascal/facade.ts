/**
 * MAU-01 — vật liệu điểm nhấn của mặt ngoài, chạy trên node đã dựng xong ở cuối `toPascalScene`:
 * ốp mặt ngoài tầng trệt (`groundWall`), cánh kính cho cửa lùa rộng (`wideDoorPanel`) và tấm nan gỗ đứng cạnh cửa sổ, cửa kính rộng tầng trên (`sidePanels`: lam gỗ, chớp gỗ mở).
 * Tách khỏi `toPascal.ts` vì tệp ấy ở trần độ dài. Phong cách không khai các khoá ấy: không đổi gì.
 */

import { GENERATED_DRESS_PREFIX } from './sceneDressing';
import { toPascalId } from './ids';
import { exteriorOf, type SceneStyle } from './sceneStyles';
import type { PascalFenceNode, PascalNode, PascalNodeId, PascalWallNode } from './types';

/** Cửa sổ từ bề rộng này (m) mới có tấm nan; hẹp hơn là cửa vệ sinh, cầu thang. */
const PANEL_WINDOW_MIN_M = 1;
/** Cửa lùa, cửa hai cánh từ bề rộng này (m) là cửa ra sân, ra ban công: cánh kính. Cửa gấp giữ ván (cửa xếp). */
const WIDE_DOOR_M = 1.6;
const PANEL_MIN_M = 0.35;
const PANEL_MAX_M = 0.9;
/** Hở giữa tấm nan với ô cửa kế bên và với góc nhà. */
const CLEAR_M = 0.12;

/** Đổi khe mặt ngoài của tường, cùng `styleSlots` của nó để lượt về không đọc thành người dùng sơn. */
const withGroundWall = (node: PascalWallNode, ground: string, styleWalls: ReadonlySet<string>): PascalWallNode => {
  const origin = node.metadata?.appfront;
  const styleSlots = origin?.fields?.['styleSlots'] as Readonly<Record<string, string>> | undefined;
  const facesOut = node.frontSide === 'exterior' || node.backSide === 'exterior';
  const exterior = node.slots?.['exterior'];

  if (!facesOut || exterior === undefined || !styleWalls.has(exterior)) return node;
  return {
    ...node,
    slots: { ...node.slots, exterior: ground },
    metadata: {
      ...node.metadata,
      ...(origin === undefined || styleSlots === undefined
        ? {}
        : { appfront: { ...origin, fields: { ...origin.fields, styleSlots: { ...styleSlots, exterior: ground } } } }),
    },
  };
};

/** Cửa kính rộng: cửa lùa hoặc cửa hai cánh từ `WIDE_DOOR_M`. */
const isWideDoor = (node: PascalNode): boolean =>
  node.type === 'door' && (node.doorType === 'sliding' || node.doorType === 'double') && node.width >= WIDE_DOOR_M;

interface Hole {
  readonly id: string;
  readonly panelled: boolean;
  readonly centre: number;
  readonly half: number;
  readonly bottom: number;
  readonly height: number;
}

/** Ô cửa của tường, theo khoảng cách tâm dọc tường. */
const holesOf = (wall: PascalWallNode, nodes: Readonly<Record<string, PascalNode>>): Hole[] =>
  wall.children
    .map((id) => nodes[id])
    .flatMap((child) =>
      child?.type === 'window' || child?.type === 'door'
        ? [{ id: child.id, panelled: isWideDoor(child) || (child.type === 'window' && child.width >= PANEL_WINDOW_MIN_M), centre: child.position[0], half: child.width / 2, bottom: child.position[1] - child.height / 2, height: child.height }]
        : [],
    )
    .sort((a, b) => a.centre - b.centre);

const panelNode = (
  wall: PascalWallNode,
  hole: Hole,
  [from, to]: readonly [number, number],
  side: 'l' | 'r',
  material: string,
): PascalFenceNode => {
  const [dx, dy] = [wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]];
  const length = Math.hypot(dx, dy);
  const outward = (wall.frontSide === 'exterior' ? 1 : -1) * (wall.thickness / 2 + 0.06);
  const at = (along: number): readonly [number, number] => [
    wall.start[0] + (dx / length) * along - (dy / length) * outward,
    wall.start[1] + (dy / length) * along + (dx / length) * outward,
  ];

  return {
    object: 'node',
    id: toPascalId('fence', `${GENERATED_DRESS_PREFIX}panel-${side}-${hole.id}`),
    type: 'fence',
    name: 'Lam gỗ mặt tiền',
    parentId: wall.parentId,
    start: at(from),
    end: at(to),
    height: hole.height,
    supportOffset: hole.bottom,
    thickness: 0.05,
    baseHeight: 0.05,
    topRailHeight: 0.06,
    // Kiểu `slat` nhân 0,3 / 0,55: nan 45 mm, tim cách tim 90 mm.
    postSpacing: 0.3,
    postSize: 0.082,
    slatGap: 0.05,
    groundClearance: 0,
    edgeInset: 0.015,
    postCap: 'none',
    baseStyle: 'grounded',
    showInfill: true,
    style: 'slat',
    slots: { posts: material, infill: material, base: material, rail: material },
    metadata: { generated: 'part' },
  };
};

/** Tấm nan cạnh từng ô cửa rộng của một tường ngoài thẳng; chỗ trống giữa hai ô thì mỗi ô lấy nửa. */
const panelsOf = (wall: PascalWallNode, nodes: Readonly<Record<string, PascalNode>>, material: string): PascalFenceNode[] => {
  const length = Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]);
  const facesOut = (wall.frontSide === 'exterior') !== (wall.backSide === 'exterior');

  if (!facesOut || wall.curveOffset || wall.visible === false || !(length > 0)) return [];
  const holes = holesOf(wall, nodes);

  return holes.flatMap((hole, index) => {
    if (!hole.panelled) return [];
    const [left, right] = [hole.centre - hole.half, hole.centre + hole.half];
    const [before, after] = [holes[index - 1], holes[index + 1]];
    const low = before === undefined ? CLEAR_M : (before.centre + before.half + left) / 2 + CLEAR_M / 2;
    const high = after === undefined ? length - CLEAR_M : (after.centre - after.half + right) / 2 - CLEAR_M / 2;
    const [hasLeft, hasRight] = [left - low >= PANEL_MIN_M, high - right >= PANEL_MIN_M];
    // Hai bên cùng đủ chỗ thì hai tấm bằng nhau; một bên hẹp thì chỉ đặt bên kia.
    const wide = Math.min(PANEL_MAX_M, hasLeft ? left - low : Infinity, hasRight ? high - right : Infinity);

    return [
      ...(hasLeft ? [panelNode(wall, hole, [left - wide, left], 'l', material)] : []),
      ...(hasRight ? [panelNode(wall, hole, [right, right + wide], 'r', material)] : []),
    ];
  });
};

/**
 * Áp điểm nhấn lên bản đồ node của cảnh (thay node tại chỗ như `applyBuildx`). `groundNodeId` = tầng thấp nhất;
 * nhà một tầng thì tầng ấy cũng nhận tấm nan. Ốp tường sau lô gia chỉ ở tầng trên: tầng trệt về màu tường.
 */
export const dressFacade = (
  nodes: Record<string, PascalNode>,
  style: SceneStyle,
  groundNodeId: PascalNodeId | undefined,
  adopt: (parent: PascalNodeId, child: PascalNodeId) => void,
): void => {
  const { groundWall, recessWall, sidePanels, wideDoorPanel } = exteriorOf(style);
  const walls = Object.values(nodes).filter((node): node is PascalWallNode => node.type === 'wall');
  const single = walls.every((wall) => wall.parentId === groundNodeId);
  const styleWalls = new Set([style.wall.exterior, ...(recessWall === undefined ? [] : [recessWall])]);

  for (const wall of walls) {
    const ground = wall.parentId === groundNodeId;
    if (ground && (groundWall !== undefined || recessWall !== undefined)) {
      nodes[wall.id] = withGroundWall(wall, groundWall ?? style.wall.exterior, styleWalls);
    }
    if (wideDoorPanel !== undefined && (wall.frontSide === 'exterior' || wall.backSide === 'exterior')) {
      for (const id of wall.children) {
        const door = nodes[id];
        if (door?.type === 'door' && isWideDoor(door)) nodes[id] = { ...door, slots: { ...door.slots, panel: wideDoorPanel } };
      }
    }
    if (sidePanels === undefined || (ground && !single) || wall.parentId === null || wall.roofCut !== undefined) continue;
    for (const panel of panelsOf(wall, nodes, sidePanels)) {
      nodes[panel.id] = panel;
      adopt(wall.parentId, panel.id);
    }
  }
};
