import type { PaymentMethod } from "@/context/ProfileContext";
import type { CustomerWallet } from "@/types/order";
import { isCardExpiryValid } from "@/utils/cardPayment";
import type { PayableMethod } from "@/utils/paymentChoice";

/** Stable id for paying from the wallet, kept with the other choices in ProfileContext. */
export const WALLET_CHECKOUT_PAYMENT_ID = "wallet";

export function buildWalletPaymentMethod(wallet: CustomerWallet | null | undefined): PaymentMethod | null {
  return wallet ? { id: WALLET_CHECKOUT_PAYMENT_ID, type: "wallet", label: "ODOS Wallet", isDefault: false } : null;
}

export type PayWay = PayableMethod & {
  label: string;
  detail: string;
  /** The saved method behind it, when there is one. */
  saved?: PaymentMethod;
};

/** Finished on the provider's page, so neither needs anything saved first. */
const ANYONE: PayWay[] = [
  { id: "generic-momo", kind: "momo", label: "Mobile Money", detail: "Pay with MTN, Telecel or AT on the next screen" },
  { id: "generic-card", kind: "card", label: "Bank Card", detail: "Pay with Visa or Mastercard on the next screen" },
];

export function savedMethodDetail(method: PaymentMethod): string {
  if (method.type === "momo") return method.phone ?? "Mobile money";
  // "Visa ending 4242" has said the number already.
  const ending = method.cardLast4 && !method.label.includes(method.cardLast4) ? `Ends in ${method.cardLast4}` : null;
  const expiry = method.expiry ? `${ending ? "expires" : "Expires"} ${method.expiry}` : null;
  return [ending, expiry].filter(Boolean).join(", ") || "Bank card";
}

/** Saved methods, then the wallet, then the two anyone can use. */
export function payWays(saved: PaymentMethod[], walletBalance: string | null): PayWay[] {
  return [
    ...saved
      .filter((method) => method.type !== "wallet" && !(method.expiry && !isCardExpiryValid(method.expiry)))
      .map((method) => ({
        id: method.id,
        kind: method.type,
        label: method.label,
        detail: savedMethodDetail(method),
        isDefault: method.isDefault,
        saved: method,
      })),
    ...(walletBalance === null
      ? []
      : [{ id: WALLET_CHECKOUT_PAYMENT_ID, kind: "wallet" as const, label: "ODOS Wallet", detail: `${walletBalance} available` }]),
    ...ANYONE,
  ];
}
