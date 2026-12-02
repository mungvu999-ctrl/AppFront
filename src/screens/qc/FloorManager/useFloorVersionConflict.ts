/**
 * BUG-36: lượt ghi tầng bị 409 `VERSION_CONFLICT` — tầng đã đổi ở tab khác hay bởi người khác. Không thử lại,
 * không ghi đè: `executeStep` đã lùi bước, màn hiện dải "Tầng đã đổi ở nơi khác" (cùng khuôn dải xung đột của
 * Cài đặt dự án), gọi đúng thay đổi chưa lưu để người dùng làm lại, và mời "Tải lại bản mới nhất".
 */

import { useCallback, useState } from 'react';

import { readWireError } from '@/lib/errors/wireError';

export const VERSION_CONFLICT_TITLE = 'Tầng đã đổi ở nơi khác';
export const RELOAD_LATEST_LABEL = 'Tải lại bản mới nhất';

export const versionConflictSentence = (label: string | undefined): string =>
  `Tầng này vừa được đổi ở tab khác hoặc bởi người khác, nên thay đổi của bạn chưa được lưu${
    label === undefined || label === '' ? '' : `: ${label.replace(/\.$/u, '')}`
  }. Tải lại bản mới nhất, rồi làm lại nếu vẫn cần.`;

export interface FloorVersionConflict {
  readonly message: string;
  readonly onReload: () => void;
}

export function useFloorVersionConflict(announce: (sentence: string) => void, reload: () => void) {
  const [message, setMessage] = useState<string | null>(null);
  /** `true` khi lỗi là xung đột phiên bản và đã được nói ra; nơi gọi khỏi báo lỗi chung. */
  const report = useCallback(
    (error: unknown, label?: string): boolean => {
      if (readWireError(error)?.code !== 'VERSION_CONFLICT') return false;
      const sentence = versionConflictSentence(label);
      setMessage(sentence);
      announce(sentence);
      return true;
    },
    [announce],
  );
  const onReload = useCallback(() => {
    setMessage(null);
    reload();
  }, [reload]);
  const conflict: FloorVersionConflict | null = message === null ? null : { message, onReload };

  return { report, conflict };
}
