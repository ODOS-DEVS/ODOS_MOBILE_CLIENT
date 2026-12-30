import { Button, Chip, ChipRow, Sheet, Txt } from "@/components/ui";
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
      <Heading>{title}</Heading>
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

/** Every way to narrow or order a list, in one sheet that counts as you choose. The quick ones are also one tap away. */
export function FilterBar({ filters, onChange, options, inset, resultLabel }: Props) {
  const [open, setOpen] = useState(false);
  const set = (change: Partial<ProductFilters>) => onChange({ ...filters, ...change });
  const types = options.types ?? options.categories?.find(({ slug }) => slug === filters.category)?.subcategories ?? [];
  const price = priceWords(filters);
  const category = options.categories?.find(({ slug }) => slug === filters.category);
  const store = options.stores?.find(({ id }) => id === filters.store);
  const sorts = options.sorts ?? SORTS;
  const sort = filters.sort ?? sorts[0].value;
  const sorted = sort === sorts[0].value ? null : sorts.find(({ value }) => value === sort);
  const count = activeCount(filters) + (sorted ? 1 : 0);
  // Only what this sheet can change: a page about one category does not offer to leave it.
  const applied = [
    sorted ? { label: sorted.label, clear: { sort: undefined } } : null,
    category ? { label: category.title, clear: { category: undefined, subcategory: undefined } } : null,
    filters.subcategory && types.length ? { label: filters.subcategory, clear: { subcategory: undefined } } : null,
    store ? { label: store.title, clear: { store: undefined } } : null,
    price ? { label: price, clear: { minPrice: undefined, maxPrice: undefined } } : null,
  ].filter((item) => item !== null);
  const switches = [
    { key: "onSale" as const, label: "On sale" },
    { key: "freeDelivery" as const, label: "Free delivery" },
    { key: "inStock" as const, label: "In stock" },
  ].filter(({ key }) => options[key] !== false);

  return (
    <View style={styles.bar}>
      <ChipRow inset={inset}>
        <Chip label="Filter and sort" icon="sliders-horizontal" count={count || undefined} onPress={() => setOpen(true)} />
        {applied.map((item) => (
          <Chip key={item.label} label={item.label} selected onRemove={() => set(item.clear)} />
        ))}
        {switches.map(({ key, label }) => (
          <Chip key={key} label={label} selected={Boolean(filters[key])} onPress={() => set({ [key]: filters[key] ? undefined : true })} />
        ))}
      </ChipRow>

      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Filter and sort"
        footer={
          <View style={styles.footer}>
            {count ? <Button size="lg" label="Clear" variant="outline" onPress={() => onChange({})} /> : null}
            <Button size="lg" variant="accent" label={resultLabel} style={styles.grow} onPress={() => setOpen(false)} />
          </View>
        }
      >
        <View style={styles.group}>
          <Heading>Sort by</Heading>
          <View style={styles.chips}>
            {sorts.map((option) => (
              <Chip key={option.value} label={option.label} selected={option.value === sort} onPress={() => set({ sort: option.value })} />
            ))}
          </View>
        </View>
        {switches.length ? (
          <View style={styles.group}>
            <Heading>Only show</Heading>
            <View style={styles.chips}>
              {switches.map(({ key, label }) => (
                <Chip
                  key={key}
                  label={label}
                  icon={filters[key] ? "check" : undefined}
                  selected={Boolean(filters[key])}
                  onPress={() => set({ [key]: filters[key] ? undefined : true })}
                />
              ))}
            </View>
          </View>
        ) : null}
        <View style={styles.group}>
          <Heading>Price</Heading>
          <View style={styles.chips}>
            <Chip label="Any price" selected={!price} onPress={() => set({ minPrice: undefined, maxPrice: undefined })} />
            {PRICE_BANDS.map(({ label, min, max }) => (
              <Chip key={label} label={label} selected={label === price} onPress={() => set({ minPrice: min, maxPrice: max })} />
            ))}
          </View>
        </View>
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
        {options.stores?.length ? (
          <Choices title="Store" items={options.stores.map(({ id, title }) => ({ value: id, label: title }))} value={filters.store} onPick={(next) => set({ store: next })} />
        ) : null}
      </Sheet>
    </View>
  );
}

const Heading = ({ children }: { children: string }) => (
  <Txt variant="subheading" accessibilityRole="header">
    {children}
  </Txt>
);

const styles = StyleSheet.create({
  bar: { paddingBottom: 20 },
  group: { gap: 12, paddingBottom: 6 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  footer: { flexDirection: "row", gap: 10 },
  grow: { flex: 1 },
});
