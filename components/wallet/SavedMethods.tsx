import { PayLogo } from "@/components/payment/PayLogo";
import { AddMethodSheet } from "@/components/wallet/AddMethodSheet";
import { Badge, Button, confirm, EmptyState, IconButton, Txt } from "@/components/ui";
import { useProfile, type PaymentMethod } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { cardExpiryState } from "@/utils/cardPayment";
import { savedMethodDetail } from "@/utils/checkoutPayment";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** The ways to pay this shopper has noted. */
export function SavedMethods() {
  const { colors } = useTheme();
  const { paymentMethods, removePayment, setDefaultPayment } = useProfile();
  const { showErrorToast, showInfoToast } = useToast();
  const [isAdding, setIsAdding] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const change = async (id: string, run: () => Promise<void>, done: string, failed: string) => {
    setBusyId(id);
    try {
      await run();
      showInfoToast(done);
    } catch (error) {
      showErrorToast(problemText(error, failed));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (method: PaymentMethod) => {
    if (await confirm({ title: `Remove ${method.label}?`, message: "You can add it again at any time.", confirmLabel: "Remove", destructive: true })) {
      await change(method.id, () => removePayment(method.id), "Payment method removed", "We couldn't remove that method");
    }
  };

  return (
    <View style={styles.section}>
      {paymentMethods.length === 0 ? (
        <EmptyState compact icon="credit-card" title="No payment methods yet" message="Save a mobile money wallet or a card so checkout is quicker next time." />
      ) : (
        <View>
          {paymentMethods.map((method, index) => {
            const state = method.type === "card" ? cardExpiryState(method.expiry) : "unknown";
            return (
              <View key={method.id} style={[styles.row, index ? { borderTopWidth: 1, borderTopColor: colors.line } : null]}>
                <PayLogo kind={method.type} network={method.network} />
                <View style={styles.words}>
                  <View style={styles.title}>
                    <Txt variant="label" weight="semibold">
                      {method.label}
                    </Txt>
                    {method.isDefault ? <Badge label="Default" /> : null}
                    {state === "expired" ? <Badge label="Expired" tone="danger" /> : state === "expiring" ? <Badge label="Expiring soon" tone="warning" /> : null}
                  </View>
                  <Txt variant="small" color="muted">
                    {state === "expired" ? "Remove it and add the replacement. This card can't be used at checkout." : savedMethodDetail(method)}
                  </Txt>
                  {method.isDefault || state === "expired" ? null : (
                    <Button
                      size="sm"
                      variant="outline"
                      label="Make default"
                      accessibilityLabel={`Make ${method.label} your default`}
                      loading={busyId === method.id}
                      onPress={() =>
                        void change(method.id, () => setDefaultPayment(method.id), "Default payment method updated", "We couldn't update your default method")
                      }
                      style={styles.default}
                    />
                  )}
                </View>
                <IconButton icon="trash-2" label={`Remove ${method.label}`} disabled={busyId === method.id} onPress={() => void remove(method)} />
              </View>
            );
          })}
        </View>
      )}
      <Button full label="Add payment method" icon="plus" variant="outline" size="lg" onPress={() => setIsAdding(true)} />
      <AddMethodSheet open={isAdding} onClose={() => setIsAdding(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 14 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 14 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  title: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  default: { alignSelf: "flex-start", marginTop: 6 },
});
