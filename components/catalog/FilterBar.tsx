import { Button, Chip, ChipRow, Sheet, ToggleRow, Txt } from "@/components/ui";
import { activeCount, PRICE_BANDS, priceWords, SORTS, type ProductFilters, type ProductSort } from "@/utils/productFilters";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

export type FilterOptions = {
  categories?: { slug: string; title: string; subcategories?: string[] }[];
  /** Types to choose from when the category is fixed. */
  types?: string[];
  stores?: { id: string; title: string }[];
  /** Set a switch to false where it would mean nothing. */
  freeDelivery?: boolean;
  onSale?: boolean;
  inStock?: boolean;
  sorts?: { value: ProductSort; label: string }[];
};

type Props = {
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
  options: FilterOptions;
  inset: number;
  /** For the button that closes the sheet: "Show 24 products". */
  resultLabel: string;
};

/** Enough to scan. The rest wait behind "more", unless the choice is among them. */
const SHOWN_AT_FIRST = 10;

function Choices({ title, items, value, onPick }: { title: string; items: { value: string; label: string }[]; value?: string; onPick: (value?: string) => void }) {
  const [all, setAll] = useState(false);
  const chosen = items.findIndex((item) => item.value === value);
  const shown = all || chosen >= SHOWN_AT_FIRST ? items : items.slice(0, SHOWN_AT_FIRST);
  return (
    <View style={styles.group}>
      <Txt variant="label" weight="semibold" accessibilityRole="header">
        {title}
      </Txt>
      <View style={styles.chips}>
        <Chip label="All" selected={!value} onPress={() => onPick(undefined)} />
        {shown.map((item) => (
          <Chip key={item.value} label={item.label} selected={item.value === value} onPress={() => onPick(item.value === value ? undefined : item.value)} />
        ))}
        {shown.length < items.length ? <Chip label={`${items.length - shown.length} more`} icon="plus" onPress={() => setAll(true)} /> : null}
      </View>
    </View>
  );
}

/** Filters and order for any list of products, on one line that scrolls sideways. */
export function FilterBar({ filters, onChange, options, inset, resultLabel }: Props) {
  const [open, setOpen] = useState(false);
  const count = activeCount(filters);
  const set = (change: Partial<ProductFilters>) => onChange({ ...filters, ...change });
  const types = options.types ?? options.categories?.find(({ slug }) => slug === filters.category)?.subcategories ?? [];
  const price = priceWords(filters);
  const category = options.categories?.find(({ slug }) => slug === filters.category);
  const store = options.stores?.find(({ id }) => id === filters.store);
  const sort = filters.sort ?? "featured";
  // Only what this sheet can change: a page about one category does not offer to leave it.
  const applied = [
    category ? { label: category.title, clear: { category: undefined, subcategory: undefined } } : null,
    filters.subcategory && types.length ? { label: filters.subcategory, clear: { subcategory: undefined } } : null,
    store ? { label: store.title, clear: { store: undefined } } : null,
    filters.onSale ? { label: "On sale", clear: { onSale: undefined } } : null,
    filters.freeDelivery ? { label: "Free delivery", clear: { freeDelivery: undefined } } : null,
    filters.inStock ? { label: "In stock", clear: { inStock: undefined } } : null,
    price ? { label: price, clear: { minPrice: undefined, maxPrice: undefined } } : null,
  ].filter((item) => item !== null);

  return (
    <View style={styles.bar}>
      <ChipRow inset={inset}>
        <Chip label="Filters" icon="sliders-horizontal" count={count || undefined} onPress={() => setOpen(true)} />
        {(options.sorts ?? SORTS).map((option) => (
          <Chip key={option.value} label={option.label} selected={option.value === sort} onPress={() => set({ sort: option.value })} />
        ))}
      </ChipRow>
      {applied.length ? (
        <ChipRow inset={inset}>
          {applied.map((item) => (
            <Chip key={item.label} label={item.label} onRemove={() => set(item.clear)} />
          ))}
        </ChipRow>
      ) : null}

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Filters"
        footer={
          <View style={styles.footer}>
            {count ? <Button label="Clear all" variant="outline" onPress={() => onChange({ sort: filters.sort })} /> : null}
            <Button label={resultLabel} style={styles.grow} onPress={() => setOpen(false)} />
          </View>
        }
      >
        {options.categories?.length ? (
          <Choices
            title="Category"
            items={options.categories.map(({ slug, title }) => ({ value: slug, label: title }))}
            value={filters.category}
            // "Dresses" means nothing under Electronics.
            onPick={(next) => set({ category: next, subcategory: undefined })}
          />
        ) : null}
        {types.length ? (
          <Choices title="Type" items={types.map((type) => ({ value: type, label: type }))} value={filters.subcategory} onPick={(subcategory) => set({ subcategory })} />
        ) : null}
        <View style={styles.group}>
          <Txt variant="label" weight="semibold" accessibilityRole="header">
            Price
          </Txt>
          <View style={styles.chips}>
            <Chip label="Any price" selected={!price} onPress={() => set({ minPrice: undefined, maxPrice: undefined })} />
            {PRICE_BANDS.map(({ label, min, max }) => (
              <Chip key={label} label={label} selected={label === price} onPress={() => set({ minPrice: min, maxPrice: max })} />
            ))}
          </View>
        </View>
        {options.stores?.length ? (
          <Choices title="Store" items={options.stores.map(({ id, title }) => ({ value: id, label: title }))} value={filters.store} onPick={(next) => set({ store: next })} />
        ) : null}
        <View>
          {options.onSale === false ? null : <ToggleRow title="On sale" value={Boolean(filters.onSale)} onChange={(on) => set({ onSale: on || undefined })} />}
          {options.freeDelivery === false ? null : (
            <ToggleRow title="Free delivery" value={Boolean(filters.freeDelivery)} onChange={(on) => set({ freeDelivery: on || undefined })} />
          )}
          {options.inStock === false ? null : (
            <ToggleRow title="In stock only" value={Boolean(filters.inStock)} onChange={(on) => set({ inStock: on || undefined })} />
          )}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { gap: 8, paddingBottom: 16 },
  group: { gap: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  footer: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
});
