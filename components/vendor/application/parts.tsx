import { haptic, Icon, Press, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ApplicationDraft } from "@/utils/sellerApplication";
import React from "react";
import { StyleSheet, View } from "react-native";

export type StepProps = {
  draft: ApplicationDraft;
  change: (patch: Partial<ApplicationDraft>) => void;
  /** Said only once someone has tried to go on, so a fresh page isn't covered in red. */
  problem: (field: string) => string | undefined;
};

/** An answer big enough to read before choosing it. */
export function BigChoice({
  title,
  description,
  detail,
  icon,
  selected,
  many = false,
  onPress,
}: {
  title: string;
  description?: string;
  detail?: string;
  icon?: IconName;
  selected: boolean;
  /** Several can be on at once. */
  many?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Press
      onPress={() => {
        haptic.tap();
        onPress();
      }}
      sink={0.985}
      accessibilityRole={many ? "checkbox" : "radio"}
      accessibilityState={many ? { checked: selected } : { selected }}
      accessibilityLabel={[title, description, detail].filter(Boolean).join(". ")}
      style={[styles.choice, { borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.accentSoft : "transparent" }]}
    >
      {icon ? <Icon name={icon} size={20} color={selected ? colors.accentInk : colors.muted} /> : null}
      <View style={styles.words}>
        <Txt variant="label">{title}</Txt>
        {description ? (
          <Txt variant="small" color="muted">
            {description}
          </Txt>
        ) : null}
        {detail ? (
          <Txt variant="small" color="muted">
            {detail}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.tick, selected ? { backgroundColor: colors.accent } : { borderWidth: 1.5, borderColor: colors.muted }]}>
        {selected ? <Icon name="check" size={13} strokeWidth={3} color={colors.accentForeground} /> : null}
      </View>
    </Press>
  );
}

export function Ask({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return (
    <View style={styles.ask}>
      <View style={styles.words0}>
        <Txt variant="label">{label}</Txt>
        {hint ? (
          <Txt variant="small" color="muted">
            {hint}
          </Txt>
        ) : null}
      </View>
      {children}
      {error ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: "row", alignItems: "flex-start", gap: 12, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 14 },
  tick: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 2 },
  words0: { gap: 2 },
  ask: { gap: 10, marginBottom: 22 },
});
