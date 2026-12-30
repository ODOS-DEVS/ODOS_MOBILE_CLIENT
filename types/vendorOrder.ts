export type VendorOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

/** The server's queues. "overdue" is a view across new and active, worked out on the phone. */
export type VendorOrderQueue = "new" | "active" | "done";
export type VendorOrderTab = "overdue" | VendorOrderQueue;

export type VendorOrderLine = {
  id: string;
  productId: string;
  title: string;
  quantity: number;
  unitPrice: number;
  imageUrl: string | null;
  color: string | null;
  size: string | null;
};

export type VendorOrderEvent = {
  id: string;
  status: string;
  actorRole: string | null;
  note: string | null;
  occurredAt: string;
};

export type VendorOrderDelivery = {
  id: string;
  /** The delivery's raw status; `deliveryStep` puts it into words. */
  status: string;
  fleet: "odos" | "vendor";
  riderName: string | null;
  /** Only while the rider has the order. */
  riderPhone: string | null;
  vehicleType: string | null;
  acceptedAt: string | null;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  /** What the shop reads out at handover. Only sent while the rider is coming to the shop. */
  pickupCode: string | null;
  pickupAttemptsLeft: number | null;
  /** Every rider was asked and none took it. */
  canAskAgain: boolean;
};

/** One shop's part of an order. */
export type VendorOrder = {
  id: string;
  orderNumber: string;
  packageNumber: number;
  /** How many shops are on this order. */
  packageCount: number;
  customerName: string | null;
  customerPhone: string | null;
  deliveryMethod: string | null;
  /** The day promised at checkout, "2026-12-31". Null on orders from before days were promised. */
  deliverOn: string | null;
  /** When the shop said it would be packed. */
  readyBy: string | null;
  /** One ODOS rider comes for this and the other shops' parts, so there is nothing to send. */
  odosCollects: boolean;
  /** The shop hands it over itself and ends the order with the customer's code. */
  needsCustomerCode: boolean;
  /** Who takes it in, when that isn't the person who ordered. */
  receiverName: string | null;
  addressStreet: string | null;
  addressCity: string | null;
  addressRegion: string | null;
  paymentLabel: string | null;
  productCount: number;
  totalAmount: number;
  deliveryFee: number;
  /** What the shop puts towards the trip when an ODOS rider makes it. */
  shopDeliveryShare: number;
  grossAmount: number | null;
  commissionAmount: number | null;
  netAmount: number | null;
  isSettled: boolean;
  status: VendorOrderStatus;
  deliveryStatus: string | null;
  deliveryProblem: string | null;
  deliveryInstructions: string | null;
  rescheduleRequestedAt: string | null;
  rescheduleNote: string | null;
  dispatchPhotoUrl: string | null;
  departureNotifiedAt: string | null;
  placedAt: string;
  paidAt: string | null;
  createdAt: string;
  cancellationStatus: "none" | "requested" | "completed" | "rejected";
  cancellationReasonCode: string | null;
  /** The shopper's own words, when they gave any. */
  cancellationReason: string | null;
  refundStatus: string | null;
  delivery: VendorOrderDelivery | null;
  items: VendorOrderLine[];
  timeline: VendorOrderEvent[];
};

export type VendorOrderSummary = {
  total: number;
  byStatus: Partial<Record<VendorOrderStatus, number>>;
  queues: Record<VendorOrderQueue, number>;
  overdue: number;
  overdueMinutes: number;
  cancellationRequests: number;
  openValue: number;
};

export type VendorCancelReason =
  | "out_of_stock"
  | "product_unavailable"
  | "listing_error"
  | "cannot_fulfil"
  | "other";

export type RiderOption = {
  courierId: string;
  name: string;
  vehicleType: string | null;
  minutesAway: number | null;
  rating: number | null;
  totalDeliveries: number;
  state: "online" | "busy" | "offline";
};

export type RiderOptions = { canChoose: boolean; own: RiderOption[]; odos: RiderOption[] };
