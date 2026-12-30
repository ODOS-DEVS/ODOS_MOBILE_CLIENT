import type { Order, OrderItem, OrderPackage } from "@/types/order";
import { toOrderDelivery, type OrderDelivery } from "@/utils/deliveryStatus";

/**
 * An order as the shopper reads it: one status per package, and one for the order worked out from
 * them. The same rules as the website's `services/mappers.ts` and `libs/orders.ts`.
 */

export type FulfilmentStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  /** Packed and waiting at the counter, for someone who collects it themselves. */
  | "ready_to_collect"
  | "out_for_delivery"
  | "delivered"
  | "delayed"
  /** Waiting to go out again: the shopper asked for a new time, or the package is back at the shop. */
  | "rescheduled"
  | "cancelled";

export const STATUS_LABEL: Record<FulfilmentStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready_to_collect: "Ready to collect",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  delayed: "Delayed",
  rescheduled: "Rescheduled",
  cancelled: "Cancelled",
};

export type PackageView = {
  id: string;
  storeId: string | null;
  storeName: string;
  status: FulfilmentStatus;
  items: OrderItem[];
  itemsSubtotal: number;
  discountShare: number;
  deliveryFee: number;
  deliveryFeeWaived: boolean;
  eta: string | null;
  problem: string | null;
  /** Set once the shop hands the bag over. Before this there is nothing to confirm. */
  dispatchedAt: string | null;
  deliveredAt: string | null;
  autoReleaseAt: string | null;
  rescheduleRequestedAt: string | null;
  rescheduleNote: string | null;
  /** Packages with the same number arrive together. */
  tripGroup: number | null;
  readyBy: string | null;
  handoverCode: string | null;
  handoverCodeLocked: boolean;
  /** Null when no rider delivery exists for this package (the shop delivers itself, or not yet). */
  delivery: OrderDelivery | null;
};

export type HistoryEvent = { status: string; label: string; at: string; actorRole: string; packageId: string | null };

export type OrderView = {
  status: FulfilmentStatus;
  packages: PackageView[];
  history: HistoryEvent[];
};

const norm = (value?: string | null) => (value ?? "").trim().toLowerCase();
const humanise = (status: string) => status.replace(/[_-]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/**
 * Matched exactly, never by part of the word: `delivery_status` starts as "not_dispatched", and a
 * looser match once read every new order as on its way. "processing" and "ready" are two stages a
 * shopper has no use for; both mean the order is being prepared.
 */
const STAGE: Record<string, FulfilmentStatus> = {
  pending: "pending",
  confirmed: "confirmed",
  processing: "preparing",
  ready: "preparing",
  out_for_delivery: "out_for_delivery",
  delivered: "delivered",
  cancelled: "cancelled",
};

export const isCollect = (order: Pick<Order, "delivery_method">) => order.delivery_method === "collect";

function packageStatus(p: OrderPackage, collecting: boolean): FulfilmentStatus {
  if (p.cancelled_at) return "cancelled";
  if (p.delivered_at) return "delivered";
  if (p.delivery_problem_reason) return "delayed";
  // One that left once and is waiting to go out again keeps `dispatched_at`.
  if (p.delivery_status === "rescheduled") return "rescheduled";
  if (p.dispatched_at) return "out_for_delivery";
  if (collecting && norm(p.vendor_status) === "ready") return "ready_to_collect";
  return STAGE[norm(p.vendor_status)] ?? "pending";
}

const RANK: Record<FulfilmentStatus, number> = {
  pending: 0,
  confirmed: 1,
  preparing: 2,
  // Left the shop once, but not on its way now.
  rescheduled: 2.5,
  ready_to_collect: 3,
  out_for_delivery: 3,
  delivered: 4,
  delayed: -1,
  cancelled: -1,
};

/**
 * An order's status is the least advanced of its packages, so problems surface above "delivered".
 * Cancelled packages are ignored unless every package is cancelled.
 */
export function rollupStatus(packages: readonly Pick<PackageView, "status">[]): FulfilmentStatus {
  if (packages.some((p) => p.status === "delayed")) return "delayed";
  const live = packages.filter((p) => p.status !== "cancelled");
  if (live.length === 0) return "cancelled";
  return live.reduce<FulfilmentStatus>((least, p) => (RANK[p.status] < RANK[least] ? p.status : least), live[0].status);
}

function build(order: Order): OrderView {
  const raw = order.packages ?? [];
  const items = order.items ?? [];
  const collecting = isCollect(order);
  const byId = new Map(items.map((item) => [item.id, item]));
  const packages = raw.map((p): PackageView => {
    const own = (p.item_ids ?? []).flatMap((id) => byId.get(id) ?? []);
    return {
      id: p.id,
      storeId: p.store_id ?? null,
      storeName: p.store_name?.trim() || "The shop",
      status: packageStatus(p, collecting),
      // A single package with no item ids simply holds the whole order.
      items: own.length || raw.length > 1 ? own : items,
      itemsSubtotal: p.items_subtotal,
      discountShare: p.discount_share,
      deliveryFee: p.delivery_fee,
      deliveryFeeWaived: p.delivery_fee_waived,
      eta: p.tracking_eta?.trim() || null,
      problem: p.delivery_problem_reason ?? null,
      dispatchedAt: p.dispatched_at ?? null,
      deliveredAt: p.delivered_at ?? null,
      autoReleaseAt: p.auto_release_at ?? null,
      rescheduleRequestedAt: p.reschedule_requested_at ?? null,
      rescheduleNote: p.reschedule_note?.trim() || null,
      tripGroup: p.trip_group ?? null,
      readyBy: p.ready_by ?? null,
      handoverCode: p.handover_code?.trim() || null,
      handoverCodeLocked: Boolean(p.handover_code_locked),
      delivery: toOrderDelivery(p.delivery),
    };
  });
  return {
    status: packages.length ? rollupStatus(packages) : (STAGE[norm(order.vendor_status)] ?? "pending"),
    packages,
    history: (order.timeline ?? []).map((event) => ({
      status: event.status,
      label: event.note?.trim() || humanise(event.status),
      at: event.occurred_at,
      actorRole: event.actor_role,
      packageId: event.event_metadata?.package_id ?? null,
    })),
  };
}

const views = new WeakMap<Order, OrderView>();

export function orderView(order: Order): OrderView {
  const known = views.get(order);
  if (known) return known;
  const view = build(order);
  views.set(order, view);
  return view;
}

/**
 * Brings the riders and codes of the order on screen over to a newer copy that came without them.
 * Only a package that hasn't moved on since keeps its old one.
 */
export function withDeliveries(next: Order, shown: Order | null): Order {
  if (!shown || shown.id !== next.id) return next;
  const before = new Map(shown.packages.map((p) => [p.id, p]));
  return {
    ...next,
    packages: next.packages.map((p) => {
      const old = before.get(p.id);
      if (!old || p.cancelled_at || p.delivered_at) return p;
      const coded = p.handover_code || p.handover_code_locked ? p : old;
      return {
        ...p,
        delivery: p.delivery ?? old.delivery,
        handover_code: coded.handover_code,
        handover_code_locked: coded.handover_code_locked,
      };
    }),
  };
}

/* ---------- Progress of one package ---------- */

const DELIVERY_STEPS = ["confirmed", "preparing", "out_for_delivery", "delivered"] as const satisfies readonly FulfilmentStatus[];
const COLLECT_STEPS = ["confirmed", "preparing", "ready_to_collect", "delivered"] as const satisfies readonly FulfilmentStatus[];
type ProgressStep = (typeof DELIVERY_STEPS)[number] | (typeof COLLECT_STEPS)[number];

const progressSteps = (collecting: boolean): readonly ProgressStep[] => (collecting ? COLLECT_STEPS : DELIVERY_STEPS);

/** Exact again: "payment_confirmed" must not tick "Confirmed" the moment money clears. */
const STEP_EVIDENCE: Record<ProgressStep, readonly string[]> = {
  confirmed: ["confirmed"],
  preparing: ["processing", "ready"],
  ready_to_collect: ["ready"],
  out_for_delivery: ["out_for_delivery"],
  delivered: ["delivered"],
};

/**
 * When each step of a package happened, or null where nobody recorded it. The two stamps on the
 * package are its own; the order's history says whose package an entry is about, and an older entry
 * that doesn't can only speak for a package when it is the only one.
 */
export function stepEvidence(
  pkg: Pick<PackageView, "id" | "dispatchedAt" | "deliveredAt">,
  history: readonly HistoryEvent[],
  { packageCount, collecting }: { packageCount: number; collecting: boolean },
): (string | null)[] {
  const own = history.filter((event) => (event.packageId ? event.packageId === pkg.id : packageCount === 1));
  return progressSteps(collecting).map((step) => {
    if (step === "out_for_delivery" && pkg.dispatchedAt) return pkg.dispatchedAt;
    if (step === "delivered" && pkg.deliveredAt) return pkg.deliveredAt;
    const times = own.filter((event) => STEP_EVIDENCE[step].includes(event.status)).map((event) => event.at);
    return times.sort()[0] ?? null;
  });
}

export const packageTotal = (pkg: PackageView) => pkg.itemsSubtotal - pkg.discountShare + pkg.deliveryFee;

/** What has been paid back on an order, for cancelled parts and for returns. */
export const refundedTotal = (order: Order) =>
  (order.refunds ?? []).reduce((sum, refund) => sum + (refund.status === "successful" ? refund.amount : 0), 0) +
  order.return_requests.reduce((sum, request) => sum + (request.status === "refunded" ? (request.refund_amount ?? 0) : 0), 0);

/* ---------- Where a package is, for what can be done about it ---------- */

const COMING_BACK = ["return_required", "returning_to_vendor"];
type Whereabouts = Pick<PackageView, "status"> & { delivery: Pick<OrderDelivery, "status"> | null };

/** The rider brought it back undelivered, and the shop hasn't sent it out again itself. */
export const packageIsBack = (pkg: Whereabouts) => pkg.delivery?.status === "returned" && pkg.status !== "out_for_delivery";

/** The rider couldn't hand it over and is taking it back to the shop, or already has. */
export const packageIsGoingBack = (pkg: Whereabouts) => COMING_BACK.includes(pkg.delivery?.status ?? "") || packageIsBack(pkg);

/** The old delivery came back, and the shop has sent the package out again itself since. */
export const packageWasSentAgain = (pkg: Whereabouts) => pkg.delivery?.status === "returned" && pkg.status === "out_for_delivery";

/** Whether it has left the shop and could still be handed over, so there is something to confirm. */
export const packageMayArrive = (pkg: Whereabouts & Pick<PackageView, "dispatchedAt" | "deliveredAt">) =>
  Boolean(pkg.dispatchedAt && !pkg.deliveredAt && pkg.status !== "cancelled" && pkg.status !== "rescheduled" && !packageIsGoingBack(pkg));

/**
 * Whether the shop can be asked for another time. While an ODOS rider holds the package the API
 * refuses, because the rider is the one to talk to.
 */
export const packageMayBeRescheduled = (pkg: PackageView) =>
  pkg.status === "out_for_delivery" && !pkg.rescheduleRequestedAt && (!pkg.delivery || packageWasSentAgain(pkg));
