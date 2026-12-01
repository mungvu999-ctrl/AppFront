/**
 * Máy chủ đã nhận tỷ lệ: ghi điều đó vào cache N16, vào mốc hoàn tác, rồi vào kho bằng MỘT `commit`
 * (một bước hoàn tác, toast A8). Cùng chỗ là việc ghi nhớ tỷ lệ tạm / nguồn của tỷ lệ TRƯỚC lượt áp,
 * và cờ Ctrl+Z giữa lượt áp (BUG-725). Tách từ `useScaleCalibration.ts` (NHA-45).
 */

import { useCallback, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import type { SpatialPatch } from '@/domain/spatial/applyPatch';
import type { MillimetresPerPixel } from '@/domain/units/scale';
import type { ScaleEvidence } from '@/hooks/useAutosave';
import { appNotificationBus } from '@/hooks/useNotifications';
import { createUndoTicket } from '@/lib/mutations/undoTicket';
import { queryKeys } from '@/lib/query/queryKeys';
import { commit } from '@/store/commit';
import { useStore } from '@/store';

import { evidenceKey, levelIn, ratioMarksFor, USER_ACCEPTED } from './ratioMarks';
import { appliedToastTitle, COPY, formatScaleDensity } from './scaleCalibrationCopy';
import type { FloorLayerDocument } from './scaleGeometry';

/**
 * UX41 U38: N16 trong cache sau khi máy chủ nhận tỷ lệ của một tầng ĐANG Ở KHO — bỏ hai khoá tạm,
 * revision theo kho. `level`/`layer`/`dimensions` giữ nguyên: kho là nguồn hình của tầng ấy, còn
 * `dimensions` của tài liệu đổi ra pixel theo tỷ lệ cũ của chính tài liệu. Lượt đọc lại sau thay hẳn.
 */
function confirmedLayerDocument(document: FloorLayerDocument, revision: number, evidence: ScaleEvidence): FloorLayerDocument {
  const confirmed = { ...document, revision: Math.max(document.revision, revision) };
  delete confirmed.scaleStatus;
  delete confirmed.scaleSource;
  delete confirmed.scaleState;
  delete confirmed.scaleReasons;

  if (evidence === 'measured') {
    return confirmed;
  }

  /*
   * K4: chấp nhận số máy không nâng độ tin — giữ trạng thái của máy tới lượt đọc lại. Không biết trạng thái
   * máy (tầng đang là số người đo) thì ghi "chưa xác định": chỉ hạ, không bao giờ thành "đã xác nhận".
   */
  const machineState =
    document.scaleState === undefined || document.scaleState === 'userCalibrated' ? 'unresolved' : document.scaleState;
  const reasons = document.scaleReasons ?? [];

  return {
    ...confirmed,
    scaleState: machineState,
    scaleReasons: reasons.includes(USER_ACCEPTED) ? reasons : [...reasons, USER_ACCEPTED],
  };
}

/** `commitSaved` / `rememberProvisional` của lượt áp, và cờ Ctrl+Z giữa lượt áp. */
export function useSavedScaleCommit(projectId: string) {
  const projectIdRef = useRef(projectId);
  projectIdRef.current = projectId;

  /** Ctrl+Z bấm khi lượt áp còn đang gửi (BUG-725) — `commitSaved` hoàn tác chính lượt ấy. */
  const undoWhileApplyingRef = useRef(false);

  /**
   * Đã gửi xong: ghi tỷ lệ vào kho bằng MỘT `commit` (một bước hoàn tác, toast A8) cho
   * những tầng máy chủ đã nhận. Mốc của nhánh hoàn tác đặt TRƯỚC `commit`, để lượt
   * `handleSave` mà chính `commit` này hẹn không gửi lại tỷ lệ vừa lưu.
   */
  const queryClient = useQueryClient();
  const commitSaved = useCallback((levelIds: readonly string[], ratio: MillimetresPerPixel, evidence: ScaleEvidence) => {
    // N2-03/N2-09: QC screens read `scaleStatus` from the layer query; refresh it so the provisional
    // banner and room areas update right after the save.
    // refetchType 'none': mark stale only, so this screen's own layer query does not refetch mid-undo.
    void queryClient.invalidateQueries({ queryKey: queryKeys.layer.byFloor.root(), refetchType: 'none' });
    /*
     * UX41 U38: 'none' để N16 trong cache vẫn nói `unresolved` với revision cũ, còn kho đã có revision mới
     * không `scaleStatus` → `floorScaleKeysOf` trả "chưa đọc" và vòng Tỷ lệ của thanh bước rỗng tới lần
     * đọc lại. Máy chủ đã nhận tỷ lệ: ghi thẳng điều đó vào cache. Chỉ tầng kho đang giữ — tầng khác
     * chưa có hình trong kho, để lượt đọc lại (đã đánh dấu cũ ở trên) mang hình theo tỷ lệ mới.
     */
    const stored = useStore.getState();

    for (const id of levelIds) {
      const revision = stored.floorMeta[id]?.revision;

      if (revision === undefined || stored.spatial?.byId[id] === undefined) {
        continue;
      }

      queryClient.setQueryData<FloorLayerDocument>(queryKeys.layer.byFloor(projectIdRef.current, id), (document) =>
        document === undefined ? document : confirmedLayerDocument(document, revision, evidence),
      );
    }
    const spatial = useStore.getState().spatial;
    const marks = ratioMarksFor(projectIdRef.current);
    const patches: SpatialPatch[] = [];

    for (const id of levelIds) {
      const level = levelIn(spatial, id);

      if (level !== null) {
        marks.saved.set(id, ratio);
        marks.evidence.set(evidenceKey(id, ratio), evidence);
        patches.push({ op: 'update', kind: 'level', id: level.id, changes: { scaleMillimetresPerPixel: ratio } });
      }
    }

    const undoRequested = undoWhileApplyingRef.current;
    undoWhileApplyingRef.current = false;

    if (patches.length > 0) {
      const { undo } = commit(patches, COPY.applyCommitLabel);

      // BUG-725: Ctrl+Z pressed while this apply was in flight undoes THIS apply; the undo's autosave sends the
      // compensating PUT, so screen and server agree.
      if (undoRequested) {
        undo();
        return;
      }

      // A8: the toast "Hoàn tác" of the real route tree is `NotificationHost` (main.tsx), which draws the session
      // bus only; `Toast.Provider`'s `useUndoableToast` bridge is not mounted there (14-A-026), so publish it here.
      appNotificationBus.publish({
        type: 'scale-applied',
        title: appliedToastTitle(formatScaleDensity(ratio), patches.length),
        description: '',
        undoTicket: createUndoTicket({ description: COPY.applyCommitLabel, undo }),
      });
    }
  }, [queryClient]);

  /** Ghi nhớ tỷ lệ tạm của tầng trước khi gửi — hoàn tác về nó thì nói câu của bước 5. */
  const rememberProvisional = useCallback((id: string) => {
    const ratio = levelIn(useStore.getState().spatial, id)?.scaleMillimetresPerPixel;

    if (ratio === undefined) {
      return;
    }

    const marks = ratioMarksFor(projectIdRef.current);

    if (useStore.getState().floorMeta[id]?.scaleStatus === 'unresolved') {
      marks.provisionalBefore.set(id, ratio);
    }

    /*
     * K4: nguồn của tỷ lệ TRƯỚC lượt áp, để hoàn tác gửi lại đúng nó. `measured` chỉ khi N16 nói chắc tầng đang
     * ở số người đo (không `scaleStatus`, không `userAccepted`, cùng tỷ lệ); còn lại là số máy.
     */
    const key = evidenceKey(id, ratio);

    if (!marks.evidence.has(key)) {
      const document = queryClient.getQueryData<FloorLayerDocument>(queryKeys.layer.byFloor(projectIdRef.current, id));
      const isMeasured =
        document !== undefined &&
        document.scaleStatus === undefined &&
        document.scaleReasons?.includes(USER_ACCEPTED) !== true &&
        document.level.scaleMillimetresPerPixel === ratio;

      marks.evidence.set(key, isMeasured ? 'measured' : 'machineAccepted');
    }
  }, [queryClient]);

  return { commitSaved, rememberProvisional, undoWhileApplyingRef };
}
