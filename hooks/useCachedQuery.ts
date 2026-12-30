import { CONNECTION_RESUMED, useRealtime } from "@/context/RealtimeContext";
import { useLiveRefresh } from "@/hooks/useLiveRefresh";
import { readDevice, writeDevice } from "@/utils/deviceStorage";
import {
  classifyFetchError,
  fetchJsonCached,
  invalidateCachedUrl,
  peekCachedJson,
  subscribeCacheUpdates,
  type FetchErrorKind,
} from "@/utils/fetchCache";
import { useCallback, useEffect, useRef, useState } from "react";

type RealtimeEvent = Parameters<ReturnType<typeof useRealtime>["subscribe"]>[0];

type Options = {
  staleTimeMs?: number;
  accessToken?: string | null;
  /** Keep the answer on the phone under this name, so the next launch opens with it. */
  saveAs?: string;
  /** Read again when the server announces this. */
  event?: RealtimeEvent;
  /** Which announcements matter. All of them when left out. */
  concerns?: (payload: unknown) => boolean;
};

/** One busy shop can announce many changes a second. They are answered together. */
const GATHER_MS = 4000;

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);

function readSaved<T>(key: string): T | undefined {
  const saved = readDevice(key);
  if (!saved) return undefined;
  try {
    return JSON.parse(saved) as T;
  } catch {
    return undefined;
  }
}

type Held<T> = { url: string | null; data: T | undefined; problem: unknown };

/** Queries on screen now, so a pull on a page of many can reach all of them. */
const shown = new Map<string, Set<(force: boolean) => Promise<boolean>>>();

export async function refreshShownQueries(matches: (url: string) => boolean) {
  // One request each, however many parts of the page read it: the others hear the answer.
  const loads = [...shown].flatMap(([url, readers]) => (matches(url) ? [...readers].slice(0, 1) : []));
  return (await Promise.all(loads.map((load) => load(true)))).every(Boolean);
}

/**
 * One GET, shown from memory at once and brought up to date behind it. The raw
 * answer is kept, and only replaced when it differs, so a refresh that changes
 * nothing redraws nothing. Pass null to ask for nothing.
 */
export function useCachedQuery<T>(url: string | null, { staleTimeMs, accessToken, saveAs, event, concerns }: Options = {}) {
  const { subscribe } = useRealtime();
  const start = (): Held<T> => ({
    url,
    data: url ? (peekCachedJson<T>(url) ?? (saveAs ? readSaved<T>(saveAs) : undefined)) : undefined,
    problem: null,
  });
  const [stored, setHeld] = useState(start);
  let held = stored;
  if (held.url !== url) {
    held = start();
    setHeld(held);
  }

  const alive = useRef(false);
  const concernsRef = useRef(concerns);
  useEffect(() => {
    concernsRef.current = concerns;
  });

  const take = useCallback(
    (data: T) => {
      if (!alive.current) return;
      setHeld((now) => {
        if (now.url !== url) return now;
        if (same(now.data, data)) return now.problem ? { ...now, problem: null } : now;
        if (saveAs) writeDevice(saveAs, JSON.stringify(data));
        return { url, data, problem: null };
      });
    },
    [saveAs, url],
  );

  /** Resolves to whether it worked, for a screen that refreshes on request. */
  const load = useCallback(
    async (force: boolean) => {
      if (!url) return true;
      setHeld((now) => (now.url === url && now.problem ? { ...now, problem: null } : now));
      try {
        take(
          await fetchJsonCached<T>(url, {
            staleTimeMs,
            force,
            headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
          }),
        );
        return true;
      } catch (problem) {
        if (alive.current) setHeld((now) => (now.url === url ? { ...now, problem } : now));
        return false;
      }
    },
    [accessToken, staleTimeMs, take, url],
  );

  useEffect(() => {
    alive.current = true;
    void load(false);
    return () => {
      alive.current = false;
    };
  }, [load]);

  useEffect(() => {
    if (!url) return;
    const readers = shown.get(url) ?? new Set();
    readers.add(load);
    shown.set(url, readers);
    return () => {
      readers.delete(load);
      if (!readers.size) shown.delete(url);
    };
  }, [load, url]);

  useEffect(
    () =>
      subscribeCacheUpdates((changed, data) => {
        if (changed === url) take(data as T);
      }),
    [take, url],
  );

  useEffect(() => {
    if (!event || !url) return;
    let waiting: ReturnType<typeof setTimeout> | null = null;
    const stop = subscribe(event, (message) => {
      if (waiting || (concernsRef.current && !concernsRef.current(message.payload))) return;
      waiting = setTimeout(() => {
        waiting = null;
        invalidateCachedUrl(url);
        void load(true);
      }, GATHER_MS);
    });
    // Changes announced during a break are unknown, so anything past its time is read again.
    const stopResumed = subscribe(CONNECTION_RESUMED, () => void load(false));
    return () => {
      stop();
      stopResumed();
      if (waiting) clearTimeout(waiting);
    };
  }, [event, load, subscribe, url]);

  useLiveRefresh(async () => {
    await load(true);
  });

  const refresh = useCallback(() => load(true), [load]);
  const failed = held.data === undefined ? held.problem : null;

  return {
    data: held.data,
    isLoading: Boolean(url) && held.data === undefined && !held.problem,
    /** Set only when there is nothing to show instead. */
    problem: failed,
    /** The last request failed, whether or not an older answer is on screen. */
    failure: held.problem,
    errorKind: (failed ? classifyFetchError(failed) : "unknown") as FetchErrorKind,
    refresh,
  };
}
