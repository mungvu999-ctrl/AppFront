import type { DrawingSetView } from '@/api/schemas/drawingSet';
import type { SetBuilding } from '@/api/schemas/setBuilding';
import {
  ALIGNMENT_WARNING_THRESHOLD_MM,
  IDENTITY_TRANSFORM,
  MIN_MATCHED_AXES,
  alignFloors,
  applyFloorTransform,
  wallBoundsOf,
  type FloorTransform,
} from '@/domain/axes/alignFloors';
import { detectAxes } from '@/domain/axes/detect';
import type { SpatialGraph } from '@/domain/spatial/types';
import { millimetres } from '@/domain/units/types';

import { unfittedOpening } from './atticOpenings';
import type { PascalNode } from './types';

/** Độ dời chồng tầng tin được của máy chủ (NHA-11b): toạ độ tầng trên + `shiftMm` = toạ độ tầng `lowerId`. */
export interface StackShift {
  readonly lowerId: string;
  readonly shiftMm: { readonly x: number; readonly y: number };
}

/**
 * `stacking` của bộ (khoá = mã hình tầng trên) → mọi tầng trên bộ này PHỦ, theo id tầng: độ dời khi cặp `trusted`
 * (X-06 hay mục cũ → `null`, người dùng tự căn). Mục có `shiftMm` mà không `trusted` vẫn là `null`: chỉ `trusted`
 * quyết định. `null` vẫn phải giữ để bộ cũ hơn không lấp tầng mà bộ mới hơn đã phủ (`readStackShifts`). Hình không có
 * đích tầng (mặt cắt, hình đã rời bộ) bị bỏ. Độ dời làm tròn mm.
 */
export const stackShiftsOf = (
  views: readonly Pick<DrawingSetView, 'id' | 'target'>[],
  stacking: SetBuilding['stacking'],
): Map<string, StackShift | null> => {
  const floorOf = new Map(views.flatMap((view) => (view.target !== undefined && 'floorId' in view.target ? [[view.id, view.target.floorId]] : [])));
  const covered = new Map<string, StackShift | null>();

  for (const [upperRef, stack] of Object.entries(stacking ?? {})) {
    const upperId = floorOf.get(upperRef);
    if (upperId === undefined) continue;
    const lowerId = floorOf.get(stack.lowerRef);
    const shift = stack.trusted ? stack.shiftMm : undefined;
    covered.set(
      upperId,
      shift === undefined || lowerId === undefined ? null : { lowerId, shiftMm: { x: Math.round(shift.x), y: Math.round(shift.y) } },
    );
  }

  return covered;
};

/**
 * Các tầng nhà thật. Dòng mặt cắt cũng là một `level` trống ở cao độ 0, xếp sau tầng trên cùng: tính nó là tầng thì thang
 * tầng 1 nối vào nó thay vì tầng 2. Hai tầng nhà không chồng khoảng không của nhau, nên tầng trống có quá nửa chiều cao
 * nằm trong các tầng có nội dung (cộng lại) thì bị bỏ (nửa: chừa sai số cao độ của tầng chưa có bản vẽ).
 * Nền nâng cao thì phần chồng ít hơn, nên tầng trống xếp sau mà không cao hơn một tầng có nội dung cũng bị bỏ.
 */
export const storeysOf = (graph: SpatialGraph): SpatialGraph['levels'] => {
  const filled = new Set<string>([...graph.walls, ...graph.rooms, ...graph.furniture].map((item) => item.levelId));
  const drawn = graph.levels.filter((level) => filled.has(level.id));
  return graph.levels.filter(({ id, order, elevationMm: base, heightMm }) =>
    filled.has(id) || (!drawn.some((d) => d.order < order && d.elevationMm >= base) &&
    drawn.reduce((sum, d) => sum + Math.max(0, Math.min(base + heightMm, d.elevationMm + d.heightMm) - Math.max(base, d.elevationMm)), 0) <= heightMm / 2));
};

const isIdentity = ({ rotationDeg, translationMm }: FloorTransform): boolean =>
  rotationDeg === 0 && translationMm.x === 0 && translationMm.y === 0;

/**
 * Phép biến đổi hiển thị mỗi tầng (báo cáo 2.8.2): chỉ tầng căn được — đủ trục
 * khớp và sai lệch trong ngưỡng, hoặc thiếu trục nhưng dời theo tâm khung bao tường
 * (`method: 'bbox'`) — mới có mục; tầng gốc, tầng đã khớp sẵn hay
 * tầng không căn được thì vắng mặt, nghĩa là giữ nguyên toạ độ đã lưu.
 * Không đụng dữ liệu: kết quả chỉ để dựng cảnh 3D.
 */
export const floorDisplayTransformsOf = (
  graph: SpatialGraph,
  /** NHA-11b — độ dời chồng tầng tin được theo id tầng trên: thay phép tự đoán của tầng đó (xem `withStackShifts`). */
  stackShifts: ReadonlyMap<string, StackShift> = new Map(),
): ReadonlyMap<string, FloorTransform> => {
  const finite = (...values: number[]): boolean => values.every(Number.isFinite);
  const levels = graph.levels.filter((level) => finite(level.elevationMm, level.heightMm));
  const report = alignFloors(
    levels.map((level) => {
      const walls = graph.walls
        .filter(
          (wall) =>
            wall.levelId === level.id &&
            finite(wall.centreline.start.x, wall.centreline.start.y, wall.centreline.end.x, wall.centreline.end.y, wall.thicknessMm, wall.heightMm),
        )
        .map((wall) => ({
            id: wall.id,
            kind: 'loadBearing' as const, // detectAxes không đọc kind
            centreline: {
              start: { x: millimetres(wall.centreline.start.x), y: millimetres(wall.centreline.start.y) },
              end: { x: millimetres(wall.centreline.end.x), y: millimetres(wall.centreline.end.y) },
            },
            thicknessMm: millimetres(wall.thicknessMm),
            baseElevationMm: millimetres(level.elevationMm),
            topElevationMm: millimetres(level.elevationMm + wall.heightMm),
          }));
      return {
        levelId: level.id,
        name: level.name,
        floorElevationMm: millimetres(level.elevationMm),
        clearHeightMm: millimetres(level.heightMm),
        axes: detectAxes(walls),
        wallBoundsMm: wallBoundsOf(walls.map((wall) => wall.centreline)),
      };
    }),
  );
  const transforms = new Map<string, FloorTransform>();

  for (const floor of report.floors) {
    if (
      !floor.isBase &&
      !isIdentity(floor.transform) &&
      (floor.method === 'bbox' ||
        (floor.matchedAxisCount >= MIN_MATCHED_AXES && floor.maxResidualMm <= ALIGNMENT_WARNING_THRESHOLD_MM))
    ) {
      transforms.set(floor.levelId, floor.transform);
    }
  }

  return withStackShifts(transforms, levels, stackShifts);
};

/**
 * Tầng có độ dời chồng tầng tin được: phép căn = phép căn CUỐI của tầng dưới, sau khi dời `shiftMm`. Giải theo phụ
 * thuộc tầng dưới (đệ quy có nhớ), không theo `order`/cốt: tầng 3 nối theo tầng 2 dù danh sách tầng xếp thế nào.
 * Khoảng hở (tầng 3 tin được trên tầng 2, tầng 2 không tin): tầng 2 giữ phép tự đoán (hay nguyên vị trí), tầng 3 nối
 * theo đúng chỗ tầng 2 đang hiện — độ dời đo trên toạ độ bản vẽ tầng 2. Kết quả là phép đồng nhất thì tầng giữ nguyên
 * toạ độ (bỏ cả phép tự đoán). Tầng dưới không có trong đồ thị thì bỏ độ dời; vòng (không thể có từ máy chủ) cắt ở
 * tầng gặp lại. Chỉ hiển thị: không ghi gì vào dữ liệu tầng, nên chỉnh sửa của người dùng không bị đè.
 */
const withStackShifts = (
  transforms: ReadonlyMap<string, FloorTransform>,
  levels: SpatialGraph['levels'],
  stackShifts: ReadonlyMap<string, StackShift>,
): Map<string, FloorTransform> => {
  const known = new Set<string>(levels.map((level) => level.id));
  const resolved = new Map<string, FloorTransform | undefined>();
  const visiting = new Set<string>();
  const finalOf = (levelId: string): FloorTransform | undefined => {
    if (resolved.has(levelId)) return resolved.get(levelId);
    const stack = stackShifts.get(levelId);
    if (stack === undefined || !known.has(stack.lowerId) || visiting.has(levelId)) return transforms.get(levelId);
    visiting.add(levelId);
    const lower = finalOf(stack.lowerId) ?? IDENTITY_TRANSFORM;
    visiting.delete(levelId);
    const shift = { x: millimetres(stack.shiftMm.x), y: millimetres(stack.shiftMm.y) };
    const transform: FloorTransform = { ...lower, translationMm: applyFloorTransform(shift, lower) };
    const result = isIdentity(transform) ? undefined : transform;
    resolved.set(levelId, result);
    return result;
  };
  const out = new Map<string, FloorTransform>();

  for (const level of levels) {
    const transform = finalOf(level.id);
    if (transform !== undefined) out.set(level.id, transform);
  }

  return out;
};

/* -------------------------------------------------------------------------- */
/* Áp lên cảnh Pascal (chỉ hiển thị) và gỡ ra khi đọc về.                     */
/* -------------------------------------------------------------------------- */

/** Khoá trong `metadata.appfront` của node TẦNG; mọi con trực tiếp của tầng đi theo nó. */
export const FLOOR_TRANSFORM_KEY = 'floorTransform';

interface Rigid { readonly rotationDeg: number; readonly tx: number; readonly tz: number }
type Pt = readonly [number, number];
type AnyNode = Record<string, unknown> & { readonly id: string; readonly type: string };

const turn = ([x, z]: Pt, deg: number): [number, number] => {
  const rad = (deg * Math.PI) / 180;
  const c = Math.round(Math.cos(rad) * 1e12) / 1e12;
  const s = Math.round(Math.sin(rad) * 1e12) / 1e12;
  // Mặt bằng (x, y) ứng với Pascal (x, z); xoay ngược chiều kim đồng hồ trên mặt bằng.
  return [x * c - z * s + 0, x * s + z * c + 0];
};

const forwardPoint = (p: Pt, t: Rigid): [number, number] => {
  const [x, z] = turn(p, t.rotationDeg);
  return [x + t.tx, z + t.tz];
};

const inversePoint = ([x, z]: Pt, t: Rigid): [number, number] => turn([x - t.tx, z - t.tz], -t.rotationDeg);

const isPt = (v: unknown): v is Pt => Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number');
const isVec3 = (v: unknown): v is readonly [number, number, number] =>
  Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === 'number');

/**
 * Đưa một con trực tiếp của tầng qua phép biến đổi (hoặc phép ngược). Con của con
 * (ô mở trong tường, mặt mái, nhánh thang, đồ đặt trên đồ) mang toạ độ cục bộ nên đi theo cha.
 * Góc quay: mặt bằng +θ = yaw −θ (cùng quy ước `yawOf`).
 */
const moveNode = (node: AnyNode, t: Rigid, inverse: boolean): AnyNode => {
  const point = (p: Pt): [number, number] => (inverse ? inversePoint(p, t) : forwardPoint(p, t));
  const dYaw = ((inverse ? 1 : -1) * t.rotationDeg * Math.PI) / 180;
  const out: Record<string, unknown> = { ...node };

  for (const key of ['start', 'end'] as const) {
    if (isPt(node[key])) out[key] = point(node[key]);
  }
  for (const key of ['polygon'] as const) {
    if (Array.isArray(node[key]) && (node[key] as unknown[]).every(isPt)) out[key] = (node[key] as Pt[]).map(point);
  }
  if (Array.isArray(node.holes)) {
    out.holes = (node.holes as unknown[]).map((hole) => (Array.isArray(hole) && hole.every(isPt) ? hole.map(point) : hole));
  }
  if (isVec3(node.position)) {
    const [x, z] = point([node.position[0], node.position[2]]);
    out.position = [x, node.position[1], z];
  }
  // Chỉ dời (khung bao): giữ nguyên góc, kể cả dấu của -0, để lượt về khớp từng bit.
  if (t.rotationDeg === 0) return out as AnyNode;
  if (typeof node.rotation === 'number') out.rotation = node.rotation + dYaw;
  else if (isVec3(node.rotation)) out.rotation = [node.rotation[0], node.rotation[1] + dYaw, node.rotation[2]];

  return out as AnyNode;
};

const rigidOf = (transform: FloorTransform): Rigid => ({
  rotationDeg: transform.rotationDeg,
  tx: transform.translationMm.x / 1000,
  tz: transform.translationMm.y / 1000,
});

interface Corner {
  readonly x: number;
  readonly y: number;
}

/** Một điểm (mm) ở toạ độ riêng của tầng căn bằng `from`, đưa sang toạ độ riêng của tầng căn bằng `to`. */
export const pointBetweenFloors = (
  { x, y }: Corner,
  from: FloorTransform = IDENTITY_TRANSFORM,
  to: FloorTransform = IDENTITY_TRANSFORM,
): Corner => {
  const [px, py] = inversePoint(forwardPoint([x / 1000, y / 1000], rigidOf(from)), rigidOf(to)) as readonly [number, number];
  return { x: Math.round(px * 1000), y: Math.round(py * 1000) };
};

/** Hộp bao (mm) ở toạ độ riêng của tầng căn bằng `from`, đưa sang toạ độ riêng của tầng căn bằng `to`. */
export const boxBetweenFloors = <T extends { readonly min: Corner; readonly max: Corner }>(
  box: T,
  from: FloorTransform = IDENTITY_TRANSFORM,
  to: FloorTransform = IDENTITY_TRANSFORM,
): T => {
  if (from === to) return box;
  const [a, b] = [pointBetweenFloors(box.min, from, to), pointBetweenFloors(box.max, from, to)];
  return { ...box, min: { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) }, max: { x: Math.max(a.x, b.x), y: Math.max(a.y, b.y) } };
};

const readRigid = (level: AnyNode): Rigid | null => {
  const appfront = (level.metadata as { appfront?: Record<string, unknown> } | undefined)?.appfront;
  const value = appfront?.[FLOOR_TRANSFORM_KEY] as Rigid | undefined;
  return value !== undefined && typeof value.rotationDeg === 'number' ? value : null;
};

/** Khoá trong `metadata.appfront` của node MÁI: vị trí + góc đã lưu, trước khi căn. */
const STORED_POSE_KEY = 'storedPose';
const POSE_KEYS = ['position', 'rotation'] as const;

/**
 * Mái lưu nguyên số thực (`roofs.ts`, không làm tròn mm), mà `(x + t) − t` và `(r − π/2) + π/2`
 * lệch một ulp (NO-579). Lượt đi cất vị trí + góc đã lưu; lượt về trả đúng giá trị ấy cho trường
 * nào vẫn bằng kết quả căn của nó (mái không bị dời/xoay), trường đã đổi thì gỡ phép căn như thường.
 */
const moveChild = (node: AnyNode, t: Rigid, inverse: boolean): AnyNode => {
  const moved = moveNode(node, t, inverse);
  if (node.type !== 'roof') return moved;
  const metadata = (node.metadata ?? {}) as { appfront?: Record<string, unknown> };

  if (!inverse) {
    const stored = { position: node.position, rotation: node.rotation };
    return { ...moved, metadata: { ...metadata, appfront: { ...metadata.appfront, [STORED_POSE_KEY]: stored } } };
  }

  const appfront = { ...metadata.appfront };
  const stored = appfront[STORED_POSE_KEY] as Partial<Record<(typeof POSE_KEYS)[number], unknown>> | undefined;
  if (stored === undefined) return moved;
  delete appfront[STORED_POSE_KEY];
  const shown = moveNode({ ...node, ...stored }, t, false);
  const out: Record<string, unknown> = { ...moved, metadata: { ...metadata, appfront } };

  for (const key of POSE_KEYS) {
    if (stored[key] !== undefined && JSON.stringify(shown[key]) === JSON.stringify(node[key])) out[key] = stored[key];
  }

  return out as AnyNode;
};

const moveChildren = <N>(nodes: Record<string, N>, level: AnyNode, t: Rigid, inverse: boolean): void => {
  for (const childId of (level.children as readonly string[] | undefined) ?? []) {
    const child = nodes[childId] as AnyNode | undefined;
    if (child !== undefined) nodes[childId] = moveChild(child, t, inverse) as N;
  }
};

/**
 * Lượt đi: tầng căn được thì mọi con trực tiếp được xoay + dời, và phép biến đổi
 * ghi vào `metadata.appfront.floorTransform` của node tầng. Sửa tại chỗ `nodes`.
 */
export const applyFloorTransforms = <N>(
  nodes: Record<string, N>,
  transforms: ReadonlyMap<string, FloorTransform>,
  levelNodeIdOf: (levelId: string) => string,
): void => {
  for (const [levelId, transform] of transforms) {
    const levelNodeId = levelNodeIdOf(levelId);
    const level = nodes[levelNodeId] as AnyNode | undefined;
    if (level === undefined) continue;
    const rigid = rigidOf(transform);
    const metadata = (level.metadata ?? {}) as { appfront?: Record<string, unknown> };
    nodes[levelNodeId] = {
      ...level,
      metadata: { ...metadata, appfront: { ...metadata.appfront, [FLOOR_TRANSFORM_KEY]: rigid } },
    } as N;
    moveChildren(nodes, level, rigid, false);
  }
};

/**
 * Lượt về: gỡ phép biến đổi để dữ liệu ghi lại đúng toạ độ đã lưu. Con mới thêm
 * dưới tầng đã căn cũng được gỡ (người dùng vẽ nó trên toạ độ đã căn). Ô cửa thu nhỏ dưới mái dốc
 * (`atticOpenings.ts`) cũng chỉ để hiển thị nên trả lại số đo gốc ở đây.
 */
export const undoFloorTransforms = <S extends { readonly nodes: Record<string, unknown> }>(shown: S): S => {
  const fitted = Object.entries(shown.nodes).flatMap(([id, node]) => {
    const stored = unfittedOpening(node as PascalNode);
    return stored === node ? [] : [[id, stored] as const];
  });
  const scene = fitted.length === 0 ? shown : { ...shown, nodes: { ...shown.nodes, ...Object.fromEntries(fitted) } };
  const levels = Object.values(scene.nodes).filter(
    (node): node is AnyNode => (node as AnyNode | undefined)?.type === 'level' && readRigid(node as AnyNode) !== null,
  );
  if (levels.length === 0) return scene;
  const nodes = { ...scene.nodes };
  for (const level of levels) {
    moveChildren(nodes, level, readRigid(level)!, true);
    // Bỏ khoá sau khi gỡ để gọi lại không gỡ lần hai (fromPascal gỡ trước rồi toSpatialGraph gỡ tiếp).
    const metadata = level.metadata as { appfront: Record<string, unknown> };
    const appfront = { ...metadata.appfront };
    delete appfront[FLOOR_TRANSFORM_KEY];
    nodes[level.id] = { ...level, metadata: { ...metadata, appfront } };
  }
  return { ...scene, nodes };
};
