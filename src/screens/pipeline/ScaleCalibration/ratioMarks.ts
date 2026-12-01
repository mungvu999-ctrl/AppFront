/**
 * Mốc của nhánh hoàn tác tỷ lệ — tỷ lệ máy chủ đã nhận, tỷ lệ tạm trước lượt áp, và nguồn
 * (`scaleEvidence`) của từng tỷ lệ. Tách từ `useScaleCalibration.ts` (NHA-45): cả lượt áp lẫn
 * lượt tự lưu sau hoàn tác cùng đọc và ghi một bộ mốc cấp module này.
 */

import { isEntityOfKind, type NormalizedSpatial } from '@/domain/spatial/normalize';
import type { Level } from '@/domain/spatial/types';
import type { ScaleEvidence } from '@/hooks/useAutosave';
import { useStore } from '@/store';

/** `Level` của `levelId` trong đồ thị, hoặc `null`. */
export function levelIn(spatial: NormalizedSpatial | null, levelId: string): Level | null {
  const entity = spatial?.byId[levelId];

  return entity !== undefined && isEntityOfKind('level', entity) ? entity : null;
}

/** Mã lý do N16 (K4): tỷ lệ người là số máy được chấp nhận, chưa ai đưa kích thước thật. */
export const USER_ACCEPTED = 'userAccepted';

/* -------------------------------------------------------------------------- */
/* Mốc của nhánh hoàn tác — cấp module (P2-4).                                  */
/* -------------------------------------------------------------------------- */

/**
 * Mốc sống qua lượt gắn lại màn, vì lịch sử zundo cũng sống qua nó: áp, rời màn, quay
 * lại, Ctrl+Z vẫn phải sinh một PUT. Khoá `projectId` + mã `Level`: đổi dự án thì xoá
 * hết; một lượt thay tầng từ ngoài (`serverReplaceSeq` tăng) cũng xoá, vì lượt ấy đã
 * xoá lịch sử nên không còn cú hoàn tác nào để gửi.
 */
export interface RatioMarks {
  scope: string;
  /** Tỷ lệ máy chủ đã nhận gần nhất, theo `Level`. */
  readonly saved: Map<string, number>;
  /** Tầng từng ở tỷ lệ tạm, kèm tỷ lệ tạm ấy — hoàn tác về nó thì phải nói ra (bước 5). */
  readonly provisionalBefore: Map<string, number>;
  /** K4: `scaleEvidence` của từng (tầng, tỷ lệ) đã gặp — hoàn tác / làm lại gửi lại đúng nguồn ấy. */
  readonly evidence: Map<string, ScaleEvidence>;
}

const ratioMarks: RatioMarks = { scope: '', saved: new Map(), provisionalBefore: new Map(), evidence: new Map() };

export const evidenceKey = (levelId: string, ratio: number): string => `${levelId}@${String(ratio)}`;

export function ratioMarksFor(projectId: string): RatioMarks {
  const scope = `${projectId}#${useStore.getState().serverReplaceSeq}`;

  if (ratioMarks.scope !== scope) {
    ratioMarks.scope = scope;
    ratioMarks.saved.clear();
    ratioMarks.provisionalBefore.clear();
    ratioMarks.evidence.clear();
  }

  return ratioMarks;
}

/** Chỉ cho test: quên mọi mốc. */
export function __resetScaleRatioMarks(): void {
  ratioMarks.scope = '';
  ratioMarks.saved.clear();
  ratioMarks.provisionalBefore.clear();
  ratioMarks.evidence.clear();
}
