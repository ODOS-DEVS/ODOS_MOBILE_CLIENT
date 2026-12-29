import { roundMoney } from "@/utils/cartLines";

export type OfferSums = {
  /** Offers are for less than the listed price; at or above it, it can simply be bought. */
  tooHigh: boolean;
  total: number;
  /** Off the whole offer, and as a share of the listed price. */
  saving: number;
  percent: number;
};

export function offerSums(unitPrice: number | null, quantity: number, listed: number): OfferSums | null {
  if (!unitPrice || unitPrice <= 0) return null;
  const saving = roundMoney(Math.max(0, listed - unitPrice) * quantity);
  return {
    tooHigh: unitPrice >= listed,
    total: roundMoney(unitPrice * quantity),
    saving,
    percent: Math.round(((listed - unitPrice) / listed) * 100),
  };
}

/** Three round starting points, 5, 10 and 15 per cent below the listed price. */
export function offerIdeas(listed: number): number[] {
  const step = listed >= 1000 ? 50 : listed >= 200 ? 10 : listed >= 50 ? 5 : listed >= 10 ? 1 : 0.5;
  const ideas = [0.95, 0.9, 0.85].map((share) => roundMoney(Math.floor((listed * share) / step) * step));
  return [...new Set(ideas)].filter((idea) => idea > 0 && idea < listed);
}
