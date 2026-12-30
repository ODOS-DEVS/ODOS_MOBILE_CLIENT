import { Chip, ChipRow, haptic, Icon, Media, Press, Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import type { ServiceCategory } from "@/types/service";
import { tradeIcon, type TradeGroup } from "@/utils/serviceTrades";
import React from "react";
import { StyleSheet, View } from "react-native";

/** Every kind of work as a square of cloth. */
export function TradeGrid({ groups, counts, onSelect }: { groups: TradeGroup[]; counts: Map<string, number>; onSelect: (id: string) => void }) {
  return (
    <View style={styles.grid}>
      {groups.map(({ group }, index) => {
        const { fill, ink, soft } = clothFor(group.slug, index);
        const count = counts.get(group.id) ?? 0;
        return (
          <Press
            key={group.id}
            sink={0.95}
            onPress={() => {
              haptic.tap();
              onSelect(group.id);
            }}
            accessibilityLabel={`${group.title}, ${count ? `${count} listed` : "none listed yet"}`}
            style={[styles.tile, { backgroundColor: fill }]}
          >
            {group.imageUrl ? (
              <Media source={group.imageUrl} name={group.title} width={104} style={styles.window} />
            ) : (
              <View style={[styles.window, styles.center, { backgroundColor: soft }]}>
                <Icon name={tradeIcon(group.slug)} size={44} strokeWidth={1.9} color={ink} />
              </View>
            )}
            <Txt variant="subheading" maxFontSizeMultiplier={1.25} numberOfLines={3} style={{ color: ink }}>
              {group.title}
            </Txt>
            {count ? (
              <Txt variant="small" maxFontSizeMultiplier={1.25} style={{ color: ink }}>
                {`${count} listed`}
              </Txt>
            ) : null}
          </Press>
        );
      })}
    </View>
  );
}

/** The kind of work being looked at, on its own cloth, with the trades inside it. */
export function TradeBand({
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
  const at = groups.findIndex(({ group, trades }) => group.id === current.id || trades.some((trade) => trade.id === current.id));
  if (at < 0) return null;
  const { group, trades } = groups[at];
  const { fill, ink, soft } = clothFor(group.slug, at);
  // Trades with someone in them come first, so the first taps are never dead ends.
  const listed = [...trades].sort((a, b) => Number(Boolean(counts.get(b.id))) - Number(Boolean(counts.get(a.id))));
  return (
    <View style={styles.wrap}>
      <View style={{ paddingHorizontal: inset }}>
        <View style={[styles.band, { backgroundColor: fill }]}>
          <View style={[styles.mark, { backgroundColor: soft }]}>
            <Icon name={tradeIcon(group.slug)} size={56} strokeWidth={1.8} color={ink} />
          </View>
          <Txt variant="title" style={[styles.name, { color: ink }]}>
            {group.title}
          </Txt>
          <Press onPress={() => onSelect(null)} hitSlop={10} accessibilityLabel="All kinds of work" style={styles.back}>
            <Icon name="chevron-left" size={18} strokeWidth={2.4} color={ink} />
            <Txt variant="label" weight="bold" style={{ color: ink }}>
              All kinds of work
            </Txt>
          </Press>
        </View>
      </View>
      <ChipRow key={group.id} inset={inset}>
        <Chip label="All" selected={current.id === group.id} onPress={() => onSelect(group.id)} />
        {listed.map((trade) => (
          <Chip key={trade.id} label={trade.title} count={counts.get(trade.id)} selected={current.id === trade.id} onPress={() => onSelect(trade.id)} />
        ))}
      </ChipRow>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { flexGrow: 1, flexBasis: "45%", minHeight: 158, borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden", padding: 16, gap: 2 },
  window: { position: "absolute", right: -18, bottom: -22, width: 104, height: 104, borderRadius: 52 },
  center: { alignItems: "center", justifyContent: "center" },
  wrap: { gap: 14 },
  band: { minHeight: 148, borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden", padding: 20, justifyContent: "space-between", gap: 16 },
  mark: { position: "absolute", right: -24, bottom: -30, width: 140, height: 140, borderRadius: 70, alignItems: "center", justifyContent: "center" },
  name: { maxWidth: "82%" },
  back: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 4, minHeight: 32 },
});
