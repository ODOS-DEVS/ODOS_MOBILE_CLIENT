import assert from "node:assert/strict";

import type { SavedSearch } from "../types/shopperAlerts";
import { campaignTiming } from "../utils/campaignTiming";
import { inkFor } from "../utils/contrast";
import { defaultLayout, normaliseLayout, SECTION_KEYS } from "../utils/homeLayout";
import { pinned, shelf, shelfCount } from "../utils/homeRows";
import { savedItemNote } from "../utils/savedItemNote";
import {
  describeFilters,
  filtersFromParams,
  findSavedSearch,
  isSavable,
  normaliseQuery,
  savedSearchKey,
  savedSearchRoute,
  savedSearchTitle,
} from "../utils/savedSearch";
import { storefrontLayout } from "../utils/storefrontLayout";

const check = (name: string, run: () => void) => {
  run();
  console.log(`ok  ${name}`);
};
const keys = (layout: ReturnType<typeof normaliseLayout>) => layout.sections.map((section) => section.key);

// Home's layout

check("a layout that cannot be read gives the built-in one", () => {
  for (const bad of [null, undefined, 42, "layout", true, { sections: "everything" }, { sections: { hero: true } }]) {
    assert.deepEqual(keys(normaliseLayout(bad)), [...SECTION_KEYS]);
  }
  assert.equal(normaliseLayout(null).isDefault, true);
  assert.ok(defaultLayout().sections.every((section) => section.enabled));
});

check("everything switched off is not an empty Home", () => {
  const layout = normaliseLayout({ sections: SECTION_KEYS.map((key) => ({ key, enabled: false })) });
  assert.equal(layout.isDefault, true);
  assert.ok(layout.sections.every((section) => section.enabled));
});

check("rubbish rows go, good ones stay", () => {
  const layout = normaliseLayout({ sections: [null, "deals", 7, { key: "deals" }, {}] });
  assert.equal(keys(layout)[0], "deals");
  assert.deepEqual(new Set(keys(layout)), new Set(SECTION_KEYS));
});

check("the administrator's order, words, limit and picks are kept", () => {
  assert.deepEqual(keys(normaliseLayout({ sections: [{ key: "faq" }, { key: "deals" }, { key: "hero" }] })).slice(0, 3), ["faq", "deals", "hero"]);
  const [deals] = normaliseLayout({
    sections: [{ key: "deals", enabled: false, title: "Bargains", subtitle: "Sub", limit: 6.7, featured: ["p1", 5, null, "  "] }],
  }).sections;
  assert.deepEqual(deals, { key: "deals", enabled: false, title: "Bargains", subtitle: "Sub", limit: 6, featured: ["p1"] });
  const [plain] = normaliseLayout({ sections: [{ key: "deals", title: "   ", subtitle: 42 }] }).sections;
  assert.equal(plain.enabled, true);
  assert.equal(plain.title, null);
  assert.equal(plain.subtitle, null);
  for (const limit of [0, -3, "8", null, Number.NaN, Infinity]) {
    assert.equal(normaliseLayout({ sections: [{ key: "deals", limit }] }).sections[0].limit, null);
  }
});

check("sections the app and the layout do not both know", () => {
  const withoutServices = SECTION_KEYS.filter((key) => key !== "services").map((key) => ({ key }));
  const filled = keys(normaliseLayout({ sections: withoutServices }));
  assert.equal(filled.indexOf("services"), filled.indexOf("new_arrivals") + 1);
  assert.equal(filled.at(-1), "faq");
  assert.equal(keys(normaliseLayout({ sections: [{ key: "testimonials" }, { key: "hero" }] }))[0], "hero");
  const twice = normaliseLayout({ sections: [{ key: "deals", title: "First" }, { key: "deals", title: "Second" }] });
  assert.equal(keys(twice).filter((key) => key === "deals").length, 1);
  assert.equal(twice.sections[0].title, "First");
  assert.equal(normaliseLayout({ sections: [{ key: "hero" }], is_default: true }).isDefault, true);
  assert.equal(normaliseLayout({ sections: [{ key: "hero" }] }).isDefault, false);
});

// Rows

check("a shelf is eight, four, or what there is", () => {
  assert.deepEqual([20, 8, 7, 5, 4, 3, 0].map((count) => shelfCount(count)), [8, 8, 4, 4, 4, 3, 0]);
  assert.deepEqual([6, 2, 12].map((limit) => shelfCount(20, limit)), [4, 2, 8]);
  assert.deepEqual(shelf([1, 2, 3, 4, 5, 6]), [1, 2, 3, 4]);
});

check("picked items lead, in the order they were picked", () => {
  assert.deepEqual(pinned(["a", "b", "c", "d"], ["c", "gone", "a"], (item) => item), ["c", "a", "b", "d"]);
  assert.deepEqual(pinned(["a", "b"], [], (item) => item), ["a", "b"]);
});

// Saved searches

const saved = (over: Partial<SavedSearch> = {}): SavedSearch => ({
  id: "s1",
  name: null,
  query: "earbuds",
  scope: "products",
  filters: {},
  alertsEnabled: true,
  lastNotifiedAt: null,
  createdAt: "2026-12-01T00:00:00Z",
  ...over,
});

check("a saved search keeps the API's filters only", () => {
  const params = new URLSearchParams("q=buds&page=3&max_price=300&category=%20electronics%20&store=");
  assert.deepEqual(Object.entries(filtersFromParams(params)), [["category", "electronics"], ["max_price", "300"]]);
  assert.deepEqual(filtersFromParams({ city: ["Accra", "Tema"], category: "x" }, "services"), { city: "Accra" });
});

check("the same search twice is one search", () => {
  assert.equal(savedSearchKey("products", "  Wireless   Earbuds ", { b: "2", a: "1" }), savedSearchKey("products", "wireless earbuds", { a: "1", b: "2" }));
  assert.notEqual(savedSearchKey("products", "x", {}), savedSearchKey("services", "x", {}));
  const rows = [saved({ filters: { max_price: "300" } })];
  assert.equal(findSavedSearch(rows, "products", "Earbuds", { max_price: "300" })?.id, "s1");
  assert.equal(findSavedSearch(rows, "products", "earbuds", {}), undefined);
  assert.equal(isSavable("  ", {}), false);
  assert.equal(isSavable("", { category: "x" }), true);
  assert.equal(normaliseQuery("  a   b "), "a b");
});

check("a saved search opens where it was made", () => {
  assert.deepEqual(savedSearchRoute(saved({ filters: { category: "audio", evil: "1" } })), {
    pathname: "/(root)/screens/search",
    params: { q: "earbuds", category: "audio" },
  });
  assert.deepEqual(savedSearchRoute(saved({ scope: "services", query: "", filters: { city: "Accra" } })), {
    pathname: "/(root)/screens/services",
    params: { city: "Accra" },
  });
  assert.equal(savedSearchRoute(saved({ query: "" })).pathname, "/(root)/screens/products");
});

check("a saved search is described in words", () => {
  const money = (amount: number) => `GH₵${amount}`;
  assert.deepEqual(describeFilters({ category: "home-audio", max_price: "300", free: "1", sort: "price_low", tag: "new" }, money), [
    "Category: Home audio",
    "Up to GH₵300",
    "Free delivery",
    "Sorted by price, low to high",
    "New arrivals",
  ]);
  assert.deepEqual(describeFilters({ max_price: "abc", unknown: "x" }, money), []);
  assert.equal(savedSearchTitle(saved({ name: "Buds" })), "Buds");
  assert.equal(savedSearchTitle(saved()), "“earbuds”");
  assert.equal(savedSearchTitle(saved({ query: "", scope: "services" })), "All services");
});

// Shop pages

check("a shop page follows what the shop offers", () => {
  const page = (offerings: string[], productCount: number, serviceCount: number, productsPending = false) =>
    storefrontLayout({ offerings, productCount, serviceCount, productsPending });
  assert.deepEqual(page(["services"], 0, 3), { showProducts: false, showTabs: false, showDelivery: false, servicesOnly: true });
  assert.equal(page(["services"], 0, 0, true).showProducts, false);
  assert.deepEqual(page(["products"], 0, 0), { showProducts: true, showTabs: false, showDelivery: true, servicesOnly: false });
  assert.equal(page(["products", "services"], 4, 1).showTabs, true);
  assert.equal(page(["products", "services"], 0, 1).servicesOnly, true);
});

// Saved items

check("a saved item says the thing that matters most", () => {
  assert.equal(savedItemNote(undefined, 50), null);
  assert.equal(savedItemNote("gone", 50)?.text, "No longer available");
  assert.equal(savedItemNote({ price: 40, stock: 0 }, 50)?.text, "Out of stock");
  assert.match(savedItemNote({ price: 40, stock: 2 }, 50)?.text ?? "", /^Down from GH₵50/);
  assert.equal(savedItemNote({ price: 50, stock: 2 }, 50)?.text, "Only 2 left");
  assert.match(savedItemNote({ price: 60, stock: 20 }, 50)?.text ?? "", /^Up from GH₵50/);
  assert.equal(savedItemNote({ price: 50, stock: 20 }, 50), null);
  assert.equal(savedItemNote({ price: 50 }, undefined), null);
});

// Campaigns

check("time left comes from the server's count", () => {
  const long = "2020-01-01T00:00:00Z";
  assert.equal(campaignTiming({ secondsRemaining: 90, startsAt: long })?.label, "Ends in 1 min");
  assert.equal(campaignTiming({ secondsRemaining: 3600 * 5 })?.label, "Ends in 5 hours");
  assert.equal(campaignTiming({ secondsRemaining: 86_400 })?.label, "Ends tomorrow");
  assert.deepEqual(campaignTiming({ secondsRemaining: 86_400 * 9 }), { label: "9 days left", urgent: false });
  assert.equal(campaignTiming({ secondsRemaining: 0 }), null);
});

check("words on a chosen colour can be read", () => {
  assert.equal(inkFor("#0b3d2e"), "light");
  assert.equal(inkFor("#ffe08a"), "dark");
});
