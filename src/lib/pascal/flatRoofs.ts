/**
 * Mái bằng cho phòng tầng trên cùng không có mái (DIEU-TRA-2712): tum, phòng trên sân thượng. Máy chủ trả tấm mái của
 * tầng dưới (chạy ngay dưới sàn sân thượng) mà không trả tấm che tum, nên trong cảnh tum hở trời. Là phần sinh ra
 * (`roof_DRESS-flatRoof-…`) như mái che trên cột: dựng lại mỗi lần nạp, không bao giờ lưu, không báo là mái của bản vẽ.
 * Chỉ thêm khi bản vẽ CÓ mái ở tầng dưới ngay dưới phòng: nhà không có mái nào (căn hộ, hồ sơ cũ) thì để nguyên.
 * shortcut: sửa hay dời tấm mái trong Pascal không lưu (xoá thì nhớ); cần sửa được thì máy chủ phải trả mái ấy thành `Roof`.
 */

import { areaOf, type Box, flatRoofNodes, type Outline, pushed, type Side, SIDES, tilesOf } from './canopy';
import { bodyOfPascalId, toPascalId } from './ids';
import { contains, onWall, rawPatchesOf, yOn } from './roofUnderside';
import { FLAT_ROOF_PREFIX, interiorPointOf } from './sceneDressing';
import type { SceneStyle } from './sceneStyles';
import { insideOutline } from './swingDirection';
import type { PascalLevelNode, PascalNode, PascalNodeId, PascalPoint2, PascalWallNode, PascalZoneNode } from './types';
import { isVoidRoom } from './voidFloors';

/** Trường của zone: mọi node mái đang che phòng. Mất một cái là người dùng đã xoá mái ở đây (`toSpatial`). */
export const ROOF_IDS_FIELD = 'roofIds';

/** Tường thấp hơn tầng quá mức này (m) không đỡ mái: lan can, tường lửng. */
const LOW_WALL_M = 0.1;
/** Phòng kín khi từ phần này của chu vi có tường cao hết tầng hoặc giáp phòng trong nhà khác. */
const ENCLOSED = 0.85;
/** Mái đã che quá phần này của phòng thì không thêm. */
const COVERED = 0.1;
/** Phòng đứng trên mái tầng dưới khi mái ấy chạy dưới từ phần này của phòng. */
const ON_ROOF = 0.5;
/** Tấm mái chờm qua mặt ngoài tường (m), khép luôn khe giữa mép phòng và mặt tường. */
const EAVE_M = 0.05;
/** Từ mép phòng ra ngoài chừng này (m) là gặp tường hoặc phòng bên cạnh. */
const REACH_M = 0.3;
const STEP_M = 0.25;
/** Mái tầng dưới nhô cao hơn sàn tầng trên quá mức này (m) là đang che chính tầng trên. */
const PIERCE_M = 0.5;
const MIN_AREA_M2 = 1;
/** Bước dò mặt ngoài tường khi kéo tấm mái ra (m). */
const GROW_M = 0.05;

const inside = ([x, y]: PascalPoint2, outline: Outline): boolean => insideOutline({ x, y }, outline.map(([px, py]) => ({ x: px, y: py })));

const boundsOf = (outline: Outline): Box => {
  const [xs, zs] = [outline.map(([x]) => x), outline.map(([, z]) => z)];
  return { min: [Math.min(...xs), Math.min(...zs)], max: [Math.max(...xs), Math.max(...zs)] };
};

const outlineOf = ({ min, max }: Box): Outline => [min, [max[0], min[1]], max, [min[0], max[1]]];

/** Thân tường nới ra bốn phía `by`; hai đầu thêm nửa bề dày cho kín góc nhà. */
const bodyOf = (wall: PascalWallNode, by: number): Outline => {
  const half = wall.thickness / 2 + by;
  const length = Math.hypot(wall.end[0] - wall.start[0], wall.end[1] - wall.start[1]);
  return length < 1e-6 ? [] : [onWall(wall, -half, half), onWall(wall, length + half, half), onWall(wall, length + half, -half), onWall(wall, -half, -half)];
};

/** Kéo từng cạnh hộp ra hết bề dày tường ngoài; cạnh giáp phòng hay tấm khác (`others`) thì giữ. */
const grown = (box: Box, bodies: readonly Outline[], others: readonly Outline[]): Box =>
  SIDES.reduce((rest, side: Side) => {
    const { axis, end } = side;
    const along = axis === 0 ? 1 : 0;
    const probes = (by: number): PascalPoint2[] =>
      [0.02, 0.25, 0.5, 0.75, 0.98].map((t) => {
        const across = box[end][axis] + (end === 'max' ? by : -by);
        const s = box.min[along] + (box.max[along] - box.min[along]) * t;
        return axis === 0 ? [across, s] : [s, across];
      });
    if (probes(GROW_M).some((p) => others.some((o) => inside(p, o)))) return rest;
    const steps = Array.from({ length: Math.round(REACH_M / GROW_M) }, (_, i) => (i + 1) * GROW_M);
    const by = steps.filter((d) => probes(d).filter((p) => bodies.some((body) => contains(body, p))).length >= 3).at(-1) ?? 0;
    return pushed(rest, side, by);
  }, box);

/** Điểm rải đều dọc chu vi, đẩy ra ngoài `REACH_M`. */
const rimOf = (outline: Outline): PascalPoint2[] =>
  outline.flatMap((a, i) => {
    const b = outline[(i + 1) % outline.length]!;
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 1e-6) return [];
    const [ux, uz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
    const sign = inside([(a[0] + b[0]) / 2 + uz * 0.01, (a[1] + b[1]) / 2 - ux * 0.01], outline) ? -1 : 1;
    return Array.from({ length: Math.ceil(length / STEP_M) }, (_, k): PascalPoint2 => {
      const s = Math.min(length, (k + 0.5) * STEP_M);
      return [a[0] + ux * s + uz * sign * REACH_M, a[1] + uz * s - ux * sign * REACH_M];
    });
  });

/** Lưới điểm trong phòng. */
const gridOf = (outline: Outline): PascalPoint2[] => {
  const { min, max } = boundsOf(outline);
  const points: PascalPoint2[] = [interiorPointOf(outline)];
  for (let x = min[0] + STEP_M / 2; x < max[0]; x += STEP_M) {
    for (let z = min[1] + STEP_M / 2; z < max[1]; z += STEP_M) if (inside([x, z], outline)) points.push([x, z]);
  }
  return points;
};

const fieldsOf = (zone: PascalZoneNode): Readonly<Record<string, unknown>> => zone.metadata?.appfront?.fields ?? {};
const stringsOf = (value: unknown): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);
/** Mái của tầng NGAY dưới chạy dưới phòng, và mọi mái tầng dưới nằm hẳn dưới sàn tầng trên cùng (không phải mái dốc đang chụp cả tầng ấy). */
const sitsOnRoof = (points: readonly PascalPoint2[], nodes: Readonly<Record<string, PascalNode>>, below: readonly PascalLevelNode[], top: PascalLevelNode): boolean => {
  let floor = -top.baseElevation;
  const patches = [...below].reverse().flatMap((level) => {
    const base = floor - level.height;
    floor = base - level.baseElevation;
    return rawPatchesOf(nodes, level.id).map(({ plane, outline }) => ({ level, outline, topAt: (p: PascalPoint2) => base + yOn(plane, p) }));
  });
  const under = points.map((p) => patches.filter(({ outline }) => contains(outline, p)));
  const seated = under.filter((roofs) => roofs.some(({ level }) => level === below.at(-1)));
  return seated.length >= ON_ROOF * points.length && under.every((roofs, i) => roofs.every(({ topAt }) => topAt(points[i]!) <= PIERCE_M));
};

/** Khai trên zone: tấm sinh ra (`dressIds`, xoá thì nhớ) và mái của bản vẽ đang che phòng. */
const declare = (nodes: Record<string, PascalNode>, zone: PascalZoneNode, dressIds: readonly string[], roofIds: readonly string[]): void => {
  const origin = zone.metadata?.appfront;
  if (origin === undefined) return;
  const fields = { ...origin.fields, dressIds: [...stringsOf(origin.fields?.['dressIds']), ...dressIds], [ROOF_IDS_FIELD]: roofIds };
  nodes[zone.id] = { ...zone, metadata: { ...zone.metadata, appfront: { ...origin, fields } } };
};

/** Phòng trong nhà (không có trần là sân lát decking, `ceilingNodesOf`) của tầng trên cùng, kín bốn phía bằng tường cao hết tầng, đứng trên mái của tầng dưới. */
const candidatesOf = (nodes: Readonly<Record<string, PascalNode>>, levels: readonly PascalLevelNode[], top: PascalLevelNode, walls: readonly PascalWallNode[]) => {
  const bodies = walls.map((wall) => bodyOf(wall, REACH_M));
  const rooms = Object.values(nodes).filter(
    (node): node is PascalZoneNode =>
      node.type === 'zone' && node.parentId === top.id && fieldsOf(node)['usage'] !== 'loggia' && !isVoidRoom(node) && nodes[toPascalId('ceiling', bodyOfPascalId(node.id))] !== undefined,
  );
  return rooms.flatMap((zone) => {
    const rim = rimOf(zone.polygon);
    const shut = rim.filter((p) => bodies.some((body) => contains(body, p)) || rooms.some((other) => other !== zone && inside(p, other.polygon)));
    const points = gridOf(zone.polygon);
    return shut.length >= ENCLOSED * rim.length && sitsOnRoof(points, nodes, levels.slice(0, -1), top) ? [{ zone, points }] : [];
  });
};

/** Thêm mái bằng tại chỗ trên `nodes` (`storeys`: tầng nhà thật, không kể dòng mặt cắt); chạy trên cảnh đã khớp tầng, sau `addCanopies`. */
export const addFlatRoofs = (nodes: Record<string, PascalNode>, style: SceneStyle, adopt: (parent: PascalNodeId, child: PascalNodeId) => void, storeys: ReadonlySet<PascalNodeId>): void => {
  const levels = Object.values(nodes).filter((node): node is PascalLevelNode => node.type === 'level' && storeys.has(node.id)).sort((a, b) => a.level - b.level);
  const top = levels.at(-1);
  if (top === undefined || levels.length < 2) return;
  const walls = Object.values(nodes).filter(
    (node): node is PascalWallNode => node.type === 'wall' && node.parentId === top.id && node.visible !== false && node.height >= top.height - LOW_WALL_M,
  );
  const bodies = walls.map((wall) => bodyOf(wall, EAVE_M));
  const own = rawPatchesOf(nodes, top.id);
  const taken: Outline[] = own.map(({ outline }) => outline);

  const rooms = candidatesOf(nodes, levels, top, walls);
  for (const { zone, points } of rooms) {
    const over = own.filter(({ outline }) => points.some((p) => contains(outline, p)));
    if (points.filter((p) => over.some(({ outline }) => contains(outline, p))).length > COVERED * points.length) {
      declare(nodes, zone, [], [...new Set(over.flatMap(({ segment }) => segment.parentId ?? []))]);
      continue;
    }
    const off = stringsOf(fieldsOf(zone)['dressingOff']);
    const key = `${FLAT_ROOF_PREFIX}${bodyOfPascalId(zone.id)}`;
    if (off.includes(key)) continue;
    const tiles = tilesOf(boundsOf(zone.polygon), [zone.polygon, ...taken], (p) => inside(p, zone.polygon) && !taken.some((o) => inside(p, o)));
    const beside = [...taken, ...rooms.filter((room) => room.zone !== zone).map((room) => room.zone.polygon)];
    const pieces = tiles.map((tile) => grown(tile, bodies, [...beside, ...tiles.filter((other) => other !== tile).map(outlineOf)]));
    if (pieces.reduce((sum, piece) => sum + areaOf(piece), 0) < MIN_AREA_M2) continue;
    const kept = pieces.map((piece, i) => ({ id: `${key}-${i}`, piece })).filter(({ id }) => !off.includes(id));
    for (const { id, piece } of kept) {
      for (const node of flatRoofNodes(id, 'Mái bằng', top.id, top.height, piece, style)) nodes[node.id] = node;
      adopt(top.id, toPascalId('roof', id));
    }
    taken.push(...pieces.map(outlineOf));
    declare(nodes, zone, kept.map(({ id }) => id), []);
  }
};
