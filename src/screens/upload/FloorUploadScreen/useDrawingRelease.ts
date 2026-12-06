/**
 * NO-888 — tệp đã lên máy chủ rời tầng ("Xoá bản vẽ", "Gán cho tầng khác"): gỡ bản vẽ cũng xoá mọi chỗ
 * sửa tay trên tầng, không hoàn tác được (NO-885). Nên xem trước số chỗ ấy và, nếu > 0, hỏi (A9) TRƯỚC khi
 * màn đổi gì; thôi thì không đổi gì cả. Máy chủ đếm được nhiều hơn lúc gỡ (409) thì hỏi lại với số mới.
 *
 * Tách khỏi `useFloorUploadScreen.ts` (R-22). Hộp thoại dùng lại {@link FloorUploadReplaceDialog}.
 */

import { useRef, useState } from 'react';

import type { Attachment } from './floorUploadAttachment';
import type { FloorUploadReplaceConfirmModel } from './floorUploadFloorTypes';
import type { FloorUploadGateway } from './floorUploadGateway';
import { drawingKeptSentence, manualEditLossConfirmOf } from './floorUploadText';
import { executeServerRelease, isOnServer, planServerRelease } from './serverDrawing';

/** Lệnh gỡ phần của tệp ở tầng cũ; lời hứa xong khi máy chủ trả lời (hoàn tác tải lại SAU nó). */
export type ServerDrop = () => Promise<void>;

export interface DrawingReleaseInput {
  readonly gateway: FloorUploadGateway;
  readonly projectId: string;
  readonly floorName: (floorId: string) => string;
  /** Câu lỗi/câu báo: đọc cho trình đọc màn hình và hiện toast. */
  readonly notify: (sentence: string) => void;
  /** Máy chủ đã trả lời lệnh gỡ: đọc lại danh sách tầng. */
  readonly onSettled: () => void;
}

export interface DrawingRelease {
  /**
   * Tệp `attachment` sắp rời tầng `floorId`. Chưa lên máy chủ → gọi `then(null)` ngay. Đã lên → xem trước,
   * hỏi nếu có sửa tay, gỡ ở máy chủ, rồi `then(drop)` (lệnh gỡ đã xong); người dùng thôi thì KHÔNG gọi
   * `then`. Bấm lại khi đang chờ bị bỏ qua.
   */
  readonly gate: (
    attachment: Attachment,
    floorId: string | null,
    then: (drop: ServerDrop | null) => void,
  ) => void;
  /** Hộp "N chỗ sửa tay sẽ mất" đang mở; `null` khi không hỏi. */
  readonly model: FloorUploadReplaceConfirmModel | null;
  readonly confirm: () => void;
  readonly cancel: () => void;
}

interface PendingLoss {
  readonly model: FloorUploadReplaceConfirmModel;
  readonly resolve: (confirmed: boolean) => void;
}

export function useDrawingRelease(input: DrawingReleaseInput): DrawingRelease {
  const { gateway, projectId } = input;
  const [pending, setPending] = useState<PendingLoss | null>(null);
  const pendingRef = useRef<PendingLoss | null>(null);
  const busyRef = useRef(new Set<string>());

  const answer = (confirmed: boolean): void => {
    const current = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    current?.resolve(confirmed);
  };

  const ask = (floorName: string, fileName: string, count: number): Promise<boolean> =>
    new Promise((resolve) => {
      // Một hộp một lúc: câu hỏi cũ chưa trả lời coi như "thôi".
      pendingRef.current?.resolve(false);
      const next = { model: manualEditLossConfirmOf(floorName, fileName, count), resolve };
      pendingRef.current = next;
      setPending(next);
    });

  const gate: DrawingRelease['gate'] = (attachment, floorId, then) => {
    if (floorId === null || !isOnServer(attachment) || gateway.removeDrawing === undefined) {
      then(null);
      return;
    }
    if (busyRef.current.has(attachment.id)) return;
    busyRef.current.add(attachment.id);

    const floorName = input.floorName(floorId);
    const confirmLoss = (count: number) => ask(floorName, attachment.file.name, count);
    const upload = { floorId, file: attachment.file, uploadId: attachment.uploadId };
    const callbacks = {
      onFailure: input.notify,
      confirmLoss,
      onKept: () => input.notify(drawingKeptSentence(floorName)),
    };

    void planServerRelease(gateway, projectId, upload)
      .then(async (plan) =>
        plan.kind !== 'delete' ||
        plan.manualEditCount === 0 ||
        (await confirmLoss(plan.manualEditCount))
          ? plan
          : null,
      )
      // Gỡ TRƯỚC khi màn đổi: thôi ở lần hỏi lại (409) thì máy chủ còn nguyên, màn cũng vậy.
      .then(async (plan) => {
        const released =
          plan !== null &&
          (await executeServerRelease(gateway, projectId, floorId, plan, callbacks));
        busyRef.current.delete(attachment.id);
        if (plan !== null) input.onSettled();
        if (released) then(() => Promise.resolve());
      });
  };

  return {
    gate,
    model: pending?.model ?? null,
    confirm: () => answer(true),
    cancel: () => answer(false),
  };
}
