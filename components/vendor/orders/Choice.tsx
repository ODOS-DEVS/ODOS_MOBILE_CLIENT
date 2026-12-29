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
  const { colors } = useTheme();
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
      <View style={[styles.group, { borderColor: colors.line }]}>{children}</View>
    </View>
  );
}

export function Choice({
  label,
  detail,
  side,
  picked,
  disabled = false,
  first = false,
  onPick,
}: {
  label: string;
  detail?: string;
  /** At the end of the row, such as how far away someone is. */
  side?: string;
  picked: boolean;
  disabled?: boolean;
  /** No line above it. */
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
        first ? null : { borderTopWidth: 1, borderTopColor: colors.line },
        { backgroundColor: picked ? colors.surfaceMuted : colors.surface },
      ]}
    >
      <View style={[styles.mark, { borderColor: picked ? colors.foreground : colors.line, backgroundColor: picked ? colors.foreground : "transparent" }]}>
        {picked ? <Icon name="check" size={13} color={colors.background} strokeWidth={3} /> : null}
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
  group: { borderWidth: 1, borderRadius: radius.lg, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 10 },
  mark: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0 },
  side: { flexShrink: 1, maxWidth: "38%", textAlign: "right" },
});
