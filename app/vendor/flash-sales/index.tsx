import { Reveal } from "@/components/brand/Reveal";
import { BottomBar, Button, ErrorState, formatPrice, RowSkeleton, Txt } from "@/components/ui";
import { ClothButton, ClothPanel } from "@/components/vendor/ClothPanel";
import { ReviewedProduct } from "@/components/vendor/marketing/ReviewedProduct";
import { VerifyFirst } from "@/components/vendor/marketing/VerifyFirst";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useUpcomingFlashSaleEvents } from "@/hooks/useFlashSaleEvents";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { fetchVendorFlashSaleNominations } from "@/services/vendorFlashSaleService";
import { longDay } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const nominate = () => router.push("/vendor/flash-sales/nominate" as never);

export default function VendorFlashSalesScreen() {
  const { session } = useVendorSession();
  const list = useSellerQuery("flash-sales", () => fetchVendorFlashSaleNominations(session));
  const next = useUpcomingFlashSaleEvents().events[0];
  const some = Boolean(list.data?.length);
  return (
    <SellerScreen
      requires="products"
      footer={
        some ? (
          <BottomBar>
            <Button label="Put a product forward" variant="accent" size="lg" onPress={nominate} style={styles.fill} />
          </BottomBar>
        ) : null
      }
    >
      {list.error && !list.data ? (
        <ErrorState error={list.error} onRetry={() => void list.refresh()} />
      ) : (
        <SellerScroll onRefresh={() => void list.refresh()} isRefreshing={list.isRefreshing} gap={18}>
          <Txt variant="title">Flash sales</Txt>
          <VerifyFirst />
          {next || (list.data && !some) ? (
            <Reveal>
              <ClothPanel
                tone="indigo"
                eyebrow={next?.startsAt ? `Next one starts ${longDay(next.startsAt)}` : undefined}
                title={next?.title ?? "Sell a lot, fast"}
                body="Offer a product at a lower price for a few hours. ODOS checks it, then shows it to everyone."
              >
                {some ? null : <ClothButton tone="indigo" label="Put a product forward" onPress={nominate} />}
              </ClothPanel>
            </Reveal>
          ) : null}
          {!list.data ? (
            <View>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : some ? (
            <SellerSection title="What you’ve put forward" gap={4}>
              {list.data.map((entry) => (
                <ReviewedProduct
                  key={entry.id}
                  title={entry.productTitle ?? "Product"}
                  imageUrl={entry.productImageUrl}
                  lines={[
                    entry.proposedPrice == null
                      ? null
                      : `${formatPrice(entry.proposedPrice)}${entry.proposedOldPrice ? `, down from ${formatPrice(entry.proposedOldPrice)}` : ""}${entry.stockLimit ? `, ${entry.stockLimit} units` : ""}`,
                    `${entry.eventTitle ?? "Any event"}, sent ${longDay(entry.createdAt)}`,
                    entry.status === "approved" && entry.unitsSold != null ? `${entry.unitsSold} sold${entry.unitsRemaining != null ? `, ${entry.unitsRemaining} left` : ""}` : null,
                  ]}
                  status={entry.status}
                  notes={entry.reviewNotes}
                />
              ))}
            </SellerSection>
          ) : null}
        </SellerScroll>
      )}
    </SellerScreen>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
