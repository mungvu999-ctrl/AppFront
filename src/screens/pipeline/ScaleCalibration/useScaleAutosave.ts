/**
 * Tự lưu của màn (D-07 / A7) — 800 ms là mặc định của chính `useAutosave`. Tách từ
 * `useScaleCalibration.ts` (NHA-45): đây là nhánh hoàn tác của tỷ lệ, dựa trên mốc ở `ratioMarks.ts`.
 */

import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';

import { useAutosave } from '@/hooks/useAutosave';
import { useStore } from '@/store';

import { evidenceKey, levelIn, ratioMarksFor } from './ratioMarks';
import { COPY } from './scaleCalibrationCopy';
import type { ApplyOutcome, SaveScale } from './useScaleApply';

export interface ScaleAutosaveOptions {
  readonly projectId: string;
  readonly saveScale: SaveScale;
  readonly setApplyOutcome: Dispatch<SetStateAction<ApplyOutcome>>;
  readonly setApplyNotice: Dispatch<SetStateAction<string | null>>;
}

/** Nhãn trạng thái lưu cho thanh trạng thái (`useAutosave`). */
export function useScaleAutosave({
  projectId,
  saveScale,
  setApplyOutcome,
  setApplyNotice,
}: ScaleAutosaveOptions): ReturnType<typeof useAutosave> {
  const saveScaleRef = useRef(saveScale);
  saveScaleRef.current = saveScale;

  const projectIdRef = useRef(projectId);
  projectIdRef.current = projectId;

  /**
   * Nhánh hoàn tác (F-04x-2 bước 5): `useAutosave` gọi lại sau mỗi sửa có lịch sử; chỉ
   * tầng có tỷ lệ `Level` khác tỷ lệ máy chủ nhận gần nhất (mốc cấp module) mới sinh
   * PUT — sửa đồ thị khác không sinh PUT tỷ lệ. Hỏng thì ném lỗi gốc cho engine. Gửi
   * là hạ `success`: kết quả cũ không còn nói về tỷ lệ đang có.
   */
  const handleSave = useCallback(async (): Promise<void> => {
    const marks = ratioMarksFor(projectIdRef.current);

    for (const [id, saved] of marks.saved) {
      const ratio = levelIn(useStore.getState().spatial, id)?.scaleMillimetresPerPixel;

      if (ratio === undefined || ratio === saved) {
        continue;
      }

      setApplyOutcome(null);
      // Không biết nguồn của tỷ lệ này thì coi là số máy: chỉ hạ độ tin, không bao giờ nâng (K4).
      await saveScaleRef.current(id, ratio, marks.evidence.get(evidenceKey(id, ratio)) ?? 'machineAccepted');
      marks.saved.set(id, ratio);

      if (marks.provisionalBefore.get(id) === ratio) {
        setApplyNotice(COPY.undoProvisional);
      }
    }
  }, [setApplyNotice, setApplyOutcome]);

  return useAutosave(handleSave);
}
