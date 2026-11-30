/**
 * Phím tắt của màn (I-01) — không một `addEventListener` nào ở đây (R-72) — và bảng gợi ý phím
 * của panel. Tách từ `useScaleCalibration.ts` (NHA-45).
 */

import { useMemo } from 'react';

import { useShortcut } from '@/hooks/useShortcut';
import { formatCombo, keyCapLabels, parseCombo } from '@/lib/input/shortcutRegistry';
import { MODIFIER_SHORTCUTS } from '@/lib/tools/shortcuts';

import { COPY } from './scaleCalibrationCopy';
import type { NudgeDirection, NudgeStep, ScaleShortcutHint } from './types';

export interface ScaleShortcutHandlers {
  readonly onCancelDrag: () => void;
  readonly onUndoWhileApplying: () => void;
  /** Ctrl+Z chỉ thuộc lượt áp khi lượt ấy còn đang gửi (BUG-725). */
  readonly isApplying: boolean;
  readonly onRemeasure: () => void;
  readonly onFitView: () => void;
  readonly onConfirmRealLength: () => void;
  readonly nudge: (direction: NudgeDirection, step: NudgeStep) => void;
  readonly onPlaceSegment: () => void;
  /** Người sửa được, và chưa có đoạn nào. */
  readonly canPlaceSegment: boolean;
}

/** Đăng ký phím của màn; trả bảng gợi ý phím cho panel. */
export function useScaleShortcuts({
  onCancelDrag,
  onUndoWhileApplying,
  isApplying,
  onRemeasure,
  onFitView,
  onConfirmRealLength,
  nudge,
  onPlaceSegment,
  canPlaceSegment,
}: ScaleShortcutHandlers): readonly ScaleShortcutHint[] {
  useShortcut({
    id: 'scaleCalibration.cancelDrag',
    combo: 'Escape',
    scope: 'canvas',
    description: COPY.shortcutCancelDrag,
    onTrigger: onCancelDrag,
  });
  // BUG-725: while an apply is in flight, Ctrl+Z belongs to that apply (canvas scope outranks `global.undo`, which
  // would otherwise undo an older step and leave screen and server on different ratios).
  useShortcut(
    {
      id: 'scaleCalibration.undoApplying',
      combo: 'Ctrl+Z',
      scope: 'canvas',
      description: COPY.shortcutUndoApplying,
      onTrigger: onUndoWhileApplying,
    },
    { enabled: isApplying },
  );
  useShortcut({
    id: 'scaleCalibration.remeasure',
    combo: 'R',
    scope: 'canvas',
    description: COPY.shortcutRemeasure,
    onTrigger: onRemeasure,
  });
  useShortcut({
    id: 'scaleCalibration.fitView',
    combo: 'F',
    scope: 'canvas',
    description: COPY.shortcutFitView,
    onTrigger: onFitView,
  });
  useShortcut({
    id: 'scaleCalibration.confirm',
    combo: 'Enter',
    scope: 'canvas',
    description: COPY.shortcutConfirm,
    onTrigger: onConfirmRealLength,
  });
  useShortcut({
    id: 'scaleCalibration.nudgeUp',
    combo: 'ArrowUp',
    scope: 'canvas',
    allowRepeat: true,
    description: COPY.shortcutNudgeFine,
    onTrigger: () => {
      nudge('up', 'fine');
    },
  });
  useShortcut({
    id: 'scaleCalibration.nudgeDown',
    combo: 'ArrowDown',
    scope: 'canvas',
    allowRepeat: true,
    description: COPY.shortcutNudgeFine,
    onTrigger: () => {
      nudge('down', 'fine');
    },
  });
  useShortcut({
    id: 'scaleCalibration.nudgeLeft',
    combo: 'ArrowLeft',
    scope: 'canvas',
    allowRepeat: true,
    description: COPY.shortcutNudgeFine,
    onTrigger: () => {
      nudge('left', 'fine');
    },
  });
  useShortcut({
    id: 'scaleCalibration.nudgeRight',
    combo: 'ArrowRight',
    scope: 'canvas',
    allowRepeat: true,
    description: COPY.shortcutNudgeFine,
    onTrigger: () => {
      nudge('right', 'fine');
    },
  });
  useShortcut({
    id: 'scaleCalibration.nudgeUpCoarse',
    combo: 'Shift+ArrowUp',
    scope: 'canvas',
    allowRepeat: true,
    description: COPY.shortcutNudgeCoarse,
    onTrigger: () => {
      nudge('up', 'coarse');
    },
  });
  useShortcut({
    id: 'scaleCalibration.nudgeDownCoarse',
    combo: 'Shift+ArrowDown',
    scope: 'canvas',
    allowRepeat: true,
    description: COPY.shortcutNudgeCoarse,
    onTrigger: () => {
      nudge('down', 'coarse');
    },
  });
  useShortcut({
    id: 'scaleCalibration.nudgeLeftCoarse',
    combo: 'Shift+ArrowLeft',
    scope: 'canvas',
    allowRepeat: true,
    description: COPY.shortcutNudgeCoarse,
    onTrigger: () => {
      nudge('left', 'coarse');
    },
  });
  useShortcut({
    id: 'scaleCalibration.nudgeRightCoarse',
    combo: 'Shift+ArrowRight',
    scope: 'canvas',
    allowRepeat: true,
    description: COPY.shortcutNudgeCoarse,
    onTrigger: () => {
      nudge('right', 'coarse');
    },
  });
  useShortcut(
    {
      id: 'scaleCalibration.placeSegment',
      combo: 'N',
      scope: 'canvas',
      description: COPY.shortcutPlaceSegment,
      onTrigger: onPlaceSegment,
    },
    { enabled: canPlaceSegment },
  );

  const shortcutHints = useMemo<readonly ScaleShortcutHint[]>(() => {
    const pressed = (
      [
        ['scaleCalibration.placeSegment', 'N', COPY.shortcutPlaceSegment],
        ['scaleCalibration.cancelDrag', 'Escape', COPY.shortcutCancelDrag],
        ['scaleCalibration.remeasure', 'R', COPY.shortcutRemeasure],
        ['scaleCalibration.confirm', 'Enter', COPY.shortcutConfirm],
        ['scaleCalibration.nudgeFine', 'ArrowLeft', COPY.shortcutNudgeFine],
        ['scaleCalibration.nudgeCoarse', 'Shift+ArrowLeft', COPY.shortcutNudgeCoarse],
      ] as const
    ).map(([id, combo, description]) => ({
      id,
      // Mặt phím người ta bấm ("Esc", "←"), không phải cách registry lưu ("ESCAPE") — BUG-085.
      comboLabel: keyCapLabels(formatCombo(parseCombo(combo))).join(' + '),
      description,
    }));

    // Shift khoá theo trục là một phím GIỮ, không phải một tổ hợp: `parseCombo`
    // từ chối nó vì nó không có phím chính, và `shortcutRegistry` không bao giờ
    // gọi một binding như vậy. Nhãn của nó lấy từ bảng `MODIFIER_SHORTCUTS` —
    // nơi repo đã đặt tên cho đúng phím ấy — chứ không gõ lại.
    const axisLock = MODIFIER_SHORTCUTS.find((entry) => entry.modifier === 'lockAxis');

    return axisLock === undefined
      ? pressed
      : [
          ...pressed,
          {
            id: 'scaleCalibration.axisLock',
            comboLabel: axisLock.keyLabel,
            description: COPY.shortcutAxisLock,
          },
        ];
  }, []);

  return shortcutHints;
}
