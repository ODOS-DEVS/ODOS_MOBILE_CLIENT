import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { TOUCH } from "@/constants/theme";
import React from "react";
import { StyleSheet, View } from "react-native";

/** "New to ODOS? Create an account": a question and the way out of it. */
export function AskLink({ ask, label, onPress, disabled }: { ask?: string; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Press onPress={onPress} disabled={disabled} accessibilityLabel={ask ? `${ask} ${label}` : label} style={styles.ask}>
      <Txt variant="label" weight="regular" color="muted" align="center">
        {ask ? `${ask} ` : ""}
        <Txt variant="label" weight="semibold">{label}</Txt>
      </Txt>
    </Press>
  );
}

/** Asking for another code, and how long until that is allowed. */
export function ResendCode({ left, busy, onPress }: { left: number; busy: boolean; onPress: () => void }) {
  if (left > 0) {
    return (
      <View style={styles.wait}>
        <Txt variant="label" weight="regular" color="muted" tabular>
          No code yet? You can send a new one in {left}s.
        </Txt>
      </View>
    );
  }
  return (
    <View style={styles.left}>
      <AskLink ask="No code yet?" label={busy ? "Sending…" : "Send a new code"} onPress={onPress} disabled={busy} />
    </View>
  );
}

const styles = StyleSheet.create({
  ask: { minHeight: TOUCH, justifyContent: "center", paddingHorizontal: 8 },
  wait: { minHeight: TOUCH, justifyContent: "center" },
  left: { alignSelf: "flex-start", marginLeft: -8 },
});
