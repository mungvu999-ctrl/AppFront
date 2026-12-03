/**
 * Xoá một tầng — HAI lệnh, MỘT bước lịch sử, cùng khuôn `createChangeFloorHeightCommands` (REV-10).
 *
 * Tầng đặt khít trên tầng bị xoá phải dồn xuống: lệnh dồn tầng dựng trên context ĐÃ xoá, còn danh sách
 * "Ghi đè" đọc TRƯỚC khi xoá — đọc sau thì tầng ngay trên chỗ trống trông như gõ tay và bị giữ chỗ.
 * Tách khỏi `floorManagerGateway.ts` chỉ vì file ấy đã chạm trần độ dài.
 */

import { applyPatch } from '@/domain/spatial/applyPatch';
import type { LevelId } from '@/domain/spatial/types';
import { overriddenLevelIds } from '@/lib/commands/business/roomFloorCommands';
import type { CommandContext } from '@/lib/commands/business/shared';
import { commandToPatches } from '@/lib/commands/invert';

import {
  createRemoveFloorCommand,
  createReorderLevelsCommand,
  type FloorCommandsResult,
  levelsOf,
} from './floorManagerGateway';

export function createRemoveFloorCommands(input: { readonly levelId: LevelId }, context: CommandContext): FloorCommandsResult {
  const removed = createRemoveFloorCommand(input, context);

  if (!removed.ok) {
    return { ok: false, reasons: removed.error.reasons };
  }

  const after: CommandContext = { ...context, graph: applyPatch(context.graph, commandToPatches(removed.data)) };
  const reorder = createReorderLevelsCommand(
    {
      levelIds: levelsOf(after.graph).map((level) => level.id),
      keptElevationIds: overriddenLevelIds(context).filter((id) => id !== input.levelId),
    },
    after,
  );

  // Xoá tầng trên cùng (hay tầng không ai đặt lên) thì không ai dời: một mình lệnh xoá là đủ.
  return { ok: true, commands: reorder.ok ? [removed.data, reorder.data] : [removed.data] };
}
