import type { Order } from "@/types/order";

/** `economy` is Day delivery, `same_day` is Fast delivery, `collect` is fetching it from the shop. */
export type DeliveryMethodId = "economy" | "express" | "same_day" | "collect";

/** The exact spot an order goes to. */
export type DeliveryPin = { latitude: number; longitude: number };

export type DeliveryOption = {
  id: DeliveryMethodId;
  title: string;
  subtitle: string;
  eta: string;
  amount: number;
  badge?: string;
  available: boolean;
  unavailableReason?: string;
};

/**
 * One shop's part of the delivery price. Three shops are three journeys, so the
 * shopper is shown what each one costs.
 */
export type DeliveryPackageQuote = {
  storeId?: string;
  storeName?: string;
  itemsSubtotal: number;
  deliveryFee: number;
  /** Free because this basket passed the shop's threshold, not because the shop never charges. */
  feeWaived: boolean;
  freeThreshold: number;
  /** How much more with this shop would make its delivery free. */
  amountToFreeDelivery?: number;
  /** Packages with the same number arrive together. None: the shop sends it on its own. */
  trip?: number;
};

/** The chosen speed if it can be used, else the first that can. Fetching it is only ever the shopper's own choice. */
export function resolveActiveDeliveryMethod(options: DeliveryOption[], chosen: DeliveryMethodId): DeliveryMethodId {
  if (options.find((option) => option.id === chosen)?.available) return chosen;
  return options.find((option) => option.available && option.id !== "collect")?.id ?? "economy";
}

/** The API refuses a pin outside these edges too. */
export const isInGhana = ({ latitude, longitude }: DeliveryPin) =>
  latitude >= 4.6 && latitude <= 11.3 && longitude >= -3.4 && longitude <= 1.4;

/** Both numbers or nothing: half a pin is no pin. */
export const pinOf = (place?: { latitude?: number | null; longitude?: number | null } | null): DeliveryPin | null =>
  place?.latitude != null && place.longitude != null ? { latitude: place.latitude, longitude: place.longitude } : null;

/** What to spend at a shop before delivery is free, from its "Free over GH₵600". */
export function freeDeliveryFrom(badge?: string): number | null {
  const amount = badge?.match(/^Free over GH₵([\d,.]+)$/)?.[1];
  return amount ? Number(amount.replace(/,/g, "")) : null;
}

export type Visit = { names: string[]; fee: number };

/** The packages as knocks on the door: shops near each other come together. */
export function visitsOf(packages: DeliveryPackageQuote[]): Visit[] {
  const visits = new Map<string, Visit>();
  packages.forEach((pkg, index) => {
    const key = pkg.trip != null ? `trip-${pkg.trip}` : `alone-${index}`;
    const visit = visits.get(key) ?? { names: [], fee: 0 };
    visit.names.push(pkg.storeName ?? `Shop ${index + 1}`);
    visit.fee += pkg.deliveryFee;
    visits.set(key, visit);
  });
  return [...visits.values()];
}

/** "Ama's Fabrics, King and Mona" */
export const joinNames = (names: string[]) =>
  names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/** The sentence after paying: who does what now, and in how many visits it comes. */
export function whatHappensNext(order: Pick<Order, "delivery_method" | "packages">): string {
  if (order.delivery_method === "collect") return "We'll tell you as soon as it's packed and ready to collect.";
  const packages = order.packages ?? [];
  if (packages.length < 2) return "The shop packs it, and we tell you the moment it moves.";
  const visits = new Set(packages.map((pkg, index) => (pkg.trip_group == null ? `alone-${index}` : pkg.trip_group))).size;
  return visits === 1 ? "Each shop packs its part, and everything comes together in one visit." : `Each shop packs its part. Your order comes in ${visits} visits, and you can follow each one.`;
}
