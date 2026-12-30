import { useIsFocused } from "expo-router";
import { useEffect, useRef, useState } from "react";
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

/** The longest a timer can wait. */
const LONGEST = 2_147_000_000;
/** The clock on the phone and the one at ODOS are rarely the same second. */
const GRACE = 1500;

/** Reads the prices again once a sale is over, or when the shopper comes back to find it has ended. */
export function useWhenOver(endsAt: string | null | undefined, refresh: () => void) {
  const focused = useIsFocused();
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  });
  useEffect(() => {
    const end = endsAt ? Date.parse(endsAt) : NaN;
    if (!focused || Number.isNaN(end)) return;
    const wait = end + GRACE - Date.now();
    if (wait > LONGEST) return;
    const timer = setTimeout(() => latest.current(), Math.max(0, wait));
    return () => clearTimeout(timer);
  }, [endsAt, focused]);
}
