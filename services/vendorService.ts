import { API_BASE_URL } from "@/constants/auth";
import { apiJson, parseApiErrorMessage } from "@/services/apiClient";
import { resolveApiMediaUrl } from "@/utils/media";
import type {
  VendorCustomer,
  VendorDashboardStats,
  VendorProfile,
  VendorReview,
  VendorSessionContext,
} from "@/types/vendor";

type VendorProfileApi = {
  id: string;
  user_id?: string;
  status?: string;
  business_name?: string;
  business_category?: string;
  business_description?: string;
  phone_number?: string;
  whatsapp_number?: string | null;
  created_at?: string;
  store_id?: string | null;
  store_name?: string | null;
  rejection_reason?: string | null;
};

type VendorDashboardApi = {
  store_name?: string;
  vendor_status?: string;
  total_products?: number;
  active_products?: number;
  pending_orders?: number;
  processing_orders?: number;
  completed_orders?: number;
  cancelled_orders?: number;
  total_sales?: number;
  today_sales?: number;
  today_orders?: number;
  low_stock_count?: number;
  out_of_stock_count?: number;
  avg_rating?: number | null;
  review_count?: number;
  customer_count?: number;
  currency?: string;
  available_balance?: number;
  pending_withdrawal_balance?: number;
  lifetime_earnings?: number;
  total_commission?: number;
  active_voucher_count?: number;
  is_on_vacation?: boolean;
};

type VendorReviewApi = {
  id: string;
  product_id?: string;
  product_title?: string;
  product_image_url?: string | null;
  rating?: number;
  comment?: string;
  customer_name?: string | null;
  is_hidden?: boolean;
  created_at?: string;
  vendor_reply?: string | null;
  vendor_replied_at?: string | null;
};

type VendorCustomerApi = {
  customer_key?: string;
  customer_name?: string;
  customer_phone?: string | null;
  order_count?: number;
  total_spent?: number;
  last_order_at?: string | null;
  currency?: string;
};

async function parseResponse<T>(response: Response) {
  let payload: T | null = null;
  try {
    payload = (await response.json()) as T;
  } catch {
    payload = null;
  }

  return payload;
}

async function parseErrorMessage(response: Response) {
  return parseApiErrorMessage(response, "We couldn't complete that request.");
}

function buildHeaders(accessToken?: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  return headers;
}


function mapProfile(
  payload: VendorProfileApi,
  session: VendorSessionContext,
): VendorProfile {
  return {
    id: payload.id,
    userId: payload.user_id ?? session.userId ?? "",
    status: (payload.status as VendorProfile["status"]) ?? "pending",
    businessName: payload.business_name ?? "",
    businessCategory: payload.business_category ?? "",
    businessDescription: payload.business_description ?? "",
    phoneNumber: payload.phone_number ?? "",
    whatsappNumber: payload.whatsapp_number ?? undefined,
    createdAt: payload.created_at ?? new Date().toISOString(),
    storeId: payload.store_id ?? undefined,
    storeName: payload.store_name ?? undefined,
    rejectionReason: payload.rejection_reason ?? undefined,
  };
}

function mapDashboard(payload: VendorDashboardApi): VendorDashboardStats {
  return {
    storeName: payload.store_name ?? "Your Store",
    vendorStatus: (payload.vendor_status as VendorDashboardStats["vendorStatus"]) ?? "approved",
    totalProducts: payload.total_products ?? 0,
    activeProducts: payload.active_products ?? 0,
    pendingOrders: payload.pending_orders ?? 0,
    processingOrders: payload.processing_orders ?? 0,
    completedOrders: payload.completed_orders ?? 0,
    cancelledOrders: payload.cancelled_orders ?? 0,
    totalSales: payload.total_sales ?? 0,
    todaySales: payload.today_sales ?? 0,
    todayOrders: payload.today_orders ?? 0,
    lowStockCount: payload.low_stock_count ?? 0,
    outOfStockCount: payload.out_of_stock_count ?? 0,
    avgRating:
      payload.avg_rating === null || payload.avg_rating === undefined
        ? null
        : Number(payload.avg_rating),
    reviewCount: payload.review_count ?? 0,
    customerCount: payload.customer_count ?? 0,
    currency: payload.currency ?? "GHS",
    availableBalance: payload.available_balance ?? 0,
    pendingWithdrawalBalance: payload.pending_withdrawal_balance ?? 0,
    lifetimeEarnings: payload.lifetime_earnings ?? 0,
    totalCommission: payload.total_commission ?? 0,
    activeVoucherCount: payload.active_voucher_count ?? 0,
    isOnVacation: Boolean(payload.is_on_vacation),
  };
}

function toDashboardApi(
  payload: Partial<VendorDashboardApi> & Partial<VendorDashboardStats>,
): VendorDashboardApi {
  return {
    store_name: payload.store_name ?? payload.storeName,
    vendor_status: payload.vendor_status ?? payload.vendorStatus,
    total_products: payload.total_products ?? payload.totalProducts,
    active_products: payload.active_products ?? payload.activeProducts,
    pending_orders: payload.pending_orders ?? payload.pendingOrders,
    processing_orders: payload.processing_orders ?? payload.processingOrders,
    completed_orders: payload.completed_orders ?? payload.completedOrders,
    cancelled_orders: payload.cancelled_orders ?? payload.cancelledOrders,
    total_sales: payload.total_sales ?? payload.totalSales,
    today_sales: payload.today_sales ?? payload.todaySales,
    today_orders: payload.today_orders ?? payload.todayOrders,
    low_stock_count: payload.low_stock_count ?? payload.lowStockCount,
    out_of_stock_count: payload.out_of_stock_count ?? payload.outOfStockCount,
    avg_rating: payload.avg_rating ?? payload.avgRating,
    review_count: payload.review_count ?? payload.reviewCount,
    customer_count: payload.customer_count ?? payload.customerCount,
    currency: payload.currency,
    available_balance: payload.available_balance ?? payload.availableBalance,
    pending_withdrawal_balance:
      payload.pending_withdrawal_balance ?? payload.pendingWithdrawalBalance,
    lifetime_earnings: payload.lifetime_earnings ?? payload.lifetimeEarnings,
    total_commission: payload.total_commission ?? payload.totalCommission,
    active_voucher_count:
      payload.active_voucher_count ?? payload.activeVoucherCount,
    is_on_vacation: payload.is_on_vacation ?? payload.isOnVacation,
  };
}

export function normalizeVendorDashboardStats(
  payload: unknown,
  fallback?: VendorDashboardStats | null,
): VendorDashboardStats | null {
  if (!payload || typeof payload !== "object") {
    return fallback ?? null;
  }

  const mapped = mapDashboard(
    toDashboardApi(payload as Partial<VendorDashboardApi> & Partial<VendorDashboardStats>),
  );

  return fallback ? { ...fallback, ...mapped } : mapped;
}

function requireUserId(session: VendorSessionContext) {
  if (!session.userId) {
    throw new Error("Please sign in to continue.");
  }
}

function requireAccessToken(session: VendorSessionContext) {
  requireUserId(session);
  if (!session.accessToken) {
    throw new Error("Please sign in to continue.");
  }
  return session.accessToken;
}


/**
 * The categories the application form may offer.
 *
 * This screen used to show eight labels from `constants/vendor.ts` —
 * "Fashion & Accessories", "Electronics", "Home & Living" — and the catalogue
 * carried none of them. Whatever was chosen was stored verbatim, so an approved
 * shop was filed under a heading no shopper could browse to. These come from the
 * taxonomy itself, including the categories an admin has switched off, because a
 * dormant one is exactly the aisle a new shop might reopen.
 */



export async function fetchVendorProfile(session: VendorSessionContext) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(`${API_BASE_URL}/vendor/me`, {
    headers: buildHeaders(accessToken),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<VendorProfileApi>(response);
  return payload ? mapProfile(payload, session) : null;
}

export async function fetchVendorDashboard(session: VendorSessionContext) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(`${API_BASE_URL}/vendor/dashboard`, {
    headers: buildHeaders(accessToken),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<VendorDashboardApi>(response);
  return payload ? mapDashboard(payload) : null;
}

const toReview = (item: VendorReviewApi): VendorReview => ({
  id: String(item.id),
  productId: item.product_id ?? "",
  productTitle: item.product_title ?? "Product",
  productImageUrl: resolveApiMediaUrl(item.product_image_url) ?? null,
  rating: Number(item.rating ?? 0),
  comment: item.comment ?? "",
  customerName: item.customer_name ?? null,
  isHidden: Boolean(item.is_hidden),
  createdAt: item.created_at ?? "",
  vendorReply: item.vendor_reply?.trim() || null,
  vendorRepliedAt: item.vendor_replied_at ?? null,
});

type SellerPage = { q?: string; limit: number; offset: number };
const pageQuery = ({ q, limit, offset }: SellerPage) =>
  new URLSearchParams({ limit: String(limit), offset: String(offset), ...(q?.trim() ? { q: q.trim() } : {}) }).toString();

export async function fetchVendorReviews(accessToken: string, page: SellerPage) {
  return (await apiJson<VendorReviewApi[]>(`/vendor/reviews?${pageQuery(page)}`, { accessToken })).map(toReview);
}

export async function replyToVendorReview(accessToken: string | null | undefined, reviewId: string, reply: string) {
  return toReview(
    await apiJson<VendorReviewApi>(`/vendor/reviews/${encodeURIComponent(reviewId)}/reply`, { method: "PATCH", accessToken, json: { reply } }),
  );
}

export async function fetchVendorCustomers(accessToken: string, page: SellerPage) {
  const rows = await apiJson<VendorCustomerApi[]>(`/vendor/customers?${pageQuery(page)}`, { accessToken });
  return rows.map(
    (item): VendorCustomer => ({
      customerKey: item.customer_key ?? `${item.customer_name}:${item.customer_phone}`,
      customerName: item.customer_name ?? "Customer",
      customerPhone: item.customer_phone ?? null,
      orderCount: item.order_count ?? 0,
      totalSpent: item.total_spent ?? 0,
      lastOrderAt: item.last_order_at ?? null,
      currency: item.currency ?? "GHS",
    }),
  );
}

// --- Promo performance -------------------------------------------------------
// Backed by the same aggregation the admin promo dashboard uses, scoped
// server-side to this vendor's store.

export type VendorPromoChannel = {
  entityType: string;
  trackedEntities: number;
  impressions: number;
  clicks: number;
  conversions: number;
  clickThroughRate: number;
  conversionRate: number;
};

export type VendorPromoPerformer = {
  entityId: string;
  entityLabel: string;
  impressions: number;
  clicks: number;
  conversions: number;
  clickThroughRate: number;
  conversionRate: number;
  redemptionCount: number;
  uniqueUserCount: number;
  totalDiscountAmount: number;
};

export type VendorPromoOverview = {
  days: number;
  channels: VendorPromoChannel[];
  totalDiscountGiven: number;
  totalRedemptions: number;
  topPerformers: VendorPromoPerformer[];
};

type VendorPromoOverviewApi = {
  days: number;
  generated_at: string;
  scope: string;
  channels: {
    entity_type: string;
    tracked_entities: number;
    impressions: number;
    clicks: number;
    conversions: number;
    click_through_rate: number;
    conversion_rate: number;
  }[];
  total_discount_given: number;
  total_redemptions: number;
  top_performers: {
    entity_id: string;
    entity_label: string;
    impressions: number;
    clicks: number;
    conversions: number;
    click_through_rate: number;
    conversion_rate: number;
    redemption_count: number;
    unique_user_count: number;
    total_discount_amount: number;
  }[];
};

/**
 * Returns null when the server does not have this endpoint yet.
 *
 * Promo performance shipped in the app before the backend that serves it. A
 * 404/405 there means "not deployed", which is not something a shop owner can
 * act on, so the caller hides the section instead of showing them an error.
 */
export async function fetchVendorPromoOverview(
  session: VendorSessionContext,
  days = 30,
): Promise<VendorPromoOverview | null> {
  const accessToken = requireAccessToken(session);
  const response = await fetch(
    `${API_BASE_URL}/vendor/analytics/promotions/overview?days=${days}`,
    { headers: buildHeaders(accessToken) },
  );

  if (response.status === 404 || response.status === 405) {
    return null;
  }

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<VendorPromoOverviewApi>(response);
  if (!payload) {
    return null;
  }

  return {
    days: payload.days,
    channels: payload.channels.map((channel) => ({
      entityType: channel.entity_type,
      trackedEntities: channel.tracked_entities,
      impressions: channel.impressions,
      clicks: channel.clicks,
      conversions: channel.conversions,
      clickThroughRate: channel.click_through_rate,
      conversionRate: channel.conversion_rate,
    })),
    totalDiscountGiven: payload.total_discount_given,
    totalRedemptions: payload.total_redemptions,
    topPerformers: payload.top_performers.map((performer) => ({
      entityId: performer.entity_id,
      entityLabel: performer.entity_label,
      impressions: performer.impressions,
      clicks: performer.clicks,
      conversions: performer.conversions,
      clickThroughRate: performer.click_through_rate,
      conversionRate: performer.conversion_rate,
      redemptionCount: performer.redemption_count,
      uniqueUserCount: performer.unique_user_count,
      totalDiscountAmount: performer.total_discount_amount,
    })),
  };
}


// --- Delivery pricing ------------------------------------------------------
//
// The shop sets its own delivery price because the shop pays the rider. Null
// on any field means "not set — use the ODOS default", which is how every
// store starts and how every store that never opens this screen stays.

