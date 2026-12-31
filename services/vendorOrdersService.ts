import { apiFetch, apiJson } from "@/services/apiClient";
import type {
  RiderOption,
  RiderOptions,
  VendorCancelReason,
  VendorOrder,
  VendorOrderDelivery,
  VendorOrderQueue,
  VendorOrderStatus,
  VendorOrderSummary,
} from "@/types/vendorOrder";
import { attemptsLeftFor } from "@/utils/deliveryStatus";
import { appendImageToFormData } from "@/utils/media";

type Token = string | null | undefined;

type AttemptsRead = number | { pickup?: number | null; dropoff?: number | null } | null;

type DeliveryRead = {
  id: string;
  status: string;
  fleet?: string;
  rider_name?: string | null;
  rider_phone?: string | null;
  vehicle_type?: string | null;
  accepted_at?: string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  pickup_code?: string | null;
  code_attempts_left?: AttemptsRead;
  can_ask_again?: boolean;
};

type VendorOrderRead = {
  id: string;
  order_number: string;
  package_number?: number;
  package_count?: number;
  customer_name?: string | null;
  customer_phone?: string | null;
  delivery_method?: string | null;
  deliver_on?: string | null;
  ready_by?: string | null;
  odos_collects?: boolean;
  needs_customer_code?: boolean;
  receiver_name?: string | null;
  address_street?: string | null;
  /** Landmark, street, area and GhanaPost code in one line. */
  address_line?: string | null;
  address_city?: string | null;
  address_region?: string | null;
  payment_label?: string | null;
  product_count?: number;
  total_amount?: number;
  delivery_fee?: number;
  shop_delivery_share?: number;
  gross_amount?: number | null;
  commission_amount?: number | null;
  net_amount?: number | null;
  is_settled?: boolean;
  status: string;
  delivery_status?: string | null;
  delivery_problem_reason?: string | null;
  delivery_instructions?: string | null;
  reschedule_requested_at?: string | null;
  reschedule_note?: string | null;
  dispatch_photo_url?: string | null;
  departure_notified_at?: string | null;
  placed_at?: string | null;
  paid_at?: string | null;
  created_at: string;
  cancellation_status?: string | null;
  cancellation_reason_code?: string | null;
  cancellation_reason?: string | null;
  refund_status?: string | null;
  delivery?: DeliveryRead | null;
  items?: {
    id: string;
    product_id: string;
    title: string;
    quantity: number;
    unit_price: number;
    image_url?: string | null;
    selected_color?: string | null;
    selected_size?: string | null;
  }[];
  timeline?: {
    id: string;
    status: string;
    actor_role?: string | null;
    note?: string | null;
    occurred_at: string;
  }[];
};

const text = (value: string | null | undefined) => value?.trim() || null;
const amount = (value: number | null | undefined) => (typeof value === "number" && Number.isFinite(value) ? value : null);

function toDelivery(read: DeliveryRead | null | undefined): VendorOrderDelivery | null {
  if (!read?.status) return null;
  return {
    id: read.id,
    status: read.status,
    fleet: read.fleet === "vendor" ? "vendor" : "odos",
    riderName: text(read.rider_name),
    riderPhone: text(read.rider_phone),
    vehicleType: text(read.vehicle_type),
    acceptedAt: read.accepted_at ?? null,
    pickedUpAt: read.picked_up_at ?? null,
    deliveredAt: read.delivered_at ?? null,
    pickupCode: text(read.pickup_code),
    pickupAttemptsLeft: attemptsLeftFor(read.code_attempts_left, "pickup"),
    canAskAgain: Boolean(read.can_ask_again),
  };
}

export function toVendorOrder(read: VendorOrderRead): VendorOrder {
  const status = read.status === "canceled" || read.status === "refunded" ? "cancelled" : read.status;
  const cancellation = read.cancellation_status;
  return {
    id: read.id,
    orderNumber: read.order_number,
    packageNumber: read.package_number ?? 1,
    packageCount: read.package_count ?? 1,
    customerName: text(read.customer_name),
    customerPhone: text(read.customer_phone),
    deliveryMethod: text(read.delivery_method),
    deliverOn: text(read.deliver_on),
    readyBy: read.ready_by ?? null,
    odosCollects: Boolean(read.odos_collects),
    needsCustomerCode: Boolean(read.needs_customer_code),
    receiverName: text(read.receiver_name),
    addressStreet: text(read.address_line) ?? text(read.address_street),
    addressCity: text(read.address_city),
    addressRegion: text(read.address_region),
    paymentLabel: text(read.payment_label),
    productCount: read.product_count ?? 0,
    totalAmount: read.total_amount ?? 0,
    deliveryFee: read.delivery_fee ?? 0,
    shopDeliveryShare: read.shop_delivery_share ?? 0,
    grossAmount: amount(read.gross_amount),
    commissionAmount: amount(read.commission_amount),
    netAmount: amount(read.net_amount),
    isSettled: Boolean(read.is_settled),
    status: status as VendorOrderStatus,
    deliveryStatus: text(read.delivery_status),
    deliveryProblem: text(read.delivery_problem_reason),
    deliveryInstructions: text(read.delivery_instructions),
    rescheduleRequestedAt: read.reschedule_requested_at ?? null,
    rescheduleNote: text(read.reschedule_note),
    dispatchPhotoUrl: text(read.dispatch_photo_url),
    departureNotifiedAt: read.departure_notified_at ?? null,
    placedAt: read.placed_at ?? read.created_at,
    paidAt: read.paid_at ?? null,
    createdAt: read.created_at,
    cancellationStatus:
      cancellation === "requested" || cancellation === "completed" || cancellation === "rejected" ? cancellation : "none",
    cancellationReasonCode: text(read.cancellation_reason_code),
    cancellationReason: text(read.cancellation_reason),
    refundStatus: text(read.refund_status),
    delivery: toDelivery(read.delivery),
    items: (read.items ?? []).map((item) => ({
      id: item.id,
      productId: item.product_id,
      title: item.title,
      quantity: item.quantity,
      unitPrice: item.unit_price,
      imageUrl: text(item.image_url),
      color: text(item.selected_color),
      size: text(item.selected_size),
    })),
    timeline: (read.timeline ?? []).map((event) => ({
      id: event.id,
      status: event.status,
      actorRole: text(event.actor_role),
      note: text(event.note),
      occurredAt: event.occurred_at,
    })),
  };
}

/** A live update carries the whole order. Null when it is something else. */
export function vendorOrderFromEvent(payload: unknown): VendorOrder | null {
  const read = payload as Partial<VendorOrderRead> | null;
  if (!read || typeof read !== "object" || !read.id || !read.order_number || !read.status || !read.created_at) return null;
  return toVendorOrder(read as VendorOrderRead);
}

export const VENDOR_ORDERS_PAGE = 25;

export async function listVendorOrders(
  accessToken: Token,
  { queue, q, offset = 0, limit = VENDOR_ORDERS_PAGE }: { queue: VendorOrderQueue; q?: string; offset?: number; limit?: number },
): Promise<VendorOrder[]> {
  const params = new URLSearchParams({ queue, limit: String(limit), offset: String(offset) });
  if (q?.trim()) params.set("q", q.trim());
  const rows = await apiJson<VendorOrderRead[]>(`/vendor/orders?${params}`, { accessToken });
  return rows.map(toVendorOrder);
}

export async function getVendorOrderSummary(accessToken: Token): Promise<VendorOrderSummary> {
  const read = await apiJson<{
    total?: number;
    by_status?: VendorOrderSummary["byStatus"];
    queues?: Partial<Record<VendorOrderQueue, number>>;
    overdue?: number;
    overdue_minutes?: number;
    cancellation_requests?: number;
    open_value?: number;
  }>("/vendor/orders/summary", { accessToken });
  return {
    total: read.total ?? 0,
    byStatus: read.by_status ?? {},
    queues: { new: read.queues?.new ?? 0, active: read.queues?.active ?? 0, done: read.queues?.done ?? 0 },
    overdue: read.overdue ?? 0,
    overdueMinutes: read.overdue_minutes ?? 45,
    cancellationRequests: read.cancellation_requests ?? 0,
    openValue: read.open_value ?? 0,
  };
}

const path = (orderId: string, rest = "") => `/vendor/orders/${encodeURIComponent(orderId)}${rest}`;

export async function getVendorOrder(accessToken: Token, orderId: string) {
  return toVendorOrder(await apiJson<VendorOrderRead>(path(orderId), { accessToken }));
}

async function change(accessToken: Token, orderId: string, rest: string, json?: unknown, method = "POST") {
  return toVendorOrder(await apiJson<VendorOrderRead>(path(orderId, rest), { accessToken, method, json }));
}

/** `readyInMinutes` tells riders and the customer when to expect it packed. */
export const setVendorOrderStatus = (accessToken: Token, orderId: string, status: VendorOrderStatus, readyInMinutes?: number) =>
  change(accessToken, orderId, "/status", { status, ready_in_minutes: readyInMinutes }, "PATCH");

/** The customer's code ends an order the shop hands over itself. */
export const handOverVendorOrder = (accessToken: Token, orderId: string, code: string) =>
  change(accessToken, orderId, "/handover", { code });

export async function acknowledgeVendorOrderOnServer(accessToken: Token, orderId: string) {
  await apiFetch(path(orderId, "/acknowledge"), { accessToken, method: "POST" });
}

/** Opens the refund too, which a plain status change does not explain to the shopper. */
export async function cancelVendorOrder(accessToken: Token, orderId: string, reason: VendorCancelReason, note: string) {
  await apiFetch(path(orderId, "/cancel"), {
    accessToken,
    method: "POST",
    json: { reason_code: reason, note: note.trim() || null },
  });
}

/** Orders a recent notice says a shopper asked to cancel. Some may be answered already. */
export async function listCancellationNotices(accessToken: Token): Promise<string[]> {
  const read = await apiJson<{ items?: { kind?: string; route_target_id?: string | null }[] }>("/notifications?limit=50", { accessToken });
  const ids = (read.items ?? []).filter((notice) => notice.kind === "order_cancellation_requested").map((notice) => notice.route_target_id);
  return [...new Set(ids.filter((id): id is string => Boolean(id)))];
}

export async function decideCancellation(accessToken: Token, orderId: string, approve: boolean, note: string) {
  await apiFetch(`/orders/${encodeURIComponent(orderId)}/cancellation-decision`, {
    accessToken,
    method: "POST",
    json: { approve, note: note.trim() || null },
  });
}

export async function uploadDispatchPhoto(accessToken: Token, orderId: string, uri: string) {
  const body = new FormData();
  await appendImageToFormData(body, "photo", uri, "dispatch-photo");
  return toVendorOrder(
    await apiJson<VendorOrderRead>(path(orderId, "/dispatch-photo"), { accessToken, method: "POST", body }),
  );
}

export async function notifyDeparture(accessToken: Token, orderId: string) {
  await apiFetch(path(orderId, "/notify-departure"), { accessToken, method: "POST" });
}

export async function confirmPackageReturn(accessToken: Token, orderId: string) {
  await apiFetch(path(orderId, "/confirm-return"), { accessToken, method: "POST" });
}

/* ---------- Riders for one order ---------- */

type RiderOptionRead = {
  courier_id: string;
  name: string;
  vehicle_type?: string | null;
  minutes_away?: number | null;
  rating?: number | null;
  total_deliveries?: number;
  state: RiderOption["state"];
};

const toRiderOption = (read: RiderOptionRead): RiderOption => ({
  courierId: read.courier_id,
  name: read.name,
  vehicleType: text(read.vehicle_type),
  minutesAway: amount(read.minutes_away),
  rating: amount(read.rating),
  totalDeliveries: read.total_deliveries ?? 0,
  state: read.state,
});

export async function getRiderOptions(accessToken: Token, orderId: string): Promise<RiderOptions> {
  const read = await apiJson<{ can_choose?: boolean; own?: RiderOptionRead[]; odos?: RiderOptionRead[] }>(
    path(orderId, "/riders"),
    { accessToken },
  );
  return {
    canChoose: Boolean(read.can_choose),
    own: (read.own ?? []).map(toRiderOption),
    odos: (read.odos ?? []).map(toRiderOption),
  };
}

/** "assigned" for the shop's own rider, "asked" for an ODOS one, who may still say no. */
export async function chooseRider(accessToken: Token, orderId: string, courierId: string) {
  const read = await apiJson<{ result?: string }>(path(orderId, "/rider"), {
    accessToken,
    method: "POST",
    json: { courier_id: courierId },
  });
  return read.result === "assigned" ? "assigned" : "asked";
}

export async function requestOdosRider(accessToken: Token, orderId: string) {
  await apiFetch(path(orderId, "/request-courier"), { accessToken, method: "POST" });
}

export async function changeRider(accessToken: Token, orderId: string, reason: string) {
  await apiFetch(path(orderId, "/change-rider"), { accessToken, method: "POST", json: { reason } });
}

/** Whether ODOS riders are switched on at all. */
export async function getOdosRidersEnabled(accessToken: Token) {
  const read = await apiJson<{ courier_dispatch_enabled?: boolean }>("/delivery/features", { accessToken });
  return Boolean(read.courier_dispatch_enabled);
}
