import { useCallback, useEffect, useState } from "react";

/**
 * Seconds until another code may be asked for. Counts to a moment in time, so
 * it is still right after someone has been away in their mail app.
 */
export function useCooldown(seconds: number) {
  const [until, setUntil] = useState(() => Date.now() + seconds * 1000);
  const [left, setLeft] = useState(seconds);

  useEffect(() => {
    const tick = () => setLeft(Math.max(0, Math.ceil((until - Date.now()) / 1000)));
    tick();
    const timer = setInterval(() => {
      tick();
      if (Date.now() >= until) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);

  const restart = useCallback((wait = seconds) => setUntil(Date.now() + wait * 1000), [seconds]);
  return { left, restart };
}
