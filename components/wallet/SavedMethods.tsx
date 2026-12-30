import { PayLogo } from "@/components/payment/PayLogo";
import { AddMethodSheet } from "@/components/wallet/AddMethodSheet";
import { confirm, duration, Icon, ListRow, Notice, Press, RowGroup, SectionHeader, Sheet, Txt } from "@/components/ui";
import { cloth, radius, type ClothName } from "@/constants/theme";
import { useProfile, type PaymentMethod } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { cardExpiryState } from "@/utils/cardPayment";
import { savedMethodDetail } from "@/utils/checkoutPayment";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

const LOOK: Record<string, ClothName> = { MTN: "maize", Telecel: "rose", AT: "sky" };
const expiryOf = (method: PaymentMethod) => (method.type === "card" ? cardExpiryState(method.expiry) : "unknown");

/** The ways to pay this shopper has noted, side by side like the cards they are. */
export function SavedMethods({ inset }: { inset: number }) {
  const { colors } = useTheme();
  const { paymentMethods, removePayment, setDefaultPayment } = useProfile();
  const { showErrorToast, showInfoToast } = useToast();
  const [isAdding, setIsAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  // The last one stays drawn while its sheet slides away.
  const [last, setLast] = useState<PaymentMethod | null>(null);

  const change = async (run: () => Promise<void>, done: string, failed: string) => {
    try {
      await run();
      showInfoToast(done);
    } catch (error) {
      showErrorToast(problemText(error, failed));
    }
  };

  const makeDefault = (method: PaymentMethod) => {
    setOpenId(null);
    void change(() => setDefaultPayment(method.id), `${method.label} is chosen first now`, "We couldn't update your default method");
  };

  const remove = async (method: PaymentMethod) => {
    setOpenId(null);
    // iOS drops a dialog that opens while a sheet is still sliding away.
    await new Promise((resolve) => setTimeout(resolve, duration.sheet));
    if (await confirm({ title: `Remove ${method.label}?`, message: "You can add it again at any time.", confirmLabel: "Remove", destructive: true })) {
      await change(() => removePayment(method.id), "Payment method removed", "We couldn't remove that method");
    }
  };

  return (
    <View>
      <SectionHeader title="Ways to pay" style={{ paddingHorizontal: inset }} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.cards, { paddingHorizontal: inset }]}>
        {paymentMethods.map((method) => {
          const { fill, ink } = cloth[(method.network && LOOK[method.network]) || "night"];
          const state = expiryOf(method);
          const note = state === "expired" ? "Expired" : state === "expiring" ? "Expires soon" : method.isDefault ? "Chosen first" : null;
          return (
            <Press
              key={method.id}
              onPress={() => {
                setLast(method);
                setOpenId(method.id);
              }}
              accessibilityLabel={[method.label, savedMethodDetail(method), note].filter(Boolean).join(", ")}
              accessibilityHint="Change or remove it"
              style={[styles.card, { backgroundColor: fill }]}
            >
              <View style={styles.top}>
                <PayLogo kind={method.type} network={method.network} />
                {note ? (
                  <Txt variant="caption" weight="bold" style={{ color: ink }}>
                    {note}
                  </Txt>
                ) : null}
              </View>
              <View>
                <Txt variant="label" weight="bold" numberOfLines={1} style={{ color: ink }}>
                  {method.label}
                </Txt>
                <Txt variant="small" tabular numberOfLines={2} style={{ color: ink }}>
                  {savedMethodDetail(method)}
                </Txt>
              </View>
            </Press>
          );
        })}
        <Press
          onPress={() => setIsAdding(true)}
          accessibilityLabel="Add a way to pay"
          style={[styles.card, paymentMethods.length ? styles.slim : null, { backgroundColor: colors.surfaceMuted }]}
        >
          <Icon name="plus" size={26} strokeWidth={2.6} />
          <Txt variant="label" weight="bold">
            {paymentMethods.length ? "Add" : "Add mobile money or a card"}
          </Txt>
        </Press>
      </ScrollView>

      <Sheet open={openId !== null} onClose={() => setOpenId(null)} title={last?.label ?? ""} description={last ? savedMethodDetail(last) : undefined}>
        {last && expiryOf(last) === "expired" ? <Notice tone="warning" message="This card has expired, so it can't be used at checkout. Remove it and add the new one." /> : null}
        {last ? (
          <RowGroup soft>
            {last.isDefault || expiryOf(last) === "expired" ? null : (
              <ListRow divider icon="circle-check" title="Choose it first at checkout" trailing={false} onPress={() => makeDefault(last)} />
            )}
            <ListRow icon="trash-2" title="Remove" destructive trailing={false} onPress={() => void remove(last)} />
          </RowGroup>
        ) : null}
      </Sheet>
      <AddMethodSheet open={isAdding} onClose={() => setIsAdding(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  cards: { gap: 10 },
  card: { width: 204, minHeight: 128, justifyContent: "space-between", gap: 14, padding: 16, borderRadius: radius.lg, borderCurve: "continuous" },
  slim: { width: 104 },
  top: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 8 },
});
