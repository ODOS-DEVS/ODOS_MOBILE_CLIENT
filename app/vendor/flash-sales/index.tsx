import { EmptyState, ErrorState, formatMoney, IconButton, RowSkeleton, Txt } from "@/components/ui";
import { VerifyFirst } from "@/components/vendor/marketing/VerifyFirst";
import { ReviewedProduct } from "@/components/vendor/marketing/ReviewedProduct";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { fetchVendorFlashSaleNominations } from "@/services/vendorFlashSaleService";
import { longDay } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React from "react";
import { View } from "react-native";

const nominate = () => router.push("/vendor/flash-sales/nominate" as never);

export default function VendorFlashSalesScreen() {
  const { session } = useVendorSession();
  const list = useSellerQuery("flash-sales", () => fetchVendorFlashSaleNominations(session));
  return (
    <SellerScreen title="Flash sales" requires="products" actions={<IconButton icon="plus" label="Nominate a product" onPress={nominate} />}>
      {list.error && !list.data ? (
        <ErrorState error={list.error} onRetry={() => void list.refresh()} />
      ) : (
        <SellerScroll onRefresh={() => void list.refresh()} isRefreshing={list.isRefreshing} gap={12}>
          <VerifyFirst />
          {list.data?.length !== 0 ? <Txt color="muted">Nominate a product at a discount. ODOS reviews every nomination before it goes live.</Txt> : null}
          {!list.data ? (
            <View>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : list.data.length ? (
            <View>
              {list.data.map((entry) => (
                <ReviewedProduct
                  key={entry.id}
                  title={entry.productTitle ?? "Product"}
                  imageUrl={entry.productImageUrl}
                  lines={[
                    entry.proposedPrice == null
                      ? null
                      : `${formatMoney(entry.proposedPrice)}${entry.proposedOldPrice ? `, down from ${formatMoney(entry.proposedOldPrice)}` : ""}`,
                    `${entry.eventTitle ?? "Any upcoming event"}, sent ${longDay(entry.createdAt)}`,
                    entry.status === "approved" && entry.unitsSold != null
                      ? `${entry.unitsSold} sold${entry.unitsRemaining != null ? `, ${entry.unitsRemaining} left` : ""}`
                      : null,
                  ]}
                  status={entry.status}
                  notes={entry.reviewNotes}
                />
              ))}
            </View>
          ) : (
            <EmptyState
              icon="zap"
              title="No nominations yet"
              message="Put a product forward at a lower price. ODOS reviews it, and it appears here with the answer."
              action={{ label: "Nominate a product", onPress: nominate }}
            />
          )}
        </SellerScroll>
      )}
    </SellerScreen>
  );
}
