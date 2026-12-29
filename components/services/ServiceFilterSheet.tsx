import { Button, Sheet, Txt } from "@/components/ui";
import { Choice, ChoiceGroup } from "@/components/vendor/orders/Choice";
import type { ServiceSort } from "@/types/service";
import { countFilters, FACETS, isChosen, NO_FILTERS, SERVICE_SORTS, toggleOption, type ServiceFilters } from "@/utils/serviceFilters";
import React from "react";
import { StyleSheet, View } from "react-native";

/** Every way to narrow the list. Each choice counts at once, so the button can say how many are left. */
export function ServiceFilterSheet({
  open,
  onClose,
  filters,
  onChange,
  total,
}: {
  open: boolean;
  onClose: () => void;
  filters: ServiceFilters;
  onChange: (next: ServiceFilters) => void;
  total: number;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Filters"
      footer={
        <View style={styles.footer}>
          <Button size="lg" variant="outline" label="Clear" disabled={!countFilters(filters)} onPress={() => onChange(NO_FILTERS)} />
          <Button size="lg" label={`Show ${total} ${total === 1 ? "service" : "services"}`} onPress={onClose} style={styles.show} />
        </View>
      }
    >
      {FACETS.map((facet) => (
        <ChoiceGroup key={facet.id} title={facet.label}>
          {facet.options.map((option, index) => (
            <Choice
              key={option.label}
              first={index === 0}
              label={option.label}
              picked={isChosen(filters, facet, option)}
              onPick={() => onChange(toggleOption(filters, facet, option))}
            />
          ))}
        </ChoiceGroup>
      ))}
      <Txt variant="small" color="muted">
        Tap a choice again to take it off.
      </Txt>
    </Sheet>
  );
}

export function ServiceSortSheet({ open, onClose, sort, onSort }: { open: boolean; onClose: () => void; sort: ServiceSort; onSort: (next: ServiceSort) => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Sort services">
      <ChoiceGroup title="Show first">
        {SERVICE_SORTS.map((option, index) => (
          <Choice
            key={option.value}
            first={index === 0}
            label={option.label}
            picked={sort === option.value}
            onPick={() => {
              onSort(option.value);
              onClose();
            }}
          />
        ))}
      </ChoiceGroup>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: "row", gap: 10 },
  show: { flex: 1 },
});
