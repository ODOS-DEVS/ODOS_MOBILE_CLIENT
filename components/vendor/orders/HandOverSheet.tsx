import { Button, Sheet, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useVendorOrderActions } from "@/hooks/useVendorOrderActions";
import type { VendorOrder } from "@/types/vendorOrder";
import { isCollect } from "@/utils/vendorOrderFulfillment";
import React, { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";

const LENGTH = 4;

/** The shop gives the order over, and the customer's code proves it and ends the order. */
export function HandOverSheet({ order, open, onClose }: { order: VendorOrder; open: boolean; onClose: () => void }) {
  const { colors, isDark } = useTheme();
  const { handOver } = useVendorOrderActions();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const collecting = isCollect(order);
  const who = order.receiverName ?? order.customerName ?? "the customer";

  const send = async () => {
    setChecking(true);
    const problem = await handOver(order, code);
    setChecking(false);
    setCode("");
    setError(problem);
    if (!problem) onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={() => (checking ? undefined : onClose())}
      title="Enter the customer’s code"
      footer={
        <Button
          full
          size="lg"
          variant="accent"
          label={collecting ? "Confirm it’s collected" : "Confirm delivery"}
          loading={checking}
          // Wrong codes are counted, so a slip of the thumb must not send itself.
          disabled={code.length < LENGTH}
          onPress={() => void send()}
        />
      }
    >
      <Txt>
        {collecting ? `Give ${who} the items` : `Hand the package to ${who}`}, then ask for the 4-digit code on their order page.
      </Txt>
      <View style={styles.row}>
        {Array.from({ length: LENGTH }, (_, index) => (
          <View
            key={index}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[
              styles.box,
              {
                backgroundColor: error ? colors.dangerSoft : colors.surfaceMuted,
                borderColor: index === code.length ? colors.foreground : "transparent",
              },
            ]}
          >
            <Txt variant="title" accessibilityRole="none" tabular maxFontSizeMultiplier={1.2}>
              {code[index] ?? ""}
            </Txt>
          </View>
        ))}
        <TextInput
          value={code}
          onChangeText={(text) => {
            setCode(text.replace(/\D/g, "").slice(0, LENGTH));
            setError(null);
          }}
          autoFocus
          editable={!checking}
          keyboardType="number-pad"
          keyboardAppearance={isDark ? "dark" : "light"}
          maxLength={LENGTH}
          caretHidden
          selectionColor="transparent"
          accessibilityLabel="4-digit code"
          style={[StyleSheet.absoluteFill, styles.input]}
        />
      </View>
      {error ? (
        <Txt variant="label" color="danger" accessibilityRole="alert" accessibilityLiveRegion="assertive">
          {error}
        </Txt>
      ) : null}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 10 },
  box: { flex: 1, minHeight: 60, borderWidth: 1.5, borderRadius: radius.lg, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  // One real field over the boxes, so pasting and deleting work as they do anywhere else.
  input: { color: "transparent", backgroundColor: "transparent", fontSize: 16, outlineStyle: "solid", outlineWidth: 0 },
});
