import { Button, ListRow, IconButton, RowGroup } from "@/components/ui";
import { SellerSection, StateCard, StepBar } from "@/components/vendor/SellerSection";
import type { SetupStep } from "@/utils/sellerSetup";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const go = (step: SetupStep) => router.push(step.href as never);

/** One thing to set up at a time. The rest can be opened, and what is finished is only a count. */
export function SetupChecklist({ steps, onHide }: { steps: SetupStep[]; onHide: () => void }) {
  const [all, setAll] = useState(false);
  const [next, ...rest] = steps.filter((step) => !step.done);
  const done = steps.filter((step) => step.done).length;
  if (!next) return null;
  return (
    <SellerSection title="Get your store ready">
      <View>
        <StateCard note={`${done} of ${steps.length} done`} title={next.title} body={next.detail}>
          <StepBar done={done} of={steps.length} label={`${done} of ${steps.length} steps done`} />
          <View style={styles.row}>
            <Button size="sm" variant="accent" label="Do this now" onPress={() => go(next)} />
            {rest.length && !all ? <Button size="sm" variant="ghost" label={`${rest.length} more`} accessibilityLabel={`Show ${rest.length} more steps`} onPress={() => setAll(true)} /> : null}
          </View>
        </StateCard>
        <IconButton icon="x" label="Hide this list" iconSize={18} onPress={onHide} style={styles.hide} />
      </View>
      {all ? (
        <RowGroup>
          {rest.map((step, index) => (
            <ListRow key={step.id} title={step.title} divider={index < rest.length - 1} onPress={() => go(step)} />
          ))}
        </RowGroup>
      ) : null}
    </SellerSection>
  );
}

const styles = StyleSheet.create({
  hide: { position: "absolute", top: 0, right: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
});
