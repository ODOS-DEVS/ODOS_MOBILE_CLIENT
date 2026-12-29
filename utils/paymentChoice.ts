/** Which way to pay is offered first, and why one can't be used (web_odos/libs/payment-choice.ts). */
export type PayableMethod = {
  id: string;
  kind: "wallet" | "momo" | "card";
  isDefault?: boolean;
};

export type PaymentContext = {
  /** What the shopper is about to pay. */
  total: number;
  /** Only meaningful once `walletReady`. */
  walletBalance: number;
  walletReady: boolean;
};

/**
 * Why a method cannot pay this total, or null when it can. Only the wallet can
 * be short: the others are finished on the provider's page, which checks them.
 */
export function paymentUnavailableReason(
  method: PayableMethod,
  { total, walletBalance, walletReady }: PaymentContext,
  format: (amount: number) => string,
): string | null {
  if (method.kind !== "wallet") return null;
  if (!walletReady) return "Checking your wallet balance…";
  if (walletBalance + 0.005 < total) {
    return `Your wallet has ${format(walletBalance)}, not enough for this ${format(total)} order. Top it up or pick another way to pay.`;
  }
  return null;
}

/** The saved default if it can pay, else the first that can, else the first. */
export function preselectPaymentMethod<T extends PayableMethod>(options: T[], context: PaymentContext): T | undefined {
  const canPay = (method: T) => paymentUnavailableReason(method, context, String) === null;
  return options.find((method) => method.isDefault && canPay(method)) ?? options.find(canPay) ?? options[0];
}
