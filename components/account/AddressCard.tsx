import { Badge, Button, Card, IconButton, Press, Txt } from "@/components/ui";
import type { Address } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

/** Where it is on one line. Many type the house number into the street, or the town as the area, so nothing is said twice. */
function placeLine({ houseNumber, street, area, city }: Address) {
  const number = houseNumber?.trim();
  // A whole word, or "1" would be taken as said by "12 Jacaranda Close".
  const said = Boolean(number) && `${street?.trim().toLowerCase()} `.replace(",", " ").startsWith(`${number?.toLowerCase()} `);
  const sameTown = area?.trim().toLowerCase() === city?.trim().toLowerCase();
  return [said ? null : number, street, sameTown ? null : area, city].filter(Boolean).join(", ");
}

/** One saved address. */
export function AddressCard({
  address,
  busy,
  onEdit,
  onMore,
  onUse,
}: {
  address: Address;
  busy: boolean;
  onEdit: () => void;
  onMore: () => void;
  /** Given while choosing where an order goes. */
  onUse?: () => void;
}) {
  const { colors } = useTheme();
  const name = address.label ?? "Address";
  const where = placeLine(address);
  const person = [address.fullName, address.phone].filter(Boolean).join(", ");
  return (
    <Card outline style={styles.card}>
      <View style={styles.top}>
        <Press
          onPress={onEdit}
          sink={0.99}
          accessibilityLabel={[name, address.isDefault ? "default" : "", where].filter(Boolean).join(", ")}
          accessibilityHint="Changes this address"
          style={styles.words}
        >
          <View style={styles.named}>
            <Txt variant="subheading" accessibilityRole="none" style={styles.shrink}>
              {name}
            </Txt>
            {address.isDefault ? <Badge label="Default" /> : null}
          </View>
          <Txt variant="label" weight="regular">
            {where}
          </Txt>
          {address.landmark ? (
            <Txt variant="label" weight="regular" color="muted">
              {address.landmark}
            </Txt>
          ) : null}
          {person ? (
            <Txt variant="label" weight="regular" color="muted">
              {person}
            </Txt>
          ) : null}
        </Press>
        {busy ? <ActivityIndicator color={colors.muted} style={styles.busy} /> : <IconButton icon="ellipsis" iconSize={20} label={`More for ${name}`} onPress={onMore} style={styles.more} />}
      </View>
      {onUse ? <Button full size="sm" variant="outline" label="Deliver here" accessibilityLabel={`Deliver to ${name}`} onPress={onUse} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  named: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  shrink: { flexShrink: 1 },
  busy: { width: 44, height: 44 },
  more: { marginTop: -8, marginRight: -8 },
});
