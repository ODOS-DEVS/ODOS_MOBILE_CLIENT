import {
  normalizeRoles,
  normalizeVendorStatus,
  type AppRole,
  type VendorStatus,
} from "@/types/vendor";

export type AuthUser = {
  id: string;
  full_name: string;
  email: string;
  phone_number: string | null;
  phone_verified: boolean;
  avatar_url: string | null;
  date_of_birth: string | null;
  gender: string | null;
  city: string | null;
  region: string | null;
  allow_notifications: boolean;
  discount_notifications: boolean;
  store_notifications: boolean;
  vendor_order_notifications: boolean;
  vendor_notify_orders: boolean;
  vendor_notify_inventory: boolean;
  vendor_notify_reviews: boolean;
  vendor_notify_payouts: boolean;
  system_notifications: boolean;
  location_notifications: boolean;
  location_updates: boolean;
  personalization_enabled: boolean;
  analytics_enabled: boolean;
  role: string;
  roles: AppRole[];
  vendorStatus: VendorStatus;
  vendorId: string | null;
  vendorRejectionReason: string | null;
  is_active: boolean;
  is_verified: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type SignupPayload = {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
};

/** Only the fields given are changed. `null`, or an empty text, clears one. */
export type ProfileUpdatePayload = {
  fullName?: string;
  phoneNumber?: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  city?: string | null;
  region?: string | null;
  allowNotifications?: boolean;
  discountNotifications?: boolean;
  storeNotifications?: boolean;
  vendorOrderNotifications?: boolean;
  vendorNotifyOrders?: boolean;
  vendorNotifyInventory?: boolean;
  vendorNotifyReviews?: boolean;
  vendorNotifyPayouts?: boolean;
  systemNotifications?: boolean;
  locationNotifications?: boolean;
  locationUpdates?: boolean;
  personalizationEnabled?: boolean;
  analyticsEnabled?: boolean;
};

export type AuthFieldErrors = {
  fullName?: string;
  email?: string;
  password?: string;
  phoneNumber?: string;
  dateOfBirth?: string;
  gender?: string;
  city?: string;
  region?: string;
  general?: string;
};

export type AuthResult = {
  success: boolean;
  /** The API's reason, such as `email_unverified`: the password was right, the email needs its code. */
  code?: string;
  fieldErrors?: AuthFieldErrors;
  message?: string;
  requiresVerification?: boolean;
  user?: AuthUser | null;
  resetToken?: string;
};

export function normalizeAuthUser(payload: Record<string, unknown>) {
  const roles = normalizeRoles(payload.roles, payload.role);

  return {
    id: String(payload.id ?? ""),
    full_name: String(payload.full_name ?? ""),
    email: String(payload.email ?? ""),
    phone_number:
      typeof payload.phone_number === "string" ? payload.phone_number : null,
    phone_verified: Boolean(
      payload.phone_verified ?? payload.phoneVerified ?? false,
    ),
    avatar_url:
      typeof payload.avatar_url === "string" ? payload.avatar_url : null,
    date_of_birth:
      typeof payload.date_of_birth === "string" ? payload.date_of_birth : null,
    gender: typeof payload.gender === "string" ? payload.gender : null,
    city: typeof payload.city === "string" ? payload.city : null,
    region: typeof payload.region === "string" ? payload.region : null,
    allow_notifications: Boolean(payload.allow_notifications),
    discount_notifications: Boolean(payload.discount_notifications),
    store_notifications: Boolean(payload.store_notifications),
    vendor_order_notifications: Boolean(
      payload.vendor_order_notifications ?? payload.vendorOrderNotifications ?? true,
    ),
    vendor_notify_orders: Boolean(
      payload.vendor_notify_orders ??
        payload.vendorNotifyOrders ??
        payload.vendor_order_notifications ??
        payload.vendorOrderNotifications ??
        true,
    ),
    vendor_notify_inventory: Boolean(
      payload.vendor_notify_inventory ?? payload.vendorNotifyInventory ?? true,
    ),
    vendor_notify_reviews: Boolean(
      payload.vendor_notify_reviews ?? payload.vendorNotifyReviews ?? true,
    ),
    vendor_notify_payouts: Boolean(
      payload.vendor_notify_payouts ?? payload.vendorNotifyPayouts ?? true,
    ),
    system_notifications: Boolean(payload.system_notifications),
    location_notifications: Boolean(payload.location_notifications),
    location_updates: Boolean(payload.location_updates),
    personalization_enabled: Boolean(
      payload.personalization_enabled ?? payload.personalizationEnabled ?? true,
    ),
    analytics_enabled: Boolean(
      payload.analytics_enabled ?? payload.analyticsEnabled ?? true,
    ),
    role:
      typeof payload.role === "string"
        ? payload.role
        : roles.includes("vendor")
          ? "vendor"
          : roles[0] ?? "customer",
    roles,
    vendorStatus: normalizeVendorStatus(
      payload.vendorStatus ?? payload.vendor_status,
      roles,
    ),
    vendorId:
      typeof payload.vendorId === "string"
        ? payload.vendorId
        : typeof payload.vendor_id === "string"
          ? payload.vendor_id
          : null,
    vendorRejectionReason:
      typeof payload.vendorRejectionReason === "string"
        ? payload.vendorRejectionReason
        : typeof payload.vendor_rejection_reason === "string"
          ? payload.vendor_rejection_reason
          : null,
    is_active: Boolean(payload.is_active),
    is_verified: Boolean(payload.is_verified),
    last_login_at:
      typeof payload.last_login_at === "string" ? payload.last_login_at : null,
    created_at: String(payload.created_at ?? ""),
    updated_at: String(payload.updated_at ?? ""),
  } satisfies AuthUser;
}
