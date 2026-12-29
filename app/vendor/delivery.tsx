import { ErrorState } from "@/components/ui";
import { DeliveryModeForm } from "@/components/vendor/delivery/DeliveryModeForm";
import { DeliveryPricesForm } from "@/components/vendor/delivery/DeliveryPricesForm";
import { ShopRidersPanel } from "@/components/vendor/delivery/ShopRidersPanel";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { getDeliverySettings, getShopRiders } from "@/services/vendorDeliveryService";
import React from "react";

export default function VendorDeliveryScreen() {
  return (
    <SellerScreen title="Delivery" requires="products">
      <Delivery />
    </SellerScreen>
  );
}

function Delivery() {
  const settings = useSellerQuery("delivery-settings", getDeliverySettings);
  const riders = useSellerQuery("shop-riders", getShopRiders);

  if (!settings.data) {
    return settings.error ? (
      <ErrorState error={settings.error} title="We couldn’t load your delivery settings" onRetry={() => void settings.refresh()} />
    ) : (
      <SellerSkeleton />
    );
  }
  const saved = settings.data;
  const activeRiders = riders.data?.riders.filter((rider) => rider.active).length ?? saved.activeRiders;

  return (
    <SellerScroll
      gap={36}
      isRefreshing={settings.isRefreshing || riders.isRefreshing}
      onRefresh={() => {
        void settings.refresh();
        void riders.refresh();
      }}
    >
      <DeliveryModeForm settings={saved} riderCount={activeRiders} onSaved={(next) => settings.setData(() => next)} />
      <ShopRidersPanel riders={riders.data} error={riders.error} onReload={riders.refresh} />
      <DeliveryPricesForm settings={saved} onSaved={(next) => settings.setData(() => next)} />
    </SellerScroll>
  );
}
