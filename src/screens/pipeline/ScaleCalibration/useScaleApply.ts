/**
 * "Xác nhận tỷ lệ" (F-04x-2 bước 5): PUT trước, `commit` sau — kho chỉ đổi tỷ lệ khi máy chủ đã
 * nhận (A5). Gồm "áp mọi tầng" với hộp thoại A9, hộp nhận số máy ước lượng (R9), tự gửi lại khi
 * có mạng (UX41 U56), dải "Tải lại" khi 409 (BUG-598) và Ctrl+Z giữa lượt áp (BUG-725).
 * Tách từ `useScaleCalibration.ts` (NHA-45).
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';

import type { MillimetresPerPixel } from '@/domain/units/scale';
import type { FloorLayerSaveBlock, ScaleEvidence, useFloorLayerAutosave } from '@/hooks/useAutosave';
import { toAppError } from '@/lib/errors';
import { ROUTES } from '@/routes/paths';
import { useStore } from '@/store';

import { levelIn } from './ratioMarks';
import { writeSavedSegment } from './savedSegment';
import {
  allFloorsChanges,
  allFloorsReport,
  COPY,
  failureText,
} from './scaleCalibrationCopy';
import type { ScaleCalibrationGateway, ScaleFloorTarget } from './scaleCalibrationGateway';
import { toRatioPoint, type ImageFrame, type PixelPoint } from './scaleGeometry';
import type { ScaleApplyScope } from './types';
import { useSavedScaleCommit } from './useSavedScaleCommit';

/** Kết quả lượt áp gần nhất: `success` chỉ khi MỌI `saveScale` của lượt ấy thành công (A5). */
export type ApplyOutcome = 'success' | 'failed' | null;

/** Bộ lưu lớp chung của tầng (`useFloorLayerAutosave`). */
export type FloorLayerAutosave = ReturnType<typeof useFloorLayerAutosave>;
export type SaveScale = FloorLayerAutosave['saveScale'];

/**
 * K4: "Áp cho mọi tầng" chép tỷ lệ của tầng ĐANG ĐO sang các tầng khác. Trên chính những tầng kia
 * chưa ai đo kích thước thật nào, nên chúng chỉ là "đã chấp nhận số máy" — gọi chúng là
 * "người dùng hiệu chỉnh" là nâng độ tin mà không có căn cứ mới.
 */
const ALL_FLOORS_EVIDENCE: ScaleEvidence = 'machineAccepted';

const PLAN_SIZE_CONFIRM_AGAIN = 'Cỡ căn trông vô lý. Kiểm lại số; nếu chắc chắn đúng, bấm Xác nhận tỷ lệ lần nữa.';

export interface ScaleApplyOptions {
  readonly projectId: string;
  readonly floorId: string;
  /** Mã `Level` N16 trả cho mã tầng của route (B-V5-01). */
  readonly levelId: string;
  readonly gateway: ScaleCalibrationGateway;
  readonly floorAutosave: FloorLayerAutosave;
  readonly proposedRatio: MillimetresPerPixel | null;
  readonly proposalEvidence: ScaleEvidence;
  /** Phạm vi đã tính luật K4 / K34 (số máy, căn hộ riêng → chỉ tầng này). */
  readonly applyScope: ScaleApplyScope;
  /** Panel đang cảnh báo cỡ căn vô lý (UX41 U34). */
  readonly hasPlanSizeWarning: boolean;
  readonly frame: ImageFrame | null;
  /** Đoạn đang đo — nhớ lại theo tầng khi áp xong (UX-49). */
  readonly dragRef: { readonly current: { readonly start: PixelPoint; readonly end: PixelPoint } | null };
  readonly setApplyOutcome: Dispatch<SetStateAction<ApplyOutcome>>;
  readonly setApplyNotice: Dispatch<SetStateAction<string | null>>;
  /** QA-15: "Vẫn dùng số máy" lưu xong thì sang bước kế (Tường) — người dùng đã chọn đi tiếp. */
  readonly navigate?: (path: string) => void;
}

/** Trạng thái và hành động của lượt áp cho panel và hai hộp thoại. */
export function useScaleApply({
  projectId,
  floorId,
  levelId,
  gateway,
  floorAutosave,
  proposedRatio,
  proposalEvidence,
  applyScope,
  hasPlanSizeWarning,
  frame,
  dragRef,
  setApplyOutcome,
  setApplyNotice,
  navigate,
}: ScaleApplyOptions) {
  const { isFloorBlocked, reloadFloor, saveBlock: layerSaveBlock, saveScale } = floorAutosave;
  /* 409 của thân CHỈ tỷ lệ không khoá lớp nên bộ lưu không dựng dải; màn tự dựng dải "Tải lại",
     không thì mọi lần áp sau lặp 409 mà không có lối ra (BUG-598). */
  const [isScaleConflict, setScaleConflict] = useState(false);
  const saveBlock = useMemo<FloorLayerSaveBlock | null>(
    () =>
      layerSaveBlock ??
      (isScaleConflict
        ? {
            confirm: null,
            kind: 'reload',
            message: COPY.scaleConflict,
            onReload: () => {
              setScaleConflict(false);
              void reloadFloor(levelId);
            },
          }
        : null),
    [isScaleConflict, layerSaveBlock, levelId, reloadFloor],
  );

  const [isApplying, setApplying] = useState(false);
  /** UX41 U56: lượt áp vừa hỏng vì mất mạng, chờ sự kiện `online` để tự gửi lại. */
  const [isOfflinePending, setOfflinePending] = useState(false);
  /** UX41 U56: các tầng của lượt "áp mọi tầng" hỏng vì mất mạng, chờ `online` để gửi lại đúng tỷ lệ ấy. */
  const [offlineFloors, setOfflineFloors] = useState<{
    readonly ratio: MillimetresPerPixel;
    readonly targets: readonly ScaleFloorTarget[];
  } | null>(null);
  /** Hộp thoại A9 đang mở cho "áp mọi tầng": tỷ lệ và danh sách đích đã đọc. */
  const [allFloors, setAllFloors] = useState<{
    readonly ratio: MillimetresPerPixel;
    readonly targets: readonly ScaleFloorTarget[];
    readonly changes: readonly string[];
  } | null>(null);

  const frameRef = useRef(frame);
  frameRef.current = frame;

  /**
   * Áp tỷ lệ (F-04x-2 bước 5): `saveScale` của bộ lưu lớp chung TRƯỚC, rồi một
   * `commit` vào `Level` khi máy chủ đã nhận — hoàn tác chạy qua zundo và toast A8
   * như cũ. "Áp cho mọi tầng" hỏi trước bằng hộp thoại A9.
   */
  const proposedRatioRef = useRef(proposedRatio);
  proposedRatioRef.current = proposedRatio;
  const proposalEvidenceRef = useRef(proposalEvidence);
  proposalEvidenceRef.current = proposalEvidence;

  /** UX41 U34: cỡ căn vô lý thì lần bấm đầu chỉ hỏi lại; bấm lần nữa với cùng tỷ lệ mới lưu. */
  const hasPlanSizeWarningRef = useRef(false);
  const planSizeAcknowledgedRef = useRef<number | null>(null);
  hasPlanSizeWarningRef.current = hasPlanSizeWarning;

  const { commitSaved, rememberProvisional, undoWhileApplyingRef } = useSavedScaleCommit(projectId);

  const applyScopeRef = useRef(applyScope);
  applyScopeRef.current = applyScope;

  /** "Áp": PUT trước, `commit` sau — kho chỉ đổi tỷ lệ khi máy chủ đã nhận (A5). */
  /* R9: hộp xác nhận nhận số máy ước lượng (phản biện X F5). */
  const [isAcceptMachineOpen, setAcceptMachineOpen] = useState(false);
  const onRequestAcceptMachine = useCallback(() => setAcceptMachineOpen(true), []);
  const onCancelAcceptMachine = useCallback(() => setAcceptMachineOpen(false), []);
  /** QA-15: lượt áp đang chạy là lượt "Vẫn dùng số máy". */
  const acceptingMachineRef = useRef(false);
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  const onApply = useCallback(() => {
    const ratio = proposedRatioRef.current;
    const evidence = proposalEvidenceRef.current;
    const isMachineAccept = acceptingMachineRef.current;
    acceptingMachineRef.current = false;

    if (ratio === null) {
      return;
    }

    if (hasPlanSizeWarningRef.current && planSizeAcknowledgedRef.current !== ratio) {
      planSizeAcknowledgedRef.current = ratio;
      setApplyNotice(PLAN_SIZE_CONFIRM_AGAIN);
      return;
    }

    // `levelId` là mã `Level` N16 trả cho mã tầng của route. Không có tầng đó trong
    // kho thì không có gì để vá — nói lý do tại chỗ thay vì im lặng (B-V5-01).
    if (levelIn(useStore.getState().spatial, levelId) === null) {
      setApplyNotice(COPY.applyNoSpatial);
      return;
    }

    setApplyNotice(null);
    undoWhileApplyingRef.current = false;
    setApplying(true);

    // `sendAllFloors` gửi `measured`: chỉ tới được đây khi tỷ lệ là số người đo (K4).
    if (applyScopeRef.current === 'allFloors' && evidence === 'measured') {
      void gateway.readAllFloors({ projectId }).then(
        (targets) => {
          setAllFloors({ ratio, targets, changes: allFloorsChanges(targets, ratio) });
          setApplying(false);
        },
        () => {
          setApplyNotice(COPY.allFloorsReadFailed);
          setApplying(false);
        },
      );
      return;
    }

    rememberProvisional(levelId);
    void saveScale(levelId, ratio, evidence).then(
      () => {
        setScaleConflict(false);
        setOfflinePending(false);
        commitSaved([levelId], ratio, evidence);
        const session = dragRef.current;
        const savedFrame = frameRef.current;
        if (session !== null && savedFrame !== null) {
          writeSavedSegment(floorId, {
            start: toRatioPoint(savedFrame, session.start),
            end: toRatioPoint(savedFrame, session.end),
          });
        }
        setApplyOutcome('success');
        setApplying(false);
        if (isMachineAccept) {
          navigateRef.current?.(ROUTES.project.walls(projectId, floorId));
        }
      },
      (error: unknown) => {
        const kind = toAppError(error).kind;
        setScaleConflict(kind === 'conflict');
        setApplyOutcome('failed');
        setOfflinePending(kind === 'network');
        setApplyNotice(kind === 'network' ? COPY.applyOffline : failureText(error));
        setApplying(false);
      },
    );
  }, [
    commitSaved,
    dragRef,
    floorId,
    gateway,
    levelId,
    projectId,
    rememberProvisional,
    saveScale,
    setApplyNotice,
    setApplyOutcome,
    undoWhileApplyingRef,
  ]);

  const onConfirmAcceptMachine = useCallback(() => {
    setAcceptMachineOpen(false);
    acceptingMachineRef.current = true;
    onApply();
  }, [onApply]);

  /* UX41 U56: lượt áp hỏng vì mất mạng — có mạng lại thì gửi lại đúng lượt ấy, một lần. */
  const onApplyRef = useRef(onApply);
  onApplyRef.current = onApply;

  useEffect(() => {
    if (!isOfflinePending) {
      return undefined;
    }

    const resend = (): void => {
      setOfflinePending(false);
      onApplyRef.current();
    };

    window.addEventListener('online', resend);

    return () => window.removeEventListener('online', resend);
  }, [isOfflinePending]);

  const onCancelAllFloors = useCallback(() => {
    setAllFloors(null);
  }, []);

  /**
   * Gửi NỐI TIẾP một tỷ lệ cho các tầng (đã lọc có bản vẽ), `hint` = `revision` N15 của tầng. Tầng hỏng
   * vì mất mạng được giữ lại để tự gửi lại khi có mạng (UX41 U56).
   */
  const sendAllFloors = useCallback(
    (ratio: MillimetresPerPixel, targets: readonly ScaleFloorTarget[], skipped: readonly string[]) => {
      undoWhileApplyingRef.current = false;
      setApplying(true);

      void (async () => {
        const saved: ScaleFloorTarget[] = [];
        const failed: string[] = [];
        const blocked: string[] = [];
        const offline: ScaleFloorTarget[] = [];

        for (const target of targets) {
          if (isFloorBlocked(target.floorId)) {
            blocked.push(target.name);
            continue;
          }

          rememberProvisional(target.floorId);

          try {
            await saveScale(target.floorId, ratio, ALL_FLOORS_EVIDENCE, target.revision);
            saved.push(target);
          } catch (error: unknown) {
            failed.push(target.name);

            if (toAppError(error).kind === 'network') {
              offline.push(target);
            }
          }
        }

        commitSaved(
          saved.map((target) => target.floorId),
          ratio,
          ALL_FLOORS_EVIDENCE,
        );
        setOfflineFloors(offline.length > 0 ? { ratio, targets: offline } : null);
        setApplyOutcome(saved.length > 0 && failed.length === 0 && blocked.length === 0 ? 'success' : 'failed');
        setApplyNotice(
          [
            allFloorsReport({ saved: saved.map((target) => target.name), failed, blocked, skipped }),
            offline.length > 0 ? COPY.allFloorsOffline : '',
          ]
            .filter((sentence) => sentence !== '')
            .join(' ') || null,
        );
        setApplying(false);
      })();
    },
    [
      commitSaved,
      isFloorBlocked,
      rememberProvisional,
      saveScale,
      setApplyNotice,
      setApplyOutcome,
      undoWhileApplyingRef,
    ],
  );

  /** Đồng ý A9: gửi cho từng tầng có bản vẽ. */
  const onConfirmAllFloors = useCallback(() => {
    if (allFloors === null) {
      return;
    }

    const { ratio, targets } = allFloors;

    setAllFloors(null);
    sendAllFloors(
      ratio,
      targets.filter((entry) => entry.hasDrawing),
      targets.filter((entry) => !entry.hasDrawing).map((entry) => entry.name),
    );
  }, [allFloors, sendAllFloors]);

  /* UX41 U56: "áp mọi tầng" hỏng vì mất mạng — có mạng lại thì gửi lại các tầng ấy, một lần. */
  useEffect(() => {
    if (offlineFloors === null) {
      return undefined;
    }

    const resend = (): void => {
      setOfflineFloors(null);
      sendAllFloors(offlineFloors.ratio, offlineFloors.targets, []);
    };

    window.addEventListener('online', resend);

    return () => window.removeEventListener('online', resend);
  }, [offlineFloors, sendAllFloors]);

  /** BUG-725: Ctrl+Z giữa lượt áp thuộc về chính lượt ấy — `commitSaved` hoàn tác nó khi máy chủ trả lời. */
  const onUndoWhileApplying = useCallback(() => {
    undoWhileApplyingRef.current = true;
  }, [undoWhileApplyingRef]);

  return {
    saveBlock,
    isApplying,
    allFloors,
    isAcceptMachineOpen,
    onApply,
    onRequestAcceptMachine,
    onCancelAcceptMachine,
    onConfirmAcceptMachine,
    onConfirmAllFloors,
    onCancelAllFloors,
    onUndoWhileApplying,
  };
}
