import { mapProduct, type CatalogProductItem, type ProductApiItem } from "@/hooks/useCatalog";
import { fetchJsonCached, isGone, peekCachedJson } from "@/utils/fetchCache";
import { useCallback, useEffect, useRef, useState } from "react";

export type ProductPage = { products: ProductApiItem[]; hasMore: boolean };

type Options<T> = {
  /** The address of a page. Null while there is nothing to ask for yet. */
  url: ((offset: number, limit: number) => string) | null;
  /** Takes the products out of the answer. A plain list is the usual one. */
  read?: (payload: T, limit: number) => ProductPage;
  pageSize?: number;
  staleTimeMs?: number;
  /**
   * Fetch every page, not only as the list is scrolled. The API has no order of
   * its own to ask for, so sorting by price needs all of them on the phone.
   */
  everything?: boolean;
};

type Held<T> = {
  key: string;
  products: CatalogProductItem[];
  first: T | undefined;
  offset: number;
  hasMore: boolean;
  /** Products of the last question, still on screen while the new one is asked. */
  isOld: boolean;
  problem: unknown;
  moreProblem: unknown;
};

/** Enough for any one shelf. Past this, sorting on the phone stops being quick. */
const MOST = 1000;

const readList = (payload: unknown, limit: number): ProductPage => {
  const products = payload as ProductApiItem[];
  return { products, hasMore: products.length >= limit };
};

function join(current: CatalogProductItem[], more: CatalogProductItem[]) {
  const seen = new Set(current.map((product) => product.id));
  return [...current, ...more.filter((product) => !seen.has(product.id))];
}

/** A long list of products, a page at a time, with the first page shown from memory when it is known. */
export function useProductPages<T = ProductApiItem[]>({
  url,
  read,
  pageSize = 20,
  staleTimeMs = 60_000,
  everything = false,
}: Options<T>) {
  const key = url ? url(0, pageSize) : "";
  const parse = useRef({ url, read: read ?? (readList as (payload: T, limit: number) => ProductPage) });
  useEffect(() => {
    parse.current = { url, read: read ?? (readList as (payload: T, limit: number) => ProductPage) };
  });

  const [held, setHeld] = useState<Held<T>>(() => {
    const cached = key ? peekCachedJson<T>(key) : undefined;
    const page = cached === undefined ? null : (read ?? (readList as (payload: T, limit: number) => ProductPage))(cached, pageSize);
    return {
      key,
      products: page?.products.map(mapProduct) ?? [],
      first: cached,
      offset: page?.products.length ?? 0,
      hasMore: page?.hasMore ?? true,
      isOld: page === null,
      problem: null,
      moreProblem: null,
    };
  });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const run = useRef(0);
  const busy = useRef(false);

  const start = useCallback(
    async (force: boolean) => {
      if (!key) return true;
      const mine = ++run.current;
      busy.current = true;
      try {
        const payload = await fetchJsonCached<T>(key, { staleTimeMs, force });
        if (mine !== run.current) return true;
        const page = parse.current.read(payload, pageSize);
        setHeld({
          key,
          products: page.products.map(mapProduct),
          first: payload,
          offset: page.products.length,
          hasMore: page.hasMore && page.products.length > 0,
          isOld: false,
          problem: null,
          moreProblem: null,
        });
        return true;
      } catch (problem) {
        if (mine !== run.current) return false;
        setHeld((now) =>
          // What is on screen stays through a bad connection, but not once ODOS says it has gone.
          now.key === key && !now.isOld && !isGone(problem)
            ? now
            : { key, products: [], first: undefined, offset: 0, hasMore: false, isOld: false, problem, moreProblem: null },
        );
        return false;
      } finally {
        if (mine === run.current) busy.current = false;
      }
    },
    [key, pageSize, staleTimeMs],
  );

  useEffect(() => {
    void start(false);
    return () => {
      run.current += 1;
    };
  }, [start]);

  const loadMore = useCallback(async () => {
    const { url: address, read: take } = parse.current;
    if (!address || busy.current || held.key !== key || held.isOld || !held.hasMore) return;
    const mine = run.current;
    busy.current = true;
    setIsLoadingMore(true);
    try {
      const page = take(await fetchJsonCached<T>(address(held.offset, pageSize), { staleTimeMs }), pageSize);
      if (mine !== run.current) return;
      setHeld((now) => ({
        ...now,
        products: join(now.products, page.products.map(mapProduct)),
        offset: now.offset + page.products.length,
        hasMore: page.hasMore && page.products.length > 0,
        moreProblem: null,
      }));
    } catch (moreProblem) {
      if (mine === run.current) setHeld((now) => ({ ...now, moreProblem }));
    } finally {
      if (mine === run.current) busy.current = false;
      setIsLoadingMore(false);
    }
  }, [held.hasMore, held.isOld, held.key, held.offset, key, pageSize, staleTimeMs]);

  const wantsAll = everything && !held.isOld && held.hasMore && !held.moreProblem && held.products.length < MOST;
  useEffect(() => {
    if (wantsAll) void loadMore();
  }, [loadMore, wantsAll]);

  const refresh = useCallback(async () => {
    setIsRefreshing(true);
    const worked = await start(true);
    setIsRefreshing(false);
    return worked;
  }, [start]);

  const retry = useCallback(() => {
    setHeld((now) => ({ ...now, problem: null, isOld: true }));
    void start(true);
  }, [start]);

  const waiting = Boolean(key) && (held.key !== key || held.isOld);

  return {
    products: held.products,
    /** The first page as it came, for a page that carries more than products. */
    first: held.first,
    /** Nothing to show yet. */
    isLoading: waiting && held.products.length === 0,
    /** Older products are on screen while new ones are fetched. */
    isChanging: waiting && held.products.length > 0,
    isLoadingMore,
    /** Still collecting pages to sort them. */
    isCollecting: wantsAll,
    isRefreshing,
    hasMore: held.hasMore,
    problem: held.key === key ? held.problem : null,
    moreProblem: held.key === key ? held.moreProblem : null,
    loadMore,
    refresh,
    retry,
  };
}
