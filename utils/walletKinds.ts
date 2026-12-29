/**
 * Plain words for the wallet entries that are easy to misread. The rest are clear
 * from the title the server gives them. The same list as web_odos/libs/wallet-kinds.ts.
 */
const TAGS: Record<string, string> = {
  debit_duplicate_refund_reversal: "Correction: a refund was paid twice, so the extra was taken back",
  duplicate_earning_reversal: "Correction: an earning was paid twice, so the extra was taken back",
  booking_cancellation_fee: "Cancellation fee: the customer cancelled inside your notice window",
};

export function walletKindTag(kind: string | null | undefined): string | null {
  return kind ? (TAGS[kind] ?? null) : null;
}
