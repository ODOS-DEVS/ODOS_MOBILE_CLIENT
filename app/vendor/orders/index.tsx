import { OrdersList } from "@/components/vendor/orders/OrdersList";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { useRequireVendor } from "@/hooks/useRequireVendor";
import { useLocalSearchParams } from "expo-router";
import React from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function VendorOrdersScreen() {
  const insets = useSafeAreaInsets();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const { hasVendorAccess } = useRequireVendor();
  if (!hasVendorAccess) return <SellerScreen title="Orders">{null}</SellerScreen>;
  return <OrdersList back bottomInset={insets.bottom + 24} tabParam={tab} />;
}
