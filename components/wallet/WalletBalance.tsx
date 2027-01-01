import { Button, Card, formatMoney, Txt } from "@/components/ui";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

/** What is in the wallet, and what to do with it. */
export function WalletBalance({ balance, onAdd }: { balance: number; onAdd: () => void }) {
  return (
    <Card outline style={styles.card}>
      <View>
        <Txt variant="label" weight="regular" color="muted">
          Balance
        </Txt>
        <Txt variant="display" accessibilityRole="text" tabular numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.4}>
          {formatMoney(balance)}
        </Txt>
      </View>
      <View style={styles.actions}>
        <Button variant="accent" icon="plus" label="Add money" onPress={onAdd} style={styles.action} />
        <Button variant="outline" icon="award" label="Rewards" onPress={() => router.push("/(root)/screens/loyalty" as Href)} style={styles.action} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  action: { flexGrow: 1, paddingHorizontal: 12 },
});
