import { SellerMenuButton } from "@/components/vendor/SellerMenu";
import { SellerScreen } from "@/components/vendor/SellerScreen";
import { BookingsList } from "@/components/vendor/services/BookingsList";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function SellerBookingsTab() {
  const { queue } = useLocalSearchParams<{ queue?: string }>();
  return (
    <SellerScreen tab title="Bookings" requires="services" actions={<SellerMenuButton />}>
      <BookingsList queueParam={queue} />
    </SellerScreen>
  );
}
