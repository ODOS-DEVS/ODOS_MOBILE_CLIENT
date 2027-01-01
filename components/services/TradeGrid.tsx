import { Chip, ChipRow, haptic, Icon, Press, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceCategory } from "@/types/service";
import { tradeIcon, type TradeGroup } from "@/utils/serviceTrades";
import React from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

/** Every kind of work as a small picture with its name, four to a row like the links on Home. */
export function TradeGrid({ groups, counts, onSelect }: { groups: TradeGroup[]; counts: Map<string, number>; onSelect: (id: string) => void }) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  return (
    <View style={styles.grid}>
      {groups.map(({ group }) => {
        const count = counts.get(group.id) ?? 0;
        return (
          <Press
            key={group.id}
            sink={0.93}
            onPress={() => {
              haptic.tap();
              onSelect(group.id);
            }}
            accessibilityLabel={`${group.title}, ${count ? `${count} listed` : "none listed yet"}`}
            style={[styles.trade, { width: fontScale > 1.3 ? "33.3%" : "25%" }]}
          >
            <View style={[styles.square, { backgroundColor: colors.accentSoft }]}>
              <Icon name={tradeIcon(group.slug)} size={22} color={colors.accentInk} />
            </View>
            <Txt variant="caption" align="center" numberOfLines={2} maxFontSizeMultiplier={1.4}>
              {group.title}
            </Txt>
          </Press>
        );
      })}
    </View>
  );
}

/** The trades inside the kind of work being looked at, and the way back to all of them. */
export function TradeChips({
  groups,
  current,
  counts,
  onSelect,
  inset,
}: {
  groups: TradeGroup[];
  current: ServiceCategory;
  counts: Map<string, number>;
  onSelect: (id: string | null) => void;
  inset: number;
}) {
  const found = groups.find(({ group, trades }) => group.id === current.id || trades.some((trade) => trade.id === current.id));
  if (!found) return null;
  const { group, trades } = found;
  // Trades with someone in them come first, so the first taps are never dead ends.
  const listed = [...trades].sort((a, b) => Number(Boolean(counts.get(b.id))) - Number(Boolean(counts.get(a.id))));
  return (
    <ChipRow key={group.id} inset={inset}>
      <Chip label="All services" icon="chevron-left" onPress={() => onSelect(null)} />
      <Chip label={group.title} selected={current.id === group.id} onPress={() => onSelect(group.id)} />
      {listed.map((trade) => (
        <Chip key={trade.id} label={trade.title} count={counts.get(trade.id)} selected={current.id === trade.id} onPress={() => onSelect(trade.id)} />
      ))}
    </ChipRow>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 14 },
  trade: { alignItems: "center", gap: 6, paddingHorizontal: 3 },
  square: { width: 48, height: 48, borderRadius: 14, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
});
