import { Txt } from "@/components/ui";
import React from "react";
import { StyleSheet, View } from "react-native";

/** One question of a form: what is asked, a line of help, and the answer. */
export function FormPart({ title, hint, optional, children }: { title: string; hint?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <View style={styles.part}>
      <View style={styles.head}>
        <Txt variant="subheading" accessibilityRole="header">
          {title}
          {optional ? (
            <Txt variant="label" weight="regular" color="muted">
              {"  Optional"}
            </Txt>
          ) : null}
        </Txt>
        {hint ? (
          <Txt variant="label" weight="regular" color="muted">
            {hint}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  part: { gap: 14 },
  head: { gap: 2 },
});
