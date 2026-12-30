import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { OrdersList } from "@/components/vendor/orders/OrdersList";
import { SellerScreen, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { useRequireVendor } from "@/hooks/useRequireVendor";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import { Redirect, useLocalSearchParams } from "expo-router";
import React from "react";

export default function SellerOrdersTab() {
  const tabBarInset = useTabBarContentInsetFromContext();
  const mode = useWorkspaceModeStore((state) => state.mode);
  const hydrated = useWorkspaceModeStore((state) => state.hydrated);
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const { hasVendorAccess, isCheckingVendorAccess } = useRequireVendor();

  if (!hydrated || (isCheckingVendorAccess && !hasVendorAccess)) {
    return (
      <SellerScreen title="Orders" tab>
        <SellerSkeleton />
      </SellerScreen>
    );
  }
  if (mode !== "sell_only") return <Redirect href="/(root)/(tabs)/vendor" />;
  if (!hasVendorAccess) return <Redirect href="/(root)/(tabs)/profile" />;
  return <OrdersList back={false} bottomInset={tabBarInset} tabParam={tab} />;
}
