import { Badge, Button, Card, Txt } from "@/components/ui";
import type { Address } from "@/context/ProfileContext";
import React from "react";
import { StyleSheet, View } from "react-native";

export function AddressCard({
  address,
  busy,
  onEdit,
  onMakeDefault,
  onRemove,
  onUse,
}: {
  address: Address;
  busy: boolean;
  onEdit: () => void;
  onMakeDefault: () => void;
  onRemove: () => void;
  /** Given while choosing where an order goes. */
  onUse?: () => void;
}) {
  const name = address.label ?? address.street;
  const lines = [
    address.phone,
    [address.houseNumber, address.street, address.area].filter(Boolean).join(", "),
    [address.city, address.region].filter(Boolean).join(", "),
    address.landmark,
    address.gpsCode,
  ].filter((line): line is string => Boolean(line));
  return (
    <Card style={styles.card}>
      <View style={styles.top}>
        <Txt variant="subheading" style={styles.grow}>
          {address.label ?? "Address"}
        </Txt>
        {address.isDefault ? <Badge label="Default" /> : null}
      </View>
      <View style={styles.lines}>
        <Txt weight="medium">{address.fullName}</Txt>
        {lines.map((line) => (
          <Txt key={line} variant="label" weight="regular" color="muted">
            {line}
          </Txt>
        ))}
      </View>
      {onUse ? <Button full label="Use this address" accessibilityLabel={`Use ${name}`} onPress={onUse} style={styles.use} /> : null}
      <View style={styles.actions}>
        <Button size="sm" variant="outline" label="Edit" accessibilityLabel={`Edit ${name}`} disabled={busy} onPress={onEdit} />
        {address.isDefault ? null : (
          <Button size="sm" variant="outline" label="Make default" accessibilityLabel={`Make ${name} the default`} loading={busy} onPress={onMakeDefault} />
        )}
        <Button size="sm" variant="ghost" label="Remove" accessibilityLabel={`Remove ${name}`} disabled={busy} onPress={onRemove} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 10 },
  top: { flexDirection: "row", alignItems: "center", gap: 10 },
  grow: { flex: 1 },
  lines: { gap: 2 },
  use: { marginTop: 4 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
});
