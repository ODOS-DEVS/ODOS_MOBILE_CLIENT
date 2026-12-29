export type DeliveryMethodId = "economy" | "express" | "same_day";

export type DeliveryOption = {
  id: DeliveryMethodId;
  title: string;
  subtitle: string;
  eta: string;
  amount: number;
  badge?: string;
  available: boolean;
  unavailableReason?: string;
};

/**
 * One shop's part of the delivery price. Three shops are three journeys, so the
 * shopper is shown what each one costs.
 */
export type DeliveryPackageQuote = {
  storeId?: string;
  storeName?: string;
  itemsSubtotal: number;
  deliveryFee: number;
  /** Free because this basket passed the shop's threshold, not because the shop never charges. */
  feeWaived: boolean;
  freeThreshold: number;
  /** How much more with this shop would make its delivery free. */
  amountToFreeDelivery?: number;
};

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethodId, string> = {
  economy: "Standard delivery",
  express: "Express delivery",
  same_day: "Same-day delivery",
};

export function getDeliveryMethodLabel(method?: string | null) {
  return DELIVERY_METHOD_LABELS[(method ?? "economy") as DeliveryMethodId] ?? DELIVERY_METHOD_LABELS.economy;
}

/** The chosen speed if it can be used, else the first that can. */
export function resolveActiveDeliveryMethod(options: DeliveryOption[], chosen: DeliveryMethodId): DeliveryMethodId {
  if (options.find((option) => option.id === chosen)?.available) return chosen;
  return options.find((option) => option.available)?.id ?? "economy";
}
