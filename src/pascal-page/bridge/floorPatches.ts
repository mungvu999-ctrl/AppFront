/**
 * QA-34/QA-35: the 3D level panel edits "Cao độ nền" (`baseElevation`), the edit becomes a `level` change in the
 * command, but the floor autosave (`PUT …/spatial/layer`, N16) carries walls/openings/rooms/furniture only — the
 * floor's own fields live on `PATCH …/floors/:id/spatial` (#34, what Duyệt tầng uses). The editor said "Đã lưu" and a
 * reload brought the old height back. The bridge now PATCHes the floors a command changed before it reports saved.
 */
import { type MutableRefObject, useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';

import type { ApiClient, FloorWriteBody } from '@/api/client';
import { isEntityOfKind } from '@/domain/spatial/normalize';
import { getSessionSnapshot } from '@/lib/auth/state';
import { guardBeforeUnload } from '@/lib/autosave/beforeUnload';
import { createAutosave, isTransientAutosaveError, type AutosaveState } from '@/lib/autosave/createAutosave';
import type { Command } from '@/lib/commands/types';
import { readWireError } from '@/lib/errors/wireError';
import { floorWriteBodyOf } from '@/screens/qc/FloorManager/floorManagerGateway';

import { BRIDGE_OFFLINE, BRIDGE_SAVE_FAILED } from './messages';

export interface FloorPatch {
  readonly floorId: string;
  /** Who made the edit: it is never sent under another session. */
  readonly userId: string;
  /** Only what the 3D page edits: no `drawings` (a PATCH with `[]` would drop them) and no `order` (reorder has its own call). */
  readonly body: Pick<FloorWriteBody, 'name' | 'elevationMm' | 'heightMm'>;
}

const currentUserId = (): string => getSessionSnapshot().user?.id ?? '';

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
      userId: currentUserId(),
      body: { name, elevationMm, heightMm },
    });
  }
}

/** Same rule as the layer saver: any 5xx may go away on its own. */
const isTransient = (error: unknown): boolean => isTransientAutosaveError(error) || (readWireError(error)?.status ?? 0) >= 500;

/**
 * Sends the queue in order. A patch leaves the queue once the server took it, unless a newer edit replaced it. One that
 * can never be sent (the server refused it for good, or another user signed in) leaves through `onDropped`, so it does
 * not hold back the other floors. A signed-out session keeps it: the same user may come back.
 */
async function sendFloorPatches(
  client: ApiClient | undefined,
  projectId: string,
  queue: Map<string, FloorPatch>,
  onDropped: (patch: FloorPatch) => void,
): Promise<void> {
  let failure: unknown = null;
  for (const patch of [...queue.values()]) {
    const user = currentUserId();
    const foreign = user !== patch.userId;
    try {
      if (client === undefined || foreign) throw new Error(BRIDGE_SAVE_FAILED);
      const result = await client.spatial.patchFloor({ projectId, floorId: patch.floorId, body: patch.body });
      if (!result.ok) throw result.error;
      if (queue.get(patch.floorId) === patch) queue.delete(patch.floorId);
    } catch (error) {
      const dropped = foreign ? user !== '' : !isTransient(error) && readWireError(error)?.status !== 401;
      if (!dropped) failure ??= error;
      else if (queue.get(patch.floorId) === patch) {
        queue.delete(patch.floorId);
        onDropped(patch);
      }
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
export function useFloorPatches(
  projectId: string,
  client: ApiClient | undefined,
  onDropped: MutableRefObject<(patch: FloorPatch) => void>,
) {
  const clientRef = useRef(client);
  clientRef.current = client;
  const { engine, queue } = useMemo(() => {
    const waiting = new Map<string, FloorPatch>();
    return {
      queue: waiting,
      engine: createAutosave<true>({
        getChanges: () => (waiting.size > 0 ? true : undefined),
        isTransientError: isTransient,
        save: () => sendFloorPatches(clientRef.current, projectId, waiting, (patch) => onDropped.current(patch)),
      }),
    };
  }, [onDropped, projectId]);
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
