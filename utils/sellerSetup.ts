import type { BusinessOffering, ManagedStoreProfile } from "@/types/store";

export type SetupFacts = {
  store: ManagedStoreProfile;
  offerings: BusinessOffering[];
  productCount: number;
  serviceCount: number;
  payoutSet: boolean;
  scheduleSet: boolean;
  fulfilled: number;
};

export type SetupStep = { id: string; title: string; detail: string; done: boolean; optional?: boolean; href: string };

/** Shorter than this reads as a placeholder. */
const DESCRIPTION_MIN = 30;

/**
 * What a new shop still has to do. Read from the shop's real records, so a step is
 * never ticked while shoppers can still see the gap.
 */
export function setupSteps({ store, offerings, productCount, serviceCount, payoutSet, scheduleSet, fulfilled }: SetupFacts): SetupStep[] {
  const products = offerings.includes("products");
  const services = offerings.includes("services");
  const hours = Object.values(store.businessHours ?? {}).some((day) => day && !day.closed && day.open && day.close);
  const steps: (SetupStep | false)[] = [
    {
      id: "branding",
      title: "Add your logo and banner",
      detail: "Shoppers recognise a store by its logo.",
      done: Boolean(store.logoImage && store.bannerImage),
      href: "/vendor/store",
    },
    {
      id: "description",
      title: "Describe your store",
      detail: "A few sentences on what you sell or do, and where.",
      done: (store.description ?? "").trim().length >= DESCRIPTION_MIN,
      href: "/vendor/store",
    },
    products && {
      id: "product",
      title: "List your first product",
      detail: "Clear photos, a price and stock. Your store is empty until one is live.",
      done: productCount > 0,
      href: "/vendor/products/new",
    },
    services && {
      id: "service",
      title: "List your first service",
      detail: "What you do, how you price it and where you work. ODOS reviews it before it goes live.",
      done: serviceCount > 0,
      href: "/vendor/services",
    },
    {
      id: "payout",
      title: "Set up your payout account",
      detail: "Mobile money or bank details, so your earnings have somewhere to go.",
      done: payoutSet,
      href: "/vendor/wallet",
    },
    products && {
      id: "hours",
      title: "Set your opening hours",
      detail: "Shoppers see when you are open.",
      done: hours,
      href: "/vendor/store",
    },
    services && {
      id: "schedule",
      title: "Set when you take bookings",
      detail: "Your weekly availability decides which times customers can book.",
      done: scheduleSet,
      href: "/vendor/services",
    },
    {
      id: "first",
      title: products ? "Fulfil your first order" : "Complete your first booking",
      detail: products ? "Confirm it, pack it and hand it over." : "Accept it, do the work and mark it done.",
      done: fulfilled > 0,
      optional: true,
      href: products ? "/vendor/orders" : "/vendor/bookings",
    },
  ];
  return steps.filter((step): step is SetupStep => Boolean(step));
}
