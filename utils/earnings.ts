import type { BadgeTone } from "@/components/ui/Badge";
import { formatMoney } from "@/components/ui/formatMoney";
import { parseCedis } from "@/utils/priceInput";

/** The server's smallest withdrawal. */
export const WITHDRAWAL_MINIMUM = 20;

/** "******0081" as people say it: "ending 0081". */
export const accountEnding = (masked: string | null) => (masked ? `ending ${masked.replace(/[^\dA-Za-z]/g, "")}` : "");

/** What is wrong with the amount typed, or null. */
export function withdrawalProblem(raw: string, withdrawable: number): string | null {
  const { amount, problem } = parseCedis(raw);
  if (problem) return problem;
  if (amount === null) return "Enter how much to withdraw.";
  if (amount < WITHDRAWAL_MINIMUM) return `Withdrawals start at ${formatMoney(WITHDRAWAL_MINIMUM)}.`;
  if (amount > withdrawable) return `You can withdraw up to ${formatMoney(withdrawable)} right now.`;
  return null;
}

/** Entries that are easy to misread get a line of explanation under their title. */
const ENTRY_NOTES: Record<string, string> = {
  debit_duplicate_refund_reversal: "Correction: a refund was paid twice, so the extra was taken back",
  duplicate_earning_reversal: "Correction: an earning was paid twice, so the extra was taken back",
  booking_cancellation_fee: "Cancellation fee: the customer cancelled inside your notice window",
};
export const walletEntryNote = (kind: string): string | null => ENTRY_NOTES[kind] ?? null;

/** The server's titles are written for its own books. */
export const walletEntryTitle = (title: string) =>
  title.replace(/^Order #(\S+) settled$/, "Order $1").replace(/^Withdrawal request submitted$/, "Withdrawal");

const WITHDRAWAL_LOOK: Record<string, { label: string; tone: BadgeTone }> = {
  pending: { label: "With ODOS", tone: "warning" },
  approved: { label: "Approved", tone: "accent" },
  processing: { label: "On its way", tone: "accent" },
  paid: { label: "Paid", tone: "success" },
  rejected: { label: "Turned down", tone: "danger" },
  failed: { label: "Failed", tone: "danger" },
};
export function withdrawalLook(status: string): { label: string; tone: BadgeTone } {
  return WITHDRAWAL_LOOK[status] ?? { label: status.replace(/_/g, " "), tone: "neutral" };
}
