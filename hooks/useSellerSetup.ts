import { useSellerQuery } from "@/hooks/useSellerQuery";
import { getSellerTotals, getServiceWork, hasServiceSchedule } from "@/services/sellerInsightsService";
import { getEarnings } from "@/services/vendorMoneyService";
import { useStoreStore } from "@/stores/storeStore";
import { setupSteps } from "@/utils/sellerSetup";
import * as SecureStore from "expo-secure-store";
import { useCallback, useEffect, useState } from "react";

/**
 * The setup list for a shop that isn't finished yet, or null. Nothing shows until every
 * fact is in: a request that failed means "unknown", which is no reason to nag.
 */
export function useSellerSetup() {
  const store = useStoreStore((state) => state.storeProfile);
  const services = Boolean(store?.offerings.includes("services"));
  const totals = useSellerQuery("totals", getSellerTotals);
  const earnings = useSellerQuery("earnings", getEarnings);
  const work = useSellerQuery(services ? "service-work" : null, getServiceWork);
  const listings = work.data?.listings.map((listing) => listing.id) ?? [];
  const schedule = useSellerQuery(listings.length ? `schedule:${listings.slice(0, 5).join()}` : null, (token) => hasServiceSchedule(token, listings));

  const key = store ? `odos_seller_setup_hidden_${store.id}` : null;
  const [hidden, setHidden] = useState<boolean | null>(null);
  useEffect(() => {
    if (!key) return;
    SecureStore.getItemAsync(key).then(
      (value) => setHidden(value === "1"),
      () => setHidden(false),
    );
  }, [key]);
  const hide = useCallback(() => {
    setHidden(true);
    if (key) void SecureStore.setItemAsync(key, "1").catch(() => undefined);
  }, [key]);

  const ready = store && totals.data && earnings.data && (!services || (work.data && (!listings.length || schedule.data !== undefined)));
  if (!ready || hidden !== false) return { steps: null, hide };
  const steps = setupSteps({
    store,
    offerings: store.offerings,
    productCount: totals.data!.totalProducts,
    serviceCount: listings.length,
    payoutSet: Boolean(earnings.data!.payout),
    scheduleSet: schedule.data === true,
    fulfilled: totals.data!.completedOrders + (work.data?.completed ?? 0),
  });
  return { steps: steps.every((step) => step.done || step.optional) ? null : steps, hide };
}
