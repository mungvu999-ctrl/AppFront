/** Tường thấp: lan can, tường rào, vách kính. */

import type { Wall } from '@/domain/spatial/types';

import { isGlassWall } from './glass';

/** Tường từ mức này trở xuống là lan can/vách kính, không phải tường phòng. */
export const LOW_WALL_MAX_MM = 1200;

/** Rào sân xây (anh08: 1,8 m): cao quá lan can mà vẫn thấp hơn một tầng rõ rệt. */
export const FENCE_MAX_MM = 2000;

/** Tường rào, tường lan can xây: máy dựng ghi thành vách thấp (`partition`). Tường bao thấp vẫn là vách kính. */
export const isParapetWall = (wall: Pick<Wall, 'kind' | 'heightMm' | 'paint'>): boolean =>
  wall.kind === 'partition' && wall.heightMm <= LOW_WALL_MAX_MM && !isGlassWall(wall);

/** Vách cỡ tường rào. Vách lửng trong nhà cũng cao cỡ này, nên chỉ là rào khi CẢ HAI phía ngoài nhà (nơi gọi xét). */
export const isFenceHighWall = (wall: Pick<Wall, 'kind' | 'heightMm' | 'paint'>): boolean =>
  wall.kind === 'partition' && wall.heightMm <= FENCE_MAX_MM && !isGlassWall(wall);
