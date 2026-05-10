import { useEffect, useState, useCallback, useRef } from 'react';

const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'touchstart', 'scroll', 'click'];

export function useIdleTimeout(timeoutMs: number = 10 * 60 * 1000) {
  const [locked, setLocked] = useState(false);
  const lastActivity = useRef(Date.now());

  const reset = useCallback(() => {
    lastActivity.current = Date.now();
    if (locked) setLocked(false);
  }, [locked]);

  const unlock = useCallback(() => {
    lastActivity.current = Date.now();
    setLocked(false);
  }, []);

  useEffect(() => {
    const onActivity = () => { lastActivity.current = Date.now(); };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));

    const interval = setInterval(() => {
      if (!locked && Date.now() - lastActivity.current > timeoutMs) {
        setLocked(true);
      }
    }, 15000);

    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
      clearInterval(interval);
    };
  }, [locked, timeoutMs]);

  return { locked, unlock, reset };
}
