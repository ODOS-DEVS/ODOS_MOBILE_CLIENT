import { Icon, Press, Txt } from "@/components/ui";
import { ClothButton, ClothPanel } from "@/components/vendor/ClothPanel";
import { cloth } from "@/constants/theme";
import type { SetupStep } from "@/utils/sellerSetup";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const { ink } = cloth.sky;
const go = (step: SetupStep) => router.push(step.href as never);

/** One thing to set up at a time. The rest can be opened, and what is finished is only a count. */
export function SetupChecklist({ steps, onHide }: { steps: SetupStep[]; onHide: () => void }) {
  const [all, setAll] = useState(false);
  const [next, ...rest] = steps.filter((step) => !step.done);
  const done = steps.filter((step) => step.done).length;
  if (!next) return null;
  return (
    <ClothPanel tone="sky" eyebrow={`Get your store ready, ${done} of ${steps.length} done`} title={next.title} body={next.detail}>
      <Press onPress={onHide} accessibilityLabel="Hide this list" style={styles.hide}>
        <Icon name="x" size={20} color={ink} />
      </Press>
      <View style={styles.track} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {steps.map((step, index) => (
          <View key={step.id} style={[styles.part, { backgroundColor: ink, opacity: index < done ? 1 : 0.18 }]} />
        ))}
      </View>
      <View style={styles.row}>
        <ClothButton tone="sky" label="Do this now" onPress={() => go(next)} />
        {rest.length && !all ? (
          <Press onPress={() => setAll(true)} accessibilityLabel={`Show ${rest.length} more steps`} style={styles.more}>
            <Txt variant="label" style={{ color: ink }}>
              {rest.length} more
            </Txt>
          </Press>
        ) : null}
      </View>
      {all
        ? rest.map((step) => (
            <Press key={step.id} sink={0.99} onPress={() => go(step)} accessibilityLabel={step.title} style={styles.step}>
              <Txt variant="label" style={[styles.words, { color: ink }]}>
                {step.title}
              </Txt>
              <Icon name="chevron-right" size={18} color={ink} />
            </Press>
          ))
        : null}
    </ClothPanel>
  );
}

const styles = StyleSheet.create({
  hide: { position: "absolute", top: 6, right: 6, width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  track: { flexDirection: "row", gap: 5, marginTop: 10 },
  part: { flex: 1, height: 6, borderRadius: 3 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  more: { minHeight: 48, justifyContent: "center", paddingHorizontal: 14, marginTop: 12 },
  step: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  words: { flex: 1 },
});
