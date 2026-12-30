import { formatPrice } from "@/components/ui/formatMoney";
import type { RiderOption } from "@/types/vendorOrder";
import { extractPhoneDigits, normalizeGhanaPhone, validateGhanaPhone } from "@/utils/phone";
import { parseCedis } from "@/utils/priceInput";

export type VendorDeliveryMode = "own" | "odos" | "hybrid";

/** The server's bounds for how long a shop's own riders are asked first. */
export const FALLBACK_MINUTES_MIN = 2;
export const FALLBACK_MINUTES_MAX = 120;

export type DeliveryModeOption = {
  value: VendorDeliveryMode;
  title: string;
  /** Who collects the order. */
  pickup: string;
  /** Who pays the rider. */
  pay: string;
  /** Needs ODOS riders to cover the shop's area. */
  usesOdos: boolean;
};

export const minutesLabel = (minutes: number) => `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;

export function deliveryModeOptions(fallbackMinutes: number): DeliveryModeOption[] {
  return [
    {
      value: "own",
      title: "Your own riders",
      pickup: "You or your riders collect and deliver every order.",
      pay: "You keep the delivery fee the shopper pays and pay your riders yourself.",
      usesOdos: false,
    },
    {
      value: "odos",
      title: "ODOS riders",
      pickup: "An ODOS rider collects every order from your shop.",
      pay: "The shopper's delivery fee pays the rider.",
      usesOdos: true,
    },
    {
      value: "hybrid",
      title: "Your riders first, then ODOS",
      pickup: `Your riders are offered each order first. If none accepts within ${minutesLabel(fallbackMinutes)}, an ODOS rider takes it.`,
      pay: "When an ODOS rider delivers, the shopper's delivery fee pays them.",
      usesOdos: true,
    },
  ];
}

/** What is wrong with the minutes typed, or null. */
export function fallbackMinutesProblem(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "Enter how many minutes your riders get.";
  if (!/^\d+$/.test(trimmed)) return "Use a whole number of minutes.";
  const value = Number(trimmed);
  if (value < FALLBACK_MINUTES_MIN || value > FALLBACK_MINUTES_MAX) {
    return `Choose between ${FALLBACK_MINUTES_MIN} and ${FALLBACK_MINUTES_MAX} minutes.`;
  }
  return null;
}

/** With nobody to ask first, the server goes straight to ODOS riders. */
export function deliveryModeNote(mode: VendorDeliveryMode, activeRiderCount: number): string | null {
  if (mode === "hybrid" && activeRiderCount === 0) {
    return "You have no riders yet, so ODOS riders will take every order until one of yours signs up.";
  }
  return null;
}

export type RiderInviteInput = { fullName: string; phone: string };
export type RiderInviteProblems = { fullName?: string; phone?: string };

export function riderInviteProblems(input: RiderInviteInput): RiderInviteProblems {
  const problems: RiderInviteProblems = {};
  const name = input.fullName.trim();
  if (name.length < 2) problems.fullName = "Enter the rider's full name.";
  else if (name.length > 160) problems.fullName = "Keep the name under 160 characters.";

  if (!extractPhoneDigits(input.phone)) {
    problems.phone = "Enter the rider's phone number.";
  } else {
    const phoneError = validateGhanaPhone(input.phone);
    if (phoneError) problems.phone = phoneError;
    else if (!normalizeGhanaPhone(input.phone)) problems.phone = "Enter a 10-digit Ghana phone number (e.g. 0541234567).";
  }
  return problems;
}

/** How soon a rider could be at the shop, or why not. */
export function riderAvailability(rider: Pick<RiderOption, "state" | "minutesAway">): string {
  if (rider.state === "busy") return "On a delivery";
  if (rider.state === "offline") return "Offline";
  return rider.minutesAway === null ? "Online" : `${minutesLabel(Math.max(rider.minutesAway, 1))} away`;
}

export const firstName = (name: string) => name.split(" ")[0];

const CHANGE_RIDER_REASONS = ["They are taking too long", "I can't reach them", "They told me they can't come"];

/** Why a shop asks for another rider. Sent as written, and kept on the delivery's record. */
export function changeRiderReasons(fleet: string | undefined): readonly string[] {
  return fleet === "vendor" ? CHANGE_RIDER_REASONS : [...CHANGE_RIDER_REASONS, "I want my own rider to take it"];
}

/* ---------- Prices ---------- */

export type DeliveryPriceInput = { economy: string; express: string; sameDay: string; threshold: string };
export type DeliveryPriceProblems = Partial<Record<keyof DeliveryPriceInput, string>>;

/** An empty box means the ODOS price (null). A zero is different: the shop charges nothing. */
export function deliveryPriceProblems(
  input: DeliveryPriceInput,
  limits: {
    maxFee: number;
    maxFreeDeliveryThreshold: number;
    defaultEconomyFee: number;
    defaultExpressFee: number;
    defaultSameDayFee: number;
    byDistance: boolean;
  },
): DeliveryPriceProblems {
  const problems: DeliveryPriceProblems = {};
  const check = (key: keyof DeliveryPriceInput, max: number) => {
    const { amount, problem } = parseCedis(input[key]);
    if (problem) problems[key] = problem;
    else if (amount !== null && amount > max) problems[key] = `This can't be more than ${formatPrice(max)}.`;
  };
  check("economy", limits.maxFee);
  check("express", limits.maxFee);
  check("sameDay", limits.maxFee);
  check("threshold", limits.maxFreeDeliveryThreshold);

  // A faster delivery that costs less than a slower one would never leave anyone a choice.
  if (!problems.economy && !problems.express && !problems.sameDay) {
    // By distance, an empty box has no fixed price to compare.
    const price = (raw: string, usual: number) => parseCedis(raw).amount ?? (limits.byDistance ? null : usual);
    const economy = price(input.economy, limits.defaultEconomyFee);
    const express = price(input.express, limits.defaultExpressFee);
    const sameDay = price(input.sameDay, limits.defaultSameDayFee);
    const day = economy ?? 0;
    if (express !== null && express < day) problems.express = "Express can't cost less than day delivery.";
    if (sameDay !== null && sameDay < (express ?? day)) problems.sameDay = `Fast delivery can't cost less than ${express === null ? "day delivery" : "express"}.`;
  }
  return problems;
}
