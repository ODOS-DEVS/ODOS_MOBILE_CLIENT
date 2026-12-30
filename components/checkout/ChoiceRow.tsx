import { Badge, haptic, Icon, Press, Txt, type IconName } from "@/components/ui";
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
  icon,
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
  /** Replaces the ring on the left. */
  icon?: IconName;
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
      // The ring only marks the chosen one; it is always there so nothing moves.
      style={[styles.row, { backgroundColor: colors.surfaceMuted, borderColor: selected ? colors.foreground : colors.surfaceMuted }]}
    >
      {icon ? (
        <View style={[styles.icon, { backgroundColor: selected ? colors.foreground : colors.background }]}>
          <Icon name={icon} size={20} color={selected ? colors.background : disabled ? colors.muted : colors.foreground} />
        </View>
      ) : (
        <View style={[styles.ring, selected ? { backgroundColor: colors.foreground } : { backgroundColor: colors.background }]}>
          {selected ? <Icon name="check" size={14} color={colors.background} /> : null}
        </View>
      )}
      <View style={styles.words}>
        <View style={styles.titleRow}>
          <Txt variant="subheading" color={disabled ? "muted" : "foreground"} style={styles.shrink}>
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
        <Txt variant="subheading" tabular>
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
    gap: 14,
    minHeight: 68,
    borderWidth: 2,
    borderRadius: radius.lg,
    borderCurve: "continuous",
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  ring: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 2 },
  titleRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  shrink: { flexShrink: 1 },
});
