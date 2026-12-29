import { EmptyState, formatMoney, Icon, SectionHeader, ShowMoreButton, Txt } from "@/components/ui";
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
    <View style={styles.section}>
      <SectionHeader title="Recent activity" />
      {transactions.length === 0 ? (
        <EmptyState compact icon="receipt" title="Nothing yet" message="Your top-ups, payments and refunds will show here." />
      ) : (
        <View>
          {transactions.slice(0, shown).map((entry, index) => {
            const credit = entry.amount >= 0;
            const tag = walletKindTag(entry.kind);
            return (
              <View key={entry.id} style={[styles.row, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
                <View style={[styles.mark, { backgroundColor: credit ? colors.successSoft : colors.surfaceMuted }]}>
                  <Icon name={credit ? "arrow-down-left" : "arrow-up-right"} size={16} color={credit ? colors.success : colors.muted} />
                </View>
                <View style={styles.words}>
                  <Txt variant="label">{entry.title}</Txt>
                  {tag ? (
                    <Txt variant="small" color="muted">
                      {tag}
                    </Txt>
                  ) : null}
                  <Txt variant="small" color="muted">
                    {onDayAt(entry.created_at)}
                  </Txt>
                </View>
                <Txt
                  variant="label"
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
  section: { gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12 },
  mark: { width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 1 },
});
