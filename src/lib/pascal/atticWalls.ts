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
import { clip, contains, highestOf, insideOf, onWall, rawPatchesOf, undersideAt, yOn, type RoofPatch } from './roofUnderside';
import type { SceneStyle } from './sceneStyles';
import type { PascalNode, PascalPoint2, PascalVec3, PascalWallNode, PascalZoneNode } from './types';

/** Tường nhô khỏi mặt dưới mái quá mức này (m) mới cắt; dưới mức này là sai số cốt mái và bề dày tường ở diềm. */
export const POKE_M = 0.4;
/** Cạnh cao của mái một dốc và mép mái bằng hay tựa vào tường cao hơn nó: tường ở dải này không tính là dưới mái. */
const ABUT_M = 0.15;
const SAMPLE_M = 0.1;

/** Đỉnh tường trong cảnh cao hơn `height` chừng này (m): tường đứng trên mặt sàn dày 5 cm, cộng 1 cm để không trùng mặt cắt. */
const FLOOR_M = 0.06;
/** Khe dưới mái từ mức này (m) mới nối tường lên. */
const GAP_M = 0.03;
/** Tường thấp hơn tầng quá mức này (m) là tường lửng, lan can: giữ nguyên. */
const LOW_M = 0.1;
/** Dải chặn chỗ không có mái chờm ra hai bên (m). */
const CAP_M = 0.02;
/** Dải chặn chồng lên mảng cắt theo mái ở mép mái (m). */
const LAP_M = 0.002;
/** Góc vát của tường còn chìa quá đầu trục chừng này (m) ngoài nửa bề dày. */
const CORNER_M = 0.3;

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

/** Có phòng của tầng cao hơn ngay trên tường (ở chỗ cách đầu tường `at`): mái ở đây là mái hiên, mái phụ, tường phải đỡ tầng trên. */
const carriesFloor = (wall: PascalWallNode, upper: readonly PascalZoneNode[], at = Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]) / 2): boolean => {
  const inside = ([x, z]: PascalPoint2, polygon: readonly PascalPoint2[]): boolean =>
    polygon.reduce((odd, a, i) => {
      const b = polygon[(i + 1) % polygon.length]!;
      return a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0] ? !odd : odd;
    }, false);
  return [1, -1].some((side) => upper.some((zone) => inside(onWall(wall, at, side * (wall.thickness / 2 + 0.08)), zone.polygon)));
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

/** Phần đa giác lồi phủ lên thân tường (nới `beyond` ở hai đầu); rỗng khi không phủ. */
const onBody = (wall: PascalWallNode, outline: readonly PascalPoint2[], beyond = wall.thickness / 2): PascalPoint2[] => {
  const length = Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]);
  const half = wall.thickness / 2;
  const body = [onWall(wall, -beyond, half), onWall(wall, length + beyond, half), onWall(wall, length + beyond, -half), onWall(wall, -beyond, -half)];
  const part = insideOf(outline).reduce<PascalPoint2[]>((rest, side) => clip(rest, side), body);
  return part.length >= 3 ? part : [];
};
const overWall = (wall: PascalWallNode, outline: readonly PascalPoint2[], beyond?: number): boolean => onBody(wall, outline, beyond).length > 0;

/** Tường ngoài nối lên mặt dưới mái thấp nhất trên đỉnh nó; `null` khi mái không hở. */
const raised = (wall: PascalWallNode, raw: readonly RoofPatch[], upper: readonly PascalZoneNode[]): PascalWallNode | null => {
  const top = wall.height + FLOOR_M;
  const [length, half] = [Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]), wall.thickness / 2];
  const from = (floor: number) => raw.flatMap((patch) => {
    const outline = clip(patch.outline, (p) => yOn(patch.plane, p) - floor);
    return outline.length >= 3 && overWall(wall, outline, half + CORNER_M) ? [{ ...patch, outline }] : [];
  });
  // Mái phẳng nằm sát đỉnh tường cũng là mái che nó, dù thấp hơn `top` vài cm: mái cao hơn nữa không kéo tường lên.
  const covers = from(wall.height - LOW_M);
  // Góc nhà nằm ngay ngoài đa giác phòng tầng trên: đỡ tầng trên hay không là theo thân tường sát trong góc.
  const corner = Math.min(wall.thickness, length / 2);
  const risesAt = (at: number, off: number): number => (carriesFloor(wall, upper, Math.min(length - corner, Math.max(corner, at))) ? Infinity : undersideAt(covers, onWall(wall, at, off)));

  const reach = length + 2 * (half + CORNER_M);
  const count = Math.ceil(reach / SAMPLE_M);
  const topAt = (at: number): number | null => {
    const heights = [half, 0, -half].map((off) => risesAt(at, off));
    return heights.every((y) => y >= top && y < Infinity) ? Math.max(...heights) : null;
  };
  const samples = Array.from({ length: count + 1 }, (_, i) => {
    const at = (i * reach) / count - half - CORNER_M;
    return { at, y: topAt(at) };
  });
  // Đỉnh thân lấy đúng chỗ mái cao nhất trên cả tường, kể cả hai đầu và nóc nằm giữa hai mẫu; chỗ mái thấp hơn đã có `roofCut` cắt.
  const covering = from(top);
  const roofTop = Math.max(-Infinity, ...covering.flatMap(({ plane, outline }) => onBody(wall, outline).map((p) => yOn(plane, p))));
  // Không mẫu nào trên thân hở lên mái (có tấm thấp hơn che hết, hay đang đỡ tầng trên) thì nối lên cũng bị cắt trọn.
  const open = samples.some(({ at, y }) => y !== null && at >= -half && at <= length + half);
  if (!open || roofTop - top < GAP_M) return null;

  /** Mép mái giữa một mẫu có mái và một mẫu không, lùi `LAP_M` vào phía có mái: hở dù nửa mm là chừa một màng tường cao tới `roofTop`. */
  const edgeOf = (roofed: number, bare: number): number =>
    Array.from({ length: 8 }).reduce<readonly [number, number]>(([a, b]) => (topAt((a + b) / 2) === null ? [a, (a + b) / 2] : [(a + b) / 2, b]), [roofed, bare])[0] + Math.sign(roofed - bare) * LAP_M;

  // Chỗ đỡ tầng trên hoặc không có mái phủ trọn bề dày: một dải ngang giữ đỉnh tường như cũ.
  const wide = half + CAP_M;
  const caps = samples.flatMap(({ at, y }, i) => {
    if (y !== null || (i > 0 && samples[i - 1]!.y === null)) return [];
    const next = samples.findIndex((sample, k) => k > i && sample.y !== null);
    const begin = i === 0 ? at - SAMPLE_M : edgeOf(samples[i - 1]!.at, at);
    const end = next < 0 ? reach + CAP_M : edgeOf(samples[next]!.at, samples[next - 1]!.at);
    return [([[begin, wide], [end, wide], [end, -wide], [begin, -wide]] as const).map(([s, off]): PascalVec3 => {
      const [x, z] = onWall(wall, s, off);
      return [x, top, z];
    })];
  });
  const patches = covering.map(({ plane, outline }) => outline.map((p): PascalVec3 => [p[0], yOn(plane, p), p[1]]));
  return { ...wall, roofTop: roofTop + CAP_M, roofCut: [...(wall.roofCut ?? []), ...patches, ...caps] };
};

/**
 * Nối tường ngoài lên mặt dưới mái dốc (DIEU-TRA-2712): mái đặt theo mép diềm nên ở đường tường nó đã cao hơn đỉnh tường,
 * từ ngoài nhìn vào thấy khe hở và khoang áp mái. Chỉ để hiển thị, `height` không đổi. Tường lửng, lan can, tường trong
 * nhà và tường đang đỡ sàn tầng trên giữ nguyên. Chạy sau `dressFacade`: luật mặt tiền đọc `roofCut` là
 * tường áp mái.
 */
export const closeRoofGaps = (nodes: Record<string, PascalNode>): void => {
  const levels = Object.values(nodes).filter((node) => node.type === 'level');
  for (const level of levels) {
    const raw = rawPatchesOf(nodes, level.id);
    if (raw.length === 0) continue;
    const above = new Set(levels.filter((other) => other.level > level.level).map((other) => other.id));
    const upper = Object.values(nodes).filter((node): node is PascalZoneNode => node.type === 'zone' && above.has(node.parentId ?? ''));
    for (const id of level.children) {
      const wall = nodes[id];
      if (wall?.type !== 'wall' || wall.visible === false || wall.curveOffset || wall.height < level.height - LOW_M) continue;
      if (wall.frontSide !== 'exterior' && wall.backSide !== 'exterior') continue;
      nodes[id] = raised(wall, raw, upper) ?? wall;
    }
  }
};
