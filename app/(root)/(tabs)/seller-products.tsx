import { IconButton } from "@/components/ui";
import { ProductsList } from "@/components/vendor/catalogue/ProductsList";
import { SellerMenuButton } from "@/components/vendor/SellerMenu";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { router } from "expo-router";
import React from "react";

export default function SellerProductsTab() {
  return (
    <SellerScreen
      tab
      title="Products"
      requires="products"
      actions={
        <>
          <IconButton icon="plus" variant="accent" label="Add product" onPress={() => router.push("/vendor/products/new" as never)} />
          <SellerMenuButton />
        </>
      }
    >
      <ProductsList />
    </SellerScreen>
  );
}
