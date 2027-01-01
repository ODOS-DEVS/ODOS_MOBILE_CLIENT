import { InventoryList } from "@/components/vendor/catalogue/InventoryList";
import { SellerMenuButton } from "@/components/vendor/SellerMenu";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import React from "react";

export default function SellerInventoryTab() {
  return (
    <SellerScreen tab title="Inventory" requires="products" actions={<SellerMenuButton />}>
      <InventoryList />
    </SellerScreen>
  );
}
