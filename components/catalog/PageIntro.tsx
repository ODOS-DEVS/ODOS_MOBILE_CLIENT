import { Txt } from "@/components/ui";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The name of a list and a line about it, above the list itself. */
export function PageIntro({ title, message, inset, children }: { title?: string; message?: string; inset: number; children?: React.ReactNode }) {
  return (
    <View style={[styles.intro, { paddingHorizontal: inset }]}>
      {title ? <Txt variant="title">{title}</Txt> : null}
      {message ? (
        <Txt color="muted" style={styles.message}>
          {message}
        </Txt>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: 6, paddingTop: 8, paddingBottom: 20 },
  message: { maxWidth: 560 },
});
