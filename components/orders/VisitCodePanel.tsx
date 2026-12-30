import { HandoverCode } from "@/components/tracking";
import { Button, Icon, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { VisitCode } from "@/utils/orderArrival";
import React from "react";
import { StyleSheet, View } from "react-native";

/** The one code for a visit, or the way to a new one after too many wrong tries locked it. */
export function VisitCodePanel({
  state,
  collecting,
  several,
  now,
  renewing,
  onRenew,
  onSupport,
}: {
  state: VisitCode;
  collecting: boolean;
  /** More than one shop's things come on this code. */
  several: boolean;
  now: boolean;
  renewing: boolean;
  onRenew: (packageId: string) => void;
  onSupport: () => void;
}) {
  const { colors } = useTheme();
  if (state.kind === "locked") {
    const { packageId } = state;
    return (
      <View style={[styles.locked, { backgroundColor: colors.dangerSoft }]}>
        <View style={styles.title}>
          <Icon name="lock" size={18} color={colors.danger} />
          <Txt variant="subheading">Your code is locked</Txt>
        </View>
        <Txt variant="label" weight="regular">
          {packageId
            ? "The wrong code was typed too many times. Get a new one and say it when you have your things."
            : "The rider typed the wrong code too many times. Message ODOS and we'll make you a new one."}
        </Txt>
        {packageId ? (
          <Button size="sm" label="Get a new code" loading={renewing} onPress={() => onRenew(packageId)} />
        ) : (
          <Button size="sm" label="Message ODOS" onPress={onSupport} />
        )}
      </View>
    );
  }
  const once = several ? "once you have everything" : "once you have your order";
  return (
    <HandoverCode
      label="Your code"
      code={state.code}
      now={now}
      instruction={
        collecting
          ? "Say it at the counter once you have your things."
          : `Say it to the ${state.to === "rider" ? "rider" : "person from the shop"} ${once}. Don't share it before then.`
      }
    />
  );
}

const styles = StyleSheet.create({
  locked: { borderRadius: radius.md, borderCurve: "continuous", padding: 12, gap: 10 },
  title: { flexDirection: "row", alignItems: "center", gap: 8 },
});
