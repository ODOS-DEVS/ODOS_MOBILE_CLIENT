import { IconButton } from "@/components/ui";
import { ProductsList } from "@/components/vendor/catalogue/ProductsList";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef } from "react";

export default function VendorProductsScreen() {
  const { highlightId } = useLocalSearchParams<{ highlightId?: string }>();
  const opened = useRef(false);
  // A notice about one product opens it, with the list behind it for Back.
  useEffect(() => {
    if (!highlightId || opened.current) return;
    opened.current = true;
    router.push({ pathname: "/vendor/products/new", params: { productId: highlightId } } as never);
  }, [highlightId]);
  return (
    <SellerScreen
      title="Products"
      requires="products"
      actions={<IconButton icon="plus" variant="accent" label="Add product" onPress={() => router.push("/vendor/products/new" as never)} />}
    >
      <ProductsList />
    </SellerScreen>
  );
}
