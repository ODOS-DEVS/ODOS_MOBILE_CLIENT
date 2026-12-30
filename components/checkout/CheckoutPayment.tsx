import { ChoiceRow } from "@/components/checkout/ChoiceRow";
import { PickRow } from "@/components/checkout/PickRow";
import { PayLogo } from "@/components/payment/PayLogo";
import { Button, Sheet, Txt } from "@/components/ui";
import type { PayWay } from "@/utils/checkoutPayment";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

export type PayChoice = PayWay & { problem: string | null };

/** The one way it will be paid, with the others behind it. */
export function CheckoutPayment({ ways, chosen, onChoose }: { ways: PayChoice[]; chosen?: PayChoice; onChoose: (id: string) => void }) {
  const [isChoosing, setIsChoosing] = useState(false);
  const short = chosen?.kind === "wallet" && chosen.problem;
  return (
    <View style={styles.block}>
      <Txt variant="heading">Payment</Txt>
      <PickRow
        lead={<PayLogo kind={chosen?.kind ?? "card"} network={chosen?.saved?.network} />}
        title={chosen?.label ?? "Choose how to pay"}
        detail={chosen?.detail}
        problem={chosen?.problem}
        hint="Shows other ways to pay"
        onPress={() => setIsChoosing(true)}
      />
      {short ? (
        <Button
          label="Top up your wallet"
          variant="outline"
          size="sm"
          icon="plus"
          style={styles.topUp}
          onPress={() => router.push({ pathname: "/(root)/screens/profileScreens/Account/Wallet", params: { fromCheckout: "1" } })}
        />
      ) : null}
      <Sheet open={isChoosing} onClose={() => setIsChoosing(false)} title="Pay with">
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
              onPress={() => {
                onChoose(way.id);
                setIsChoosing(false);
              }}
            />
          ))}
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({ block: { gap: 12 }, choices: { gap: 8 }, topUp: { alignSelf: "flex-start" } });
