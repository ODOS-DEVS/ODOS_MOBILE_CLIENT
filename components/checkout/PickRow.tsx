import { Icon, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** What was chosen, in full. Pressing it opens the other choices. */
export function PickRow({ lead, title, detail, problem, hint, onPress }: { lead: React.ReactNode; title: string; detail?: string; problem?: string | null; hint: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press sink={0.98} onPress={onPress} accessibilityLabel={[title, problem ?? detail].filter(Boolean).join(", ")} accessibilityHint={hint} style={[styles.row, { borderColor: colors.line }]}>
      {lead}
      <View style={styles.words}>
        <Txt variant="label">{title}</Txt>
        {problem || detail ? (
          <Txt variant="small" color={problem ? "warning" : "muted"}>
            {problem ?? detail}
          </Txt>
        ) : null}
      </View>
      <Icon name="chevron-down" size={18} color={colors.muted} />
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 58, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 14, paddingVertical: 12 },
  words: { flex: 1, minWidth: 0, gap: 1 },
});
