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
export function markNotBuilt(scene: PascalScene, floorIds: ReadonlySet<string>): PascalScene {
  if (floorIds.size === 0) return scene;
  const nodes: Record<PascalNodeId, PascalNode> = { ...scene.nodes };
  floorIds.forEach((floorId) => {
    const id = toPascalId('level', floorId);
    const node = nodes[id];
    if (node !== undefined) nodes[id] = { ...node, metadata: { ...node.metadata, [NOT_BUILT_KEY]: true } } as PascalNode;
  });
  return { ...scene, nodes };
}
