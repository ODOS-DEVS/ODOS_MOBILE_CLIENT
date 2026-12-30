import { formatPrice } from "@/components/ui/formatMoney";
import type { VendorVoucher, VendorVoucherAvailability, VendorVoucherInput } from "@/types/store";
import { optionalCedis, optionalCount, parseCedis } from "@/utils/priceInput";

export type VoucherDraft = {
  code: string;
  title: string;
  description: string;
  availability: VendorVoucherAvailability;
  kind: "percent" | "fixed";
  value: string;
  minimum: string;
  cap: string;
  uses: string;
  usesEach: string;
  startsAt: string | null;
  endsAt: string | null;
};

export type VoucherErrors = Partial<Record<keyof VoucherDraft, string>>;

export const VOUCHER_WHO: { value: VendorVoucherAvailability; label: string; help: string }[] = [
  { value: "auto", label: "Everyone", help: "Every shopper is offered it at checkout, and taps it to use it." },
  { value: "claim", label: "Whoever saves it", help: "Shoppers save it from your shop page." },
  { value: "assigned", label: "People I choose", help: "Only shoppers you send it to can use it." },
];

export const EMPTY_VOUCHER: VoucherDraft = {
  code: "",
  title: "",
  description: "",
  availability: "claim",
  kind: "percent",
  value: "",
  minimum: "",
  cap: "",
  uses: "",
  usesEach: "",
  startsAt: null,
  endsAt: null,
};

const amount = (value?: number | null) => (value ? String(value) : "");

export const voucherDraft = (voucher: VendorVoucher): VoucherDraft => ({
  code: voucher.code,
  title: voucher.title,
  description: voucher.description ?? "",
  availability: voucher.availability,
  kind: voucher.discountType === "fixed" ? "fixed" : "percent",
  value: String(voucher.discountValue),
  minimum: amount(voucher.minSubtotal),
  cap: amount(voucher.maxDiscount),
  uses: amount(voucher.usageLimit),
  usesEach: amount(voucher.perUserLimit),
  startsAt: voucher.startsAt ?? null,
  endsAt: voucher.endsAt ?? null,
});

/** A blank limit means no limit, so it is sent as nothing and never as zero. */
export function readVoucherDraft(draft: VoucherDraft, voucher?: VendorVoucher): { errors: VoucherErrors; input: VendorVoucherInput } {
  const errors: VoucherErrors = {};
  const value = parseCedis(draft.value);
  const minimum = parseCedis(draft.minimum);
  const cap = parseCedis(draft.cap);
  if (draft.code.trim().length < 2) errors.code = "Give the voucher a code of at least 2 characters.";
  if (draft.title.trim().length < 2) errors.title = "Give the voucher a title of at least 2 characters.";
  if (!value.amount) errors.value = value.problem ?? (draft.kind === "percent" ? "Enter the percentage off." : "Enter the amount off.");
  else if (draft.kind === "percent" && value.amount > 100) errors.value = "A percentage can’t be over 100.";
  if (minimum.problem) errors.minimum = minimum.problem;
  if (draft.kind === "percent" && cap.problem) errors.cap = cap.problem;
  if (draft.uses && optionalCount(draft.uses) === null) errors.uses = "Enter 1 or more, or leave it blank.";
  if (draft.usesEach && optionalCount(draft.usesEach) === null) errors.usesEach = "Enter 1 or more, or leave it blank.";
  if (draft.startsAt && draft.endsAt && Date.parse(draft.endsAt) <= Date.parse(draft.startsAt)) errors.endsAt = "This has to be after the start date.";
  return {
    errors,
    input: {
      code: draft.code,
      title: draft.title,
      description: draft.description || null,
      issuerName: voucher?.issuerName ?? null,
      availability: draft.availability,
      discountType: draft.kind,
      discountValue: value.amount ?? 0,
      minSubtotal: minimum.amount ?? 0,
      maxDiscount: draft.kind === "percent" ? optionalCedis(draft.cap) : null,
      usageLimit: optionalCount(draft.uses),
      perUserLimit: optionalCount(draft.usesEach),
      isActive: voucher?.isActive ?? true,
      startsAt: draft.startsAt,
      endsAt: draft.endsAt,
      productIds: voucher?.productIds ?? null,
      excludedProductIds: voucher?.excludedProductIds ?? null,
    },
  };
}

/** The voucher as it stands, for a pause or resume. The server replaces the whole record. */
export const voucherAsInput = (voucher: VendorVoucher, isActive: boolean): VendorVoucherInput => ({
  code: voucher.code,
  title: voucher.title,
  description: voucher.description ?? null,
  issuerName: voucher.issuerName ?? null,
  availability: voucher.availability,
  discountType: voucher.discountType,
  discountValue: voucher.discountValue,
  minSubtotal: voucher.minSubtotal,
  maxDiscount: voucher.maxDiscount ?? null,
  usageLimit: voucher.usageLimit ?? null,
  perUserLimit: voucher.perUserLimit ?? null,
  isActive,
  startsAt: voucher.startsAt ?? null,
  endsAt: voucher.endsAt ?? null,
  productIds: voucher.productIds,
  excludedProductIds: voucher.excludedProductIds,
});

export function voucherReward(draft: VoucherDraft) {
  const value = parseCedis(draft.value).amount;
  if (!value) return null;
  const minimum = parseCedis(draft.minimum).amount;
  const cap = draft.kind === "percent" ? parseCedis(draft.cap).amount : null;
  return `${draft.kind === "percent" ? `${value}% off` : `${formatPrice(value)} off`}${cap ? `, up to ${formatPrice(cap)}` : ""}${minimum ? `, on orders over ${formatPrice(minimum)}` : ""}`;
}

export function voucherState(voucher: VendorVoucher, now = Date.now()): { label: string; tone: "success" | "warning" | "danger" | "neutral" } {
  if (voucher.approvalStatus === "rejected") return { label: "Turned down by ODOS", tone: "danger" };
  if (voucher.approvalStatus === "pending") return { label: "Waiting for ODOS review", tone: "warning" };
  if (voucher.endsAt && Date.parse(voucher.endsAt) < now) return { label: "Ended", tone: "neutral" };
  if (voucher.usageLimit && voucher.redemptionCount >= voucher.usageLimit) return { label: "All used", tone: "neutral" };
  if (!voucher.isActive) return { label: "Paused", tone: "neutral" };
  if (voucher.startsAt && Date.parse(voucher.startsAt) > now) return { label: "Starts soon", tone: "neutral" };
  return { label: "Live", tone: "success" };
}

/** A code and a title to start from, so nobody has to invent one: "SAVE10" and "10% off". */
export function voucherNames(draft: VoucherDraft): { code: string; title: string } {
  const value = parseCedis(draft.value).amount;
  if (!value) return { code: "", title: "" };
  return draft.kind === "percent"
    ? { code: `SAVE${Math.round(value)}`, title: `${value}% off` }
    : { code: `${Math.round(value)}OFF`, title: `${formatPrice(value)} off` };
}
