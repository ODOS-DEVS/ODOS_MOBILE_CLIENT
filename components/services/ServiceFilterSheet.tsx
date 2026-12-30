import { FormPart } from "@/components/services/FormPart";
import { Button, Chip, Sheet } from "@/components/ui";
import type { ServiceSort } from "@/types/service";
import { countFilters, FACETS, isChosen, NO_FILTERS, SERVICE_SORTS, toggleOption, type ServiceFilters } from "@/utils/serviceFilters";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The order, and every way to narrow the list. Each choice counts at once, so the button can say how many are left. */
export function ServiceFilterSheet({
  open,
  onClose,
  filters,
  onChange,
  sort,
  onSort,
  total,
}: {
  open: boolean;
  onClose: () => void;
  filters: ServiceFilters;
  onChange: (next: ServiceFilters) => void;
  sort: ServiceSort;
  onSort: (next: ServiceSort) => void;
  total: number;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Sort and filter"
      footer={
        <View style={styles.footer}>
          <Button size="lg" variant="outline" label="Clear" disabled={!countFilters(filters)} onPress={() => onChange(NO_FILTERS)} />
          <Button size="lg" label={`Show ${total}`} accessibilityLabel={`Show ${total} ${total === 1 ? "service" : "services"}`} onPress={onClose} style={styles.show} />
        </View>
      }
    >
      <FormPart title="Show first">
        <View style={styles.chips}>
          {SERVICE_SORTS.map((option) => (
            <Chip key={option.value} label={option.label} selected={sort === option.value} onPress={() => onSort(option.value)} />
          ))}
        </View>
      </FormPart>
      {FACETS.map((facet) => (
        <FormPart key={facet.id} title={facet.label}>
          <View style={styles.chips}>
            {facet.options.map((option) => (
              <Chip key={option.label} label={option.label} selected={isChosen(filters, facet, option)} onPress={() => onChange(toggleOption(filters, facet, option))} />
            ))}
          </View>
        </FormPart>
      ))}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: "row", gap: 10 },
  show: { flex: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
