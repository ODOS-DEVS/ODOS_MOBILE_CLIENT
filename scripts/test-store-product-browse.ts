import assert from "node:assert/strict";

import { activeCount, filterProducts, filtersFromRoute, needsEverything, PRICE_BANDS, priceWords, routeFromFilters } from "../utils/productFilters";

const products = [
  { id: "shirt", storeId: "a", price: 90, oldPrice: 120, stock: 4, rating: 4.1, reviews: "3", category: "Fashion", subcategory: "Men's shirts" },
  { id: "phone", storeId: "b", price: 900, stock: 0, rating: 4.8, reviews: "40", categorySlugs: ["electronics"] },
  { id: "case", storeId: "b", price: 40, stock: 9, rating: 4.8, reviews: "2", categorySlugs: ["electronics", "accessories"] },
  { id: "rug", storeId: "c", price: 200, oldPrice: 200, category: "Home & Living" },
];
const ids = (filters: Parameters<typeof filterProducts>[1], free?: Set<string>) => filterProducts(products, filters, free).map(({ id }) => id);

const check = (name: string, run: () => void) => {
  run();
  console.log(`ok  ${name}`);
};

check("no filters keeps the server's order", () => assert.deepEqual(ids({}), ["shirt", "phone", "case", "rug"]));

check("category and type match by name or address", () => {
  assert.deepEqual(ids({ category: "electronics" }), ["phone", "case"]);
  assert.deepEqual(ids({ category: "home-and-living" }), ["rug"]);
  assert.deepEqual(ids({ subcategory: "Men’s Shirts" }), ["shirt"]);
});

check("store, sale, delivery and stock", () => {
  assert.deepEqual(ids({ store: "b" }), ["phone", "case"]);
  assert.deepEqual(ids({ onSale: true }), ["shirt"], "a price equal to the old one is not a sale");
  assert.deepEqual(ids({ freeDelivery: true }, new Set(["c"])), ["rug"]);
  assert.deepEqual(ids({ freeDelivery: true }), []);
  assert.deepEqual(ids({ inStock: true }), ["shirt", "case", "rug"], "unknown stock is not sold out");
});

check("price bands hold both of their ends", () => {
  assert.deepEqual(ids({ maxPrice: 50 }), ["case"]);
  assert.deepEqual(ids({ minPrice: 50, maxPrice: 200 }), ["shirt", "rug"]);
  for (const { label, min, max } of PRICE_BANDS) assert.equal(priceWords({ minPrice: min, maxPrice: max }), label);
  assert.equal(priceWords({ maxPrice: 75 }), "Up to GH₵75");
  assert.equal(priceWords({}), null);
});

check("sorting", () => {
  assert.deepEqual(ids({ sort: "price-asc" }), ["case", "shirt", "rug", "phone"]);
  assert.deepEqual(ids({ sort: "price-desc" }), ["phone", "rug", "shirt", "case"]);
  assert.deepEqual(ids({ sort: "rating" }), ["phone", "case", "shirt", "rug"], "more reviews wins a tie");
  assert.equal(ids({ sort: "discount" })[0], "shirt");
  assert.equal(products[0].id, "shirt", "the list passed in is left alone");
});

check("only what the server cannot do needs every product", () => {
  assert.equal(needsEverything({ category: "x", store: "a", sort: "featured" }), false);
  assert.equal(needsEverything({ sort: "rating" }), true);
  assert.equal(needsEverything({ minPrice: 0 }), true);
  assert.equal(activeCount({ category: "x", minPrice: 50, maxPrice: 200, sort: "rating" }), 2);
  assert.equal(activeCount({ minPrice: 0, maxPrice: 0 }), 1);
});

check("the website's address words go both ways", () => {
  const params = { category: "fashion", store: "kente-house", tag: "flash", free: "1", max_price: "300", sort: "price_low" };
  const filters = filtersFromRoute(params, (slug) => (slug === "kente-house" ? "st_1" : slug));
  assert.deepEqual(filters, {
    category: "fashion",
    subcategory: undefined,
    store: "st_1",
    onSale: true,
    freeDelivery: true,
    minPrice: undefined,
    maxPrice: 300,
    sort: "price-asc",
  });
  assert.deepEqual(routeFromFilters(filters, () => "kente-house"), { ...params, sort: "price-asc" });
  assert.equal(filtersFromRoute({ sort: "nonsense", max_price: "abc" }).sort, undefined);
  assert.equal(filtersFromRoute({ max_price: "abc" }).maxPrice, undefined);
});
