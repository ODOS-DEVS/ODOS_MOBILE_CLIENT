import { rewriteMoneyText } from "@/utils/moneyText";
import assert from "node:assert/strict";

import {
  addLine,
  applyAgreedPrices,
  cartCount,
  cartSubtotal,
  groupLines,
  lineProblem,
  maxQuantity,
  readSavedLines,
  refreshLines,
  saveLines,
  setLineQuantity,
  toOrderItems,
  type CartLine,
} from "../utils/cartLines";
import { cardExpiryState } from "../utils/cardPayment";
import { describeCheckoutProblem, type ProblemLine } from "../utils/checkoutProblem";
import { offerIdeas, offerSums } from "../utils/offerMath";
import { paymentUnavailableReason, preselectPaymentMethod, type PayableMethod } from "../utils/paymentChoice";
import { isExpiredPayment, isLatePaymentOnClosedOrder, paymentOutcome } from "../utils/paymentOutcome";
import { readReturnParams } from "../utils/paymentReturn";
import { parsePendingPayment, PENDING_PAYMENT_TTL_MS } from "../utils/pendingPaymentRecord";
import { purchaseSteps } from "../utils/purchaseProgress";
import { cleanOptions, initialOption, missingChoice, needsChoosing } from "../utils/variantChoice";

// Size and colour
assert.equal(initialOption(["One size"]), "One size");
assert.equal(initialOption(["S", "M"]), null);
assert.equal(initialOption([]), null);
const shirt = { sizes: ["S", "M"], colors: ["Gold", "Blue"] };
// The page asks for the colour first.
assert.equal(missingChoice(shirt, null, null), "Select a colour");
assert.equal(missingChoice(shirt, null, "Blue"), "Select a size");
assert.equal(missingChoice(shirt, "M", null), "Select a colour");
assert.equal(missingChoice(shirt, "M", "Blue"), null);
assert.equal(missingChoice({ sizes: [], colors: [] }, null, null), null);
assert.equal(needsChoosing({ sizes: ["S", "M"], colors: [] }), true);
assert.equal(needsChoosing({ sizes: ["One size"], colors: ["Black"] }), false);
assert.deepEqual(cleanOptions([" S ", "S", "", null]), ["S"]);

// The cart keeps each size and colour apart, all the way into the order
const stole = { id: "p1", title: "Kente Stole", price: 150.5, storeId: "s1", stock: 5 };
let lines: CartLine[] = addLine([], { ...stole, selectedSize: "M", selectedColor: "Red", quantity: 2 });
lines = addLine(lines, { ...stole, selectedSize: "L", selectedColor: "Red" });
assert.equal(lines.length, 2);
lines = addLine(lines, { ...stole, selectedSize: "M", selectedColor: "Red" });
assert.deepEqual(lines.map((line) => line.quantity), [3, 1]);
assert.equal(cartCount(lines), 4);
assert.equal(cartSubtotal(lines), 602);
assert.deepEqual(
  toOrderItems(lines).map((item) => [item.product_id, item.title, item.selected_size, item.selected_color, item.quantity, item.unit_price]),
  [
    ["p1", "Kente Stole", "M", "Red", 3, 150.5],
    ["p1", "Kente Stole", "L", "Red", 1, 150.5],
  ],
);
assert.equal(cartSubtotal(addLine([], { ...stole, price: 33.33, quantity: 3 })), 99.99);
assert.equal(setLineQuantity(lines, lines[0].key, 99)[0].quantity, 5);

// An agreed price belongs to the size and colour it was agreed for, and to a number of them
const deal = new Map([[lines[0].key, { unitPrice: 120, reference: "neg-1", quantity: 2 }]]);
const agreed = applyAgreedPrices(lines, deal);
assert.deepEqual(toOrderItems(agreed).map((item) => item.unit_price), [120, 150.5]);
assert.equal(maxQuantity(agreed[0]), 2);
assert.equal(lineProblem(agreed[0]), "Your agreed price covers 2");
assert.equal(applyAgreedPrices(agreed, new Map())[0].negotiatedUnitPrice, null);

// What changed at the shop since
const fresh = refreshLines(lines, new Map([["p1", { id: "p1", title: "Kente Stole", price: 140, stock: 2, sizes: ["M", "L"], colors: ["Red"] }]]));
assert.equal(fresh[0].price, 140);
assert.equal(fresh[0].quantity, 3);
assert.equal(lineProblem(fresh[0]), "Only 2 left");
assert.equal(lineProblem(refreshLines(lines, new Map([["p1", { id: "p1", gone: true as const }]]))[0]), "Not available right now");
const bare = refreshLines(addLine([], stole), new Map([["p1", { id: "p1", title: "Kente Stole", price: 140, sizes: ["M", "L"] }]]));
assert.equal(bare[0].toChoose, "Select a size");

const two = addLine(lines, { id: "p2", title: "Sandals", price: 10, storeId: "s2" });
const open = new Map([["s1", { title: "Osu Shop" }]]);
assert.deepEqual(groupLines(two, open, { storesLoaded: true }).map((group) => [group.name, group.unavailable]), [["Osu Shop", false], ["Shop", true]]);
assert.equal(groupLines(two, open)[1].unavailable, false);

const kept = readSavedLines(saveLines(two));
assert.deepEqual(kept.map((line) => [line.key, line.quantity]), two.map((line) => [line.key, line.quantity]));
assert.deepEqual(readSavedLines("not json"), []);
assert.deepEqual(readSavedLines(JSON.stringify({ lines: [{ id: "x" }, null] })), []);

// Orders the server refuses
const rice: ProblemLine = { key: "a", productId: "vendor-product-a9043c796616", name: "Jasmine Rice 5kg", quantity: 5 };
const shoes: ProblemLine = { key: "b", productId: "vendor-product-d9a9acfb1651", name: "Leather Sandals", quantity: 2 };
const cart = [rice, shoes];
assert.deepEqual(describeCheckoutProblem("Only 3 left in stock for Jasmine Rice 5kg.", cart), {
  message: "Only 3 left in stock for Jasmine Rice 5kg.",
  lineKey: "a",
  fix: { kind: "setQuantity", quantity: 3 },
});
const fixOf = (message: string, held = cart) => describeCheckoutProblem(message, held).fix;
assert.deepEqual(fixOf("Only 50 left in stock for Jasmine Rice 5kg.", [{ ...rice, quantity: 60 }]), { kind: "setQuantity", quantity: 20 });
assert.deepEqual(fixOf("Leather Sandals is out of stock."), { kind: "remove" });
assert.deepEqual(fixOf("The flash sale price for Jasmine Rice 5kg is limited to 2 per customer; you can add 1 more."), { kind: "setQuantity", quantity: 1 });
assert.deepEqual(fixOf("The flash sale price for Leather Sandals is limited to 1 per customer; you have reached it."), { kind: "remove" });
const away = "The shop selling Leather Sandals is on vacation and isn't taking orders right now. Remove it to check out.";
assert.deepEqual(describeCheckoutProblem(away, cart), { message: away, lineKey: "b", fix: { kind: "remove" } });
const goneLine = describeCheckoutProblem("Product vendor-product-d9a9acfb1651 is no longer available for checkout.", cart);
assert.equal(goneLine.message, "Leather Sandals is no longer available.");
assert.deepEqual(goneLine.fix, { kind: "remove" });
const unknown = describeCheckoutProblem("Product vendor-product-ffff0000 is no longer available for checkout.", cart);
assert.doesNotMatch(unknown.message, /vendor-product-/);
assert.equal(unknown.fix, undefined);
assert.deepEqual(fixOf("The promo code SAVE10 is no longer valid for this order. Remove it and check the total before paying."), { kind: "removeVoucher" });
assert.deepEqual(describeCheckoutProblem("Some item prices changed. Refresh your cart and try again.", cart), {
  message: "A price changed while you were checking out. We've updated your order, so check the new total before you pay.",
  updated: true,
});

assert.deepEqual(
  fixOf(`The agreed price for ${rice.name} is only for Red, M. Remove this one from your cart and add it again at the current price.`),
  { kind: "remove" },
);

// Amounts the server wrote
assert.equal(rewriteMoneyText("GHS 25 OFF"), "GH₵25 OFF");
assert.equal(rewriteMoneyText("GHS 172.45 each (GHS 344.9 total), GHS 1500 left"), "GH₵172.45 each (GH₵344.90 total), GH₵1,500 left");

// Which way to pay
const wallet: PayableMethod = { id: "wallet", kind: "wallet" };
const momo: PayableMethod = { id: "generic-momo", kind: "momo" };
const card: PayableMethod = { id: "generic-card", kind: "card" };
const savedMomo: PayableMethod = { id: "pm-1", kind: "momo", isDefault: true };
const ghs = (value: number) => `GH₵${value.toFixed(2)}`;
const pick = (options: PayableMethod[], total: number, walletBalance: number, walletReady = true) =>
  preselectPaymentMethod(options, { total, walletBalance, walletReady });
assert.equal(pick([wallet, momo, card], 259, 0), momo);
assert.equal(pick([wallet, momo, card], 259, 300), wallet);
assert.equal(pick([wallet, momo], 259, 259), wallet);
assert.equal(pick([savedMomo, wallet, momo, card], 50, 500), savedMomo);
assert.equal(pick([wallet, momo], 10, 0, false), momo);
assert.equal(pick([wallet], 10, 0), wallet);
assert.equal(pick([], 10, 0), undefined);
const short = { total: 259, walletBalance: 0, walletReady: true };
assert.match(paymentUnavailableReason(wallet, short, ghs) ?? "", /GH₵0\.00.*GH₵259\.00/);
assert.equal(paymentUnavailableReason(momo, short, ghs), null);
assert.equal(paymentUnavailableReason(card, short, ghs), null);
assert.equal(cardExpiryState("12/26", new Date(2026, 11, 25)), "expiring");
assert.equal(cardExpiryState("11/26", new Date(2026, 11, 25)), "expired");
assert.equal(cardExpiryState("06/28", new Date(2026, 11, 25)), "ok");
assert.equal(cardExpiryState(undefined), "unknown");

// What a payment came to
assert.equal(isLatePaymentOnClosedOrder(true, { status: "cancelled" }), true);
assert.equal(isLatePaymentOnClosedOrder(true, { status: "expired" }), true);
assert.equal(isLatePaymentOnClosedOrder(true, { status: "processing" }), false);
assert.equal(isLatePaymentOnClosedOrder(false, { status: "cancelled" }), false);
assert.equal(isLatePaymentOnClosedOrder(true, undefined), false);
assert.equal(isExpiredPayment(" Expired "), true);
assert.equal(isExpiredPayment("failed"), false);
assert.equal(isExpiredPayment(null), false);
assert.equal(paymentOutcome("paid", { status: "confirmed" }), "paid");
assert.equal(paymentOutcome("successful"), "paid");
assert.equal(paymentOutcome("paid", { status: "cancelled" }), "closed");
assert.equal(paymentOutcome("pending", { status: "cancelled" }), "expired");
for (const status of ["failed", "cancelled", "abandoned"]) assert.equal(paymentOutcome(status), "failed");
for (const status of ["pending", "", null, "something new"]) assert.equal(paymentOutcome(status), "waiting");

const steps = purchaseSteps([
  { status: "payment_confirmed", occurred_at: "2026-12-25T10:01:00Z" },
  { status: "pending_payment", occurred_at: "2026-12-25T10:00:00Z" },
]);
assert.deepEqual(steps.map((step) => Boolean(step.at)), [true, true, false]);

// Finding an unfinished payment again
const now = Date.now();
const held = JSON.stringify({ reference: "r1", kind: "topup", at: now });
assert.equal(parsePendingPayment(held, now)?.reference, "r1");
assert.equal(parsePendingPayment(held, now + PENDING_PAYMENT_TTL_MS + 1), null);
assert.equal(parsePendingPayment("{", now), null);
assert.equal(parsePendingPayment(JSON.stringify({ reference: "r1", kind: "other", at: now }), now), null);
assert.deepEqual(readReturnParams("odosmobileexpo://payments/return?reference=a%20b&status=&kind=booking#x"), { reference: "a b", kind: "booking" });

// Offers, to the pesewa
const sums = offerSums(33.33, 3, 40);
assert.deepEqual(sums, { tooHigh: false, total: 99.99, saving: 20.01, percent: 17 });
assert.equal(offerSums(40, 1, 40)?.tooHigh, true);
assert.equal(offerSums(null, 1, 40), null);
for (const listed of [3, 12.5, 80, 450, 2400]) for (const idea of offerIdeas(listed)) assert.ok(idea > 0 && idea < listed);


console.log("buying: all checks passed");
