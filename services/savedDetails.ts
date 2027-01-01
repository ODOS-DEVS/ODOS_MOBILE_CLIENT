import { apiJson } from "@/services/apiClient";

/** Saved addresses and ways to pay. */

export interface Address {
  id: string;
  label?: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  region: string;
  area?: string | null;
  houseNumber?: string | null;
  landmark?: string | null;
  deliveryInstructions?: string | null;
  gpsCode?: string | null;
  /** Only from a pin the person placed themselves. */
  latitude?: number | null;
  longitude?: number | null;
  formattedAddress?: string | null;
  placeId?: string | null;
  isDefault?: boolean;
}

export type PaymentType = "card" | "momo" | "wallet";
export type MomoNetwork = "MTN" | "Telecel" | "AT";

export interface PaymentMethod {
  id: string;
  type: PaymentType;
  label: string;
  isDefault?: boolean;
  cardName?: string;
  cardLast4?: string;
  expiry?: string;
  network?: MomoNetwork;
  phone?: string;
}

export type AddPaymentInput = {
  type: PaymentType;
  label?: string;
  isDefault?: boolean;
  cardName?: string;
  /** Last 4 digits only — the full card number never leaves the device. */
  cardLast4?: string;
  expiry?: string;
  network?: MomoNetwork;
  phone?: string;
};

type AddressApiItem = {
  id: string;
  label: string | null;
  full_name: string;
  phone: string;
  street: string;
  city: string;
  region: string;
  area?: string | null;
  house_number?: string | null;
  landmark?: string | null;
  delivery_instructions?: string | null;
  gps_code?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  formatted_address?: string | null;
  place_id?: string | null;
  is_default: boolean;
};

type PaymentMethodApiItem = {
  id: string;
  type: PaymentType;
  label: string;
  is_default: boolean;
  card_name: string | null;
  card_last4: string | null;
  expiry: string | null;
  network: string | null;
  phone: string | null;
};

const toAddress = (item: AddressApiItem): Address => ({
  id: item.id,
  label: item.label ?? undefined,
  fullName: item.full_name,
  phone: item.phone,
  street: item.street,
  city: item.city,
  region: item.region,
  area: item.area ?? null,
  houseNumber: item.house_number ?? null,
  landmark: item.landmark ?? null,
  deliveryInstructions: item.delivery_instructions ?? null,
  gpsCode: item.gps_code ?? null,
  latitude: item.latitude ?? null,
  longitude: item.longitude ?? null,
  formattedAddress: item.formatted_address ?? null,
  placeId: item.place_id ?? null,
  isDefault: item.is_default,
});

/** What is left out is left as it was. */
const fromAddress = (address: Partial<Address>) => ({
  label: address.label,
  full_name: address.fullName,
  phone: address.phone,
  street: address.street,
  city: address.city,
  region: address.region,
  area: address.area,
  house_number: address.houseNumber,
  landmark: address.landmark,
  delivery_instructions: address.deliveryInstructions,
  gps_code: address.gpsCode,
  latitude: address.latitude,
  longitude: address.longitude,
  formatted_address: address.formattedAddress,
  place_id: address.placeId,
  is_default: address.isDefault,
});

const toPaymentMethod = (item: PaymentMethodApiItem): PaymentMethod => ({
  id: item.id,
  type: item.type,
  label: item.label,
  isDefault: item.is_default,
  cardName: item.card_name ?? undefined,
  cardLast4: item.card_last4 ?? undefined,
  expiry: item.expiry ?? undefined,
  network: (item.network as MomoNetwork | null) ?? undefined,
  phone: item.phone ?? undefined,
});

const one = (list: string, id: string) => `/account/${list}/${encodeURIComponent(id)}`;

export const savedAddresses = {
  list: async (accessToken: string) =>
    (await apiJson<AddressApiItem[]>("/account/addresses", { accessToken })).map(toAddress),
  add: async (accessToken: string, address: Omit<Address, "id">) =>
    toAddress(
      await apiJson<AddressApiItem>("/account/addresses", { method: "POST", accessToken, json: fromAddress(address) }),
    ),
  change: async (accessToken: string, id: string, address: Partial<Address>) =>
    toAddress(
      await apiJson<AddressApiItem>(one("addresses", id), { method: "PATCH", accessToken, json: fromAddress(address) }),
    ),
  remove: (accessToken: string, id: string) => apiJson<void>(one("addresses", id), { method: "DELETE", accessToken }),
  makeDefault: async (accessToken: string, id: string) =>
    toAddress(await apiJson<AddressApiItem>(`${one("addresses", id)}/default`, { method: "POST", accessToken })),
};

export const savedPayments = {
  list: async (accessToken: string) =>
    (await apiJson<PaymentMethodApiItem[]>("/account/payment-methods", { accessToken })).map(toPaymentMethod),
  add: async (accessToken: string, payment: AddPaymentInput) =>
    toPaymentMethod(
      await apiJson<PaymentMethodApiItem>("/account/payment-methods", {
        method: "POST",
        accessToken,
        json: {
          type: payment.type,
          label: payment.label,
          is_default: payment.isDefault ?? false,
          card_name: payment.cardName,
          card_last4: payment.cardLast4,
          expiry: payment.expiry,
          network: payment.network,
          phone: payment.phone,
        },
      }),
    ),
  remove: (accessToken: string, id: string) =>
    apiJson<void>(one("payment-methods", id), { method: "DELETE", accessToken }),
  makeDefault: async (accessToken: string, id: string) =>
    toPaymentMethod(
      await apiJson<PaymentMethodApiItem>(`${one("payment-methods", id)}/default`, { method: "POST", accessToken }),
    ),
};
