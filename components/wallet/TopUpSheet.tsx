import { PayLogo } from "@/components/payment/PayLogo";
import { ChoiceRow } from "@/components/checkout/ChoiceRow";
import { Button, Chip, duration, formatMoney, formatPrice, haptic, Notice, Sheet, Txt } from "@/components/ui";
import { CedisField } from "@/components/vendor/CedisField";
import { useAuth } from "@/context/AuthContext";
import type { PaymentMethod } from "@/context/ProfileContext";
import { createWalletTopupSessionRequest } from "@/services/checkoutService";
import { payWays } from "@/utils/checkoutPayment";
import { readReturnParams } from "@/utils/paymentReturn";
import { rememberPendingPayment } from "@/utils/pendingPayment";
import { parseCedis } from "@/utils/priceInput";
import * as Linking from "expo-linking";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const QUICK = [50, 100, 200, 500];
const LEAST = 1;

/** Money into the wallet, paid on the provider's own page. */
export function TopUpSheet({ open, onClose, methods }: { open: boolean; onClose: () => void; methods: PaymentMethod[] }) {
  const { accessToken } = useAuth();
  const ways = payWays(methods, null);
  const [text, setText] = useState("100");
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { amount } = parseCedis(text);
  const way = ways.find((entry) => entry.id === chosenId) ?? ways.find((entry) => entry.isDefault) ?? ways[0];
  const enough = amount !== null && amount >= LEAST;

  const start = async () => {
    if (!accessToken || !enough || way.kind === "wallet") return;
    setProblem(null);
    setIsStarting(true);
    try {
      const back = Linking.createURL("/wallet/topup-return");
      const session = await createWalletTopupSessionRequest(accessToken, {
        amount,
        payment_type: way.kind,
        payment_label: way.label,
        payment_network: way.saved?.network ?? null,
        payment_phone: way.saved?.phone ?? null,
        payment_last4: way.saved?.cardLast4 ?? null,
        callback_url: back,
        cancel_url: back,
      });
      rememberPendingPayment(session.reference, "topup");
      const result = await WebBrowser.openAuthSessionAsync(session.authorization_url, back).catch(() => null);
      // iOS loses its place when a screen is replaced under a sheet that is still up.
      onClose();
      await new Promise((resolve) => setTimeout(resolve, duration.sheet));
      router.replace({
        pathname: "/wallet/topup-return",
        params: { reference: session.reference, ...(result?.type === "success" ? readReturnParams(result.url) : {}) },
      });
    } catch (error) {
      haptic.error();
      setProblem(
        error instanceof Error && error.name !== "TypeError" ? error.message : "We couldn't start your top-up. Check your connection and try again.",
      );
    } finally {
      setIsStarting(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add money"
      footer={
        <>
          {problem ? <Notice tone="danger" message={problem} /> : null}
          <Button
            full
            size="lg"
            variant="accent"
            label={enough ? `Add ${formatMoney(amount)}` : "Add money"}
            loading={isStarting}
            disabled={!enough}
            onPress={() => void start()}
          />
        </>
      }
    >
      <CedisField
        label="How much?"
        value={text}
        onChangeText={setText}
        errorMessage={amount !== null && amount < LEAST ? `The least you can add is ${formatMoney(LEAST)}.` : undefined}
        containerStyle={styles.field}
      />
      <View style={styles.quick}>
        {QUICK.map((value) => (
          <Chip key={value} label={formatPrice(value)} selected={amount === value} onPress={() => setText(String(value))} />
        ))}
      </View>
      <Txt variant="label">Pay with</Txt>
      <View accessibilityRole="radiogroup" accessibilityLabel="Pay with" style={styles.ways}>
        {ways.map((entry) => (
          <ChoiceRow
            key={entry.id}
            title={entry.label}
            detail={entry.detail}
            badge={entry.isDefault ? "Default" : undefined}
            end={<PayLogo kind={entry.kind} network={entry.saved?.network} />}
            selected={entry.id === way.id}
            onPress={() => setChosenId(entry.id)}
          />
        ))}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 0 },
  quick: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  ways: { gap: 8 },
});
