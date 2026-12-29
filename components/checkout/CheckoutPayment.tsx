import { ChoiceRow } from "@/components/checkout/ChoiceRow";
import { Step } from "@/components/checkout/Step";
import { PayLogo } from "@/components/payment/PayLogo";
import { Button } from "@/components/ui";
import type { PayWay } from "@/utils/checkoutPayment";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export type PayChoice = PayWay & { problem: string | null };

export function CheckoutPayment({ ways, chosen, onChoose }: { ways: PayChoice[]; chosen?: PayChoice; onChoose: (id: string) => void }) {
  const wallet = ways.find((way) => way.kind === "wallet");
  return (
    <Step number={3} title="Payment">
      <View accessibilityRole="radiogroup" accessibilityLabel="Payment" style={styles.choices}>
        {ways.map((way) => (
          <ChoiceRow
            key={way.id}
            title={way.label}
            badge={way.isDefault ? "Default" : undefined}
            detail={way.detail}
            problem={way.problem}
            end={<PayLogo kind={way.kind} network={way.saved?.network} />}
            selected={way.id === chosen?.id}
            // Still selectable when it is short: the reason is what the shopper came to read.
            onPress={() => onChoose(way.id)}
          />
        ))}
      </View>
      {wallet?.problem && chosen?.id === wallet.id ? (
        <Button
          label="Top up your wallet"
          variant="outline"
          icon="plus"
          onPress={() => router.push({ pathname: "/(root)/screens/profileScreens/Account/Wallet", params: { fromCheckout: "1" } })}
        />
      ) : null}
    </Step>
  );
}

const styles = StyleSheet.create({ choices: { gap: 10 } });
