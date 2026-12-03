import { useEffect, useReducer } from 'react';
import { AppState } from 'react-native';

/**
 * Whole seconds left until `endsAt` (a Date.now() time), or null when nothing is counting down.
 * It reads the clock instead of counting ticks: JavaScript timers stop while the phone is locked
 * or Keep is in the background, and a timer should still be right when you come back.
 */
export function useSecondsLeft(endsAt: number | null): number | null {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (endsAt === null) return;
    const t = setInterval(() => refresh(), 250);
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, [endsAt]);
  return endsAt === null ? null : Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}
