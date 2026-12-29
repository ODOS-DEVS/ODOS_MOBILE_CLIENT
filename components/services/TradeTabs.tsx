import { Chip, ChipRow, haptic, Icon, Press, Txt, type IconName } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceCategory } from "@/types/service";
import { groupTrades, tradeIcon } from "@/utils/serviceTrades";
import React, { useMemo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

/** The groups of trades as tabs, then the trades inside the chosen one. */
export function TradeTabs({
  categories,
  selected,
  onSelect,
  inset,
}: {
  categories: ServiceCategory[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  inset: number;
}) {
  const { colors } = useTheme();
  const groups = useMemo(() => groupTrades(categories), [categories]);
  const active = groups.find(({ group, trades }) => group.id === selected || trades.some((trade) => trade.id === selected)) ?? null;
  if (!groups.length) return null;
  const tabs: { id: string | null; label: string; icon: IconName }[] = [
    { id: null, label: "All services", icon: "layout-grid" },
    ...groups.map(({ group }) => ({ id: group.id, label: group.title, icon: tradeIcon(group.slug) })),
  ];

  return (
    <View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="tablist"
        style={{ borderBottomWidth: 1, borderBottomColor: colors.line }}
        contentContainerStyle={{ paddingHorizontal: inset - 12 }}
      >
        {tabs.map((tab) => {
          const current = tab.id === (active?.group.id ?? null);
          return (
            <Press
              key={tab.id ?? "all"}
              onPress={() => {
                haptic.tap();
                onSelect(tab.id);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: current }}
              accessibilityLabel={tab.label}
              style={styles.tab}
            >
              <Icon name={tab.icon} size={21} color={current ? colors.foreground : colors.muted} strokeWidth={current ? 2 : 1.7} />
              <Txt variant="small" weight={current ? "semibold" : "regular"} color={current ? "foreground" : "muted"} maxFontSizeMultiplier={1.4}>
                {tab.label}
              </Txt>
              <View style={[styles.mark, { backgroundColor: current ? colors.foreground : "transparent" }]} />
            </Press>
          );
        })}
      </ScrollView>
      {active?.trades.length ? (
        <ChipRow key={active.group.id} inset={inset} style={styles.trades}>
          <Chip label="All" selected={selected === active.group.id} onPress={() => onSelect(active.group.id)} />
          {active.trades.map((trade) => (
            <Chip key={trade.id} label={trade.title} selected={selected === trade.id} onPress={() => onSelect(trade.id)} />
          ))}
        </ChipRow>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tab: { alignItems: "center", gap: 6, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, minHeight: 60 },
  mark: { position: "absolute", left: 12, right: 12, bottom: 0, height: 2, borderRadius: 1 },
  trades: { marginTop: 14 },
});
