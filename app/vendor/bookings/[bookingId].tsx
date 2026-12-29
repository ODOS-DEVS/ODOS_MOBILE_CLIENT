import { SellerScreen } from "@/components/vendor/SellerScreen";
import { ProviderBooking } from "@/components/vendor/services/ProviderBooking";
import { useLocalSearchParams } from "expo-router";
import React from "react";

export default function VendorBookingScreen() {
  const { bookingId = "" } = useLocalSearchParams<{ bookingId: string }>();
  return (
    <SellerScreen title="Booking" requires="services">
      <ProviderBooking bookingId={bookingId} />
    </SellerScreen>
  );
}
