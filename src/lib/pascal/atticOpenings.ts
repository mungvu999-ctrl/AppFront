/**
 * APMAI-01 — ô cửa của tường tầng áp mái đã bị mái cắt (`atticWalls.ts`), chỉ để hiển thị:
 * - tường hồi: ô vướng dốc mái thu về hình chữ nhật lớn nhất còn lọt dưới mái; số đo gốc nằm ở `fields.roofFit` và lượt
 *   về trả lại chúng khi người dùng chưa sửa ô (`undoFloorTransforms`);
 * - tường hồi trùng mảng hồi của khối mái (Pascal bịt kín tam giác đầu hồi): mảng ấy khoét theo ô cửa (`shellHoles`);
 * - tường nấp sau dốc mái (Mansard): cửa sổ tường ẩn đi, một mái cửa sổ (`dormer` của Pascal) nhô ra khỏi dốc mang bản
 *   sao của nó. Mái cửa sổ sinh lại mỗi lần nạp, không lưu.
 */

import { sameValue } from './diff';
import { bodyOfPascalId, toPascalId } from './ids';
import { contains, onWall, undersideAt, type RoofPatch } from './roofUnderside';
import { GENERATED_DRESS_PREFIX, SCENE_MATERIALS } from './sceneDressing';
import { SCENE_STYLE_MATERIALS, type SceneStyle } from './sceneStyles';
import type { PascalDoorNode, PascalDormerNode, PascalNode, RoofShellHole, PascalWallNode, PascalWindowNode } from './types';

type Hole = PascalDoorNode | PascalWindowNode;

/** Tường còn lại giữa ô cửa và mặt dưới mái (m). */
const HEAD_CLEAR_M = 0.08;
const STEP_M = 0.05;
/** Ô nhỏ hơn (m) không còn là cửa. */
const MIN_HOLE_M = 0.4;
/** Thu ô mà mất quá nửa diện tích thì ô thuộc về mái cửa sổ, không phải tường hồi. */
const KEEP_AREA = 0.5;
/** Dốc mái thoải hơn mức này (tang của góc) thì mái cửa sổ thành cái hộp dài: không dựng. */
const DORMER_MIN_SLOPE = 1;
/** Cỡ mái cửa sổ (m): tường hai bên và trên ô cửa, mái tam giác nhỏ, phần nhô khỏi diềm. */
const DORMER = { side: 0.15, head: 0.12, roof: 0.35, proud: 0.02 } as const;

type HoleSize = Pick<Hole, 'position' | 'width' | 'height'>;

/** Ô cửa đã thu nhỏ khi vẽ trở về số đo gốc, chừng nào người dùng chưa dời hay kéo nó; node khác trả về y nguyên. */
export const unfittedOpening = (node: PascalNode | undefined): PascalNode | undefined => {
  if (node?.type !== 'door' && node?.type !== 'window') return node;
  const fit = node.metadata?.appfront?.fields?.['roofFit'] as { readonly stored: HoleSize; readonly shown: HoleSize } | undefined;
  if (fit === undefined || !sameValue(fit.shown, { position: node.position, width: node.width, height: node.height })) return node;
  return { ...node, ...fit.stored };
};

/** Hình chữ nhật lớn nhất giữ nguyên bậu cửa mà lọt dưới mái, hoặc `null`. */
const fitUnder = (hole: Hole, topAt: (along: number) => number): HoleSize | null => {
  const [left, sill] = [hole.position[0] - hole.width / 2, hole.position[1] - hole.height / 2];
  const count = Math.round(hole.width / STEP_M);
  const step = hole.width / count;
  const tops = Array.from({ length: count + 1 }, (_, i) => topAt(left + i * step) - sill - HEAD_CLEAR_M);
  if (tops.every((top) => top >= hole.height)) return hole;
  let best: { readonly from: number; readonly to: number; readonly height: number } | null = null;

  for (let height = hole.height; height >= MIN_HOLE_M; height -= STEP_M) {
    let from = 0;
    for (let i = 0; i <= count + 1; i += 1) {
      if (i <= count && tops[i]! >= height) continue;
      const width = (i - 1 - from) * step;
      if (width >= MIN_HOLE_M && (best === null || width * height > (best.to - best.from) * step * best.height)) best = { from, to: i - 1, height };
      from = i + 1;
    }
  }
  if (best === null) return null;
  return {
    position: [left + ((best.from + best.to) / 2) * step, sill + best.height / 2, hole.position[2]],
    width: (best.to - best.from) * step,
    height: best.height,
  };
};

/** Vật liệu của một khe tường theo cách mái đọc: vật liệu cảnh vào nguyên khối, vật liệu thư viện theo mã. */
const wallPaintOf = (ref: string | undefined, style: SceneStyle): Readonly<Record<string, unknown>> => {
  if (ref === undefined) return {};
  const own = [...SCENE_MATERIALS, ...SCENE_STYLE_MATERIALS, ...(style.materials ?? [])].find((material) => `scene:${material.id}` === ref);
  return own === undefined ? { wallMaterialPreset: ref } : { wallMaterial: { id: own.id, ...own.material } };
};

/** Mái cửa sổ cho một cửa sổ mà dốc mái che mất, hoặc `null` khi tường không quay ra phía dốc ấy. */
const dormerOf = (
  wall: PascalWallNode,
  hole: PascalWindowNode,
  patches: readonly RoofPatch[],
  nodes: Readonly<Record<string, PascalNode>>,
  style: SceneStyle,
): readonly [PascalDormerNode, PascalWindowNode] | null => {
  const facing = wall.frontSide === 'exterior' ? 1 : wall.backSide === 'exterior' ? -1 : 0;
  if (facing === 0) return null;
  const at = onWall(wall, hole.position[0]);
  const face = onWall(wall, hole.position[0], facing * (wall.thickness / 2));
  const out = [(face[0] - at[0]) / (wall.thickness / 2), (face[1] - at[1]) / (wall.thickness / 2)] as const;
  const host = patches.find(({ plane: [a, b], outline }) => {
    const slope = Math.hypot(a, b);
    return slope >= DORMER_MIN_SLOPE && -(a * out[0] + b * out[1]) / slope > 0.99 && contains(outline, at);
  });
  if (host === undefined) return null;

  const { segment, origin, yaw, plane: [a, b, c] } = host;
  const slope = Math.hypot(a, b);
  // Hệ của mặt mái: `down` là hướng xuống dốc, `s` là khoảng cách dọc hướng ấy tính từ gốc mặt mái.
  const local = ([x, z]: readonly [number, number]) => {
    const [dx, dz] = [x - origin[0], z - origin[2]];
    return [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)] as const;
  };
  const turned = local([origin[0] - a / slope, origin[2] - b / slope]);
  const down = [Math.round(turned[0]), Math.round(turned[1])] as const;
  const [across, centre] = [local(at)[0] * down[1] - local(at)[1] * down[0], local(at)[0] * down[0] + local(at)[1] * down[1]];
  const deck = segment.wallThickness / 2 + segment.overhang * Math.cos((segment.pitch * Math.PI) / 180);
  const eave = (down[0] === 0 ? segment.depth : segment.width) / 2 + deck;
  const skin = (segment.deckThickness + segment.shingleThickness) * Math.hypot(1, slope);
  const surface = a * at[0] + b * at[1] + c + skin;
  const sill = hole.position[1] - hole.height / 2;
  const top = hole.position[1] + hole.height / 2 + DORMER.head;
  // Mặt trước ở mép ngoài cùng trong hai mép: mặt ngoài tường, và chỗ mặt mái xuống tới bậu cửa (không quá diềm).
  const front = Math.max(centre + wall.thickness / 2, Math.min(eave, centre + (surface - sill) / slope)) + DORMER.proud;
  const back = centre + (surface - top - DORMER.roof) / slope;
  const id = `${GENERATED_DRESS_PREFIX}dormer-${bodyOfPascalId(hole.id)}`;
  const roof = nodes[segment.parentId ?? ''] as unknown as Readonly<Record<string, unknown>> | undefined;
  const middle = (front + back) / 2;
  const dormer = {
    object: 'node',
    id: toPascalId('dormer', id),
    type: 'dormer',
    name: 'Mái cửa sổ',
    parentId: segment.id,
    roofSegmentId: segment.id,
    children: [toPascalId('window', id)],
    position: [across * down[1] + middle * down[0], top - origin[1], -across * down[0] + middle * down[1]],
    rotation: Math.atan2(down[0], down[1]),
    width: hole.width + 2 * DORMER.side,
    depth: front - back,
    height: 0,
    roofType: 'gable',
    roofHeight: DORMER.roof,
    shedHighSide: 'back',
    wallSkirtHeight: top - sill + DORMER.side,
    windowOffsetY: 0,
    ...Object.fromEntries(['material', 'materialPreset', 'topMaterial', 'topMaterialPreset'].flatMap((key) => (roof?.[key] === undefined ? [] : [[key, roof[key]]]))),
    ...wallPaintOf(wall.slots?.['exterior'], style),
    metadata: { generated: 'part' },
  } as unknown as PascalDormerNode;
  // Cửa sổ của mái cửa sổ không mang `wallId`: Pascal đọc chủ của nó qua `dormerId`.
  const window: Record<string, unknown> = {
    ...hole,
    id: toPascalId('window', id),
    parentId: dormer.id,
    dormerId: dormer.id,
    dormerFace: 'front',
    position: [0, hole.position[1] - top, 0],
    metadata: { generated: 'part' },
  };
  delete window.wallId;

  return front - back > 0 ? [dormer, window as unknown as PascalWindowNode] : null;
};

/** Ô cửa trong hệ của mặt mái mà mảng tường hồi của mái bịt mất, hoặc `null` khi tường chéo với mái. */
const shellHoleOf = (wall: PascalWallNode, hole: Hole, { origin, yaw }: RoofPatch): RoofShellHole | null => {
  const [dx, dz] = onWall(wall, hole.position[0]).map((v, i) => v - origin[i * 2]!) as [number, number];
  const turned = Math.atan2(wall.end[1] - wall.start[1], wall.end[0] - wall.start[0]) + yaw;
  const [along, across] = [Math.abs(Math.cos(turned)), Math.abs(Math.sin(turned))];
  if (Math.max(along, across) < 0.999) return null;
  const deep = wall.thickness + 0.2;
  return {
    center: [dx * Math.cos(yaw) - dz * Math.sin(yaw), hole.position[1] - origin[1], dx * Math.sin(yaw) + dz * Math.cos(yaw)],
    size: along > across ? [hole.width, hole.height, deep] : [deep, hole.height, hole.width],
  };
};

/** Node thay thế cho các ô cửa của một tường đã cắt, cùng mái cửa sổ sinh thêm và mặt mái mang chúng. */
export const atticOpeningsOf = (
  wall: PascalWallNode,
  patches: readonly RoofPatch[],
  nodes: Readonly<Record<string, PascalNode>>,
  style: SceneStyle,
): PascalNode[] => {
  const out: PascalNode[] = [];
  const hosted = new Map<string, readonly string[]>();
  const topAt = (along: number): number => Math.min(...[-0.5, 0.5].map((side) => undersideAt(patches, onWall(wall, along, side * wall.thickness))));

  for (const id of wall.children) {
    const hole = nodes[id];
    if (hole?.type !== 'door' && hole?.type !== 'window') continue;
    const fit = fitUnder(hole, topAt);
    if (fit === hole) continue;
    const enough = fit !== null && fit.width * fit.height >= KEEP_AREA * hole.width * hole.height;
    const dormer = enough || hole.type === 'door' ? null : dormerOf(wall, hole, patches, nodes, style);

    if (dormer !== null) {
      const host = dormer[0].roofSegmentId;
      hosted.set(host, [...(hosted.get(host) ?? []), dormer[0].id]);
      out.push({ ...hole, visible: false }, ...dormer);
    } else if (fit === null) out.push({ ...hole, visible: false });
    else {
      const origin = hole.metadata?.appfront;
      const stored = { position: hole.position, width: hole.width, height: hole.height };
      const fields = { ...origin?.fields, roofFit: { stored, shown: fit } };
      out.push({ ...hole, ...fit, metadata: { ...hole.metadata, ...(origin === undefined ? {} : { appfront: { ...origin, fields } }) } });
    }
  }
  const holes = wall.children.map((id) => out.find((node) => node.id === id) ?? nodes[id]);
  const segments = new Map(patches.map((patch) => [patch.segment.id, patch]));
  for (const [id, patch] of segments) {
    const segment = nodes[id];
    if (segment?.type !== 'roof-segment') continue;
    const dormers = hosted.get(id) ?? [];
    // Mái một dốc ghép không có mảng tường của riêng nó (`shouldIncludeRoofSegmentWallShell`).
    const shell = patch.segment.roofType === 'shed' ? [] : holes.flatMap((hole) =>
      (hole?.type === 'window' || hole?.type === 'door') && hole.visible !== false && patches.some((other) => other.segment.id === id && contains(other.outline, onWall(wall, hole.position[0])))
        ? (shellHoleOf(wall, hole, patch) ?? [])
        : []);
    if (dormers.length + shell.length === 0) continue;
    out.push({ ...segment, children: [...segment.children, ...dormers], ...(shell.length === 0 ? {} : { shellHoles: [...(segment.shellHoles ?? []), ...shell] }) });
  }
  return out;
};
