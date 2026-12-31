import type { OrderPackageDeliveryRead } from "@/utils/deliveryStatus";

/** Orders, payments and the wallet, as the API sends them. */

export type OrderItemPayload = {
  product_id: string;
  title: string;
  category?: string | null;
  image_url?: string | null;
  image_key?: string | null;
  quantity: number;
  unit_price: number;
  selected_color?: string | null;
  selected_size?: string | null;
};

export type OrderPayload = {
  source: "buy_now" | "cart";
  items: OrderItemPayload[];
  subtotal_amount: number;
  shipping_amount: number;
  delivery_method?: "economy" | "express" | "same_day" | "collect";
  /** Asks for the price by distance, which is what the quote was for. */
  delivery_pricing?: "distance";
  discount_amount: number;
  total_amount: number;
  voucher_code?: string | null;
  address_full_name: string;
  address_phone: string;
  address_street: string;
  address_city: string;
  address_region: string;
  address_landmark?: string | null;
  address_house_number?: string | null;
  address_area?: string | null;
  address_gps_code?: string | null;
  /** Both or neither, and in Ghana. */
  address_latitude?: number | null;
  address_longitude?: number | null;
  /** At most 280 letters. */
  delivery_instructions?: string | null;
  payment_type: string;
  payment_label: string;
  payment_network?: string | null;
  payment_phone?: string | null;
  payment_last4?: string | null;
};

export type CheckoutSessionPayload = OrderPayload & {
  callback_url?: string | null;
  cancel_url?: string | null;
};

export type WalletCheckoutPayload = OrderPayload;

export type OrderItem = {
  id: string;
  product_id: string;
  title: string;
  category: string | null;
  image_url: string | null;
  image_key: string | null;
  quantity: number;
  unit_price: number;
  line_total: number;
  is_returnable: boolean;
  selected_color: string | null;
  selected_size: string | null;
  /** False when the product can no longer be bought. Null or missing: the response didn't say. */
  product_available?: boolean | null;
  created_at: string;
};

export type ReturnRequest = {
  id: string;
  order_id: string;
  order_item_id: string;
  user_id: string;
  request_type: "refund" | "exchange" | "return" | string;
  status:
    | "requested"
    | "under_review"
    | "approved"
    | "rejected"
    | "refunded"
    | "exchanged"
    | string;
  quantity: number;
  reason: string;
  details: string | null;
  evidence_image_urls: string[] | null;
  admin_note: string | null;
  refund_amount: number | null;
  reviewed_by_user_id: string | null;
  reviewed_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ReturnRequestPayload = {
  order_item_id: string;
  request_type: "refund" | "exchange" | "return";
  quantity: number;
  reason: string;
  details?: string | null;
  evidence_images?: string[] | null;
};

export type OrderTimelineStage =
  | "pending_payment"
  | "pending"
  | "confirmed"
  | "processing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | string;

export type OrderStatusEvent = {
  id: string;
  status: OrderTimelineStage;
  actor_role: "customer" | "vendor" | "admin" | "system" | string;
  note: string | null;
  /** `package_id` says whose package it is about, when it is about one. */
  event_metadata?: { package_id?: string | null } | null;
  occurred_at: string;
};

/**
 * One shop's bag within an order.
 *
 * A cart that spans three shops is fulfilled by three different people with
 * three different riders, so each carries its own stage, its own delivery fee
 * and its own confirmation. The order above it is the commercial fact — one
 * number, one receipt, one payment — and its status fields are a summary of
 * these.
 */
export type OrderPackage = {
  id: string;
  order_id: string;
  vendor_user_id: string | null;
  store_id: string | null;
  store_name: string | null;
  package_number: number;
  vendor_status:
    | "pending"
    | "confirmed"
    | "processing"
    | "ready"
    | "out_for_delivery"
    | "delivered"
    | "cancelled"
    | string;
  delivery_status:
    | "not_dispatched"
    | "out_for_delivery"
    | "rescheduled"
    | "customer_problem"
    | "delivered"
    | "failed"
    | string;
  items_subtotal: number;
  discount_share: number;
  delivery_fee: number;
  /** Free because this basket cleared the shop's threshold, not because the
   *  shop never charges — the two read differently on a receipt. */
  delivery_fee_waived: boolean;
  settlement_status: string;
  dispatched_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  confirmation_method: "customer" | "auto_release" | "admin_override" | null;
  auto_release_at: string | null;
  delivery_problem_reason: string | null;
  delivery_problem_reported_at: string | null;
  reschedule_requested_at: string | null;
  reschedule_note: string | null;
  dispatch_photo_url: string | null;
  departure_notified_at: string | null;
  tracking_eta: string | null;
  created_at: string;
  updated_at: string;
  /** Which of the order's items are in this bag. */
  item_ids: string[];
  /** Packages with the same number come in one visit, on one code. */
  trip_group?: number | null;
  /** When the shop expects to have it packed. */
  ready_by?: string | null;
  /**
   * What the shopper says to the shop's own person, at the door or the counter. Like `delivery`,
   * only `GET /orders/{id}` sends it.
   */
  handover_code?: string | null;
  /** Five wrong tries. The shopper can ask for a new one. */
  handover_code_locked?: boolean;
  /**
   * The ODOS rider carrying it. Only `GET /orders/{id}` fills this in: null in any other answer
   * means "not said", not "no rider" (see `withDeliveries`).
   */
  delivery?: OrderPackageDeliveryRead | null;
};

/** One attempt to return money, with the arithmetic that produced it. */
export type OrderRefund = {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status:
    | "pending"
    | "approved"
    | "processing"
    | "successful"
    | "failed"
    | string;
  items_amount: number;
  delivery_amount: number;
  discount_withheld: number;
  gateway_fee_withheld: number;
  reason_code: string | null;
  reason_note: string | null;
  /** Present only once the money has actually moved. */
  provider_reference: string | null;
  failure_reason: string | null;
  confirmed_at: string | null;
  created_at: string;
};

export type Order = {
  id: string;
  order_number: string;
  source: "buy_now" | "cart";
  status: "pending_payment" | "processing" | "delivered" | "cancelled" | string;
  vendor_status:
    | "pending"
    | "confirmed"
    | "processing"
    | "ready"
    | "out_for_delivery"
    | "delivered"
    | "cancelled"
    | string;
  payment_status:
    | "pending"
    | "paid"
    | "failed"
    | "cancelled"
    | "refunded"
    | "partially_refunded"
    | string;
  payment_provider: string;
  payment_reference: string | null;
  subtotal_amount: number;
  shipping_amount: number;
  delivery_method?: string | null;
  discount_amount: number;
  total_amount: number;
  progress: number | null;
  tracking_eta: string | null;
  cancellation_reason: string | null;
  delivery_instructions: string | null;
  /** The day promised at checkout, as a plain date. Null on orders with flat fees. */
  deliver_on?: string | null;
  /** Someone else who will take it at the door. */
  receiver_name?: string | null;
  has_map_pin?: boolean;
  delivery_rating: number | null;
  delivery_rated_at: string | null;
  delivery_status:
    | "not_dispatched"
    | "out_for_delivery"
    | "rescheduled"
    | "customer_problem"
    | "delivered"
    | "failed"
    | string;
  dispatched_at: string | null;
  confirmation_method: "customer" | "auto_release" | "admin_override" | null;
  delivery_problem_reason: string | null;
  delivery_problem_reported_at: string | null;
  auto_release_at: string | null;
  settlement_status: "not_eligible" | "eligible" | "settled" | "held" | string;
  reschedule_requested_at: string | null;
  reschedule_note: string | null;
  dispatch_photo_url: string | null;
  departure_notified_at: string | null;
  address_full_name: string;
  address_phone: string;
  address_street: string;
  address_city: string;
  address_region: string;
  /** Landmark, street, area and GhanaPost code in one line. An older server sends only the street. */
  address_line?: string | null;
  payment_type: string;
  payment_label: string;
  payment_network: string | null;
  payment_phone: string | null;
  payment_last4: string | null;
  voucher_code: string | null;
  voucher_title: string | null;
  placed_at: string;
  paid_at: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  refunded_at: string | null;
  created_at: string;
  updated_at: string;
  /**
   * Cancellation and refund as their own dimensions, because they are separate
   * facts: an order can be cancelled, paid for, and still awaiting its money
   * back. Defaulted by the API, so these are optional for older payloads.
   */
  cancellation_status?: "none" | "requested" | "completed" | "rejected" | string;
  cancellation_requested_at?: string | null;
  cancellation_requested_role?: string | null;
  cancellation_reason_code?: string | null;
  cancellation_decided_at?: string | null;
  cancellation_decision_note?: string | null;
  refund_status?:
    | "not_applicable"
    | "pending"
    | "approved"
    | "processing"
    | "successful"
    | "failed"
    | "partially_refunded"
    | string;
  refunds?: OrderRefund[];
  items: OrderItem[];
  return_requests: ReturnRequest[];
  timeline: OrderStatusEvent[];
  /**
   * One per shop. Single-shop orders — most of them — carry exactly one, and
   * the UI collapses to the familiar single-status view.
   */
  packages: OrderPackage[];
};

export type CheckoutSession = {
  order_id: string;
  order_number: string;
  reference: string;
  authorization_url: string;
  // null on KutanaPay, which has no access_code -- its checkout token travels
  // in authorization_url. Nothing in the app reads this; it is kept because
  // the API still returns it for older Paystack sessions.
  access_code: string | null;
  amount: number;
  currency: string;
  payment_status: string;
};

export type PaymentVerification = {
  order: Order;
  reference: string;
  payment_status: string;
  provider_status: string;
  paid_at: string | null;
  verified_at: string | null;
  message: string;
};

export type WalletTransaction = {
  id: string;
  kind: string;
  title: string;
  amount: number;
  balance_after: number;
  order_id: string | null;
  topup_id: string | null;
  created_at: string;
};

export type CustomerWallet = {
  id: string;
  user_id: string;
  currency: string;
  available_balance: number;
  lifetime_topups: number;
  lifetime_spend: number;
  lifetime_refunds: number;
  recent_transactions: WalletTransaction[];
};

export type WalletTopUpSession = {
  reference: string;
  authorization_url: string;
  // null on KutanaPay -- see CheckoutSession.access_code.
  access_code: string | null;
  amount: number;
  currency: string;
  status: string;
};

export type WalletTopupVerification = {
  reference: string;
  status: "paid" | "pending" | "cancelled" | "failed" | string;
  message: string;
  amount: number;
  currency: string;
  payment_label: string | null;
  payment_type: string | null;
  wallet: CustomerWallet;
};

export type WalletCheckoutResult = {
  order: Order;
  wallet_balance_after: number;
  message: string;
};
