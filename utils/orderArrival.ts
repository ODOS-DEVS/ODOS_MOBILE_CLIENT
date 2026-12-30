import type { Order } from "@/types/order";
import { deliveryIsActive, deliveryStep } from "@/utils/deliveryStatus";
import { clockTime, riderCanBeFollowed } from "@/utils/liveTracking";
import { onDayAt } from "@/utils/orderDates";
import { isOrderDelivered, isOrderLive, orderIsPaid, orderStateCopy } from "@/utils/orderState";
import { isCollect, packageIsGoingBack, packageWasSentAgain, rollupStatus, type PackageView } from "@/utils/orderView";

/** When and how an order reaches the shopper. The same rules as the website's `libs/order-arrival.ts`. */

/** Orders priced by distance promise a day; older ones have the names they were sold under. */
export function deliveryMethodLabel(order: Pick<Order, "delivery_method" | "deliver_on">): string {
  const { delivery_method: method } = order;
  if (method === "collect") return "Collect it yourself";
  if (order.deliver_on) return method === "same_day" ? "Fast delivery" : "Day delivery";
  if (method === "express") return "Express delivery";
  if (method === "same_day") return "Same-day delivery";
  return "Standard delivery";
}

/** Packages that arrive together. One the shop cancelled isn't in the visit any more. */
export function orderVisits(packages: readonly PackageView[]): PackageView[][] {
  const trips = new Map<number, PackageView[]>();
  const visits: PackageView[][] = [];
  for (const pkg of packages) {
    const trip = pkg.status === "cancelled" ? null : pkg.tripGroup;
    const together = trip === null ? undefined : trips.get(trip);
    if (together) {
      together.push(pkg);
      continue;
    }
    const visit = [pkg];
    visits.push(visit);
    if (trip !== null) trips.set(trip, visit);
  }
  return visits;
}

/** "Adom Fabrics, Kofi Shoes and Osu Bags" */
export function shopNames(packages: readonly Pick<PackageView, "storeName">[]): string {
  const names = packages.map((pkg) => pkg.storeName);
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

const DAY_MS = 86_400_000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "today", "tomorrow" or "Thursday 31 Dec". Ghana is on UTC all year. */
export function dayName(date: string, now = Date.now()): string | null {
  const day = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(day)) return null;
  const away = Math.round((day - Math.floor(now / DAY_MS) * DAY_MS) / DAY_MS);
  if (away === 0) return "today";
  if (away === 1) return "tomorrow";
  const on = new Date(day);
  return `${WEEKDAYS[on.getUTCDay()]} ${on.getUTCDate()} ${MONTHS[on.getUTCMonth()]}`;
}

/** When riders bring day deliveries. The API says the same at checkout. */
const DAY_WINDOW = "2pm to 7pm";

/** The day promised at checkout, while the order is still on its way. */
function promisedDay(order: Order, now: number): string | null {
  const day = order.deliver_on && !isCollect(order) ? dayName(order.deliver_on, now) : null;
  if (!day) return null;
  const late = Date.parse(`${order.deliver_on}T00:00:00Z`) < Math.floor(now / DAY_MS) * DAY_MS;
  if (late) return `Was due ${day}`;
  return order.delivery_method === "same_day" ? `Arriving ${day}` : `Arriving ${day}, ${DAY_WINDOW}`;
}

const TRIP_ORDER = [
  "pending_assignment",
  "offered",
  "accepted",
  "en_route_to_pickup",
  "arrived_at_pickup",
  "pickup_verification",
  "picked_up",
  "en_route_to_customer",
  "arrived_at_customer",
  "delivery_verification",
];

/** The package a shared visit is followed by: the shop the rider is at or riding to, then the shopper's door. */
export function visitLead(visit: readonly PackageView[]): PackageView | null {
  const coming = visit.filter(
    (pkg) =>
      pkg.delivery &&
      pkg.status !== "delivered" &&
      pkg.status !== "cancelled" &&
      !["cancelled", "delivered"].includes(pkg.delivery.status) &&
      !packageWasSentAgain(pkg),
  );
  // One turned down at the door goes back while the rest stay, so it doesn't speak for the visit.
  const kept = coming.filter((pkg) => !packageIsGoingBack(pkg));
  const speaking = kept.length ? kept : coming;
  const stage = (pkg: PackageView) => TRIP_ORDER.indexOf(pkg.delivery?.status ?? "");
  const collected = TRIP_ORDER.indexOf("picked_up");
  // A status outside the trip, such as nobody home, concerns the whole visit.
  const stopped = speaking.find((pkg) => stage(pkg) < 0);
  if (stopped) return stopped;
  const furthest = [...speaking].sort((a, b) => stage(b) - stage(a));
  return furthest.find((pkg) => stage(pkg) < collected) ?? furthest[0] ?? null;
}

export const visitIsFollowed = (visit: readonly PackageView[]) =>
  riderCanBeFollowed(visitLead(visit)?.delivery?.status, "shopper");

/** The visit to show first: a rider on the move, then something to collect or on the road, then what is still to come. */
export function visitToShow(visits: readonly PackageView[][]): number {
  const score = (visit: PackageView[]) => {
    const status = rollupStatus(visit);
    if (visitIsFollowed(visit)) return 4;
    if (status === "out_for_delivery" || status === "ready_to_collect") return 3;
    if (status === "delivered") return 1;
    return status === "cancelled" ? 0 : 2;
  };
  return visits.reduce((best, visit, index) => (score(visit) > score(visits[best]) ? index : best), 0);
}

export type VisitCode =
  | { kind: "code"; code: string; to: "rider" | "shop" }
  /** `packageId` is null for a rider's code: only ODOS support can make a new one. */
  | { kind: "locked"; packageId: string | null };

/** The one code for a visit: the rider's when one is bringing it, otherwise the shop's own. */
export function visitCode(visit: readonly PackageView[]): VisitCode | null {
  const open = visit.filter((pkg) => pkg.status !== "delivered" && pkg.status !== "cancelled");
  const kept = open.filter((pkg) => !packageIsGoingBack(pkg));
  const riders = kept.find((pkg) => pkg.delivery?.dropoffCode)?.delivery?.dropoffCode;
  if (riders) return { kind: "code", code: riders, to: "rider" };
  if (kept.some((pkg) => pkg.delivery?.dropoffCodeLocked)) return { kind: "locked", packageId: null };
  const shops = kept.find((pkg) => pkg.handoverCode)?.handoverCode;
  if (shops) return { kind: "code", code: shops, to: "shop" };
  const locked = kept.find((pkg) => pkg.handoverCodeLocked);
  return locked ? { kind: "locked", packageId: locked.id } : null;
}

export type Stage = {
  /** Where it is. */
  headline: string;
  /** When it comes, or when it came. */
  when: string | null;
  detail: string | null;
  /** How far along the four steps, or null when the order isn't on that road. */
  step: number | null;
  /** It is being handed over: the shopper has to be there and needs the code. */
  now?: boolean;
};

/** What the top of an order says: where it is and when, in one glance. */
export function stageOf(order: Order, visit: readonly PackageView[], now = Date.now()): Stage {
  const state = orderStateCopy(order);
  const collecting = isCollect(order);
  if (isOrderDelivered(order)) {
    return { headline: state.label, when: onDayAt(order.delivered_at) || null, detail: null, step: 3 };
  }
  if (!isOrderLive(order) || order.cancellation_status === "requested" || !orderIsPaid(order)) {
    return { headline: state.label, when: null, detail: state.detail, step: null };
  }

  const live = visit.filter((pkg) => pkg.status !== "cancelled");
  const lead = visitLead(visit)?.delivery?.status ?? null;
  const rolled = rollupStatus(visit);
  // Back at the shop, but a rider is being found or is already coming for it: it is moving again.
  const status = rolled === "rescheduled" && deliveryIsActive(lead) ? "preparing" : rolled;
  const shops = live.length > 1 ? "shops" : "shop";
  const readyBy = live.map((pkg) => pkg.readyBy ?? "").sort().pop();
  const readyAt = readyBy ? clockTime(readyBy) : null;
  const when = collecting
    ? readyAt && `Ready about ${readyAt}`
    : (promisedDay(order, now) ?? live.find((pkg) => pkg.eta && pkg.status !== "delivered")?.eta ?? null);

  if (live.length > 0 && status !== "delivered" && live.every((pkg) => pkg.status === "delivered" || packageIsGoingBack(pkg))) {
    const back = lead === "returned" || lead === null;
    return {
      headline: back ? "Back at the shop" : "Going back to the shop",
      when: null,
      detail: back
        ? "The rider couldn't hand it over. The shop can send it again, or you can cancel for a refund."
        : "The rider couldn't hand it over. Once it's back, the shop can send it again or you can cancel for a refund.",
      step: null,
    };
  }

  switch (status) {
    case "delayed": {
      const problem = live.find((pkg) => pkg.status === "delayed")?.problem?.replace(/_/g, " ").replace(/\.$/, "");
      return {
        headline: "Held up",
        when: null,
        detail: `${problem ? `${problem[0].toUpperCase()}${problem.slice(1)}. ` : ""}We're on it, and the shop has been told.`,
        step: null,
      };
    }
    case "rescheduled":
      return { headline: "Waiting for a new time", when: null, detail: "The shop will be in touch about when it goes out again.", step: 1 };
    case "ready_to_collect":
      return { headline: "Ready to collect", when: null, detail: "It's packed and waiting for you at the shop.", step: 2, now: true };
    case "delivered":
      return { headline: collecting ? "Collected" : "This part has arrived", when: null, detail: null, step: 3 };
    case "cancelled":
      return { headline: "This part was cancelled", when: null, detail: null, step: null };
    default:
  }

  if (lead && riderCanBeFollowed(lead, "shopper")) {
    const here = ["arrived_at_customer", "delivery_verification"].includes(lead);
    const out = here || lead === "customer_unavailable" || ["picked_up", "en_route_to_customer"].includes(lead);
    return { headline: deliveryStep(lead, "shopper"), when, detail: null, step: here ? 2.7 : out ? 2.2 : 1.5, now: here };
  }
  if (status === "out_for_delivery") {
    return { headline: "On its way to you", when, detail: null, step: 2 };
  }
  if (status === "preparing") {
    const finding = lead === "pending_assignment" || lead === "offered";
    return {
      headline: finding ? "Finding your rider" : live.length > 1 ? "The shops are packing" : "Being packed",
      when,
      detail: finding ? "We'll show who's bringing it as soon as a rider takes it." : null,
      step: finding ? 1.4 : 1,
    };
  }
  if (status === "confirmed") {
    return { headline: `The ${shops} accepted`, when, detail: "Packing comes next.", step: 0 };
  }
  return { headline: `Waiting for the ${shops}`, when, detail: `Your payment is in. The ${shops} will accept your order soon.`, step: -0.5 };
}
