import { IconButton } from "@/components/ui";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { ServicesHome } from "@/components/vendor/services/ServicesHome";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { getProviderState } from "@/services/vendorServicesService";
import { router } from "expo-router";
import React from "react";

/** Not limited to shops that offer services: this is where the others switch them on. */
export default function VendorServicesScreen() {
  const { data } = useSellerQuery("provider-state", getProviderState);
  return (
    <SellerScreen title="Services" actions={data?.servicesEnabled ? <IconButton icon="plus" variant="accent" label="Add a service" onPress={() => router.push("/vendor/services/new" as never)} /> : null}>
      <ServicesHome />
    </SellerScreen>
  );
}
