import { Icon, Press, Txt, haptic } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** Holds choices of which one can be picked. */
export function ChoiceGroup({
  title,
  hint,
  titleHidden = false,
  children,
}: {
  title: string;
  hint?: string;
  /** For a group whose heading is already on screen. Screen readers still hear it. */
  titleHidden?: boolean;
  children: React.ReactNode;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.wrap}>
      {titleHidden ? null : (
        <View>
          <Txt variant="label" weight="semibold">
            {title}
          </Txt>
          {hint ? (
            <Txt variant="small" color="muted">
              {hint}
            </Txt>
          ) : null}
        </View>
      )}
      <View style={styles.group}>{children}</View>
    </View>
  );
}

export function Choice({
  label,
  detail,
  side,
  picked,
  disabled = false,
  onPick,
}: {
  label: string;
  detail?: string;
  /** At the end of the row, such as how far away someone is. */
  side?: string;
  picked: boolean;
  disabled?: boolean;
  /** Kept for the services pages: choices stand apart now, so the first looks like the rest. */
  first?: boolean;
  onPick: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Press
      accessibilityRole="radio"
      accessibilityState={{ checked: picked, disabled }}
      accessibilityLabel={[label, detail, side].filter(Boolean).join(", ")}
      disabled={disabled}
      sink={0.99}
      onPress={() => {
        haptic.tap();
        onPick();
      }}
      style={[
        styles.row,
        { borderColor: picked ? colors.accent : colors.line, backgroundColor: picked ? colors.accentSoft : "transparent" },
      ]}
    >
      <View style={[styles.mark, picked ? { backgroundColor: colors.accent } : { borderWidth: 1.5, borderColor: colors.muted }]}>
        {picked ? <Icon name="check" size={13} color={colors.accentForeground} strokeWidth={3} /> : null}
      </View>
      <View style={styles.words}>
        <Txt variant="label">{label}</Txt>
        {detail ? (
          <Txt variant="small" color="muted">
            {detail}
          </Txt>
        ) : null}
      </View>
      {side ? (
        <Txt variant="small" color="muted" tabular style={styles.side}>
          {side}
        </Txt>
      ) : null}
    </Press>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  group: { gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 14, paddingVertical: 10 },
  mark: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0 },
  side: { flexShrink: 1, maxWidth: "38%", textAlign: "right" },
});
