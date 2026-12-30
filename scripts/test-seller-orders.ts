import assert from "node:assert/strict";

import type { VendorOrder } from "../types/vendorOrder";
import { withdrawalProblem } from "../utils/earnings";
import { formatElapsed } from "../utils/elapsed";
import { shopReceives } from "../utils/shopPayout";
import {
  deliveryModeNote,
  deliveryModeOptions,
  deliveryPriceProblems,
  fallbackMinutesProblem,
  riderAvailability,
  riderInviteProblems,
} from "../utils/vendorDelivery";
import {
  asksWhenReady,
  bulkSteps,
  canCancelVendorOrder,
  dayName,
  deliveryText,
  isVendorOrderOverdue,
  isWaitingToGoAgain,
  nextStep,
  vendorOrderStatusLabel,
} from "../utils/vendorOrderFulfillment";
import { vendorReturnActions, vendorReturnIsOpen, vendorReturnNeedsShop } from "../utils/vendorReturns";

// What the shop is paid
const paid = (netAmount: number | null, deliveryFee: number, shopDeliveryShare: number, fleet?: string, status = "delivered") =>
  shopReceives({ netAmount, deliveryFee, shopDeliveryShare, delivery: fleet ? { fleet, status } : null });
assert.equal(paid(90, 15, 0), 105);
assert.equal(paid(90, 15, 0, "vendor"), 105);
assert.equal(paid(90, 15, 0, "odos"), 90);
// The ODOS job was called off, or the package came back: the shop sends it and keeps the fee.
assert.equal(paid(90, 15, 0, "odos", "cancelled"), 105);
assert.equal(paid(90, 15, 0, "odos", "returned"), 105);
assert.equal(paid(90, 0, 20, "odos"), 70);
assert.equal(paid(90, 0, 200, "odos"), 0);
assert.equal(paid(90, 0, 20, "vendor"), 90);
assert.equal(paid(null, 15, 0), null);

// Who delivers
assert.deepEqual(deliveryModeOptions(10).map((option) => option.value), ["own", "odos", "hybrid"]);
assert.deepEqual(deliveryModeOptions(10).filter((option) => !option.usesOdos).map((option) => option.value), ["own"]);
assert.match(deliveryModeOptions(15)[2].pickup, /15 minutes/);
for (const fine of ["2", "120", " 10 "]) assert.equal(fallbackMinutesProblem(fine), null);
for (const wrong of ["", "1", "121", "7.5", "abc"]) assert.ok(fallbackMinutesProblem(wrong));
assert.match(deliveryModeNote("hybrid", 0) ?? "", /no riders yet/);
assert.equal(deliveryModeNote("hybrid", 2), null);
assert.equal(deliveryModeNote("own", 0), null);
assert.deepEqual(riderInviteProblems({ fullName: "Ama Mensah", phone: "054 123 4567" }), {});
assert.ok(riderInviteProblems({ fullName: " ", phone: "" }).fullName);
assert.match(riderInviteProblems({ fullName: "Kofi", phone: "05412345" }).phone ?? "", /10-digit/);
assert.equal(riderAvailability({ state: "online", minutesAway: 0 }), "1 minute away");
assert.equal(riderAvailability({ state: "busy", minutesAway: 3 }), "On a delivery");
assert.equal(riderAvailability({ state: "online", minutesAway: null }), "Online");

// Delivery prices
const limits = { maxFee: 100, maxFreeDeliveryThreshold: 5000, defaultEconomyFee: 15, defaultExpressFee: 25, defaultSameDayFee: 40 };
const prices = (economy: string, express: string, sameDay: string, threshold = "") =>
  deliveryPriceProblems({ economy, express, sameDay, threshold }, limits);
assert.deepEqual(prices("", "", ""), {});
assert.deepEqual(prices("0", "12.50", "1,0", "0").sameDay !== undefined, true);
assert.deepEqual(prices("0", "12.50", "13"), {});
assert.ok(prices("30", "", "").express, "an empty box counts as the ODOS price");
assert.ok(prices("", "", "20").sameDay);
assert.ok(prices("101", "", "").economy);

// Moving orders on
const order = (change: Partial<VendorOrder>) =>
  ({ id: "1", status: "pending", delivery: null, deliveryStatus: null, cancellationStatus: null, paidAt: null, placedAt: null, createdAt: null, ...change }) as unknown as VendorOrder;
const delivery = (status: string) => ({ status, fleet: "odos" }) as unknown as VendorOrder["delivery"];
assert.equal(nextStep(order({}))?.status, "confirmed");
assert.equal(nextStep(order({ status: "ready" }))?.label, "Send it out");
assert.equal(nextStep(order({ status: "ready", deliveryMethod: "collect" })), null, "the customer comes for it");
assert.equal(nextStep(order({ status: "ready", odosCollects: true })), null, "an ODOS rider comes for it");
assert.equal(nextStep(order({ status: "ready", delivery: delivery("en_route_to_pickup") })), null);
assert.equal(nextStep(order({ status: "out_for_delivery" })), null);
const back = order({ status: "out_for_delivery", deliveryStatus: "rescheduled", delivery: delivery("returned") });
assert.ok(isWaitingToGoAgain(back));
assert.ok(canCancelVendorOrder(back));
assert.ok(canCancelVendorOrder(order({ status: "confirmed" })));
assert.ok(!canCancelVendorOrder(order({ status: "ready" })));
assert.deepEqual(
  bulkSteps([order({}), order({ id: "2" }), order({ id: "3", status: "ready" }), order({ id: "4", cancellationStatus: "requested" })]).map(
    (step) => [step.status, step.orders.length],
  ),
  [["confirmed", 2]],
);
const now = Date.parse("2026-01-01T12:00:00Z");
assert.ok(isVendorOrderOverdue(order({ paidAt: "2026-01-01T11:15:00Z" }), now));
assert.ok(!isVendorOrderOverdue(order({ paidAt: "2026-01-01T11:16:00Z", placedAt: "2026-01-01T09:00:00Z" }), now));
assert.ok(asksWhenReady(order({})) && asksWhenReady(order({ status: "confirmed" })));
assert.ok(!asksWhenReady(order({ status: "confirmed", readyBy: "2026-01-01T13:00:00Z" })));
assert.deepEqual(["2026-01-01", "2026-01-02", "2026-01-05"].map((day) => dayName(day, now)), ["today", "tomorrow", "Monday 5 Jan"]);
assert.equal(deliveryText(order({ deliveryMethod: "standard", deliverOn: "2026-01-02" }), now), "Day delivery, tomorrow");
assert.equal(deliveryText(order({ deliveryMethod: "same_day", deliverOn: "2026-01-01", status: "delivered" }), now), "Fast delivery");
assert.equal(vendorOrderStatusLabel(order({ deliveryMethod: "collect", status: "ready" })), "Ready to collect");
assert.equal(formatElapsed(61), "1 hour 1 minute");
assert.equal(formatElapsed(26 * 60), "1 day 2 hours");

// Returns
const asked = (status: string) => ({ status, requestType: "refund", odosSettles: false });
assert.ok(vendorReturnIsOpen("awaiting_return") && vendorReturnIsOpen("received"));
for (const status of ["requested", "under_review", "approved", "awaiting_return"]) {
  assert.ok(!vendorReturnActions(asked(status)).some((action) => action.status === "refunded"), "never refund before the item is back");
}
assert.deepEqual(vendorReturnActions(asked("received")).map((action) => action.status), ["refunded"]);
assert.deepEqual(vendorReturnActions({ ...asked("received"), odosSettles: true }), [], "a big refund is paid by ODOS");
assert.equal(vendorReturnActions({ ...asked("received"), requestType: "exchange" })[0].label, "Refund instead");
assert.deepEqual(vendorReturnActions(asked("refunded")), []);
assert.ok(!vendorReturnNeedsShop({ ...asked("received"), odosSettles: true }) && vendorReturnNeedsShop(asked("requested")));

// Withdrawing
assert.equal(withdrawalProblem("150.50", 200), null);
assert.match(withdrawalProblem("19.99", 200) ?? "", /start at/);
assert.match(withdrawalProblem("200.01", 200) ?? "", /up to/);
assert.ok(withdrawalProblem("", 200));

console.log("Seller order checks passed.");
