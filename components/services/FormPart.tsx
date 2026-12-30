import { Txt } from "@/components/ui";
import React from "react";
import { StyleSheet, View } from "react-native";

/** A named part of a page or a form: its title, a line of help, and what is in it. */
export function FormPart({ title, hint, optional, children }: { title: string; hint?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <View style={styles.part}>
      <View style={styles.head}>
        <Txt variant="heading">
          {title}
          {optional ? <Txt variant="small" color="muted">{"  Optional"}</Txt> : null}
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
  head: { gap: 3 },
});
