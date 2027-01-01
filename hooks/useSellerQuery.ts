import { useVendorSession } from "@/hooks/useVendorSession";
import { sellerAnswers as answers } from "@/utils/sellerAnswers";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

const FRESH_MS = 15_000;

type Shown<T> = { key: string; data?: T; error?: unknown; settled: boolean };

/**
 * Loads one thing for a seller screen, and again when the screen is returned to.
 *
 * When `key` changes, the last answer stays on screen with `isStale` true until the
 * new one lands, so switching from 7 to 30 days dims the figures instead of
 * blanking the page.
 */
export function useSellerQuery<T>(key: string | null, load: (accessToken: string) => Promise<T>) {
  const { accessToken, user } = useVendorSession();
  const fullKey = key && accessToken && user?.id ? `${user.id}:${key}` : null;
  const [shown, setShown] = useState<Shown<T> | null>(() => {
    const kept = fullKey ? answers.get(fullKey) : undefined;
    return kept && fullKey ? { key: fullKey, data: kept.data as T, settled: true } : null;
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const latest = useRef({ load, accessToken, fullKey });
  useEffect(() => {
    latest.current = { load, accessToken, fullKey };
  });

  const run = useCallback(async () => {
    const { load: fetchIt, accessToken: token, fullKey: forKey } = latest.current;
    if (!forKey || !token) return;
    try {
      const data = await fetchIt(token);
      answers.set(forKey, { data, at: Date.now() });
      if (latest.current.fullKey === forKey) setShown({ key: forKey, data, settled: true });
    } catch (error) {
      if (latest.current.fullKey !== forKey) return;
      // A failed refresh must not take away figures that are already on screen.
      setShown((now) => ({ key: forKey, data: now?.key === forKey ? now.data : undefined, error, settled: true }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (!fullKey) return;
      const kept = answers.get(fullKey);
      if (kept) setShown({ key: fullKey, data: kept.data as T, settled: true });
      if (!kept || Date.now() - kept.at > FRESH_MS) void run();
    }, [fullKey, run]),
  );

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    await run();
    setIsRefreshing(false);
  }, [run]);

  /** Puts a change on screen without asking again, after a save that returned the new record. */
  const setData = useCallback((change: (now: T | undefined) => T | undefined) => {
    const forKey = latest.current.fullKey;
    if (!forKey) return;
    setShown((now) => {
      const data = change(now?.key === forKey ? now.data : undefined);
      if (data !== undefined) answers.set(forKey, { data, at: Date.now() });
      return { key: forKey, data, settled: true };
    });
  }, []);

  const current = shown?.key === fullKey;
  return {
    data: shown?.data,
    error: current ? shown?.error : undefined,
    /** Nothing to show yet. */
    isLoading: Boolean(fullKey) && !(shown?.settled && (current || shown.data !== undefined)),
    /** Showing the previous choice while the new one loads. */
    isStale: Boolean(shown?.data !== undefined && !current),
    isRefreshing,
    refresh,
    setData,
  };
}
