import { InventoryList, type StockFilter } from "@/components/vendor/catalogue/InventoryList";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function VendorInventoryScreen() {
  const { show } = useLocalSearchParams<{ show?: string }>();
  const filter: StockFilter = show === "low" || show === "out" || show === "reorder" ? show : "all";
  return (
    <SellerScreen title="Inventory" requires="products">
      <InventoryList initialFilter={filter} />
    </SellerScreen>
  );
}
