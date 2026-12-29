import { Chip } from "@/components/ui";
import { usePriceAlert } from "@/hooks/useShopperAlerts";
import React from "react";

/** Watch one product's price, from a list where there is room for a word or two. */
export function PriceAlertToggle({ productId }: { productId: string }) {
  const { isOn, toggle } = usePriceAlert(productId);
  return (
    <Chip
      label={isOn ? "Price alert on" : "Price alert"}
      icon="bell"
      selected={isOn}
      onPress={() => void toggle()}
    />
  );
}
