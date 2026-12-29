import { QuoteScreen } from "@/components/services/QuoteScreen";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { useRequireVendor } from "@/hooks/useRequireVendor";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function VendorQuoteScreen() {
  const { quotationId = "" } = useLocalSearchParams<{ quotationId: string }>();
  const { hasVendorAccess } = useRequireVendor();
  if (!hasVendorAccess) return <SellerScreen title="Quote request">{null}</SellerScreen>;
  return <QuoteScreen quotationId={quotationId} viewer="provider" />;
}
