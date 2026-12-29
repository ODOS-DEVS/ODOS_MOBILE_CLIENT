import { useAuth } from "@/context/AuthContext";
import { ApiError, apiJson } from "@/services/apiClient";
import type { DeliveryTrack, OrderTrackingRead, TrackRead } from "@/types/tracking";
import { toDeliveryTrack, toOrderTracks, trackPollInterval } from "@/utils/liveTracking";
import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { AppState } from "react-native";

export type TrackingState = {
  track: DeliveryTrack | null;
  /** When the last answer arrived, on this phone's clock. */
  fetchedAt: number;
};

type Options = {
  /** Off when no rider can be followed; see `riderCanBeFollowed`. */
  enabled: boolean;
  /** Tracking hears of a new step before the order does. Refetch the order here. */
  onStep?: () => void;
};

function watchApp(changed: () => void) {
  const listener = AppState.addEventListener("change", changed);
  return () => listener.remove();
}
const appIsActive = () => AppState.currentState !== "background" && AppState.currentState !== "inactive";

/** True while this screen is the one being looked at. Nothing should poll otherwise. */
export function useScreenIsWatched() {
  const focused = useIsFocused();
  const active = useSyncExternalStore(watchApp, appIsActive, appIsActive);
  return focused && active;
}

/** How long one question may take before it counts as a dropped connection. */
const ANSWER_WITHIN_MS = 12_000;

type Answers = { tracks: DeliveryTrack[]; fetchedAt: number };
const NOTHING: Answers = { tracks: [], fetchedAt: 0 };

/**
 * Asks where the rider is, for as long as the screen is watched and the delivery can still move.
 * The last answer stays through a dropped connection, and its age keeps growing on screen.
 */
function useTracks(path: string | null, read: (payload: unknown) => DeliveryTrack[], onStep?: () => void): Answers {
  const { accessToken } = useAuth();
  const watched = useScreenIsWatched();
  const [state, setState] = useState<Answers & { path: string | null }>({ ...NOTHING, path: null });
  const steps = useRef("");
  const heard = useRef(onStep);
  useEffect(() => {
    heard.current = onStep;
  });

  useEffect(() => {
    if (!path || !accessToken || !watched) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let request: AbortController | null = null;

    const ask = async () => {
      request = new AbortController();
      const limit = setTimeout(() => request?.abort(), ANSWER_WITHIN_MS);
      let wait: number | false;
      try {
        const tracks = read(await apiJson(path, { accessToken, signal: request.signal }));
        if (stopped) return;
        setState({ tracks, fetchedAt: Date.now(), path });
        const now = tracks.map((track) => track.status).join();
        // The first answer counts too: the order on screen may be older than it.
        if (now !== steps.current) {
          steps.current = now;
          heard.current?.();
        }
        wait = trackPollInterval(tracks.map((track) => track.status));
      } catch (error) {
        if (stopped) return;
        wait = trackPollInterval([], error instanceof ApiError ? error.status : 0);
      } finally {
        clearTimeout(limit);
      }
      if (wait !== false) timer = setTimeout(ask, wait);
    };

    void ask();
    return () => {
      stopped = true;
      clearTimeout(timer);
      request?.abort();
    };
  }, [accessToken, path, read, watched]);

  return path && state.path === path ? state : NOTHING;
}

const readOrder = (payload: unknown) => toOrderTracks(payload as OrderTrackingRead);
const readPackage = (payload: unknown) => {
  const track = toDeliveryTrack(payload as TrackRead | null);
  return track ? [track] : [];
};

/** Follows every package of a shopper's order with one request. Use it once per screen. */
export function useOrderTracking(orderId: string | undefined, { enabled, onStep }: Options) {
  const { tracks, fetchedAt } = useTracks(
    enabled && orderId ? `/orders/${encodeURIComponent(orderId)}/tracking` : null,
    readOrder,
    onStep,
  );
  const trackFor = useCallback(
    (packageId: string): TrackingState => ({
      track: tracks.find((t) => t.packageId === packageId || (t.packageId === null && tracks.length === 1)) ?? null,
      fetchedAt,
    }),
    [fetchedAt, tracks],
  );
  return { trackFor };
}

/** Follows the rider carrying this shop's package. */
export function useVendorOrderTracking(orderId: string | undefined, { enabled, onStep }: Options): TrackingState {
  const { tracks, fetchedAt } = useTracks(
    enabled && orderId ? `/vendor/orders/${encodeURIComponent(orderId)}/tracking` : null,
    readPackage,
    onStep,
  );
  return { track: tracks[0] ?? null, fetchedAt };
}
