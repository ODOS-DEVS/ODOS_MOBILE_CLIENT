import { SellerScreen, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { SellerDashboard } from "@/components/vendor/dashboard/SellerDashboard";
import { useAuth } from "@/context/AuthContext";
import { useVendorQuickAccess } from "@/hooks/useVendorQuickAccess";
import { Redirect } from "expo-router";
import React from "react";

export default function VendorTabScreen() {
  const { isApprovedVendor } = useVendorQuickAccess();
  const { isHydrating } = useAuth();
  // Opened straight from a notification, the page is here before the session is.
  if (isHydrating) return <SellerScreen title="Dashboard" tab><SellerSkeleton /></SellerScreen>;
  if (!isApprovedVendor) return <Redirect href="/(root)/(tabs)/profile" />;
  return <SellerDashboard tab />;
}
