import { useCallback, useEffect, useState } from 'react';

/** Một giây, đặt tên để `local/no-raw-duration` thấy hằng số chứ không phải con số. */
const COUNTDOWN_TICK_MS = 1000;

/**
 * Đếm ngược khoá nút: sau một 429 (số giây chỉ để khoá, không in ra), hoặc thời gian chờ
 * "Gửi lại thư" (RV5#16, `secondsLeft` in ra ở viewmodel).
 *
 * @example
 * const { isLocked, lock } = useLockout();
 */
export function useLockout(): {
  readonly isLocked: boolean;
  readonly secondsLeft: number;
  /** What the lock is for (the sign-in email); '' when the caller locks without a key. */
  readonly lockedKey: string;
  readonly lock: (seconds: number, key?: string) => void;
} {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [lockedKey, setLockedKey] = useState('');

  useEffect(() => {
    if (secondsLeft <= 0) {
      return undefined;
    }

    const timer = setInterval(() => {
      setSecondsLeft((remaining) => (remaining > 0 ? remaining - 1 : 0));
    }, COUNTDOWN_TICK_MS);

    return () => {
      clearInterval(timer);
    };
  }, [secondsLeft]);

  const lock = useCallback((seconds: number, key = '') => {
    setSecondsLeft(seconds);
    setLockedKey(key);
  }, []);

  return { isLocked: secondsLeft > 0, secondsLeft, lockedKey, lock };
}
