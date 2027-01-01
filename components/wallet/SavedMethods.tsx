import { PayLogo } from "@/components/payment/PayLogo";
import { AddMethodSheet } from "@/components/wallet/AddMethodSheet";
import { confirm, duration, ListRow, Notice, RowGroup, SectionHeader, Sheet } from "@/components/ui";
import { useProfile, type PaymentMethod } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { cardExpiryState } from "@/utils/cardPayment";
import { savedMethodDetail } from "@/utils/checkoutPayment";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { View } from "react-native";

const expiryOf = (method: PaymentMethod) => (method.type === "card" ? cardExpiryState(method.expiry) : "unknown");

/** The ways to pay this shopper has noted. */
export function SavedMethods() {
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
      <SectionHeader title="Ways to pay" />
      <RowGroup>
        {paymentMethods.map((method) => {
          const state = expiryOf(method);
          const note = state === "expired" ? "Expired" : state === "expiring" ? "Expires soon" : method.isDefault ? "Default" : null;
          return (
            <ListRow
              key={method.id}
              divider
              leading={<PayLogo kind={method.type} network={method.network} />}
              title={method.label}
              description={savedMethodDetail(method)}
              badge={note ? { label: note, tone: state === "expired" || state === "expiring" ? "warning" : "neutral" } : undefined}
              accessibilityLabel={[method.label, savedMethodDetail(method), note, "change or remove"].filter(Boolean).join(", ")}
              onPress={() => {
                setLast(method);
                setOpenId(method.id);
              }}
            />
          );
        })}
        <ListRow icon="plus" title={paymentMethods.length ? "Add a way to pay" : "Add mobile money or a card"} onPress={() => setIsAdding(true)} />
      </RowGroup>

      <Sheet open={openId !== null} onClose={() => setOpenId(null)} title={last?.label ?? ""} description={last ? savedMethodDetail(last) : undefined}>
        {last && expiryOf(last) === "expired" ? <Notice tone="warning" message="This card has expired, so it can't be used at checkout. Remove it and add the new one." /> : null}
        {last ? (
          <RowGroup>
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
