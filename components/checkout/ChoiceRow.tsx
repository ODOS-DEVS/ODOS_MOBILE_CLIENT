import { Badge, haptic, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One of several ways to do something, with room for what it means and what it costs. */
export function ChoiceRow({
  title,
  detail,
  problem,
  trailing,
  badge,
  end,
  selected,
  disabled = false,
  onPress,
}: {
  title: string;
  detail?: string;
  /** Why it can't be used, said in place of the detail. */
  problem?: string | null;
  trailing?: string;
  badge?: string;
  /** On the right when there is no price, such as a payment logo. */
  end?: React.ReactNode;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const note = problem ?? detail;
  return (
    <Press
      sink={disabled ? 1 : 0.98}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected, disabled }}
      accessibilityLabel={[title, trailing, badge, note].filter(Boolean).join(", ")}
      // Not dimmed as a whole: why it can't be chosen has to stay readable.
      onPress={() => {
        if (disabled) return;
        haptic.tap();
        onPress();
      }}
      style={[styles.row, { borderColor: selected ? colors.foreground : colors.line }]}
    >
      <View style={[styles.ring, { borderColor: selected ? colors.foreground : disabled ? colors.line : colors.muted }]}>
        {selected ? <View style={[styles.mark, { backgroundColor: colors.foreground }]} /> : null}
      </View>
      <View style={styles.words}>
        <View style={styles.titleRow}>
          <Txt variant="label" color={disabled ? "muted" : "foreground"} style={styles.shrink}>
            {title}
          </Txt>
          {badge ? <Badge label={badge} /> : null}
        </View>
        {note ? (
          <Txt variant="small" color={problem ? "warning" : "muted"}>
            {note}
          </Txt>
        ) : null}
      </View>
      {trailing ? (
        <Txt variant="label" weight="bold" tabular>
          {trailing}
        </Txt>
      ) : (
        end
      )}
    </Press>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 58,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  ring: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  mark: { width: 10, height: 10, borderRadius: 5 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  titleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  shrink: { flexShrink: 1 },
});
