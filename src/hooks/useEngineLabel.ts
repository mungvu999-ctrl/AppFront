import { useEffect, useState, useSyncExternalStore } from 'react';

import type { Autosave } from '../lib/autosave/createAutosave';
import { formatClockTime } from '../lib/format/datetime';

/** `null` → "Đã lưu lúc HH:mm" | "Lưu thất bại"; `dirty`/`saving`/`offline` giữ nhãn đang hiện. */
export function useEngineLabel(autosave: Autosave): string | null {
  const state = useSyncExternalStore(autosave.subscribe, autosave.getState, autosave.getState);
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    if (state === 'saved') {
      const lastSavedAt = autosave.getLastSavedAt();

      // Chưa lưu lần nào mà về 'saved' (engine `reset()` sau tải lại — BUG-415): bỏ nhãn lỗi cũ.
      setLabel(lastSavedAt === undefined ? null : `Đã lưu lúc ${formatClockTime(new Date(lastSavedAt))}`);

      return;
    }

    if (state === 'failed') {
      setLabel('Lưu thất bại');
    }

    // 'dirty' | 'saving' | 'offline': sticky — the label already on screen
    // stays put, exactly as it did while the old hand-rolled timer counted
    // down (it only ever wrote a new label from inside its own callback).
  }, [state, autosave]);

  return label;
}
