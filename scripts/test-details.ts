import assert from "node:assert/strict";

import type { ChatMessage } from "../types/chat";
import { addressProblems, type AddressDraft } from "../utils/addressForm";
import { placeLine, realStreet, splitLandmark, streetToSend, tidyLandmark } from "../utils/addressWords";
import { mergeMessages } from "../utils/chatMessages";
import { mailHref, phoneHref } from "../utils/contactLinks";
import { joinNames, resolveActiveDeliveryMethod, visitsOf, whatHappensNext, type DeliveryOption, type DeliveryPackageQuote } from "../utils/delivery";
import { deliveryStep } from "../utils/deliveryStatus";
import { rewardWords, rewriteMoneyText } from "../utils/moneyText";
import { formatPhoneInput, normalizeGhanaPhone, validateGhanaPhone } from "../utils/phone";
import { placeNameProblem, tidyPlaceName } from "../utils/placeName";
import { normalizeWhatsappUrl } from "../utils/social";

// A house number is said once, and never lost
assert.equal(placeLine({ houseNumber: "12B", street: "Jacaranda Close", area: "Labone", city: "Accra" }), "12B Jacaranda Close, Labone, Accra");
assert.equal(placeLine({ houseNumber: "12b", street: "12B Jacaranda Close", area: "accra", city: "Accra" }), "12B Jacaranda Close, Accra");
assert.equal(placeLine({ houseNumber: "1", street: "12 Jacaranda Close", city: "Accra" }), "1 12 Jacaranda Close, Accra");
assert.equal(placeLine({ houseNumber: "7", street: "7, High Street", area: null, city: "Tema" }), "7, High Street, Tema");
assert.equal(placeLine({ houseNumber: null, street: "High Street", area: "", city: "Tema" }), "High Street, Tema");


// What it is near, the way people say it
assert.deepEqual(splitLandmark("Next to Melcom"), { word: "Next to", place: "Melcom" });
assert.deepEqual(splitLandmark(""), { word: "Near", place: "" });
assert.deepEqual(splitLandmark("At the junction"), { word: "", place: "At the junction" });
assert.equal(tidyLandmark("Behind "), "");
assert.equal(tidyLandmark("Near opposite Shell"), "Opposite Shell");
assert.equal(tidyLandmark("Near Melcom "), "Near Melcom");
assert.equal(streetToSend({ street: " ", landmark: "Behind Melcom" }), "Behind Melcom");
assert.equal(streetToSend({ street: "", landmark: "Near " }), "");
assert.equal(realStreet({ street: "Near Melcom", landmark: "Melcom" }), "");
assert.equal(realStreet({ street: "Ring Road", landmark: "Melcom" }), "Ring Road");
assert.equal(
  placeLine({ landmark: "opposite Shell", street: "Ring Road", houseNumber: "12B", area: "Dansoman", city: "Accra", gpsCode: "GA-143-2301" }),
  "Opposite Shell, 12B Ring Road, Dansoman, Accra, GhanaPost GA-143-2301",
);
assert.equal(placeLine({ landmark: "reception is on the ground floor", city: "Accra" }), "Reception is on the ground floor, Accra");
assert.equal(placeLine({ landmark: "Melcom", street: "Near Melcom", city: "Kasoa" }), "Near Melcom, Kasoa");

const draft: AddressDraft = {
  label: "", fullName: "Ama Mensah", phone: "0241234567", street: "High Street", region: "Greater Accra", city: "Accra",
  area: "", houseNumber: "", landmark: "", gpsCode: "", deliveryInstructions: "",
};
assert.deepEqual(addressProblems(draft), {});
assert.deepEqual(addressProblems({ ...draft, street: "", landmark: "Behind Melcom" }), {});
assert.deepEqual(Object.keys(addressProblems({ ...draft, street: "", landmark: "Behind " })), ["landmark"]);
assert.deepEqual(addressProblems({ ...draft, gpsCode: "ga-143-2301" }), {});
assert.deepEqual(Object.keys(addressProblems({ ...draft, phone: "", street: "Hi", region: "", gpsCode: "143" })).sort(), ["gpsCode", "landmark", "phone", "region"]);

// Phone numbers, however they are pasted
for (const typed of ["0241234567", "024 123 4567", "+233 24 123 4567", "233241234567", "00233241234567", "+233 (0)24-123-4567"]) {
  assert.equal(formatPhoneInput(typed), "0241234567", typed);
}
assert.equal(formatPhoneInput("233"), "233", "the code alone may be the start of anything");
assert.equal(normalizeGhanaPhone("24 123 4567"), "0241234567");
assert.equal(normalizeGhanaPhone("12345"), null);
assert.equal(validateGhanaPhone("0241234567"), null);
assert.ok(validateGhanaPhone("024123456") && validateGhanaPhone("2412345678"));

// Links made from what other people typed
assert.equal(phoneHref("0302 123-456 / 024 123 4567"), "tel:0302123456");
assert.equal(phoneHref("024 123 4567 or 020 123 4567"), "tel:0241234567");
assert.equal(phoneHref("+233 (0)24 123 4567"), "tel:+233241234567");
assert.equal(phoneHref("(030) 212 3456"), "tel:0302123456");
assert.doesNotMatch(phoneHref("*170#"), /[*#]/);
assert.equal(mailHref(" ama@example.com?bcc=x@y.z "), "mailto:ama@example.com");
assert.equal(normalizeWhatsappUrl("024 123 4567"), "https://wa.me/233241234567");
assert.equal(normalizeWhatsappUrl("+44 7700 900123"), "https://wa.me/447700900123");
assert.equal(normalizeWhatsappUrl("call me"), null);

// Delivery in words
const option = (id: DeliveryOption["id"], available = true): DeliveryOption => ({ id, title: id, subtitle: "", eta: "", amount: 0, available });
assert.equal(resolveActiveDeliveryMethod([option("economy"), option("same_day")], "same_day"), "same_day");
assert.equal(resolveActiveDeliveryMethod([option("collect"), option("economy"), option("same_day", false)], "same_day"), "economy");
const from = (storeName: string, deliveryFee: number, trip?: number): DeliveryPackageQuote => ({
  storeName, deliveryFee, trip, itemsSubtotal: 0, feeWaived: false, freeThreshold: 0,
});
assert.deepEqual(visitsOf([from("Adom", 10, 1), from("Osu", 5, 1), from("Tema", 20)]), [
  { names: ["Adom", "Osu"], fee: 15 },
  { names: ["Tema"], fee: 20 },
]);
assert.equal(joinNames(["Adom", "Osu", "Tema"]), "Adom, Osu and Tema");
const placed = (delivery_method: string, trips: (number | null)[]) =>
  whatHappensNext({ delivery_method, packages: trips.map((trip_group) => ({ trip_group })) } as Parameters<typeof whatHappensNext>[0]);
assert.match(placed("collect", [null]), /ready to collect/);
assert.match(placed("same_day", [1, 1]), /one visit/);
assert.match(placed("economy", [1, null, null]), /3 visits/);
assert.equal(deliveryStep("returning_to_vendor", "shopper"), "Your package is going back to the shop");
assert.equal(deliveryStep("returning_to_vendor", "seller"), "Coming back to your shop");
assert.equal(deliveryStep("brand_new_step", "shopper", "On a boat"), "On a boat");
assert.equal(deliveryStep("brand_new_step", "shopper"), "Brand new step");

// Amounts and offers the server words itself
assert.equal(rewriteMoneyText("GHS 1200.00 was added"), "GH₵1,200 was added");
assert.equal(rewardWords("BUY 2 GET 1 FREE"), "Buy 2 get 1 free");

// A chat being read again while messages arrive, leave and go
const said = (id: string, more: Partial<ChatMessage> = {}) => ({ id, senderUserId: "ama", text: id, isSending: false, ...more }) as ChatMessage;
const ids = (messages: ChatMessage[]) => messages.map((message) => message.id);
const one = said("1");
const two = said("2");
assert.deepEqual(ids(mergeMessages([one], [one], [one, two])), ["1", "2"], "missed while away, once");
assert.deepEqual(ids(mergeMessages([one], [one, two], [one, two])), ["1", "2"], "arrived live and in the answer, once");
assert.deepEqual(ids(mergeMessages([one], [one, two], [one])), ["1", "2"], "arrived after the answer was written");
assert.deepEqual(ids(mergeMessages([one, two], [two], [one, two])), ["2"], "deleted while asking");
assert.deepEqual(ids(mergeMessages([one, two], [one, two], [two])), ["2"], "deleted on the other side");
const sending = said("temp", { text: "hello", isSending: true });
assert.deepEqual(ids(mergeMessages([one], [one, sending], [one])), ["1", "temp"], "still on its way out");
assert.deepEqual(ids(mergeMessages([one], [one, sending], [one, said("3", { text: "hello" })])), ["1", "3"], "sent, though its answer isn't here yet");

// A town typed by hand: the same cases as the API's tests/test_custom_towns.py.
const keptTowns: [string, string][] = [
  ["Agbozume", "Agbozume"],
  ["  Ada   (Foah) ", "Ada (Foah)"],
  ["Teshie-Nungua", "Teshie-Nungua"],
  ["St. John's, Community 18/19", "St. John's, Community 18/19"],
  ["Ɔdɔ Kɛse", "Ɔdɔ Kɛse"],
  ["Ada\nFoah", "Ada Foah"],
  ["Ho\u200b\u202eHoe", "HoHoe"],
];
const refusedTowns = ["", "  ", "A", "12345", "...", "<b>Ho</b>", "https://evil.com", "www.evil", "prize.shop", "Ho 🎁", "=SUM(A1)", "Ho; drop", "{{7*7}}", "\u200b\u200b", "a".repeat(81)];
for (const [typed, name] of keptTowns) {
  assert.equal(placeNameProblem(typed), null, typed);
  assert.equal(tidyPlaceName(typed), name);
}
for (const typed of refusedTowns) assert.ok(placeNameProblem(typed), JSON.stringify(typed));

console.log("details: ok");
