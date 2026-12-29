import { useTabBarContentInsetFromContext } from "@/components/navigation/TabBarMetricsContext";
import { RowSkeleton, ScreenHeader } from "@/components/ui";
import { OrdersList } from "@/components/vendor/orders/OrdersList";
import { useTheme } from "@/context/ThemeContext";
import { useRequireVendor } from "@/hooks/useRequireVendor";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import { Redirect, useLocalSearchParams } from "expo-router";
import React from "react";
import { View } from "react-native";

export default function SellerOrdersTab() {
  const { colors } = useTheme();
  const tabBarInset = useTabBarContentInsetFromContext();
  const mode = useWorkspaceModeStore((state) => state.mode);
  const hydrated = useWorkspaceModeStore((state) => state.hydrated);
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const { hasVendorAccess, isCheckingVendorAccess } = useRequireVendor();

  if (!hydrated || (isCheckingVendorAccess && !hasVendorAccess)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenHeader title="Orders" back={false} />
        <View style={{ paddingHorizontal: 20 }} accessibilityLabel="Loading orders">
          <RowSkeleton />
          <RowSkeleton />
          <RowSkeleton />
        </View>
      </View>
    );
  }
  if (mode !== "sell_only") return <Redirect href="/(root)/(tabs)/vendor" />;
  if (!hasVendorAccess) return <Redirect href="/(root)/(tabs)/profile" />;
  return <OrdersList back={false} bottomInset={tabBarInset} tabParam={tab} />;
}
