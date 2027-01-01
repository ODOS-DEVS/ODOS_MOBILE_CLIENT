import { Button, Sheet } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import type { VendorOrder } from "@/types/vendorOrder";
import { buildPackingSlip } from "@/utils/vendorOrderFulfillment";
import * as Clipboard from "expo-clipboard";
import React, { useMemo } from "react";
import { Platform, Share, StyleSheet, Text, View } from "react-native";

/**
 * The picking list, to read off a shelf or send to a packer. It is text because that is what
 * WhatsApp, the clipboard and thermal printer apps all take.
 */
export function PackingSlipSheet({ order, open, onClose }: { order: VendorOrder | null; open: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const slip = useMemo(() => (order ? buildPackingSlip(order) : ""), [order]);

  const copy = async () => {
    try {
      await Clipboard.setStringAsync(slip);
      showToast("Packing slip copied", "success");
    } catch {
      showToast("We couldn’t copy the packing slip.", "error");
    }
  };

  const share = async () => {
    try {
      await Share.share(
        Platform.OS === "ios" ? { message: slip } : { message: slip, title: `Order ${order?.orderNumber ?? ""}` },
      );
    } catch {
      // Browsers without a share sheet still have the clipboard.
      if (Platform.OS === "web") await copy();
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Packing slip"
      description={order ? `Order ${order.orderNumber}` : undefined}
      footer={
        <View style={styles.actions}>
          <Button label="Copy" icon="copy" variant="outline" onPress={() => void copy()} style={styles.action} />
          <Button label="Share" icon="share" onPress={() => void share()} style={styles.action} />
        </View>
      }
    >
      <View style={[styles.slip, { backgroundColor: colors.surfaceMuted }]}>
        <Text selectable style={[styles.text, { color: colors.foreground }]}>
          {slip}
        </Text>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1 },
  slip: { borderRadius: radius.md, padding: 14 },
  // Every character the same width, so quantities line up down the list.
  text: { fontFamily: Platform.select({ ios: "Menlo", default: "monospace" }), fontSize: 14, lineHeight: 22 },
});
