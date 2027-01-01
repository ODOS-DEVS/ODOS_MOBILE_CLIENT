import type {
  Booking,
  BookingDraft,
  BookingStatus,
  Party,
  Quotation,
  QuotationStatus,
  ServiceDetail,
  ServiceLocationMode,
  TimeWindow,
} from "@/types/service";

/**
 * What a booking or a quote may do next, and how each side reads it. The moves
 * mirror the API's own table (`service_booking_state.py`), so no button is
 * offered that it would refuse.
 */

const PROVIDER_MOVES: Record<BookingStatus, BookingStatus[]> = {
  pending_provider: ["confirmed", "pending_payment", "declined"],
  pending_payment: ["cancelled"],
  confirmed: ["in_progress", "completed", "cancelled"],
  in_progress: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  declined: [],
  expired: [],
  disputed: [],
};

const PROVIDER_LABELS: Record<BookingStatus, string> = {
  pending_provider: "Awaiting your response",
  pending_payment: "Awaiting payment",
  confirmed: "Booked",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
  declined: "Declined",
  expired: "Expired",
  disputed: "Payment on hold",
};

const CUSTOMER_LABELS: Record<BookingStatus, string> = {
  ...PROVIDER_LABELS,
  pending_provider: "Waiting for the provider",
  pending_payment: "Ready to pay",
  in_progress: "Work has started",
  disputed: "ODOS is looking into it",
};

export function bookingStatusLabel(status: BookingStatus, viewer: Party): string {
  return (viewer === "provider" ? PROVIDER_LABELS : CUSTOMER_LABELS)[status];
}

export const BOOKING_ACTION_LABELS: Partial<Record<BookingStatus, string>> = {
  confirmed: "Accept booking",
  pending_payment: "Accept, ask for payment",
  declined: "Decline",
  in_progress: "Start work",
  completed: "Mark complete",
  cancelled: "Cancel",
};

export function toBookingStatus(status: unknown): BookingStatus {
  const value = String(status ?? "").trim().toLowerCase();
  return value in PROVIDER_MOVES ? (value as BookingStatus) : "pending_provider";
}

/** As early as the API lets work begin. */
const EARLIEST_START = 12 * 60 * 60_000;

/** True once the time someone asked for has gone by unanswered. */
export const missedRequest = (booking: Pick<Booking, "status" | "scheduledStartAt">, now: number) =>
  booking.status === "pending_provider" && booking.scheduledStartAt !== null && Date.parse(booking.scheduledStartAt) <= now;

/**
 * A job paid for in advance can't be accepted straight to confirmed: the customer
 * would never be asked to pay. One whose time has passed can only be declined.
 */
export function providerActions(booking: Pick<Booking, "status" | "paymentTiming" | "isSelfBooking" | "scheduledStartAt">, now: number): BookingStatus[] {
  if (booking.isSelfBooking) return [];
  const moves = PROVIDER_MOVES[booking.status];
  if (missedRequest(booking, now)) return ["declined"];
  if (booking.status === "confirmed") {
    const tooEarly = booking.scheduledStartAt !== null && Date.parse(booking.scheduledStartAt) - now > EARLIEST_START;
    return tooEarly ? moves.filter((next) => next !== "in_progress") : moves;
  }
  if (booking.status !== "pending_provider") return moves;
  return moves.filter((next) => next !== (booking.paymentTiming === "free" ? "pending_payment" : "confirmed"));
}

/** The one step worth offering from a list. A job days away has nothing to start yet. */
export function providerNextStep(booking: Pick<Booking, "status" | "paymentTiming" | "isSelfBooking" | "scheduledStartAt">, now: number): BookingStatus | null {
  const next = providerActions(booking, now)[0];
  if (!next || next === "cancelled" || next === "declined") return null;
  return next === "completed" && completionOpensAt(booking.scheduledStartAt, now) ? null : next;
}

const rank = (booking: Pick<Booking, "status">) => (booking.status === "pending_provider" ? 0 : booking.status === "in_progress" ? 1 : 2);
const due = (booking: Pick<Booking, "scheduledStartAt" | "preferredDate">) => Date.parse(booking.scheduledStartAt ?? booking.preferredDate ?? "") || Infinity;

/** Open work: what waits on an answer, then what has begun, then the soonest. */
export const sortOpenBookings = (bookings: Booking[]) =>
  [...bookings].sort((a, b) => rank(a) - rank(b) || (due(a) === due(b) ? 0 : due(a) - due(b)) || Date.parse(a.createdAt) - Date.parse(b.createdAt));

const OPEN: BookingStatus[] = ["pending_provider", "pending_payment", "confirmed", "in_progress", "disputed"];
export const isBookingOpen = (status: BookingStatus) => OPEN.includes(status);

/** A move answers with the short record, so what only the full one carries is kept until it is read again. */
export const keepDetail = (before: Booking, after: Booking): Booking => ({
  ...after,
  providerNetAmount: after.providerNetAmount ?? before.providerNetAmount,
  history: after.history.length ? after.history : before.history,
});

/** Completing starts the clock on the payment, so the API refuses it before the job is due to start. */
export function completionOpensAt(startAt: string | null, now: number): Date | null {
  const start = startAt ? Date.parse(startAt) : NaN;
  return Number.isFinite(start) && start > now ? new Date(start) : null;
}

export const canCustomerCancel = (status: BookingStatus) =>
  status === "pending_provider" || status === "pending_payment" || status === "confirmed";

/** Where the work happens, as a shopper reads it unless told the provider is reading. */
const PLACES: Record<ServiceLocationMode, string> = {
  provider: "At their place",
  customer: "Comes to you",
  remote: "Online",
  agreed: "Arranged with you",
};
const PLACES_FOR_PROVIDER: Record<ServiceLocationMode, string> = {
  provider: "They come to you",
  customer: "You go to them",
  remote: "Online",
  agreed: "To be arranged",
};
export const placeLabel = (mode: string | null | undefined, viewer: "customer" | "provider" = "customer") =>
  mode ? ((viewer === "provider" ? PLACES_FOR_PROVIDER : PLACES)[mode as ServiceLocationMode] ?? null) : null;

export const TIME_WINDOWS: { value: TimeWindow; label: string }[] = [
  { value: "any", label: "Any time" },
  { value: "morning", label: "Morning" },
  { value: "afternoon", label: "Afternoon" },
  { value: "evening", label: "Evening" },
];

type Bookable = Pick<ServiceDetail, "pricingModel" | "locationModes" | "packages">;

/** Priced per job, so a shopper asks for a price where they would otherwise book. */
export const isQuoted = (service: Pick<ServiceDetail, "bookingType" | "pricingModel">) =>
  [service.bookingType, service.pricingModel].some((kind) => kind === "quote" || kind === "consultation");

/** The first choice still to make before the API can price the job. */
export function missingForPrice(service: Bookable, draft: BookingDraft): string | null {
  if (service.packages.some((pack) => pack.isActive) && !draft.packageId) return "Choose a package to continue.";
  if (service.pricingModel === "hourly" && !draft.packageId) {
    const hours = draft.hours ?? 0;
    if (hours <= 0) return "Tell us how many hours you need.";
    if (Math.round(hours * 2) !== hours * 2) return "Hours must be given in half-hour steps.";
  }
  return null;
}

/**
 * The first thing still missing before a booking would be taken, in the API's
 * own words. `minutes` is how long the priced job takes: with a length it goes
 * into a free time, without one it asks for a rough day.
 */
export function missingBookingField(service: Bookable, draft: BookingDraft, minutes: number): string | null {
  const price = missingForPrice(service, draft);
  if (price) return price;
  if (service.locationModes.length) {
    if (!draft.locationMode) return "Choose where the service should happen.";
    if (!service.locationModes.includes(draft.locationMode)) return "This provider does not offer that location option.";
    if (draft.locationMode === "customer" && !draft.locationAddress?.trim()) return "Add the address the provider should come to.";
  }
  if (minutes > 0) return draft.startAt ? null : "Choose a date and time.";
  return draft.preferredDate ? null : "Pick the day you’d like it done.";
}

const CUSTOMER_QUOTES: Record<Exclude<QuotationStatus, "sent">, string> = {
  requested: "Waiting for a price",
  accepted: "Accepted",
  declined: "Declined",
  expired: "Expired",
  withdrawn: "Withdrawn by the provider",
};
const PROVIDER_QUOTES: typeof CUSTOMER_QUOTES = {
  ...CUSTOMER_QUOTES,
  requested: "New request",
  withdrawn: "Withdrawn",
};
/** Once there is a price, whose turn it is says more than who sent the first one. */
export const quotationLabel = ({ status, canAccept }: Pick<Quotation, "status" | "canAccept">, viewer: Party) =>
  status === "sent" ? (canAccept ? "Your turn to answer" : "Waiting for them") : ((viewer === "provider" ? PROVIDER_QUOTES : CUSTOMER_QUOTES)[status] ?? "Closed");

export const isQuotationOpen = (status: QuotationStatus) => status === "requested" || status === "sent";
