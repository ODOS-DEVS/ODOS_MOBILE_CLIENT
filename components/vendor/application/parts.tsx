import { Icon, Press, Txt, type IconName } from "@/components/ui";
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
      onPress={onPress}
      sink={0.985}
      accessibilityRole={many ? "checkbox" : "radio"}
      accessibilityState={many ? { checked: selected } : { selected }}
      accessibilityLabel={[title, description, detail].filter(Boolean).join(". ")}
      style={[styles.choice, { borderColor: selected ? colors.foreground : colors.surfaceMuted, backgroundColor: colors.surfaceMuted }]}
    >
      {icon ? <Icon name={icon} size={24} color={colors.foreground} /> : null}
      <View style={styles.words}>
        <Txt weight="semibold">{title}</Txt>
        {description ? (
          <Txt variant="label" weight="regular" color="muted">
            {description}
          </Txt>
        ) : null}
        {detail ? (
          <Txt variant="small" color="muted">
            {detail}
          </Txt>
        ) : null}
      </View>
      <View style={[styles.tick, { backgroundColor: selected ? colors.foreground : colors.line }]}>{selected ? <Icon name="check" size={15} strokeWidth={3} color={colors.background} /> : null}</View>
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
  choice: { flexDirection: "row", alignItems: "flex-start", gap: 14, borderWidth: 2, borderRadius: radius.lg, borderCurve: "continuous", padding: 16 },
  tick: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 4 },
  words0: { gap: 2 },
  ask: { gap: 10, marginBottom: 22 },
});
