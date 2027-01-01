import assert from "node:assert/strict";

import type { Booking, ProviderProject, ServiceCategory, ServicePackage } from "../types/service";
import { bookableDays, isoDay } from "../utils/bookingDays";
import { cancellationRefundPreview, cancellationTermsText, cancelledPaymentNote, isAlreadyCancelled } from "../utils/bookingTerms";
import { completionOpensAt, isQuoted, missingBookingField, providerActions, providerNextStep, sortOpenBookings } from "../utils/serviceBookings";
import { DURATION_CHOICES, durationDraft, durationMinutes, formatDuration, WORKING_DAY } from "../utils/serviceDuration";
import { listingEditTriggersReview, serviceDraft, serviceInput, serviceProblems, withPricing } from "../utils/serviceForm";
import { menuEditTriggersReview, photoTriggersReview } from "../utils/serviceReview";
import { groupTrades } from "../utils/serviceTrades";
import { timeLeft } from "../utils/timeLeft";
import { buildGalleryItems, framesForProject } from "../utils/workGallery";

const check = (name: string, run: () => void) => {
  run();
  console.log(`ok  ${name}`);
};

// Booking: what is still missing

const pack = (isActive: boolean) => ({ isActive }) as ServicePackage;
const hourly = { pricingModel: "hourly" as const, locationModes: ["customer" as const, "remote" as const], packages: [] as ServicePackage[] };
const fixed = { pricingModel: "fixed" as const, locationModes: ["customer" as const], packages: [] as ServicePackage[] };
const complete = { hours: 1, locationMode: "customer" as const, locationAddress: "12 Oyibi Road", startAt: "2026-12-23T08:00:00Z" };

check("a complete booking has nothing missing", () => assert.equal(missingBookingField(hourly, complete, 60), null));
check("hourly work needs hours, in half-hour steps", () => {
  assert.equal(missingBookingField(hourly, { ...complete, hours: null }, 60), "Tell us how many hours you need.");
  assert.equal(missingBookingField(hourly, { ...complete, hours: 1.25 }, 60), "Hours must be given in half-hour steps.");
  assert.equal(missingBookingField(hourly, { ...complete, hours: 1.5 }, 60), null);
});
check("a package comes first, and a retired one doesn't count", () => {
  assert.equal(missingBookingField({ ...fixed, packages: [pack(true)] }, complete, 60), "Choose a package to continue.");
  assert.equal(missingBookingField({ ...fixed, packages: [pack(false)] }, complete, 60), null);
  assert.equal(missingBookingField({ ...hourly, packages: [pack(true)] }, { ...complete, hours: null, packageId: "p" }, 60), null);
});
check("a place is needed, and an address only when someone travels to it", () => {
  assert.equal(missingBookingField(hourly, { ...complete, locationMode: null }, 60), "Choose where the service should happen.");
  assert.equal(missingBookingField(hourly, { ...complete, locationMode: "provider" }, 60), "This provider does not offer that location option.");
  assert.equal(missingBookingField(hourly, { ...complete, locationAddress: "  " }, 60), "Add the address the provider should come to.");
  assert.equal(missingBookingField(hourly, { ...complete, locationMode: "remote", locationAddress: null }, 60), null);
});
check("work with a length needs a time; without one, a day", () => {
  assert.equal(missingBookingField(fixed, { ...complete, startAt: null }, 120), "Choose a date and time.");
  assert.equal(missingBookingField(fixed, { ...complete, startAt: null }, 0), "Pick the day you’d like it done.");
  assert.equal(missingBookingField(fixed, { ...complete, startAt: null, preferredDate: "2026-12-23" }, 0), null);
});
check("work priced per job is asked about, not booked", () => {
  assert.equal(isQuoted({ bookingType: "request", pricingModel: "quote" }), true);
  assert.equal(isQuoted({ bookingType: "consultation", pricingModel: "fixed" }), true);
  assert.equal(isQuoted({ bookingType: "instant", pricingModel: "hourly" }), false);
});

// Provider: the next step

const now = Date.parse("2026-12-23T10:00:00Z");
const job = (extra: Partial<Booking>) => ({ id: "b", status: "confirmed", paymentTiming: "upfront", isSelfBooking: false, scheduledStartAt: null, preferredDate: null, createdAt: "2026-12-01T00:00:00Z", ...extra }) as Booking;

check("accepting paid work asks for the payment first", () => {
  assert.deepEqual(providerActions(job({ status: "pending_provider" })), ["pending_payment", "declined"]);
  assert.deepEqual(providerActions(job({ status: "pending_provider", paymentTiming: "free" })), ["confirmed", "declined"]);
  assert.deepEqual(providerActions(job({ status: "pending_provider", isSelfBooking: true })), []);
});
check("work can't be completed before it is due to start", () => {
  assert.equal(completionOpensAt("2026-12-24T09:00:00Z", now)?.toISOString(), "2026-12-24T09:00:00.000Z");
  assert.equal(completionOpensAt("2026-12-23T09:00:00Z", now), null);
  assert.equal(completionOpensAt(null, now), null);
});
check("a list offers one step, and none for a job days away", () => {
  assert.equal(providerNextStep(job({ status: "pending_provider" }), now), "pending_payment");
  assert.equal(providerNextStep(job({ scheduledStartAt: "2026-12-28T09:00:00Z" }), now), null);
  assert.equal(providerNextStep(job({ scheduledStartAt: "2026-12-23T12:00:00Z" }), now), "in_progress");
  assert.equal(providerNextStep(job({ status: "in_progress", scheduledStartAt: "2026-12-23T12:00:00Z" }), now), null);
  assert.equal(providerNextStep(job({ status: "pending_payment" }), now), null);
});
check("open work puts unanswered requests first, then the soonest", () => {
  const rows = [
    job({ id: "later", scheduledStartAt: "2026-12-30T09:00:00Z" }),
    job({ id: "soon", scheduledStartAt: "2026-12-24T09:00:00Z" }),
    job({ id: "undated" }),
    job({ id: "undated2", createdAt: "2026-12-02T00:00:00Z" }),
    job({ id: "new", status: "pending_provider", scheduledStartAt: "2026-12-31T09:00:00Z" }),
  ];
  assert.deepEqual(sortOpenBookings(rows).map((row) => row.id), ["new", "soon", "later", "undated", "undated2"]);
});

// Cancelling

const terms = { freeHours: 24, feePercent: 50 };
check("the terms read as one sentence", () => {
  assert.equal(cancellationTermsText(terms), "Free cancellation until 1 day before the start. After that you get 50% back.");
  assert.equal(cancellationTermsText({ freeHours: 6, feePercent: 100 }, "customers"), "Free cancellation until 6 hours before the start. After that customers get nothing back.");
  assert.equal(cancellationTermsText({ freeHours: null, feePercent: null }), null);
  assert.equal(cancellationTermsText({ freeHours: 24, feePercent: 0 }), null);
});
check("the refund shown follows the notice window", () => {
  assert.deepEqual(cancellationRefundPreview(terms, { amountPaid: 200, scheduledStartAt: "2026-12-25T10:00:00Z" }, now), { refund: 200, kept: 0, late: false });
  assert.deepEqual(cancellationRefundPreview(terms, { amountPaid: 200, scheduledStartAt: "2026-12-23T20:00:00Z" }, now), { refund: 100, kept: 100, late: true });
  assert.deepEqual(cancellationRefundPreview({ freeHours: 24, feePercent: 100 }, { amountPaid: 200, scheduledStartAt: "2026-12-23T20:00:00Z" }, now), { refund: 0, kept: 200, late: true });
});
check("a cancelled booking says where the money went", () => {
  assert.match(cancelledPaymentNote("partially_refunded", "customer") ?? "", /cancellation fee/);
  assert.equal(cancelledPaymentNote("refunded", "provider"), "The customer was refunded in full.");
  assert.equal(cancelledPaymentNote("paid", "customer"), null);
});
check("only a repeat cancel counts as already cancelled", () => {
  assert.equal(isAlreadyCancelled({ status: 400, message: "The booking is already in that state." }), true);
  assert.equal(isAlreadyCancelled({ status: 400, message: "A completed booking cannot become cancelled." }), false);
  assert.equal(isAlreadyCancelled({ status: 500, message: "already in that state" }), false);
});

// Lengths and times

check("a length reads in the words it was chosen by", () => {
  for (const choice of DURATION_CHOICES) assert.equal(formatDuration(choice.minutes), choice.label);
  assert.equal(formatDuration(0), "Depends on the job");
  assert.equal(formatDuration(300), "About 5 hours");
  assert.equal(formatDuration(1440), "About 3 days");
});
check("a typed length keeps its decimals, and a day is eight hours", () => {
  assert.equal(durationMinutes({ text: "2.5", unit: "hours" }), 150);
  assert.equal(durationMinutes({ text: "2,5", unit: "hours" }), 150);
  assert.equal(durationMinutes({ text: "5", unit: "days" }), 5 * WORKING_DAY);
  assert.equal(durationMinutes({ text: "", unit: "hours" }), null);
  for (const text of ["0", "abc", "-1", "1.2.3"]) assert.equal(durationMinutes({ text, unit: "hours" }), undefined);
  for (const minutes of [30, 90, 150, 480, 960]) assert.equal(durationMinutes(durationDraft(minutes)), minutes);
});
check("time left is rounded down, and gone once passed", () => {
  const at = (minutes: number) => new Date(now + minutes * 60_000).toISOString();
  assert.equal(timeLeft(at(0.5), now), "1 minute");
  assert.equal(timeLeft(at(20), now), "20 minutes");
  assert.equal(timeLeft(at(119), now), "1 hour");
  assert.equal(timeLeft(at(47 * 60), now), "47 hours");
  assert.equal(timeLeft(at(72 * 60), now), "3 days");
  assert.equal(timeLeft(at(-1), now), null);
  assert.equal(timeLeft(null, now), null);
});
check("days on offer respect the notice asked for", () => {
  const noon = new Date(2026, 11, 23, 12);
  assert.equal(bookableDays(0, 7, noon)[0], isoDay(noon));
  assert.equal(bookableDays(48, 7, noon)[0], "2026-12-25");
  assert.equal(bookableDays(0, 7, noon).at(-1), "2026-12-30");
});

// The provider's form

const filled = { ...serviceDraft(), title: "Knotless braids", categoryId: "c1", pricingModel: "fixed" as const, price: "150.50" };
check("a price keeps its pesewas", () => {
  assert.deepEqual(serviceProblems(filled), {});
  assert.equal(serviceInput(filled).basePrice, 150.5);
  assert.ok(serviceProblems({ ...filled, price: "" }).price);
});
check("work priced per job is sent as a quote, so shoppers can ask", () => {
  const quote = { ...filled, ...withPricing(filled, "quote") };
  assert.equal(serviceInput(quote).bookingType, "quote");
  assert.equal(serviceInput(quote).basePrice, 0);
  assert.deepEqual(serviceProblems({ ...quote, price: "" }), {});
  const back = { ...quote, bookingType: "quote" as const };
  assert.equal(serviceInput({ ...back, ...withPricing(back, "fixed") }).bookingType, "request");
});
check("cancellation terms need both boxes or neither", () => {
  assert.ok(serviceProblems({ ...filled, freeHours: "24" }).cancel);
  assert.ok(serviceProblems({ ...filled, freeHours: "24", feePercent: "101" }).cancel);
  assert.deepEqual(serviceProblems({ ...filled, freeHours: "24", feePercent: "0" }), {});
});
check("changed words send a live listing to review; a changed price doesn't", () => {
  assert.equal(listingEditTriggersReview("active", filled, { ...filled, serviceAreas: ["Accra"] }), true);
  assert.equal(listingEditTriggersReview("active", filled, { ...filled, price: "200" }), false);
  assert.equal(listingEditTriggersReview("draft", filled, { ...filled, title: "New name" }), false);
  const line = { name: "Medium", inclusions: ["Hair", "Wash"] };
  assert.equal(menuEditTriggersReview("active", null, line), true);
  assert.equal(menuEditTriggersReview("active", line, { ...line, inclusions: ["Hair ", "Wash", ""] }), false);
  assert.equal(photoTriggersReview("paused"), true);
  assert.equal(photoTriggersReview("pending_review"), false);
});

// Trades and past work

const category = (id: string, parentId: string | null = null) => ({ id, slug: id, title: id, parentId, sortOrder: 0 }) as ServiceCategory;
check("trades sit under their group, and an empty group is left out", () => {
  const groups = groupTrades([category("home"), category("plumbers", "home"), category("empty"), category("orphan", "gone")]);
  assert.deepEqual(groups.map(({ group, trades }) => [group.id, trades.map((trade) => trade.id)]), [["home", ["plumbers"]]]);
});
const project = (images: [string, "before" | "after" | "gallery"][], coverUrl: string | null = null) =>
  ({ id: "p1", title: "Master bath", coverUrl, images: images.map(([url, kind], index) => ({ id: `i${index}`, url, caption: null, kind, sortOrder: index })) }) as ProviderProject;
check("before and after photos pair in order, and none is lost", () => {
  assert.deepEqual(framesForProject(project([["b1", "before"], ["a1", "after"], ["b2", "before"], ["g1", "gallery"], ["a2", "after"], ["b3", "before"]])), [
    { type: "compare", before: "b1", after: "a1", caption: null },
    { type: "compare", before: "b2", after: "a2", caption: null },
    { type: "photo", url: "g1", caption: null },
    { type: "photo", url: "b3", caption: null },
  ]);
});
check("a photo shown in a project isn't shown twice", () => {
  const items = buildGalleryItems([project([["a1", "after"]], "a1")], [{ url: "a1", caption: null }, { url: "l1", caption: "Front room" }, { url: "l1", caption: null }], "Tiling");
  assert.deepEqual(items.map((item) => [item.title, item.coverUrl]), [["Master bath", "a1"], ["Front room", "l1"]]);
  assert.deepEqual(buildGalleryItems([project([])], [], "Tiling"), []);
});
