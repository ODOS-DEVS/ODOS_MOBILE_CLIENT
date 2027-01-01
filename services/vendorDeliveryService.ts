import { apiFetch, apiJson } from "@/services/apiClient";
import type { VendorDeliveryMode } from "@/utils/vendorDelivery";

type Token = string | null | undefined;

export type DeliverySettings = {
  /** Null means the shop uses the ODOS price. */
  economyFee: number | null;
  expressFee: number | null;
  sameDayFee: number | null;
  /** Null means the ODOS threshold. Zero means delivery is always free. */
  freeDeliveryThreshold: number | null;
  expressEnabled: boolean;
  sameDayEnabled: boolean;
  defaultEconomyFee: number;
  defaultExpressFee: number;
  defaultSameDayFee: number;
  defaultFreeDeliveryThreshold: number;
  /** The ODOS price goes by distance; the flat defaults only reach older versions of the app. */
  byDistance: boolean;
  maxFee: number;
  maxFreeDeliveryThreshold: number;
  mode: VendorDeliveryMode;
  fallbackMinutes: number;
  /** ODOS riders cover the shop's area. */
  odosAvailable: boolean;
  activeRiders: number;
};

type SettingsRead = {
  economy_fee: number | null;
  express_fee: number | null;
  same_day_fee: number | null;
  free_delivery_threshold: number | null;
  express_enabled: boolean;
  same_day_enabled: boolean;
  default_economy_fee: number;
  default_express_fee: number;
  default_same_day_fee: number;
  default_free_delivery_threshold: number;
  distance_pricing?: boolean;
  max_fee: number;
  max_free_delivery_threshold: number;
  delivery_mode?: VendorDeliveryMode;
  hybrid_fallback_minutes?: number;
  odos_delivery_available?: boolean;
  active_rider_count?: number;
};

const toSettings = (read: SettingsRead): DeliverySettings => ({
  economyFee: read.economy_fee,
  expressFee: read.express_fee,
  sameDayFee: read.same_day_fee,
  freeDeliveryThreshold: read.free_delivery_threshold,
  expressEnabled: read.express_enabled,
  sameDayEnabled: read.same_day_enabled,
  defaultEconomyFee: read.default_economy_fee,
  defaultExpressFee: read.default_express_fee,
  defaultSameDayFee: read.default_same_day_fee,
  defaultFreeDeliveryThreshold: read.default_free_delivery_threshold,
  byDistance: Boolean(read.distance_pricing),
  maxFee: read.max_fee,
  maxFreeDeliveryThreshold: read.max_free_delivery_threshold,
  mode: read.delivery_mode ?? "own",
  fallbackMinutes: read.hybrid_fallback_minutes ?? 10,
  odosAvailable: Boolean(read.odos_delivery_available),
  activeRiders: read.active_rider_count ?? 0,
});

const SETTINGS = "/vendor/delivery-settings";

export async function getDeliverySettings(accessToken: Token) {
  return toSettings(await apiJson<SettingsRead>(SETTINGS, { accessToken }));
}

/** Saved apart from the prices, so a mode the server refuses never holds back a price change. */
export async function saveDeliveryMode(accessToken: Token, mode: VendorDeliveryMode, fallbackMinutes?: number) {
  return toSettings(
    await apiJson<SettingsRead>(SETTINGS, {
      accessToken,
      method: "PATCH",
      json: { delivery_mode: mode, ...(fallbackMinutes === undefined ? {} : { hybrid_fallback_minutes: fallbackMinutes }) },
    }),
  );
}

export type DeliveryPrices = Pick<
  DeliverySettings,
  "economyFee" | "expressFee" | "sameDayFee" | "freeDeliveryThreshold" | "expressEnabled" | "sameDayEnabled"
>;

export async function saveDeliveryPrices(accessToken: Token, prices: DeliveryPrices) {
  return toSettings(
    await apiJson<SettingsRead>(SETTINGS, {
      accessToken,
      method: "PATCH",
      json: {
        economy_fee: prices.economyFee,
        express_fee: prices.expressFee,
        same_day_fee: prices.sameDayFee,
        free_delivery_threshold: prices.freeDeliveryThreshold,
        express_enabled: prices.expressEnabled,
        same_day_enabled: prices.sameDayEnabled,
      },
    }),
  );
}

/* ---------- The shop's own riders ---------- */

export type ShopRider = {
  courierId: string;
  fullName: string;
  phoneNumber: string;
  vehicleType: string | null;
  plateNumber: string | null;
  active: boolean;
  online: boolean;
  totalDeliveries: number;
  rating: number | null;
};

export type RiderInvite = { id: string; fullName: string; phoneNumber: string; createdAt: string };
export type ShopRiders = { riders: ShopRider[]; invites: RiderInvite[] };

export async function getShopRiders(accessToken: Token): Promise<ShopRiders> {
  const read = await apiJson<{
    riders?: {
      courier_id: string;
      full_name: string;
      phone_number: string;
      vehicle_type?: string | null;
      plate_number?: string | null;
      status: string;
      is_online?: boolean;
      total_deliveries?: number;
      rating?: number | null;
    }[];
    invites?: { id: string; full_name: string; phone_number: string; created_at: string }[];
  }>("/vendor/riders", { accessToken });
  return {
    riders: (read.riders ?? []).map((rider) => ({
      courierId: rider.courier_id,
      fullName: rider.full_name,
      phoneNumber: rider.phone_number,
      vehicleType: rider.vehicle_type ?? null,
      plateNumber: rider.plate_number ?? null,
      active: rider.status === "active",
      online: Boolean(rider.is_online) && rider.status === "active",
      totalDeliveries: rider.total_deliveries ?? 0,
      rating: rider.rating ?? null,
    })),
    invites: (read.invites ?? []).map((invite) => ({
      id: invite.id,
      fullName: invite.full_name,
      phoneNumber: invite.phone_number,
      createdAt: invite.created_at,
    })),
  };
}

export async function inviteRider(accessToken: Token, fullName: string, phoneNumber: string) {
  await apiFetch("/vendor/riders/invites", {
    accessToken,
    method: "POST",
    json: { full_name: fullName, phone_number: phoneNumber },
  });
}

export async function revokeInvite(accessToken: Token, inviteId: string) {
  await apiFetch(`/vendor/riders/invites/${encodeURIComponent(inviteId)}`, { accessToken, method: "DELETE" });
}

export async function removeRider(accessToken: Token, courierId: string) {
  await apiFetch(`/vendor/riders/${encodeURIComponent(courierId)}/remove`, { accessToken, method: "POST" });
}
