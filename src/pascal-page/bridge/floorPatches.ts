/**
 * QA-34/QA-35: the 3D level panel edits "Cao độ nền" (`baseElevation`), the edit becomes a `level` change in the
 * command, but the floor autosave (`PUT …/spatial/layer`, N16) carries walls/openings/rooms/furniture only — the
 * floor's own fields live on `PATCH …/floors/:id/spatial` (#34, what Duyệt tầng uses). The editor said "Đã lưu" and a
 * reload brought the old height back. The bridge now PATCHes the floors a command changed before it reports saved.
 */
import type { FloorWriteBody } from '@/api/client';
import { isEntityOfKind } from '@/domain/spatial/normalize';
import type { Command } from '@/lib/commands/types';
import { floorWriteBodyOf } from '@/screens/qc/FloorManager/floorManagerGateway';

export interface FloorPatch {
  readonly floorId: string;
  /** Only what the 3D page edits: no `drawings` (a PATCH with `[]` would drop them) and no `order` (reorder has its own call). */
  readonly body: Pick<FloorWriteBody, 'name' | 'elevationMm' | 'heightMm'>;
}

/** Floor fields to send for the updated levels of `command`, merged into `queue` (a later edit of a floor wins). */
export function queueFloorPatches(queue: Map<string, FloorPatch>, command: Command): void {
  for (const change of command.changes) {
    const after = change.after;
    if (
      change.kind !== 'level' ||
      change.before === null ||
      after === null ||
      !isEntityOfKind('level', after)
    )
      continue;
    const { name, elevationMm, heightMm } = floorWriteBodyOf(after);
    queue.set(String(after.id), {
      floorId: String(after.id),
      body: { name, elevationMm, heightMm },
    });
  }
}
