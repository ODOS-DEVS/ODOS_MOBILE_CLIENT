import { Button } from "@/components/ui";
import { usePriceAlert } from "@/hooks/useShopperAlerts";
import React from "react";

/** Watch one product's price, from a list where there is room for a word or two. */
export function PriceAlertToggle({ productId }: { productId: string }) {
  const { isOn, toggle } = usePriceAlert(productId);
  return (
    <Button
      size="sm"
      variant={isOn ? "ghost" : "outline"}
      label={isOn ? "Alert on" : "Price alert"}
      icon={isOn ? "check" : "bell"}
      accessibilityLabel={isOn ? "Alert on. Turns the price alert off" : "Price alert. Tells you when the price drops"}
      onPress={() => void toggle()}
    />
  );
}
