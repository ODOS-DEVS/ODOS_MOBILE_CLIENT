import { SellerScreen } from "@/components/vendor/SellerScreen";
import { BookingsList } from "@/components/vendor/services/BookingsList";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function VendorBookingsScreen() {
  const { queue } = useLocalSearchParams<{ queue?: string }>();
  return (
    <SellerScreen title="Bookings" requires="services">
      <BookingsList queueParam={queue} />
    </SellerScreen>
  );
}
