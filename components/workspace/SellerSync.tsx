import { useAuth } from "@/context/AuthContext";
import { CONNECTION_RESUMED, useRealtime } from "@/context/RealtimeContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useStoreStore } from "@/stores/storeStore";
import { useVendorStore } from "@/stores/vendorStore";
import { useEffect, useMemo } from "react";

/** Keeps the shop's own details in step with who is logged in and with live changes. Orders look after themselves. */
export function SellerSync() {
  const { accessToken, user } = useAuth();
  const { session } = useVendorSession();
  const { subscribe } = useRealtime();
  const clearStoreState = useStoreStore((state) => state.clearStoreState);
  const fetchProducts = useStoreStore((state) => state.fetchProducts);
  const clearVendorState = useVendorStore((state) => state.clearVendorState);
  const hydrateFromSession = useVendorStore((state) => state.hydrateFromSession);
  const fetchVendorDashboard = useVendorStore((state) => state.fetchVendorDashboard);
  const setRealtimeVendorDashboard = useVendorStore((state) => state.setRealtimeVendorDashboard);

  const identity = useMemo(
    () =>
      user
        ? {
            accessToken,
            userId: user.id,
            fullName: user.full_name,
            email: user.email,
            phoneNumber: user.phone_number,
            roles: user.roles,
            vendorId: user.vendorId,
            vendorStatus: user.vendorStatus,
            vendorRejectionReason: user.vendorRejectionReason,
          }
        : null,
    [accessToken, user],
  );

  useEffect(() => {
    if (identity) {
      hydrateFromSession(identity);
      return;
    }
    clearVendorState();
    clearStoreState();
  }, [clearStoreState, clearVendorState, hydrateFromSession, identity]);

  const sells = Boolean(user?.roles.includes("vendor") && session.accessToken);
  useEffect(() => {
    if (!sells) return;
    const reload = () => {
      void fetchProducts(session);
      void fetchVendorDashboard(session);
    };
    const stopProducts = subscribe("vendor.product.updated", (event) => {
      if (event.payload) reload();
    });
    const stopAccount = subscribe("account.updated", reload);
    const stopResumed = subscribe(CONNECTION_RESUMED, reload);
    const stopDashboard = subscribe("vendor.dashboard.updated", (event) => {
      if (event.payload && typeof event.payload === "object") {
        setRealtimeVendorDashboard(event.payload as Parameters<typeof setRealtimeVendorDashboard>[0]);
      }
    });
    return () => {
      stopProducts();
      stopAccount();
      stopResumed();
      stopDashboard();
    };
  }, [fetchProducts, fetchVendorDashboard, sells, session, setRealtimeVendorDashboard, subscribe]);

  return null;
}
