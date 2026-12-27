/**
 * QA-34/QA-35: the 3D level panel edits "Cao độ nền" (`baseElevation`), the edit becomes a `level` change in the
 * command, but the floor autosave (`PUT …/spatial/layer`, N16) carries walls/openings/rooms/furniture only — the
 * floor's own fields live on `PATCH …/floors/:id/spatial` (#34, what Duyệt tầng uses). The editor said "Đã lưu" and a
 * reload brought the old height back. The bridge now PATCHes the floors a command changed before it reports saved.
 */
import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';

import type { ApiClient, FloorWriteBody } from '@/api/client';
import { isEntityOfKind } from '@/domain/spatial/normalize';
import { guardBeforeUnload } from '@/lib/autosave/beforeUnload';
import { createAutosave, isTransientAutosaveError, type AutosaveState } from '@/lib/autosave/createAutosave';
import type { Command } from '@/lib/commands/types';
import { readWireError } from '@/lib/errors/wireError';
import { floorWriteBodyOf } from '@/screens/qc/FloorManager/floorManagerGateway';

import { BRIDGE_OFFLINE, BRIDGE_SAVE_FAILED } from './messages';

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

/** Sends the queue in order. A patch leaves the queue only once the server took it and no newer edit replaced it. */
async function sendFloorPatches(client: ApiClient | undefined, projectId: string, queue: Map<string, FloorPatch>): Promise<void> {
  let failure: unknown = null;
  for (const patch of [...queue.values()]) {
    try {
      if (client === undefined) throw new Error(BRIDGE_SAVE_FAILED);
      const result = await client.spatial.patchFloor({ projectId, floorId: patch.floorId, body: patch.body });
      if (!result.ok) throw result.error;
      if (queue.get(patch.floorId) === patch) queue.delete(patch.floorId);
    } catch (error) {
      failure ??= error;
    }
  }
  if (failure !== null) throw failure;
}

/** Worst first: the save card shows one state for the layer autosave and the floor queue together. */
const WORST_FIRST: readonly AutosaveState[] = ['failed', 'offline', 'saving', 'dirty', 'saved'];
export const worstSaveState = (a: AutosaveState, b: AutosaveState): AutosaveState =>
  WORST_FIRST.indexOf(a) <= WORST_FIRST.indexOf(b) ? a : b;

/**
 * NO-1181: the floor PATCHes waiting to be sent, on the shared autosave engine (retry, offline). They count as unsaved
 * until the server takes them, so a save with nothing else to write still sends them.
 */
export function useFloorPatches(projectId: string, client: ApiClient | undefined) {
  const clientRef = useRef(client);
  clientRef.current = client;
  const { engine, queue } = useMemo(() => {
    const waiting = new Map<string, FloorPatch>();
    return {
      queue: waiting,
      engine: createAutosave<true>({
        getChanges: () => (waiting.size > 0 ? true : undefined),
        // Same rule as the layer saver: any 5xx may go away on its own.
        isTransientError: (error) => isTransientAutosaveError(error) || (readWireError(error)?.status ?? 0) >= 500,
        save: () => sendFloorPatches(clientRef.current, projectId, waiting),
      }),
    };
  }, [projectId]);
  const state = useSyncExternalStore(engine.subscribe, engine.getState, engine.getState);

  useEffect(
    () => guardBeforeUnload({ hasUnsavedChanges: () => queue.size > 0, sendBeacon: () => void engine.saveNow() }),
    [engine, queue],
  );

  const onCommitted = useCallback((command: Command) => queueFloorPatches(queue, command), [queue]);
  /** Sends what is waiting; `null` when nothing is left, else the message to throw at the editor. */
  const flush = useCallback(async (): Promise<string | null> => {
    await engine.saveNow();
    if (queue.size === 0) return null;
    return engine.getState() === 'offline' ? BRIDGE_OFFLINE : BRIDGE_SAVE_FAILED;
  }, [engine, queue]);
  /** The floor was reloaded from the server: its waiting edit was dropped with the rest. */
  const discard = useCallback((floorId: string) => {
    queue.delete(floorId);
    engine.reset();
  }, [engine, queue]);

  return { discard, flush, onCommitted, state };
}
