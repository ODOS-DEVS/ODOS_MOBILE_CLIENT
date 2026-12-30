import { EmptyState, formatMoney, Icon, SectionHeader, ShowMoreButton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { WalletTransaction } from "@/types/order";
import { onDayAt } from "@/utils/orderDates";
import { walletKindTag } from "@/utils/walletKinds";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const PAGE = 10;

/** Money in and out, newest first. */
export function WalletActivity({ transactions }: { transactions: WalletTransaction[] }) {
  const { colors } = useTheme();
  const [shown, setShown] = useState(PAGE);
  return (
    <View>
      <SectionHeader title="History" />
      {transactions.length === 0 ? (
        <EmptyState compact icon="receipt-text" title="Nothing yet" message="Money you add, spend or get back shows here." />
      ) : (
        <View style={styles.rows}>
          {transactions.slice(0, shown).map((entry) => {
            const credit = entry.amount >= 0;
            const tag = walletKindTag(entry.kind);
            return (
              <View key={entry.id} style={styles.row}>
                <View style={[styles.mark, { backgroundColor: credit ? colors.successSoft : colors.surfaceMuted }]}>
                  <Icon name={credit ? "arrow-down-left" : "arrow-up-right"} size={18} color={credit ? colors.success : colors.foreground} />
                </View>
                <View style={styles.words}>
                  <Txt variant="label">{entry.title}</Txt>
                  <Txt variant="small" color="muted">
                    {[tag, onDayAt(entry.created_at)].filter(Boolean).join(", ")}
                  </Txt>
                </View>
                <Txt
                  variant="label"
                  weight="bold"
                  tabular
                  color={credit ? "success" : "foreground"}
                  accessibilityLabel={`${credit ? "In" : "Out"}, ${formatMoney(Math.abs(entry.amount))}`}
                >
                  {credit ? "+" : "−"}
                  {formatMoney(Math.abs(entry.amount))}
                </Txt>
              </View>
            );
          })}
          {transactions.length > shown ? <ShowMoreButton remainingCount={transactions.length - shown} onPress={() => setShown((count) => count + PAGE)} /> : null}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rows: { gap: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  mark: { width: 40, height: 40, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 1 },
});
