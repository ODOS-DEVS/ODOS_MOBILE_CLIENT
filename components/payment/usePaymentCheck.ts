import type { PaymentOutcome } from "@/utils/paymentOutcome";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";

/** Quick while someone is watching, then easier on their data. */
const nextDelay = (attempt: number) => (attempt < 10 ? 4_000 : attempt < 30 ? 10_000 : 30_000);

/**
 * Asks ODOS what became of a payment, and keeps asking until there is an answer.
 * The payment page's own word is never enough. `check` must keep its identity.
 */
export function usePaymentCheck<T>(check: (() => Promise<T>) | null, outcomeOf: (answer: T) => PaymentOutcome) {
  const [answer, setAnswer] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mounted = useRef(true);
  const busy = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const again = useCallback(async () => {
    if (!check || busy.current) return;
    busy.current = true;
    setIsChecking(true);
    try {
      const next = await check();
      if (!mounted.current) return;
      setAnswer(next);
      setError(null);
    } catch (problem) {
      if (mounted.current) setError(problem instanceof Error ? problem : new Error("Something went wrong."));
    } finally {
      busy.current = false;
      if (mounted.current) {
        setIsChecking(false);
        setAttempt((count) => count + 1);
      }
    }
  }, [check]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the first question, asked once on arrival
    void again();
  }, [again]);

  const outcome = answer === null ? null : outcomeOf(answer);
  const waiting = outcome === "waiting";
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => void again(), nextDelay(attempt));
    // Coming back from approving the prompt in another app is the likeliest moment for news.
    const seen = AppState.addEventListener("change", (state) => {
      if (state === "active") void again();
    });
    return () => {
      clearTimeout(timer);
      seen.remove();
    };
  }, [again, attempt, waiting]);

  return { answer, outcome, error, isChecking, again };
}
