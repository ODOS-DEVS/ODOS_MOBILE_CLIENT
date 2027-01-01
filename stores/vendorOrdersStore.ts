import {
  getVendorOrder,
  getVendorOrderSummary,
  listCancellationNotices,
  listVendorOrders,
  VENDOR_ORDERS_PAGE,
} from "@/services/vendorOrdersService";
import type { VendorOrder, VendorOrderQueue, VendorOrderSummary } from "@/types/vendorOrder";
import { queueOf, waitingSince } from "@/utils/vendorOrderFulfillment";
import { create } from "zustand";

type Token = string | null | undefined;

type QueueState = {
  ids: string[];
  hasMore: boolean;
  /** False until the first answer for this search. */
  loaded: boolean;
  loading: boolean;
  error: unknown;
};

const EMPTY: QueueState = { ids: [], hasMore: false, loaded: false, loading: false, error: null };
const QUEUES: VendorOrderQueue[] = ["new", "active", "done"];
const emptyQueues = (): Record<VendorOrderQueue, QueueState> => ({ new: EMPTY, active: EMPTY, done: EMPTY });

/** The most the server gives in one go, and a stop so a very old shop doesn't download everything. */
const BIG_PAGE = 100;
const MAX_BIG_PAGES = 10;

type VendorOrdersState = {
  byId: Record<string, VendorOrder>;
  queues: Record<VendorOrderQueue, QueueState>;
  query: string;
  summary: VendorOrderSummary | null;
  /** Orders whose shopper asked to cancel and is waiting for an answer. */
  requestIds: string[];
  /** Orders with a change on its way to the server. */
  busyIds: string[];

  load: (token: Token, queue: VendorOrderQueue) => Promise<void>;
  loadMore: (token: Token, queue: VendorOrderQueue) => Promise<void>;
  /** Everything in a queue, which sorting by value needs to be true. */
  loadAll: (token: Token, queue: VendorOrderQueue) => Promise<void>;
  search: (query: string) => void;
  refreshSummary: (token: Token) => Promise<void>;
  refreshOne: (token: Token, orderId: string) => Promise<VendorOrder>;
  put: (order: VendorOrder) => void;
  /** Runs a change on one order. When the change answers without the order, it is fetched again. */
  change: (token: Token, orderId: string, job: () => Promise<VendorOrder | unknown>) => Promise<void>;
  clear: () => void;
};

const isOrder = (value: unknown): value is VendorOrder =>
  Boolean(value && typeof value === "object" && "orderNumber" in value && "items" in value);

/** Puts an order in the queue it now belongs to, unless its place is on a page not loaded yet. */
function place(state: VendorOrdersState, order: VendorOrder) {
  const byId = { ...state.byId, [order.id]: order };
  const home = queueOf(order.status);
  const queues = { ...state.queues };
  for (const name of QUEUES) {
    const queue = queues[name];
    const here = queue.ids.includes(order.id);
    if (name !== home && here) {
      queues[name] = { ...queue, ids: queue.ids.filter((id) => id !== order.id) };
    }
    if (name === home && !here && queue.loaded && !state.query) {
      const first = name === "done" ? -1 : 1;
      const ids = [...queue.ids, order.id].sort((a, b) => first * (waitingSince(byId[a]) - waitingSince(byId[b])));
      if (!queue.hasMore || ids[ids.length - 1] !== order.id) queues[name] = { ...queue, ids };
    }
  }
  const asked = order.cancellationStatus === "requested" && home !== "done";
  const requestIds = state.requestIds.filter((id) => id !== order.id);
  return { byId, queues, requestIds: asked ? [...requestIds, order.id] : requestIds };
}

const withOrders = (byId: Record<string, VendorOrder>, orders: VendorOrder[]) => {
  const next = { ...byId };
  for (const order of orders) next[order.id] = order;
  return next;
};

/** Only the latest question about a queue may answer it. */
const asked: Record<VendorOrderQueue, number> = { new: 0, active: 0, done: 0 };
/** Goes up when the shop signs out, so late answers are dropped. */
let session = 0;

const NOTICES_EVERY_MS = 60_000;
let noticesReadAt = 0;

export const useVendorOrdersStore = create<VendorOrdersState>()((set, get) => {
  const patch = (queue: VendorOrderQueue, change: Partial<QueueState>) =>
    set((state) => ({ queues: { ...state.queues, [queue]: { ...state.queues[queue], ...change } } }));

  async function fetchInto(token: Token, queue: VendorOrderQueue, mode: "first" | "more" | "all") {
    if (!token) return;
    const turn = ++asked[queue];
    const started = session;
    const { query } = get();
    const current = () => turn === asked[queue] && started === session;
    patch(queue, { loading: true, error: null });
    try {
      const shown = get().queues[queue];
      // Coming back to a long list asks for as much as was on screen, so it doesn't jump.
      const again = Math.min(BIG_PAGE, Math.max(VENDOR_ORDERS_PAGE, shown.ids.length));
      const limit = mode === "all" ? BIG_PAGE : mode === "first" ? again : VENDOR_ORDERS_PAGE;
      const kept = mode === "more" ? shown.ids : [];
      const tail = mode === "first" ? shown.ids.slice(BIG_PAGE) : [];
      let rows = await listVendorOrders(token, { queue, q: query, offset: kept.length, limit });
      let hasMore = rows.length === limit;
      if (mode === "all") {
        for (let page = 1; hasMore && page < MAX_BIG_PAGES; page += 1) {
          const next = await listVendorOrders(token, { queue, q: query, offset: rows.length, limit });
          hasMore = next.length === limit;
          rows = [...rows, ...next];
        }
      }
      if (!current()) return;
      if (tail.length) hasMore = shown.hasMore;
      const ids = [...new Set([...kept, ...rows.map((order) => order.id), ...tail])];
      set((state) => ({ byId: withOrders(state.byId, rows) }));
      patch(queue, { ids, hasMore, loaded: true, loading: false });
    } catch (error) {
      if (current()) patch(queue, { error, loading: false });
    }
  }

  /**
   * The orders whose shopper is waiting for an answer. The server leaves them out of the lists
   * and the summary while they wait, so they are found through the notice sent for each one.
   */
  async function findRequests(token: Token, counted: number) {
    const started = session;
    const ids = new Set(get().requestIds);
    if (Date.now() - noticesReadAt > NOTICES_EVERY_MS) {
      noticesReadAt = Date.now();
      for (const id of await listCancellationNotices(token).catch(() => [])) ids.add(id);
    }
    const answers = await Promise.allSettled([...ids].map((id) => getVendorOrder(token, id)));
    const listed =
      counted > 0
        ? await Promise.all((["new", "active"] as const).map((queue) => listVendorOrders(token, { queue, offset: 0, limit: BIG_PAGE })))
        : [];
    // One that can't be opened is an order the seller bought from someone else.
    const orders = [...answers.flatMap((answer) => (answer.status === "fulfilled" ? [answer.value] : [])), ...listed.flat()];
    const found = new Map<string, VendorOrder>();
    for (const order of orders) {
      if (order.cancellationStatus === "requested" && queueOf(order.status) !== "done") found.set(order.id, order);
    }
    if (started !== session) return;
    set((state) => {
      // Another look may have found one while this was running.
      const newer = state.requestIds.filter((id) => !ids.has(id) && !found.has(id));
      return { byId: withOrders(state.byId, [...found.values()]), requestIds: [...found.keys(), ...newer] };
    });
  }

  return {
    byId: {},
    queues: emptyQueues(),
    query: "",
    summary: null,
    requestIds: [],
    busyIds: [],

    load: (token, queue) => fetchInto(token, queue, "first"),
    loadMore: async (token, queue) => {
      const { hasMore, loading } = get().queues[queue];
      if (hasMore && !loading) await fetchInto(token, queue, "more");
    },
    loadAll: (token, queue) => fetchInto(token, queue, "all"),

    search: (query) => {
      if (query === get().query) return;
      for (const queue of QUEUES) asked[queue] += 1;
      set({ query, queues: emptyQueues() });
    },

    refreshSummary: async (token) => {
      if (!token) return;
      const started = session;
      try {
        const summary = await getVendorOrderSummary(token);
        if (started !== session) return;
        set({ summary });
        await findRequests(token, summary.cancellationRequests);
      } catch {
        // The counts stay as they were; the list reports its own failures.
      }
    },

    refreshOne: async (token, orderId) => {
      const started = session;
      const order = await getVendorOrder(token, orderId);
      if (started === session) set((state) => place(state, order));
      return order;
    },

    put: (order) => set((state) => place(state, order)),

    change: async (token, orderId, job) => {
      set((state) => ({ busyIds: [...state.busyIds, orderId] }));
      try {
        const result = await job();
        if (isOrder(result)) get().put(result);
        // The change went through, so a failed look afterwards is not its failure.
        else await get().refreshOne(token, orderId).catch(() => undefined);
        void get().refreshSummary(token);
      } finally {
        set((state) => {
          const at = state.busyIds.indexOf(orderId);
          return { busyIds: state.busyIds.filter((_, index) => index !== at) };
        });
      }
    },

    clear: () => {
      session += 1;
      noticesReadAt = 0;
      set({ byId: {}, queues: emptyQueues(), query: "", summary: null, requestIds: [], busyIds: [] });
    },
  };
});
