import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

import type { Autosave, AutosaveState } from '@/lib/autosave/createAutosave';
import { formatClockTime } from '@/lib/format/datetime';
import { getAppAnnouncer, type Announcer } from '@/lib/input/announcer';
/* Nhập THEO TÊN, không default: default export của `vi.json` là một object literal liền
   khối nên Rollup phải giữ cả cuốn từ điển trong chunk vào. Đừng "dọn" về default.
   `autosave` phải đổi tên vì `useSaveIndicator` đã có tham số cùng tên. */
import { autosave as autosaveMessages, common } from '@/i18n/vi.json';

export interface SaveIndicatorResult {
  detail: string;
  label: string;
  state: AutosaveState;
}

export interface UseSaveIndicatorOptions {
  now?: () => number;
  tickIntervalMs?: number;
  /** Screen-reader announcer; defaults to the application's shared one. */
  announcer?: Announcer;
  /**
   * Shown AND spoken for `failed` instead of "…sẽ thử lưu lại…", when the caller knows a resend
   * cannot pass (409/422: the chip and the screen reader must say the same thing — BUG-300).
   */
  failedLabel?: string | null;
}

const SAVED_RELATIVE_THRESHOLD_MS = 60_000;
const DEFAULT_TICK_INTERVAL_MS = 30_000;

const interpolate = (template: string, values: Record<string, string>): string =>
  template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => values[key] ?? '');

const buildSavedResult = (lastSavedAt: number | undefined, now: number): SaveIndicatorResult => {
  if (lastSavedAt === undefined) {
    return { detail: autosaveMessages.idle, label: autosaveMessages.idle, state: 'saved' };
  }

  const absoluteLabel = interpolate(common.saved_at, { time: formatClockTime(new Date(lastSavedAt)) });
  const elapsedMs = now - lastSavedAt;

  if (elapsedMs <= SAVED_RELATIVE_THRESHOLD_MS) {
    return { detail: absoluteLabel, label: absoluteLabel, state: 'saved' };
  }

  const minutes = Math.floor(elapsedMs / 60_000);
  const relativeLabel = interpolate(autosaveMessages.savedRelative, { minutes: String(minutes) });

  return { detail: absoluteLabel, label: relativeLabel, state: 'saved' };
};

const isRetrying = (autosave: Autosave): boolean => autosave.getLastError?.() !== undefined;

const buildSaveIndicatorResult = (
  state: AutosaveState,
  lastSavedAt: number | undefined,
  now: number,
  failedLabel?: string | null,
  retrying = false,
): SaveIndicatorResult => {
  switch (state) {
    case 'dirty':
      // Lượt lưu vừa hỏng tạm (5xx) và đang chờ thử lại: chưa lưu, không phải "chờ đồng bộ" (SAV-004).
      return retrying
        ? { detail: autosaveMessages.retrying, label: autosaveMessages.retrying, state }
        : { detail: autosaveMessages.dirty, label: autosaveMessages.dirty, state };
    case 'saving':
      return { detail: autosaveMessages.saving, label: autosaveMessages.saving, state };
    case 'failed':
      return { detail: failedLabel ?? autosaveMessages.failed, label: failedLabel ?? autosaveMessages.failed, state };
    case 'offline':
      return { detail: autosaveMessages.offline, label: autosaveMessages.offline, state };
    case 'saved':
      return buildSavedResult(lastSavedAt, now);
  }
};

/**
 * Read-only view onto an `Autosave` instance: never calls `notifyChange`,
 * `saveNow`, or any API itself. Re-renders on every autosave state change
 * and, independently, every `tickIntervalMs` (default 30s) so a "saved"
 * label already on screen can age from an absolute time ("Đã lưu lúc 14:32")
 * into a relative one ("Đã lưu 2 phút trước") past `SAVED_RELATIVE_THRESHOLD_MS`
 * without requiring a state change to trigger the re-render.
 */
export function useSaveIndicator(autosave: Autosave, options: UseSaveIndicatorOptions = {}): SaveIndicatorResult {
  const now = options.now ?? Date.now;
  const tickIntervalMs = options.tickIntervalMs ?? DEFAULT_TICK_INTERVAL_MS;
  const state = useSyncExternalStore(autosave.subscribe, autosave.getState, autosave.getState);
  const [, forceTick] = useState(0);

  useEffect(() => {
    const intervalId = setInterval(() => {
      forceTick((tick) => tick + 1);
    }, tickIntervalMs);

    return () => clearInterval(intervalId);
  }, [tickIntervalMs]);

  // The autosave state spoken for a screen reader (invariant A7 says the
  // save happens with no button, so the voice is the only feedback a
  // non-sighted user gets): a completed save is polite, a failure or going
  // offline interrupts. `dirty` and `saving` stay silent — announcing every
  // keystroke's consequence would drown the reader. Only transitions speak;
  // the state already on screen at mount does not.
  const optionsRef = useRef(options);
  const previousStateRef = useRef<AutosaveState | null>(null);

  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const previous = previousStateRef.current;

    previousStateRef.current = state;

    if (previous === null || previous === state) {
      return;
    }

    const current = optionsRef.current;
    const announcer = current.announcer ?? getAppAnnouncer();
    const result = buildSaveIndicatorResult(
      state,
      autosave.getLastSavedAt(),
      (current.now ?? Date.now)(),
      current.failedLabel,
      isRetrying(autosave),
    );

    if (state === 'saved') {
      announcer.announce(result.detail);

      return;
    }

    if (state === 'failed' || state === 'offline' || (state === 'dirty' && previous === 'saving' && isRetrying(autosave))) {
      announcer.announce(result.label, 'assertive');
    }
  }, [state, autosave]);

  return buildSaveIndicatorResult(state, autosave.getLastSavedAt(), now(), options.failedLabel, isRetrying(autosave));
}
