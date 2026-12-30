import { CountBadge, IconButton, ListRow, RowGroup, Sheet, Txt } from "@/components/ui";
import { sellerMenuFor } from "@/constants/sellerMenu";
import { useSellerCounts } from "@/hooks/useSellerCounts";
import { useStoreStore } from "@/stores/storeStore";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Everything in the seller centre, in the website's groups and names. */
export function SellerMenu({ onChoose }: { onChoose?: () => void }) {
  const offerings = useStoreStore((state) => state.storeProfile?.offerings);
  const counts = useSellerCounts();
  return (
    <View style={styles.groups}>
      {sellerMenuFor(offerings).map((group) => (
        <View key={group.label} style={styles.group}>
          <Txt variant="label" color="muted" accessibilityRole="header">
            {group.label}
          </Txt>
          <RowGroup>
            {group.items.map((item, index) => {
              const count = item.count ? counts[item.count] : 0;
              return (
                <ListRow
                  key={item.href}
                  icon={item.icon}
                  title={item.label}
                  divider={index < group.items.length - 1}
                  trailing={count > 0 ? <CountBadge count={count} /> : undefined}
                  accessibilityLabel={count > 0 ? `${item.label}, ${count} ${item.countLabel}` : item.label}
                  onPress={() => {
                    onChoose?.();
                    router.push(item.href as never);
                  }}
                />
              );
            })}
          </RowGroup>
        </View>
      ))}
    </View>
  );
}

/** Opens the menu from a header. */
export function SellerMenuButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <IconButton icon="list" variant="soft" label="Seller menu" onPress={() => setOpen(true)} />
      <Sheet open={open} onClose={() => setOpen(false)} title="Seller Center">
        <SellerMenu onChoose={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 24 },
  group: { gap: 8 },
});
