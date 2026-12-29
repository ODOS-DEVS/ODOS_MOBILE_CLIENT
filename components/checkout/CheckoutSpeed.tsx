import { ChoiceRow } from "@/components/checkout/ChoiceRow";
import { Step } from "@/components/checkout/Step";
import { Figures } from "@/components/orders/Figures";
import { ErrorState, formatMoney, Skeleton } from "@/components/ui";
import type { DeliveryQuoteState } from "@/hooks/useDeliveryQuote";
import type { DeliveryMethodId } from "@/utils/delivery";
import React from "react";
import { StyleSheet, View } from "react-native";

export const deliveryPrice = (amount: number) => (amount > 0 ? formatMoney(amount) : "Free");

export function CheckoutSpeed({
  state,
  method,
  onChange,
}: {
  state: DeliveryQuoteState;
  method: DeliveryMethodId;
  onChange: (next: DeliveryMethodId) => void;
}) {
  const { quote, failed, isLoading, retry } = state;
  const packages = quote?.packages ?? [];
  return (
    <Step
      number={2}
      title="Delivery speed"
      description={
        packages.length > 1
          ? "Each vendor delivers their own package. The speed you choose applies to the whole order."
          : undefined
      }
    >
      {failed ? (
        <ErrorState compact title="We couldn't price delivery" message="Check your connection and try again. You can pay once there is a price." onRetry={retry} />
      ) : quote ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Delivery speed" style={[styles.choices, isLoading ? styles.stale : null]}>
          {quote.options.map((option) => (
            <ChoiceRow
              key={option.id}
              title={option.title}
              detail={option.available ? option.eta : undefined}
              problem={option.available ? null : (option.unavailableReason ?? "Not available for this address")}
              trailing={option.available ? deliveryPrice(option.amount) : undefined}
              selected={method === option.id}
              disabled={!option.available}
              onPress={() => onChange(option.id)}
            />
          ))}
        </View>
      ) : (
        <View accessibilityLabel="Pricing delivery" style={styles.choices}>
          <Skeleton height={62} />
          <Skeleton height={62} />
        </View>
      )}
      {!failed && packages.length > 1 ? (
        <Figures
          rows={packages.map((pkg, index) => ({
            label: pkg.storeName ?? `Vendor ${index + 1}`,
            value: pkg.deliveryFee > 0 ? `${formatMoney(pkg.deliveryFee)} delivery` : "Free delivery",
          }))}
        />
      ) : null}
    </Step>
  );
}

const styles = StyleSheet.create({
  choices: { gap: 10 },
  stale: { opacity: 0.6 },
});
