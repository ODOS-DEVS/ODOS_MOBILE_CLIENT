import { fetchSlots, quoteBooking } from "@/services/serviceMarketplaceService";
import type { BookingDraft, BookingQuote, BookingSlot } from "@/types/service";
import { useCallback, useEffect, useRef, useState } from "react";

type Answer<T> = { key: string; data?: T; error?: unknown };

/** Asks a question again whenever it changes, and ignores answers to an earlier one. */
function useAnswer<T>(key: string | null, ask: () => Promise<T>, wait = 0) {
  const [answer, setAnswer] = useState<Answer<T> | null>(null);
  const [round, setRound] = useState(0);
  const latest = useRef(ask);
  useEffect(() => {
    latest.current = ask;
  });
  useEffect(() => {
    if (!key) return;
    let live = true;
    const timer = setTimeout(() => {
      latest.current().then(
        (data) => live && setAnswer({ key, data }),
        (error) => live && setAnswer({ key, error }),
      );
    }, wait);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [key, round, wait]);
  const again = useCallback(() => {
    setAnswer(null);
    setRound((now) => now + 1);
  }, []);
  const current = Boolean(key) && answer?.key === key;
  return { last: answer?.data, data: current ? answer?.data : undefined, error: current ? answer?.error : undefined, isLoading: Boolean(key) && !current, again };
}

/** What the choices so far cost. The last price stays while the next is worked out. */
export function useBookingPrice(serviceId: string, draft: BookingDraft, ready: boolean) {
  const { packageId, addons, hours } = draft;
  const asked = { packageId, addons, hours };
  const key = ready && serviceId ? JSON.stringify([serviceId, asked]) : null;
  const { data, last, error, isLoading, again } = useAnswer<BookingQuote>(key, () => quoteBooking(serviceId, asked), 200);
  return { price: key ? (data ?? last ?? null) : null, isCurrent: Boolean(data), error, isLoading, retry: again };
}

export function useFreeTimes(serviceId: string, day: string | null, draft: Pick<BookingDraft, "packageId" | "addons" | "hours">) {
  const { packageId, addons, hours } = draft;
  const asked = { packageId, addons, hours };
  const key = day && serviceId ? JSON.stringify([serviceId, day, asked]) : null;
  const { data, error, isLoading, again } = useAnswer<BookingSlot[]>(key, () => fetchSlots(serviceId, day!, asked));
  return { times: data, error, isLoading, reload: again };
}
