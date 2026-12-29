import { useIsFocused } from "expo-router";
import { useEffect, useState } from "react";
import { getSecondsRemaining } from "@/utils/countdown";

/**
 * Seconds until something ends. It only counts while its screen is in front, and
 * once a minute when there is more than a day to go, so a row of sales costs
 * nothing behind another tab.
 */
export function useCountdown(endsAt?: string | null) {
  const focused = useIsFocused();
  const [now, setNow] = useState(() => Date.now());
  const left = getSecondsRemaining(endsAt, now);
  const step = left > 86_400 ? 60_000 : 1000;
  const running = focused && left > 0;

  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, step);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [running, step]);

  return left;
}
