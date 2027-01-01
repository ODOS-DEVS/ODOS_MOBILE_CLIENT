import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { ApiError } from "@/services/apiClient";
import { resourcesService } from "@/services/resourcesService";
import type { ResourceDetail, ResourceFeedback, ResourceHome, ResourceListParams, ResourceSummary } from "@/types/resources";
import type { ResourceViewer } from "@/utils/resources/cta";
import { HUB_PAGE_SIZE } from "@/utils/resources/hub";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

/** What was last read, so going back to a page shows it at once. Cleared by a new account. */
const kept = new Map<string, unknown>();

type Loaded<T> = { data: T | null; error: unknown; isLoading: boolean; reload: () => Promise<void> };

/** Reads `key` once per visit. What was there stays while it is read again. */
function useLoaded<T>(key: string | null, load: () => Promise<T>): Loaded<T> {
  const [, redraw] = useState(0);
  const [state, setState] = useState<{ key: string | null; error: unknown; busy: boolean }>({ key: null, error: null, busy: false });
  const run = useRef(load);
  const wanted = useRef(key);
  useEffect(() => {
    run.current = load;
    wanted.current = key;
  });

  const reload = useCallback(async () => {
    if (!key) return;
    setState({ key, error: null, busy: true });
    try {
      kept.set(key, await run.current());
      if (wanted.current === key) setState({ key, error: null, busy: false });
      else redraw((n) => n + 1);
    } catch (error) {
      if (wanted.current === key) setState({ key, error, busy: false });
    }
  }, [key]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const current = state.key === key;
  return {
    data: key ? ((kept.get(key) as T | undefined) ?? null) : null,
    error: current ? state.error : null,
    isLoading: Boolean(key) && (!current || state.busy),
    reload,
  };
}

/** Whose copy it is: the server picks some things by the reader. */
function useReader() {
  const { accessToken, user, isHydrating } = useAuth();
  return { accessToken: accessToken ?? null, who: user?.id ?? "guest", ready: !isHydrating, signedIn: Boolean(accessToken) };
}

export type Library = { home: ResourceHome; items: ResourceSummary[] };

/** The front page and every guide on it. The library is small, so it comes whole and filters without waiting. */
export function useResourceLibrary() {
  const { accessToken, who, ready } = useReader();
  return useLoaded<Library>(ready ? `library:${who}` : null, async () => {
    const [home, first] = await Promise.all([
      resourcesService.home(accessToken),
      resourcesService.list(accessToken, { limit: HUB_PAGE_SIZE }),
    ]);
    const items = [...first.items];
    while (items.length < first.total) {
      const next = await resourcesService.list(accessToken, { limit: HUB_PAGE_SIZE, offset: items.length });
      if (!next.items.length) break;
      items.push(...next.items);
    }
    return { home, items };
  });
}

export function useResourceSearch(params: ResourceListParams) {
  const { accessToken, who, ready } = useReader();
  return useLoaded(ready ? `search:${who}:${JSON.stringify(params)}` : null, () =>
    resourcesService.list(accessToken, { ...params, limit: HUB_PAGE_SIZE }),
  );
}

export function useMyResources(list: "saved" | "history") {
  const { accessToken, who, signedIn } = useReader();
  return useLoaded(signedIn ? `${list}:${who}` : null, () => resourcesService[list](accessToken));
}

/** One guide, with what this reader has done to it. */
export function useResource(slug: string | null) {
  const { accessToken, who, ready, signedIn } = useReader();
  const { showSuccessToast, showErrorToast } = useToast();
  const loaded = useLoaded<ResourceDetail>(ready && slug ? `one:${who}:${slug}` : null, () => resourcesService.detail(accessToken, slug ?? ""));
  const { data } = loaded;
  // What this person just chose, ahead of the server.
  const [saved, setSaved] = useState<boolean | null>(null);
  const [feedback, setFeedback] = useState<ResourceFeedback | null>(null);
  const [isSending, setIsSending] = useState(false);

  const readId = data?.id;
  useEffect(() => {
    // A view that isn't counted is nothing to tell the reader about.
    if (readId && slug) void resourcesService.recordView(accessToken, slug).catch(() => undefined);
  }, [readId, slug, accessToken]);

  const isSaved = saved ?? data?.viewer.bookmarked ?? false;

  const toggleSaved = useCallback(async () => {
    if (!slug || isSending) return;
    const next = !isSaved;
    setSaved(next);
    setIsSending(true);
    try {
      await resourcesService.setSaved(accessToken, slug, next);
      kept.delete(`saved:${who}`);
      showSuccessToast(next ? "Saved" : "Removed from saved");
    } catch {
      setSaved(!next);
      showErrorToast(next ? "Couldn't save it. Try again." : "Couldn't remove it. Try again.");
    } finally {
      setIsSending(false);
    }
  }, [accessToken, isSaved, isSending, showErrorToast, showSuccessToast, slug, who]);

  const answer = useCallback(
    async (helpful: boolean) => {
      if (!slug || isSending) return;
      const before = feedback;
      setFeedback(helpful ? "helpful" : "not_helpful");
      setIsSending(true);
      try {
        await resourcesService.feedback(accessToken, slug, helpful);
      } catch {
        setFeedback(before);
        showErrorToast("That didn't send. Try again.");
      } finally {
        setIsSending(false);
      }
    },
    [accessToken, feedback, isSending, showErrorToast, slug],
  );

  const status = loaded.error instanceof ApiError ? loaded.error.status : null;
  return {
    ...loaded,
    signedIn,
    isMissing: status === 404,
    isForMembers: status === 401 || status === 403,
    isSaved,
    feedback: feedback ?? data?.viewer.feedback ?? null,
    isSending,
    toggleSaved,
    answer,
    recordPlay: (event: "play" | "complete") => {
      if (slug) void resourcesService.recordPlay(accessToken, slug, event).catch(() => undefined);
    },
  };
}

/** What a guide's button may open for this person. */
export function useResourceViewer(): ResourceViewer {
  const { user } = useAuth();
  return useMemo(
    () => ({
      signedIn: Boolean(user),
      isVendor: user?.vendorStatus === "approved",
      // The account doesn't say what the shop trades in, so nobody is turned away for it here.
      offerings: user?.vendorStatus === "approved" ? ["products", "services"] : [],
      hasApplied: Boolean(user?.vendorStatus && user.vendorStatus !== "approved" && user.vendorStatus !== "none"),
    }),
    [user],
  );
}
