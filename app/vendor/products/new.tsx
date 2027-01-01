import { EmptyState, ErrorState } from "@/components/ui";
import { ProductForm } from "@/components/vendor/ProductForm";
import { SellerScreen, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useStoreStore } from "@/stores/storeStore";
import type { VendorProduct } from "@/types/store";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";

const one = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

type Lookup = { state: "loading" } | { state: "failed"; error: unknown } | { state: "done"; product: VendorProduct | null };

export default function VendorProductScreen() {
  const params = useLocalSearchParams<{ productId?: string; duplicateFrom?: string }>();
  const editing = one(params.productId);
  const copying = editing ? undefined : one(params.duplicateFrom);
  const wanted = editing ?? copying;
  const { session } = useVendorSession();
  const fetchProduct = useStoreStore((state) => state.fetchProduct);
  const [lookup, setLookup] = useState<Lookup>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);
  const title = editing ? "Edit product" : "Add product";

  useEffect(() => {
    if (!wanted || !session.accessToken || !session.userId) return;
    let here = true;
    fetchProduct(session, wanted).then(
      (product) => here && setLookup({ state: "done", product }),
      (error: unknown) => here && setLookup({ state: "failed", error }),
    );
    return () => {
      here = false;
    };
  }, [attempt, fetchProduct, session, wanted]);

  if (!wanted) return <ProductForm session={session} />;

  if (lookup.state === "done" && lookup.product) {
    return editing ? (
      <ProductForm key={wanted} session={session} product={lookup.product} />
    ) : (
      <ProductForm key={wanted} session={session} copyFrom={lookup.product} />
    );
  }
  return (
    <SellerScreen title={title} requires="products">
      {lookup.state === "loading" ? (
        <SellerSkeleton />
      ) : lookup.state === "failed" ? (
        <ErrorState
          error={lookup.error}
          onRetry={() => {
            setLookup({ state: "loading" });
            setAttempt((now) => now + 1);
          }}
        />
      ) : (
        <EmptyState
          icon="package-x"
          title="This product isn’t in your shop"
          message="It may have been deleted."
          action={{ label: "See your products", onPress: () => router.replace("/vendor/products" as never) }}
        />
      )}
    </SellerScreen>
  );
}
