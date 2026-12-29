import { Icon, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceCategory } from "@/types/service";
import { groupTrades, tradeIcon } from "@/utils/serviceTrades";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

/** Every trade, a group at a time. Those with listings say how many. */
export function TradeDirectory({
  categories,
  counts,
  onSelect,
}: {
  categories: ServiceCategory[];
  counts: Map<string, number>;
  onSelect: (id: string) => void;
}) {
  const { colors } = useTheme();
  const groups = useMemo(() => groupTrades(categories), [categories]);
  const [open, setOpen] = useState<string | null>(null);
  if (!groups.length) return null;

  return (
    <View>
      <Txt variant="heading" style={styles.title}>
        Every trade on ODOS
      </Txt>
      {groups.map(({ group, trades }) => {
        const expanded = open === group.id;
        const count = counts.get(group.id) ?? 0;
        return (
          <View key={group.id} style={{ borderBottomWidth: 1, borderBottomColor: colors.line }}>
            <Press
              sink={0.99}
              onPress={() => setOpen(expanded ? null : group.id)}
              accessibilityState={{ expanded }}
              accessibilityLabel={`${group.title}, ${count ? `${count} listed` : "no listings yet"}`}
              style={styles.group}
            >
              <Icon name={tradeIcon(group.slug)} size={20} color={colors.foreground} />
              <View style={styles.words}>
                <Txt weight="semibold">{group.title}</Txt>
                <Txt variant="small" color="muted" numberOfLines={2}>
                  {count ? (group.subtitle ?? `${count} listed`) : "No listings yet"}
                </Txt>
              </View>
              <Icon name={expanded ? "chevron-up" : "chevron-down"} size={18} color={colors.muted} />
            </Press>
            {expanded ? (
              <View style={styles.trades}>
                <Trade label={`All ${group.title.toLowerCase()}`} count={count} onPress={() => onSelect(group.id)} />
                {trades.map((trade) => (
                  <Trade key={trade.id} label={trade.title} count={counts.get(trade.id) ?? 0} onPress={() => onSelect(trade.id)} />
                ))}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

function Trade({ label, count, onPress }: { label: string; count: number; onPress: () => void }) {
  return (
    <Press sink={0.99} onPress={onPress} accessibilityLabel={count ? `${label}, ${count} listed` : label} style={styles.trade}>
      <Txt variant="label" weight="regular" color={count ? "foreground" : "muted"} style={styles.words}>
        {label}
      </Txt>
      {count ? (
        <Txt variant="small" color="muted" tabular>
          {count}
        </Txt>
      ) : null}
    </Press>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 6 },
  group: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 64, paddingVertical: 10 },
  words: { flex: 1, minWidth: 0 },
  trades: { paddingLeft: 34, paddingBottom: 10 },
  trade: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
});
