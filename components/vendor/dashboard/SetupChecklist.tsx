import { Icon, IconButton, ListRow, Rule, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { SetupStep } from "@/utils/sellerSetup";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The next thing to set up leads; what is finished shrinks to a count. */
export function SetupChecklist({ steps, onHide }: { steps: SetupStep[]; onHide: () => void }) {
  const { colors } = useTheme();
  const left = steps.filter((step) => !step.done);
  const done = steps.length - left.length;
  return (
    <View style={[styles.box, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <View style={styles.head}>
        <View style={styles.words}>
          <Txt variant="subheading" accessibilityRole="header">
            Get your store ready
          </Txt>
          <Txt variant="small" color="muted" tabular>{`${done} of ${steps.length} done`}</Txt>
        </View>
        <IconButton icon="x" label="Hide this list" onPress={onHide} />
      </View>
      <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {steps.map((step, index) => (
          <View key={step.id} style={[styles.part, { backgroundColor: index < done ? colors.success : colors.line }]} />
        ))}
      </View>
      {left.map((step, index) => (
        <React.Fragment key={step.id}>
          {index > 0 ? <Rule /> : null}
          <ListRow
            title={step.title}
            description={index === 0 ? step.detail : undefined}
            leading={<Icon name="circle" size={20} color={index === 0 ? colors.accentInk : colors.muted} />}
            onPress={() => router.push(step.href as never)}
          />
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: radius.lg, paddingBottom: 4 },
  head: { flexDirection: "row", alignItems: "center", gap: 8, paddingLeft: 16, paddingRight: 6, paddingTop: 8 },
  words: { flex: 1 },
  track: { flexDirection: "row", gap: 3, paddingHorizontal: 16, paddingVertical: 10 },
  part: { flex: 1, height: 4, borderRadius: 2 },
});
