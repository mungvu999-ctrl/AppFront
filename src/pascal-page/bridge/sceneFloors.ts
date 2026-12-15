import type { SpatialGraph } from '@/domain/spatial/types';
import { toPascalId } from '@/lib/pascal/ids';
import type { PascalNode, PascalNodeId, PascalScene } from '@/lib/pascal/types';

/**
 * Cảnh 3D không dựng nội dung của tầng chưa có tỷ lệ (Codex P1): tỷ lệ mặc định 1 mm/px hay nhà
 * co dưới 3 m cho ra sàn cao mảnh, sai hẳn. Tầng vẫn còn trong danh sách tầng (trống); dải cảnh
 * báo nêu tên và dẫn tới "Đặt tỷ lệ". Hai cảnh trước/sau lượt sửa cùng bỏ tầng ấy, nên không có
 * lệnh xoá nào sinh ra cho nó.
 */
export function withoutFloorContents(graph: SpatialGraph, floorIds: ReadonlySet<string>): SpatialGraph {
  if (floorIds.size === 0) return graph;
  const removed = new Set<string>();
  const kept = <T extends { readonly id: string }>(items: readonly T[], drop: (item: T) => boolean) =>
    items.filter((item) => {
      if (!drop(item)) return true;
      removed.add(item.id);
      return false;
    });
  const onFloor = (item: { readonly levelId: string }) => floorIds.has(item.levelId);
  const walls = kept(graph.walls, onFloor);
  const openings = kept(graph.openings, (opening) => removed.has(opening.wallId));
  const furniture = kept(graph.furniture, onFloor);
  const rooms = kept(graph.rooms, onFloor);
  const axes = kept(graph.axes, onFloor);
  const dimensions = kept(graph.dimensions, onFloor);
  const roofs = graph.roofs === undefined ? undefined : kept(graph.roofs, onFloor);

  return {
    ...graph,
    walls,
    openings,
    furniture,
    rooms,
    axes,
    dimensions,
    notes: graph.notes.filter((note) => !removed.has(note.entityId)),
    ...(roofs === undefined ? {} : { roofs }),
  };
}

/** Khoá siêu dữ liệu đánh dấu tầng bị bỏ nội dung — danh sách tầng của editor làm mờ nó và ghi "Chưa dựng". */
export const NOT_BUILT_KEY = 'appfrontNotBuilt';

/**
 * UX-R2 K36: gắn `metadata.appfrontNotBuilt` lên node tầng bị `withoutFloorContents` bỏ nội dung.
 * Chỉ để hiển thị: `toSpatial` không đọc khoá này, và cảnh trước/sau lượt sửa cùng mang nó.
 */
export const markNotBuilt = (scene: PascalScene, floorIds: ReadonlySet<string>): PascalScene =>
  markLevels(scene, floorIds, NOT_BUILT_KEY);

/** Khoá siêu dữ liệu: tầng có trong cảnh nhưng chưa có bản vẽ — danh sách tầng ghi "Chưa có bản vẽ" (BUG-03). */
export const UNDRAWN_KEY = 'appfrontUndrawn';

/** BUG-03: như `markNotBuilt`, gắn dấu theo id tầng (không theo tên — hai tầng trùng tên từng bị đánh dấu lẫn). */
export const markUndrawn = (scene: PascalScene, floorIds: ReadonlySet<string>): PascalScene =>
  markLevels(scene, floorIds, UNDRAWN_KEY);

/** Khoá siêu dữ liệu: tầng là dòng mặt cắt (`isSection`) — danh sách tầng của editor không vẽ dòng cho nó. */
export const SECTION_KEY = 'appfrontSection';

/** Mặt cắt không phải tầng (NO-482): node vẫn ở trong cảnh để đường lưu không đổi, chỉ gắn dấu để ẩn khỏi danh sách. */
export const markSections = (scene: PascalScene, floorIds: ReadonlySet<string>): PascalScene =>
  markLevels(scene, floorIds, SECTION_KEY);

function markLevels(scene: PascalScene, floorIds: ReadonlySet<string>, key: string): PascalScene {
  if (floorIds.size === 0) return scene;
  const nodes: Record<PascalNodeId, PascalNode> = { ...scene.nodes };
  floorIds.forEach((floorId) => {
    const id = toPascalId('level', floorId);
    const node = nodes[id];
    if (node !== undefined) nodes[id] = { ...node, metadata: { ...node.metadata, [key]: true } } as PascalNode;
  });
  return { ...scene, nodes };
}

/**
 * UX-R5 UX-32: tầng "có bản vẽ" là tầng có ít nhất một tường hoặc phòng. Tầng có trong đồ thị mà
 * trống (dự án 4 tầng, chỉ vẽ tầng trệt) trước đây hiện như tầng thường trong danh sách tầng.
 */
export function drawnFloorIds(graph: Pick<SpatialGraph, 'walls' | 'rooms'>): Set<string> {
  return new Set([...graph.walls, ...graph.rooms].map((item) => item.levelId));
}

interface ProjectFloor {
  readonly id: string;
  readonly isSection?: boolean;
  readonly name: string;
  readonly order: number;
  /** Bản vẽ đã tải (cùng nguồn với bước Tải bản vẽ); vắng = chỉ xét đồ thị. */
  readonly drawings?: readonly unknown[];
}

/**
 * Tầng của dự án chưa có bản vẽ, ghép với cảnh THEO ID (BUG-03):
 * - `names`: tầng không có node trong cảnh — danh sách vẽ thêm dòng mờ (U52), tầng cao ở trên;
 * - `levelIds`: tầng có node trong cảnh mà trống — gắn `UNDRAWN_KEY`, không thêm dòng thứ hai.
 * Tầng có bản vẽ đã tải (N7) hoặc có tường/phòng thì không tính là "chưa có bản vẽ".
 * NO-482: mặt cắt không phải tầng.
 */
export function undrawnFloors(
  floors: readonly ProjectFloor[],
  graph: Pick<SpatialGraph, 'levels' | 'walls' | 'rooms'>,
): { readonly names: string[]; readonly levelIds: Set<string> } {
  const drawn = drawnFloorIds(graph);
  const inScene = new Set<string>(graph.levels.map((level) => level.id));
  const undrawn = floors.filter(
    (floor) => floor.isSection !== true && (floor.drawings?.length ?? 0) === 0 && !drawn.has(floor.id),
  );
  return {
    names: undrawn
      .filter((floor) => !inScene.has(floor.id))
      .sort((a, b) => b.order - a.order)
      .map((floor) => floor.name),
    levelIds: new Set(undrawn.filter((floor) => inScene.has(floor.id)).map((floor) => floor.id)),
  };
}
