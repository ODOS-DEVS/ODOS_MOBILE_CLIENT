import { IconButton } from "@/components/ui";
import { SellerMenuButton } from "@/components/vendor/SellerMenu";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { ServicesHome } from "@/components/vendor/services/ServicesHome";
import { router } from "expo-router";
import React from "react";

export default function SellerServicesTab() {
  return (
    <SellerScreen
      tab
      title="Services"
      requires="services"
      actions={
        <>
          <IconButton icon="plus" variant="accent" label="Add a service" onPress={() => router.push("/vendor/services/new" as never)} />
          <SellerMenuButton />
        </>
      }
    >
      <ServicesHome />
    </SellerScreen>
  );
}
