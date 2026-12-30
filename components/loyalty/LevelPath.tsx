import { formatMoney, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The levels in the order they are reached, as shoppers know them. */
const LEVELS: Record<string, string> = { bronze: "Bronze", silver: "Silver", gold: "Gold" };
const TIERS = Object.keys(LEVELS);
export const levelName = (tier: string) => LEVELS[tier] ?? tier;

/** How far a shopper has got through the three levels: a bar for each step between them. */
export function LevelPath({ tier, percent, toSpend }: { tier: string; percent: number; /** What is left to spend before the next level. */ toSpend?: number | null }) {
  const { colors } = useTheme();
  const at = Math.max(0, TIERS.indexOf(tier));
  const next = TIERS[at + 1];
  const share = next ? Math.max(0, Math.min(100, percent)) : 100;
  return (
    <View style={styles.wrap}>
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={next ? `Progress to ${levelName(next)}` : "Top level reached"}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(share) }}
        style={styles.bars}
      >
        {TIERS.slice(1).map((step, index) => (
          <View key={step} style={[styles.bar, { backgroundColor: colors.line }]}>
            <View style={[styles.gone, { backgroundColor: colors.accent, width: `${index < at ? 100 : index === at ? share : 0}%` }]} />
          </View>
        ))}
      </View>
      <View style={styles.names}>
        {TIERS.map((step, index) => (
          <Txt key={step} variant="caption" weight={index === at ? "bold" : "medium"} color={index <= at ? "foreground" : "muted"}>
            {levelName(step)}
          </Txt>
        ))}
      </View>
      <Txt variant="small" color="muted">
        {next
          ? toSpend
            ? `Spend ${formatMoney(toSpend)} more to reach ${levelName(next)}`
            : share >= 1
            ? `${Math.round(share)}% of the way to ${levelName(next)}`
            : `Every order takes you closer to ${levelName(next)}`
          : "You are at the top level"}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  bars: { flexDirection: "row", gap: 4 },
  bar: { flex: 1, height: 4, borderRadius: 2, overflow: "hidden" },
  gone: { height: 4, borderRadius: 2 },
  names: { flexDirection: "row", justifyContent: "space-between" },
});
