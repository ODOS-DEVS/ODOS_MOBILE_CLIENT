import { ChoiceRow } from "@/components/checkout/ChoiceRow";
import { Button, ErrorState, formatPrice, Skeleton, Txt, type IconName } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import type { DeliveryQuoteState } from "@/hooks/useDeliveryQuote";
import { joinNames, visitsOf, type DeliveryMethodId } from "@/utils/delivery";
import React from "react";
import { StyleSheet, View } from "react-native";

const deliveryPrice = (amount: number) => (amount > 0 ? formatPrice(amount) : "Free");

const ICON: Record<DeliveryMethodId, IconName> = { economy: "sun", express: "truck", same_day: "zap", collect: "store" };

/** How it reaches the shopper: by day, right away, or by fetching it. The price needs a place on the map first. */
export function CheckoutSpeed({
  state,
  method,
  onChange,
  onMark,
}: {
  state: DeliveryQuoteState;
  method: DeliveryMethodId;
  onChange: (next: DeliveryMethodId) => void;
  onMark: () => void;
}) {
  const { quote, failed, isLoading, retry } = state;
  const visits = quote && !quote.needsPin && method !== "collect" ? visitsOf(quote.packages) : [];
  const collect = quote?.options.find((option) => option.id === "collect");

  return (
    <View style={styles.block}>
      <Txt variant="heading">How do you want it?</Txt>
      {failed ? (
        <ErrorState compact title="We couldn't price delivery" message="Check your connection and try again. You can pay once there is a price." onRetry={retry} />
      ) : !quote ? (
        <View accessibilityLabel="Pricing delivery" style={styles.choices}>
          <Skeleton height={72} style={styles.ghost} />
          <Skeleton height={72} style={styles.ghost} />
        </View>
      ) : (
        <View accessibilityRole="radiogroup" accessibilityLabel="How do you want it?" style={[styles.choices, isLoading ? styles.stale : null]}>
          {quote.needsPin ? (
            <>
              {method === "collect" ? (
                <ChoiceRow icon="motorbike" title="Delivery" detail="Priced by how far it goes" selected={false} onPress={() => onChange("economy")} />
              ) : (
                <View style={[styles.ask, { backgroundColor: cloth.maize.fill }]}>
                  <Txt variant="title" accessibilityRole="text" style={{ color: cloth.maize.ink }}>
                    Show us the door
                  </Txt>
                  <Txt style={{ color: cloth.maize.ink }}>Mark your place on the map to see the day and the price.</Txt>
                  <Button icon="map-pin" label="Mark my place" onPress={onMark} style={styles.mark} />
                </View>
              )}
              {collect?.available ? <ChoiceRow icon="store" title={collect.title} detail={collect.subtitle} trailing="Free" selected={method === "collect"} onPress={() => onChange("collect")} /> : null}
            </>
          ) : (
            quote.options.map((option) => (
              <ChoiceRow
                key={option.id}
                icon={ICON[option.id]}
                title={option.title}
                detail={option.id === "collect" ? option.subtitle : option.eta}
                problem={option.available ? null : (option.unavailableReason ?? "Not available for this address")}
                trailing={option.available ? deliveryPrice(option.amount) : undefined}
                selected={method === option.id}
                disabled={!option.available}
                onPress={() => onChange(option.id)}
              />
            ))
          )}
        </View>
      )}
      {!failed && quote && quote.packages.length > 1 && visits.length > 0 ? (
        <Txt variant="label" color="muted">
          {visits.length === 1
            ? `${joinNames(visits[0].names)} arrive together, in one visit.`
            : `Your order arrives in ${visits.length} visits: ${visits.map((visit) => `${joinNames(visit.names)} (${deliveryPrice(visit.fee)})`).join(", then ")}.`}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 14 },
  choices: { gap: 10 },
  ghost: { borderRadius: radius.lg },
  stale: { opacity: 0.6 },
  ask: { borderRadius: radius.xl, borderCurve: "continuous", padding: 22, gap: 8 },
  mark: { alignSelf: "flex-start", marginTop: 8 },
});
