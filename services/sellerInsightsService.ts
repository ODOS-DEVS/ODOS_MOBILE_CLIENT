import { apiJson } from "@/services/apiClient";
import type { VendorAnalyticsPeriod } from "@/types/vendor";
import { resolveApiMediaUrl } from "@/utils/media";

type Token = string | null | undefined;

/* ---------- Totals ---------- */

export type SellerTotals = {
  storeName: string;
  totalProducts: number;
  activeProducts: number;
  pendingOrders: number;
  processingOrders: number;
  completedOrders: number;
  totalSales: number;
  lowStockCount: number;
  outOfStockCount: number;
  avgRating: number | null;
  reviewCount: number;
  customerCount: number;
  lifetimeEarnings: number;
  activeVoucherCount: number;
  isOnVacation: boolean;
};

export async function getSellerTotals(accessToken: Token): Promise<SellerTotals> {
  const read = await apiJson<Record<string, unknown>>("/vendor/dashboard", { accessToken });
  const number = (key: string) => (typeof read[key] === "number" ? (read[key] as number) : 0);
  return {
    storeName: typeof read.store_name === "string" ? read.store_name : "Your shop",
    totalProducts: number("total_products"),
    activeProducts: number("active_products"),
    pendingOrders: number("pending_orders"),
    processingOrders: number("processing_orders"),
    completedOrders: number("completed_orders"),
    totalSales: number("total_sales"),
    lowStockCount: number("low_stock_count"),
    outOfStockCount: number("out_of_stock_count"),
    avgRating: number("avg_rating") || null,
    reviewCount: number("review_count"),
    customerCount: number("customer_count"),
    lifetimeEarnings: number("lifetime_earnings"),
    activeVoucherCount: number("active_voucher_count"),
    isOnVacation: read.is_on_vacation === true,
  };
}

/* ---------- Sales over a period ---------- */

export type SalesPoint = { date: string; sales: number; orders: number };
export type TopProduct = { productId: string; name: string; imageUrl: string | null; unitsSold: number; revenue: number };

export type SellerSales = {
  todaySales: number;
  todayOrders: number;
  weekSales: number;
  weekOrders: number;
  periodSales: number;
  periodOrders: number;
  openReturns: number;
  points: SalesPoint[];
  topProducts: TopProduct[];
};

export async function getSellerSales(accessToken: Token, period: VendorAnalyticsPeriod): Promise<SellerSales> {
  const read = await apiJson<{
    today_sales?: number;
    today_orders?: number;
    week_sales?: number;
    week_orders?: number;
    period_sales?: number;
    period_orders?: number;
    open_returns?: number;
    daily_points?: SalesPoint[];
    top_products?: {
      product_id: string;
      product_title: string;
      product_image_url?: string | null;
      units_sold: number;
      gross_sales: number;
    }[];
  }>(`/vendor/analytics?period=${period}`, { accessToken });
  return {
    todaySales: read.today_sales ?? 0,
    todayOrders: read.today_orders ?? 0,
    weekSales: read.week_sales ?? 0,
    weekOrders: read.week_orders ?? 0,
    periodSales: read.period_sales ?? 0,
    periodOrders: read.period_orders ?? 0,
    openReturns: read.open_returns ?? 0,
    points: read.daily_points ?? [],
    topProducts: (read.top_products ?? []).map((product) => ({
      productId: product.product_id,
      name: product.product_title,
      imageUrl: resolveApiMediaUrl(product.product_image_url) ?? null,
      unitsSold: product.units_sold,
      revenue: product.gross_sales,
    })),
  };
}

/* ---------- Compared with the period before ---------- */

export type SellerInsights = {
  sales: number;
  orders: number;
  previousSales: number;
  previousOrders: number;
  unitsSold: number;
  averageOrder: number | null;
  previousAverageOrder: number | null;
  customers: number;
  returningCustomers: number;
  newCustomers: number;
  cancelledOrders: number;
  cancellationRate: number | null;
  byStatus: Record<string, number>;
  confirmMinutes: number | null;
  confirmSample: number;
  dispatchHours: number | null;
  dispatchSample: number;
  /** 0 is Monday. */
  weekdays: { weekday: number; sales: number; orders: number }[];
  cities: { city: string; sales: number; orders: number }[];
};

export async function getSellerInsights(accessToken: Token, period: VendorAnalyticsPeriod): Promise<SellerInsights> {
  const read = await apiJson<{
    period_sales: number;
    period_orders: number;
    previous_period_sales: number;
    previous_period_orders: number;
    units_sold: number;
    average_order_value?: number | null;
    previous_average_order_value?: number | null;
    customers: number;
    returning_customers: number;
    new_customers: number;
    cancelled_orders: number;
    cancellation_rate?: number | null;
    status_breakdown?: Record<string, number>;
    avg_confirm_minutes?: number | null;
    confirm_sample?: number;
    avg_dispatch_hours?: number | null;
    dispatch_sample?: number;
    weekday_points?: SellerInsights["weekdays"];
    top_cities?: SellerInsights["cities"];
  }>(`/vendor/analytics/insights?period=${period}`, { accessToken });
  return {
    sales: read.period_sales,
    orders: read.period_orders,
    previousSales: read.previous_period_sales,
    previousOrders: read.previous_period_orders,
    unitsSold: read.units_sold,
    averageOrder: read.average_order_value ?? null,
    previousAverageOrder: read.previous_average_order_value ?? null,
    customers: read.customers,
    returningCustomers: read.returning_customers,
    newCustomers: read.new_customers,
    cancelledOrders: read.cancelled_orders,
    cancellationRate: read.cancellation_rate ?? null,
    byStatus: read.status_breakdown ?? {},
    confirmMinutes: read.avg_confirm_minutes ?? null,
    confirmSample: read.confirm_sample ?? 0,
    dispatchHours: read.avg_dispatch_hours ?? null,
    dispatchSample: read.dispatch_sample ?? 0,
    weekdays: read.weekday_points ?? [],
    cities: read.top_cities ?? [],
  };
}

/* ---------- Service work ---------- */

export type ServiceWork = {
  awaitingAnswer: number;
  awaitingPayment: number;
  inProgress: number;
  completed: number;
  open: number;
  /** Confirmed work with a date still to come, soonest first. */
  diary: { id: string; title: string; customer: string | null; city: string | null; startsAt: string; amount: number }[];
  quotesToPrice: { id: string; title: string; brief: string }[];
  listings: { id: string; status: string; rating: number | null; reviewCount: number }[];
};

type BookingRead = {
  id: string;
  status: string;
  service_title?: string | null;
  booking_number?: string;
  customer_name?: string | null;
  location_city?: string | null;
  scheduled_start_at?: string | null;
  total_amount?: number;
};

export async function getServiceWork(accessToken: Token): Promise<ServiceWork> {
  const [bookings, quotes, listings] = await Promise.all([
    apiJson<BookingRead[]>("/vendor/services/bookings/all", { accessToken }),
    apiJson<{ id: string; reference: string; status: string; service_title?: string | null; customer_brief?: string }[]>("/vendor/services/quotations/all", { accessToken }),
    apiJson<{ id: string; status: string; rating?: number | null; review_count?: number }[]>("/vendor/services", { accessToken }),
  ]);
  const count = (status: string) => bookings.filter((booking) => booking.status === status).length;
  const awaitingAnswer = count("pending_provider");
  const awaitingPayment = count("pending_payment");
  const inProgress = count("in_progress");
  const now = Date.now();
  return {
    awaitingAnswer,
    awaitingPayment,
    inProgress,
    completed: count("completed"),
    open: awaitingAnswer + awaitingPayment + count("confirmed") + inProgress,
    diary: bookings
      .filter(
        (booking) =>
          (booking.status === "confirmed" || booking.status === "in_progress") &&
          booking.scheduled_start_at &&
          Date.parse(booking.scheduled_start_at) >= now,
      )
      .sort((a, b) => Date.parse(a.scheduled_start_at!) - Date.parse(b.scheduled_start_at!))
      .map((booking) => ({
        id: booking.id,
        title: booking.service_title ?? booking.booking_number ?? "Booking",
        customer: booking.customer_name ?? null,
        city: booking.location_city ?? null,
        startsAt: booking.scheduled_start_at!,
        amount: booking.total_amount ?? 0,
      })),
    quotesToPrice: quotes
      .filter((quote) => quote.status === "requested")
      .map((quote) => ({ id: quote.id, title: quote.service_title ?? quote.reference, brief: quote.customer_brief ?? "" })),
    listings: listings.map((listing) => ({
      id: listing.id,
      status: listing.status,
      rating: listing.rating ?? null,
      reviewCount: listing.review_count ?? 0,
    })),
  };
}

/** Whether any of the first few listings has a weekly schedule customers can book. */
export async function hasServiceSchedule(accessToken: Token, listingIds: string[]) {
  const schedules = await Promise.all(
    listingIds
      .slice(0, 5)
      .map((id) => apiJson<{ is_active?: boolean }[]>(`/vendor/services/${encodeURIComponent(id)}/availability`, { accessToken })),
  );
  return schedules.some((rules) => rules.some((rule) => rule.is_active !== false));
}
