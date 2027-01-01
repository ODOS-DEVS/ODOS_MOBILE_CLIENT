import { apiFetch, apiJson } from "@/services/apiClient";

type Token = string | null | undefined;

/* ---------- Returns ---------- */

export type VendorReturn = {
  id: string;
  orderId: string;
  orderNumber: string;
  productTitle: string;
  productImageUrl: string | null;
  customerName: string | null;
  requestType: string;
  status: string;
  quantity: number;
  reason: string;
  details: string | null;
  photos: string[];
  note: string | null;
  refundAmount: number | null;
  /** Too large for a shop to pay back itself. */
  odosSettles: boolean;
  createdAt: string;
};

type ReturnRead = {
  id: string;
  order_id: string;
  order_number: string;
  product_title: string;
  product_image_url?: string | null;
  customer_name?: string | null;
  request_type: string;
  status: string;
  quantity: number;
  reason: string;
  details?: string | null;
  evidence_image_urls?: string[] | null;
  admin_note?: string | null;
  refund_amount?: number | null;
  odos_settles?: boolean;
  created_at: string;
};

const toReturn = (read: ReturnRead): VendorReturn => ({
  id: read.id,
  orderId: read.order_id,
  orderNumber: read.order_number,
  productTitle: read.product_title,
  productImageUrl: read.product_image_url ?? null,
  customerName: read.customer_name ?? null,
  requestType: read.request_type,
  status: read.status,
  quantity: read.quantity,
  reason: read.reason,
  details: read.details?.trim() || null,
  photos: read.evidence_image_urls ?? [],
  note: read.admin_note?.trim() || null,
  refundAmount: read.refund_amount ?? null,
  odosSettles: read.odos_settles ?? false,
  createdAt: read.created_at,
});

export async function listVendorReturns(accessToken: Token) {
  return (await apiJson<ReturnRead[]>("/vendor/returns", { accessToken })).map(toReturn);
}

export async function getVendorReturn(accessToken: Token, returnId: string) {
  return toReturn(await apiJson<ReturnRead>(`/vendor/returns/${encodeURIComponent(returnId)}`, { accessToken }));
}

export async function updateVendorReturn(accessToken: Token, returnId: string, status: string, note: string) {
  return toReturn(
    await apiJson<ReturnRead>(`/vendor/returns/${encodeURIComponent(returnId)}`, {
      accessToken,
      method: "PATCH",
      json: { status, ...(note.trim() ? { vendor_note: note.trim() } : {}) },
    }),
  );
}

/* ---------- Refunds ---------- */

export type VendorRefund = {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string | null;
  amount: number;
  status: string;
  reasonNote: string | null;
  wholeOrder: boolean;
  createdAt: string;
  settledAt: string | null;
};

export async function listVendorRefunds(accessToken: Token): Promise<VendorRefund[]> {
  const rows = await apiJson<
    {
      id: string;
      order_id: string;
      order_number: string;
      customer_name?: string | null;
      amount: number;
      status: string;
      reason_note?: string | null;
      whole_order?: boolean;
      created_at: string;
      settled_at?: string | null;
    }[]
  >("/vendor/refunds", { accessToken });
  return rows.map((row) => ({
    id: row.id,
    orderId: row.order_id,
    orderNumber: row.order_number,
    customerName: row.customer_name ?? null,
    amount: row.amount,
    status: row.status,
    reasonNote: row.reason_note?.trim() || null,
    wholeOrder: Boolean(row.whole_order),
    createdAt: row.created_at,
    settledAt: row.settled_at ?? null,
  }));
}

/* ---------- Earnings ---------- */

export type PayoutMethod = "mobile_money" | "bank_transfer";

export type WalletEntry = {
  id: string;
  kind: string;
  title: string;
  amount: number;
  commissionAmount: number | null;
  balanceAfter: number | null;
  orderId: string | null;
  createdAt: string;
};

export type Withdrawal = {
  id: string;
  status: string;
  amount: number;
  note: string | null;
  adminNote: string | null;
  provider: string | null;
  accountMasked: string | null;
  failureReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
  transferStartedAt: string | null;
  paidAt: string | null;
};

export type Earnings = {
  /** What can leave now. */
  withdrawable: number;
  /** From recent deliveries, until the return window closes. */
  held: number;
  holdDays: number | null;
  pendingWithdrawals: number;
  lifetime: number;
  withdrawn: number;
  commission: number;
  /** 0.05 is 5%. */
  commissionRate: number;
  payout: { method: PayoutMethod; name: string; accountMasked: string; provider: string | null } | null;
  /** Sales on hold with a day set, soonest first. */
  releases: { orderId: string; orderNumber: string; amount: number; at: string }[];
  entries: WalletEntry[];
  withdrawals: Withdrawal[];
};

type WalletRead = {
  available_balance?: number;
  held_balance?: number;
  withdrawable_balance?: number;
  earnings_hold_days?: number | null;
  pending_withdrawal_balance?: number;
  lifetime_earnings?: number;
  total_withdrawn?: number;
  total_commission?: number;
  commission_rate?: number;
  payout_method_type?: string | null;
  payout_account_name?: string | null;
  payout_account_number_masked?: string | null;
  payout_provider?: string | null;
  upcoming_releases?: { order_id: string; order_number: string; amount: number; release_at: string }[];
  recent_transactions?: {
    id: string;
    kind?: string;
    title?: string;
    amount?: number;
    commission_amount?: number | null;
    balance_after?: number | null;
    order_id?: string | null;
    created_at: string;
  }[];
  withdrawal_requests?: {
    id: string;
    status?: string;
    amount?: number;
    note?: string | null;
    admin_note?: string | null;
    payout_provider?: string | null;
    payout_account_number_masked?: string | null;
    transfer_failure_reason?: string | null;
    created_at: string;
    reviewed_at?: string | null;
    transfer_initiated_at?: string | null;
    paid_at?: string | null;
  }[];
};

function toEarnings(read: WalletRead): Earnings {
  return {
    withdrawable: read.withdrawable_balance ?? read.available_balance ?? 0,
    held: read.held_balance ?? 0,
    holdDays: read.earnings_hold_days ?? null,
    pendingWithdrawals: read.pending_withdrawal_balance ?? 0,
    lifetime: read.lifetime_earnings ?? 0,
    withdrawn: read.total_withdrawn ?? 0,
    commission: read.total_commission ?? 0,
    commissionRate: read.commission_rate ?? 0,
    payout:
      read.payout_method_type && read.payout_account_number_masked
        ? {
            method: read.payout_method_type === "bank_transfer" ? "bank_transfer" : "mobile_money",
            name: read.payout_account_name ?? "",
            accountMasked: read.payout_account_number_masked,
            provider: read.payout_provider ?? null,
          }
        : null,
    releases: (read.upcoming_releases ?? []).map((release) => ({
      orderId: release.order_id,
      orderNumber: release.order_number,
      amount: release.amount,
      at: release.release_at,
    })),
    entries: (read.recent_transactions ?? []).map((entry) => ({
      id: entry.id,
      kind: entry.kind ?? "",
      title: entry.title ?? "Wallet activity",
      amount: entry.amount ?? 0,
      commissionAmount: entry.commission_amount ?? null,
      balanceAfter: entry.balance_after ?? null,
      orderId: entry.order_id ?? null,
      createdAt: entry.created_at,
    })),
    withdrawals: (read.withdrawal_requests ?? []).map((request) => ({
      id: request.id,
      status: request.status ?? "pending",
      amount: request.amount ?? 0,
      note: request.note?.trim() || null,
      adminNote: request.admin_note?.trim() || null,
      provider: request.payout_provider ?? null,
      accountMasked: request.payout_account_number_masked ?? null,
      failureReason: request.transfer_failure_reason?.trim() || null,
      createdAt: request.created_at,
      reviewedAt: request.reviewed_at ?? null,
      transferStartedAt: request.transfer_initiated_at ?? null,
      paidAt: request.paid_at ?? null,
    })),
  };
}

export async function getEarnings(accessToken: Token) {
  return toEarnings(await apiJson<WalletRead>("/vendor/wallet", { accessToken }));
}

export async function requestWithdrawal(accessToken: Token, amount: number, note: string, key: string) {
  await apiFetch("/vendor/wallet/withdrawals", {
    accessToken,
    method: "POST",
    headers: { "Idempotency-Key": key },
    json: { amount, note: note.trim() || null },
  });
}

export async function savePayoutDetails(
  accessToken: Token,
  details: { method: PayoutMethod; name: string; number: string; provider: string },
) {
  return toEarnings(
    await apiJson<WalletRead>("/vendor/wallet/payout-details", {
      accessToken,
      method: "PATCH",
      json: {
        payout_method_type: details.method,
        payout_account_name: details.name.trim(),
        payout_account_number: details.number.trim(),
        payout_provider: details.provider,
      },
    }),
  );
}

export type PayoutInstitution = { code: string; name: string };

export function listPayoutInstitutions(accessToken: Token, method: PayoutMethod) {
  return apiJson<PayoutInstitution[]>(`/vendor/wallet/payout-institutions?payout_method_type=${method}`, { accessToken });
}
